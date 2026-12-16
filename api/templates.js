import { assertInternalAccess, changeTemplateState, deleteTemplate, getTemplate, getTemplateMetadata, listDeletedCatalogKeys, listTemplates, readJson, savePaperCatalog, saveVersion, sendError, sendJson, supabaseRequest } from '../server/template-persistence.js';
import { forwardReviewPackage } from '../server/user-service-review-publisher.js';
import {createHash} from 'node:crypto';
import {resolvePdfBackgroundPrintSources} from '../server/pdf-background-print-source.js';
import {graphicPdfDependencies} from '../server/graphic-library.js';
import {checkRenderAccess} from '../server/production-print-package.js';

const UUID=/^[0-9a-f-]{36}$/i,SHA=/^[0-9a-f]{64}$/i;
function env(name){const value=process.env[name]?.trim();if(!value)throw Object.assign(new Error(`Missing ${name}`),{statusCode:503,code:'SERVER_NOT_CONFIGURED'});return value}
function record(value){return value&&typeof value==='object'&&!Array.isArray(value)?value:null}
async function storage(path,options={}){const url=env('SUPABASE_URL').replace(/\/$/,''),key=env('SUPABASE_SERVICE_ROLE_KEY'),result=await fetch(`${url}/storage/v1/${path}`,{...options,headers:{apikey:key,Authorization:`Bearer ${key}`,...options.headers}});if(!result.ok){const detail=await result.text().catch(()=>"");console.error('[editor-print-storage]',{status:result.status,path,detail:detail.slice(0,300)});throw Object.assign(new Error(`Storage request failed: ${result.status} · ${path}`),{statusCode:502,code:'STORAGE_FAILED'})}return result}
async function signedAsset(path){const result=await storage(`object/sign/template-packages/${path.split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600})}),body=await result.json(),signed=body.signedURL||body.signedUrl;if(!signed)throw new Error('Signed asset URL missing');if(signed.startsWith('http'))return signed;const base=env('SUPABASE_URL').replace(/\/$/,'');return signed.startsWith('/storage/v1/')?`${base}${signed}`:`${base}/storage/v1${signed.startsWith('/')?'':'/'}${signed}`}
function resolveAssets(value,urls){if(typeof value==='string'&&value.startsWith('package-asset://'))return urls[value.slice(16)]||value;if(Array.isArray(value))return value.map(item=>resolveAssets(item,urls));const object=record(value);if(object?.ref==='package'&&urls[object.id])return {...object,ref:'url',src:urls[object.id]};return object?Object.fromEntries(Object.entries(object).map(([key,item])=>[key,resolveAssets(item,urls)])):value}
async function printRenderSource(url,request){const query=new URL(url,'http://localhost').searchParams,jobId=query.get('printRenderJob')||'',sha256=query.get('sha256')||'';if(!UUID.test(jobId)||!SHA.test(sha256))throw Object.assign(new Error('Invalid render source identity'),{statusCode:400,code:'INVALID_RENDER_SOURCE_IDENTITY'});const jobs=await supabaseRequest(`template_print_preflight_jobs?select=id,template_id,template_version,package_sha256,package_storage_path,payload&id=eq.${encodeURIComponent(jobId)}&limit=1`),job=jobs[0];if(!job||job.package_sha256!==sha256)throw Object.assign(new Error('Render source not found'),{statusCode:404,code:'RENDER_SOURCE_NOT_FOUND'});checkRenderAccess(job,request.headers?.['x-production-print-token']);const artifact=await storage(`object/template-packages/${String(job.package_storage_path).split('/').map(encodeURIComponent).join('/')}`),bytes=Buffer.from(await artifact.arrayBuffer());if(createHash('sha256').update(bytes).digest('hex')!==job.package_sha256)throw Object.assign(Error('인쇄 입력 파일의 SHA-256이 다릅니다.'),{statusCode:409});const bundle=JSON.parse(bytes.toString('utf8')),urls={};if(job.payload?.production&&Object.keys(job.payload.production).some(key=>bundle.publishing?.production?.[key]!==job.payload.production[key]))throw Object.assign(Error('인쇄 입력의 교정 버전이 다릅니다.'),{statusCode:409});for(const asset of Array.isArray(bundle.assets)?bundle.assets:[]){if(asset?.id&&asset?.storagePath){const url=await signedAsset(asset.storagePath);urls[asset.id]=url;if(asset.packagePath)urls[asset.packagePath]=url}}const projectData=resolveAssets(bundle?.template?.projectData,urls);if(!projectData?.book?.pageInstances?.length)throw Object.assign(new Error('Package project data missing'),{statusCode:409,code:'PROJECT_DATA_MISSING'});return {schemaVersion:'editor-print-render-source.v1',rendererId:'template-editor-review-dom.v1',jobId,templateId:job.template_id,version:job.template_version,sha256,projectData,pdfBackgroundPlans:await resolvePdfBackgroundPrintSources(projectData,graphicPdfDependencies,{pageNumber:query.has('page')?Number(query.get('page')):null})}}

export default async function handler(request, response) {
  try {
    if (request.method === 'POST') {
      const body=await readJson(request);
      if(body?.operation==='publish-review'){
        const authorization=String(request.headers?.authorization||request.headers?.Authorization||'');
        return sendJson(response,200,await forwardReviewPackage({authorization,body:body.reviewBody}));
      }
      await assertInternalAccess(request);
      if(body?.operation==='save-paper-catalog')return sendJson(response,200,await savePaperCatalog(body));
      if(body?.operation==='change-state')return sendJson(response,200,await changeTemplateState(body));
      return sendJson(response, 201, await saveVersion(body));
    }
    if (request.method === 'GET') {
      const query=new URL(request.url,'http://localhost').searchParams;
      if(query.has('printRenderJob')){response.setHeader('Cache-Control','no-store');return sendJson(response,200,await printRenderSource(request.url,request));}
      await assertInternalAccess(request);
      const templateId = query.get('id');
      if(templateId)return sendJson(response,200,await (query.get('metadata')==='1'?getTemplateMetadata(templateId):getTemplate(templateId)));
      const startedAt=Date.now(),[templates,deletedCatalogKeys]=await Promise.all([listTemplates(),listDeletedCatalogKeys()]);
      console.log('[template-library] remote list loaded',{templateCount:templates.length,deletedCatalogKeyCount:deletedCatalogKeys.length,durationMs:Date.now()-startedAt});
      return sendJson(response,200,{templates,deletedCatalogKeys});
    }
    await assertInternalAccess(request);
    if (request.method === 'DELETE') return sendJson(response, 200, await deleteTemplate(await readJson(request)));
    response.setHeader('Allow', 'GET, POST, DELETE');
    return sendJson(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  } catch (error) { return sendError(response, error); }
}


