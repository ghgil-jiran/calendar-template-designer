import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/te-image-library.js';
import '../apps/designer-studio/shared-page-object-model.js';
const lib=globalThis.ACDLTEImageLibrary;
const read=path=>readFileSync(new URL('../apps/designer-studio/'+path,import.meta.url),'utf8');
const sample=id=>({id,assetId:'original-'+id,origin:'editor-monthly-photo',src:'asset://'+id,previewSrc:'preview://'+id});
const make=()=>({template:{resources:{assets:[...['visible','hidden','master','source','print','unused','unused2'].map(sample),{id:'bg',origin:'ai-design-background',src:'asset://bg'}],sampleAssets:[{id:'school',image:'school://logo'}]},masterElements:{unusedMaster:[{type:'image',visible:false,src:'asset://master'}]}},book:{pageInstances:[{id:'p'}],elementsByPage:{p:[{type:'image',assetRef:{id:'visible'}},{type:'image-frame',hidden:true,image:{assetId:'original-hidden'}},{type:'image',src:'preview://source'},{type:'image',printSource:{assetId:'original-print'}}]},school:{profile:{logo:{assetId:'school',image:'school://logo'}}}}});
test('registered photo deletion protects hidden elements, inactive masters, source/preview and print references',()=>{
 const p=make(),before=structuredClone(p);
 assert.deepEqual([...lib.protectedSampleImageIds(p)].sort(),['hidden','master','print','source','visible']);
 assert.deepEqual(lib.removeUnusedSampleImages(p,['visible','unused','bg']),{removed:['unused'],blocked:['visible']});
 assert.deepEqual(p.book,before.book);assert.deepEqual(p.template.masterElements,before.template.masterElements);
 assert.ok(p.template.resources.assets.some(a=>a.id==='bg'));
 assert.ok(lib.find(JSON.parse(JSON.stringify(p)),'unused2'));assert.equal(lib.find(p,'unused'),null);
});
test('clone prunes only unused sample records; source, school assets, background and print remain unchanged',()=>{
 const source=make(),before=structuredClone(source),copy=structuredClone(source);
 assert.deepEqual(lib.pruneUnusedSampleImages(copy).removed,['unused','unused2']);
 assert.deepEqual(source,before);assert.deepEqual(copy.book,source.book);
 assert.deepEqual(copy.template.resources.sampleAssets,source.template.resources.sampleAssets);
 assert.ok(copy.template.resources.assets.some(a=>a.id==='bg'));
 assert.match(read('template-library-runtime.js'),/structuredClone\(source\)[\s\S]*?pruneUnusedSampleImages\(copy\)/);
});
test('a newly referenced asset cannot be removed after selection',()=>{
 const p=make();p.book.elementsByPage.p.push({type:'image-frame',image:{src:'asset://unused'}});
 assert.deepEqual(lib.removeUnusedSampleImages(p,['unused']),{removed:[],blocked:['unused']});
});
const core=read('features/studio-runtime-core.js');
test('contact editor hydration survives removed schedule controls and never saves a blank unhydrated form',()=>{
 const wrapper=core.slice(core.indexOf('const oldPopulateSchoolResourceForm='),core.indexOf('const v23OldRenderUserSummary='));
 const contact=core.slice(core.indexOf('let resourceContactsProject='),core.indexOf('const v24OldApplyUser='));
 const rows=[{label:'국제전화',phone:'+7-123',fax:''},{label:'전자우편',phone:'school@example.test',fax:''}];
 const p={book:{school:{contacts:rows,phone:'+7-123',fax:'',profile:{}}}};
 const container={querySelectorAll:()=>container.values?.length?[{}]:[]};
 const ctx={window:{ACDLPageObjectModel:globalThis.ACDLPageObjectModel},project:p,el:id=>id==='resourceContactEditor'?container:null,populateSchoolResourceForm:()=>{},ensureSchoolProfile:()=>{},fillContactEditor:(c,r)=>{c.values=structuredClone(r)},readContacts:c=>c.values,showEditorToast:()=>{}};
 vm.createContext(ctx);vm.runInContext(wrapper+contact,ctx);
 assert.equal(ctx.resourceContactsForSave(),null);
 ctx.populateSchoolResourceForm();assert.deepEqual(container.values,globalThis.ACDLPageObjectModel.schoolContactRows(rows));assert.equal(ctx.resourceContactsForSave().changed,false);
 container.values[0].phone='new';assert.equal(ctx.resourceContactsForSave().changed,true);assert.equal(rows[0].phone,'+7-123');
 ctx.project=structuredClone(p);assert.equal(ctx.resourceContactsForSave(),null);
 ctx.populateSchoolResourceForm();assert.equal(ctx.resourceContactsForSave().changed,false);
});
test('school replacement uses explicit new metadata, not an inherited title or description',()=>{
 const start=core.indexOf('function registerEditorSchoolImage('),end=core.indexOf('el("resourceAssetInput").addEventListener',start);
 const project={template:{resources:{sampleAssets:[{id:'old',role:'school-tree',name:'old school'}]}},book:{school:{profile:{tree:{name:'old name',description:'old description'}}}}};
 const ctx={project,ensureAssetResources(){},ensureSchoolProfile(){},defaultBindingForRole:r=>r,semanticRoleLabel:r=>r,projectSampleAssets:()=>project.template.resources.sampleAssets,semanticProfileKey:r=>r.slice(7),window:{ACDLPageObjectModel:{updateSchoolSymbolMetadata:(p,r,m)=>Object.assign(p.book.school.profile[r.slice(7)],m),updateBoundSchoolImage(){}}}};
 vm.createContext(ctx);vm.runInContext(core.slice(start,end),ctx);
 const asset=ctx.registerEditorSchoolImage({role:'school-tree',name:'new.jpg',enteredName:'',image:'data:new',fileName:'new.jpg'});
 assert.equal(asset.name,'new.jpg');assert.equal(asset.description,'');assert.equal(project.book.school.profile.tree.name,'new.jpg');assert.equal(project.book.school.profile.tree.description,'');
 const explicit=ctx.registerEditorSchoolImage({role:'school-tree',name:'new2.jpg',enteredName:'자작나무',description:'새 설명',image:'data:new2',fileName:'new2.jpg'});
 assert.equal(explicit.name,'자작나무');assert.equal(explicit.description,'새 설명');
});

test('actual clone entry point preserves page, master and every print-referenced image',()=>{
 const source=make(),before=structuredClone(source),code=read('template-library-runtime.js');
 const a=code.indexOf(' function clonedProject('),b=code.indexOf(' function installCloneDialog(',a);
 assert.ok(a>=0&&b>a);
 const ctx={structuredClone,window:{ACDLTemplateYearSynchronizer:{synchronize(){}},ACDLTEImageLibrary:lib}};
 vm.createContext(ctx);vm.runInContext(code.slice(a,b)+';globalThis.clone=clonedProject;',ctx);
 const copy=ctx.clone(source,{id:'source',version:3},{name:'clone',description:'',edition:2027,startMonth:3});
 assert.deepEqual(source,before);
 assert.deepEqual(copy.book,before.book);
 assert.deepEqual(copy.template.masterElements,before.template.masterElements);
 assert.deepEqual(copy.template.resources.sampleAssets,before.template.resources.sampleAssets);
 assert.deepEqual(copy.template.resources.assets,before.template.resources.assets.filter(a=>!['unused','unused2'].includes(a.id)));
});

test('school asset cards use the current uploaded filename, not inherited school or symbol titles',()=>{
 const p={template:{resources:{sampleAssets:[
  {id:'logo',role:'school-logo',name:'정석항공과학고 교표',fileName:'모스크바 교표.png',image:'new-logo'},
  {id:'flower',role:'school-flower',name:'협약형 특성화고등학교',fileName:'민들레.jpg',image:'new-flower'},
  {id:'tree',role:'school-tree',name:'WINGS 공식 홍보브랜드',fileName:'자작나무.jpg',image:'new-tree'},
  {id:'song',role:'school-song',name:'정석항공과학고 교가',image:'new-song'},
  {id:'custom',role:'school-custom-image',name:'직접 지정한 이름',image:'custom'}
 ]},masterElements:{}},book:{school:{name:'모스크바한국국제학교',profile:{building:{name:'이전 학교 전경',image:'new-building'}}},pageInstances:[],elementsByPage:{}}};
 const before=structuredClone(p);
 const expected=['모스크바 교표.png','민들레.jpg','자작나무.jpg','교가 이미지','직접 지정한 이름','학교 전경 이미지'];
 for(const copy of [p,JSON.parse(JSON.stringify(p))]){
  const entries=lib.entries(copy,'school');
  assert.deepEqual(entries.map(a=>a.fileLabel),expected);
  assert.equal(lib.find(copy,'logo').name,'정석항공과학고 교표');
  assert.equal(lib.find(copy,'logo').src,'new-logo');
  assert.equal(lib.find(copy,'tree').name,'WINGS 공식 홍보브랜드');
  assert.equal(lib.find(copy,'school.profile.building').src,'new-building');
  assert.equal(lib.schoolFileLabel(copy.template.resources.sampleAssets[0]),'모스크바 교표.png');
  assert.deepEqual(copy,before);
 }
 assert.deepEqual(p,before);
 const sampleProject=make();assert.equal(lib.entries(sampleProject,'sample')[0].fileLabel,undefined);
});
test('both school asset listings share the file-only display rule, separate from authored metadata',()=>{
 const ui=read('features/object-editing.js'),settings=read('features/template-settings-refresh-runtime.js');
 assert.match(ui,/const displayName=asset\.fileLabel\|\|asset\.name/);
 assert.match(ui,/label\.textContent=displayName/);
 assert.match(ui,/card\.title=displayName/);
 assert.match(settings,/schoolFileLabel\(item\)/);
 assert.match(settings,/settingsAssetName'\)\.value=item\?\.name/);
});
