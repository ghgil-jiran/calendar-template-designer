import test from 'node:test';
import assert from 'node:assert/strict';
import '../../designer-studio/calendar-domain-bridge.js';
import {applyMaterials} from '../src/lib/materials/native-project.ts';
const source=()=>({format:'acdl-project',productType:{pageSize:{width:260,height:180}},settings:{year:2027,startMonth:3},template:{masters:{calendar:{}},masterElements:{},resources:{eventCategories:[{id:'school',name:'학교 행사',color:'#4777bd',priority:70},{id:'closure',name:'자율휴업일',color:'#427766',priority:90,dateColor:'#d92d20'}]}},book:{school:{name:'검사'},events:[],pageInstances:[{id:'p',role:'monthly-front',number:1}],elementsByPage:{p:[]}}});

test('UE snapshot keeps contact order and independent per-object display selection',async()=>{
 const {prepareSnapshot,hydrateSnapshot}=await import('../src/lib/projects/store.ts');
 const {createEditorSession}=await import('../src/lib/editor/session.ts');
 const {draftSignature}=await import('../src/lib/projects/signature.ts');
 const p=source(),school={values:{},hidden:[]};
 p.book.school.contacts=[{label:'전화',phone:'111'},{label:'팩스',fax:'222'},{label:'홈페이지',phone:'example.test'}];
 const obj=id=>({id,type:'text',binding:'school.contacts',role:'school-contacts',x:0,y:0,width:90,height:5,style:{fontSize:10}});
 p.book.pageInstances.push({id:'back',role:'back-cover-front',number:2});
 p.book.elementsByPage={p:[obj('a')],back:[obj('b')]};
 const before=JSON.stringify(p),session=createEditorSession({project:applyMaterials(p,[],school,[],{})}),model=globalThis.ACDLPageObjectModel;
 session.select(session.targets('p').find(t=>t.elementId==='a'));
 session.editPhoto({contactSelection:['legacy-contact-0:phone','legacy-contact-1:fax']});
 session.setContactOrder(['legacy-contact-1','legacy-contact-0','legacy-contact-2']);
 const draft={name:'연락처 검증용',template:{id:'contact-test',version:1,name:'검사',fields:[],pages:[{label:'표지',number:1},{label:'뒷표지',number:2}],composition:[],widthMm:260,heightMm:180,previewKind:'published'},source:p,school,events:[],photos:[],assignments:{},step:'editor',editorState:session.getState()};
 assert.notEqual(draftSignature(draft),draftSignature({...draft,editorState:undefined}));
 const restored=hydrateSnapshot(await prepareSnapshot(draft));
 try{
  const q=restored.appliedProject;
  assert.equal(model.schoolContactsText(q.book.school,q.book.elementsByPage.p[0]),'팩스 222 · 전화 111');
  assert.equal(model.schoolContactsText(q.book.school,q.book.elementsByPage.back[0]),'팩스 222 · 전화 111 · 홈페이지 example.test');
  assert.deepEqual(restored.record.editorState,draft.editorState);
  assert.equal(JSON.stringify(p),before);
 }finally{restored.urls.forEach(URL.revokeObjectURL);}
});
