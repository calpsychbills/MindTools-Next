// Run with Playwright installed. No real patient data.
const {chromium}=require('playwright');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.cwd();
const types={'.html':'text/html','.js':'application/javascript','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.png':'image/png','.txt':'text/plain'};
const server=http.createServer((req,res)=>{
 let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(!p.startsWith('/preview/')){res.writeHead(404).end();return}
 let file=path.resolve(root,p.slice(9)||'index.html');
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 try{
 const url='http://127.0.0.1:'+server.address().port+'/preview/';
 for(const size of [{width:390,height:844},{width:1280,height:800}]){
  const ctx=await browser.newContext({viewport:size});const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);
  await page.locator('#onbGo').click();
  await page.locator('#groups .gcard').first().waitFor({state:'visible'});
  assert.equal(await page.locator('#groups .gcard').count(),8);
  await page.goto(url+'#welcome');
  await page.locator('#welcomeTitle').waitFor({state:'visible'});
  assert.match(await page.locator('#welcomeGreeting').innerText(),/Welcome back/);
  await page.locator('.next-landing-actions a[href="#plan"]').click();
  await page.locator('#why').waitFor({state:'visible'});
  await page.locator('.next-home-link').click();
  await page.locator('#welcomeTitle').waitFor({state:'visible'});
  await page.locator('.next-landing-actions a[href="#explore"]').click();
  await page.locator('#groups .gcard').first().waitFor({state:'visible'});

  await page.goto(url+'#tool-breath');await page.locator('#wsTitle').waitFor({state:'visible'});
  assert.match(await page.locator('#wsTitle').innerText(),/Square Breathing/i);
  await page.locator('#next').click();
  await page.locator('#stage input[type=range]').first().fill('6');
  await page.locator('#next').click();
  await page.locator('#sqGo').waitFor({state:'visible'});
  const previousStage=await page.locator('#stage').elementHandle();
  await page.locator('#sqGo').click();
  await page.locator('#next').click();
  assert.equal(await previousStage.evaluate(el=>el.isConnected),false,'leaving the timed exercise must disconnect the old stage');
  await page.locator('#stage input[type=range]').first().fill('5');
  await page.locator('#nextReflect').fill('Fictional test reflection');
  await page.goto(url+'#plan');await page.locator('#why').fill('Fictional goal');
  await page.reload();await page.locator('#why').waitFor({state:'visible'});assert.equal(await page.locator('#why').inputValue(),'Fictional goal');
  await page.goto(url+'#calendar');await page.locator('#calAdd').click();await page.locator('#cfT').selectOption('breath');await page.locator('#cfSave').click();
  assert.match(await page.locator('#schedList').innerText(),/Square Breathing/i);
  await page.goto(url+'#invalid-route');await page.locator('#groups .gcard').first().waitFor({state:'visible'});
  assert.deepEqual(errors,[]);
  console.log('PASS: patient journey '+size.width+'px');
  await ctx.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
