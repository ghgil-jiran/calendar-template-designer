(function(root){
 const POLICY_SCHEMA='template-user-editing.v1';
 const ACTIONS=['move','resize','rotate','color','replaceImage','imageFit','delete','duplicate','layer','content'];
 const ADDITIONS=['image','text'];
 const USER_ADDED=Object.fromEntries(ACTIONS.map(key=>[key,true]));
 function isImage(item){return ['image','image-frame'].includes(item?.type)||item?.type==='semantic-object'&&(['school-logo','school-building','school-flower','school-tree','school-song'].includes(item.role)||Boolean(item.image))}
 function imageBinding(item){return item?.image?.binding||item?.binding||''}
 function managedImage(item){return imageBinding(item)==='school.profile.logo'||item?.role==='school-logo'||(item?.replacementPolicy||item?.image?.replacementPolicy)==='managed-school-asset'}
 function imageReplaceable(item){
  if(!isImage(item)||managedImage(item))return false;
  if(item.permissions?.replaceImage===false||item.userReplaceable===false||item.replaceable===false)return false;
  if(item.permissions?.replaceImage===true||item.userReplaceable===true||item.replaceable===true)return true;
  const binding=imageBinding(item);
  return (item.mediaPurpose||item.image?.mediaPurpose)==='user-replaceable-photo'||(item.replacementPolicy||item.image?.replacementPolicy)==='replace-source-preserve-frame'||/^monthlyImages\./.test(binding)||['assets.coverPhoto','assets.endPhoto'].includes(binding);
 }
 function normalizeElement(item){
  if(!item||typeof item!=='object')return item;
  const previous=item.permissions||{},replace=imageReplaceable(item),permissions={...previous};
  const protectedPlacement=item.userEditingSchemaVersion!==POLICY_SCHEMA&&(item.locked===true||item.selectable===false);
  for(const key of ACTIONS)permissions[key]=typeof previous[key]==='boolean'?previous[key]:false;
  if(protectedPlacement)for(const key of ['move','resize','rotate','color','delete','duplicate','layer'])permissions[key]=false;
  permissions.replaceImage=replace;
  permissions.imageFit=isImage(item)&&(typeof previous.imageFit==='boolean'?previous.imageFit:replace);
  if(isImage(item)&&typeof previous.content!=='boolean')permissions.content=replace;
  if(item.required===true)permissions.delete=false;
  item.permissions=permissions;
  if(isImage(item))item.userReplaceable=replace;
  item.userEditingSchemaVersion=POLICY_SCHEMA;
  for(const child of item.children||[])normalizeElement(child);
  return item;
 }
 function normalizeUserEditing(project){
  if(project?.format!=='acdl-project'||!project.template||!project.book||project.productionCorrection)return project;
  const old=project.template.userEditing||{},additions={};
  for(const key of ADDITIONS)additions[key]=old.additions?.[key]===true;
  project.template.userEditing={...old,schemaVersion:POLICY_SCHEMA,additions,userAddedPermissions:{...USER_ADDED},pageStructure:{add:false,delete:false,reorder:false,resize:false}};
  for(const page of project.book.pageInstances||[]){
   const prior=page.userEditing||{},overrides={};
   for(const key of ADDITIONS)if(typeof prior.additions?.[key]==='boolean')overrides[key]=prior.additions[key];
   page.userEditing={...prior,schemaVersion:POLICY_SCHEMA,additions:overrides};
  }
  for(const items of [...Object.values(project.template.masterElements||{}),...Object.values(project.book.elementsByPage||{})])for(const item of items||[])normalizeElement(item);
  return project;
 }
 // Presets are evaluated on export, leaving authored individual rights intact.
 const PRESETS=['individual','basic','minimal'];
 function preset(project){const value=project?.template?.userEditing?.preset;return PRESETS.includes(value)?value:'individual'}
 function bindings(item){return [item?.binding,item?.image?.binding,item?.bindingPattern,item?.targetBindingPattern,item?.sourceBinding].filter(value=>typeof value==='string')}
 const SCHOOL_BINDING=/^school\.(?:name|englishName|slogan|address|contacts|phone|fax|website|profile\.(?:logo|building|motto|song|tree|flower))(?:\.|$)/;
 function userPhoto(item){return isImage(item)&&!managedImage(item)&&((item.mediaPurpose||item.image?.mediaPurpose)==='user-replaceable-photo'||(item.replacementPolicy||item.image?.replacementPolicy)==='replace-source-preserve-frame'||bindings(item).some(value=>/^(?:monthlyImages\.|calendar\.monthlyImages\.)/.test(value)||['assets.coverPhoto','assets.endPhoto','school.profile.building'].includes(value)))}
 function userLinked(item){
  if(!item||['calendar','calendar-grid','year-calendar','mini-calendar','month-date-strip','monthly-schedule','planner-daily','monthly-quote'].includes(item.type))return false;
  if(bindings(item).some(value=>/^(?:calendar\.(?!monthlyImages\.)|monthlyQuotes\.)/.test(value))||item.metadata?.coverYearPart)return false;
  if(item.role==='graphic-package-background'||item.graphicSource?.pdfSource)return false;
  return bindings(item).some(value=>SCHOOL_BINDING.test(value))||userPhoto(item)||['school-name','school-english-name','school-slogan','school-address','school-contact','school-contacts','school-website','school-logo','school-building','school-motto','school-song','school-tree','school-flower'].includes(item.role);
 }
 function pageElements(project,page){const key=Object.hasOwn(project?.book?.elementsByPage||{},page?.id)?page.id:page?.sourcePageId;return [...(project?.template?.masterElements?.[page?.masterId]||[]),...(project?.book?.elementsByPage?.[key]||[])]}
 function pageContext(project,page){
  const role=page?.surfaceRole||page?.role||'',spec=project?.template?.settings?.aiDesignSpec||{},settings=spec.pageSettings||{};
  const key=role==='cover-front'?'cover':role==='cover-back'?'cover-inside':role;
  const composition=settings.roleCompositions?.[key]||{},divider=spec.dividerPages?.[page?.sourcePageId||page?.id]||{};
  const purpose=page?.contentPurpose||page?.semanticPageRole||divider.purpose||composition.typeId||'';
  return {role,purpose,mode:settings.monthBackMediaMode||settings.monthBackComposition?.mediaMode||'',elements:pageElements(project,page)};
 }
 function eligiblePage(project,page){
  const mode=preset(project);if(mode==='individual')return false;
  const context=pageContext(project,page),{role,purpose,elements}=context;
  if(['cover-front','back-cover-front','back-cover-back'].includes(role))return true;
  if(role==='monthly-back')return !['template-design','school-asset'].includes(context.mode)&&elements.some(userPhoto);
  return mode==='basic'&&(role==='cover-back'||/^(front|rear)-insert-(front|back)$/.test(role))&&purpose==='school-symbols';
 }
 function effectivePermissions(project,page,item){
  if(preset(project)==='individual')return {...item?.permissions};
  const rights=Object.fromEntries(ACTIONS.map(key=>[key,false]));
  const themePhoto=item?.themeOrigin?.mediaPurpose==='user-replaceable-photo'&&userPhoto(item);
  const themeReplace=themePhoto&&item.permissions?.replaceImage===true&&item.userReplaceable!==false&&item.customerEditingRestrictions?.replaceImage!==false;
  // Explicit TC photo slots can accept photos on annual/inside pages as well.
  // Do not grant other page/object rights or bypass an explicit author restriction.
  if(!eligiblePage(project,page)||!userLinked(item)){
   if(themeReplace){rights.replaceImage=true;rights.imageFit=item.permissions?.imageFit===true&&item.customerEditingRestrictions?.imageFit!==false;}
   return rights;
  }
  if(pageContext(project,page).role!=='monthly-back'){rights.move=true;rights.resize=true;}
  // Crop/fit is inside the fixed photo frame; no frame geometry is changed.
  if(userPhoto(item)){rights.replaceImage=themePhoto?themeReplace:true;rights.imageFit=themePhoto?themeReplace&&item.permissions?.imageFit===true&&item.customerEditingRestrictions?.imageFit!==false:true;}
  return rights;
 }
 function effectiveAdditions(project,page){if(preset(project)!=='individual'){const allowed=eligiblePage(project,page);return {image:allowed,text:allowed}}return Object.fromEntries(ADDITIONS.map(key=>[key,typeof page?.userEditing?.additions?.[key]==='boolean'?page.userEditing.additions[key]:project?.template?.userEditing?.additions?.[key]===true]))}
 root.ACDLUserEditingPolicy=Object.freeze({schemaVersion:POLICY_SCHEMA,actions:Object.freeze(ACTIONS),isImage,managedImage,normalizeElement,normalizeProject:normalizeUserEditing,preset,userLinked,userPhoto,eligiblePage,effectivePermissions,effectiveAdditions});
 // Copy JSON-compatible containers without materializing one enormous string.
 // Image strings are immutable and may safely share their existing storage.
 function copyData(value,ancestors=new Set(),key=''){
  if(value&&typeof value.toJSON==='function')value=value.toJSON(key);
  if(value===null||typeof value==='string'||typeof value==='boolean')return value;
  if(typeof value==='number')return Number.isFinite(value)?value:null;
  if(typeof value==='bigint')throw new TypeError('BigInt is not JSON-compatible');
  if(typeof value!=='object')return undefined;
  if(ancestors.has(value))throw new TypeError('Circular project data');
  ancestors.add(value);
  let result;
  if(Array.isArray(value))result=Array.from(value,(item,index)=>copyData(item,ancestors,String(index))??null);
  else result=Object.fromEntries(Object.keys(value).flatMap(k=>{const v=copyData(value[k],ancestors,k);return v===undefined?[]:[[k,v]]}));
  ancestors.delete(value);return result;
 }
 function normalizedCopy(project){const copy=copyData(project);root.ACDLPageObjectModel?.normalizeProject(copy);root.ACDLSharedCalendarAnnotations?.normalizeProject(copy);return normalizeUserEditing(copy)}
 function serialize(project){return JSON.stringify(normalizedCopy(project))}
 function deserialize(text){const project=JSON.parse(text);root.ACDLPageObjectModel?.normalizeProject(project);root.ACDLSharedCalendarAnnotations?.normalizeProject(project);return normalizeUserEditing(project)}
 function clone(project){return normalizedCopy(project)}
 // Compact the dirty-state fingerprint before JSON serialization. Keep only
 // the previous call's string fingerprints so removed large photos are released.
 let stringHashes=new Map();
 function hash(project){
  const next=new Map();
  function fingerprint(value){if(next.has(value))return next.get(value);let result=stringHashes.get(value);if(!result){let a=2166136261,b=0x9e3779b9;for(let i=0;i<value.length;i++){const c=value.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,31)+c)|0}result=['acdl-large-string',value.length,a>>>0,b>>>0]}next.set(value,result);return result}
  const result=JSON.stringify(normalizedCopy(project),(_key,value)=>typeof value==='string'&&value.length>512?fingerprint(value):value);stringHashes=next;return result;
 }
 async function writeRecoveryFile(project,writable){
  const strings=[],ids=new Map();
  const encode=value=>{if(typeof value==='string'&&value.length>262144){if(!ids.has(value)){ids.set(value,strings.length);strings.push(value)}return {$acdlRecoveryString:ids.get(value)}}if(Array.isArray(value))return value.map(encode);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,encode(v)]));return value};
  const document=encode(copyData(project));
  await writable.write(JSON.stringify({format:'acdl-recovery-v1',document,strings:strings.length})+'\n');
  for(let id=0;id<strings.length;id++)for(let offset=0;offset<strings[id].length;offset+=1048576)await writable.write(JSON.stringify({id,value:strings[id].slice(offset,offset+1048576)})+'\n');
  await writable.write(JSON.stringify({complete:true})+'\n');
 }
 async function readRecoveryFile(file,{onProgress}={}){
  const reader=file.stream().getReader(),decoder=new TextDecoder();let bytes=0,lastReport=0;
  const total=Number(file.size)||0;
  const report=()=>onProgress?.({phase:'file-read',completed:bytes,total});
  report();
  let buffer='',header=null,complete=false,lastId=-1;const parts=[];
  function line(raw){
   if(!raw.trim())return;
   const row=JSON.parse(raw);
   if(!header){if(row.format!=='acdl-recovery-v1'||!Number.isSafeInteger(row.strings)||row.strings<0||!row.document)throw Error('잘못된 복구 파일입니다.');header=row;return}
   if(complete)throw Error('복구 파일에 추가 데이터가 있습니다.');
   if(row.complete===true){complete=true;return}
   if(!Number.isInteger(row.id)||row.id<0||row.id>=header.strings||row.id<lastId||row.id>lastId+1||typeof row.value!=='string'||!row.value.length)throw Error('복구 파일 이미지 데이터가 손상되었습니다.');
   if(row.id!==lastId){parts.push([]);lastId=row.id}parts[row.id].push(row.value);
  }
  function consume(text){buffer+=text;let index;while((index=buffer.indexOf('\n'))>=0){line(buffer.slice(0,index));buffer=buffer.slice(index+1)}}
  try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;consume(decoder.decode(value,{stream:true}));if(bytes-lastReport>=Math.max(1048576,total/100)){lastReport=bytes;report()}}consume(decoder.decode());if(buffer.trim())line(buffer)}finally{reader.releaseLock()}
  report();
  if(!header||!complete||parts.length!==header.strings)throw Error('복구 파일 기록이 완료되지 않았습니다.');
  const strings=parts.map(chunks=>{const value=chunks.join('');chunks.length=0;return value});
  const decode=value=>{if(Array.isArray(value))return value.map(decode);if(value&&typeof value==='object'){if(Object.hasOwn(value,'$acdlRecoveryString')){const id=value.$acdlRecoveryString;if(Object.keys(value).length!==1||!Number.isInteger(id)||id<0||id>=strings.length)throw Error('복구 파일 이미지 참조가 잘못되었습니다.');return strings[id]}return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decode(v)]))}return value};
  const project=decode(header.document);if(project.format!=='acdl-project'||!project.book||!project.settings)throw Error('올바른 달력 복구 파일이 아닙니다.');return project;
 }
 // Recovery is always a new independent draft: never send the original
 // library identity or publishing state back to the save endpoint.
 function createRecoveryDraft(source,{owned=false}={}){
  const draft=owned?source:copyData(source);const template=draft.template||={};
  const originalId=template.remoteId||template.id||null;
  const originalVersion=Number(template.remoteVersionNumber)||null;
  const originalName=template.metadata?.name||'달력';
  template.id=null;delete template.remoteId;delete template.remoteStableKey;delete template.remoteVersionNumber;
  delete template.publishing;delete template.savedPagePreviews;
  template.recoverySource={templateId:originalId,version:originalVersion};
  template.librarySource='local';template.libraryScope='custom';
  template.metadata={...(template.metadata||{}),name:'복구 검증용 · '+originalName,state:'draft',isStandard:false};
  return draft;
 }
 function createRecoveryRecord(project,selectedPageId,options={}){
  const compact=typeof options.compact==="function"?options.compact:value=>value;
  const now=typeof options.now==="function"?options.now:()=>new Date();
  return {id:"latest",project:compact(project),selectedPageId:selectedPageId||null,updatedAt:now().toISOString()}
 }
 root.ACDLPersistenceProject=Object.freeze({serialize,deserialize,clone,hash,copyData,writeRecoveryFile,readRecoveryFile,createRecoveryDraft,createRecoveryRecord})
})(typeof window!=="undefined"?window:globalThis);

