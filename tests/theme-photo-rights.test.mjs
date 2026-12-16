import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/project-document.js';
import '../apps/designer-studio/persistence-project.js';
import '../apps/designer-studio/shared-screen-composition.js';
import '../apps/designer-studio/editor-session.js';
const doc=globalThis.ACDLProjectDocument,policy=globalThis.ACDLUserEditingPolicy,session=globalThis.ACDLEditorSession;
const frame=(id,role,more={})=>({id,role,type:'image-frame',x:5,y:6,width:20,height:35,rotation:3,image:{src:'sample.webp',fit:'contain',scale:1.3,offsetX:4},style:{stroke:'white'},themeOrigin:{slotId:id},...more});
const sample=(items,role='monthly-back')=>({format:'acdl-project',productType:{category:'desk'},template:{themeSource:{setId:'theme'},userEditing:{preset:'basic'},masterElements:{}},book:{pageInstances:[{id:'p',role}],elementsByPage:{p:items}}});
test('legacy theme photo rights repair preserves artwork, explicit restrictions and geometry',()=>{
 const photo=frame('a','images'),other=frame('b','photo'),locked=frame('c','photo',{locked:true}),denied=frame('d','photos',{customerEditingRestrictions:{replaceImage:false}}),art=frame('e','art'),deco=frame('f','page-decoration'),background=frame('g','graphic-library-background'),school=frame('h','photo',{image:{binding:'school.profile.logo'}}),manual=frame('i','photo',{themeOrigin:{slotId:'i',mediaPurpose:'user-replaceable-photo'},permissions:{replaceImage:false},userReplaceable:false}),scheduler=frame('scheduler.p.slot.photo','scheduler-layout');
 const p=sample([photo,other,locked,denied,art,deco,background,school,manual,scheduler]);
 policy.normalizeProject(p);
 const before=structuredClone(p);
 assert.equal(doc.themePhotoRepairCandidates(p).length,3);
 assert.equal(doc.repairThemePhotoRights(p),3);
 assert.equal(doc.repairThemePhotoRights(p),0);
 const changed=p.book.elementsByPage.p;
 for(const [i,e] of changed.entries()){
  if(![0,1,9].includes(i)){assert.deepEqual(e,before.book.elementsByPage.p[i]);continue;}
  for(const k of ['x','y','width','height','rotation','style','image','role','id'])assert.deepEqual(e[k],before.book.elementsByPage.p[i][k]);
  assert.equal(e.permissions.replaceImage,true);assert.equal(e.permissions.imageFit,true);
 }
 assert.equal(doc.repairThemePhotoRights(sample([frame('a','photo')], 'monthly-back').template),0);
});
test('TC photo replacement survives normalization and is exposed by UE without adding other page rights',()=>{
 for(const role of ['cover-front','cover-back','monthly-front','monthly-back','back-cover-back']){
  const p=sample([frame('a','photos'),frame('b','page-decoration')],role);
  doc.repairThemePhotoRights(p);
  const reopened=JSON.parse(JSON.stringify(p));policy.normalizeProject(reopened);
  const [photo,decoration]=reopened.book.elementsByPage.p,page=reopened.book.pageInstances[0];
  for(const preset of ['individual','basic','minimal']){
   reopened.template.userEditing.preset=preset;
   const rights=policy.effectivePermissions(reopened,page,photo);
   assert.equal(rights.replaceImage,true,role+' '+preset);
   assert.equal(rights.imageFit,true);
   assert.notEqual(policy.effectivePermissions(reopened,page,decoration).replaceImage,true);
   assert.equal(session.customerRights(reopened,page,photo,rights).replaceImage,true);
   if(role==='cover-back'&&preset!=='individual')assert.equal(rights.move,false);
  }
  photo.permissions.replaceImage=false;photo.userReplaceable=false;photo.customerEditingRestrictions={replaceImage:false};
  assert.equal(policy.effectivePermissions(reopened,page,photo).replaceImage,false);
  assert.equal(doc.themePhotoRepairCandidates(reopened).length,0);
 }
});
test('an author can explicitly grant an ambiguous legacy frame photo rights without changing its design',()=>{
 const item=frame('a','art',{permissions:{replaceImage:true},customerEditingRestrictions:{replaceImage:true,imageFit:false}}),p=sample([item],'cover-back');
 assert.equal(doc.themePhotoRepairCandidates(p).length,0);
 assert.equal(doc.markThemePhotoAuthorChoice(p,item),true);
 assert.equal(policy.effectivePermissions(p,p.book.pageInstances[0],item).replaceImage,true);
 assert.equal(policy.effectivePermissions(p,p.book.pageInstances[0],item).imageFit,false);
 assert.equal(item.image.src,'sample.webp');
});
