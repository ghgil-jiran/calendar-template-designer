import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../apps/designer-studio/template-remote-persistence.js', import.meta.url), 'utf8');

const assetResolverSource=await readFile(new URL('../apps/designer-studio/project-asset-resolver.js',import.meta.url),'utf8');

function runtime({ hostname = 'templates.example.com', fetch, accessToken = 'admin-jwt', localApiProxy = false, assetResolver = false, assetStore, contentMissing=false } = {}) {
  const values = new Map();
  let blobSequence=0;class BrowserURL extends URL{}BrowserURL.createObjectURL=()=>`blob:template-asset-${++blobSequence}`;BrowserURL.revokeObjectURL=()=>{};
  const browserFetch=async(path,options)=>String(path).startsWith('/api/template-assets?content=')?{ok:!contentMissing,status:contentMissing?404:200,blob:async()=>new Blob(['image'])}:fetch(path,options);
  const window = { location: { hostname }, ACDL_LOCAL_API_PROXY:localApiProxy, URL:BrowserURL, Image:class{naturalWidth=850;naturalHeight=588;decode(){return Promise.resolve()}}, sessionStorage: { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }, ACDLAdminAuth: { accessToken: () => accessToken, signOut() {} }, fetch:browserFetch };
  window.ACDLAssetStore=assetStore;window.crypto={randomUUID:()=> '99999999-9999-4999-8999-999999999999'};
  if(assetResolver)vm.runInNewContext(assetResolverSource,{window});
  vm.runInNewContext(source, { window, URL, console, structuredClone });
  return window.ACDLTemplateRemotePersistence;
}

test('remote persistence stays disabled on the local editor', () => {
  assert.equal(runtime({ hostname: 'localhost' }).isRemote(), false);
});

test('remote persistence is enabled when the local server provides its Production API proxy', () => {
  assert.equal(runtime({ hostname: 'localhost', localApiProxy:true }).isRemote(), true);
});

test('remote library uses one latest record per template', async () => {
  const calls = [];
  const api = runtime({ fetch: async (path, options) => {
    calls.push({ path, options });
    return { ok: true, status: 200, json: async () => ({ templates: [{ id: 't1', stableKey: 'wall-01', name: '벽걸이형 표준 01', description: '', edition: 2028, state: 'ready', productType: 'wall', templateKey: 'wall-standard', latestVersionNumber: 7, updatedAt: '2026-08-24T00:00:00Z' }] }) };
  }});
  const records = await api.list();
  assert.equal(records.length, 1);
  assert.equal(records[0].id, 't1');
  assert.equal(records[0].version, 7);
  assert.equal(records[0].storage, 'supabase');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer admin-jwt');
});

test('remote library keeps the saved representative marker and resolves thumbnail urls in one batch',async()=>{
  const marker='acdl-asset://11111111-1111-4111-8111-111111111111',assetId=marker.slice('acdl-asset://'.length),calls=[];
  const api=runtime({fetch:async(path)=>{calls.push(path);if(path.startsWith('/api/template-assets?ids='))return {ok:true,status:200,json:async()=>({assets:[{id:assetId,url:'https://signed.example/cover.png'}]})};return {ok:true,status:200,json:async()=>({templates:[{id:'t1',stableKey:'desk-01',name:'표지',description:'',edition:2027,state:'published',productType:'desk',templateKey:'desk',latestVersionNumber:4,updatedAt:'2026-09-15',thumbnail:{kind:'upload',dataUrl:marker}}]})}}});
  const [record]=await api.list(),urls=await api.resolveAssetUrls([assetId]);
  assert.equal(record.thumbnail.dataUrl,marker);assert.equal(urls[assetId],'https://signed.example/cover.png');assert.equal(calls.filter(path=>path.startsWith('/api/template-assets?ids=')).length,1)
});

test('library thumbnails load through the authenticated same-origin asset endpoint',async()=>{
  const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'],calls=[];
  const api=runtime({fetch:async()=>({ok:true,status:200,json:async()=>({})})});
  const originalFetch=api.assetObjectUrl;
  const result=await api.assetObjectUrls(ids,{concurrency:2});
  assert.deepEqual(Object.keys(result.urls),ids);
  assert.equal(result.failures.length,0);
  assert.match(result.urls[ids[0]],/^blob:template-asset-/);
  assert.notEqual(result.urls[ids[0]],result.urls[ids[1]]);
  assert.equal(typeof originalFetch,'function');
});

test('library thumbnail loading isolates a missing asset without hiding successful images',async()=>{
  const good='11111111-1111-4111-8111-111111111111',missing='22222222-2222-4222-8222-222222222222';
  const values=new Map();let blobSequence=0;class BrowserURL extends URL{}BrowserURL.createObjectURL=()=>`blob:template-asset-${++blobSequence}`;
  const window={location:{hostname:'templates.example.com'},URL:BrowserURL,sessionStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)},ACDLAdminAuth:{accessToken:()=> 'admin-jwt',signOut(){}},fetch:async path=>String(path).includes(missing)?{ok:false,status:404,blob:async()=>new Blob()}:{ok:true,status:200,blob:async()=>new Blob(['image'])}};
  vm.runInNewContext(source,{window,URL,console,structuredClone});
  const result=await window.ACDLTemplateRemotePersistence.assetObjectUrls([good,missing]);
  assert.match(result.urls[good],/^blob:template-asset-/);
  assert.equal(result.urls[missing],undefined);
  assert.equal(result.failures.length,1);
  assert.equal(result.failures[0].id,missing);
});

test('remote library exposes deleted built-in catalog keys',async()=>{
  const api=runtime({fetch:async()=>({ok:true,status:200,json:async()=>({templates:[],deletedCatalogKeys:['built-in-01']})})});
  await api.list();assert.deepEqual([...api.deletedCatalogKeys()],['built-in-01']);
});

test('remote permanent deletion uses the authenticated templates endpoint',async()=>{
  let request;
  const api=runtime({fetch:async(path,options)=>{request={path,options};return {ok:true,status:200,json:async()=>({deleted:true})}}});
  await api.remove({templateId:'template-1',stableKey:'desk-01',hideCatalog:true});
  assert.equal(request.path,'/api/templates');assert.equal(request.options.method,'DELETE');assert.deepEqual(JSON.parse(request.options.body),{templateId:'template-1',stableKey:'desk-01',hideCatalog:true});
});

test('remote library keeps standard separate from publishing state', async () => {
  const api = runtime({ fetch: async () => ({ ok: true, status: 200, json: async () => ({ templates: [{ id: 't1', stableKey: 'desk-01', name: '기준 템플릿', description: '', edition: 2028, state: 'ready', isStandard: true, productType: 'desk', templateKey: 'desk-standard', latestVersionNumber: 3, updatedAt: '2026-09-04T00:00:00Z' }] }) }) });
  const [record] = await api.list();
  assert.equal(record.state, 'ready');
  assert.equal(record.isStandard, true);
});

test('remote load returns a hydrated editor copy and keeps canonical asset markers for local recovery',async()=>{
 const marker='acdl-asset://11111111-1111-4111-8111-111111111111',api=runtime({fetch:async path=>path.startsWith('/api/template-assets?')?{ok:true,status:200,json:async()=>({assets:[{id:marker.slice('acdl-asset://'.length),url:'https://signed.example/current.webp'}]})}:{ok:true,status:200,json:async()=>({version:{projectData:{template:{resources:{aiDesignAssets:[{id:'bg',src:marker}]}},book:{elementsByPage:{page:[{id:'background',role:'ai-design-background',assetId:'bg'}]}}}}})}}),result=await api.load('template-1');
 assert.match(result.version.projectData.template.resources.aiDesignAssets[0].src,/^blob:template-asset-/);
 assert.equal(result.version.storedProjectData.template.resources.aiDesignAssets[0].src,marker);
});

test('deferred remote load returns canonical pages without making asset resolution block the editor',async()=>{
 let assetRequests=0;
 const marker='acdl-asset://11111111-1111-4111-8111-111111111111';
 const api=runtime({fetch:async path=>{if(path.startsWith('/api/template-assets'))assetRequests+=1;return {ok:true,status:200,json:async()=>({version:{projectData:{template:{resources:{aiDesignAssets:[{id:'bg',src:marker}]}},book:{pageInstances:[{id:'page'}],elementsByPage:{page:[{role:'ai-design-background',assetId:'bg'}]}}}}})}}});
 const result=await api.load('template-1',{deferAssets:true});
 assert.equal(result.version.projectData.template.resources.aiDesignAssets[0].src,marker);
 assert.equal(result.version.storedProjectData.template.resources.aiDesignAssets[0].src,marker);
 assert.equal(assetRequests,0);
});

test('remote save sends project data through the protected Vercel API', async () => {
  let request;
  const api = runtime({ fetch: async (path, options) => {
    request = { path, options };
    return { ok: true, status: 201, json: async () => ({ template: { id: 't1' }, version: { versionNumber: 2 } }) };
  }});
  const result = await api.save({ stableKey: 'wall-01', projectData: { id: 'project' } });
  assert.equal(request.path, '/api/templates');
  assert.equal(request.options.method, 'POST');
  assert.equal(JSON.parse(request.options.body).projectData.id, 'project');
  assert.equal(result.version.versionNumber, 2);
});

test('manual save verifies that the latest library version loads the image just uploaded',async()=>{
 const assetId='11111111-1111-4111-8111-111111111111',marker=`acdl-asset://${assetId}`,calls=[];
 const api=runtime({fetch:async(path,options)=>{calls.push(path);if(path==='/api/template-assets')return {ok:true,status:201,json:async()=>({asset:{id:assetId}})};if(path==='/api/templates'&&options?.method==='POST')return {ok:true,status:201,json:async()=>({template:{id:'t1'},version:{id:'v2',projectData:{template:{thumbnail:{kind:'upload',dataUrl:marker,pageId:'cover'}}}}})};if(path==='/api/templates?id=t1&metadata=1')return {ok:true,status:200,json:async()=>({template:{id:'t1',latestVersionId:'v2',thumbnail:{kind:'upload',dataUrl:marker}}})};throw Error(`unexpected ${path}`)}});
 await api.save({projectData:{template:{thumbnail:{kind:'upload',dataUrl:'data:image/png;base64,YWJj',pageId:'cover'}}}},{verifyThumbnail:true});
 assert.deepEqual(calls,['/api/template-assets','/api/templates','/api/templates?id=t1&metadata=1']);
});

test('manual save rejects a library entry still pointing to an older representative asset',async()=>{
 const marker='acdl-asset://11111111-1111-4111-8111-111111111111',oldMarker='acdl-asset://22222222-2222-4222-8222-222222222222';
 const api=runtime({fetch:async(path,options)=>path==='/api/templates'&&options?.method==='POST'?{ok:true,status:201,json:async()=>({template:{id:'t1'},version:{id:'v2',projectData:{template:{thumbnail:{kind:'upload',dataUrl:marker,pageId:'cover'}}}}})}:{ok:true,status:200,json:async()=>({templates:[{id:'t1',latestVersionId:'v1',thumbnail:{kind:'upload',dataUrl:oldMarker}}]})}});
 await assert.rejects(()=>api.save({projectData:{template:{thumbnail:{kind:'upload',dataUrl:marker,pageId:'cover'}}}},{verifyThumbnail:true}),error=>error.code==='THUMBNAIL_LIBRARY_MISMATCH');
});

test('package preflight checks the latest saved remote version',async()=>{
  let requestPath;
  const api=runtime({fetch:async path=>{requestPath=path;return {ok:true,status:200,json:async()=>({ok:true,version:{versionNumber:4}})}}});
  const result=await api.packagePreflight('template id');
  assert.equal(requestPath,'/api/template-package-preflight?templateId=template%20id');
  assert.equal(result.version.versionNumber,4);
});

test('autosave requires an authenticated Master Admin session', async () => {
  const api = runtime({ accessToken: '', fetch: async () => { throw new Error('must not fetch'); } });
  await assert.rejects(() => api.saveDraft({ templateId: 't1', projectData: {} }), error => error.code === 'AUTH_REQUIRED');
});

test('project images become stable asset references and hydrate with signed URLs', async () => {
  const api = runtime({ fetch: async (path) => {
    if (path === '/api/template-assets') return { ok: true, status: 201, json: async () => ({ asset: { id: '11111111-1111-4111-8111-111111111111' } }) };
    if (path.startsWith('/api/template-assets?ids=')) return { ok: true, status: 200, json: async () => ({ assets: [{ id: '11111111-1111-4111-8111-111111111111', url: 'https://signed.example/image.png' }] }) };
    throw new Error(`unexpected ${path}`);
  }});
  const prepared = await api.prepareProjectData({ cover: { image: 'data:image/png;base64,YWJj' } });
  assert.equal(prepared.cover.image, 'acdl-asset://11111111-1111-4111-8111-111111111111');
  const hydrated = await api.hydrateProjectData(prepared);
  assert.match(hydrated.cover.image, /^blob:template-asset-/);
  const resaved = await api.prepareProjectData(hydrated);
  assert.equal(resaved.cover.image, 'acdl-asset://11111111-1111-4111-8111-111111111111');
});

test('AI design draft, quality report and regenerated backgrounds survive remote save and reopen', async () => {
  let sequence = 0;
  const api = runtime({ fetch: async path => {
    if (path === '/api/template-assets') return { ok: true, status: 201, json: async () => ({ asset: { id: `11111111-1111-4111-8111-${String(++sequence).padStart(12, '0')}` } }) };
    if (path.startsWith('/api/template-assets?ids=')) {
      const ids = decodeURIComponent(path.split('ids=')[1]).split(',');
      return { ok: true, status: 200, json: async () => ({ assets: ids.map(id => ({ id, url: `https://signed.example/${id}.webp` })) }) };
    }
    throw new Error(`unexpected ${path}`);
  }});
  const project = { template: { aiDesignDraft: { status: 'sample-applied', quality: { schemaVersion: 'ai-design-quality.v1@0.2.0', pageCount: 28, regeneration: { completed: 1 }, printInspection: { criteriaVersion: 'ai-image-print-quality.v1@0.1.0', status: 'pending', criteria: { identity: { status: 'passed' }, generationStandard: { status: 'review' } } } }, selectedVariant: { assetsByRole: { cover: 'data:image/webp;base64,Y292ZXI=' } } }, resources: { aiDesignAssets: [{ id: 'cover', src: 'data:image/webp;base64,Y292ZXI=' }] } }, book: { pageInstances: Array.from({ length: 28 }, (_, index) => ({ id: `page-${index + 1}` })), elementsByPage: { 'page-1': [{ role: 'ai-design-background', src: 'data:image/webp;base64,Y292ZXI=' }] } } };
  const prepared = await api.prepareProjectData(project);
  assert.match(prepared.book.elementsByPage['page-1'][0].src, /^acdl-asset:\/\//);
  assert.equal(prepared.template.aiDesignDraft.quality.pageCount, 28);
  const reopened = await api.hydrateProjectData(prepared);
  assert.match(reopened.book.elementsByPage['page-1'][0].src, /^blob:template-asset-/);
  assert.equal(reopened.template.aiDesignDraft.status, 'sample-applied');
  assert.equal(reopened.template.aiDesignDraft.quality.regeneration.completed, 1);
  assert.equal(reopened.template.aiDesignDraft.quality.printInspection.criteriaVersion, 'ai-image-print-quality.v1@0.1.0');
  assert.equal(reopened.template.aiDesignDraft.quality.printInspection.criteria.identity.status, 'passed');
  assert.equal(reopened.template.aiDesignDraft.quality.printInspection.criteria.generationStandard.status, 'review');
});

test('resource-only AI backgrounds are materialized before remote save and reopen',async()=>{
 const api=runtime({fetch:async path=>path==='/api/template-assets'?{ok:true,status:201,json:async()=>({asset:{id:'11111111-1111-4111-8111-111111111111'}})}:{ok:true,status:200,json:async()=>({assets:[{id:'11111111-1111-4111-8111-111111111111',url:'https://signed.example/background.webp'}]})}}),project={template:{resources:{aiDesignAssets:[{id:'ai-cover',src:'data:image/webp;base64,Y292ZXI='}]}},book:{elementsByPage:{cover:[{role:'ai-design-background',assetId:'ai-cover'}]}}},prepared=await api.prepareProjectData(project);assert.match(prepared.book.elementsByPage.cover[0].src,/^acdl-asset:\/\//);const reopened=await api.hydrateProjectData(prepared);assert.match(reopened.book.elementsByPage.cover[0].src,/^blob:template-asset-/)
});

test('an already-saved resource-only AI background is repaired while reopening',async()=>{const api=runtime({fetch:async()=>({ok:true,status:200,json:async()=>({assets:[{id:'11111111-1111-4111-8111-111111111111',url:'https://signed.example/existing.webp'}]})})}),stored={template:{resources:{aiDesignAssets:[{id:'ai-cover',src:'acdl-asset://11111111-1111-4111-8111-111111111111'}]}},book:{elementsByPage:{cover:[{role:'ai-design-background',assetId:'ai-cover'}]}}},reopened=await api.hydrateProjectData(stored);assert.match(reopened.book.elementsByPage.cover[0].src,/^blob:template-asset-/)});

test('an applied AI draft cannot silently reopen without its background resources',async()=>{const api=runtime({fetch:async()=>{throw new Error('must not fetch')}}),stored={template:{aiDesignDraft:{status:'sample-applied'},resources:{}},book:{elementsByPage:{cover:[]}}};await assert.rejects(()=>api.hydrateProjectData(stored),error=>error.code==='AI_DESIGN_INCOMPLETE')});

test('missing private assets fail instead of rendering a partially blank template',async()=>{const api=runtime({contentMissing:true,fetch:async()=>({ok:true,status:200,json:async()=>({assets:[]})})}),stored={template:{resources:{aiDesignAssets:[{id:'ai-cover',src:'acdl-asset://11111111-1111-4111-8111-111111111111'}]}},book:{elementsByPage:{cover:[{id:'background',role:'ai-design-background',assetId:'ai-cover'}]}}};await assert.rejects(()=>api.hydrateProjectData(stored),error=>error.code==='TEMPLATE_ASSETS_MISSING')});

test('image uploads use bounded concurrency and report save progress',async()=>{let active=0,maxActive=0,sequence=0;const progress=[],api=runtime({fetch:async path=>{if(path==='/api/template-assets'){active++;maxActive=Math.max(maxActive,active);await new Promise(resolve=>setTimeout(resolve,5));active--;return {ok:true,status:201,json:async()=>({asset:{id:`11111111-1111-4111-8111-${String(++sequence).padStart(12,'0')}`}})}}return {ok:true,status:201,json:async()=>({template:{id:'t1'},version:{versionNumber:1}})}}}),images=Array.from({length:8},(_,index)=>`data:image/png;base64,${Buffer.from(String(index)).toString('base64')}`);await api.save({projectData:{images}},{concurrency:4,onProgress:value=>progress.push(value)});assert.equal(maxActive,4);assert.equal(progress.findLast(item=>item.phase==='assets').completed,8);assert.equal(progress.at(-1).phase,'complete')});

test('a historical version hydrates private asset references for preview', async () => {
  const api = runtime({ fetch: async path => {
    assert.match(path, /^\/api\/template-assets\?ids=/);
    return { ok: true, status: 200, json: async () => ({ assets: [{ id: '11111111-1111-4111-8111-111111111111', url: 'https://signed.example/history.png' }] }) };
  }});
  const version = await api.hydrateVersion({ id: 'v1', projectData: { image: 'acdl-asset://11111111-1111-4111-8111-111111111111' } });
  assert.match(version.projectData.image, /^blob:template-asset-/);
});

test('legacy Supabase signed URLs are migrated back through the private asset boundary',async()=>{
 const old='https://project.supabase.co/storage/v1/object/sign/template-assets/sha256/legacy.webp?token=expired';
 const api=runtime({fetch:async path=>{
  if(path.startsWith('/api/template-assets?paths='))return {ok:true,status:200,json:async()=>({assets:[{id:'11111111-1111-4111-8111-111111111111',storagePath:'sha256/legacy.webp'}]})};
  throw new Error(`unexpected ${path}`)
 }}),reopened=await api.hydrateProjectData({template:{resources:{aiDesignAssets:[{id:'legacy',src:old}]}},book:{elementsByPage:{page:[{role:'ai-design-background',assetId:'legacy',src:old}]}}});
 assert.match(reopened.template.resources.aiDesignAssets[0].src,/^blob:template-asset-/);assert.match(reopened.book.elementsByPage.page[0].src,/^blob:template-asset-/);assert.equal(api.legacyStoragePath(old),'sha256/legacy.webp')
});


test('the Supabase access token reaches the Authorization header unchanged', async () => {
  const accessToken = 'signed.supabase.jwt';
  let received;
  const api = runtime({
    accessToken,
    fetch: async (path, options) => {
      received = options.headers.Authorization;
      return { ok: true, status: 200, json: async () => ({ templates: [] }) };
    }
  });
  await api.list();
  assert.equal(received, `Bearer ${accessToken}`);
  assert.equal(api.hasSession(), true);
});


test('common library images survive normalization, save and reopen without AI backgrounds',async()=>{
 const assetId='11111111-1111-4111-8111-111111111111',api=runtime({assetResolver:true,fetch:async path=>{assert.match(path,/^\/api\/template-assets\?ids=/);return {ok:true,status:200,json:async()=>({assets:[{id:assetId}]})}}});
 const image=await api.hydrateProjectData({src:'acdl-asset://'+assetId});
 const project={template:{},book:{elementsByPage:{'month-back-03':[{id:'common-photo',type:'image',role:'graphic-library-image',src:image.src,graphicSource:{originalAssetId:assetId}}]}}};
 const prepared=await api.prepareProjectData(project);assert.equal(prepared.book.elementsByPage['month-back-03'][0].src,'acdl-asset://'+assetId);assert.equal(api.aiDesignIntegrity(prepared).expectsBackgrounds,false);
 const reopened=await api.hydrateProjectData(prepared);assert.match(reopened.book.elementsByPage['month-back-03'][0].src,/^blob:/);assert.equal(reopened.book.elementsByPage['month-back-03'][0].graphicSource.originalAssetId,assetId);
});
test('unresolved AI backgrounds still block saves alongside normal images',async()=>{
 const api=runtime({assetResolver:true,fetch:async()=>{throw Error('must not upload')}}),project={template:{},book:{elementsByPage:{cover:[{id:'photo',type:'image',src:'data:image/png;base64,YQ=='},{id:'ai',type:'image',role:'ai-design-background',assetId:'missing'}]}}};
 await assert.rejects(()=>api.prepareProjectData(project),error=>error.code==='AI_DESIGN_INCOMPLETE');
});

test('remote save and reopen preserve precise month title composition, geometry and typography',async()=>{
 const monthTitle={schemaVersion:'monthly-title-object.v1',id:'master.monthly.title',frame:{x:7.25,y:9.5,width:31.75,height:17.5},style:{composition:'number-year',arrangement:'column',reverse:true,align:'right',numberFormat:'padded',yearFormat:'short',numberFontFamily:'Playfair Display',yearFontFamily:'Noto Serif KR',numberFontWeight:800,yearFontWeight:400,numberSize:68.5,yearSize:17.25,numberColor:'#123456',yearColor:'#654321',gap:6.5}};
 const projectData={template:{masters:{calendar:{calendarRegion:{x:5,y:32,width:90,height:63},calendarLayout:{monthTitle}}}}};let persisted;
 const api=runtime({fetch:async(path,options)=>{if(path==='/api/templates'&&options?.method==='POST'){persisted=JSON.parse(options.body).projectData;return {ok:true,status:201,json:async()=>({template:{id:'t1'},version:{id:'v1',versionNumber:1,projectData:persisted}})}}return {ok:true,status:200,json:async()=>({version:{id:'v1',projectData:JSON.parse(JSON.stringify(persisted))}})}}});
 await api.save({stableKey:'month-typography',projectData});const reopened=await api.load('t1');assert.deepEqual(reopened.version.projectData.template.masters.calendar.calendarLayout.monthTitle,monthTitle);assert.deepEqual(reopened.version.projectData.template.masters.calendar.calendarRegion,projectData.template.masters.calendar.calendarRegion);
});

 test('remote loading attaches the authoritative revision before publishing or deferred hydration',async()=>{for(const deferAssets of [false,true]){const original={template:{remoteVersionNumber:1},book:{pageInstances:[{id:'edited-cover'}]}},api=runtime({fetch:async()=>({ok:true,status:200,json:async()=>({version:{versionNumber:4,projectData:original}})})});const result=await api.load('template-1',{deferAssets});assert.equal(result.version.projectData.template.remoteVersionNumber,4);assert.equal(result.version.storedProjectData.template.remoteVersionNumber,4);assert.equal(result.version.projectData.book.pageInstances[0].id,'edited-cover');assert.equal(original.template.remoteVersionNumber,1)}});

test('archiving preserves stored asset markers and missing thumbnails without rendering or image uploads',async()=>{
 const projectData={template:{metadata:{state:'archived'},thumbnail:null,resources:{assets:[{id:'broken',src:'acdl-asset://00000000-0000-4000-8000-000000000001'}]},aiDesignDraft:{status:'complete'}},book:{elementsByPage:{}}};
 const calls=[];const api=runtime({fetch:async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return {ok:true,status:200,json:async()=>({template:{id:'t1'},version:{id:'v1',projectData}})}}});
 await api.save({state:'archived',projectData},{verifyThumbnail:false});
 assert.equal(calls.length,1);assert.equal(calls[0].path,'/api/templates');assert.deepEqual(calls[0].body.projectData,projectData);
});

test('replacement originals are portable, deduplicated across front/back, and preserve independent crop frames',async()=>{
 const original='data:image/png;base64,T1JJR0lOQUw=',preview='data:image/jpeg;base64,U01BTEw=',rawId='11111111-1111-4111-8111-111111111111',smallId='22222222-2222-4222-8222-222222222222',uploads=[];let reads=0;
 const api=runtime({assetStore:{originalDataUrl:async()=>{reads++;return original}},fetch:async(path,opts)=>{const data=JSON.parse(opts.body);uploads.push(data.dataUrl);return {ok:true,status:201,json:async()=>({asset:{id:data.dataUrl===original?rawId:smallId}})}}});
 const project={template:{},book:{school:{profile:{tree:{image:preview}}},elementsByPage:{front:[{id:'small',type:'image-frame',x:5,width:10,printSource:{assetId:'asset-local',approved:true},image:{assetId:'asset-local',src:preview,scale:2,offsetX:9}}],back:[{id:'large',type:'image-frame',x:8,width:57,image:{assetId:'asset-local',src:preview,fit:'contain'}}]}}};
 const saved=await api.prepareProjectData(project),small=saved.book.elementsByPage.front[0],large=saved.book.elementsByPage.back[0];
 assert.equal(reads,1);assert.equal(uploads.filter(s=>s===original).length,1);assert.equal(uploads.filter(s=>s===preview).length,1);
 assert.equal(small.image.src,`acdl-asset://${rawId}`);assert.equal(large.image.src,small.image.src);assert.equal(small.image.assetId,rawId);assert.equal(small.printSource.assetId,rawId);assert.equal(small.printSource.approved,true);assert.equal(small.image.previewSrc,`acdl-asset://${smallId}`);
 assert.equal(saved.book.school.profile.tree.image,small.image.src);assert.equal(small.image.scale,2);assert.equal(small.width,10);assert.equal(large.width,57);assert.equal(small.image.offsetX,9);assert.equal(project.book.elementsByPage.front[0].image.src,preview);
 // A fresh origin has no local store; re-saving the portable source does not need it.
 const cold=runtime({fetch:async()=>{throw Error('No upload required')}});assert.deepEqual(JSON.parse(JSON.stringify(await cold.prepareProjectData(saved))),JSON.parse(JSON.stringify(saved)));
});

test('missing legacy originals block saving before uploading a preview as the original',async()=>{
 let uploads=0;const api=runtime({assetStore:{originalDataUrl:async()=>{throw Error('missing')}},fetch:async()=>{uploads++;throw Error('must not upload')}});
 await assert.rejects(api.prepareProjectData({template:{},book:{elementsByPage:{back:[{type:'image-frame',image:{assetId:'asset-lost',src:'data:image/jpeg;base64,U01BTEw=',originalName:'spring.png'}}]}}}),e=>e.code==='IMAGE_ORIGINAL_MISSING'&&e.details.missingOriginals[0].name==='spring.png');assert.equal(uploads,0);
});

test('large original uploads use bounded chunks and reconstruct identical bytes',async()=>{
 const raw=Buffer.alloc(3*1048576+13,137),data='data:image/png;base64,'+raw.toString('base64'),chunks=[];let completion;
 const api=runtime({fetch:async(path,options)=>{assert.ok(Buffer.byteLength(options.body)<1500000);const b=JSON.parse(options.body);if(b.operation==='original-chunk'){chunks[b.index]=Buffer.from(b.data,'base64');return {ok:true,status:200,json:async()=>({index:b.index})}}completion=b;return {ok:true,status:201,json:async()=>({asset:{id:'11111111-1111-4111-8111-111111111111'}})}}});
 const saved=await api.prepareProjectData({template:{},book:{image:data}});assert.deepEqual(Buffer.concat(chunks),raw);assert.equal(completion.byteSize,raw.length);assert.equal(completion.operation,'original-complete');assert.match(saved.book.image,/^acdl-asset:\/\//);
});

test('large template reopens using all cached assets before downloading misses',async()=>{
 const ids=Array.from({length:106},(_,i)=>`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`);
 const stored={template:{resources:{assets:ids.map(id=>({id,src:'acdl-asset://'+id}))}},book:{elementsByPage:{cover:[]}}};
 let fetched=0,normalized=0,seq=0;
 const window={location:{hostname:'templates.example.com'},ACDLAdminAuth:{accessToken:()=> 'admin'},ACDLProjectAssetResolver:{normalize(){normalized++}},URL:{createObjectURL:()=>`blob:asset-${++seq}`},fetch:async()=>{fetched++;return {ok:true,blob:async()=>({size:Math.floor(159.95*1024*1024/106)})}}};
 vm.runInNewContext(source,{window,URL,console,structuredClone});
 const api=window.ACDLTemplateRemotePersistence;
 const first=await api.hydrateProjectData(stored);
 assert.equal(fetched,106);assert.equal(normalized,1);
 const second=await api.hydrateProjectData(stored);
 assert.equal(fetched,106+22);assert.equal(normalized,2);
 const third=await api.hydrateProjectData(stored,{reuseProject:second});
 assert.equal(fetched,128);assert.equal(normalized,3);
 assert.equal(third.template.resources.assets.length,106);
 assert.ok(third.template.resources.assets.every(a=>a.src.startsWith('blob:')));
 assert.equal(stored.template.resources.assets[0].src,'acdl-asset://'+ids[0]);
 const prepared=await api.prepareProjectData(third);
 assert.deepEqual(Array.from(prepared.template.resources.assets,a=>a.src),ids.map(id=>'acdl-asset://'+id));
 assert.equal(fetched,128);
});
