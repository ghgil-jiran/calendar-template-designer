import {supabaseRequest} from './template-persistence.js';
export function packageReferences(data){
 const ids=new Set();function visit(value){if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(visit);return;}if(typeof value.packageId==='string')ids.add(value.packageId);if(typeof value.capturedPackageId==='string')ids.add(value.capturedPackageId);if(value.graphicPackage?.id)ids.add(value.graphicPackage.id);for(const child of Object.values(value))visit(child);}visit(data);return ids;
}
// A package selection is provenance, not an output dependency. A frozen PDF
// source retains the original package identity (including legacy fallback).
// Missing independent image references are treated conservatively.
export function packagePrintReferences(data){
 const ids=new Set(),asset=value=>typeof value==='string'&&value.length>0;
 function visit(value){
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){value.forEach(visit);return;}
  const g=value.graphicSource;
  if(g&&typeof g==='object'){
   if(g.pdfSource){const id=g.pdfSource.packageId||g.packageId;if(typeof id==='string')ids.add(id);}
   else if(typeof g.packageId==='string'&&!([g.originalAssetId,value.assetId,value.assetRef,value.src,value.image?.assetId,value.image?.assetRef,value.image?.src].some(asset)))ids.add(g.packageId);
  }
  // Legacy slot/source records can contain the immutable PDF reference directly.
  if(value.pdfSource&&typeof value.pdfSource==='object'){
   const id=value.pdfSource.packageId||value.packageId;if(typeof id==='string')ids.add(id);
  }
  if(value.schemaVersion==='graphic-pdf-source.v1'&&typeof value.packageId==='string')ids.add(value.packageId);
  for(const child of Object.values(value))visit(child);
 }
 visit(data);return ids;
}
export function buildPackageUsage(packages,templates,versions,drafts=[],{references=packageReferences}={}){
 const map=new Map(packages.map(p=>[p.id,{verified:true,templates:[],historyTemplates:[]}])),byId=new Map(templates.map(t=>[t.id,t]));
 const add=(data,id,current)=>{const t=byId.get(id);if(!t)return;for(const key of references(data)){const usage=map.get(key);if(!usage)continue;const entries=current?usage.templates:usage.historyTemplates;if(!entries.some(e=>e.id===id))entries.push({id,name:t.name,state:t.state});}};
 for(const v of versions)add(v,v.template_id,byId.get(v.template_id)?.latest_version_id===v.id);
 for(const d of drafts)add(d,d.template_id,true);
 return packages.map(p=>{const usage=map.get(p.id);return {...p,usage:{...usage,count:usage.templates.length,historyCount:usage.historyTemplates.length}}});
}
async function all(query,path){let rows=[],offset=0;while(true){const page=await query(path+`&limit=10&offset=${offset}`);if(!Array.isArray(page))throw Error('패키지 사용 여부를 확인하지 못했습니다.');rows.push(...page);if(page.length<10)return rows;offset+=10;}}
// The DB filters candidates by the immutable ID, then the original recursive
// verifier checks the complete matching projection. Never infer "unused" from a failed query.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const projection='capturedPackageId:project_data->template->settings->graphicPackage->>id,masterElements:project_data->template->masterElements,elements:project_data->book->elementsByPage';
export function packageUsageFilter(ids){
 if(!ids.length||ids.some(id=>!uuid.test(id)))throw Error('INVALID_GRAPHIC_PACKAGE');
 return '&or=('+ids.flatMap(id=>[
  'project_data->template->settings->graphicPackage->>id.eq.'+id,
  'project_data->template->>masterElements.like.*'+id+'*',
  'project_data->book->>elementsByPage.like.*'+id+'*'
 ]).join(',')+')';
}
export async function withPackageUsage(packages,{query=supabaseRequest,includeHistory=true,references=packageReferences}={}){
 const ids=[...new Set(packages.map(p=>p.id))];
 if(!ids.length)return [];
 const versionRows=new Map(),draftRows=new Map();
 // Separate filters, so the URL stays bounded and matching large JSON documents
 // retain the existing 10-row page cap.
 for(let i=0;i<ids.length;i+=8){
  const filter=packageUsageFilter(ids.slice(i,i+8));
  const [versions,drafts]=await Promise.all([
   all(query,'template_versions?select=id,template_id,'+projection+filter+'&order=id.asc'),
   all(query,'template_drafts?select=template_id,'+projection+filter+'&order=template_id.asc')
  ]);
  for(const row of versions)versionRows.set(row.id,row);
  for(const row of drafts)draftRows.set(row.template_id,row);
 }
 const versions=[...versionRows.values()],drafts=[...draftRows.values()];
 const templateIds=[...new Set([...versions,...drafts].map(row=>row.template_id))];
 const templates=[];
 for(let i=0;i<templateIds.length;i+=50)templates.push(...await all(query,'template_projects?select=id,name,state,latest_version_id&id=in.('+templateIds.slice(i,i+50).map(encodeURIComponent).join(',')+')&order=id.asc'));
 if(references===packagePrintReferences&&templateIds.some(id=>!templates.some(t=>t.id===id)))throw Error("저장 버전의 템플릿 정보를 확인하지 못했습니다.");
 const latest=new Set(templates.map(t=>t.latest_version_id));
 return buildPackageUsage(packages,templates,includeHistory?versions:versions.filter(v=>latest.has(v.id)),drafts,{references}).map(p=>({...p,usage:{...p.usage,historyVerified:includeHistory}}));
}
export function assertPackageUnused(pkg){if(!pkg.usage?.verified||pkg.usage.historyVerified===false)throw Object.assign(Error('패키지 사용 여부를 확인한 뒤 다시 시도해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_USAGE_UNKNOWN'});if(pkg.usage.count||pkg.usage.historyCount)throw Object.assign(Error('현재 템플릿 또는 이전 저장 버전에서 사용하는 패키지입니다. 삭제 대신 보관을 이용해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_IN_USE'});}


export async function withPackagePrintUsage(packages,options={}){
 // The legacy full projection remains the fallback for environments without
 // the additive RPC, and the reference implementation for parity tests.
 if(options.query)return withPackageUsage(packages,{...options,includeHistory:true,references:packagePrintReferences});
 const rpc=options.rpc||supabaseRequest;
 return Promise.all(packages.map(async pkg=>{
  if(!uuid.test(pkg.id))throw Error('INVALID_GRAPHIC_PACKAGE');
  let result;
  try {
   result=await rpc('rpc/graphic_package_print_usage_v1',{
    method:'POST',body:JSON.stringify({target_package_id:pkg.id}),signal:AbortSignal.timeout(30000)
   });
  } catch(error) {
   // No stale or partial lookup may authorize deletion. Only the explicit
   // "function not installed" response permits the original exact verifier.
   if(!['PGRST202','42883'].includes(error.supabaseCode))throw error;
   return (await withPackageUsage([pkg],{includeHistory:true,references:packagePrintReferences}))[0];
  }
  const validRows=rows=>Array.isArray(rows)&&rows.every(row=>row&&uuid.test(row.id)&&typeof row.name==='string'&&typeof row.state==='string');
  if(result?.contract!=='graphic-package-print-usage.v1'||result.packageId!==pkg.id||result.verified!==true||!validRows(result.templates)||!validRows(result.historyTemplates))throw Error('패키지 인쇄 원본 의존 관계 응답을 확인하지 못했습니다.');
  const {templates,historyTemplates}=result;
  return {...pkg,usage:{verified:true,historyVerified:true,templates,historyTemplates,count:templates.length,historyCount:historyTemplates.length}};
 }));
}
export function assertPackagePrintUnused(pkg){
 if(!pkg.usage?.verified||pkg.usage.historyVerified!==true)throw Object.assign(Error('인쇄 원본 의존 관계를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_USAGE_UNKNOWN'});
 const usage=pkg.usage;
 if(usage.count||usage.historyCount){
  const names=[...new Set([...usage.templates,...usage.historyTemplates].map(t=>t.name))];
  const types=[usage.count?'현재 템플릿·초안':null,usage.historyCount?'이전 저장 버전':null].filter(Boolean).join(', ');
  throw Object.assign(Error('인쇄 원본 연결 또는 확인이 필요한 배경 연결이 있습니다 ('+types+'): '+names.join(', ')+'. 삭제 대신 보관해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_IN_USE'});
 }
}
