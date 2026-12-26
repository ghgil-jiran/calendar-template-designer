import assert from 'node:assert/strict';
import test from 'node:test';
import {applyMaterials} from '../src/lib/materials/native-project.ts';
import {createEditorSession,applyEditor} from '../src/lib/editor/session.ts';
import '../../designer-studio/shared-screen-composition.js';
import '../../designer-studio/page-composition-runtime.js';
import '../../designer-studio/runtime-project-adapter.js';
import '../../designer-studio/shared-screen-memo.js';

test('saved month-back layouts retain their drawing data through customer editing and runtime adaptation',()=>{
 const page={id:'jan',role:'monthly-back',calendarYear:2028,calendarMonth:1,overrides:{pageBackgroundColor:'#f5f0e8'}};
 const source=JSON.parse(JSON.stringify({
  format:'acdl-project',settings:{year:2027,startMonth:3,weekStart:'monday'},productType:{category:'desk',pageSize:{width:260,height:180}},
  template:{masters:{calendar:{}},masterElements:{},resources:{}},
  book:{school:{},events:[],pageInstances:[page],calendarReference:{years:{2028:{public_holiday:{items:[{date:'2028-01-03',name:'검증용 임시공휴일',isHoliday:true}]}}}},elementsByPage:{jan:[
   {id:'title',type:'text',role:'month-heading',content:'JANUARY GOALS',x:20,y:4,width:55,height:9},
   {id:'panel',type:'shape',style:{fill:'#e9f0e1'},x:3,y:15,width:94,height:30},
   {id:'notes',type:'memo',memoLayout:'lines',hideTitle:true,lineCount:10,x:4,y:22,width:92,height:22},
   {id:'grid',type:'memo',memoLayout:'month-writing-grid',hideTitle:true,x:3,y:50,width:48,height:47},
   {id:'tracker',type:'memo',memoLayout:'habit-tracker',habitRows:[{label:'독서 기록',mode:'write'}],x:53,y:50,width:44,height:47}
  ]}}
 }));
 const populated=applyMaterials(source,[],{values:{},hidden:[]},[],{});
 const session=createEditorSession({project:populated,assets:[]});
 const reopened=applyEditor(populated,JSON.parse(JSON.stringify(session.getState())),[]);
 assert.deepEqual(reopened.book.elementsByPage.jan,source.book.elementsByPage.jan);
 assert.equal(reopened.book.pageInstances[0].overrides.pageBackgroundColor,'#f5f0e8');
 const dataset={calendar:{events:[]}};
 const adapter=globalThis.ACDLRuntimeProjectAdapter.create({datasetDomain:{resolvePageBinding:()=>undefined}});
 const result=adapter.adapt(reopened,reopened.book.pageInstances,dataset).template.pages[0];
 const object=id=>result.objects.find(object=>object.id===id);
 assert.equal(result.background.fill,'#f5f0e8');
 assert.equal(object('title').value,'JANUARY GOALS');
 assert.equal(object('panel').style.fill,'#e9f0e1');
 assert.equal(object('notes').value.lineCount,10);
 assert.equal(object('notes').value.hideTitle,true);
 assert.equal(object('grid').value.calendarYear,2028);
 assert.equal(object('grid').value.weekStart,'monday');
 const draw=object=>globalThis.ACDLSharedMemo.renderMonthlyWriting(JSON.parse(JSON.stringify({value:object.value})));
 assert.match(draw(object('grid')),/fill="#a63d39" font-size="20">3<\/text>/);
 assert.match(draw(object('tracker')),/독서 기록/);
});

test('customer round trip preserves edited page paper and connected annual scheduler heading',async()=>{
 await import('../../designer-studio/project-document.js');
 await import('../../designer-studio/shared-page-object-model.js');
 const page={id:'annual',role:'back-cover-front',overrides:{pageBackgroundColor:'#e7d3b7',pageBackgroundEdited:true,themeBackgroundCss:'#f8f5f1'}};
 const source={format:'acdl-project',settings:{year:2028,startMonth:1,weekStart:'sunday'},productType:{category:'desk',pageSize:{width:260,height:180}},
  template:{themeSource:{},masters:{calendar:{}},masterElements:{},resources:{}},book:{school:{},events:[],pageInstances:[page],elementsByPage:{annual:[
    {id:'paper',type:'shape',role:'background-decoration',shapeType:'rect',x:2,y:2,width:96,height:95,style:{fill:'#e7d3b7'}},
    {id:'annual-title',type:'text',role:'scheduler-layout',binding:'calendar.year',format:'year-scheduler-title',content:'2027 · 12개월 박스 메모형',x:4,y:3,width:80,height:8}
  ]}}};
 const populated=applyMaterials(source,[],{values:{},hidden:[]},[],{});
 const session=createEditorSession({project:populated,assets:[]});
 const reopened=applyEditor(populated,JSON.parse(JSON.stringify(session.getState())),[]);
 const adapter=globalThis.ACDLRuntimeProjectAdapter.create({datasetDomain:{resolvePageBinding:()=>undefined}});
 const result=adapter.adapt(reopened,reopened.book.pageInstances,{calendar:{events:[]}}).template.pages[0];
 assert.equal(result.background.fill,'#e7d3b7');
 assert.equal(result.objects.find(o=>o.id==='paper').style.fill,'#e7d3b7');
 assert.equal(result.objects.find(o=>o.id==='annual-title').value,'2028 · 12개월 박스 메모형');
});
