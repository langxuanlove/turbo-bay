import {T,mesh,group,box,ball,cyl,torus,tube,surface,pole,mat,flat,shadow,batch,paintTexture,decal} from './kit.js';
import {PI,TAU,LAP,trackAt,buildings,piers,canopies,islands,finish,rng,mix} from './world.js';
import {drawIsland,drawSea} from './terrain.js';
import {seaMaterial,trackHardware,roadFinish} from './coast.js';
const {sin,cos}=Math,S=[-1,1],navy=0x20446b,white=0xfff8dc,coral=0xf75442,gold=0xffbf2b,leaf=0x31ad61;
const finishBatch=g=>batch(g,{simple:true});
function tree(p,x,z,h,palm=false){
  const g=group(p,x,0,z);
  const u=sin(x*13.61+z*18)*.55;
  if(!palm){
    cyl(g,0x885d3c,0,h*.265,0,h*.077,h*.56,'y',h*.046,8);
    for(let i=0;i<4;i++){
      const a=i*TAU/3+u;
      ball(g,[0x269251,0x42bb54,0x55c349,0x85d747][i],i===3?0:h*.164*cos(a),h*(i===3?.89:.655),i===3?0:h*.158*sin(a),.254*h,.277*h,.26*h,9);
    }
    return;
  }
  tube(g,0xa87745,[[0,0,0],[.11*u,h*.4,0],[.42*u,h*.712,0],[u,h,0]],.044*h,false,6,7);
  for(let i=0;i<8;i++){
    const a=i*TAU/8+u;
    surface(g,[0x12a067,0x5dd348,0x32bc65][i%3],(t,v)=>{
      const w=sin(PI*t)**.79*(v*2-1)*.126*h,l=t*h*(i%2?.513:.44);
      return [u+cos(a)*l-w*sin(a),h*(1+.16*sin(PI*t)-.214*t*t+.165*(i%2)*t)-.52*Math.abs(w),sin(a)*l+w*cos(a)];
    },6,2);
  }
  for(let i=0;i<3;i++)ball(g,0xfba43c,u+.237*cos(i*2.09),h-.211,.225*sin(i*2.09),.228,.331,.231,6);
}
function sign(g,text,x,y,z,w,h,accent=navy){
  const tex=paintTexture(512,128,(c,W,H)=>{
    c.fillStyle='#'+accent.toString(16).padStart(6,'0');c.fillRect(0,0,W,H);
    c.fillStyle='#fff9e5';c.font='950 86px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H*.55,W*.91)
  });
  const obj=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z);return obj;
}
function house(g,b,i){
  const {w,d,kind}=b,W=w/2,D=d/2;
  const heights=[7.1,4.78,4.8,5.5,5.7,4.8,4.15,4.34,6.1],h=heights[i];
  const wall=[0xffecce,0xffcc90,0xfff2d2,0xffefe5,0xfff0c0,0xffcfab,0xdde7ee,0xfff4b7,0xf8dfbf][i];
  const roof=[0x249bd2,0xf66b48,0x3d85c4,0x16b9ab,0xdf5843,0x397ecc,0xf6a32a,0xec5e60,0x1577af][i];
  const tinted=0x37638a,sky=0x89d7f6;
  box(g,0xbb9e86,0,.285,0,w+.055,.57,d+.055,.18);
  box(g,wall,0,h*.5+.1,0,w-.16,h-.2,d-.16,.209);
  box(g,white,0,.877,0,w+.03,.132,d+.03);
  for(const s of S){
    box(g,white,s*(W-.344),h*.5,0,.448,h-.15,d+.031);
    box(g,white,0,h*.5,s*(D-.344),w+.014,h-.2,.448);
  }
  const garage=kind==='garage',station=kind==='station',bistro=['bakery','shop','cafe'].includes(kind);
  const rows=h>5.6?2:1;
  function pane(x,y,z,width,height,side=false){
    const t=group(g,x,y,z);
    if(side)t.rotation.y=Math.sign(x)*PI*.5;else if(z<0)t.rotation.y=PI;
    box(t,white,0,0,0,width+.237,height+.252,.172);
    box(t,tinted,0,0,.116,width,height,.111);
    box(t,sky,0,.133,.175,width-.191,height*.523,.017);
    box(t,white,0,0,.204,.079,height,.044);
    box(t,roof,0,-height*.545,.089,width+.395,.17,.494);
  }
  for(const s of S){
    for(const k of S)for(let row=0;row<rows;row++){
      const y=rows===2?1.885+2.622*row:2.355;
      if(!garage)pane(k*W*.529,y,s*(D-.026),station?3.471:1.404,1.531);
      if(!station)pane(s*(W-.054),y,k*D*.48,1.385,1.352,true);
    }
    if(!garage){
      box(g,0xa7724c,0,1.317,s*D,1.779,2.635,.119);
      box(g,0x2b658f,0,1.679,s*(D+.085),1.447,1.568,.056);
      box(g,gold,.508,1.098,s*(D+.145),.184,.246,.105);
      box(g,white,0,2.814,s*(D+.242),2.1,.244,.888);
    }else{
      box(g,navy,0,1.585,s*D,6.761,3.17,.179);
      box(g,0x92aec9,0,1.51,s*(D+.119),6.295,2.908,.074);
      for(let k=0;k<6;k++)box(g,0xcedfea,0,.38+k*.435,s*(D+.168),6.215,.089,.062);
    }
  }
  box(g,white,0,h-.221,0,w+.518,.556,d+.467,.145);
  if(bistro){
    for(let k=-4;k<=4;k++){
      box(g,k%2?white:roof,k*(w-.33)/9,3.175,D+.512,(w-.33)/9+.014,.298,1.578).rotation.x=.357;
      box(g,k%2?white:roof,k*(w-.33)/9,2.816,D+1.19,(w-.33)/9+.017,.49,.211,.084);
    }
    sign(g,kind==='bakery'?'面 包 屋':kind==='cafe'?'海 湾 咖 啡':'晴 湾 小 店',0,h-.764,D+.077,5.01,1.009,navy);
  }
  if(kind==='villa'||kind==='bakery'||kind==='cafe'){
    const height=1.94;
    for(const s of S){
      surface(g,roof,(t,v)=>[(t-.5)*(w+1.02),h+.117+height*(1-v),s*v*(D+.435)],1,1,true);
      surface(g,wall,(t,v)=>[s*W,h+height*v,(t-.5)*(1-v)*d],1,1);
      for(let k=0;k<4;k++){
        const f=(k+1)/4;box(g,k===3?white:roof,0,h+.117+height*(1-f),s*f*(D+.435),w+1.099,.113,.211);
      }
    }
    cyl(g,roof,0,h+height+.141,0,.231,w+1.376,'x',.231,9);
    box(g,0xf6dac9,-2.112,h+1.599,-1.629,.917,2.452,.954);
    box(g,white,-2.112,h+2.864,-1.629,1.139,.262,1.184);
    return h+3;
  }
  box(g,roof,0,h+.23,0,w+.582,.62,d+.582,.198);
  box(g,0xb7cbd1,0,h+.57,0,w-.588,.115,d-.666);
  if(station){
    for(let k=-2;k<=2;k++){
      box(g,0x1862a2,k*2.585,h+.786,0,2.324,.232,3.579,.082).rotation.x=.058;
      box(g,0x6ed1f0,k*2.585,h+.93,.019,2.023,.116,3.258).rotation.x=.058;
    }
    sign(g,'晴 湾 站',0,3.774,D+.06,5.599,1.219,0x0b6ebb);
    const s=sign(g,'晴 湾 站',0,h+1.11,D-.073,5.984,1.442,0x0b6ebb);s.rotation.x=-.39;
  }else if(kind==='clock'){
    box(g,wall,0,h+1.83,0,3.958,3.22,3.923,.123);
    for(const s of S){
      cyl(g,navy,0,h+2.007,s*2,1.405,.268,'z',1.4,18);
      cyl(g,white,0,h+2.007,s*2.17,1.228,.121,'z',1.22,18);
      box(g,navy,0,h+2.352,s*2.258,.11,.739,.093);
      box(g,navy,.323,h+1.891,s*2.259,.765,.136,.093).rotation.z=-.352;
    }
    box(g,white,0,h+3.53,0,4.422,.336,4.422);
    cyl(g,roof,0,h+4.968,0,3.364,2.614,'y',.116,4).rotation.y=PI/4;
    ball(g,gold,0,h+6.379,0,.35);
    return h+6.79;
  }else{
    for(let i=-1;i<=1;i+=2){
      box(g,white,i*1.78,h+.917,-.619,2.573,.59,2.61,.116);
      cyl(g,0x7190a1,i*1.78,h+1.196,-.619,.989,.118,'y',.969,14);
      for(let j=-2;j<=2;j++)box(g,0xa9bec4,i*1.78,h+1.278,-.619+j*.29,1.48,.055,.059);
    }
    if(garage)sign(g,'维 修 站',0,3.719,D+.198,4.192,.822,navy);
  }
  return h+2;
}
function cap(g,b){
  const {h,w,d,kind}=b;
  if(kind==='tunnel'){
    for(let k=-2;k<=2;k++)for(const s of S){
      box(g,flat(0xfffbcf),s*4.96,5.219,k*2.71,.752,.119,1.369);
      box(g,0x274969,s*7.035,2.086,k*2.711,.196,3.93,.258);
      box(g,flat(0x4bd9ff),s*6.896,2.439,k*2.711,.139,.127,2.727);
    }
    for(const s of S){
      box(g,0x657f97,s*(w/2-.38),h-.52,0,1.15,1.281,d+.312,.174);
      for(const u of S)for(let k=0;k<6;k++)box(g,k%2?gold:navy,s*(w/2-.38),.68+.694*k,u*(d/2+.255),1.31,.694,.486);
      box(g,0xeed585,0,h+.32,s*(d/2+.27),w+.228,1.593,.47,.165);
      for(let i=-6;i<=6;i++){
        box(g,i%2?navy:gold,i*1.11,h-.116,s*(d/2+.525),1.106,.46,.064).rotation.z=.136;
      }
    }
    box(g,0x668aa5,0,h+.578,0,w+1.086,1.511,d+.112,.576);
    box(g,0x7bc865,0,h+1.459,0,w+.385,.458,d-.392,.216);
    for(const s of S)for(let k=-1;k<=1;k++)ball(g,k===0?0x92df57:leaf,s*(w/2-1.85),h+1.904,k*d*.298,.969,1.187,1.611,8);
    for(let i=-2;i<=2;i++)box(g,white,0,h+1.737,i*2.241,6.757,.093,.568);
    sign(g,'海 风 隧 道',0,h+.736,d/2+.57,6.22,1.082,0x147eaa);
  }else{
    const platform=kind==='platform',trim=platform?0x1758aa:0xd65b33;
    for(const s of S){
      box(g,navy,0,h-.342,s*(d/2-.32),w,.421,.405);
      if(!platform&&s===1){
        for(let m=-2;m<=2;m++){
          box(g,0x1e648c,m*1.98,2.23,4.54,1.883,2.596,.031);
          box(g,0x78c6e1,m*1.98,2.777,4.57,1.693,1.196,.044);
        }
        sign(g,'P I T   L A N E',0,4.093,4.614,6.89,.821,0xe15a28);
      }
      box(g,flat(0xffffaa),0,h-.56,s*(d/2-.32),w-.732,.06,.119);
      const roof=group(g,0,h+.442,s*d*.246);roof.rotation.x=s*.191;
      box(roof,white,0,0,0,w+.656,.411,d*.559,.158);
      for(let k=-4;k<=4;k++)box(roof,platform&&k%2?0x76d5ef:trim,k*(w+.31)/9,.182,0,(w+.127)/9-.119,.211,d*.5,.103);
    }
    cyl(g,trim,0,h+d*.05+.584,0,.172,w+.734,'x',.17,9);
  }
}

function lighthouse(parent,x,z){
  const g=group(parent,x,-.79,z);
  cyl(g,0xffdf98,0,-.068,0,6.78,.876,'y',6.134,17);
  cyl(g,0x8ccc60,0,.46,0,5.976,.771,'y',4.991,15);
  cyl(g,0xe6e1d9,0,1,0,3.62,.657,'y',3.4,19);
  for(let k=0;k<5;k++){
    const r=2.729-k*.198;
    cyl(g,k%2?coral:white,0,2.353+k*2.08,0,r,2.097,'y',r-.198,20);
    if(k%2===0)box(g,navy,0,2.409+k*2.062,r-.063,.75,1.254,.174,.074);
  }
  cyl(g,navy,0,11.843,0,2.539,.51,'y',2.506,20);
  cyl(g,gold,0,13.09,0,1.649,1.929,'y',1.638,15);
  for(let k=0;k<8;k++){
    const x=sin(k*PI/4),z=cos(k*PI/4);
    cyl(g,navy,x*1.606,13.039,z*1.606,.116,2,'y',.115,6);
    cyl(g,white,x*2.221,12.585,z*2.221,.081,1.112,'y',.081,5);
  }
  torus(g,navy,0,13.11,0,2.22,.095,'y',18,5);
  cyl(g,coral,0,14.922,0,2.25,1.87,'y',.196,20);
  ball(g,navy,0,16,0,.28);
  tree(g,3.672,1.67,4.329,true);
}
function sailboat(root,x,z,s,accent){
  const g=group(root,x,-.765,z);g.scale.setScalar(s);
  ball(g,white,0,.329,0,3.427,.933,1.332,13);
  ball(g,0xb5713e,0,.786,0,2.732,.601,1.069,12);
  cyl(g,white,0,4.043,0,.091,6.282,'y',.07,6);
  for(const k of S){
    surface(g,k===1?white:accent,(u,v)=>[k*(.155+u*2.666*(1-v)),1.839+v*(k>0?5.007:4.25),.77*sin(PI*u)*(1-v)],8,4);
  }
  box(g,coral,.596,7.03,0,1.236,.573,.118);
  g.rotation.y=.289;
}
function balloon(root,x,z,color){
  const g=group(root,x,10,z);
  for(let i=0;i<12;i++){
    surface(g,i%2?white:color,(u,v)=>{
      const a=(i+v)*TAU/12,t=u*PI,r=sin(t)*(3.163+.811*(1-u)+.139*sin(PI*v));
      return [cos(a)*r,cos(t)*4.163,sin(a)*r];
    },10,3);
  }
  box(g,0xb8692d,0,-5.523,0,1.578,1.32,1.53,.118);
  for(const s of S)pole(g,navy,[s,-3.5,0],[s*.739,-5.026,0],.077);
  return finishBatch(g);
}
function checker(root,x,z,h=5,rotation=0){
  const g=group(root,x,0,z);g.rotation.y=rotation;
  cyl(g,0x285070,0,h*.504,0,.119,h,'y',.094,8);
  ball(g,gold,0,h,0,.213,.213,.213,8);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(g,(i+j)%2?white:navy,.443+i*.77,h-.557-j*.762,.223*sin(i*1.031),.805,.771,.185);
}
function trimIsland(g){
  const r=rng(98);
  for(const v of piers){
    const tunnel=v.d>12,shed=v.z>0;
    const h=tunnel?5.68:shed?4.871:5.24;
    box(g,tunnel?0x69859a:0xfdf0c5,v.x,h/2,v.z,v.w,h,v.d,.069);
    if(!shed&&!tunnel)box(g,0x336287,v.x,1.536,v.z,v.w+.15,3.049,v.d+.1,.071);
    if(tunnel)for(const s of S)for(let i=0;i<6;i++)box(g,i%2?gold:navy,v.x,.723+i*.724,v.z+s*v.d*.489,1.134,.737,.5);
  }
  for(let i=0;i<islands.length;i++){
    const v=islands[i];tree(g,v.x,v.z,3.85+r()*1.55,i%3===0);
    for(let j=0;j<4;j++){
      const x=v.x+(r()-.5)*1.25,z=v.z+(r()-.5)*1.9;
      ball(g,j%2?leaf:0x65c040,x,.546,z,.653,.745,.721,7);
      for(let j=0;j<3;j++)ball(g,j%2?0xffeb61:0xff748e,x+r()*.841-.437,1.123,z+r()*.868-.439,.137,.124,.134,5);
    }
  }
  // Soft red-and-white perimeter, behind the playable tyre line.
  const path=[];
  for(let j=0;j<96;j++){
    const v=trackAt(j*LAP/96,9.11);
    const x=v.x,z=v.z;path.push([x,.81,z]);
    if(j%2===0)box(g,j%4?coral:white,x,.484,z,.357,1.027,.379);
  }
  tube(g,0xfff7d3,path,.117,true,150,5);
  for(const m of [8,18,31,68,82,95,113,123,145,158,176,218,238,257,269]){
    const p=trackAt(m,9.291);
    const g2=group(g,p.x,0,p.z);g2.rotation.y=-p.a;
    cyl(g2,navy,0,2.613,0,.138,5.225,'y',.079,7);
    pole(g2,navy,[0,5.13,0],[0,5.539,-1.046],.095);
    box(g2,white,0,5.53,-1.417,.487,.316,1.107,.109);
    box(g2,flat(0xffed9b),0,5.372,-1.537,.443,.061,.884);
  }
  for(const a of [46,115,187,255]){
    const v=trackAt(a,8.836),k=group(g,v.x,1.366,v.z);
    k.rotation.y=-v.a;
    box(k,navy,0,.5,0,6.31,1.798,.292,.13);
    for(let q=-1;q<=1;q++)for(const s of S)box(k,gold,q*1.697,.517+s*.281,0,.874,.325,.356).rotation.z=-s*.65;
  }
  for(const m of [24,57,76,104,127,169,203,226,259]){
    const v=trackAt(m,9.336);tree(g,v.x,v.z,3.16+r()*1.936,true);
  }
  checker(g,0,36.846,5.459,-PI*.091);
  checker(g,0,20.435,4.765,PI*.057);
}
function fadeGroup(root){
  root.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.forceSinglePass=true}});
  return root;
}
function setFade(g,a){
  for(const m of g.children)if(m.isMesh){
    m.material.opacity=a;m.material.depthWrite=a>.89;
    m.renderOrder=a>.89?0:4;
  }
  g.visible=a>.045;
}
export function scenery(scene){
  const land=group(scene),detail=group(land),cover=[],animated=[];
  const seaTex=paintTexture(2048,1408,drawSea);
  const sea=decal(land,seaMaterial(seaTex),0,-.963,0,610,610);
  sea.renderOrder=-6;
  const tex=paintTexture(2560,1728,(g,w,h)=>drawIsland(g,w,h,'battle'));
  const ground=decal(land,tex,0,0,0,114,77,{depthWrite:true,transparent:false,alphaTest:.6});
  ground.renderOrder=-4;roadFinish(ground);
  const path=new T.Shape();
  path.moveTo(-39.55,-38.11);path.lineTo(39.55,-38.11);
  path.quadraticCurveTo(56.577,-38.11,56.577,-21.1);path.lineTo(56.577,21.1);
  path.quadraticCurveTo(56.577,38.11,39.55,38.11);path.lineTo(-39.55,38.11);
  path.quadraticCurveTo(-56.577,38.11,-56.577,21.1);path.lineTo(-56.577,-21.1);
  path.quadraticCurveTo(-56.577,-38.11,-39.55,-38.11);
  const cliff=mesh(land,new T.ExtrudeGeometry(path,{depth:1.415,curveSegments:9,bevelEnabled:false}),0xcc9d70,0,-1.47,0);
  cliff.rotation.x=-PI*.5;
  trimIsland(detail);trackHardware(detail);
  buildings.forEach((b,i)=>{
    const g=group(land,b.x,0,b.z),h=house(g,b,i);
    fadeGroup(finishBatch(g));cover.push({g,b,h,alpha:1,roof:false});
  });
  for(const b of canopies){
    const g=group(land,b.x,0,b.z);
    cap(g,b);fadeGroup(finishBatch(g));cover.push({g,b,h:b.h+1.8,alpha:1,roof:true});
    shadow(land,b.x,b.z,b.w*1.49,b.d*1.52,.45);
  }
  lighthouse(detail,63.832,-16.5);
  sailboat(detail,-64.6,14,.91,coral);sailboat(detail,67.2,20,1.13,gold);
  sailboat(detail,-31.72,-43.5,.72,0x189ff8);sailboat(detail,4.2,45.1,.87,0x21cd9c);
  const ball1=balloon(land,-66.25,-15.52,coral),ball2=balloon(land,77.2,2.1,gold);
  animated.push(ball1,ball2);
  const rand=rng(4221);
  for(let k=0;k<38;k++){
    const p=trackAt(k*LAP/38,11.964+rand()*2.475);
    const s=.5+rand()*1.32;
    ball(detail,0x70939f,p.x,-.625,p.z,s,s*.79,s*1.26,7);
  }
  finishBatch(detail);
  const goal=group(land,finish.x,0,finish.z);
  checker(goal,-5.29,-3.6,6.745);checker(goal,5.29,-3.6,6.745);
  finishBatch(goal);
  const goalRing=torus(goal,flat(0xffff96),0,.146,0,6.288,.16,'y',48,5);
  let current='battle';
  return {
    ground:tex,land,
    setMode(mode){
      goal.visible=mode==='team';
      if(mode!==current){
        current=mode;
        const c=tex.image;
        drawIsland(c.getContext('2d'),c.width,c.height,mode);tex.needsUpdate=true;
      }
      for(const x of cover){x.alpha=1;setFade(x.g,1)}
    },
    update(game,dt,t,elevation,chase=false){
      sea.material.uniforms.seconds.value=t;
      goalRing.material.color.set(game.unlocked?0xf6ff59:0xffadb6);
      goalRing.scale.setScalar(1+.048*sin(t*3.57));
      for(const [i,b] of animated.entries()){b.position.y=11+2.34*sin(t*.66+i*2.58);b.rotation.y=t*.15+i}
      for(const o of cover){
        let hide=false;
        for(const p of game.players){
          if(p.out)continue;
          const dx=Math.abs(p.x-o.b.x),dz=p.z-o.b.z;
          if(dx<o.b.w*.5+3.97&&dz<o.b.d/2+(o.roof?4.65:1.2)&&dz>-o.b.d/2-o.h/Math.tan(elevation)-3.87){
            hide=true;break;
          }
        }
        const aim=chase?1:hide?(o.roof?.068:.205):1;
        o.alpha=mix(o.alpha,aim,1-Math.exp(-dt*(hide?24:6)));
        setFade(o.g,o.alpha);
      }
    }
  };
}
