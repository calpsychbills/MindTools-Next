// Comprehensive preview smoke tests. Fictional information only.
const { chromium, webkit } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = process.cwd();
const types = {'.html':'text/html','.js':'application/javascript','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.png':'image/png','.txt':'text/plain'};
const server = http.createServer((req,res)=>{
  const p = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith('/preview/')) return res.writeHead(404).end();
  const file=path.resolve(root,p.slice(9)||'index.html');
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const report={passes:[],failures:[],accessibility:[],layout:[]};
const record=(name,fn)=>Promise.resolve().then(fn).then(()=>{report.passes.push(name);console.log('PASS: '+name)},e=>{const message=String(e.message||e);report.failures.push({name,message});console.error('FAIL: '+name+' — '+message)});
const waitView=async(page,sel)=>page.locator(sel).waitFor({state:'visible',timeout:5000});
async function enter(page,url){
  await page.goto(url);
  const welcome=page.locator('#onbGo');
  if(await welcome.isVisible()) await welcome.click();
  await waitView(page,'#groups .gcard:first-child');
}
async function scan(page,label){
  const dimensions=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth}));
  if(dimensions.document>dimensions.viewport+2) report.layout.push({label,...dimensions});
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
  report.accessibility.push({label,violations:result.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,5).map(n=>n.target)}))});
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/preview/';
 try{
  for(const [engine,driver] of [['chromium',chromium],['webkit',webkit]]){
   const browser=await driver.launch({headless:true});
   try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',colorScheme:'light'});
    const page=await ctx.newPage();
    page.setDefaultTimeout(5000);
    let errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await enter(page,url);
    const tools=await page.locator('#allList a[href^="#tool-"]').evaluateAll(links=>links.map(a=>({id:a.getAttribute('href').slice(6),title:a.textContent.trim()})));
    assert.equal(tools.length,40,'expected all forty tools in the index');
    for(const tool of tools){
     await record(engine+' worksheet '+tool.id,async()=>{
      errors=[];
      await page.goto(url+'#tool-'+tool.id);
      await waitView(page,'#wsTitle');
      await page.waitForFunction(title=>document.querySelector('#wsTitle').textContent===title,tool.title);
      assert.equal(await page.locator('#wsTitle').textContent(),tool.title);
      let count=Number(await page.locator('#nextProgress').getAttribute('aria-valuemax'));
      assert(count>0&&count<60,'valid step count');
      for(let step=1;step<=count;step++){
       assert.equal(Number(await page.locator('#nextProgress').getAttribute('aria-valuenow')),step,'step '+step);
       assert((await page.locator('#stage').innerText()).trim().length>0,'nonempty step '+step);
       assert.deepEqual(errors,[],'script errors at step '+step);
       // Ordinary optional questions only. Do not start timers, make medical
       // choices or activate destructive/clinical actions in a smoke test.
       const range=page.locator('#stage input[type=range][data-k]').first();
       if(await range.count()&&await range.isVisible()) await range.fill('5');
       await page.locator('#next').click();
       if(step<count) await page.waitForFunction(n=>Number(document.querySelector('#nextProgress').getAttribute('aria-valuenow'))===n,step+1);
      }
      await waitView(page,'#v-plan');
      assert.deepEqual(errors,[]);
     });
     await record(engine+' handout '+tool.id,async()=>{
      errors=[];
      await page.goto(url+'#handout-'+tool.id);
      await waitView(page,'#paper .ht');
      await page.waitForFunction(title=>document.querySelector('#paper .ht')?.textContent===title,tool.title);
      assert.equal(await page.locator('#paper .ht').textContent(),tool.title);
      assert.equal(await page.locator('#paper .hs').count(),4);
      assert.deepEqual(errors,[]);
     });
    }
    await record(engine+' dark mode and larger text',async()=>{
     errors=[];
     await page.goto(url+'#explore');
     await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
     assert.equal(await page.evaluate(()=>matchMedia('(prefers-color-scheme: dark)').matches),true);
     await page.locator('#tsz').click();await page.locator('#tsz').click();
     assert.match(await page.locator('#tsz').getAttribute('aria-label'),/130 percent/);
     await scan(page,engine+' dark largest text');
     await page.locator('#tsz').click();
     await page.emulateMedia({colorScheme:'light'});
     assert.deepEqual(errors,[]);
    });
    await record(engine+' keyboard skip link',async()=>{
     await page.goto(url+'#explore');
     await page.locator('.next-skip').focus();
     await page.keyboard.press('Enter');
     assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content');
    });
    for(const route of ['welcome','explore','journeys','journey-pain','plan','calendar','tool-breath','help-now']){
     await record(engine+' accessibility scan '+route,async()=>{
      await page.goto(url+'#'+route);
      await scan(page,engine+' '+route);
     });
    }
    await record(engine+' keyboard diagram access',async()=>{
     await page.goto(url+'#tool-breath');
     const diagram=page.locator('#stage .fig.dg').first();
     await diagram.waitFor({state:'visible'});
     await diagram.focus();
     assert.equal(await diagram.evaluate(el=>document.activeElement===el),true);
     if(await diagram.evaluate(el=>el.scrollWidth>el.clientWidth+1)){
      await diagram.evaluate(el=>el.scrollLeft=0);
      await page.keyboard.press('ArrowRight');
      assert(await diagram.evaluate(el=>el.scrollLeft>0),'keyboard scrolls the diagram');
     }
     const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'rule',values:['scrollable-region-focusable']}}));
     assert.equal(result.violations.length,0,'scrollable regions must be keyboard accessible');
     await page.goto(url+'#handout-breath');
     await page.locator('#paper .hfig').focus();
     assert.equal(await page.locator('#paper .hfig').evaluate(el=>document.activeElement===el),true);
    });
    await record(engine+' offline recovery',async()=>{
     await page.goto(url+'#plan');
     await page.locator('#why').fill('Fictional offline test');
     await page.evaluate(async()=>{await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;});
     await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
     await ctx.setOffline(true);
     try{
      await page.reload({waitUntil:'domcontentloaded'});
      await waitView(page,'#why');
      assert.equal(await page.locator('#why').inputValue(),'Fictional offline test');
      await page.goto(url+'#tool-breath');await waitView(page,'#wsTitle');
      assert.match(await page.locator('#wsTitle').textContent(),/Square Breathing/i);
     }finally{await ctx.setOffline(false)}
    });
    await record(engine+' narrow-phone responsive layout',async()=>{
     await page.setViewportSize({width:320,height:700});
     await page.emulateMedia({colorScheme:'light'});
     for(const route of ['welcome','explore','journeys','journey-pain','journey-steadiness','journey-mood','journey-rest','journey-kindness','journey-habits','plan','calendar','help-now',...tools.map(t=>'tool-'+t.id),...tools.map(t=>'handout-'+t.id)]){
      await page.goto(url+'#'+route);
      await page.waitForFunction(()=>!!document.querySelector('.view.on'));
      const result=await page.evaluate(()=>{
       const w=document.documentElement.clientWidth,active=document.querySelector('.view.on');
       const overflow=[...active.querySelectorAll('h1,h2,h3,.stage,.panel,.paper,.fig.dg,.hfig,.gcard,.tool,.next-ws-nav,.row,.btn,.chip')].filter(el=>{
        if(!el.getClientRects().length)return false;
        if(el.closest('.fig.dg,.hfig')&& !el.matches('.fig.dg,.hfig'))return false;
        const r=el.getBoundingClientRect();return r.right>w+2||r.left< -2;
       }).slice(0,8).map(el=>({element:el.tagName+'.'+el.className, text:el.textContent.trim().slice(0,55)}));
       return {viewport:w,document:document.documentElement.scrollWidth,overflow};
      });
      if(result.document>result.viewport+2||result.overflow.length)report.layout.push({label:engine+' 320px '+route,...result});
     }
     await page.goto(url+'#tool-breath');
     const figure=page.locator('#stage .next-fit-diagram').first();
     if(await figure.count()){
      const toggle=page.locator('#stage .next-diagram-size').first();
      assert(await toggle.isVisible());
      assert(await figure.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'diagram fits by default');
      await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');
     }
     await page.setViewportSize({width:390,height:844});
    });
    await record(engine+' guided journey navigation and progress',async()=>{
     await page.goto(url+'#journeys');
     await page.locator('#journeyList .next-path-card').first().waitFor({state:'visible'});
     assert.equal(await page.locator('#journeyList .next-path-card').count(),6);
     await page.locator('#journeyList a[href="#journey-pain"]').click();
     await waitView(page,'#journeyTitle');
     assert.equal(await page.locator('.next-path-steps li').count(),7);
     await page.locator('#journeySave').click();
     await page.locator('[data-journey-mark="gate"]').check();
     assert.equal(await page.locator('.next-path-progress progress').getAttribute('value'),'1');
     await page.locator('[data-journey-open="gate"]').click();
     await waitView(page,'#wsTitle');
     await page.locator('#journeyReturnLink').click();
     await waitView(page,'#journeyTitle');
     assert(await page.locator('[data-journey-mark="gate"]').isChecked());
     await page.locator('[data-journey-schedule="pacing"]').click();
     await waitView(page,'#cfT');
     assert.equal(await page.locator('#cfT').inputValue(),'pacing');
     await page.locator('#cfCancel').click();
     await page.goto(url+'#plan');
     await page.locator('#myJourneys a[href="#journey-pain"]').waitFor({state:'visible'});
     await page.reload();
     await page.locator('#myJourneys a[href="#journey-pain"]').click();
     await waitView(page,'#journeyTitle');
     assert(await page.locator('[data-journey-mark="gate"]').isChecked());
     await page.locator('[data-journey-mark="gate"]').uncheck();
     page.once('dialog',d=>d.accept());
     await page.locator('#journeySave').click();
     assert.equal(await page.locator('#journeySave').getAttribute('aria-pressed'),'false');
    });
    await record(engine+' thought record interactions',async()=>{
     await page.goto(url+'#tool-think');await waitView(page,'#wsTitle');
     await page.locator('#next').click();
     await page.locator('.next-trap-choice input').first().check();
     await page.locator('.next-trap-item summary').first().click();
     assert(await page.locator('.next-trap-item details').first().getAttribute('open')!==null);
     await page.locator('#next').click();
     await page.locator('#r-thought').fill('I should rest');
     await page.locator('#next').click();
     await page.locator('#th').fill('I should rest');
     await page.locator('#tryCould').click();
     assert.equal(await page.locator('#ou').textContent(),'I could rest');
     assert.equal(await page.locator('#th').inputValue(),'I should rest');
     await page.locator('#thoughtFor').fill('Fictional evidence');
     await page.locator('#thoughtAgainst').fill('Fictional alternative');
     await page.locator('.next-thought-block summary').click();
     await page.locator('[data-example-perspective="other"]').click();
     assert.match(await page.locator('#exampleThought').textContent(),/Anxiety may still be present/);
     await page.goto(url+'#tool-chain');await waitView(page,'#wsTitle');
     await page.locator('#quickPractice').click();
     assert.equal(await page.locator('.next-chain-link').count(),5);
     await page.locator('.next-chain-link input').first().fill('Fictional vulnerability');
     await page.locator('[data-cl="v"]').click();
     await page.locator('.next-chain-link.chosen').waitFor({state:'visible'});
     await page.goto(url+'#tool-painthoughts');await waitView(page,'#wsTitle');
     await page.locator('#quickPractice').click();
     await page.locator('[data-pt]').first().click();
     assert.match(await page.locator('#ptr').textContent(),/Coping thought/);
     await page.goto(url+'#tool-emotion');await waitView(page,'#wsTitle');
     await page.locator('#quickPractice').click();
     await page.locator('#rw').click();await page.locator('#rwStop').click();
     assert.match(await page.locator('#rwt').textContent(),/Practice stopped/);
    });
    await record(engine+' handout formats and privacy',async()=>{
     await page.goto(url+'#handout-think');await waitView(page,'#paper .ht');
     await page.locator('#handoutFormat').selectOption('learn');
     assert.equal(await page.locator('#paper .hs:visible').count(),2);
     assert.equal(await page.locator('#paper .next-h-practice:visible').count(),0);
     await page.locator('#handoutFormat').selectOption('practice');
     assert.equal(await page.locator('#paper .hs:visible').count(),2);
     assert.match(await page.locator('#paper .plan').innerText(),/Fictional evidence/);
     await page.locator('#handoutFormat').selectOption('card');
     await waitView(page,'#paper .next-h-card');
     assert.equal(await page.locator('#paper .hs:visible').count(),0);
     assert(!((await page.locator('#paper').innerText()).includes('Fictional evidence')));
     await page.emulateMedia({media:'print'});
     assert(!(await page.locator('#handoutFormat').isVisible()));
     assert(await page.locator('#paper .next-h-card').isVisible());
     if(engine==='chromium'){const pdf=await page.pdf({format:'Letter'});assert(pdf.length>1000)}
     await page.emulateMedia({media:'screen'});
     await page.locator('#handoutFormat').selectOption('full');
     assert.equal(await page.locator('#paper .hs:visible').count(),4);
    });
    await ctx.close();
    await record(engine+' backup restore and deletion',async()=>{
     const isolated=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
     try{
      const p=await isolated.newPage();p.setDefaultTimeout(5000);
      await enter(p,url);
      await p.goto(url+'#plan');await p.locator('#why').fill('Fictional backup goal');
      const filePromise=p.waitForEvent('download');
      await p.locator('#bkFile').click();
      const download=await filePromise;
      const file=await download.path();const backup=fs.readFileSync(file,'utf8');
      assert.equal(JSON.parse(backup).data.why,'Fictional backup goal');
      await p.locator('#why').fill('Fictional changed goal');
      await p.locator('#v-plan details summary').click();
      await p.locator('#bkIn').fill('{"invalid":true}');
      await p.locator('#bkRestore').click();
      assert.equal(await p.locator('#why').inputValue(),'Fictional changed goal');
      await p.locator('#bkIn').fill(backup);
      p.once('dialog',d=>d.dismiss());
      await p.locator('#bkRestore').click();
      assert.equal(await p.locator('#why').inputValue(),'Fictional changed goal');
      p.once('dialog',d=>d.accept());
      await p.locator('#bkRestore').click();
      assert.equal(await p.locator('#why').inputValue(),'Fictional backup goal');
      await p.reload();await waitView(p,'#why');
      assert.equal(await p.locator('#why').inputValue(),'Fictional backup goal');
      await p.locator('#wipe').click();await p.locator('#wipe').click();
      assert.equal(await p.locator('#why').inputValue(),'');
      assert.equal(await p.evaluate(()=>localStorage.getItem('mindtools-next.v1')),null);
      await p.reload();
      // Erasing the preview may show onboarding again, but must not restore the deleted goal.
      if(await p.locator('#onbGo').isVisible())await p.locator('#onbGo').click();
      await p.goto(url+'#plan');await waitView(p,'#why');
      assert.equal(await p.locator('#why').inputValue(),'');
     }finally{await isolated.close()}
    });
   }finally{await browser.close()}
  }
 }finally{
  server.close();
  fs.writeFileSync('qa-report.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({passed:report.passes.length,failed:report.failures.length,accessibility:report.accessibility,layout:report.layout},null,2));
  if(report.failures.length)process.exitCode=1;
 }
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
