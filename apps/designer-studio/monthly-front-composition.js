/* Native monthly-front composition recipes. Explicitly applied layouts use a
 * trim-relative safe frame; other saved templates are not migrated. */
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
  const size=project.productType?.pageSize||{},width=Number(size.width),height=Number(size.height);
  if(!(width>0&&height>0))throw Error('달력 제작 규격을 확인하세요.');
  const portrait=width<height;
  // Independent of imported/full-bleed artwork bounds. A 16mm top reserve
  // clears the standard desk binding guide; 10–13mm side margins and 8–10mm
  // bottom margin are design defaults, not changes to the print specification.
  const side=Math.max(8,Math.min(13,width*.045)),top=Math.max(16,height*.09),bottom=Math.max(8,height*.048);
  const safe=box(side/width*100,top/height*100,(width-side*2)/width*100,(height-top-bottom)/height*100);
  const contentMm=height-top-bottom;
  const headerMm=numeric?12:height<160?17:20;
  const header=headerMm/contentMm*100,gap=3/contentMm*100,gridY=header+gap;
  const gridW=split&&!portrait?(id==='calendar-goals'?64:70):100;
  const grid=box(0,gridY,gridW,split&&portrait?60-gridY:100-gridY);
  const title=center?box(33,0,34,header):box(0,0,split?47:50,header);
  const splitX=portrait?0:gridW+3,splitY=portrait?63:gridY,splitW=100-splitX,splitH=100-splitY;
  const headerScale=Math.min(1,width/260,height/165);
  const design={...(calendar.design||{}),monthTitleStyle:center?'number-inline':'number-stack',monthTitleAlign:center?'center':'left',weekdayStyle:'filled-tabs',gridStyle:numeric?'number-led-english':'boxed'};
  const overrides={...(calendar.calendarOverrides||{}),monthTitleStyle:design.monthTitleStyle,monthTitleAlign:design.monthTitleAlign,weekdayStyle:design.weekdayStyle,gridStyle:design.gridStyle};
  calendar.design=design;calendar.calendarOverrides=overrides;
  calendar.calendarRegion=grid;
  if(calendar.calendarRegionsByType?.desk)calendar.calendarRegionsByType.desk=clone(grid);
  calendar.monthTitleSize=24;
  calendar.showAdjacentMonths=false;
  project.settings.showAdjacentMiniCalendars=!numeric&&id!=='calendar-memo-minis';
  const priorLayout=calendar.calendarLayout||{},priorTitle=priorLayout.monthTitle||{};
  const titleStyle={composition:'number-year-english',numberFormat:'plain',englishFormat:'short',arrangement:'row',align:center?'center':'left',verticalAlign:'baseline',gap:9,numberSize:Math.round(44*headerScale),yearSize:Math.round(18*headerScale),englishSize:Math.round(15*headerScale),fontWeight:700,yearColor:ink,englishColor:accent};
  calendar.calendarLayout={...priorLayout,
   fixedGeometry:{schemaVersion:'monthly-grid-geometry.v1',titlePercent:0,weekdayTrackMm:6,weekdayGapMm:.4,measurementSpace:'trim-page'},
   monthTitle:{schemaVersion:'monthly-title-object.v1',id:priorTitle.id||'master.monthly.title',frame:title,style:titleStyle},
   gridAppearance:{schemaVersion:'calendar-grid-appearance.v1',weekday:{mode:'transparent'},date:{mode:'transparent'},mini:{mode:'transparent'},weekdaySize:split?13:14,...(numeric?{}:{dateSize:split?18:22}),datePadding:2,weekdayColor:ink,dateColor:ink,lineColor:rule,lineWidth:numeric?0:.65,frameMode:'internal',weekdayRuleColor:accent,weekdayRuleWidth:numeric?0:1.1,weekdayRadius:0,
    ...(numeric?{watermarkSize:46,watermarkColor:'#8aa0a8',watermarkOpacity:13,dateFitPercent:85,numberLedScheduleAware:true}:{}),
   }};
  for(const page of targets){
   const old=project.book.elementsByPage[page.id]||[],master=project.template.masterElements?.[page.masterId]||[];
   const visible=shared.visibleElements(page,master,old);
   const isBg=(e,scope)=>shared.originalBackground(e,page,scope)||shared.replacementBackground(e);
   const oldPhoto=visible.find(e=>e.type==='image-frame'&&!isBg(e,e._scope)&&e.image?.src&&!e.image?.sampleFallback&&!String(e.image.src).startsWith('assets/sample-three/'));
   const elements=old.filter(e=>isBg(e,'page'));
   // Persist the safe frame on the explicitly applied front surface only.
   // Master geometry stays relative to this common frame; other roles and
   // page-space background objects retain their original geometry.
   page.screenComposition={...page.screenComposition,schemaVersion:'screen-composition.v1',contentFramePct:clone(safe)};
   const content=shared.contentFrame(project,page);
   const frame=(...b)=>shared.pageFrame(box(...b),content);
   const add=(key,type,role,b,fields={})=>{const item={id:page.id+'.front.'+key,monthlyObjectKey:'month-front:'+key,type,role,zIndex:3,...frame(...b),...fields};elements.push(item);return item};
   const text=(key,role,b,value,style={},binding=null)=>add(key,'text',role,b,{content:value,...(binding?{binding,bindingEnabled:true}:{}),style:{...commonText,...style}});
   const memo=(key,b,lines)=>add(key,'memo','memo',b,{memoLayout:'lines',hideTitle:true,lineCount:lines,title:'',style:{background:false,color:ink,lineColor:rule,lineWidth:0.65,lineStyle:'solid'}});
   function identity(x,y,w,h){
    const previous=visible.find(e=>e.role==='school-logo'&&e.type==='semantic-object');
    const logoW=Math.min(8,w*.23),logoH=Math.min(h,14/contentMm*100);
    const logo=add('logo','semantic-object','school-logo',[x,y+(h-logoH)/2,logoW,logoH],{binding:'school.profile.logo',bindingEnabled:true,layoutPreset:'image-only',showTitle:false,showCaption:false,imageFit:'contain',cropAllowed:false,fallbackToSample:false,sampleContent:{image:''},style:{background:false}});
    if(previous?.bindingEnabled===false&&previous.sampleContent?.image){logo.sampleContent=clone(previous.sampleContent);logo.bindingEnabled=false}
    text('school','school-name',[x+logoW+1,y,w-logoW-1,h],project.book.school?.name||'',{fontSize:Math.round(13*headerScale),fontWeight:700},'school.name');
   }
   function noteTitle(key,b,label){text(key,'memo-heading',b,label,{fontSize:14,fontWeight:700,color:accent});}
   if(numeric){
    text('year','year',[0,0,35,header],String(page.calendarYear),{fontSize:18,fontWeight:700},'calendar.year');
    text('school','school-name',[48,0,52,header],project.book.school?.name||'',{textAlign:'right',fontSize:Math.round(14*headerScale)},'school.name');
   }else{
    const identityX=center?69:split?55:57;
    const identityH=id==='left-month'?header*.65:header;
    identity(identityX,0,100-identityX,identityH);
    const oldSlogan=visible.find(e=>e.role==='school-slogan'&&e.type==='text');
    function slogan(b,align){
     const value=oldSlogan?.bindingEnabled===false||(!oldSlogan?.binding&&oldSlogan?.content)?oldSlogan.content:project.book.school?.slogan||'';
     const bound=oldSlogan&&(!oldSlogan.binding||oldSlogan.bindingEnabled===false)?null:'school.slogan';
     text('slogan','school-slogan',b,value,{fontSize:Math.round(11*headerScale),fontWeight:500,textAlign:align},bound);
    }
    if(center)slogan([0,0,31,header],'left');
    if(id==='left-month')slogan([57,identityH,43,header-identityH],'right');
   }
   if(split){
    const x=splitX,y=splitY,w=splitW,h=splitH;
    const heading=5/contentMm*100,spacing=2/contentMm*100;
    if(id==='calendar-memo'){
     noteTitle('memo-title',[x,y,w,heading],'MEMO');
     memo('memo',[x,y+heading+spacing,w,h-heading-spacing],portrait?7:10);
    }else if(id==='calendar-memo-image'){
     const memoW=portrait?58:w,memoH=portrait?h-heading-spacing:h*.43-heading-spacing;
     noteTitle('memo-title',[x,y,memoW,heading],'MEMO');
     memo('memo',[x,y+heading+spacing,memoW,memoH],portrait?6:5);
     const image=add('photo','image-frame','monthly-extra-image',portrait?[62,y,38,h]:[x,y+h*.48,w,h*.52],{frameType:'rect',replaceable:true,emptyBehavior:'placeholder',image:{src:'',fit:'cover',scale:1,offsetX:0,offsetY:0},style:{background:'#eef2f3',stroke:rule,strokeWidth:0.6}});
     if(oldPhoto){image.image={...image.image,...clone(oldPhoto.image),sampleFallback:false};if(oldPhoto.printSource)image.printSource=clone(oldPhoto.printSource)}
    }else if(id==='calendar-memo-minis'){
     const mw=portrait?44:w,mh=portrait?h-heading-spacing:h*.29-heading-spacing;
     noteTitle('memo-title',[x,y,mw,heading],'MEMO');memo('memo',[x,y+heading+spacing,mw,mh],portrait?6:4);
     for(const [key,offset,b] of [['previous',-1,portrait?[47,y,25,h]:[x,y+h*.33,w,h*.32]],['next',1,portrait?[75,y,25,h]:[x,y+h*.68,w,h*.32]]]){
      const type=offset<0?'mini-calendar-prev':'mini-calendar-next';
      add(key,type,type,b,{showWeekdayHeader:true,monthLabelStyle:'number-en',style:{background:false,primary:accent,titleSize:11,titleAlign:'left',dateColor:ink,weekdayColor:'#596b72',gridLine:false}});
     }
    }else{
     const gw=portrait?28:w,goalH=portrait?h-heading-spacing:h*.18;
     noteTitle('goal-title',[x,y,gw,heading],'이번 달 목표');memo('goal',[x,y+heading+spacing,gw,goalH],portrait?6:3);
     const tx=portrait?32:x,ty=portrait?y:y+heading+spacing+goalH+spacing,tw=portrait?68:w,th=y+h-ty;
     noteTitle('tracker-title',[tx,ty,tw,heading],'습관 기록표');
     add('tracker','memo','habit-tracker',[tx,ty+heading+spacing,tw,th-heading-spacing],{memoLayout:'habit-tracker',hideTitle:true,habitRows:[{label:'학습',mode:'check'},{label:'독서',mode:'check'},{label:'운동',mode:'check'}],style:{habitTrackerLayout:portrait?'compact-row-v2':'compact-column-v2',color:ink,lineColor:rule,titleColor:accent}});
    }
   }
   // The preset owns the foreground; retain existing master objects unmodified
   // for other surfaces and keep all original/replacement background assets.
   page.overrides||={};delete page.overrides.calendarRegion;delete page.overrides.monthTitleRegion;delete page.overrides.monthTitle;delete page.overrides.themeWeekdayFill;
   delete page.aiDesignLayout;delete page.schedulerLayout;delete page.schedulerMatch;
   page.monthFrontComposition={schemaVersion:'monthly-front-composition.v1',id,replaceMasterContent:true,layoutRevision:2};
   project.book.elementsByPage[page.id]=elements;
  }
  return preset;
 }
 root.ACDLMonthlyFrontComposition=Object.freeze({presets,apply});
})(typeof window!=='undefined'?window:globalThis);
