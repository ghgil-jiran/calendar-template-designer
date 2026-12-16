import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {forwardReviewPackage} from '../server/user-service-review-publisher.js';

const qualitySource=readFileSync(new URL('../apps/designer-studio/image-quality-policy.js',import.meta.url),'utf8');
const source=readFileSync(new URL('../apps/designer-studio/template-publishing-runtime.js',import.meta.url),'utf8');
const studioRuntimeSource=readFileSync(new URL('../apps/designer-studio/features/studio-runtime-core.js',import.meta.url),'utf8');
const proxySource=readFileSync(new URL('../api/templates.js',import.meta.url),'utf8');
const vercel=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
function runtime(){const window={crypto:globalThis.crypto,fetch:globalThis.fetch,TextEncoder,FileReader:class{}};vm.runInNewContext(qualitySource+";window.ACDLImageQualityPolicy=globalThis.ACDLImageQualityPolicy;"+source,{window,TextEncoder,FileReader:window.FileReader,structuredClone,btoa,atob,decodeURIComponent});return window.ACDLTemplatePublishing}

test('snapshot review bundle preserves the complete editor project and preview contract',()=>{const api=runtime(),project={productType:{category:'desk',pageSize:{width:260,height:180,unit:'mm'}},settings:{startMonth:3},template:{publishing:{dataRequirements:[{path:'school.name',stage:'project-create-required'},{path:'monthlyImages',stage:'optional',fallback:'sample'}]}},book:{pageInstances:[{id:'cover',role:'cover-front'},{id:'month',role:'monthly-front'}]}};const representativeAsset={id:'11111111-1111-4111-8111-111111111111',storagePath:'test-template/1.0.0/assets/preview',mimeType:'image/svg+xml',sha256:'a'.repeat(64)},bundle=api.buildBundle(project,{id:'test-template',version:'1.0.0',name:'테스트',productType:'desk',representativeAsset});assert.equal(bundle.template.kind,'designer-project-snapshot');assert.equal(bundle.template.projectData,project);assert.equal(bundle.bindings.bindings[0].required,true);assert.equal(bundle.bindings.bindings[1].missing,'sample');assert.equal(bundle.manifest.status,'review');assert.equal(bundle.manifest.publishable,false);assert.deepEqual(JSON.parse(JSON.stringify(bundle.manifest.representativePreview)),{mode:'cover-page',pageId:'cover',role:'cover-front',assetId:representativeAsset.id,storagePath:representativeAsset.storagePath,mimeType:representativeAsset.mimeType,sha256:representativeAsset.sha256});assert.deepEqual(JSON.parse(JSON.stringify(bundle.manifest.pagePreviews)),{schemaVersion:'template-page-previews.v1',mode:'stored-image',source:'editor-page-capture',pages:[{index:0,pageId:'cover',role:'cover-front',assetId:null,sha256:null,mode:'stored-image'},{index:1,pageId:'month',role:'monthly-front',assetId:null,sha256:null,mode:'stored-image'}]})});

test('package id normalization is stable and accepted by the user service contract',()=>{const api=runtime();assert.equal(api.packageId('TPL 2027 / Desk 01'),'tpl-2027-desk-01');assert.match(api.packageId('한글 이름'),/^template-\d+$/)});

test('new temporary templates receive a readable name and deterministic package identity',()=>{const api=runtime(),project={productType:{category:'desk',pageSize:{width:260,height:180}},settings:{frontInsertCount:0,rearInsertCount:0},template:{settings:{aiDesignSpec:{styleId:'editorial-graphic',styleSnapshots:[{id:'editorial-graphic',name:'에디토리얼 그래픽'}]}}}};const identity=api.publicationIdentity(project,'20260914_002',{id:'tpl-1789367395367',stableKey:'tpl-1789367395367'});assert.equal(identity.name,'탁상형 260×180 · 기본 구성 · 에디토리얼 그래픽 · 02');assert.equal(identity.id,'desk-260x180-basic-editorial-graphic-02')});

test('image data URLs are deduplicated into independently uploaded package assets',async()=>{const api=runtime(),source='data:image/png;base64,aGVsbG8=',result=await api.externalizeAssets({cover:source,nested:[source]},{templateId:'desk-test',version:'1.0.0'});assert.equal(result.assets.length,1);assert.equal(result.assets[0].mimeType,'image/png');assert.equal(result.assets[0].byteLength,5);assert.match(result.assets[0].id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);assert.equal(result.project.cover,`package-asset://${result.assets[0].id}`);assert.equal(result.project.nested[0],result.project.cover);const bundle=api.buildBundle(result.project,{id:'desk-test',version:'1.0.0',name:'테스트',productType:'desk',assets:result.assets});assert.equal(bundle.assets.length,1);assert.equal('bytes' in bundle.assets[0],false)});

test('generated SVG cover preview is externalized as a UTF-8 package image asset',async()=>{const api=runtime(),svg='<svg xmlns="http://www.w3.org/2000/svg"><text>학교 표지</text></svg>',preview=`data:image/svg+xml,${encodeURIComponent(svg)}`,result=await api.externalizeAssets({project:{format:'acdl-project'},representativePreview:preview},{templateId:'desk-test',version:'1.0.1'});assert.equal(result.assets.length,1);assert.equal(result.assets[0].mimeType,'image/svg+xml');assert.equal(new TextDecoder().decode(result.assets[0].bytes),svg);assert.equal(result.project.representativePreview,`package-asset://${result.assets[0].id}`)});

test('library settings publishing captures the explicitly loaded project instead of editor global state',()=>{assert.match(source,/capture\?\.\(projectData\)/);assert.match(studioRuntimeSource,/representativeCoverSvg\(sourceProject=project,pageIndex=0\)/);assert.match(studioRuntimeSource,/project=sourceProject/);assert.match(studioRuntimeSource,/project=previous\.project/)});

test('cover representative preview is rasterized to PNG before publishing',()=>{assert.match(studioRuntimeSource,/return representativeSvgPng\(svg,width,height\)/);assert.match(studioRuntimeSource,/canvas\.toDataURL\('image\/png'\)/)});
test('editor and lifecycle save refresh only changed previews and still verify the persisted first page thumbnail',()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');assert.match(studioRuntimeSource,/cover=sourceProject\.book\.pageInstances\[pageIndex\]/);assert.match(studioRuntimeSource,/source:'first-page'/);assert.match(studioRuntimeSource,/await refreshSavedPagePreviews\(project/);assert.match(library,/ACDLRepresentativePreview\.refreshPages\(projectData/);assert.match(source,/refreshPages\(projectData,\{all:true/);assert.match(library,/result\.version\?\.projectData\?\.template\?\.thumbnail/)});
test('generated representative cover is persisted and verified as the editor library thumbnail',()=>{assert.match(source,/projectData\.template\.thumbnail\.packagePreview=\{templateId:id,version,assetId:representativeAsset\.id,storagePath:representativeAsset\.storagePath,sha256:representativeAsset\.sha256\}/);assert.match(studioRuntimeSource,/const persistedThumbnail=result\.version\?\.projectData\?\.template\?\.thumbnail/);assert.match(studioRuntimeSource,/REPRESENTATIVE_PREVIEW_MISMATCH/)});

test('a hydrated blob thumbnail is converted before it becomes a required package representative asset',()=>{assert.match(source,/normalizedUploaded=uploaded\?await run\('기존 대표 이미지 준비',\(\)=>inlineBlobUrls\(uploaded\)\):null/);assert.match(source,/if\(!representativeAsset\)throw Object\.assign\(new Error\('대표 이미지를 게시 자산으로 준비하지 못했습니다.'/);assert.match(source,/code:'REPRESENTATIVE_ASSET_MISSING'/)});

test('an automatic cover thumbnail is regenerated while only an explicit custom upload is preserved',()=>{assert.match(source,/thumbnail\.source==='custom-upload'\|\|legacyCustom/);assert.match(source,/source:customThumbnail\?'custom-upload':'cover-page'/);assert.match(source,/representativeDataUrl=normalizedUploaded\|\|await run\('대표 이미지 생성'/);assert.match(studioRuntimeSource,/source:'custom-upload'/)});

test('cover capture waits for page images and the library shows the full representative surface',()=>{assert.match(studioRuntimeSource,/source\.querySelectorAll\('img'\)/);assert.match(studioRuntimeSource,/image\.decode/);const css=readFileSync(new URL('../apps/designer-studio/designer-studio-overrides.css',import.meta.url),'utf8');assert.match(css,/\.calendar-product-page \.library-uploaded-thumbnail\{object-fit:contain/)});

test('review proxy forwards only authenticated supported operations to the current user service',async()=>{await assert.rejects(()=>forwardReviewPackage({authorization:'',body:{mode:'chunk'},fetcher:async()=>{}}),/AUTH_REQUIRED/);let received;const result=await forwardReviewPackage({authorization:'Bearer token',body:{mode:'next-version',packageId:'a',baseVersion:'1.0.0'},fetcher:async(url,options)=>{received={url,options};return {ok:true,status:200,json:async()=>({version:'1.0.1'})}}});assert.equal(result.version,'1.0.1');assert.equal(received.url,'https://school-calendar-editor-service.vercel.app/api/template-packages/review');assert.equal(received.options.headers.Authorization,'Bearer token')});

test('review proxy permits asset upload, activation, withdrawal, and catalog synchronization modes',async()=>{for(const mode of ['asset-chunk','activate-review','withdraw','retire-packages','inspect-review-catalog','sync-review-catalog']){let forwarded=false;await forwardReviewPackage({authorization:'Bearer token',body:{mode},fetcher:async()=>{forwarded=true;return {ok:true,status:200,json:async()=>({ok:true})}}});assert.equal(forwarded,true)}});

test('review proxy permits completed print artifact and AI image inspection modes',async()=>{for(const mode of ['print-preflight-download','print-preflight-history','record-ai-image-print-quality-review','record-template-image-print-quality-review']){let forwarded=false;await forwardReviewPackage({authorization:'Bearer token',body:{mode,id:'job-id'},fetcher:async()=>{forwarded=true;return {ok:true,status:200,json:async()=>({ok:true})}}});assert.equal(forwarded,true)}});

test('print artifact download and history use the dedicated print preflight endpoint',async()=>{for(const mode of ['print-preflight-download','print-preflight-history']){let endpoint='';await forwardReviewPackage({authorization:'Bearer token',body:{mode,id:'job-id'},fetcher:async url=>{endpoint=url;return {ok:true,status:200,json:async()=>({ok:true})}}});assert.match(endpoint,/\/api\/template-print-preflight$/)}});

test('publishing runtime exposes print artifact download and history requests',()=>{const api=runtime();assert.equal(typeof api.printPreflightDownload,'function');assert.equal(typeof api.printPreflightHistory,'function');assert.match(source,/mode:'print-preflight-download'/);assert.match(source,/mode:'print-preflight-history'/)});

test('publishing requests preserve HTTP status for authentication recovery',()=>{
 assert.match(source,/error\.status=response\.status/);
});
test('publishing runtime exposes the integrated AI image inspection save request',()=>{const api=runtime();assert.equal(typeof api.recordAiImagePrintQualityReview,'function');assert.match(source,/mode:'record-ai-image-print-quality-review'/)});
test('AI image inspection stays inside print preflight while the review PDF remains optional',()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');assert.match(library,/별도 ‘AI 생성 이미지 검토용 PDF’는 선택적인 보조 자료/);assert.match(library,/recordTemplateImagePrintQualityReview/);assert.match(library,/ai-image-inspection-gallery/);assert.match(library,/manual-visual-inspection/)});
test('print preflight request carries the canonical editor renderer origin and id',()=>{assert.match(source,/editorPrintOrigin:location\.origin/);assert.match(source,/rendererId:'template-editor-review-dom\.v1'/)});
test('completed CMYK PDFs use ASCII names for standard and enlarged outputs',()=>{
 const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');
 const filename=vm.runInNewContext('('+library.match(/function artifactFilename[\s\S]*?\n }/)[0]+')');
 const identity={name:'벽보형 샘플 E',templateId:'88453fb2-694c-434e-9f5e-dcc7745e9a29'};
 const artifact={id:'7412eaff-6148-498e-8c09-1e78f908604f',completedAt:'2026-11-26T15:10:00Z'};
 assert.equal(filename(identity,artifact),'Sample-E-CMYK-draft-20261127.pdf');
 assert.equal(filename(identity,{...artifact,outputProfile:{}}),'Sample-E-297mm-CMYK-draft-20261127.pdf');
 assert.equal(filename({templateId:identity.templateId},artifact,'벽보형 샘플 G'),'Sample-G-CMYK-draft-20261127.pdf');
 assert.equal(filename({name:'Café Abroad'},artifact),'Cafe-Abroad-CMYK-draft-20261127.pdf');
 assert.equal(filename({name:'한글',templateId:'wall-special'},artifact),'wall-special-CMYK-draft-20261127.pdf');
 assert.equal(filename({name:'한글',templateId:identity.templateId},artifact),'calendar-CMYK-draft-20261127.pdf');
});
test('the actual CMYK download uses the print filename',()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');assert.match(library,/const name=artifactFilename\(preflightReport\?\.identity,artifact,preflightRecord\?\.name\)/);assert.match(library,/savePrintBlob\(await \(await fetchPrintPdf\(artifact\)\)\.blob\(\),name\)/);assert.match(library,/link\.download=name/)});
test('a completed artifact remains downloadable even when quality verification fails',()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8'),start=library.indexOf('async function downloadPrintPdf()'),end=library.indexOf('async function captureRenderParity',start),download=library.slice(start,end);assert.match(download,/artifact\.status!==['"]done['"]/);assert.doesNotMatch(download,/artifact\.verified/)});
test('the artifact summary distinguishes failed, unfinished, and fully passed checks',()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');assert.match(library,/coreFailed=core\.filter/);assert.match(library,/coreNotRun=core\.filter/);assert.match(library,/followUpOpen=results\.filter/);assert.match(library,/핵심 자동검사 실패/);assert.match(library,/핵심 자동검사 확인 필요/);assert.match(library,/핵심 자동검사 완료/)});

test('catalog comparison distinguishes matching, missing, stale, and mismatched packages',()=>{const rows=runtime().compareCatalogs([{name:'일치',editorRevision:10,templateId:'same',version:'1.0.7'},{name:'신규',editorRevision:3,templateId:'new',version:'1.0.0'},{name:'변경',editorRevision:5,templateId:'changed',version:'1.0.2'}],[{name:'일치',templateId:'same',version:'1.0.7'},{name:'이전',templateId:'old',version:'1.0.4'},{name:'변경',templateId:'changed',version:'1.0.1'}]);const states=Object.fromEntries(rows.map(row=>[row.templateId,row.state]));assert.equal(states.same,'matched');assert.equal(states.new,'editor-only');assert.equal(states.old,'service-only');assert.equal(states.changed,'version-mismatch')});

test('browser reuses the existing templates endpoint with bounded two-megabyte review chunks',()=>{assert.match(source,/\('\/api\/templates'/);assert.match(source,/operation:'publish-review'/);assert.match(source,/CHUNK_BYTES=1800\*1024/)});

test('missing review chunks trigger bounded re-upload and finalization recovery',()=>{assert.match(source,/for\(let attempt=0;attempt<3;attempt\+\+\)/);assert.match(source,/Review \(\?:asset \|package \)\?chunk missing/);assert.match(source,/await uploadAssets\(true\);await uploadPackage\(true\)/)});

test('an interrupted publish keeps its version and completed checkpoints for stage retry',()=>{assert.match(source,/let pendingPublish=null/);assert.match(source,/pendingPublish\?\.key===key\?pendingPublish:null/);assert.match(source,/if\(!context\.assetsUploaded\)await uploadAssets\(\)/);assert.match(source,/if\(!context\.packageUploaded\)await uploadPackage\(\)/);assert.match(source,/if\(!context\.validated\)for/);assert.match(source,/if\(activate&&!context\.activated\)/);assert.match(source,/function completePublication\(templateId,version\)/)});

test('draft print inspection prepares an inactive package without publishing it',async()=>{
 const modes=[];
 const window={
  crypto:globalThis.crypto,TextEncoder,FileReader:class{},
  ACDLTemplateRemotePersistence:{accessToken:()=>"token"},
  ACDLRepresentativePreview:{capture:async()=>"data:image/png;base64,aGVsbG8="},
  ACDLNativePrintPackageCompiler:{compileProject:()=>({status:'ready',counts:{blocked:0}})},
  fetch:async(_url,options)=>{const body=JSON.parse(options.body).reviewBody;modes.push(body.mode);return {ok:true,json:async()=>body.mode==='next-version'?{version:'1.0.0'}:{ok:true}}}
 };
 vm.runInNewContext(source,{window,TextEncoder,FileReader:window.FileReader,structuredClone,btoa,atob,decodeURIComponent});
 const projectData={productType:{category:'desk',pageSize:{width:260,height:180,unit:'mm'}},settings:{startMonth:3},template:{metadata:{name:'초안',state:'draft'},remoteVersionNumber:3,publishing:{},thumbnail:{}},book:{pageInstances:[{id:'cover',role:'cover-front'}],elementsByPage:{cover:[]}}};
 const result=await window.ACDLTemplatePublishing.preparePrintInspection({record:{id:'draft-template',stableKey:'draft-template',version:3,type:'desk'},projectData,name:'초안',productType:'desk'});
 assert.equal(result.version,'1.0.0');
 assert.ok(projectData.template.publishing.lastPrintInspectionPackage?.sha256);
 assert.equal(projectData.template.publishing.lastPrintInspectionPackage.status,'print-inspection');
 assert.equal(projectData.template.publishing.lastReviewPackage,undefined);
 assert.equal(modes.includes('activate-review'),false);
 assert.deepEqual(modes.filter(mode=>mode==='next-version'||mode==='finalize'),['next-version','finalize']);
});

test('template preflight creates and persists a package for a draft before requesting the worker job',()=>{
 const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');
 assert.match(library,/lastPrintInspectionPackage\|\|publishing\.lastReviewPackage/);
 assert.match(library,/preparePrintInspection/);
 assert.match(library,/saveNote:`\$\{record\.name\} 인쇄검사용 Package 저장`/);
 assert.match(library,/state,isStandard:record\.isStandard===true/);
 assert.match(library,/ensurePrintPreflight\(preflightIdentity/);
});

test('final preflight reuses an existing package or prepares one when missing',()=>{
 const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');
 const start=library.indexOf('async function runFinalPreflight');
 const end=library.indexOf('async function refreshPreflightResult',start);
 const finalPreflight=library.slice(start,end);
 assert.match(finalPreflight,/if\(!preflightIdentity\?\.templateId/);
 assert.doesNotMatch(finalPreflight,/draft\|\|/);
 assert.match(finalPreflight,/await measurePrintPackage\(prepareDraftPrintInspectionPackage,status\)/);
 assert.match(finalPreflight,/preflightRenderParity=await captureRenderParity\(preflightProject\)/);
});

test('review proxy delegates authorization once to the receiving user service',()=>{const review=proxySource.indexOf("body?.operation==='publish-review'"),localAuth=proxySource.indexOf('await assertInternalAccess(request)');assert.ok(review>0);assert.ok(localAuth>review);assert.match(proxySource,/forwardReviewPackage\(\{authorization,body:body\.reviewBody\}\)/)});

test('image-heavy package finalization has an explicit long-running function budget',()=>{assert.equal(vercel.functions['api/templates.js'].maxDuration,300);assert.match(readFileSync(new URL('../server/user-service-review-publisher.js',import.meta.url),'utf8'),/body\.mode==='finalize'\?240000:60000/)});

test('published identities can be withdrawn and the review catalog follows the current system base exactly',async()=>{const calls=[],projects={one:{template:{publishing:{lastReviewPackage:{templateId:'desk-one',version:'1.0.2'}}}},two:{template:{publishing:{lastReviewPackage:{templateId:'desk-two',version:'1.0.1'}}}}},window={crypto:globalThis.crypto,fetch:async(_url,options)=>{const body=JSON.parse(options.body);calls.push(body.reviewBody);return {ok:true,json:async()=>body.reviewBody.mode==='inspect-review-catalog'?{packages:[]}:{archived:[]}}},TextEncoder,FileReader:class{},ACDLTemplateRemotePersistence:{accessToken:()=>"token",isRemote:()=>true,list:async()=>[{id:'one',state:'published'},{id:'two',state:'published'},{id:'draft',state:'draft'}],load:async id=>({version:{projectData:projects[id]}})}};vm.runInNewContext(source,{window,TextEncoder,FileReader:window.FileReader,structuredClone,btoa});const project={template:{publishing:{lastReviewPackage:{templateId:'desk-new',version:'1.0.0'}}}};assert.equal(JSON.stringify(window.ACDLTemplatePublishing.publishedIdentity(project)),JSON.stringify({templateId:'desk-new',version:'1.0.0'}));await window.ACDLTemplatePublishing.withdraw(project);await window.ACDLTemplatePublishing.synchronizeCatalog();assert.equal(calls[0].mode,'withdraw');assert.equal(calls[1].mode,'inspect-review-catalog');assert.equal(calls[2].mode,'sync-review-catalog');assert.deepEqual(calls[2].activePackages.map(item=>`${item.templateId}@${item.version}`),['desk-one@1.0.2','desk-two@1.0.1']);assert.deepEqual(calls[2].activePackages.map(item=>item.sourceEditorRevision),[null,null])});

test('first-page capture keeps styles aligned and loads thumbnails within each grid',()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');assert.ok(studioRuntimeSource.indexOf('const sourceNodes=[source,')<studioRuntimeSource.indexOf("clone.querySelectorAll('.editor-only"));assert.match(library,/const thumbnailGenerations=new WeakMap\(\)/);assert.match(library,/container\.querySelector\(`/);assert.match(library,/hydrateThumbnails\(list,grid\)/);assert.match(library,/generation!==thumbnailGenerations\.get\(container\)/);assert.doesNotMatch(library,/library-thumbnail-fallback" src=/)});

 test('production proxy defaults to the production service while explicit endpoint configuration wins',async()=>{
 const saved={VERCEL_ENV:process.env.VERCEL_ENV,USER_SERVICE_REVIEW_API_URL:process.env.USER_SERVICE_REVIEW_API_URL,USER_SERVICE_PRINT_PREFLIGHT_API_URL:process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL};
 try{process.env.VERCEL_ENV='production';delete process.env.USER_SERVICE_REVIEW_API_URL;delete process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL;
 const capture=async mode=>{let endpoint;await forwardReviewPackage({authorization:'Bearer test',body:{mode},fetcher:async url=>{endpoint=url;return {ok:true,json:async()=>({})}}});return endpoint};
 assert.equal(await capture('next-version'),'https://school-calendar-editor-service.vercel.app/api/template-packages/review');
 assert.equal(await capture('print-preflight-history'),'https://school-calendar-editor-service.vercel.app/api/template-print-preflight');
 process.env.USER_SERVICE_REVIEW_API_URL='https://configured.example/api/template-packages/review';assert.equal(await capture('next-version'),process.env.USER_SERVICE_REVIEW_API_URL);
 }finally{for(const [key,value] of Object.entries(saved)){if(value===undefined)delete process.env[key];else process.env[key]=value}}
 });

test('preview print requests reach the current print service with the template editor origin intact',async()=>{
 const keys=['VERCEL_ENV','USER_SERVICE_REVIEW_API_URL','USER_SERVICE_PRINT_PREFLIGHT_API_URL'];
 const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
 try{
  process.env.VERCEL_ENV='preview';
  delete process.env.USER_SERVICE_REVIEW_API_URL;
  delete process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL;
  await forwardReviewPackage({authorization:'Bearer test',body:{mode:'next-version'},fetcher:async url=>{
   assert.equal(url,'https://school-calendar-editor-service.vercel.app/api/template-packages/review');
   return {ok:true,json:async()=>({version:'1.0.1'})};
  }});
  const body={mode:'ensure-print-preflight', editorPrintOrigin:'https://editor-preview.example', force:true};
  await forwardReviewPackage({authorization:'Bearer test',body,fetcher:async(url,options)=>{
   assert.equal(url,'https://school-calendar-editor-service.vercel.app/api/template-print-preflight');
   assert.deepEqual(JSON.parse(options.body),body);
   return {ok:true,json:async()=>({})};
  }});
 }finally{
  for(const [key,value] of Object.entries(saved)){if(value===undefined)delete process.env[key];else process.env[key]=value}
 }
});

test('publication freezes the configurable image policy without changing the PDF output DPI',()=>{const api=runtime(),project={productType:{pageSize:{width:260,height:180}},template:{resources:{exportSettings:{dpi:300,imageQualityPolicy:{recommendedDpi:300,orderMinimumDpi:180,upscaleTargetDpi:250}}}},book:{pageInstances:[]}},bundle=api.buildBundle(project,{id:'quality-test',version:'1.0.0',name:'품질',productType:'desk'});assert.equal(bundle.print.imageQualityPolicy.orderMinimumDpi,180);assert.equal(bundle.print.imageQualityPolicy.recommendedDpi,300);assert.equal(bundle.print.imageQualityPolicy.upscaleTargetDpi,250);assert.equal(bundle.print.dpi,300);project.template.resources.exportSettings.imageQualityPolicy.orderMinimumDpi=190;assert.equal(bundle.print.imageQualityPolicy.orderMinimumDpi,180);});


test('publish retry identity follows actual editable content, not only the remote revision',()=>{
 const api=runtime(),project={template:{remoteVersionNumber:2,publishing:{lastReviewPackage:{version:'1.0.0'}},thumbnail:{dataUrl:'generated'}},book:{elementsByPage:{cover:[{id:'title',style:{color:'#123456'}}]}}};
 const first=api.publicationSource(project),copy=structuredClone(project);
 copy.template.thumbnail={dataUrl:'regenerated'};copy.template.publishing.lastReviewPackage.version='1.0.1';
 assert.equal(api.publicationSource(copy),first);
 copy.book.elementsByPage.cover[0].style.color='#abcdef';
 assert.notEqual(api.publicationSource(copy),first);
 assert.equal(project.book.elementsByPage.cover[0].style.color,'#123456');
});

 test('publication revision uses the latest saved record over stale embedded metadata',()=>{const api=runtime();assert.equal(api.publicationRevision({template:{remoteVersionNumber:1}},{version:4}),5);assert.equal(api.publicationRevision({template:{remoteVersionNumber:5}},{version:3}),6);assert.equal(api.publicationRevision({template:{}},{editorRevision:8}),9);assert.equal(api.publicationRevision({template:{}},{version:'invalid'}),1)});

test('republishing saved v4 activates a new package tied to v5 and current document content',async()=>{
 const calls=[],window={crypto:globalThis.crypto,TextEncoder,ACDLTemplateRemotePersistence:{accessToken:()=> 'test-token',isRemote:()=>false},ACDLRepresentativePreview:{capture:async()=> 'data:image/png;base64,aGVsbG8='},fetch:async(_url,options)=>{const body=JSON.parse(options.body).reviewBody;calls.push(body);return {ok:true,json:async()=>body.mode==='next-version'?{version:'1.0.3'}:{}}}};
 vm.runInNewContext(source,{window,TextEncoder,structuredClone,btoa,atob,decodeURIComponent});
 const project={template:{remoteVersionNumber:1,metadata:{version:'1.0.0'},publishing:{packageId:'desk-current'}},book:{pageInstances:[{id:'edited-cover',role:'cover-front'}],elementsByPage:{'edited-cover':[{id:'year',content:'edited-current-content'}]}}};
 const result=await window.ACDLTemplatePublishing.publish({record:{id:'saved-template',version:4},projectData:project,name:'current',confirm:false});
 const bytes=Buffer.concat(calls.filter(call=>call.mode==='chunk').map(call=>Buffer.from(call.data,'base64'))),bundle=JSON.parse(bytes.toString());
 assert.equal(bundle.manifest.sourceEditorRevision,5);assert.equal(bundle.template.projectData.book.elementsByPage['edited-cover'][0].content,'edited-current-content');assert.equal(project.template.publishing.lastReviewPackage.sourceEditorRevision,5);assert.equal(result.version,'1.0.3');assert.ok(calls.some(call=>call.mode==='activate-review'&&call.version==='1.0.3'));
 assert.equal(window.ACDLTemplatePublishing.activeReviewCatalog([{templateId:result.templateId,version:'1.0.3',editorRevision:5,packageEditorRevision:5}],[{templateId:result.templateId,version:'1.0.3',sourceEditorRevision:5}])[0].version,'1.0.3');
});

test('source download reads the authenticated saved revision without publishing or modifying it',async()=>{const library=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8'),start=library.indexOf(' async function downloadTemplateSource('),end=library.indexOf(' function openSettings(',start),fn=library.slice(start,end);let requested,download;const saved={version:{versionNumber:6,storedProjectData:{template:{remoteVersionNumber:6},book:{pageInstances:[{id:'current'}]}}}},window={ACDLTemplateRemotePersistence:{isRemote:()=>true,load:async(...args)=>{requested=args;return saved}}};const document={createElement:()=>({style:{},setAttribute(){},append(){},set download(value){download=value}})};const el=id=>id==='templateSaveDialogHelp'?{append(){}}:null;const context={window,document,el,Blob,URL,setTimeout,JSON};vm.createContext(context);vm.runInContext(fn+';this.run=downloadTemplateSource',context);await context.run({id:'template-id',version:5});assert.equal(requested[0],'template-id');assert.equal(requested[1].deferAssets,true);assert.equal(download,'template-source-v6.acdl.json');assert.equal(saved.version.storedProjectData.book.pageInstances[0].id,'current');assert.ok(!fn.includes('.publish('));assert.ok(!fn.includes('.save('))});

test('retry tracks the fresh job on the same immutable package even when history is stale',async()=>{
 const source=readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');
 const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 const identity={templateId:'changsin',version:'1.0.1',sha256:'fixed'};
 const old={id:'old',status:'error',error:'timeout'};
 const fresh={id:'new',status:'queued'};
 const calls=[];
 const ctx=vm.createContext({
  preflightRecord:{state:'draft'},preflightProject:{},preflightRenderParity:{},preflightIdentity:identity,
  preflightRequestedJob:null,preflightArtifact:old,preflightHistory:[],outputPollTimer:null,preflightActiveGate:2,outputVariant:null,confirmedWorkerVersion:"8",showPrintWorkerVersion:async()=>({dataset:{expected:"8"}}),
  window:{ACDLTemplatePublishing:{
   ensurePrintPreflight:async(pkg,{force})=>{calls.push([pkg,force]);return fresh},
   printPreflightHistory:async()=>({jobs:[old]})
  }},console,el:()=>({}),stopPreflightPolling(){},syncOutputPolling(){},syncPreflightPolling(){},
  setPreflightBusy(){},setPreflightButtonLabel(){},clearTimeout(){},renderCurrentPreflight(){},
  prepareDraftPrintInspectionPackage(){throw Error('must not create a new package')}
 });
 vm.runInContext(slice(' function historyItems',' function latestPreflightArtifact')
  +slice(' async function loadPreflightHistory',' function stopPreflightPolling')
  +slice(' async function runFinalPreflight','async function refreshPreflightResult'),ctx);
 await ctx.runFinalPreflight();
 assert.deepEqual(calls,[[identity,true]]);
 assert.equal(ctx.preflightArtifact.id,'new');
 assert.equal(ctx.preflightArtifact.status,'queued');
 ctx.window.ACDLTemplatePublishing.printPreflightHistory=async()=>({jobs:[old,{id:'new',status:'processing'}]});
 await ctx.loadPreflightHistory();
 assert.equal(ctx.preflightArtifact.status,'processing');
});

test('certified preview reuse preserves the original print asset and inactive inspection captures fresh previews',async()=>{
 const perfSource=readFileSync(new URL('../apps/designer-studio/template-save-performance.js',import.meta.url),'utf8');
 const data=value=>'data:image/png;base64,'+Buffer.from(value).toString('base64');
 const calls=[];let captures=0,refreshes=0,version=0;
 const window={crypto:globalThis.crypto,TextEncoder,ACDLTemplateRemotePersistence:{accessToken:()=> 'test-token',isRemote:()=>false},ACDLNativePrintPackageCompiler:{compileProject:()=>({status:'ready'})},fetch:async(_url,options)=>{const body=JSON.parse(options.body).reviewBody;calls.push(body);return {ok:true,json:async()=>body.mode==='next-version'?{version:'1.0.'+(++version)}:{}}}};
 const ctx={window,TextEncoder,structuredClone,btoa,atob,decodeURIComponent,console};
 vm.runInNewContext(perfSource,ctx);
 const capture=async(_,index=0)=>{captures++;return data('preview-'+index)};
 window.ACDLRepresentativePreview={capture,capturePage:capture,refreshPages:async(p,o)=>{refreshes++;return window.ACDLTemplateSavePerformance.refresh(p,{...o,capture})}};
 vm.runInNewContext(source,ctx);
 const original=data('original-print-image'),project={productType:{category:'desk',pageSize:{width:260,height:180,unit:'mm'}},settings:{year:2027},template:{remoteVersionNumber:1,metadata:{name:'current'},publishing:{packageId:'desk-current'}},book:{pageInstances:[{id:'cover',role:'cover-front'},{id:'month',role:'monthly-front'}],elementsByPage:{cover:[{id:'photo',type:'image',src:original}],month:[]}}};
 const input={record:{id:'saved-template',version:1},projectData:project,name:'current',confirm:false};
 function verifyBundle(activated){const bundle=JSON.parse(Buffer.concat(calls.filter(c=>c.mode==='chunk').map(c=>Buffer.from(c.data,'base64'))).toString());const id=bundle.template.projectData.book.elementsByPage.cover[0].src.replace('package-asset://','');assert.equal(Buffer.concat(calls.filter(c=>c.mode==='asset-chunk'&&c.assetId===id).map(c=>Buffer.from(c.data,'base64'))).toString(),'original-print-image');assert.equal(bundle.manifest.pagePreviews.pages.length,2);assert.equal(calls.some(c=>c.mode==='activate-review'),activated)}
 const first=await window.ACDLTemplatePublishing.publish(input);verifyBundle(true);assert.equal(captures,2);assert.equal(refreshes,1);
 window.ACDLTemplatePublishing.completePublication(first.templateId,first.version);calls.length=0;captures=0;
 const second=await window.ACDLTemplatePublishing.publish(input);verifyBundle(true);assert.equal(captures,0);assert.equal(refreshes,2);
 window.ACDLTemplatePublishing.completePublication(second.templateId,second.version);calls.length=0;
 await window.ACDLTemplatePublishing.preparePrintInspection(input);verifyBundle(false);assert.equal(captures,2);assert.equal(refreshes,2);assert.equal(project.book.elementsByPage.cover[0].src,original);
});
