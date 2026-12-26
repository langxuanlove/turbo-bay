import {splash,dialog,$,toast,closeDialog} from './ui.js';
import {bundled} from './net.js';
import {ico} from './icons.js';
const params=new URLSearchParams(location.search);
const raw=location.hash.slice(1),offer=raw.startsWith('TBH1.');
const direct=!bundled&&(location.hostname.endsWith('.github.io')||location.pathname.includes('/turbo-bay/')||params.has('direct')||offer);
const pad=!bundled&&(offer||location.pathname.endsWith('/join')||params.has('pad')||params.has('room'));
function join(){
  document.body.classList.add('handheld');
  splash(false);dialog(`<h2>加入房间</h2><p>输入大屏上的五位房间号</p>
  <input id="number" type="tel" maxlength="5" inputmode="numeric" autocomplete="off" placeholder="房间号" aria-label="房间号">
  <button class="primary" id="enter">${ico('pad')} 加入手柄</button><button class="subtle" id="openHost">打开大屏</button>`,'',false);
  const go=()=>{
    const code=$('#number').value.trim();
    if(!/^\d{5}$/.test(code)){toast('输入五位房间号');return}
    location.replace('./join?room='+code);
  };
  $('#enter').onclick=go;$('#number').onkeydown=e=>{if(e.key==='Enter')go()};$('#openHost').onclick=()=>location.replace('./');
}
async function init(){
  if(pad&&!offer&&(!/^\d{5}$/.test(params.get('room'))||direct)){if(!direct)return join();location.replace('./');return}
  const page=await (pad?import('./pad.js'):import('./host.js'));
  await page.boot({direct,offer:raw,code:params.get('room'),bundled});
}
addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea'))e.preventDefault()});
addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
init().catch(e=>{
  console.error(e);splash(false);closeDialog();
  dialog(`<h2>小车还没准备好</h2><p>请用新版 Safari 或 Chrome 打开。大屏需要支持 WebGL 2。若网页文件未加载完整，请检查网络后重试。</p><button id="againBoot" class="primary">重新打开</button>`,'',false);
  $('#againBoot').onclick=()=>location.reload();
});
