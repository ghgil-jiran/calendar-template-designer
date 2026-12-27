import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/shared-screen-composition.js';
import '../apps/designer-studio/scheduler-template-layouts.js';
import '../apps/designer-studio/ai-design/page-composition-policy.js';
import '../apps/designer-studio/ai-design/design-layout-application@0.1.0.js';

test('basic month-back preset retains actual photo, leaves new slots empty, and preserves nonselected pages',()=>{
 const api=globalThis.ACDLSchedulerTemplateLayouts;
 const pages=[{id:'p1',role:'monthly-back',masterId:'m',calendarMonth:1},{id:'p2',role:'monthly-back',masterId:'m',calendarMonth:2}];
 const bg={id:'bg',type:'image',role:'graphic-package-background',src:'bg.png'};
 const photo={id:'photo',type:'image-frame',role:'photo',image:{src:'customer.png',fit:'contain'},printSource:{src:'customer.pdf'}};
 const project={settings:{year:2027},template:{masterElements:{m:[]}},book:{pageInstances:pages,elementsByPage:{p1:[bg,photo],p2:[{id:'other',type:'text'}]}}};
 const untouched=structuredClone(project.book.elementsByPage.p2);
 const makeElement=({component})=>component.startsWith('image')?{type:'image-frame',image:{src:'assets/sample-three/fake.jpg',sampleFallback:true}}:{type:'text'};
 const id=Object.entries(api.basicPresets).find(([,preset])=>preset.boxes.filter(b=>b[0].startsWith('image')).length>=2)[0];
 api.applyBatch(project,[pages[0]],{basicId:id,makeElement});
 const items=project.book.elementsByPage.p1,frames=items.filter(o=>o.type==='image-frame');
 assert.equal(frames[0].image.src,'customer.png');assert.equal(frames[0].printSource.src,'customer.pdf');
 assert(frames.slice(1).every(x=>x.image.src===''&&!x.image.sampleFallback));
 assert.deepEqual(items[0],bg);assert.deepEqual(project.book.elementsByPage.p2,untouched);
 assert.equal(pages[0].aiMonthBackComposition.samplePhotoFallback,false);
});

test('page-settings group counts and monthly-front application keep original calendar and shared master',()=>{
 const source=readFileSync(new URL('../apps/designer-studio/features/template-settings-refresh-runtime.js',import.meta.url),'utf8');
 const logic=source.slice(source.indexOf('const nativeBackground'),source.indexOf(' function nativePreview'));
 const mk=(role,id,masterId)=>({id,role,masterId,side:role.endsWith('back')?'back':'front',calendarMonth:1,calendarYear:2027});
 const pages=[mk('cover-front','c','cover'),mk('cover-back','ci','inside'),...Array.from({length:12},(_,i)=>[mk('monthly-front','f'+i,'front'),mk('monthly-back','b'+i,'back')]).flat(),mk('back-cover-front','bi','rear'),mk('back-cover-back','bc','rear2')];
 const bg={id:'bg',role:'graphic-package-background',type:'image',src:'bg.png'};
 const master={id:'logo',role:'school-logo',type:'semantic-object',binding:'school.profile.logo',x:2,y:3,width:10,height:10};
 const project={id:'test',settings:{year:2027,startMonth:3},productType:{category:'desk',pageSize:{width:260,height:180}},template:{masterElements:{front:[master]},settings:{}},book:{pageInstances:pages,elementsByPage:Object.fromEntries(pages.map(p=>[p.id,[{...bg,id:'bg-'+p.id},{id:'calendar-'+p.id,type:'text',role:'month-label',content:'calendar'}]]))}};
 const context={window:globalThis,structuredClone,project,designTypeCatalog:{roles:{}},designSpecApi:{read:()=>({pageSettings:{roleCompositions:{}},dividerPages:{}}),write:(doc,spec)=>{doc.template.settings.aiDesignSpec=spec}}};
 vm.createContext(context);vm.runInContext(logic+';globalThis.nativeTest={nativePages,nativeApplyToClone};',context);
 const api=context.nativeTest,before=JSON.stringify(project),groups=api.nativePages();
 assert.equal(groups.length,6);assert.equal(groups.find(x=>x.role==='monthly-front').pages.length,12);
 const clone=structuredClone(project),group=groups.find(x=>x.role==='monthly-front');
 api.nativeApplyToClone(clone,group,{id:'month:calendar-led:center-title-school-left',kind:'month',type:'calendar-led',layout:'center-title-school-left',components:['school-logo','school-name']});
 assert.equal(JSON.stringify(project),before);
 assert.deepEqual(clone.book.elementsByPage.b0,project.book.elementsByPage.b0);
 assert.deepEqual(clone.template.masterElements.front,project.template.masterElements.front);
 for(const page of group.pages){const objs=clone.book.elementsByPage[page.id];assert(objs.some(o=>o.id==='calendar-'+page.id));assert(objs.some(o=>o.id==='bg-'+page.id));assert(objs.some(o=>o.shadowOfMasterElementId==='logo'))}
});
