import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const http=createServer(async(req,res)=>{
  const file=req.url.split('?')[0]==='/graphics-v1.bundle.js'?'graphics-v1.bundle.js':'index.html';
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html');
  res.end(await readFile('dist/'+file));
});
await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try {
  browser=await chromium.launch({headless:true,executablePath:process.env.QM_CHROMIUM||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:430,height:850},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text())});
  await page.goto('http://127.0.0.1:'+http.address().port);
  await page.getByRole('button',{name:'Skip',exact:true}).click();
  await page.waitForFunction(()=>window.QMGraphics?.active===true);
  assert.equal(await page.evaluate(()=>window.QMGraphics.stats.failed),false);
  const roster=await page.evaluate(()=>{
    const assets=[{crew:'Arthur',gender:'male'}];
    for(let i=1;i<25;i++){const crew=nextStaffName(assets,true);assets.push({crew,gender:staffGender(crew)})}
    return {names:new Set(assets.map(a=>a.crew)).size,tones:new Set(assets.map(a=>staffAppearance(a.crew).tone)).size,female:assets.filter(a=>a.gender==='female').length,pool:NAMES.length,stable:assets.every(a=>JSON.stringify(staffAppearance(a.crew))===JSON.stringify(staffAppearance(a.crew)))};
  });
  assert.equal(roster.names,25);assert.equal(roster.tones,6);assert(roster.female>=10&&roster.female<=15);assert(roster.pool>=130);assert(roster.stable);
  console.log('Passed: diverse 25-person roster, six skin tones, balanced gender variety, unique stable names.');
  await page.locator('button').filter({hasText:'Send'}).first().click();
  await page.waitForFunction(()=>window.QMGraphics?.active===true);
  assert.equal(await page.evaluate(()=>window.QMGraphics.mode),'balanced');
  // Orbit the exact same scene: GPU object detail topology should not depend on camera yaw.
  const orbit=await page.evaluate(()=>{
    const original=camera.yaw,{w,h,d}=mapSize(),a=selected(),counts=[];
    const dateNow=Date.now,perfNow=performance.now.bind(performance),fixedDate=dateNow(),fixedPerf=perfNow();
    Date.now=()=>fixedDate;Object.defineProperty(performance,'now',{configurable:true,value:()=>fixedPerf});
    try{for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5,0]){
      camera.yaw=yaw;followCamera=null;drawFollow(w,h,d,a);counts.push(window.QMGraphics.stats.triangles);
    }} finally {camera.yaw=original;followCamera=null;Date.now=dateNow;delete performance.now;}
    return {counts,failed:window.QMGraphics.stats.failed,stableId:scenerySeed(12,1,473)===scenerySeed(12,1,473),spacing:sceneryZ(13,SCENERY_SPACING,100)-sceneryZ(12,SCENERY_SPACING,100)};
  });
  assert.equal(orbit.failed,false);assert(orbit.stableId);assert.equal(orbit.spacing,23);
  assert(orbit.counts.every(n=>n>0));
  assert(orbit.counts.every(n=>n===orbit.counts[0]),JSON.stringify(orbit));
  console.log('Passed: full camera orbit, stable scenery slots, consistent GPU topology.',orbit.counts);

  const features=await page.evaluate(()=>{
    const a=selected(), old=s.xp, jobs=a.jobs, initialRange=drawDistance;
    const list=offers({...a,jobs:[]}), outpost=visiblePlaces().find(x=>x.p.kind==='outpost');
    const rear=frontDamage(point(0,WORLD_W,WORLD_H)),near=outpost?frontDamage(point(outpost.i,WORLD_W,WORLD_H)):0;
    const ranges=[];for(let i=0;i<4;i++){ranges.push(drawRange());document.getElementById('drawDistance').click()}
    return {ranges,initialRange,currentRange:drawDistance,lanes:[laneFor(0),laneFor(4),laneFor(10)],special:list.some(j=>j.requiredType===a.type),generic:list.some(j=>j.requiredType==null),weights:list.every(j=>j.weight<=VEH[a.type].capacity),near,rear,version:alphaNumber(ALPHA_VERSION),comparison:alphaNumber('1.0.0-alpha.10')>alphaNumber('1.0.0-alpha.9')};
  });
  assert.equal(features.version,26);assert(features.comparison);
  assert.deepEqual(features.ranges.slice().sort((a,b)=>a-b),[1,1.5,2,3]);assert.equal(features.initialRange,features.currentRange);
  assert(features.lanes.every(x=>x<0));assert(features.special&&features.generic&&features.weights);
  assert(features.near>features.rear);
  console.log('Passed: Alpha 10 specialist cargo, left-hand lanes, front-zone gradient, draw settings and numeric update versions.',features);
  const motion=await page.evaluate(()=>{
    const {w,h,d}=mapSize(),a=selected(),dateNow=Date.now,base=dateNow(),samples=[];
    try{for(let i=0;i<16;i++){Date.now=()=>base+i*90;drawFollow(w,h,d,a);samples.push(window.QMGraphics.stats.triangles)}}
    finally{Date.now=dateNow;}
    return {samples,failed:window.QMGraphics.stats.failed};
  });
  assert(!motion.failed&&motion.samples.every(n=>n>0));
  console.log('Passed: 16 advancing travel frames with graphics active.',motion.samples);
  const altitude=await page.evaluate(()=>{
    const start=now(),job={start,end:start+3600000};
    return [8,14].map(type=>({type,ground:flightAltitude(0,false,type,job,start),launch:flightAltitude(0,true,type,job,start),climb:flightAltitude(.004,true,type,job,start+15000),cruise:flightAltitude(.02,true,type,job,start+60000),landing:flightAltitude(1,true,type,job,job.end)}));
  });
  assert(altitude.every(a=>a.ground===0&&a.launch===0&&a.climb>0&&a.cruise>=72&&a.landing===0),JSON.stringify(altitude));
  const modes=await page.evaluate(()=>{
    const {w,h,d}=mapSize(),old=drawDistance,results=[];drawDistance='Low';
    try{for(let type=0;type<VEH.length;type++){
      const a={id:9000+type,at:0,type,crew:'Arthur',jobs:[{from:0,to:15,start:now()-5000,end:now()+5000,pathNodes:[0,15],name:'Test freight',transportType:type}]};
      drawFollow(w,h,d,a);results.push({type,active:window.QMGraphics.active,triangles:window.QMGraphics.stats.triangles});
      drawFollow(w,h,d,{...a,jobs:[]});results.push({type,active:window.QMGraphics.active,triangles:window.QMGraphics.stats.triangles});
    }}finally{drawDistance=old;followCamera=null;}
    return results;
  });
  assert.equal(modes.length,30);assert(modes.every(m=>m.active&&m.triangles>0),JSON.stringify(modes));
  console.log('Passed: all 15 transport modes draw travelling and parked scenes.',modes);
  const nightModes=await page.evaluate(()=>{
    const {w,h,d}=mapSize(),old=s.worldStarted,oldRange=drawDistance,results=[];
    s.worldStarted=now()-16*60000;drawDistance='Low';
    try{for(let type=0;type<VEH.length;type++){
      const start=now()-30000,a={id:9500+type,at:0,type,crew:'Arthur',jobs:[{from:0,to:15,start,end:start+3600000,pathNodes:[0,15],name:'Night freight',transportType:type}]};
      drawFollow(w,h,d,a);results.push({type,active:window.QMGraphics.active,triangles:window.QMGraphics.stats.triangles});
    }}finally{s.worldStarted=old;drawDistance=oldRange;followCamera=null;}
    return results;
  });
  assert.equal(nightModes.length,15);assert(nightModes.every(m=>m.active&&m.triangles>0),JSON.stringify(nightModes));
  const weatherCheck=await page.evaluate(()=>{const original=s.worldStarted,originalAt=selected().at,rainSlot=Array.from({length:100},(_,i)=>i).find(i=>weatherAt(i)==='Rain');s.worldStarted=now()-rainSlot*WEATHER_PERIOD-WEATHER_TRANSITION-1000;const outpost=visiblePlaces().find(x=>x.p.kind==='outpost');const damage=outpost?frontDamage(point(outpost.i,WORLD_W,WORLD_H)):0;return {rain:worldConditions().rain,damage,original};});
  assert.equal(weatherCheck.rain,1);
  await page.waitForFunction(()=>window.QMGraphics.stats.rainParticles>0);
  assert(weatherCheck.damage>=0);
  await page.evaluate(original=>s.worldStarted=original,weatherCheck.original);
  await page.locator('#v1Graphics').click();
  await page.waitForFunction(()=>window.QMGraphics?.mode==='high'&&window.QMGraphics.active);
  await page.locator('#v1Graphics').click();
  await page.waitForFunction(()=>window.QMGraphics?.mode==='classic'&&!window.QMGraphics.active);
  await page.locator('#v1Graphics').click();
  await page.waitForFunction(()=>window.QMGraphics?.mode==='balanced'&&window.QMGraphics.active);
  await page.locator('#mapTab').click();
  await page.waitForFunction(()=>!window.QMGraphics.active);
  await page.locator('#mapToggle').click();
  await page.waitForFunction(()=>window.QMGraphics.active);
  await page.reload();
  await page.waitForFunction(()=>window.QMGraphics?.active===true);
  assert.match(await page.locator('body').innerText(),/1 in transit/);
  await page.locator('[data-tab="career"]').click();
  await page.locator('#aboutDownloads').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('#apkDownload').count(),1);
  assert.equal(await page.title(),'The Supply Corps — V1');
  assert.equal(await page.locator('#devUnlock').innerText(),'THE SUPPLY CORPS');
  assert.match(await page.locator('#apkDownload').getAttribute('href'),/TheSupplyCorps-alpha\.apk$/);
  assert.equal(await page.evaluate(()=>KEY),'quartermaster-career-v05');
  assert.match(await page.locator('#aboutDownloads').innerText(),/V1 Alpha 26/);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'v1-dispatch.png'});
  await page.setViewportSize({width:768,height:720});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:360,height:740});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('Passed: new job, GPU rendering, quality cycling, classic fallback, map, reload/save.');
} finally { if(browser)await browser.close();http.close(); }
