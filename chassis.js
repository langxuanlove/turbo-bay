import {group,box,ball,cyl,pole,tube,torus,surface,batch,mat,flat,smoothTable} from './kit.js';
import {PI,TAU,clamp,mix} from './world.js';

export const ink=mat(0x101829,.34,.28),lip=mat(0x142033,.48,.29),rubber=mat(0x171b25,.82,.03);
export const glass=mat(0x0b1f30,.085,.54),tint=mat(0x142d46,.14,.38);
export const chrome=mat(0xcbd9e9,.16,.87),alloy=mat(0x667b92,.24,.79),steel=mat(0x354254,.31,.68);
export const head=flat(0xf4fcff),ice=flat(0xabf8ff),tail=flat(0xff2930),amber=flat(0xffc33d);
export const sides=[-1,1],paint=c=>mat(c,.155,.41);
export const clamp01=x=>clamp(x,0,1);
const {cos,sin}=Math;
export function wheel(root,x,z,side,r,width,variant=0,simple=false){
  const g=group(root,x,r+.012,z);
  const outer=side*width*.5,lipR=r*.735;
  cyl(g,rubber,0,0,0,r,width*.88,'z',r,simple?16:32);
  torus(g,rubber,0,0,outer*.65,r*.846,r*.154,'z',simple?16:40,7);
  cyl(g,ink,0,0,outer*.94,lipR,width*.11,'z',lipR,simple?14:32);
  torus(g,variant===3?steel:chrome,0,0,outer*1.02,lipR*.95,.018,'z',simple?12:36,5);
  if(!simple){
    torus(g,mat(0x2d333e,.66,.06),0,0,outer*.995,r*.895,.008,'z',36,4);
    cyl(g,alloy,0,0,outer*1.003,r*.52,.014,'z',r*.52,26);
    cyl(g,steel,0,0,outer*1.048,r*.38,.012,'z',r*.38,24);
    box(g,variant%2?0xf33b1a:0xffb20d,-.44*r,0,outer*1.072,.102,r*.67,.04,.019);
    for(let k=0;k<18;k++){
      const phi=k*TAU/18;
      cyl(g,ink,.461*r*cos(phi),.461*r*sin(phi),outer*1.047,.009,.009,'z',.009,5);
    }
    for(const s of [-1,0,1])torus(g,ink,0,0,s*width*.23,r*.995,.009,'z',32,4);
  }
  const arms=variant===3?8:variant===2?7:5;
  for(let j=0;j<arms;j++){
    const a=TAU*j/arms,sa=sin(a),ca=cos(a);
    const spoke=box(g,variant===3?alloy:chrome,ca*r*.386,sa*r*.386,0+outer*1.133,r*.64,r*(variant===3?.184:.096),.039);
    spoke.rotation.z=a+(variant===3?0:.14);
    if(!simple&&variant!==3){
      const twin=box(g,variant===1?steel:alloy,ca*r*.42-sa*r*.075,sa*r*.42+ca*r*.075,outer*1.155,r*.58,r*.047,.027);
      twin.rotation.z=a+.38;
    }
  }
  cyl(g,ink,0,0,outer*1.17,r*.188,.05,'z',r*.188,16);
  cyl(g,variant===1?amber:chrome,0,0,outer*1.32,r*.11,.03,'z',r*.11,12);
  batch(g);g.userData={wheel:true,r};return g;
}

export function coupe(body,wheels,info,index,small){
  const m=paint(info.paint),h=info.length/2,w=info.width/2,K=info.type;
  const hatch=K==='mini',ev=K==='ev',police=K==='police',su=K==='sedan';
  const long=ev||su||police,gt=K==='sportGT',ferrari=K==='sport',aero=K==='aero';
  const sport=!long&&!hatch;
  const roof=hatch?2.03:long?1.835:gt?1.68:ferrari?1.53:1.55;
  const xr=hatch?-.687:gt?-.588:long?-.64:-.608,xf=hatch?.638:long?.617:.61;
  const r=hatch?.43:long?.465:.473,axles=[xr,xf],base=hatch?1.217:long?1.135:gt?1.074:1.018;
  const tailT=hatch?-.93:long?-.8:gt?-.917:-.685,noseT=hatch?.452:long?.535:gt?.435:.563;
  const arch=(t)=>Math.min(...axles.map(v=>Math.abs(t-v)*h));
  const widths=[[-1,hatch?.815:.69],[-.955,.885],[-.84,.968],[xr,1],[-.16,sport?.907:.963],[.28,sport?.925:.976],[xf,.994],[.8,.952],[.95,hatch?.86:.823],[1,hatch?.71:ev?.58:.587]];
  const ws=t=>w*smoothTable(widths,t);
  const shoulder=[[-1,base-.12],[-.92,base+.014],[xr,base+.107],[-.16,base-.012],[.29,base-.016],[xf,base+(sport?.117:.051)],[.82,base-(sport?.065:.045)],[1,hatch?.976:long?.82:.731]];
  const belt=t=>smoothTable(shoulder,t);
  const topAt=(t,v)=>{
    const f=Math.exp(-((arch(t)/.65)**2));
    const hoodDrop=sport?.146:.072;
    let y=belt(t)+.028*(1-v*v)-.067*Math.abs(v)**6;
    y+=f*(.09*Math.sin(Math.abs(v)*PI*.74)**5-hoodDrop*(1-v*v));
    return y+.012*Math.cos(v*PI*2)*Math.max(0,t);
  };
  const archY=t=>{
    const d=arch(t),R=r+.053;
    if(d>R+.038)return .182;
    if(d>R)return mix(r+.04,.182,(d-R)/.038);
    return r+.032+Math.sqrt(Math.max(0,R*R-d*d));
  };
  function hull(t,v,ext=0){
    const x=t*h,a=Math.sign(v),f=Math.abs(v),W=ws(t),high=topAt(t,.923),low=archY(t);
    if(f<=.64){
      const z=v/.64*.923;
      return [x,topAt(t,z)+ext,z*W];
    }
    const u=(f-.64)/.36;
    const width=W*(.923+.079*(1-(1-u)**5)-.038*u**4);
    const y=high+(low-high)*(.5-.5*Math.cos(PI*u));
    return [x,y+ext*.6,a*(width+ext)];
  }
  const N=small?48:128,D=small?16:36;
  surface(body,m,(u,v)=>hull(2*u-1,2*v-1),N,D,true);
  for(const end of sides){
    surface(body,m,(u,v)=>{
      const [x,y,z]=hull(end,u*2-1);
      return [x+end*.032*sin(v*PI),mix(y,.18,v),z];
    },D,4,end===-1);
    const front=end===1,span=ws(end)*2;
    box(body,lip,end*(h+.008),.222,0,.135,.105,span+.04,.05);
    if(front){
      if(!ev){
        box(body,ink,h+.024,.395,0,.067,sport?.305:.294,span*(gt?.684:.855),.032);
        for(let j=-2;j<=2;j++)box(body,steel,h+.062,.395+j*.044,0,.015,.013,span*(gt?.63:.73));
        if(!small)for(let j=-5;j<=5;j++)box(body,steel,h+.06,.392,j*span*.058,.015,.227,.011);
        if(hatch){
          box(body,ink,h+.054,.71,0,.057,.286,1.43,.026);
          for(let j=-2;j<=2;j++)box(body,chrome,h+.081,.71+j*.063,0,.027,.02,1.361);
        }
      }else box(body,ink,h+.05,.29,0,.041,.11,span*.82,.02);
      box(body,chrome,h+.052,.565,0,.025,.087,.19,.012);
      box(body,lip,h+.068,.566,0,.017,.066,.159);
    }else{
      box(body,ink,-h-.024,.39,0,.065,.28,span*.93,.03);
      box(body,ink,-h-.028,base-.325,0,.068,.155,span*1.02,.029);
      box(body,tail,-h-.064,base-.315,0,.021,.044,span*.973);
      box(body,0x2769aa,-h-.069,.526,0,.015,.145,.487,.007);
      if(!small){
        for(let j=-3;j<=3;j++)box(body,lip,-h-.015,.21,j*.166,.22,.16,.021);
        if(sport)for(const s of sides){
          cyl(body,chrome,-h-.057,.358,s*span*.38,.105,.093,'x',.105,18);
          cyl(body,ink,-h-.116,.358,s*span*.38,.081,.031,'x',.081,18);
        }
      }
    }
  }
  box(body,lip,0,.21,0,h*1.83,.14,w*1.46,.05);
  const roofBack=hatch?-.68:long?-.4:gt?-.38:-.287,roofFront=hatch?.167:long?.094:gt?.021:.076;
  const cent=(roofBack+roofFront)*.5;
  const roofLine=[[tailT,topAt(tailT,0)+.01],[mix(tailT,roofBack,.53),mix(base,roof,.635)],[roofBack,roof-.026],[cent,roof],[roofFront,roof-.02],[mix(roofFront,noseT,.52),mix(roof,base,.35)],[noseT,topAt(noseT,0)+.025]];
  const cabin=(t,v,ext=0)=>{
    const L=clamp01((t-tailT)/(noseT-tailT)),U=Math.abs(v),S=Math.sign(v);
    const reach=(.937-(hatch?.037:long?.084:.118)*Math.sin(L*PI))*Math.min(ws(t),w*.99);
    const high=smoothTable(roofLine,t),low=topAt(t,.872)-.053;
    const bend=.087*U**2+.917*U**(hatch?11:8);
    const y=mix(high,low,bend),width=reach*(.974*U+.038*sin(PI*U));
    return [t*h,y+ext,S*(width+ext*U)];
  };
  surface(body,glass,(u,v)=>cabin(mix(tailT,noseT,u),2*v-1),small?24:60,small?16:32,true);
  if(!ev&&!su&&!aero&&!ferrari){
    surface(body,hatch?mat(0xfffbef,.25,.12):m,(u,v)=>cabin(mix(roofBack-.055,roofFront+.035,u),(2*v-1)*.799,.018),14,18,true);
  }
  for(const side of sides){
    const pillar=(top,bottom,wd,color)=>{
      surface(body,color,(u,v)=>cabin(mix(top,bottom,v)+wd*(2*u-1),side*mix(.715,1,v),.018),3,12,side===1);
    };
    pillar(roofBack-.019,tailT+.056,hatch?.063:.055,m);
    pillar(roofFront+.002,noseT-.025,hatch?.033:.022,m);
    if(long||hatch)pillar(-.134,-.154,.023,ink);
    tube(body,m,[cabin(roofFront-.014,side*.762,.024),cabin(roofFront+.017,side*.746,.023),cabin(roofFront+.044,side*.752,.024)],.026);
    const rail=Array.from({length:13},(_,k)=>cabin(mix(roofBack,roofFront,k/12),side*.756,.012));
    tube(body,hatch?0xf9f4df:m,rail,hatch?.045:.029,false,18);
    const sill=Array.from({length:33},(_,j)=>cabin(mix(tailT,noseT,j/32),side*.982,.009));
    tube(body,long?alloy:ink,sill,.017,false,36,5);
    const baseX=mix(roofFront,noseT,.76)*h;
    pole(body,lip,[baseX,base+.06,side*w*.83],[baseX-.115,base+.175,side*(w+.045)],.031);
    ball(body,m,baseX-.123,base+.194,side*(w+.07),.162,.073,.094,12);
    if(!small)ball(body,chrome,baseX-.197,base+.192,side*(w+.069),.068,.046,.076,9);
    const a=xr*h+r+.12,b=xf*h-r-.13;
    box(body,lip,(a+b)/2,.227,side*w*.932,b-a,.109,.14,.052);
    box(body,m,(a+b)/2,.296,side*w*.922,b-a-.048,.092,.132,.045);
    if(!small){
      for(const t of (long?[-.426,.02]:[-.244])){
        const z=ws(t)*side;
        box(body,ev?ink:chrome,t*h,belt(t)-.17,z,.213,.038,.033,.015);
      }
      for(const t of (long?[-.43,-.12,.358]:[-.326,.352])){
        tube(body,lip,[[t*h,belt(t)-.1,ws(t)*side*.968],[t*h,belt(t)-.3,ws(t)*side*1.001],[(t+.028)*h,.42,side*ws(t+.028)*.999],[(t+.034)*h,.315,side*ws(t+.034)*.987]],.007,false,10,4);
      }
    }
    if(aero||ferrari){
      surface(body,ink,(u,v)=>{
        const t=mix(mix(-.397,-.193,u),mix(-.26,-.02,u),v);
        return [t*h,mix(mix(.86,.74,u),mix(.376,.59,u),v),side*(ws(t)+.019)];
      },7,5);
      tube(body,m,[[-1.22,.84,side*w*.99],[-.89,.767,side*w*.963],[-.16,.659,side*w*.919],[.48,.76,side*w*.934]],.04);
    }
    for(const t of axles){
      const pts=[];
      for(let i=0;i<=22;i++){
        const phi=mix(-.13,PI+.13,i/22),tx=t+cos(phi)*(r+.048)/h;
        pts.push([tx*h,r+.019+sin(phi)*(r+.051),side*ws(tx)*.982]);
      }
      tube(body,m,pts,.036,false,small?15:32,5);
      const W=ws(t);
      wheel(wheels,t*h,side*(W-.163),side,r,.319,(ferrari||aero)?1:gt?2:0,small);
    }
    if(sport||su){
      // Continuous front splitter and small air scoops along the sides of the bumper.
      const shape=Array.from({length:16},(_,i)=>{
        const t=.806+i/15*.194;
        return [t*h,.20,side*(ws(t)+.028)];
      });
      tube(body,lip,shape,.046,false,19);
      tube(body,lip,[[h+.04,.204,side*ws(1)*.734],[h+.04,.204,side*(ws(1)+.01)],[h*.979,.20,side*(ws(.979)+.018)]],.047);
    }
    if(ferrari||aero){
      const vent=(u,v)=>{
        const t=mix(ferrari?.597:.563,ferrari?.876:.818,u);
        return hull(t,side*(mix(.224,.18,u)+v*sin(u*PI)*.073),.017);
      };
      surface(body,ferrari?steel:lip,vent,16,4);
      tube(body,m,Array.from({length:10},(_,j)=>vent(j/9,1)),.017,false,14);
      if(ferrari){
        box(body,ink,-h*.848,1.044,0,.514,.068,1.609,.031);
        for(let j=0;j<5;j++)box(body,steel,-h*.838+j*.087-.177,1.081,0,.037,.028,1.501);
        tube(body,m,[[-h*.979,.94,-.724],[-h*.958,1.063,0],[-h*.979,.94,.724]],.057);
      }
    }
    if(hatch||gt){
      const gx=h*(hatch?.924:.898),gz=side*w*.657,gy=hatch?1.163:.91;
      const lightG=group(body,gx,gy,gz);lightG.rotation.z=hatch?.215:.44;
      ball(lightG,m,-.275,-.055,0,.34,.247,.244,24);
      cyl(lightG,ink,-.015,0,0,.211,.201,'x',.198,24);
      cyl(lightG,tint,.094,0,0,.176,.029,'x',.17,24);
      torus(lightG,head,.11,0,0,.156,.023,'x',24);
      ball(lightG,ice,.116,.033,0,.052,.065,.074,14);
    }else{
      const lamp=(u,v,e=.024)=>{
        const t=.986-u*(ferrari?.123:su?.162:ev?.158:.215)-.014*v;
        const z=mix(ferrari?.427:.45,ferrari?.862:.786,u)+(su?.179:ev?.111:.144)*sin(PI*(u*.91+.04))*(v*2-1);
        return hull(t,side*z*.669,e);
      };
      surface(body,ink,(u,v)=>lamp(u,v),16,5);
      for(const l of (su?[.21]:ferrari?[.44]:[.18,.794]))tube(body,l===.75?ice:head,Array.from({length:10},(_,j)=>lamp(.04+j*.096,l,.05)),l===.794?.013:.019,false,14,5);
      if(su)for(let j=0;j<4;j++)tube(body,head,[lamp(.25+j*.115,.23,.051),lamp(.305+j*.115,.73,.05)],.014,false,3);
      if(!ev){
        const shape=(u,v)=>{
          const t=.981-u*.127+.012*v;
          return [t*h,.299+v*mix(.27,.255,u)+.076*u,side*(ws(t)*(.993+.011*sin(v*PI))+.018)];
        };
        surface(body,lip,shape,10,4);
        if(!small)for(let j=0;j<3;j++)tube(body,steel,Array.from({length:9},(_,i)=>shape(.056+i*.11,.25+j*.21)),.013);
      }
    }
    tube(body,tail,Array.from({length:14},(_,j)=>{
      const t=-1+.167*j/13;
      return [t*h,base-.303+j*.009,side*(ws(t)+.006)];
    }),.035,false,18);
  }
  if(aero||gt){
    for(const s of sides)box(body,lip,-h*.826,base+.119,s*.683,.094,.317,.057,.021).rotation.z=.21;
    box(body,aero?m:lip,-h*.869,base+.277,0,.287,.058,w*1.798,.027).rotation.z=-.082;
    for(const s of sides)box(body,ink,-h*.867,base+.282,s*w*.875,.315,.102,.038,.015);
  }
  if(su){
    box(body,m,-h*.906,base+.032,0,.234,.069,1.93,.031).rotation.z=-.051;
    box(body,ink,-h*.862,base+.011,0,.258,.075,1.523,.034);
  }
  if(police){
    for(const s of sides){
      box(body,0x145be2,0,.734,s*w*.979,2.2,.182,.08,.033);
      cyl(body,0xffbf16,.322,.75,s*w*1.023,.207,.04,'z',.186,6);
      cyl(body,0x166fdb,.322,.75,s*w*1.045,.125,.041,'z',.123,5);
    }
    box(body,ink,0,roof+.034,0,.346,.094,1.515,.039);
    box(body,flat(0xff2645),0,roof+.135,-.42,.319,.14,.681,.06);
    box(body,flat(0x1f99ff),0,roof+.135,.42,.319,.14,.681,.06);
    box(body,head,0,roof+.126,0,.318,.119,.23,.052);
  }
}
