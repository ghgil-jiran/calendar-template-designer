(function(root){
 const clock=()=>root.performance?.now?.()??Date.now();
 const encoder=new TextEncoder(), SCHEMA='te-page-preview.v2';
 async function digest(value){const bytes=await root.crypto.subtle.digest('SHA-256',encoder.encode(value));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
 async function canonical(value,cache){
  if(typeof value==='string'){
   value=root.ACDLTemplateRemotePersistence?.canonicalAssetSource?.(value)||value;
   if(value.length<=262144)return value;
   if(!cache.has(value))cache.set(value,(async()=>{const chunks=[];for(let offset=0;offset<value.length;offset+=262144)chunks.push(await digest(JSON.stringify(value.slice(offset,offset+262144))));return {$acdlStringDigest:await digest(chunks.join(':')),length:value.length}})());
   return cache.get(value);
  }
  if(Array.isArray(value)){const result=[];for(const child of value)result.push(await canonical(child,cache));return result}
  if(value&&typeof value==='object'){const result=[];for(const key of Object.keys(value).sort())result.push([key,await canonical(value[key],cache)]);return Object.fromEntries(result)}
  return value;
 }
 const stringify=async(value,cache)=>JSON.stringify(await canonical(value,cache));
 function source(project,{preview=false}={}){
  const {thumbnail,savedPagePreviews,remoteId,remoteStableKey,remoteVersionNumber,assetRecovery,...template}=project.template||{};
  if(!preview&&thumbnail?.source==='custom-upload')template.thumbnail=thumbnail;
  if(template.publishing){const {lastReviewPackage,lastPrintInspectionPackage,packageId,...publishing}=template.publishing;template.publishing=publishing;}
  if(preview){
   delete template.id;
   const {state,isStandard,...metadata}=template.metadata||{};template.metadata=metadata;
   delete template.libraryScope;delete template.librarySource;
  }
  return {...project,template};
 }
 async function signature(project){return digest(await stringify(source(project),new Map()))}
 async function fingerprints(project,cache=new Map()){
  const {book,...shared}=source(project,{preview:true}),{pageInstances=[],elementsByPage={},...commonBook}=book||{};
  const common=await digest(await stringify({schema:SCHEMA,shared,book:commonBook,pageOrder:pageInstances.map(p=>p.id)},cache));
  return new Map(await Promise.all(pageInstances.map(async(page)=>[page.id,await digest(await stringify({common,page,elements:elementsByPage[page.id]||[]},cache))])));
 }
 function representativeIndexes(project){
  const pages=project.book.pageInstances,selected=new Set([0]),take=test=>{const i=pages.findIndex((page,index)=>!selected.has(index)&&test(page));if(i>=0)selected.add(i)};
  if(pages.length<=8)pages.forEach((_,i)=>selected.add(i));else{take(p=>p.role==='cover-back');take(p=>p.semanticPageRole==='school-symbols'||p.role==='school-symbols'||p.role==='front-insert-front');for(let i=0;i<2;i++){take(p=>p.role==='monthly-front');take(p=>p.role==='monthly-back')}take(p=>String(p.role).startsWith('back-cover'))}
  return [...selected];
 }
 function reusable(entry,fingerprints){return Boolean(entry?.dataUrl&&entry.fingerprint&&entry.fingerprint===fingerprints.get(entry.pageId))}
 async function refresh(project,{all=false,capture,onProgress,fileName,revision}={}){
  const start=clock(),pages=project.book.pageInstances,cache=new Map(),hashes=await fingerprints(project,cache),prior=project.template.savedPagePreviews,old=new Map((prior?.fingerprintSchema===SCHEMA?prior.pages||[]:[]).filter(e=>reusable(e,hashes)).map(e=>[e.pageId,e]));
  const indices=all?pages.map((_,i)=>i):representativeIndexes(project),result=new Map(old);let generated=0;
  for(const index of indices){
   const page=pages[index];if(!page)continue;
   if(!result.has(page.id)){
    onProgress?.({index,generated,total:indices.length});
    result.set(page.id,{pageId:page.id,dataUrl:await capture(project,index),fingerprint:hashes.get(page.id)});generated++;
   }
  }
  // Rendering legacy pages can materialize defaults. Invalidate reused entries
  // if that changed their dependencies; only carry entries certified for this input.
  const after=await fingerprints(project,cache);
  for(const [id,entry] of result)if(old.has(id)&&entry.fingerprint!==after.get(id))result.delete(id);
  for(const index of indices){const page=pages[index];if(!result.has(page.id)){result.set(page.id,{pageId:page.id,dataUrl:await capture(project,index),fingerprint:after.get(page.id)});generated++}}
  const final=await fingerprints(project,cache);
  for(const [id,entry] of result)if(entry.fingerprint!==final.get(id)){if(indices.some(i=>pages[i].id===id))delete entry.fingerprint;else result.delete(id)}

  const first=result.get(pages[0]?.id);if(!first)throw Error('첫 페이지 미리보기를 생성하지 못했습니다.');
  const updatedAt=new Date().toISOString(),existing=project.template.thumbnail||{};
  project.template.thumbnail={...existing,kind:'upload',source:'first-page',dataUrl:first.dataUrl,fileName:fileName||existing.fileName||'page-1.png',updatedAt,pageId:pages[0].id,pageRole:pages[0].role||null,fit:'contain'};
  delete project.template.thumbnail.packagePreview;
  project.template.savedPagePreviews={schemaVersion:'saved-page-previews.v1',fingerprintSchema:SCHEMA,editorVersion:revision??((Number(project.template.remoteVersionNumber)||0)+1),updatedAt,pages:pages.flatMap(p=>result.has(p.id)?[result.get(p.id)]:[])};
  console.info('[template-performance] previews',{generated,reused:indices.length-generated,total:indices.length,durationMs:Math.round(clock()-start)});
  return {generated,reused:indices.length-generated,entries:indices.map(i=>result.get(pages[i].id)),hashes};
 }
 async function rebase(project,prepared,before){
  const saved=prepared.template?.savedPagePreviews;if(saved?.fingerprintSchema!==SCHEMA||!before)return;
  const after=await fingerprints(prepared);
  for(const entry of saved.pages||[])if(reusable(entry,before))entry.fingerprint=after.get(entry.pageId);
 }
 root.ACDLTemplateSavePerformance=Object.freeze({signature,fingerprints,representativeIndexes,refresh,rebase,reusable,SCHEMA});
})(typeof window!=='undefined'?window:globalThis);
