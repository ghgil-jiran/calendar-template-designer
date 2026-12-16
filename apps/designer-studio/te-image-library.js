/* Template authoring image library. No new persisted schema: it joins existing asset stores. */
(function(root){
 const schoolRoles=Object.freeze({'school-logo':'logo','school-building':'building','school-song':'song','school-tree':'tree','school-flower':'flower'});
 const schoolNames={logo:'교표',building:'학교 전경',song:'교가',tree:'교목',flower:'교화'};
 const backgrounds=new Set(['graphic-package-background','graphic-library-background','ai-design-background','background-decoration']);
 const MIME='application/x-acdl-template-photo';
 const keyOf=role=>schoolRoles[role]||null;
 function entries(project,tab){
  const resources=project?.template?.resources||{};
  if(tab==='sample')return (resources.assets||[]).filter(a=>a?.origin==='editor-monthly-photo'&&a.id&&a.src).map(a=>({...a,category:'sample',name:a.alt||a.name||'샘플 이미지',thumbnail:a.previewSrc||a.src}));
  const assets=(resources.sampleAssets||[]).filter(a=>a?.id&&(a.image||a.src)).map(a=>({...a,category:'school',name:a.name||schoolNames[keyOf(a.role)]||'학교 이미지',src:a.image||a.src,thumbnail:a.previewSrc||a.image||a.src}));
  const profile=project?.book?.school?.profile||{};
  for(const [role,key] of Object.entries(schoolRoles)){
   const value=profile[key];if(!value?.image||assets.some(a=>a.role===role))continue;
   assets.push({id:value.assetId||'school.profile.'+key,role,category:'school',name:value.name||schoolNames[key],src:value.image,thumbnail:value.image});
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
 root.ACDLTEImageLibrary=Object.freeze({MIME,entries,find,schoolKey,eligible,apply});
})(typeof window!=='undefined'?window:globalThis);
