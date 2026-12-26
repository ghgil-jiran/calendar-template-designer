import {createHash} from 'node:crypto';
import {omitUnusedMonthlyPhotos} from './published-image-selection.ts';
import {assertNativeProject,fieldsForProject,photoSlotsForProject,type NativeProject} from '../lib/materials/native-project.ts';
import {majorPageNumbers,calendarKind} from '../lib/materials/template-preview.ts';
import type {CatalogResponse,TemplateCard} from '../lib/api/contracts';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createPublishedReader(settings:{url:string;key:string;fetcher?:typeof fetch}){
 const url=settings.url.trim().replace(/\/$/,''),key=settings.key.trim(),fetch=settings.fetcher||globalThis.fetch;
 if(!/^https:\/\//.test(url)||!key)throw Error('템플릿 연결 설정이 준비되지 않았습니다.');
 function config(){return {url,key};}
async function rows(path:string):Promise<NativeProject[]>{const {url,key}=config();const response=await fetch(`${url}/rest/v1/${path}`,{headers:{apikey:key,Authorization:`Bearer ${key}`},cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok){
 const error=await response.json().catch(()=>null);
 throw Object.assign(Error('게시 템플릿을 불러오지 못했습니다.'),{code:error?.code});
 }return response.json();}
async function publishedRows(id?:string){
 const query='template_projects?select=*&state=eq.published&order=updated_at.desc,id.asc';
 if(id)return rows(query+`&id=eq.${encodeURIComponent(id)}&limit=1`);
 const result:NativeProject[]=[];
 for(let offset=0;;offset+=100){const page=await rows(query+`&limit=100&offset=${offset}`);result.push(...page);if(page.length<100)return result;}
}
function card(row:NativeProject,version:NativeProject):TemplateCard{
 const p=version.project_data;assertNativeProject(p);const pages=p.book.pageInstances,kind=calendarKind(p);
 const configuredAudience=p.template.metadata?.audience;
 const audience=configuredAudience==='business'||configuredAudience==='personal'?configuredAudience:'school';
 return {audience,calendarKind:kind,majorPages:majorPageNumbers(pages),id:row.id,version:Number(version.version_number),name:row.name,description:audience!=='school'?p.template.metadata?.description||`${pages.length}면 탁상달력이에요.`:kind==='poster'?`${pages.length}면 벽보형 학사달력이에요.`:/사계절.*산수/.test(row.name)?'사계절 산수 배경에 학교 사진과 학사일정을 담아, 우리 학교의 일 년을 따뜻하게 전해요.':/플라워|꽃/.test(row.name)?'꽃의 계절감과 학교 사진이 어우러져, 우리 학교의 일 년을 화사하게 담아요.':`학교 사진과 학사일정을 담아 우리 학교의 일 년을 완성하는 ${pages.length}면 탁상달력이에요.`,note:`${p.productType.pageSize.width} × ${p.productType.pageSize.height} mm · ${kind==='poster'?'벽보형':'탁상형'}`,previewKind:'published',sourceUrl:`/api/workspace/templates/${row.id}?version=${version.version_number}`,coverUrl:null,representativePages:pages.map((_:unknown,i:number)=>i+1).filter((_:unknown,i:number)=>[1,2,3,4].includes(i)),pageCount:pages.length,widthMm:p.productType.pageSize.width,heightMm:p.productType.pageSize.height,period:`${p.settings.year}년 ${p.settings.startMonth||1}월부터`,pages:pages.map((page:NativeProject,i:number)=>({number:i+1,label:kind==='poster'?`벽보형 ${i+1}면`:page.label||(page.calendarMonth?`${page.calendarMonth}월 ${String(page.role).endsWith('front')?'월력 앞면':'월력 뒷면'}`:page.role==='cover-front'?'표지':page.semanticPageRole==='school-symbols'?'학교 상징':`달력 ${i+1}면`),imageUrl:null})),composition:[{label:'전체',count:pages.length}],fields:fieldsForProject(p),photoSlots:photoSlotsForProject(p),photoGuide:'교체할 수 있는 사진 영역에 준비한 사진을 배정해 주세요.'};
}
async function catalogIndex(){
 const [published,links]=await Promise.all([publishedRows(),rows('template_paper_links?select=a3_id,a2_id,representative_id').catch(error=>{
  if(['PGRST205','42P01'].includes(error.code))return [];
  throw error;
 })]);
 const revision=createHash('sha256').update(JSON.stringify([
  published.map(r=>[r.id,r.latest_version_id,r.updated_at,r.visible_in_customer_catalog,r.name]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),
  links.map(r=>[r.a3_id,r.a2_id,r.representative_id]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))
 ])).digest('hex');
 return {published,links,revision};
}
async function publishedCatalogRevision(){return (await catalogIndex()).revision;}
async function publishedCatalog():Promise<CatalogResponse>{
 const {published,links,revision}=await catalogIndex();
 const templates=published.filter(row=>{
  const pair=links.find(link=>row.id===link.a3_id||row.id===link.a2_id);
  return pair?row.id===pair.representative_id:row.visible_in_customer_catalog!==false;
 });
 const ids=[...new Set(published.filter(row=>templates.includes(row)||links.some(link=>row.id===link.a3_id||row.id===link.a2_id)).map(r=>r.latest_version_id).filter(x=>uuid.test(x)))],versions:NativeProject[]=[];
 for(let i=0;i<ids.length;i+=50)versions.push(...await rows(`template_versions?select=id,template_id,version_number,catalog_format:project_data->format,catalog_settings:project_data->settings,catalog_product:project_data->productType,catalog_pages:project_data->book->pageInstances,catalog_metadata:project_data->template->metadata,catalog_thumbnail:project_data->template->thumbnail,catalog_previews:project_data->template->savedPagePreviews,catalog_publishing:project_data->template->publishing&state=eq.published&id=in.(${ids.slice(i,i+50).join(',')})`));
 for(const record of versions)if(!record.project_data)record.project_data={format:record.catalog_format,settings:record.catalog_settings,productType:record.catalog_product,template:{masters:{},masterElements:{},metadata:record.catalog_metadata,thumbnail:record.catalog_thumbnail,savedPagePreviews:record.catalog_previews,publishing:record.catalog_publishing},book:{school:{},pageInstances:record.catalog_pages,elementsByPage:{}}};
 const cards=published.flatMap(row=>{
  const version=versions.find(v=>v.id===row.latest_version_id&&v.template_id===row.id);
  if(!version)return [];
  const product=version.project_data.productType;
  const desk=calendarKind(version.project_data)==='desk';
  if(desk&&product?.pageSize?.width===297&&product?.pageSize?.height===205.615)return [];
  const linkedDeskBase=desk&&product?.pageSize?.width===260&&product?.pageSize?.height===180&&links.some(link=>link.a3_id===row.id);
  return templates.includes(row)||linkedDeskBase?[card(row,version)]:[];
 });
 await Promise.all(cards.map(async item=>{
  const record=versions.find(v=>v.template_id===item.id&&Number(v.version_number)===item.version);
  const saved=record?.project_data?.template?.savedPagePreviews;
  if(saved){
   item.coverUrl=null;
   if(saved.schemaVersion==='saved-page-previews.v1'&&saved.editorVersion===item.version){
    const wanted=new Set([1,...item.representativePages,...(item.majorPages||[])].map(n=>record.project_data.book.pageInstances[n-1]?.id));
    const previewData=await hydrate({pages:saved.fingerprintSchema==='te-page-preview.v1'?(saved.pages||[]).filter((entry:NativeProject)=>wanted.has(entry.pageId)):saved.pages});
    for(const entry of previewData.pages||[]){const index=record.project_data.book.pageInstances.findIndex((p:NativeProject)=>p.id===entry.pageId);if(index>=0&&typeof entry.dataUrl==='string')item.pages[index].imageUrl=entry.dataUrl;}
    if(item.pages[0]?.imageUrl)item.coverUrl=item.pages[0].imageUrl;
   }
  }
  if([1,...item.representativePages].some(n=>!item.pages[n-1]?.imageUrl))await storedPreviews(item,record?.project_data);
  if(item.coverUrl?.startsWith('acdl-asset://')){const hydrated=await hydrate({image:item.coverUrl});item.coverUrl=hydrated.image;}
 }));
 const paperPairs=links.flatMap((link):[TemplateCard,TemplateCard][]=>{
  const pair=[link.a3_id,link.a2_id].map(id=>{
   const row=published.find(item=>item.id===id);
   const version=row&&versions.find(item=>item.id===row.latest_version_id&&item.template_id===id);
   return version?{...card(row,version),coverUrl:null}:null;
  });
  const [base,large]=pair;
  if(!base||!large||base.audience!==large.audience||base.calendarKind!==large.calendarKind||base.period!==large.period||base.pageCount!==large.pageCount)return [];
  const validSize=base.calendarKind==='poster'
   ?base.widthMm===297&&base.heightMm===420&&large.widthMm===420&&large.heightMm===594
   :base.calendarKind==='desk'&&base.widthMm===260&&base.heightMm===180&&large.widthMm===297&&large.heightMm===205.615;
  return validSize?[[base,large]]:[];
 });
 return {revision,paperPairs,mode:'published' as const,notice:'게시된 템플릿입니다. 입력 자료의 서버 저장·로그인 연결은 준비 중입니다.',templates:cards};
}
// Read only the package explicitly linked by this saved editor version.
async function storedPreviews(item:TemplateCard,project:NativeProject){
 const reviewed=project?.template?.publishing?.lastReviewPackage,preview=project?.template?.thumbnail?.packagePreview;
 const fromThumbnail=!!(preview?.storagePath&&preview?.assetId&&preview?.sha256),identity=fromThumbnail?preview:reviewed;
 if(!identity?.templateId||!identity?.version)return;
 if(!/^[a-z0-9][a-z0-9-]*$/i.test(identity.templateId)||!/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i.test(identity.version))return;
 if(preview&&(preview.templateId!==identity.templateId||preview.version!==identity.version))return;
 const [record]=await rows(`template_packages?select=template_id,version,package_sha256,manifest&template_id=eq.${encodeURIComponent(identity.templateId)}&version=eq.${encodeURIComponent(identity.version)}&limit=1`);
 if(!record||record.template_id!==identity.templateId||record.version!==identity.version||!fromThumbnail&&record.package_sha256!==identity.sha256)return;
 if(fromThumbnail&&!(record.manifest?.assets||[]).some((a:NativeProject)=>a.id===preview.assetId&&a.sha256===preview.sha256&&a.storagePath===preview.storagePath))return;
 const manifest=record.manifest;if(manifest?.sourceEditorRevision!==item.version)return;if(manifest?.templateId!==identity.templateId||manifest?.version!==identity.version)return;
 const prefix=`${identity.templateId}/${identity.version}/assets/`,assets=manifest.assets||[],pages=project.book.pageInstances;
 const entries=(manifest.pagePreviews?.pages||[]).filter((entry:NativeProject)=>Number.isInteger(entry.index)&&entry.index>=0&&(entry.index===0||item.representativePages.includes(entry.index+1))&&entry.index<pages.length&&entry.pageId===pages[entry.index].id&&!item.pages[entry.index]?.imageUrl);
 await Promise.all(entries.map(async(entry:NativeProject)=>{
  const asset=assets.find((a:NativeProject)=>a.id===entry.assetId&&a.sha256===entry.sha256);
  if(!asset?.storagePath?.startsWith(prefix)||asset.storagePath.split('/').includes('..'))return;
  const response=await fetch(`${url}/storage/v1/object/sign/template-packages/${asset.storagePath.split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('저장된 미리보기를 불러오지 못했습니다.');
  const data=await response.json(),path=data.signedURL||data.signedUrl;
  if(typeof path!=='string')throw Error('미리보기 주소를 확인해 주세요.');
  const signed=new URL(path.startsWith('http')?path:path.startsWith('/storage/v1/')?url+path:url+'/storage/v1'+(path.startsWith('/')?'':'/')+path);
  if(signed.origin!==new URL(url).origin||!signed.pathname.startsWith('/storage/v1/object/sign/template-packages/'))throw Error('미리보기 주소를 확인해 주세요.');
  item.pages[entry.index].imageUrl=signed.href;
 }));
 if(item.pages[0]?.imageUrl)item.coverUrl=item.pages[0].imageUrl;
}
function signedUrl(path:string,base:string){
 const result=new URL(path.startsWith('http')?path:path.startsWith('/storage/v1/')?base+path:base+'/storage/v1'+(path.startsWith('/')?'':'/')+path);
 if(result.origin!==new URL(base).origin||!result.pathname.startsWith('/storage/v1/object/sign/template-assets/'))throw Error('자산 주소를 확인해 주세요.');return result.href;
}
// Traverse reference strings without constructing a project-sized JSON string.
function mapStrings(value:unknown,convert:(value:string)=>string):unknown{
 if(typeof value==='string')return convert(value);
 if(Array.isArray(value))return value.map(item=>mapStrings(item,convert));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,mapStrings(item,convert)]));
 return value;
}
function collectAssetIds(value:unknown,ids:Set<string>){
 if(typeof value==='string'){const m=/^acdl-asset:\/\/([0-9a-f-]{36})$/i.exec(value);if(m)ids.add(m[1]);}
 else if(value&&typeof value==='object')for(const child of Object.values(value))collectAssetIds(child,ids);
}
async function hydrate(project:NativeProject){
 const found=new Set<string>();collectAssetIds(project,found);const ids=[...found];if(!ids.length)return project;
 if(ids.length>500)throw Error('템플릿 자산 수가 너무 많습니다.');
 const assets=await rows(`template_assets?select=id,storage_bucket,storage_path&id=in.(${ids.join(',')})`),urls=new Map<string,string>();const {url,key}=config();
 await Promise.all(assets.map(async asset=>{if(asset.storage_bucket!=='template-assets')throw Error('자산 저장 위치를 확인해 주세요.');const r=await fetch(`${url}/storage/v1/object/sign/template-assets/${String(asset.storage_path).split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('템플릿 이미지를 불러오지 못했습니다.');const s=await r.json(),path=s.signedURL||s.signedUrl;if(typeof path!=='string')throw Error('자산 주소를 확인해 주세요.');urls.set(`acdl-asset://${asset.id}`,signedUrl(path,url));}));
 if(ids.some(id=>!urls.has(`acdl-asset://${id}`)))throw Error('템플릿 이미지가 누락되었습니다.');
 return mapStrings(project,value=>urls.get(value)||value) as NativeProject;
}
async function publishedSource(id:string,version:number){
 if(!uuid.test(id)||!Number.isInteger(version)||version<1)throw Error('템플릿 식별자가 올바르지 않습니다.');
 const [row]=await publishedRows(id);if(!row)throw Error('게시된 템플릿이 없습니다.');
 const [record]=await rows(`template_versions?select=id,template_id,version_number,project_data&state=eq.published&id=eq.${row.latest_version_id}&template_id=eq.${id}&version_number=eq.${version}&limit=1`);if(!record)throw Error('템플릿 버전이 변경되었습니다. 목록을 다시 열어 주세요.');assertNativeProject(record.project_data);
 // Legacy templates reference designer-local sample files. Use the same files bundled with this renderer.
 const project=mapStrings(record.project_data,value=>value.replace(/^(?:\.\/|\/)?assets\/sample-school\/(jiran-(?:(?:building|flower|logo|song|tree)\.webp|logo-composite\.svg))$/,'/generated/page-runtime/assets/sample-school/$1')
  ) as NativeProject;
 if(project.template?.savedPagePreviews?.fingerprintSchema==='te-page-preview.v1')delete project.template.savedPagePreviews; // editor cache is not part of customer editing/backup
 return {templateId:id,version,project:await hydrate(omitUnusedMonthlyPhotos(project))};
}

async function receiptSource(id:string,version:number){
 if(!uuid.test(id)||!Number.isSafeInteger(version)||version<1)throw Error('템플릿 버전을 확인해 주세요.');
 const records=await rows(`template_versions?select=project_data&template_id=eq.${id}&version_number=eq.${version}&state=eq.published&limit=2`);
 if(records.length!==1)throw Error('접수에 사용한 게시 템플릿 버전을 찾지 못했어요.');
 assertNativeProject(records[0].project_data);
 return records[0].project_data;
}
async function illustrations(version?:string){
 const path=version?`illustrations/${version}.json`:'illustrations.json';
 const response=await fetch(`${url}/storage/v1/object/common-graphics/customer-publications/${path}`,{
  headers:{apikey:key,Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(12000)
 });
 if(!response.ok){
  const failure=await response.json().catch(()=>null);
  const missing=new Set(['NoSuchKey','NoSuchBucket','not_found','Not Found']);
  if(response.status===404||response.status===400&&(missing.has(failure?.code)||missing.has(failure?.error)||['Object not found','Bucket not found','The resource was not found'].includes(failure?.message)))return {version:null,items:[]};
  console.error('customer illustration publication read failed',{status:response.status});
  throw Error('일러스트 목록을 불러오지 못했습니다.');
 }
 const catalog=await response.json();
 if(catalog.schemaVersion!=='customer-illustrations.v1'||!Array.isArray(catalog.items))throw Error('일러스트 목록 형식을 확인해 주세요.');
 const items=catalog.items.flatMap((item:NativeProject)=>{
  const {id,name,revision,originalAssetId,vectorObject,image}=item;
  if(!uuid.test(id)||typeof name!=='string')return [];
  if(vectorObject)return [{id,name,revision,originalAssetId,vectorObject}];
  if(!/^[a-f0-9]{64}$/.test(catalog.version)||!uuid.test(originalAssetId)||
    !['image/png','image/jpeg','image/webp','image/svg+xml'].includes(image?.mimeType)||!(image.width>0&&image.height>0))return [];
  return [{id,name,revision,originalAssetId,image:{...image,version:catalog.version}}];
 });
 return {version:catalog.version,items};
}
async function illustrationImage(id:string,version:string){
 if(!uuid.test(id)||!/^[a-f0-9]{64}$/.test(version))return null;
 const catalog=await illustrations(version);
 const item=catalog.version===version&&catalog.items.find((entry:NativeProject)=>entry.id===id&&entry.image);
 if(!item)return null;
 const [asset]=await rows(`template_assets?select=storage_bucket,storage_path&id=eq.${item.originalAssetId}&limit=1`);
 if(asset?.storage_bucket!=='template-assets'||typeof asset.storage_path!=='string')return null;
 const path=asset.storage_path.split('/').map(encodeURIComponent).join('/');
 const response=await fetch(`${url}/storage/v1/object/template-assets/${path}`,{
  headers:{apikey:key,Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(15000)
 });
 return response.ok?{body:response.body,mimeType:item.image.mimeType}:null;
}
return {publishedCatalog,publishedCatalogRevision,publishedSource,receiptSource,illustrations,illustrationImage};
}


