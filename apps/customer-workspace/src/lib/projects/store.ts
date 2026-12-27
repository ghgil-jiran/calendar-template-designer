import {assetDigest,assetKey,uniqueAsset,quotaMessage} from './blob-storage.ts';
import {createImageBudget,MAX_PROJECT_IMAGE_BYTES,MAX_TEMPLATE_IMAGE_BYTES,MAX_CUSTOMER_PHOTO_BYTES} from './image-budget.ts';
import {preserveOriginals,restoreOriginal,type OriginalReference} from './originals.ts';
import {schoolInformationFields,normalizeSchoolVisibility} from '../api/school-visibility.ts';
import {applyEditor,type EditorState} from '../editor/session.ts';
import type {TemplateCard,SchoolInput,ScheduleEvent,PhotoAssignment,PhotoInputMode,PhotoCategory,PhotoSelections} from '@/lib/api/contracts';
import {assertNativeProject,applyMaterials,type NativeProject} from '../materials/native-project.ts';
export const PROJECT_SCHEMA='customer-local-project.v1';
const DATABASE='school-calendar-customer-projects',VERSION=2,MAX_BYTES=MAX_PROJECT_IMAGE_BYTES;
export type ResumeStep='school'|'schedule'|'photos'|'input-review'|'editor';
export type InputPhoto={id:string;file:File;url:string;width:number;height:number;category?:PhotoCategory};
export type PaperEdits=Record<string,{version:number;state?:EditorState}>;
export type ProjectDraft={id?:string;revision?:number;name:string;template:TemplateCard;source:NativeProject|null;school:SchoolInput;events:ScheduleEvent[];photos:InputPhoto[];assignments:Record<string,PhotoAssignment>;step:ResumeStep;photoMode?:PhotoInputMode;photoPageId?:string;photoSelections?:PhotoSelections;editorState?:EditorState;paperEdits?:PaperEdits};
export type StoredPhoto={id:string;fileId:string;name:string;type:string;lastModified:number;width:number;height:number;size:number;category?:PhotoCategory};
export type ProjectRecord={receiptNumber?:string;originals?:OriginalReference;schemaVersion:typeof PROJECT_SCHEMA;id:string;revision:number;name:string;createdAt:string;updatedAt:string;template:TemplateCard;source:NativeProject|null;appliedProject?:NativeProject|null;editorState?:EditorState;paperEdits?:PaperEdits;bindingVersion?:2|3|4|5;photoMode?:PhotoInputMode;photoPageId?:string;photoSelections?:Record<string,{photoId:string}|null>;school:SchoolInput;events:ScheduleEvent[];photos:StoredPhoto[];assignments:Record<string,{photoId:string}>;step:ResumeStep;byteSize:number};
export type ProjectSummary=Pick<ProjectRecord,'id'|'name'|'revision'|'receiptNumber'|'createdAt'|'updatedAt'|'byteSize'|'step'>&{templateName:string;photoCount:number;eventCount:number;bindingState?:'applied'|'input-only'};
export type StoredFile={key:string;projectId:string;id:string;kind:'photo'|'template-image';blob:Blob;name:string;type:string;lastModified:number};
export type Snapshot={record:ProjectRecord;files:StoredFile[]};
type FileReference=Omit<StoredFile,'blob'>&{assetKey:string};
type PersistedFile=StoredFile|FileReference;
type SharedAsset={key:string;blob:Blob};
const IMAGE_KEYS=new Set(['src','image','dataUrl','imageUrl','coverUrl','largeImageUrl','previewSrc','thumbnailUrl','previewUrl','layoutImageSrc']);
const PREFIX='customer-local-image://';
const isId=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
let databasePromise:Promise<IDBDatabase>|undefined;
function database(){
 if(typeof indexedDB==='undefined')return Promise.reject(Error('이 브라우저에서 저장 공간을 사용할 수 없어요. 백업 파일로 보관해 주세요.'));
 if(!databasePromise)databasePromise=new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open(DATABASE,VERSION);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('projects'))db.createObjectStore('projects',{keyPath:'id'});if(!db.objectStoreNames.contains('summaries'))db.createObjectStore('summaries',{keyPath:'id'});const files=db.objectStoreNames.contains('files')?request.transaction!.objectStore('files'):db.createObjectStore('files',{keyPath:'key'});if(!files.indexNames.contains('projectId'))files.createIndex('projectId','projectId');if(!files.indexNames.contains('assetKey'))files.createIndex('assetKey','assetKey');if(!db.objectStoreNames.contains('assets'))db.createObjectStore('assets',{keyPath:'key'});};request.onerror=()=>{databasePromise=undefined;reject(Error('브라우저 저장 공간을 열지 못했어요. 개인정보 보호 설정을 확인해 주세요.'));};request.onblocked=()=>{databasePromise=undefined;reject(Error('다른 탭을 닫고 다시 저장해 주세요.'));};request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();databasePromise=undefined;};resolve(db);};});
 return databasePromise;
}
const result=<T,>(request:IDBRequest<T>)=>new Promise<T>((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||Error('저장 내용을 읽지 못했어요.'));});
export function projectSummary(r:ProjectRecord):ProjectSummary{return {id:r.id,name:r.name,receiptNumber:r.receiptNumber,revision:r.revision,createdAt:r.createdAt,updatedAt:r.updatedAt,byteSize:r.byteSize,step:r.step,templateName:r.template.name,photoCount:r.photos.length,eventCount:r.events.length,bindingState:r.appliedProject?'applied':'input-only'};}
export async function listLocalProjects(){const db=await database();return (await result(db.transaction('summaries','readonly').objectStore('summaries').getAll()) as ProjectSummary[]).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
function mapValues(value:unknown,convert:(value:string,key:string)=>string,key=''):unknown{
 if(typeof value==='string')return convert(value,key);if(Array.isArray(value))return value.map(item=>mapValues(item,convert,key));if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,mapValues(v,convert,k)]));return value;
}
function visitValues(value:unknown,visit:(value:string,key:string)=>unknown,key=''):void{
 if(typeof value==='string'){visit(value,key);return;}if(Array.isArray(value)){value.forEach(item=>visitValues(item,visit,key));return;}if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))visitValues(v,visit,k);
}
function validateRecord(r:ProjectRecord){
 if(r?.photoPageId!==undefined&&(typeof r.photoPageId!=='string'||r.photoPageId.length>200))throw Error('사진 페이지 정보를 확인해 주세요.');
 if(r?.bindingVersion!==undefined&&![2,3,4,5].includes(r.bindingVersion))throw Error('지원하지 않는 반영본 버전이에요.');
 if(r?.photoMode&&!['collect','assign'].includes(r.photoMode))throw Error('사진 입력 방식을 확인해 주세요.');
 if(!r||r.schemaVersion!==PROJECT_SCHEMA||!isId(r.id)||!Number.isInteger(r.revision)||r.revision<1||typeof r.name!=='string'||!r.name.trim()||r.name.length>120||!['school','schedule','photos','input-review','editor'].includes(r.step))throw Error('지원하는 프로젝트 백업이 아니에요.');
 if(!r.template||typeof r.template.id!=='string'||typeof r.template.name!=='string'||!['reference','shared-example','published','imported'].includes(r.template.previewKind)||!Number.isFinite(r.template.version)||!Array.isArray(r.template.pages)||!r.template.pages.length||r.template.pages.length>100||r.template.pages.some(p=>typeof p.label!=='string'||!Number.isInteger(p.number))||!Array.isArray(r.template.fields)||r.template.fields.length>100||!Array.isArray(r.template.composition)||r.template.composition.some(p=>typeof p.label!=='string'||!Number.isFinite(p.count))||!Number.isFinite(r.template.widthMm)||!Number.isFinite(r.template.heightMm)||r.template.widthMm<=0||r.template.heightMm<=0||!r.school||!r.school.values||Array.isArray(r.school.values)||!Array.isArray(r.school.hidden)||!Array.isArray(r.events)||r.events.length>2000||!Array.isArray(r.photos)||r.photos.length>50||!r.assignments||!Number.isFinite(r.byteSize)||r.byteSize<0||!Number.isFinite(Date.parse(r.createdAt))||!Number.isFinite(Date.parse(r.updatedAt)))throw Error('프로젝트의 입력 구성을 확인해 주세요.');
 if(r.school.omitEmptyContacts!==undefined&&typeof r.school.omitEmptyContacts!=='boolean')throw Error('연락처 표시 설정을 확인해 주세요.');
 if(r.school.calendarDisplay&&(['includeHolidays','includeAnniversaries','includeSolarTerms','includeLunar'].some(key=>!Object.prototype.hasOwnProperty.call(r.school.calendarDisplay,key))||Object.entries(r.school.calendarDisplay).some(([key,value])=>!['includeHolidays','includeAnniversaries','includeSolarTerms','includeLunar','hideKoreanSubstituteHolidays'].includes(key)||typeof value!=='boolean')))throw Error('달력 표시 설정을 확인해 주세요.');
 const safeBinding=/^school\.(?:name|englishName|slogan|address|phone|academicPhone|adminPhone|fax|website|contacts\.\d{1,3}\.(?:phone|fax|value)|profile\.(?:motto|song|tree|flower)\.(?:name|description))$/;
 for(const f of r.template.fields)if(typeof f.key!=='string'||typeof f.label!=='string'||!['basic','contact','symbol'].includes(f.group)||!Number.isInteger(f.maxLength)||f.maxLength<1||f.maxLength>10000||typeof f.required!=='boolean'||typeof f.allowHide!=='boolean'||['__proto__','constructor','prototype'].includes(f.key)||f.binding&&!safeBinding.test(f.binding))throw Error('프로젝트의 학교 정보 연결 항목을 확인해 주세요.');
 if(Object.values(r.school.values).some(v=>typeof v!=='string'||v.length>10000)||r.school.hidden.some(v=>typeof v!=='string')||r.events.some(e=>typeof e.id!=='string'||typeof e.title!=='string'||e.title.length>200||typeof e.startDate!=='string'||typeof e.endDate!=='string'))throw Error('프로젝트 입력 내용이 올바르지 않아요.');
 if(r.editorState&&!r.source)throw Error('편집 원본이 없어요.');
 if(r.source)assertNativeProject(r.source);
 if(r.appliedProject){assertNativeProject(r.appliedProject);if(!r.source)throw Error('반영한 템플릿 원본이 없어요.');}
 if(['published','imported'].includes(r.template.previewKind)&&!r.source)throw Error('템플릿 원본을 불러온 뒤 저장해 주세요.');
 const photoIds=new Set(r.photos.map(p=>p.id));if(photoIds.size!==r.photos.length||r.photos.some(p=>(p.category!==undefined&&!['school','monthly','both'].includes(p.category))||!isId(p.id)||!isId(p.fileId)||!['image/jpeg','image/png','image/webp'].includes(p.type)||!Number.isFinite(p.size)||p.size<=0||p.size>25*1024*1024||!Number.isFinite(p.width)||!Number.isFinite(p.height)||p.width<=0||p.height<=0))throw Error('사진 원본 정보를 확인해 주세요.');
 if(r.photoSelections&&Object.values(r.photoSelections).some(a=>a!==null&&(!a||!photoIds.has(a.photoId))))throw Error('적용 대기 사진 원본을 확인해 주세요.');
 if(Object.values(r.assignments).some(a=>!a||!photoIds.has(a.photoId)))throw Error('사진 배정 정보가 원본과 맞지 않아요.');
}
function validateSnapshot(s:Snapshot){validateRecord(s.record);if(!Array.isArray(s.files)||s.files.length>700)throw Error('프로젝트 이미지가 너무 많아요.');const ids=new Set<string>();let total=0;for(const f of s.files){if(!f||!isId(f.id)||f.projectId!==s.record.id||f.key!==`${f.projectId}:${f.id}`||ids.has(f.id)||!(f.blob instanceof Blob)||!f.blob.size||typeof f.type!=='string'||!f.type.startsWith('image/')||!['photo','template-image'].includes(f.kind))throw Error('프로젝트 이미지 파일을 확인해 주세요.');ids.add(f.id);if(f.blob.size>(f.kind==='photo'?MAX_CUSTOMER_PHOTO_BYTES:MAX_TEMPLATE_IMAGE_BYTES))throw Error('이미지 한 장의 용량이 너무 커요.');total+=f.blob.size;}if(total>MAX_BYTES)throw Error('프로젝트 파일 합계가 350MB를 초과해요.');for(const p of s.record.photos){const f=s.files.find(f=>f.id===p.fileId);if(!f||f.kind!=='photo'||f.blob.size!==p.size||f.type!==p.type)throw Error('사진 원본 파일이 누락됐어요.');}
 if(s.record.editorState)appliedDocument(s.record);
 if((s.record.editorState||Boolean(s.record.bindingVersion))&&s.record.appliedProject&&JSON.stringify(s.record.appliedProject)!==JSON.stringify(appliedDocument(s.record)))throw Error('템플릿 반영본과 입력 내용이 맞지 않아요. 원본 백업을 다시 선택해 주세요.');
 visitValues([s.record.source,s.record.template,s.record.appliedProject],v=>{if(v.startsWith(PREFIX)&&!ids.has(v.slice(PREFIX.length)))throw Error('템플릿 이미지가 누락됐어요.');return v;});
}
function appliedDocument(record:ProjectRecord){
 if(!record.source)return null;
 const assets=record.photos.map(p=>({id:p.id,url:PREFIX+p.fileId}));
 const base=applyMaterials(record.source,record.template.fields,record.school,record.events,Object.fromEntries(Object.entries(record.assignments).map(([slot,a])=>{const photo=assets.find(p=>p.id===a.photoId);if(!photo)throw Error('배정한 사진 원본이 없어요.');return [slot,{photoId:a.photoId,url:photo.url}];})),record.bindingVersion||2);
 return record.editorState?applyEditor(base,record.editorState,assets):base;
}
export async function prepareSnapshot(draft:ProjectDraft,templateImageCache?:Map<string,Blob>):Promise<Snapshot>{
 if(draft.photoMode&&!['collect','assign'].includes(draft.photoMode))throw Error('사진 입력 방식을 확인해 주세요.');
 const id=draft.id||crypto.randomUUID(),now=new Date().toISOString(),files:StoredFile[]=[],replacements=new Map<string,string>(),urls=new Set<string>();
 const collect=(v:string,k:string)=>{if((IMAGE_KEYS.has(k)||/^\d{4}-\d{2}$/.test(k))&&/^(?:https?:\/\/|blob:|data:image\/|\/api\/workspace\/previews\/)/i.test(v)&&!(/\.pdf(?:[?#]|$)/i.test(v)))urls.add(v);return v;};
 // Pin full-size review previews as well as thumbnails, so later deployments cannot change this project's images.
 const template=structuredClone(draft.template);template.pages=template.pages.map(p=>({...p,largeImageUrl:p.largeImageUrl||(p.imageUrl?.startsWith('/api/workspace/previews/')?p.imageUrl+'?size=large':p.imageUrl)}));
 visitValues([template,draft.source],collect);
 // User originals are kept once; every applied image reference uses that same durable file.
 for(const photo of draft.photos)urls.delete(photo.url);if(urls.size>600)throw Error('템플릿 이미지가 너무 많아요.');
 const pending=[...urls],loaded=new Map<string,Blob>(),unique=new Map<string,string>();
 let next=0;const budget=createImageBudget(draft.photos.reduce((sum,photo)=>sum+photo.file.size,0));
 await Promise.all(Array.from({length:Math.min(4,pending.length)},async()=>{
  while(next<pending.length){
   const url=pending[next++];
   let blob=templateImageCache?.get(url);
   if(!blob){
    let response:Response;
    try{response=await fetch(url,{signal:AbortSignal.timeout(30000)});}catch{throw Error('템플릿 이미지를 보관하지 못했어요. 인터넷 연결을 확인하고 다시 저장해 주세요.');}
    if(!response.ok)throw Error('템플릿 이미지 주소가 만료됐거나 연결되지 않았어요. 디자인을 다시 선택한 뒤 저장해 주세요.');
    blob=await response.blob();
   }
   if(!blob.type.startsWith('image/')||!blob.size||blob.size>MAX_TEMPLATE_IMAGE_BYTES)throw Error('템플릿 이미지 형식이나 용량을 확인해 주세요.');
   const key=await assetKey(blob);
   const fileId=uniqueAsset(unique,key,()=>{budget.add(blob.size);const fileId=crypto.randomUUID();files.push({key:`${id}:${fileId}`,projectId:id,id:fileId,kind:'template-image',blob:blob!,name:'템플릿 이미지',type:blob!.type,lastModified:0});return fileId;});
   replacements.set(url,PREFIX+fileId);
   loaded.set(url,blob);
  }
 }));

 const photos:StoredPhoto[]=draft.photos.map(photo=>{const fileId=crypto.randomUUID();replacements.set(photo.url,PREFIX+fileId);files.push({key:`${id}:${fileId}`,projectId:id,id:fileId,kind:'photo',blob:photo.file,name:photo.file.name,type:photo.file.type,lastModified:photo.file.lastModified});return {id:photo.id,fileId,name:photo.file.name,type:photo.file.type,lastModified:photo.file.lastModified,width:photo.width,height:photo.height,size:photo.file.size,category:photo.category};});
 const replace=(v:string)=>replacements.get(v)||v;
 const record:ProjectRecord={schemaVersion:PROJECT_SCHEMA,id,revision:(draft.revision||0)+1,name:draft.name.trim().slice(0,120)||'우리 학교 달력',createdAt:now,updatedAt:now,template:mapValues(template,replace) as TemplateCard,source:mapValues(draft.source,replace) as NativeProject|null,school:structuredClone(draft.school),events:structuredClone(draft.events),photos,assignments:Object.fromEntries(Object.entries(draft.assignments).map(([slot,a])=>[slot,{photoId:a.photoId}])),step:draft.step,editorState:draft.editorState?structuredClone(draft.editorState):undefined,paperEdits:draft.paperEdits?structuredClone(draft.paperEdits):undefined,bindingVersion:5,photoMode:draft.photoMode||'assign',photoPageId:draft.photoPageId||undefined,photoSelections:Object.fromEntries(Object.entries(draft.photoSelections||{}).map(([slot,a])=>[slot,a?{photoId:a.photoId}:null])),byteSize:files.reduce((sum,f)=>sum+f.blob.size,0)};
 record.template.fields=schoolInformationFields(record.template.fields);record.school=normalizeSchoolVisibility(record.template.fields,record.school);
 record.appliedProject=appliedDocument(record);
 const snapshot={record,files};validateSnapshot(snapshot);
 if(templateImageCache){templateImageCache.clear();for(const [url,blob] of loaded)templateImageCache.set(url,blob);}
 return snapshot;
}
// Store immutable binary assets once across saved projects and their recovery snapshots.
// Existing v1 inline Blob records remain readable, with no background migration or deletion.
function releaseUnusedAssets(files:IDBObjectStore,assets:IDBObjectStore,keys:Set<string>){
 for(const key of keys){const count=files.index('assetKey').count(IDBKeyRange.only(key));count.onsuccess=()=>{if(count.result===0)assets.delete(key);};}
}
export async function writeSnapshot(snapshot:Snapshot,expectedRevision:number|null,temporary=false):Promise<ProjectRecord>{
 validateSnapshot(snapshot);const db=await database(),r=snapshot.record;
 const previous=await result<ProjectRecord|undefined>(db.transaction('projects','readonly').objectStore('projects').get(r.id));
 if(expectedRevision===null?Boolean(previous):!previous||previous.revision!==expectedRevision)throw Error('다른 창에서 이 프로젝트가 변경됐어요. 다시 열어 주세요.');
 if(!temporary)r.originals=await preserveOriginals(snapshot.files,previous?.originals||r.originals);
 const shared=new Map<string,Blob>(),references:FileReference[]=[];
 for(const {blob,...file} of snapshot.files){const key=await assetKey(blob);shared.set(key,blob);references.push({...file,assetKey:key});}
 let pendingBytes=[...shared.values()].reduce((sum,blob)=>sum+blob.size,0);
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['projects','files','summaries','assets'],'readwrite'),projects=tx.objectStore('projects'),files=tx.objectStore('files'),assets=tx.objectStore('assets');
  let problem='저장하지 못했어요. 브라우저의 저장 공간을 확인해 주세요.';
  tx.oncomplete=()=>{resolve(r);void logStorage('saved');};
  const logStorage=async(status:string)=>{try{const estimate=await navigator.storage?.estimate();console.info('[customer-storage]',{status,temporary,logicalBytes:r.byteSize,uniqueBytes:[...shared.values()].reduce((n,b)=>n+b.size,0),newAssetBytes:Math.max(0,pendingBytes),fileCount:references.length,uniqueAssets:shared.size,quota:estimate?.quota,usage:estimate?.usage});}catch{}};
  tx.onabort=()=>{void logStorage('aborted');if(tx.error?.name==='QuotaExceededError'){void quotaMessage(Math.max(0,pendingBytes),typeof navigator==='undefined'?undefined:navigator.storage).then(message=>reject(Error(message)));}else reject(Error(problem));};
  const request=projects.get(r.id);request.onsuccess=()=>{
   const current=request.result as ProjectRecord|undefined;
   if(expectedRevision===null?Boolean(current):!current||current.revision!==expectedRevision){problem='다른 창에서 이 프로젝트가 변경됐거나 삭제됐어요. 현재 내용은 백업한 뒤 내 프로젝트에서 다시 열어 주세요.';tx.abort();return;}
   if(current)r.createdAt=current.createdAt;
   const obsolete=new Set<string>(),cursor=files.index('projectId').openCursor(IDBKeyRange.only(r.id));
   cursor.onsuccess=()=>{const item=cursor.result;if(item){const old=item.value as PersistedFile;if('assetKey' in old)obsolete.add(old.assetKey);item.delete();item.continue();return;}
    try{
     for(const [key,blob] of shared){const exists=assets.getKey(key);exists.onsuccess=()=>{if(exists.result===undefined)assets.put({key,blob});else pendingBytes-=blob.size;};}
     references.forEach(file=>files.put(file));
     projects.put(r);if(!temporary)tx.objectStore('summaries').put(projectSummary(r));
     releaseUnusedAssets(files,assets,obsolete);
    }catch{problem='이미지 파일을 저장하지 못했어요. 이전 저장본은 유지됩니다.';tx.abort();}
   };
  };
 });
}
export async function readSnapshot(id:string):Promise<Snapshot>{if(!isId(id))throw Error('프로젝트를 찾을 수 없어요.');const db=await database(),tx=db.transaction(['projects','files','assets'],'readonly'),[record,entries]=await Promise.all([result(tx.objectStore('projects').get(id)),result<PersistedFile[]>(tx.objectStore('files').index('projectId').getAll(IDBKeyRange.only(id)))]);if(!record)throw Error('프로젝트가 삭제됐거나 다른 주소에 저장돼 있어요.');const r=record as ProjectRecord;
 const assets=tx.objectStore('assets'),pending=new Map<string,Promise<SharedAsset|undefined>>();
 const stored=await Promise.all(entries.map(async file=>{if(!('assetKey' in file))return file;const {assetKey:key,...metadata}=file;let asset=pending.get(key);if(!asset){asset=result<SharedAsset|undefined>(assets.get(key));pending.set(key,asset);}const value=await asset;if(!value||!(value.blob instanceof Blob)){if(metadata.kind==='photo'&&r.originals)return null;throw Error('저장한 이미지 원본이 누락됐어요. 백업 파일을 확인해 주세요.');}return {...metadata,blob:value.blob};}));
 const available=stored.filter((file):file is StoredFile=>file!==null);
 if(r.originals){for(const photo of r.photos){const meta=r.originals.files[photo.fileId],index=available.findIndex(f=>f.id===photo.fileId),current=available[index];if(!meta)throw Error('사진 원본 복구 정보가 누락됐어요.');if(!current||current.blob.size!==meta.byteSize||await digest(current.blob)!==meta.sha256){const blob=await restoreOriginal(r.originals,photo.fileId),file:StoredFile={key:`${id}:${photo.fileId}`,projectId:id,id:photo.fileId,kind:'photo',blob,name:photo.name,type:photo.type,lastModified:photo.lastModified};if(index<0)available.push(file);else available[index]=file;}}}
 const snapshot={record:r,files:available};validateSnapshot(snapshot);return snapshot;}
export function hydrateSnapshot(snapshot:Snapshot){validateSnapshot(snapshot);const urls=new Map(snapshot.files.map(f=>[f.id,URL.createObjectURL(f.blob)])),replace=(v:string)=>v.startsWith(PREFIX)?urls.get(v.slice(PREFIX.length))!:v,r=snapshot.record;
 const photos:InputPhoto[]=r.photos.map(p=>({id:p.id,file:new File([snapshot.files.find(f=>f.id===p.fileId)!.blob],p.name,{type:p.type,lastModified:p.lastModified}),url:urls.get(p.fileId)!,width:p.width,height:p.height,category:p.category}));
 const assignments=Object.fromEntries(Object.entries(r.assignments).map(([slot,a])=>[slot,{photoId:a.photoId,url:photos.find(p=>p.id===a.photoId)!.url}]));
 const photoSelections:PhotoSelections=Object.fromEntries(Object.entries(r.photoSelections||{}).map(([slot,a])=>[slot,a?{photoId:a.photoId,url:photos.find(p=>p.id===a.photoId)!.url}:null]));
 return {record:r,photoSelections,template:mapValues(r.template,replace) as TemplateCard,source:mapValues(r.source,replace) as NativeProject|null,appliedProject:mapValues(r.appliedProject||null,replace) as NativeProject|null,photos,assignments,urls:[...urls.values()]};
}
export async function deleteLocalProject(id:string){if(!isId(id))throw Error('프로젝트를 찾을 수 없어요.');const db=await database();await new Promise<void>((resolve,reject)=>{const tx=db.transaction(['projects','files','summaries','assets'],'readwrite');tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error('삭제하지 못했어요. 다시 시도해 주세요.'));tx.objectStore('projects').delete(id);tx.objectStore('summaries').delete(id);const files=tx.objectStore('files'),assets=tx.objectStore('assets'),obsolete=new Set<string>(),cursor=files.index('projectId').openCursor(IDBKeyRange.only(id));cursor.onsuccess=()=>{const item=cursor.result;if(item){const file=item.value as PersistedFile;if('assetKey' in file)obsolete.add(file.assetKey);item.delete();item.continue();}else releaseUnusedAssets(files,assets,obsolete);};});}
const MAGIC=new TextEncoder().encode('ACDLLOCAL1\n');
const digest=assetDigest;
export async function backupFile(snapshot:Snapshot):Promise<Blob>{validateSnapshot(snapshot);const metadata=[];for(const {blob,...file} of snapshot.files)metadata.push({...file,size:blob.size,sha256:await digest(blob)});const manifest=new TextEncoder().encode(JSON.stringify({schemaVersion:'customer-project-backup.v1',record:snapshot.record,files:metadata}));if(manifest.length>32*1024*1024)throw Error('백업 정보가 너무 커요.');const length=new Uint8Array(4);new DataView(length.buffer).setUint32(0,manifest.length,true);return new Blob([MAGIC,length,manifest,...snapshot.files.map(f=>f.blob)],{type:'application/octet-stream'});}
export async function restoreBackup(file:File):Promise<Snapshot>{
 if(file.size<15||file.size>MAX_BYTES+32*1024*1024)throw Error('백업 파일의 크기를 확인해 주세요.');const prefix=new Uint8Array(await file.slice(0,MAGIC.length+4).arrayBuffer());if(!MAGIC.every((b,i)=>prefix[i]===b))throw Error('이 앱에서 내려받은 달력 백업 파일을 선택해 주세요.');const length=new DataView(prefix.buffer).getUint32(MAGIC.length,true);if(length>32*1024*1024||length<=0||MAGIC.length+4+length>file.size)throw Error('백업 파일이 손상됐어요.');
 let manifest;try{manifest=JSON.parse(await file.slice(MAGIC.length+4,MAGIC.length+4+length).text());}catch{throw Error('백업 내용을 읽지 못했어요.');}if(manifest?.schemaVersion!=='customer-project-backup.v1'||!Array.isArray(manifest.files)||manifest.files.length>700)throw Error('지원하는 백업 형식이 아니에요.');validateRecord(manifest.record);let offset=MAGIC.length+4+length;
 const files:StoredFile[]=manifest.files.map((f:StoredFile&{size:number})=>{if(!Number.isSafeInteger(f.size)||f.size<=0||offset+f.size>file.size)throw Error('사진 파일이 손상됐어요.');const blob=file.slice(offset,offset+f.size,f.type);offset+=f.size;return {...f,blob};});if(offset!==file.size)throw Error('백업 파일의 길이가 맞지 않아요.');validateSnapshot({record:manifest.record as ProjectRecord,files});for(let i=0;i<files.length;i++)if(typeof manifest.files[i].sha256!=='string'||await digest(files[i].blob)!==manifest.files[i].sha256)throw Error('백업 안의 사진이 손상됐어요. 원본 백업 파일을 다시 선택해 주세요.');const snapshot={record:manifest.record as ProjectRecord,files};validateSnapshot(snapshot);
 // Restore as a new project; importing a backup never overwrites an existing local project.
 const id=crypto.randomUUID(),now=new Date().toISOString();snapshot.record={...snapshot.record,id,revision:1,name:(snapshot.record.name+' · 복원').slice(0,120),createdAt:now,updatedAt:now};snapshot.files=snapshot.files.map(f=>({...f,projectId:id,key:`${id}:${f.id}`}));validateSnapshot(snapshot);return snapshot;
}


export async function saveReceiptNumber(id:string,revision:number,receiptNumber:string){
 const db=await database();
 await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction(['projects','summaries'],'readwrite'),projects=tx.objectStore('projects');
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(tx.error||Error('접수번호를 브라우저에 저장하지 못했어요.'));
  const request=projects.get(id);
  request.onsuccess=()=>{
   const record=request.result as ProjectRecord|undefined;
   if(!record||record.revision!==revision)return;
   record.receiptNumber=receiptNumber;
   projects.put(record);
   tx.objectStore('summaries').put(projectSummary(record));
  };
 });
}
