import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogRefresh,currentCatalogCard} from '../src/lib/materials/catalog-refresh.ts';
test('catalog refresh observes republication and removal without reloading unchanged artwork',async()=>{
 let version=1,time=0,removed=false;const calls=[];
 const loader=createCatalogRefresh(async(path,init)=>{
  assert.equal(init.cache,'no-store');calls.push(path);
  const revision=removed?'removed':String(version);
  return Response.json(path.includes('?')?{revision}:{mode:'published',revision,templates:removed?[]:[{id:'cat',version}]});
 },()=>time);
 const first=await loader.refresh();assert.equal(first.templates[0].version,1);
 const [a,b]=await Promise.all([loader.refresh(),loader.refresh()]);
 assert.equal(a,first);assert.equal(b,first);assert.equal(calls.length,2);
 version=2;const second=await loader.refresh();assert.equal(currentCatalogCard(second,first.templates[0]).version,2);
 assert.deepEqual(calls.slice(-2),['/api/workspace/catalog?revision=1','/api/workspace/catalog']);
 time=46*60*1000;await loader.refresh();assert.equal(calls.at(-1),'/api/workspace/catalog');
 removed=true;assert.equal(currentCatalogCard(await loader.refresh(),first.templates[0]),undefined);
});
test('failed refresh does not replace the last valid catalog and can retry',async()=>{
 let failure=false;const loader=createCatalogRefresh(async(path)=>failure?new Response('',{status:503}):Response.json(path.includes('?')?{revision:'1'}:{mode:'published',revision:'1',templates:[]}));
 const first=await loader.refresh();failure=true;await assert.rejects(loader.refresh());failure=false;assert.equal(await loader.refresh(),first);
});
