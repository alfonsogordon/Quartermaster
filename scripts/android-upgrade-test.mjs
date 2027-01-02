import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const pkg='com.alfonsogordon.quartermaster.alpha4',key='quartermaster-career-v05';
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function launch(){
 adb('shell','am','force-stop',pkg);adb('shell','am','start','-n',pkg+'/com.alfonsogordon.quartermaster.MainActivity');
 for(let i=0;i<60;i++){
  try{
   const pid=adb('shell','pidof',pkg).split(' ')[0];adb('forward','tcp:9228','localabstract:webview_devtools_remote_'+pid);
   const browser=await chromium.connectOverCDP('http://127.0.0.1:9228',{timeout:1500});
   const page=browser.contexts()[0].pages()[0];
   if(page){await page.waitForFunction(()=>typeof save==='function'&&typeof s==='object'&&document.readyState==='complete'&&!!window.QMGraphics,{},{timeout:15000});await sleep(1500);return {browser,page}}
   await browser.close();
  }catch{}await sleep(1000);
 }
 throw Error('Android WebView did not start');
}
async function verify(label){
 const {browser,page}=await launch();
 try{
  const result=await page.evaluate(k=>({origin:location.origin,save:JSON.parse(localStorage.getItem(k)||'null'),label:document.querySelector('#aboutDownloads')?.textContent}),key);
  assert.equal(result.origin,'https://localhost');
  assert(result.save);assert.equal(result.save.money,4321);assert.match(result.label,label);
 }finally{await browser.close()}
}
adb('install','-r','dist/archive/alpha25/TheSupplyCorps-alpha.apk');
{
 const {browser,page}=await launch();
 try{
  await page.evaluate(()=>{s.money=4321;save()});
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).money,key),4321);
 }finally{await browser.close()}
}
adb('shell','am','force-stop',pkg);
adb('install','-r','dist/TheSupplyCorps-alpha.apk');
adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');
try{
 await verify(/V1 Alpha 26/);
 adb('shell','am','force-stop',pkg);
 adb('install','-r','android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk');
 const out=adb('shell','am','instrument','-w',pkg+'.test/androidx.test.runner.AndroidJUnitRunner');
 console.log(out);assert.match(out,/OK \(1 test\)/);assert(!out.includes('FAILURES'));
 await verify(/V1 Alpha 28/);
 {
  const {browser,page}=await launch();
  try{
   const status=await page.evaluate(()=>window.Capacitor.Plugins.QMUpdater.contentStatus());
   assert.equal(status.activeVersion,28);
   await page.evaluate(()=>window.Capacitor.Plugins.QMUpdater.contentRollback());
   await sleep(2000);
  }finally{await browser.close().catch(()=>{})}
 }
 await verify(/V1 Alpha 26/);
 adb('shell','am','force-stop',pkg);
 adb('install','-r','dist/archive/alpha25/TheSupplyCorps-Alpha25-Rollback.apk');
 await verify(/V1 Alpha 25/);
}finally{adb('shell','svc','wifi','enable');adb('shell','svc','data','enable')}
console.log('Signed Alpha 25 → 26 → rollback upgrade, offline startup and career preservation passed.');
