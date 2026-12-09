// No dependencies. Run from repository root: node tests/qa.cjs
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const worker=fs.readFileSync('sw.js','utf8');
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
assert(scripts.length,'application script exists');
scripts.forEach((m,i)=>new vm.Script(m[1],{filename:'index-inline-'+i+'.js'}));
new vm.Script(worker,{filename:'sw.js'});
console.log('PASS: application and service worker JavaScript parses');
for(const id of ['main-content','storageWarning','stage','wsTitle','onb','next','prev','nextProgress','bkIn','week','agenda','mycards']){
 assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
}
assert(html.includes("const KEY='mindtools-next.v1';"));
assert(worker.includes("k.startsWith(PREFIX)"));
assert(worker.includes("cache: 'no-store'"));
assert.equal(manifest.id,'./');
console.log('PASS: essential controls, separate storage, scoped offline cache');
const a=html.indexOf('const validateBackup=txt=>{'), b=html.indexOf('const restore=txt=>',a);
assert(a>=0&&b>a,'backup validator found');
const PATHWAYS=JSON.parse(html.match(/const PATHWAYS=(\[.*\]);/)[1]);
const toolIds=new Set([...html.matchAll(/\{id:'([^']+)',title:'/g)].map(m=>m[1]));
assert.equal(PATHWAYS.length,6);
for(const p of PATHWAYS){assert.equal(new Set(p.steps.map(x=>x[0])).size,p.steps.length);assert(p.steps.every(([id])=>toolIds.has(id)));}
const validate=vm.runInNewContext(html.slice(a,b)+';validateBackup',{T:[...toolIds].map(id=>({id})),FOCUS:[['Stress']],PATHWAYS});
const good={fav:['breath'],cards:{breath:{title:'My card',items:[['What matters','Rest']]}},sched:[{id:'breath-1',ws:'breath',days:[0,6],slot:1,routine:''}],done:{},ans:{breath:{}},focus:['Stress'],why:'',hist:{breath:[{d:'2026-12-08',a:3,b:5}]}};
assert.equal(validate(JSON.stringify({data:good})).sched[0].slot,1);
assert.throws(()=>validate(JSON.stringify({...good,sched:[{...good.sched[0],days:[7]}]})));
assert.throws(()=>validate(JSON.stringify({...good,fav:['unknown']})));
assert.throws(()=>validate(JSON.stringify({...good,cards:[]})));
assert.throws(()=>validate('{"__proto__":{}}'));
assert.throws(()=>validate('bad json'));
assert.throws(()=>validate('x'.repeat(8*1024*1024+1)));
console.log('PASS: backup accepts valid fixture and rejects six malformed fixtures');
assert.equal(validate(JSON.stringify({...good,journeys:{pain:['gate']}})).journeys.pain[0],'gate');
assert.throws(()=>validate(JSON.stringify({...good,journeys:{pain:['gate','gate']}})));
assert.throws(()=>validate(JSON.stringify({...good,journeys:{pain:['breath']}})));
assert.throws(()=>validate(JSON.stringify({...good,journeys:{unknown:[]}})));
console.log('PASS: six valid pathways and validated pathway backup data');
console.log('Static checks complete; not a clinical or accessibility certification.');
