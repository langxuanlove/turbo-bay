import {PI,TAU,trackAt,LAP,rng,buildings,piers,islands,hazards} from './world.js';

function round(g,x,z,w,d,r){
  g.beginPath();
  if(g.roundRect){g.roundRect(x-w/2,z-d/2,w,d,r);return}
  g.moveTo(x-w/2+r,z-d/2);
  g.arcTo(x+w/2,z-d/2,x+w/2,z+d/2,r);
  g.arcTo(x+w/2,z+d/2,x-w/2,z+d/2,r);
  g.arcTo(x-w/2,z+d/2,x-w/2,z-d/2,r);
  g.arcTo(x-w/2,z-d/2,x+w/2,z-d/2,r);
  g.closePath();
}
function dot(g,x,y,r,color){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill()}
function block(g,x,y,w,h,c,r=0){
  g.fillStyle=c;if(!r)g.fillRect(x-w/2,y-h/2,w,h);else{round(g,x,y,w,h,r);g.fill()}
}
function shade(g,x,z,w,d,opacity){
  g.save();g.translate(x,z);g.scale(w*.75,d*.75);
  const s=g.createRadialGradient(0,0,.18,0,0,1);
  s.addColorStop(0,'rgba(23,49,79,'+opacity+')');s.addColorStop(1,'rgba(23,49,79,0)');
  dot(g,0,0,1,s);g.restore();
}
function strokes(g,color,width,dash=[]){
  g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
function rectLoop(g,offset,stroke,l,dash=[]){
  round(g,0,0,92+2*offset,56+2*offset,12+offset);strokes(g,stroke,l,dash);
}
function line(g,x1,y1,x2,y2,c,w,dash){
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);strokes(g,c,w,dash);
}
function kerb(g,offset){
  rectLoop(g,offset,'#f5f7eb',.77);rectLoop(g,offset,'#ff6250',.78,[2.15,2.15]);
}
function arrow(g,x,z,a,scale,c){
  g.save();g.translate(x,z);g.rotate(a);g.scale(scale,scale);
  g.beginPath();g.moveTo(-1,-.85);g.lineTo(0,0);g.lineTo(-1,.85);g.lineTo(-.32,.85);g.lineTo(.72,0);g.lineTo(-.32,-.85);g.closePath();g.fillStyle=c;g.fill();g.restore();
}
function railway(g){
  rectLoop(g,-4.15,'#616777',3.51);
  rectLoop(g,-4.15,'#817d78',3.13);
  rectLoop(g,-4.15,'#524f50',2.65,[.255,.715]);
  rectLoop(g,-4.15,'#ae9081',2.34,[.18,.79]);
  for(const d of [-4.98,-3.32]){
    rectLoop(g,d,'#393f56',.266);
    rectLoop(g,d-.041,'#e3e8f0',.14);
  }
  for(const x of [-46,46])for(const z of [-6,6]){
    for(let d=-12;d<=12;d++){
      const a=x<0?PI/2:-PI/2;
      if(z<0&&x===46)continue;
      if(d%3===0)arrow(g,x+Math.sign(x)*2,z+d*.46,a,.77,'#fbfcdfaa');
    }
  }
}
export function drawIsland(g,w,h,mode='battle'){
  const r=rng(3832),pick=a=>a[Math.floor(r()*a.length)];
  g.save();g.scale(w/114,h/77);g.translate(57,38.5);
  round(g,0,0,113.6,76.6,17.3);g.clip();
  const grass=g.createLinearGradient(-40,-41,45,41);
  grass.addColorStop(0,'#82d55d');grass.addColorStop(.56,'#b7e868');grass.addColorStop(1,'#61ca69');
  block(g,0,0,114,77,grass);
  for(let ix=-60;ix<=60;ix+=3.75)for(let iz=-40;iz<=40;iz+=3.75){
    if((ix+iz)/3.75%2>0)block(g,ix,iz,3.75,3.75,'#fff69b15');
  }
  for(let i=0;i<2200;i++){
    const x=r()*113.5-56.75,z=r()*76-38;
    dot(g,x,z,.035+r()*.114,pick(['#52ab5091','#4599549e','#ebfb8499','#fff9c4c4']));
    if(i%6===0){
      for(let j=0;j<3;j++)line(g,x,z,x+(.4*j-.4)*.6,z-.23-r()*.177,'#45995891',.064);
    }
  }
  // Outer seawall, light concrete pavements and the two-lane asphalt ring.
  round(g,0,0,112.65,75.8,16.93);strokes(g,'#ffdfa2',1.41);
  round(g,0,0,111.85,74.5,16.9);strokes(g,'#fff5d1',.37);
  rectLoop(g,0,'#7d9096',14.79);rectLoop(g,0,'#e3e1c7',14.5);
  rectLoop(g,0,'#b5c2bc',14.23,[.066,1.29]);
  rectLoop(g,0,'#425d75',12.16);rectLoop(g,.11,'#657287',11.83);
  rectLoop(g,1.72,'#737f94',7.66);
  rectLoop(g,.12,'#6e7b91',1.58);rectLoop(g,4.09,'#6c7990',1.66);
  kerb(g,-6.26);kerb(g,6.24);
  rectLoop(g,5.7,'#fffbf5',.153);rectLoop(g,-2.068,'#fff9dc',.158);
  rectLoop(g,1.91,'#fffdec',.203,[2.25,2.05]);
  for(const x of [-10.95,10.95]){
    const start=x<0?-22.4:-22.6;
    line(g,x,start,x,7.1,'#f6dd98',2.85);
    line(g,x,start,x,7.1,'#dfbb73',2.8,[.074,1.03]);
  }
  for(const [x,z,sw,sh] of [[-31,-14,13,11.5],[32,-13,12,12.2],[19,-14,11,12],[-18,-14.6,10.4,11.4],[-31,13,12.6,12.4],[-17.8,14,10.6,11.4],[13.2,14,10.2,11.4],[31,13.2,12.6,12.6],[-5.1,13.5,11.4,12],[0,-14.83,18.46,13.59]]){
    block(g,x,z,sw,sh,'#b4c8ba',1.35);
    block(g,x,z,sw-.36,sh-.36,'#f2dfbd',1.1);
    for(let i=-sw/2+1.28;i<sw/2-1;i+=1.14)line(g,x+i,z-sh/2+.45,x+i,z+sh/2-.45,'#decba7',.055);
    for(let i=-sh/2+1.28;i<sh/2-1;i+=1.14)line(g,x-sw/2+.45,z+i,x+sw/2-.45,z+i,'#decba7',.055);
  }
  for(const [x,z,d] of [[-5.1,13.6,11.47],[0,-18.48,18.3]]){
    block(g,x,z,d,6.31,'#c1d7d2',.65);
    for(let i=-d/2+1;i<d/2-.28;i+=3.83){
      line(g,x+i,z-2.4,x+i,z+2.57,'#ffffffb8',.13);
    }
  }
  block(g,-5.15,7.13,9.6,7.19,'#92a1b0',.6);
  const routes=[[-45.3,0,45.8,0,8.9],[22.21,0,22.21,27.8,5.66]];
  for(const [x,y,x1,y1,d] of routes){
    line(g,x,y,x1,y1,'#ddd9c9',d+2.07);
    line(g,x,y,x1,y1,'#ffffff',d+.47);
    line(g,x,y,x1,y1,'#77889b',d);
    if(d>6){
      line(g,x,.18,x1,.18,'#ffe679',.121);
      line(g,x,-.18,x1,-.18,'#ffe679',.121);
      for(const x0 of [-38.7,38.7,-12.8,12.8])for(let k=-3;k<=3;k++)block(g,x0,k*1.02,1.77,.626,'#f4f4eb');
      for(let j=-1;j<=1;j+=2)for(let k=-29;k<=30;k+=19.4)arrow(g,k+j*2,j*2.34,j===1?0:PI,.83,'#faf9ecb5');
    }else line(g,x,y,x1,y1,'#f1fbff',.15,[1.7,1.5]);
  }
  if(mode==='race'){
    for(let index=0;index<20;index++){
      const v=trackAt(index*LAP/20+8,.1),p=trackAt(index*LAP/20+8,3.76);
      for(const a of [v,p])arrow(g,a.x,a.z,a.a,.98,'#fcfbebda');
    }
  }
  for(let i=0;i<24500;i++){
    const x=r()*114-57,z=r()*76-38;
    block(g,x,z,.062+r()*.095,.062+r()*.086,r()>.5?'#ffffff1f':'#20304e12');
  }
  railway(g);
  // Start line is a functional gate, not just a road marking.
  for(let a=0;a<3;a++)for(let b=0;b<18;b++)block(g,(a-1)*.67,22.31+b*.663,.685,.681,(a+b)%2?'#223148':'#fcfbea');
  for(const z of [23.9,28,32.15]){
    for(let i=0;i<2;i++){
      const x=-1.61-i*8.2;
      line(g,x,z-1.53,x,z+1.53,'#fffff8e0',.126);
      for(const s of [-1,1])line(g,x,z+s*1.53,x-1.39,z+s*1.53,'#fffff8e0',.126);
    }
  }
  if(mode==='team')for(const p of hazards){
    const col='#8d66c2';
    for(let i=0;i<4;i++)dot(g,p.x+Math.sin(i*2)*1.026,p.z+Math.cos(i*2)*.651,1.661,col);
    dot(g,p.x-.565,p.z-.61,.456,'#edd6ff');
    dot(g,p.x+.281,p.z-.83,.239,'#ffefff');
  }
  for(const b of [...buildings,...piers,...islands]){
    shade(g,b.x-.61,b.z-.886,b.w+3.63,b.d+4.6,.5);
    block(g,b.x-1.13,b.z-1.09,b.w+.14,b.d+.39,'#31445938',Math.min(.58,b.w/2,b.d/2));
  }
  g.restore();
}
export function drawSea(g,w,h){
  const r=rng(410);const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#268bd5');grad.addColorStop(.3,'#1dc2e6');grad.addColorStop(.6,'#22c6e2');grad.addColorStop(1,'#047fc5');
  g.fillStyle=grad;g.fillRect(0,0,w,h);g.save();g.scale(w/240,h/168);g.translate(120,84);
  for(let i=0;i<720;i++){
    const x=r()*224-112,z=r()*164-82;
    g.beginPath();g.ellipse(x,z,1.4+r()*5,.43+r()*1.85,r()*.18,0,TAU);
    g.fillStyle=r()>.5?'#98faff18':'#089ad71f';g.fill();
  }
  for(let i=0;i<6;i++){
    round(g,0,0,115+i*3.9,78+i*3.9,17+i*1.73);strokes(g,'#73f4e040',5.3);
  }
  round(g,0,0,114.2,78,17.6);strokes(g,'#fffce1c4',2.4);
  round(g,0,0,117.3,81.25,18.9);strokes(g,'#c4ffebba',.58,[4.7,3.36]);
  for(let i=0;i<2260;i++){
    const x=r()*231-115.5,z=r()*163-81;
    line(g,x,z,x+.16+r()*1.86,z-r()*.3,r()>.69?'#c9ffff9a':'#d5fffc64',.06+r()*.175);
  }
  g.restore();
}
