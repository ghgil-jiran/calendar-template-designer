import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {createGraphicPackage,uploadChunk,saveGraphicPackagePage,signPackageImageUpload,preparePackageImage,registerPackageImages,getGraphic,listGraphicCatalog} from '../server/graphic-library.js';

test('15-file direct batch keeps immutable original IDs, survives retry/reopen and preserves existing links',async()=>{
 const savedFetch=globalThis.fetch;process.env.SUPABASE_URL='https://test.supabase.co';process.env.SUPABASE_SERVICE_ROLE_KEY='test-only';
 const objects=new Map(),assets=new Map();let calls=0,packageWrites=0;
 const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
 const delay=()=>new Promise(r=>setTimeout(r,3));
 globalThis.fetch=async(url,opt={})=>{
  calls++;await delay();const u=new URL(url),path=u.pathname,method=opt.method||'GET';
  if(path.includes('/rest/v1/template_assets')){if(method==='POST'){const value=JSON.parse(opt.body),old=assets.get(value.content_hash);if(old)return json([]);const row={id:randomUUID(),...value};assets.set(value.content_hash,row);return json([row]);}return json([...assets.values()].filter(a=>'eq.'+a.content_hash===u.searchParams.get('content_hash')));}
  if(path.includes('/storage/v1/bucket/'))return json({id:'common-graphics',public:false,file_size_limit:25*1048576});
  if(path.includes('/object/upload/sign/'))return json({url:path.replace('/storage/v1','')+'?token=fixture'});
  if(path.includes('/object/sign/'))return json({signedURL:'/object/sign/test'});
  if(path.includes('/object/list/')){const {offset,limit}=JSON.parse(opt.body);return json([...objects.keys()].filter(k=>k.startsWith('common-graphics/graphics-library/')).sort().slice(offset,offset+limit).map(k=>({name:k.split('/').at(-1)})));}
  if(path.includes('/object/')){const key=path.split('/object/')[1];if(method==='DELETE'){for(const part of JSON.parse(opt.body).prefixes)objects.delete(key+'/'+part);return json({});}if(method==='POST'){const bytes=Buffer.from(opt.body);if(key.includes('graphics-library/')&&JSON.parse(bytes).schemaVersion==='graphic-package.v1')packageWrites++;if(opt.headers['x-upsert']==='false'&&objects.has(key))return json({error:'Duplicate'},400);objects.set(key,bytes);return json({});}return objects.has(key)?new Response(objects.get(key)):json({},404);}
  throw Error(path);
 };
 const thumb='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9l0AAAAASUVORK5CYII=';
 const fixture=(i,set)=>{const bytes=Buffer.alloc(1250000,i+set);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);return {bytes,body:{name:'image-'+i+'.png',fileName:'image-'+i+'.png',width:800,height:600,mimeType:'image/png',uploadId:randomUUID(),total:2,byteSize:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),previewDataUrl:thumb,thumbnailDataUrl:thumb}}};
 try{
  let base=await createGraphicPackage({name:'Baseline'}),start=performance.now(),count=calls,writes=packageWrites;
  for(let i=0;i<15;i++){const {bytes,body}=fixture(i,20);await Promise.all([0,1].map(index=>uploadChunk({uploadId:body.uploadId,total:2,index,data:bytes.subarray(index*1048576,(index+1)*1048576).toString('base64')})));base=(await saveGraphicPackagePage({...body,packageId:base.id,expectedRevision:base.revision,assetKind:'image',registerOnly:true})).package;}
  const baseline={ms:Math.round(performance.now()-start),calls:calls-count,writes:packageWrites-writes};assert.equal(base.registeredGraphicIds.length,15);
  let pkg=await createGraphicPackage({name:'Batch'});start=performance.now();count=calls;writes=packageWrites;const all=[];
  for(let n=0;n<15;n+=3){const prepared=await Promise.all(Array.from({length:3},async(_,j)=>{const {bytes,body}=fixture(n+j,70);const input={...body,packageId:pkg.id};const signed=await signPackageImageUpload(input);assert.ok(signed.uploadUrl.includes(pkg.id));objects.set('common-graphics/graphics-direct-uploads/'+pkg.id+'/'+body.uploadId,bytes);const result=await preparePackageImage({...input,directUpload:true});assert.equal(result.graphic.uploadContentHash,body.sha256);assert.equal(result.graphic.byteSize,bytes.length);return {id:result.graphic.id,input,bytes};}));all.push(...prepared);
   const rev=pkg.revision;pkg=(await registerPackageImages({packageId:pkg.id,expectedRevision:rev,graphicIds:prepared.map(x=>x.id)})).package;
  }
  const improved={ms:Math.round(performance.now()-start),calls:calls-count,writes:packageWrites-writes};console.log('15-file storage mock (3ms per call):',JSON.stringify({baseline,improved}));
  assert.equal(improved.writes,5);assert.equal(baseline.writes,15);assert.deepEqual((await getGraphic(pkg.id)).registeredGraphicIds,all.map(x=>x.id));const catalog=await listGraphicCatalog();assert.equal(catalog.packages.find(p=>p.id===pkg.id).registeredGraphicIds.length,15);
  for(const row of all){const g=await getGraphic(row.id),asset=[...assets.values()].find(a=>a.id===g.originalAssetId);assert.ok(objects.get('template-assets/'+asset.storage_path).equals(row.bytes));}
  const retry=await preparePackageImage({...all[0].input,directUpload:true});assert.equal(retry.graphic.id,all[0].id);const retryLink=await registerPackageImages({packageId:pkg.id,expectedRevision:1,graphicIds:[all[0].id]});assert.equal(retryLink.package.revision,pkg.revision);
  const bad=fixture(16,100),badInput={...bad.body,packageId:pkg.id};objects.set('common-graphics/graphics-direct-uploads/'+pkg.id+'/'+bad.body.uploadId,Buffer.from('invalid'));await assert.rejects(()=>preparePackageImage({...badInput,directUpload:true}),e=>e.code==='GRAPHIC_UPLOAD_HASH_MISMATCH');
  assert.equal((await getGraphic(base.id)).registeredGraphicIds.length,15);
 }finally{globalThis.fetch=savedFetch;delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SERVICE_ROLE_KEY;}
});
