import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configuredPrintApi, requiredImageReviewVersions, verifyPrintApiCompatibility } from '../scripts/verify-print-api-compatibility.mjs';
import { release } from '../server/print-preview-release.js';
const root = fileURLToPath(new URL('..', import.meta.url));
const versions = await requiredImageReviewVersions(root);
const origin = 'https://school-calendar-editor-service.vercel.app/api/template-print-preflight';
const current = { deployment: 'production', pipelineVersion: release.pipelineVersion, imageReviewCriteriaVersions: versions };
function check(data=current, options={}) {
  return verifyPrintApiCompatibility(root, {
    endpointResolver: async () => origin, environment: 'preview',
    fetcher: async (url, init) => {
      assert.equal(url, origin); assert.equal(init.method, 'GET');
      assert.equal(init.headers, undefined); assert.equal(init.redirect, 'error');
      return {ok:true,json:async()=>data};
    }, ...options
  });
}
test('the deployed API accepts all current and historic versions', async()=> {
  assert.ok(versions.includes('template-image-print-quality.v3@0.1.1'));
  assert.deepEqual((await check()).required,versions);
});
test('prior enum mismatch blocks deployment', async()=> {
  await assert.rejects(check({...current,imageReviewCriteriaVersions:versions.filter(v=>!v.endsWith('@0.1.1'))}), /v3@0.1.1/);
});
test('retiring old criteria also blocks deployment', async()=> {
  await assert.rejects(check({...current,imageReviewCriteriaVersions:versions.slice(1)}), /v2@0.1.0/);
});
test('a future editor version is read from its actual module, not a manually synchronized constant', async()=> {
  const dir=await mkdtemp(resolve(tmpdir(),'print-compat-'));
  try {
    const path=resolve(dir,'apps/designer-studio/template-image-inspection.js');
    await mkdir(resolve(path,'..'),{recursive:true});
    await writeFile(path,(await readFile(resolve(root,'apps/designer-studio/template-image-inspection.js'),'utf8')).replace(/const VERSION='[^']+'/,"const VERSION='template-image-print-quality.v4@0.2.0'"));
    await assert.rejects(verifyPrintApiCompatibility(dir,{endpointResolver:async()=>origin,fetcher:async()=>({ok:true,json:async()=>current})}), /v4@0.2.0/);
  } finally {await rm(dir,{recursive:true,force:true});}
});
test('wrong Worker, wrong environment and missing metadata fail closed', async()=> {
  for (const data of [{...current,pipelineVersion:'W7'},{...current,deployment:'preview'},{...current,imageReviewCriteriaVersions:undefined},null])
    await assert.rejects(check(data),/PRINT_API_INCOMPATIBLE/);
});
test('unreachable or invalid API cannot silently pass', async()=> {
  for(const fetcher of [async()=>({ok:false,status:503}),async()=>{throw Error('timeout')},async()=>({ok:true,json:async()=>{throw Error('invalid JSON')}})])
    await assert.rejects(check(current,{fetcher}),/cannot verify/);
});
test('same configured API as publisher, including explicit overrides', async()=> {
  const keys=['VERCEL_ENV','VERCEL_GIT_COMMIT_REF','USER_SERVICE_REVIEW_API_URL','USER_SERVICE_PRINT_PREFLIGHT_API_URL'];
  const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  try{
    for(const k of keys)delete process.env[k];
    process.env.VERCEL_ENV='preview';
    process.env.VERCEL_GIT_COMMIT_REF='preview/integration-test';
    assert.equal(await configuredPrintApi(),origin);
    process.env.USER_SERVICE_REVIEW_API_URL='https://review.example.com/api/template-packages/review';
    assert.equal(await configuredPrintApi(),'https://review.example.com/api/template-print-preflight');
    process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL='https://print.example.com/api/template-print-preflight';
    assert.equal(await configuredPrintApi(),process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL);
    delete process.env.USER_SERVICE_REVIEW_API_URL;delete process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL;
    process.env.VERCEL_GIT_COMMIT_REF=release.integrationPreview;
    assert.equal(await configuredPrintApi(),release.printApi);
  }finally{for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}}
});
test('both Preview and Production invoke compatibility guard before emitting build files',async()=>{
  const source=await readFile(resolve(root,'scripts/build-vercel-static.mjs'),'utf8');
  assert.match(source,/if\(\['preview','production'\]\.includes\(process\.env\.VERCEL_ENV\)\)\{[\s\S]*?scheduleTarget\(process\.env\);[\s\S]*?await verifyPrintApiCompatibility\(root\);/);
  assert.ok(source.indexOf('await verifyPrintApiCompatibility(root)')<source.indexOf('await rm(output'));
});
