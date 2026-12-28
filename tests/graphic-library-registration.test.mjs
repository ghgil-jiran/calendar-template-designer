import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const base=new URL('../apps/designer-studio/',import.meta.url);
const source=f=>fs.readFileSync(new URL(f,base),'utf8');
function model(){
 const context=vm.createContext({console});
 for(const f of ['graphic-vector-design.js','graphic-package-model.js','graphic-pdf-package-model.js','graphic-template-mapping.js','shared-screen-composition.js'])vm.runInContext(source(f),context,{filename:f});
 return context;
}
const size={width:260,height:180};
const raster={id:'image',originalAssetId:'original-image',name:'3월 원본',width:1560,height:1080,mimeType:'image/png',status:'active',category:'background'};
test('new image package captures and applies original to only matched page',()=>{
 const c=model(),mapping=c.ACDLGraphicTemplateMapping;
 const pkg={id:'p',mode:'vector',size:'desk-standard',revision:1,pages:{'month-front-01':{assetKind:'image',graphicId:'image'}}};
 const saved=mapping.capture(pkg,[raster],size);
 assert.equal(saved.entries['month-front-01'].originalAssetId,'original-image');
 const untouched={id:'untouched',role:'graphic-package-background',type:'image',src:'old'};
 const project={settings:{startMonth:3},productType:{category:'desk',pageSize:size},template:{settings:{vectorBackgroundEnabled:true,graphicPackage:saved},masterElements:{m:[{id:'master-bg',type:'image',role:'page-background',x:0,y:0,width:100,height:100}]}},book:{pageInstances:[{id:'p3',masterId:'m',role:'monthly-front',calendarMonth:3},{id:'p4',role:'monthly-front',calendarMonth:4}],elementsByPage:{p3:[{id:'calendar',type:'text'},{id:'original',type:'image',role:'cover-background',x:0,y:0,width:100,height:100}],p4:[untouched]}}};
 mapping.apply(project);
 const result=project.book.elementsByPage.p3.find(e=>e.metadata?.pageBackgroundReplacement&&e.type==='image');assert.equal(result.type,'image');assert.equal(result.src,'acdl-asset://original-image');assert.equal(result.graphicSource.packageId,'p');
 assert.equal(project.book.elementsByPage.p3[0].id,'calendar');assert.ok(project.book.elementsByPage.p3.some(e=>e.id==='original'));const visible=c.ACDLSharedScreenComposition.visibleElements(project.book.pageInstances[0],project.template.masterElements.m,project.book.elementsByPage.p3);assert.ok(visible.some(e=>e.id===result.id));assert.ok(!visible.some(e=>e.id==='original'||e.id==='master-bg'));assert.ok(visible.some(e=>e.id==='calendar'));assert.deepEqual(project.book.elementsByPage.p4,[untouched]);
 assert.equal(c.ACDLGraphicPackageModel.count(pkg),1);
});
test('old vector and PDF entries are unchanged on capture',()=>{
 const c=model(),m=c.ACDLGraphicTemplateMapping;
 const vector={id:'v',name:'vector',originalAssetId:'v1',design:c.ACDLGraphicVectorDesign.normalize({kind:'background',page:'cover'})};
 const legacy=m.capture({id:'p',size:'desk-standard',mode:'vector',pages:{cover:{graphicId:'v'}}},[vector],size);
 assert.ok(legacy.entries.cover.design);assert.equal(legacy.entries.cover.assetKind,undefined);
 const pdf={id:'pdf',name:'PDF',previewAssetId:'prev',pdfSource:{documentId:'doc',pageNumber:1},physicalSizeMm:size};
 const captured=m.capture({id:'p2',mode:'pdf',size:'desk-standard',pages:{cover:{graphicId:'pdf'}}},[pdf],size);
 assert.equal(captured.entries.cover.pdfSource.documentId,'doc');assert.equal(captured.entries.cover.previewSrc,'acdl-asset://prev');
});
test('catalog has no special ZIP or auto-mutation on read; multiple uploads use existing chunk endpoint',()=>{
 const s=source('graphic-library-runtime.js');
 assert.ok(!s.includes('테마 이미지 ZIP 가져오기'));assert.ok(!s.includes("'&install=1'"));assert.match(s,/type="file" multiple/);assert.match(s,/operation:'chunk'/);assert.match(s,/publicationState/);assert.match(s,/graphicBackgroundScope/);
});

test('print preparation uses the shared visible page composition, preserving genuine omission detection',()=>{
 const c=model();vm.runInContext(source('template-print-preflight.js'),c);
 const page={id:'cover',role:'cover',masterId:'m'};
 const original={id:'original-bg',type:'image',role:'graphic-package-background',src:'old'};
 const title={id:'title',type:'text',content:'Title'};
 const project={productType:{pageSize:{...size,unit:'mm'}},template:{id:'fixture',print:{bleed:3},masterElements:{m:[]}},book:{pageInstances:[page],elementsByPage:{cover:[original,title]}}};
 const shared=c.ACDLSharedScreenComposition;shared.setPageBackground(project,[page],{mode:'image'}, {id:'new',src:'acdl-asset://new'});
 const actual=()=>shared.visibleElements(page,[],project.book.elementsByPage.cover).map(e=>({sourceObjectId:e.id}));
 const analyze=(objects,diagnostics=[])=>c.ACDLTemplatePrintPreflight.analyze(project,{runtimeDocument:{pages:[{id:'cover',role:'cover',objects}],diagnostics}});
 const missing=report=>report.issues.filter(i=>i.code==='RUNTIME_OBJECT_MISSING');
 const replacement=project.book.elementsByPage.cover.find(e=>e.metadata?.pageBackgroundReplacement&&e.type==='image');
 assert.equal(missing(analyze(actual())).length,0);
 assert.equal(missing(analyze(actual().filter(o=>o.sourceObjectId!=='title'))).length,1);
 assert.equal(missing(analyze(actual().filter(o=>o.sourceObjectId!==replacement.id))).length,1);
 const diagnostic={code:'OBJECT_OUT_OF_BOUNDS',severity:'warning',pageId:'cover',objectId:replacement.id};
 assert.equal(analyze(actual(),[diagnostic]).issues.filter(i=>i.code==='RUNTIME_OBJECT_OUT_OF_BOUNDS').length,0);
 replacement.width+=10;
 assert.equal(analyze(actual(),[diagnostic]).issues.filter(i=>i.code==='RUNTIME_OBJECT_OUT_OF_BOUNDS').length,1);
 shared.setPageBackground(project,[page],{mode:'original'});
 assert.ok(actual().some(e=>e.sourceObjectId==='original-bg'));
 assert.equal(missing(analyze(actual().filter(o=>o.sourceObjectId!=='original-bg'))).length,1);
});

test('mixed package captures image and PDF per slot with original print metadata intact',()=>{
 const c=model(),m=c.ACDLGraphicTemplateMapping;
 const pdf={id:'pdf',name:'PDF',previewAssetId:'prev',pdfSource:{documentId:'doc',pageNumber:1,sha256:'hash'},physicalSizeMm:size};
 for(const mode of ['vector','pdf']){
  const pkg={id:'p',mode,size:'desk-standard',revision:2,pages:{cover:{graphicId:pdf.id,pdfSource:pdf.pdfSource},'month-front-01':{graphicId:raster.id,assetKind:'image'}}};
  const saved=m.capture(pkg,[pdf,raster],size);
  assert.equal(saved.entries.cover.pdfSource.sha256,'hash');assert.equal(saved.entries.cover.previewAssetId,'prev');
  assert.equal(saved.entries['month-front-01'].originalAssetId,raster.originalAssetId);
  assert.equal(c.ACDLGraphicPackageModel.count(pkg),2);
 }
 assert.ok(c.ACDLGraphicPackageModel.imageSlots({size:'desk-standard',pageLayout:'desk-2027-01-32'})['month-front-2027-01']);
 assert.ok(c.ACDLGraphicPackageModel.imageSlots({size:'poster-a3'})['poster-1']);
 assert.equal(c.ACDLGraphicPackageModel.imageSlots({size:'poster-a3'}).cover,undefined);
});
test('package management separates overview and mixed multi-file registrations with retry',()=>{
 const ui=source('graphic-pdf-package-ui.js'),packages=source('graphic-library-packages.js');
 assert.match(ui,/graphicPackageManageDialog/);
 assert.match(ui,/id="graphicPdfReferenceInput"[^>]*multiple/);
 assert.match(ui,/id="graphicPdfBackgroundInput"[^>]*application\/pdf[^>]*image\/png[^>]*multiple/);
 assert.match(ui,/if\(item\.state==='done'\)\{n\+\+;continue;\}/);assert.match(ui,/item\.state='failed'/);assert.match(ui,/registerOnly:true/);
 assert.match(packages,/id="graphicPackageManage"/);
});

test("operation status stays outside the scrollable library body",()=>{
 const ui=source("graphic-library-runtime.js"),css=source("graphic-library.css");
 assert.match(ui,/<section class="gl-work-status"[^>]*>.*?<\/section><div class="gl-body">/s);
 assert.match(css,/\.graphic-library-dialog>\.gl-work-status\{flex:0 0 auto/);
});

test('three package headings open their own screens; no page-layout editing',async()=>{
 const c=model();
 const nodes=new Map(),make=(id='')=>({id,hidden:false,disabled:false,value:'',textContent:'',innerHTML:'',open:false,events:{},onclick:null,addEventListener(type,fn){this.events[type]=fn},focus(){},select(){},showModal(){this.open=true},close(){this.open=false},querySelector(sel){return get(sel)},querySelectorAll(){return []}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)};
 const form=get('#graphicPackageForm'),fields=new Map(['name','size','tags','mode'].map(k=>[k,make(k)]));
 form.elements={namedItem:k=>fields.get(k)};form.reset=()=>fields.forEach(f=>f.value='');
 for(const id of ['graphicPackageSize','graphicPackageState','graphicPackageUsage'])get('#'+id).value='all';
 const homeButton=make('home'),dialog={querySelector:get,querySelectorAll:()=>[homeButton]};
 let manageOpens=0,renderCalls=0;const requests=[],feedback=[];
 Object.assign(c,{window:c,confirm:()=>true,ACDLGraphicPdfPackageUI:{markup:()=>'',mount:()=>({open(){manageOpens++},render(){renderCalls++},hasChanges:()=>false})}});
 vm.runInContext(source('graphic-library-packages.js'),c);
 const original={id:'p',name:'existing',size:'desk-standard',mode:'pdf',status:'active',revision:4,tags:'original',pages:{cover:{graphicId:'c'},'interleaf-back':{graphicId:'legacy'},'month-back-01':{graphicId:'pdf',pdfSource:{documentId:'d',pageNumber:1}}},pdfDocuments:[{id:'d'}],registeredGraphicIds:['c']};
 let record=structuredClone(original);
 const editor=c.ACDLGraphicLibraryPackages.mount({dialog,api:async request=>{const body=JSON.parse(request.body);requests.push(body);record={...record,revision:record.revision+1,pageLayout:body.pageLayout};return {package:record}},generator:{open(){},hasChanges:()=>false},setBusy(){},feedback:m=>feedback.push(m),getGraphics:()=>[],getPackages:()=>[record],getAssetCount:()=>0,onChanged:async()=>{},showGenerator(){},thumbnail:async()=>''});
 editor.open(record);
 assert.equal(get('#graphicPackageWorkspace').hidden,false);
 assert.ok(!c.ACDLGraphicLibraryPackages.markup().includes('graphicPackageEnable32'));
 assert.ok(!c.ACDLGraphicLibraryPackages.markup().includes('graphicPackageUsage'));
 get('#graphicPackageEditInfo').onclick();assert.equal(get('#graphicPackageInfo').open,true);assert.equal(get('#graphicPackageWorkspace').hidden,false);
 get('#graphicPackageInfoBack').onclick();assert.equal(get('#graphicPackageWorkspace').hidden,false);assert.equal(get('#graphicPackageInfo').open,false);
 get('#graphicPackageManage').onclick();assert.equal(manageOpens,1);
 assert.equal(requests.length,0);assert.deepEqual(record,original);
 homeButton.onclick();assert.equal(get('#graphicPackageHome').hidden,false);assert.equal(get('#graphicPackageWorkspace').hidden,true);
 assert.ok(renderCalls>0);
});
test('independent assets are captured without requiring slots and bulk role selection survives reload',()=>{
 const c=model(),m=c.ACDLGraphicTemplateMapping;
 const img={...raster,name:'표지.png'},pdf={id:'pdf',name:'월력 뒷면 3월.pdf',previewAssetId:'prev',pdfSource:{documentId:'doc',pageNumber:1,packageId:'origin',fileName:'월력 뒷면 3월.pdf',sha256:'hash'},physicalSizeMm:size};
 const saved=m.capture({id:'p',size:'desk-standard',mode:'pdf',pages:{},registeredGraphicIds:['image','pdf']},[img,pdf],size);
 const project={settings:{startMonth:3},productType:{category:'desk',pageSize:size},template:{settings:{vectorBackgroundEnabled:true,graphicPackage:saved},masterElements:{}},book:{pageInstances:[{id:'cover',role:'cover-front'},{id:'mar',role:'monthly-back',calendarMonth:3},{id:'apr',role:'monthly-back',calendarMonth:4}],elementsByPage:{cover:[],mar:[],apr:[]}}};
 assert.deepEqual(Array.from(m.mapping(project),r=>r.key),['asset-image','asset-pdf',null]);m.assignRole(project,'monthly-back','asset-pdf');m.apply(project);const reloaded=JSON.parse(JSON.stringify(project));
 assert.equal(reloaded.book.elementsByPage.apr[0].graphicSource.pdfSource.packageId,'origin');assert.equal(reloaded.book.elementsByPage.apr[0].graphicSource.pdfSource.sha256,'hash');assert.equal(m.mapping(reloaded)[2].key,'asset-pdf');
});

