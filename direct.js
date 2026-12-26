// Static hosting: exchange the browsers' SDP over two local QR scans. No rendezvous,
// ICE service, relay or camera frames leave the two devices through this library.
import {asset} from './resources.js';
const bad=()=>{throw Error('这个码不属于当前配对，请重新扫码')};
const url64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
function un64(str){
  if(!/^[\w-]{1,2800}$/.test(str))bad();
  return Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
}
async function codec(data,decode=false){
  const C=decode?DecompressionStream:CompressionStream;
  const step=new Blob([data]).stream().pipeThrough(new C('deflate')).getReader();
  let chunks=[],size=0;
  while(true){const piece=await step.read();if(piece.done)break;size+=piece.value.length;
    if(size>9000){step.cancel();bad()}chunks.push(piece.value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
const common=[' IN IP4 127.0.0.1','\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0','a=msid-semantic: WMS',' UDP/DTLS/SCTP webrtc-datachannel','a=ice-ufrag:','a=ice-pwd:','a=ice-options:trickle','a=fingerprint:sha-256 ','a=setup:','a=mid:0','a=sctp-port:5000','a=max-message-size:','a=candidate:',' typ host generation 0',' network-cost ',' network-id ','a=end-of-candidates','m=application ','c=IN IP4 ','\r\n'];
async function pack(sdp){
  let text=sdp;
  if(text.includes('~'))bad();
  for(let i=0;i<common.length;i++)text=text.replaceAll(common[i],'~'+String.fromCharCode(65+i));
  const bytes=new TextEncoder().encode(text);
  if(window.CompressionStream){const a=await codec(bytes);if(a.length<bytes.length)return 'z'+url64(a)}
  return 'u'+url64(bytes);
}
async function unpack(data){
  const bytes=un64(data.slice(1));
  let sdp=new TextDecoder().decode(data[0]==='z'?await codec(bytes,true):bytes);
  for(let i=common.length-1;i>=0;i--)sdp=sdp.replaceAll('~'+String.fromCharCode(65+i),common[i]);
  if(!sdp.startsWith('v=0')||!sdp.includes('a=fingerprint:')||!/^m=application /m.test(sdp)||(sdp.match(/^m=/gm)||[]).length!==1||!sdp.includes('webrtc-datachannel'))bad();
  return sdp;
}
export function privateIP(value){
  const a=value.split('.');
  if(a.length!==4||!a.every(n=>/^(0|[1-9]\d{0,2})$/.test(n)&&+n<256))return false;
  const [x,y]=a.map(Number);
  return x===10||(x===192&&y===168)||(x===172&&y>=16&&y<=31);
}
async function local(peer,description,lanAddress=''){
  await peer.setLocalDescription(description);
  if(peer.iceGatheringState!=='complete')await new Promise(done=>{
    const stop=()=>{peer.onicegatheringstatechange=null;clearTimeout(timer);done()};
    const timer=setTimeout(stop,4400);
    peer.onicegatheringstatechange=()=>{if(peer.iceGatheringState==='complete')stop()};
  });
  const sdp=peer.localDescription?.sdp||'';
  if(!sdp.includes('a=candidate:'))throw Error('未找到局域网。请检查 Wi-Fi 和浏览器的本地网络权限，再试一次');
  // Some Wi-Fi networks do not resolve peer .local names. A host may explicitly
  // supply its own Wi-Fi address as the endpoint for the QR invitation.
  if(description.type==='offer'&&privateIP(lanAddress)){
    return pack(sdp.replace(/(a=candidate:[^\s]+ 1 udp \d+ )[^\s]+\.local /gi,(_,start)=>start+lanAddress+' '));
  }
  return pack(sdp);
}
const rand=()=>url64(crypto.getRandomValues(new Uint8Array(6)));
const parse=txt=>{
  if(typeof txt!=='string'||txt.length>2700)bad();
  const [t,code,i,key,data]=txt.split('.');
  if(!/^TB[AH]1$/.test(t)||!/^\d{5}$/.test(code)||!/^[12]$/.test(i)||!/^[-\w]{8}$/.test(key)||!data)bad();
  return {t,code,i:+i,key,data};
};
export class Direct{
  constructor(role,raw,receive){
    this.direct=true;this.role=role;this.receive=receive;this.ready=role==='host';this.slot=0;
    this.online=[true,false,false];this.code=String(10000+Math.floor(Math.random()*90000));
    this.seats=[null,null,null];this.padURL='';this.reply='';this.waiting=null;
    this.lanAddress='';this.failed=false;
    if(role==='join')this.answer(raw).catch(e=>receive({t:'error',reason:'offer',detail:e.message}));
  }
  presence(){this.receive({t:'presence',online:[...this.online]})}
  make(i,key){
    if(!window.RTCPeerConnection)throw Error('请用新版 Safari 或 Chrome，或使用 Mac 局域网版');
    const pc=new RTCPeerConnection({iceServers:[]});
    const entry={pc,i,key,opened:false,channel:null};
    this.seats[i]=entry;
    const attach=channel=>{
      entry.channel=channel;
      channel.onmessage=e=>{
        if(typeof e.data!=='string'||e.data.length>8192||this.seats[i]!==entry)return;
        let m;try{m=JSON.parse(e.data)}catch{return}
        if(this.role==='host'){
          if(m.t==='key'&&m.data&&typeof m.data==='object')this.receive({t:'key',slot:i,data:m.data});
          if(m.t==='leave')this.remove(i);
        }else if(m.t==='sync')this.receive({t:'state',data:m.data});
      };
      channel.onopen=()=>{
        if(this.seats[i]!==entry)return;
        clearTimeout(entry.timeout);entry.opened=true;this.online[i]=true;this.ready=true;this.failed=false;
        if(this.waiting===entry){this.waiting=null;this.padURL=''}
        if(this.role==='join')this.receive({t:'room',code:this.code,slot:i});
        this.presence();
      };
      channel.onclose=()=>{if(this.seats[i]===entry)this.remove(i)};
    };
    pc.onconnectionstatechange=()=>{
      if(this.seats[i]!==entry)return;
      if(pc.connectionState==='failed'||pc.connectionState==='closed')this.remove(i);
    };
    if(this.role==='host')attach(pc.createDataChannel('pad'));
    else pc.ondatachannel=e=>attach(e.channel);
    return entry;
  }
  async prepare(){
    if(this.waiting)return this.waiting.encoded||this.padURL;
    const i=this.seats[1]?2:1;
    if(this.seats[i])return '';
    const a=this.make(i,rand());this.waiting=a;
    try{
      a.encoded=(async()=>{
        const encoded=await local(a.pc,await a.pc.createOffer(),this.lanAddress);
        if(this.waiting!==a)return '';
        const base=new URL(location.href);base.hash='';base.search='';if(new URLSearchParams(location.search).has('direct'))base.search='direct=1';
        this.padURL=base.href+'#TBH1.'+this.code+'.'+a.i+'.'+a.key+'.'+encoded;
        return this.padURL;
      })();
      return await a.encoded;
    }catch(err){if(this.waiting===a)this.cancel();throw err}
  }
  async answer(raw){
    const {t,code,i,key,data}=parse(raw);if(t!=='TBH1')bad();
    this.slot=i;this.code=code;
    const o=this.make(i,key);
    await o.pc.setRemoteDescription({type:'offer',sdp:await unpack(data)});
    const encoded=await local(o.pc,await o.pc.createAnswer());
    if(this.seats[i]!==o)return;
    this.reply='TBA1.'+code+'.'+i+'.'+key+'.'+encoded;
    this.receive({t:'reply',reply:this.reply,slot:i,code});
  }
  async accept(raw){
    const {t,code,i,key,data}=parse(raw);
    const o=this.waiting;
    if(t!=='TBA1'||code!==this.code||o?.i!==i||o.key!==key)bad();
    if(o.answered)return;
    const sdp=await unpack(data);
    if(o.answered||o!==this.waiting)return;
    o.answered=true;
    try{await o.pc.setRemoteDescription({type:'answer',sdp})}catch(e){o.answered=false;throw e}
    if(!o.opened)o.timeout=setTimeout(()=>{if(this.seats[i]===o&&!o.opened)this.remove(i)},16000);
  }
  send(m){
    if(m.t==='remove'){this.remove(m.to);return true}
    const ch=this.seats[this.role==='host'?m.to:this.slot]?.channel;
    if(ch?.readyState!=='open'||ch.bufferedAmount>16384)return false;
    try{ch.send(JSON.stringify(m));return true}catch{return false}
  }
  cancel(){if(this.waiting&&!this.waiting.opened)this.remove(this.waiting.i,true)}
  remove(i,silent=false){
    const item=this.seats[i];if(!item)return;
    this.seats[i]=null;this.online[i]=false;clearTimeout(item.timeout);
    if(item===this.waiting){this.waiting=null;this.padURL=''}
    item.channel?.close();item.pc.close();
    if(silent)return;
    if(this.role==='join'){this.ready=false;this.receive({t:'error',reason:'disconnected'})}
    else{
      if(!item.opened){this.failed=true;this.receive({t:'pairFailed'})}
      this.presence();
    }
  }
  close(){this.send({t:'leave'});for(let i of [1,2])this.remove(i,true)}
}
let qrReady;
function decoder(){
  if(!qrReady)qrReady=new Promise((ok,fail)=>{
    if(window.jsQR)return ok();
    const s=document.createElement('script');s.src=asset('lib/jsQR.js');s.onload=ok;s.onerror=e=>{qrReady=null;fail(e)};document.head.append(s);
  });
  return qrReady;
}
export class Scanner{
  stop(){
    clearTimeout(this.timer);this.run=(this.run||0)+1;
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;
    if(this.video){this.video.srcObject=null;this.video.hidden=true}
  }
  async scan(video,onRead){
    this.stop();const run=this.run;
    this.video=video;
    if(!navigator.mediaDevices?.getUserMedia)throw Error('相机不可用，可以选择回执码的照片');
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}},audio:false});
    if(this.run!==run){stream.getTracks().forEach(t=>t.stop());return}
    this.stream=stream;
    video.hidden=false;video.muted=true;video.playsInline=true;video.srcObject=stream;await video.play();await decoder();
    const step=()=>{
      if(run!==this.run)return;
      const code=this.read(video,[1080,810,1280,940][(this.frame=(this.frame||0)+1)%4]);
      if(code&&code.startsWith('TBA1.')){this.stop();onRead(code);return}
      this.timer=setTimeout(step,185);
    };
    step();
  }
  read(image,pixels=1100,crop=false){
    const el=this.canvas??=document.createElement('canvas'),w=image.videoWidth||image.naturalWidth,h=image.videoHeight||image.naturalHeight;
    if(!w||!h)return '';
    const width=crop?Math.min(w,h):w,height=crop?width:h;
    const k=Math.min(3,pixels/Math.max(width,height));
    el.width=Math.max(1,Math.round(width*k));el.height=Math.max(1,Math.round(height*k));
    const g=el.getContext('2d',{willReadFrequently:true});
    g.imageSmoothingQuality='high';
    g.drawImage(image,(w-width)*.5,(h-height)*.5,width,height,0,0,el.width,el.height);
    const pix=g.getImageData(0,0,el.width,el.height);
    return window.jsQR(pix.data,pix.width,pix.height,{inversionAttempts:'dontInvert'})?.data||'';
  }
  async photo(file){
    this.stop();await decoder();
    const url=URL.createObjectURL(file),img=new Image();
    try{
      img.src=url;await img.decode();
      // Small screenshots and camera photos have very different pixels per module.
      for(const n of [1100,1440,880,1810,1220,720,980]){
        const code=this.read(img,n);
        if(code.startsWith('TBA1.'))return code;
      }
      for(const n of [750,990,550]){
        const code=this.read(img,n,true);
        if(code.startsWith('TBA1.'))return code;
      }
      throw Error('未识别到回执');
    }finally{URL.revokeObjectURL(url)}
  }
}
