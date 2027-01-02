// Quartermaster V1 — cinematic world renderer. The simulation and world meshes are
// owned by the original game; this layer consumes those exact meshes each frame.
import * as T from 'three';

const PREF='quartermaster-v1-graphics';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let mode='balanced',engine=null,failed=false,frame=null,lastError='';
try{const p=localStorage.getItem(PREF);if(['balanced','high','classic'].includes(p))mode=p}catch{}
const base=document.querySelector('#map'),button=document.querySelector('#v1Graphics');
const options={balanced:'high',high:'classic',classic:'balanced'};
function label(active=false){
  if(!button)return;
  const t=mode==='balanced'?'Cinematic':mode==='high'?'High':'Classic';
  const title=failed&&mode!=='classic'?'3D: Classic fallback': '3D: '+t+(mode!=='classic'&&!active?' · map':'');
  if(button.textContent!==title)button.textContent=title;
  button.setAttribute('aria-label','Graphics quality: '+t+'. Tap to change');
  button.title=failed?'3D graphics unavailable. Tap to retry cinematic graphics.':'Cinematic → High → Classic. Cinematic graphics support all 3D views.';
}
function hide(){if(engine){engine.element.hidden=true;engine.hud.hidden=true}label(false)}
if(button){button.hidden=false;button.addEventListener('click',()=>{if(failed){if(engine){engine.renderer.dispose();engine.element.remove();engine.hud.remove();engine=null}failed=false;lastError='';mode='balanced'}else mode=options[mode];try{localStorage.setItem(PREF,mode)}catch{}if(engine){engine.sizeKey='';engine.renderer.shadowMap.enabled=true}if(mode==='classic')hide();label()})}

const random=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function texture(seed,kind){
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),r=random(seed),N=512;
  x.fillStyle='#8b887f';x.fillRect(0,0,N,N);
  // Seamless periodic noise at five scales. Photographic-looking pigment, not solid flat colour.
  const grids=[4,8,16,32,64,128].map(n=>({n,v:new Float32Array(n*n).map(()=>r())}));
  const sample=(g,u,v)=>{const n=g.n,xx=u*n,yy=v*n,ix=Math.floor(xx),iy=Math.floor(yy),f=xx-ix,j=yy-iy,a=f*f*(3-2*f),b=j*j*(3-2*j),at=(i,k)=>g.v[(k%n)*n+i%n];return(1-b)*(at(ix,iy)*(1-a)+at(ix+1,iy)*a)+b*(at(ix,iy+1)*(1-a)+at(ix+1,iy+1)*a)};
  const im=x.createImageData(N,N);
  for(let y=0;y<N;y++)for(let xx=0;xx<N;xx++){
    let u=xx/N,v=y/N,q=0;
    for(let k=0;k<grids.length;k++)q+=sample(grids[k],u,v)*[.36,.24,.17,.10,.08,.05][k];
    const grain=(r()-.5)*22,vein=Math.sin((u*8+sample(grids[1],u,v)*2)*6.283)*.035;
    const n=clamp(24+q*200+grain*1.6+(kind==='road'?vein*240:0),24,242),i=(y*N+xx)*4;
    im.data[i]=n;im.data[i+1]=n;im.data[i+2]=n;im.data[i+3]=255;
  }
  x.putImageData(im,0,0);
  for(let i=0;i<(kind==='road'?4100:2400);i++){
    const a=r()*N,b=r()*N,s=.75+r()*(kind==='road'?3.5:1.8);
    x.fillStyle=r()<.58?'rgba(21,17,12,.38)':'rgba(216,204,175,.23)';
    x.beginPath();x.ellipse(a,b,s,s*(.32+r()*.7),r()*6.28,0,6.28);x.fill();
  }
  const tex=new T.CanvasTexture(c);tex.wrapS=T.RepeatWrapping;tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
  tex.colorSpace=T.NoColorSpace;return tex;
}
const texMud=texture(1916,'road'),texEarth=texture(1914,'earth'),texSurface=texture(1920,'surface');
const layers=['glow','terrain','water','road','verge','detail','track','model','shadow','translucent'];
const palette=new Map();
function color(c){
  if(palette.has(c))return palette.get(c);
  let tc=new T.Color(c),v=[tc.r,tc.g,tc.b];if(palette.size>6000)palette.clear();palette.set(c,v);return v;
}
const uniforms={uTravel:{value:0},uWet:{value:0},uTime:{value:0},uWater:{value:0},uDamage:{value:0}};
function material(kind){
  if(kind==='glow')return new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  if(kind==='water'){const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.19,metalness:.12});m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader='varying vec3 vWater;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWater=position;');shader.fragmentShader='varying vec3 vWater; uniform float uTime,uTravel;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat wave=sin(vWater.x*4.1+vWater.z*1.8+uTravel*1.8+uTime*.8)*sin(vWater.z*3.2+uTravel*3.2-uTime*.7);diffuseColor.rgb*=.83+wave*.14;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(sin(vWater.z*3.2+uTravel*3.2-uTime*.7)*.09,cos(vWater.x*4.1+uTime*.8)*.08,0.));');};return m;}
  const transparent=kind==='detail'||kind==='shadow'||kind==='translucent';
  const ground=['terrain','road','verge','detail','track'].includes(kind);
  const tex=kind==='road'||kind==='detail'?texMud:ground?texEarth:texSurface;
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:kind==='road'?.81:kind==='track'?.65:.94,metalness:0,transparent,depthWrite:!transparent,polygonOffset:kind==='detail'||kind==='track'||kind==='shadow',polygonOffsetFactor:kind==='shadow'?-2:-1,polygonOffsetUnits:-1});
  m.shadowSide=T.DoubleSide;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uTexture:{value:tex}});
    shader.vertexShader='varying vec3 vQM;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQM=position;');
    shader.fragmentShader=`varying vec3 vQM;
uniform sampler2D uTexture;
uniform float uTravel,uWet,uTime,uWater,uDamage;
`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 uv=${ground?'vec2(vQM.x,vQM.z+uTravel)*.40':'vec2(vQM.x+vQM.z*.71,vQM.y+vQM.z*.43)*1.45'};
      float pat=texture2D(uTexture,uv).r, coarse=texture2D(uTexture,uv*.24).r;
      float fine=texture2D(uTexture,uv*4.7).r;
      ${kind==='shadow'?'':`float detail=(pat-.48)*${ground?'1.60':'.68'}+(coarse-.48)*${ground?'1.32':'.46'}+(fine-.48)*.18;
      diffuseColor.rgb*=clamp(.90+detail,.36,1.28);`}
      ${kind==='road'?'float rut=1.0-smoothstep(.10,.36,abs(abs(vQM.x)-1.15)); float mud=smoothstep(.34,.62,coarse); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.039,.022)*clamp(1.1+detail,.4,1.6),.68+mud*.14);diffuseColor.rgb*=mix(1.0,.55,uWet*.85)*mix(1.0,.65,rut);':''}
      ${kind==='terrain'?'if(uWater<.5){float patches=smoothstep(.25,.63,coarse);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.061,.035)*clamp(1.15+detail,.48,1.6),.31+patches*.40);}':''}
      ${kind==='verge'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.071,.058,.034)*clamp(1.0+detail,.48,1.5),.46);':''}
      ${kind==='model'?'float luma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));float grime=smoothstep(.43,.65,coarse)*.35+smoothstep(.52,.72,pat)*.16;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(luma),.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.035,.020)*clamp(.75+pat,.5,1.3),grime);':''}
      ${kind==='terrain'?'if(uWater>.5){float ripple=sin(vQM.x*3.2+vQM.z*2.0+uTime*.9)*sin(vQM.z*2.6-uTime*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.16,.18)+ripple*.023,.64);}':''}

      ${kind==='shadow'||kind==='translucent'?'':`diffuseColor.rgb*=mix(1.0,${ground?'.64':'.83'},uWet);
      ${ground?'if(uWater<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.071,.052,.035)*(.6+pat),uDamage*.62);':''}`}
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      ${kind==='shadow'||kind==='translucent'?'':`float ht=texture2D(uTexture,uv).r;
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
      vec3 rx=cross(sy,normal),ry=cross(normal,sx);float determinant=dot(sx,rx);
      vec3 grad=sign(determinant)*(dFdx(ht)*rx+dFdy(ht)*ry);
      normal=normalize(abs(determinant)*normal-grad*${ground?'.020':'.0025'});`}
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      ${kind==='road'?'float puddle=smoothstep(.39,.64,coarse)*uWet;roughnessFactor=mix(.91,.20,puddle);':kind==='terrain'?'float pooling=smoothstep(.43,.66,coarse);roughnessFactor=mix(.96,.23,uWet*pooling);if(uWater>.5)roughnessFactor=.20;':kind==='shadow'||kind==='translucent'?'':'roughnessFactor=mix(roughnessFactor,.32,uWet*(.45+.55*smoothstep(.32,.68,coarse)));'}`);
  };
  m.customProgramCacheKey=()=>kind+'-wet-7';
  return m;
}
class Batch {
  constructor(kind,scene){
    this.kind=kind;this.capacity=0;this.count=0;this.mesh=new T.Mesh(new T.BufferGeometry(),material(kind));
    this.mesh.frustumCulled=false;this.mesh.castShadow=kind==='model';this.mesh.receiveShadow=kind!=='shadow'&&kind!=='translucent';
    this.mesh.renderOrder=kind==='glow'?5:kind==='shadow'?3:kind==='detail'?2:kind==='translucent'?4:0;
    scene.add(this.mesh);this.grow(4096);
  }
  grow(n){
    const cap=Math.max(n,this.capacity*2),old=this.geometry,previous={p:this.positions,n:this.normals,c:this.colors};
    const geo=new T.BufferGeometry();this.positions=new Float32Array(cap*3);this.normals=new Float32Array(cap*3);this.colors=new Float32Array(cap*4);
    if(previous.p){this.positions.set(previous.p);this.normals.set(previous.n);this.colors.set(previous.c)}
    geo.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('normal',new T.BufferAttribute(this.normals,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color',new T.BufferAttribute(this.colors,4).setUsage(T.DynamicDrawUsage));
    this.capacity=cap;this.geometry=geo;this.mesh.geometry=geo;if(old)old.dispose();
  }
  face(pts,c,a,vertexNormals=null){
    if(pts.length<3)return;
    const len=(pts.length-2)*3;if(this.count+len>350000)return;
    if(this.count+len>this.capacity)this.grow(this.count+len);
    const [r,g,b]=color(c);
    for(let k=1;k<pts.length-1;k++){
      const A=pts[0],B=pts[k],C=pts[k+1],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);
      if(l<1e-9)continue;nx/=l;ny/=l;nz/=l;
      // Terrain polygons have inconsistent winding; always point their normals up.
      const smooth=vertexNormals&&vertexNormals[0];
      const av=smooth?[0,1,2].map(i=>(vertexNormals[0][i]+vertexNormals[k][i]+vertexNormals[k+1][i])/3):null;
      const flipped=smooth?(nx*av[0]+ny*av[1]+nz*av[2]<0):this.kind!=='model'&&this.kind!=='translucent'&&ny<0;
      if(flipped){nx=-nx;ny=-ny;nz=-nz;}
      for(const vi of flipped?[0,k,k+1]:[0,k+1,k]){
        const p=pts[vi],n=smooth?vertexNormals[vi]:[nx,ny,nz],i=this.count++,j=i*3,k=i*4;
        this.positions[j]=-p[0];this.positions[j+1]=p[1];this.positions[j+2]=p[2];
        this.normals[j]=-n[0];this.normals[j+1]=n[1];this.normals[j+2]=n[2];
        this.colors[k]=r;this.colors[k+1]=g;this.colors[k+2]=b;this.colors[k+3]=a;
      }
    }
  }
  upload(){this.geometry.setDrawRange(0,this.count);this.mesh.visible=this.count>0;
    if(this.count){for(const [name,n] of [['position',3],['normal',3],['color',4]]){let a=this.geometry.attributes[name];a.clearUpdateRanges();a.addUpdateRange(0,this.count*n);a.needsUpdate=true;}}}
}
function makeSky(scene){
  const u={uTime:{value:0},uCloud:{value:.2},uLight:{value:1},uNight:{value:0},uMist:{value:0},uSun:{value:new T.Vector3(-.55,.25,.8)}};
  const m=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:`
    varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec3 vDir;
    uniform float uTime,uCloud,uLight,uNight,uMist;uniform vec3 uSun;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.05+vec2(17.2,8.1);a*=.5;}return v;}
    void main(){
      vec3 d=normalize(vDir);float h=max(d.y,0.);
      vec3 horizon=mix(vec3(.13,.18,.22),vec3(.29,.31,.30),uLight);
      vec3 zenith=mix(vec3(.018,.039,.083),vec3(.065,.09,.12),uLight);
      horizon=mix(horizon,vec3(.009,.015,.030),uNight);zenith=mix(zenith,vec3(.0015,.003,.010),uNight);vec3 col=mix(horizon,zenith,pow(h,.42));
      float s=max(dot(d,normalize(uSun)),0.);
      float glow=pow(s,9.)*.68+pow(s,52.)*.75+pow(s,900.)*2.5;
      col+=vec3(.85,.72,.49)*glow*uLight*(1.-uCloud*.68);
      vec2 p=d.xz/max(.12,h+.24)*2.7+vec2(uTime*.006,0.);
      float n=fbm(p),cloud=smoothstep(.43-uCloud*.19,.67-uCloud*.12,n);
      float shade=fbm(p+vec2(.38,.25));
      vec3 cloudCol=mix(vec3(.055,.073,.095),vec3(.38,.40,.39),clamp(uLight*.35+shade*.71+pow(s,4.)*.3,0.,1.));
      vec2 starUV=vec2(atan(d.z,d.x)*95.,asin(clamp(d.y,-1.,1.))*95.);vec2 cell=floor(starUV),local=fract(starUV)-.5;float seed=hash(cell);float star=(1.-smoothstep(.025,.13,length(local)))*step(.965,seed)*smoothstep(.04,.2,h);vec3 moonDir=normalize(vec3(.38,.45,-.81));float md=length(d-moonDir);float moon=1.-smoothstep(.012,.016,md);col+=uNight*(vec3(.72,.79,.94)*star*(.5+seed*.5)+vec3(.78,.83,.91)*moon+vec3(.08,.11,.19)*exp(-md*24.));cloudCol=mix(cloudCol,vec3(.012,.019,.035)+vec3(.06,.07,.09)*exp(-md*8.),uNight);col=mix(col,cloudCol,cloud*(.68+uCloud*.25)*smoothstep(.004,.10,h));
      col=mix(col,horizon,exp(-h*12.)*(.30+uMist*.42));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `});
  const sky=new T.Mesh(new T.SphereGeometry(112,32,20),m);sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);return {sky,u};
}

function irregularRock(radius,subdiv,seed){
 const g=new T.IcosahedronGeometry(radius,subdiv),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),v=1+.12*Math.sin(x*12.1+y*6.2+z*8.5+seed)+.08*Math.cos(z*14+x*6.4+y*17.1);p.setXYZ(i,x*v,y*v,z*v)}g.computeVertexNormals();return g;
}
function makeScenery(scene){
  const r=random(23519),dummy=new T.Object3D();
  const points=[];
  for(let j=0;j<8;j++){
    let a=j*2.399,dx=Math.cos(a),dz=Math.sin(a),h=.07+r()*.19,bend=.09+r()*.08;
    points.push(-dz*.022,0,dx*.022,dz*.022,0,-dx*.022,dx*bend,h,dz*bend);
  }
  const blades=new T.BufferGeometry();blades.setAttribute('position',new T.Float32BufferAttribute(points,3));blades.computeVertexNormals();
  const grassMat=new T.MeshStandardMaterial({color:0x666443,roughness:1,side:T.DoubleSide});
  const grass=new T.InstancedMesh(blades,grassMat,1000),rock=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x70695b,roughness:1}),160);
  const branch=new T.InstancedMesh(new T.CylinderGeometry(.035,.11,1,7),new T.MeshStandardMaterial({color:0x4a463a,roughness:1}),96);
  const trunk=new T.InstancedMesh(new T.CylinderGeometry(.08,.20,1,8),new T.MeshStandardMaterial({color:0x51493a,roughness:1}),32);
  const canopy=new T.InstancedMesh(irregularRock(1,2,11),new T.MeshStandardMaterial({color:0x515940,roughness:1}),72);
  const scrub=new T.InstancedMesh(irregularRock(1,2,8),new T.MeshStandardMaterial({color:0x585c39,roughness:1}),144);
  const hill=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:0x747668,roughness:1}),32);
  for(const m of [grass,rock,branch,trunk,canopy,hill,scrub]){scene.add(m);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=m!==grass&&m!==rock&&m!==hill;}
  const grassData=Array.from({length:1000},(_,i)=>({z:r()*140,side:i%2?1:-1,x:3.6+r()*18,s:.4+r()*.96,a:r()*6.28,shade:.72+r()*.45}));
  const rockData=Array.from({length:160},(_,i)=>({z:r()*140,side:i%2?1:-1,x:3.1+r()*14,s:.025+r()*.13,a:r()*6.28}));
  const treeData=Array.from({length:32},(_,i)=>({z:r()*180,side:i%2?1:-1,x:9+r()*19,s:.75+r()*1.15,a:r()*6.28,bare:r()<.72}));
  const set=(m,i,x,y,z,sx,sy,sz,rot=0,tilt=0)=>{dummy.position.set(-x,y,z);dummy.rotation.set(0,rot,tilt);dummy.scale.set(Math.max(sx,.00001),Math.max(sy,.00001),Math.max(sz,.00001));dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)};
  for(let i=0;i<1000;i++){let q=grassData[i],c=new T.Color().setRGB(q.shade,q.shade*.99,q.shade*.78);grass.setColorAt(i,c)}
  const scrubData=Array.from({length:144},(_,i)=>({z:r()*160,side:i%2?1:-1,x:5+r()*14,s:.18+r()*.40,a:r()*6.28}));
  return {grass,rock,branch,trunk,canopy,hill,scrub,scrubData,grassData,rockData,treeData,set,all:[grass,rock,branch,trunk,canopy,hill,scrub]};
}
function updateScenery(e,data){
  const a=e.scenery,{travel,road,weather,water,air,front,preview,stationary}=data,damage=data.damage||0;
  const {grass,rock,branch,trunk,canopy,hill,scrub,scrubData,grassData,rockData,treeData,set}=a;
  for(const m of a.all)m.visible=(!water||data.barge)&&!air;
  if((water&&!data.barge)||air)return;
  // Recycle at the distant back/front limits, not 25m behind the player.
  // Fade to zero before a wrap; camera orbit cannot expose a teleport.
  const cycle=(z,n)=>((z-travel+n*.5)%n+n)%n-n*.5;
  const fade=(z,n)=>{const u=clamp((n*.5-Math.abs(z)-2)/(n*.16),0,1);return u*u*(3-2*u);};
  const clearance=(z,x,r)=>!(preview||stationary)||x>=12?1:clamp((Math.abs(z)-r+4)/8,0,1);
  for(let i=0;i<grassData.length;i++){let q=grassData[i],z=cycle(q.z,140),x=road(z)+q.side*(q.x+(data.barge?5:0)),s=q.s*Math.max(.001,1-damage*1.1)*fade(z,140);
    s*=.28+.72*clearance(z,q.x,11);
    set(grass,i,x,0,z,s,s,s,q.a+Math.sin(data.t*1.9+q.a)*.06)}
  for(let i=0;i<rockData.length;i++){const q=rockData[i],z=cycle(q.z,140),s=q.s*fade(z,140);set(rock,i,road(z)+q.side*(q.x+(data.barge?5:0)),.045*s,z,s*1.45,s*.49,s,q.a)}
  let ci=0;
  for(let i=0;i<treeData.length;i++){
    const q=treeData[i],z=cycle(q.z,180),x=road(z)+q.side*(q.x+(data.barge?5:0)),sz=q.s*fade(z,180),h=(3.60-2.35*damage)*sz,bare=q.bare,leaf=sz*Math.max(0,1-damage*1.25);
    set(trunk,i,x,h*.5,z,sz,h,sz,q.a,.04*Math.sin(i*3));
    for(let j=0;j<3;j++){let k=i*3+j,side=j%2?1:-1,ls=sz*(1.1+j*.32),bend=side*(.45+j*.17);set(branch,k,x+side*.34*sz,h*(.58+j*.118),z+(j-.7)*.13,sz*.65,ls,sz*.65,q.a,bend);}
    if(!bare&&ci<70){for(let j=0;j<2;j++){set(canopy,ci++,x+(j-.5)*leaf,h*.95+j*.40*leaf,z+j*.39,leaf*1.4,leaf*.85,leaf*1.2,q.a+j)}}
  }
  canopy.count=ci;for(let i=0;i<scrubData.length;i++){let q=scrubData[i],z=cycle(q.z,160),scale=q.s*Math.max(.001,1-damage*1.15)*fade(z,160);scale*=.04+.96*clearance(z,q.x,13);set(scrub,i,road(z)+q.side*(q.x+(data.barge?5:0)),scale*.35,z,scale*1.3,scale*.65,scale,q.a)}
  for(let i=0;i<32;i++){const horizon=240*(data.range||1),z=cycle(i*11.7*(data.range||1),horizon),side=i%2?1:-1,x=road(z)+side*(40+(i%5)*7),v=fade(z,horizon);set(hill,i,x,-3.0,z,(16+(i%4)*6)*v,(4+(i%3)*2)*v,(18+(i%3)*9)*v,i*.72)}
  grass.material.color.set(weather.season==='Winter'?0x939084:front?0x655b3c:0x626e46);
  for(const m of a.all){m.instanceMatrix.needsUpdate=true;m.material.roughness=1-weather.wetness*(m===rock?.58:.32);}
}

function makeRain(scene){
  const max=2100, splashMax=180, r=random(1917);
  const seeds=Array.from({length:max},()=>[r(),r(),r(),r()]);
  const line=(n,color)=>{const g=new T.BufferGeometry(),p=new Float32Array(n*6);
    const attr=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',attr);g.setDrawRange(0,0);
    const m=new T.LineBasicMaterial({color,transparent:true,opacity:0,depthTest:true,depthWrite:false});
    const mesh=new T.LineSegments(g,m);mesh.frustumCulled=false;mesh.renderOrder=7;scene.add(mesh);return {g,p,attr,m,mesh};};
  return {seeds,impacts:[],rain:line(max,0xc4d0d1),splash:line(splashMax*3,0xaebdc0),max,splashMax};
}
function updateRain(e,data){
  const {rain,splash,seeds,max,splashMax}=e.rain, intensity=clamp(data.weather.rain||0,0,1),t=data.t,
    count=Math.round(max*intensity*(mode==='high'?1:.57)),wind=.55+Math.sin(t*.20)*.32;
  rain.g.setDrawRange(0,count*2);rain.m.opacity=.27*intensity;
  for(let i=0;i<count;i++){const [a,b,c,d]=seeds[i],speed=9+d*5,phase=(c+t*speed/15)%1,
    x=-data.focus[0]+(a-.5)*38+wind*(1-phase)*2,z=data.focus[2]+(b-.36)*64,y=(1-phase)*15,
    len=.12+d*.24,j=i*6;
    rain.p[j]=x;rain.p[j+1]=y;rain.p[j+2]=z;rain.p[j+3]=x-wind*len;rain.p[j+4]=y+len;rain.p[j+5]=z+.045;}
  rain.attr.needsUpdate=true;
  const sn=data.air||data.water?0:Math.floor(splashMax*intensity),p=splash.p;
  if(!sn)e.rain.impacts.length=0;
  for(let i=0;i<sn;i++){const [a,b,c,d]=seeds[i],clock=t*2.8+c,cycle=Math.floor(clock),phase=clock-cycle;
    let impact=e.rain.impacts[i];
    if(!impact||impact.cycle!==cycle){const z=data.focus[2]+(b-.35)*34;impact={cycle,z,x:-data.road(z)+(a-.5)*13};e.rain.impacts[i]=impact;}
    const {x,z}=impact,y=.045,rad=.02+phase*.15;
    for(let k=0;k<3;k++){const theta=d*6.28+k*2.094,j=(i*3+k)*6;p[j]=x;p[j+1]=y;p[j+2]=z;p[j+3]=x+Math.cos(theta)*rad;p[j+4]=y+Math.sin(phase*Math.PI)*.12;p[j+5]=z+Math.sin(theta)*rad;}}
  splash.g.setDrawRange(0,sn*6);splash.attr.needsUpdate=true;splash.m.opacity=.22*intensity;
  e.rainCount=count;
}
function makeEnvironment(renderer,scene){
  // Small prefiltered procedural sky reflection map; no per-frame reflection render.
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,128);
  g.addColorStop(0,'#a7b6bf');g.addColorStop(.42,'#c9cdca');g.addColorStop(.5,'#929a8c');g.addColorStop(.57,'#4a453a');g.addColorStop(1,'#26251f');c.fillStyle=g;c.fillRect(0,0,256,128);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromEquirectangular(tex);tex.dispose();pmrem.dispose();scene.environment=target.texture;return target;
}
function init(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.debug.onShaderError=()=>{throw new Error('WebGL shader compilation failed')};
  const element=renderer.domElement;element.className='qm-gpu';element.style.pointerEvents='none';element.hidden=true;base.insertAdjacentElement('afterend',element);
  const hud=document.createElement('canvas');hud.className='qm-gpu';hud.style.pointerEvents='none';hud.hidden=true;element.insertAdjacentElement('afterend',hud);
  const scene=new T.Scene();scene.background=new T.Color(0x555c58);scene.fog=new T.FogExp2(0x8b8c7b,.034);
  const camera=new T.PerspectiveCamera(48,1,.20,150);
  const ambient=new T.HemisphereLight(0xbfcbd2,0x4d412e,1.65);scene.add(ambient);
  const sun=new T.DirectionalLight(0xffd7a0,2.65);sun.castShadow=true;scene.add(sun,sun.target);
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:95});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00025;sun.shadow.normalBias=.065;sun.shadow.radius=3;
  const lantern=new T.PointLight(0xffc17b,0,18,1.6);scene.add(lantern);const localLights=Array.from({length:4},()=>{const l=new T.PointLight(0xffb76a,0,9,2);scene.add(l);return l});const batches=Object.fromEntries(layers.map(k=>[k,new Batch(k,scene)]));
  const sky=makeSky(scene),scenery=makeScenery(scene),rain=makeRain(scene),environment=makeEnvironment(renderer,scene);
  element.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;lastError='WebGL context lost';hide()});
  return {renderer,element,hud,hctx:hud.getContext('2d'),scene,camera,ambient,sun,lantern,localLights,batches,sky,scenery,rain,environment,sizeKey:'',triangles:0};
}
function begin(data){
  if(mode==='classic'||failed){hide();return false}
  try{
    if(!engine)engine=init();frame=data;
    for(const b of Object.values(engine.batches))b.count=0;
    return true;
  }catch(e){failed=true;lastError=String(e);console.warn('Quartermaster cinematic graphics fallback',e);hide();return false}
}
function face(pts,c,a=1,kind='model'){
  if(!frame||!engine)return;
  if(kind==='model'&&a<.98)kind='translucent';
  engine.batches[kind].face(pts,c,kind==='detail'?a*.65:a);
}
function smoothRings(rings,c){
  if(!frame||!engine||rings.length<2||rings[0].length<3)return;
  const n=rings[0].length,centers=rings.map(r=>r.reduce((a,p)=>a.map((v,i)=>v+p[i]/n),[0,0,0]));
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((v,q,i)=>v+q*b[i],0);
  const normals=rings.map((r,i)=>r.map((p,j)=>{
    const around=sub(r[(j+1)%n],r[(j+n-1)%n]),lengthwise=sub(rings[Math.min(i+1,rings.length-1)][j],rings[Math.max(0,i-1)][j]),radial=sub(p,centers[i]);let v=cross(around,lengthwise),l=Math.hypot(...v);
    if(l<1e-7){v=radial;l=Math.hypot(...v)||1}return v.map(x=>x/l*(dot(v,radial)<0?-1:1));
  }));
  const batch=engine.batches.model;
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;batch.face([rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]],c,1,[normals[i][j],normals[i][k],normals[i+1][k],normals[i+1][j]])}
}
function overlays(e,labels,d){
  const {hctx:c,hud}=e,w=hud.width,h=hud.height,t=frame.t,weather=frame.weather;
  c.clearRect(0,0,w,h);
  // Filmic contrast and haze; do not tint UI/labels.
  const vignette=c.createRadialGradient(w*.50,h*.44,Math.min(w,h)*.18,w*.50,h*.46,Math.max(w,h)*.71);
  vignette.addColorStop(0,'rgba(19,23,21,0)');vignette.addColorStop(.7,'rgba(17,20,20,.10)');vignette.addColorStop(1,'rgba(13,17,19,.43)');c.fillStyle=vignette;c.fillRect(0,0,w,h);
  if(weather.mist>.05||weather.cloud>.57){const fog=c.createLinearGradient(0,0,0,h);fog.addColorStop(0,'rgba(165,167,157,.08)');fog.addColorStop(.41,'rgba(181,179,161,'+(.12+weather.mist*.16)+')');fog.addColorStop(1,'rgba(120,121,106,0)');c.fillStyle=fog;c.fillRect(0,0,w,h)}
  const r=random(142);if(weather.snow>.04){c.globalAlpha=weather.snow;c.fillStyle='rgba(233,231,218,.73)';for(let i=0;i<75;i++){const x=(r()*w+t*8*d)%w,y=(r()*h+t*35*d)%h;c.beginPath();c.arc(x,y,(.55+r()*1.4)*d,0,Math.PI*2);c.fill()}c.globalAlpha=1;}
  const used=[];c.font='bold '+10*d+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const l of [...labels].sort((a,b)=>a.depth-b.depth)){
    const width=c.measureText(l.name).width+12*d,hh=16*d,x=clamp(l.x,width/2+3*d,w-width/2-3*d),y=l.y-8*d;
    if(used.some(q=>Math.abs(q.x-x)<(q.w+width)/2&&Math.abs(q.y-y)<hh))continue;used.push({x,y,w:width});
    c.globalAlpha=clamp(1-l.depth/110,.52,1);c.lineWidth=3*d;c.strokeStyle='#222820e8';c.strokeText(l.name,x,y);c.fillStyle='#f2ead2';c.fillText(l.name,x,y)
  }c.globalAlpha=1;
}
function render(labels=[]){
  if(!frame||!engine)return false;
  try{
    const e=engine,{w,h,d,f,cam,focus,weather,travel,t,water,front}=frame;
    const q=mode==='high'?Math.min(d,1.8):Math.min(d,1.10),width=w/d,height=h/d,key=width+'x'+height+'@'+q;
    if(e.sizeKey!==key){e.sizeKey=key;e.renderer.setPixelRatio(q);e.renderer.setSize(width,height,false);e.hud.width=w;e.hud.height=h;e.camera.aspect=w/h;
      const res=mode==='high'?1536:768;e.sun.shadow.mapSize.set(res,res);if(e.sun.shadow.map){e.sun.shadow.map.dispose();e.sun.shadow.map=null}}
    e.camera.far=Math.max(150,(frame.far||85)+35);e.camera.fov=2*Math.atan(h/(2*f))*180/Math.PI;e.camera.updateProjectionMatrix();e.camera.projectionMatrix.elements[9]=-.12;
    e.camera.position.set(-cam[0],cam[1],cam[2]);e.camera.lookAt(-focus[0],focus[1],focus[2]);e.sky.sky.position.copy(e.camera.position);
    const sunAngle=(weather.hour-6)*Math.PI/12,day=clamp((weather.light-.25)/.75,0,1),cloud=weather.cloud,night=1-clamp(Math.min((weather.hour-4.5)/2,(20.5-weather.hour)/2),0,1);
    const fogColor=new T.Color().setRGB(.43*day+.13,.44*day+.14,.43*day+.16,T.SRGBColorSpace);
    fogColor.lerp(new T.Color(0x111b30),night);e.scene.fog.color.copy(fogColor);e.scene.fog.density=(frame.air?(front?.0065:.0032):(front?.024:.0165))/Math.sqrt(frame.range||1)+weather.mist*(frame.air?.011:.033)+weather.rain*(frame.air?.005:.013);
    e.ambient.color.set(day>.35?0xbec5c9:0x657c9b);e.ambient.intensity=.95+day*(1.10+cloud*.45);
    e.sun.color.set(day>.4?0xffdfb7:0x9baad3);e.sun.intensity=day*(3.0-cloud*1.65)+.28;
    const dir=new T.Vector3(-.38,Math.max(.13,Math.sin(sunAngle)*.43),.84).normalize();
    e.sun.target.position.set(-focus[0],0,focus[2]);e.sun.position.copy(e.sun.target.position).addScaledVector(dir,32);
    const lamp=frame.lamp;e.lantern.intensity=lamp?lamp.strength*28:0;if(lamp)e.lantern.position.set(-lamp.x,lamp.y,lamp.z);const nearby=(frame.localLights||[]).sort((a,b)=>Math.hypot(a.x-focus[0],a.y-focus[1],a.z-focus[2])-Math.hypot(b.x-focus[0],b.y-focus[1],b.z-focus[2]));e.localLights.forEach((l,i)=>{const p=nearby[i];l.intensity=p?p.strength*12:0;if(p)l.position.set(-p.x,p.y,p.z)});e.sky.u.uTime.value=t;e.sky.u.uLight.value=day*(1-night);e.sky.u.uNight.value=night;e.sky.u.uCloud.value=cloud;e.sky.u.uMist.value=weather.mist;e.sky.u.uSun.value.set(-.34,Math.max(.12,Math.sin(sunAngle)*.29),.92).normalize();
    uniforms.uTravel.value=travel;uniforms.uWet.value=weather.wetness;uniforms.uDamage.value=frame.damage||0;e.scene.environmentIntensity=(.10+weather.wetness*.70)*(1-night*.85);uniforms.uTime.value=t;uniforms.uWater.value=water&&!frame.barge?1:0;
    updateScenery(e,frame);updateRain(e,frame);e.damage=frame.damage||0;e.triangles=0;for(const b of Object.values(e.batches)){b.upload();e.triangles+=b.count/3}
    e.renderer.render(e.scene,e.camera);overlays(e,labels,d);
    e.element.hidden=false;e.hud.hidden=false;label(true);frame=null;return true;
  }catch(error){failed=true;frame=null;lastError=String(error);console.warn('Quartermaster cinematic renderer failed; classic retained.',error);hide();return false}
}
window.QMGraphics={begin,face,localLamp:(x,y,z,strength)=>{if(frame)(frame.localLights??=[]).push({x,y,z,strength})},lamp:(x,y,z,strength)=>{if(frame)frame.lamp={x,y,z,strength}},smoothRings,render,hide,get mode(){return mode},get active(){return !!engine&&!engine.element.hidden},get stats(){return {triangles:engine?.triangles||0,rainParticles:engine?.rainCount||0,damage:engine?.damage||0,failed,lastError}}};label(false);
