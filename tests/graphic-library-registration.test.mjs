import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const base=new URL('../apps/designer-studio/',import.meta.url);
const source=f=>fs.readFileSync(new URL(f,base),'utf8');
function model(){
 const context=vm.createContext({console});
 for(const f of ['graphic-vector-design.js','graphic-package-model.js','graphic-pdf-package-model.js','graphic-template-mapping.js'])vm.runInContext(source(f),context,{filename:f});
 return context;
}
const size={width:260,height:180};
const raster={id:'image',originalAssetId:'original-image',name:'3월 원본',status:'active',category:'background'};
test('new image package captures and applies original to only matched page',()=>{
 const c=model(),mapping=c.ACDLGraphicTemplateMapping;
 const pkg={id:'p',mode:'vector',size:'desk-standard',revision:1,pages:{'month-front-01':{assetKind:'image',graphicId:'image'}}};
 const saved=mapping.capture(pkg,[raster],size);
 assert.equal(saved.entries['month-front-01'].originalAssetId,'original-image');
 const untouched={id:'untouched',role:'graphic-package-background',type:'image',src:'old'};
 const project={settings:{startMonth:3},productType:{category:'desk',pageSize:size},template:{settings:{vectorBackgroundEnabled:true,graphicPackage:saved}},book:{pageInstances:[{id:'p3',role:'monthly-front',calendarMonth:3},{id:'p4',role:'monthly-front',calendarMonth:4}],elementsByPage:{p3:[{id:'calendar',type:'text'}],p4:[untouched]}}};
 mapping.apply(project);
 const result=project.book.elementsByPage.p3[0];assert.equal(result.type,'image');assert.equal(result.src,'acdl-asset://original-image');assert.equal(result.graphicSource.packageId,'p');
 assert.equal(project.book.elementsByPage.p3[1].id,'calendar');assert.deepEqual(project.book.elementsByPage.p4,[untouched]);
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
