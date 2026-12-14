import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSnapshot,hydrateSnapshot,backupFile,restoreBackup} from '../src/lib/projects/store.ts';
const tiny='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1FsAAAAASUVORK5CYII=';
const photoId='d4db9b71-8457-402a-b80b-85328fd887a2';
function draft(){const file=new File([Uint8Array.from([4,9,6,2])],'학교 사진.png',{type:'image/png',lastModified:12345});return {name:'우리 학교 달력',template:{id:'review',version:1,name:'검토 디자인',description:'',note:'',previewKind:'reference',coverUrl:tiny,representativePages:[1],pageCount:1,widthMm:260,heightMm:180,period:'2027',pages:[{number:1,label:'표지',imageUrl:tiny}],composition:[{label:'표지',count:1}],fields:[{key:'name',label:'학교명',group:'basic',required:true,allowHide:false,maxLength:80}],photoGuide:''},source:null,school:{values:{name:'학교'},hidden:[]},events:[{id:'e',title:'입학식',startDate:'2027-03-02',endDate:'2027-03-02'}],photos:[{id:photoId,file,url:'blob:ephemeral',width:600,height:400}],assignments:{frame:{photoId,url:'blob:ephemeral'}},step:'photos'};}
test('snapshot stores original photo bytes and pins preview images without saving ephemeral object URLs',async()=>{const input=draft(),before=JSON.stringify(input.school),s=await prepareSnapshot(input);assert.equal(s.record.revision,1);assert.equal(s.files.filter(f=>f.kind==='template-image').length,1);assert.equal(s.record.photos[0].name,'학교 사진.png');assert.equal(s.record.photos[0].lastModified,12345);assert.ok(s.record.template.coverUrl.startsWith('customer-local-image://'));assert.ok(!JSON.stringify(s.record).includes('blob:ephemeral'));assert.equal(JSON.stringify(input.school),before);const loaded=hydrateSnapshot(s);try{assert.deepEqual(new Uint8Array(await loaded.photos[0].file.arrayBuffer()),Uint8Array.from([4,9,6,2]));assert.equal(loaded.photos[0].file.lastModified,12345);assert.equal(loaded.assignments.frame.url,loaded.photos[0].url);assert.ok(loaded.template.pages[0].largeImageUrl.startsWith('blob:'));}finally{loaded.urls.forEach(URL.revokeObjectURL);}});
test('portable backup round trip includes images and restores as a separate project',async()=>{const s=await prepareSnapshot(draft()),backup=await backupFile(s),restored=await restoreBackup(new File([backup],'project.calendar-backup'));assert.notEqual(restored.record.id,s.record.id);assert.equal(restored.record.revision,1);assert.equal(restored.record.school.values.name,'학교');assert.equal(restored.files.length,s.files.length);assert.deepEqual(new Uint8Array(await restored.files.find(f=>f.kind==='photo').blob.arrayBuffer()),Uint8Array.from([4,9,6,2]));assert.ok(restored.files.every(f=>f.key.startsWith(restored.record.id+':')));});
test('corrupt backup photo bytes are rejected before any database write',async()=>{const s=await prepareSnapshot(draft()),bytes=new Uint8Array(await (await backupFile(s)).arrayBuffer());bytes[bytes.length-1]^=1;await assert.rejects(()=>restoreBackup(new File([bytes],'broken.calendar-backup')),/손상/);});
test('a failed template image fetch cannot create a successful partial snapshot',async()=>{const d=draft();d.template.coverUrl='data:text/html,not-an-image';await assert.rejects(()=>prepareSnapshot({...d,template:{...d.template,coverUrl:'data:image/png,'}}),/이미지/);await assert.rejects(()=>restoreBackup(new File(['{}'],'not-a-backup.calendar-backup')),/백업/);});

test('actual template stores a complete applied document, shares original bytes, and rebinds after backup restore',async()=>{
 const {importTemplate}=await import('../src/lib/materials/template-import.ts');
 const source={format:'acdl-project',settings:{year:2027,startMonth:3},productType:{pageSize:{width:260,height:180}},template:{masters:{cover:{}},masterElements:{},userEditing:{preset:'individual'},resources:{},publishing:{dataRequirements:[{path:'school.name',stage:'project-create-required',input:'text'}]}},book:{school:{name:'샘플'},events:[],pageInstances:[{id:'cover',role:'cover-front',number:1,masterId:'cover'}],elementsByPage:{cover:[{id:'title',type:'text',binding:'school.name',x:10,y:11,width:40,height:10,content:'샘플'},{id:'photo',type:'image-frame',x:20,y:30,width:50,height:40,image:{src:''},permissions:{replaceImage:true}}]}}};
 const original=JSON.stringify(source),imported=await importTemplate(new File([original],'native.acdl.json')),d=draft();d.template=imported.template;d.source=imported.project;d.assignments={[imported.template.photoSlots[0].id]:{photoId,url:'blob:ephemeral'}};const s=await prepareSnapshot(d);assert.equal(s.files.length,1);assert.equal(s.record.appliedProject.book.school.name,'학교');assert.equal(s.record.appliedProject.book.events[0].title,'입학식');const image=s.record.appliedProject.book.elementsByPage.cover[1];assert.equal(image.x,20);assert.equal(image.width,50);assert.equal(image.image.src,'customer-local-image://'+s.record.photos[0].fileId);assert.equal(JSON.stringify(source),original);assert.equal(s.record.source.book.school.name,'샘플');
 const restored=await restoreBackup(new File([await backupFile(s)],'test.calendar-backup')),h=hydrateSnapshot(restored);try{assert.equal(h.appliedProject.book.elementsByPage.cover[1].image.src,h.photos[0].url);assert.equal(h.appliedProject.book.school.name,'학교');assert.deepEqual(h.appliedProject.book.pageInstances,source.book.pageInstances);}finally{h.urls.forEach(URL.revokeObjectURL)}
 const corrupt=structuredClone(s);corrupt.record.appliedProject.book.school.name='엇갈린 반영본';await assert.rejects(()=>backupFile(corrupt),/반영본/);
 const legacy=structuredClone(s);delete legacy.record.appliedProject;const legacyLoaded=hydrateSnapshot(legacy);legacyLoaded.urls.forEach(URL.revokeObjectURL);
});
test('actual template cannot be saved as input-only when the original is missing',async()=>{const d=draft();d.template.previewKind='published';await assert.rejects(()=>prepareSnapshot(d),/원본/);});
test('import rejects images, unresolved assets and ephemeral image references',async()=>{const {importTemplate}=await import('../src/lib/materials/template-import.ts');await assert.rejects(()=>importTemplate(new File(['{}'],'preview.pdf')),/원본/);await assert.rejects(()=>importTemplate(new File(['{}'],'bad.acdl.json')),/원본/);});

test('photo preparation choice survives backup restore without requiring page assignments',async()=>{const d=draft();d.assignments={};d.photoMode='collect';const s=await prepareSnapshot(d),restored=await restoreBackup(new File([await backupFile(s)],'collect.calendar-backup'));assert.equal(restored.record.photoMode,'collect');assert.equal(restored.record.photos.length,1);assert.deepEqual(restored.record.assignments,{});const legacy=structuredClone(s);delete legacy.record.bindingVersion;delete legacy.record.photoMode;const h=hydrateSnapshot(legacy);h.urls.forEach(URL.revokeObjectURL);});

test('photo categories and unapplied selections round trip separately from applied document',async()=>{const d=draft();d.photos[0].category='school';d.photoSelections={pending:{photoId,url:'blob:ephemeral'},cleared:null};d.assignments={};d.photoPageId='march';const s=await prepareSnapshot(d);assert.equal(s.record.photos[0].category,'school');assert.deepEqual(s.record.photoSelections,{pending:{photoId},cleared:null});assert.deepEqual(s.record.assignments,{});assert.ok(!JSON.stringify(s.record).includes('blob:ephemeral'));const restored=await restoreBackup(new File([await backupFile(s)],'pending.calendar-backup')),h=hydrateSnapshot(restored);try{assert.equal(h.photos[0].category,'school');assert.equal(h.photoSelections.pending.url,h.photos[0].url);assert.equal(h.photoSelections.cleared,null);assert.equal(h.record.photoPageId,'march');assert.deepEqual(h.assignments,{});}finally{h.urls.forEach(URL.revokeObjectURL)}});

test('calendar display survives backup while obsolete blanket contact omission is disabled',async()=>{
 const d=draft();d.school.omitEmptyContacts=true;d.school.calendarDisplay={includeHolidays:false,includeAnniversaries:true,includeSolarTerms:false,includeLunar:true};
 const s=await prepareSnapshot(d),restored=hydrateSnapshot(await restoreBackup(new File([await backupFile(s)],'display.calendar-backup')));
 try{assert.deepEqual(restored.record.school,{...d.school,omitEmptyContacts:false});}finally{restored.urls.forEach(URL.revokeObjectURL);}
});

test('photo editor result survives durable backup and new URLs, rejects tampered unauthorized edits',async()=>{
 const d=draft();d.assignments={};d.step='editor';d.source={format:'acdl-project',settings:{year:2027},productType:{pageSize:{width:260,height:180}},template:{masters:{cover:{}},masterElements:{},userEditing:{preset:'individual'}},book:{school:{name:'샘플'},pageInstances:[{id:'p',masterId:'cover',role:'cover-front'}],elementsByPage:{p:[{id:'photo',type:'image-frame',x:1,y:1,width:20,height:20,image:{},permissions:{replaceImage:true,imageFit:true}}]}}};
 d.editorState={version:1,pageId:'p',edits:[{pageId:'p',scope:'page',elementId:'photo',photoId,fit:{fit:'cover',scale:2,offsetX:5,offsetY:-3}}]};
 const snapshot=await prepareSnapshot(d);assert.equal(snapshot.record.appliedProject.book.elementsByPage.p[0].image.scale,2);assert.ok(!JSON.stringify(snapshot.record).includes('blob:ephemeral'));const h=hydrateSnapshot(await restoreBackup(new File([await backupFile(snapshot)],'edited.calendar-backup')));try{assert.equal(h.record.step,'editor');assert.deepEqual(h.record.editorState,d.editorState);assert.equal(h.appliedProject.book.elementsByPage.p[0].image.src,h.photos[0].url);}finally{h.urls.forEach(URL.revokeObjectURL);}
 snapshot.record.source.book.elementsByPage.p[0].permissions.imageFit=false;await assert.rejects(()=>backupFile(snapshot),/허용/);
});

test('previous exclusion snapshots validate under their original rules; new saves only exclude allowed descriptions',async()=>{
 const {applyMaterials,fieldsForProject}=await import('../src/lib/materials/native-project.ts');const d=draft();d.assignments={};d.source={format:'acdl-project',settings:{year:2027},productType:{pageSize:{width:260,height:180}},template:{masters:{cover:{}},masterElements:{},publishing:{dataRequirements:[]}},book:{school:{name:'샘플',profile:{tree:{name:'소나무',description:'설명',image:'data:image/png;base64,YQ=='}}},pageInstances:[{id:'p',role:'cover-front'}],elementsByPage:{p:[{id:'tree',type:'semantic-object',role:'school-tree',binding:'school.profile.tree'},{id:'title',type:'text',content:'교목',metadata:{parentObjectId:'tree'}}]}}};
 d.template.fields=fieldsForProject(d.source);d.school={values:{},hidden:['treeName','treeDescription']};
 const current=await prepareSnapshot(d);assert.equal(current.record.bindingVersion,5);assert.notEqual(current.record.appliedProject.book.elementsByPage.p[1].visible,false);
 const old=structuredClone(current);old.record.bindingVersion=2;old.record.template.fields=old.record.template.fields.map(f=>({...f,allowHide:true}));old.record.appliedProject=applyMaterials(old.record.source,old.record.template.fields,old.record.school,old.record.events,{},2);
 assert.notEqual(old.record.appliedProject.book.elementsByPage.p[1].visible,false);
 const restored=await restoreBackup(new File([await backupFile(old)],'previous.calendar-backup'));assert.equal(restored.record.bindingVersion,2);
 const newRestore=await restoreBackup(new File([await backupFile(current)],'new.calendar-backup'));assert.notEqual(newRestore.record.appliedProject.book.elementsByPage.p[1].visible,false);
});

 test('new saves replace legacy imported school schedules while v3 backups remain readable',async()=>{
 const {applyMaterials}=await import('../src/lib/materials/native-project.ts');const d=draft();d.assignments={};d.source={format:'acdl-project',settings:{year:2027},productType:{pageSize:{width:260,height:180}},template:{masters:{cover:{}},masterElements:{}},book:{school:{},pageInstances:[{id:'p',role:'cover-front'}],elementsByPage:{p:[]},events:[{id:'old',title:'이전 학교 일정',source:'user-import'},{id:'holiday',title:'공휴일',source:'holiday'}]}};
 d.events=[];const current=await prepareSnapshot(d);assert.deepEqual(current.record.appliedProject.book.events.map(e=>e.id),['holiday']);assert.equal(current.record.source.book.events.length,2);
 const previous=structuredClone(current);previous.record.bindingVersion=3;previous.record.appliedProject=applyMaterials(previous.record.source,previous.record.template.fields,previous.record.school,previous.record.events,{},3);
 const restored=hydrateSnapshot(await restoreBackup(new File([await backupFile(previous)],'v3.calendar-backup')));try{assert.equal(restored.appliedProject.book.events.length,2);}finally{restored.urls.forEach(URL.revokeObjectURL);}
 const reopened=hydrateSnapshot(current);try{assert.deepEqual(reopened.record.events,[]);assert.deepEqual(reopened.appliedProject.book.events.map(e=>e.id),['holiday']);}finally{reopened.urls.forEach(URL.revokeObjectURL);}
 });

test('school/contact/schedule edits re-save from pinned images after remote links expire and survive reopen',async()=>{
 const {importTemplate}=await import('../src/lib/materials/template-import.ts');const input=draft();input.assignments={};input.photos=[];
 const originalSource={format:'acdl-project',settings:{year:2027,startMonth:3},productType:{pageSize:{width:260,height:180}},template:{masters:{cover:{}},masterElements:{},resources:{}},book:{school:{name:'샘플',address:'샘플 주소',website:'sample.invalid'},events:[],pageInstances:[{id:'cover',role:'cover-front'}],elementsByPage:{cover:[{id:'name',type:'text',binding:'school.name',content:'샘플'},{id:'address',type:'text',binding:'school.address',content:'샘플 주소'},{id:'website',type:'text',binding:'school.website',content:'sample.invalid'},{id:'logo',type:'image',src:tiny}]}}};
 const imported=await importTemplate(new File([JSON.stringify(originalSource)],'source.acdl.json'));input.template=imported.template;input.source=imported.project;
 const initial=await prepareSnapshot(input),pinned=hydrateSnapshot(initial),realFetch=globalThis.fetch;
 try{
  globalThis.fetch=async(url,init)=>{if(String(url).startsWith('blob:'))return realFetch(url,init);throw Error('remote links expired');};
  const school={values:{name:'수정 학교',address:'수정 주소',website:'school.invalid'},hidden:['website']};
  const events=[{id:'new-event',title:'수정 일정',startDate:'2027-05-08',endDate:'2027-05-08'}];
  const next=await prepareSnapshot({...input,id:initial.record.id,revision:initial.record.revision,template:pinned.template,source:pinned.source,school,events});
  const loaded=hydrateSnapshot(next);try{assert.equal(next.record.revision,2);assert.equal(loaded.record.school.values.address,'수정 주소');assert.equal(loaded.appliedProject.book.school.name,'수정 학교');assert.equal(loaded.appliedProject.book.school.address,'수정 주소');assert.equal(loaded.appliedProject.book.elementsByPage.cover.find(e=>e.id==='website').visible,false);assert.equal(loaded.appliedProject.book.events[0].title,'수정 일정');assert.equal(next.files.length,initial.files.length);}finally{loaded.urls.forEach(URL.revokeObjectURL);}
 }finally{globalThis.fetch=realFetch;pinned.urls.forEach(URL.revokeObjectURL);}
});

test('successive recovery snapshots reuse template image bytes without changing live preview URLs',async()=>{
 const input=draft(),cache=new Map();
 const first=await prepareSnapshot(input,cache);
 assert.equal(cache.size,1);
 const savedImage=cache.get(tiny);
 const second=await prepareSnapshot({...input,id:first.record.id,revision:first.record.revision,name:'편집 중'},cache);
 assert.equal(second.record.revision,2);
 assert.equal(second.files.find(file=>file.kind==='template-image').blob,savedImage);
 assert.equal(input.template.coverUrl,tiny);
 assert.equal(input.template.pages[0].imageUrl,tiny);
 assert.ok(second.record.template.coverUrl.startsWith('customer-local-image://'));
});
