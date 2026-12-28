import {supabaseRequest} from './template-persistence.js';
export function packageReferences(data){
 const ids=new Set();function visit(value){if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(visit);return;}if(typeof value.packageId==='string')ids.add(value.packageId);if(typeof value.capturedPackageId==='string')ids.add(value.capturedPackageId);if(value.graphicPackage?.id)ids.add(value.graphicPackage.id);for(const child of Object.values(value))visit(child);}visit(data);return ids;
}
export function buildPackageUsage(packages,templates,versions,drafts=[]){
 const map=new Map(packages.map(p=>[p.id,{verified:true,templates:[],historyTemplates:[]}])),byId=new Map(templates.map(t=>[t.id,t]));
 const add=(data,id,current)=>{const t=byId.get(id);if(!t)return;for(const key of packageReferences(data)){const usage=map.get(key);if(!usage)continue;const entries=current?usage.templates:usage.historyTemplates;if(!entries.some(e=>e.id===id))entries.push({id,name:t.name,state:t.state});}};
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
export async function withPackageUsage(packages,{query=supabaseRequest,includeHistory=true}={}){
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
 const latest=new Set(templates.map(t=>t.latest_version_id));
 return buildPackageUsage(packages,templates,includeHistory?versions:versions.filter(v=>latest.has(v.id)),drafts).map(p=>({...p,usage:{...p.usage,historyVerified:includeHistory}}));
}
export function assertPackageUnused(pkg){if(!pkg.usage?.verified||pkg.usage.historyVerified===false)throw Object.assign(Error('패키지 사용 여부를 확인한 뒤 다시 시도해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_USAGE_UNKNOWN'});if(pkg.usage.count||pkg.usage.historyCount)throw Object.assign(Error('현재 템플릿 또는 이전 저장 버전에서 사용하는 패키지입니다. 삭제 대신 보관을 이용해 주세요.'),{statusCode:409,code:'GRAPHIC_PACKAGE_IN_USE'});}

