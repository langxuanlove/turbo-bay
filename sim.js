import {clamp,mix,pt,wrap,face,dist,inside,clearPath,pushDisc,rng,PI,TAU,MAX_HP,CARS,DRIVERS,ITEMS,LAP,LAPS,trackAt,boxPoints,parking,hazards,finish,solids} from './world.js';

export const blank=()=>({x:0,z:0,turn:0,go:false,brake:false,tilt:false});
const timers=['hurt','slow','boost','shield','waveCD','hornCD','scoopCD','bonkCD','safe','oilCD','assistCD','stun'];
const lapTime=LAPS*LAP;
// [radius, half spine] measured against the 3D meshes of both detail levels,
// including spinning wheels, side mirrors, front bumpers and the train's rear step.
export const hulls=[
  [1.37,3.12],[1.48,1.72],[1.4,1.9],[1.35,1.77],[1.33,1.88],[1.4,1.91],
  [1.45,1.63],[1.34,1.77],[1.62,2.68],[1.69,2.54],[1.27,2.25]
];
function player(id,car){
  const p={id,car,x:0,z:0,a:0,speed:0,vx:0,vz:0,kx:0,kz:0,points:0,hp:MAX_HP,bag:[1,1,2,0],
    out:false,arrived:false,air:0,fall:0,outside:0,meters:0,lane:0,wanted:0,lap:1,hitWall:0,spin:0,
    r:hulls[car][0],half:hulls[car][1],
    ai:{time:0,stale:0,past:pt(0,0),goal:null,path:[],decision:0,dodge:0,reversing:0,jams:0},lastItem:-1,itemTime:-5,protectedLoss:0};
  for(const k of timers)p[k]=0;return p;
}
function at(p,d){return pt(p.x+Math.cos(p.a)*d,p.z+Math.sin(p.a)*d)}
function closest(p,q){
  const c=Math.cos(p.a),s=Math.sin(p.a);
  const u=clamp((q.x-p.x)*c+(q.z-p.z)*s,-p.half,p.half);
  return pt(p.x+c*u,p.z+s*u);
}
// Verify the final pose independently: opposite wall corrections can cancel
// numerically even when a long vehicle is still pinned between two obstacles.
export function intrusion(p){
  const reach=p.half+p.r+.11;
  const left=at(p,-p.half),right=at(p,p.half);
  let max=0;
  for(const point of [left,right]){
    const q={...point};if(pushDisc(q,p.r,[]))max=Math.max(max,dist(q,point));
  }
  for(const b of solids){
    const w=b.w*.5,h=b.d*.5;
    if(Math.abs(p.x-b.x)>w+reach||Math.abs(p.z-b.z)>h+reach)continue;
    const test=point=>{
      const x=Math.max(0,Math.abs(point.x-b.x)-w),z=Math.max(0,Math.abs(point.z-b.z)-h);
      if(x*x+z*z<p.r*p.r)max=Math.max(max,p.r-Math.hypot(x,z));
    };
    test(left);test(right);
    for(const u of [-w,w])for(const v of [-h,h])test(closest(p,pt(b.x+u,b.z+v)));
  }
  return max;
}
export function resolveScenery(p){
  let hits=0;
  const reach=p.half+p.r+.2;
  for(let i=0;i<6;i++){
    let n=0;
    const test=v=>{
      const x=v.x,z=v.z;
      if(pushDisc(v,p.r+.05,[])){p.x+=v.x-x;p.z+=v.z-z;n++}
    };
    test(at(p,-p.half));test(at(p,p.half));
    for(const r of solids){
      const hw=r.w*.5,hz=r.d*.5;
      if(Math.abs(p.x-r.x)>hw+reach||Math.abs(p.z-r.z)>hz+reach)continue;
      // The closest point is either a spine endpoint or the projection of a corner.
      const verts=[at(p,p.half),at(p,-p.half)];
      for(const ix of [-hw,hw])for(const iz of [-hz,hz])verts.push(closest(p,pt(r.x+ix,r.z+iz)));
      let overlap=0,dx=0,dz=0;
      for(const v of verts){
        const x=v.x,z=v.z;
        if(!pushDisc(v,p.r+.05,[r]))continue;
        const d=(v.x-x)**2+(v.z-z)**2;
        if(d>overlap){overlap=d;dx=v.x-x;dz=v.z-z}
      }
      if(overlap>1e-12){p.x+=dx;p.z+=dz;n++}
    }
    hits+=n;if(!n)break;
  }
  return hits;
}
function contact(p,q){
  const reach=p.r+q.r+.09;
  const span=reach+p.half+q.half;
  if(Math.abs(p.x-q.x)>span||Math.abs(p.z-q.z)>span)return;
  let d2=reach*reach,nx=0,nz=0;
  function check(u,v){
    const x=u.x-v.x,z=u.z-v.z,d=x*x+z*z;
    if(d<d2){d2=d;nx=x;nz=z}
  }
  for(const k of [-1,1]){
    const u=at(p,p.half*k),v=at(q,q.half*k);
    check(u,closest(q,u));check(closest(p,v),v);
  }
  if(d2>=reach*reach-1e-5)return;
  if(d2<1e-7){nx=p.x-q.x||1;nz=p.z-q.z}
  const n=Math.hypot(nx,nz)||1;
  return {nx:nx/n,nz:nz/n,d:reach-Math.sqrt(d2)};
}
// A visibility graph keeps computer drivers on the same passable routes as children.
let nodes;
function roadNodes(){
  if(nodes)return nodes;
  const raw=[];
  for(let i=0;i<24;i++)raw.push(trackAt(i*LAP/24));
  for(const z of [-20,-5.4,0,5,21])for(const x of [-39,-31,-24,-12,-5,1,6,11,23,31,39])raw.push(pt(x,z));
  raw.push(...boxPoints,pt(-5,10),pt(5,13),pt(-12,-11),pt(12,-10),pt(23,12),pt(0,0));
  nodes=raw.filter((v,i)=>!solids.some(r=>inside(v,r,2.05))&&!raw.slice(0,i).some(w=>dist(v,w)<1.1)).map(p=>({...p,links:[]}));
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
    const u=nodes[i],v=nodes[j],cost=dist(u,v);
    if(cost<35&&clearPath(u,v,2.02)){u.links.push([j,cost]);v.links.push([i,cost])}
  }
  return nodes;
}
function route(start,end){
  if(clearPath(start,end,1.87))return [end];
  const ns=roadNodes(),cost=ns.map(()=>Infinity),prev=new Int16Array(ns.length).fill(-1),used=new Set();
  for(let i=0;i<ns.length;i++)if(dist(ns[i],start)<31&&clearPath(start,ns[i],1.46))cost[i]=dist(start,ns[i]);
  let tail=-1,guess=Infinity,unclear=Infinity,near=-1;
  for(let it=0;it<ns.length;it++){
    let min=Infinity,k=-1;
    for(let i=0;i<ns.length;i++)if(!used.has(i)&&cost[i]<min){min=cost[i];k=i}
    if(k<0||min>=guess)break;
    used.add(k);
    const u=ns[k],d=dist(u,end);
    if(d<unclear){near=k;unclear=d}
    if(d+min<guess&&clearPath(u,end,1.55)){tail=k;guess=d+min}
    for(const [j,v] of u.links)if(cost[j]>min+v){cost[j]=min+v;prev[j]=k}
  }
  if(tail<0)tail=near;
  const a=[end];
  for(let i=tail;i>=0;i=prev[i])a.unshift(ns[i]);
  return a;
}
const broadcast=(g,type,p,extra={})=>g.events.push({type,id:p?.id??-1,x:p?.x??0,z:p?.z??0,...extra});
const active=p=>!p.out&&!p.arrived&&p.air<=0;
export function signal(t,protection=false){
  const scale=protection?106/143:1,stages=[[11,69],[49,37],[57,37],[90,18.5],[96,18.5],[128,6.5],[143,1.6]];
  let start=0,radius=69;
  for(const [s,r] of stages){
    const until=scale*s;
    if(t<=until)return {x:0,z:0,r:mix(radius,r,(t-start)/(until-start)),shrinking:r<radius,next:until-t,left:143*scale-t};
    radius=r;start=until;
  }
  return {x:0,z:0,r:1.6,shrinking:false,next:0,left:0};
}
export class Game {
  constructor({mode='battle',protection=false,cars=[0,1,2],seed=Date.now(),bots=[false,true,true]}={}){
    this.rand=rng(seed);this.mode=mode;this.protection=protection;
    this.bots=bots.slice();this.players=cars.map((c,i)=>player(i,c));this.controls=this.players.map(blank);
    this.phase='count';this.clock=0;this.count=3.2;this.paused=false;this.events=[];this.result=null;
    this.waves=[];this.boxes=[];this.robots=[];this.crates=0;this.cleared=0;this.unlocked=false;
    this.ring=signal(0,protection);this.touches={};this.beep=4;this.nextWave=6;this.uid=1;
    const race=mode==='race',team=mode==='team';
    this.players.forEach((p,i)=>{
      if(race){
        p.lane=p.wanted=[-4.15,0,4.15][i];
        Object.assign(p,trackAt(-4.5,p.lane));p.bag=[1,1,1,0];
      }else{
        const start=(team?[[-37,28,0],[-26,26,0],[-16,30,0]]:[[-33,1,0],[33,1,PI],[0,-27,PI/2]])[i];
        [p.x,p.z,p.a]=start;
        p.air=team?0:12;p.fall=team?0:1;
        if(team)p.bag=[1,1,3,1];
      }
      p.ai.past=pt(p.x,p.z);p.ai.decision=i*.45+1;
    });
    if(race){
      for(let i=0;i<14;i++){
        const m=(i+.75)*LAP/14,lane=([-4.15,0,4.15])[(i+Math.floor(this.rand()*3))%3];
        const pos=trackAt(m,lane);
        this.boxes.push({...pos,id:this.uid++,m,lane,item:i%3,respawn:0});
      }
    }else{
      const initial=[0,4,9,12,16,20,27,29,32];
      for(let i=0;i<18;i++)this.spawnBox(null,initial[i],i%4);
      for(const p of this.players) for(const b of this.boxes) if(dist(p,b)<5)this.spawnBox(b);
    }
    if(team){
      for(const [i,k] of [2,5,9,13,21,25,28,33].entries()){
        const o=boxPoints[k];this.robots.push({...o,ox:o.x,oz:o.z,a:i*.72,id:i,dead:false,cd:0});
      }
    }
  }
  spawnBox(b=null,index,item){
    const r=this.rand;
    let pick=index;
    if(pick===undefined||this.boxes.some(v=>v!==b&&v.index===pick)){
      const free=boxPoints.map((p,i)=>i).filter(i=>!this.boxes.some(c=>c!==b&&c.index===i)&&
        this.players.every(p=>p.out||dist(p,boxPoints[i])>4.7));
      if(this.mode==='battle'&&this.clock>12){
        const candidates=free.filter(i=>dist(boxPoints[i],this.ring)<this.ring.r-1);
        if(candidates.length>0)pick=candidates[Math.floor(r()*candidates.length)];
      }
      if(pick===undefined||!free.includes(pick))pick=free[Math.floor(r()*free.length)]??index??0;
    }
    let info={...boxPoints[pick],index:pick,item:item??Math.floor(r()*4),id:b?.id??this.uid++,respawn:0};
    if(b)Object.assign(b,info);else this.boxes.push(info);
  }
  setBot(i,value){
    if(this.bots[i]===value)return;
    this.bots[i]=value;this.controls[i]=blank();
    this.players[i].ai.goal=null;this.players[i].ai.time=0;
  }
  steer(i,cmd){
    if(!this.controls[i])return;
    const v=x=>Number.isFinite(x)?clamp(x,-1,1):0;
    this.controls[i]={x:v(cmd.x),z:v(cmd.z),turn:v(cmd.turn),go:!!cmd.go,tilt:!!cmd.tilt,brake:!!cmd.brake};
  }
  pause(value){
    this.paused=!!value;
    this.controls=this.players.map(blank);
  }
  action(i,act){
    const p=this.players[i];
    if(!p||this.paused||this.phase==='end'||p.out||p.arrived)return false;
    if(act==='horn'&&!p.hornCD){p.hornCD=1.45;broadcast(this,'horn',p,{train:p.car===0});return true}
    if(this.phase!=='play'||!active(p))return false;
    if(act==='pick'){
      if(p.scoopCD)return false;
      p.scoopCD=.48;
      const got=this.pick(p,7.9);
      broadcast(this,'scoop',p,{got});return got;
    }
    if(typeof act!=='number'||!ITEMS[act]||!Number.isInteger(act))return false;
    if(!p.bag[act]){if(!this.bots[i])broadcast(this,'empty',p,{act});return false}
    switch(act){
      case 0: if(p.boost>.3)return false;p.boost=3;p.slow=0;broadcast(this,'boost',p);break;
      case 1: if(p.shield>0)return false;p.shield=30;broadcast(this,'shield',p);break;
      case 2:
        if(p.waveCD>0)return false;
        p.waveCD=1.15;
        this.waves.push({id:this.uid++,owner:i,x:p.x,z:p.z,r:.25,t:0,end:this.mode==='team'?21:18,hits:new Set()});
        broadcast(this,'wave',p);break;
      case 3:
        if(p.hp===MAX_HP){if(!this.bots[i])broadcast(this,'full',p);return false}
        p.hp=Math.min(MAX_HP,p.hp+2);broadcast(this,'heal',p);break;
      default:return false;
    }
    p.bag[act]--;return true;
  }
  pick(p,range){
    let min=range,best=null;
    for(const b of this.boxes){
      if(b.respawn>0)continue;
      const d=dist(b,p);
      if(d<=min&&clearPath(p,b,.05)){best=b;min=d}
    }
    if(!best)return false;
    best.respawn=5+this.rand()*3;
    let item=best.item;
    if(this.mode==='race'&&item===3)item=0;
    p.bag[item]=Math.min(5,p.bag[item]+1);
    p.lastItem=item;p.itemTime=this.clock;p.points+=2;
    if(this.mode==='team')this.crates++;
    broadcast(this,'pickup',p,{item,x:best.x,z:best.z});
    return true;
  }
  hurt(p,kind,source){
    if(!active(p)||p.safe||p.hurt)return false;
    if(kind!=='signal'&&p.shield>0){
      p.shield=0;p.hurt=.8;broadcast(this,'block',p);return false;
    }
    if(kind!=='signal')p.slow=this.mode==='race'?1.3:.92;
    p.hurt=kind==='signal'?.9:2.25;
    if(source&&source!==p)source.points+=4;
    if(this.mode!=='race')p.hp=Math.max(0,p.hp-1);
    broadcast(this,'hit',p,{kind});
    if(!p.hp){
      if(this.protection||this.mode==='team'){
        p.slow=3.25;p.safe=4.3;p.protectedLoss++;p.points=Math.max(0,p.points-3);p.hp=MAX_HP;
        broadcast(this,'rescue',p);
      }else{
        p.out=true;p.speed=0;p.eliminatedAt=this.clock;broadcast(this,'out',p);
      }
    }
    return true;
  }
  popRobot(r,by){
    if(r.dead)return;
    r.dead=true;by.points+=4;this.cleared++;broadcast(this,'pop',by,{x:r.x,z:r.z});
  }
  tickWaves(dt){
    for(const w of this.waves){
      w.t+=dt;w.r=.25+w.t*23;
      const owner=this.players[w.owner];
      const targets=this.mode==='team'?this.robots:this.players;
      for(const q of targets){
        if(q===owner||q.dead||q.out||q.arrived||w.hits.has(q.id))continue;
        const d=dist(w,q);
        if(d>w.r+1.62||d<w.r-2.7||!clearPath(w,q,.03))continue;
        w.hits.add(q.id);
        if(this.mode==='team')this.popRobot(q,owner);
        else if(this.hurt(q,'wave',owner)&&this.mode!=='race'){
          const a=face(w,q);q.kx=8*Math.cos(a);q.kz=8*Math.sin(a);
        }
      }
    }
    this.waves=this.waves.filter(w=>w.r<w.end);
  }
  choose(p,assist=false){
    let target,why,score=1e6;
    const team=this.mode==='team',ai=p.ai;
    const rank=(q,cost,kind)=>{
      if(cost<score){target=q;score=cost;why=kind}
    };
    if(team&&this.unlocked)rank(parking[p.id],-1000,'finish');
    if(!team&&dist(p,this.ring)>this.ring.r-5){
      const aim=clamp(this.ring.r*.29,0,8);
      rank(pt(aim*Math.cos(p.id*2.1),aim*Math.sin(p.id*2.1)),-1000,'return');
    }
    if(!team||this.crates<8)for(const b of this.boxes)if(!b.respawn){
      let cost=dist(p,b)+this.rand()*5;
      if(!team){
        if(dist(this.ring,b)>this.ring.r-2)cost+=70;
        if(b.item===3&&p.hp<4)cost-=6;
        if(p.bag[b.item]===5)cost+=7;
      }else if(this.players.some(o=>o!==p&&o.ai.goal===b))cost+=18;
      rank(b,cost,'box');
    }
    if(team){
      for(const r of this.robots)if(!r.dead){
        rank(r,dist(p,r)+(this.crates>=8?-40:2)+(p.bag[2]?0:14),'robot');
      }
    }else if(!assist){
      for(const q of this.players)if(q!==p&&!q.out){
        let cost=dist(p,q)*.8+(this.clock<14?40:0)+(p.bag[2]?3:11);
        if(dist(this.ring,q)>this.ring.r)cost+=50;
        rank(q,cost,'rival');
      }
    }
    target??=pt(0,0);
    ai.goal=target;ai.why=why;ai.time=1.45+this.rand()*.6;
    ai.path=route(p,target);
  }
  navigate(p,dt,assist=false){
    const ai=p.ai; ai.time-=dt;ai.stale+=dt;ai.dodge=Math.max(0,ai.dodge-dt);
    if(ai.stale>1.24+.09*p.id){
      if(dist(ai.past,p)<1.24&&(!ai.goal||dist(ai.goal,p)>3.6)){
        // A trapped pair may be unable to turn at all. Back out along the
        // current wheel axis first, staggering the manoeuvres between seats.
        ai.jams++;
        const free=dir=>{
          for(let d=.4;d<5.3;d+=.4){
            const q={...p,...at(p,d*dir)};
            if(intrusion(q)>.075||this.players.some(v=>v!==p&&active(v)&&contact(q,v)))return d-.4;
          }
          return 5.2;
        };
        const behind=free(-1),ahead=free(1);
        if(Math.max(behind,ahead)>1&&(ai.jams>1||p.hitWall>.18)){
          ai.rolling=behind>=ahead-.36?-1:1;
          ai.reversing=clamp((ai.rolling<0?behind:ahead)/6,.28,.81);
          ai.time=0;ai.dodge=0;
        }else{
          ai.dodge=.72;ai.escape=p.a+(this.rand()<.5?1:-1)*(PI*.62+this.rand()*.5);
        }
      }else ai.jams=0;
      ai.past=pt(p.x,p.z);ai.stale=0;
    }
    if(ai.reversing>0){
      ai.reversing-=dt;
      return {x:0,z:0,roll:ai.rolling};
    }
    if(!ai.goal||ai.time<=0||ai.goal.respawn>0||ai.goal.dead||ai.goal.out||this.unlocked&&ai.why!=='finish')this.choose(p,assist);
    while(ai.path.length>1&&(dist(p,ai.path[0])<2.1||clearPath(p,ai.path[1],2)))ai.path.shift();
    let a=face(p,ai.path[0]||ai.goal),power=assist?.93:.66+.035*p.id;
    if(ai.why==='finish')power=.84;
    if(ai.dodge){a=ai.escape;power=.76}
    return {x:Math.cos(a)*power,z:Math.sin(a)*power};
  }
  driveAI(p,dt){
    const ai=p.ai, cmd=blank(),race=this.mode==='race';
    ai.decision-=dt;
    if(ai.decision<=0){
      ai.decision=.6+this.rand()*.9;
      const opponents=this.mode==='team'?this.robots:this.players;
      let near=99;
      for(const q of opponents)if(q!==p&&!q.out&&!q.dead&&clearPath(p,q))near=Math.min(near,dist(p,q));
      if(p.hp<4&&p.bag[3])this.action(p.id,3);
      if(this.mode==='team'&&p.bag[2]&&near<16)this.action(p.id,2);
      else if(this.clock>9&&near<14&&p.bag[2]&&this.rand()<.28)this.action(p.id,2);
      if(this.clock>5&&near<18&&p.bag[1]&&this.rand()<.22)this.action(p.id,1);
      if(p.bag[0]&&this.rand()<(race?.18:.10)&&this.clock>4)this.action(p.id,0);
      if(race){
        let distAhead=400;
        for(const b of this.boxes)if(!b.respawn){
          const d=(b.m+4.5-p.meters+2*LAP)%LAP;
          if(d<distAhead&&d>2.6){distAhead=d;ai.nextLane=b.lane}
        }
        for(const o of this.players)if(o!==p&&o.meters>=p.meters&&o.meters-p.meters<10&&Math.abs(o.lane-p.lane)<3.5){
          ai.nextLane=[-4.15,0,4.15].find(v=>this.players.every(k=>k===p||Math.abs(k.meters-p.meters)>10||Math.abs(k.lane-v)>3.35))??p.lane;
        }
      }
    }
    if(race){cmd.go=true;cmd.autoLane=ai.nextLane??p.lane;return cmd}
    return this.navigate(p,dt,false);
  }
  moveRace(p,cmd,dt){
    const turn=cmd.tilt?cmd.turn:cmd.x;
    if(cmd.autoLane!==undefined)p.wanted=cmd.autoLane;
    else if(Math.abs(turn)>.12)p.wanted=clamp(p.wanted+turn*dt*9,-4.28,4.28);
    else if(!this.bots[p.id])p.wanted=4.15*Math.round(p.wanted/4.15);
    const accel=cmd.brake?0:cmd.go||p.boost>0?1:Math.min(1,Math.hypot(cmd.x,cmd.z)*1.35);
    const top=(this.bots[p.id]?10.4+p.id*.25:12.55)*(p.boost?1.48:1)*(p.slow?.53:1);
    p.speed=mix(p.speed,top*accel,1-Math.exp(-(cmd.brake?8:3.2)*dt));
    let lane=p.lane+clamp(p.wanted-p.lane,-8.3*dt,8.3*dt),step=p.speed*dt;
    // Reserve space on the adjacent lane before changing lanes. The inside bend is shorter.
    const curve=p.lane<-1||lane<-1;
    for(const q of this.players)if(p!==q){
      const ahead=wrap((q.meters-p.meters)/LAP*TAU)*LAP/TAU;
      // Reserve the extra lateral sweep of the longest body on the tightest bend.
      const sweep=Math.hypot(7.7,Math.max(p.half,q.half))-7.7;
      const minWidth=p.r+q.r+sweep+.155,minLength=(p.half+p.r+q.half+q.r+.28)*(curve?1.58:1.25);
      if(Math.abs(ahead)<minLength+.6&&Math.abs(q.lane-lane)<minWidth&&Math.abs(q.lane-p.lane)>=Math.abs(q.lane-lane)){
        lane=p.lane;if(!this.bots[p.id])p.wanted=lane;
      }
      if(ahead>0&&Math.abs(q.lane-lane)<minWidth&&ahead<minLength+step){
        step=Math.max(0,ahead-minLength);
        if(p.speed>q.speed+.7&&!p.bonkCD){
          p.bonkCD=1.4;broadcast(this,'bump',p);
          p.speed=Math.min(p.speed,q.speed);
        }
      }
    }
    // A final continuous-position guard also catches side swipes on a bend.
    const allowed=(m,l)=>{const cand={...p,...trackAt(m-4.5,l)};return this.players.every(q=>q===p||!contact(cand,q))};
    if(!allowed(p.meters+step,lane)){
      if(allowed(p.meters+step,p.lane))lane=p.lane;
      else if(allowed(p.meters,lane))step=0;
      else{lane=p.lane;step=0}
    }
    p.traffic=step<.001&&accel>.2?(p.traffic||0)+dt:0;
    // When following a stopped driver, a child can keep the pedal down.
    // Slide towards the nearest free lane but never cross another car.
    if(p.traffic>.45&&Math.abs(turn||0)<.14){
      const choices=[-4.15,0,4.15].filter(v=>Math.abs(v-p.lane)>.095);
      choices.sort((a,b)=>Math.abs(a-p.lane)-Math.abs(b-p.lane));
      const free=choices.find(v=>this.players.every(q=>p===q||Math.abs(wrap((q.meters-p.meters)/LAP*TAU)*LAP/TAU)>13||
        Math.abs(v-q.lane)>p.r+q.r+.73&&Math.abs(v-q.lane)>Math.abs(p.lane-q.lane)));
      if(free!==undefined){
        const n=p.lane+clamp(free-p.lane,-6.55*dt,6.55*dt);
        if(allowed(p.meters,n)){lane=n;p.wanted=free;p.ai.nextLane=free}
      }
    }
    p.meters+=step;p.lane=lane;p.spin+=step;
    const pos=trackAt(p.meters-4.5,p.lane);
    p.x=pos.x;p.z=pos.z;p.a=pos.a;
    const lap=Math.min(LAPS,Math.max(1,Math.floor((p.meters-4.5)/LAP)+1));
    if(lap>p.lap){p.lap=lap;broadcast(this,'lap',p)}
  }
  moveFree(p,cmd,dt){
    let c=cmd,angle=p.a;
    const mag=Math.hypot(cmd.x,cmd.z);
    // With a directional stick, a child only needs one finger. With tilt, the pedal drives.
    if(this.mode==='team'&&!this.bots[p.id]&&cmd.go&&mag<.14&&!cmd.tilt&&!cmd.brake){
      c=this.navigate(p,dt,true);
    }else if(this.mode==='battle'&&!this.bots[p.id]&&cmd.go&&!cmd.brake&&mag<.14&&!cmd.tilt&&dist(p,this.ring)>this.ring.r-3){
      c=this.navigate(p,dt,true);
    }
    const strength=Math.hypot(c.x,c.z);
    if(strength>.09)angle=Math.atan2(c.z,c.x);
    else if(c.tilt)angle+=c.turn*dt*3.25;
    const diff=wrap(angle-p.a),da=clamp(diff,-dt*4.8,dt*4.8);
    p.a=wrap(p.a+da);
    const force=c.brake?0:c.go?1:strength>.09?Math.min(1,strength*1.14):p.boost>0?.94:0;
    const maxSpeed=11.75*(p.boost?1.52:1)*(p.slow?.46:1);
    let target=maxSpeed*force;
    if(Math.abs(diff)>.83)target*=clamp(Math.cos(diff),0,.8);
    p.speed=mix(p.speed,target,1-Math.exp(-dt*(c.brake?17:target<p.speed?8:4.3)));
    const now=pt(p.x,p.z);
    const move=c.roll?c.roll*5.7:p.speed;
    p.vx=Math.cos(p.a)*move+p.kx;p.vz=Math.sin(p.a)*move+p.kz;
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    p.kx*=Math.exp(-dt*4.2);p.kz*=Math.exp(-dt*4.2);
    if(resolveScenery(p)){
      p.hitWall+=dt;
      if(!p.bonkCD&&p.speed>5&&dist(now,p)<p.speed*dt*.58){
        p.bonkCD=1.3;broadcast(this,'bump',p);
      }
      if(p.hitWall>.15)p.speed*=.91;
      if(intrusion(p)>.001&&p.prev){
        // Prefer a slide without rotating to forcing the nose through an obstacle.
        p.a=p.prev.a;p.x=now.x+p.vx*dt;p.z=now.z+p.vz*dt;resolveScenery(p);
      }
    }else p.hitWall=0;
    p.spin+=(c.roll||1)*dist(p,now);
  }
  collide(){
    const players=this.players;
    for(let pass=0;pass<10;pass++){
      let count=0;
      for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){
        const p=players[i],q=players[j];
        if(!active(p)||!active(q))continue;
        const h=contact(p,q);
        if(!h)continue;
        count++;
        const {d,nx,nz}=h,spread=(d+.016)*.5;
        p.x+=nx*spread;p.z+=nz*spread;q.x-=nx*spread;q.z-=nz*spread;
        resolveScenery(p);resolveScenery(q);
        if(pass)continue;
        const speed=(q.vx-p.vx)*nx+(q.vz-p.vz)*nz;
        const key=i*3+j;
        if(speed<1.8||this.clock<(this.touches[key]||0))continue;
        this.touches[key]=this.clock+2.9;
        if(this.mode==='battle'&&speed>4.25){
          const a=-(p.vx*nx+p.vz*nz),b=q.vx*nx+q.vz*nz;
          if(a>b-2.7)this.hurt(q,'bump',p);
          if(b>a-2.7)this.hurt(p,'bump',q);
        }else broadcast(this,'bump',p);
        const push=Math.min(9,2+speed*.42);
        p.kx=nx*push;p.kz=nz*push;q.kx=-p.kx;q.kz=-p.kz;
        p.speed*=.45;q.speed*=.45;
      }
      if(!count)break;
    }
  }
  preventClipping(){
    // Reject only the involved poses if a rotation pins a long train against a corner.
    for(let pass=0;pass<3;pass++){
      const bad=new Set();
      for(const p of this.players)if(active(p)){
        if(intrusion(p)>.001)bad.add(p);
        for(const other of this.players)if(other.id>p.id&&active(other)){
          const hit=contact(p,other);if(hit&&hit.d>.036){bad.add(p);bad.add(other)}
        }
      }
      if(!bad.size)break;
      for(const p of bad){Object.assign(p,p.prev);p.speed=0;p.kx=p.kz=0;p.hitWall+=1/60}
    }
  }
  updateTeam(dt){
    for(const r of this.robots){
      if(r.dead)continue;
      r.cd=Math.max(0,r.cd-dt);
      const old=pt(r.x,r.z);
      let target=null,best=12;
      for(const p of this.players)if(active(p)&&dist(p,r)<best&&clearPath(p,r,1.05)){target=p;best=dist(p,r)}
      if(target&&!r.cd){
        const a=face(r,target);
        r.x+=Math.cos(a)*3.25*dt;r.z+=Math.sin(a)*3.25*dt;
      }else{
        const a=this.clock*.56+r.id;
        const gx=r.ox+Math.sin(a)*4,gz=r.oz+Math.sin(2*a)*1.7;
        r.x+=(gx-r.x)*.7*dt;r.z+=(gz-r.z)*.7*dt;
      }
      pushDisc(r,1.24);
      if(dist(old,r)>.001)r.a+=clamp(wrap(face(old,r)-r.a),-dt*4.1,dt*4.1);
      for(const p of this.players)if(active(p)&&dist(r,p)<p.half+p.r+1.45&&clearPath(p,r,.14)){
        const nearest=closest(p,r);
        const d=dist(nearest,r),min=p.r+1.24;
        if(d>=min)continue;
        if(!r.cd){
          if(p.boost||p.shield){if(!p.boost)p.shield=0;this.popRobot(r,p);break}
          this.hurt(p,'robot');r.cd=3.2;
        }
        const a=face(nearest,r);
        r.x=nearest.x+Math.cos(a)*(min+.3);r.z=nearest.z+Math.sin(a)*(min+.3);pushDisc(r,1.22);
      }
    }
    if(this.clock>=this.nextWave){
      this.nextWave=this.clock+6;
      for(const p of this.players)if(p.bag[2]<2)p.bag[2]++;
    }
    if(!this.unlocked&&this.cleared>=5&&this.crates>=8){this.unlocked=true;broadcast(this,'unlocked')}
    for(const p of this.players)if(active(p)){
      for(const pool of hazards)if(!p.oilCD&&dist(p,pool)<2.9){
        p.oilCD=2.2;p.slow=1.25;broadcast(this,'slip',p);
      }
      if(this.unlocked&&dist(p,finish)<6.45){
        p.arrived=true;p.speed=0;Object.assign(p,parking[p.id]);p.a=-PI/2;
        broadcast(this,'arrive',p);
      }
    }
    if(this.players.every(p=>p.arrived))this.end(-1,'team');
  }
  updateBattle(dt){
    const prev=this.ring;
    this.ring=signal(this.clock,this.protection);
    if(this.ring.shrinking&&!prev.shrinking)broadcast(this,'shrink');
    for(const p of this.players)if(active(p)){
      if(dist(p,this.ring)>this.ring.r){
        if(!p.outside)broadcast(this,'outside',p);
        p.outside+=dt;
        if(p.outside>=(this.ring.r<7?2.4:4)){
          p.outside=.01;this.hurt(p,'signal');
        }
      }else p.outside=0;
    }
    let live=this.players.filter(p=>!p.out);
    if(!this.protection&&live.length===1)this.end(live[0].id,'last');
    else if(!live.length||this.ring.left<=0){
      if(!live.length)live=this.players.slice();
      live.sort((a,b)=>(b.eliminatedAt||0)-(a.eliminatedAt||0)||(this.protection?b.points-a.points:b.hp-a.hp)||b.hp-a.hp||b.points-a.points||dist(a,this.ring)-dist(b,this.ring));
      this.end(live[0].id,this.protection?'stars':'time');
    }
  }
  end(winner,reason){
    if(this.result)return;
    this.phase='end';this.result={winner,reason,time:this.clock};
    broadcast(this,'win',this.players[winner]);
  }
  step(dt=1/60){
    if(this.phase==='end'||this.paused)return;
    if(this.phase==='count'){
      this.count-=dt;
      if(this.count<=3&&Math.ceil(this.count)!==this.beep&&this.count>0){
        this.beep=Math.ceil(this.count);broadcast(this,'tick',null,{num:this.beep});
      }
      if(this.count<=0){
        this.phase=this.mode==='battle'?'drop':'play';
        this.count=0;broadcast(this,'start');
      }
      return;
    }
    if(this.phase==='drop'){
      this.count+=dt;
      for(const p of this.players){
        p.fall=clamp(1-this.count/1.9,0,1);p.air=12*p.fall**1.33;
      }
      if(this.count>=1.9){this.count=0;this.phase='play';broadcast(this,'land')}
      return;
    }
    this.clock+=dt;
    for(const b of this.boxes)if(b.respawn>0){
      b.respawn=Math.max(0,b.respawn-dt);
      if(!b.respawn){
        if(this.mode==='race')b.item=Math.floor(this.rand()*3);
        else this.spawnBox(b);
      }
    }
    for(const p of this.players)if(active(p)){
      p.prev={x:p.x,z:p.z,a:p.a};
      for(const key of timers)p[key]=Math.max(0,p[key]-dt);
      const c=this.bots[p.id]?this.driveAI(p,dt):this.controls[p.id];
      if(this.mode==='race')this.moveRace(p,c,dt);else this.moveFree(p,c,dt);
      if(!p.scoopCD&&this.pick(p,this.mode==='race'?2.96:3.65))p.scoopCD=.46;
    }
    if(this.mode!=='race'){this.collide();this.preventClipping()}
    this.tickWaves(dt);
    if(this.mode==='team')this.updateTeam(dt);
    if(this.mode==='battle')this.updateBattle(dt);
    if(this.mode==='race'){
      const first=this.players.reduce((a,b)=>b.meters>a.meters?b:a);
      if(first.meters>=lapTime+4.5)this.end(first.id,'finish');
    }
    if(this.events.length>200)this.events.splice(0,this.events.length-150);
  }
  status(i){
    const p=this.players[i];
    return {phase:this.phase,mode:this.mode,protection:this.protection,paused:this.paused,count:Math.ceil(this.count),clock:Math.floor(this.clock),
      result:this.result,points:p.points,hp:p.hp,bag:p.bag.slice(),car:p.car,out:p.out,arrived:p.arrived,
      outside:p.outside>0,boost:p.boost>0,shield:p.shield>0,slow:p.slow>0,waveCD:p.waveCD>0,
      lap:p.lap,rank:1+this.players.filter(o=>o.meters>p.meters).length,crates:this.crates,cleared:this.cleared,unlocked:this.unlocked,
      left:Math.ceil(this.ring.left),lastItem:this.clock-p.itemTime<1.5?p.lastItem:-1,near:this.boxes.some(b=>!b.respawn&&dist(p,b)<7.9&&clearPath(p,b))};
  }
}
