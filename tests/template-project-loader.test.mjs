import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source=await readFile(new URL('../apps/designer-studio/template-project-loader.js',import.meta.url),'utf8');
function runtime(){const window={};vm.runInNewContext(source,{window,structuredClone});return window.ACDLTemplateProjectLoader}
function project(pageCount=28){const pages=Array.from({length:pageCount},(_,index)=>({id:`page-${index+1}`}));return {productType:{category:'desk'},template:{aiDesignDraft:{status:'sample-applied'},pageComposition:{pageCount},resources:{aiDesignAssets:[{id:'bg',src:'acdl-asset://asset'}]}},book:{pageInstances:pages,elementsByPage:Object.fromEntries(pages.map(page=>[page.id,[]]))}}}

test('saved template preparation hydrates, migrates, validates and preserves all pages',async()=>{
 const calls=[],api=runtime(),prepared=await api.prepare(project(),{hydrate:async value=>{calls.push('hydrate');value.template.resources.aiDesignAssets[0].src='https://signed.example/bg.webp';return value},migrate:value=>{calls.push('migrate');return {project:value}},assertIntegrity:()=>calls.push('integrity')});
 assert.equal(prepared.book.pageInstances.length,28);assert.deepEqual(calls,['migrate','hydrate','integrity']);assert.equal(prepared.template.resources.aiDesignAssets[0].src,'https://signed.example/bg.webp');
});

test('saved template preparation rejects an empty page collection before editor entry',async()=>{
 const broken=project();broken.book.pageInstances=[];
 await assert.rejects(()=>runtime().prepare(broken),error=>error.code==='TEMPLATE_PROJECT_INVALID'&&/페이지/.test(error.message));
});

test('saved templates open their actual page collection when an old declaration is stale',async()=>{
 const broken=project();broken.book.pageInstances.pop();
 const prepared=await runtime().prepare(broken);assert.equal(prepared.book.pageInstances.length,27);assert.equal(prepared.template.pageRecovery.status,'opened-with-actual-pages');
});

test('saved pages recover a missing element collection instead of losing editor entry',async()=>{const broken=project();delete broken.book.elementsByPage;const prepared=await runtime().prepare(broken);assert.equal(Object.keys(prepared.book.elementsByPage).length,28)});

test('complete pages still open when private image recovery temporarily fails',async()=>{
 const prepared=await runtime().prepare(project(),{hydrate:async()=>{throw Object.assign(new Error('signed url failed'),{code:'SIGNED_URL_FAILED'})},assertIntegrity:()=>{throw Object.assign(new Error('image missing'),{code:'AI_DESIGN_INCOMPLETE'})},allowAssetFallback:true});
 assert.equal(prepared.book.pageInstances.length,28);
 assert.equal(prepared.template.assetRecovery.status,'pending');
 assert.equal(prepared.template.assetRecovery.code,'AI_DESIGN_INCOMPLETE');
});

test('owned project is prepared in place; borrowed source stays isolated',async()=>{
 const api=runtime(),source=project(),events=[];
 const prepared=await api.prepare(source,{hydrate:async(value,options)=>{assert.equal(options.owned,true);value.template.test=true;return value},onProgress:e=>events.push(e)});
 assert.notEqual(prepared,source);assert.equal(source.template.test,undefined);
 assert.equal(await api.prepare(source,{owned:true,hydrate:async(value,options)=>{assert.equal(options.owned,true);return value}}),source);
 assert.deepEqual(events.map(e=>[e.phase,e.completed]),[['document',0],['document',1],['validate',0],['validate',1]]);
});
test('file progress is monotonic, shows actual data volume, and reserves completion for success',()=>{
 const track=runtime().createProgressTracker('file');
 const states=[track({phase:'file-read',completed:0,total:252*1048576}),track({phase:'file-read',completed:126*1048576,total:252*1048576}),track({phase:'file-read',completed:252*1048576,total:252*1048576}),track({phase:'originals',completed:21,total:21}),track({phase:'asset-resolve',completed:90,total:106}),track({phase:'validate',completed:1,total:1}),track({phase:'render',completed:1,total:1}),track({phase:'document',completed:0,total:1})];
 assert.match(states[1].message,/126\.0 \/ 252\.0 MB/);assert.equal(states.at(-1).percent,99);
 assert.ok(states.every((state,i)=>i===0||state.percent>=states[i-1].percent));
});
