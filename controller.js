import {ico,artIcon} from './icons.js';
import {clamp,ITEMS} from './world.js';
import {blank} from './sim.js';
export function controls(){
  return `<div class="drivepad">
    <div class="steerPad">
      <button type="button" aria-label="切换倾斜转向" class="optionKey tilt" aria-pressed="false">${ico('tilt')}<span>倾斜</span></button>
      <div class="stick" aria-label="摇杆" role="application">
        <i class="ticks"></i><div class="knob">${ico('wheel')}</div>
      </div>
      <button type="button" class="optionKey horn" aria-label="鸣笛" data-act="horn">${ico('horn')}<span>鸣笛</span></button>
    </div>
    <div class="pack">
      <div class="items">
        ${[0,1,2,3,'pick'].map(k=>`<button type="button" data-act="${k}" class="item item-${k}" aria-label="${ITEMS[k]?.label||'拾取'}" style="--item:${ITEMS[k]?.color||'#0dc6b0'}"><span>${artIcon(k)}${k==='pick'?'':'<b></b>'}</span><em>${ITEMS[k]?.name||'拾取'}</em></button>`).join('')}
      </div>
      <span class="padHint"></span>
    </div>
    <div class="pedals">
      <button type="button" class="pedal brake" data-hold="brake" aria-label="刹车">${ico('stop')}<span>刹车</span></button>
      <button type="button" class="pedal gas" data-hold="go" aria-label="前进">${ico('go')}<span>前进</span></button>
    </div>
  </div>`
}
export class Controller{
  constructor(el,onMove,onAction,toast){
    this.el=el;this.move=onMove;this.act=onAction;this.toast=toast;this.live=false;
    this.active=new Map();this.keys=new Set();this.axis=[0,0];this.turn=0;this.tilt=false;
    this.tiltBtn=el.querySelector('.tilt');this.stick=el.querySelector('.stick');this.knob=el.querySelector('.knob');
    this.items=[...el.querySelectorAll('.item')];this.hint=el.querySelector('.padHint');this.pad=el.querySelector('.drivepad');
    this.tiltBtn.addEventListener('click',()=>this.useTilt());
    this.orient=e=>this.onTilt(e);this.tiltStamp=0;
    window.addEventListener('orientationchange',()=>{this.neutral=undefined;this.turn=0});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();this.neutral=undefined});
    window.addEventListener('pagehide',()=>this.reset());window.addEventListener('blur',()=>this.reset());
    this.pad.addEventListener('contextmenu',e=>e.preventDefault());
    this.pad.addEventListener('pointerdown',e=>this.down(e));
    this.pad.addEventListener('pointermove',e=>this.drag(e));
    for(const name of ['pointerup','pointercancel','lostpointercapture'])this.pad.addEventListener(name,e=>this.up(e));
    addEventListener('keydown',e=>this.keyboard(e,true));
    addEventListener('keyup',e=>this.keyboard(e,false));
  }
  setLive(v){
    if(v===this.live)return;
    this.live=v;this.reset();
    this.pad.classList.toggle('inactive',!v);
  }
  reset(){
    this.active.clear();this.keys.clear();this.axis=[0,0];this.turn=0;
    this.knob.style.transform='';this.stick.classList.remove('held');
    this.pad.querySelectorAll('.held').forEach(el=>el.classList.remove('held'));
    this.move(blank());
  }
  input(){
    const has=(...codes)=>codes.some(k=>this.keys.has(k));
    let [x,z]=this.axis;
    if(has('KeyA','ArrowLeft'))x=-1;if(has('KeyD','ArrowRight'))x=1;
    if(has('KeyW','ArrowUp'))z=-1;if(has('KeyS','ArrowDown'))z=1;
    const f={x,z,turn:this.turn,tilt:this.tilt&&Math.hypot(x,z)<.1,go:has('KeyG','ShiftLeft'),brake:has('KeyB','Space')};
    for(const o of this.active.values())if(o.hold)f[o.hold]=true;
    return f;
  }
  send(){if(this.live)this.move(this.input())}
  down(e){
    if(e.button!==0&&e.pointerType==='mouse')return;
    const node=e.target.closest('.stick,[data-act],[data-hold]');
    if(!node||!this.live)return;
    e.preventDefault();
    const hold=node.dataset.hold,act=node.dataset.act,stick=node===this.stick;
    if([...this.active.values()].some(v=>v.node===node))return;
    this.active.set(e.pointerId,{node,hold,stick});node.classList.add('held');
    try{node.setPointerCapture(e.pointerId)}catch{}
    if(act!==undefined)this.act(/^\d$/.test(act)?+act:act);
    if(stick)this.drag(e);
    if(hold)this.send();
  }
  drag(e){
    if(!this.active.get(e.pointerId)?.stick)return;
    const b=this.stick.getBoundingClientRect(),r=b.width*.33;
    let x=(e.clientX-b.left-b.width/2)/r,z=(e.clientY-b.top-b.height/2)/r;
    const d=Math.hypot(x,z);
    x/=Math.max(1,d);z/=Math.max(1,d);
    this.axis=d>.115?[x,z]:[0,0];
    this.knob.style.transform=`translate(${x*r}px,${z*r}px) rotate(${x*46}deg)`;
    this.send();
  }
  up(e){
    const o=this.active.get(e.pointerId);if(!o)return;
    this.active.delete(e.pointerId);o.node.classList.remove('held');
    if(o.stick){this.axis=[0,0];this.knob.style.transform=''}
    this.send();
  }
  keyboard(e,down){
    if(!this.live||e.metaKey||e.altKey||e.ctrlKey||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    const map={Digit1:0,Digit2:1,Digit3:2,Digit4:3,KeyE:'pick',KeyH:'horn',KeyF:2};
    if(e.code in map){if(down&&!e.repeat)this.act(map[e.code]);e.preventDefault();return}
    if(!/^(Arrow(Left|Right|Up|Down)|Key[WASDGB]|ShiftLeft|Space)$/.test(e.code))return;
    e.preventDefault();
    if(down)this.keys.add(e.code);else this.keys.delete(e.code);this.send();
  }
  disableTilt(text){
    window.removeEventListener('deviceorientation',this.orient);
    this.tilt=false;this.turn=0;this.neutral=undefined;this.tiltBtn.setAttribute('aria-pressed','false');
    this.tiltBtn.querySelector('span').textContent='倾斜';this.send();if(text)this.toast(text);
  }
  async useTilt(){
    if(this.tilt){this.disableTilt('已切回摇杆');return}
    const D=window.DeviceOrientationEvent;
    if(!isSecureContext){this.toast('倾斜转向需要 HTTPS，当前请用摇杆');return}
    if(!D){this.toast('这台设备没有方向传感器，请用摇杆');return}
    try{
      if(typeof D.requestPermission==='function'&&(await D.requestPermission())!=='granted')throw Error();
    }catch{this.toast('没有获得方向权限，摇杆仍然可用');return}
    this.tilt=true;this.tiltBtn.setAttribute('aria-pressed','true');this.turn=0;this.neutral=undefined;
    this.tiltBtn.querySelector('span').textContent='摇杆';this.tiltStamp=0;
    window.addEventListener('deviceorientation',this.orient);
    this.toast('平稳握住设备，按住前进，左右倾斜');
    setTimeout(()=>{if(this.tilt&&!this.tiltStamp)this.disableTilt('没有收到方向信号，已切回摇杆')},3400);
  }
  onTilt(e){
    if(!this.tilt||e.beta==null||e.gamma==null)return;
    const now=performance.now();
    if(now-this.tiltStamp<26)return;
    this.tiltStamp=now;
    const rad=Math.PI/180,orientation=(window.screen.orientation?.angle??window.orientation??0)*rad;
    const angle=(Math.sin(e.gamma*rad)*Math.cos(e.beta*rad)*Math.cos(orientation)+Math.sin(e.beta*rad)*Math.sin(orientation));
    this.neutral??=angle;const d=angle-this.neutral;
    const value=clamp((Math.abs(d)-.052)/.37,0,1)*Math.sign(d);
    this.turn+=.39*(value-this.turn);
    if(Math.abs(this.turn)<.03)this.turn=0;
    this.send();
  }
  update(data){
    if(!data?.bag)return;
    for(let i=0;i<4;i++){
      const item=this.items[i],v=data.bag[i],isActive=i===0&&data.boost||i===1&&data.shield||i===2&&data.waveCD;
      const count=item.querySelector('b');if(count.textContent!==String(v))count.textContent=v;
      item.classList.toggle('empty',!v&&!isActive);item.classList.toggle('inUse',!!isActive);
      item.classList.toggle('newItem',i===data.lastItem);
    }
    this.items[4].classList.toggle('near',!!data.near);
    const text=data.out?'歇一会儿，看看伙伴们':data.arrived?'停好啦，等队友集合':data.outside?'快回蓝圈里！':data.slow?'稍等一下，马上恢复':data.shield?'护盾已开启':data.near?'靠近宝箱，点拾取':data.mode==='team'?(data.unlocked?'到右上角的旗子集合':'按住前进帮你找路'):data.mode==='race'?'按住前进，左右换道':'拨动摇杆开车';
    if(this.hint.textContent!==text)this.hint.textContent=text;
    this.hint.classList.toggle('danger',!!data.outside);
  }
}
