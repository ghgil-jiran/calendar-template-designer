const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {describe}=require('../apps/designer-studio/features/inspector-selection-summary.js');
require('../apps/designer-studio/shared-screen-composition.js');
const composition=globalThis.ACDLSharedScreenComposition;
const page={id:'p1',role:'monthly-front',masterId:'m',calendarYear:2027,calendarMonth:3};
const project={book:{pageInstances:[page,{...page,id:'p2',calendarMonth:4}],elementsByPage:{}},template:{masterElements:{}}};
function info(item,extra={}){return describe({project,page,item,scope:'page',pageLabel:'2027.03 · 월력 앞면',composition,...extra})}
const cases=[
 ['text fixed',{type:'text',role:'school-name',content:'직접 입력'},'학교명','고정','월별'],
 ['school binding',{type:'text',role:'school-name',binding:'school.name'},'학교명','연결','월별'],
 ['explicit disabled',{type:'text',role:'month-label',binding:'calendar.currentMonth',bindingEnabled:false},'월 표시','고정','월별'],
 ['bound year',{type:'text',role:'year',binding:'calendar.year'},'연도','연결','월별'],
 ['year cover legacy',{type:'text',role:'year'},'연도','연결','개별',{page:{role:'cover-front'}}],
 ['fixed split year',{type:'text',role:'year',metadata:{coverYearPart:'year'}},'연도','고정','개별',{page:{role:'cover-front'}}],
 ['image nested binding',{type:'image-frame',role:'monthly-image',image:{binding:'calendar.monthlyImages.current'}},'월별 사진','연결','월별'],
 ['image generic',{type:'image',role:'decoration'},'이미지','고정','월별'],
 ['legacy logo',{type:'image',role:'school-logo'},'교표','연결','월별'],
 ['semantic logo',{type:'semantic-object',role:'school-logo',binding:'school.profile.logo'},'교표','연결','월별'],
 ['semantic disabled',{type:'semantic-object',role:'school-logo',binding:'school.profile.logo',bindingEnabled:false},'교표','고정','월별'],
 ['master image',{type:'image'},'이미지','고정','공통',{scope:'master'}],
 ['assigned background',{type:'image',id:'picture'},'배경','고정','월별',{page:{...page,overrides:{pageBackgroundLayers:[{scope:'page',id:'picture'}]}}}],
 ['replacement background',{type:'image',metadata:{pageBackgroundReplacement:true}},'배경','고정','월별'],
 ['background image',{type:'image',role:'cover-background'},'배경','고정','월별'],
 ['background bound picture',{type:'image-frame',role:'page-background',image:{binding:'school.profile.building'}},'배경','연결','월별'],
 ['small decoration',{type:'image',role:'background-decoration',x:2,y:2,width:10,height:12},'이미지','고정','월별'],
 ['mini calendar',{type:'mini-calendar-prev'},'이전달 미니 월력','연결','월별'],
 ['annual',{type:'year-calendar'},'연력','연결','월별'],
 ['strip',{type:'month-date-strip'},'띠력','연결','월별'],
 ['fixed strip',{type:'month-date-strip',monthSource:'fixed'},'띠력','고정 월','월별'],
 ['scheduler',{type:'memo',memoLayout:'monthly-scheduler'},'월간 스케줄러','연결','월별'],
 ['writing grid',{type:'memo',memoLayout:'month-writing-grid'},'날짜별 메모 격자','연결','월별'],
 ['plain memo',{type:'memo',memoLayout:'lines'},'자유 메모','고정','월별'],
 ['weekly',{type:'memo',memoLayout:'weekly-columns'},'주간 계획','고정','월별'],
 ['event list',{type:'event-list',displayMode:'year-by-month'},'연간 일정·메모','연결','월별'],
 ['page override',{type:'text',shadowOfMasterElementId:'master'},'텍스트','고정','월별'],
 ['shape line',{type:'shape',shapeType:'line'},'선','고정','월별'],
 ['unknown',{type:'unknown',role:'custom'},'개체','고정','월별'],
 ['single-page master',{type:'shape'},'도형','고정','개별',{page:{id:'cover',role:'cover-front',masterId:'cover-master'},scope:'master'}],
];
for(const [label,item,name,data,scope,extra] of cases)test(label,()=>{
 const before=JSON.stringify({item,project,page,extra});
 const result=info(item,extra);
 assert.deepEqual([result.name,result.data,result.scope],[name,data,scope]);
 assert.equal(JSON.stringify({item,project,page,extra}),before,'selection display must not write project or object');
});
test('empty page, synthetic calendar regions and stale selection',()=>{
 assert.equal(info(null).name,'2027.03 · 월력 앞면');
 assert.equal(info(null).data,'');
 assert.deepEqual([info(null,{calendarPart:'month-title'}).name,info(null,{calendarPart:'month-title'}).scope],['월 표시','공통']);
 assert.equal(info(null,{calendarPart:'calendar-grid'}).data,'연결');
 assert.equal(info(null,{page:{role:'cover-front'},calendarPart:'calendar-grid',pageLabel:'표지'}).name,'표지');
 assert.equal(info({type:'image'},{calendarPart:'calendar-grid'}).name,'이미지');
});
test('header updates after inspector render, clears previous selection and preserves alignment tool logic',()=>{
 const wrapper=fs.readFileSync(require.resolve('../apps/designer-studio/features/object-editing-workspace-layout-v38.js'),'utf8');
 const start=wrapper.indexOf(' function syncInspectorSelectionPresentation()');
 const end=wrapper.indexOf(' const priorRender=render;',start);
 function node(){return {dataset:{},children:[],replaceChildren(...children){this.children=children},append(child){this.children.push(child)},setAttribute(k,v){this[k]=v}}}
 const title=node(),button={disabled:false};let selected={type:'text',binding:'calendar.year',role:'year'};
 const context={window:{ACDLInspectorSelectionSummary:{describe},ACDLSharedScreenComposition:composition},sourceElement:()=>selected,$:id=>id==='inspectorPanelTitle'?title:null,document:{querySelectorAll:()=>[button],createElement:node},selectedPage:()=>page,monthTitleEditing:false,calendarEditing:false,project,selectedElementScope:'page',roleLabel:()=> '3월',renderInspector:()=>42};
 vm.createContext(context);vm.runInContext(wrapper.slice(start,end),context);
 assert.equal(context.renderInspector(),42);assert.deepEqual(title.children.map(x=>x.textContent),['연도','연결','월별']);
 selected=null;context.renderInspector();assert.deepEqual(title.children.map(x=>x.textContent),['3월']);assert.equal(button.disabled,true);
 context.calendarEditing=true;context.renderInspector();assert.deepEqual(title.children.map(x=>x.textContent),['월력 격자','연결','공통']);
});
