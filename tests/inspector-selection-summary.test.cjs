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
cases.push(
 ['generic bound year',{type:'text',binding:'calendar.year'},'연도','연결','월별'],
 ['generic bound month',{type:'text',binding:'calendar.month'},'월 표시','연결','월별'],
 ['generic bound address',{type:'text',binding:'school.address'},'학교 주소','연결','월별'],
 ['generic bound contacts',{type:'text',binding:'school.contacts'},'학교 연락처','연결','월별'],
 ['academic phone',{type:'text',binding:'school.contacts.academic.phone'},'교무실 연락처','연결','개별',{page:{role:'poster-annual',id:'wall'}}],
 ['admin phone',{type:'text',binding:'school.contacts.admin.phone'},'행정실 연락처','연결','월별'],
 ['tree name',{type:'text',role:'school-tree',binding:'school.profile.tree.name'},'교목명','연결','월별'],
 ['flower name',{type:'text',binding:'school.profile.flower.name'},'교화명','연결','개별',{page:{role:'poster-annual',id:'wall'}}],
 ['disabled tree name',{type:'text',binding:'school.profile.tree.name',bindingEnabled:false},'텍스트','고정','월별'],
 ['unrecognized school field',{type:'text',binding:'school.profile.unknown.name'},'텍스트','연결','월별'],
 ['generic bound website',{type:'text',binding:'school.website'},'학교 홈페이지','연결','월별'],
 ['active binding overrides stale text role',{type:'text',role:'school-name',binding:'school.englishName'},'영문 학교명','연결','월별'],
 ['disabled binding preserves role',{type:'text',role:'school-name',binding:'school.englishName',bindingEnabled:false},'학교명','고정','월별'],
 ['generic frame bound school asset',{type:'image-frame',image:{binding:'school.profile.logo'}},'교표','연결','월별'],
 ['generic frame fixed',{type:'image-frame',image:{binding:'school.profile.logo',bindingEnabled:false}},'사진 프레임','고정','월별'],
 ['plan month year binding',{type:'text',format:'plan-month',binding:'calendar.year'},'월 표시','연결','월별'],
 ['wall annual grid',{type:'year-calendar',academicPoster:true,monthCount:6},'연력','연결','개별',{page:{role:'poster-annual',id:'wall'}}],
 ['wall events',{type:'event-list',displayMode:'all'},'학사일정','연결','개별',{page:{role:'poster-annual',id:'wall'}}],
 ['normal memo on poster',{type:'memo',memoLayout:'lines'},'자유 메모','고정','개별',{page:{role:'poster-annual',id:'wall'}}],
 ['annual scheduler',{type:'memo',memoLayout:'yearly-grid',style:{structuredPlanner:true}},'연간 계획표','연결','개별',{page:{role:'cover-back',id:'annual'}}],
 ['daily scheduler',{type:'memo',memoLayout:'daily-plan'},'자기주도계획표','연결','월별'],
 ['habit tracker',{type:'memo',memoLayout:'habit-tracker'},'일일 기록표','연결','월별']
);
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

test('background candidate and assigned layer follow page settings without mutating anything',()=>{
 const full={id:'full',type:'image',x:0,y:0,width:100,height:100};
 const logo={id:'logo',type:'image-frame',role:'school-logo',x:50,y:50,width:5,height:5,image:{binding:'school.profile.logo'}};
 const semantic={id:'building',type:'semantic-object',role:'school-building',x:0,y:0,width:100,height:100,binding:'school.profile.building'};
 const p={...page},pr={book:{pageInstances:[p],elementsByPage:{[p.id]:[full,logo,semantic]}},template:{masterElements:{}}};
 const result=e=>info(e,{project:pr,page:p});
 const before=JSON.stringify(pr);
 assert.equal(result(full).name,'배경 후보');
 assert.equal(result(logo).name,'교표');
 assert.equal(result(semantic).name,'배경 후보');
 assert.equal(result(semantic).data,'연결');
 assert.match(result(semantic).detail,/기존 역할: 학교 전경/);
 assert.equal(JSON.stringify(pr),before);
 p.overrides={pageBackgroundLayers:[{scope:'page',id:'full'}]};
 assert.equal(result(full).name,'배경');
 assert.equal(result(logo).name,'교표');
});
test('background candidate uses actual selected scope and respects active mode',()=>{
 const p={...page},master={id:'same',type:'shape',x:0,y:0,width:100,height:100};
 const local={id:'same',type:'image',x:10,y:10,width:30,height:30};
 const pr={book:{pageInstances:[p],elementsByPage:{[p.id]:[local]}},template:{masterElements:{[p.masterId]:[master]}}};
 assert.equal(info(master,{project:pr,page:p,scope:'master'}).name,'배경 후보');
 assert.equal(info(local,{project:pr,page:p}).name,'이미지');
});
