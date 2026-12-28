import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {packageUsageFilter,withPackageUsage,assertPackageUnused,buildPackageUsage} from '../server/graphic-package-usage.js';
import {createGraphicPackage,duplicateGraphicPackage,updateGraphicPackage,deleteGraphicPackage,listGraphicCatalog,getGraphic} from '../server/graphic-library.js';

test('targeted candidate reads preserve exact current, historical and draft guards; error fails closed',async()=>{
 const id=randomUUID(),unused=randomUUID(),t=randomUUID(),latest=randomUUID(),old=randomUUID();
 const templates=[{id:t,name:'fixture',state:'published',latest_version_id:latest}];
 const versions=[{id:latest,template_id:t,masterElements:[{x:{graphicPackage:{id}}}]},{id:old,template_id:t,elements:{a:[{pdfSource:{packageId:id}}]}}];
 const drafts=[{template_id:t,capturedPackageId:id}], calls=[];
 const query=async path=>{calls.push(path);if(path.startsWith('template_projects'))return templates;return path.includes(id)?(path.startsWith('template_versions')?versions:drafts):[];};
 const expected=buildPackageUsage([{id},{id:unused}],templates,versions,drafts);
 const actual=await withPackageUsage([{id},{id:unused}],{query});
 for(let i=0;i<actual.length;i++)assert.deepEqual(actual[i].usage,{...expected[i].usage,historyVerified:true});
 assert.equal(calls.length,3);assert.match(calls[0],/masterElements\.like\.\*/);assert.match(calls[1],/elementsByPage\.like\.\*/);
 assert.throws(()=>assertPackageUnused(actual[0]),{code:'GRAPHIC_PACKAGE_IN_USE'});assert.doesNotThrow(()=>assertPackageUnused(actual[1]));
 assert.throws(()=>packageUsageFilter(['not-an-id']));await assert.rejects(()=>withPackageUsage([{id}],{query:async()=>{throw Error('network')}}));
 const current=await withPackageUsage([{id}],{query,includeHistory:false});assert.equal(current[0].usage.historyCount,0);assert.throws(()=>assertPackageUnused(current[0]),{code:'GRAPHIC_PACKAGE_USAGE_UNKNOWN'});
});
test('catalog conditional refresh, update, duplication, deletion preserve unrelated records and index',async()=>{
 const fetch=globalThis.fetch,objects=new Map();process.env.SUPABASE_URL='https://test.supabase.co';process.env.SUPABASE_SERVICE_ROLE_KEY='test-only';
 let seq=0,gets=0,deleted=[];
 const json=(v,status=200)=>new Response(JSON.stringify(v),{status});
 globalThis.fetch=async(url,opt={})=>{const p=new URL(url).pathname,method=opt.method||'GET';
  if(p.includes('/rest/v1/'))return json([]);
  if(p.includes('/bucket/'))return json({id:'common-graphics'});
  if(p.includes('/object/list/')){let {limit,offset}=JSON.parse(opt.body);return json([...objects].filter(([k])=>k.startsWith('graphics-library/')).sort(([a],[b])=>a.localeCompare(b)).slice(offset,offset+limit).map(([k,v])=>({name:k.split('/').at(-1),updated_at:v.rev,metadata:{size:v.body.length}})));}
  const k=p.split('/object/common-graphics/')[1];
  if(method==='DELETE'){deleted=JSON.parse(opt.body).prefixes;for(const key of deleted)objects.delete(key);return json([]);}
  if(method==='POST'){objects.set(k,{body:opt.body,rev:String(++seq)});return json({});}
  gets++;return objects.has(k)?new Response(objects.get(k).body):json({},404);
 };
 try{
  const existing=await createGraphicPackage({name:'Existing',mode:'pdf'}),p=await createGraphicPackage({name:'QA',mode:'pdf'}),first=await listGraphicCatalog();
  const n=gets;assert.deepEqual(await listGraphicCatalog({knownRevision:first.revision}),{unchanged:true,revision:first.revision});assert.equal(gets,n);
  const edited=await updateGraphicPackage({id:p.id,expectedRevision:p.revision,name:'Updated'});
  const copy=await duplicateGraphicPackage({id:p.id,expectedRevision:edited.revision,name:'Copy'});
  const next=await listGraphicCatalog({knownRevision:first.revision});assert.equal(next.packages.length,3);assert.equal(next.packages.find(x=>x.id===p.id).name,'Updated');
  await deleteGraphicPackage({id:copy.id,expectedRevision:copy.revision});
  assert.deepEqual(deleted,['graphics-library/'+copy.id+'.json']);assert.ok(objects.has('graphics-catalog/index-v1.json'));assert.deepEqual(await getGraphic(existing.id),existing);
  const after=await listGraphicCatalog({knownRevision:next.revision});assert.equal(after.packages.length,2);assert.ok(!after.packages.some(x=>x.id===copy.id));
 }finally{globalThis.fetch=fetch;delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SERVICE_ROLE_KEY;}
});
