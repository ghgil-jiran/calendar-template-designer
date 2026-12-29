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
  if(p.includes('/rest/v1/rpc/graphic_package_print_usage_v1'))return json({contract:'graphic-package-print-usage.v1',packageId:JSON.parse(opt.body).target_package_id,verified:true,templates:[],historyTemplates:[]});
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

test('print deletion guard ignores selection provenance and independent images, protects native PDF current/history and unresolved legacy links',async()=>{
 const {withPackagePrintUsage,assertPackagePrintUnused,packagePrintReferences}=await import('../server/graphic-package-usage.js');
 const img=randomUUID(),pdf=randomUUID(),copy=randomUUID(),missing=randomUUID(),t=randomUUID(),old=randomUUID(),latest=randomUUID();
 const templates=[{id:t,name:'Print fixture',state:'published',latest_version_id:latest}];
 const versions=[{id:latest,template_id:t,capturedPackageId:img,elements:{a:[{graphicSource:{packageId:img,originalAssetId:randomUUID()}},{graphicSource:{packageId:copy,pdfSource:{schemaVersion:'graphic-pdf-source.v1',packageId:pdf,documentId:randomUUID()}}}]}},{id:old,template_id:t,masterElements:{a:[{graphicSource:{packageId:pdf,pdfSource:{documentId:randomUUID()}}},{graphicSource:{packageId:missing}}]}}];
 const drafts=[{template_id:t,capturedPackageId:copy}];
 const query=async path=>path.startsWith('template_projects')?templates:path.startsWith('template_versions')?versions:drafts;
 const result=await withPackagePrintUsage([img,pdf,copy,missing].map(id=>({id})),{query});
 assert.doesNotThrow(()=>assertPackagePrintUnused(result[0]));
 assert.equal(result[1].usage.count,1);assert.equal(result[1].usage.historyCount,1);
 assert.throws(()=>assertPackagePrintUnused(result[1]),/Print fixture/);
 assert.doesNotThrow(()=>assertPackagePrintUnused(result[2]));
 assert.throws(()=>assertPackagePrintUnused(result[3]),{code:'GRAPHIC_PACKAGE_IN_USE'});
 assert.deepEqual([...packagePrintReferences({graphicSource:{packageId:img},src:'data:image/png;base64,AAAA'})],[]);
 await assert.rejects(()=>withPackagePrintUsage([{id:pdf}],{query:async path=>path.startsWith('template_projects')?[]:versions}));
});
test('representative thumbnail reflects registered backgrounds without changing records',()=>{
 const model=globalThis.ACDLGraphicPackageModel, id=randomUUID(),p={registeredGraphicIds:[id],thumbnailDataUrl:null};
 assert.deepEqual(model.representative(p,()=>null),{thumbnail:null,label:'대표 이미지 없음'});
 assert.deepEqual(model.representative(p,()=>({thumbnailDataUrl:'data:image/webp;base64,AAAA'})),{thumbnail:'data:image/webp;base64,AAAA',label:'대표 이미지'});
 assert.equal(model.representative({pdfDocuments:[{kind:'background'}]},()=>null).label,'PDF 원본 등록됨 · 미리보기 미준비');
 assert.equal(model.representative({pdfDocuments:[{kind:'reference'}]},()=>null).label,'참고 시안 등록됨');
 assert.equal(model.representative({},()=>null).label,'등록된 배경 없음');
 assert.equal(p.thumbnailDataUrl,null);
});

test('compact server-only output maps current/history exactly and fails closed on incomplete, mismatched or failed responses',async()=>{
 const {withPackagePrintUsage,assertPackagePrintUnused}=await import('../server/graphic-package-usage.js');
 const id=randomUUID(),t={id:randomUUID(),name:'fixture',state:'published'},calls=[];
 const ok={contract:'graphic-package-print-usage.v1',packageId:id,verified:true,templates:[t],historyTemplates:[t]};
 const [blocked]=await withPackagePrintUsage([{id}],{rpc:async (path,options)=>{calls.push({path,options});return ok}});
 assert.equal(calls.length,1);assert.equal(calls[0].path,'rpc/graphic_package_print_usage_v1');assert.deepEqual(JSON.parse(calls[0].options.body),{target_package_id:id});
 assert.throws(()=>assertPackagePrintUnused(blocked),{code:'GRAPHIC_PACKAGE_IN_USE'});
 const [allowed]=await withPackagePrintUsage([{id}],{rpc:async()=>({...ok,templates:[],historyTemplates:[]})});
 assert.doesNotThrow(()=>assertPackagePrintUnused(allowed));
 for(const result of [null,[],{...ok,verified:false},{...ok,packageId:randomUUID()},{...ok,historyTemplates:null},{...ok,templates:[{id:'broken',name:'bad'}]}]){
  await assert.rejects(()=>withPackagePrintUsage([{id}],{rpc:async()=>result}));
 }
 await assert.rejects(()=>withPackagePrintUsage([{id}],{rpc:async()=>{throw Error('timeout')}}));
});
