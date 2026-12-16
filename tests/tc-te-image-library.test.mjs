import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/te-image-library.js';
const lib=globalThis.ACDLTEImageLibrary;
const make=()=>({
 template:{resources:{sampleAssets:[{id:'logo1',role:'school-logo',name:'교표',image:'data:image/png;base64,logo'}],
 assets:[{id:'p1',origin:'editor-monthly-photo',src:'asset://original',previewSrc:'asset://preview',alt:'3월 사진',originalBytes:300,printSource:{eligible:true,approved:true,approvedAt:'old'}}]},masterElements:{m:[{id:'masterLogo',type:'image-frame',role:'school-logo',image:{binding:'school.profile.logo',fit:'contain',scale:1}}]}},
 book:{school:{profile:{logo:{image:'previous',name:'학교 교표'},tree:{image:'tree-data',name:'교목'}}},elementsByPage:{p:[{id:'pageLogo',type:'semantic-object',role:'school-logo',binding:'school.profile.logo',sampleContent:{image:'previous',name:'keep'}}]}}
});
test('TE library separates registered school images and sample photos and survives serialization',()=>{
 const project=make();
 assert.equal(lib.entries(project,'school').length,2);
 assert.deepEqual(lib.entries(project,'sample').map(a=>[a.id,a.thumbnail]),[['p1','asset://preview']]);
 const reopened=JSON.parse(JSON.stringify(project));
 assert.equal(lib.find(reopened,'p1').src,'asset://original');
 assert.equal(lib.find(reopened,'logo1').category,'school');
});
test('TE image drop preserves frame layout, bindings and original source while resetting print approval',()=>{
 const project=make(),asset=lib.find(project,'p1');
 const frame={id:'f',type:'image-frame',x:12,y:15,width:30,height:32,rotation:12,frameType:'circle',assetId:'old',assetRef:{id:'old'},aiDesign:{resourceId:'old',component:'photo'},image:{src:'old',binding:'calendar.monthlyImages.3',fit:'contain',scale:1.4,offsetX:5}};
 assert.equal(lib.apply(project,frame,asset),true);
 assert.deepEqual([frame.x,frame.y,frame.width,frame.height,frame.rotation,frame.frameType],[12,15,30,32,12,'circle']);
 assert.equal(frame.image.fit,'contain');assert.equal(frame.image.scale,1.4);assert.equal(frame.image.binding,'calendar.monthlyImages.3');
 assert.equal(frame.image.src,asset.src);assert.equal(frame.image.previewSrc,asset.previewSrc);assert.equal(frame.image.assetId,'p1');
 assert.equal(frame.printSource.approved,false);assert.equal(frame.printSource.approvedAt,undefined);assert.equal(frame.assetRef,undefined);assert.equal(frame.aiDesign.resourceId,undefined);
 assert.equal(frame.aiDesign.component,'photo');
 const other={id:'i',type:'image',src:'old',fit:'cover',width:12,height:14};
 assert.equal(lib.apply(project,other,asset),true);assert.equal(other.assetRef.id,'p1');assert.equal(other.src,asset.src);
 assert.equal(lib.eligible({type:'text'},asset),false);assert.equal(lib.eligible({type:'image',role:'ai-design-background'},asset),false);
 assert.equal(lib.eligible({type:'image-frame',locked:true},asset),false);
});
test('TE school image drop updates matching connected objects without replacing unrelated photos',()=>{
 const p=make(),logo=lib.find(p,'logo1'),sample=lib.find(p,'p1'),target=p.book.elementsByPage.p[0],master=p.template.masterElements.m[0];
 assert.equal(lib.eligible(target,sample),false);assert.equal(lib.eligible({type:'image-frame',image:{binding:'school.profile.tree'}},logo),false);
 assert.equal(lib.apply(p,target,logo),true);
 assert.equal(p.book.school.profile.logo.image,logo.src);assert.equal(master.image.src,logo.src);assert.equal(master.image.binding,'school.profile.logo');
 assert.equal(master.image.fit,'contain');assert.equal(target.sampleContent.name,'keep');assert.equal(target.sampleContent.image,logo.src);
 assert.equal(p.book.school.profile.tree.image,'tree-data');
});
const tc=readFileSync(new URL('../apps/designer-studio/template-designer.html',import.meta.url),'utf8');
const te=readFileSync(new URL('../apps/designer-studio/index.html',import.meta.url),'utf8');
const ui=readFileSync(new URL('../apps/designer-studio/features/object-editing.js',import.meta.url),'utf8');
const side=readFileSync(new URL('../apps/designer-studio/features/object-editing-workspace-layout-v38.js',import.meta.url),'utf8');
function defer(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};}
function catalogContext(review,storage,assets){
 const nodes=new Map(),calls=[];
 const get=id=>{if(!nodes.has(id))nodes.set(id,{disabled:true,textContent:'',value:''});return nodes.get(id);};
 const ctx={importReviewMode:review,loadInitialStoredDesigns:()=>storage.promise,loadNewThemeAssets:()=>assets.promise,
  initialCatalogReady:false,initialAssetWarning:'',currentSetIndex:0,activeDesignIndex:i=>i,builtInCount:1,CALENDAR_SETS_REGISTRY:[{set_id:'base'}],
  normalizeImportedSet:v=>{calls.push('normalize');return v;},storedDesigns:new Map(),restyleButton:{},importEl:get,document:{getElementById:get},
  populateImportPresets:()=>calls.push('presets'),populateTemplateSetSelector:()=>calls.push('selector'),loadActiveSet:()=>calls.push('load'),
  switchViewMode:()=>{},renderPresetGallery:()=>calls.push('gallery'),renderAllThemesGallery:()=>calls.push('all'),showToast:()=>{},console};
 vm.createContext(ctx);
 const start=tc.indexOf('        async function initializeThemeCatalog(){');
 const end=tc.indexOf("        window.addEventListener('DOMContentLoaded'",start);
 assert.ok(start>0&&end>start);
 vm.runInContext(tc.slice(start,end),ctx);
 return {ctx,get,calls};
}
test('TC and TE wait for both initial catalogs and never reload a selected preset when assets arrive',async()=>{
 for(const review of [true,false]){
  for(const assetFirst of [true,false]){
   const storage=defer(),assets=defer(),{ctx,get,calls}=catalogContext(review,storage,assets);
   const done=ctx.initializeThemeCatalog();
   if(assetFirst)assets.resolve(true);else storage.resolve({designs:[{set_id:'saved'}]});
   await Promise.resolve();await Promise.resolve();
   assert.equal(ctx.initialCatalogReady,false);assert.deepEqual(calls,[]);
   if(assetFirst)storage.resolve({designs:[{set_id:'saved'}]});else assets.resolve(true);
   await done;
   assert.equal(ctx.initialCatalogReady,true);assert.equal(ctx.CALENDAR_SETS_REGISTRY.length,2);
   assert.equal(calls.filter(c=>c==='normalize').length,1);
   assert.deepEqual(calls,review?['normalize','presets']:['normalize','selector','load','gallery','all']);
   assert.equal(get(review?'themeImportPreset':'templateSetSelect').disabled,false);
  }
 }
 assert.doesNotMatch(tc,/importAssetsReady/);
 assert.match(tc,/async function selectImportPreset\(\)\s*\{\s*if\(!initialCatalogReady\)return/);
 assert.match(tc,/if\(run!==importSelectionRun\)return/);
 const loader=tc.slice(tc.indexOf('async function loadNewThemeAssets()'),tc.indexOf('async function loadThemeProfiles()'));
 assert.doesNotMatch(loader,/loadActiveSet|selectImportPreset|renderPresetGallery/);
});
test('TE sidebar uses two tabs and delegates photo drop to existing frame replacement',()=>{
 assert.match(te,/data-image-library-tab="school"/);assert.match(te,/data-image-library-tab="sample"/);
 assert.doesNotMatch(te,/id="sidebarImage(?:Upload|Register)"/);
 assert.match(ui,/library\.entries\(project,editorImageLibraryTab\)/);
 assert.match(ui,/ensureCurrentPageEditTarget\(id,scope,\{explicit:true\}\)/);
 assert.match(side,/document\.addEventListener\('drop'/);assert.match(side,/applyEditorLibraryImage\(asset,target\.id,target\.scope\)/);
 assert.match(side,/editorImageLibraryTab="sample"/);
});

test('TE registered photos retain original even before placement and reopen portable legacy assets',async()=>{
 const remoteSource=readFileSync(new URL('../apps/designer-studio/template-remote-persistence.js',import.meta.url),'utf8');
 let reads=0;
 const window={ACDLAssetStore:{originalDataUrl:async id=>{reads++;assert.equal(id,'asset-local');return 'data:image/jpeg;base64,original';}}};
 vm.runInNewContext(remoteSource,{window,structuredClone});
 {
  const persistence=window.ACDLTemplateRemotePersistence;
  const source={template:{resources:{assets:[{id:'editor-photo.asset-local',assetId:'asset-local',origin:'editor-monthly-photo',src:'data:image/jpeg;base64,preview',previewSrc:'data:image/jpeg;base64,preview'}]}}};
  const copy=await persistence.prepareImageOriginals(source);
  assert.equal(copy.template.resources.assets[0].src,'data:image/jpeg;base64,original');
  assert.equal(copy.template.resources.assets[0].previewSrc,'data:image/jpeg;base64,preview');
  assert.equal(copy.template.resources.assets[0].originalPreserved,true);
  const remote='acdl-asset://00000000-0000-4000-8000-000000000001';
  const legacy={template:{resources:{assets:[{id:'asset-old',origin:'editor-monthly-photo',src:remote}]}},book:{elementsByPage:{p:[{id:'i',assetId:'asset-old',src:remote}]}}};
  const reopened=await persistence.prepareImageOriginals(legacy);
  assert.equal(reads,1);
  assert.equal(reopened.template.resources.assets[0].assetId,'00000000-0000-4000-8000-000000000001');
  assert.equal(reopened.book.elementsByPage.p[0].assetId,'00000000-0000-4000-8000-000000000001');
 }
});
