import {CARS,DRIVERS,MODES} from './world.js';
import {ico,avatar} from './icons.js';
import {Controller} from './controller.js';
import {Link,drawQR} from './net.js';
import {Direct} from './direct.js';
import {blank} from './sim.js';
import {mobilePage,toast,splash,dialog,closeDialog,paintVars,carImg,$,text,setHearts} from './ui.js';
export async function boot({direct,offer,code}){
  document.body.classList.add('handheld');
  $('#app').innerHTML=mobilePage();
  let link,online=false,slot=0,car=-1,current=blank(),view=null,last=0,changed=false,waiting=false,failure=false;
  function sendMove(cmd){
    current=cmd;changed=true;
    if(!cmd.go&&!cmd.brake&&Math.abs(cmd.turn)+Math.abs(cmd.x)+Math.abs(cmd.z)<.001)flush();
  }
  function flush(){
    if(!link?.ready||!online)return;
    if(link.send({t:'key',data:{cmd:current}})){changed=false;last=performance.now()}
  }
  const ctrl=new Controller($('#phonePad'),sendMove,act=>link.send({t:'key',data:{act}}),toast);
  setInterval(()=>{
    if(online&&link.ready&&ctrl.live&&(changed||performance.now()-last>180))flush();
  },33);
  function message(title='',sub=''){
    if(!online)$('#padMessage').classList.remove('prefire');
    $('#padMessage').hidden=!title;text('#padMessage b',title);text('#padMessage small',sub);
  }
  function displayCar(index){
    if(index===car)return;car=index;
    $('#padCar').innerHTML=carImg(index);text('#padCarName',CARS[index].name);
  }
  function state(a){
    if(!a||!CARS[a.car]||!MODES[a.mode])return;
    view=a;online=true;waiting=false;
    const lobby=a.phase==='lobby';
    $('#padLobby').hidden=!lobby;$('#phonePad').hidden=lobby;
    const mode=MODES[a.mode];
    text('#padMode b',mode.name);
    text('#padMode small',lobby?mode.tag:a.mode==='race'?`第 ${a.lap} 圈 · 第 ${a.rank} 名`:a.mode==='team'?(a.unlocked?'到旗子集合':`箱子 ${Math.min(8,a.crates)}/8 · 机器人 ${Math.min(5,a.cleared)}/5`):a.protection?`★ ${a.points}　还剩 ${a.left} 秒`:a.outside?'快回蓝圈里':'留在蓝圈里');
    setHearts($('#phone .hearts'),a.hp??5);
    displayCar(a.car);
    const ahead=a.phase==='count'||a.phase==='drop';
    $('#padMessage').classList.toggle('prefire',ahead&&!a.paused);
    ctrl.setLive((ahead||a.phase==='play')&&!a.paused&&!a.out&&!a.arrived&&$('#modal').hidden);
    if(!lobby)ctrl.update(a);
    if(a.phase==='end'){
      message(a.result.reason==='team'?'小队一起赢啦！':a.result.winner===slot?'你是冠军！':'小车真棒！','看大屏领奖，等下一局');
    }else if(a.paused)message('休息一下','等大屏继续');
    else if(a.out)message('歇一会儿','你的小车暂时退场，等待下一局');
    else if(a.arrived)message('到终点啦！','看看其他伙伴到哪里了');
    else if(a.phase==='count')message(String(Math.min(3,a.count)),'可以先按住前进');
    else if(a.phase==='drop')message('降落中','落地就能开车啦');
    else if(a.phase==='loading')message('正在出发','请看大屏');
    else message();
    splash(false);
  }
  function back(){
    link.close();
    if(!direct)location.replace('./join');
    else{closeDialog();message('手柄已退出','请重新扫描大屏上的新二维码');$('#padLobby').hidden=true;$('#phonePad').hidden=true}
  }
  const reason={
    full:'两个手柄都有小伙伴了，请大屏先腾出座位。',missing:'找不到这个房间，请检查房间号，或重新扫码。',
    removed:'大屏已断开这个手柄。',replaced:'手柄已在另一个页面打开。',closed:'房间已关闭。请重新扫描大屏二维码。',
    disconnected:'连接已断开，请在大屏上生成新二维码，再重新扫码。',offer:'配对码已失效或局域网不可用。请在大屏上刷新配对码，用浏览器重新扫码。'
  };
  function receive(m){
    if(m.t==='reply'){
      if(link.ready)return;
      dialog(`<h2>让 iPad 扫这个码</h2><canvas id="replyCode"></canvas><p>在 iPad 点「扫手机回执」，对准这个码。<br>成功后会自动出现手柄。</p><button id="copyReply" class="subtle">复制回执文字</button>`,'reply',false);
      drawQR($('#replyCode'),m.reply);splash(false);
      setTimeout(()=>{if($('#replyCode'))text('.reply p','如果大屏已扫过回执仍未连接，请在大屏点「同网辅助配对」，再用手机扫新码。')},24000);
      $('#copyReply').onclick=async()=>{try{await navigator.clipboard.writeText(m.reply);toast('已复制，可粘贴到大屏')}catch{toast('请使用 iPad 扫码')}};
    }else if(m.t==='room'){
      failure=false;slot=m.slot;$('#phone').style.cssText=paintVars(slot);
      text('#padName',DRIVERS[slot].name);$('#padFace').innerHTML=avatar(slot);text('#padRoom',m.code);document.title=DRIVERS[slot].name+'的手柄 · 飞驰小队';
      if($('#replyCode'))closeDialog();
      message('手柄已连接','等大屏送来消息');splash(false);
    }else if(m.t==='presence'){
      if(!m.online[0]){online=false;ctrl.setLive(false);message('大屏正在重连','请把大屏切回游戏页面')}
      else if(!online){online=true;waiting=true;link.send({t:'key',data:{hello:true}})}
    }else if(m.t==='state')state(m.data);
    else if(m.t==='lost'){
      online=false;ctrl.setLive(false);message('正在重连','请保持连接同一个 Wi-Fi');splash(false);
    }else if(m.t==='error'){
      failure=true;online=false;ctrl.setLive(false);splash(false);closeDialog();
      dialog(`<h2>手柄还没连上</h2><p>${reason[m.reason]||'请返回大屏重新扫码。'}</p>${direct?'':'<button class="primary" id="reconnect">重新连接</button><button class="minor" id="otherRoom">输入房间号</button>'}`,'',false);
      if(!direct){$('#reconnect').onclick=()=>location.reload();$('#otherRoom').onclick=()=>location.replace('./join')}
    }
  }
  function cycle(n){
    if(!online||view?.phase!=='lobby')return;
    const index=(car+n+CARS.length)%CARS.length;
    displayCar(index);link.send({t:'key',data:{car:index}});
  }
  $('#padPrev').onclick=()=>cycle(-1);$('#padNext').onclick=()=>cycle(1);
  $('#padMenu').onclick=()=>{
    if(failure)return;
    ctrl.setLive(false);
    dialog(`<h2>我的手柄</h2><p>眼睛看大屏，手指拨摇杆。也能按住前进，再点加速、护盾或冲击波。横过来握更舒服。</p><button class="primary" id="resumePad">回到手柄</button><button class="minor" id="exitPad">退出座位</button>`,'',false);
    $('#resumePad').onclick=()=>{closeDialog();if(view&&online)state(view)};
    $('#exitPad').onclick=back;
  };
  splash(true,direct?'正在生成回执码…':'正在连接大屏…');
  link=direct?new Direct('join',offer,receive):new Link('join',code,receive);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&link.ready)link.send({t:'key',data:{hello:true}})});
  setInterval(()=>{if(waiting&&online&&link.ready)link.send({t:'key',data:{hello:true}})},1200);
  setTimeout(()=>{if(!failure&&!link.ready&&!$('#replyCode')){splash(false);message('还在连接','检查 Wi-Fi，再扫一次大屏码')}},11000);
}
