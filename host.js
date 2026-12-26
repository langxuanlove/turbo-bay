import {T} from './kit.js';
import {Game,blank} from './sim.js';
import {DRIVERS,CARS,MODES,ITEMS,clamp} from './world.js';
import {Link,drawQR} from './net.js';
import {Direct} from './direct.js';
import {Pairing} from './pairing.js';
import {Controller} from './controller.js';
import {AudioFX} from './sound.js';
import {ico,button,avatar} from './icons.js';
import {Studio} from './studio.js';
import {colors} from './motors.js';
import {Arena} from './arena.js';
import {hostPage,slots,toast,dialog,closeDialog,$,$$,text,help,paintVars,setHearts,splash} from './ui.js';
import {creditHTML} from './credits.js';
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const copy=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>({mode:'battle',protection:false,cars:[1,0,2],paints:[0,0,0]});
function readPrefs(){
  try{
    const p=JSON.parse(localStorage.getItem('tb-config'));
    if(!p||!Object.keys(MODES).includes(p.mode)||p.cars.length!==3||p.paints.length!==3||!p.cars.every(i=>Number.isInteger(i)&&CARS[i])||!p.paints.every(v=>Number.isInteger(v)&&v>=0&&v<colors.length))return fresh();
    return {mode:p.mode,protection:!!p.protection,cars:p.cars,paints:p.paints};
  }catch{return fresh()}
}
export async function boot({direct,bundled}){
  const prefs=readPrefs(),app=$('#app');
  app.innerHTML=hostPage(prefs.cars,colors);
  const renderer=new T.WebGLRenderer({canvas:$('#road'),alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  const audio=new AudioFX(),studio=new Studio(renderer);
  const pad=new Controller($('#hostPad'),cmd=>game?.steer(0,cmd),act=>game?.action(0,act),toast);
  let game=null,arena=null,view='lobby',matchID=0,modelID=0,modalReturn='',previous=performance.now(),acc=0,time=0,sendAt=0,drawAt=0,statsAt=0;
  let online=[true,false,false],selected=0,draft=copy(prefs),matchDPR=1,textureReady=false,wake=null;
  const touch=$('#sceneTouch'),hud=$$('.racer'),stamps=[0,0,0],holding=[false,false,false];
  const link=direct?new Direct('host','',receive):new Link('host','',receive);
  const pairing=new Pairing(link,close);
  function switchView(next){
    view=next;app.dataset.view=view;
    for(const k of ['lobby','garage','play','prize'])$(k==='play'?'#battlefield':'#'+k).hidden=k!==view;
    touch.hidden=!['lobby','garage'].includes(view);
    $('#modelProgress').hidden=true;
    $('#marks').hidden=next!=='play';
    if(view!=='play')pad.setLive(false);
    if(!['lobby','garage'].includes(view)){++modelID;studio.leave()}
    resize();
  }
  function persist(){try{localStorage.setItem('tb-config',JSON.stringify(prefs))}catch{}}
  async function keepAwake(on){
    if(on&&navigator.wakeLock&&!wake&&!document.hidden){
      try{wake=await navigator.wakeLock.request('screen');wake.onrelease=()=>{wake=null}}catch{}
    }else if(!on&&wake){wake.release().catch(()=>{});wake=null}
  }
  function sendOne(i){
    if(!link.ready||!link.online[i])return;
    const data=game&&view!=='loading'?game.status(i):{
      phase:view==='loading'?'loading':'lobby',car:prefs.cars[i],mode:prefs.mode,protection:prefs.protection,hp:5
    };
    link.send({t:'sync',to:i,data});
  }
  function sync(){sendOne(1);sendOne(2)}
  function serverState(){
    const el=$('#smallQR');el.hidden=true;
    if(bundled){text('#roomLabel','本地练习');$('#roomBtn b').textContent='练习模式';return}
    if(!link.ready){text('#roomLabel','正在重连');return}
    const n=Number(online[1])+Number(online[2]);
    text('#roomLabel',direct?'同网直连 · '+n+'/2':'房间 '+link.code+' · '+n+'/2');
    text('#roomBtn b',n===2?'手柄就绪':'手机加入');
    if(link.padURL&&!direct&&n!==2){drawQR(el,link.padURL);el.hidden=false}
  }
  function refreshSeats(){
    $('#lobby .seats').innerHTML=slots(prefs.cars,online);
    text('#featuredCar',CARS[prefs.cars[0]].name);
  }
  function receive(m){
    if(m.t==='room'||m.t==='presence'||m.t==='lost'||m.t==='error'){
      if(m.t==='error'){
        if(m.reason==='replaced')toast('房间已在另一页打开，请使用新页面',4500);
        else toast('房间暂不可用，仍可和电脑玩');
      }
      const before=online;
      online=m.t==='lost'||m.t==='error'?[true,false,false]:[true,!!link.online[1],!!link.online[2]];
      for(let i=1;i<=2;i++)if(before[i]!==online[i]){
        const name=DRIVERS[i].name;
        stamps[i]=performance.now();holding[i]=false;
        if(game){game.setBot(i,!online[i]);game.steer(i,blank())}
        if(online[i]){toast(name+'的手柄已连接');audio.play('pickup')}
        else if(game&&!game.result)toast(name+' 暂时离线，电脑帮忙开车');
        if(online[i]&&view==='garage'&&selected===i){selected=0;redrawGarage()}
      }
      serverState();refreshSeats();pairing.refresh();sync();
    }else if(m.t==='pairFailed'){toast('暂时连不上，请点「同网辅助配对」试试',3600);pairing.refresh()}
    else if(m.t==='key'&&m.data&&typeof m.data==='object'){
      const i=m.slot,d=m.data;
      if(i!==1&&i!==2)return;
      if(d.hello){sendOne(i);return}
      if((view==='lobby'||view==='garage')&&Number.isInteger(d.car)&&CARS[d.car]){
        prefs.cars[i]=draft.cars[i]=d.car;prefs.paints[i]=draft.paints[i]=0;persist();refreshSeats();sendOne(i);return;
      }
      if(view==='play'&&game&&!game.paused&&online[i]){
        if(d.cmd&&typeof d.cmd==='object'){
          game.steer(i,d.cmd);stamps[i]=performance.now();holding[i]=true;
        }
        if(d.act!==undefined)game.action(i,d.act);
      }
    }
  }
  function close(){
    pairing.close();closeDialog();const before=modalReturn;modalReturn='';
    if(before==='pause'&&view==='play'&&game.paused)pauseMenu();
  }
  function showPair(){
    if(bundled){
      dialog('<h2>本地练习</h2><p>在这里可以和两位电脑伙伴玩。想让手机加入，请打开 GitHub 网页版，或在 Mac 上双击「启动游戏.command」，再让 iPad 扫码。</p>');
      return;
    }
    if(view==='play')modalReturn='pause';
    pairing.show();
  }
  function config(){
    $$('.mode').forEach(el=>{
      const on=el.dataset.mode===prefs.mode;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));
    });
    const b=prefs.mode==='battle';
    $('#protection').hidden=!b;$('#modeHint').hidden=b;
    $('#protection').setAttribute('aria-checked',String(prefs.protection));
    text('#modeHint',prefs.mode==='race'?'两圈 · 自动过弯 · 只减速':'开 8 个箱子 · 赶走 5 个机器人');
    persist();sync();
  }
  async function model(index,paint,snap=false){
    const token=++modelID;
    const timer=setTimeout(()=>{if(token===modelID)$('#modelProgress').hidden=false},375);
    const ok=await studio.select(index,paint,snap);
    clearTimeout(timer);
    if(token!==modelID||!ok)return;
    $('#modelProgress').hidden=true;studio.paint(view==='garage'?draft.paints[selected]:prefs.paints[0]);
    studio.draw(0,time,true);textureReady=true;
    if(!studio.model.userData.licensed&&CARS[index].asset)toast('网络较慢，当前显示备用车模');
  }
  function redrawGarage(){
    const index=draft.cars[selected],info=CARS[index];
    $('#driverSelect').innerHTML=DRIVERS.map((a,i)=>`<button data-owner="${i}" class="${selected===i?'active':''}" ${i&&online[i]?'disabled':''}>${avatar(i)}${a.name}</button>`).join('');
    text('#modelName',info.name);text('#modelNote',info.tip);$('#rotateCar').classList.remove('active');
    $('#palette').hidden=index===7;
    $$('#palette button').forEach((el,i)=>el.classList.toggle('active',i===draft.paints[selected]));
    $$('.carTile').forEach((el,i)=>{el.classList.toggle('active',i===index);if(i===index)el.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})});
    model(index,draft.paints[selected]);
  }
  function openGarage(i){
    if(i!==0&&online[i]){toast('这位车手可以直接在手机上选车');return}
    draft=copy(prefs);selected=i;switchView('garage');redrawGarage();
  }
  function cycle(index){
    draft.cars[selected]=index;draft.paints[selected]=prefs.cars[selected]===index?prefs.paints[selected]:0;
    redrawGarage();
  }
  async function lobby(){
    matchID++;modalReturn='';close();game=null;
    arena?.unload();audio.motor();keepAwake(false);
    selected=0;switchView('lobby');refreshSeats();config();serverState();
    await model(prefs.cars[0],prefs.paints[0],true);
    splash(false);
  }
  function resize(){
    const rect=app.getBoundingClientRect(),w=rect.width,h=rect.height;
    if(w<1||h<1)return;
    const wide=w>h*1.1;
    const dpr=Math.min(window.devicePixelRatio||1,view==='play'?1.58:2,Math.sqrt((view==='play'?1850000:2740000)/(w*h)));
    renderer.setPixelRatio(dpr*(view==='play'?matchDPR:1));renderer.setSize(w,h,false);
    if(view==='play'&&arena){
      const top=$('#hud').getBoundingClientRect().bottom-.5,bottom=h-$('#hostPad').getBoundingClientRect().top;
      arena.resize({width:w,height:h,top,bottom});drawAt=0;
      if(game?.paused&&arena.fleet.length)arena.render(game,0,time);
      return;
    }
    const f=view==='prize'?{cx:.5,cy:.461,w:wide?.31:.49,h:.379}:view==='garage'?
      (wide?{cx:.488,cy:.447,w:.784,h:.474}:{cx:.46,cy:.421,w:.874,h:.42}):
      (wide?{cx:($('.modeDock').getBoundingClientRect().left/w)*.501,cy:.447,w:($('.modeDock').getBoundingClientRect().left/w)*.936,h:.454}:
      {cx:.502,cy:Math.min(.37,$('.carLabel').getBoundingClientRect().top/h*.61),w:.987,h:.384});
    studio.resize(f);
  }
  function setAudio(){
    for(const el of $$('#audio,#muteGame')){
      el.innerHTML=ico(audio.enabled?'speaker':'mute');el.setAttribute('aria-label',audio.enabled?'关闭声音':'打开声音');
    }
  }
  function onGesture(e){
    audio.unlock();if(e.target.closest('button:not(.item,.horn,.pedal,.tilt)'))audio.play('tap');
  }
  function pointer(){
    const fingers=new Map();let lastSep=0;
    touch.onpointerdown=e=>{
      if(e.button!==0&&e.pointerType==='mouse')return;
      const id=e.pointerId;fingers.set(id,{x:e.clientX,y:e.clientY});touch.setPointerCapture(id);
      studio.dragging=true;studio.velocity=0;
    };
    touch.onpointermove=e=>{
      const p=fingers.get(e.pointerId);if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(fingers.size===2){
        const [a,b]=[...fingers.values()];const sep=Math.hypot(a.x-b.x,a.y-b.y);
        if(lastSep&&view==='garage')studio.zoom(sep/lastSep);lastSep=sep;return;
      }
      studio.drag(dx,dy);$('#rotateCar').classList.remove('active');
    };
    const release=e=>{fingers.delete(e.pointerId);lastSep=0;studio.dragging=fingers.size>0};
    touch.onpointerup=touch.onpointercancel=touch.onlostpointercapture=release;
    touch.onwheel=e=>{if(view==='garage'){e.preventDefault();studio.zoom(e.deltaY>0?.925:1.081)}};
  }

  async function begin(){
    if(view==='loading')return;
    modalReturn='';close();const ticket=++matchID;
    keepAwake(true);audio.motor();acc=0;
    splash(true,'准备进入'+MODES[prefs.mode].name+'…');switchView('loading');
    const next=new Game({...prefs,bots:online.map((v,i)=>i>0&&!v)});game=next;holding.fill(false);sync();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(ticket!==matchID)return;
    try{
      arena??=new Arena(renderer,$('#marks'));
      if(!await arena.load(next,prefs.paints)||ticket!==matchID)return;
      matchDPR=1;switchView('play');updateHUD();
      arena.render(game,.16,time);splash(false);sync();
      previous=performance.now();acc=0;drawAt=0;statsAt=0;
    }catch(e){
      console.error(e);await lobby();toast('赛场没能载入，请刷新网页后再试',5200);
    }
  }
  function pauseMenu(){
    if(!game||view!=='play'||game.result)return;
    game.pause(true);pad.setLive(false);audio.motor();sync();modalReturn='';
    dialog(`<h2>休息一下</h2><p>${MODES[game.mode].name}　·　${fmt(game.clock)}</p>
      <button class="primary" id="resume">${ico('play')} 继续游戏</button>
      <div class="row"><button class="minor" id="restart">${ico('retry')} 重新开局</button><button class="minor" id="home">${ico('home')} 回大厅</button></div>
      <div class="row"><button class="minor" id="addPad">${ico('pad')} 手机加入</button>${button('声音','muteGame','speaker')}${button('规则','rulesGame','help')}</div>`,'pauseSheet',false);
    setAudio();
  }
  function resume(){
    if(!game||view!=='play'||!game.paused)return;
    pairing.close();closeDialog();modalReturn='';game.pause(false);previous=performance.now();acc=0;sync();
    keepAwake(true);updateHUD();
  }
  function cycleCam(){
    if(!game||game.paused||game.phase!=='play')return;
    let i=arena.focus;
    do{i=i===2?-1:i+1}while(i>=0&&game.players[i].out);
    arena.view(i,game);
    $('#view').innerHTML=ico(i===2?'map':'cam');
    toast(i<0?'全岛视角':DRIVERS[i].name+(game.mode==='race'?' · 跟车镜头':' · 近景'),1200);
  }
  function count(label='',word=false){
    const c=$('.countdown');c.hidden=!label;c.classList.toggle('word',word);
    if(c.textContent!==label){c.replaceChildren();if(label){const span=document.createElement('span');span.textContent=label;c.append(span)}}
  }
  function updateHUD(){
    if(!game)return;
    const p=game.players[0],s=game.status(0),race=game.mode==='race',team=game.mode==='team';
    pad.setLive(!game.paused&&game.phase!=='end'&&!p.out&&!p.arrived);pad.update(s);
    $('#fringe').hidden=!s.outside||p.out;
    for(const [i,el]of hud.entries()){
      const a=game.players[i];setHearts(el.querySelector('.hearts'),a.hp);
      el.classList.toggle('out',a.out);el.classList.toggle('outside',a.outside>0&&!a.out);
      text(el.querySelector('em'),a.out?'观战':a.arrived?'到啦':a.shield?'护盾':race?'第'+game.status(i).rank+'名':!team&&game.protection?'★ '+a.points:game.bots[i]?'电脑':i?'手机':'我');
    }
    let line1,line2;
    if(race){
      line1='第 '+p.lap+' / 2 圈';line2=fmt(game.clock)+' · '+(arena.focus<0?'环岛竞速':DRIVERS[arena.focus].name+'视角');
    }else if(team){
      line1=game.unlocked?'到右上角集合！':'宝箱 '+Math.min(8,game.crates)+'/8';
      line2=game.unlocked?'已到 '+game.players.filter(a=>a.arrived).length+'/3':'机器人 '+Math.min(5,game.cleared)+'/5';
    }else{
      line1=(game.ring.shrinking?'蓝圈变小中':'安全信号圈')+' '+fmt(Math.ceil(game.ring.left));
      line2=game.protection?'不淘汰 · 收集星星':p.out?'观战中':game.ring.shrinking?'快到蓝圈里':Math.ceil(game.ring.next)+' 秒后缩圈';
    }
    text('#mission b',line1);text('#mission small',line2);
    if(game.phase==='count')count(String(Math.min(3,Math.ceil(game.count))));
    else if(game.phase==='play'&&game.clock<.74)count('出发！',true);
    else count();
  }
  function finishGame(){
    pad.setLive(false);audio.motor();sync();keepAwake(false);arena.unload();
    const k=game.result.winner,team=k===-1,stars=game.result.reason==='stars';
    switchView('prize');studio.award();studio.draw(0,time,true);
    text('#prize h1',team?'小队一起赢啦！':DRIVERS[k].name+' 夺冠啦！');
    text('#prize p',team?'三位小伙伴全部到达终点':MODES[game.mode].name+' · '+(stars?'星星最多 · ':'')+fmt(game.clock));
    $('.podium').innerHTML=game.players.map(p=>`<div style="${paintVars(p.id)}" class="medal ${team||p.id===k?'winner':''}">${avatar(p.id)}${DRIVERS[p.id].name} <b>${stars?'★ '+p.points:team?'到达':p.id===k?'冠军':'好样的'}</b></div>`).join('');
    $('.sparkles').innerHTML=Array.from({length:68},(_,i)=>`<i style="left:${Math.random()*100-5}%;background:${['#fed441','#74f7f8','#ff6e62','#7df597','#f8f8ff'][i%5]};animation-delay:${-Math.random()*4}s;animation-duration:${2+Math.random()*2}s"></i>`).join('');
    $('#view').innerHTML=ico('cam');
  }
  function feedback(){
    for(const e of game.events){
      audio.play(e);arena.event(e);
      const name=DRIVERS[e.id]?.name;
      const msg=({
        shrink:'蓝圈正在变小，往中间开',out:name+' 的小车暂时退场，等待下一局',
        unlocked:'太棒了！去右上角的旗子集合',arrive:name+' 已经到啦',rescue:name+' 的小车稍微休息一下',land:'落地啦，去找宝箱！'
      })[e.type];
      if(msg)toast(msg,e.type==='out'?3250:1930);
      if(e.id===0){
        if(e.type==='empty')toast('去找一个'+ITEMS[e.act].label+'吧',1320);
        if(e.type==='full')toast('爱心已经满啦',1250);
        if(e.type==='outside')toast('小橘，快开回蓝圈里！',1600);
        if(e.type==='scoop'&&!e.got)toast('再靠近一点试试',950);
      }
    }
    game.events.length=0;
    if(game.result)finishGame();
  }
  let slow=0,observed=0,sampled=0;
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=Math.max(0,(now-previous)/1000),dt=Math.min(.119,elapsed);previous=now;
    if(document.hidden)return;
    if(view==='play'&&game&&!game.paused&&arena?.fleet.length){
      time+=dt;
      for(let i=1;i<3;i++)if(holding[i]&&now-stamps[i]>710){game.steer(i,blank());holding[i]=false}
      acc+=Math.min(elapsed,.28);
      while(acc>=1/60){game.step();acc-=1/60}
      feedback();if(view!=='play')return;
      if(now>=statsAt){statsAt=now+62;updateHUD();audio.motor(game.players[0].out?0:game.players[0].speed,game.players[0].car)}
      if(now>=sendAt){sendAt=now+82;sync()}
      if(now>=drawAt){
        drawAt=now+1000/65;arena.render(game,dt,time);
        if(game.phase==='play'&&elapsed<.35){observed+=elapsed;sampled++}
        if(sampled>40){
          if(observed/sampled>1/27)slow++;else slow=0;
          if(slow>=2&&matchDPR>.72){matchDPR*=.82;resize();slow=0}
          sampled=0;observed=0;
        }
      }
    }else if(['lobby','garage','prize'].includes(view)){
      time+=dt;
      if((view==='lobby'||view==='garage')&&now>=sendAt){sync();sendAt=now+1250}
      if(view==='prize'&&now>=sendAt){sync();sendAt=now+1500}
      if(view==='prize'||studio.dirty||studio.enter<1||studio.spin||Math.abs(studio.velocity)>.009)studio.draw(dt,time);
    }
  }
  function fullscreen(){
    if(document.fullscreenElement)document.exitFullscreen?.();
    else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('这个浏览器暂时不允许全屏'));
    else toast('请将设备横过来，使用更宽的画面');
  }
  function describe(){
    if(view==='play')modalReturn='pause';
    dialog(help(),'help');
  }
  function click(e){
    const el=e.target.closest('button');
    if(!el){if(e.target===$('#modal')&&$('#close'))close();return}
    const d=el.dataset,id=el.id;
    if(d.slot!==undefined)return openGarage(+d.slot);
    if(d.mode!==undefined){prefs.mode=d.mode;config();return}
    if(d.car!==undefined)return cycle(+d.car);
    if(d.paint!==undefined){
      draft.paints[selected]=+d.paint;
      $$('#palette button').forEach((v,i)=>v.classList.toggle('active',i===+d.paint));
      studio.paint(+d.paint);return;
    }
    if(d.owner!==undefined){selected=+d.owner;redrawGarage();return}
    switch(id){
      case 'close':close();break;
      case 'help':case 'rulesGame':describe();break;
      case 'creditsBtn':dialog(creditHTML()+'<button class="minor" id="help">返回玩法</button>','help');break;
      case 'roomBtn':case 'addPad':showPair();break;
      case 'audio':case 'muteGame':audio.toggle();setAudio();break;
      case 'full':fullscreen();break;
      case 'moreCar':openGarage(0);break;
      case 'prevCar':cycle((draft.cars[selected]+CARS.length-1)%CARS.length);break;
      case 'nextCar':cycle((draft.cars[selected]+1)%CARS.length);break;
      case 'demoHorn':case 'garageHorn':audio.play({type:'horn',train:(view==='garage'?draft.cars[selected]:prefs.cars[0])===0});break;
      case 'rotateCar':studio.spin=!studio.spin;el.classList.toggle('active',studio.spin);break;
      case 'zoomIn':studio.zoom(1.16);break;
      case 'zoomOut':studio.zoom(.85);break;
      case 'resetCam':studio.reset();$('#rotateCar').classList.remove('active');break;
      case 'choose':
        for(let i=0;i<3;i++)if(!i||!online[i]){prefs.cars[i]=draft.cars[i];prefs.paints[i]=draft.paints[i]}
        persist();lobby();break;
      case 'garageBack':lobby();break;
      case 'protection':prefs.protection=!prefs.protection;config();break;
      case 'start':case 'again':case 'restart':begin();break;
      case 'pause':pauseMenu();break;
      case 'resume':resume();break;
      case 'return':case 'home':lobby();break;
      case 'view':cycleCam();break;
    }
  }
  pointer();setAudio();
  document.addEventListener('pointerdown',onGesture,{capture:true});
  document.addEventListener('click',click);
  document.addEventListener('keydown',e=>{
    if(e.repeat||(/INPUT|TEXTAREA/.test(e.target.tagName)&&e.key!=='Escape'))return;
    audio.unlock();
    if(!$('#modal').hidden&&$('#close')&&e.key!=='Escape')return;
    if(e.key==='Escape'&&$('#close'))close();
    else if(e.key==='Escape'&&view==='garage')lobby();
    else if((e.code==='KeyP'||e.key==='Escape')&&view==='play')game.paused?resume():pauseMenu();
    else if(e.code==='KeyC'&&view==='play')cycleCam();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(view==='play'&&!game.paused)pauseMenu();
      if(pairing.scanner.stream){pairing.scanner.stop();pairing.refresh()}
      audio.motor();
    }else{previous=performance.now();studio.dirty=true;sync()}
  });
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(view==='play')pauseMenu();toast('画面恢复中，请稍等',3000)});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{studio.dirty=true;resize()});
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(app);
  if(!document.documentElement.requestFullscreen)$('#full').hidden=true;
  requestAnimationFrame(frame);await lobby();
}
