// All map coordinates are shared by the physics, routing and the 3-D scenery.
// x points right and z points down on the island. A heading of zero points east.
export const PI=Math.PI, TAU=PI*2, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const face=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
export const pt=(x,z)=>({x,z});
export const MAX_HP=5;
export const DRIVERS=[
  {name:'小橘',color:'#ff792d',dark:'#be4118',light:'#ffdeba',mascot:'fox'},
  {name:'小蓝',color:'#2588ff',dark:'#1258ca',light:'#c9ebff',mascot:'penguin'},
  {name:'小绿',color:'#13ba88',dark:'#047e66',light:'#c2f7d6',mascot:'frog'}
];
export const CARS=[
  {name:'晴湾号高铁',short:'晴湾号',model:'EXPRESS',type:'train',paint:0xf3f8ff,mark:0x0a67df,length:7.6,width:2.55,tip:'流线车头 · 双音汽笛'},
  {name:'法拉利 458 Italia',short:'法拉利',model:'458 ITALIA',type:'aero',paint:0xff5707,length:5.84,width:2.77,tip:'中置引擎 · 三出排气',asset:'ferrari',yaw:-1},
  {name:'小米 SU7 Max',asset:'su7',yaw:1,short:'小米 SU7',model:'SU7',type:'sedan',paint:0x009bbd,length:6.14,width:2.66,tip:'海湾蓝 · 溜背轿跑'},
  {name:'特斯拉 Model 3',asset:'tesla',yaw:0,short:'特斯拉',model:'MODEL 3',type:'ev',paint:0xebf2ff,length:5.98,width:2.55,tip:'珍珠白 · 全景天幕'},
  {name:'宝马 M4 Competition',short:'宝马 M4',model:'M4',type:'sport',asset:'bmw',yaw:1,paint:0x2972f2,length:5.99,width:2.62,tip:'双肾格栅 · 运动轮圈'},
  {name:'布加迪 Bolide',short:'布加迪',model:'BOLIDE',type:'sportGT',asset:'bugatti',yaw:1,paint:0xffbf0c,length:6.02,width:2.72,tip:'赛道超跑 · X 形灯组'},
  {name:'泡泡小汽车',short:'泡泡车',model:'MINI',type:'mini',paint:0x82da54,length:5.14,width:2.52,tip:'苹果绿 · 奶油白车顶'},
  {name:'闪电警车',asset:'tesla',yaw:0,short:'警车',model:'POLICE',type:'police',paint:0xeef5ff,length:5.95,width:2.58,tip:'蓝白涂装 · 红蓝警灯'},
  {name:'云梯消防车',short:'消防车',model:'FIRE',type:'fire',paint:0xfc3b2c,length:6.55,width:2.72,tip:'双排云梯 · 救援水管'},
  {name:'大力工程车',short:'工程车',model:'DUMPER',type:'dump',paint:0xffae0b,length:6.28,width:2.86,tip:'加大轮胎 · 翻斗车厢'},
  {name:'福特 GT40 Mk II',short:'福特 GT40',asset:'ford',yaw:1,model:'GT40',type:'sportGT',paint:0x77c4ea,length:5.69,width:2.59,tip:'复古赛车 · 双条纹'}
];
export const MODES={
  battle:{name:'信号圈对战',tag:'捡宝箱，留在蓝圈里',desc:'开进蓝圈，收集宝箱。用冲击波碰碰对手，护盾能保护一次。最后留下的小车夺冠！',glyph:'battle'},
  race:{name:'环岛竞速',tag:'沿着赛道冲过终点',desc:'按住前进自动过弯，左右拨摇杆换道。跑完两圈，最先冲过格子线的小车夺冠。',glyph:'race'},
  team:{name:'组队闯关',tag:'三个伙伴一起到终点',desc:'一起收集 8 个宝箱，用冲击波赶走 5 个小机器人，再到右上角的旗子集合。队友之间不会掉爱心。',glyph:'team'}
};
export const ITEMS=[
  {name:'加速',label:'加速包',color:'#ffae16',tip:'短时间跑得更快'},
  {name:'护盾',label:'护盾',color:'#159df5',tip:'挡下一次碰撞或冲击波'},
  {name:'冲击波',label:'冲击波',color:'#9259ed',tip:'向四周扩散，靠近对手时用'},
  {name:'爱心',label:'爱心急救包',color:'#ff4e70',tip:'补回两颗爱心'}
];
export const X=55,Z=36.5, RX=46, RZ=28, RAD=12, A=RX-RAD, B=RZ-RAD, ARC=RAD*PI/2;
export const LAP=4*(A+B+ARC), LAPS=2;
export function trackAt(m,lane=0){
  let s=(m%LAP+LAP)%LAP;
  const arc=(h,x,z)=>{
    const a=h-s/RAD;
    return {x:x-(RAD+lane)*Math.sin(a),z:z+(RAD+lane)*Math.cos(a),a};
  };
  if(s<A)return {x:s,z:RZ+lane,a:0};s-=A;
  if(s<ARC)return arc(0,A,B);s-=ARC;
  if(s<2*B)return {x:RX+lane,z:B-s,a:-PI/2};s-=2*B;
  if(s<ARC)return arc(-PI/2,A,-B);s-=ARC;
  if(s<2*A)return {x:A-s,z:-RZ-lane,a:-PI};s-=2*A;
  if(s<ARC)return arc(-PI,-A,-B);s-=ARC;
  if(s<2*B)return {x:-RX-lane,z:-B+s,a:PI/2};s-=2*B;
  if(s<ARC)return arc(PI/2,-A,B);s-=ARC;
  return {x:-A+s,z:RZ+lane,a:0};
}
export const buildings=[
  [-31,-14,9.2,8.8,'hotel'],[-17.6,-14.2,8.2,8.4,'bakery'],
  [0,-11.8,14.8,5.6,'station'],[19.1,-14.8,8.4,8.8,'shop'],[32,-13,8.4,9,'villa'],
  [-32,13.4,8.6,8.4,'villa'],[-18.2,14.4,8.2,8.3,'garage'],
  [13.4,14.1,7.6,8.1,'cafe'],[31,13.1,9.7,8.5,'clock']
].map(([x,z,w,d,kind])=>({x,z,w,d,kind}));
// Station roof, workshop and tunnel span real driveable lanes. Only the piers are solid.
export const canopies=[
  {x:0,z:-18.5,w:17.2,d:6.7,h:5.25,kind:'platform'},
  {x:-5.1,z:15.1,w:11.3,d:9.1,h:4.8,kind:'shed'},
  {x:-46,z:-3.8,w:15.2,d:13.8,h:5.5,kind:'tunnel'}
];
export const piers=[
  {x:-53.25,z:-3.8,w:1.1,d:13.5},{x:-38.75,z:-3.8,w:1.1,d:13.5},
  {x:-5.1,z:19.33,w:11,d:.62},
  ...[-10.3,.1].map(x=>({x,z:11.15,w:.62,d:.62})),
  ...[-8.2,8.2].map(x=>({x,z:-15.65,w:.55,d:.55}))
];
export const islands=[
  [-25.5,-10.6,1.5,2.4],[-13.4,-18.1,1.05,1.6],[25.5,-16,1.65,2.8],[36.9,-8.4,1.4,2.2],
  [-37.2,10,1.4,2.6],[-24.6,14.3,1.7,3.35],[8.3,16,1.4,3.2],[35.7,18.2,1.25,2.3],
  [22.4,10.4,1.6,2.1]
].map(([x,z,w,d])=>({x,z,w,d}));
export const solids=[...buildings,...piers,...islands];
export const boxPoints=[
  [-46,-4],[-46,14],[-46,-19],[-32,-28],[-14,-28],[1,-28],[22,-28],[36,-28],
  [46,-12],[46,4],[46,20],[32,28],[16,28],[0,28],[-21,28],[-36,28],
  [0,-18.8],[-6,-19],[7,-19],[-31,-6],[-18,-6],[0,-4.6],[16,-6],[32,-5.5],
  [-35.6,.8],[-23,.2],[-10,1],[7,.6],[23.5,1],[38,1],
  [-31,6.3],[-17,6],[-5,15],[8,6],[22,16],[30,6.4],
  [-12,-20.8],[12,-20.9],[-24.5,21.7],[24.7,21.8],[0,5.4]
].map(([x,z])=>pt(x,z));
export const finish=pt(45,-16.3);
export const parking=[pt(41.6,-16.3),pt(46,-16.3),pt(50.4,-16.3)];
export const hazards=[pt(-24,1),pt(16,-3),pt(-32,26),pt(27,29),pt(46,7),pt(-46,-20),pt(1,-26)];
export function inside(p,r,pad=0){return Math.abs(p.x-r.x)<r.w*.5+pad&&Math.abs(p.z-r.z)<r.d*.5+pad}
export function clearPath(p,q,pad=0){
  // Parametric segment against every expanded obstacle, including tunnel portals.
  const dx=q.x-p.x,dz=q.z-p.z;
  for(const b of solids){
    const a=b.w*.5+pad,c=b.d*.5+pad,rx=b.x-p.x,rz=b.z-p.z;
    if(Math.min(0,dx)>rx+a||Math.max(0,dx)<rx-a||Math.min(0,dz)>rz+c||Math.max(0,dz)<rz-c)continue;
    let lo=0,hi=1;
    if(dx){const u=(rx-a)/dx,v=(rx+a)/dx;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}
    if(dz){const u=(rz-c)/dz,v=(rz+c)/dz;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}
    if(lo<hi&&hi>0&&lo<1)return false;
  }
  return true;
}
export function pushDisc(p,r,objects=solids){
  let hit=0;
  for(const b of objects){
    const dx=p.x-b.x,dz=p.z-b.z,hx=b.w*.5,hz=b.d*.5;
    if(Math.abs(dx)>hx+r||Math.abs(dz)>hz+r)continue;
    const ax=dx-clamp(dx,-hx,hx),az=dz-clamp(dz,-hz,hz),d2=ax*ax+az*az;
    if(d2>=r*r)continue;
    if(d2>1e-9){const s=r/Math.sqrt(d2)-1;p.x+=ax*s;p.z+=az*s}
    else if(hx-Math.abs(dx)<hz-Math.abs(dz))p.x=b.x+(dx>=0?1:-1)*(hx+r);
    else p.z=b.z+(dz>=0?1:-1)*(hz+r);
    hit++;
  }
  let x=clamp(p.x,-X+r,X-r),z=clamp(p.z,-Z+r,Z-r);
  const cx=Math.abs(x)-39,cz=Math.abs(z)-20.5;
  if(cx>0&&cz>0){const d=Math.hypot(cx,cz);if(d>16-r){x=Math.sign(x)*(39+cx*(16-r)/d);z=Math.sign(z)*(20.5+cz*(16-r)/d)}}
  if(x!==p.x||z!==p.z){hit++;p.x=x;p.z=z}
  return hit;
}
export function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
}
