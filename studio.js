import {T,group,mesh} from './kit.js';
import {CARS,clamp,mix} from './world.js';
import {carModel,releasePaint,recolor,hdr,trimModels} from './motors.js';
import {cup} from './objects.js';
const V=T.Vector3;
function floor(target){
  const uniforms={
    reflection:{value:target.texture},size:{value:new T.Vector2()},halfSize:{value:new T.Vector2(3,1.35)},
    inverseYaw:{value:new T.Vector2(1,0)},hubs:{value:Array.from({length:6},()=>new T.Vector2(1000,1000))},
    award:{value:0},glow:{value:0}
  };
  const shader=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 pos;
    void main(){
      vec4 a=modelMatrix*vec4(position,1.);
      pos=a.xz;
      gl_Position=projectionMatrix*viewMatrix*a;
    }`,
    fragmentShader:`uniform vec2 halfSize,size,inverseYaw;uniform sampler2D reflection;
      uniform vec2 hubs[6];uniform float award,glow;varying vec2 pos;
      void main(){
        vec2 p=mat2(inverseYaw.x,inverseYaw.y,-inverseYaw.y,inverseYaw.x)*pos;
        vec2 d=abs(p)-halfSize+vec2(.64,.43);
        float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.47;
        float ambient=.94-.94*smoothstep(-.46,1.5,sd);
        float contact=0.;
        for(int k=0;k<6;k++){
          vec2 dt=(p-hubs[k])*vec2(2.65,3.45);
          contact=max(contact,1.-smoothstep(.08,1.26,length(dt)));
        }
        float r=length(pos);
        vec2 uv=gl_FragCoord.xy/size;
        float jitter=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.545);
        uv.y+=(jitter-.5)*(.001+.003*clamp(sd,0.,1.));
        vec4 reflected=texture2D(reflection,uv,1.025+smoothstep(-.2,4.,sd)*1.43);
        vec3 pigment=vec3(.019,.033,.065);
        float intensity=.8*ambient+.29*contact;
        float a=reflected.a*.274*(1.-smoothstep(.4,6.8,sd));
        vec3 color=mix(pigment,reflected.rgb,clamp(a*3.,0.,1.));
        color=mix(color,vec3(.005,.012,.023),clamp(intensity,0.,1.));
        float alpha=clamp(intensity+a,0.,.975);
        float mark=abs(r-4.22);
        float strip=(1.-smoothstep(.001,.025,mark))*.71+(1.-smoothstep(.0,.008,abs(r-4.3)))*.32;
        float arc=smoothstep(.13,.29,abs(sin(atan(pos.y,pos.x)*3.)));
        float edge=strip*arc*.69*glow;
        color=mix(color,mix(vec3(.29,.83,1.),vec3(1.,.78,.18),award),edge);
        gl_FragColor=vec4(color,max(edge,alpha));
      }`
  });
  const ground=new T.Mesh(new T.PlaneGeometry(36,36),shader);
  ground.rotation.x=-Math.PI*.5;ground.renderOrder=1;
  return {ground,u:uniforms};
}
export class Studio{
  constructor(renderer){
    this.renderer=renderer;
    this.scene=new T.Scene();this.pivot=group(this.scene);
    this.camera=new T.PerspectiveCamera(27,1,.12,80);
    this.turn=0;this.incline=.186;this.scale=1;this.dirty=true;this.tag=0;this.fast=false;
    this.mirror=new T.WebGLRenderTarget(512,384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    this.deck=floor(this.mirror);this.scene.add(this.deck.ground);
    this.scene.add(new T.HemisphereLight(0xe8f4ff,0xc1cbd8,.623));
    const direct=(hex,intensity,x,y,z)=>{
      const light=new T.DirectionalLight(hex,intensity);
      light.position.set(x,y,z);this.scene.add(light);
    };
    direct(0xffefdb,1.326,4,5,-.2);direct(0xc1dcff,1.88,-3,4,6);
    direct(0xc6e3ff,.625,-2,2,-8);
    this.scene.environmentIntensity=.89;this.scene.environmentRotation.y=-1.025;
    this.loaded=hdr().then(t=>{this.scene.environment=t;this.dirty=true});
    this.frame={cx:.39,cy:.49,w:.58,h:.404};
  }
  disposeCurrent(){
    if(this.model){this.model.removeFromParent();releasePaint(this.model);this.model=null}
  }
  leave(){
    ++this.tag;this.disposeCurrent();this.mirror.dispose();
  }
  async select(index,color=0,instant=false){
    const tag=++this.tag;
    const [object]=await Promise.all([carModel(index,{shade:false,color}),this.loaded]);
    if(tag!==this.tag){releasePaint(object);return false}
    this.disposeCurrent();
    this.index=index;this.model=object;this.pivot.add(object);this.won=false;
    const info=CARS[index];
    this.turn=instant?0:-.18;this.pan=0;this.velocity=0;this.incline=.199;this.scale=1;
    this.spin=false;this.dragging=false;this.dirty=true;this.enter=instant?1:0;
    this.deck.u.award.value=0;
    this.deck.u.halfSize.value.set(info.length*.461,info.width*.446);
    const hubs=this.deck.u.hubs.value;
    hubs.forEach(h=>h.set(1000,1000));let n=0;
    const v=new V(),wheels=[];
    object.updateWorldMatrix(true,true);
    object.traverse(o=>{
      if(!o.userData.wheel||n>=6)return;
      object.worldToLocal(o.getWorldPosition(v));hubs[n++].set(v.x,v.z);wheels.push(o);
    });
    if(index===0)for(let x of [-2.71,1.14])for(let z of [-.89,.89])hubs[n++].set(x,z);
    this.height=new T.Box3().setFromObject(object,true).getSize(new V()).y;
    trimModels([index]);return true;
  }
  paint(i){if(this.model&&!this.won)recolor(this.model,i);this.dirty=true}
  award(){
    ++this.tag;this.disposeCurrent();this.model=this.trophy??=cup();this.won=true;
    this.incline=.09;this.scale=1;this.turn=-2;this.spin=false;this.velocity=0;this.enter=0;this.pivot.add(this.model);
    this.deck.u.halfSize.value.set(1.4,1.4);this.deck.u.hubs.value.forEach(v=>v.set(1000,1000));
    this.deck.u.award.value=1;this.dirty=true;
  }
  resize(frame){
    this.frame=frame;this.dirty=true;
    const s=this.renderer.getDrawingBufferSize(this.deck.u.size.value),k=Math.min(.525,854/s.x);
    this.mirror.setSize(Math.max(1,Math.round(s.x*k)),Math.max(1,Math.round(s.y*k)));
  }
  reset(){
    this.turn=0;this.spin=false;this.incline=.199;this.scale=1;this.velocity=0;this.dirty=true;
  }
  drag(dx,dy){
    this.turn+=dx*.009;this.incline=clamp(this.incline+dy*.004,.055,.59);
    this.velocity=clamp(dx*.094,-2.5,2.5);this.spin=false;this.enter=1;this.dirty=true;
  }
  zoom(z){this.scale=clamp(this.scale*z,.77,1.46);this.dirty=true}
  draw(dt,t,force=false){
    if(!this.model)return;
    const f=this.frame,cam=this.camera,r=this.renderer,u=this.deck.u;
    const sx=u.size.value.x,sy=u.size.value.y,aspect=sx/sy;
    const award=this.won;
    if(award){
      this.enter=Math.min(1,this.enter+dt*1.38);
      this.turn=Math.PI*.5+.48*Math.sin(t*1.45)-Math.pow(1-this.enter,3)*4.2;
      this.pivot.scale.setScalar(.4+.6*(1-(1-this.enter)**2)+.147*Math.sin(this.enter*3.14));
      this.pivot.position.y=.12+.14*Math.sin(t*2.25);
    }else{
      if(this.enter<1){
        const next=Math.min(1,this.enter+dt*1.52);
        this.turn+=.18*((1-this.enter)**3-(1-next)**3);this.enter=next;this.dirty=true;
      }
      if(!this.dragging){
        if(this.spin){this.turn+=dt*.386;this.dirty=true}
        if(Math.abs(this.velocity)>.009){this.turn+=this.velocity*dt;this.velocity*=Math.exp(-dt*5.28);this.dirty=true}
      }
      this.pivot.position.y=0;this.pivot.scale.setScalar(1);
    }
    if(!this.dirty&&!force&&!award)return;
    this.dirty=false;
    const length=award?5.5:CARS[this.index].length,height=award?4.42:this.height;
    const eye=award?2.26:height*.484;
    const horiz=length*1.045/(aspect*f.w),vert=(height*.996+length*.147)/f.h;
    const space=Math.max(horiz,vert)/this.scale;
    cam.aspect=aspect;cam.fov=25.7;
    const dist=space*.5/Math.tan(cam.fov*Math.PI/360)+length*.135;
    const az=award?0:.866,el=this.incline;
    cam.position.set(Math.cos(az)*Math.cos(el)*dist,eye+Math.sin(el)*dist,-Math.sin(az)*Math.cos(el)*dist);
    cam.lookAt(0,eye,0);cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]=1-2*f.cx;cam.projectionMatrix.elements[9]=2*f.cy-1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.pivot.rotation.y=this.turn;u.inverseYaw.value.set(Math.cos(this.turn),Math.sin(this.turn));
    u.glow.value=award?1:.36;
    r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=award?1.26:.937;
    r.setClearColor(0,0);
    // A mirrored draw and mip filtering give a soft, angle-dependent floor reflection.
    const old=this.pivot.scale.y,y0=this.pivot.position.y;
    this.deck.ground.visible=false;this.pivot.scale.y=-old;this.pivot.position.y=-y0;
    r.setRenderTarget(this.mirror);r.render(this.scene,cam);r.setRenderTarget(null);
    this.pivot.scale.y=old;this.pivot.position.y=y0;this.deck.ground.visible=true;
    r.render(this.scene,cam);
  }
}
