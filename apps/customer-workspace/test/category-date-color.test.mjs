import test from 'node:test';
import assert from 'node:assert/strict';
import '../../designer-studio/calendar-domain-bridge.js';
import {applyMaterials} from '../src/lib/materials/native-project.ts';
const source=()=>({format:'acdl-project',productType:{pageSize:{width:260,height:180}},settings:{year:2027,startMonth:3},template:{masters:{calendar:{}},masterElements:{},resources:{eventCategories:[{id:'school',name:'학교 행사',color:'#4777bd',priority:70},{id:'closure',name:'자율휴업일',color:'#427766',priority:90,dateColor:'#d92d20'}]}},book:{school:{name:'검사'},events:[],pageInstances:[{id:'p',role:'monthly-front',number:1}],elementsByPage:{p:[]}}});
const events=[{id:'new',title:'자율휴업일',category:'closure',startDate:'2027-03-05',endDate:'2027-03-05'}];
test('UE binds saved category instead of resetting it and preserves template source',()=>{
 const p=source(),before=JSON.stringify(p),school={values:{},hidden:[]};
 const q=applyMaterials(p,[],school,events,{});
 assert.equal(q.book.events[0].category,'closure');
 assert.equal(globalThis.ACDLCalendarDomain.scheduleDateColor(q,'2027-03-05'),'#d92d20');
 assert.equal(globalThis.ACDLCalendarDomain.assignCalendarScheduleColors(q.book.events,q.template.resources.eventCategories)[0].color,'#427766');
 assert.equal(JSON.stringify(p),before);
});
test('project overrides persist in a serialized school draft independently of template and events',()=>{
 const p=source(),before=JSON.stringify(p);
 const school={values:{},hidden:[],scheduleCategoryDateColors:{closure:'#123456'}};
 const stored=JSON.parse(JSON.stringify({school,events}));
 const q=applyMaterials(p,[],stored.school,stored.events,{});
 assert.equal(globalThis.ACDLCalendarDomain.scheduleDateColor(q,'2027-03-05'),'#123456');
 assert.equal(globalThis.ACDLCalendarDomain.scheduleDateColor(q,'2027-03-05',true),undefined);
 assert.equal(globalThis.ACDLCalendarDomain.scheduleDateColor(applyMaterials(p,[],{...school,scheduleCategoryDateColors:{closure:null}},events,{}),'2027-03-05'),undefined);
 assert.equal(JSON.stringify(p),before);
 assert.equal(globalThis.ACDLCalendarDomain.scheduleDateColor(applyMaterials(p,[],{values:{},hidden:[]},[{...events[0],category:undefined}],{}),'2027-03-05'),undefined);
});

test('UE save snapshot and hydrate restores date category color and schedule category',async()=>{
 const {prepareSnapshot,hydrateSnapshot}=await import('../src/lib/projects/store.ts');
 const {draftSignature}=await import('../src/lib/projects/signature.ts');
 const p=source(),school={values:{},hidden:[],scheduleCategoryDateColors:{closure:'#123456'}};
 const draft={name:'검증용',template:{id:'date-color-test',version:1,name:'검사',fields:[],pages:[{label:'3월',number:1}],composition:[],widthMm:260,heightMm:180,previewKind:'published'},source:p,school,events,photos:[],assignments:{},step:'editor'};
 assert.notEqual(draftSignature(draft),draftSignature({...draft,school:{...school,scheduleCategoryDateColors:{closure:null}}}));
 const restored=hydrateSnapshot(await prepareSnapshot(draft));
 try{assert.equal(restored.record.events[0].category,'closure');assert.deepEqual(restored.record.school.scheduleCategoryDateColors,school.scheduleCategoryDateColors);assert.equal(globalThis.ACDLCalendarDomain.scheduleDateColor(restored.appliedProject,'2027-03-05'),'#123456');}
 finally{restored.urls.forEach(URL.revokeObjectURL);}
});

test('UE individual date overrides survive save snapshot, reopen, and material application',async()=>{
 const {prepareSnapshot,hydrateSnapshot}=await import('../src/lib/projects/store.ts');
 const {draftSignature}=await import('../src/lib/projects/signature.ts');
 const p=source(),before=JSON.stringify(p),school={values:{},hidden:[]};
 const events=[{id:'closure-nov',title:'학교 자율휴업일',category:'closure',startDate:'2027-11-01',endDate:'2027-11-03',dateColorOverride:'sunday'},{id:'attendance',title:'학교 등교일',category:'school',startDate:'2027-11-20',endDate:'2027-11-20',dateColorOverride:'weekday'}];
 const draft={name:'검증용',template:{id:'date-color-test',version:1,name:'검사',fields:[],pages:[{label:'11월',number:1}],composition:[],widthMm:260,heightMm:180,previewKind:'published'},source:p,school,events,photos:[],assignments:{},step:'editor'};
 assert.notEqual(draftSignature(draft),draftSignature({...draft,events:events.map(e=>({...e,dateColorOverride:null}))}));
 const restored=hydrateSnapshot(await prepareSnapshot(draft));
 try{assert.deepEqual(restored.record.events,events);const d=globalThis.ACDLCalendarDomain;for(let day=1;day<=3;day++)assert.equal(d.scheduleDateColor(restored.appliedProject,'2027-11-0'+day,true),'#d92d20');assert.equal(d.scheduleDateColor(restored.appliedProject,'2027-11-20'),'#202124');assert.equal(JSON.stringify(p),before);}
 finally{restored.urls.forEach(URL.revokeObjectURL);}
});
