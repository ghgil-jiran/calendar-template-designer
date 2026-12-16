import test from 'node:test';import assert from 'node:assert/strict';
import {createPublishedReader} from '../src/server/published-reader.ts';
import {prepareSnapshot,hydrateSnapshot,backupFile,restoreBackup} from '../src/lib/projects/store.ts';
const id='11111111-1111-4111-8111-111111111111',versionId='22222222-2222-4222-8222-222222222222',assetId='33333333-3333-4333-8333-333333333333';
const project=()=>({format:'acdl-project',settings:{year:2027,startMonth:3},productType:{pageSize:{width:260,height:180}},template:{masters:{cover:{},calendar:{}},masterElements:{},resources:{},thumbnail:{dataUrl:'acdl-asset://'+assetId},userEditing:{preset:'individual'},publishing:{dataRequirements:[{path:'school.name',input:'text',stage:'project-create-required'}]}},book:{school:{name:'샘플'},events:[],pageInstances:[{id:'cover',role:'cover-front',number:1,masterId:'cover'}],elementsByPage:{cover:[{id:'name',type:'text',binding:'school.name',content:'샘플'},{id:'image',type:'image',src:'acdl-asset://'+assetId,permissions:{replaceImage:false}}]}}});
function fixture({missing=false,path='/object/sign/template-assets/source/image.png?token=fixture',stale=false,wrongOwner=false,savedVersion=null,sampleImage=null}={}){const calls=[],fetcher=async(input,init)=>{const u=new URL(input);calls.push({url:u,method:init?.method||'GET'});assert.equal(init.headers.apikey,'fixture-key');if(u.pathname.endsWith('/template_paper_links'))return Response.json([]);if(u.pathname.includes('/rest/v1/template_projects'))return Response.json([{id,name:'실제 원본 검사',state:'published',latest_version_id:versionId}]);if(u.pathname.includes('/rest/v1/template_versions'))return Response.json(stale&&u.searchParams.has('version_number')?[]:[{id:versionId,template_id:wrongOwner?assetId:id,version_number:3,project_data:(()=>{const p=project();if(sampleImage)p.book.elementsByPage.cover.push({id:"sample",type:"image",src:sampleImage});if(savedVersion!==null)p.template.savedPagePreviews={schemaVersion:"saved-page-previews.v1",editorVersion:savedVersion,pages:[{pageId:"cover",dataUrl:"acdl-asset://"+assetId}]};return p;})()}]);if(u.pathname.includes('/rest/v1/template_assets'))return Response.json(missing?[]:[{id:assetId,storage_bucket:'template-assets',storage_path:'source/image.png'}]);if(u.pathname.includes('/storage/v1/object/sign/'))return Response.json({signedURL:path});throw Error('unexpected URL '+u);};return {calls,reader:createPublishedReader({url:'https://fixture.supabase.invalid',key:'fixture-key',fetcher})};}
test('published catalog and source use the same template/version and resolve relative storage image paths',async()=>{const {reader,calls}=fixture(),catalog=await reader.publishedCatalog(),source=await reader.publishedSource(id,3);assert.equal(catalog.templates.length,1);assert.equal(catalog.templates[0].version,3);assert.equal(catalog.templates[0].coverUrl,null);assert.equal(source.project.book.elementsByPage.cover[1].src,'https://fixture.supabase.invalid/storage/v1/object/sign/template-assets/source/image.png?token=fixture');assert.equal(catalog.revision,await reader.publishedCatalogRevision());assert.equal(source.project.book.school.name,'샘플');assert.ok(calls.filter(c=>c.url.pathname.includes('/rest/v1/template_projects')||c.url.pathname.includes('/rest/v1/template_versions')).every(c=>c.url.searchParams.get('state')==='eq.published'));assert.ok(calls.every(c=>c.method==='GET'||c.url.pathname.includes('/object/sign/')));assert.ok(!JSON.stringify(catalog).includes('fixture-key'));});
test('missing assets, changed versions and foreign signed-image hosts fail instead of showing a reference template',async()=>{await assert.rejects(()=>fixture({missing:true}).reader.publishedSource(id,3),/누락/);await assert.rejects(()=>fixture({stale:true}).reader.publishedSource(id,3),/버전/);await assert.rejects(()=>fixture({path:'https://other.invalid/storage/v1/object/sign/template-assets/image.png'}).reader.publishedSource(id,3),/주소/);assert.equal((await fixture({wrongOwner:true}).reader.publishedCatalog()).templates.length,0);});
test('full storage-v1 path is preserved and invalid identities do not make requests',async()=>{const {reader,calls}=fixture({path:'/storage/v1/object/sign/template-assets/a.png?token=test'});assert.ok((await reader.publishedSource(id,3)).project.book.elementsByPage.cover[1].src.includes('/storage/v1/object/sign/template-assets/a.png'));const n=calls.length;await assert.rejects(()=>reader.publishedSource('../draft',3),/식별자/);assert.equal(calls.length,n);});
test('published source flows through material binding, durable image snapshot and backup/reopen without a live source',async()=>{const {reader}=fixture(),template=(await reader.publishedCatalog()).templates[0],source=(await reader.publishedSource(id,3)).project,original=globalThis.fetch;try{globalThis.fetch=async()=>new Response(Uint8Array.from([1,2,3]),{headers:{'Content-Type':'image/png'}});const s=await prepareSnapshot({name:'게시 연결 검사',template,source,school:{values:{name:'우리학교'},hidden:[]},events:[{id:'event',title:'입학식',startDate:'2027-03-02',endDate:'2027-03-02'}],photos:[],assignments:{},step:'input-review'});assert.equal(s.record.appliedProject.book.school.name,'우리학교');assert.equal(s.record.source.book.school.name,'샘플');assert.equal(s.files.length,1);globalThis.fetch=async()=>{throw Error('offline')};const r=hydrateSnapshot(await restoreBackup(new File([await backupFile(s)],'test.calendar-backup')));try{assert.equal(r.appliedProject.book.school.name,'우리학교');assert.equal(r.appliedProject.book.events[0].title,'입학식');assert.ok(r.appliedProject.book.elementsByPage.cover[1].src.startsWith('blob:'));}finally{r.urls.forEach(URL.revokeObjectURL)}}finally{globalThis.fetch=original}});

test('pasted URL and server-key whitespace is normalized before a request',async()=>{let called=false;const r=createPublishedReader({url:'  https://fixture.supabase.invalid/\n',key:' fixture-key\n',fetcher:async(u,init)=>{called=true;assert.equal(new URL(u).origin,'https://fixture.supabase.invalid');assert.equal(init.headers.apikey,'fixture-key');return Response.json([])}});assert.equal((await r.publishedCatalog()).templates.length,0);assert.equal(called,true);});

test('catalog uses stored previews from the exact linked package and page identity',async()=>{
 const p=project(),templateId='published-fixture',version='1.0.2',sha='a'.repeat(64);
 p.template.publishing.lastReviewPackage={templateId,version,sha256:sha};
 p.template.thumbnail.packagePreview={templateId,version};
 const manifest={templateId,version,sourceEditorRevision:3,pagePreviews:{pages:[{index:0,pageId:'cover',assetId:'preview',sha256:sha}]},assets:[{id:'preview',sha256:sha,storagePath:`${templateId}/${version}/assets/cover.png`}]};
 let wrong=false;const fetcher=async(input)=>{const u=new URL(input);if(u.pathname.endsWith('/template_paper_links'))return Response.json([]);if(u.pathname.includes('/template_projects'))return Response.json([{id,name:'저장 이미지',latest_version_id:versionId}]);if(u.pathname.includes('/template_versions'))return Response.json([{id:versionId,template_id:id,version_number:3,project_data:p}]);if(u.pathname.includes('/template_packages'))return Response.json([{template_id:templateId,version,package_sha256:wrong?'wrong':sha,manifest}]);if(u.pathname.includes('/object/sign/template-packages/'))return Response.json({signedURL:`/object/sign/template-packages/${templateId}/${version}/assets/cover.png?token=fixture`});if(u.pathname.includes('/template_assets'))return Response.json([{id:assetId,storage_bucket:'template-assets',storage_path:'source/image.png'}]);if(u.pathname.includes('/object/sign/template-assets/'))return Response.json({signedURL:'/object/sign/template-assets/source/image.png'});throw Error(u);};
 const reader=createPublishedReader({url:'https://fixture.supabase.invalid',key:'fixture-key',fetcher});
 const item=(await reader.publishedCatalog()).templates[0];assert.equal(item.coverUrl,item.pages[0].imageUrl);assert.match(item.coverUrl,/template-packages\/published-fixture\/1.0.2/);
 manifest.sourceEditorRevision=2;assert.equal((await reader.publishedCatalog()).templates[0].pages[0].imageUrl,null);manifest.sourceEditorRevision=3;wrong=true;assert.equal((await reader.publishedCatalog()).templates[0].pages[0].imageUrl,null);
});

test('all published templates remain visible across catalog pages and unpublishing blocks list and source',async()=>{
 const identity=n=>`${String(n).padStart(8,'0')}-1111-4111-8111-111111111111`;
 const templates=Array.from({length:104},(_,i)=>({id:identity(i+1),name:`학교 달력 ${i+1}`,state:i<101?'published':['draft','ready','archived'][i-101],latest_version_id:identity(i+1001)}));
 const versions=templates.map(t=>{const p=project();p.template.thumbnail=null;p.book.elementsByPage.cover=[];return {id:t.latest_version_id,template_id:t.id,state:t.state,version_number:1,project_data:p};});
 const calls=[];
 const reader=createPublishedReader({url:'https://fixture.supabase.invalid',key:'test',fetcher:async input=>{
  const u=new URL(input),q=u.searchParams;calls.push(u);
  if(u.pathname.endsWith('/template_paper_links'))return Response.json([]);if(u.pathname.endsWith('/template_projects')){
   const found=templates.filter(t=>q.get('state')==='eq.'+t.state&&(!q.has('id')||q.get('id')==='eq.'+t.id));
   const offset=Number(q.get('offset')||0),limit=Number(q.get('limit')||1000);return Response.json(found.slice(offset,offset+limit));
  }
  if(u.pathname.endsWith('/template_versions'))return Response.json(versions.filter(v=>q.get('state')==='eq.'+v.state&&(q.get('id')?.startsWith('in.(')?q.get('id').slice(4,-1).split(',').includes(v.id):q.get('id')==='eq.'+v.id)));
  throw Error('Unexpected catalog request');
 }});
 const catalog=await reader.publishedCatalog();assert.equal(catalog.revision,await reader.publishedCatalogRevision());assert.equal(catalog.templates.length,101);assert.equal(catalog.templates.at(-1).id,templates[100].id);assert.ok(!catalog.templates.some(t=>templates.slice(101).some(hidden=>hidden.id===t.id)));
 assert.equal((await reader.publishedSource(templates[100].id,1)).templateId,templates[100].id);
 templates[100].state='draft';assert.notEqual(await reader.publishedCatalogRevision(),catalog.revision);assert.equal((await reader.publishedCatalog()).templates.length,100);
 await assert.rejects(()=>reader.publishedSource(templates[100].id,1),/게시된 템플릿이 없습니다/);
 for(const hidden of templates.slice(101))await assert.rejects(()=>reader.publishedSource(hidden.id,1),/게시된 템플릿이 없습니다/);
 assert.ok(calls.filter(u=>u.pathname.endsWith('/template_projects')).some(u=>u.searchParams.get('offset')==='100'));
});

test('saved previews must match the exact editor version',async()=>{const fresh=(await fixture({savedVersion:3}).reader.publishedCatalog()).templates[0];assert.ok(fresh.pages[0].imageUrl);const stale=(await fixture({savedVersion:2}).reader.publishedCatalog()).templates[0];assert.equal(stale.pages[0].imageUrl,null);assert.equal(stale.coverUrl,null);});


test('catalog uses projected metadata while full source remains on the explicit source endpoint',async()=>{
 const p=project(),calls=[];
 const reader=createPublishedReader({url:'https://fixture.supabase.invalid',key:'fixture-key',fetcher:async input=>{
  const u=new URL(input);calls.push(u);
  if(u.pathname.endsWith('/template_paper_links'))return Response.json([]);if(u.pathname.endsWith('/template_projects'))return Response.json([{id,name:'목록 경량 조회',latest_version_id:versionId}]);
  if(u.pathname.endsWith('/template_versions')){if(u.searchParams.get('select').includes('catalog_format:'))return Response.json([{id:versionId,template_id:id,version_number:3,catalog_format:p.format,catalog_settings:p.settings,catalog_product:p.productType,catalog_pages:p.book.pageInstances,catalog_thumbnail:null,catalog_previews:null,catalog_publishing:p.template.publishing}]);return Response.json([{id:versionId,template_id:id,version_number:3,project_data:p}]);}
  if(u.pathname.endsWith('/template_assets'))return Response.json([{id:assetId,storage_bucket:'template-assets',storage_path:'source/image.png'}]);
  if(u.pathname.includes('/object/sign/'))return Response.json({signedURL:'/object/sign/template-assets/source/image.png'});
  throw Error('Unexpected URL');
 }});
 const c=await reader.publishedCatalog();assert.equal(c.templates[0].pageCount,1);assert.equal(c.templates[0].coverUrl,null);
 assert.ok(!calls.find(u=>u.pathname.endsWith('/template_versions')).searchParams.get('select').split(',').includes('project_data'));
 assert.equal((await reader.publishedSource(id,3)).project.book.school.name,'샘플');
});


test('published poster school images resolve inside the customer runtime',async()=>{
 for(const file of ['jiran-building.webp','jiran-logo.webp','jiran-tree.webp','jiran-flower.webp']){
  const {reader}=fixture({sampleImage:'./assets/sample-school/'+file});
  const result=await reader.publishedSource(id,3);
  assert.equal(result.project.book.elementsByPage.cover.at(-1).src,'/generated/page-runtime/assets/sample-school/'+file);
 }
});

for(const [kind,base,large] of [
 ['poster',{width:297,height:420},{width:420,height:594}],
 ['desk',{width:260,height:180},{width:297,height:205.615}],
]){
test(`linked ${kind} pair exposes one representative and both posted formats`,async()=>{
 const a2=assetId,a2Version='44444444-4444-4444-8444-444444444444';
 let representative=id;
 const templates=[{id,name:'E A3',latest_version_id:versionId},{id:a2,name:'E A2',latest_version_id:a2Version}];
 const versions=templates.map(row=>{
  const data=project();data.productType={category:kind,pageSize:row.id===id?base:large};
  data.template.thumbnail=null;data.book.elementsByPage.cover=[];
  return {id:row.latest_version_id,template_id:row.id,version_number:1,project_data:data};
 });
 const reader=createPublishedReader({url:'https://fixture.supabase.invalid',key:'fixture-key',fetcher:async input=>{
  const url=new URL(input),filter=url.searchParams.get('id');
  if(url.pathname.endsWith('/template_paper_links'))return Response.json([{a3_id:id,a2_id:a2,representative_id:representative}]);
  if(url.pathname.endsWith('/template_projects'))return Response.json(templates.filter(row=>!filter||filter==='eq.'+row.id));
  if(url.pathname.endsWith('/template_versions'))return Response.json(versions.filter(row=>filter==='eq.'+row.id||filter?.includes(row.id)));
  throw Error('Unexpected request '+url.pathname);
 }});
 const catalog=await reader.publishedCatalog();
 assert.deepEqual(catalog.templates.map(card=>card.id),[id]);
 assert.deepEqual(catalog.paperPairs.map(pair=>pair.map(card=>[card.id,card.widthMm,card.heightMm])),[[[id,base.width,base.height],[a2,large.width,large.height]]]);
 assert.deepEqual((await reader.publishedSource(a2,1)).project.productType.pageSize,large);
 representative=a2;
 assert.deepEqual((await reader.publishedCatalog()).templates.map(card=>card.id),[kind==='desk'?id:a2]);
});
}


test('editor page fingerprint cache does not expand customer catalog and source assets',async()=>{
 const p=project();
 p.book.pageInstances=Array.from({length:12},(_,i)=>({id:i===0?'cover':'p'+i,role:i===0?'cover-front':'monthly-front',number:i+1,masterId:'cover'}));
 p.template.savedPagePreviews={schemaVersion:'saved-page-previews.v1',fingerprintSchema:'te-page-preview.v1',editorVersion:3,pages:p.book.pageInstances.map(page=>({pageId:page.id,dataUrl:'acdl-asset://'+assetId,fingerprint:'fixture'}))};
 const reader=createPublishedReader({url:'https://fixture.supabase.invalid',key:'fixture-key',fetcher:async input=>{
  const u=new URL(input);
  if(u.pathname.endsWith('/template_paper_links'))return Response.json([]);
  if(u.pathname.endsWith('/template_projects'))return Response.json([{id,name:'편집 캐시 검증',latest_version_id:versionId}]);
  if(u.pathname.endsWith('/template_versions'))return Response.json([{id:versionId,template_id:id,version_number:3,project_data:p}]);
  if(u.pathname.endsWith('/template_assets'))return Response.json([{id:assetId,storage_bucket:'template-assets',storage_path:'source/image.png'}]);
  if(u.pathname.includes('/object/sign/'))return Response.json({signedURL:'/object/sign/template-assets/source/image.png'});
  throw Error('Unexpected URL '+u);
 }});
 const card=(await reader.publishedCatalog()).templates[0];assert.equal(card.pages.filter(page=>page.imageUrl).length,5);
 const source=await reader.publishedSource(id,3);assert.equal(source.project.template.savedPagePreviews,undefined);assert.ok(source.project.book.elementsByPage.cover[1].src.includes('template-assets'));
});
