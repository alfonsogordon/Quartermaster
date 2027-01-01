import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const http=createServer(async(req,res)=>{
  const file=req.url==='/graphics-v1.bundle.js'?'graphics-v1.bundle.js':'index.html';
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html');
  res.end(await readFile('dist/'+file));
});
await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try {
  browser=await chromium.launch({headless:true,executablePath:process.env.QM_CHROMIUM||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:430,height:850},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+http.address().port);
  await page.getByRole('button',{name:'Skip',exact:true}).click();
  await page.waitForFunction(()=>window.QMGraphics?.active===true);
  assert.equal(await page.evaluate(()=>window.QMGraphics.stats.failed),false);
  await page.locator('button').filter({hasText:'Send'}).first().click();
  await page.waitForFunction(()=>window.QMGraphics?.active===true);
  assert.equal(await page.evaluate(()=>window.QMGraphics.mode),'balanced');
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
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'v1-dispatch.png'});
  console.log('Passed: new job, GPU rendering, quality cycling, classic fallback, map, reload/save.');
} finally { if(browser)await browser.close();http.close(); }
