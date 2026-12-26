import {T,group,mat,flat,box,ball,cyl,mesh,batch,shadow,lights,torus,paintTexture} from './kit.js';
import {scenery} from './scenery.js';
import {skyline} from './coast.js';
import {supply,robot,parachute,playerFX,barrier} from './objects.js';
import {carModel,releasePaint,hdr,trimModels} from './motors.js';
import {CARS,DRIVERS,ITEMS,PI,TAU,LAP,finish,dist,clamp,mix,rng,trackAt} from './world.js';
const {sin,cos}=Math;
import {asset} from './resources.js';
function distant(scene){
  scene.background=new T.Color(0x96dafa);
  new T.TextureLoader().load(asset('assets/sky.jpg'),tex=>{
    tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;
    scene.background=tex;scene.backgroundIntensity=1.184;
  },undefined,()=>{});
  return skyline(scene);
}
let tyreShadow;
function chassisShadow(ground){
  tyreShadow??=paintTexture(256,128,g=>{
    const grad=(x,y,w,h,alpha)=>{
      g.save();g.translate(x,y);g.scale(w,h);const v=g.createRadialGradient(0,0,.04,0,0,1);
      for(const [t,l] of [[0,.99],[.66,.82],[.84,.41],[1,0]])v.addColorStop(t,'rgba(12,18,38,'+(l*alpha)+')');
      g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
    };
    grad(122,68,119,59,.8);
    for(const s of [-1,1]){
      grad(128+s*38,64,69,47,.78);
      for(const j of [-1,1])grad(128+s*59,64+j*32,28,11,.92);
    }
  });
  ground.material.map=tyreShadow;ground.material.toneMapped=false;
}
function wavePool(parent){
  const group0=group(parent),pool=[];
  const geometry=new T.RingGeometry(.96,1,80);
  const get=i=>{
    if(!pool[i]){
      const g=group(group0);
      for(const k of [1,.818]){
        const ring=mesh(g,geometry,new T.MeshBasicMaterial({color:0x79deff,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}),0,.395,0);
        ring.rotation.x=-PI/2;ring.scale.setScalar(k);ring.renderOrder=6;
      }
      pool.push(g);
    }
    return pool[i];
  };
  return waves=>{
    for(let i=0;i<Math.max(waves.length,pool.length);i++){
      const w=waves[i],g=get(i);
      g.visible=!!w;
      if(!w)continue;
      for(const [j,el]of g.children.entries()){
        el.material.color.set(j?DRIVERS[w.owner].color:'#fff');
        el.material.opacity=(1-Math.pow(w.r/w.end,2))*(j?.883:1);
      }
      g.position.set(w.x,0,w.z);g.scale.set(w.r,1,w.r);
    }
  }
}
function confetti(parent){
  const geo=new T.OctahedronGeometry(1,0),m=new T.MeshBasicMaterial({vertexColors:false});
  const count=146,inst=new T.InstancedMesh(geo,m,count),source=new T.Object3D(),c=new T.Color(),a=[];
  inst.frustumCulled=false;parent.add(inst);
  return {emit(e){
    const col=({pickup:ITEMS[e.item]?.color,hit:'#ff7271',block:'#99faff',heal:'#ff5b74',pop:'#d298ff',bump:'#ffe070',land:'#fff7d6',rescue:'#68ffa1'})[e.type];
    if(!col)return;
    for(let i=0;i<(e.type==='pop'?23:10);i++){
      const q=Math.random()*TAU,v=Math.random()*7+2;
      a.push({x:e.x,y:1.3,z:e.z,u:cos(q)*v,w:sin(q)*v,h:Math.random()*6+3,t:0,color:i%3?col:'#fffcec',life:.4+Math.random()*.34});
    }
    if(a.length>count)a.splice(0,a.length-count);
  },update(dt){
    for(let i=a.length-1;i>=0;i--){
      const p=a[i];p.t+=dt;if(p.t>=p.life)a.splice(i,1);
    }
    inst.visible=a.length>0;inst.count=a.length;
    for(let i=0;i<a.length;i++){
      const p=a[i],t=p.t;
      source.position.set(p.x+p.u*t,p.y+t*(p.h-t*12),p.z+p.w*t);
      source.rotation.set(i*3,t*8,i+t*9);
      source.scale.setScalar((1-t/p.life)*(this.closeUp?.165:.399));source.scale.y*=1.35;
      source.updateMatrix();inst.setMatrixAt(i,source.matrix);inst.setColorAt(i,c.set(p.color))
    }
    inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
  },clear(){a.length=0}}
}
export class Arena{
  constructor(r,marks){
    this.r=r;this.marks=marks;this.ctx=marks.getContext('2d');this.cam=new T.OrthographicCamera(-63,63,46,-46,1,326);
    this.chase=new T.PerspectiveCamera(54,1,.175,365);
    this.scene=new T.Scene();this.far=distant(this.scene);
    this.sun=lights(this.scene);this.sun.intensity=1.875;
    this.scene.environmentIntensity=.69;
    this.zone=scenery(this.scene);
    this.objs=group(this.scene);this.ring=barrier(this.objs);
    this.wave=wavePool(this.objs);this.dots=confetti(this.objs);
    this.camera=this.cam;this.focus=-1;this.generation=0;
    this.v=new T.Vector3();this.mark=new T.Vector3();
    this.chutes=DRIVERS.map((_,i)=>parachute(i));
    this.fleet=[];this.crates=[];this.bots=[];this.toasts=[];
    this.env=hdr('street').then(t=>{this.scene.environment=t;this.scene.environmentRotation.y=.8});
    this.fog=new T.FogExp2(0xbee9ff,.0066);
  }
  unload(){
    this.generation++;
    for(const car of this.fleet){
      this.objs.remove(car.rig);releasePaint(car.object);releasePaint(car.full);car.fx.bubble.material.dispose();
      car.fx.bubble.geometry.dispose();for(const o of car.fx.boost.children){o.material.dispose();o.geometry.dispose()}car.ground.material.dispose();
    }
    this.fleet=[];this.dots.clear();this.toasts.length=0;this.ctx.clearRect(0,0,this.w||0,this.h||0);
    for(const b of this.crates)b.mesh.visible=false;
    for(const o of this.bots)o.visible=false;
  }
  async load(game,colors=[0,0,0]){
    this.unload();this.focus=-1;this.zone.setMode(game.mode);
    const token=this.generation;
    const models=await Promise.all(game.players.map(p=>carModel(p.car,{small:true,color:colors[p.id],shade:false})));
    if(token!==this.generation){models.forEach(releasePaint);return false}
    trimModels(game.players.map(p=>100+p.car));
    for(const p of game.players){
      const info=CARS[p.car],rig=group(this.objs),elevator=group(rig),chute=this.chutes[p.id],fx=playerFX(p);
      const ground=shadow(rig,0,0,info.length*1.37,info.width*1.65,.74,.039);
      chassisShadow(ground);
      const object=models[p.id],wheels=[],tails=[];
      object.traverse(o=>{if(o.userData.wheel)wheels.push(o);if(o.material?.userData.tail)tails.push(o.material)});
      const height=new T.Box3().setFromObject(object,true).max.y;
      elevator.add(object,chute);rig.add(fx.body);
      this.fleet.push({rig,elevator,ground,object,fx,wheels,tails,chute,height});
    }
    while(this.bots.length<game.robots.length){
      const o=robot();this.objs.add(o);this.bots.push(o)
    }
    this.fog.density=.0066;this.colors=colors;
    return true;
  }
  resize({width,height,top,bottom}){
    this.w=width;this.h=height;this.top=top;this.bottom=bottom;
    const dpi=Math.min(2,window.devicePixelRatio||1);
    this.marks.width=Math.round(width*dpi);this.marks.height=Math.round(height*dpi);this.ctx.setTransform(dpi,0,0,dpi,0,0);
    const validH=Math.max(150,height-top-bottom);
    const pitch=clamp(Math.asin(clamp((validH-6)*116/(width*79),.55,.915)),.59,1.157);
    const unit=Math.max(116/width,(78.6*sin(pitch)+2.82*cos(pitch))/validH);
    this.elevation=pitch;this.px=1/unit;
    const cam=this.cam;cam.left=-unit*width/2;cam.right=-cam.left;
    cam.top=unit*(top+validH/2);cam.bottom=cam.top-unit*height;
    cam.position.set(0,135*sin(pitch),135*cos(pitch));cam.lookAt(0,0,0);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }
  view(i,game){
    this.focus=i>=0&&!game.players[i]?.out?i:-1;
    const entry=this.fleet[this.focus],token=this.generation;
    if(entry&&game.mode==='race'&&!entry.upgrade){
      const p=game.players[this.focus];
      entry.upgrade=carModel(p.car,{color:this.colors[p.id],shade:false}).then(obj=>{
        if(token!==this.generation){releasePaint(obj);return}
        entry.full=obj;obj.visible=false;entry.elevator.add(obj);
        obj.traverse(o=>{if(o.userData.wheel)entry.wheels.push(o);if(o.material?.userData.tail)entry.tails.push(o.material)});
      });
    }
    this.lastPos=null;this.lastLift=undefined;this.fovKick=0;
  }
  event(e){
    if(e.type!=='land')this.dots.emit(e);
    if(e.type==='out'&&this.focus===e.id)this.focus=-1;
    const str=({pickup:ITEMS[e.item]?.name,block:'挡住啦',heal:'♥ + ♥',slip:'慢一点',pop:'赶跑啦',lap:'最后一圈',shield:'护盾',rescue:'回来啦',hit:e.kind==='signal'?'回蓝圈':'碰一碰',arrive:'到达！'})[e.type];
    if(str&&this.toasts.length<15)this.toasts.push({...e,text:str,life:1.43});
  }
  position(game,dt){
    const follow=this.focus>=0&&game.phase==='play'&&!game.players[this.focus].out;
    const race=follow&&game.mode==='race';
    this.chasing=race;this.far.visible=race;this.scene.fog=race?this.fog:null;
    this.camera=race?this.chase:this.cam;
    if(!race){this.sun.intensity=1.875;this.scene.environmentIntensity=.69}
    if(!follow){
      this.cam.zoom=1;this.cam.position.set(0,135*sin(this.elevation),135*cos(this.elevation));
      this.cam.lookAt(0,0,0);this.cam.updateProjectionMatrix();
      return this.elevation;
    }
    const p=game.players[this.focus],cam=this.camera;
    if(race){
      const aspect=this.w/this.h;
      // Centre-line arc length changes with lane radius. Solve for the actual
      // camera-to-vehicle chord to avoid a zoom jump at a bend or lane change.
      const size=CARS[p.car],tall=p.car===8||p.car===9,train=p.car===0;
      const distance=(tall?11.85:train?12.05:10.28);
      let back,len=distance;
      for(let i=0;i<8;i++){
        back=trackAt(p.meters-4.5-len,p.lane);
        const error=distance-dist(p,back);
        if(Math.abs(error)<.003)break;
        len+=error*(p.lane>0?.82:1.11);
      }
      const low=back.x<-37&&Math.abs(back.z+3.8)<14;
      const shade=clamp((9.4-Math.abs(p.z+3.8))*.27,0,1)*clamp((-p.x-37)*.5,0,1);
      this.sun.intensity=1.875-1.17*shade;this.scene.environmentIntensity=.69-.259*shade;
      const lift=low?3.6:tall?5.06:train?4.434:3.725;
      this.lastLift=this.lastLift===undefined?lift:mix(this.lastLift,lift,1-Math.exp(-dt*8.1));
      this.fovKick=mix(this.fovKick||0,p.boost>0?4:0,1-Math.exp(-dt*4.9));
      cam.fov=clamp(Math.max(49+this.fovKick,2*Math.atan(.482/aspect)*180/PI),46,108);cam.aspect=aspect;
      const peek=Math.min(2.32,1.53*aspect);
      cam.position.set(back.x,this.lastLift,back.z);
      cam.lookAt(p.x+peek*cos(p.a),tall?1.21:train?.995:.746,p.z+peek*sin(p.a));
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
      // Project a conservative rear axle point, keeping the car above the touch bar
      // regardless of viewport, camera pitch, or the length of the train.
      const rear=(size.length*.5-.21)/distance;
      const y=this.v.set(p.x+(back.x-p.x)*rear,.04,p.z+(back.z-p.z)*rear).project(cam).y;
      cam.projectionMatrix.elements[9]=clamp(y+1-2*(this.bottom/this.h+.021),-.12,.38);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      this.axisX=(p.x-back.x)/distance;this.axisZ=(p.z-back.z)/distance;this.followed=p;
      return .88;
    }
    cam.zoom=2.05;
    const pitch=1.121;
    const nx=clamp(p.x+cos(p.a)*2.18,-37,37),nz=clamp(p.z+sin(p.a)*2.18,-26,26);
    if(!this.lastPos)this.lastPos={x:nx,z:nz};
    const v=this.lastPos;v.x=mix(v.x,nx,1-Math.exp(-dt*6.86));v.z=mix(v.z,nz,1-Math.exp(-dt*6.86));
    cam.position.set(v.x,135*sin(pitch),v.z+135*cos(pitch));cam.lookAt(v.x,0,v.z);cam.updateProjectionMatrix();
    return pitch;
  }
  blocksView(o,radius){
    if(!this.chasing)return false;
    const dx=o.x-this.followed.x,dz=o.z-this.followed.z;
    const forward=dx*this.axisX+dz*this.axisZ;
    return forward<-1.8&&forward>-17&&Math.abs(dz*this.axisX-dx*this.axisZ)<radius;
  }
  render(game,dt,t){
    const angle=this.position(game,dt);
    this.zone.update(game,dt,t,angle,this.chasing);
    this.ring.update(game,t);
    for(const [i,b]of game.boxes.entries()){
      let item=this.crates[i];
      if(!item||b.item!==item.item){
        if(item){this.objs.remove(item.mesh);item.mesh.children[1].material.dispose()}
        const obj=supply(b.item);
        this.objs.add(obj);item=this.crates[i]={item:b.item,mesh:obj};
      }
      const m=item.mesh;m.visible=b.respawn===0&&!this.blocksView(b,3.43);
      if(!m.visible)continue;
      m.position.set(b.x,0,b.z);m.rotation.y=.34*sin(t*1.812+i);
      m.children[0].position.y=.208+.163*sin(i+t*2.94);
      let alpha=1;
      for(const p of game.players)if(!p.out)alpha=Math.min(alpha,clamp((dist(b,p)-.52)*.32,.001,1));
      m.scale.setScalar(alpha*(this.chasing?.712:.838));
    }
    for(const [i,v] of game.robots.entries()){
      const o=this.bots[i];o.visible=!v.dead;
      if(o.visible){o.rotation.y=PI*.5-v.a;o.position.set(v.x,0,v.z)}
    }
    for(const p of game.players){
      const {rig,object,ground,fx,elevator,wheels,chute}=this.fleet[p.id];
      rig.visible=!p.out&&!p.arrived;
      if(this.chasing&&this.focus!==p.id&&(dist(this.camera.position,p)<p.r+p.half+1.24||this.blocksView(p,p.r+1.22)))rig.visible=false;
      if(!rig.visible)continue;
      const detail=this.fleet[p.id].full;
      if(detail){detail.visible=this.chasing&&this.focus===p.id;object.visible=!detail.visible}
      rig.position.set(p.x,0,p.z);rig.rotation.y=-p.a;
      const air=p.air;
      elevator.position.y=.018+air;
      elevator.rotation.z=(p.fall*.083)*sin(t*3);
      ground.material.opacity=clamp(.91-air*.056,.174,.91);
      for(const lamp of this.fleet[p.id].tails)lamp.emissiveIntensity=lamp.userData.idle*(game.controls[p.id].brake||p.slow?4.38:1);
      chute.visible=air>.012;
      if(chute.visible){chute.scale.setScalar(Math.min(1,p.fall*7));chute.rotation.z=.05*sin(t*2.16)}
      for(const w of wheels)w.rotation.z=-p.spin/w.userData.r;
      object.rotation.x=p.slow?.008*sin(t*13):0;
      fx.body.visible=!air;fx.body.children[0].visible=!this.chasing;
      fx.needle.visible=!this.chasing&&p.speed<7;
      fx.bubble.visible=p.shield>0||p.safe>0;
      fx.boost.visible=p.boost>0;if(fx.boost.visible)for(const o of fx.boost.children)o.material.uniforms.clock.value=t*28;fx.boost.scale.x=.96+.243*sin(t*24);
    }
    this.dots.closeUp=this.chasing;this.dots.update(dt);this.wave(game.waves);
    const r=this.r;
    r.toneMapping=this.chasing?T.NeutralToneMapping:T.NoToneMapping;r.toneMappingExposure=1.1;r.setClearColor(0x52c8f4,1);
    r.render(this.scene,this.camera);
    this.labels(game,dt,t);
  }
  project(x,y,z){
    const v=this.mark.set(x,y,z).project(this.camera);
    return [(v.x*.5+.5)*this.w,(.5-v.y*.5)*this.h,v.z>-1&&v.z<1];
  }
  labels(game,dt,t){
    const g=this.ctx;
    g.clearRect(0,0,this.w,this.h);
    const tags=[],s=clamp(this.w/1150,.82,1.19);
    const mini=this.focus>=0&&game.phase==='play';
    // Small symbols echo the controller's inventory without covering nearby cars.
    if(game.phase==='play'){
      for(const [i,b] of game.boxes.entries()){
        const obj=this.crates[i].mesh;
        if(b.respawn||!obj.visible||obj.scale.x<.49)continue;
        const [x,y,front]=this.project(b.x,obj.children[0].position.y+2.49*obj.scale.x,b.z);
        if(!front||x<6||x>this.w-6||y<=this.top+7||y>=this.h-this.bottom-3)continue;
        const near=dist(b,this.camera.position);
        if(this.chasing&&(near>44||near<7.8))continue;
        const size=this.chasing?clamp(221/near,5.5,16):clamp(this.px*(mini?1.66:.82),4.86,13.7);
        g.save();g.translate(x,y);g.scale(size/10,size/10);
        g.lineCap=g.lineJoin='round';
        g.strokeStyle='rgba(255,255,255,.96)';g.lineWidth=1.25;
        g.fillStyle=ITEMS[b.item].color;
        g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.stroke();
        g.lineWidth=2;g.fillStyle='#fff';g.beginPath();
        if(b.item===0){g.moveTo(1,-8);g.lineTo(-6,1);g.lineTo(-1,1);g.lineTo(-2,8);g.lineTo(6,-1);g.lineTo(1,-1);g.fill()}
        if(b.item===1){g.moveTo(0,-7);g.lineTo(6,-4);g.quadraticCurveTo(6,4,0,7);g.quadraticCurveTo(-6,4,-6,-4);g.closePath();g.stroke()}
        if(b.item===2){g.ellipse(0,-1,7,3,-.14,0,TAU);g.stroke();g.beginPath();g.moveTo(.4,-7);g.lineTo(-.45,6);g.stroke()}
        if(b.item===3){g.fillRect(-2,-6,4,12);g.fillRect(-6,-2,12,4)}
        g.restore();
      }
      const [midX,midY]=this.project(game.mode==='team'?finish.x:0,.35,game.mode==='team'?finish.z:0);
      for(const p of game.players){
        if(p.arrived||p.out||!(p.outside||game.mode==='team'&&game.unlocked))continue;
        const [x,y]=this.project(p.x,.35,p.z);
        const dir=Math.atan2(midY-y,midX-x),dx=cos(dir),dy=sin(dir);
        const len=Math.min(Math.hypot(midX-x,midY-y)*.69,(CARS[p.car].length*.5+1.9)*this.px*(mini?2:1)+2*sin(t*6));
        if(len<9)continue;
        g.save();g.translate(x+dx*len,y+dy*len);g.rotate(dir);g.scale(s,s);
        g.beginPath();g.moveTo(12,0);g.lineTo(-8,-10);g.lineTo(-4,0);g.lineTo(-8,10);g.closePath();
        g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#fff';g.stroke();
        g.fillStyle=p.outside?'#007eef':'#009859';g.fill();g.restore();
      }
    }
    for(const p of game.players){
      if(p.out||this.chasing&&(this.focus===p.id||!this.fleet[p.id].rig.visible))continue;
      const [x,y,front]=this.project(p.x,p.air+this.fleet[p.id].height,p.z);
      if(!front||x<0||x>this.w||y<0||y>this.h)continue;
      const color=DRIVERS[p.id];
      const w=48*s;
      let top=clamp(y-(p.air?45:38)*s,this.top+3,this.h-this.bottom-31*s);
      const left=clamp(x,w/2+4,this.w-w/2-4);
      for(let k=0;k<4;k++){
        const hit=tags.find(v=>Math.abs(left-v[0])<w+2&&Math.abs(top-v[1])<24*s);
        if(!hit)break;
        top=hit[1]-26*s>=this.top?hit[1]-26*s:hit[1]+26*s;
      }
      tags.push([left,top]);
      g.save();g.translate(left,top);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
      g.fillStyle=color.color;g.strokeStyle='#ffffff';g.lineWidth=2.4;
      g.beginPath();g.moveTo(-14,0);g.lineTo(14,0);g.quadraticCurveTo(24,0,24,10.7);g.quadraticCurveTo(24,22,14,22);
      g.lineTo(4.5,22);g.lineTo(0,27);g.lineTo(-4.5,22);g.lineTo(-14,22);
      g.quadraticCurveTo(-24,22,-24,10.8);g.quadraticCurveTo(-24,0,-14,0);g.closePath();
      g.shadowColor='#1036677a';g.shadowOffsetY=2;g.shadowBlur=4;g.stroke();g.fill();
      g.shadowBlur=g.shadowOffsetY=0;
      g.fillStyle='#fff';g.font='900 14px -apple-system,"PingFang SC",sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.fillText(p.arrived?color.name+'✓':color.name,0,11.8);
      if(p.outside){
        g.translate(-28,6);g.fillStyle='#e82b54';g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();
        g.fillStyle='#fff';g.font='900 15px system-ui';g.fillText('!',0,0);
      }
      g.restore();
    }
    for(let i=this.toasts.length-1;i>=0;i--){
      const item=this.toasts[i];
      if((item.life-=dt)<=0){this.toasts.splice(i,1);continue}
      const [x,y,front]=this.project(item.x,1.86,item.z);
      if(!front)continue;
      g.save();
      g.textAlign='center';g.lineJoin='round';g.globalAlpha=Math.min(1,item.life*2);
      g.font='900 '+(18*s)+'px -apple-system, "PingFang SC",sans-serif';
      g.fillStyle='white';g.strokeStyle='#10386f';g.lineWidth=5;
      const tx=clamp(x+17,47,this.w-47),ty=clamp(y-42-(1.43-item.life)*33,this.top+18,this.h-this.bottom);
      g.strokeText(item.text,tx,ty);g.fillText(item.text,tx,ty);g.restore();
    }
    if(mini)this.map(game);
  }
  map(game){
    const g=this.ctx;
    const size=clamp(this.w*.177,133,252),s=size/116;
    g.save();g.translate(this.w-18-size/2,this.top+21+size*.344);g.scale(s,s);
    g.fillStyle='#074365db';g.strokeStyle='#fff';g.lineWidth=1.7;
    g.beginPath();if(g.roundRect)g.roundRect(-59,-39,118,78,14);else g.rect(-59,-39,118,78);g.fill();g.stroke();
    g.drawImage(this.zone.ground.image,-57,-38.5,114,77);
    if(game.mode==='battle'){
      g.beginPath();g.arc(0,0,game.ring.r,0,TAU);g.strokeStyle='#00dcff';g.lineWidth=1.45;g.stroke();
    }
    for(const p of game.players){
      if(p.out)continue;
      g.save();g.translate(p.x,p.z);g.rotate(p.a);g.beginPath();g.moveTo(5.5,0);g.lineTo(-3.56,3.66);g.lineTo(-2.51,0);g.lineTo(-3.56,-3.66);g.closePath();
      g.lineJoin='round';g.lineWidth=2.4;g.strokeStyle='#fff';g.stroke();g.fillStyle=DRIVERS[p.id].color;g.fill();g.restore();
    }
    g.restore();
  }
}
