// Quartermaster V1 — first GPU-powered scene. The simulation remains in index.html.
import * as T from 'three';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const PREF='quartermaster-v1-graphics';
let mode='balanced';
try {const p=localStorage.getItem(PREF);if(['classic','balanced','high'].includes(p))mode=p;} catch {}
let engine=null, failed=false;
const baseCanvas=document.querySelector('#map'),button=document.querySelector('#v1Graphics');
const quality=()=>mode==='high'?1.75:1.15;
function label(active=false){
  if(!button)return;
  const title=mode==='classic'?'Classic':mode==='high'?'High':'Balanced';
  button.textContent='3D: '+title+(mode!=='classic'&&!active?' · fallback':'');
  button.setAttribute('aria-label','Graphics quality: '+title+'. Tap to change');
  button.title='Tap to cycle Balanced, High and Classic. Enhanced is initially available for WW1 foot dispatches.';
}
if(button) {
  button.hidden=false;
  button.addEventListener('click',()=>{
    mode=({balanced:'high',high:'classic',classic:'balanced'})[mode];
    try{localStorage.setItem(PREF,mode)}catch{}
    if(engine){engine.sizeKey='';engine.renderer.shadowMap.enabled=mode==='high';}
    if(mode==='classic')hide();
    label();
  });
}
function texture(base, flecks, seed, road=false) {
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),rand=rng(seed);
  ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
  for(let i=0;i<13000;i++){
    const x=rand()*256,y=rand()*256,r=rand();
    ctx.globalAlpha=.12+rand()*.28;ctx.fillStyle=flecks[i%flecks.length];
    ctx.fillRect(x,y,.5+r*(road?5:2),.5+rand()*(road?2:3));
  }
  if(road){
    for(let i=0;i<70;i++){
      ctx.globalAlpha=.15+rand()*.2;ctx.fillStyle='#b1a58a';ctx.beginPath();
      ctx.ellipse(rand()*256,rand()*256,1+rand()*3,1+rand()*2,rand()*6.28,0,6.28);ctx.fill();
    }
  }
  ctx.globalAlpha=1;
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.92,...opts});
function mesh(parent,geo,material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,10);
function cub(parent,material,x,y,z,w,h,l){const m=mesh(parent,box,material,x,y,z);m.scale.set(w,h,l);return m;}
function oval(parent,material,x,y,z,w,h,l){const m=mesh(parent,sphere,material,x,y,z);m.scale.set(w,h,l);return m;}
function stick(parent,material,a,b,r1,r2=r1){
  const va=new T.Vector3(...a),vb=new T.Vector3(...b),v=vb.clone().sub(va),m=mesh(parent,cyl,material);
  m.scale.set(r1,v.length(),r2);m.position.copy(va.add(v.multiplyScalar(.5)));
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.sub(new T.Vector3(...a)).normalize());return m;
}
const fabric=texture('#b3b0a1',['#8e8b79','#c7c4b4','#a5a28d'],511);fabric.repeat.set(2,2);
const cloth=mat(0x777454,{map:fabric}),trousers=mat(0x76715a,{map:fabric}),boot=mat(0x292822),leather=mat(0x61503c),strap=mat(0x8a795d),metal=mat(0x8e8a71,{metalness:.36,roughness:.68});
function person({type=0,skin='#c7ad88',hair='#493d33'}={}){
  const group=new T.Group(),body=new T.Group();group.add(body);
  const skinMat=mat(skin),hairMat=mat(hair);
  oval(body,cloth,0,1.18,0,.22,.27,.135);
  cub(body,cloth,0,1.1,0,.36,.23,.23);
  cub(body,cloth,0,1.38,0,.25,.10,.18);
  cub(body,cloth,0,.89,.01,.31,.13,.22);
  cub(body,leather,0,1.015,0,.37,.065,.26);
  cub(body,metal,0,1.015,.147,.07,.045,.014);
  oval(body,skinMat,0,1.57,.014,.113,.157,.116);
  oval(body,skinMat,0,1.55,.109,.035,.041,.045);
  oval(body,hairMat,0,1.64,-.021,.116,.08,.111);
  // Soft peaked field cap, with a darker visor and a distinct crown.
  oval(body,cloth,0,1.685,-.013,.145,.057,.14);
  oval(body,cloth,0,1.665,.073,.145,.021,.15);
  oval(body,leather,0,1.645,.134,.11,.014,.063);
  for(const x of [-.095,.095]){
    cub(body,cloth,x,1.21,.13,.12,.125,.035);
    cub(body,metal,x,1.255,.151,.018,.018,.01);
  }
  for(let i=0;i<3;i++)oval(body,metal,0,1.14+i*.07,.142,.012,.012,.009);
  if(type===1){
    cub(body,leather,0,1.20,-.205,.30,.38,.19);
    cub(body,strap,0,1.41,-.20,.32,.09,.205);
    for(const x of [-.12,.12])cub(body,strap,x,1.23,.13,.04,.48,.025);
    oval(body,strap,0,1.44,-.21,.185,.05,.07);
  }else{
    cub(body,leather,.25,.97,-.05,.17,.26,.18);
    const back=cub(body,strap,.02,1.23,-.15,.041,.43,.018);back.rotation.z=-.55;
    const s=cub(body,strap,.02,1.23,.151,.041,.43,.018);s.rotation.z=.55;
  }
  const limbs=[];
  for(const side of [-1,1]){
    const leg=new T.Group();leg.position.set(side*.105,.88,0);body.add(leg);
    oval(leg,trousers,0,-.20,0,.090,.22,.086);
    const shin=new T.Group();shin.position.y=-.37;leg.add(shin);
    oval(shin,trousers,0,-.16,0,.071,.18,.068);
    cub(shin,boot,0,-.35,.045,.133,.128,.25);
    cub(shin,leather,0,-.27,0,.135,.15,.13);
    const arm=new T.Group();arm.position.set(side*.23,1.35,.005);arm.rotation.z=side*.11;body.add(arm);
    oval(arm,cloth,0,-.135,0,.077,.17,.076);
    const fore=new T.Group();fore.position.y=-.264;arm.add(fore);
    oval(fore,cloth,0,-.113,0,.063,.13,.064);
    oval(fore,skinMat,0,-.25,.008,.052,.065,.046);
    limbs.push({side,leg,shin,arm,fore});
  }
  group.userData={body,limbs,skinMat,hairMat};
  return group;
}
function animatePerson(p,phase,moving) {
  const {body,limbs}=p.userData;
  body.position.y=moving?Math.abs(Math.sin(phase))*.025:0;
  for(const {side,leg,shin,arm,fore} of limbs){
    const t=phase+(side===1?Math.PI:0),v=moving?Math.sin(t):0;
    leg.rotation.x=v*.52;shin.rotation.x=moving?Math.max(0,-Math.cos(t))*.65:0;
    arm.rotation.x=-v*.43;fore.rotation.x=-.12-(moving?Math.max(0,v)*.18:0);
  }
}
function terrainGeometry(){
  const g=new T.PlaneGeometry(160,170,48,52);g.rotateX(-Math.PI/2);
  const a=g.attributes.position;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i);
    // Flat grade in the travelled corridor, shallow rolling fields further away.
    const hill=clamp((Math.abs(x)-17)/19,0,1);
    a.setY(i,-.075+hill*Math.sin(x*.18+z*.075)*.8+hill*.65*Math.cos(z*.13));
  }
  g.computeVertexNormals();return g;
}
function roadGeometry(){
  const n=91, pos=new Float32Array(n*6),uv=new Float32Array(n*4),idx=[];
  for(let i=0;i<n-1;i++){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);return g;
}
function updateRoad(g,road,travel,half,offset=0,height=.025){
  const p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<91;i++){
    const z=-45+i*1.5,x=road(z)+offset;
    p.setXYZ(i*2,x-half,height,z);p.setXYZ(i*2+1,x+half,height,z);
    u.setXY(i*2,0,(z+travel)/6);u.setXY(i*2+1,half/3,(z+travel)/6);
  }
  p.needsUpdate=u.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
}
function init(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.10;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.enabled=mode==='high';
  const el=renderer.domElement;el.className='qm-gpu';el.style.pointerEvents='none';el.hidden=true;
  baseCanvas.insertAdjacentElement('afterend',el);
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;hide()});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.1,115);
  scene.background=new T.Color(0xa3aea7);scene.fog=new T.FogExp2(0xa3aea7,.025);
  const sky=new T.HemisphereLight(0xe9e8d8,0x665847,2.1);scene.add(sky);
  const sun=new T.DirectionalLight(0xffebcb,2.6);sun.position.set(-13,22,-10);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:65});
  sun.shadow.bias=-.0003;sun.shadow.normalBias=.03;
  const grassTex=texture('#626847',['#84936a','#536444','#374632','#978863'],78);
  grassTex.repeat.set(32,34);
  const roadTex=texture('#83705a',['#9c8b70','#544a3d','#655746','#ae9c80'],212,true);
  const vergeTex=texture('#6e7051',['#8d8566','#56503f','#9e9874'],119,true);
  const rutTex=texture('#776751',['#95836a','#5e4f3d','#806f56'],391,true);
  const ground=mesh(scene,terrainGeometry(),mat(0xffffff,{map:grassTex}));ground.castShadow=false;
  const roads=[
    [roadGeometry(),mat(0xffffff,{map:vergeTex}),4.2,0,.01],
    [roadGeometry(),mat(0xffffff,{map:roadTex}),2.65,0,.025],
    [roadGeometry(),mat(0xffffff,{map:rutTex}),.19,-1.18,.039],
    [roadGeometry(),mat(0xffffff,{map:rutTex}),.19,1.18,.039]
  ];
  for(const [g,m] of roads)mesh(scene,g,m).castShadow=false;
  // Reusable scenery, distributed in the same time-based distance slots as the old scene.
  const rand=rng(1914),dummy=new T.Object3D();
  const foliage=[mat(0x62664a),mat(0x505c42),mat(0x777a51)];
  const trunkMat=mat(0x5c5142),fenceMat=mat(0x847860),rockMat=mat(0x898578);
  const trunk=new T.InstancedMesh(new T.CylinderGeometry(.12,.22,3.7,8),trunkMat,44);
  const trees=foliage.map(m=>new T.InstancedMesh(new T.IcosahedronGeometry(1,1),m,44));
  const bladePoints=[];for(let b=0;b<7;b++){
    const theta=b*2.399,dx=Math.cos(theta),dz=Math.sin(theta),h=.20+rand()*.38;
    bladePoints.push(-dz*.027,0,dx*.027,dz*.027,0,-dx*.027,dx*.15,h,dz*.15);
  }
  const blades=new T.BufferGeometry();blades.setAttribute('position',new T.Float32BufferAttribute(bladePoints,3));blades.computeVertexNormals();
  const tufts=new T.InstancedMesh(blades,mat(0x7f884f,{side:T.DoubleSide}),420);
  const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),rockMat,110);
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.085,.105,1.0,6),fenceMat,32);
  for(const m of [trunk,...trees,tufts,rocks,posts]){scene.add(m);m.castShadow=m!==tufts;m.receiveShadow=true;m.frustumCulled=false}
  const hedge=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat(0x4e6343),65);
  const rails=new T.InstancedMesh(box,fenceMat,64);
  for(const m of [hedge,rails]){scene.add(m);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false}
  const farm=new T.Group(),plaster=mat(0xb6a48a),timber=mat(0x685546),roofMat=mat(0x655348),glass=mat(0x343d36),stone=mat(0x858377);
  cub(farm,stone,0,.18,0,6.2,.36,4.9);
  cub(farm,plaster,0,1.55,0,6,2.7,4.6);
  for(const side of [-1,1]){
    const roof=cub(farm,roofMat,0,3.18,side*1.3,6.45,.20,2.95);roof.rotation.x=side*.42;
    for(const wx of [-2.15,2.15]){
      cub(farm,timber,wx,1.75,side*2.32,1.01,.98,.12);
      cub(farm,glass,wx,1.75,side*2.40,.79,.76,.05);
      cub(farm,timber,wx,1.75,side*2.43,.07,.76,.04);
      cub(farm,timber,wx,1.75,side*2.43,.79,.06,.04);
    }
    for(const wx of [-2.92,2.92])cub(farm,timber,wx,1.5,side*2.31,.13,2.7,.12);
    cub(farm,timber,0,2.85,side*2.31,6,.14,.12);
  }
  cub(farm,timber,0,1.10,2.32,1.05,2.1,.10);
  cub(farm,metal,.37,1.08,2.39,.04,.07,.04);
  cub(farm,stone,-1.8,3.92,-.65,.65,1.5,.65);
  cub(farm,stone,-1.8,4.67,-.65,.81,.17,.81);
  for(let k=0;k<5;k++){let z=3.7+(k%2)*.7,x=-2.4+Math.floor(k/2)*.75; cub(farm,timber,x,.36,z,.64,.62,.64);}
  scene.add(farm);
  const treeData=Array.from({length:44},(_,i)=>({side:i%2?1:-1,z:rand()*132,x:8+rand()*16,s:.65+rand()*.75,rot:rand()*6.28}));
  const tuftData=Array.from({length:420},(_,i)=>({side:i%2?1:-1,z:rand()*138,x:4.2+rand()*13,s:.25+rand()*.95,rot:rand()*6.28}));
  const rockData=Array.from({length:110},(_,i)=>({side:i%2?1:-1,z:rand()*135,x:3.1+rand()*4,s:.045+rand()*.15,rot:rand()*6.28}));
  const set=(m,i,x,y,z,sx,sy,sz,rot=0)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,rot,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)};
  const actor=person();scene.add(actor);
  const actors=new Map();
  // Soft contact shadow remains on balanced where expensive real shadows are disabled.
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const sc=shadowCanvas.getContext('2d'),grad=sc.createRadialGradient(32,32,1,32,32,31);
  grad.addColorStop(0,'rgba(12,12,8,.48)');grad.addColorStop(1,'rgba(12,12,8,0)');sc.fillStyle=grad;sc.fillRect(0,0,64,64);
  const contact=new T.Mesh(new T.PlaneGeometry(1.25,1.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.06;scene.add(contact);
  const particles=new T.BufferGeometry(),particlePos=new Float32Array(1200);
  particles.setAttribute('position',new T.BufferAttribute(particlePos,3));
  const rain=new T.Points(particles,new T.PointsMaterial({color:0xd8e0e3,size:.035,transparent:true,opacity:.55,depthWrite:false}));scene.add(rain);
  return {renderer,el,scene,camera,sky,sun,grassTex,roads,actor,actors,contact,rain,particles,ground,trunk,trees,tufts,rocks,posts,hedge,rails,farm,treeData,tuftData,rockData,set,sizeKey:'',lastActor:'',lastScenery:0};
}
function hide(){
  if(engine&&!engine.el.hidden)engine.el.hidden=true;
  label(false);
}
function draw(data){
  // Deliberately fall back for unconverted situations rather than removing gameplay-visible staff.
  if(mode==='classic'||failed||!data.eligible){hide();return false;}
  try{
    if(!engine)engine=init();
    const e=engine,{width,height,road,travel,weather,asset,nearby,appearance,camera,world,t}=data;
    const key=width+'x'+height+'@'+quality();
    if(e.sizeKey!==key){e.sizeKey=key;e.renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality()));e.renderer.setSize(width,height,false);e.camera.aspect=width/height;e.camera.updateProjectionMatrix()}
    e.el.hidden=false;label(true);
    const cloudy=weather.cloud,night=1-weather.light;
    e.scene.background.setRGB(.61-cloudy*.12-night*.28,.68-cloudy*.13-night*.32,.70-cloudy*.13-night*.30,T.SRGBColorSpace);
    e.scene.fog.color.copy(e.scene.background);e.scene.fog.density=.013+weather.mist*.032+weather.rain*.009;
    e.sky.intensity=.65+weather.light*1.05;e.sun.intensity=(1-cloudy*.7)*weather.light*2.9;
    e.sun.position.set(-15,Math.max(4,Math.sin((weather.hour-6)*Math.PI/12)*25),-8);
    e.sun.target.position.set(world.x,0,world.z);
    e.grassTex.offset.y=(travel%5)/5;
    for(const [g,,half,offset,h] of e.roads)updateRoad(g,road,travel,half,offset,h);
    const cycle=(z,span)=>((z-travel)%span+span)%span-40;
    const {set}=e;
    // No per-frame allocations of geometry; scenery uses instanced transforms.
    for(let i=0;i<e.treeData.length;i++){
      const q=e.treeData[i],z=cycle(q.z,132),x=road(z)+q.side*q.x;
      set(e.trunk,i,x,1.68*q.s,z,q.s,q.s,q.s,q.rot);
      for(let j=0;j<3;j++)set(e.trees[j],i,x+(j-1)*.75*q.s,(3.7+j*.26)*q.s,z+(j===1?.55:-.4)*q.s,1.45*q.s,1.22*q.s,1.28*q.s,q.rot+j);
    }
    for(let i=0;i<e.tuftData.length;i++){const q=e.tuftData[i],z=cycle(q.z,138);set(e.tufts,i,road(z)+q.side*q.x,.22*q.s,z,q.s,q.s,q.s,q.rot)}
    for(let i=0;i<e.rockData.length;i++){const q=e.rockData[i],z=cycle(q.z,135);set(e.rocks,i,road(z)+q.side*q.x,.03,z,q.s*1.5,q.s*.65,q.s,q.rot)}
    for(let i=0;i<32;i++){
      const z=cycle(i*4.2,134.4),x=road(z)-5.2;
      set(e.posts,i,x,.47,z,1,1,1);
      for(let j=0;j<2;j++)set(e.rails,i*2+j,road(z+2.1)-5.2,.34+j*.37,z+2.1,.08,.12,4.2);
    }
    for(let i=0;i<65;i++){const z=cycle(i*2.08,135.2);set(e.hedge,i,road(z)+6.5,.48,z,1.3,.75,1.35,i*.17)}
    const farmZ=cycle(62,132);e.farm.position.set(road(farmZ)+13,0,farmZ);e.farm.rotation.y=-Math.PI/2;
    for(const m of [e.trunk,...e.trees,e.tufts,e.rocks,e.posts,e.hedge,e.rails])m.instanceMatrix.needsUpdate=true;
    const actorKey=asset.id+':'+asset.type;
    if(e.lastActor!==actorKey){
      // Dispose only per-character unique materials; body geometries/materials are shared.
      e.scene.remove(e.actor);e.actor.userData.skinMat.dispose();e.actor.userData.hairMat.dispose();
      e.actor=person({type:asset.type,skin:appearance.skin[2],hair:appearance.hair[2]});e.scene.add(e.actor);e.lastActor=actorKey;
    }
    e.actor.position.set(world.x,0,world.z);animatePerson(e.actor,t*4.65,data.moving);
    e.contact.position.set(world.x,.06,world.z);
    const present=new Set();
    for(const q of nearby){
      const id=q.asset.id;present.add(id);
      let npc=e.actors.get(id);
      if(!npc||npc.userData.type!==q.asset.type){
        if(npc){e.scene.remove(npc);npc.userData.skinMat.dispose();npc.userData.hairMat.dispose()}
        npc=person({type:q.asset.type});npc.userData.type=q.asset.type;e.actors.set(id,npc);e.scene.add(npc);
      }
      npc.visible=true;npc.position.set(q.x,0,q.z);npc.rotation.y=q.angle;animatePerson(npc,t*4.65+id,q.pose.moving);
    }
    for(const [id,npc] of e.actors)if(!present.has(id))npc.visible=false;
    e.rain.visible=weather.rain>.05||weather.snow>.05;
    if(e.rain.visible){const p=e.particles.attributes.position;for(let i=0;i<p.count;i++){const r=rng(i*37+4);p.setXYZ(i,(r()-.5)*22,((r()*14-t*(weather.rain>weather.snow?10:1.5))%14+14)%14,(r()-.5)*40)}p.needsUpdate=true}
    const zoom=clamp(camera.radius,2.7,18),pitch=camera.pitch,yaw=camera.yaw;
    e.camera.position.set(world.x+Math.sin(yaw)*Math.cos(pitch)*zoom,1.0+Math.sin(pitch)*zoom,world.z-Math.cos(yaw)*Math.cos(pitch)*zoom);
    e.camera.lookAt(world.x,1.05,world.z);
    e.renderer.render(e.scene,e.camera);
    return true;
  }catch(error){
    failed=true;console.warn('Quartermaster enhanced graphics unavailable; classic scene retained.',error);hide();return false;
  }
}
window.QMGraphics={draw,hide,get mode(){return mode},get active(){return !!engine&&!engine.el.hidden}};
label(false);
