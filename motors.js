import {T,box,group,flat,mat,shadow,paintTexture,batch,environment} from './kit.js';
import {enrichWheels} from './wheelset.js';
import {CARS,PI} from './world.js';
import {vehicle} from './vehicles.js';
import {GLTFLoader} from './GLTFLoader.js';
import {MeshoptDecoder} from './meshopt_decoder.module.js';
import {HDRLoader} from './HDRLoader.js';
import {asset,binary} from './resources.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const maps=new Map(),pool=new Map();
export const colors=[0,0xf62020,0xff7a05,0xffca05,0x04b59a,0x008ae1,0x6b48e9,0xfd578d,0xf4f7ff,0x202531];
export function hdr(name='studio'){
  if(!maps.has(name))maps.set(name,new HDRLoader().loadAsync(asset('models/'+name+'.hdr')).then(t=>{
    t.mapping=T.EquirectangularReflectionMapping;return t;
  }).catch(()=>{maps.delete(name);return environment()}));
  return maps.get(name);
}
function material(o,info,small){
  const src=o.material,n=src.name,s=o.name.toLowerCase(),key=info.asset;
  const m=src.clone();
  if(m.map)m.map.anisotropy=small?2:8;
  m.roughness=Math.max(.13,m.roughness);
  if(m.transparent&&m.opacity>.89){m.transparent=false;m.alphaTest=.4;m.opacity=1}
  if(m.transparent){m.forceSinglePass=true;m.depthWrite=false}
  const tune=(col,rough=.25,metal=.4,glow=0)=>{
    if(col!=null)m.color.set(col);
    m.roughness=rough;m.metalness=metal;
    m.emissive.set(glow||0);m.emissiveIntensity=glow?1:0;
  };
  const glass=(opacity=.57,dye=0x172737)=>{
    m.color.set(dye);m.opacity=opacity;m.roughness=.072;m.metalness=.19;
    m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;m.side=T.FrontSide;
    m.envMapIntensity=1.37;m.emissiveIntensity=0;
  };
  let paint=false;
  switch(key){
    case 'ferrari':
      if(n==='Body_Color')paint=true;
      else if(n==='Glass_Gray')glass(.455);
      else if(n==='Tires')tune(s.startsWith('tire')?0x212126:0x12131b,.71,.018);
      else if(n==='metal_chrome')tune(0xbcc1c9,.165,.96);
      else if(n==='metal_gray'){
        if(s.startsWith('rim')||s.startsWith('wheel'))tune(0x85848b,.227,.9);
        else if(s.startsWith('brake'))tune(0x61646b,.49,.68);
        else tune(0x525562,.4,.74);
      }else if(n==='plastic_gray')tune(0x1a1c22,.43,.1);
      else if(n==='Taillight_Glass')tune(0xc80009,.18,.45,0x64000a);
      else if(n==='Turn_Signal_LED')tune(0xf7fbff,.15,.55,0xc6eaff);
      else if(n==='Projector_Glass')tune(0xc3e7ff,.13,.4,0xdefbff);
      else if(n==='Interior_light')tune(0x29282a,.39,.29);
      else if(n==='Interior_dark')tune(0x14151c,.42,.26);
      else if(n==='Carpet'||n==='Leather')tune(0x191a1d,.64,.0);
      else if(n==='Carbon_Fiber')tune(0x181924,.22,.33);
      else if(n==='Leather_red')tune(0xbf3627,.47,.09);
      break;
    case 'su7':
      if(n.includes('CarPaint_SU7'))paint=true;
      else if(n.includes('Base_Black'))tune(0x141622,.165,.44);
      else if(n.includes('Glass_231'))glass(.515);
      else if(n==='Light_glass')glass(.115,0x677783);
      else if(n.includes('Lights_')){m.metalness=.45;m.roughness=.185;m.emissiveMap=m.map;m.emissive.set(0x666473);m.emissiveIntensity=.8}
      else if(n.includes('Wheel1')){m.roughness=.65;m.metalness=.04}
      break;
    case 'tesla':
      if(n==='Geohoodsub00021Mtl')paint=true;
      else if(n==='Geohoodsub00031Mtl')tune(0xdce4ef,.14,.92);
      else if(n==='Georimblurlfsub021Mtl')tune(0xb3b5ba,.25,.88);
      else if(n==='Georimblurlfsub01Mtl')tune(0x14161b,.36,.17);
      else if(n==='Tire1Mtl'){m.emissiveIntensity=0;m.roughness=.86;m.metalness=0}
      else if(n==='Ln12Mtl')tune(0xc70002,.163,.33,0x5a0105);
      else if(n==='Ln1Mtl')tune(0xdd6102,.2,.19,0x52220a);
      else if(n==='Ln7Mtl')tune(0xf5fbff,.28,.27);
      else if(m.transparent)glass(n.includes('extwindow')?.57:.45);
      else m.emissiveIntensity*=.44;
      break;
    case 'bmw':
      if(n.includes('body151')||n.includes('livery')||n.includes('zx1')||n.includes('black161'))paint=true;
      else if(n.includes('windows'))glass(.6);
      else if(n.includes('headlight'))glass(.15);
      else if(n.includes('m8rim001'))tune(0x202125,.727,.029);
      else if(n.includes('m8rim1'))tune(0x777779,.258,.919);
      else if(n.includes('Caliper'))tune(0xf22c1e,.278,.62);
      else if(n.includes('led111')){m.emissiveMap=m.map;tune(0xf6ffff,.21,.23,0xcdddfb)}
      else if(n.includes('redlight'))tune(0xe41317,.29,.27,0x8f0509);
      else if(n.includes('piggrill')){m.roughness=.27;m.metalness=.49}
      else if(n.includes('chrome51'))tune(0xa3b5c2,.176,.85);
      break;
    case 'bugatti':
      m.side=T.DoubleSide;
      if(n.includes('Paint_'))paint=true;
      else if(n.includes('Window_'))glass(.42);
      else if(n.includes('Carbon')){m.roughness=.277;m.metalness=.43;m.side=T.DoubleSide}
      else if(n.includes('Coloured_'))tune(0x31313d,.32,.58);
      else if(n.includes('Wheel1')){m.metalness=.46;m.roughness=.465;m.alphaTest=0;m.side=T.DoubleSide;m.transparent=false}
      else if(n.includes('LightA')){m.emissiveIntensity=.92;m.roughness=.18;m.metalness=.24}
      else if(n.includes('LightEmissive'))tune(0xe3ebf3,.26,.24,0x8994b5);
      else if(n.includes('InteriorA'))m.metalness=.17;
      else if(n.includes('SeatBelt'))tune(0xffb501,.62,.07);
      break;
    case 'ford':
      m.alphaTest=0;m.side=T.DoubleSide;if(n==='Paint1Mtl')paint=true;
      else if(n==='Meshpart14Mtl')glass(.36);
      else if(n==='Wheel1Mtl'){m.metalness=.38;m.roughness=.48}
      if(m.emissiveMap)m.emissiveIntensity*=.09;
      break;
  }
  if(n==='Taillight_Glass'||n==='Ln12Mtl'||n.includes('redlight')||n.includes('Lights_')){
    m.userData.tail=true;m.userData.idle=m.emissiveIntensity;
  }
  if(!paint)return m;
  const body=small?new T.MeshStandardMaterial():new T.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.094,ior:1.51});
  body.name='clearcoat';body.color.set(info.paint);body.metalness=.52;
  body.roughness=small?.235:.239;body.side=T.DoubleSide;
  body.userData.paint=true;
  return body;
}
function policeSkin(root,model,small){
  const texture=paintTexture(1024,512,(g,w,h)=>{
    g.fillStyle='white';g.fillRect(0,0,w,h);
    g.fillStyle='#0d4ca4';g.fillRect(0,243,w,110);
    g.fillStyle='#197ffe';g.fillRect(0,335,w,12);
    g.fillStyle='#132942';g.fillRect(0,405,w,107);
    g.fillStyle='#fff';g.font='bold 58px sans-serif';g.textAlign='center';g.fillText('巡 逻',466,319);
    for(let i=0;i<4;i++){
      const b=105+26*i;g.fillStyle='#f9d331';g.beginPath();g.moveTo(b,332);g.lineTo(b+36,268);g.lineTo(b+52,268);g.lineTo(b+16,332);g.fill();
    }
    g.beginPath();g.moveTo(626,240);g.lineTo(675,257);g.lineTo(669,315);g.lineTo(626,357);g.lineTo(583,315);g.lineTo(577,257);g.closePath();
    g.fillStyle='#ffb328';g.lineWidth=6;g.strokeStyle='white';g.fill();g.stroke();g.fillStyle='#1856ac';g.fillText('★',626,317)
  });
  const v=new T.Vector3();
  root.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh||!o.material.userData.paint)return;
    const pos=o.geometry.attributes.position,attr=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      attr[2*i]=.5+v.x*Math.sign(v.z)/5.95;attr[2*i+1]=v.y/1.78;
    }
    o.geometry=o.geometry.clone();o.geometry.setAttribute('uv',new T.BufferAttribute(attr,2));
    o.material.map=texture;o.material.userData.paint=false;o.material.metalness=.336;
  });
  const rack=group(root,-.17,1.776,0);
  box(rack,mat(0x0c1627,.22,.75),0,.014,0,.291,.095,1.346,.044);
  for(const s of [-1,1]){
    box(rack,mat(0x141c27),0,-.035,s*.484,.26,.12,.108,.025);
    const lamp=s>0?0xf00e21:0x1573ff;
    box(rack,mat(lamp,.085,.42,.45),0,.142,s*.4,.289,.17,.562,.049,2);
    if(!small)for(let i=-2;i<3;i++)box(rack,flat(0xf9fbff),.146,.168,s*.397+.087*i,.01,.028,.035);
  }
  box(rack,mat(0xfdfdff,.219,.29),0,.14,0,.289,.16,.214,.037);
  batch(rack,{shadows:true});
}
// Create wheel pivots in the normalized vehicle space, including files with baked axles.
function articulate(root,kind){
  const corners=new Map(),move=[];
  const b=new T.Box3(),c=new T.Vector3(),v=new T.Vector3(),size=new T.Vector3();
  function corner(o){
    b.setFromObject(o,true);b.getCenter(c);b.getSize(size);
    if(size.x>1.55||size.z>1.2)return;
    const key=(c.x>0?'f':'b')+(c.z>0?'r':'l');
    if(!corners.has(key))corners.set(key,{box:new T.Box3(),parts:[]});
    const pair=corners.get(key);pair.parts.push(o);pair.box.union(b);
  }
  root.traverse(o=>{
    if(!o.isMesh)return;
    const n=o.material.name;
    if(kind==='ferrari'&&/^(wheel|tire|rim_|centre|brake\d*$|nuts)/i.test(o.name))corner(o);
    if(kind==='su7'&&/Wheel1|Tire_Hub|Tire_Disk/.test(n))corner(o);
    if(kind==='bugatti'&&n.includes('Wheel1')||kind==='ford'&&n.includes('Wheel1'))corner(o);
    if(kind==='bmw'&&n.includes('m8rim')||kind==='tesla'&&(n==='Tire1Mtl'||n==='Georimblurlfsub021Mtl'))move.push(o);
  });
  for(const o of move){
    const geo=o.geometry,pos=geo.attributes.position,ix=geo.index,lists=[[],[],[],[]];
    for(let i=0;i<(ix?ix.count:pos.count);i+=3){
      const j=ix?ix.getX(i):i;
      v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);
      lists[(v.x>0?2:0)+(v.z>0?1:0)].push(j,ix?ix.getX(i+1):i+1,ix?ix.getX(i+2):i+2);
    }
    for(const indices of lists){
      if(!indices.length)continue;
      const part=o.clone(false),g=new T.BufferGeometry();
      for(const [key,att] of Object.entries(geo.attributes))g.setAttribute(key,att);
      g.setIndex(indices);part.geometry=g;o.parent.add(part);part.updateWorldMatrix(true,false);
      b.makeEmpty();
      for(const j of indices)b.expandByPoint(v.fromBufferAttribute(pos,j).applyMatrix4(part.matrixWorld));
      b.getCenter(c);const key=(c.x>0?'f':'b')+(c.z>0?'r':'l');
      if(!corners.has(key))corners.set(key,{box:new T.Box3(),parts:[]});
      const pair=corners.get(key);pair.parts.push(part);pair.box.union(b);
    }
    o.removeFromParent();
  }
  for(const {box:bounds,parts} of corners.values()){
    bounds.getCenter(c);bounds.getSize(size);
    if(size.x>1.5||size.x<.47||size.y<.47)continue;
    const hub=group(root,c.x,c.y,c.z);
    hub.userData={wheel:true,r:size.y*.5};
    for(const o of parts)hub.attach(o);
  }
}
async function build(index,small){
  const info=CARS[index],url='models/'+info.asset+(small?'-race':'')+'.glb';
  const gltf=await loader.parseAsync(await binary(url),'');
  const root=group(),rig=group(root),model=gltf.scene;
  rig.add(model);rig.rotation.y=info.yaw*PI*.5;
  const b=new T.Box3().setFromObject(rig,true),dim=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3());
  const k=info.length/dim.x;
  rig.scale.setScalar(k);rig.position.set(-mid.x*k,-b.min.y*k,-mid.z*k);
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.material=material(o,info,small);
    o.castShadow=!o.material.transparent;o.receiveShadow=false;
  });
  root.updateMatrixWorld(true);
  if(index===7)policeSkin(root,model,small);
  articulate(root,info.asset);
  enrichWheels(root,info.asset,small);
  root.userData={car:index,model:true,licensed:true};
  return root;
}
function dispose(obj){
  const seen=new Set();
  obj.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.dispose();
    const m=o.material;
    for(const k of Object.keys(m))if(m[k]?.isTexture&&!seen.has(m[k])){seen.add(m[k]);m[k].dispose();m[k].image?.close?.()}
    m.dispose();
  });
}
export function trimModels(keep=[]){
  for(const [key,item] of pool){
    if(!item.ready||keep.includes(key))continue;
    dispose(item.ready);pool.delete(key);
  }
}
export async function carModel(index,{small=false,shade=true,color=0}={}){
  const info=CARS[index];
  if(!info.asset){const obj=vehicle(index,{small,shade});recolor(obj,color);return obj}
  const key=index+(small?100:0);
  let item=pool.get(key);
  if(!item){
    item={};
    item.promise=build(index,small).then(model=>(item.ready=model)).catch(err=>{
      pool.delete(key);console.warn('精细模型暂不可用',info.name,err);return null;
    });
    pool.set(key,item);
  }
  const prototype=await item.promise;
  if(!prototype)return vehicle(index,{small,shade});
  const g=prototype.clone();
  g.traverse(o=>{if(o.material?.userData.paint||o.material?.userData.tail)o.material=o.material.clone()});
  if(shade)shadow(g,0,0,info.length*1.39,info.width*1.626,.68,.03);
  recolor(g,color);
  return g;
}
export function recolor(g,color){
  g.traverse(o=>{if(o.material?.userData.paint)o.material.color.set(colors[color]||o.material.userData.factory||CARS[g.userData.car].paint)});
}
export function releasePaint(g){
  g?.traverse(o=>{if(o.material?.userData.paint||o.material?.userData.tail)o.material.dispose()});
}
