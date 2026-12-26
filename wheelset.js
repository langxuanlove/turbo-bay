// All dimensions are relative to the rolling radius. The brake calipers stay on the chassis.
import {T,group,mat,cyl,torus,box,mesh,paintTexture,batch} from './kit.js';
import {TAU,PI} from './world.js';
function sidewall(){
  const t=paintTexture(1024,1024,g=>{
    g.translate(512,512);g.fillStyle='#17191f';g.fillRect(-512,-512,1024,1024);
    for(const r of [420,476,486,496]){
      g.lineWidth=r===486?4:1.8;g.strokeStyle='#2b2e33';
      g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
    }
    for(let i=0;i<192;i++){
      g.rotate(PI/96);g.fillStyle='#212228';g.fillRect(0,489,4,16);
    }
    g.font='italic 900 27px Arial';g.textAlign='center';
    function print(str,angle,col){
      g.save();g.rotate(angle-(str.length-1)*.027);g.fillStyle=col;
      for(const letter of str){g.fillText(letter,0,-442);g.rotate(.054)}g.restore();
    }
    print('TURBO BAY',0,'#666771');print('R · 20   SPORT',PI,'#505159');
    print('RADIAL',PI*.54,'#393b42');print('TRACK',-PI*.54,'#393b42');
  });
  t.anisotropy=8;
  return new T.MeshStandardMaterial({map:t,roughness:.76,metalness:.03,side:T.DoubleSide});
}
export function enrichWheels(root,kind,small){
  if(!['bugatti','ferrari'].includes(kind))return;
  const dark=mat(0x121317,.78,.02),steel=mat(0x676870,.4,.73),polished=mat(0xd5d6d9,.189,.92),yellow=mat(0xffba00,.26,.53);
  const side=small?null:sidewall();
  for(const hub of root.children.slice()){
    if(!hub.userData.wheel)continue;
    const bug=kind==='bugatti',r=hub.userData.r,s=Math.sign(hub.position.z);
    if(bug){
      // The liveried aero covers in the source face inward on one axle.
      // Substitute a functional split-spoke wheel, using the measured hubs.
      hub.clear();hub.position.y=r+.006;
    }
    if(!bug&&small)continue;
    const detail=group(hub),g=group(detail);
    if(s<0)g.rotation.y=PI;
    const outer=bug?.538:hub.position.x>0?.326:.367;
    g.scale.setScalar(r);
    if(bug){
      const count=small?20:72;
      cyl(g,dark,0,0,-.025,.995,outer*2-.135,'z',.995,count);
      torus(g,dark,0,0,outer-.134,.865,.134,'z',count,small?5:14);
      cyl(g,mat(0x17181d,.296,.52),0,0,outer-.092,.805,.091,'z',.805,count);
      torus(g,steel,0,0,outer,.781,.037,'z',count,6);
      torus(g,polished,0,0,outer+.022,.786,.012,'z',count,5);
      if(!small){
        for(const k of [-.32,-.14,.14,.32])torus(g,mat(0x0c0d11),0,0,k,.993,.01,'z',64,4);
        torus(g,mat(0xa37b32,.22,.6),0,0,outer+.026,.748,.009,'z',count,5);
      }
      for(let i=0;i<10;i++){
        const arm=group(g,0,0,outer+.016);arm.rotation.z=i*TAU/10;
        box(arm,steel,.426,0,0,.7,.064,.069,.016).rotation.y=.035;
        box(arm,polished,.457,.014,.035,.636,.021,.009).rotation.y=.034;
        if(!small){
          box(arm,steel,.56,.081,-.01,.436,.046,.076,.009).rotation.z=.322;
          box(arm,polished,.56,.081,.03,.426,.015,.008).rotation.z=.322;
        }
      }
      cyl(g,steel,0,0,outer+.054,.172,.095,'z',.149,16);
      cyl(g,yellow,0,0,outer+.113,.114,.051,'z',.112,6);
      cyl(g,dark,0,0,outer+.142,.071,.026,'z',.071,12);
    }
    if(!small){
      const ring=new T.RingGeometry(.812,.953,84,2);
      mesh(g,ring,side,0,0,bug?outer+.005:outer+.016);
      const disc=outer-(bug?.04:.171);
      if(bug){
        cyl(g,steel,0,0,disc,.601,.023,'z',.595,52);
        cyl(g,dark,0,0,disc+.01,.304,.031,'z',.29,24);
      }
      for(let i=0;i<48;i++){
        const ang=i*PI/24,R=(i%2?.537:.479);
        cyl(g,dark,Math.cos(ang)*R,Math.sin(ang)*R,disc+.016,.012,.012,'z',.012,5);
      }
      const caliper=group(root,hub.position.x,hub.position.y,hub.position.z);
      if(s<0)caliper.rotation.y=PI;
      caliper.scale.setScalar(r);
      const ax=hub.position.x>0?-s:s;
      const chrome=bug?yellow:mat(0xdf180c,.24,.53);
      box(caliper,chrome,ax*.509,.011,disc+.022,.224,.526,.086,.036,2);
      for(const y of [-.12,0,.12])box(caliper,chrome,ax*.438,y,disc+.042,.125,.115,.076,.021);
      box(caliper,polished,ax*.517,.015,disc+.069,.025,.274,.01);
      batch(caliper);
    }
    batch(detail,{shadows:true});
  }
}
