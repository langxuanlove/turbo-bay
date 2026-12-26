export const bundled=location.protocol==='file:'||!!window.TURBO_SINGLE;
const memory=new Map();
export function read(key,fallback=''){
  try{return sessionStorage.getItem('turbo.'+key)||memory.get(key)||fallback}catch{return memory.get(key)||fallback}
}
function write(key,value){
  memory.set(key,value);
  try{sessionStorage.setItem('turbo.'+key,value)}catch{}
}
function id(key){
  const v=read(key);
  if(v)return v;
  const b=crypto.getRandomValues(new Uint8Array(16));
  const next=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
  write(key,next);return next;
}
export function drawQR(canvas,url){
  if(!canvas||!url||!window.qrcode)return;
  const qr=window.qrcode(0,'M');qr.addData(url);qr.make();
  const n=qr.getModuleCount(),unit=9;
  canvas.width=canvas.height=(n+8)*unit;
  const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);
  g.fillStyle='#0b2450';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))g.fillRect((x+4)*unit,(y+4)*unit,unit,unit);
}
export class Link {
  constructor(role,code,receive){
    this.role=role;this.code=role==='host'?read('code'):code;this.slot=0;
    this.id=id(role==='host'?'host':'pad.'+code);
    this.receive=receive;this.online=[true,false,false];
    this.urls=[];this.ready=false;this.stopped=false;this.retry=0;
    if(!bundled)this.connect();
  }
  connect(){
    if(this.stopped||bundled)return;
    clearTimeout(this.wait);
    const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play');
    this.ws=ws;
    ws.onopen=()=>this.send({t:this.role,id:this.id,code:this.code});
    ws.onmessage=e=>{
      if(this.ws!==ws)return;
      let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='room'){
        this.ready=true;this.retry=0;this.urls=m.urls.filter(u=>/^https?:\/\/[a-zA-Z0-9.:-]+$/.test(u));
        this.code=m.code;this.slot=m.slot;
        if(this.role==='host')write('code',m.code);
      }
      if(m.t==='presence')this.online=m.online;
      if(m.t==='error'){
        if(this.role==='host'&&m.reason==='replaced') {write('host','');write('code','')}
        this.stopped=true;this.ready=false;
      }
      this.receive(m);
    };
    ws.onclose=()=>{
      if(this.stopped||this.ws!==ws)return;
      this.ready=false;this.online=[this.role==='host',false,false];this.receive({t:'lost'});
      this.wait=setTimeout(()=>this.connect(),Math.min(4200,500*1.45**(this.retry++)));
    };
    ws.onerror=()=>ws.close();
  }
  send(m){
    if(this.ws?.readyState===1&&this.ws.bufferedAmount<16384){this.ws.send(JSON.stringify(m));return true}
    return false;
  }
  close(){this.stopped=true;clearTimeout(this.wait);this.send({t:'leave'});this.ws?.close()}
  get padURL(){return this.urls[0]?this.urls[0]+'/join?room='+this.code:''}
}
