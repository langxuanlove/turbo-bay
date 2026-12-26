import * as T from './three.module.min.js';
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js';
import {mergeGeometries} from './BufferGeometryUtils.js';
import {clamp,PI,TAU,rng} from './world.js';
export {T};
const matLib=new Map(),geoLib=new Map();
function cached(lib,key,make){if(!lib.has(key))lib.set(key,make());return lib.get(key)}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g;
}
export function mat(color,roughness=.64,metalness=.02,glow=0){
  if(color?.isMaterial)return color;
  const key=[color,roughness,metalness,glow].join('_');
  return cached(matLib,key,()=>new T.MeshStandardMaterial({color,roughness,metalness,emissive:glow?color:0,emissiveIntensity:glow,side:T.DoubleSide}));
}
export const flat=color=>cached(matLib,'f'+color,()=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
export function mesh(p,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat(m));o.position.set(x,y,z);p?.add(o);return o;
}
export function box(p,m,x,y,z,w,h,d,r=0,n=1){
  const g=r?cached(geoLib,[w,h,d,r,n].join('b'),()=>new RoundedBoxGeometry(w,h,d,n,Math.min(w*.5,h*.5,d*.5,r))):cached(geoLib,'unit',()=>new T.BoxGeometry());
  const obj=mesh(p,g,m,x,y,z);if(!r)obj.scale.set(w,h,d);return obj;
}
export function ball(p,m,x,y,z,w,h=w,d=w,n=16){
  const obj=mesh(p,cached(geoLib,'ball'+n,()=>new T.SphereGeometry(1,n,Math.round(n*.64))),m,x,y,z);
  obj.scale.set(w,h,d);return obj;
}
export function cyl(p,m,x,y,z,r,h,dir='y',rt=r,n=16){
  const ratio=rt/r;
  const g=cached(geoLib,'c'+n+','+ratio,()=>new T.CylinderGeometry(ratio,1,1,n,1));
  const o=mesh(p,g,m,x,y,z);o.scale.set(r,h,r);
  if(dir==='z')o.rotation.x=PI/2;
  if(dir==='x')o.rotation.z=-PI/2;
  return o;
}
export const vec=a=>new T.Vector3(...a);
export function pole(p,m,A,B,r,n=8){
  const a=vec(A),b=vec(B),mid=a.clone().lerp(b,.5),dir=b.sub(a);
  const o=cyl(p,m,mid.x,mid.y,mid.z,r,dir.length(),'y',r,n);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o;
}
export function tube(p,m,pts,r=.025,closed=false,segments=0,n=6){
  const path=new T.CatmullRomCurve3(pts.map(vec),closed);
  return mesh(p,new T.TubeGeometry(path,segments||Math.max(pts.length*3,12),r,n,closed),m);
}
export function torus(p,m,x,y,z,r,t,dir='z',n=32,c=7){
  const geo=cached(geoLib,['torus',r,t,c,n].join('_'),()=>new T.TorusGeometry(r,t,c,n));
  const o=mesh(p,geo,m,x,y,z);if(dir==='y')o.rotation.x=PI/2;else if(dir==='x')o.rotation.y=PI/2;return o;
}
export function surface(p,m,fn,rows=18,cols=10,reverse=false){
  const xyz=[],uv=[],ix=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const a=i/rows,b=j/cols;
    xyz.push(...fn(a,b));uv.push(a,b);
    if(i<rows&&j<cols){
      const v=i*(cols+1)+j,w=v+cols+1;
      if(reverse)ix.push(v,w+1,w,v,v+1,w+1);else ix.push(v,w,w+1,v,w+1,v+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();return mesh(p,g,m);
}
// Bake local transforms, batching vertex colours while keeping glass, paint and lamps distinct.
export function batch(root,{simple=false,shadows=false}={}){
  const byMat=new Map(),inv=new T.Matrix4();
  root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
  root.traverse(obj=>{
    if(!obj.isMesh||!obj.visible)return;
    const m=obj.material,g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld));
    let key=m;
    if(!m.userData.paint&&!m.map&&!m.transparent&&!m.vertexColors&&!m.isShaderMaterial){
      const basic=m.isMeshBasicMaterial;
      key=basic?'flat':simple?'world':(m.emissiveIntensity>0?'lit'+m.emissiveIntensity:Math.round(m.roughness*6)+'-'+Math.round(m.metalness*5));
      const n=g.attributes.position.count,colors=new Float32Array(n*3);
      const col=m.color.clone();if(m.emissiveIntensity&&simple)col.multiplyScalar(1.15);
      for(let j=0;j<n;j++)col.toArray(colors,j*3);
      g.setAttribute('color',new T.BufferAttribute(colors,3));
      g.deleteAttribute('uv');
    }
    if(!byMat.has(key))byMat.set(key,{list:[],m});
    byMat.get(key).list.push(g);
  });
  root.clear();
  for(const [key,{list,m}] of byMat){
    let material=m;
    if(typeof key==='string'){
      material=cached(matLib,'batch'+key,()=>{
        if(key==='world')return new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
        if(key==='flat'||key.startsWith('lit'))return new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
        const o=m.clone();o.color.set(0xffffff);o.vertexColors=true;return o;
      });
    }
    const g=mergeGeometries(list,false),o=mesh(root,g,material);
    o.receiveShadow=o.castShadow=shadows&&!material.isMeshBasicMaterial;
    for(const v of list)v.dispose();
  }
  return root;
}
export function paintTexture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  draw(ctx,w,h,c);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function decal(p,tex,x,y,z,w,h,opts={}){
  const m=tex.isMaterial?tex:new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,...opts});
  const o=mesh(p,cached(geoLib,'unitplane',()=>new T.PlaneGeometry(1,1)),m,x,y,z);
  o.scale.set(w,h,1);o.rotation.x=-PI/2;return o;
}
let shade;
export function shadow(parent,x,z,w,d,opacity=.48,y=.028){
  shade??=paintTexture(128,128,(g)=>{
    const grad=g.createRadialGradient(64,64,5,64,64,64);
    for(const [t,v] of [[0,1],[.5,.88],[.72,.56],[.9,.14],[1,0]])grad.addColorStop(t,'rgba(13,27,62,'+v+')');
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  });
  return decal(parent,shade,x,y,z,w,d,{opacity});
}
let skytex;
export function environment(){
  if(skytex)return skytex;
  const env=paintTexture(1024,512,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,512);
    for(const [u,c] of [[0,'#5f9ee5'],[.24,'#b3d9ff'],[.43,'#ffffff'],[.484,'#c9eeff'],[.49,'#2d4660'],[.54,'#55657b'],[.65,'#98aab9'],[1,'#b3c3d3']])sky.addColorStop(u,c);
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    const random=rng(46);
    for(let i=0;i<112;i++){
      g.fillStyle=['#4d647d','#faffff','#577590','#23547b','#286580'][i%5];
      const hei=10+random()*55;g.fillRect(random()*w,252-hei,random()*38+3,hei);
    }
    g.fillStyle='#35689d';g.fillRect(0,124,1024,72);
    g.fillStyle='#193859';g.fillRect(0,175,1024,32);
    g.fillStyle='#bbdbff';g.fillRect(0,175,1024,5);
    g.fillStyle='#fff';g.fillRect(60,95,385,62);g.fillRect(550,102,150,48);g.fillRect(753,83,100,129);g.fillRect(0,288,1024,13);
  });
  env.mapping=T.EquirectangularReflectionMapping;skytex=env;return env;
}
export function lights(scene,studio=false){
  const hemi=new T.HemisphereLight(studio?0xe1f2ff:0xfff9f0,studio?0xa2b4cc:0x9fbbdc,studio?.94:1.9);scene.add(hemi);
  const sun=new T.DirectionalLight(0xffefcf,studio?1.89:2.08);
  sun.position.set(45,80,studio?-35:28);scene.add(sun);
  const rim=new T.DirectionalLight(0xcbe7ff,studio?1.18:.78);rim.position.set(-42,37,-60);scene.add(rim);
  scene.environment=environment();scene.environmentIntensity=studio?1.04:.66;
  return sun;
}
export function smoothTable(knots,u){
  if(u<=knots[0][0])return knots[0][1];
  const last=knots.length-1;
  if(u>=knots[last][0])return knots[last][1];
  let i=0;while(knots[i+1][0]<u)i++;
  const [x0,y0]=knots[i],[x1,y1]=knots[i+1],t=(u-x0)/(x1-x0),h=x1-x0;
  const slope=k=>{
    if(k<=0||k>=last)return 0;
    const a=knots[k-1],b=knots[k],c=knots[k+1];
    const p=(b[1]-a[1])/(b[0]-a[0]),q=(c[1]-b[1])/(c[0]-b[0]);
    return p*q<=0?0:2*p*q/(p+q);
  };
  return (1-t)**2*((1+2*t)*y0+t*h*slope(i))+t*t*((3-2*t)*y1+(t-1)*h*slope(i+1));
}
