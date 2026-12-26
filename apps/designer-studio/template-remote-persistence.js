(function(root){
 const clock=()=>root.performance?.now?.()??Date.now();
 const signedToMarker=new Map(),assetCache=new Map(),assetPending=new Map(),deferredUrls=new Map();
 const markerPattern=/^acdl-asset:\/\/([0-9a-f-]{36})$/i;
 const markerId=value=>typeof value==='string'?markerPattern.exec(signedToMarker.get(value)||value)?.[1]:undefined;
 const isDeferredSource=value=>typeof value==='string'&&Boolean(markerId(value))&&!value.startsWith('blob:');
 let cacheOwner='',cacheBytes=0;
 const CACHE_LIMIT=128*1024*1024;
 function cacheSession(){
  const owner=root.ACDLAdminAuth?.currentUser?.()?.id||accessToken();
  if(owner!==cacheOwner){assetCache.clear();assetPending.clear();deferredUrls.clear();cacheBytes=0;cacheOwner=owner;}
  if(!owner)throw Object.assign(Error('Master Admin 로그인이 필요합니다.'),{code:'AUTH_REQUIRED'});
  return owner;
 }
 function rememberBlob(id,blob){const old=assetCache.get(id);if(old)cacheBytes-=old.size;assetCache.delete(id);if(blob.size>CACHE_LIMIT)return;assetCache.set(id,blob);cacheBytes+=blob.size;while(cacheBytes>CACHE_LIMIT&&assetCache.size>1){const first=assetCache.keys().next().value;cacheBytes-=assetCache.get(first).size;assetCache.delete(first)}}
 async function assetBlob(id,{fresh=false}={}){
  const owner=cacheSession(),cached=assetCache.get(id);
  if(cached&&!fresh){assetCache.delete(id);assetCache.set(id,cached);return cached}
  if(!fresh&&assetPending.has(id))return assetPending.get(id);
  const task=(async()=>{const response=await authenticatedFetch(`/api/template-assets?content=${encodeURIComponent(id)}`,{headers:{Authorization:`Bearer ${accessToken()}`},...(fresh?{cache:'no-store'}:{})});
   if(!response.ok)throw Object.assign(Error('저장된 이미지 자산을 불러오지 못했습니다.'),{code:'TEMPLATE_ASSET_DOWNLOAD_FAILED',status:response.status});
   const blob=await response.blob();if(cacheOwner===owner)rememberBlob(id,blob);return blob;
  })();
  if(!fresh)assetPending.set(id,task);
  try{return await task}finally{if(assetPending.get(id)===task)assetPending.delete(id)}
 }
 root.ACDLAdminAuth?.onChange?.(()=>{try{cacheSession()}catch(_){}});

 let deletedCatalogKeys=[];
 const isRemote=()=>root.ACDL_LOCAL_API_PROXY===true||!['localhost','127.0.0.1',''].includes(root.location?.hostname||'');
 const authenticatedFetch=(...args)=>(root.ACDLAdminAuth?.authorizedFetch||root.fetch.bind(root))(...args);
 const accessToken=()=>root.ACDLAdminAuth?.accessToken?.()||'';
 async function request(path,options={}){
  if(!isRemote())throw Object.assign(new Error('로컬 환경에서는 브라우저 저장을 사용합니다.'),{code:'REMOTE_DISABLED'});
  const token=accessToken();if(!token)throw Object.assign(new Error('Master Admin 로그인이 필요합니다.'),{code:'AUTH_REQUIRED'});
  const response=await authenticatedFetch(path,{...options,headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,...options.headers}}),body=await response.json().catch(()=>({}));
  if(!response.ok){if(response.status===401)root.ACDLAdminAuth?.signOut?.();throw Object.assign(new Error((body.error==='INVALID_SESSION'||response.status===401)?'로그인이 만료되었습니다. 편집 내용을 유지한 채 다시 로그인해주세요.':response.status===403?'Master Admin 권한이 필요합니다.':response.status===503?'원격 저장 환경 설정이 필요합니다.':'원격 저장 요청에 실패했습니다.'),{code:body.error||'REMOTE_REQUEST_FAILED',status:response.status})}
  return body;
 }
 async function assetObjectUrl(id,options){
  const objectUrl=root.URL.createObjectURL(await assetBlob(id,options));signedToMarker.set(objectUrl,`acdl-asset://${id}`);return objectUrl
 }
 async function assetObjectUrls(ids,{concurrency=4}={}){
  const unique=[...new Set((ids||[]).filter(id=>/^[0-9a-f-]{36}$/i.test(id)))],urls={},failures=[];let next=0;
  const worker=async()=>{while(next<unique.length){const id=unique[next++];try{urls[id]=await assetObjectUrl(id)}catch(error){failures.push({id,error})}}};
  await Promise.all(Array.from({length:Math.min(Math.max(1,Number(concurrency)||1),unique.length||1)},worker));
  return {urls,failures}
 }
 function bindDeferredImage(image,source){
  image.src=source;
  if(!isDeferredSource(source))return;
  const id=markerId(source);image.addEventListener('error',async()=>{try{const url=await assetObjectUrl(id);if(image.isConnected)image.src=url;else root.URL.revokeObjectURL?.(url)}catch(error){console.warn('Image library preview unavailable',id,error)}},{once:true});
 }
 async function resolveAssetUrls(ids){const unique=[...new Set((ids||[]).filter(id=>/^[0-9a-f-]{36}$/i.test(id)))];if(!unique.length)return {};const result=await request(`/api/template-assets?ids=${encodeURIComponent(unique.join(','))}`);return Object.fromEntries((result.assets||[]).filter(asset=>asset?.id&&asset?.url).map(asset=>[asset.id,asset.url]))}
 function record(item){return {id:item.id,remoteId:item.id,stableKey:item.stableKey,name:item.name,description:item.description,edition:item.edition,state:item.state,isStandard:item.isStandard===true,type:item.productType,template:item.templateKey,thumbnail:item.thumbnail,calendarTypeSize:item.calendarTypeSize,paperCatalog:item.paperCatalog,version:item.latestVersionNumber,lastReviewPackage:item.lastReviewPackage,updatedAt:item.updatedAt,storage:'supabase',source:'local'}}
 function visit(value,callback){if(typeof value==='string'){callback(value);return}if(Array.isArray(value)){value.forEach(item=>visit(item,callback));return}if(value&&typeof value==='object')Object.values(value).forEach(item=>visit(item,callback))}
 function replace(value,replacements){if(typeof value==='string')return replacements.get(value)||value;if(Array.isArray(value))return value.map(item=>replace(item,replacements));if(value&&typeof value==='object'){for(const key of Object.keys(value))value[key]=replace(value[key],replacements);return value}return value}

 // Only known derived/library fields and a frame's separately stored original
 // may skip binary hydration. Any other reference to the same ID wins eagerly.
 function editorAssetPlan(document){
  const eager=new Set(),optional=new Set();
  function scan(value,path=[],parent=null){
   if(typeof value==='string'){
    const id=markerId(value);if(!id)return;
    const key=path.at(-1),resource=path[0]==='template'&&path[1]==='resources'&&path[2]==='assets'&&path.length===5&&parent?.origin==='editor-monthly-photo';
    const derivative=path[0]==='template'&&path[1]==='savedPagePreviews';
    const frameOriginal=path[0]==='book'&&path[1]==='elementsByPage'&&path.length===6&&path[4]==='image'&&key==='src'&&parent?.originalPreserved===true&&markerId(parent.previewSrc)&&markerId(parent.previewSrc)!==id;
    ((resource&&(key==='src'||key==='previewSrc'))||derivative||frameOriginal?optional:eager).add(id);
    return;
   }
   if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))scan(v,[...path,k],value);
  }
  scan(document);return {eager,deferred:new Set([...optional].filter(id=>!eager.has(id)))};
 }
 // Generated resolver entries are not uploads. Retain all explicitly registered
 // photos and anything referenced by another object, resource or legacy binding.
 function pruneGeneratedOrphans(project){
  const resources=project?.template?.resources,assets=resources?.assets;
  if(!Array.isArray(assets))return 0;
  const candidates=assets.filter(a=>a?.kind==='image'&&a.origin==='editor'&&typeof a.id==='string'&&a.id.startsWith('project.asset.')&&Object.keys(a).every(k=>['id','kind','src','alt','origin'].includes(k)));
  if(!candidates.length)return 0;
  const protectedIds=new Set();
  function collect(value){if(typeof value==='string'){protectedIds.add(value);if(markerId(value))protectedIds.add('acdl-asset://'+markerId(value));return}if(value&&typeof value==='object')Object.values(value).forEach(collect)}
  const {assets:ignored,...other}=resources,{resources:ignoredResources,...template}=project.template,{template:ignoredTemplate,...body}=project;
  collect(body);collect(template);collect(other);
  // Other resource records can be linked indirectly. Conservative: preserve any
  // candidate with a shared ID/source even when the other record is itself old.
  const kept=assets.filter(a=>{
   if(!candidates.includes(a))return true;
   const keys=[a.id,a.src,markerId(a.src)?'acdl-asset://'+markerId(a.src):null].filter(Boolean);
   if(keys.some(k=>protectedIds.has(k)))return true;
   const references=(v,k)=>typeof v==='string'?v===k:v&&typeof v==='object'&&Object.entries(v).some(([name,child])=>name===k||references(child,k));
   return assets.some(b=>b!==a&&keys.some(k=>references(b,k)));
  });
  resources.assets=kept;return assets.length-kept.length;
 }
 function legacyStoragePath(value){
  if(typeof value!=='string'||!value.includes('/storage/v1/object/sign/template-assets/'))return null;
  try{const path=new URL(value).pathname,prefix='/storage/v1/object/sign/template-assets/';if(!path.startsWith(prefix))return null;return path.slice(prefix.length).split('/').map(decodeURIComponent).join('/')}catch(_){return null}
 }
 function hasLegacyAIDesign(projectData){const store=projectData?.template?.resources||{},status=String(projectData?.template?.aiDesignDraft?.status||'');return Boolean(store.aiDesignAssets?.length||store.assets?.some(item=>item?.origin==='ai-generated')||status.includes('applied')||status.includes('complete')||[...Object.values(projectData?.book?.elementsByPage||{}),...Object.values(projectData?.template?.masterElements||{})].some(items=>items?.some(item=>item?.role==='ai-design-background')))}
 function materializeAIDesignBackgrounds(projectData){
  if(!hasLegacyAIDesign(projectData))return projectData;const store=projectData?.template?.resources||{},resources=[...(store.assets||[]),...(store.aiDesignAssets||[])],byId=new Map(resources.map(item=>[item.id,item.src]));
  [...Object.values(projectData?.book?.elementsByPage||{}),...Object.values(projectData?.template?.masterElements||{})].flat().filter(item=>item?.role==='ai-design-background').forEach(item=>{const resourceId=item.assetId||item.aiDesign?.resourceId;if(!item.src&&resourceId&&byId.get(resourceId))item.src=byId.get(resourceId)});
  return projectData
 }
 function aiDesignIntegrity(projectData){
  if(!hasLegacyAIDesign(projectData))return {expectsBackgrounds:false,resourceCount:0,backgroundCount:0,resolvedBackgroundCount:0,unresolvedBackgroundIds:[]};const store=projectData?.template?.resources||{},resources=[...(store.assets||[]),...(store.aiDesignAssets||[])],backgrounds=[...Object.values(projectData?.book?.elementsByPage||{}),...Object.values(projectData?.template?.masterElements||{})].flat().filter(item=>item?.role==='ai-design-background'),byId=new Map(resources.map(item=>[item.id,item]));
  const unresolved=backgrounds.filter(item=>{const resourceId=item.assetId||item.aiDesign?.resourceId;return !item.src&&!(resourceId&&byId.get(resourceId)?.src)});
  const draftStatus=String(projectData?.template?.aiDesignDraft?.status||''),expectsBackgrounds=Boolean((store.aiDesignAssets||[]).length||resources.some(item=>item.origin==='ai-generated')||backgrounds.length||draftStatus.includes('applied')||draftStatus.includes('complete'));
  return {expectsBackgrounds,resourceCount:resources.length,backgroundCount:backgrounds.length,resolvedBackgroundCount:backgrounds.length-unresolved.length,unresolvedBackgroundIds:unresolved.map(item=>item.id||'(unknown)')}
 }
 function assertAIDesignIntegrity(projectData){const integrity=aiDesignIntegrity(projectData);if(integrity.expectsBackgrounds&&(!integrity.resourceCount||!integrity.backgroundCount||integrity.resolvedBackgroundCount!==integrity.backgroundCount))throw Object.assign(new Error('AI 디자인 배경이 완전하지 않아 템플릿을 저장하거나 열 수 없습니다.'),{code:'AI_DESIGN_INCOMPLETE',integrity});return projectData}
 // Local replacement IDs are not portable. Preserve original bytes before any save/export.
 async function prepareImageOriginals(projectData,{owned=false,onProgress}={}){
  const copy=owned?projectData:(root.ACDLPersistenceProject?.copyData?.(projectData)??structuredClone(projectData)),cache=new Map(),missing=[],sources=new Map();
  const localIdOf=value=>typeof value?.assetId==='string'&&value.assetId.startsWith('asset-')?value.assetId:value?.origin==='editor-monthly-photo'&&!value.assetId&&typeof value.id==='string'&&value.id.startsWith('asset-')?value.id:null;
  const pending=new Set(),resolved=new Set();function scan(value){if(!value||typeof value!=='object')return;const id=localIdOf(value);if(id&&typeof value.src==='string'&&!markerId(value.src))pending.add(id);Object.values(value).forEach(scan)}
  if(onProgress){scan(copy);onProgress({phase:'originals',completed:0,total:pending.size})}
  async function walk(value){
   if(!value||typeof value!=='object')return;
   const localAssetId=localIdOf(value);
   if(localAssetId&&typeof value.src==='string'){
    const remoteId=/^acdl-asset:\/\/([0-9a-f-]{36})$/i.exec(signedToMarker.get(value.src)||value.src)?.[1];
    // Reopened legacy library entries already refer to a portable remote original.
    // Their old local ID must not trigger an IndexedDB lookup in another browser.
    if(remoteId){value.assetId=remoteId;}
    else{
    const localId=localAssetId;value.assetId=localId;
    if(value.originalPreserved===true&&value.src.startsWith('data:image/')&&typeof value.previewSrc==='string')cache.set(localId,Promise.resolve(value.src));
    if(!cache.has(localId))cache.set(localId,(async()=>{
     try{if(!root.ACDLAssetStore?.originalDataUrl)throw Error('Original store unavailable');return await root.ACDLAssetStore.originalDataUrl(localId)}catch(error){return null}
    })());
    const original=await cache.get(localId);
    if(onProgress&&!resolved.has(localId)){resolved.add(localId);onProgress({phase:'originals',completed:resolved.size,total:pending.size})}
    if(!original)missing.push({assetId:localId,name:value.originalName||localId});
    else {sources.set(value.src,original);value.previewSrc??=value.src;value.src=original;value.originalPreserved=true;}
    }
   }
   for(const child of Object.values(value))if(child&&typeof child==='object')await walk(child);
  }
  await walk(copy);
  if(missing.length){const unique=[...new Map(missing.map(item=>[item.assetId,item])).values()];throw Object.assign(new Error(`고품질 이미지 원본 ${unique.length}개를 찾지 못했습니다. 원래 업로드한 브라우저에서 저장하거나 원본 파일을 다시 선택해주세요. (${unique.slice(0,3).map(item=>item.name).join(', ')})`),{code:'IMAGE_ORIGINAL_MISSING',details:{missingOriginals:unique}})}
  function share(value){if(!value||typeof value!=='object')return;for(const [key,child] of Object.entries(value)){if(typeof child==='string'&&key!=='previewSrc'&&sources.has(child))value[key]=sources.get(child);else if(child&&typeof child==='object')share(child)}}
  share(copy);return copy;
 }
 async function prepareRecoveryData(projectData,{owned=false,onProgress}={}){
  const copy=await prepareImageOriginals(projectData,{owned,onProgress}),cache=new Map();onProgress?.({phase:'portable',completed:0,total:1});
  async function portable(value){
   if(typeof value==='string'){
    value=signedToMarker.get(value)||value;
    if(value.startsWith('blob:')){
     if(!cache.has(value))cache.set(value,(async()=>{const response=await root.fetch(value);if(!response.ok)throw Error('복구 이미지 원본을 읽지 못했습니다.');const blob=await response.blob();return new Promise((resolve,reject)=>{const reader=new root.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})})());
     return cache.get(value);
    }
    return value;
   }
   if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=await portable(value[i]);return value}
   if(value&&typeof value==='object'){for(const key of Object.keys(value))value[key]=await portable(value[key]);return value}
   return value;
  }
  const result=await portable(copy);onProgress?.({phase:'portable',completed:1,total:1});return result;
 }
 async function uploadImage(dataUrl){
  // Each request stays below hosting body limits, including base64 overhead.
  if(dataUrl.length<=2*1024*1024)return request('/api/template-assets',{method:'POST',body:JSON.stringify({dataUrl})});
  const match=/^data:(image\/[^;,]+);base64,([\s\S]+)$/.exec(dataUrl);if(!match)throw Error('대용량 이미지 형식을 확인해주세요.');
  const uploadId=root.crypto.randomUUID(),data=match[2],partSize=4*Math.floor(1048576/3),total=Math.ceil(data.length/partSize),byteSize=data.length*3/4-(data.endsWith('==')?2:data.endsWith('=')?1:0);
  for(let index=0;index<total;index++)await request('/api/template-assets',{method:'POST',body:JSON.stringify({operation:'original-chunk',uploadId,index,total,data:data.slice(index*partSize,(index+1)*partSize)})});
  return request('/api/template-assets',{method:'POST',body:JSON.stringify({operation:'original-complete',uploadId,total,byteSize,mimeType:match[1]})});
 }
 async function prepareProjectData(projectData,{onProgress,concurrency=4,onPreparedSources}={}){
  root.ACDLSharedMiniCalendar?.normalizePosterProject(projectData);
  const performanceApi=root.ACDLTemplateSavePerformance,before=projectData.template?.savedPagePreviews?.fingerprintSchema&&performanceApi?await performanceApi.fingerprints(projectData):null;
  const canonical=root.ACDLPersistenceProject?.copyData?.(projectData)??structuredClone(projectData);pruneGeneratedOrphans(canonical);
  const copy=await prepareImageOriginals(canonical);root.ACDLProjectAssetResolver?.normalize?.(copy);assertAIDesignIntegrity(materializeAIDesignBackgrounds(copy));const images=new Set();visit(copy,value=>{if(value.startsWith('data:image/'))images.add(value)});const replacements=new Map(signedToMarker),uploaded=new Map();
  const pending=[...images],total=pending.length;let completed=0,next=0;onProgress?.({phase:'assets',completed,total});
  const worker=async()=>{while(next<total){const index=next++,dataUrl=pending[index],result=await uploadImage(dataUrl);replacements.set(dataUrl,`acdl-asset://${result.asset.id}`);uploaded.set(result.asset.id,dataUrl);completed+=1;onProgress?.({phase:'assets',completed,total})}};
  await Promise.all(Array.from({length:Math.min(Math.max(1,Number(concurrency)||1),total||1)},worker));
  const originalIds=new Map();visitOriginals(copy);function visitOriginals(value){if(!value||typeof value!=='object')return;if(value.originalPreserved&&value.assetId&&replacements.has(value.src)){const id=/^acdl-asset:\/\/([0-9a-f-]{36})$/i.exec(replacements.get(value.src))?.[1];if(id)originalIds.set(value.assetId,id)}for(const child of Object.values(value))if(child&&typeof child==='object')visitOriginals(child)}
  const prepared=replace(copy,replacements);
  function portable(value){if(!value||typeof value!=='object')return;if(originalIds.has(value.assetId))value.assetId=originalIds.get(value.assetId);if(value.originalPreserved&&typeof value.src==='string'){const id=/^acdl-asset:\/\/([0-9a-f-]{36})$/i.exec(value.src)?.[1];if(id)value.assetId=id;}for(const child of Object.values(value))if(child&&typeof child==='object')portable(child)}
  portable(prepared);if(originalIds.size)root.ACDLProjectAssetResolver?.normalize?.(prepared);materializeAIDesignBackgrounds(prepared);await performanceApi?.rebase?.(projectData,prepared,before);onPreparedSources?.(uploaded);return assertAIDesignIntegrity(prepared);
 }
 async function hydrateProjectData(projectData,{onProgress,reuseProject,uploadedSources,mode='full',onMetrics,owned=false}={}){
  const started=clock();
  onProgress?.({phase:'asset-scan',completed:0,total:1});
  const copy=replace(owned?projectData:(root.ACDLPersistenceProject?.copyData?.(projectData)??structuredClone(projectData)),signedToMarker),ids=new Set(),legacyUrls=new Map();visit(copy,value=>{const match=value.match(markerPattern);if(match)ids.add(match[1]);else{const path=legacyStoragePath(value);if(path)legacyUrls.set(value,path)}});
  const deferred=mode==='editor'?editorAssetPlan(copy).deferred:new Set();
  if(ids.size||legacyUrls.size)cacheSession();
  const replacements=new Map(),reused=new Map();
  for(const source of [projectData,reuseProject])if(source)visit(source,value=>{const marker=signedToMarker.get(value);if(marker&&value.startsWith('blob:'))reused.set(marker,value)});
  let completed=0,downloaded=0,reuseCount=0,downloadedBytes=0,deferredCount=0;const total=ids.size+legacyUrls.size;
  const progress=()=>onProgress?.({phase:'asset-resolve',completed,total});progress();
  const resolve=async id=>{const marker=`acdl-asset://${id}`;if(replacements.has(marker))return replacements.get(marker);let url=reused.get(marker);
   if(url){reuseCount++}else if(uploadedSources?.has(id)){const data=uploadedSources.get(id);try{const response=await root.fetch(data),blob=await response.blob();rememberBlob(id,blob);url=root.URL.createObjectURL(blob);signedToMarker.set(url,marker);reuseCount++}catch(_){}}
   if(!url){const cached=assetCache.has(id),blob=await assetBlob(id);if(!cached){downloaded++;downloadedBytes+=blob.size}else reuseCount++;url=root.URL.createObjectURL(blob);signedToMarker.set(url,marker);}
   replacements.set(marker,url);return url;
  };
  // Resolve cached/reused assets before network misses can evict them from the bounded LRU.
  const pending=[],sign=[];for(const id of ids){if(reused.has(`acdl-asset://${id}`)||assetCache.has(id)||uploadedSources?.has(id)){try{await resolve(id);completed++;progress();continue}catch(_){}}if(deferred.has(id)){const entry=deferredUrls.get(id);if(entry&&entry.expires>clock()){replacements.set('acdl-asset://'+id,entry.url);completed++;deferredCount++;progress();continue}sign.push(id)}else pending.push(id)}
  // Signed URLs are transient browser display sources, not stored document data.
  // Fall back to the existing authenticated binary route if signing is unavailable.
  const batches=[];for(let i=0;i<sign.length;i+=24)batches.push(sign.slice(i,i+24));
  await Promise.all(batches.map(async batch=>{let urls={};try{urls=await resolveAssetUrls(batch)}catch(_){}
   for(const id of batch){const url=urls[id];if(!url){pending.push(id);continue}const marker='acdl-asset://'+id;signedToMarker.set(url,marker);deferredUrls.set(id,{url,expires:clock()+20*60*60*1000});replacements.set(marker,url);completed++;deferredCount++;progress();}
  }));
  let next=0;
  await Promise.all(Array.from({length:Math.min(6,pending.length)},async()=>{while(next<pending.length){const id=pending[next++];try{await resolve(id)}catch(error){console.warn('Template image asset unavailable',id,error)}completed++;progress()}}));
  if(legacyUrls.size){const paths=[...new Set(legacyUrls.values())],legacy=await request(`/api/template-assets?paths=${paths.map(encodeURIComponent).join(',')}`),byPath=new Map((legacy.assets||[]).map(asset=>[asset.storagePath,asset]));for(const [oldUrl,path] of legacyUrls){const asset=byPath.get(path);if(asset)replacements.set(oldUrl,await resolve(asset.id));completed++;progress()}}
  const missing=[...ids].filter(id=>!replacements.has(`acdl-asset://${id}`)),missingLegacy=[...legacyUrls].filter(([url])=>!replacements.has(url));if(missing.length||missingLegacy.length)throw Object.assign(new Error(`저장된 이미지 자산 ${missing.length+missingLegacy.length}개를 불러오지 못했습니다.`),{code:'TEMPLATE_ASSETS_MISSING',missingAssetIds:missing,missingStoragePaths:missingLegacy.map(([,path])=>path)});
  const hydrated=replace(copy,replacements);root.ACDLProjectAssetResolver?.normalize?.(hydrated);materializeAIDesignBackgrounds(hydrated);const metrics={mode,total,downloaded,downloadedBytes,deferred:deferredCount,reused:reuseCount,durationMs:Math.round(clock()-started)};console.info('[template-performance] assets',metrics);onMetrics?.(metrics);return assertAIDesignIntegrity(hydrated);
 }
 async function list(){const body=await request('/api/templates');deletedCatalogKeys=Array.isArray(body.deletedCatalogKeys)?body.deletedCatalogKeys:[];return (body.templates||[]).map(record)}
 async function metadata(id){return request(`/api/templates?id=${encodeURIComponent(id)}&metadata=1`)}
 async function load(id,{onProgress,deferAssets=false,canonicalOnly=false}={}){onProgress?.({phase:'remote',completed:0,total:1});const result=await request(`/api/templates?id=${encodeURIComponent(id)}`);onProgress?.({phase:'remote',completed:1,total:1});if(result?.version?.projectData){const storedProjectData=root.ACDLPersistenceProject?.copyData?.(result.version.projectData)??structuredClone(result.version.projectData),revision=Number(result.version.versionNumber);if(Number.isInteger(revision)&&revision>0){storedProjectData.template||={};storedProjectData.template.remoteVersionNumber=revision;}result.version.storedProjectData=storedProjectData;if(canonicalOnly)delete result.version.projectData;else if(deferAssets)result.version.projectData=root.ACDLPersistenceProject?.copyData?.(storedProjectData)??structuredClone(storedProjectData);else result.version.projectData=await hydrateProjectData(storedProjectData,{onProgress})}return result}
 async function verifySavedThumbnail(result,expected){
  const templateId=result.template?.id,versionId=result.version?.id,stored=result.version?.projectData?.template?.thumbnail;
  if(!templateId||!versionId||!expected?.dataUrl||stored?.dataUrl!==expected.dataUrl||stored?.pageId!==expected.pageId)throw Object.assign(new Error('저장된 대표 이미지가 생성한 첫 페이지 이미지와 일치하지 않습니다.'),{code:'THUMBNAIL_SAVE_MISMATCH'});
  const item=(await metadata(templateId)).template;
  if(item?.latestVersionId!==versionId||item?.thumbnail?.dataUrl!==expected.dataUrl)throw Object.assign(new Error('라이브러리가 최신 버전의 대표 이미지를 가리키지 않습니다.'),{code:'THUMBNAIL_LIBRARY_MISMATCH'});
  const match=expected.dataUrl.match(/^acdl-asset:\/\/([0-9a-f-]{36})$/i);
  if(!match)throw Object.assign(new Error('대표 이미지 자산 ID를 확인할 수 없습니다.'),{code:'THUMBNAIL_ASSET_INVALID'});
  let objectUrl;try{objectUrl=await assetObjectUrl(match[1],{fresh:true})}catch(error){throw Object.assign(new Error('저장된 대표 이미지 파일을 불러올 수 없습니다.'),{code:'THUMBNAIL_ASSET_INVALID',cause:error})}
  try{const image=new root.Image();image.src=objectUrl;await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw new Error('Empty thumbnail image')}catch(error){throw Object.assign(new Error('저장된 대표 이미지 파일을 열 수 없습니다.'),{code:'THUMBNAIL_ASSET_INVALID',cause:error})}finally{root.URL.revokeObjectURL(objectUrl)}
 }
 async function savePaperCatalog(templateId,settings){
  return request('/api/templates',{method:'POST',body:JSON.stringify({operation:'save-paper-catalog',templateId,...settings})});
 }
 async function changeState(templateId,state,expectedVersion){return request('/api/templates',{method:'POST',body:JSON.stringify({operation:'change-state',templateId,state,expectedVersion})})}
 async function save(input,options={}){const started=clock();let uploadedSources=new Map();const projectData=input.state==='archived'?replace(structuredClone(input.projectData),signedToMarker):await prepareProjectData(input.projectData,{...options,onPreparedSources:value=>{uploadedSources=value}});options.onProgress?.({phase:'version',completed:1,total:1});const result=await request('/api/templates',{method:'POST',body:JSON.stringify({...input,projectData})});if(options.verifyThumbnail)await verifySavedThumbnail(result,projectData.template?.thumbnail);options.onProgress?.({phase:'complete',completed:1,total:1});result.uploadedSources=uploadedSources;console.info('[template-performance] remote-save',{uploaded:uploadedSources.size,durationMs:Math.round(clock()-started)});return result}
 async function saveDraft(input){const projectData=await prepareProjectData(input.projectData);return request('/api/template-drafts',{method:'PUT',body:JSON.stringify({...input,projectData})})}
 async function versions(templateId){return request(`/api/template-versions?templateId=${encodeURIComponent(templateId)}&metadata=1`)}
 async function hydrateVersion(version){return version?.projectData?{...version,projectData:await hydrateProjectData(version.projectData)}:version}
 async function restore(templateId,versionId,saveNote){return request('/api/template-restore',{method:'POST',body:JSON.stringify({templateId,versionId,saveNote})})}
 async function packagePreflight(templateId){return request(`/api/template-package-preflight?templateId=${encodeURIComponent(templateId)}`)}
 async function remove({templateId=null,stableKey,hideCatalog=false}){return request('/api/templates',{method:'DELETE',body:JSON.stringify({templateId,stableKey,hideCatalog})})}
 root.ACDLTemplateRemotePersistence=Object.freeze({isRemote,hasSession:()=>Boolean(accessToken()),accessToken,list,metadata,load,changeState,savePaperCatalog,save,saveDraft,versions,hydrateVersion,restore,packagePreflight,remove,deletedCatalogKeys:()=>[...deletedCatalogKeys],toLibraryRecord:record,materializeAIDesignBackgrounds,aiDesignIntegrity,assertAIDesignIntegrity,prepareImageOriginals,prepareRecoveryData,prepareProjectData,hydrateProjectData,editorAssetPlan,pruneGeneratedOrphans,isDeferredSource,bindDeferredImage,hasDeferredSources(value){let found=false;visit(value,src=>{if(isDeferredSource(src))found=true});return found},assetObjectUrl,assetObjectUrls,resolveAssetUrls,legacyStoragePath,canonicalAssetSource:src=>signedToMarker.get(src)||src});
})(window);


