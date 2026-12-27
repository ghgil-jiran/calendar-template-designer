/* Native monthly-front composition recipes. Geometry is content-relative; all
 * authored objects use page percentages. No graphics or sample data are saved. */
(function(root){
 'use strict';
 const presets=Object.freeze([
  {id:'center-month',label:'기본형: 중앙 월표시형',components:['school-logo','school-name','school-slogan']},
  {id:'left-month',label:'기본형: 좌측 월표시형',components:['school-logo','school-name','school-slogan']},
  {id:'number-led',label:'숫자 중심형',components:['year','school-name']},
  {id:'calendar-memo',label:'월력 + 메모',components:['school-logo','school-name','memo']},
  {id:'calendar-memo-image',label:'월력 + 메모 + 이미지',components:['school-logo','school-name','memo','image-frame']},
  {id:'calendar-memo-minis',label:'월력 + 메모 + 미니 월력',components:['school-logo','school-name','memo','mini-calendar-prev','mini-calendar-next']},
  {id:'calendar-goals',label:'월력 + 목표 기록표',components:['school-logo','school-name','monthly-goal','habit-tracker']}
 ].map(p=>Object.freeze({...p,components:Object.freeze(p.components)})));
 const box=(x,y,width,height)=>({x,y,width,height});
 const clone=value=>structuredClone(value);
 const ink='#243640',accent='#496a78',rule='#b9c5ca';
 const commonText={fontSize:15,fontWeight:600,color:ink,background:false,padding:0,textAlign:'left',verticalAlign:'middle'};
 function apply(project,targets,id){
  const preset=presets.find(p=>p.id===id);
  if(!preset||!targets.length||targets.some(p=>p.role!=='monthly-front'))throw Error('월력 앞면 구성 양식을 확인해 주세요.');
  const all=project.book.pageInstances.filter(p=>p.role==='monthly-front');
  if(all.length!==targets.length||all.some(p=>!targets.includes(p)))throw Error('월력 앞면 전체에 적용해 주세요.');
  const shared=root.ACDLSharedScreenComposition,calendar=project.template.masters.calendar;
  if(!calendar||!shared)throw Error('공통 월력 개체가 없습니다.');
  const numeric=id==='number-led',center=id==='center-month',split=!numeric&&!center&&id!=='left-month';
  // Wide enough for six rows of actual schedules; no page-specific event data
  // or month style tokens are changed. The global Master is the editable grid.
  const grid=box(0,numeric?11:22,split?67:100,numeric?87:76);
  const title=center?box(29,3,42,15):box(0,3,split?63:55,15);
  const portrait=Number(project.productType?.pageSize?.width)<Number(project.productType?.pageSize?.height);
  if(split&&portrait){
   // Portrait products use a full-width calendar with the writing panel below.
   Object.assign(grid,box(0,20,100,52));
   Object.assign(title,box(0,3,60,14));
  }
  const design={...(calendar.design||{}),monthTitleStyle:center?'number-inline':'number-stack',monthTitleAlign:center?'center':'left',weekdayStyle:'filled-tabs',gridStyle:numeric?'number-led-english':'boxed'};
  const overrides={...(calendar.calendarOverrides||{}),monthTitleStyle:design.monthTitleStyle,monthTitleAlign:design.monthTitleAlign,weekdayStyle:design.weekdayStyle,gridStyle:design.gridStyle};
  calendar.design=design;calendar.calendarOverrides=overrides;
  calendar.calendarRegion=grid;
  if(calendar.calendarRegionsByType?.desk)calendar.calendarRegionsByType.desk=clone(grid);
  calendar.monthTitleSize=24;
  calendar.showAdjacentMonths=false;
  project.settings.showAdjacentMiniCalendars=!numeric&&id!=='calendar-memo-minis';
  const priorLayout=calendar.calendarLayout||{},priorTitle=priorLayout.monthTitle||{};
  const titleStyle={composition:'number-year-english',numberFormat:'plain',englishFormat:'short',arrangement:'row',align:center?'center':'left',verticalAlign:'baseline',gap:9,numberSize:48,yearSize:19,englishSize:16,fontWeight:700,yearColor:ink,englishColor:accent};
  calendar.calendarLayout={...priorLayout,
   fixedGeometry:{schemaVersion:'monthly-grid-geometry.v1',titlePercent:0,weekdayTrackMm:7,weekdayGapMm:.7,measurementSpace:'trim-page'},
   monthTitle:{schemaVersion:'monthly-title-object.v1',id:priorTitle.id||'master.monthly.title',frame:title,style:titleStyle},
   gridAppearance:{schemaVersion:'calendar-grid-appearance.v1',weekday:{mode:'transparent'},date:{mode:'transparent'},mini:{mode:'transparent'},weekdaySize:split?13:14,dateSize:split?17:22,datePadding:2,weekdayColor:ink,dateColor:ink,lineColor:rule,lineWidth:numeric?0:.65,frameMode:'internal',weekdayRuleColor:accent,weekdayRuleWidth:numeric?0:1.1,weekdayRadius:0,
    ...(numeric?{watermarkSize:42,watermarkColor:'#8aa0a8',watermarkOpacity:19,dateFitPercent:63}:{}),
   }};
  for(const page of targets){
   const old=project.book.elementsByPage[page.id]||[],master=project.template.masterElements?.[page.masterId]||[];
   const visible=shared.visibleElements(page,master,old);
   const isBg=(e,scope)=>shared.originalBackground(e,page,scope)||shared.replacementBackground(e);
   const oldPhoto=visible.find(e=>e.type==='image-frame'&&!isBg(e,e._scope)&&e.image?.src&&!e.image?.sampleFallback&&!String(e.image.src).startsWith('assets/sample-three/'));
   const elements=old.filter(e=>isBg(e,'page'));
   const content=shared.contentFrame(project,page);
   const frame=(...b)=>shared.pageFrame(box(...b),content);
   const add=(key,type,role,b,fields={})=>{const item={id:page.id+'.front.'+key,monthlyObjectKey:'month-front:'+key,type,role,zIndex:3,...frame(...b),...fields};elements.push(item);return item};
   const text=(key,role,b,value,style={},binding=null)=>add(key,'text',role,b,{content:value,...(binding?{binding,bindingEnabled:true}:{}),style:{...commonText,...style}});
   const memo=(key,b,lines)=>add(key,'memo','memo',b,{memoLayout:'lines',hideTitle:true,lineCount:lines,title:'',style:{background:false,color:ink,lineColor:rule,lineWidth:0.65,lineStyle:'solid'}});
   function identity(x,y,w){
    const previous=visible.find(e=>e.role==='school-logo'&&e.type==='semantic-object');
    const logo=add('logo','semantic-object','school-logo',[x,y,8,10],{binding:'school.profile.logo',bindingEnabled:true,layoutPreset:'image-only',showTitle:false,showCaption:false,imageFit:'contain',cropAllowed:false,fallbackToSample:false,sampleContent:{image:''},style:{background:false}});
    if(previous?.bindingEnabled===false&&previous.sampleContent?.image){logo.sampleContent=clone(previous.sampleContent);logo.bindingEnabled=false}
    text('school','school-name',[x+9,y+.5,w-9,8],project.book.school?.name||'',{fontSize:14,fontWeight:700},'school.name');
   }
   function noteTitle(key,b,label){text(key,'memo-heading',b,label,{fontSize:15,fontWeight:750,color:accent});}
   if(numeric){
    text('year','year',[0,1,35,8],String(page.calendarYear),{fontSize:18,fontWeight:700},'calendar.year');
    text('school','school-name',[54,1,46,8],project.book.school?.name||'',{textAlign:'right',fontSize:14},'school.name');
   }else{
    identity(center?73:split?70:66,5,center?27:split?30:34);
    if(center)text('slogan','school-slogan',[0,4,27,13],project.book.school?.slogan||'',{fontSize:12,fontWeight:500},'school.slogan');
    if(id==='left-month')text('slogan','school-slogan',[66,15,34,5],project.book.school?.slogan||'',{fontSize:11,fontWeight:500,textAlign:'right'},'school.slogan');
   }
   if(split){
    const x=portrait?0:71,y=portrait?75:22,w=portrait?100:29,h=portrait?23:76;
    if(id==='calendar-memo'){
     noteTitle('memo-title',[x,y,w,6],'MEMO');
     memo('memo',[x,y+8,w,h-8],portrait?4:11);
    }else if(id==='calendar-memo-image'){
     const memoW=portrait?58:w,memoH=portrait?h-7:33;
     noteTitle('memo-title',[x,y,memoW,6],'MEMO');
     memo('memo',[x,y+7,memoW,memoH],portrait?3:5);
     const image=add('photo','image-frame','monthly-extra-image',portrait?[62,y,38,h]:[x,y+44,w,h-44],{frameType:'rect',replaceable:true,emptyBehavior:'placeholder',image:{src:'',fit:'cover',scale:1,offsetX:0,offsetY:0},style:{background:'#eef2f3',stroke:rule,strokeWidth:0.6}});
     if(oldPhoto){image.image={...image.image,...clone(oldPhoto.image),sampleFallback:false};if(oldPhoto.printSource)image.printSource=clone(oldPhoto.printSource)}
    }else if(id==='calendar-memo-minis'){
     const mw=portrait?57:w,mh=portrait?h-7:33;
     noteTitle('memo-title',[x,y,mw,6],'MEMO');memo('memo',[x,y+7,mw,mh],portrait?3:5);
     for(const [key,offset,b] of [['previous',-1,portrait?[60,y,19,h]:[x,y+43,w,15]],['next',1,portrait?[81,y,19,h]:[x,y+61,w,15]]]){
      const type=offset<0?'mini-calendar-prev':'mini-calendar-next';
      add(key,type,type,b,{showWeekdayHeader:true,monthLabelStyle:'number-en',style:{background:false,primary:accent,titleSize:12,titleAlign:'left',dateColor:ink,weekdayColor:'#596b72',gridLine:false}});
     }
    }else{
     const gw=portrait?28:w;
     noteTitle('goal-title',[x,y,gw,6],'이번 달 목표');memo('goal',[x,y+7,gw,portrait?16:13],portrait?3:3);
     const tx=portrait?32:x,ty=portrait?y:y+23,tw=portrait?68:w,th=portrait?h:h-23;
     noteTitle('tracker-title',[tx,ty,tw,5],'습관 기록표');
     add('tracker','memo','habit-tracker',[tx,ty+6,tw,th-6],{memoLayout:'habit-tracker',hideTitle:true,habitRows:[{label:'학습',mode:'check'},{label:'독서',mode:'check'},{label:'운동',mode:'check'}],style:{habitTrackerLayout:portrait?'compact-row':'compact-column',color:ink,lineColor:rule,titleColor:accent}});
    }
   }
   // The preset owns the foreground; retain existing master objects unmodified
   // for other surfaces and keep all original/replacement background assets.
   page.overrides||={};delete page.overrides.calendarRegion;delete page.overrides.monthTitleRegion;delete page.overrides.monthTitle;delete page.overrides.themeWeekdayFill;
   delete page.aiDesignLayout;delete page.schedulerLayout;delete page.schedulerMatch;
   page.monthFrontComposition={schemaVersion:'monthly-front-composition.v1',id,replaceMasterContent:true};
   project.book.elementsByPage[page.id]=elements;
  }
  return preset;
 }
 root.ACDLMonthlyFrontComposition=Object.freeze({presets,apply});
})(typeof window!=='undefined'?window:globalThis);
