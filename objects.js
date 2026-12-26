import {T,group,box,ball,cyl,tube,pole,torus,surface,flat,mat,shadow,batch,mesh} from './kit.js';
import {PI,TAU,DRIVERS,ITEMS,rng,CARS} from './world.js';
const {sin,cos}=Math;
const dark=0x22385c,white=0xfffcdf,gold=0xffca34;
const S=[-1,1];
function crate(item){
  const g=group();
  const c=ITEMS[item].color;
  box(g,0xb5681e,0,1.156,0,2.49,2.13,2.49,.196);
  box(g,0xffb832,0,1.275,0,2.429,2.197,2.428,.202);
  box(g,0xf58b22,0,2,0,2.597,.583,2.589,.146);
  for(const s of S){
    box(g,0xffdd61,s*.827,1.258,0,.229,2.385,2.56,.064);
    box(g,0xffdd61,0,1.267,s*.827,2.566,2.384,.245,.062);
    box(g,dark,0,1.586,s*1.309,.73,.784,.145,.066);
    box(g,flat(white),0,1.593,s*1.395,.457,.472,.074,.029);
  }
  box(g,0xffdf57,0,.239,0,2.624,.299,2.63,.092);
  box(g,flat(c),0,2.411,0,1.322,.071,1.329,.034);
  return batch(g,{simple:true});
}
const types=new Map();
export function supply(item){
  if(!types.has(item))types.set(item,crate(item));
  const g=group();g.add(types.get(item).clone());
  shadow(g,0,0,4.38,4.253,.581);
  return g;
}
let robotModel;
export function robot(){
  if(robotModel)return robotModel.clone();
  const g=group(),body=group(g);
  box(body,0xa285ce,0,.962,0,2.685,1.423,2.449,.454);
  box(body,0x633bb5,0,.673,0,2.735,.422,2.515,.195);
  box(body,0xc8b4ff,0,1.45,0,2.27,.801,2.132,.356);
  box(body,dark,.1,1.39,.782,2.13,1.115,.832,.346);
  for(const s of S){
    ball(body,flat(0x69f7ff),.12+s*.486,1.414,1.196,.125,.232,.066,9);
    for(const x of [-.834,.834]){
      cyl(body,dark,x,.488,s*1.104,.453,.49,'z',.45,10);
      cyl(body,0x7296bc,x,.488,s*1.374,.25,.071,'z',.25,9);
    }
    box(body,0xffae37,s*1.295,1.419,0,.278,.51,.55,.114);
  }
  pole(body,dark,[0,1.791,0],[.236,2.295,-.27],.077);
  ball(body,flat(0xff6e94),.251,2.295,-.27,.25,.25,.25,9);
  batch(body,{simple:true});shadow(g,0,0,4.586,3.976,.527);
  robotModel=g;return g.clone();
}
export function parachute(id){
  const g=group(),color=DRIVERS[id].color;
  for(let i=0;i<12;i++){
    surface(g,i%2?white:color,(u,v)=>{
      const a=(i+v)*TAU/12,r=sin(u*PI*.5)*(4.594+.201*sin(v*PI));
      return [cos(a)*r,7.084+cos(u*PI*.5)*2.931,sin(a)*r];
    },7,3);
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4;pole(g,white,[cos(a)*2.05,1.078,sin(a)*1.075],[4.647*cos(a),7.097,4.647*sin(a)],.042,5);
  }
  return batch(g,{simple:true});
}
export function playerFX(p){
  const body=group(),circle=group(body),color=DRIVERS[p.id].color;
  torus(circle,flat(0xfffee4),0,.107,0,3.384,.229,'y',38,5);
  torus(circle,flat(color),0,.167,0,3.386,.158,'y',38,6);
  circle.scale.x=p.car===0?1.258:1.067;circle.scale.z=.728;
  const needle=group(body,0,.27,0);
  for(const s of S)box(needle,flat(color),CARS[p.car].length*.5+.81,.038,s*.42,1.308,.141,.295).rotation.y=s*.721;
  const bubble=mesh(body,new T.SphereGeometry(1,28,16),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:'varying vec3 nv;void main(){nv=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 nv;void main(){float r=pow(1.-abs(normalize(nv).z),2.1);gl_FragColor=vec4(.17+.75*r,.83+.16*r,1.,.115+.85*r);}'
  }),0,1.174,0);
  bubble.scale.set(p.half+p.r+.954,2.747,2.759);
  const boost=group(body,-CARS[p.car].length*.5,.544,0);
  for(const s of S){
    const g=new T.CylinderGeometry(.034,.233,2.87,10,1,true);
    const m=new T.ShaderMaterial({
      uniforms:{clock:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 a;void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 a;uniform float clock;void main(){float t=1.-a.y;float k=.65+.25*sin(a.x*25.13+clock)+.1*sin(a.y*18.);gl_FragColor=vec4(mix(vec3(.09,.62,1.),vec3(.93,1.,1.),t*t),k*t*t);}'
    });
    mesh(boost,g,m,-1.282,0,.691*s).rotation.z=PI*.5;
  }
  return {body,bubble,boost,needle};
}
export function barrier(parent){
  const group1=group(parent),uniforms={radius:{value:68},time:{value:0}};
  const field=mesh(group1,new T.PlaneGeometry(114,77),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float time;uniform float radius;
    void main(){
      vec2 dd=abs(p)-vec2(39.5,21.);
      if(length(max(dd,0.))>17.)discard;
      float d=length(p)-radius;
      if(d < -1.8)discard;
      float aura=clamp(1.-abs(d)*.6,0.,1.);
      vec3 col=mix(vec3(.09,.38,.94),vec3(.12,.91,1.),aura);
      float a=smoothstep(-.12,.35,d)*.38+.448*aura*aura;
      a+=.061*step(.776,fract((d-time*1.524)/4.65))*step(0.,d);
      gl_FragColor=vec4(col,a);
    }`
  }),0,.069,0);field.rotation.x=-PI/2;field.renderOrder=1;
  const shell=mesh(group1,new T.CylinderGeometry(1,1,1,112,1,true),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform float time;uniform float radius;
    void main(){vec2 dd=abs(p.xz*radius)-vec2(39.5,21.);
      if(length(max(dd,0.))>18.)discard;
      float a=pow(.5-p.y,2.)*.44;float sh=step(.971,fract(atan(p.x,p.z)*27.375+time*.18));
      gl_FragColor=vec4(.25+.7*sh,.94,1.,a*(1.+.73*sh));
    }`
  }),0,2.613,0);shell.renderOrder=2;
  return {group:group1,update(game,t){
    group1.visible=game.mode==='battle';uniforms.radius.value=game.ring.r;uniforms.time.value=t;
    shell.scale.set(game.ring.r,5.1,game.ring.r);
  }};
}
export function cup(){
  const g=group(),shiny=mat(0xffbc26,.212,.71),darkGold=mat(0xe68615,.289,.49);
  cyl(g,0x113f73,0,.181,0,1.531,.359,'y',1.491,28);
  cyl(g,shiny,0,.418,0,1.52,.108,'y',1.489,28);
  cyl(g,0x184b8d,0,.621,0,1.362,.36,'y',1.319,28);
  cyl(g,shiny,0,1.139,0,.915,.703,'y',.269,28);
  torus(g,shiny,0,1.536,0,.367,.188,'y',26);
  cyl(g,darkGold,0,1.804,0,.312,.475,'y',.71,28);
  const v=[[.05,1.838],[.766,1.94],[1.154,2.199],[1.41,2.586],[1.574,3.195],[1.75,4.22],[1.78,4.42],[1.67,4.42],[1.51,3.31],[1.384,2.707],[.899,2.309],[.03,2.185]].map(a=>new T.Vector2(...a));
  mesh(g,new T.LatheGeometry(v,48),shiny);
  torus(g,shiny,0,4.38,0,1.76,.139,'y',46);
  for(const s of S)tube(g,shiny,[[1.65*s,4.034,0],[2.63*s,4.054,0],[2.546*s,3.063,0],[1.873*s,2.568,0],[1.016*s,2.322,0]],.184,false,22,8);
  const star=new T.Shape();
  for(let i=0;i<10;i++){
    const a=PI/2+i*PI/5,r=i%2?.347:.736;
    star[i?'lineTo':'moveTo'](r*cos(a),r*sin(a));
  }
  star.closePath();
  mesh(g,new T.ExtrudeGeometry(star,{depth:.238,bevelThickness:.041,bevelSize:.054,bevelSegments:2}),mat(0xfff4a4,.217,.391),0,3.342,1.46).rotation.x=-.155;
  return batch(g);
}
