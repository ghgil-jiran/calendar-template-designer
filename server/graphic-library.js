import {legacyVectorIllustrations} from './legacy-illustration-catalog.js';
import {withPackagePrintUsage,assertPackagePrintUnused} from './graphic-package-usage.js';
import {installGardenIllustrations} from './graphic-garden-illustrations.js';
import {installLearningGarden,gardenAssetSvg,GARDEN_ASSET_ID} from './graphic-learning-garden.js';
import {installPhotoFrames} from './graphic-photo-frames.js';
import {installBookPencilBackground} from './graphic-book-pencil-background.js';
import {installStudentImages} from './graphic-student-images.js';
import '../apps/designer-studio/graphic-vector-design.js';
import '../apps/designer-studio/graphic-package-model.js';
import '../apps/designer-studio/graphic-pdf-package-model.js';
import '../apps/designer-studio/graphic-illustration-model.js';
import {installCuratedIllustrations} from './graphic-curated-library.js';
import {installCuratedBackground} from './graphic-curated-background.js';
import {installGeometricBackground} from './graphic-geometric-background.js';
import {installArchBackground} from './graphic-arch-background.js';
import {randomUUID,createHash} from 'node:crypto';
import {planIllustrationTheme,generateIllustrationObject} from './graphic-illustration-generation.js';
import {storeTemplateAsset,storeTemplateAssetBytes} from './template-persistence.js';
const BUCKET='common-graphics',PREFIX='graphics-library',UUID=/^[0-9a-f-]{36}$/i;
export const GRAPHIC_CATEGORIES=['background','photo','illustration','decoration','vector'];
export function validateGraphicMetadata(body){
 const name=String(body.name||'').trim(),category=body.category||'illustration',width=Number(body.width),height=Number(body.height);
 if(!name||name.length>120||!GRAPHIC_CATEGORIES.includes(category)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>60000||height>60000)throw Object.assign(new Error('이미지 정보를 확인해주세요'),{statusCode:400,code:'INVALID_GRAPHIC_METADATA'});
 return {name,category,width,height,tags:String(body.tags||'').trim().slice(0,500),source:String(body.source||'').trim().slice(0,500)};
}
function fail(code,statusCode=400){throw Object.assign(new Error(code),{code,statusCode})}
async function storage(path,options={}){const url=process.env.SUPABASE_URL?.trim(),key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();if(!url||!key)fail('SERVER_NOT_CONFIGURED',503);const r=await fetch(`${url.replace(/\/$/,'')}/storage/v1/${path}`,{...options,headers:{apikey:key,Authorization:`Bearer ${key}`,...options.headers}});if(!r.ok){const error=Object.assign(new Error('GRAPHIC_STORAGE_FAILED'),{code:'GRAPHIC_STORAGE_FAILED',statusCode:502,storageStatus:r.status,storageErrorCode:String((await r.json().catch(()=>({}))).error||'').slice(0,80)});console.error('graphic-storage-failed',{operation:options.method||'GET',stage:path.split('/')[0],status:r.status});throw error}return r}
let bucketReady;
export async function ensureGraphicBucket(){
 if(!bucketReady)bucketReady=(async()=>{
  try{await storage(`bucket/${BUCKET}`);return}catch(error){if(![400,404].includes(error.storageStatus))throw error}
  try{await storage('bucket',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:BUCKET,name:BUCKET,public:false,file_size_limit:20971520,allowed_mime_types:['application/json','application/octet-stream']})})}catch(error){await storage(`bucket/${BUCKET}`)}
 })().catch(error=>{bucketReady=null;throw error});
 return bucketReady;
}
const path=id=>{if(!UUID.test(id))fail('INVALID_GRAPHIC_ID');return `${PREFIX}/${id}.json`};
const CATALOG_INDEX_PATH='graphics-catalog/index-v1.json';
const RECORD_SCHEMAS=new Set(['graphic-library.v1','graphic-package.v1','graphic-illustration-theme.v1','graphic-package-installation.v1','graphic-asset-installation.v1','graphic-deletion.v1']);
async function listGraphicRecordRows(){
 await ensureGraphicBucket();const rows=[];let offset=0;
 while(true){const response=await storage(`object/list/${BUCKET}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:PREFIX,limit:100,offset,sortBy:{column:'name',order:'asc'}})}),page=await response.json();rows.push(...page.filter(row=>UUID.test(row.name.replace(/\.json$/,''))&&row.name.endsWith('.json')));if(page.length<100)break;offset+=100}
 return rows;
}
function catalogRevision(rows){return createHash('sha256').update(JSON.stringify(rows.map(row=>[row.name,row.updated_at,row.created_at,row.metadata]))).digest('hex')}
export async function listGraphicRecords(sourceRows){
 const rows=sourceRows||await listGraphicRecordRows();
 // The Storage listing is the authority. The index is disposable and never restores
 // deleted or archived assets; each entry must match the current file revision.
 let previous={};try{const response=await storage(`object/${BUCKET}/${CATALOG_INDEX_PATH}`),index=await response.json();if(index.schemaVersion==='graphic-catalog-index.v1')previous=index.entries||{}}catch{ /* Missing/corrupt index: read source files. */ }
 const entries={},items=[];let next=0;
 await Promise.all(Array.from({length:Math.min(8,rows.length)},async()=>{while(next<rows.length){const row=rows[next++],id=row.name.slice(0,-5),revision=row.updated_at?createHash('sha256').update(JSON.stringify([row.name,row.updated_at,row.created_at,row.metadata])).digest('hex'):null,cached=previous[row.name];let value;
 if(revision&&cached?.revision===revision&&cached.record?.id===id&&RECORD_SCHEMAS.has(cached.record.schemaVersion))value=cached.record;
 else try{value=await storage(`object/${BUCKET}/${PREFIX}/${row.name}`).then(r=>r.json())}catch(error){if([400,404].includes(error.storageStatus))continue;throw error}
 if(RECORD_SCHEMAS.has(value.schemaVersion)){items.push(value);entries[row.name]={revision,record:value}}
 }}));
 if(Object.keys(entries).length!==Object.keys(previous).length||Object.keys(entries).some(key=>JSON.stringify(entries[key])!==JSON.stringify(previous[key])))try{await storage(`object/${BUCKET}/${CATALOG_INDEX_PATH}`,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'true'},body:JSON.stringify({schemaVersion:'graphic-catalog-index.v1',entries})})}catch{ /* An index write failure must not prevent browsing. */ }
 return items.sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
}
export function compactGraphicCatalog(catalog){if(catalog.unchanged)return catalog;return {...catalog,graphics:catalog.graphics.map(({vectorObject,...graphic})=>({...graphic,...(vectorObject?{vectorObject:true,detailsPending:true}:{} )}))}}

export async function listGraphics(){return (await listGraphicRecords()).filter(g=>g.schemaVersion==='graphic-library.v1')}
export async function listGraphicCatalog({installCurated=false,knownRevision=null}={}){const rows=await listGraphicRecordRows(),revision=catalogRevision(rows);if(!installCurated&&knownRevision===revision)return {unchanged:true,revision};const records=await listGraphicRecords(rows);if(installCurated){const deps={records,createRecord:writeNew,updateRecord:upgradeCuratedTheme,deleteRecord:async id=>{await storage(`object/${BUCKET}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[path(id)]})})},storeAsset:storeTemplateAsset,validateSvg:validateGraphicSvg,validateThumbnail},added=await installCuratedIllustrations(deps);added.push(...await installStudentImages({...deps,records:[...records,...added]}));added.push(...await installCuratedBackground({...deps,records:[...records,...added]}));added.push(...await installGeometricBackground({...deps,records:[...records,...added]}));added.push(...await installArchBackground({...deps,records:[...records,...added]}));added.push(...await installBookPencilBackground({...deps,records:[...records,...added]}));added.push(...await installPhotoFrames({...deps,records:[...records,...added]}));added.push(...await installLearningGarden({...deps,records:[...records,...added]}));added.push(...await installGardenIllustrations({...deps,records:[...records,...added]}));for(const value of added){const index=records.findIndex(r=>r.id===value.id);if(index<0)records.unshift(value);else records[index]=value;}}return {revision:installCurated?null:revision,graphics:records.filter(g=>g.schemaVersion==='graphic-library.v1'),packages:records.filter(g=>g.schemaVersion==='graphic-package.v1'),themes:records.filter(g=>g.schemaVersion==='graphic-illustration-theme.v1')}}
export async function getGraphic(id){return storage(`object/${BUCKET}/${path(id)}`).then(r=>r.json())}
async function write(value){await storage(`object/${BUCKET}/${path(value.id)}`,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'true'},body:JSON.stringify(value)});return value}
async function writeNew(value){try{await storage(`object/${BUCKET}/${path(value.id)}`,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'false'},body:JSON.stringify(value)});return value}catch(error){if(error.storageStatus===409||error.storageStatus===400&&error.storageErrorCode==='Duplicate')return getGraphic(value.id);throw error}}

async function upgradeCuratedTheme(value,expectedRevision){const latest=await getGraphic(value.id);if(latest.schemaVersion!=='graphic-illustration-theme.v1'||latest.curatedEdition!==value.curatedEdition||latest.revision!==expectedRevision)fail('ILLUSTRATION_THEME_CONFLICT',409);return write(value);}

export async function uploadChunk(body){await ensureGraphicBucket();const {uploadId,index,total,data}=body;if(!UUID.test(uploadId)||!Number.isInteger(index)||!Number.isInteger(total)||total<1||total>25||index<0||index>=total||typeof data!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(data))fail('INVALID_GRAPHIC_CHUNK');const bytes=Buffer.from(data,'base64');if(!bytes.length||bytes.length>1024*1024)fail('GRAPHIC_CHUNK_TOO_LARGE',413);await storage(`object/${BUCKET}/graphics-uploads/${uploadId}/${index}`,{method:'POST',headers:{'Content-Type':'application/octet-stream','x-upsert':'true'},body:bytes});return {index}}
function directImagePath(packageId,uploadId){if(!UUID.test(packageId||'')||!UUID.test(uploadId||''))fail('INVALID_GRAPHIC_UPLOAD');return 'graphics-direct-uploads/'+packageId+'/'+uploadId;}
const IMAGE_TYPES=['image/png','image/jpeg','image/webp','image/svg+xml'];
function uploadMetadata(body){if(!UUID.test(body.uploadId||'')||!IMAGE_TYPES.includes(body.mimeType)||!Number.isSafeInteger(body.byteSize)||body.byteSize<1||body.byteSize>(body.mimeType==='image/svg+xml'?4:25)*1048576||!/^[a-f0-9]{64}$/.test(body.sha256||''))fail('INVALID_GRAPHIC_UPLOAD');}
async function activeImagePackage(id){const p=await getGraphic(id);if(p.schemaVersion!=='graphic-package.v1'||p.status!=='active')fail('INVALID_GRAPHIC_PACKAGE');return p;}
export async function signPackageImageUpload(body){
 uploadMetadata(body);if(body.byteSize>20*1048576)fail('GRAPHIC_DIRECT_TOO_LARGE',413);
 await activeImagePackage(body.packageId);await ensureGraphicBucket();
 const key=directImagePath(body.packageId,body.uploadId),signed=await storage('object/upload/sign/'+BUCKET+'/'+key,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'true'},body:JSON.stringify({})}).then(r=>r.json());
 if(typeof signed.url!=='string'||!signed.url.startsWith('/object/upload/sign/'))fail('GRAPHIC_SIGN_FAILED',502);
 return {uploadUrl:process.env.SUPABASE_URL.trim().replace(/\/$/,'')+'/storage/v1'+signed.url};
}
export async function preparePackageImage(body){
 uploadMetadata(body);const p=await activeImagePackage(body.packageId),id=body.uploadId;
 let existing;try{existing=await getGraphic(id)}catch(e){if(![400,404].includes(e.storageStatus))throw e}
 if(existing){if(existing.schemaVersion!=='graphic-library.v1'||existing.ownership?.id!==p.id||existing.uploadContentHash!==body.sha256||existing.byteSize!==body.byteSize)fail('INVALID_GRAPHIC_UPLOAD');return {graphic:existing};}
 const graphic=await createGraphic({...body,category:'background'},{packageOwnerId:p.id,preparedId:id});
 return {graphic};
}
export async function registerPackageImages(body){
 const p=await activeImagePackage(body.packageId);
 if(p.status!=='active'||!Array.isArray(body.graphicIds)||!body.graphicIds.length||body.graphicIds.length>25||body.graphicIds.some(id=>!UUID.test(id||'')))fail('INVALID_GRAPHIC_PACKAGE_ASSET');
 const ids=[...new Set(body.graphicIds)],graphics=await Promise.all(ids.map(getGraphic));
 if(graphics.some(g=>g.schemaVersion!=='graphic-library.v1'||g.status!=='active'||g.category!=='background'||g.pdfSource||!UUID.test(g.originalAssetId||'')))fail('INVALID_GRAPHIC_PACKAGE_ASSET');
 if(ids.every(id=>packageModel.assetIds(p).includes(id)))return {package:p,graphics};
 const latest=await packageForUpdate(body),previous=packageModel.assetIds(latest),registeredGraphicIds=[...new Set([...(latest.registeredGraphicIds||[]),...ids.filter(id=>!previous.includes(id))])];
 if(ids.every(id=>previous.includes(id)))return {package:latest,graphics};
 const updated=await write({...latest,registeredGraphicIds,thumbnailDataUrl:latest.thumbnailDataUrl||graphics.find(g=>g.thumbnailDataUrl)?.thumbnailDataUrl||null,revision:latest.revision+1,updatedAt:new Date().toISOString()});
 return {package:updated,graphics};
}
export async function createGraphic(body,{packageOwnerId=null,preparedId=null}={}){const metadata=validateGraphicMetadata(body);if(!UUID.test(body.uploadId)||!Number.isInteger(body.total)||body.total<1||body.total>25||!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(body.mimeType))fail('INVALID_GRAPHIC_UPLOAD');const chunks=[];if(body.directUpload===true&&preparedId&&packageOwnerId){chunks.push(Buffer.from(await storage('object/'+BUCKET+'/'+directImagePath(packageOwnerId,body.uploadId)).then(r=>r.arrayBuffer())));}else if(body.inlineData!==undefined){if(body.total!==1||typeof body.inlineData!=='string'||body.inlineData.length>Math.ceil(1048576/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(body.inlineData))fail('INVALID_GRAPHIC_UPLOAD');const inline=Buffer.from(body.inlineData,'base64');if(inline.length>1048576)fail('INVALID_GRAPHIC_UPLOAD');chunks.push(inline);}else for(let offset=0;offset<body.total;offset+=4)chunks.push(...await Promise.all(Array.from({length:Math.min(4,body.total-offset)},(_,n)=>storage(`object/${BUCKET}/graphics-uploads/${body.uploadId}/${offset+n}`).then(r=>r.arrayBuffer()).then(b=>Buffer.from(b)))));const bytes=Buffer.concat(chunks);if(!bytes.length||bytes.length>25*1024*1024)fail('GRAPHIC_TOO_LARGE',413);if(preparedId&&(bytes.length!==body.byteSize||createHash('sha256').update(bytes).digest('hex')!==body.sha256))fail('GRAPHIC_UPLOAD_HASH_MISMATCH');
 const valid=body.mimeType==='image/svg+xml'?Boolean(validateGraphicSvg(bytes.toString('utf8'))):body.mimeType==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):body.mimeType==='image/jpeg'?bytes[0]===255&&bytes[1]===216:bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';if(!valid)fail('INVALID_GRAPHIC_IMAGE');
 const [original,preview]=await Promise.all([storeTemplateAssetBytes(bytes,body.mimeType,{sign:false}),storeTemplateAsset(body.previewDataUrl,{sign:false})]);const record=await (preparedId?writeNew:write)({schemaVersion:'graphic-library.v1',id:preparedId||randomUUID(),...(preparedId?{uploadContentHash:body.sha256}:{}),...metadata,registrationMethod:packageOwnerId?'package-image-upload':'upload',...(packageOwnerId?{ownership:{kind:'background-package',id:packageOwnerId}}:{}),thumbnailDataUrl:validateThumbnail(body.thumbnailDataUrl),originalAssetId:original.id,previewAssetId:preview.id,mimeType:body.mimeType,byteSize:bytes.length,fileName:String(body.fileName||'').slice(0,200),status:'active',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
 if(body.directUpload===true&&preparedId&&packageOwnerId)await storage('object/'+BUCKET,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[directImagePath(packageOwnerId,body.uploadId)]})}).catch(()=>{});else if(body.inlineData===undefined)await storage(`object/${BUCKET}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:chunks.map((_,i)=>`graphics-uploads/${body.uploadId}/${i}`)})}).catch(()=>{});return record}
export function validateThumbnail(value){if(value==null)return null;if(typeof value!=='string'||value.length>180000||!/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value))fail('INVALID_GRAPHIC_THUMBNAIL');const bytes=Buffer.from(value.split(',')[1],'base64'),valid=value.startsWith('data:image/png')?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';if(!valid)fail('INVALID_GRAPHIC_THUMBNAIL');return value;}
const LEGACY_ASSET_ORIGIN='https://school-calendar-editor-service.vercel.app';
const legacyImages=Object.entries({flower:'교화',tree:'교목',motto:'교훈'}).flatMap(([category,label])=>
 Array.from({length:20},(_,index)=>{
  const number=String(index+1).padStart(2,'0'),id=category+'-'+number;
  return {id,name:label+' '+number,tags:label,path:`/element-images/${category}/${id}.png`,mimeType:'image/png'};
 }));
const legacyIllustrations=[...legacyImages,...legacyVectorIllustrations.map(([id,name,file,viewBox])=>
 ({id,name,tags:'일러스트',path:'/assets/school-calendar/'+file,viewBox,mimeType:'image/svg+xml'}))];

async function importLegacyIllustration(asset){
 const key=createHash('sha256').update('legacy-school-calendar-v1:'+asset.id).digest('hex');
 const id=`${key.slice(0,8)}-${key.slice(8,12)}-4${key.slice(13,16)}-8${key.slice(17,20)}-${key.slice(20,32)}`;
 try{await getGraphic(id);return false}catch(error){if(![400,404].includes(error.storageStatus))throw error}
 const response=await fetch(LEGACY_ASSET_ORIGIN+asset.path,{signal:AbortSignal.timeout(12000),redirect:'error'});
 if(!response.ok)fail('LEGACY_ILLUSTRATION_DOWNLOAD_FAILED',502);
 let bytes=Buffer.from(await response.arrayBuffer());
 if(!bytes.length||bytes.length>4*1024*1024)fail('LEGACY_ILLUSTRATION_SIZE');
 let width,height;
 if(asset.mimeType==='image/png'){
  if(bytes.length<24||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))fail('LEGACY_ILLUSTRATION_FORMAT');
  width=bytes.readUInt32BE(16);height=bytes.readUInt32BE(20);
 }else{
  // Remove presentation metadata before applying the regular upload SVG validator.
  const svg=bytes.toString('utf8').replace(/<title(?:\s[^>]*)?>[^<]*<\/title>/g,'')
   .replace(/(<svg\s[^>]*>)/,tag=>tag.replace(/\s+(?:role|aria-labelledby|shape-rendering)="[^"]*"/g,''));
  bytes=Buffer.from(validateGraphicSvg(svg,{legacyShadow:true}));
  [, ,width,height]=asset.viewBox.split(/\s+/).map(Number);
 }
 const metadata=validateGraphicMetadata({name:asset.name,category:'illustration',width,height,tags:asset.tags,source:'구 학사달력 사용자 서비스 v1.1'});
 const original=await storeTemplateAsset(`data:${asset.mimeType};base64,${bytes.toString('base64')}`);
 const now=new Date().toISOString();
 await writeNew({schemaVersion:'graphic-library.v1',id,...metadata,legacyAssetId:asset.id,
  registrationMethod:'legacy-import',originalAssetId:original.id,previewAssetId:original.id,
  mimeType:asset.mimeType,byteSize:bytes.length,status:'active',createdAt:now,updatedAt:now});
 return true;
}
export async function importLegacyIllustrationBatch(offset){
 if(!Number.isInteger(offset)||offset<0||offset>=legacyIllustrations.length)fail('INVALID_LEGACY_ILLUSTRATION_OFFSET');
 await ensureGraphicBucket();
 const batch=legacyIllustrations.slice(offset,offset+3);
 const results=await Promise.allSettled(batch.map(importLegacyIllustration));
 return {next:offset+batch.length,total:legacyIllustrations.length,
  imported:results.filter(r=>r.status==='fulfilled'&&r.value).length,
  failed:batch.filter((_,i)=>results[i].status==='rejected').map(a=>a.name)};
}

const CUSTOMER_ILLUSTRATIONS_PATH='customer-publications/illustrations.json';
function isLegacyIllustrationImage(graphic){
 return graphic.registrationMethod==='legacy-import'&&isCustomerIllustrationImage(graphic);
}
function isCustomerIllustrationImage(graphic){
 return UUID.test(graphic.originalAssetId)&&
  ['image/png','image/jpeg','image/webp','image/svg+xml'].includes(graphic.mimeType)&&graphic.width>0&&graphic.height>0;
}
export function canPublishIllustration(graphic){
 return graphic.category==='illustration'&&graphic.status==='active'&&(!!graphic.vectorObject||isCustomerIllustrationImage(graphic))&&
  !graphic.frameType&&!['shape','frame','line'].includes(graphic.illustrationCategory)&&!graphic.ownership;
}
export async function customerIllustrationIds(){
 try{
  const snapshot=await storage(`object/${BUCKET}/${CUSTOMER_ILLUSTRATIONS_PATH}`).then(response=>response.json());
  if(snapshot.schemaVersion!=='customer-illustrations.v1'||!Array.isArray(snapshot.items))fail('GRAPHIC_STORAGE_FAILED',502);
  return snapshot.items.map(item=>item.id);
 }catch(error){
  if(error.storageStatus===404||error.storageStatus===400&&['not_found','Not Found','NoSuchKey'].includes(error.storageErrorCode))return [];
  throw error;
 }
}
export async function deleteArchivedIllustration(id){
 const record=await getGraphic(id);
 if(record.schemaVersion==='graphic-deletion.v1')return {deletedGraphicId:id};
 if(record.schemaVersion!=='graphic-library.v1'||record.status!=='archived'||record.category!=='illustration'||
  record.frameType||record.ownership||['shape','frame','line'].includes(record.illustrationCategory))fail('GRAPHIC_DELETE_NOT_ALLOWED',409);
 if((await customerIllustrationIds()).includes(id))fail('GRAPHIC_DELETE_STILL_PUBLISHED',409);
 const packages=(await listGraphicRecords()).filter(item=>item.schemaVersion==='graphic-package.v1');
 if(packages.some(pkg=>Object.values(pkg.pages||{}).some(page=>page.graphicId===id)))fail('GRAPHIC_DELETE_NOT_ALLOWED',409);
 // Retain the original bytes because template assets are shared and historical publications may reference them.
 await write({schemaVersion:'graphic-deletion.v1',id,deletedAt:new Date().toISOString()});
 return {deletedGraphicId:id};
}
export async function publishCustomerIllustrations(){
 const records=await listGraphics();
 const items=records.filter(g=>(g.customerIllustration===true||g.customerIllustration==null&&isLegacyIllustrationImage(g))&&canPublishIllustration(g))
  .sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id))
  .map(g=>({id:g.id,name:g.name,revision:g.revision??1,originalAssetId:g.originalAssetId,
   previewAssetId:g.previewAssetId,vectorObject:g.vectorObject,
   ...(!g.vectorObject?{image:{mimeType:g.mimeType,width:g.width,height:g.height}}:{})}));
 const version=createHash('sha256').update(JSON.stringify(items)).digest('hex');
 const snapshot={schemaVersion:'customer-illustrations.v1',version,publishedAt:new Date().toISOString(),items};
 // Keep the source of illustrations already inserted into saved projects addressable.
 if(items.some(item=>item.image))await storage(`object/${BUCKET}/customer-publications/illustrations/${version}.json`,{method:'POST',
  headers:{'Content-Type':'application/json','x-upsert':'true'},body:JSON.stringify(snapshot)});
 await storage(`object/${BUCKET}/${CUSTOMER_ILLUSTRATIONS_PATH}`,{method:'POST',
  headers:{'Content-Type':'application/json','x-upsert':'true'},body:JSON.stringify(snapshot)});
 return {version,count:items.length,ids:items.map(item=>item.id)};
}
export async function updateGraphic(body){const current=await getGraphic(body.id),changes={};if(current.schemaVersion!=='graphic-library.v1')fail('INVALID_GRAPHIC_ID');if(body.status!==undefined){if(!['active','archived'].includes(body.status))fail('INVALID_GRAPHIC_STATUS');changes.status=body.status}if(['name','category','tags','source'].some(key=>Object.hasOwn(body,key)))Object.assign(changes,validateGraphicMetadata({...current,...Object.fromEntries(['name','category','tags','source'].filter(key=>Object.hasOwn(body,key)).map(key=>[key,body[key]]))}));if(body.subjectId!==undefined){if(body.subjectId&&!globalThis.ACDLGraphicIllustrationModel.subjects[body.subjectId])fail('INVALID_GRAPHIC_SUBJECT');changes.subjectId=body.subjectId||''}if(body.illustrationCategory!==undefined){if(body.illustrationCategory&&!Object.hasOwn(globalThis.ACDLGraphicIllustrationModel.categories,body.illustrationCategory))fail('INVALID_ILLUSTRATION_CATEGORY');changes.illustrationCategory=body.illustrationCategory||null}if(body.themeId!==undefined){if(body.themeId){if(!UUID.test(body.themeId))fail('INVALID_ILLUSTRATION_THEME');const theme=await getGraphic(body.themeId);if(theme.schemaVersion!=='graphic-illustration-theme.v1'||theme.status!=='active')fail('INVALID_ILLUSTRATION_THEME');changes.themeId=theme.id;changes.themeName=theme.name;if(!Object.hasOwn(body,'illustrationCategory')&&!current.illustrationCategory)changes.illustrationCategory=theme.category}else{changes.themeId=null;changes.themeName=null}if(current.illustrationRecipe&&current.themeId&&!current.generationThemeId)changes.generationThemeId=current.themeId}if(body.thumbnailDataUrl!==undefined)changes.thumbnailDataUrl=validateThumbnail(body.thumbnailDataUrl);if(Object.hasOwn(body,'customerIllustration')){
 if(typeof body.customerIllustration!=='boolean'||body.customerIllustration&&!canPublishIllustration({...current,...changes}))fail('INVALID_CUSTOMER_ILLUSTRATION');
 changes.customerIllustration=body.customerIllustration;
 }return write({...current,...changes,updatedAt:new Date().toISOString()})}

export function validateGraphicSvg(value,{legacyShadow=false}={}){
 if(typeof value!=='string'||value.length>4*1024*1024||!/^\s*<svg\s/.test(value)||!/<\/svg>\s*$/.test(value))fail('INVALID_GRAPHIC_SVG');
 const tags=new Set(['svg','g','defs','rect','circle','ellipse','path','polygon','polyline','line','linearGradient','radialGradient','stop','clipPath']);
 const attrs=new Set(['xmlns','width','height','viewBox','id','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-dasharray','fill-rule','clip-rule','opacity','fill-opacity','stroke-opacity','transform','offset','stop-color','stop-opacity','gradientUnits','gradientTransform','spreadMethod','fx','fy','clip-path','clipPathUnits']);
 if(legacyShadow){for(const tag of ['filter','feDropShadow'])tags.add(tag);for(const attr of ['filter','dx','dy','stdDeviation','flood-color','flood-opacity'])attrs.add(attr);}
 const stack=[];let cursor=0,roots=0;const tokens=value.matchAll(/<([^<>]+)>/g);
 for(const token of tokens){if(value.slice(cursor,token.index).trim())fail('INVALID_GRAPHIC_SVG');cursor=token.index+token[0].length;const content=token[1],closing=content.startsWith('/'),match=content.match(/^\/?([A-Za-z]+)([\s\S]*?)\/?$/);if(!match||!tags.has(match[1]))fail('INVALID_GRAPHIC_SVG');
  const tag=match[1],rest=match[2];if(closing){if(rest.trim()||stack.pop()!==tag)fail('INVALID_GRAPHIC_SVG');continue}
  let end=0;const seen=new Set();for(const attribute of rest.matchAll(/\s+([\w-]+)\s*=\s*("[^"]*"|'[^']*')/g)){if(rest.slice(end,attribute.index).trim())fail('INVALID_GRAPHIC_SVG');end=attribute.index+attribute[0].length;const name=attribute[1],v=attribute[2].slice(1,-1);if(!attrs.has(name)||seen.has(name)||/[<>&]/.test(v)||/url\(/i.test(v)&&!/^url\(#[\w.-]+\)$/.test(v))fail('INVALID_GRAPHIC_SVG');if(name==='xmlns'&&v!=='http://www.w3.org/2000/svg')fail('INVALID_GRAPHIC_SVG');seen.add(name)}if(rest.slice(end).trim())fail('INVALID_GRAPHIC_SVG');if(!stack.length&&(tag!=='svg'||++roots>1))fail('INVALID_GRAPHIC_SVG');if(!content.endsWith('/'))stack.push(tag);
 }
 if(roots!==1||stack.length||value.slice(cursor).trim())fail('INVALID_GRAPHIC_SVG');return value;
}
export async function previewAuthoredVector(body){
 const parent=await getGraphic(body.graphicId);
 if(parent.status!=='active'||parent.assetComposition?.kind!=='authored-svg'||parent.assetComposition.sourceGraphicId!==GARDEN_ASSET_ID)fail('INVALID_GRAPHIC_PARENT');
 return {svg:validateGraphicSvg(gardenAssetSvg(true))};
}
export async function generateGraphic(body,{packageOwnerId=null}={}){
 let design;try{design=globalThis.ACDLGraphicVectorDesign.normalize(body.design)}catch{fail('INVALID_VECTOR_DESIGN')}
 const metadata=validateGraphicMetadata({...body,category:design.kind==='background'?'background':'vector',width:1300,height:900});
 await ensureGraphicBucket();
 let parent=null;if(body.parentGraphicId){parent=await getGraphic(body.parentGraphicId);if(!parent.design)fail('INVALID_GRAPHIC_PARENT')}
 if(body.authoredScale!==undefined){if(!packageOwnerId||!parent||parent.assetComposition?.kind!=='authored-svg'||parent.assetComposition.sourceGraphicId!==GARDEN_ASSET_ID||parent.status!=='active'||!globalThis.ACDLGraphicVectorDesign.pages[design.page])fail('INVALID_GRAPHIC_PARENT');const scale=Number(body.authoredScale);if(!Number.isFinite(scale)||scale<60||scale>140)fail('INVALID_VECTOR_DESIGN');design.scale=scale;}
 const svg=validateGraphicSvg(body.authoredScale!==undefined?globalThis.ACDLGraphicVectorDesign.authoredPageSvg(gardenAssetSvg(true),design.page,body.authoredScale):globalThis.ACDLGraphicVectorDesign.svg(design)),asset=await storeTemplateAsset('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
 return write({schemaVersion:'graphic-library.v1',id:randomUUID(),...metadata,thumbnailDataUrl:validateThumbnail(body.thumbnailDataUrl),originalAssetId:asset.id,previewAssetId:asset.id,mimeType:'image/svg+xml',byteSize:Buffer.byteLength(svg),fileName:design.kind==='background'?'vector-background.svg':'vector-illustration.svg',status:'active',design,...(body.authoredScale!==undefined?{assetComposition:{...parent.assetComposition,zones:design.page==='cover'?parent.assetComposition.zones:globalThis.ACDLGraphicVectorDesign.zones(design)},registrationMethod:'authored-cover'}:{}),generationInfo:body.generationInfo?{generationId:String(body.generationInfo.generationId||'').slice(0,80),engine:String(body.generationInfo.engine||'').slice(0,80),model:String(body.generationInfo.model||'').slice(0,100),generatedAt:String(body.generationInfo.generatedAt||'').slice(0,40),prompt:String(body.generationInfo.prompt||'').slice(0,2000)}:null,setInfo:globalThis.ACDLGraphicVectorDesign.setInfo(design),physicalSizeMm:{width:260,height:180},ownership:packageOwnerId?{kind:'background-package',id:packageOwnerId}:null,parentGraphicId:parent?.id||null,revision:(parent?.revision||0)+1,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
}

const packageModel=globalThis.ACDLGraphicPackageModel;
function packageMetadata(body){try{return packageModel.metadata(body)}catch{fail('INVALID_GRAPHIC_PACKAGE')}}
async function assertUniquePackageName(metadata,id){
 const proposed={...metadata,id};
 const records=await listGraphicRecords();
 if(records.some(p=>p.schemaVersion==='graphic-package.v1'&&packageModel.sameName(proposed,p)))fail('GRAPHIC_PACKAGE_NAME_CONFLICT',409);
}
export async function createGraphicPackage(body){await ensureGraphicBucket();const metadata=packageMetadata(body);await assertUniquePackageName(metadata);const now=new Date().toISOString();return write({schemaVersion:'graphic-package.v1',id:randomUUID(),...metadata,mode:body.mode==='pdf'?'pdf':'vector',status:'active',revision:1,pages:{},thumbnailDataUrl:null,createdAt:now,updatedAt:now})}
async function packageForUpdate(body){const pkg=await getGraphic(body.packageId||body.id);if(pkg.schemaVersion!=='graphic-package.v1')fail('INVALID_GRAPHIC_PACKAGE');if(!Number.isInteger(body.expectedRevision)||pkg.revision!==body.expectedRevision)fail('GRAPHIC_PACKAGE_CONFLICT',409);return pkg}
export async function duplicateGraphicPackage(body){
 const source=await packageForUpdate(body);
 const metadata=packageMetadata({...source,name:body.name});await assertUniquePackageName(metadata);
 const now=new Date().toISOString();
 const pages=Object.fromEntries(Object.entries(source.pages||{}).map(([key,slot])=>[key,slot.pdfSource?{...slot,pdfSource:{...slot.pdfSource,packageId:slot.pdfSource.packageId||source.id}}:slot]));
 return write({
  schemaVersion:'graphic-package.v1',id:randomUUID(),...metadata,mode:source.mode||'vector',
  status:'active',revision:1,pages,thumbnailDataUrl:source.thumbnailDataUrl||null,
  ...(source.pageLayout?{pageLayout:source.pageLayout}:{}),
  ...(source.pdfDocuments||source.mode==='pdf'?{pdfDocuments:source.pdfDocuments||[],referencePdfId:source.referencePdfId||null}:{}),
  ...(source.registeredGraphicIds?{registeredGraphicIds:source.registeredGraphicIds}:{}),
  ...(source.registeredPdfPages?{registeredPdfPages:source.registeredPdfPages}:{}),
  ...(source.representativeGraphicId?{representativeGraphicId:source.representativeGraphicId}:{}),
  createdAt:now,updatedAt:now
 });
}
export async function updateGraphicPackage(body){const pkg=await packageForUpdate(body),changes={};
 if(Object.hasOwn(body,'pageLayout')){
  const {layout32}=globalThis.ACDLGraphicPdfPackageModel;
  if(pkg.size!=='desk-standard'||pkg.status!=='active'||body.pageLayout!==layout32)fail('INVALID_GRAPHIC_PACKAGE');
  changes.pageLayout=layout32;
 }
 if(Object.hasOwn(body,'representativeGraphicId')){const id=body.representativeGraphicId;if(!packageModel.assetIds(pkg).includes(id))fail('INVALID_GRAPHIC_PACKAGE_ASSET');const g=await getGraphic(id);changes.representativeGraphicId=id;changes.thumbnailDataUrl=g.thumbnailDataUrl||null;}
 if(Object.hasOwn(body,'removeRegisteredGraphicId')){const id=body.removeRegisteredGraphicId;if(!(pkg.registeredGraphicIds||[]).includes(id)||Object.values(pkg.pages||{}).some(s=>s.graphicId===id))fail('INVALID_GRAPHIC_PACKAGE_ASSET');changes.registeredGraphicIds=pkg.registeredGraphicIds.filter(x=>x!==id);if(pkg.representativeGraphicId===id||!pkg.representativeGraphicId){const next=packageModel.assetIds({...pkg,...changes})[0];changes.representativeGraphicId=next||null;changes.thumbnailDataUrl=next?(await getGraphic(next)).thumbnailDataUrl||null:null;}}
 if(body.status!==undefined){if(!['active','archived'].includes(body.status))fail('INVALID_GRAPHIC_STATUS');changes.status=body.status}if(['name','tags','source','size'].some(k=>Object.hasOwn(body,k)))Object.assign(changes,packageMetadata({...pkg,...body,mode:pkg.mode}));if((changes.name&&packageModel.nameKey(changes.name)!==packageModel.nameKey(pkg.name))||(changes.size&&changes.size!==pkg.size))await assertUniquePackageName({...pkg,...changes},pkg.id);return write({...pkg,...changes,revision:pkg.revision+1,updatedAt:new Date().toISOString()})}
export async function saveGraphicPackagePage(body){
 const pkg=await packageForUpdate(body),page=body.page;
 // New image slots explicitly store the original asset. Older vector/PDF slots are unchanged.
 if(body.assetKind==='image'){
  const registerOnly=body.registerOnly===true;
  if(pkg.status!=='active'||(!registerOnly&&!Object.hasOwn(packageModel.imageSlots(pkg),page)))fail('INVALID_GRAPHIC_PACKAGE_PAGE');
  let graphic;
  if(body.graphicId){graphic=await getGraphic(body.graphicId);if(graphic.schemaVersion!=='graphic-library.v1'||graphic.status!=='active'||graphic.category!=='background'||graphic.pdfSource||!UUID.test(graphic.originalAssetId))fail('INVALID_GRAPHIC_PACKAGE_ASSET');}
  else if(body.uploadId){graphic=await createGraphic({...body,category:'background'},{packageOwnerId:pkg.id});}
  else fail('INVALID_GRAPHIC_PACKAGE_ASSET');
  const latest=await packageForUpdate(body),now=new Date().toISOString(),slot={graphicId:graphic.id,assetKind:'image',derivedFromCoverId:null,updatedAt:now};
  const registeredGraphicIds=[...new Set([...(latest.registeredGraphicIds||[]),graphic.id])];
  const updated=await write({...latest,registeredGraphicIds,...(!registerOnly?{pages:{...latest.pages,[page]:slot}}:{}),thumbnailDataUrl:!latest.thumbnailDataUrl||!latest.representativeGraphicId&&['cover','poster-1'].includes(page)?graphic.thumbnailDataUrl:latest.thumbnailDataUrl,revision:latest.revision+1,updatedAt:now});
  return {graphic,package:updated};
 }
if(pkg.mode==='pdf'||!packageModel.pages[page]||pkg.status!=='active')fail('INVALID_GRAPHIC_PACKAGE_PAGE');
 if(page!=='cover'&&!pkg.pages.cover?.graphicId&&!body.graphicId)fail('GRAPHIC_PACKAGE_COVER_REQUIRED');
 let graphic;if(body.graphicId){graphic=await getGraphic(body.graphicId);if(graphic.schemaVersion!=='graphic-library.v1'||graphic.status!=='active'||graphic.design?.page!==page||graphic.design?.kind!=='background')fail('INVALID_GRAPHIC_PACKAGE_ASSET')}
 else if(body.uploadId){if(!['image/png','image/jpeg','image/webp'].includes(body.mimeType))fail('INVALID_GRAPHIC_UPLOAD');const uploaded=await createGraphic({...body,category:'background'});graphic=await write({...uploaded,registrationMethod:'package-upload',design:globalThis.ACDLGraphicVectorDesign.normalize({page,kind:'background'}),ownership:{kind:'background-package',id:pkg.id},physicalSizeMm:{width:260,height:180}})}
 else {let design;try{design=globalThis.ACDLGraphicVectorDesign.normalize(body.design)}catch{fail('INVALID_VECTOR_DESIGN')}if(design.page!==page||design.kind!=='background')fail('INVALID_GRAPHIC_PACKAGE_ASSET');graphic=await generateGraphic({...body,design},{packageOwnerId:pkg.id})}
 // Each page points to an immutable asset. Replacing a page never overwrites its previous asset.
 const latest=await packageForUpdate(body),now=new Date().toISOString(),slot={graphicId:graphic.id,derivedFromCoverId:page==='cover'?null:pkg.pages.cover?.graphicId||null,updatedAt:now};
 const updated=await write({...latest,pages:{...latest.pages,[page]:slot},thumbnailDataUrl:page==='cover'?graphic.thumbnailDataUrl:latest.thumbnailDataUrl,revision:latest.revision+1,updatedAt:now});return {graphic,package:updated};
}

export async function inspectGraphicPackageDeletion(id){
 const pkg=await getGraphic(id);if(pkg.schemaVersion!=='graphic-package.v1')fail('INVALID_GRAPHIC_PACKAGE');return checkPackageDeletion(pkg);
}
async function checkPackageDeletion(pkg){
 let usage;try{const checked=(await withPackagePrintUsage([pkg]))[0];usage=checked.usage;assertPackagePrintUnused(checked);}
 catch(error){
  if(error.code==='GRAPHIC_PACKAGE_IN_USE')return {allowed:false,message:error.message,reason:'template',templates:usage.templates,historyTemplates:usage.historyTemplates};
  throw Object.assign(Error('인쇄 원본 의존 관계를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_USAGE_UNKNOWN'});
 }
 // Keep the original PDF package when other packages still share its documents
 // or source slots. No image, PDF manifest or chunk is ever removed here.
 if((pkg.pdfDocuments||[]).length){
  const documents=new Set(pkg.pdfDocuments.map(d=>d.id));
  const other=(await listGraphicRecords()).filter(p=>p.schemaVersion==='graphic-package.v1'&&p.id!==pkg.id);
  const shared=[...new Set(other.flatMap(p=>(p.pdfDocuments||[]).filter(d=>documents.has(d.id)).map(d=>d.id)))];
  const owned=new Set();
  // A copy must not be blocked merely because it lists the same document.
  // Determine the actual owner from the immutable original manifest.
  for(let offset=0;offset<shared.length;offset+=8){
   await Promise.all(shared.slice(offset,offset+8).map(async id=>{
    const m=await graphicPdfDependencies.readJson('graphics-pdf-sources/'+id+'/manifest.json');
    if(m.schemaVersion!=='graphic-pdf-document.v1'||m.id!==id||!UUID.test(m.packageId||''))fail('GRAPHIC_PACKAGE_USAGE_UNKNOWN',409);
    if(m.packageId===pkg.id)owned.add(id);
   }));
  }
  const dependent=other.filter(p=>(p.pdfDocuments||[]).some(d=>owned.has(d.id))||Object.values(p.pages||{}).some(slot=>slot.pdfSource?.packageId===pkg.id));
  if(dependent.length)return {allowed:false,reason:'shared-package',templates:[],historyTemplates:[],dependentPackages:dependent.map(p=>({id:p.id,name:p.name,status:p.status})),message:'다른 패키지에서 PDF 원본을 공유하고 있습니다: '+dependent.map(p=>p.name).join(', ')+'. 삭제 대신 보관해 주세요.'};
 }
 return {allowed:true,reason:'unused',templates:[],historyTemplates:[],message:'삭제할 수 있습니다. 연결된 개별 이미지와 PDF 원본은 유지됩니다.'};
}
export async function deleteGraphicPackage(body){
 const pkg=await packageForUpdate(body),check=await checkPackageDeletion(pkg);
 if(!check.allowed)throw Object.assign(Error(check.message),{statusCode:409,code:'GRAPHIC_PACKAGE_IN_USE'});
 await packageForUpdate(body);await storage(`object/${BUCKET}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[path(pkg.id)]})});return {deletedPackageId:pkg.id}
}

const illustrationModel=globalThis.ACDLGraphicIllustrationModel;
function themeMetadata(body){try{return illustrationModel.metadata(body)}catch{fail('INVALID_ILLUSTRATION_THEME')}}
export async function createIllustrationTheme(body){await ensureGraphicBucket();const now=new Date().toISOString();return write({schemaVersion:'graphic-illustration-theme.v1',id:randomUUID(),...themeMetadata(body),status:'active',revision:1,assets:{},createdAt:now,updatedAt:now})}
async function themeForUpdate(body){const theme=await getGraphic(body.themeId||body.id);if(theme.schemaVersion!=='graphic-illustration-theme.v1'||theme.status!=='active')fail('INVALID_ILLUSTRATION_THEME');if(!Number.isInteger(body.expectedRevision)||theme.revision!==body.expectedRevision)fail('ILLUSTRATION_THEME_CONFLICT',409);return theme}
export async function updateIllustrationTheme(body){const theme=await themeForUpdate(body),metadata=themeMetadata({...theme,...body});if(metadata.category!==theme.category||Object.keys(theme.assets).some(slot=>Number(slot)>=metadata.count))fail('INVALID_ILLUSTRATION_THEME');return write({...theme,...metadata,plan:null,revision:theme.revision+1,updatedAt:new Date().toISOString()})}
export async function saveIllustrationAsset(body){
 const theme=await themeForUpdate(body);let recipe;try{recipe=illustrationModel.normalize(body.recipe)}catch{fail('INVALID_ILLUSTRATION_RECIPE')}
 if(recipe.category!==theme.category||!Number.isInteger(body.slot)||body.slot<0||body.slot>=theme.count)fail('INVALID_ILLUSTRATION_RECIPE');
 const previousId=theme.assets[body.slot]?.graphicId,previous=previousId?await getGraphic(previousId):null;
 if(recipe.kind==='generated'&&(!theme.plan||recipe.subject!==theme.plan.subjects[body.slot]?.name))fail('INVALID_ILLUSTRATION_RECIPE');
 const item=recipe.kind==='generated'?{name:recipe.subject}:illustrationModel.catalogs[recipe.category].find(i=>i.id===recipe.item),metadata=validateGraphicMetadata({name:body.name||item.name,category:recipe.category==='frame'||recipe.category==='shape'?'vector':'illustration',width:100,height:100,tags:theme.name+', '+globalThis.ACDLGraphicIllustrationModel.categories[recipe.category],source:recipe.kind==='generated'?'학교 특화 AI 테마 벡터 생성':'라이브러리 기본 샘플 · 직접 제작 벡터'});
 const svg=validateGraphicSvg(illustrationModel.svg(recipe)),asset=await storeTemplateAsset('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')),now=new Date().toISOString();
 const graphic=await write({schemaVersion:'graphic-library.v1',id:randomUUID(),...metadata,registrationMethod:'theme-generation',...(illustrationModel.subjects[theme.themeKind]?{subjectId:theme.themeKind}:{}),generationThemeId:theme.id,illustrationCategory:recipe.category,themeId:theme.id,themeName:theme.name,illustrationRecipe:recipe,vectorObject:illustrationModel.definition(recipe),printQuality:{structure:'passed',output:'not_run',referenceSizeMm:40,strokeMm:recipe.strokeMm,colorSpace:'sRGB',notes:'배치 크기·CMYK·프레임 마스크는 최종 PDF에서 검증 필요'},originalAssetId:asset.id,previewAssetId:asset.id,thumbnailDataUrl:validateThumbnail(body.thumbnailDataUrl),mimeType:'image/svg+xml',byteSize:Buffer.byteLength(svg),fileName:recipe.kind==='generated'?'school-illustration.svg':recipe.item+'.svg',physicalSizeMm:{width:40,height:40},generationInfo:recipe.kind==='generated'?{engine:'openai-illustration-object',generationId:String(body.generationInfo?.generationId||'').slice(0,80),model:String(body.generationInfo?.model||'').slice(0,100),generatedAt:String(body.generationInfo?.generatedAt||'').slice(0,40),prompt:String(body.generationInfo?.prompt||'').slice(0,2000)}:null,status:'active',parentGraphicId:previousId||null,revision:(previous?.revision||0)+1,createdAt:now,updatedAt:now});
 const latest=await themeForUpdate(body),updated=await write({...latest,assets:{...latest.assets,[body.slot]:{graphicId:graphic.id,name:graphic.name}},revision:latest.revision+1,updatedAt:now});return {graphic,theme:updated};
}

export async function prepareIllustrationTheme(body,deps){const theme=await themeForUpdate(body),plan=await planIllustrationTheme(theme,deps);const latest=await themeForUpdate(body);return write({...latest,plan,revision:latest.revision+1,updatedAt:new Date().toISOString()})}
export async function previewIllustrationAsset(body,deps){const theme=await themeForUpdate(body);if(!theme.plan)fail('ILLUSTRATION_PLAN_REQUIRED');return generateIllustrationObject({theme,plan:theme.plan,slot:body.slot,instruction:body.instruction||'',previous:body.previous||null},deps)}


// Private PDF originals are kept in bounded chunks in the existing private bucket.
export const graphicPdfDependencies={
 ensureBucket:ensureGraphicBucket,getRecord:getGraphic,putRecord:write,
 readJson:async path=>storage(`object/${BUCKET}/${path}`,{signal:AbortSignal.timeout(30000)}).then(r=>r.json()),
 writeJson:async(path,value,upsert=true)=>storage(`object/${BUCKET}/${path}`,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':String(upsert)},body:JSON.stringify(value)}),
 readBytes:async path=>Buffer.from(await storage(`object/${BUCKET}/${path}`,{signal:AbortSignal.timeout(30000)}).then(r=>r.arrayBuffer())),
 writeBytes:async(path,bytes,upsert=false)=>storage(`object/${BUCKET}/${path}`,{method:'POST',headers:{'Content-Type':'application/octet-stream','x-upsert':String(upsert)},body:bytes}),
 list:async prefix=>{const rows=[];for(let offset=0;;offset+=100){const page=await storage(`object/list/${BUCKET}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:prefix.replace(/\/$/,''),limit:100,offset})}).then(r=>r.json());rows.push(...page);if(page.length<100)return rows;}},
 storePreview:storeTemplateAsset,validateThumbnail,
 sign:async path=>{const value=await storage(`object/sign/${BUCKET}/${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:900})}).then(r=>r.json()),signed=value.signedURL||value.signedUrl;if(!signed)fail('PDF_SOURCE_URL_FAILED',502);return signed.startsWith('http')?signed:process.env.SUPABASE_URL.replace(/\/$/,'')+(signed.startsWith('/storage/v1/')?'':'/storage/v1')+signed;}
};



