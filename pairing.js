import {drawQR} from './net.js';
import {Scanner,privateIP} from './direct.js';
import {dialog,$,$$,text,toast,closeDialog} from './ui.js';
import {ico,avatar} from './icons.js';
import {DRIVERS} from './world.js';
export class Pairing{
  constructor(link,back){
    this.link=link;this.back=back;this.scanner=new Scanner();this.ver=0;
  }
  close(){
    this.scanner.stop();this.ver++;
    if(this.link.direct)this.link.cancel();
  }
  assist(){
    this.close();
    const l=this.link;
    dialog(`<h2>同网辅助配对</h2>
      <p>如果回执已识别却一直连不上，可以让手机直接找到这台大屏。</p>
      <div class="ipSteps">在 iPad 打开「设置 → 无线局域网」，点已连接网络旁的 ⓘ，查看「IPv4 地址」下的「IP 地址」。回到游戏，把这台 iPad 自己的地址填在下面。</div>
      <input id="wifiIP" type="text" placeholder="例如 192.168.1.12" aria-label="大屏自己的无线局域网 IP 地址" inputmode="decimal" maxlength="15" autocomplete="off" autocapitalize="off" spellcheck="false">
      <p class="tiny">地址会放进新的邀请二维码，只给同一 Wi-Fi 下的家人扫描。无需密码，本页不会保存这个地址。</p>
      <button class="primary" id="useIP">生成辅助配对码</button>
      <button class="subtle" id="normalPair">返回普通配对</button>`,'assist');
    const input=$('#wifiIP');
    input.value=l.lanAddress||'';
    $('#useIP').onclick=()=>{
      const value=input.value.trim().replaceAll('。','.').replaceAll('．','.');
      if(!privateIP(value)){toast('请核对这台大屏的局域网 IPv4 地址',3000);return}
      l.lanAddress=value;l.failed=false;this.show();
    };
    $('#normalPair').onclick=()=>{l.lanAddress='';l.failed=false;this.show()};
  }
  show(){
    const l=this.link,version=++this.ver;
    this.scanner.stop();
    const full=l.online[1]&&l.online[2];
    const direct=l.direct;
    dialog(`<h2>${full?'三位车手都到啦':'手机变手柄'}</h2>
      <div class="pairBody">
        <div class="pairLeft" ${full?'hidden':''}>
          <canvas id="joinCode" hidden></canvas>
          <video id="scanVideo" hidden autoplay muted playsinline></video>
          <b id="qrStatus">正在准备二维码…</b>
          ${direct&&!full?'<button class="subtle" id="assistIP">'+(l.lanAddress?'正在用辅助配对 · 更改地址':'连不上？试试同网辅助配对')+'</button>':''}
        </div>
        <div class="pairRight">
          <h3>${direct?'同一 Wi-Fi · 直接配对':'房间号 <b class="code">'+(l.code||'连接中')+'</b>'}</h3>
          ${full?'<p>手机只显示手柄，请大家看大屏开车。</p>':direct?`<p>① 用一台手机扫大屏码，打开网页。<br>② 点下面的按钮，用大屏扫手机上的回执。<br>③ 等新码出现，再连另一台手机。</p>
          <button class="primary" id="scan">${ico('scan')} 扫手机回执</button>
          <div class="row"><label id="fileLabel">选回执照片<input id="qrFile" type="file" hidden accept="image/*"></label><button class="subtle" id="manual">粘贴回执</button><button class="subtle" id="fresh">换码</button></div>
          <div id="manualBox" hidden><input id="answer" type="text" placeholder="粘贴回执文字"><button id="accept" class="minor">确认配对</button></div>`:`<p>两台手机和大屏连同一个 Wi-Fi，分别用相机扫码，即可加入。</p><div class="tiny">也可以在手机浏览器打开<div id="serverURL"></div>然后输入上面的房间号。</div>`}
          ${[1,2].map(i=>`<div class="option">${avatar(i)}${DRIVERS[i].name}<span>${l.online[i]?'已连接':'等待手机'}</span>${l.online[i]?' <button data-remove="'+i+'">断开</button>':''}</div>`).join('')}
          ${full?'<button id="donePair" class="primary">好啦</button>':''}
        </div>
      </div>`,'pairing');
    if(full)$('#donePair').onclick=this.back;
    $$('[data-remove]').forEach(el=>el.onclick=()=>{
      if(el.textContent==='断开'){el.textContent='确认断开';return}
      l.send({t:'remove',to:Number(el.dataset.remove)});
    });
    if(full)return;
    const status=str=>{if(this.ver===version)text('#qrStatus',str)};
    if(!direct){
      if(!l.ready||!l.padURL){
        status('等待 Wi-Fi 连接');text('#serverURL','请保持 Mac 的游戏服务开启');return;
      }
      text('#serverURL',l.urls[0]+'/join');
      drawQR($('#joinCode'),l.padURL);$('#joinCode').hidden=false;status('手机扫码加入');return;
    }
    const next=()=>{
      this.scanner.stop();l.cancel();this.show();
    };
    const showQR=()=>{
      if(this.ver!==version||!l.padURL)return;
      drawQR($('#joinCode'),l.padURL);$('#joinCode').hidden=false;
      status(l.failed?'配对超时，请重新扫码或试试辅助配对':'请用第 '+l.waiting.i+' 台手机扫码');
      $('#scan').innerHTML=ico('scan')+' 扫手机回执';
    };
    const accept=async raw=>{
      if(this.ver!==version)return;
      this.scanner.stop();status('正在连接手机…');
      $('#joinCode').hidden=false;
      try{await l.accept(raw.trim());status('回执已识别，正在连接…');if(this.ver===version)$('#scan').disabled=true}
      catch{toast('没有认出当前回执，请换清晰的码重试');showQR()}
    };
    $('#assistIP').onclick=()=>this.assist();
    if(l.failed)$('#assistIP').classList.add('attention');
    $('#fresh').onclick=next;
    $('#manual').onclick=()=>{$('#manualBox').hidden=!$('#manualBox').hidden};
    $('#accept').onclick=()=>accept($('#answer').value);
    $('#qrFile').onchange=async e=>{
      if(!e.target.files[0])return;
      try{await accept(await this.scanner.photo(e.target.files[0]))}catch{toast('没有认出回执，请重试')}
      e.target.value='';
    };
    $('#scan').onclick=async()=>{
      if(!l.padURL){toast('请先生成邀请二维码');return}
      if(this.scanner.stream){this.scanner.stop();showQR();return}
      $('#joinCode').hidden=true;status('让手机的回执码对准相机');text('#scan','显示邀请二维码');
      try{await this.scanner.scan($('#scanVideo'),accept)}
      catch{this.scanner.stop();showQR();toast('请允许相机权限，或选择回执码照片',3300)}
    };
    l.prepare().then(showQR).catch(()=>status('请检查 Wi-Fi 和本地网络权限，再点换码'));
  }
  refresh(){if($('.sheet.pairing'))this.show()}
}
