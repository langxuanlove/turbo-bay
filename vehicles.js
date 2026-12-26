import {T,group,box,cyl,pole,tube,torus,surface,batch,mat,flat,shadow,smoothTable,paintTexture} from './kit.js';
import {PI,TAU,CARS,mix} from './world.js';
import {ink,lip,glass,tint,chrome,alloy,steel,head,amber,tail,sides,paint,clamp01,wheel,coupe} from './chassis.js';
const {sin,cos}=Math,cache=new Map();

function stripeLabel(text,background,ink,ratio=6){
  const canvas=paintTexture(128*ratio,128,(ctx,w,h)=>{
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=ink;ctx.font='900 86px "PingFang SC",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h*.545,w-22);
  });
  return new T.MeshBasicMaterial({map:canvas,side:T.DoubleSide});
}
function express(body,wheels,info,small){
  const h=info.length/2,w=info.width/2,m=mat(0xf8fbff,.223,.25);
  const blue=paint(0x005bd7),navy=mat(0x0c3479,.28,.25),gold=mat(0xfab32d,.21,.34);
  const trainLogo=small?null:stripeLabel('晴 湾 号','#eff6ff','#093675',4);
  const route=small?null:stripeLabel('G 0 5    •    晴湾岛','#071d2f','#ffe77c',8);
  const sp=t=>Math.sign(t)*Math.abs(t)**.568;
  const peaks=[[-1,2.025],[-.95,2.234],[-.77,2.29],[-.19,2.29],[.04,2.257],[.216,2.139],[.46,1.766],[.692,1.263],[.9,.946],[.981,.746],[1,.619]];
  const widths=[[-1,.872],[-.957,.972],[-.8,.991],[-.04,1],[.244,.985],[.54,.873],[.78,.692],[.9,.492],[.987,.186],[1,.006]];
  function fuselage(t,theta,offset=0){
    const top=smoothTable(peaks,t),bot=.264+.31*clamp01((t-.64)/.36)**2;
    const f=cos(theta),s=sin(theta);
    return [h*t,(bot+top)*.5+(sp(f)*(top-bot)*.5+f*offset),sp(s)*smoothTable(widths,t)*w+s*offset];
  }
  surface(body,m,(u,v)=>fuselage(2*u-1,v*TAU),small?42:84,small?24:56,true);
  surface(body,m,(u,v)=>{
    const [x,y,z]=fuselage(-1,TAU*u);return [x-.021*v,mix(y,1.16,v),mix(z,0,v)];
  },36,4);
  // Headlights, seams and a small front coupler panel.
  tube(body,alloy,Array.from({length:23},(_,i)=>fuselage(.712,(i/11-1)*.951,.012)),.012);
  tube(body,steel,[fuselage(.668,-.62,.067),fuselage(.647,-.116,.067),fuselage(.641,.43,.068)],.014);
  box(body,lip,-.43,.296,0,5.49,.226,1.955,.089);
  for(const side of sides){
    function panel(color,u0,u1,angle,angleEnd,ex=.016,n=20){
      return surface(body,color,(u,v)=>fuselage(mix(u0,u1,u),side*mix(angle,angleEnd,v),ex),n,7,side===1);
    }
    panel(navy,-.986,.22,1.125,1.588,.021,48);
    panel(blue,-.986,.218,1.597,1.741,.023,48);
    panel(gold,-.986,.291,1.753,1.777,.023,48);
    panel(alloy,-.98,.405,2.215,2.28);
    panel(chrome,-.961,.286,2.65,2.733);
    for(const [u0,u1] of [[-.897,-.715],[-.681,-.506],[-.47,-.295],[-.259,-.087],[.124,.168]]){
      panel(glass,u0,u1,1.199,1.548,.031,8);
      if(!small){
        panel(tint,u0+.014,u1-.013,1.221,1.516,.038,7);
        tube(body,steel,[fuselage(u0+.01,1.226*side,.042),fuselage(u1-.015,1.226*side,.042)],.013);
      }
    }
    // Glossy framed cab screen, tapered towards the nose in both axes.
    const cab=(u,v,ex)=>{
      const begin=.155+.147*v**2, end=.703-.072*v**2;
      return fuselage(mix(begin,end,u),side*v*mix(1.229,.999,u),ex);
    };
    surface(body,ink,(u,v)=>cab(u,v,.026),27,15,side===1);
    surface(body,glass,(u,v)=>cab(.029+.922*u,v*.947,.041),26,16,side===1);
    tube(body,alloy,Array.from({length:11},(_,i)=>cab(i/10,1,.039)),.017);
    const dart=(u,v)=>fuselage(mix(.181,.842,u),side*mix(1.113+.623*u,1.747,v),.024);
    surface(body,blue,dart,30,7,side===1);
    const lamp=(u,v)=>fuselage(.538+.273*u,side*(1.069+.256*u+(.11+.046*sin(u*PI))*(2*v-1)),.035);
    surface(body,ink,lamp,19,6,side===1);
    tube(body,head,Array.from({length:10},(_,k)=>lamp(.09+k*.09,.46)),.026,false,19);
    if(!small){
      const pts=[];
      for(const [t,a] of [[-.065,.978],[-.065,1.967],[-.039,2.058],[.073,2.058],[.098,1.967],[.098,1.055],[.076,.96],[-.05,.96]])pts.push(fuselage(t,side*a,.033));
      tube(body,alloy,pts,.013,true,30);
      panel(m,-.062,.096,.911,2.06,.042,9);
      panel(glass,-.03,.072,1.163,1.55,.058,6);
      pole(body,steel,fuselage(.041,side*1.736,.063),fuselage(.075,side*1.736,.063),.02);
    }
    // Rail-specific service markings, door seals, glazing, hatch and ventilation.
    if(!small){
      const badge=(m,u1,u2,theta1,theta2,ex)=>surface(body,m,(u,v)=>fuselage(mix(u1,u2,side>0?u:1-u),side*mix(theta2,theta1,v),ex),14,5,side<0);
      badge(trainLogo,-.471,-.259,1.836,2.014,.04);
      badge(route,-.873,-.588,.962,1.087,.04);
      for(const q of [-.967,-.699,-.28,.103]){
        tube(body,alloy,Array.from({length:11},(_,j)=>fuselage(q,side*(.38+.201*j),.01)),.006,false,18,5);
      }
      panel(steel,-.859,-.619,1.849,2.068,.034);
      for(let j=0;j<6;j++)panel(alloy,-.856,-.622,1.857+j*.035,1.872+j*.035,.039,8);
      panel(chrome,-.083,.116,2.119,2.163,.055,15);
      for(const t of [-.062,.092])tube(body,chrome,Array.from({length:9},(_,i)=>fuselage(t,side*(1.02+i*.126),.057)),.009);
      for(const t of [-.635,-.496,-.361,-.214,-.074]){
        const p=fuselage(t,side*2.38,.028);
        box(body,steel,...p,.231,.046,.079,.015);
      }
      for(let j=0;j<3;j++){
        const p=fuselage(.649+.044*j,side*(1.157+.056*j),.058);
        cyl(body,head,...p,.038,.031,'z',.032,12);
      }
      const cabPoint=(u,v)=>cab(u,v,.064);
      tube(body,lip,[cabPoint(.85,.13),cabPoint(.87,.41),cabPoint(.84,.71)],.015);
      tube(body,ink,[cabPoint(.874,.18),cabPoint(.76,.35),cabPoint(.653,.538)],.012);
      tube(body,ink,[cabPoint(.55,.24),cabPoint(.663,.541),cabPoint(.738,.824)],.018);
      tube(body,steel,[cabPoint(.038,.893),cabPoint(.207,.868),cabPoint(.387,.859)],.019);
      const under=fuselage(.79,side*2.18,.028);
      box(body,steel,...under,.223,.068,.061,.025);
    }
    for(const u of [-.724,.289]){
      const g=group(wheels,u*h,.148,side*.884);
      box(g,steel,0,.128,0,1.201,.21,.308,.049);
      for(const ax of [-.378,.378]){
        cyl(g,ink,ax,.076,0,.219,.23,'z',.219,14);
        cyl(g,alloy,ax,.076,side*.109,.155,.052,'z',.155,14);
        cyl(g,chrome,ax,.076,side*.146,.068,.036,'z',.068,9);
      }
    }
    tube(body,alloy,Array.from({length:16},(_,i)=>fuselage(.892,side*i*PI/15,.012)),.011,false,23);
    if(!small){
      for(let j=0;j<6;j++)panel(steel,.384,.437,1.94+j*.041,1.958+j*.041,.032,8);
      for(const u of [-.724,.289]){
        const x=h*u,z=side*1.02;
        box(body,steel,x,.251,z,.75,.118,.064,.029);
        for(const k of sides){
          cyl(body,ink,x+k*.399,.225,z,.095,.102,'z',.095,15);
          cyl(body,alloy,x+k*.399,.225,z+side*.052,.052,.029,'z',.053,12);
          for(let t=0;t<4;t++)torus(body,alloy,x+k*.212,.184+t*.044,z,.062,.012,'y',10,4);
        }
      }
    }
  }
  box(body,alloy,-1.87,2.301,0,2.273,.061,1.13,.028);
  if(!small){
    for(let i=0;i<18;i++)box(body,steel,-2.824+.111*i,2.336,0,.056,.021,.937,.008);
    for(const s of sides)box(body,chrome,-1.87,2.359,s*.482,2.07,.071,.047,.018);
    box(body,m,-.345,2.29,0,.299,.12,.138,.057);
  }
  // A sealed gangway with a lit route board and fold-out step.
  box(body,ink,-h-.025,1.147,0,.083,1.78,1.439,.039);
  box(body,alloy,-h-.072,1.168,0,.036,1.618,1.285,.017);
  box(body,m,-h-.099,1.165,0,.034,1.5,1.165,.015);
  box(body,steel,-h-.119,1.141,0,.018,1.431,.026);
  box(body,navy,-h-.126,.823,0,.021,.154,1.156);
  box(body,blue,-h-.127,.694,0,.021,.047,1.156);
  box(body,ink,-h-.138,1.784,0,.063,.19,.953,.017);
  box(body,chrome,-h-.125,.349,0,.179,.076,1.588,.031);
  box(body,steel,-h-.099,.22,0,.293,.176,.508,.043);
  for(const s of sides){
    box(body,ink,-h-.126,1.38,s*.292,.042,.571,.446,.019);
    box(body,tint,-h-.15,1.38,s*.292,.023,.491,.357,.009);
    box(body,ink,-h-.03,1.271,s*.882,.073,.499,.204,.039);
    for(const height of [1.172,1.374]){
      cyl(body,tail,-h-.084,height,s*.882,.074,.063,'x',.073,14);
      cyl(body,flat(0xffb39a),-h-.12,height,s*.882,.036,.023,'x',.036,10);
    }
    if(!small){
      tube(body,chrome,[[-h-.056,.612,s*.782],[-h-.116,.725,s*.778],[-h-.116,1.506,s*.778],[-h-.059,1.595,s*.779]],.014);
      for(let j=0;j<7;j++)box(body,ink,-h-.046,.541+j*.042,s*.915,.034,.019,.201,.008);
      box(body,chrome,-h-.155,.984,s*.127,.036,.028,.156,.012);
    }
  }
  if(!small){
    surface(body,route,(u,v)=>[-h-.172,1.718+.132*v,(u-.5)*.915],1,1);
    for(let j=0;j<4;j++)box(body,chrome,-h-.149,.272,.211*(j-1.5),.135,.083,.084,.019);
  }else box(body,amber,-h-.175,1.784,0,.013,.076,.767);
}

function truck(body,wheels,info,small){
  const fire=info.type==='fire',m=paint(info.paint),h=info.length/2,w=info.width/2;
  const black=lip,r=fire?.517:.59,cream=paint(0xf8fcff);
  box(body,black,0,.61,0,info.length-.33,.419,1.91,.086);
  box(body,m,h-1.038,1.747,0,2.056,fire?2.045:2.131,w*1.921,.181,2);
  box(body,glass,h-.13,2.063,0,.295,.956,w*1.774,.124,2).rotation.z=.071;
  box(body,fire?cream:m,h-1.025,2.794,0,2.151,.17,w*1.948,.069,2);
  box(body,ink,h-.048,1.202,0,.167,.508,1.57,.073);
  for(let j=0;j<4;j++)box(body,alloy,h+.055,1.031+j*.112,0,.049,.033,1.44);
  box(body,chrome,h+.038,1.329,0,.05,.18,.31,.022);
  box(body,fire?cream:lip,h-.034,.714,0,.255,.293,w*1.907,.079);
  box(body,0x1463bc,h+.096,.727,0,.026,.154,.544,.011);
  for(const s of sides){
    box(body,ink,h-.984,2.1,s*w*.946,1.695,.93,.117,.054);
    box(body,tint,h-.852,2.127,s*w*.992,1.355,.781,.045,.022);
    box(body,cream,h-.976,1.486,s*w*.962,1.911,.096,.093,.033);
    box(body,ink,h-1.545,1.643,s*w*1.014,.276,.081,.066,.026);
    pole(body,black,[h-.41,2.42,s*w*.95],[h-.356,2.37,s*(w+.125)],.031);
    box(body,ink,h-.32,2.248,s*(w+.139),.094,.396,.186,.04);
    box(body,head,h-.004,1.066,s*.977,.151,.269,.393,.062);
    box(body,amber,h+.012,1.315,s*1.002,.081,.106,.271,.042);
    for(const t of [h-1.017,-h+1.015,-h+2.31]){
      wheel(wheels,t,s*(w-.187),s,r,.355,3,small);
      box(body,black,t,2*r+.102,s*(w-.113),2*r+.269,.102,.266,.036);
    }
    box(body,tail,-h+.015,.833,s*.862,.087,.201,.414,.04);
  }
  box(body,lip,-h+.139,.788,0,.339,.323,w*1.82,.067);
  for(const s of sides)box(body,steel,-h+.376,.83,.918*s,.562,.29,.28,.086);
  if(fire){
    box(body,m,-1.081,1.664,0,4.216,1.819,2.478,.145);
    for(const s of sides){
      for(let i=0;i<3;i++){
        const x=-2.463+i*1.343;
        box(body,steel,x,1.868,s*1.24,1.19,1.083,.068,.027);
        box(body,chrome,x,1.868,s*1.279,1.1,.994,.035,.011);
        for(let j=0;j<6;j++)box(body,alloy,x,1.536+j*.14,s*1.304,1.032,.019,.03);
      }
      box(body,cream,-1.099,1.237,s*1.249,4.038,.127,.052);
      cyl(body,lip,-.594,2.62,s*.75,.245,2.31,'x',.245,16);
      box(body,chrome,-.578,2.91,s*.395,4.676,.125,.121,.039);
      box(body,flat(s===1?0xff2427:0x289bff),2.304,3,s*.652,.312,.219,.642,.089);
    }
    for(const x of [-2.55,-.89,.72]){
      box(body,steel,x,2.726,0,.16,.306,1.053,.029);
      box(body,chrome,x,2.84,0,.212,.078,1.068,.027);
    }
    for(let k=0;k<13;k++)box(body,alloy,-2.854+k*.376,2.928,0,.083,.076,.791);
    torus(body,cream,-h+.064,1.908,0,.41,.108,'x',20);
    cyl(body,steel,-h+.031,1.908,0,.26,.156,'x',.26,12);
    box(body,chrome,2.305,2.914,0,.32,.093,2.014,.04);
  }else{
    const crate=group(body,-1.105,1.21,0);crate.rotation.z=-.052;
    box(crate,steel,0,.032,0,3.911,.195,w*1.88,.065);
    for(const s of sides){
      box(crate,m,0,.712,s*w*.918,4,1.464,.18,.07);
      for(let k=0;k<5;k++)box(crate,m,-1.64+k*.799,.723,s*w*.97,.144,1.233,.142,.043).rotation.z=-.137;
      box(crate,lip,0,1.406,s*w*.937,4.12,.113,.22,.053);
      box(crate,m,s*1.931,.72,0,.173,1.388,w*1.87,.07);
    }
    cyl(body,flat(0xffb412),2.231,3.002,0,.164,.287,'y',.115,11);
    for(const s of sides)box(body,alloy,-1.103,1.033,s*.597,3.702,.374,.321,.096);
    box(body,steel,-h-.012,1.481,0,.057,.224,2.172,.025);
    for(let k=-3;k<=3;k++)box(body,0xffbd1a,-h-.05,1.481,k*.281,.03,.219,.149).rotation.x=.48;
  }
}
function template(index,small){
  const info=CARS[index],root=group(),body=group(root),wheels=group(root);
  if(index===0)express(body,wheels,info,small);
  else if(index===8||index===9)truck(body,wheels,info,small);
  else coupe(body,wheels,info,index,small);
  const target=index===0?0x005bd7:info.paint;
  const adjustable=paint(target).clone();adjustable.userData.paint=true;adjustable.userData.factory=target;
  body.traverse(o=>{if(o.material===paint(target))o.material=adjustable});
  batch(body,{shadows:true});
  if(small||index===0)batch(wheels,{simple:true,shadows:true});
  root.userData={car:index,model:true};
  return root;
}
export function vehicle(index=0,{small=false,shade=true}={}){
  const key=index+(small?100:0);
  if(!cache.has(key))cache.set(key,template(index,small));
  const model=cache.get(key).clone(),info=CARS[index];
  model.traverse(o=>{if(o.material?.userData.paint)o.material=o.material.clone()});
  if(shade)shadow(model,0,0,info.length*1.34,info.width*1.62,.61,.026);
  return model;
}
