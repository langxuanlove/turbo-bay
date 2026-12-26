import {T,group,mesh,box,cyl,pole,tube,mat,flat,batch,paintTexture} from './kit.js';
import {PI,TAU,LAP,rng,trackAt} from './world.js';
const {sin,cos}=Math;
// The shoreline is real geometry. Two continuous layers hide the edge of the water
// and give depth to the parallax when following a car through a corner.
function ridge(g,layer){
  const samples=260,rows=9,pts=[],idx=[],rgb=[],r=rng(8133+layer);
  const high=new T.Color(layer?0x74a9bc:0x488f89),low=new T.Color(layer?0x508eae:0x226b73);
  for(let i=0;i<=samples;i++){
    const a=TAU*i/samples;
    const peak=lat=>.46+.17*sin(lat*4+.46+layer)+.16*cos(lat*7+2*layer)+.06*cos(lat*16)+.075*sin(lat*21+layer)+.03*cos(lat*54);
    const rock=1.15*sin(a*84)+.8*cos(a*48+1.24);
    const radius=layer?185:120;
    for(let j=0;j<=rows;j++){
      const v=j/rows,edge=sin(v*PI);
      const len=radius+52*v+sin(a*6+2*layer)*9+sin(a*13)*5+rock;
      const tall=layer?49:28;
      const h=(peak(a)*(tall*edge)+v*3.5+rock*edge-3.3+(j===0?0:(r()-.5)*2.8));
      pts.push(sin(a)*len,h,cos(a)*len);
      const light=.77+.21*cos(a*2+1)+.25*r();
      const color=low.clone().lerp(high,v*.88+.16*r()).multiplyScalar(light);
      rgb.push(...color.toArray());
      if(i<samples&&j<rows){const k=i*(rows+1)+j,q=k+rows+1;idx.push(k,k+1,q,k+1,q+1,q)}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  mesh(g,geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
}
function viaduct(root,x,z,yaw){
  const g=group(root,x,0,z);g.rotation.y=yaw;
  const stone=0xe8e6d7,grey=0x98b3c5;
  box(g,grey,0,5,0,154,.92,5.8);
  box(g,stone,0,5.56,0,154,.23,6.1);
  for(let i=-5;i<=5;i++){
    if(!i)continue;
    box(g,grey,i*14,1.5,0,1.32,7.5,3.74);
    box(g,stone,i*14,4.44,0,2.83,.72,4.91);
  }
  for(const s of [-1,1]){
    const pos=s*25.5;
    for(const side of [-1,1]){
      pole(g,stone,[pos,-2,5.63*side],[pos,26,.62*side],.72);
      box(g,stone,pos,8.79,0,1.61,.477,8.6);
      box(g,0xff9a60,pos,25.9,.62*side,1.288,.385,1.319);
      for(let k=1;k<=9;k++){
        for(const v of [-1,1])pole(g,stone,[pos,25.4-k*.54,side*1.4],[pos+v*k*2.72,5.71,side*2.68],.074,5);
      }
    }
  }
}
function port(g){
  const r=rng(328);
  const colors=[0xffe9ce,0xfae9db,0xeef7f5,0xf6c59c,0xfff0cc];
  for(let n=0;n<88;n++){
    const a=n*TAU/88,x=sin(a),z=cos(a);
    if(n%25>19||n>31&&n<37)continue;
    const distance=101+11*r()+2*sin(a*12);
    const b=group(g,x*distance,0,z*distance);
    b.rotation.y=a;
    const wide=r()*4+3,h=r()*6+2+(n>5&&n<12||n>57&&n<63?r()*12:0);
    const tall=h>8.35;
    box(b,0xb5bcb1,0,-.906,0,wide+4.3,2.46,10.54);
    box(b,colors[n%colors.length],0,h/2,0,wide,h,5.92);
    if(tall){
      box(b,0xa5bbce,0,h,0,wide+.34,.43,6.35);
      box(b,0xe6f6ff,.6,h+.74,0,wide*.54,1.3,3.17);
      for(let k=1.32;k<h-.476;k+=1.72)box(b,n%2?0x3689ad:0x5489a2,0,k,0,wide+.05,.91,6.017);
    }else{
      cyl(b,n%3?0xe4815d:0xf4b663,0,h+.37,0,4.3,1.65,'y',.59,4).rotation.y=PI*.25;
      for(const side of [-1,1])for(let k=1.3;k<h-.286;k+=1.67)box(b,n%4?0x4a91ae:0x90c1d9,side*wide*.2,k,-2.967,wide*.233,.852,.09);
    }
  }
}
export function skyline(scene){
  const far=group(scene),harbor=group(far);
  ridge(far,0);ridge(far,1);
  viaduct(harbor,0,-85,0);viaduct(harbor,90,0,PI/2);
  port(harbor);batch(harbor,{simple:true});
  return far;
}
// A single tiling texture supplies fine material detail without new network requests.
let grain;
function surfaceTexture(){
  if(grain)return grain;
  const n=384,r=rng(7814);
  const pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n)*TAU/n,y=Math.floor(i/n)*TAU/n;
    const a=r(),b=r(),c=r();
    pixels[4*i]=Math.round(255*(a*.59+b*.29+c*.12));
    pixels[4*i+1]=Math.round(127+44*sin(11*y+sin(3*x+3*y)*2)+33*cos(29*y+3*x+sin(4*x))+24*sin(41*y+4*x+1.1*cos(7*x))+20*c);
    pixels[4*i+2]=Math.round(127+37*sin(6*x+9*y)+27*cos(44*y+13*x+2*sin(6*x+2*y))+29*sin(12*y+6*x)+27*b);
    pixels[4*i+3]=255;
  }
  grain=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;return grain;
}
export function seaMaterial(chart){
  return new T.ShaderMaterial({
    uniforms:{surfaceMap:{value:surfaceTexture()},chart:{value:chart},seconds:{value:0}},
    vertexShader:`varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D surfaceMap,chart;
      uniform float seconds;
      varying vec3 world;
      void main(){
        vec2 pos=world.xz;
        vec3 eye=normalize(cameraPosition-world);
        vec2 q=pos*vec2(.026,.034);
        vec2 w=texture2D(surfaceMap,q+vec2(seconds*.014,seconds*.029)).gb;
        vec2 w2=texture2D(surfaceMap,q*1.65-vec2(seconds*.028,seconds*.038)+w.xy*.011).bg;
        vec2 s=(w-.5)*.044+(w2-.5)*.027;
        vec3 N=normalize(vec3(s.x,1.,s.y));
        vec2 st=vec2(.5)+pos/vec2(240.,-168.);
        float u=smoothstep(.29,.48,max(abs(st.x-.5),abs(st.y-.5)));
        vec3 color=texture2D(chart,st+s*.105).rgb;
        float foam=smoothstep(.72,.92,(w.g+w2.r)*.5);
        color=mix(color,vec3(.016,.289,.55),u);
        float horizon=pow(1.-abs(dot(N,eye)),3.);
        color=mix(color,vec3(.385,.730,.957),horizon*.67);
        color*=.96+.114*(w.r+w2.g-.64);
        color+=vec3(.69,.96,1.)*foam*.52;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
export function roadFinish(obj){
  obj.material.onBeforeCompile=shader=>{
    shader.uniforms.microMap={value:surfaceTexture()};
    shader.fragmentShader='uniform sampler2D microMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 here=(vMapUv-vec2(.5))*vec2(114.,-77.);
      vec2 micro=texture2D(microMap,here*.187).rb;
      float modulate=.76+micro.r*.44+micro.g*.044;
      diffuseColor.rgb*=modulate;
      float dx=max(abs(here.x+46.)-6.76,0.);
      float dz=max(abs(here.y+3.8)-5.9,0.);
      float tunnel=(1.-smoothstep(0.,.57,dx))*(1.-smoothstep(0.,4.01,dz));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.39,.487,.659)+vec3(.005,.01,.025),tunnel*.83);
    `);
  };
}
export function trackHardware(g){
  const p=[];
  for(let i=0;i<152;i++)p.push(trackAt(i*LAP/152,8.47));
  for(const h of [.26,.612]){
    tube(g,0xf8f7f1,p.map(v=>[v.x,h,v.z]),.062,true,224,5);
  }
  for(let i=0;i<p.length;i+=2){
    const v=p[i],root=group(g,v.x,0,v.z);
    root.rotation.y=-v.a;
    box(root,i%4?0x4778a5:0xf6e3c6,0,.467,0,.165,.953,.151);
    box(root,flat(i%4?0xffb439:0xff4b36),0,.8,-.085,.181,.121,.042);
  }
  // Tiny raised road markers and flat, wheel-safe steel rails.
  for(const lane of [-4.98,-3.32]){
    const rail=[];
    for(let i=0;i<220;i++){
      const v=trackAt(i*LAP/220,lane);rail.push([v.x,.012,v.z])
    }
    tube(g,0xc5ccce,rail,.039,true,316,5).scale.y=.43;
  }
  for(let i=0;i<62;i++){
    const p=trackAt(i*LAP/62,5.64);
    const o=box(g,flat(0xffea9b),p.x,.026,p.z,.214,.045,.106);
    o.rotation.y=-p.a;
  }
}

