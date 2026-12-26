import {ico,artIcon,avatar,hearts,button} from './icons.js';
import {CARS,DRIVERS,MODES,ITEMS} from './world.js';
import {asset} from './resources.js';
import {controls} from './controller.js';
export const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
let timer;
export function toast(message,time=2250){
  const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(timer);
  timer=setTimeout(()=>t.classList.remove('show'),time);
}
export function splash(show,text){
  const el=$('#splash');if(text)el.querySelector('.loadingText').textContent=text;
  el.classList.toggle('hidden',!show);
}
export function dialog(html,cls='',close=true){
  const el=$('#modal');el.hidden=false;
  el.innerHTML=`<section class="sheet ${cls}" role="dialog" aria-modal="true">${close?button('关闭','close','cross'):''}${html}</section>`;
  return el;
}
export function closeDialog(){$('#modal').hidden=true;$('#modal').replaceChildren()}
export function setHearts(container,n){
  for(let i=0;i<5;i++)container.children[i].classList.toggle('lost',i>=n);
}
export function text(selector,value){
  const el=typeof selector==='string'?$(selector):selector;
  if(el&&el.textContent!==String(value))el.textContent=value;
}
export function paintVars(i){const a=DRIVERS[i];return `--driver:${a.color};--deep:${a.dark};--pale:${a.light}`}
export const carImg=(index,cls='')=>`<img class="carImage ${cls}" draggable="false" src="${asset('assets/car'+index+'.webp')}" alt="${CARS[index].name}">`;
export const brand=`<strong class="brand"><span>飞驰<i>小队</i></span><small>晴 湾 岛</small></strong>`;
export const carPicker=list=>list.map((c,i)=>`<button class="carTile" data-car="${i}">${carImg(i)}<span>${c.short}</span></button>`).join('');
export const slots=(cars,online)=>DRIVERS.map((a,i)=>`<button class="driverTile ${online[i]?'online':''}" style="${paintVars(i)}" data-slot="${i}">
  <span class="driverTop"><i>${avatar(i)}</i><span>${a.name}</span><em>${i?(online[i]?'手机已连':'电脑陪玩'):'本机'}</em></span>
  <div class="seatPhoto">${carImg(cars[i])}</div>
  <strong>${CARS[cars[i]].short}${ico('swap')}</strong>
</button>`).join('');
export function hostPage(cars,colors){
  return `<div class="pit"></div>
  <canvas id="road"></canvas><canvas id="marks"></canvas>
  <div id="sceneTouch"></div>
  <div id="lobby" class="layer">
    <header class="headbar">${brand}
      <div class="utilities">
        ${button('玩法说明','help','help')}${button('声音','audio','speaker')}${button('全屏','full','full')}
        <button id="roomBtn"><canvas id="smallQR" hidden></canvas>${ico('pad')}<span><b>手机加入</b><em id="roomLabel">连接房间中</em></span>${ico('arrow')}</button>
      </div>
    </header>
    <section class="modeDock">
      <header>${ico('wheel')}<b>选择玩法</b></header>
      <div class="modes">${Object.entries(MODES).map(([k,v])=>`<button class="mode" data-mode="${k}"><i>${artIcon(k)}</i><span><b>${v.name}</b><em>${v.tag}</em></span><s>${ico('check')}</s></button>`).join('')}</div>
      <div class="extraRow">
        <button id="protection" role="switch" aria-checked="false">${artIcon(1)}<span>不淘汰保护</span><i></i></button>
        <div id="modeHint" hidden></div>
      </div>
      <button class="primary" id="start">开始游戏 ${ico('play')}</button>
    </section>
    <div class="carLabel">
      <button class="carTitle" id="moreCar"><span><b id="featuredCar">${CARS[cars[0]].name}</b><small>点击换车 · 拖动看车</small></span>${ico('garage')}</button>
      ${button('鸣笛','demoHorn','horn')}
    </div>
    <div class="seats"></div>
  </div>
  <section id="garage" class="layer" hidden>
    <div id="garageHead">${button('返回大厅','garageBack','back')}<span id="driverSelect"></span><button class="primary" id="choose">选这辆 ${ico('check')}</button></div>
    <div class="exhibit"><h2 id="modelName"></h2><p id="modelNote"></p></div>
    <div class="tools">${button('自动旋转','rotateCar','spin')}${button('放大','zoomIn','plus')}${button('缩小','zoomOut','minus')}${button('重置镜头','resetCam','retry')}${button('鸣笛','garageHorn','horn')}</div>
    <div id="palette">${colors.map((c,i)=>`<button data-paint="${i}" aria-label="${['原厂色','红','橙','黄','绿','蓝','紫','粉','白','黑'][i]}" style="--paint:${i?'#'+c.toString(16).padStart(6,'0'):'conic-gradient(#ef4937,#ffd139,#13cdb6,#007cff,#ad41ef,#ef4937)'}">${ico('check')}</button>`).join('')}</div>
    <div class="rack">${button('上一辆','prevCar','back')}<div class="carTiles">${carPicker(CARS)}</div>${button('下一辆','nextCar','back')}</div>
  </section>
  <div id="modelProgress" hidden><i></i>正在装载车辆</div>
  <section id="battlefield" class="layer" hidden>
    <div id="hud">
      <div id="racers">${DRIVERS.map((d,i)=>`<div data-racer="${i}" class="racer" style="${paintVars(i)}">
        <i>${avatar(i)}</i><div><strong>${d.name}<em></em></strong><span class="hearts">${hearts()}</span></div>
      </div>`).join('')}</div>
      <div id="mission"><b></b><small></small></div>
      <div class="gameBtns">${button('切换镜头','view','cam')}${button('暂停','pause','pause')}</div>
    </div>
    <div class="countdown" hidden></div>
    <div id="fringe" hidden></div>
    <div id="hostPad">${controls()}</div>
  </section>
  <section id="prize" class="layer" hidden>
    <div class="sparkles"></div><header><h1></h1><p></p></header>
    <div class="podium"></div><footer><button class="minor" id="return">${ico('home')} 回大厅</button><button class="primary" id="again">${ico('retry')} 再玩一局</button></footer>
  </section>`
}
export function mobilePage(){
  return `<section id="phone">
   <header class="padTop">
     <i id="padFace"></i>
     <div><strong id="padName">手柄</strong><span class="hearts">${hearts()}</span></div>
     <div id="padMode"><b></b><small></small></div>
     <span class="onlineInfo"><i></i><b id="padRoom"></b></span>
     ${button('手柄设置','padMenu','help')}
   </header>
   <section id="padLobby"><h1>挑一辆喜欢的车</h1>
     <div class="padCarRow">${button('上一辆','padPrev','back')}<div id="padCar"></div>${button('下一辆','padNext','back')}</div>
     <h2 id="padCarName"></h2><p id="padWait">等大屏开始游戏</p>
   </section>
   <div id="phonePad" hidden>${controls()}</div>
   <section id="padMessage" hidden><b></b><small></small></section>
  </section>`
}
export function help(){
  return `<h2>一起出发</h2><div class="helpBody">
    <p>先在 iPad 上点「手机加入」。两台手机依次扫码，各自选车。空座由电脑陪玩，随时可以加入。</p>
    <div class="guideModes">${Object.values(MODES).map(v=>`<div>${artIcon(v.glyph)}<p><b>${v.name}</b>${v.desc}</p></div>`).join('')}</div>
    <p>打开「不淘汰保护」，爱心用完会减速并恢复。收集宝箱和干扰对手能得星星，时间到时星星最多的小车获胜。</p>
    <h3>一个手指也能开车</h3><p>拖动摇杆即可开车，也可按住前进，点刹车停下。靠近宝箱自动拾取，点拾取能拿到稍远的箱子。点图标使用道具。</p>
    <div class="guideItems">${ITEMS.map((obj,i)=>`<div>${artIcon(i)}<p><b>${obj.label}</b>${obj.tip}</p></div>`).join('')}</div>
    <p>想看近景，点右上角相机。再点可换车或回到全图。倾斜转向需要支持的设备和 HTTPS，请先握稳，再点「倾斜」。</p>
    <p>使用电脑时，方向键或 WASD 控制摇杆，G 前进，空格刹车，数字 1 到 4 使用道具，E 拾取，H 鸣笛，P 暂停。</p>
    <button id="creditsBtn" class="minor">作品与素材署名</button>
  </div>`
}
