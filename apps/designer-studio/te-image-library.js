/* Template authoring image library. No new persisted schema: it joins existing asset stores. */
(function(root){
 const schoolRoles=Object.freeze({'school-logo':'logo','school-building':'building','school-song':'song','school-tree':'tree','school-flower':'flower'});
 const schoolNames={logo:'교표',building:'학교 전경',song:'교가',tree:'교목',flower:'교화'};
 const backgrounds=new Set(['graphic-package-background','graphic-library-background','ai-design-background','background-decoration']);
 const MIME='application/x-acdl-template-photo';
 const keyOf=role=>schoolRoles[role]||null;
 // A file label is not the authored school/symbol name. Old clones may retain
 // that name after replacing the image. Never copy it into a fixed-role file label.
 function schoolFileLabel(asset){
  const file=typeof asset?.fileName==='string'?asset.fileName.trim():'';
  if(file)return file;
  const roleName=schoolNames[keyOf(asset?.role)];
  return roleName?roleName+' 이미지':(asset?.name||'학교 이미지');
 }
 function entries(project,tab){
  const resources=project?.template?.resources||{};
  if(tab==='sample')return (resources.assets||[]).filter(a=>a?.origin==='editor-monthly-photo'&&a.id&&a.src).map(a=>({...a,category:'sample',name:a.alt||a.name||'샘플 이미지',thumbnail:a.previewSrc||a.src}));
  const assets=(resources.sampleAssets||[]).filter(a=>a?.id&&(a.image||a.src)).map(a=>({...a,category:'school',name:a.name||schoolNames[keyOf(a.role)]||'학교 이미지',fileLabel:schoolFileLabel(a),src:a.image||a.src,thumbnail:a.previewSrc||a.image||a.src}));
  const profile=project?.book?.school?.profile||{};
  for(const [role,key] of Object.entries(schoolRoles)){
   const value=profile[key];if(!value?.image||assets.some(a=>a.role===role))continue;
   assets.push({id:value.assetId||'school.profile.'+key,role,category:'school',name:value.name||schoolNames[key],fileName:value.fileName,fileLabel:schoolFileLabel({...value,role}),src:value.image,thumbnail:value.image});
  }
  return assets;
 }
 function find(project,id){return [...entries(project,'school'),...entries(project,'sample')].find(asset=>asset.id===id)||null}
 function schoolKey(item){
  if(!item||item.bindingEnabled===false)return null;
  const binding=item.image?.binding||item.binding||'';
  const match=/^school\.profile\.(logo|building|song|tree|flower)(?:\.image)?$/.exec(binding);
  return match?.[1]||(!binding?keyOf(item.role):null);
 }
 // Derived from the actual visible page composition, never from upload history.
 function usedImageIds(project,assets=[...entries(project,'school'),...entries(project,'sample')]){
  const used=new Set(),byId=new Map(),bySource=new Map();
  const canonical=value=>typeof value==='string'&&value?(root.ACDLTemplateRemotePersistence?.canonicalAssetSource?.(value)||value):'';
  const add=(map,key,asset)=>{if(!key)return;const set=map.get(key)||new Set();set.add(asset.id);map.set(key,set);};
  for(const asset of assets){
   for(const id of [asset.id,asset.assetId])add(byId,id,asset);
   for(const source of [asset.src,asset.thumbnail,asset.previewSrc])add(bySource,canonical(source),asset);
  }
  const book=project?.book||{},masters=project?.template?.masterElements||{},pages=book.pageInstances||[];
  const composition=root.ACDLPageCompositionRuntime||root.ACDLSharedScreenComposition;
  function mark(item){
   if(!item||!['image','image-frame','semantic-object'].includes(item.type)||item.visible===false||item.hidden===true)return;
   const image=item.image||{},sample=item.sampleContent||{},key=schoolKey(item),profile=key&&book.school?.profile?.[key];
   let src,ids;
   if(item.type==='semantic-object'){
    if(item.role==='school-motto')return;
    src=sample.image||(!item.sampleContent?profile?.image:'');
    ids=[sample.assetId,item.sampleAssetId,...(!item.sampleContent?[profile?.assetId]:[])];
   }else{
    src=item.type==='image-frame'?(image.src||item.src):(item.src||image.src);
    ids=[image.assetId,item.assetRef?.id,item.assetId,item.sampleAssetId];
    if(!src){
     src=root.ACDLProjectAssetResolver?.elementSource?.(project,item)||profile?.image;
     if(profile)ids.push(profile.assetId);
    }
   }
   const sources=bySource.get(canonical(src)),matches=new Set(ids.flatMap(id=>[...(byId.get(id)||[])]));
   // A concrete replacement URL takes precedence over stale metadata.
   if(src){if(sources){const exact=[...sources].filter(id=>matches.has(id));for(const id of exact.length?exact:sources)used.add(id);}return;}
   // A resource-only object may refer to a registered photo by ID.
   if(item.type!=='semantic-object'&&(item.assetRef?.id||item.assetId))for(const id of matches)used.add(id);
  }
  for(const page of pages){
   const local=book.elementsByPage?.[page.id]||[],master=masters[page.masterId]||[];
   const shadowed=new Set(local.map(item=>item.shadowOfMasterElementId).filter(Boolean));
   const visible=composition?.visibleElements?composition.visibleElements(page,master,local):[...master.filter(item=>!shadowed.has(item.id)),...local];
   visible.forEach(mark);
  }
  return used;
 }
 // Destructive library actions protect every stored reference, not just visible pages.
 function protectedSampleImageIds(project){
  const samples=entries(project,'sample'),protectedIds=usedImageIds(project,samples),lookup=new Map(),candidates=new Set((project?.template?.resources?.assets||[]).filter(a=>a?.origin==='editor-monthly-photo'));
  const canonical=value=>root.ACDLTemplateRemotePersistence?.canonicalAssetSource?.(value)||value;
  for(const a of samples)for(const value of [a.id,a.assetId,a.src,a.previewSrc,a.thumbnail,a.printSource?.assetId]){
   if(typeof value!=='string'||!value)continue;
   for(const key of new Set([value,canonical(value)])){if(!lookup.has(key))lookup.set(key,new Set());lookup.get(key).add(a.id);}
  }
  const seen=new WeakSet();
  function visit(value){
   if(typeof value==='string'){for(const id of lookup.get(value)||lookup.get(canonical(value))||[])protectedIds.add(id);return;}
   if(!value||typeof value!=='object'||seen.has(value)||candidates.has(value))return;
   seen.add(value);for(const nested of Object.values(value))visit(nested);
  }
  visit(project);return protectedIds;
 }
 function removeUnusedSampleImages(project,ids){
  const requested=new Set(ids),protectedIds=protectedSampleImageIds(project),removed=[],blocked=[];
  const resources=project?.template?.resources;if(!Array.isArray(resources?.assets))return {removed,blocked};
  resources.assets=resources.assets.filter(a=>{
   if(a?.origin!=='editor-monthly-photo'||!requested.has(a.id))return true;
   if(protectedIds.has(a.id)){blocked.push(a.id);return true;}
   removed.push(a.id);return false;
  });return {removed,blocked};
 }
 function pruneUnusedSampleImages(project){return removeUnusedSampleImages(project,entries(project,'sample').map(a=>a.id));}
 function eligible(item,asset){
  if(!item||!asset?.src||item.locked||item.visible===false||item.productionObject||backgrounds.has(item.role))return false;
  const key=schoolKey(item);
  if(item.type==='semantic-object'&&item.role==='school-custom-image')return asset.category==='school'&&asset.role==='school-custom-image';
  if(!['image','image-frame'].includes(item.type)&&!(item.type==='semantic-object'&&key))return false;
  if(key)return asset.category==='school'&&keyOf(asset.role)===key;
  const binding=item.bindingEnabled===false?'':item.image?.binding||item.binding||'';
  if(binding.startsWith('school.'))return false;
  return ['image','image-frame'].includes(item.type);
 }
 function clearSourceRefs(item){
  delete item.assetId;delete item.assetRef;delete item.sampleAssetId;
  if(item.aiDesign){delete item.aiDesign.resourceId;delete item.aiDesign.assetId;}
 }
 function printSource(item,asset){
  if(asset.printSource){item.printSource={...asset.printSource,approved:false};delete item.printSource.approvedAt;delete item.printSource.approvedBy;}
  else delete item.printSource;
 }
 function replace(item,asset){
  clearSourceRefs(item);
  const isSample=asset.category==='sample';
  if(item.type==='semantic-object'){
   item.sampleAssetId=asset.id;item.sampleContent={...item.sampleContent,image:asset.src,assetId:asset.id};
  }else if(item.type==='image-frame'){
   const image={...item.image,src:asset.src,previewSrc:asset.thumbnail,originalName:asset.name,fit:item.image?.fit||'cover',scale:item.image?.scale??1,offsetX:item.image?.offsetX??0,offsetY:item.image?.offsetY??0};
   delete image.assetId;delete image.assetRef;delete image.originalBytes;delete image.source;
   if(isSample){image.assetId=asset.assetId||asset.id;image.originalBytes=asset.originalBytes;}
   if(image.binding||item.binding)image.sampleFallback=true;
   else image.sampleFallback=false;
   item.image=image;
   // A stale top-level URL can take precedence in the shared runtime.
   delete item.src;
  }else{
   item.src=asset.src;item.alt=asset.name;
   if(item.image){
    item.image={...item.image,src:asset.src,previewSrc:asset.thumbnail};
    delete item.image.assetId;delete item.image.assetRef;delete item.image.originalBytes;delete item.image.source;
    if(isSample){item.image.assetId=asset.assetId||asset.id;item.image.originalBytes=asset.originalBytes;}
   }
   if(isSample){item.assetId=asset.id;item.assetRef={ref:'template',id:asset.id};}
  }
  printSource(item,asset);
 }
 function apply(project,item,asset){
  if(!eligible(item,asset))return false;
  const key=schoolKey(item);
  if(!key){replace(item,asset);return true;}
  const school=project.book.school||={},profile=school.profile||={},field=profile[key]||={};
  field.image=asset.src;field.assetId=asset.id;if(!field.name)field.name=asset.name;
  // Connected school images share one source; retain each frame's own shape and crop.
  const linked=new Set([item,...Object.values(project.book.elementsByPage||{}).flat(),...Object.values(project.template.masterElements||{}).flat()]);
  for(const target of linked){
   if(schoolKey(target)!==key||!['image','image-frame','semantic-object'].includes(target.type)||target.productionObject||backgrounds.has(target.role))continue;
   replace(target,asset);
  }
  return true;
 }
 root.ACDLTEImageLibrary=Object.freeze({MIME,schoolFileLabel,entries,find,schoolKey,usedImageIds,protectedSampleImageIds,removeUnusedSampleImages,pruneUnusedSampleImages,eligible,apply});
})(typeof window!=='undefined'?window:globalThis);
