"use strict";
let monthTitleEditing=false;
function selectMonthlyPart(part){
 const title=part==="title";
 if(title?monthTitleEditing:calendarEditing)return false;
 if(!confirmDiscardInspectorChanges())return false;
 monthTitleEditing=title;calendarEditing=!title;selectedElementId=null;selectedElementScope=null;selectedDate=null;inspectorActiveTab="layout";render();return true;
}
function monthTitleScreenContext(){const size=project.productType?.pageSize;return {referenceWidthPx:Number(size?.width)>=Number(size?.height)?850:720,baseSize:Number(project.template.masters.calendar.monthTitleSize)||22,fontFamily:project.template.resources?.fontTheme?.title||"Arial"}}
function monthTitleRegion(){return project.template.masters.calendar.calendarLayout?.monthTitle?.frame}
function calendarEditRegion(){return monthTitleEditing?monthTitleRegion():calendarRegion()}


function calendarRegion(){
 const calendar=project.template.masters.calendar;
 const page=selectedPage();
 if(page?.role==="monthly-front"&&page.overrides?.calendarRegion)return page.overrides.calendarRegion;
 calendar.calendarRegionsByType ||= {};
 const type=project.productType?.category||project.settings?.type||"desk";
 if(type==="postcard"){
  calendar.calendarRegionsByType.postcard ||= {x:6,y:60,width:88,height:35};
  return calendar.calendarRegionsByType.postcard;
 }
 calendar.calendarRegion||={x:5,y:16,width:90,height:79};
 return calendar.calendarRegion
}
function startCalendarPointer(e){
 e.preventDefault();
 const r=calendarEditRegion(),node=e.currentTarget;
 snapshot();
 node.setPointerCapture(e.pointerId);
 calendarDrag={
  startX:e.clientX,
  startY:e.clientY,
  handle:e.target.dataset.calendarHandle||"move",
  original:{...r},
  pageRect:el("page").getBoundingClientRect(),
  node,
  changed:false
 };
 node.addEventListener("pointermove",moveCalendarPointer);
 node.addEventListener("pointerup",endCalendarPointer,{once:true});
 node.addEventListener("pointercancel",endCalendarPointer,{once:true})
}
function moveCalendarPointer(e){
 if(!calendarDrag)return;
 const r=calendarEditRegion(),o=calendarDrag.original;
 const dx=(e.clientX-calendarDrag.startX)/calendarDrag.pageRect.width*100;
 const dy=(e.clientY-calendarDrag.startY)/calendarDrag.pageRect.height*100;
 if(Math.abs(dx)>.05||Math.abs(dy)>.05)calendarDrag.changed=true;
 if(calendarDrag.handle==="move"){r.x=o.x+dx;r.y=o.y+dy}
 if(["e","se","ne"].includes(calendarDrag.handle))r.width=o.width+dx;
 if(["s","se","sw"].includes(calendarDrag.handle))r.height=o.height+dy;
 if(["w","nw","sw"].includes(calendarDrag.handle)){r.x=o.x+dx;r.width=o.width-dx}
 if(["n","nw","ne"].includes(calendarDrag.handle)){r.y=o.y+dy;r.height=o.height-dy}
 const minW=monthTitleEditing?5:25,minH=monthTitleEditing?2:25;
 if(r.width<minW){
  if(["w","nw","sw"].includes(calendarDrag.handle))r.x-=minW-r.width;
  r.width=minW
 }
 if(r.height<minH){
  if(["n","nw","ne"].includes(calendarDrag.handle))r.y-=minH-r.height;
  r.height=minH
 }
 r.width=Math.min(100,r.width);r.height=Math.min(100,r.height);
 r.x=Math.max(0,Math.min(r.x,100-r.width));
 r.y=Math.max(0,Math.min(r.y,100-r.height));
 const node=calendarDrag.node;
 node.style.left=r.x+"%";
 node.style.top=r.y+"%";
 node.style.width=r.width+"%";
 node.style.height=r.height+"%"
}
function endCalendarPointer(e){
 if(!calendarDrag)return;
 const node=calendarDrag.node;
 try{node.releasePointerCapture(e.pointerId)}catch{}
 node.removeEventListener("pointermove",moveCalendarPointer);
 node.removeEventListener("pointercancel",endCalendarPointer);
 const changed=calendarDrag.changed;
 calendarDrag=null;
 if(!changed)history.pop();
 markDirty();
 inspectorNotice={type:"success",message:changed?"월력 Master의 위치와 크기를 반영했습니다.":"월력 Master를 선택했습니다."};
 render()
}

function applyCalendarRegionPreset(preset){
 if(monthTitleEditing)return;
 change(()=>{
  const r=calendarRegion();
  if(preset==="full"){Object.assign(r,{x:3,y:12,width:94,height:84})}
  if(preset==="standard"){Object.assign(r,{x:5,y:16,width:90,height:79})}
  if(preset==="compact"){Object.assign(r,{x:12,y:22,width:76,height:68})}
  if(preset==="center"){r.x=(100-r.width)/2;r.y=(100-r.height)/2}
 });
 calendarEditing=true;render()
}

function addBackWidget(type){
 if(type==="monthly-quote"&&selectedPage()?.role!=="monthly-back"){showEditorToast("월력용 명언 문구는 월력 뒷면에서 추가할 수 있습니다.");return}
 const plannerPresets={
  "planner-daily":{memoLayout:"daily-plan",role:"daily-planner",title:"일일 자기주도 계획",dateBased:true,x:35,y:7,width:60,height:86},
  "planner-goal":{memoLayout:"goal",role:"monthly-goal",title:"MONTHLY GOAL",x:4,y:11,width:36,height:42},
  "planner-weekly":{memoLayout:"weekly",role:"weekly-planner",title:"WEEKLY PLANNER",weekCount:5,showMemo:true,x:42,y:11,width:54,height:84},
  "planner-checklist":{memoLayout:"checklist",role:"monthly-todo",title:"TO DO LIST",itemCount:9,x:4,y:55,width:36,height:40}
 },plannerPreset=plannerPresets[type],elementType=plannerPreset||["annual-plan","monthly-scheduler"].includes(type)?"memo":type==="annual-schedule"?"event-list":type;
 if((plannerPreset||type==="monthly-scheduler")&&selectedPage()?.role!=="monthly-back"){showEditorToast("플래너 개체는 월력 뒷면 Master에서 추가할 수 있습니다.");return}
 const scope=selectedPage()?.role==="monthly-back"?"page":el("elementScope").value,arr=scope==="master"?masterElements():pageElements(),defaults=plannerPreset||{
  "mini-calendar":{x:8,y:12,width:35,height:40},
  "mini-calendar-prev":{x:8,y:12,width:24,height:26},
  "mini-calendar-next":{x:68,y:12,width:24,height:26},
  "year-calendar":{x:5,y:8,width:90,height:84},
  "memo":{x:47,y:12,width:45,height:72},
  "annual-plan":{x:5,y:12,width:90,height:80,memoLayout:"yearly-grid",role:"annual-scheduler",title:"연간 계획표",yearlyLayoutType:"yearly-month-cards",yearlyColumns:4,linesPerMonth:5,style:{structuredPlanner:true,fontSize:14}},
  "monthly-scheduler":{x:5,y:12,width:90,height:80,memoLayout:"monthly-scheduler",role:"monthly-scheduler",title:"월간 스케줄러",hideTitle:true,dateBased:true,style:{schedulerPreset:"date-grid",plannerLines:3,fontSize:12}},
  "monthly-schedule":{x:8,y:56,width:35,height:28},
  "event-list":{x:68,y:12,width:27,height:76},
  "annual-schedule":{x:5,y:8,width:90,height:84,role:"annual-scheduler",binding:"calendar.events",title:"연간 일정표",displayMode:"year-by-month",scheduleLayoutType:"schedule-lined-grid",startMonth:project.settings.startMonth||1,monthCount:12,columns:4,style:{scheduleRowsPerMonth:5,fontSize:10}},
  "month-date-strip":{x:5,y:82,width:90,height:10},
  "monthly-quote":{x:7,y:18,width:38,height:32}
 }[type];
 if(!defaults)return;
 const elem={id:`element.${type}.${Date.now()}`,type:elementType,...defaults,zIndex:maxZ(scope)+1};
 if(type==="memo")Object.assign(elem,{memoLayout:"lines",title:"메모",lineCount:8});
 if(plannerPreset)Object.assign(elem,{required:true,permissions:{move:false,resize:false,rotate:false,color:false,replaceImage:false,delete:false,duplicate:false,layer:false,content:false}});
 if(type==="year-calendar")Object.assign(elem,{columns:4,startMonth:1,monthCount:12,rowsMode:"inherit",showWeekdayHeader:true});
 if(type==="monthly-schedule")Object.assign(elem,{title:"이달의 일정",maxItems:10});
 if(type==="event-list")Object.assign(elem,{title:"전체 학사일정",startMonth:project.settings.startMonth||1,monthCount:12,displayMode:"limit",maxItems:24,showEndDate:false,columns:1,fontSize:8,minFontSize:6,autoShrink:true});
 if(type==="month-date-strip")Object.assign(elem,{monthSource:"page",year:project.settings.year,month:project.settings.startMonth||1,showWeekday:true,showDate:true,equalCells:true,style:{weekdayColor:"#6b7280",dateColor:"#17202e",sundayColor:"#d04444",saturdayColor:"#3569b8",background:true}});
 if(type==="monthly-quote")Object.assign(elem,{title:"이 달의 명언",style:{titleSize:13,quoteKoSize:18,quoteEnSize:10,sourceSize:9,textAlign:"center",color:"#17202e",accentColor:"#315e9e",secondaryColor:"#667085",itemGap:7}});
 if(selectedPage()?.role==="monthly-back"&&scope==="page")elem.monthlyObjectKey="added:"+elem.id;
 snapshot();arr.push(elem);selectedElementId=elem.id;selectedElementScope=scope;render()
}

function currentMonthEvents(p=selectedPage()){
 if(!p.calendarYear||!p.calendarMonth)return[];
 const prefix=`${p.calendarYear}-${String(p.calendarMonth).padStart(2,"0")}`;
 return project.book.events.filter(ev=>!window.ACDLSharedMiniCalendar.isPromotedHolidayEvent(project,ev)).filter(ev=>(ev.startDate||"").startsWith(prefix)||(ev.endDate||"").startsWith(prefix)).sort((a,b)=>a.startDate.localeCompare(b.startDate))
}
const MONTHLY_QUOTE_SEED=[
 {quoteKo:"작은 배움이 쌓여 큰 성장을 만듭니다.",quoteEn:"Small lessons add up to meaningful growth."},
 {quoteKo:"서로의 다름을 이해할 때 함께 더 멀리 갈 수 있습니다.",quoteEn:"Understanding our differences helps us go farther together."},
 {quoteKo:"실수는 멈춤의 이유가 아니라 다시 배우는 기회입니다.",quoteEn:"A mistake is a chance to learn again, not a reason to stop."},
 {quoteKo:"오늘의 성실함은 내일의 자신감을 만듭니다.",quoteEn:"Today's steady effort becomes tomorrow's confidence."},
 {quoteKo:"좋은 질문 하나가 새로운 길을 열어 줍니다.",quoteEn:"One thoughtful question can open a new path."},
 {quoteKo:"친절한 말 한마디는 교실을 더 따뜻하게 만듭니다.",quoteEn:"One kind word can make the classroom warmer."},
 {quoteKo:"쉬어 가는 시간도 앞으로 나아가는 과정입니다.",quoteEn:"Taking time to rest is also part of moving forward."},
 {quoteKo:"할 수 있다는 믿음은 도전을 시작하게 합니다.",quoteEn:"Believing you can is where every challenge begins."},
 {quoteKo:"함께 나눈 지식은 더 큰 지혜가 됩니다.",quoteEn:"Knowledge shared together grows into greater wisdom."},
 {quoteKo:"꾸준함은 재능이 빛날 시간을 만들어 줍니다.",quoteEn:"Consistency gives talent the time it needs to shine."},
 {quoteKo:"경청은 서로를 이해하는 가장 좋은 시작입니다.",quoteEn:"Listening is the best beginning of understanding."},
 {quoteKo:"한 해의 끝은 새로운 꿈을 준비하는 출발점입니다.",quoteEn:"The end of a year is a starting point for new dreams."}
];
function monthlyQuoteKey(p=selectedPage()){return p?.calendarYear&&p?.calendarMonth?`${p.calendarYear}-${String(p.calendarMonth).padStart(2,"0")}`:null}
function ensureMonthlyQuotes(){
 project.book.monthlyQuotes ||= {};
 const pages=(project.book.pageInstances||[]).filter(p=>p.role==="monthly-back"&&monthlyQuoteKey(p));
 pages.forEach((p,index)=>{const key=monthlyQuoteKey(p);if(project.book.monthlyQuotes[key])return;const seed=MONTHLY_QUOTE_SEED[index%MONTHLY_QUOTE_SEED.length];project.book.monthlyQuotes[key]={title:"이 달의 명언",...seed,source:"우리학교인쇄 교육 문구",sourceStatus:"original",translationType:"editorial"}})
}
function monthlyQuoteForPage(p=selectedPage()){ensureMonthlyQuotes();const key=monthlyQuoteKey(p);return key?project.book.monthlyQuotes[key]:{title:"이 달의 명언",quoteKo:"월력 뒷면에서 월별 명언을 편집하세요.",quoteEn:"Edit the monthly quote on a monthly back page.",source:""}}
function renderWidgetContent(view,p){
 if(["mini-calendar","mini-calendar-prev","mini-calendar-next"].includes(view.type)){
  const model=window.ACDLSharedMiniCalendar.resolveMiniCalendar({...view,weekStart:project.settings.weekStart,calendarRows:project.settings.calendarRows,calendarRowsMode:project.settings.calendarRowsMode,sampleFamily:project.template?.metadata?.sampleFamily},p,{year:project.settings.year,startMonth:project.settings.startMonth||1});
  return window.ACDLSharedMiniCalendar.renderMiniCalendarMarkup(model,{style:view.style,monthLabelStyle:view.monthLabelStyle,sampleFamily:project.template?.metadata?.sampleFamily,project,includeHolidays:project.productType.category==="desk"||project.settings.calendarData?.includeHolidays!==false,holidayDates:window.ACDLSharedMemo.projectHolidayDates(project,{respectVisibility:project.productType.category!=="desk"})});
 }
 if(view.type==="year-calendar"){
  const annual=window.ACDLSharedMiniCalendar.resolveAnnualCalendar({...view,...(view.academicPoster?{startMonth:project.settings.startMonth}:{}),weekStart:project.settings.weekStart},p,{year:project.settings.year,startMonth:project.settings.startMonth||1,calendarRows:project.settings.calendarRows,calendarRowsMode:project.settings.calendarRowsMode,sampleFamily:project.template?.metadata?.sampleFamily,weekStart:project.settings.weekStart});
  return window.ACDLSharedMiniCalendar.renderAnnualCalendarMarkup(annual,{...view,weekStart:project.settings.weekStart,holidayDates:window.ACDLSharedMiniCalendar.projectHolidayDates(project)},{project});
 }
 if(view.type==="month-date-strip"){
  const strip=window.ACDLPageCompositionRuntime.resolveMonthDateStrip(view,p,{project,year:project.settings.year,startMonth:project.settings.startMonth||1,holidayDates:window.ACDLSharedMiniCalendar.projectHolidayDates(project)});
  if(!strip)return "";
  window.ACDLPageCompositionRuntime.installMonthDateStripStyle();
  return window.ACDLPageCompositionRuntime.renderMonthDateStripMarkup(strip,view.style?.background===false)
 }
 if(view.type==="memo"){
  if(view.memoLayout==="monthly-scheduler")return window.ACDLSharedMemo.renderMonthlyScheduler(view,p,{project,year:project.settings.year,weekStart:project.settings.weekStart,holidayDates:window.ACDLSharedMemo.projectHolidayDates(project),events:(project.book.events||[]).filter(ev=>!window.ACDLSharedMiniCalendar.isPromotedHolidayEvent(project,ev))});
  if(view.memoLayout==="yearly-grid"&&view.style?.structuredPlanner)return window.ACDLSharedMemo.renderStructuredYearlyPlan(view,{year:project.settings.year,startMonth:project.settings.startMonth});
  if(view.themeMemo&&window.ACDLDeskAcademicShadowRenderer)return window.ACDLDeskAcademicShadowRenderer.renderObject(view);
  if(["month-writing-grid","habit-tracker"].includes(view.memoLayout))return window.ACDLSharedMemo.renderMonthlyWriting(view,p,{project,year:project.settings.year,weekStart:project.settings.weekStart,holidayDates:window.ACDLSharedMemo.projectHolidayDates(project)});
  if(["weekly-columns","striped-checklist","split-notes"].includes(view.memoLayout))return window.ACDLSharedMemo.renderWritingPlanner(view);
  if(view.memoLayout==="daily-plan")return window.ACDLSharedMemo.renderDailyPlan(window.ACDLSharedMemo.resolveDailyPlan(view,p,{project,year:project.settings.year,startMonth:project.settings.startMonth,holidayDates:window.ACDLSharedMemo.projectHolidayDates(project)}),view.style);
  if(view.hideTitle)return window.ACDLPageObjectModel.renderPlanLines(view);
  const memoModel=window.ACDLPageCompositionRuntime.resolveMemoLayout({...view,baseYear:view.baseYear||project.settings.year}),layout=memoModel.layout,title=view.hideTitle?"":v21Escape(memoModel.title);
  if(layout==="yearly-grid")return window.ACDLSharedMemo.renderYearlyPlan(memoModel);
  if(layout==="goal")return `<div class="widget-memo" data-memo-layout="goal"><strong class="planner-ribbon">${title}</strong><div class="planner-goal-box"></div></div>`;
  if(layout==="weekly"){
   const weeks=memoModel.weekCount,ordinals=["1st","2nd","3rd","4th","5th"];
   const cards=Array.from({length:weeks},(_,index)=>`<div class="planner-week-card"><span class="planner-week-label">${ordinals[index]} WEEK</span><span class="planner-week-space"></span></div>`);
   if(memoModel.showMemo)cards.push(`<div class="planner-week-card memo"><span class="planner-week-label">MEMO</span><span class="planner-week-space"></span></div>`);
   return `<div class="widget-memo" data-memo-layout="weekly"><strong class="planner-ribbon">${title}</strong><div class="planner-week-list">${cards.join("")}</div></div>`
  }
  if(layout==="checklist")return window.ACDLSharedMemo.renderChecklist(memoModel);
  const ms=view.style||{},memoTitleCss=[ms.fontFamily&&!/[;{}]/.test(ms.fontFamily)?"font-family:"+ms.fontFamily:"",Number(ms.fontSize)>0?"font-size:"+Number(ms.fontSize)+"px":"",Number(ms.fontWeight)>0?"font-weight:"+Number(ms.fontWeight):"",/^#[0-9a-f]{6}$/i.test(ms.color||"")?"color:"+ms.color:"",["left","center","right"].includes(ms.textAlign)?"text-align:"+ms.textAlign:""].filter(Boolean).join(";");
  const paint=window.ACDLPageObjectModel.memoLinePaint(view,"#cfd5df"),lineCount=memoModel.lineCount,rules=Array.from({length:lineCount},(_,index)=>`<i class="memo-rule" data-print-rule="true" style="top:${((index+1)/lineCount)*100}%;${paint.ruleCss}"></i>`).join("");
  return `<div class="widget-memo" data-memo-layout="${layout}"${Object.hasOwn(ms,"background")?` style="background:${paint.backgroundCss}"`:""}>${view.hideTitle?"":`<strong${memoTitleCss?` style="${escapeAttr(memoTitleCss)}"`:""}>${title}</strong>`}<div class="memo-lines" data-print-memo-lines="true" style="--memo-line-count:${lineCount}">${rules}</div></div>`
 }
 if(view.type==="monthly-quote"){
  const q=monthlyQuoteForPage(p),s=view.style||{},css=`--quote-title-size:${Number(s.titleSize||13)}px;--quote-ko-size:${Number(s.quoteKoSize||18)}px;--quote-en-size:${Number(s.quoteEnSize||10)}px;--quote-source-size:${Number(s.sourceSize||9)}px;--quote-align:${s.textAlign||"center"};--quote-color:${s.color||"#17202e"};--quote-accent:${s.accentColor||"#315e9e"};--quote-secondary:${s.secondaryColor||"#667085"};--quote-gap:${Number(s.itemGap||7)}px`;
  return `<div class="widget-monthly-quote" style="${css}"><div class="quote-title">${v21Escape(q.title||view.title||"이 달의 명언")}</div><div class="quote-ko">${v21Escape(q.quoteKo||"")}</div>${q.quoteEn?`<div class="quote-en">${v21Escape(q.quoteEn)}</div>`:""}${q.source?`<div class="quote-source">— ${v21Escape(q.source)}</div>`:""}</div>`
 }
 if(["monthly-schedule","event-list"].includes(view.type)){
  if(view.displayMode==="year-by-month")return window.ACDLSharedSchedule.renderYearScheduleMarkup(window.ACDLSharedSchedule.resolveYearScheduleEvents((project.book.events||[]).filter(ev=>!window.ACDLSharedMiniCalendar.isPromotedHolidayEvent(project,ev)),view,project.settings.year),view,project.settings.year);
  const schedule=window.ACDLSharedSchedule.resolveScheduleEvents((project.book.events||[]).filter(ev=>!window.ACDLSharedMiniCalendar.isPromotedHolidayEvent(project,ev)),view,p,{year:project.settings.year,startMonth:project.settings.startMonth||1});
  return window.ACDLSharedSchedule.renderScheduleMarkup(schedule,view,p);
 }
 return ""
}


function createCoverElements(p){
 const isWall=project.productType.category==="wall";
 const typeId=project.template?.calendarTypeSnapshot?.definition?.id||project.productType?.calendarTypeId;
 const layout=typeId==="desk-wide"?{
  image:[5,9,57,82],year:[66,14,28,24],school:[66,52,28,17],slogan:[66,75,28,12],font:[34,23,14],align:"left"
 }:typeId==="desk-portrait"?{
  image:[8,7,84,48],year:[10,59,80,11],school:[10,73,80,9],slogan:[10,85,80,7],font:[34,22,13],align:"left"
 }:null;
 const box=(key,fallback)=>layout?.[key]||fallback;
 return [
  {
   id:`cover.school-image.${p.id}`,
   type:"image",
   role:"school-image",
   x:box("image",isWall?[8,8,84,52]:[5,7,90,60])[0],
   y:box("image",isWall?[8,8,84,52]:[5,7,90,60])[1],
   width:box("image",isWall?[8,8,84,52]:[5,7,90,60])[2],
   height:box("image",isWall?[8,8,84,52]:[5,7,90,60])[3],
   zIndex:1,
   src:"",
   alt:"학교 전경 이미지",
   fit:"cover"
  },
  {
   id:`cover.year.${p.id}`,
   type:"text",
   role:"year",
   x:box("year",isWall?[12,64,76,9]:[9,69,28,13])[0],
   y:box("year",isWall?[12,64,76,9]:[9,69,28,13])[1],
   width:box("year",isWall?[12,64,76,9]:[9,69,28,13])[2],
   height:box("year",isWall?[12,64,76,9]:[9,69,28,13])[3],
   zIndex:3,
   content:String(project.settings.year),
   style:{fontSize:layout?layout.font[0]:isWall?36:38,textAlign:"left",background:false,color:"#17202e"}
  },
  {
   id:`cover.school-name.${p.id}`,
   type:"text",
   role:"school-name",
   x:box("school",isWall?[12,74,76,7]:[39,70,52,11])[0],
   y:box("school",isWall?[12,74,76,7]:[39,70,52,11])[1],
   width:box("school",isWall?[12,74,76,7]:[39,70,52,11])[2],
   height:box("school",isWall?[12,74,76,7]:[39,70,52,11])[3],
   zIndex:3,
   content:project.book.school.name,
   style:{fontSize:layout?layout.font[1]:isWall?21:24,textAlign:layout?.align|| (isWall?"left":"right"),background:false,color:"#17202e"}
  },
  {
   id:`cover.slogan.${p.id}`,
   type:"text",
   role:"slogan",
   x:box("slogan",isWall?[12,83,76,6]:[39,82,52,8])[0],
   y:box("slogan",isWall?[12,83,76,6]:[39,82,52,8])[1],
   width:box("slogan",isWall?[12,83,76,6]:[39,82,52,8])[2],
   height:box("slogan",isWall?[12,83,76,6]:[39,82,52,8])[3],
   zIndex:3,
   content:"배움으로 성장하고 함께 미래를 여는 학교",
   style:{fontSize:layout?layout.font[2]:isWall?13:15,textAlign:layout?.align|| (isWall?"left":"right"),background:false,color:"#667085"}
  }
 ]
}
function ensureEditableCover(){
 if(project.productionCorrection)return;
 project.book.elementsByPage ||= {};
 project.book.coverElementsInitialized ||= {};
 project.book.pageInstances.filter(p=>p.role==="cover-front").forEach(p=>{
  if(project.book.coverElementsInitialized[p.id])return;
  const current=project.book.elementsByPage[p.id]||[];
  if(current.length===0&&!(project.template.masterElements?.[p.masterId]||[]).length)project.book.elementsByPage[p.id]=createCoverElements(p);
  project.book.coverElementsInitialized[p.id]=true
 })
}

function createPosterElements(p){
 if(project.settings.posterPageCount===2)return [
  {id:`poster.school-name.${p.id}`,type:'text',binding:'school.name',x:5,y:3,width:65,height:6,content:project.book.school.name,style:{fontSize:28,color:'#17202e',background:false}},
  {id:`poster.calendar.${p.id}`,type:'year-calendar',label:'전체 월력',wallCalendarSettings:structuredClone(project.template.calendarTypeSnapshot?.definition?.wallCalendarDefaults||{}),academicPoster:true,posterMonthOffset:p.posterMonthOffset||0,posterShowList:false,posterGridStyle:'boxed',x:5,y:12,width:90,height:83,columns:2,monthCount:6,rowsMode:'adaptive',style:{fontReferenceWidthPx:1000,dateSize:21,titleSize:30,columnGap:20,rowGap:20}}
 ];
 const year=p.calendarYear||project.settings.year;
 return [
  {id:`poster.school-name.${p.id}`,type:"text",role:"school-name",binding:"school.name",x:5,y:3,width:65,height:7,zIndex:3,content:project.book.school.name,style:{fontSize:28,textAlign:"left",background:false,color:"#17202e"}},
  {id:`poster.year.${p.id}`,type:"text",role:"year",binding:"calendar.year",x:76,y:3,width:19,height:7,zIndex:3,content:String(year),style:{fontSize:28,textAlign:"right",background:false,color:"#17202e"}},
  {id:`poster.year-calendar.${p.id}`,type:"year-calendar",x:5,y:13,width:68,height:82,zIndex:1,columns:Number(project.settings.posterColumns||4),startMonth:project.settings.startMonth||1,monthCount:12,rowsMode:"inherit",showWeekdayHeader:true},
  {id:`poster.event-list.${p.id}`,type:"event-list",x:76,y:13,width:19,height:82,zIndex:2,title:"전체 학사일정",startMonth:project.settings.startMonth||1,monthCount:12,displayMode:"all",maxItems:24,showEndDate:false,columns:"auto",fontSize:8,minFontSize:6,autoShrink:true}
 ]
}
function ensureEditablePoster(){
 project.book.elementsByPage ||= {};
 project.book.posterElementsInitialized ||= {};
 project.book.pageInstances.filter(p=>p.role==="poster-annual").forEach(p=>{
  if(project.book.posterElementsInitialized[p.id])return;
  const current=project.book.elementsByPage[p.id]||[];
  if(current.length===0)project.book.elementsByPage[p.id]=createPosterElements(p);
  project.book.posterElementsInitialized[p.id]=true
 })
}
function schoolBindingValue(binding){
 const school=project?.book?.school||{};
 if(binding==="school.name")return school.name;
 if(binding==="school.englishName")return school.englishName;
 if(binding==="school.slogan")return school.slogan;
 if(binding==="school.address")return school.address;
 if(binding==="school.website")return school.website;
 if(binding==="school.profile.motto.description")return school.profile?.motto?.description;
 if(binding==="school.profile.song.description")return school.profile?.song?.description;
 if(binding==="school.profile.tree.description")return school.profile?.tree?.description;
 if(binding==="school.profile.flower.description")return school.profile?.flower?.description;
 if(binding==="school.contacts")return window.ACDLPageObjectModel.schoolContactsText(school);
 return "";
}
function resolveTextContent(view,p=selectedPage()){
 if(view.binding==="school.contacts"){if(view.bindingEnabled===false)return view.content||"";const model=window.ACDLPageObjectModel,school=project.book.school,selected=model.schoolContactsText(school,view);return Array.isArray(view.contactSelection)?selected:selected||view.content||"학교 정보 입력";}
 if(view.format==="year-scheduler-title")return window.ACDLProjectDocument.schedulerYearText(view,project.settings);
 if(window.ACDLProjectDocument.isPageMonthBinding(view.binding))return window.ACDLProjectDocument.pageMonthText(view,p,project.settings);
 const symbolText=window.ACDLPageObjectModel?.schoolText(view,project.book.school);if(symbolText!==undefined)return symbolText||view.content||"";
 if(view.metadata?.coverYearPart==="year"&&(view.binding!=="calendar.year"||view.bindingEnabled===false))return view.content||"";
 if(view.format==="plan-month"&&view.binding==="calendar.year"&&view.bindingEnabled!==false)return window.ACDLPageObjectModel.monthText(view,project.settings.year);
 if(view.binding?.startsWith("school."))return schoolBindingValue(view.binding)||view.content||"학교 정보 입력";
 if(view.binding==="calendar.year"||view.type==="text"&&view.role==="year"&&["cover-front","back-cover-back"].includes(p?.role))return window.ACDLRuntimeProjectAdapter.formatYearText(view,p,project);
 return view.content||""
}
function applyCoverTitleSize(size){
 const next=Math.max(8,Math.min(96,Number(size)||34));
 project.template.masters.cover.titleSize=next;
 project.book.pageInstances.filter(page=>page.role==="cover-front").forEach(page=>{
  const elements=[...(project.template.masterElements?.[page.masterId]||[]),...(project.book.elementsByPage?.[page.id]||[])];
  elements.filter(item=>item.type==="text"&&item.role==="school-name").forEach(item=>{item.style||={};item.style.fontSize=next})
 });
 return next
}


const SEMANTIC_DEFS={
 "school-logo":{label:"교표",kind:"image",defaultName:"교표",defaultDescription:""},
 "school-building":{label:"학교 전경",kind:"image-text",defaultName:"우리 학교",defaultDescription:"학교 전경과 교육 환경을 소개합니다."},
 "school-flower":{label:"교화",kind:"symbol",defaultName:"장미",defaultDescription:"사랑과 열정을 상징합니다."},
 "school-tree":{label:"교목",kind:"symbol",defaultName:"소나무",defaultDescription:"굳센 의지와 푸른 꿈을 상징합니다."},
 "school-motto":{label:"교훈",kind:"text",defaultName:"교훈",defaultDescription:"바르게 배우고 함께 성장하자"},
 "school-song":{label:"교가",kind:"song",defaultName:"우리 학교 교가",defaultDescription:"작사 미상 · 작곡 미상"},
 "school-custom-image":{label:"사용자 지정 이미지",kind:"image-text",defaultName:"사용자 지정 이미지",defaultDescription:"학교에서 추가로 사용하는 이미지 자산"}
};
function ensureSchoolProfile(){
 return window.ACDLDatasetDomain.ensureSchoolProfile(project.book.school)
}
function semanticProfileKey(role){return {"school-logo":"logo","school-building":"building","school-flower":"flower","school-tree":"tree","school-motto":"motto","school-song":"song"}[role]||null}
function defaultBindingForRole(role){const key=semanticProfileKey(role);return key?`school.profile.${key}`:(role==="school-custom-image"?"school.customAssets[]":`school.assets.${role}`)}
function defaultSampleForRole(role){
 ensureSchoolProfile();
 const key=semanticProfileKey(role);const base=key?project.book.school.profile[key]:{name:semanticRoleLabel(role),image:"",description:""};
 return structuredClone(base)
}
function ensureSemanticTemplateData(item){
 if(!item||item.type!=="semantic-object")return item;
 if(!Object.prototype.hasOwnProperty.call(item,"sampleContent")){
  const legacy={...defaultSampleForRole(item.role),...(item.contentOverride||{})};
  item.sampleContent=legacy
 }
 if(!Object.prototype.hasOwnProperty.call(item,"bindingEnabled"))item.bindingEnabled=item.binding!==null;
 if(item.bindingEnabled&&(!item.binding||item.binding===""))item.binding=defaultBindingForRole(item.role);
 if(!Object.prototype.hasOwnProperty.call(item,"fallbackToSample"))item.fallbackToSample=true;
 if(!Object.prototype.hasOwnProperty.call(item,"showCaption")&&["image","image-text"].includes(SEMANTIC_DEFS[item.role]?.kind))item.showCaption=false;
 delete item.contentOverride;
 return item
}
function semanticData(item){
 ensureSemanticTemplateData(item);
 return item.sampleContent||defaultSampleForRole(item.role)
}
function semanticBindingLabel(item){
 return item.bindingEnabled&&item.binding?"실제 학교 데이터 연결":"고정 콘텐츠"
}

let toastTimer=null;
function showEditorToast(message){
 if(document.querySelector('#entryScreen:not(.hidden), #designerHome:not(.hidden)'))return;
 const developerToast=/Shift 다중 선택|방향키 이동|Ctrl\+Z|개체를 드래그|크기 조절점|Inspector에서|Runtime|메모리|진단|디버그|현재 템플릿 설계 모드|월력을 선택했|Canvas에서 직접|Master를 선택|Binding|고정 콘텐츠 개체|페이지 .*개체|개발자/i.test(String(message||""));
 if(developerToast)return;
 const node=el("editorToast");if(!node)return;
 node.textContent=message;node.classList.add("show");
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),2600)
}
function switchEditMode(mode){
 editMode=mode;
 if(mode==="template")showEditorToast("템플릿 편집으로 전환했습니다. 개체를 드래그하거나 크기 조절점을 사용하세요.");
 render()
}
function findSemanticPlacement(base,arr){
 return {x:Math.max(0,Math.min(100-base.width,base.x)),y:Math.max(0,Math.min(100-base.height,base.y)),width:base.width,height:base.height}
}

function renderSampleAssetLibrary(){renderResourceAssetManager();renderRegisteredAssetLibrary()}
let editorImageLibraryTab="school",editorImageLibrarySelectedId=null;
function renderRegisteredAssetLibrary(){
 const section=el("registeredAssetSection"),grid=el("registeredAssetGrid");if(!section||!grid||!project)return;
 const library=window.ACDLTEImageLibrary,assets=library.entries(project,editorImageLibraryTab),used=library.usedImageIds(project,assets);
 const repair=el("repairThemePhotoRights"),pending=window.ACDLProjectDocument.themePhotoRepairCandidates(project).length;
 if(repair){repair.classList.toggle("hidden",!pending);repair.textContent=`TC 사진 교체 권한 보완 (${pending}개)`;}

 document.querySelectorAll("[data-image-library-tab]").forEach(tab=>tab.setAttribute("aria-pressed",String(tab.dataset.imageLibraryTab===editorImageLibraryTab)));
 section.classList.remove("hidden","library-filter-hidden");
 if(el("registeredAssetHeading"))el("registeredAssetHeading").textContent=editorImageLibraryTab==="school"?"학교 정보 에셋":"샘플 이미지";
 if(el("registeredAssetCount"))el("registeredAssetCount").textContent=assets.length+"장";
 grid.replaceChildren();
 if(!assets.length){const empty=document.createElement("p");empty.className="resource-description te-image-empty";empty.textContent="등록된 이미지가 없습니다. ‘이미지 추가’로 등록하세요.";grid.append(empty);return;}
 for(const asset of assets){
  const displayName=asset.fileLabel||asset.name;
  const card=document.createElement("button");card.type="button";card.className="registered-asset-card te-image-card";card.dataset.libraryImageId=asset.id;card.draggable=true;card.setAttribute("aria-pressed",String(asset.id===editorImageLibrarySelectedId));card.title=displayName+(used.has(asset.id)?" · 사용 중":"");
  const image=document.createElement("img");window.ACDLTemplateRemotePersistence?.bindDeferredImage?window.ACDLTemplateRemotePersistence.bindDeferredImage(image,asset.thumbnail):image.src=asset.thumbnail;image.alt=displayName;image.draggable=false;image.loading="lazy";
  const label=document.createElement("strong");label.textContent=displayName;
  const thumb=document.createElement("span");thumb.className="te-image-thumb";thumb.append(image);
  if(used.has(asset.id)){const badge=document.createElement("small");badge.className="te-image-used";badge.textContent="사용";badge.setAttribute("aria-label","템플릿에서 사용 중");thumb.append(badge);}
  card.append(thumb,label);
  if(asset.category==="school"){const role=document.createElement("span");role.textContent=semanticRoleLabel(asset.role);card.append(role);}
  card.addEventListener("click",()=>{editorImageLibrarySelectedId=asset.id;for(const other of grid.querySelectorAll("[data-library-image-id]"))other.setAttribute("aria-pressed",String(other===card));});
  card.addEventListener("dragstart",event=>{editorImageLibrarySelectedId=asset.id;event.dataTransfer.setData(library.MIME,asset.id);event.dataTransfer.effectAllowed="copy";document.body.classList.add("te-image-dragging");});
  grid.append(card);
 }
}
async function applyEditorLibraryImage(asset,id=selectedElementId,scope=selectedElementScope){
 const library=window.ACDLTEImageLibrary;
 if(!project||preview||appMode!=="designer"||project.productionCorrection||!id||!['page','master'].includes(scope))return false;
 const original=(scope==="master"?masterElements():pageElements()).find(item=>item.id===id);
 if(!library.eligible(original,asset)){showEditorToast("이 이미지 영역에 적용할 수 없는 사진입니다.");return false;}
 if(!confirmDiscardInspectorChanges())return false;
 const owner=project,page=selectedPageId,remote=window.ACDLTemplateRemotePersistence;
 try{if(remote?.hasDeferredSources?.(asset))asset=await remote.hydrateProjectData(asset,{mode:'full',reuseProject:project});}catch(error){showEditorToast(error.message||"이미지 원본을 불러오지 못했습니다.");return false;}
 if(owner!==project||page!==selectedPageId||(scope==="master"?masterElements():pageElements()).find(item=>item.id===id)!==original)return false;
 snapshot();
 const target=library.schoolKey(original)?{id,scope,item:original}:ensureCurrentPageEditTarget(id,scope,{explicit:true});
 if(!target.item||!library.apply(project,target.item,asset))return false;
 selectedElementId=target.id;selectedElementScope=target.scope;
 resetInspectorEditState();markDirty();render();
 showEditorToast(library.schoolKey(original)?"학교 공통 이미지 연결에 반영했습니다.":"등록된 사진을 이 면에 적용했습니다.");return true;
}
function renderResourceAssetManager(){
 ensureAssetResources();const count=el("resourceAssetCount");if(count)count.textContent=`${allSampleAssets().length}개`;
 const grid=el("resourceAssetManagerGrid");if(!grid)return;
 const activeIds=new Set(Object.values(project.book.school?.profile||{}).map(v=>v?.assetId).filter(Boolean));
 const assets=[...BUILTIN_SAMPLE_ASSETS,...projectSampleAssets()];
 grid.innerHTML=assets.map(a=>{const builtin=BUILTIN_SAMPLE_ASSETS.some(x=>x.id===a.id),active=activeIds.has(a.id);return `<article class="asset-manager-card ${active?"is-active":""}"><div class="asset-manager-image"><img src="${a.image}" alt="${a.name}"></div><div class="asset-manager-body"><strong>${a.name}</strong><small>${semanticRoleLabel(a.role)} · ${a.binding||defaultBindingForRole(a.role)}</small><span class="resource-status">${active?"현재 연결됨":builtin?"기본 제공":"템플릿 등록"}</span><div class="asset-manager-actions"><button type="button" class="primary" data-add-managed-asset="${a.id}">개체로 추가</button>${builtin?`<button type="button" disabled>기본 자산</button>`:`<button type="button" class="danger" data-delete-managed-asset="${a.id}">삭제</button>`}</div></div></article>`}).join("");
 grid.querySelectorAll("[data-add-managed-asset]").forEach(b=>b.addEventListener("click",()=>{createSemanticObjectFromAsset(b.dataset.addManagedAsset);closeResourceModal()}));
 grid.querySelectorAll("[data-delete-managed-asset]").forEach(b=>b.addEventListener("click",()=>{if(!confirm("이 템플릿 자산을 삭제할까요?"))return;snapshot();ensureAssetResources();const id=b.dataset.deleteManagedAsset;project.template.resources.sampleAssets=projectSampleAssets().filter(a=>a.id!==id);Object.values(project.book.school.profile||{}).forEach(v=>{if(v?.assetId===id){v.assetId=null;v.image=""}});markDirty();renderResourceAssetManager();renderRegisteredAssetLibrary();showEditorToast("템플릿 자산을 삭제했습니다.")}));
}
function createSemanticObjectFromAsset(assetId){const asset=allSampleAssets().find(a=>a.id===assetId);if(!asset)return;createSemanticObject(asset.role,{asset})}
function createSemanticObject(role,{asset=null}={}){
 const scope=el("elementScope").value,arr=scope==="master"?masterElements():pageElements();
 const presets={
  "school-logo":{x:66,y:10,width:22,height:28,layout:"image-only"},
  "school-building":{x:20,y:14,width:58,height:52,layout:"image-top"},
  "school-flower":{x:12,y:20,width:34,height:47,layout:"image-top"},
  "school-tree":{x:52,y:20,width:34,height:47,layout:"image-top"},
  "school-motto":{x:18,y:34,width:64,height:28,layout:"center"},
  "school-song":{x:12,y:12,width:76,height:70,layout:"image-top"},
  "school-custom-image":{x:18,y:18,width:46,height:42,layout:"image-top"}
 };
 const p=presets[role],placed=findSemanticPlacement(p,arr);
 const sample=asset?{...defaultSampleForRole(role),name:asset.name,image:asset.image}:defaultSampleForRole(role);
 const item={id:`semantic.${role}.${Date.now()}`,type:"semantic-object",role,binding:asset?.binding||defaultBindingForRole(role),bindingEnabled:true,fallbackToSample:true,sampleAssetId:asset?.id||null,sampleContent:sample,x:placed.x,y:placed.y,width:placed.width,height:placed.height,zIndex:maxZ(scope)+1,layoutPreset:p.layout,style:{titleSize:18,descriptionSize:11,textAlign:"center",background:true,border:true}};
 snapshot();arr.push(item);selectedElementId=item.id;selectedElementScope=scope;
 semanticImageDraft=null;semanticImageDraftElementId=null;
 el("objectDrawer").classList.add("hidden");render();
 showEditorToast(editMode==="content"
  ? `${semanticRoleLabel(role)} 개체를 빈 공간에 추가했습니다. 위치 변경은 템플릿 편집에서 할 수 있습니다.`
  : `${semanticRoleLabel(role)} 개체를 추가했습니다. 바로 이동하거나 크기를 조절할 수 있습니다.`)
}
function semanticRoleLabel(role){return SEMANTIC_DEFS[role]?.label||role}
function semanticTitleVisible(item){return item.showTitle===true||(!Object.prototype.hasOwnProperty.call(item,"showTitle")&&["school-motto","school-song","school-tree","school-flower"].includes(item.role))}
function userImageFitStyle(item){
 const v=item.image;if(!v||!['cover','contain'].includes(v.fit))return '';
 const scale=Math.max(.1,Math.min(10,Number(v.scale)||1)),x=Math.max(-100,Math.min(100,Number(v.offsetX)||0)),y=Math.max(-100,Math.min(100,Number(v.offsetY)||0));
 return `width:100%;height:100%;max-width:none;max-height:none;object-fit:${v.fit};transform:translate(${x}%,${y}%) scale(${scale});transform-origin:center;`;
}
function renderSemanticObject(item){
 const raw=semanticData(item),d={...raw,name:escapeAttr(raw.name||""),description:escapeAttr(raw.description||""),image:escapeAttr(raw.image||"")},titleOverride=escapeAttr(item.titleOverride||""),layout=item.layoutPreset||"image-top",role=item.role;
 const fullPageBuilding=role==="school-building"&&Number(item.x)<=0&&Number(item.y)<=0&&Number(item.x)+Number(item.width)>=99.98&&Number(item.y)+Number(item.height)>=99.98;
 const buildingBackground=role==="school-building"?` style="background:transparent!important;${fullPageBuilding?"border-radius:0!important;":""}"`:"";
 const edgeSize=item.style?.softEdgePt;
 const edgeMask=role==="school-building"&&d.image&&Number(edgeSize)>0?photoEdgeMask(item,"rect",edgeSize):"";
 const mediaStyle=edgeMask?` style="background:transparent!important;mask-image:${edgeMask};mask-size:100% 100%;mask-repeat:no-repeat"`:buildingBackground;
 if(layout==="image-only"&&(["school-tree","school-flower"].includes(role)||(item.showTitle===false&&item.showCaption===false)))return `<div class="semantic-object semantic-logo"${buildingBackground}><div class="semantic-media"${mediaStyle}>${d.image?`<img src="${d.image}" alt="${semanticRoleLabel(role)}" style="${userImageFitStyle(item)}">`:""}</div></div>`;
 const image=d.image?`<img src="${d.image}" alt="${semanticRoleLabel(role)} 이미지" style="${userImageFitStyle(item)}">`:`<span class="semantic-empty-visual non-output editor-only" aria-label="${semanticRoleLabel(role)} 이미지 슬롯"></span>`;
 const align=["left","center","right"].includes(item.style?.textAlign)?item.style.textAlign:"center";
 if(role==="school-motto"&&d.image)return `<div class="semantic-object semantic-motto"><div class="semantic-media"${mediaStyle}>${image}</div></div>`;
 const showTitle=semanticTitleVisible(item),title=showTitle?`<strong style="display:block;width:100%;text-align:${align};font-size:${item.style?.titleSize||18}px">${titleOverride||(role==="school-song"?d.name:"")||semanticRoleLabel(role)}</strong>`:"";
 if(role==="school-logo"){
  const style=item.style||{},background=style.background===true?(style.backgroundColor||"#ffffff"):typeof style.background==="string"?style.background:"transparent";
  return `<div class="semantic-object semantic-logo" style="background:${escapeAttr(background)}"><div class="semantic-media"${mediaStyle}>${image}</div></div>`;
 }
 if(layout==="desk-six-symbol-card"){
  if(role==="school-motto")return `<div class="semantic-object desk-six-symbol-card semantic-motto"><strong style="font-size:${item.style?.titleSize||15}px">${titleOverride||d.name||"교훈"}</strong><p style="font-size:${item.style?.descriptionSize||11}px">${d.description||""}</p></div>`;
  return `<div class="semantic-object desk-six-symbol-card ${role==="school-song"?"semantic-song":""}"${buildingBackground}>${title}<div class="semantic-media"${mediaStyle}>${image}</div>${item.showCaption===false?"":`<p style="font-size:${item.style?.descriptionSize||8}px">${d.description||""}</p>`}</div>`
 }
 if(role==="school-motto")return `<div class="semantic-object semantic-motto"><strong style="font-size:${item.style?.titleSize||18}px">${titleOverride||d.name||"교훈"}</strong><p style="font-size:${item.style?.descriptionSize||11}px">${d.description||""}</p></div>`;
 if(role==="school-song")return `<div class="semantic-object semantic-song"><div class="semantic-media"${mediaStyle}>${image}</div><div class="semantic-copy" style="width:100%;text-align:${align}">${title}${item.showCaption===false?"":`<p style="text-align:${align};font-size:${item.style?.descriptionSize||11}px">${d.description||""}</p>`}</div></div>`;
 return `<div class="semantic-object ${layout==="image-left"?"semantic-layout-row":""}"${buildingBackground}><div class="semantic-media"${mediaStyle}>${image}</div>${item.showCaption===true||showTitle?`<div class="semantic-copy" style="text-align:${item.style?.textAlign||"center"}">${title}${item.showCaption===false?"":`<p style="font-size:${item.style?.descriptionSize||11}px">${d.description||""}</p>`}</div>`:""}</div>`
}
function pageRecommendations(p){
 if(p.role==="cover-front")return ["school-building","school-logo"];
 if(p.role.includes("front-insert")||p.role.includes("rear-insert"))return ["school-motto","school-flower","school-tree","school-song"];
 if(p.role==="monthly-front")return ["school-logo"];
 if(p.role==="monthly-back")return ["school-building"];
 return ["school-logo","school-motto"]
}
function renderObjectRecommendations(){
 const wrap=el("recommendedObjects");if(!wrap||!project)return;
 wrap.innerHTML=pageRecommendations(selectedPage()).map(role=>`<button type="button" data-recommend-role="${role}">${semanticRoleLabel(role)}</button>`).join("");
 wrap.querySelectorAll("[data-recommend-role]").forEach(b=>b.addEventListener("click",()=>createSemanticObject(b.dataset.recommendRole)))
}


function canonicalMasterIdForPage(p){
 const type=project?.productType?.category||project?.settings?.type;
 if(type==="postcard"&&p.role==="monthly-front")return "master.postcard.monthly.front";
 if(type==="wall"&&p.role==="monthly-front")return "master.wall.monthly.front";
 if(p.role==="monthly-front")return "master.monthly.front";
 if(p.role==="monthly-back")return "master.monthly.back";
 return p.masterId||`master.${p.role}`
}
function normalizeMonthlyMasterIds(){
 project.template.masterElements ||= {};
 project.book.pageInstances.forEach(p=>{
  if(p.role!=="monthly-front"&&p.role!=="monthly-back")return;
  const canonical=canonicalMasterIdForPage(p);
  const legacy=p.masterId;
  if(legacy&&legacy!==canonical&&project.template.masterElements[legacy]?.length){
   project.template.masterElements[canonical] ||= [];
   const existingIds=new Set(project.template.masterElements[canonical].map(x=>x.id));
   project.template.masterElements[legacy].forEach(item=>{
    if(!existingIds.has(item.id))project.template.masterElements[canonical].push(item)
   })
  }
  p.masterId=canonical
 })
}
function monthlyPagesForRole(role){
 return project.book.pageInstances.filter(p=>p.role===role)
}
function matchingMonthlyObjectsFor(item){
 const page=selectedPage(),role=page?.role;
 if(!item||!["monthly-front","monthly-back"].includes(role))return [];
 const masterId=canonicalMasterIdForPage(page),binding=value=>value.binding||value.image?.binding||"";
 const pages=monthlyPagesForRole(role);
 const keyed=window.ACDLSharedScreenComposition.monthlyKeyMatches(project,page,item);if(keyed)return keyed;
 // Imported page objects use a page ID prefix and a stable object key.
 // Use the key to distinguish multiple images or text boxes with the same role.
 const prefix=page.id+".";
 const objectKey=item.id?.startsWith(prefix)?item.id.slice(prefix.length):"";
 if(objectKey&&!item.shadowOfMasterElementId&&!item.aiDesignComponent&&project.book.elementsByPage[page.id]?.includes(item)){
  return pages.flatMap(month=>{
   if(month.id===page.id)return [item];
   const matches=(project.book.elementsByPage[month.id]||[]).filter(candidate=>
    candidate.id===month.id+"."+objectKey&&candidate.type===item.type&&
    (candidate.role||"")===(item.role||"")&&binding(candidate)===binding(item)&&
    !candidate.shadowOfMasterElementId&&!candidate.aiDesignComponent);
   return matches.length===1?matches:[];
  });
 }
 const same=candidate=>{
  if(!candidate||candidate.type!==item.type)return false;
  if(item.shadowOfMasterElementId)return candidate.id===item.shadowOfMasterElementId||candidate.shadowOfMasterElementId===item.shadowOfMasterElementId;
  if((candidate.role||"")!==(item.role||"")||binding(candidate)!==binding(item))return false;
  if(item.aiDesignComponent||candidate.aiDesignComponent)return candidate.aiDesignComponent===item.aiDesignComponent;
  if(item.type==="memo")return candidate.memoLayout===item.memoLayout&&candidate.title===item.title;
  return true;
 };
 const containers=[project.template.masterElements?.[masterId]||[],...pages.map(month=>pageElements(month))];
 const own=containers.find(items=>items.includes(item));
 // A duplicate is an independent object. Never guess which of two same-role
 // objects corresponds to another month's object, even for an explicit copy.
 if(!own||own.filter(same).length!==1)return [item];
 const matches=[item];
 for(const items of containers){
  if(items===own)continue;
  const candidates=items.filter(same);
  if(candidates.length===1&&!candidates[0].shadowOfMasterElementId)matches.push(candidates[0]);
 }
 const visible=role==="monthly-back"?new Set(pages.flatMap(month=>window.ACDLSharedScreenComposition.visibleObjectRefs(project,month))):null;
 return [...new Set(matches)].filter(candidate=>!visible||visible.has(candidate))
}
function verifyMonthlyMasterPropagation(role,itemId){
 const canonical=role==="monthly-back"?"master.monthly.back":"master.monthly.front";
 const pages=monthlyPagesForRole(role);
 const masterItems=project.template.masterElements[canonical]||[];
 return {
  canonical,
  pageCount:pages.length,
  matchingPages:pages.filter(p=>canonicalMasterIdForPage(p)===canonical&&!pageElements(p).some(local=>local.shadowOfMasterElementId===itemId)).length,
  itemExists:masterItems.some(item=>item.id===itemId)
 }
}

function normalizeElementData(){
 window.ACDLSharedMiniCalendar?.normalizePosterProject(project);
 window.ACDLPageObjectModel?.normalizeProject(project);
 project.book.school ||= {name:"샘플 학교"};
 project.book.school.name ||= "샘플 학교";
 project.book.school.englishName ||= "";
 project.book.school.slogan ||= "배움으로 성장하고 함께 미래를 여는 학교";
 project.book.school.address ||= "";
 project.book.school.phone ||= "";
 project.book.school.website ||= "";
 project.settings.calendarRows=Number(project.settings.calendarRows||6);
 project.settings.showAdjacentMiniCalendars=project.settings.showAdjacentMiniCalendars!==false;
 normalizeMonthlyMasterIds();
 project.settings.weekStart=project.settings.weekStart||"sunday";
 ensureSchoolProfile();
 project.template.masterElements ||= {};
 project.book.elementsByPage ||= {};
 project.book.pageInstances.forEach(p=>{project.book.elementsByPage[p.id] ||= []});
 ensureMonthlyQuotes();
 Object.values(project.template.masterElements).flat().forEach(ensureSemanticTemplateData);
 Object.values(project.book.elementsByPage).flat().forEach(ensureSemanticTemplateData);
 project.template.editorType="academic-calendar-template-designer";
 project.template.sampleDataVersion=1;
 project.template.metadata ||= {name:"학교 학사달력 템플릿",description:"학교용 학사달력 템플릿",author:"",version:"1.0.0",language:"ko-KR"};
 project.template.publishing ||= {};
 project.template.publishing.schemaVersion ||= "template-publishing.v1";
 project.template.publishing.dataRequirements ||= defaultTemplateInputRequirements();
 project.template.resources ||= {};
 normalizeAIDesignBackgrounds();
 project.template.resources.sampleAssetLibraryVersion=2;
 project.template.resources.sampleAssets ||= [];
 project.template.masters.calendar.rangeEventStyle ||= {enabled:true,contractId:"user-service-v1.1",contractRevision:"1.0.0",labelMode:"every",labelPosition:"inside",barHeight:14,laneGap:1,maxLanes:4,continuationStyle:"arrow",overflowStyle:"count"};
 ensureEditableCover();
 ensureEditablePoster();
 window.ACDLNativePrintAuthoring?.syncProject(project);
}
function normalizeAIDesignBackgrounds(){
 window.ACDLProjectAssetResolver?.normalize(project);
 const resources=project?.template?.resources?.aiDesignAssets||[];
 Object.values(project?.book?.elementsByPage||{}).flat().filter(item=>item?.role==="ai-design-background").forEach(item=>{
  const resourceId=item.assetId||item.aiDesign?.resourceId||item.aiDesign?.assetId;
  const resource=resources.find(candidate=>candidate.id===resourceId)||resources.find(candidate=>candidate.src&&candidate.src===item.src);
  if(resource){item.assetId=resource.id;item.aiDesign={...(item.aiDesign||{}),resourceId:resource.id,sourceAssetId:item.aiDesign?.sourceAssetId||resource.source?.assetId};delete item.src}
  item.zIndex=0;item.locked=true;item.selectable=false;
 });
}
function annualLegacyRules(item){
 if(item.id!=="page.sample-3.yearly.calendar")return [];
 return pageElements().filter(element=>element.type==="image"&&element.role==="background-decoration"&&/^d\.annual\.(rule|accent)\.[0-2]\.[0-3]$/.test(element.id));
}
function pageElements(p=selectedPage()){normalizeElementData();return project.book.elementsByPage[p.id]}
function masterElements(p=selectedPage()){
 normalizeElementData();
 const masterId=canonicalMasterIdForPage(p);
 p.masterId=masterId;
 project.template.masterElements[masterId] ||= [];
 return project.template.masterElements[masterId]
}
function isMonthBackCompositionElement(item){return item?.role==="ai-month-back-component"||Boolean(item?.aiDesignComponent)||["image-frame","mini-calendar","mini-calendar-prev","mini-calendar-next","month-date-strip"].includes(item.type)||item.type==="memo"||["monthly-goal","monthly-todo","weekly-planner"].includes(item.role)}
function allVisibleElements(){return window.ACDLPageCompositionRuntime.visibleElements(selectedPage(),masterElements(),pageElements())}
function sourceElement(){
 if(!selectedElementId)return null;
 const arr=selectedElementScope==="master"?masterElements():pageElements();
 return arr.find(e=>e.id===selectedElementId)||null
}
function ensureCurrentPageEditTarget(id=selectedElementId,scope=selectedElementScope,{explicit=false}={}){
 const original=scope==="master"?masterElements().find(item=>item.id===id):pageElements().find(item=>item.id===id);
 if(!original||scope!=="master"||!explicit)return {id,scope,item:original,created:false};
 const pageItems=pageElements();let pageItem=pageItems.find(item=>item.shadowOfMasterElementId===id),created=false;
 if(!pageItem){
  pageItem=typeof structuredClone==="function"?structuredClone(original):JSON.parse(JSON.stringify(original));
  pageItem.id=`element.page-override.${Date.now()}.${Math.random().toString(36).slice(2,6)}`;
  pageItem.shadowOfMasterElementId=original.id;pageItem.originScope="master";pageItems.push(pageItem);created=true;
 }
 selectedElementId=pageItem.id;selectedElementScope="page";
 return {id:pageItem.id,scope:"page",item:pageItem,created}
}
function maxZ(scope){const arr=scope==="master"?masterElements():pageElements();return arr.reduce((m,e)=>Math.max(m,e.zIndex||0),0)}
function addElement(type){
 const scope=el("elementScope").value;const arr=scope==="master"?masterElements():pageElements();
 const elem={id:`element.${type}.${Date.now()}`,type,x:15,y:18,width:type==="text"?32:38,height:type==="text"?13:28,zIndex:maxZ(scope)+1};
 if(type==="text")Object.assign(elem,{content:"새 텍스트",style:{fontSize:18,textAlign:"left",background:false,color:"#17202e"}});
 else Object.assign(elem,{src:"",alt:"추가 이미지",fit:"cover"});
 snapshot();arr.push(elem);selectedElementId=elem.id;selectedElementScope=scope;pendingImageElementId=type==="image"?elem.id:null;pendingImageElementScope=type==="image"?scope:null;render();
 if(type==="image")el("elementImageInput").click()
}
function resolveElementImageSource(view){
 const common=window.ACDLProjectAssetResolver?.elementSource(project,view);if(common)return common;
 if(view?.src)return view.src;
 const resourceId=view?.assetId||view?.aiDesign?.resourceId;
 return resourceId?(project?.template?.resources?.aiDesignAssets||[]).find(item=>item.id===resourceId)?.src||"":"";
}
function renderFreeElements(pageNode){
 let layer=document.createElement("div");layer.className="free-layer";
 allVisibleElements().forEach(rawView=>{
  const view=window.ACDLPageObjectModel.resolveMonthlyElement(project,selectedPage(),rawView);
  const box=document.createElement("div");box.className=`free-element ${view._scope==="master"?"master-element":""} ${view.id===selectedElementId&&view._scope===selectedElementScope?"active":""}`;
  box.dataset.fullBleedBackground=String(["graphic-package-background","graphic-library-background","ai-design-background","background-decoration"].includes(view.role)&&Number(view.x)===0&&Number(view.y)===0&&Number(view.width)>=100&&Number(view.height)>=100);box.dataset.elementId=view.id;box.dataset.scope=view._scope;box.dataset.elementType=view.type;box.dataset.elementRole=view.role||"";box.dataset.themeRole=["year","school-name"].includes(view.role)?"title":view.role==="slogan"?"secondary":"body";box.style.left=view.x+"%";box.style.top=view.y+"%";box.style.width=view.width+"%";box.style.height=view.height+"%";box.style.zIndex=view.zIndex||1;box.style.transform=`rotate(${view.rotation||0}deg)`;
  if(view.role){
   const badge=document.createElement("span");badge.className="cover-role-badge";badge.textContent={"school-image":"학교 전경","year":"연도","school-name":"학교명","slogan":"슬로건"}[view.role]||view.role;box.appendChild(badge)
  }
  if(["mini-calendar","mini-calendar-prev","mini-calendar-next","year-calendar","memo","monthly-schedule","event-list","month-date-strip","monthly-quote"].includes(view.type)){
   box.innerHTML=renderWidgetContent(view,selectedPage())
  }else if(view.type==="semantic-object"){
   box.innerHTML=renderSemanticObject(view);
   const badge=document.createElement("span");badge.className=`semantic-role-badge non-output editor-only ${view.bindingEnabled===false?"binding-off":""}`;badge.textContent=`${semanticRoleLabel(view.role)} · ${view.bindingEnabled===false?"고정":"연결"}`;box.appendChild(badge)
  }else if(view.type==="text"){
   const t=document.createElement("div");t.className="free-text";t.textContent=resolveTextContent(view,selectedPage());applyTextElementStyles(t,view);if(view.binding==="school.contacts"&&view.bindingEnabled!==false){const contacts=window.ACDLPageObjectModel.renderSchoolContacts(project.book.school,view);if(contacts){t.innerHTML=contacts;t.style.padding=Number(view.style?.padding||0)+"px";}}box.appendChild(t)
  }else if(resolveElementImageSource(view)){
   const img=document.createElement("img");img.className="free-image";img.src=resolveElementImageSource(view);img.alt=view.alt||"사용자 이미지";img.style.objectFit=view.fit||"cover";if(view.image?.fit){img.style.cssText+=userImageFitStyle(view);box.style.overflow="hidden";}box.appendChild(img)
  }else if(!window.ACDLSharedScreenComposition.isImportedPageBackground(view)){
   const empty=document.createElement("div");empty.className="free-image empty";empty.textContent="이미지를 선택하세요";box.appendChild(empty)
  }
  if(view.id===selectedElementId&&view._scope===selectedElementScope&&!preview){
   const lab=document.createElement("span");lab.className="elem-label";lab.textContent=view._scope==="master"?"MASTER":"PAGE";box.appendChild(lab);
   ["e","s","se"].forEach(pos=>{const h=document.createElement("span");h.className="elem-handle "+pos;h.dataset.handle=pos;box.appendChild(h)})
  }
  if(view.role!=="ai-design-background")box.addEventListener("pointerdown",startElementPointer);layer.appendChild(box)
 });pageNode.appendChild(layer)
}
function applyTextOutline(css, style){
 const width=Number(style.strokeWidth??style.textStrokeWidth??0);
 const outside=style.strokeAlignment==="outside";
 // Stroke straddles the glyph edge. Painting the fill over it leaves half visible.
 const length=value=>window.ACDLPageObjectModel.textEffectLengthCss(value,style,project.productType);
 css.webkitTextStroke=length(outside?width*2:width)+" "+(style.strokeColor??style.textStrokeColor??"transparent");
 css.paintOrder=outside?"stroke fill":"normal";
 if(outside&&width>0){
  css.overflow="clip";
  css.overflowClipMargin=length(width);
 }
}
function applyTextElementStyles(node,view){
 const style=view.style||{},size=style.fontSize||project.template.masters.cover.titleSize||18,align=style.textAlign||"left",vertical=style.verticalAlign||"top";
 if(style.padding!=null)node.style.padding=Number(style.padding)+"px";node.style.fontSize=Number(style.fontReferenceWidthPx)>0?(size/Number(style.fontReferenceWidthPx)*100)+"cqw":size+"px";node.style.setProperty("--element-font-size",String(size));node.style.fontFamily=style.fontFamily||(["year","school-name"].includes(view.role)?"var(--tpl-title-font)":"var(--tpl-body-font)");node.style.fontWeight=String(style.fontWeight||"normal");node.style.fontStyle=style.fontStyle||"normal";node.style.textDecoration=style.textDecoration||"none";node.style.textDecorationColor=style.textDecorationColor||"currentColor";node.style.textDecorationThickness=style.textDecorationThickness?window.ACDLPageObjectModel.textEffectLengthCss(style.textDecorationThickness,style,project.productType):"auto";node.style.textUnderlineOffset=style.textUnderlineOffset?window.ACDLPageObjectModel.textEffectLengthCss(style.textUnderlineOffset,style,project.productType):"auto";node.style.textAlign=align;node.style.justifyContent=align==="center"?"center":align==="right"?"flex-end":"flex-start";node.style.alignItems=vertical==="middle"?"center":vertical==="bottom"?"flex-end":"flex-start";node.style.whiteSpace=style.whiteSpace||"pre-line";node.style.color=style.color||"#17202e";node.style.letterSpacing=window.ACDLPageObjectModel.textLetterSpacingCss(style,project.productType);node.style.lineHeight=String(style.lineHeight||1.2);node.style.opacity=String(style.opacity??1);node.style.background=style.background?(style.backgroundColor||"#ffffff"):"transparent";applyTextOutline(node.style,style);if(view.binding==="school.contacts"&&view.bindingEnabled!==false){const contacts=window.ACDLPageObjectModel.renderSchoolContacts(project.book.school,view);if(contacts)node.innerHTML=contacts;}node.style.textShadow=style.shadow?`${window.ACDLPageObjectModel.textEffectLengthCss(style.shadowX,style,project.productType)} ${window.ACDLPageObjectModel.textEffectLengthCss(style.shadowY,style,project.productType)} ${window.ACDLPageObjectModel.textEffectLengthCss(style.shadowBlur,style,project.productType)} ${style.shadowColor||"#000000"}`:"none"
 if(align==="justify"||align==="distributed"){
  // A flex anonymous text item can shrink to its content. Use the full-width grid item
  // for alignment, and keep reference-pixel spacing proportional during PDF rendering.
  node.style.display="grid";node.style.justifyContent="stretch";node.style.alignItems="start";
  node.style.alignContent=vertical==="middle"?"center":vertical==="bottom"?"end":"start";
  node.style.textAlign="justify";
  if(align==="distributed"){node.style.textAlignLast="justify";node.style.textJustify="inter-character";node.style.wordBreak="keep-all";}
  const ref=Number(style.fontReferenceWidthPx);
  if(ref>0){node.style.padding=(Number(style.padding??5)/ref*100)+"cqw";}
 }
 if(style.themeOnPhoto)node.style.textShadow="0 0 2px #171717,0 1px 3px #171717";
 if(style.themeBadgeRadius)node.style.borderRadius=Number(style.themeBadgeRadius)+"cqw";
 if((view.themeYearStyle||view.themeYearArtwork)&&window.ACDLDeskAcademicShadowRenderer){
  node.innerHTML=window.ACDLDeskAcademicShadowRenderer.renderObject({type:"text",yearStyle:view.themeYearStyle,yearArtwork:view.themeYearArtwork,payload:node.textContent});
  return;
 }
 if(view.binding!=="school.contacts"&&window.ACDLPageObjectModel.renderTextRuns(node,node.textContent,style))return;
 // Center plain single-line text using font edges. The frame keeps its original padding.
 if(vertical==="middle"&&node.textContent?.trim()&&!node.textContent.trim().includes("\n")&&!node.childElementCount){
  const text=document.createElement("span");
  text.style.textBox="trim-both cap alphabetic";
  text.textContent=node.textContent;
  node.replaceChildren(text);
 }
}
function startElementPointer(e){
 const box=e.currentTarget,id=box.dataset.elementId,scope=box.dataset.scope;
 e.preventDefault();
 if((id!==selectedElementId||scope!==selectedElementScope)&&!confirmDiscardInspectorChanges())return;
 inspectorDirty=false;inspectorNotice={type:"ready",message:"선택한 개체의 설정을 변경할 수 있습니다."};
 selectedElementId=id;selectedElementScope=scope;
 let pageOverrideCreated=false;
 const item=sourceElement();if(!item)return;
 if(!pageOverrideCreated)snapshot();
 box.classList.add("active");
 box.setPointerCapture(e.pointerId);
 elementDrag={
  startX:e.clientX,
  startY:e.clientY,
  handle:e.target.dataset.handle||"move",
  original:{...item},
  pageRect:el("page").getBoundingClientRect(),
  node:box,
  changed:false,
  pageOverrideCreated
 };
 box.addEventListener("pointermove",moveElementPointer);
 box.addEventListener("pointerup",endElementPointer,{once:true});
 box.addEventListener("pointercancel",endElementPointer,{once:true})
}
function moveElementPointer(e){
 if(!elementDrag)return;
 const item=sourceElement();if(!item)return;
 const dx=(e.clientX-elementDrag.startX)/elementDrag.pageRect.width*100;
 const dy=(e.clientY-elementDrag.startY)/elementDrag.pageRect.height*100;
 const o=elementDrag.original;
 if(Math.abs(dx)>.05||Math.abs(dy)>.05)elementDrag.changed=true;
 if(elementDrag.handle==="move"){item.x=o.x+dx;item.y=o.y+dy}
 if(elementDrag.handle==="e"||elementDrag.handle==="se")item.width=o.width+dx;
 if(elementDrag.handle==="s"||elementDrag.handle==="se")item.height=o.height+dy;
 const minimum=window.ACDLCanvasGeometry.minimumSize(project.productType?.pageSize);
 if(elementDrag.handle!=='move'){if(elementDrag.handle.includes('e'))item.width=Math.max(minimum.width,Math.min(100,item.width));if(elementDrag.handle.includes('s'))item.height=Math.max(minimum.height,Math.min(100,item.height));}
 item.x=Math.max(0,Math.min(item.x,100-item.width));
 item.y=Math.max(0,Math.min(item.y,100-item.height));
 const node=elementDrag.node;
 node.style.left=item.x+"%";
 node.style.top=item.y+"%";
 node.style.width=item.width+"%";
 node.style.height=item.height+"%"
}
function endElementPointer(e){
 if(!elementDrag)return;
 const node=elementDrag.node;
 try{node.releasePointerCapture(e.pointerId)}catch{}
 node.removeEventListener("pointermove",moveElementPointer);
 node.removeEventListener("pointercancel",endElementPointer);
 const changed=elementDrag.changed,overrideCreated=elementDrag.pageOverrideCreated;
 elementDrag=null;
 if(changed){pendingCanvasGeometrySaveId=selectedElementId;}
 if(!changed&&!overrideCreated){
  history.pop();
  el("undoBtn").disabled=!history.length;
 }
 markDirty();
 inspectorNotice={type:"success",message:overrideCreated?"현재 페이지 전용 개체로 분리했습니다.":changed?"Canvas에서 변경한 개체 위치와 크기를 반영했습니다.":"개체를 선택했습니다."};
 render()
}

function monthlyMasterLabel(p=selectedPage()){
 return p.role==="monthly-back"?"모든 월력 뒷면":"모든 월력 앞면"
}
function canPromoteSelectedToMonthlyMaster(){
 const p=selectedPage(),item=sourceElement();
 if(!item||selectedElementScope!=="page"||!["monthly-front","monthly-back"].includes(p.role))return false;
 if(item.shadowOfMasterElementId)return false;
 const key=window.ACDLSharedScreenComposition.monthlyObjectKey(p,item);
 if(key&&!key.startsWith("added:"))return false;
 return matchingMonthlyObjectsFor(item).filter(other=>other!==item).length===0
}
function applySelectedMonthlySettings(kind){
 const item=sourceElement(),page=selectedPage();if(!item||!['monthly-front','monthly-back'].includes(page.role))return;
 if(inspectorDirty){showEditorToast('먼저 변경한 설정을 저장한 뒤 전체 월에 적용하세요.');return;}
 const fields=kind==='geometry'?['x','y','width','height','rotation']:['style','colors','fontSize','minFontSize','autoShrink','columns','fit','opacity','imageStyle','lockAspect','layoutPreset','showTitle','showWeekdayHeader','monthLabelStyle','memoLayout','lineCount','weekCount','showMemo','itemCount','yearlyColumns','linesPerMonth','monthLabelStyle','yearlyLayoutType','yearlyGroupSize','layoutType','scheduleLayoutType'];
 const matches=matchingMonthlyObjectsFor(item);
 if(matches.length<2&&page.role==="monthly-back"&&canPromoteSelectedToMonthlyMaster()){promoteSelectedToMonthlyMaster();return;}
 if(matches.length<2){showEditorToast('대응 개체를 하나로 구분할 수 없습니다. 선택한 개체의 설정은 유지됩니다.');return;}
 snapshot();
 for(const other of matches){
  if(other===item)continue;
  const graphicFields=kind==='style'&&item.type==='vector'?['flipX','flipY','shadow','shadowBlur','shadowColor','shadowX','shadowY']:kind==='style'&&item.type==='image-frame'?['frameType']:[];
  for(const key of [...fields,...graphicFields]){if(Object.hasOwn(item,key))other[key]=structuredClone(item[key]);else delete other[key];}
  if(kind==='style')window.ACDLPageObjectModel.copyImagePresentation(item,other);
 }
 if(kind==="style"&&item.type==="memo")window.ACDLSharedScreenComposition.propagateMemoHeadingStyle(project,page,item,matches);
 markDirty();render();showEditorToast(`저장된 ${kind==='geometry'?'배치':'스타일'}을 ${monthlyMasterLabel(page)}의 대응 개체에 적용했습니다. (${matches.length}개 개체)`);
}
function importedPageMonthTitle(page=selectedPage()){
 const model=window.ACDLProjectDocument,composition=window.ACDLSharedScreenComposition;
 const matches=composition.visibleObjectRefs(project,page).filter(item=>item.type==="text"&&["month-label","planner-month"].includes(item.role)&&model.isPageMonthBinding(item.binding)&&composition.monthlyObjectKey(page,item));
 return matches.length===1?matches[0]:null;
}
function applyPageMonthFormatToAll(item,format){
 const page=selectedPage(),composition=window.ACDLSharedScreenComposition;
 if(!item||!["monthly-front","monthly-back"].includes(page.role))return;
 const matches=composition.monthlyKeyMatches(project,page,item);
 if(!matches||matches.length<2){showEditorToast("대응하는 월 표시 개체를 찾을 수 없습니다.");return;}
 snapshot();
 const count=composition.applyMonthTextFormat(project,page,item,format);
 if(!count){history.pop();return;}
 markDirty();render();showEditorToast(`월 표시 형식을 ${monthlyMasterLabel(page)}에 적용했습니다. (${count}개 개체)`);
}
function memoTitleStylePanel(item,page){
 const heading=window.ACDLSharedScreenComposition.linkedMemoHeading(project,page,item);
 if(!heading&&(item.hideTitle||!["lines",undefined].includes(item.memoLayout)))return "";
 const style=(heading||item).style||{},fonts=window.ACDLFontCatalog.choices(style.fontFamily);
 return `<div class="section inspector-group"><div class="inspector-group-title"><span>메모 제목 글꼴과 글자</span></div>${heading?`<p class="hint">${v21Escape(heading.content||"")} · 월별 제목 내용은 유지됩니다.</p>`:""}
 <label>제목 글꼴<select id="memoTitleFont"><option value="">템플릿 기본 글꼴</option>${fonts.map(font=>`<option value="${escapeAttr(font)}" ${style.fontFamily===font?"selected":""}>${escapeAttr(font)}</option>`).join("")}</select></label>
 <div class="grid2"><label>제목 크기<input id="memoTitleSize" type="number" min="1" max="240" step=".5" value="${style.fontSize||18}"></label><label>제목 굵기<select id="memoTitleWeight">${[100,200,300,400,500,600,700,800,900].map(weight=>`<option value="${weight}" ${Number(style.fontWeight||500)===weight?"selected":""}>${weight}</option>`).join("")}</select></label></div>
 <div class="grid2"><label>제목 색<input id="memoTitleColor" type="color" value="${/^#[0-9a-f]{6}$/i.test(style.color||"")?style.color:"#17202e"}"></label><label>제목 정렬<select id="memoTitleAlign">${[["left","왼쪽"],["center","가운데"],["right","오른쪽"]].map(([v,l])=>`<option value="${v}" ${(style.textAlign||"left")===v?"selected":""}>${l}</option>`).join("")}</select></label></div>
 <button id="applyMemoTitleStyle" class="action">메모 제목 스타일 저장</button></div>`;
}
function memoLineStylePanel(item){
  if(!["lines",undefined].includes(item.memoLayout)||item.themeMemo)return "";
  const paint=window.ACDLPageObjectModel.memoLinePaint(item,item.hideTitle?"#d7dce5":"#cfd5df");
  const enabled=item.style?.background??!item.hideTitle;
  return `<div class="section inspector-group"><div class="inspector-group-title"><span>기록선과 배경</span></div>
  <div class="text-effect-group"><strong>기록선</strong><div class="grid2"><label>선 색상<input id="memoLineColor" type="color" value="${paint.lineColor}"></label><label>선 굵기 (px)<input id="memoLineWidth" type="number" min="0" max="8" step=".1" value="${paint.lineWidth}"></label><label>선 종류<select id="memoLineStyle">${[["solid","실선"],["dashed","파선"],["dotted","점선"],["none","없음"]].map(([v,l])=>`<option value="${v}" ${v===paint.lineStyle?"selected":""}>${l}</option>`).join("")}</select></label><label>선 불투명도 (%)<input id="memoLineOpacity" type="number" min="0" max="100" value="${paint.lineOpacity}"></label></div></div>
  <div class="text-effect-group"><strong>배경</strong><label><input id="memoBackground" type="checkbox" ${enabled?"checked":""}> 배경색 사용</label><div class="grid2"><label>배경색<input id="memoBackgroundColor" type="color" value="${paint.backgroundColor}"></label><label>불투명도 (%)<input id="memoBackgroundOpacity" type="number" min="0" max="100" value="${item.style?.backgroundOpacity??(item.hideTitle?100:93)}"></label></div></div>
  <button id="applyMemoLineStyle" class="action">기록선과 배경 저장</button></div>`;
 }
 function promoteSelectedToMonthlyMaster(){
 if(!canPromoteSelectedToMonthlyMaster())return;
 const p=selectedPage(),role=p.role,pageArr=pageElements(p),idx=pageArr.findIndex(x=>x.id===selectedElementId);
 if(idx<0)return;
 if(role==="monthly-back"){
  const source=pageArr[idx],compositionId=page=>page.schedulerLayout?.id||page.aiMonthBackComposition?.layoutId||"";
  const current=compositionId(p),basicId=current.startsWith("editor-basic-")?current.slice("editor-basic-".length):null,schedulerId=p.schedulerLayout?.id;
  const differing=(basicId||schedulerId)?monthlyPagesForRole(role).filter(page=>page.id!==p.id&&compositionId(page)!==current):[];
  if(differing.length&&!confirm(`다른 ${differing.length}개 월력 뒷면의 구성이 현재 면과 다릅니다. 개체 겹침을 방지하기 위해 해당 면의 구성을 현재 양식으로 교체한 후 새 개체를 추가할까요? 배경은 유지됩니다.`))return;
  snapshot();
  try{
   if(differing.length)window.ACDLSchedulerTemplateLayouts.applyBatch(project,differing,{basicId,layoutId:schedulerId,makeElement:aiMonthBackElement});
   const count=window.ACDLSharedScreenComposition.addMonthlyPageCopies(project,p,source);
   markDirty();render();showEditorToast(`${count}개 월력 뒷면에 새 개체를 추가했습니다. 각 월에서 독립적으로 편집할 수 있습니다.`);
  }catch(error){console.error("월력 개체 공통 추가 실패",error);showEditorToast("공통 개체를 추가하지 못했습니다: "+error.message);}
  return;
 }
 snapshot();
 const item=structuredClone(pageArr[idx]);
 const targetMasterId=role==="monthly-back"?"master.monthly.back":"master.monthly.front";
 project.template.masterElements[targetMasterId] ||= [];
 const inherited=item.shadowOfMasterElementId
  ?project.template.masterElements[targetMasterId].find(master=>master.id===item.shadowOfMasterElementId)
  :null;
 const sameRole=!inherited&&item.type==="semantic-object"&&item.role
  ?project.template.masterElements[targetMasterId].find(master=>master.type===item.type&&master.role===item.role)
  :null;
 if(inherited){
  for(const key of ["x","y","width","height"])inherited[key]=item[key];
  pageArr.splice(idx,1);
  selectedElementId=inherited.id;
 }else if(sameRole){
  const originalId=sameRole.id;
  Object.assign(sameRole,item,{id:originalId,masterRole:role,masterId:targetMasterId});
  delete sameRole.shadowOfMasterElementId;
  delete sameRole.originScope;
  pageArr.splice(idx,1);
  selectedElementId=originalId;
 }else{
  item.id=`${targetMasterId}.${item.type}.${Date.now()}`;
  delete item.shadowOfMasterElementId;
  delete item.originScope;
  item.masterRole=role;
  item.masterId=targetMasterId;
  pageArr.splice(idx,1);
  project.template.masterElements[targetMasterId].push(item);
  selectedElementId=item.id;
 }
 monthlyPagesForRole(role).forEach(page=>page.masterId=targetMasterId);
 selectedElementScope="master";
 const verification=verifyMonthlyMasterPropagation(role,selectedElementId);
 markDirty();
 inspectorNotice={
  type:verification.itemExists&&verification.matchingPages===verification.pageCount?"success":verification.itemExists?"info":"error",
  message:verification.itemExists&&verification.matchingPages===verification.pageCount
   ?`${verification.pageCount}개 ${role==="monthly-back"?"월력 뒷면":"월력 앞면"}에 공통 적용했습니다.`
    :`공통 개체를 저장했지만 ${verification.pageCount-verification.matchingPages}개 월에는 별도 편집이 있어 해당 월의 개체는 유지됩니다.`
 };
 render();
 showEditorToast(inspectorNotice.message)
}

function duplicateSelected(){
 const item=sourceElement();if(!item)return;const scope=selectedElementScope,arr=scope==="master"?masterElements():pageElements();snapshot();const copy=structuredClone(item);copy.id=`element.${item.type}.${Date.now()}`;if(["monthly-front","monthly-back"].includes(selectedPage()?.role)&&scope==="page")copy.monthlyObjectKey="added:"+copy.id;copy.x=Math.min(item.x+3,100-item.width);copy.y=Math.min(item.y+3,100-item.height);copy.zIndex=maxZ(scope)+1;arr.push(copy);selectedElementId=copy.id;render()
}
function deleteSelected(){
 const item=sourceElement();if(!item)return;snapshot();const arr=selectedElementScope==="master"?masterElements():pageElements();arr.splice(arr.findIndex(e=>e.id===selectedElementId),1);selectedElementId=null;selectedElementScope=null;render()
}
function elementInspectorPanels(){
 const item=sourceElement();
 const panels={content:"",design:"",layout:""};
 if(!item)return panels;
 const roleNames={"school-image":"학교 전경 이미지","year":"연도","school-name":"학교명","slogan":"학교 슬로건"};
 const roleName=item.type==="semantic-object"?semanticRoleLabel(item.role):roleNames[item.role];
 const head=`<div class="section element-inspector"><span class="layer-chip">${selectedElementScope==="master"?"선택한 공통 개체 · 연결된 페이지 적용":"선택한 개체 · 이 페이지에만 적용"}${roleName?" · "+roleName:""}</span>`;
 if(item.type==="semantic-object"){
  ensureSemanticTemplateData(item);
  const d=semanticData(item),draftImage=semanticImageDraftElementId===item.id?semanticImageDraft:null,previewImage=draftImage||d.image||"";
  let c=head+`<div class="template-help-card">이 개체에는 템플릿 선택 화면에서 보여줄 <strong>샘플 콘텐츠</strong>와 실제 학교 정보가 들어올 <strong>데이터 연결</strong>이 함께 저장됩니다.</div>`;
  c+=`<div class="inspector-group"><div class="inspector-group-title"><span>샘플 콘텐츠</span><span class="sample-badge">TEMPLATE SAMPLE</span></div>`;
  if(item.role!=="school-motto")c+=`<label>${semanticRoleLabel(item.role)} 샘플 이미지</label><div class="semantic-image-preview">${previewImage?`<img src="${previewImage}" alt="${semanticRoleLabel(item.role)} 샘플 이미지">`:"샘플 이미지를 선택하세요."}</div><button id="replaceSemanticImage" class="action secondary">${previewImage?"샘플 이미지 교체":"샘플 이미지 선택"}</button>`;
  if(item.role!=="school-logo"&&item.layoutPreset!=="image-only"){
   c+=`<label>${item.role==="school-song"?"샘플 교가 제목":"샘플 명칭"}<input id="semanticName" value="${d.name||""}"></label>`;
   c+=`<label>${item.role==="school-song"?"샘플 작사·작곡/설명":"샘플 설명"}<textarea id="semanticDescription" rows="4">${d.description||""}</textarea></label>`;
  }
  c+=`<button id="applySemanticSample" class="action">샘플 콘텐츠 저장</button></div>`;
  c+=`<div class="inspector-group"><div class="inspector-group-title"><span>데이터 연결</span><span class="${item.bindingEnabled?"binding-badge":"fixed-badge"}">${item.bindingEnabled?"BOUND DATA":"FIXED"}</span></div><label>개체 동작<select id="semanticBindingMode"><option value="bound" ${item.bindingEnabled?"selected":""}>실제 학교 데이터와 연결</option><option value="fixed" ${!item.bindingEnabled?"selected":""}>고정 콘텐츠로 사용</option></select></label><label>연결 대상<select id="semanticBindingPath"><option value="${defaultBindingForRole(item.role)}">${semanticRoleLabel(item.role)} · ${defaultBindingForRole(item.role)}</option></select></label><div class="binding-path">${item.bindingEnabled?(item.binding||defaultBindingForRole(item.role)):"Binding 없음 — 샘플 콘텐츠가 최종 콘텐츠로 유지됩니다."}</div><label class="inline-check"><input id="semanticFallback" type="checkbox" ${item.fallbackToSample!==false?"checked":""}><span>실제 학교 데이터가 없으면 샘플 콘텐츠 표시</span></label><button id="applySemanticBinding" class="action">데이터 연결 저장</button></div></div>`;
  panels.content=c;
  let dsg=head+`<div class="inspector-group"><div class="inspector-group-title"><span>레이아웃과 스타일</span><small>표현 방식</small></div>`;
  if(item.layoutPreset!=="image-only"&&!["school-logo","school-motto"].includes(item.role))dsg+=`<label>내부 배치<select id="semanticLayout"><option value="image-top" ${item.layoutPreset==="image-top"?"selected":""}>이미지 위 · 설명 아래</option><option value="image-left" ${item.layoutPreset==="image-left"?"selected":""}>이미지 왼쪽 · 설명 오른쪽</option></select></label>`;
  if(item.layoutPreset!=="image-only")dsg+=`<div class="grid2"><label>제목 크기<input id="semanticTitleSize" type="number" min="8" max="60" value="${item.style?.titleSize||18}"></label><label>설명 크기<input id="semanticDescriptionSize" type="number" min="7" max="32" value="${item.style?.descriptionSize||11}"></label></div><label>텍스트 정렬<select id="semanticTextAlign"><option value="left" ${item.style?.textAlign==="left"?"selected":""}>왼쪽</option><option value="center" ${item.style?.textAlign==="center"?"selected":""}>가운데</option><option value="right" ${item.style?.textAlign==="right"?"selected":""}>오른쪽</option></select></label>`;
  if(item.role==="school-building")dsg+=softEdgeFields(item.style?.softEdgePt);
  dsg+=`<button id="applySemanticTemplate" class="action">레이아웃·스타일 저장</button></div></div>`;
  panels.design=item.layoutPreset==="image-only"&&item.role!=="school-building"?"":dsg;
 }else if(item.type==="text"){
  const boundText=!!item.binding,resolvedText=resolveTextContent(item,selectedPage());
  const yearFormat=item.role==="yearly-plan-month"?`<label>자동 월 표시 형식<select id="elemPlanMonthStyle"><option value="number-en" ${item.planMonthLabelStyle!=="number-ko"?"selected":""}>3 MAR</option><option value="number-ko" ${item.planMonthLabelStyle==="number-ko"?"selected":""}>3월</option></select></label>`:item.binding==="calendar.year"?`<label>연도 형식<select id="elemYearFormat">${item.format==="year-scheduler-title"?'<option value="year-scheduler-title" selected>연도 + 스케줄러 제목</option>':""}<option value="year-plain" ${!item.format||item.format==="year-plain"?"selected":""}>${escapeAttr(String(project.settings.year||2027))}</option><option value="year-ko" ${item.format==="year-ko"?"selected":""}>${escapeAttr(String(project.settings.year||2027))}년</option><option value="academic-year" ${item.format==="academic-year"?"selected":""}>${escapeAttr(String(project.settings.year||2027))}학년도</option><option value="year-range" ${item.format==="year-range"?"selected":""}>${escapeAttr(String(project.settings.year||2027))}–${Number(project.settings.year||2027)+1}</option></select></label>`:"";
  const monthModel=window.ACDLProjectDocument,monthBound=monthModel.isPageMonthBinding(item.binding),monthPage=selectedPage();
  const chosenMonthFormat=monthModel.monthTextFormats.includes(item.format)?item.format:
   monthModel.inferPageMonthFormat(item.content,monthPage?.calendarMonth,monthPage?.calendarYear)||"month-ko";
  const monthFormatField=`<label id="elemMonthFormatField" ${monthBound?"":'hidden style="display:none"'}>월 표시 형식<select id="elemMonthFormat" ${monthBound?"":"disabled"}>${monthModel.monthTextFormats.map(format=>`<option value="${format}" ${chosenMonthFormat===format?"selected":""}>${v21Escape(monthModel.pageMonthText({binding:"calendar.currentMonth",format},{calendarMonth:4,calendarYear:2027}))}</option>`).join("")}</select></label>`;
  const contactOptions=window.ACDLPageObjectModel.schoolContactItems(project.book.school,{contactLayout:"inline-website"});
  const currentContactLayout=window.ACDLPageObjectModel.contactLayout(item.contactLayout);
  const adjacentParts=selectedElementScope==="page"?window.ACDLPageObjectModel.adjacentTextParts(pageElements(),item):[];
  const contactSelectionHTML=`<div id="elemContactOptions" ${item.binding==="school.contacts"?"":'hidden style="display:none"'}><label>연락처 줄 배치<select id="elemContactLayout">${[["flow","자동 줄바꿈"],["inline","한 줄"],["inline-website","한 줄 · 홈페이지 포함"],["stacked-website","두 줄 · 홈페이지 포함"]].map(([key,label])=>`<option value="${key}" ${key===currentContactLayout?"selected":""}>${label}</option>`).join("")}</select></label><div class="inspector-group-title"><span>표시할 연락처 항목</span></div><div class="contact-choice-actions"><button type="button" id="elemContactsAll">전체 선택</button><button type="button" id="elemContactsNone">해제</button></div><div class="contact-choice-list">${contactOptions.map((c,i)=>`<label class="contact-choice" data-contact-kind="${c.kind}"><input id="elemContactChoice${i}" type="checkbox" data-contact-choice="${v21Escape(c.id)}" ${!Array.isArray(item.contactSelection)||item.contactSelection.includes(c.id)?"checked":""}><span><strong>${v21Escape(c.label)}</strong><small>${v21Escape(c.value)}</small></span></label>`).join("")||'<p class="hint">등록된 연락처가 없습니다.</p>'}</div><p class="hint">선택한 개체에만 등록 순서대로 표시합니다. 학교 정보는 삭제하지 않습니다.</p></div>`;
  panels.content=head+`<label>표시 방식<select id="elemTextBinding"><option value="" ${!item.binding?"selected":""}>고정 텍스트 · 아래 입력값 표시</option><option value="school.name" ${item.binding==="school.name"&&item.format!=="school-song-title"?"selected":""}>학교 이름과 연결</option><option value="school-name-song" ${item.binding==="school.name"&&item.format==="school-song-title"?"selected":""}>학교명 + 교가</option><option value="school.profile.tree.name" ${item.binding==="school.profile.tree.name"?"selected":""}>교목 이름과 연결</option><option value="school.profile.flower.name" ${item.binding==="school.profile.flower.name"?"selected":""}>교화 이름과 연결</option><option value="school.englishName" ${item.binding==="school.englishName"?"selected":""}>영문 학교명과 연결</option><option value="school.slogan" ${item.binding==="school.slogan"?"selected":""}>슬로건과 연결</option><option value="school.address" ${item.binding==="school.address"?"selected":""}>학교 주소와 연결</option><option value="school.website" ${item.binding==="school.website"?"selected":""}>홈페이지와 연결</option><option value="school.contacts" ${item.binding==="school.contacts"?"selected":""}>연락처 목록과 연결</option><option value="school.profile.motto.description" ${item.binding==="school.profile.motto.description"?"selected":""}>교훈과 연결</option><option value="school.profile.tree.description" ${item.binding==="school.profile.tree.description"?"selected":""}>교목 설명과 연결</option><option value="school.profile.flower.description" ${item.binding==="school.profile.flower.description"?"selected":""}>교화 설명과 연결</option><option value="school.profile.song.description" ${item.binding==="school.profile.song.description"?"selected":""}>교가 정보와 연결</option><option value="calendar.year" ${item.binding==="calendar.year"?"selected":""}>달력 연도와 연결</option><option value="calendar.currentMonth" ${monthBound?"selected":""}>현재 페이지 월과 연결</option></select></label>${yearFormat}${monthFormatField}${contactSelectionHTML}<label>${boundText?"데이터가 없을 때 표시할 대체 텍스트":"표시할 텍스트"}<textarea id="elemText" rows="4">${v21Escape(item.content||"")}</textarea></label>${boundText?`<div class="binding-path">현재 화면 표시: ${v21Escape(resolvedText||"연결 데이터 없음")}</div><div class="hint">연결된 프로젝트 데이터가 우선이며, 위 문구는 연결 데이터가 없을 때만 표시됩니다.</div>`:`<div class="hint">입력한 문구가 편집 화면과 출력물에 그대로 표시됩니다.</div>`}<button id="applyTextContent" class="action">표시 방식·텍스트 저장</button>${!boundText?`<div class="inspector-group"><div class="inspector-group-title">부분 글꼴</div><p class="hint">먼저 위 문구를 드래그해 선택한 뒤 글꼴과 크기를 지정하세요.</p><label>글꼴<select id="elemRunFamily">${window.ACDLFontCatalog.choices(item.style?.fontFamily).map(font=>`<option value="${escapeAttr(font)}" ${font===item.style?.fontFamily?"selected":""}>${escapeAttr(font)}</option>`).join("")}</select></label><div class="grid2"><label>크기<input id="elemRunSize" type="number" min="1" max="240" step=".5" value="${item.style?.fontSize||18}"></label><label>색상<input id="elemRunColor" type="color" value="${/^#[0-9a-f]{6}$/i.test(item.style?.color||"")?item.style.color:"#17202e"}"></label></div><button id="applyTextRun" class="action">선택한 글자에 적용</button><button id="clearTextRun" class="action secondary">선택한 글자 스타일 해제</button>${adjacentParts.length?`<p class="hint">${v21Escape(adjacentParts.map(e=>e.content).join(""))}</p><button id="mergeAdjacentText" class="action secondary">인접 문구 ${adjacentParts.length}개를 하나로 합치기</button>`:""}</div>`:""}</div>`;
  const s=item.style||{},decoration=String(s.textDecoration||"");
  panels.design=head+`${item.themeYearStyle||item.themeYearArtwork?'<p class="hint">시안 연도 장식은 글꼴·스타일을 저장하면 편집 가능한 일반 텍스트로 전환됩니다.</p>':""}<div class="inspector-group"><div class="inspector-group-title"><span>글꼴과 글자</span></div><div class="text-effect-group"><strong>글꼴과 색상</strong><label>글꼴<select id="elemFontFamily"><option value="" ${!s.fontFamily?"selected":""}>템플릿 기본 글꼴</option>${window.ACDLFontCatalog.choices(s.fontFamily).map(font=>`<option value="${escapeAttr(font)}" ${s.fontFamily===font?"selected":""}>${escapeAttr(font)}</option>`).join("")}</select></label><div class="grid2"><label>글자 크기<input id="elemFontSize" type="number" min="1" max="240" step=".5" value="${s.fontSize||18}"></label><label>글자 굵기<select id="elemFontWeight">${[100,200,300,400,500,600,700,800,900].map(weight=>`<option value="${weight}" ${Number(s.fontWeight||400)===weight?"selected":""}>${weight}${weight===400?" · 보통":weight===700?" · 굵게":""}</option>`).join("")}</select></label></div><div class="grid2"><label>글자색<input id="elemColor" type="color" value="${s.color||"#17202e"}"></label><label>불투명도<input id="elemOpacity" type="number" min="0" max="1" step=".05" value="${s.opacity??1}"></label></div></div><div class="text-effect-group"><strong>글자 효과</strong><div class="text-style-toggles" role="group" aria-label="글자 효과"><label class="style-toggle"><input id="elemItalic" type="checkbox" ${s.fontStyle==="italic"?"checked":""}><span>기울임</span></label><label class="style-toggle"><input id="elemUnderline" type="checkbox" ${decoration.includes("underline")?"checked":""}><span>밑줄</span></label><label class="style-toggle"><input id="elemStrike" type="checkbox" ${decoration.includes("line-through")?"checked":""}><span>취소선</span></label></div></div><div class="text-effect-group"><strong>정렬과 간격</strong><div class="grid2"><label>가로 정렬<select id="elemAlign"><option value="left" ${s.textAlign==="left"?"selected":""}>왼쪽</option><option value="center" ${s.textAlign==="center"?"selected":""}>가운데</option><option value="right" ${s.textAlign==="right"?"selected":""}>오른쪽</option><option value="justify" ${s.textAlign==="justify"?"selected":""}>양쪽</option><option value="distributed" ${s.textAlign==="distributed"?"selected":""}>균등 분할</option></select></label><label>세로 정렬<select id="elemVerticalAlign"><option value="top" ${!s.verticalAlign||s.verticalAlign==="top"?"selected":""}>위</option><option value="middle" ${s.verticalAlign==="middle"?"selected":""}>가운데</option><option value="bottom" ${s.verticalAlign==="bottom"?"selected":""}>아래</option></select></label><label>자간(px)<input id="elemLetterSpacing" type="number" min="-20" max="100" step=".1" value="${s.letterSpacing||0}"></label><label>행간<input id="elemLineHeight" type="number" min=".5" max="4" step=".05" value="${s.lineHeight||1.2}"></label></div></div><div class="text-effect-group"><div class="text-effect-heading"><strong>배경</strong><label class="style-toggle"><input id="elemBackground" type="checkbox" aria-label="배경 표시" ${s.background?"checked":""}><span>표시</span></label></div><label>배경색<input id="elemBackgroundColor" type="color" value="${s.backgroundColor||"#ffffff"}"></label></div><div class="text-effect-group"><strong>외곽선</strong><label>위치<select id="elemStrokeAlignment"><option value="center" ${s.strokeAlignment!=="outside"?"selected":""}>가운데</option><option value="outside" ${s.strokeAlignment==="outside"?"selected":""}>바깥쪽</option></select></label><div class="grid2"><label>두께(px)<input id="elemStrokeWidth" type="number" min="0" max="10" step=".1" value="${s.strokeWidth??s.textStrokeWidth??0}"></label><label>색상<input id="elemStrokeColor" type="color" value="${s.strokeColor??s.textStrokeColor??"#ffffff"}"></label></div></div><div class="text-effect-group"><div class="text-effect-heading"><strong>그림자</strong><label class="style-toggle"><input id="elemShadow" type="checkbox" aria-label="그림자 표시" ${s.shadow?"checked":""}><span>표시</span></label></div><div class="grid2"><label>X(px)<input id="elemShadowX" type="number" min="-50" max="50" step=".5" value="${s.shadowX||0}"></label><label>Y(px)<input id="elemShadowY" type="number" min="-50" max="50" step=".5" value="${s.shadowY||0}"></label><label>흐림(px)<input id="elemShadowBlur" type="number" min="0" max="50" step=".5" value="${s.shadowBlur||0}"></label><label>색상<input id="elemShadowColor" type="color" value="${s.shadowColor||"#000000"}"></label></div></div><button id="applyElementStyle" class="action">텍스트 스타일 적용</button></div></div>`;
 }else if(item.type==="monthly-quote"){
  const q=monthlyQuoteForPage(selectedPage()),monthLabel=selectedPage()?.calendarMonth?`${selectedPage().calendarMonth}월`:"현재 월";
  panels.content=head+`<div class="template-help-card"><strong>${monthLabel} 문구</strong>만 수정됩니다. 다른 달의 명언과 Master 배치·스타일은 그대로 유지됩니다.</div><label>제목<input id="quoteTitle" value="${escapeAttr(q.title||"이 달의 명언")}"></label><label>한글 명언<textarea id="quoteKo" rows="4">${v21Escape(q.quoteKo||"")}</textarea></label><label>영문 원문·번역<textarea id="quoteEn" rows="4">${v21Escape(q.quoteEn||"")}</textarea></label><label>출처<input id="quoteSource" value="${escapeAttr(q.source||"")}"></label><button id="applyMonthlyQuoteContent" class="action">${monthLabel} 명언 저장</button></div>`;
  const s=item.style||{};
  panels.design=head+`<div class="grid2"><label>제목 크기<input id="quoteTitleSize" type="number" min="7" max="48" value="${s.titleSize||13}"></label><label>한글 크기<input id="quoteKoSize" type="number" min="8" max="72" value="${s.quoteKoSize||18}"></label><label>영문 크기<input id="quoteEnSize" type="number" min="6" max="48" value="${s.quoteEnSize||10}"></label><label>출처 크기<input id="quoteSourceSize" type="number" min="6" max="36" value="${s.sourceSize||9}"></label></div><label>정렬<select id="quoteAlign"><option value="left" ${s.textAlign==="left"?"selected":""}>왼쪽</option><option value="center" ${s.textAlign!=="left"&&s.textAlign!=="right"?"selected":""}>가운데</option><option value="right" ${s.textAlign==="right"?"selected":""}>오른쪽</option></select></label><div class="grid2"><label>본문 색<input id="quoteColor" type="color" value="${s.color||"#17202e"}"></label><label>제목 색<input id="quoteAccentColor" type="color" value="${s.accentColor||"#315e9e"}"></label><label>보조 색<input id="quoteSecondaryColor" type="color" value="${s.secondaryColor||"#667085"}"></label><label>항목 간격<input id="quoteItemGap" type="number" min="0" max="40" value="${s.itemGap||7}"></label></div><button id="applyMonthlyQuoteStyle" class="action">명언 공통 스타일 저장</button></div>`;
 }else if(item.type==="memo"){
  const layout=item.memoLayout||"lines";
  if(layout==="monthly-scheduler"||layout==="yearly-grid"&&item.style?.structuredPlanner){panels.content=head+`<p class="hint">달력 연도와 페이지의 월에 연결된 표준 계획표입니다. 스타일 탭에서 양식과 기록 영역을 수정합니다.</p></div>`;panels.design=head+"</div>";}else panels.content=head+`<label>개체 유형<select id="memoLayout">${["month-writing-grid","habit-tracker"].includes(layout)?`<option value="${layout}" selected>${layout==="month-writing-grid"?"날짜별 메모 격자":"일일 기록표"}</option>`:""}<option value="lines" ${layout==="lines"?"selected":""}>자유 메모</option><option value="goal" ${layout==="goal"?"selected":""}>월 목표</option><option value="weekly" ${layout==="weekly"?"selected":""}>주간 계획</option><option value="checklist" ${layout==="checklist"?"selected":""}>할 일</option><option value="weekly-columns" ${layout==="weekly-columns"?"selected":""}>주간 · 월~일 세로 7칸</option><option value="striped-checklist" ${layout==="striped-checklist"?"selected":""}>줄무늬 체크리스트</option><option value="split-notes" ${layout==="split-notes"?"selected":""}>메모 · 하단 색면</option><option value="daily-plan" ${layout==="daily-plan"?"selected":""}>자기주도계획표 · 두 단 날짜형</option><option value="yearly-grid" ${layout==="yearly-grid"?"selected":""}>Yearly Plan · 월별 격자</option></select></label><label>제목<input id="widgetTitle" value="${item.title||"메모"}"></label>${layout==="weekly"?`<label>주차 수<input id="memoWeekCount" type="number" min="1" max="5" value="${item.weekCount||5}"></label><label><input id="memoShowMemo" type="checkbox" ${item.showMemo!==false?"checked":""} style="width:auto;height:auto"> 마지막 칸을 MEMO로 사용</label>`:["checklist","striped-checklist"].includes(layout)?`<label>할 일 행 수<input id="memoItemCount" type="number" min="1" max="20" value="${item.itemCount||9}"></label>`:layout==="lines"?`<label>줄 수<input id="memoLineCount" type="number" min="0" max="20" value="${item.lineCount??8}"></label>`:layout==="yearly-grid"?`<div class="grid2"><label>열 수<input id="memoYearlyColumns" type="number" min="2" max="6" value="${item.yearlyColumns||4}"></label><label>월별 밑줄 수<input id="memoLinesPerMonth" type="number" min="0" max="12" value="${item.linesPerMonth??4}"></label></div><label>월 표시<select id="memoMonthLabelStyle"><option value="number-en" ${item.monthLabelStyle!=="number-ko"?"selected":""}>3 MAR</option><option value="number-ko" ${item.monthLabelStyle==="number-ko"?"selected":""}>3월</option></select></label>`:""}<div class="hint">월력 뒷면 Master에서 설정하면 12개월에 공통 적용됩니다. 사용자 서비스에서는 이 구조와 제목을 편집할 수 없습니다.</div><button id="applyMemoWidget" class="action">플래너 설정 적용</button></div>`;
 }
 else if(item.type==="monthly-schedule")panels.content=head+`<label>일정 제목<input id="widgetTitle" value="${item.title||"이달의 일정"}"></label><label>최대 표시 일정<input id="scheduleMaxItems" type="number" min="1" max="30" value="${item.maxItems||10}"></label><button id="applyScheduleWidget" class="action">일정 설정 적용</button></div>`;
 else if(item.type==="year-calendar"){
  const annualStyle=item.style||{};
  const split=item.monthLabelStyle==="number-en";
  const brand=item.style?.annualPresentation==="number-led";
  const titleSize=annualStyle.monthLabelSize??annualStyle.titleSize??10;
  const titleFont=annualStyle.monthFontFamily||annualStyle.fontFamily;
  const number=(id,label,value,min,max,step=".5")=>`<label>${label}<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  const color=(id,label,value)=>`<label>${label}<input id="${id}" type="color" value="${escapeAttr(value)}"></label>`;
  const select=(id,label,value,options)=>`<label>${label}<select id="${id}">${options.map(([key,label])=>`<option value="${escapeAttr(key)}" ${String(key)===String(value)?"selected":""}>${escapeAttr(label)}</option>`).join("")}</select></label>`;
  const typography=(id,label,font,size,min,max)=>select(id+"Font",label+" 글꼴",font||"",[["","기본 글꼴"],...window.ACDLFontCatalog.choices(font).map(name=>[name,name])])+number(id+"Size",label+" 크기",size,min,max,".01");
  const group=(label,fields)=>`<fieldset class="inspector-group"><legend>${label}</legend>${fields}</fieldset>`;
  const legacyRules=annualLegacyRules(item);
  const rule=annualStyle.monthTitleRule|| (legacyRules.length?{mode:"accent",color:"#7f91b5",width:.3,accentColor:"#ef85a6",accentWidth:.65,accentLength:15}:{});
  const start=Number(item.startMonth||project.settings.startMonth||1);
  const year=Number(project.settings.year);
  const last=start+Math.max(1,Math.min(12,Number(item.monthCount)||12))-2;
  panels.content=head+`<fieldset class="inspector-group"><legend>표시 기간</legend>${select("yearCalendarPeriodMode","표시 기간",item.periodMode||"annual",[["annual","연력 · 시작월 기준"],["three-month","이전·현재·다음 월"]])}${select("yearCalendarYearOffset","연도",item.yearOffset||0,[[0,"기준 연도"],[1,"다음 연도"]])}${select("yearCalendarStartMonth","시작월",item.startMonth||"",[["","학사연도 시작월 따르기"],...Array.from({length:12},(_,i)=>[i+1,(i+1)+"월"])])}${select("yearCalendarMonthLabel","월 표시",item.monthLabelStyle||"year-month-ko",[["year-month-ko","한글 월"],["number-en","숫자 + 영문"],["english-only","영문 월"]])}${select("yearCalendarPresentation","날짜 표현",item.style?.annualPresentation||"standard",[["standard","기본"],["number-led","큰 날짜 · 숫자 중심"]])}${select("yearCalendarEmphasis","3개월 강조",item.style?.currentMonthEmphasis||"equal",[["equal","동일"],["current","현재 월 배경 강조"]])}${select("yearCalendarAdjacent","다른 달 날짜",item.showAdjacentMonths===false?"hide":"show",[["show","표시"],["hide","숨김"]])}</fieldset><button id="applyYearCalendarContent" class="action">표시 기간 저장</button></div>`;
  const layout=group("연력 배치",(!["vertical-three-month-groups","horizontal-four-month-groups"].includes(item.layoutType)?select("yearCalendarColumns","배열",item.columns||4,Array.from({length:6},(_,index)=>[index+1,`${index+1}열 × ${Math.ceil((item.periodMode==="three-month"?3:Number(item.monthCount)||12)/(index+1))}행`])):"")+select("yearCalendarRowsMode","월별 주 수",item.rowsMode||"inherit",[["inherit","월력 설정 따름"],["adaptive","월별 자동 · 5/6주"],["5","항상 5주"],["6","항상 6주"]])+`<div class="grid2">${number("yearCalendarColumnGap","월 사이 가로 간격",annualStyle.columnGap??8,0,100)}${number("yearCalendarRowGap","월 사이 세로 간격",annualStyle.rowGap??8,0,100)}</div><button id="applyYearCalendarLayout" class="action">연력 배치 저장</button>`);
  const heading=group("월 제목",(split?typography("yearNumber","숫자 월",annualStyle.monthNumberFontFamily||titleFont,annualStyle.monthNumberSize??titleSize,3,100)+typography("yearEnglish","영문 월",annualStyle.monthEnglishFontFamily||titleFont,annualStyle.monthEnglishSize??titleSize,3,100):typography("yearMonth","월 제목",titleFont,titleSize,5,40))+color("yearMonthColor","월 제목 글자색",annualStyle.primary||annualStyle.dateColor||"#293878")+`<button id="applyYearCalendarTitle" class="action">월 제목 저장</button>`);
  const divider=group("월 제목 구분선",(legacyRules.length?'<label class="inline-check"><input id="yearReplaceLegacyRules" type="checkbox"> 기존 장식선을 연력 구분선으로 전환</label>':"")+select("yearRuleMode","표시",rule.mode||"none",[["none","없음"],["line","기본선"],["accent","기본선 + 강조선"]])+`<div class="grid2">${color("yearRuleColor","기본선 색",rule.color||"#7f91b5")}${number("yearRuleWidth","기본선 두께 (mm)",rule.width??.3,.05,3,".05")}${color("yearAccentColor","강조선 색",rule.accentColor||"#ef85a6")}${number("yearAccentWidth","강조선 두께 (mm)",rule.accentWidth??.65,.05,3,".05")}</div>`+number("yearAccentLength","강조선 길이 (%)",rule.accentLength??15,1,100,1)+number("yearRuleOffset","월 제목 기준 구분선 이동 (mm)",rule.offset??0,-5,5,.1)+'<p class="hint">0은 기존 위치입니다. 음수는 위로, 양수는 아래로 이동합니다.</p>'+`<button id="applyYearCalendarRule" class="action">구분선 저장</button>`);
  const days=group("날짜와 격자",typography("yearDay","날짜",annualStyle.dateFontFamily||annualStyle.fontFamily,annualStyle.dateSize??(brand?32:7),3,36)+(brand?typography("yearWeekday","요일",annualStyle.weekdayFontFamily||annualStyle.fontFamily,annualStyle.weekdaySize??8,3,36):"")+`<div class="grid2">${color("yearDayColor","평일 글자색",annualStyle.dateColor||"#293878")}${color("yearSaturdayColor","토요일 색",annualStyle.saturday||"#4777bd")}${color("yearSundayColor","일요일·공휴일 색",annualStyle.sunday||"#ef3340")}${color("yearGridColor","격자 선색",annualStyle.lineColor||"#d8dbe2")}</div>`+(item.periodMode==="three-month"?color("yearCurrentMonthBackground","현재 월 배경색",annualStyle.currentMonthBackground||"#ffffff")+number("yearCurrentMonthBackgroundOpacity","현재 월 배경 불투명도 (%)",annualStyle.currentMonthBackgroundOpacity??85,0,100,1):"")+select("yearGridStyle","날짜 격자",annualStyle.dayGridStyle||"none",[["none","격자선 없음"],["boxes","독립 박스"],["underline","독립 밑줄"]])+`<button id="applyYearCalendarDays" class="action">날짜와 격자 저장</button>`);
  panels.design=head+layout+heading+divider+days+"</div>";
  if(item.academicPoster){
   const count=Number(item.monthCount)||12,offset=Number(item.posterMonthOffset)||0;
   panels.content=head+`<div class="hint">벽보형 월력 · 학교 일정 자동 연결</div><label>표시 범위<input disabled value="${count}개월 · 시작월부터 ${offset+1}~${offset+count}번째 월"></label><p class="hint">연도·시작 월은 템플릿 기본 설정에 연결됩니다. 일정은 일정 등록에서 입력합니다.</p></div>`;
   panels.design=head+`<details class="poster-inspector-section" open><summary>월력 배치와 격자</summary><label>월력 배치<select id="yearCalendarColumns">${(count===6?[2,3]:[3,4,6]).map(c=>`<option value="${c}" ${item.columns===c?'selected':''}>${c}열 × ${Math.ceil(count/c)}행</option>`).join('')}</select></label><label>월별 주 수<select id="yearCalendarRowsMode"><option value="adaptive" ${item.rowsMode!=='6'?'selected':''}>월별 자동 · 5/6주</option><option value="6" ${item.rowsMode==='6'?'selected':''}>항상 6주</option></select></label><div class="grid2"><label>가로 간격<input id="yearCalendarColumnGap" type="number" min="0" max="100" value="${item.style?.columnGap??14}"></label><label>세로 간격<input id="yearCalendarRowGap" type="number" min="0" max="100" value="${item.style?.rowGap??16}"></label></div><label>날짜 격자<select id="posterGridStyle"><option value="open" ${item.posterGridStyle!=='boxed'?'selected':''}>가로 구분선</option><option value="boxed" ${item.posterGridStyle==='boxed'?'selected':''}>날짜 칸 격자</option></select></label></details><details class="poster-inspector-section"><summary>월별 제목바 색상</summary><label>월 제목바 색 변화<select id="posterColorMode"><option value="monthly" ${item.posterColorMode!=='rows'?'selected':''}>월별 색상</option><option value="rows" ${item.posterColorMode==='rows'?'selected':''}>같은 행에 같은 색상</option></select></label><div class="grid2">${Array.from({length:count},(_,index)=>{const month=((Number(project.settings.startMonth||1)-1+offset+index)%12)+1,palette=item.posterColors||['#e9bccb','#b3d3e5','#b9d6c2','#cfc2df'];return `<label>${month}월 제목바<input type="color" id="posterMonthColor-${month}" value="${escapeAttr(item.posterMonthColors?.[String(month)]||palette[index%palette.length])}"></label>`;}).join('')}</div></details><details class="poster-inspector-section"><summary>글자 크기</summary><div class="grid2"><label>월 제목 크기<input id="posterTitleSize" type="number" min="10" max="60" value="${item.style?.titleSize||24}"></label><label>날짜 크기<input id="posterDateSize" type="number" min="8" max="40" value="${item.style?.dateSize||15}"></label><label>일정 크기<input id="posterEventSize" type="number" min="4" max="24" step="0.5" value="${item.posterEventSize||6}"></label><label>상세 목록 크기<input id="posterListSize" type="number" min="4" max="24" step="0.5" value="${item.posterListSize||7.5}"></label></div></details><details class="poster-inspector-section"><summary>공공 달력 정보</summary><label>공휴일·기념일·음력·절기 배치<select id="posterReferenceLayout">${[['inherit','탁상형 공통 설정 따름'],['basic-1','기본형 1 · 음력·절기 옆 / 기념일 아래'],['basic-2','기본형 2 · 기념일 옆 / 음력·절기 아래'],['below','날짜 하단 정리형'],['beside','날짜 옆 정리형']].map(([key,label])=>`<option value="${key}" ${(item.posterReferenceLayout||'inherit')===key?'selected':''}>${label}</option>`).join('')}</select></label><label>부가정보 크기<input id="posterReferenceSize" type="number" min="2" max="24" step=".5" value="${item.posterReferenceSize||5}"></label><p class="hint">표시 여부는 템플릿 기본 설정을 따릅니다. 공휴일은 빨간색, 기념일·절기·음력은 날짜색 또는 지정색을 사용합니다.</p><div class="grid2">${[['anniversaries','기념일'],['solarTerms','절기'],['lunars','음력']].map(([key,label])=>{const color=project.template.masters.calendar.calendarLayout?.referenceColors?.[key]||{};return `<label>${label} 색 기준<select id="posterRefMode-${key}"><option value="inherit" ${color.mode!=='custom'?'selected':''}>날짜색 따름</option><option value="custom" ${color.mode==='custom'?'selected':''}>지정색</option></select></label><label>${label} 지정색<input type="color" id="posterRefColor-${key}" value="${escapeAttr(color.color||'#667085')}"></label>`}).join('')}</div></details><details class="poster-inspector-section"><summary>학사일정 표시</summary><label>일정 표시<select id="posterShowList"><option value="false" ${item.posterShowList===false?'selected':''}>날짜 칸과 기간 색 띠</option><option value="true" ${item.posterShowList!==false?'selected':''}>날짜 칸 + 하단 상세 목록</option></select></label></details><button id="applyPosterCalendarDesign" class="action">벽보형 월력 설정 적용</button><div class="hint">이 페이지의 월력 영역에 적용합니다. 페이지 순서와 월 배정은 유지됩니다.</div></div>`;
  }
 }else if(item.type==="month-date-strip"){
  panels.content=head+`<label>월 연결<select id="dateStripMonthSource"><option value="page" ${item.monthSource!=="fixed"?"selected":""}>현재 페이지 월 자동 연결</option><option value="fixed" ${item.monthSource==="fixed"?"selected":""}>연·월 직접 선택</option></select></label><div class="grid2"><label>연도<input id="dateStripYear" type="number" value="${item.year||project.settings.year}"></label><label>월<input id="dateStripMonth" type="number" min="1" max="12" value="${item.month||project.settings.startMonth||1}"></label></div><label><input id="dateStripShowWeekday" type="checkbox" ${item.showWeekday!==false?"checked":""} style="width:auto;height:auto"> 요일(SMTWTFS) 표시</label><label><input id="dateStripShowDate" type="checkbox" ${item.showDate!==false?"checked":""} style="width:auto;height:auto"> 일자 표시</label><button id="applyDateStripContent" class="action">날짜 띠 콘텐츠 저장</button></div>`;
  panels.design=head+`<label>띠력 스타일<select id="dateStripStyle"><option value="weekday-grid" ${!["editorial-inline","editorial-two-row","editorial-large-month"].includes(item.style?.stripStyle)?"selected":""}>요일·날짜 두 줄 격자</option><option value="editorial-inline" ${item.style?.stripStyle==="editorial-inline"?"selected":""}>연월 제목 + 한 줄 날짜</option><option value="editorial-two-row" ${item.style?.stripStyle==="editorial-two-row"?"selected":""}>연월 제목 + 요일·날짜 두 줄</option><option value="editorial-large-month" ${item.style?.stripStyle==="editorial-large-month"?"selected":""}>큰 월 표시 + 두 줄 날짜</option></select></label><div id="dateStripStyleHint" class="hint">${dateStripStyleHint(item.style?.stripStyle)}</div><label for="dateStripBackground" style="display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:8px"><input id="dateStripBackground" type="checkbox" ${item.style?.background!==false?"checked":""} style="width:auto;height:auto;margin:0;flex:0 0 auto"><span>배경·구분선 표시</span></label><button id="applyDateStripDesign" class="action">날짜 띠 디자인 저장</button></div>`;
 }else if(item.type==="event-list"){const limitedMode=!['all','year-by-month','month'].includes(item.displayMode);panels.content=head+`<label>목록 제목<input id="eventListTitle" value="${item.title||"전체 학사일정"}"></label><div class="grid2"><label>시작월<input id="eventListStartMonth" type="number" min="1" max="12" value="${item.startMonth||1}"></label><label>표시 개월<input id="eventListMonthCount" type="number" min="1" max="12" value="${item.monthCount||12}"></label></div><label>일정 표시 범위<select id="eventListDisplayMode"><option value="limit" ${limitedMode?"selected":""}>최대 개수 표시</option><option value="all" ${item.displayMode==="all"?"selected":""}>전체 일정 표시</option><option value="year-by-month" ${item.displayMode==="year-by-month"?"selected":""}>12개월 월별 학사일정</option><option value="month" ${item.displayMode==="month"?"selected":""}>해당 월 학사일정</option></select></label><label id="eventListMaxItemsField" ${limitedMode?'':'class="hidden"'}>최대 표시 일정<input id="eventListMaxItems" type="number" min="1" max="500" value="${item.maxItems||24}"></label><label><input id="eventListShowEndDate" type="checkbox" ${item.showEndDate?"checked":""} style="width:auto;height:auto"> 종료일 함께 표시</label><button id="applyEventListWidget" class="action">학사일정 설정 적용</button></div>`;panels.design=head+`<label>단 구성<select id="eventListColumns">${item.displayMode==="year-by-month"&&item.scheduleLayoutType==="schedule-lined-grid"?Array.from({length:5},(_,i)=>i+2).map(n=>`<option value="${n}" ${Number(item.columns||4)===n?"selected":""}>${n}열</option>`).join(""):`<option value="auto" ${item.columns==="auto"?"selected":""}>자동 · 개체 크기에 맞춤</option><option value="1" ${item.columns!=="auto"&&Number(item.columns||1)===1?"selected":""}>1단 · 세로 목록</option><option value="2" ${Number(item.columns||1)===2?"selected":""}>2단</option><option value="3" ${Number(item.columns||1)===3?"selected":""}>3단</option><option value="4" ${Number(item.columns||1)===4?"selected":""}>4단</option>`}</select></label><div class="grid2"><label>기본 글자 크기<input id="eventListFontSize" type="number" min="3" max="72" step="0.5" value="${item.fontSize||8}"></label><label>최소 글자 크기<input id="eventListMinFontSize" type="number" min="3" max="72" step="0.5" value="${item.minFontSize||6}"></label></div><label><input id="eventListAutoShrink" type="checkbox" ${item.autoShrink!==false?"checked":""} style="width:auto;height:auto"> 내용에 맞게 자동 축소</label><div class="hint">자동은 먼저 단 수를 조정하고, 필요할 때만 설정한 최소 크기까지 글자를 줄입니다. 그래도 넘치면 편집 화면에 안내가 표시됩니다.</div><button id="applyEventListLayout" class="action">단 구성·글자 적용</button></div>`;}
 else if(["mini-calendar","mini-calendar-prev","mini-calendar-next"].includes(item.type)){
  const label=item.type==="mini-calendar-prev"?"이전 달":item.type==="mini-calendar-next"?"다음 달":"현재 달",s=item.style||{};
  panels.content=head+`<div class="hint">이 개체는 월력 뒷면의 ${label}을 자동 표시합니다. 빈 날짜 셀용 미니 월력과 별개의 독립 디자인 개체입니다.</div><label>월 표시 형식<select id="miniMonthLabelStyle"><option value="number-en" ${item.monthLabelStyle==="number-en"?"selected":""}>3 MAR · 숫자+영문월</option><option value="year-month-ko" ${item.monthLabelStyle!=="number-en"?"selected":""}>2028년 3월</option></select></label><label><input id="miniShowWeekday" type="checkbox" ${item.showWeekdayHeader!==false?"checked":""} style="width:auto;height:auto"> 요일 머리글 표시</label><button id="applyMiniCalendarContent" class="action">미니 월력 콘텐츠 저장</button></div>`;
  panels.design=head+`<label>기본 스타일<select id="miniPreset"><option value="standard" ${s.preset!=="reference-photo"?"selected":""}>기본 1 · 기존형</option><option value="reference-photo" ${s.preset==="reference-photo"?"selected":""}>기본 2 · 사진 조합형</option></select></label><div class="grid2">${[["dateSize","날짜 크기",7],["monthNumberSize","월 숫자 크기",25],["monthEnglishSize","영문월 크기",11],["titleGap","제목 아래 간격",8],["rowGap","날짜 행 간격",0],["dateWeight","날짜 굵기 (10=100)",30],["ruleWidth","구분선 굵기",1],["ruleGap","구분선 위 여백",8]].map(([key,label,value])=>`<label>${label}<input id="miniExtra-${key}" type="number" min="0" max="100" step=".5" value="${s[key]??value}"></label>`).join("")}${[["dateFontFamily","날짜 글꼴"],["monthNumberFontFamily","월 숫자 글꼴"],["monthEnglishFontFamily","영문월 글꼴"]].map(([key,label])=>`<label>${label}<select id="miniExtra-${key}">${window.ACDLFontCatalog.choices(s[key]||s.fontFamily||"Pretendard").map(font=>`<option value="${escapeAttr(font)}" ${font===(s[key]||s.fontFamily||"Pretendard")?"selected":""}>${escapeAttr(font)}</option>`).join("")}</select></label>`).join("")}</div><label><input id="miniBottomRule" type="checkbox" ${s.bottomRule?"checked":""}> 아래 구분선 표시</label><div class="template-help-card"><strong>월 표시를 포함한 미니 월력 스타일</strong>월 제목·요일·날짜·주말색과 구분선을 이 개체에 저장합니다.</div><div class="grid2"><label>월 제목 크기<input id="miniTitleSize" type="number" min="6" max="36" step=".5" value="${s.titleSize||11}"></label><label>월 제목 정렬<select id="miniTitleAlign"><option value="left" ${s.titleAlign!=="center"&&s.titleAlign!=="right"?"selected":""}>왼쪽</option><option value="center" ${s.titleAlign==="center"?"selected":""}>가운데</option><option value="right" ${s.titleAlign==="right"?"selected":""}>오른쪽</option></select></label><label>월 제목색<input id="miniPrimary" type="color" value="${s.primary||"#293878"}"></label><label>구분선색<input id="miniLineColor" type="color" value="${s.lineColor||"#7c8499"}"></label><label>요일색<input id="miniWeekdayColor" type="color" value="${s.weekdayColor||"#7a8291"}"></label><label>평일 날짜색<input id="miniDateColor" type="color" value="${s.dateColor||"#293878"}"></label><label>일요일색<input id="miniSunday" type="color" value="${s.sunday||"#ef3340"}"></label><label>토요일색<input id="miniSaturday" type="color" value="${s.saturday||"#4777bd"}"></label></div><label><input id="miniGridLine" type="checkbox" ${s.gridLine?"checked":""} style="width:auto;height:auto"> 날짜 행 구분선 표시</label><button id="applyMiniCalendarStyle" class="action">미니 월력 스타일 저장</button></div>`;
 }
 else panels.content=head+`<button id="replaceImageBtn" class="action">이미지 파일 선택</button><label style="margin-top:8px">이미지 맞춤<select id="elemFit"><option value="cover" ${item.fit==="cover"?"selected":""}>영역 채우기</option><option value="contain" ${item.fit==="contain"?"selected":""}>전체 이미지 보기</option></select></label><label>비율 유지<select id="elemLockAspect"><option value="true" ${item.lockAspect!==false?"selected":""}>유지</option><option value="false" ${item.lockAspect===false?"selected":""}>자유 변형</option></select></label><div class="grid2"><label>밝기 %<input id="elemBrightness" type="number" min="0" max="300" value="${item.imageStyle?.brightness??100}"></label><label>대비 %<input id="elemContrast" type="number" min="0" max="300" value="${item.imageStyle?.contrast??100}"></label><label>채도 %<input id="elemSaturation" type="number" min="0" max="300" value="${item.imageStyle?.saturation??100}"></label><label>투명도<input id="elemImageOpacity" type="number" min="0" max="1" step=".05" value="${item.opacity??1}"></label></div><div class="grid2"><label>좌우 반전<select id="elemImageFlipX"><option value="false" ${!item.imageStyle?.flipX?"selected":""}>아니오</option><option value="true" ${item.imageStyle?.flipX?"selected":""}>예</option></select></label><label>상하 반전<select id="elemImageFlipY"><option value="false" ${!item.imageStyle?.flipY?"selected":""}>아니오</option><option value="true" ${item.imageStyle?.flipY?"selected":""}>예</option></select></label></div><label>대체 텍스트<input id="elemAlt" value="${item.alt||""}"></label><button id="applyImageStyle" class="action">이미지 설정 적용</button></div>`;
 if(item.type==="image")panels.design=head+`<div class="inspector-group"><div class="inspector-group-title">이미지 효과</div>${softEdgeFields(item.imageStyle?.softEdgePt)}<button id="applyImageEffects" class="action">이미지 효과 저장</button></div></div>`;
 panels.layout=head+`<div class="grid2"><label>X (%)<input id="elemX" type="number" step="any" value="${item.x}"></label><label>Y (%)<input id="elemY" type="number" step="any" value="${item.y}"></label><label>폭 (%)<input id="elemW" type="number" step="any" value="${item.width}"></label><label>높이 (%)<input id="elemH" type="number" step="any" value="${item.height}"></label></div><button id="applyElementGeometry" class="action secondary">배치 정보 저장</button><div class="row"><button id="sendBackward" class="secondary">뒤로</button><button id="bringForward" class="secondary">앞으로</button></div><div class="row"><button id="duplicateFromInspector" class="secondary">복제</button><button id="deleteFromInspector" class="danger">삭제</button></div></div>`;
 if(item.metadata?.logoGroupId)panels.layout=panels.layout.replace('<button id="applyElementGeometry"', '<button id="centerLogoGroup" type="button" class="action secondary">학교 로고 묶음 가로 중앙 정렬</button><button id="applyElementGeometry"');
 if(project.productType.category==='poster'&&project.book.pageInstances.length>1&&window.ACDLSharedMiniCalendar.posterCounterparts(project,selectedPage().id,item).length)panels.layout=panels.layout.replace('<button id="applyElementGeometry"','<label><input id="posterApplyOtherPages" type="checkbox"> 다른 페이지에도 적용</label><button id="applyElementGeometry"');
 return panels
}
function inspectorTabsHTML(){
 return `<div class="inspector-tabs" role="tablist" aria-label="Inspector 설정 분류"><button type="button" class="inspector-tab ${inspectorActiveTab==="content"?"active":""}" data-tab="content">콘텐츠</button><button type="button" class="inspector-tab ${inspectorActiveTab==="design"?"active":""}" data-tab="design">디자인</button><button type="button" class="inspector-tab ${inspectorActiveTab==="layout"?"active":""}" data-tab="layout">배치</button></div>`
}
function setupInspectorTabs(){
 document.querySelectorAll(".inspector-tab").forEach(button=>button.addEventListener("click",()=>{
  inspectorActiveTab=button.dataset.tab;
  document.querySelectorAll(".inspector-tab").forEach(node=>node.classList.toggle("active",node.dataset.tab===inspectorActiveTab));
  document.querySelectorAll(".inspector-tab-panel").forEach(node=>node.classList.toggle("active",node.dataset.panel===inspectorActiveTab));
 }))
}

function deskSchedulePageFitter(p){
 const deskSchedule=p.role==="monthly-front"&&project.template.masters.calendar.rangeEventStyle;
 if(deskSchedule&&deskSchedule.enabled!==false&&(project.productType?.category==='desk'||deskSchedule.deskDateSchedule)){
  const shared=window.ACDLSharedSchedule;
  const events=deskSchedule.displayMode==='text'?window.ACDLCalendarDomain.assignCalendarScheduleColors((project.book.events||[]).filter(event=>!isPublicReferenceEvent(event)&&!(deskSchedule.showVacationBackground&&shared.isVacationRange(event))),project.template.resources.eventCategories):[];
  const widthMm=project.productType.pageSize.width;
  const fontFamily=project.template.resources?.fontTheme?.calendar||project.template.resources?.fontTheme?.body||'Arial';
  return page=>{
   window.ACDLSharedCalendarAnnotations?.fit(page,{avoidEvents:false});
   const font=shared.physicalFontPx(deskSchedule,page.clientWidth,widthMm)||7;
   shared.fitDeskCalendar(page,deskSchedule,events,font,fontFamily,widthMm);
  };
 }
 return null;
}
function renderPage({deferDeskSchedule=false,preserveArtwork=false}={}){
 const p=selectedPage(),page=el("page"),ps=project.productType.pageSize,neutralBase=p.aiDesignBase?.mode==="neutral";page.className=`page ${project.productType.category} ${p.role}-surface ${isInsertPage(p)?"template-insert-page":""} ${p.role==="monthly-back"?"planner-back-surface":""}`;page.dataset.wallSample=project.productType.category==='poster'&&project.template?.metadata?.posterSample==='wall-sample-a.v1'?'a':'';page.dataset.surfaceRole=p.role;page.dataset.standardFamily=project.template?.metadata?.sampleFamily||"";page.dataset.aiDesignBase=neutralBase?"neutral":"inherited";page.dataset.editableBackground=pageElements(p).some(item=>item.role==="background-decoration")?"true":"false";page.style.aspectRatio=`${ps.width}/${ps.height}`;{const content=window.ACDLSharedScreenComposition.contentFrame(project,p);page.style.setProperty("--surface-inset-top",`${content.y}%`);page.style.setProperty("--surface-inset-right",`${100-content.x-content.width}%`);page.style.setProperty("--surface-inset-bottom",`${100-content.y-content.height}%`);page.style.setProperty("--surface-inset-left",`${content.x}%`)}const derivedMonthKey=window.ACDLPageObjectModel.monthKey(p),monthlyStyles=project.book.monthlyStyleOverrides||[],monthPageIndex=project.book.pageInstances.filter(item=>item.role==="monthly-front").findIndex(item=>item.id===p.id||item.calendarYear===p.calendarYear&&item.calendarMonth===p.calendarMonth),monthStyle=monthlyStyles.find(item=>item.monthKey===derivedMonthKey)||monthlyStyles[monthPageIndex]||null,monthPrimary=monthStyle?.tokens?.primary||project.template.resources?.colorTheme?.primary||"#315e9e";page.style.setProperty("--month-primary",monthPrimary);page.style.setProperty("--month-mini-background",monthStyle?.tokens?.miniBackground||"#ffffff");const explicitBackground=p.overrides?.pageBackgroundColor,validBackground=/^#[0-9a-f]{6}$/i.test(explicitBackground);page.style.setProperty("--planner-background",(validBackground&&explicitBackground)||monthStyle?.tokens?.plannerBackground||"#eef5f2");page.style.background=window.ACDLPageObjectModel.resolvePageBackground(p,p.role==="monthly-back"?(monthStyle?.tokens?.plannerBackground||"#eef5f2"):"#fff");let html='<div class="binding"></div><div class="surface-content">';
 if(p.role==="monthly-front"||p.role==="monthly-back")window.ACDLScheduleApiClient?.ensureCalendarReferences?.(project).catch(()=>{});
 if(p.role==="monthly-front"){
  const miniHolidayDates=window.ACDLSharedMemo.projectHolidayDates(project,{respectVisibility:false});
  const publicHolidayDates=new Set(miniHolidayDates);
  const hasImportedTitle=window.ACDLSharedMonthTitle.hasImportedTitle(allVisibleElements());
  const g=groupedEvents(),max=project.template.masters.calendar.eventMaxVisiblePerDay,title=p.overrides.monthTitle||`${p.calendarYear}년 ${p.calendarMonth}월`,cr=calendarRegion(),rows=calendarRowCountFor(p.calendarYear,p.calendarMonth),grid=calendarGridFor(p.calendarYear,p.calendarMonth,rows),design=project.template.masters.calendar.design||{},vertical=calendarVerticalLayout(design),preset=vertical.preset,presentation=window.ACDLCalendarPresetCatalog.resolvePresentation(project.template.masters.calendar),chrome=calendarChromeLayout(presentation,hasImportedTitle?{...vertical,title:0}:vertical,cr),sharedTitle=window.ACDLSharedMonthTitle.title(p.calendarYear,p.calendarMonth,presentation.monthTitleStyle,p.overrides.monthTitle,window.ACDLPageObjectModel.resolveMonthlyStyle(project,p,project.template.masters.calendar.calendarLayout?.monthTitle?.style),monthTitleScreenContext()),monthTitleStyle=sharedTitle.style,titleMarkup=sharedTitle.markup,gridClass=window.ACDLSharedGridPresentation.resolve(presentation.gridStyle).className,calendarClasses=[presentation.monthTitleAlign==="center"?"month-title-center":"month-title-left",presentation.weekdayStyle==="outlined-pills"?"weekday-outlined-pills":presentation.weekdayStyle==="outlined-rects"?"weekday-outlined-rects":"weekday-filled-tabs",gridClass].join(" "),presetAttr=preset?` data-calendar-preset="${preset.presetId}"`:"",presetVars=preset?`--calendar-cell-padding-x:${presentation.cellPaddingX}mm;--calendar-cell-padding-y:${presentation.cellPaddingY}mm;--calendar-line-width:${presentation.lineWidth}mm;--calendar-line-color:${presentation.lineColor};--calendar-weekday-radius:${presentation.weekdayCornerRadius}mm;--calendar-title-weekday-gap:${presentation.titleWeekdayGap}mm;`:"";
  const englishNumberGrid=presentation.gridStyle==="number-led-english";
  const titleFrame=hasImportedTitle||englishNumberGrid?null:monthTitleRegion();
  if(titleFrame)html+=`<div id="monthlyTitleRegion" role="button" aria-label="월 표시 선택" tabindex="0" class="monthly-title-region ${monthTitleEditing?"editing":""}" style="left:${titleFrame.x}%;top:${titleFrame.y}%;width:${titleFrame.width}%;height:${titleFrame.height}%;${presetVars}--calendar-title-responsive:${project.template.masters.calendar.monthTitleSize/8.5}cqw;"><div class="shared-month-title month-title ${monthTitleStyle} month-title-${presentation.monthTitleAlign||"left"}" style="font-size:${project.template.masters.calendar.monthTitleSize}px;color:var(--month-primary);${Object.entries(window.ACDLSharedMonthTitle.rootStyle(window.ACDLPageObjectModel.resolveMonthlyStyle(project,p,project.template.masters.calendar.calendarLayout?.monthTitle?.style),monthTitleScreenContext())).map(([key,value])=>`${key.replace(/[A-Z]/g,char=>"-"+char.toLowerCase())}:${value}${key==="fontSize"?"!important":""}`).join(";")}">${titleMarkup}</div></div>`;
  html+=`<div id="calendarRegion" class="calendar-region calendar-grid-geometry ${project.template.masters.calendar.calendarLayout?.gridAppearance?"calendar-grid-appearance ":""}${calendarClasses} ${calendarEditing?"editing":""}"${presetAttr} data-calendar-composition="${chrome.contract?.schemaVersion||"monthly-calendar-composition.v1"}" style="left:${cr.x}%;top:${cr.y}%;width:${cr.width}%;height:${cr.height}%;--calendar-title-share:${hasImportedTitle||englishNumberGrid?0:vertical.title}%;--calendar-weekday-track:${chrome.weekdayStage}%;--calendar-weekday-grid-gap:${chrome.gridGapMm/Math.max(.01,chrome.trackMm)*100}%;--calendar-title-responsive:${project.template.masters.calendar.monthTitleSize/8.5}cqw;${presetVars}${Object.entries(window.ACDLSharedGridPresentation.appearanceVariables(project.template.masters.calendar.calendarLayout?.gridAppearance,project.settings.weekStart)).map(([key,value])=>key+":"+value).join(";")}"><div class="month-title ${monthTitleStyle}" style="font-size:${project.template.masters.calendar.monthTitleSize}px;color:var(--month-primary)">${titleFrame||hasImportedTitle||englishNumberGrid?"":titleMarkup}</div><div class="calendar-stage"><div class="calendar" data-month-number="${Number(p.calendarMonth)}" data-month-english="${["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"][Number(p.calendarMonth)-1]||""}" style="--calendar-rows:${rows};--calendar-month-letters:${[7,8,5,5,3,4,4,6,9,7,8,8][Number(p.calendarMonth)-1]||9}">`;
  const dayHeaders=['number-led','number-led-english'].includes(presentation.gridStyle)
   ? ['SUN','MON','TUE','WED','THU','FRI','SAT'].map((_,index,days)=>days[(index+(project.settings.weekStart==='monday'?1:0))%7])
   : weekDayHeaders();
  const weekdayFill=p.overrides?.themeWeekdayFill;
  const weekdayPaint=/^#[a-f0-9]{6}$/i.test(weekdayFill??'')?` style="background-color:${weekdayFill}"`:"";
  dayHeaders.forEach(h=>html+=`<div class="cell head"${weekdayPaint}>${h}</div>`);
  const miniCells=project.settings.showAdjacentMiniCalendars?selectAdjacentMiniCells(grid,p.calendarMonth):[];
  const vacationRules=window.ACDLSharedSchedule;
  const vacationStyle=project.template.masters.calendar.rangeEventStyle;
  const vacationColor=vacationRules.vacationColor(vacationStyle?.vacationBackgroundColor);
  const vacations=vacationStyle?.showVacationBackground===true?(project.book.events||[]).filter(ev=>!window.ACDLSharedMiniCalendar.isPromotedHolidayEvent(project,ev)).filter(vacationRules.isVacationRange):[];
  const vacationForDay=day=>day.month===p.calendarMonth?vacationRules.vacationOnDate(vacations,day.date):{active:false,labels:[]};
  const hiddenScheduleByDate=(project.productType?.category==='desk'||project.template.masters.calendar.rangeEventStyle?.deskDateSchedule)?{}:assignRangeLanes(grid).hiddenByDate||{};
  grid.forEach((c,cellIndex)=>{
   const renderDay=(day,extra=false)=>{
    const vacation=vacationForDay(day);
    const vacationFill=vacation.active&&(c.extra||extra)?`background-color:${vacationColor}!important;`:'';
    const vacationLabel=vacation.labels.length?`<div class="calendar-reference calendar-vacation-label" style="white-space:normal;overflow-wrap:anywhere">${vacation.labels.map(escapeAttr).join('<br>')}</div>`:'';
    const hideAdjacent=day.month!==p.calendarMonth&&(englishNumberGrid||project.template.masters.calendar.showAdjacentMonths===false);
    const refs=calendarReferenceForDate(day.date),holiday=refs.holidays.some(item=>item.isHoliday!==false)||(project.settings.calendarData?.includeHolidays!==false&&publicHolidayDates.has(day.date));
    const dateInk=window.ACDLCalendarDomain.scheduleDateColor(project,day.date,holiday);
    const annotations=window.ACDLSharedCalendarAnnotations,annotationStyle=project.template.masters.calendar.calendarLayout?.annotations;
    if(annotations?.normalize(annotationStyle)){
     if(hideAdjacent)return `<div class="day-block" data-date="${day.date}"></div>`;
     const appearance=project.template.masters.calendar.calendarLayout?.gridAppearance||{},annotationHiddenCount=Number(hiddenScheduleByDate[day.date]||0);
     return `<div class="day-block ${holiday?"public-holiday":""}" data-date="${day.date}" style="${vacationFill}font-family:${escapeAttr(project.template.resources?.fontTheme?.calendar||project.template.resources?.fontTheme?.body||'Arial')}">${annotations.render({day:day.day,weekday:day.dow,isHoliday:Boolean(holiday),dateInk,refs,style:annotationStyle,referenceColors:project.template.masters.calendar.calendarLayout?.referenceColors,colors:{color:appearance.dateColor,saturdayColor:appearance.saturdayColor,holidayColor:appearance.holidayColor||appearance.sundayColor}})}${vacationLabel}${annotationHiddenCount>0?`<span class="calendar-overflow-count" title="표시 공간을 넘은 일정">+${annotationHiddenCount}</span>`:""}</div>`;
    }
    const appearance=project.template.masters.calendar.calendarLayout?.gridAppearance||{},referenceContext={weekday:day.dow,isHoliday:Boolean(holiday),referenceColors:project.template.masters.calendar.calendarLayout?.referenceColors,colors:{color:appearance.dateColor,saturdayColor:appearance.saturdayColor,holidayColor:appearance.holidayColor||appearance.sundayColor}};
    const auxiliary=annotations.renderLegacy(refs,referenceContext,['lunars','solarTerms']);
    const special=annotations.renderLegacy(refs,referenceContext,['holidays','anniversaries']);
    let part=`<div class="day-block ${extra?"compact-extra":""} ${holiday?"public-holiday":""}" data-date="${day.date}"${vacationFill?` style="${vacationFill}"`:""}><div class="day-head-row"><div class="day"${dateInk&&!hideAdjacent?` style="color:${dateInk}!important"`:""}>${hideAdjacent?"":day.day}</div>`;
    if(!hideAdjacent&&auxiliary)part+=`<span class="calendar-reference auxiliary" style="color:${annotations.context(referenceContext).tone}">${auxiliary}</span>`;
    part+="</div>";
    if(!hideAdjacent&&special)part+=`<span class="calendar-reference special" style="color:${annotations.context(referenceContext).tone}">${special}</span>`;
    part+=vacationLabel;
    const hiddenCount=Number(hiddenScheduleByDate[day.date]||0);
    if(!hideAdjacent&&hiddenCount>0)part+=`<span class="calendar-overflow-count" title="표시 공간을 넘은 일정">+${hiddenCount}</span>`;
    return part+"</div>"
   };
   const selected=selectedDate===c.date||(c.extra&&selectedDate===c.extra.date);
   if(miniCells.includes(cellIndex)){const rel=cellIndex===miniCells[0]?-1:1,d=new Date(p.calendarYear,p.calendarMonth-1+rel,1);html+=`<div class="cell mini-host">${renderCellMiniCalendar(d.getFullYear(),d.getMonth()+1,miniHolidayDates)}</div>`;return}
   html+=`<div class="cell ${c.month!==p.calendarMonth?"adj":""} ${c.dow===0?"sun":c.dow===6?"sat":""} ${selected?"selected":""} ${c.extra?"compact-pair":""}"${!c.extra&&vacationForDay(c).active?` style="background-color:${vacationColor}!important"`:""}><div class="day-stack">${renderDay(c)}${c.extra?renderDay(c.extra,true):""}</div></div>`
  });
  html+=`</div>${renderRangeEventLayer(grid,rows)}</div></div>`;
 }else if(p.role==="poster-annual"){
  if((project.book.elementsByPage?.[p.id]||[]).length===0)html+=`<div class="poster-empty-guide non-output editor-only">개체 추가에서 연간 월력, 학교 정보, 일정 목록을 배치하세요.</div>`;
 }else if(p.role==="monthly-back"){
  if(!pageElements(p).some(item=>item.visible!==false&&!["graphic-package-background","background-decoration"].includes(item.role)))html+=`<div class="editor-guide non-output editor-only">${p.calendarYear}년 ${p.calendarMonth}월의 뒷면</div>`;
 }else if(p.role.includes("cover-front")){
  if(window.ACDLSharedScreenComposition.coverFallbackAllowed(p,pageElements(p)))html+=`<div class="cover-art cover-base"></div>`;
 }else if(p.role.includes("intro-front")){
  html+=`<div class="cover-art"><h3>${escapeAttr(p.overrides.title||"우리 학교의 한 해")}</h3><p>${escapeAttr(project.book.school.name)}</p></div>`;
 }else if(isInsertPage(p)){
  const insertKind=p.role.includes("front-insert")?"앞 간지":"뒤 간지",side=p.role.endsWith("-back")?"뒷면":"앞면";
  if(!pageElements(p).some(item=>item.visible!==false&&!["graphic-package-background","background-decoration"].includes(item.role)))html+=`<div class="template-surface-guide non-output editor-only"><div class="template-surface-guide-inner"><span class="guide-kicker">FREE TEMPLATE SURFACE</span><strong>${insertKind} ${p.insertIndex||1} · ${side}</strong><p>이 문구는 실제 출력 콘텐츠가 아닌 템플릿 제작용 작업면 안내입니다.<br>학교 개체, 텍스트, 이미지 등을 배치해 이 면의 구성을 설계하세요.</p><div class="guide-meta"><span>자유 배치</span><span>페이지 전용 개체</span><span>Master 개체 지원</span></div></div></div>`;
 }else if(p.role.includes("back-cover-front")){
  if((project.book.elementsByPage?.[p.id]||[]).length===0)html+=`<div class="cover-art"><h3>${escapeAttr(p.overrides.title||"함께 만든 학교의 기록")}</h3><p>${escapeAttr(project.book.school.name)}</p></div>`;
 }else if((project.book.elementsByPage?.[p.id]||[]).length===0)html+=`<div class="backface"><div><strong>${roleLabel(p)}</strong><br>실제 인쇄되는 뒷면 Surface</div></div>`;
 html+="</div>";
 const samePage=preserveArtwork&&page.acdlSurfacePage===p.id;
 const reuseSurface=samePage&&page.acdlSurfaceMarkup===html;
 if(!reuseSurface){
  const surface= samePage && page.querySelector(':scope > .surface-content');
  if(surface){
   const template=document.createElement('template');
   template.innerHTML=html;
   surface.replaceWith(template.content.querySelector('.surface-content'));
  }else page.innerHTML=html;
 }
 if(preserveArtwork){page.acdlSurfacePage=p.id;page.acdlSurfaceMarkup=html;}

 if(p.role==="monthly-front"){const align=project.template.masters.calendar.calendarOverrides?.monthTitleAlign||project.template.masters.calendar.design?.monthTitleAlign||"left",regionNode=page.querySelector(".calendar-region");regionNode?.classList.remove("month-title-left","month-title-center","month-title-right");regionNode?.classList.add(`month-title-${["left","center","right"].includes(align)?align:"left"}`)}
 if(p.role==="monthly-front"&&(calendarEditing||monthTitleEditing)&&!preview){
  const region=el(monthTitleEditing?"monthlyTitleRegion":"calendarRegion");if(region){
   const label=document.createElement("span");label.className="calendar-region-label";label.textContent=monthTitleEditing?"MONTH TITLE":"MONTHLY GRID";region.appendChild(label);
   const dragBar=document.createElement("span");dragBar.className="calendar-drag-bar";dragBar.dataset.calendarHandle="move";dragBar.textContent=monthTitleEditing?"월 표시 · 드래그하여 이동":"월력 격자 · 드래그하여 이동";region.appendChild(dragBar);
   ["n","e","s","w","nw","ne","se","sw"].forEach(pos=>{const h=document.createElement("span");h.className="calendar-handle "+pos;h.dataset.calendarHandle=pos;region.appendChild(h)});
   region.addEventListener("pointerdown",e=>{
    if(e.target.closest("[data-date]")&&!e.target.dataset.calendarHandle)return;
    startCalendarPointer(e)
   })
  }
 }
 renderFreeElements(page,samePage);
 window.ACDLSharedGridPresentation.fitEnglishWatermark(page);
 if(reuseSurface)return;
 if(!deferDeskSchedule){
  const fitSchedule=deskSchedulePageFitter(p);
  if(fitSchedule){
   // The first render can precede the final canvas layout and web-font load.
   // Refit from untouched markup after layout/fonts settle; do not reuse a
   // layer whose hidden lanes or two-line geometries were already modified.
   let fittedLayer=page.querySelector('.range-event-layer');
   const source=fittedLayer?.cloneNode(true);
   fitSchedule(page);
   const refit=()=>{
    if(!source||!fittedLayer?.isConnected||page.querySelector('.range-event-layer')!==fittedLayer)return;
    const fresh=source.cloneNode(true);fittedLayer.replaceWith(fresh);fittedLayer=fresh;
    fitSchedule(page);
   };
   requestAnimationFrame(()=>{refit();if(document.fonts?.ready)document.fonts.ready.then(()=>requestAnimationFrame(refit));});
  }
  else requestAnimationFrame(()=>window.ACDLSharedCalendarAnnotations?.fit(page));
 }
 const selectMonthlyCalendar=e=>{e?.stopPropagation();return selectMonthlyPart("grid")};
 const titleRegionNode=el("monthlyTitleRegion");titleRegionNode?.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();titleRegionNode.click()}});titleRegionNode?.addEventListener("click",e=>{e.stopPropagation();selectMonthlyPart("title")});
 const calendarRegionNode=page.querySelector(".calendar-region");
 if(calendarRegionNode)calendarRegionNode.addEventListener("click",e=>{if(!e.target.closest("[data-date]"))selectMonthlyCalendar(e)});
 page.querySelectorAll("[data-date]").forEach(c=>c.addEventListener("click",e=>{if(selectMonthlyCalendar(e))return;e.stopPropagation();selectedDate=c.dataset.date;renderPage();renderInspector()}));
}
function dateEvents(){return selectedDate?project.book.events.filter(ev=>selectedDate>=ev.startDate&&selectedDate<=(ev.endDate||ev.startDate)):[]}

let pendingCanvasGeometrySaveId=null;
const INSPECTOR_SAVE_MESSAGES={
 applyCalendarAnnotations:"12개월 부가정보 스타일을 저장했습니다.",
 applySemanticSample:"샘플 콘텐츠를 저장했습니다.",
 applySemanticBinding:"데이터 연결 설정을 저장했습니다.",
 applyEventListWidget:"학사일정 콘텐츠를 저장했습니다.",
 applyEventListLayout:"학사일정 단 구성과 자동 축소를 저장했습니다.",
 applyMiniCalendarContent:"미니 월력 콘텐츠를 저장했습니다.",
 applyMiniCalendarStyle:"미니 월력 스타일을 저장했습니다.",
 applyDateStripContent:"띠력 콘텐츠를 저장했습니다.",
 applyDateStripDesign:"띠력 스타일을 저장했습니다.",
 applyMonthlyQuoteContent:"명언 콘텐츠를 저장했습니다.",
 applyMonthlyQuoteStyle:"명언 스타일을 저장했습니다.",
 applyGraphicStyle:"그래픽 스타일을 저장했습니다.",
 applyGraphicShapeForm:"도형 형태를 저장했습니다.",
 applyGraphicLayout:"그래픽 배치를 저장했습니다.",
 applyFrameImage:"프레임 이미지 설정을 저장했습니다.",
 savePageWidgetStyles:"개체 스타일을 저장했습니다.",
 applySemanticTemplate:"개체 레이아웃과 스타일을 저장했습니다.",
 applyCalendarRegion:"월력 위치와 크기를 저장했습니다.",
 applyMemoWidget:"메모 설정을 저장했습니다.",
 applyMemoTitleStyle:"메모 제목 스타일을 저장했습니다.",
  applyMemoLineStyle:"메모 기록선과 배경을 저장했습니다.",
 applyScheduleWidget:"일정 위젯 설정을 저장했습니다.",
 applyTextContent:"텍스트 콘텐츠를 저장했습니다.",
 applyElementStyle:"텍스트 디자인을 저장했습니다.",
 applyYearCalendarContent:"연간 월력 콘텐츠를 저장했습니다.",
 applyYearCalendarLayout:"연간 월력 배열을 저장했습니다.",
 applyYearCalendarTitle:"월 제목을 저장했습니다.",
 applyYearCalendarRule:"월 제목 구분선을 저장했습니다.",
 applyYearCalendarDays:"날짜와 격자를 저장했습니다.",
 applyImageStyle:"이미지 설정을 저장했습니다.",
 applyImageEffects:"이미지 효과를 저장했습니다.",
 applyElementGeometry:"개체 위치와 크기를 저장했습니다.",
 applyMaster:"월력 기본 설정을 저장했습니다.",
 applyMonthComposition:"월 표시 구성과 배치를 저장했습니다.",
 applyMonthTypography:"월 표시 글꼴과 색상을 저장했습니다.",
 applyRangeEventStyle:"일정 표시 설정을 저장했습니다.",
 applyCoverMaster:"표지 Master 설정을 저장했습니다."
};
const INSPECTOR_SAVE_IDS=Object.keys(INSPECTOR_SAVE_MESSAGES);

function setInspectorNotice(type,message){
 inspectorNotice={type,message};
 const node=el("inspectorFeedback");
 if(node){node.className=`inspector-feedback ${type}`;node.querySelector("span").textContent=message}
}
function inspectorContainerFor(button){
 return button.closest(".inspector-group")||button.closest(".section")||el("inspector")
}
function inspectorSignature(container){
 return window.ACDLInspectorForm.signature(container)
}
function validateInspectorContainer(container){
 return window.ACDLInspectorForm.validate(container)
}
let inspectorTracked=[];
let inspectorSavedContainer=null;
let inspectorRenderedKey="";
let inspectorRenderVersion=0;
function resetInspectorEditState(){
 inspectorRenderVersion++;
 inspectorDirty=false;inspectorTracked=[];inspectorSavedContainer=null;inspectorRenderedKey="";
 pendingCanvasGeometrySaveId=null;
 semanticImageDraft=null;semanticImageDraftElementId=null;
 pendingImageElementId=null;pendingImageElementScope=null;pendingSemanticRole=null;
 inspectorNotice={type:"ready",message:"설정을 변경하면 저장 버튼이 활성화됩니다."};
}
function inspectorSelectionKey(){return `${selectedPage()?.id}:${selectedElementScope}:${selectedElementId}:${calendarEditing}:${monthTitleEditing}`}
function syncInspectorCanvasGeometry(keys){
 const item=sourceElement();
 if(!item||inspectorSelectionKey()!==inspectorRenderedKey)return;
 const ids={x:"elemX",y:"elemY",width:"elemW",height:"elemH"};
 for(const key of keys){const field=el(ids[key]);if(field)field.value=String(item[key]);}
}
function captureInspectorDrafts(){
 const key=inspectorSelectionKey();
 if(key!==inspectorRenderedKey||(!inspectorDirty&&!inspectorSavedContainer))return [];
 const fields=new Map();
 inspectorTracked.filter(entry=>entry.container!==inspectorSavedContainer&&entry.button.classList.contains("has-changes")&&inspectorSignature(entry.container)!==entry.initial).forEach(entry=>{
  entry.container.querySelectorAll("input,select,textarea").forEach(node=>{
   if(!node.id||node.type==="file")return;
   const initial=entry.initialFields?.get(node.id);
   if(initial&&initial.value===node.value&&initial.checked===node.checked)return;
   fields.set(node.id,{id:node.id,value:node.value,checked:node.checked,wall:!!entry.initialFields});
  });
 });
 return [...fields.values()];
}
function registerInspectorSaveButton(button){
 if(!button||inspectorTracked.some(entry=>entry.button===button))return;
 const id=button.id,container=inspectorContainerFor(button);
 container.querySelectorAll("input,select,textarea").forEach((node,index)=>{if(!node.id)node.id=`inspector-field-${id}-${index}`;});
 const initial=inspectorSignature(container);
 button.classList.add("inspector-save");button.dataset.initialSignature=initial;
 const initialFields=["wallApply","wallMonthApply"].includes(id)
  ?new Map([...container.querySelectorAll("input,select,textarea")].map(node=>[node.id,{value:node.value,checked:node.checked}]))
  :null;
 const entry={button,container,initial,initialFields};inspectorTracked.push(entry);
 const update=()=>{
  const draftChanged=(id==="applySemanticSample"&&semanticImageDraftElementId===sourceElement()?.id&&!!semanticImageDraft)||(["applyElementGeometry","applyGraphicLayout"].includes(id)&&pendingCanvasGeometrySaveId===selectedElementId);
  const changed=inspectorSignature(container)!==initial||draftChanged;
  button.classList.toggle("has-changes",changed);button.disabled=!changed;
  container.classList.toggle("is-dirty",changed);
  inspectorDirty=inspectorTracked.some(item=>item.button.classList.contains("has-changes"));
  if(changed)setInspectorNotice("dirty","변경사항이 있습니다. 해당 영역의 저장 버튼을 눌러 반영하세요.");
  else if(!inspectorDirty&&inspectorNotice.type==="dirty")setInspectorNotice("ready","저장할 변경사항이 없습니다.");
 };
 container.querySelectorAll("input,select,textarea").forEach(node=>{
  node.addEventListener("input",update);node.addEventListener("change",update);
  node.addEventListener("change",event=>{
   if(!window.ACDLInspectorForm.isStyleChoice(event,node,id))return;
   // Converting legacy decoration removes objects: always require its explicit save.
   if(id==="applyYearCalendarRule"&&el("yearReplaceLegacyRules"))return;
   const selection=inspectorSelectionKey(),version=inspectorRenderVersion;
   queueMicrotask(()=>{
    if(version!==inspectorRenderVersion||selection!==inspectorSelectionKey()||!button.isConnected||button.disabled)return;
    const owners=inspectorTracked.filter(other=>other.container.contains(node)&&window.ACDLInspectorForm.isStyleChoice(event,node,other.button.id));
    if(owners.length!==1||owners[0]!==entry)return;
    // The exact existing apply action owns validation, undo, render and dirty state.
    button.click();
   });
  });
 });update();
 button.addEventListener("click",event=>{
  const validation=validateInspectorContainer(container);
  if(!validation.valid||!button.classList.contains("has-changes")){
   event.preventDefault();event.stopImmediatePropagation();
   const message=validation.valid?"변경된 내용이 없습니다.":validation.message;
   setInspectorNotice("error",message);showEditorToast(message);const invalid=container.querySelector(".inspector-field-error");if(invalid){for(let node=invalid.parentElement;node&&node!==container.parentElement;node=node.parentElement){if(node.tagName==="DETAILS")node.open=true;if(node.classList?.contains("inspector-fold-closed"))node.querySelector(":scope > .inspector-fold-toggle")?.click();}invalid.focus({preventScroll:true});invalid.scrollIntoView({block:"nearest"});}return;
  }
  inspectorSavedContainer=container;
  if(["applyElementGeometry","applyGraphicLayout"].includes(id))pendingCanvasGeometrySaveId=null;
  inspectorNotice={type:"success",message:INSPECTOR_SAVE_MESSAGES[id]||"설정을 저장했습니다."};
  setTimeout(()=>showEditorToast("저장되었습니다."),0);
 },true);
}
function setupInspectorFeedback(){
 window.ACDLMonthlyColorUI?.mount();
 inspectorTracked=[];
 const feedback=el("inspectorFeedback");if(feedback)setInspectorNotice(inspectorNotice.type,inspectorNotice.message);
 INSPECTOR_SAVE_IDS.forEach(id=>registerInspectorSaveButton(el(id)));
}
function confirmDiscardInspectorChanges(){
 if(!inspectorDirty)return true;
 const ok=confirm("Inspector에 저장하지 않은 변경사항이 있습니다.\n변경사항을 버리고 이동하시겠습니까?");
 if(!ok){
  setInspectorNotice("dirty","현재 변경사항을 먼저 저장하거나 입력값을 원래대로 되돌리세요.");
  showEditorToast("페이지 이동을 취소했습니다. Inspector 변경사항을 먼저 저장하세요.")
 }
 return ok
}

const MONTH_BACK_BASIC_PRESETS=window.ACDLSchedulerTemplateLayouts.basicPresets;

function renderInspector(){
 const drafts=captureInspectorDrafts(),draftKey=inspectorSelectionKey(),draftVersion=++inspectorRenderVersion;inspectorSavedContainer=null;
 if(sourceElement())monthTitleEditing=false;
 const p=selectedPage(),ins=el("inspector"),panels=elementInspectorPanels();
 let content=panels.content||"",design=panels.design||"",layout=panels.layout||"";


 if(p.role==="monthly-front"&&(calendarEditing||monthTitleEditing)){
  const r=calendarEditRegion();layout=`<div class="section"><span class="layer-chip">${monthTitleEditing?"월 표시 개체":"월력 격자 개체"}</span><div class="calendar-master-note">위치와 크기 변경은 12개월 모든 월력 앞면에 적용됩니다. Canvas의 파란 테두리를 드래그하거나 아래 값을 입력하세요.</div><div class="grid2"><label>X (%)<input id="calX" type="number" step=".5" value="${r.x.toFixed(1)}"></label><label>Y (%)<input id="calY" type="number" step=".5" value="${r.y.toFixed(1)}"></label><label>폭 (%)<input id="calW" type="number" step=".5" value="${r.width.toFixed(1)}"></label><label>높이 (%)<input id="calH" type="number" step=".5" value="${r.height.toFixed(1)}"></label></div><button id="applyCalendarRegion" class="action">${monthTitleEditing?"월 표시 배치 저장":"격자 배치 저장"}</button>${monthTitleEditing?"":`<div class="calendar-size-presets"><button id="calendarPresetFull" class="secondary">크게</button><button id="calendarPresetStandard" class="secondary">기본</button><button id="calendarPresetCompact" class="secondary">작게</button><button id="calendarPresetCenter" class="secondary">가운데 정렬</button></div>`}<button id="closeCalendarEditing" class="action secondary" style="margin-top:6px">월력 선택 해제</button></div>`+layout
 }
 if(sourceElement())monthTitleEditing=false;
 if(!sourceElement()){
  content+=isInsertPage(p)?`<div class="section template-help-card"><strong>${p.role.includes("front-insert")?"앞 간지":"뒤 간지"} 자유 템플릿 면</strong><br>가운데 안내는 편집 화면에서만 보이며 출력되지 않습니다. 개체를 추가해 이 페이지의 실제 템플릿 구성을 만드세요.</div>`:`<div class="section template-help-card"><strong>템플릿 설계 안내</strong><br>개체를 선택하면 샘플 콘텐츠, 실제 학교 데이터 Binding, 레이아웃을 탭으로 나누어 편집할 수 있습니다.</div>`;
 }
 if(!sourceElement()&&p.role==="monthly-front"){
 const calendarDesign=project.template.masters.calendar.design||{};
 const designPreset=calendarDesign.monthTitleStyle==="number-inline"&&calendarDesign.monthTitleAlign==="center"&&calendarDesign.weekdayStyle==="outlined-pills"&&calendarDesign.gridStyle==="open-rows"?"sample-3":calendarDesign.monthTitleStyle==="number-stack"&&calendarDesign.monthTitleAlign==="left"&&calendarDesign.weekdayStyle==="filled-tabs"&&calendarDesign.gridStyle==="boxed"?"sample-6":"custom";
  design+=`<div class="section designer-only-control"><span class="layer-chip">12개월 공통 월력 디자인</span><label>빠른 디자인 조합<select id="masterCalendarDesignPreset"><option value="sample-6" ${designPreset==="sample-6"?"selected":""}>6번 원본형 · 큰 숫자/채움 탭/박스 셀</option><option value="sample-3" ${designPreset==="sample-3"?"selected":""}>3번 원본형 · 가로 제목/테두리 요일/가로줄</option><option value="custom" ${designPreset==="custom"?"selected":""}>사용자 조합</option></select></label><label>월 표시 형식<select id="masterMonthTitleStyle"><option value="number-stack" ${calendarDesign.monthTitleStyle!=="number-inline"&&calendarDesign.monthTitleStyle!=="korean-label"?"selected":""}>큰 숫자 + 연도·영문월 · 6번 방식</option><option value="number-inline" ${calendarDesign.monthTitleStyle==="number-inline"?"selected":""}>숫자 + 연도·영문월 가로형 · 3번 방식</option><option value="korean-label" ${calendarDesign.monthTitleStyle==="korean-label"?"selected":""}>연도년 월월 한글형</option></select></label><label>월 표시 위치<select id="masterMonthTitleAlign"><option value="left" ${calendarDesign.monthTitleAlign!=="center"?"selected":""}>왼쪽 · 6번 방식</option><option value="center" ${calendarDesign.monthTitleAlign==="center"?"selected":""}>가운데 · 3번 방식</option></select></label><label>요일 표시<select id="masterWeekdayStyle"><option value="filled-tabs" ${!["outlined-pills","outlined-rects"].includes(calendarDesign.weekdayStyle)?"selected":""}>연결형 채움 탭 · 6번 방식</option><option value="outlined-pills" ${calendarDesign.weekdayStyle==="outlined-pills"?"selected":""}>독립 테두리 캡슐 · 3번 방식</option><option value="outlined-rects" ${calendarDesign.weekdayStyle==="outlined-rects"?"selected":""}>독립 테두리 사각</option></select></label><label>날짜 격자<select id="masterGridStyle"><option value="boxed" ${calendarDesign.gridStyle==="boxed"||!["open-rows","top-rules","row-underlines","minimal","detached-cards","number-led","number-led-english"].includes(calendarDesign.gridStyle)?"selected":""}>전체 박스 격자 · 6번 방식</option><option value="row-underlines" ${calendarDesign.gridStyle==="row-underlines"?"selected":""}>밑줄 · 주 전체 연결</option><option value="top-rules" ${calendarDesign.gridStyle==="top-rules"?"selected":""}>독립 윗줄</option><option value="open-rows" ${calendarDesign.gridStyle==="open-rows"?"selected":""}>독립 밑줄 · 첨부 디자인 1</option><option value="minimal" ${calendarDesign.gridStyle==="minimal"?"selected":""}>미니멀 무선 · 첨부 디자인 2</option><option value="number-led" ${calendarDesign.gridStyle==="number-led"?"selected":""}>숫자 중심 월력</option><option value="number-led-english" ${calendarDesign.gridStyle==="number-led-english"?"selected":""}>큰 날짜 · 영문 월 배경</option><option value="detached-cards" ${calendarDesign.gridStyle==="detached-cards"?"selected":""}>개별 사각 셀</option></select></label><label>월 제목 크기<input id="masterTitleSize" type="number" min="14" max="36" value="${project.template.masters.calendar.monthTitleSize}"></label>${project.productType?.category==='desk'?'':`<label>단일 일정 표시 개수<select id="masterMaxEvents">${[1,2,3,4].map(n=>`<option ${n===project.template.masters.calendar.eventMaxVisiblePerDay?"selected":""}>${n}</option>`).join("")}</select></label>`}<button id="applyMaster" class="action">월력 기본 스타일 저장</button></div>`;
 design=design.replace("큰 숫자 + 연도·영문월 · 6번 방식","큰 월 숫자 + 연도·영문월 세로").replace("숫자 + 연도·영문월 가로형 · 3번 방식","연도 + 큰 월 숫자 + 영문월 가로").replace(/<option value="korean-label"[^>]*>연도년 월월 한글형<\/option>/,`<option value="number-only" ${calendarDesign.monthTitleStyle==="number-only"?"selected":""}>큰 월 숫자만</option><option value="year-month-korean" ${["year-month-korean","korean-label"].includes(calendarDesign.monthTitleStyle)?"selected":""}>연도년 월월 한글형</option><option value="month-korean" ${calendarDesign.monthTitleStyle==="month-korean"?"selected":""}>월월 한글형</option><option value="english-month" ${calendarDesign.monthTitleStyle==="english-month"?"selected":""}>영문 월 + 연도</option>`).replace(/(<option value="center"[^>]*>가운데 · 3번 방식<\/option>)/,`$1<option value="right" ${calendarDesign.monthTitleAlign==="right"?"selected":""}>오른쪽</option>`);if(["number-only","year-month-korean","month-korean","english-month"].includes(calendarDesign.monthTitleStyle))design=design.replace(/(<option value="number-stack") selected/,"$1");if(calendarDesign.monthTitleAlign==="right")design=design.replace(/(<option value="left") selected/,"$1");
 if(!sourceElement()&&["monthly-front","monthly-back"].includes(p.role)&&!calendarEditing&&!monthTitleEditing){
  const imported=importedPageMonthTitle(p);
  if(imported){
   for(const id of ["masterCalendarDesignPreset","masterMonthTitleStyle","masterMonthTitleAlign","masterTitleSize"])design=design.replace(new RegExp(`<label>[^<]*<(?:select|input) id="${id}"[\\s\\S]*?</label>`),"");
   const model=window.ACDLProjectDocument,format=model.monthTextFormats.includes(imported.format)?imported.format:"month-ko";
   design+=`<div class="section"><span class="layer-chip">${monthlyMasterLabel(p)} · 월 표시</span><label>월 표시 형식<select id="importedMonthFormat">${model.monthTextFormats.map(value=>`<option value="${value}" ${value===format?"selected":""}>${v21Escape(model.pageMonthText({binding:"calendar.currentMonth",format:value},{calendarMonth:4,calendarYear:2027}))}</option>`).join("")}</select></label><button id="applyImportedMonthFormat" class="action">월 표시 형식을 전체 월에 적용</button><button id="selectImportedMonthTitle" class="secondary">월 표시 개체 선택 · 글꼴 및 배치</button></div>`;
  }
 }
 if(p.role==="monthly-front"&&monthTitleEditing){
  design="";
  const config=project.template.masters.calendar.calendarLayout?.monthTitle?.style||{};
  design+=`<div class="section"><span class="layer-chip">월 표시 구성·배치</span><label>대표 구성<select id="monthComposition"><option value="" ${!config.composition?"selected":""}>기존 템플릿 구성 유지</option>${[["number","월 숫자 단독"],["number-year","월 숫자 + 연도"],["number-english","월 숫자 + 월 영문"],["number-year-english","월 숫자 + 연도 + 월 영문"],["english","월 영문 단독"]].map(([value,label])=>`<option value="${value}" ${config.composition===value?"selected":""}>${label}</option>`).join("")}</select></label><label>배치<select id="monthArrangement"><option value="row" ${config.arrangement!=="column"?"selected":""}>나란히</option><option value="column" ${config.arrangement==="column"?"selected":""}>두 줄</option></select></label><label>나란히 세로 맞춤<select id="monthVerticalAlign"><option value="center" ${config.verticalAlign!=="baseline"?"selected":""}>중앙</option><option value="baseline" ${config.verticalAlign==="baseline"?"selected":""}>글자 기준선</option></select></label><label>요소 순서<select id="monthReverse"><option value="no" ${!config.reverse?"selected":""}>기본 순서</option><option value="yes" ${config.reverse?"selected":""}>역순</option></select></label><label>정렬<select id="monthAlign">${[["left","왼쪽"],["center","가운데"],["right","오른쪽"]].map(([v,l])=>`<option value="${v}" ${(config.align||"left")===v?"selected":""}>${l}</option>`).join("")}</select></label><div class="grid2"><label>월 숫자<select id="monthNumberFormat"><option value="padded" ${config.numberFormat!=="plain"?"selected":""}>03</option><option value="plain" ${config.numberFormat==="plain"?"selected":""}>3</option></select></label><label>월 영문<select id="monthEnglishFormat">${[["upper","MARCH"],["title","March"],["short","MAR"]].map(([v,l])=>`<option value="${v}" ${(config.englishFormat||"upper")===v?"selected":""}>${l}</option>`).join("")}</select></label><label>연도<select id="monthYearFormat"><option value="full" ${config.yearFormat!=="short"?"selected":""}>2027</option><option value="short" ${config.yearFormat==="short"?"selected":""}>27</option></select></label></div><p class="calendar-master-note">12개월 공통 설정입니다. 단독 구성은 한 요소만 표시합니다. 직접 입력한 월 제목은 그대로 유지됩니다.</p><button id="applyMonthComposition" class="action">월 표시 구성 저장</button></div>`;
 }
 if(p.role==="monthly-front"&&monthTitleEditing){
  const typography=project.template.masters.calendar.calendarLayout?.monthTitle?.style||{};
  design+=`<div class="section"><span class="layer-chip">월 표시 글꼴·크기·색상</span><p class="calendar-master-note">12개월 공통 설정입니다. 빈 값은 기존 템플릿 스타일을 유지합니다. 글자가 넘치면 월 표시 개체의 크기를 조절하세요. 격자 크기는 바뀌지 않습니다.</p><label>글꼴<select id="monthFontFamily"><option value="">기존 템플릿 글꼴 유지</option>${window.ACDLFontCatalog.choices(typography.fontFamily).map(font=>`<option value="${escapeAttr(font)}" ${typography.fontFamily===font?"selected":""}>${escapeAttr(font)}</option>`).join("")}</select></label><label>굵기<select id="monthFontWeight"><option value="">기존 굵기 유지</option>${[100,200,300,400,500,600,700,800,900].map(n=>`<option value="${n}" ${typography.fontWeight===n?"selected":""}>${n}</option>`).join("")}</select></label>${[["number","월 숫자"],["year","연도"],["english","영문 월"],["text","직접 입력 제목"]].map(([key,label])=>`<div class="grid2"><label>${label} 크기 (px)<input id="month-${key}-size" data-optional="true" type="number" min="1" max="240" step=".5" placeholder="자동 · 기존 글자 크기" title="빈 값은 저장된 숫자가 아니라 템플릿 상속값입니다." value="${typography[key+"Size"]??""}"></label><label>${label} 색상<input id="month-${key}-color" type="text" pattern="#[a-fA-F0-9]{6}" placeholder="#RRGGBB · 빈 값은 유지" value="${typography[key+"Color"]||""}"></label>${key!=="text"?`<label>${label} 글꼴<select id="month-${key}-font"><option value="">공통 글꼴 사용</option>${window.ACDLFontCatalog.choices(typography[key+"FontFamily"]).map(font=>`<option value="${escapeAttr(font)}" ${typography[key+"FontFamily"]===font?"selected":""}>${escapeAttr(font)}</option>`).join("")}</select></label><label>${label} 굵기<select id="month-${key}-weight"><option value="">공통 굵기 사용</option>${[100,200,300,400,500,600,700,800,900].map(n=>`<option value="${n}" ${typography[key+"FontWeight"]===n?"selected":""}>${n}</option>`).join("")}</select></label>`:""}</div>`).join("")}<div class="grid2"><label>요소·줄 간격 (px)<input id="monthGap" data-optional="true" type="number" min="0" max="100" step=".5" placeholder="기존 값 유지" value="${typography.gap??""}"></label><label>기존 구성의 세로 간격 (px)<input id="monthMetaGap" data-optional="true" type="number" min="0" max="100" step=".5" placeholder="기존 값 유지" value="${typography.metaGap??""}"></label></div><button id="applyMonthTypography" class="action">월 표시 스타일 저장</button></div>`;
 }
 if(p.role==="monthly-front"&&(monthTitleEditing||calendarEditing)){
  const removeIds=monthTitleEditing?["masterCalendarDesignPreset","masterWeekdayStyle","masterGridStyle","masterMaxEvents"]:["masterCalendarDesignPreset","masterMonthTitleStyle","masterMonthTitleAlign","masterTitleSize"];
  for(const id of removeIds)design=design.replace(new RegExp(`<label>[^<]*<(?:select|input) id="${id}"[\\s\\S]*?</label>`),"");
  design=design.replace("12개월 공통 월력 디자인",monthTitleEditing?"12개월 공통 월 표시":"12개월 공통 월력 격자").replace("월력 기본 스타일 저장",monthTitleEditing?"월 표시 형식 저장":"격자 스타일 저장");
 }
 if(!monthTitleEditing){
 const ann=window.ACDLSharedCalendarAnnotations.normalize(project.template.masters.calendar.calendarLayout?.annotations),cfg=ann||{fontSize:6,colorMode:'inherit',color:'#344054',saturdayColor:'#2463a6',holidayColor:'#d92d20'};
 const referenceColors=window.ACDLSharedCalendarAnnotations.normalizeColors(project.template.masters.calendar.calendarLayout?.referenceColors),categoryColorFields=Object.entries({anniversaries:'기념일',solarTerms:'24절기',lunars:'음력'}).map(([key,label])=>`<label>${label} 색상<select id="referenceColorMode-${key}"><option value="inherit" ${referenceColors[key].mode==='inherit'?'selected':''}>날짜색 따름</option><option value="custom" ${referenceColors[key].mode==='custom'?'selected':''}>지정색 사용</option></select><input id="referenceColor-${key}" type="color" aria-label="${label} 지정색" value="${referenceColors[key].color}"></label>`).join('');

 design+=`<div class="section"><span class="layer-chip">달력 부가정보</span><div class="hint">표시할 항목은 템플릿 설정을 따릅니다. 12개월 월력 앞면 공통 설정입니다.</div><label>표시 스타일<select id="annotationLayout"><option value="" ${!ann?'selected':''}>기존 템플릿 표시 유지</option>${window.ACDLSharedCalendarAnnotations.labels.map(([v,l])=>`<option value="${v}" ${ann?.layout===v?'selected':''}>${l}</option>`).join('')}</select></label><label>글자 크기 (pt)<input id="annotationFontSize" type="number" min="4" max="18" step=".5" value="${cfg.fontSize}"></label><div class="hint">공휴일 이름은 휴일색을 사용합니다. 쉬지 않는 기념일은 날짜를 휴일색으로 바꾸지 않습니다.</div>${categoryColorFields}<div class="hint">월력 글꼴 사용 · 오른쪽 여백 1.2mm · 중복 제거 · 긴 이름 줄바꿈 · 공간 부족 시 80%까지 자동 축소</div><button id="applyCalendarAnnotations" class="action">부가정보 스타일 저장</button></div>`;
 const rs=project.template.masters.calendar.rangeEventStyle;
 const scheduleMode=window.ACDLSharedSchedule.displayModes.includes(rs.displayMode)?rs.displayMode:'bar';
 design+=`<div class="section desk-schedule-inspector">
  <span class="layer-chip">일정 표시</span><small class="desk-schedule-scope">전체 월력 적용</small>
  <input id="rangeDisplayMode" type="hidden" value="${scheduleMode}">
  <div class="desk-schedule-modes" role="group" aria-label="일정 표시 방식">
   ${[['bar','색상 막대'],['text','텍스트만'],['line','가는 선']].map(([mode,label])=>`<button type="button" data-desk-schedule-mode="${mode}" aria-pressed="${scheduleMode===mode}"><span class="desk-schedule-example ${mode}" aria-hidden="true"><span>학교 일정</span></span>${label}</button>`).join('')}
  </div>
  <label class="desk-schedule-check"><span>일정 앞 불릿 표시</span><input id="rangeBullet" type="checkbox" ${rs.bullet?'checked':''}></label>
  <div id="rangeTextOptions" ${scheduleMode==='text'?'':'hidden'}>
   <label class="desk-schedule-check"><span>일정을 '/'로 이어서 표시</span><input id="rangeJoinText" type="checkbox" ${rs.joinText?'checked':''}></label>
   <label class="desk-schedule-check"><span>구간 일정을 날짜별 표시</span><input id="rangeEachDay" type="checkbox" ${rs.rangeEachDay?'checked':''}></label>
  </div>
  <div class="range-style-grid">
   <label>일정 글자 크기(pt)<input id="rangeFontSizePt" data-optional="true" type="number" min="3" max="18" step=".5" value="${rs.fontSizePt||''}" placeholder="자동"></label>
   <label><span id="rangeHeightLabel">${scheduleMode==='text'?'일정 줄 높이(px)':'일정 영역 높이(px)'}</span><input id="rangeBarHeight" data-optional="true" type="number" min="1" max="24" step="1" value="${rs.deskDateSchedule?rs.barHeight??'':rs.barHeight||14}" placeholder="자동"></label>
  </div>
  <div id="rangeAdaptiveOptions" ${scheduleMode==='bar'?'':'hidden'}>
   <label class="desk-schedule-check"><span>일정 막대 높이 자동 조절</span><input id="rangeAutoBarHeight" type="checkbox" ${rs.autoBarHeight!==false?'checked':''}></label>
   <div id="rangeAdaptiveFields" ${rs.autoBarHeight!==false?'':'hidden'}><div class="range-style-grid">
    <label>최대 표시 줄 수<select id="rangeLabelMaxLines">${[1,2,3,4].map(n=>`<option value="${n}" ${Number(rs.labelMaxLines||4)===n?'selected':''}>${n}줄</option>`).join('')}</select></label>
    <label>최소 글자 크기(pt)<select id="rangeLabelMinPt">${[5.9,5.8,5.7,5.6,5.5,5.4,5.3].map(n=>`<option value="${n}" ${Number(rs.labelMinPt||5.3)===n?'selected':''}>${n.toFixed(1)}</option>`).join('')}</select></label>
   </div></div>
  </div>
  <label>초과 일정<select id="rangeOverflowStyle"><option value="count" ${rs.overflowStyle!=="hide"?"selected":""}>+N개 표시</option><option value="hide" ${rs.overflowStyle==="hide"?"selected":""}>숨김</option></select></label>
  <p class="hint">자동 조절 시 겹치는 일정의 전체 문구를 우선하고 글자 크기, 줄 수, 막대 높이를 함께 맞춥니다.</p>
  <button id="applyRangeEventStyle" class="action">일정 표시 설정 저장</button>
 </div>`;
 if(p.role.includes('cover-front'))design+=`<div class="section"><label>표지 제목 크기<input id="coverTitleSize" type="number" min="20" max="50" value="${project.template.masters.cover.titleSize}"></label><button id="applyCoverMaster" class="action">표지 Master 설정 저장</button></div>`;
 }
 const validationMessages=validate();
 if(validationMessages.length)content+=`<div class="section validation warn">${validationMessages.join("<br>")}</div>`;
 }
 if(canPromoteSelectedToMonthlyMaster()){
  layout+=`<div class="section master-apply-card"><strong>새 개체를 월력 공통으로 추가</strong><p>${p.role==="monthly-back"?"현재 개체를 각 월력 뒷면에 복제합니다. 기존 구성은 교체하지 않습니다.":"현재 월에 새로 만든 개체를 공통 Master로 옮겨 같은 면에 추가합니다."}</p><button id="promoteToMonthlyMaster" class="action">새 개체를 ${monthlyMasterLabel(p)}에 추가</button><div class="master-scope-note">적용 대상: ${monthlyPagesForRole(p.role).length}개 면</div></div>`;
 }else if(sourceElement()?.shadowOfMasterElementId&&selectedElementScope==="page"&&["monthly-front","monthly-back"].includes(p.role)){
  layout+=`<div class="section master-apply-card"><strong>이 월만 별도 편집</strong><p>위의 배치 정보 저장은 이 월에만 적용됩니다.</p><button id="restoreMonthlyMaster" class="secondary" type="button">이 월의 별도 편집 취소</button></div>`;
 }else if(sourceElement()&&selectedElementScope==="page"&&["monthly-front","monthly-back"].includes(p.role)){
  layout+=`<div class="section master-apply-card"><strong>기존 월력 개체</strong><p>새 개체 추가 버튼은 표시하지 않습니다. 위의 배치 정보 저장은 선택한 개체에만 적용됩니다.</p></div>`;
 }else if(sourceElement()&&selectedElementScope==="master"&&(p.role==="monthly-front"||p.role==="monthly-back")){
  const item=sourceElement(),overridden=monthlyPagesForRole(p.role).filter(page=>pageElements(page).some(local=>local.shadowOfMasterElementId===item.id));
  layout+=`<div class="section master-apply-card"><strong>12개월 공통 개체</strong><p>이 개체의 위치와 크기는 ${monthlyMasterLabel(p)}에 공통으로 반영됩니다.${overridden.length?` 단, 별도 편집된 ${overridden.length}개 월은 현재 공통 배치를 따르지 않습니다.`:""}</p><button id="detachMonthlyMaster" class="secondary" type="button">이 월만 별도 편집</button></div>`;
 }
 if(sourceElement()?.type==="memo")design+=memoTitleStylePanel(sourceElement(),p)+memoLineStylePanel(sourceElement());
 if(sourceElement()?.type==="text"&&["monthly-front","monthly-back"].includes(p.role)&&window.ACDLProjectDocument.isPageMonthBinding(sourceElement().binding)&&window.ACDLSharedScreenComposition.monthlyKeyMatches(project,p,sourceElement())?.length>1){
  content+=`<div class="section master-apply-card"><strong>${monthlyMasterLabel(p)}에 적용</strong><p>현재 저장된 월 표시 형식만 적용합니다. 각 페이지의 월 값과 대체 텍스트는 유지됩니다.</p><button id="applyMonthlyObjectFormat" class="action">저장된 월 표시 형식을 전체 월에 적용</button></div>`;
 }
 if(sourceElement()&&['monthly-front','monthly-back'].includes(p.role)){
  const note=`<p>먼저 위의 변경사항을 저장한 뒤 적용하세요. 월별 사진·문구·연결 데이터는 유지됩니다.</p>`;
  const adding=p.role==="monthly-back"&&canPromoteSelectedToMonthlyMaster();
  design+=`<div class="section master-apply-card"><strong>${monthlyMasterLabel(p)}에 적용</strong>${adding?"<p>새 개체를 다른 월에도 추가합니다. 기존 구성은 유지합니다.</p>":note}<button id="applyMonthlyObjectStyle" class="action">${adding?"새 개체를 전체 월에 추가":"저장된 스타일을 전체 월에 적용"}</button></div>`;
  layout+=`<div class="section master-apply-card"><strong>${monthlyMasterLabel(p)}에 적용</strong>${note}<button id="applyMonthlyObjectGeometry" class="action">${adding?"새 개체를 전체 월에 추가":"저장된 배치를 전체 월에 적용"}</button></div>`;
 }
 const selected=sourceElement();
 if(selected?.type==="event-list"&&selected.displayMode==="month"){
  const automatic=selected.titleMode==="auto"||selected.titleMode!=="custom"&&(selected.titleTemplate||/^\d+월 학사일정$/.test(selected.title||""));
  content=content.replace('<label>목록 제목',`<label>제목 표시<select id="eventListTitleMode"><option value="auto" ${automatic?"selected":""}>해당 월 제목 자동 표시</option><option value="custom" ${!automatic?"selected":""}>직접 입력한 제목</option></select></label><label>목록 제목`);
  content=content.replace(/<label(?: [^>]*)?>[\s\S]*?<\/label>/g,label=>/id="eventList(?:StartMonth|MonthCount)"/.test(label)?"":label);
 }
 if(selected?.type==="event-list"&&selected.displayMode==="year-by-month"){
  for(const id of ["eventListTitle","eventListMonthCount","eventListMaxItems","eventListColumns","eventListFontSize","eventListMinFontSize","eventListAutoShrink"]){
   // Remove only the label that contains this control, without consuming earlier labels.
   content=content.replace(/<label(?: [^>]*)?>[\s\S]*?<\/label>/g,label=>label.includes(`id="${id}"`)?"":label);
   design=design.replace(/<label(?: [^>]*)?>[\s\S]*?<\/label>/g,label=>label.includes(`id="${id}"`)?"":label);
  }
  design="";
  content+=`<div class="section hint">12개월 일정은 선택한 월별 배치에 따라 표시합니다. 각 월 제목과 영역은 스타일 탭에서 편집합니다.</div>`;
 }
 if(selected?.type==="year-calendar"&&["vertical-three-month-groups","horizontal-four-month-groups"].includes(selected.layoutType)){
  design=design.replace(/<label(?: [^>]*)?>[\s\S]*?<\/label>/g,label=>label.includes('id="yearCalendarColumns"')?"":label);
 }
 if(selected?.type==="event-list"&&selected.displayMode!=="year-by-month"){
  design=design.replace(/<label(?: [^>]*)?>[\s\S]*?<\/label>/g,label=>label.includes('id="eventListFontSize"')?"":label);
 }
 if(selected?.type==="memo"&&selected.hideTitle&&selected.memoLayout!=="monthly-scheduler"&&!selected.style?.structuredPlanner){
  content=content.replace(/<label(?: [^>]*)?>[\s\S]*?<\/label>/g,label=>/id="(?:memoLayout|widgetTitle)"/.test(label)?"":label);
  content=content.replace('min="3" max="20"','min="0" max="20"').replace('value="'+(selected.lineCount||8)+'"','value="'+(selected.lineCount??8)+'"');
  content+=`<div class="section hint">${window.ACDLSharedScreenComposition.linkedMemoHeading(project,p,selected)?"제목 글꼴은 스타일 탭에서 수정할 수 있습니다. 월별 제목 문구 편집은 제목 텍스트를 선택하세요.":"제목과 월 표시는 각각의 텍스트 개체에서 편집합니다."}</div>`;
 }
 const schedulerRole=window.ACDLSchedulerTemplateLayouts?.roleFor(p);
 if(!sourceElement()&&appMode==='designer'&&project.productType.category==='desk'&&schedulerRole){
  const monthly=schedulerRole==='month-back',layouts=window.SchedulerLayouts.choices(schedulerRole);
  const basicId=p.aiMonthBackComposition?.layoutId?.replace(/^editor-basic-/,""),currentBasic=p.schedulerLayout?.id?"scheduler":MONTH_BACK_BASIC_PRESETS[basicId]?basicId:"custom";
  content+=`<section class="section">${monthly?`<strong>월력 뒷면 기본 구성</strong><select id="monthBackBasicSelect" aria-label="월력 뒷면 기본 구성"><option value="custom">현재 구성 유지 / 사용자 정의</option>${Object.entries(MONTH_BACK_BASIC_PRESETS).map(([id,preset])=>`<option value="${id}" ${currentBasic===id?'selected':''}>${preset.label}</option>`).join('')}<option value="scheduler" ${currentBasic==='scheduler'?'selected':''}>월간 스케줄러</option></select>`:""}
  <div id="schedulerChoiceGroup" ${monthly&&currentBasic!=='scheduler'?'hidden':''}><strong>${monthly?'월간':'연간'} 스케줄러 구성</strong>
  <select id="applySchedulerLayoutSelect" aria-label="스케줄러 구성"><option value="">구성 선택</option>${layouts.map(layout=>`<option value="${layout.id}" ${p.schedulerLayout?.id===layout.id?'selected':''}>${escapeAttr(layout.title)}</option>`).join('')}</select>
  ${p.schedulerMatch?.note?`<p class="hint">양식 매칭 검토 · ${escapeAttr(p.schedulerMatch.note)}</p>`:""}</div>
  ${monthly?'<label>적용 범위<select id="applySchedulerScope"><option value="page">현재 월력 뒷면</option><option value="all">전체 월력 뒷면</option></select></label>':''}
  <p class="resource-description">배경은 유지하고 구성 개체를 교체합니다. 적용 후 각 개체를 편집할 수 있습니다.</p>
  <button type="button" class="action" id="applySchedulerLayoutBtn" ${monthly&&currentBasic==='custom'?'disabled':''}>구성 적용</button></section>`;
 }
 if(appMode==='designer'&&['image','image-frame'].includes(sourceElement()?.type)){
  const photos=(project.template.resources?.assets||[]).filter(asset=>asset.origin==='editor-monthly-photo');
  if(photos.length)content+=`<section class="section"><strong>등록된 월력 사진</strong><select id="registeredMonthlyPhoto"><option value="">사진 선택</option>${photos.map(asset=>`<option value="${escapeAttr(asset.id)}">${escapeAttr(asset.alt||asset.id)}</option>`).join('')}</select><button type="button" class="action" id="applyRegisteredMonthlyPhoto">선택 사진 적용</button></section>`;
 }
 const empty=tab=>`<div class="inspector-tab-empty">${!sourceElement()?"개체를 선택하면 해당 개체의 콘텐츠·스타일·배치 설정이 표시됩니다.":tab==="content"?"선택한 개체의 콘텐츠 설정이 없습니다.":tab==="design"?"선택한 개체의 디자인 설정이 없습니다.":"선택한 개체의 배치 설정이 없습니다."}</div>`;
 ins.innerHTML=`${appMode==="designer"?pageSettingsEntryHTML(p):""}${p.role==="monthly-front"&&(monthTitleEditing||calendarEditing)?`<div class="section"><strong>현재 선택: ${monthTitleEditing?"월 표시":"월력 격자"}</strong></div>`:""}${inspectorTabsHTML()}<div class="inspector-tab-panel ${inspectorActiveTab==="content"?"active":""}" data-panel="content">${content||empty("content")}</div><div class="inspector-tab-panel ${inspectorActiveTab==="design"?"active":""}" data-panel="design">${design||empty("design")}</div><div class="inspector-tab-panel ${inspectorActiveTab==="layout"?"active":""}" data-panel="layout">${layout||empty("layout")}</div>`.replace(/(<input\b[^>]*\btype="color"[^>]*\bvalue=")transparent(")/gi,'$1#ffffff$2');
 el("monthBackBasicSelect")?.addEventListener("change",()=>{
  const value=el("monthBackBasicSelect").value;
  el("schedulerChoiceGroup").hidden=value!=="scheduler";
  el("applySchedulerLayoutBtn").disabled=value==="custom";
 });
 el("applySchedulerLayoutBtn")?.addEventListener("click",()=>{
  const basic=el("monthBackBasicSelect")?.value,id=el("applySchedulerLayoutSelect")?.value;
  if(basic==="custom")return;
  if((!basic||basic==="scheduler")&&!id){showEditorToast("적용할 스케줄러 구성을 선택하세요.");return;}
  const targets=el("applySchedulerScope")?.value==="all"?project.book.pageInstances.filter(page=>page.role==="monthly-back"):[p];
  if(!confirm(`선택한 ${targets.length}면의 기존 구성 개체를 교체할까요? 배경은 유지됩니다.`))return;
  try{
   snapshot();
   const results=window.ACDLSchedulerTemplateLayouts.applyBatch(project,targets,{basicId:basic&&basic!=="scheduler"?basic:null,layoutId:id,makeElement:aiMonthBackElement});
   selectedElementId=null;selectedElementScope=null;resetInspectorEditState();markDirty();render();
   showEditorToast(`구성을 ${results.length}면에 적용했습니다.`);
  }catch(error){console.error("페이지 구성 적용 실패",error);showEditorToast("구성을 적용하지 못했습니다: "+error.message);}

 });
 el("applyRegisteredMonthlyPhoto")?.addEventListener("click",()=>applyEditorLibraryImage(window.ACDLTEImageLibrary.find(project,el("registeredMonthlyPhoto").value)));
 const selectedItem=sourceElement();
 for(const [id,value] of [["elemTextBinding",window.ACDLProjectDocument.isPageMonthBinding(selectedItem?.binding)?"calendar.currentMonth":selectedItem?.binding],["elemFontFamily",selectedItem?.style?.fontFamily]]){
  const node=el(id);if(node&&value&&![...node.options].some(option=>option.value===value)){node.add(new Option(value,value,true,true));}
 }
 const planStyle=el("elemPlanMonthStyle"),bindingControl=el("elemTextBinding");
 const monthFormat=el("elemMonthFormat"),monthFormatField=el("elemMonthFormatField");
 if(monthFormat&&bindingControl){const refresh=()=>{const enabled=bindingControl.value==="calendar.currentMonth";monthFormat.disabled=!enabled;monthFormatField.hidden=!enabled;monthFormatField.style.display=enabled?"":"none";};bindingControl.addEventListener("change",refresh);bindingControl.addEventListener("input",refresh);refresh();}

 if(planStyle&&bindingControl){const refresh=()=>{planStyle.disabled=bindingControl.value!=="calendar.year";};bindingControl.addEventListener("change",refresh);bindingControl.addEventListener("input",refresh);refresh();}
 if(calendarEditing&&!monthTitleEditing&&!sourceElement())setupCalendarGridAppearance(ins);
 if((calendarEditing||monthTitleEditing)&&!sourceElement())setupCalendarInspectorSections(ins);
 setupInspectorTabs();bindInspector();setupInspectorFeedback();setupCalendarFontPreviews(ins);
 inspectorRenderedKey=inspectorSelectionKey();
 if(drafts.length){const current=ins;queueMicrotask(()=>{
  if(draftVersion!==inspectorRenderVersion||current!==el("inspector")||draftKey!==inspectorSelectionKey())return;
  for(const draft of drafts){
   const node=el(draft.id);
   if(!node||!current.contains(node))continue;
   if(draft.wall&&node.tagName==="SELECT"&&![...node.options].some(option=>option.value===draft.value))continue;
   node.value=draft.value;node.checked=draft.checked;node.dispatchEvent(new Event("input",{bubbles:true}));
  }
 });}
}

function dateStripStyleHint(style){
 if(style==="editorial-large-month")return "왼쪽에 작은 연도와 큰 월 숫자·작은 월 글자를 표시하고, 오른쪽에 영문 요일과 굵은 날짜를 두 줄로 배치합니다. 토요일은 파랑, 일요일·공휴일은 빨강입니다. 기본은 배경·구분선 없음입니다.";
 if(style==="editorial-inline")return "왼쪽에 연월 제목, 오른쪽에 날짜를 한 줄로 표시합니다. 이 스타일은 요일을 표시하지 않습니다.";
 if(style==="editorial-two-row")return "왼쪽에 연월 제목, 오른쪽 위 줄에 영문 요일(SMTWTFS), 아래 줄에 날짜를 표시합니다. 요일·날짜 표시 여부는 콘텐츠 탭에서 설정합니다.";
 return "위 줄에 영문 요일(SMTWTFS), 아래 줄에 날짜를 표시합니다. 연월 제목은 포함하지 않습니다.";
}
function bindInspector(){
 const bind=(id,fn)=>{if(el(id))el(id).addEventListener("click",fn)};
 const contactBinding=el("elemTextBinding"),contactOptions=el("elemContactOptions");
 if(contactBinding&&contactOptions){
  contactBinding.addEventListener("change",()=>{const active=contactBinding.value==="school.contacts";contactOptions.hidden=!active;contactOptions.style.display=active?"":"none";});
  const contactLayout=el("elemContactLayout"),refresh=()=>{const include=["inline-website","stacked-website"].includes(contactLayout?.value);contactOptions.querySelectorAll('[data-contact-kind="website"]').forEach(label=>{label.hidden=!include;label.style.display=include?"":"none";});};
  contactLayout?.addEventListener("change",refresh);refresh();
  for(const [id,checked] of [["elemContactsAll",true],["elemContactsNone",false]])bind(id,()=>{contactOptions.querySelectorAll("[data-contact-choice]").forEach(node=>{node.checked=checked;node.dispatchEvent(new Event("change",{bubbles:true}));});});
 }

 const titleMode=el("eventListTitleMode"),titleInput=el("eventListTitle");
 if(titleMode&&titleInput){const refresh=()=>{titleInput.disabled=titleMode.value==="auto";};titleMode.addEventListener("change",refresh);titleMode.addEventListener("input",refresh);refresh();}
 if(project.template?.metadata?.sampleFamily==="desk-6")el("masterCalendarDesignPreset")?.querySelector('option[value="sample-3"]')?.remove();
 bind("applySemanticSample",()=>{
  const i=sourceElement();if(!i||i.type!=="semantic-object")return;
  change(()=>{
   ensureSemanticTemplateData(i);
   const next={...(i.sampleContent||{})};
   if(el("semanticName")){next.name=el("semanticName").value;if(i.role==="school-song")i.titleOverride=next.name;}
   if(el("semanticDescription"))next.description=el("semanticDescription").value;
   if(semanticImageDraftElementId===i.id&&semanticImageDraft)next.image=semanticImageDraft;
   i.sampleContent=next;
   semanticImageDraft=null;semanticImageDraftElementId=null
  });
  showEditorToast("템플릿 샘플 콘텐츠를 저장했습니다.")
 });
 bind("applySemanticBinding",()=>{
  const i=sourceElement();if(!i||i.type!=="semantic-object")return;
  change(()=>{
   i.bindingEnabled=el("semanticBindingMode").value==="bound";
   i.binding=i.bindingEnabled?el("semanticBindingPath").value:null;
   i.fallbackToSample=el("semanticFallback").checked;
   
  });
  showEditorToast(i.bindingEnabled?"실제 학교 데이터 Binding을 저장했습니다.":"고정 콘텐츠 개체로 변경했습니다.")
 });
 bind("applySemanticTemplate",()=>change(()=>{
  const i=sourceElement();i.style||={};
  if(el("semanticLayout"))i.layoutPreset=el("semanticLayout").value;
  if(el("semanticShowTitle"))i.showTitle=el("semanticShowTitle").checked;
  if(el("semanticTitleOverride"))i.titleOverride=el("semanticTitleOverride").value.trim()||semanticRoleLabel(i.role);
  if(el("semanticTitleSize"))i.style.titleSize=Number(el("semanticTitleSize").value);
  if(el("semanticDescriptionSize"))i.style.descriptionSize=Number(el("semanticDescriptionSize").value);
  if(el("semanticTextAlign"))i.style.textAlign=el("semanticTextAlign").value;
  if(i.role==="school-building"&&el("photoSoftEdgePt"))i.style.softEdgePt=window.ACDLPhotoFrameModel.softEdgeSize(el("photoSoftEdgePt").value);
  
 }));
 bind("replaceSemanticImage",()=>{pendingSemanticRole=sourceElement()?.role;el("semanticImageInput").click()});
 bind("applyCalendarAnnotations",()=>change(()=>{const master=project.template.masters.calendar;master.calendarLayout||={};const layout=el('annotationLayout').value;master.calendarLayout.referenceColors=window.ACDLSharedCalendarAnnotations.normalizeColors(Object.fromEntries(['anniversaries','solarTerms','lunars'].map(key=>[key,{mode:el('referenceColorMode-'+key).value,color:el('referenceColor-'+key).value}])));if(!layout){delete master.calendarLayout.annotations;return;}master.calendarLayout.annotations=window.ACDLSharedCalendarAnnotations.normalize({layout,fontSize:el('annotationFontSize').value});}));
 bind("applyCalendarRegion",()=>change(()=>{const r=calendarEditRegion();r.x=Number(el("calX").value);r.y=Number(el("calY").value);r.width=Number(el("calW").value);r.height=Number(el("calH").value);r.width=Math.max(monthTitleEditing?5:25,Math.min(100,r.width));r.height=Math.max(monthTitleEditing?2:25,Math.min(100,r.height));r.x=Math.max(0,Math.min(r.x,100-r.width));r.y=Math.max(0,Math.min(r.y,100-r.height))}));
 bind("resetCalendarRegion",()=>change(()=>Object.assign(calendarRegion(),{x:5,y:16,width:90,height:79})));
 bind("calendarPresetFull",()=>applyCalendarRegionPreset("full"));
 bind("calendarPresetStandard",()=>applyCalendarRegionPreset("standard"));
 bind("calendarPresetCompact",()=>applyCalendarRegionPreset("compact"));
 bind("calendarPresetCenter",()=>applyCalendarRegionPreset("center"));
 bind("closeCalendarEditing",()=>{calendarEditing=false;monthTitleEditing=false;render()});
 bind("applyMemoWidget",()=>changeElement(i=>{i.memoLayout=el("memoLayout")?.value||"lines";if(i.memoLayout==="yearly-grid"){i.style={...i.style,structuredPlanner:true};}if(el("widgetTitle"))i.title=el("widgetTitle").value;if(el("memoLineCount"))i.lineCount=Number(el("memoLineCount").value);if(el("memoWeekCount"))i.weekCount=Number(el("memoWeekCount").value);if(el("memoShowMemo"))i.showMemo=el("memoShowMemo").checked;if(el("memoItemCount"))i.itemCount=Number(el("memoItemCount").value);if(el("memoYearlyColumns"))i.yearlyColumns=Number(el("memoYearlyColumns").value);if(el("memoLinesPerMonth"))i.linesPerMonth=Number(el("memoLinesPerMonth").value);if(el("memoMonthLabelStyle"))i.monthLabelStyle=el("memoMonthLabelStyle").value}));
 bind("applyMonthlyQuoteContent",()=>change(()=>{const key=monthlyQuoteKey(selectedPage());if(!key)return;ensureMonthlyQuotes();const current=project.book.monthlyQuotes[key]||{};project.book.monthlyQuotes[key]={...current,title:el("quoteTitle").value.trim()||"이 달의 명언",quoteKo:el("quoteKo").value.trim(),quoteEn:el("quoteEn").value.trim(),source:el("quoteSource").value.trim(),sourceStatus:"edited",translationType:current.translationType||"editorial"}}));
 bind("applyMonthlyQuoteStyle",()=>changeElement(i=>{i.style||={};i.style.titleSize=Number(el("quoteTitleSize").value);i.style.quoteKoSize=Number(el("quoteKoSize").value);i.style.quoteEnSize=Number(el("quoteEnSize").value);i.style.sourceSize=Number(el("quoteSourceSize").value);i.style.textAlign=el("quoteAlign").value;i.style.color=el("quoteColor").value;i.style.accentColor=el("quoteAccentColor").value;i.style.secondaryColor=el("quoteSecondaryColor").value;i.style.itemGap=Number(el("quoteItemGap").value);}));
 bind("applyPosterCalendarDesign",()=>change(()=>{const i=sourceElement();i.columns=Number(el('yearCalendarColumns').value);i.rowsMode=el('yearCalendarRowsMode').value;i.posterShowList=el('posterShowList').value==='true';i.posterGridStyle=el('posterGridStyle').value;i.posterEventSize=Number(el('posterEventSize').value);i.posterListSize=Number(el('posterListSize').value);i.posterReferenceSize=Number(el('posterReferenceSize').value);i.posterReferenceLayout=el('posterReferenceLayout').value;i.posterColorMode=el('posterColorMode').value;i.posterMonthColors||={};for(const input of document.querySelectorAll('[id^="posterMonthColor-"]'))i.posterMonthColors[input.id.split('-').at(-1)]=input.value;i.posterPolicyVersion=2;i.style||={};for(const [id,key] of [['yearCalendarColumnGap','columnGap'],['yearCalendarRowGap','rowGap'],['posterTitleSize','titleSize'],['posterDateSize','dateSize']])i.style[key]=Number(el(id).value);const cal=project.template.masters.calendar;cal.calendarLayout||={};cal.calendarLayout.referenceColors||={};for(const key of ['anniversaries','solarTerms','lunars'])cal.calendarLayout.referenceColors[key]={mode:el('posterRefMode-'+key).value,color:el('posterRefColor-'+key).value};}));
 bind("applyYearCalendarContent",()=>changeElement(i=>{const value=el("yearCalendarStartMonth").value;if(value)i.startMonth=Number(value);else delete i.startMonth;const oldMode=i.periodMode||"annual",mode=el("yearCalendarPeriodMode").value;i.periodMode=mode;i.yearOffset=Number(el("yearCalendarYearOffset").value);i.monthLabelStyle=el("yearCalendarMonthLabel").value;i.style||={};const oldPresentation=i.style.annualPresentation;i.style.annualPresentation=el("yearCalendarPresentation").value;i.style.currentMonthEmphasis=el("yearCalendarEmphasis").value;i.showAdjacentMonths=el("yearCalendarAdjacent").value!=="hide";if(mode!==oldMode){i.monthCount=mode==="three-month"?3:12;i.columns=mode==="three-month"?3:4;i.layoutType="open-grid";}if(i.style.annualPresentation==="number-led"){i.rowsMode="adaptive";i.layoutType="open-grid";if(oldPresentation!=="number-led"){i.style.dateSize=32;i.style.monthLabelSize=10;i.style.weekdaySize=8;i.style.dayGridStyle="none";}}}));
 bind("applyYearCalendarLayout",()=>changeElement(i=>{if(el("yearCalendarColumns"))i.columns=Number(el("yearCalendarColumns").value);i.rowsMode=el("yearCalendarRowsMode").value;i.style||={};i.style.columnGap=Number(el("yearCalendarColumnGap").value);i.style.rowGap=Number(el("yearCalendarRowGap").value)}));
 bind("applyYearCalendarTitle",()=>changeElement(i=>{
  i.style||={};
  const fields=i.monthLabelStyle==="number-en"?[["yearNumber","monthNumberFontFamily","monthNumberSize"],["yearEnglish","monthEnglishFontFamily","monthEnglishSize"]]:[["yearMonth","monthFontFamily","monthLabelSize"]];
  for(const [id,font,size] of fields){i.style[font]=el(id+"Font").value;const value=el(id+"Size").valueAsNumber;if(Number.isFinite(value))i.style[size]=value}
  if(i.monthLabelStyle==="number-en")delete i.style.monthFontFamily;
  i.style.primary=el("yearMonthColor").value;
 }));
 bind("applyYearCalendarRule",()=>change(()=>{
  const item=sourceElement(),legacy=annualLegacyRules(item);
  if(legacy.length&&!el("yearReplaceLegacyRules")?.checked){showEditorToast("기존 장식선 전환을 선택해 주세요.");return}
  const target=ensureCurrentPageEditTarget().item;
  if(!target)return;
  target.style||={};
  target.style.monthTitleRule={mode:el("yearRuleMode").value,color:el("yearRuleColor").value,width:Number(el("yearRuleWidth").value),accentColor:el("yearAccentColor").value,accentWidth:Number(el("yearAccentWidth").value),accentLength:Number(el("yearAccentLength").value),offset:Number(el("yearRuleOffset").value)};
  if(legacy.length){const page=selectedPage();project.book.elementsByPage[page.id]=pageElements(page).filter(element=>!legacy.includes(element));}
 }));
 bind("applyYearCalendarDays",()=>changeElement(i=>{
  i.style||={};i.style.dateFontFamily=el("yearDayFont").value;if(el("yearWeekdayFont")){i.style.weekdayFontFamily=el("yearWeekdayFont").value;i.style.weekdaySize=Number(el("yearWeekdaySize").value);}
  if(el("yearCurrentMonthBackground")){i.style.currentMonthBackground=el("yearCurrentMonthBackground").value;i.style.currentMonthBackgroundOpacity=Math.max(0,Math.min(100,Number(el("yearCurrentMonthBackgroundOpacity").value)));}
  const size=el("yearDaySize").valueAsNumber;if(Number.isFinite(size))i.style.dateSize=size;
  for(const [id,key] of [["yearDayColor","dateColor"],["yearSaturdayColor","saturday"],["yearSundayColor","sunday"],["yearGridColor","lineColor"],["yearGridStyle","dayGridStyle"]])i.style[key]=el(id).value;
 }));
 bind("applyMiniCalendarContent",()=>changeElement(i=>{i.monthLabelStyle=el("miniMonthLabelStyle").value;i.showWeekdayHeader=el("miniShowWeekday").checked;}));
 const savePageBackground=all=>{
  const page=selectedPage(),color=el("monthlyPageBackground")?.value;
  if(!page||sourceElement()||!/^#[0-9a-f]{6}$/i.test(color)||all&&!["monthly-front","monthly-back"].includes(page.role))return;
  change(()=>{
   for(const target of all?monthlyPagesForRole(page.role):[page]){
    window.ACDLSharedScreenComposition.savePageBackgroundColor(target,color,project.book.elementsByPage[target.id]||[],project.template.masterElements?.[target.masterId]||[]);
   }
  });
 };
 bind("openPageBackgroundEditor",openPageBackgroundEditor);
 bind("restoreThemePageBackground",()=>change(()=>{const page=selectedPage();page.overrides||={};page.overrides.pageBackgroundArtworkHidden=false;}));
 bind("saveMonthlyPageBackground",()=>savePageBackground(false));
 bind("applyMonthlyPageBackground",()=>savePageBackground(true));
 bind("applyMiniCalendarStyle",()=>changeElement(i=>{i.style||={};i.style.preset=el("miniPreset").value;for(const key of ["dateSize","monthNumberSize","monthEnglishSize","titleGap","rowGap","dateWeight","ruleWidth","ruleGap"])i.style[key]=Number(el("miniExtra-"+key).value);for(const key of ["dateFontFamily","monthNumberFontFamily","monthEnglishFontFamily"])i.style[key]=el("miniExtra-"+key).value;i.style.bottomRule=el("miniBottomRule").checked;i.style.titleSize=Number(el("miniTitleSize").value);i.style.titleAlign=el("miniTitleAlign").value;i.style.primary=el("miniPrimary").value;i.style.lineColor=el("miniLineColor").value;i.style.weekdayColor=el("miniWeekdayColor").value;i.style.dateColor=el("miniDateColor").value;i.style.sunday=el("miniSunday").value;i.style.saturday=el("miniSaturday").value;i.style.gridLine=el("miniGridLine").checked;}));
 bind("applyScheduleWidget",()=>change(()=>{const i=sourceElement();i.title=el("widgetTitle").value;i.maxItems=Number(el("scheduleMaxItems").value)}));
 bind("applyEventListWidget",()=>change(()=>{const i=sourceElement();if(el("eventListTitle"))i.title=el("eventListTitle").value;if(el("eventListTitleMode"))i.titleMode=el("eventListTitleMode").value;if(el("eventListStartMonth"))i.startMonth=Number(el("eventListStartMonth").value);if(el("eventListMonthCount"))i.monthCount=Number(el("eventListMonthCount").value);i.displayMode=el("eventListDisplayMode")?.value||"limit";i.maxItems=Number(el("eventListMaxItems")?.value||i.maxItems||24);i.showEndDate=el("eventListShowEndDate").checked}));
 bind("applyEventListLayout",()=>change(()=>{const i=sourceElement(),columns=el("eventListColumns").value;i.columns=columns==="auto"?"auto":Number(columns||1);i.fontSize=Number(el("eventListFontSize")?.value||i.style?.fontSize||i.fontSize||8);i.style||={};i.style.fontSize=i.fontSize;i.minFontSize=Math.min(i.fontSize,Number(el("eventListMinFontSize").value||6));i.autoShrink=el("eventListAutoShrink").checked}));
 bind("applyDateStripContent",()=>change(()=>{const i=sourceElement();i.monthSource=el("dateStripMonthSource").value;i.year=Number(el("dateStripYear").value);i.month=Number(el("dateStripMonth").value);i.showWeekday=el("dateStripShowWeekday").checked;i.showDate=el("dateStripShowDate").checked}));
 el("dateStripStyle")?.addEventListener("change",()=>{const hint=el("dateStripStyleHint");if(hint)hint.textContent=dateStripStyleHint(el("dateStripStyle").value);if(el("dateStripStyle").value==="editorial-large-month"&&sourceElement()?.style?.stripStyle!=="editorial-large-month"&&el("dateStripBackground"))el("dateStripBackground").checked=false;});
 bind("applyDateStripDesign",()=>change(()=>{const i=sourceElement();i.style||={};i.style.background=el("dateStripBackground").checked;i.style.stripStyle=el("dateStripStyle").value;}));
 const editRun=clear=>{const field=el("elemText"),item=sourceElement();if(!field||!item||item.binding||field.selectionStart===field.selectionEnd){showEditorToast("부분 글꼴을 적용할 글자를 먼저 선택하세요.");return;}
  try{const text=field.value,patch=window.ACDLPageObjectModel.textRunPatch(text,item.style,field.selectionStart,field.selectionEnd,clear?{}:{fontFamily:el("elemRunFamily").value,fontSize:Number(el("elemRunSize").value),color:el("elemRunColor").value});
   changeElement(i=>{i.content=text;i.style={...i.style,...patch};delete i.themeYearArtwork;delete i.themeYearStyle;});}catch(e){showEditorToast(e.message);}
 };
 bind("mergeAdjacentText",()=>{const arr=pageElements(),parts=window.ACDLPageObjectModel.adjacentTextParts(arr,sourceElement()),merged=window.ACDLPageObjectModel.mergeTextParts(parts);if(!merged)return;snapshot();Object.assign(parts[0],merged);const remove=new Set(parts.slice(1).map(e=>e.id));project.book.elementsByPage[selectedPage().id]=arr.filter(e=>!remove.has(e.id));markDirty();render();showEditorToast("문구를 한 개의 텍스트 개체로 합쳤습니다.");});
 bind("applyTextRun",()=>editRun(false));bind("clearTextRun",()=>editRun(true));
 bind("centerLogoGroup",()=>{const item=sourceElement(),arr=selectedElementScope==="master"?masterElements():pageElements(),layouts=window.ACDLPageObjectModel.centeredLogoLayouts(arr,item?.metadata?.logoGroupId);if(!layouts.length){showEditorToast("이 페이지에서 이동 가능한 로고 묶음을 선택하세요.");return;}snapshot();for(const layout of layouts){const e=arr.find(o=>o.id===layout.id),dx=layout.x-e.x;e.x=layout.x;if(e.metadata?.combinedFrame)e.metadata.combinedFrame={...e.metadata.combinedFrame,x:e.metadata.combinedFrame.x+dx};}markDirty();render();showEditorToast("학교 로고 묶음을 가로 중앙에 배치했습니다.");});
 bind("applyTextContent",()=>changeElement(item=>{const choice=el("elemTextBinding")?.value;window.ACDLInspectorElement.apply(item,"text-content",{content:el("elemText").value,binding:choice==="school-name-song"?"school.name":choice});item.bindingEnabled=Boolean(item.binding);if(item.style?.textRunSource!==item.content||item.binding){if(item.style){delete item.style.textRuns;delete item.style.textRunSource;}}if(choice==="school.contacts"){item.contactLayout=window.ACDLPageObjectModel.contactLayout(el("elemContactLayout")?.value);const inputs=[...el("elemContactOptions").querySelectorAll("[data-contact-choice]")];item.contactSelection=!inputs.length?(item.contactSelection??null):inputs.every(node=>node.checked)?null:inputs.filter(node=>node.checked).map(node=>node.dataset.contactChoice);}if(choice==="school-name-song")item.format="school-song-title";else if(item.format==="school-song-title")delete item.format;if(item.role==="yearly-plan-month"){item.planMonthLabelStyle=el("elemPlanMonthStyle")?.value||"number-en";item.format=item.binding==="calendar.year"?"plan-month":"year-plain";}else if(item.binding==="calendar.year")item.format=el("elemYearFormat")?.value||"year-plain";else if(window.ACDLProjectDocument.isPageMonthBinding(item.binding))item.format=el("elemMonthFormat")?.value||"month-ko";else if(window.ACDLProjectDocument.monthTextFormats.includes(item.format))delete item.format}));
 bind("applyElementStyle",()=>changeElement(item=>{window.ACDLInspectorElement.apply(item,"text-style",{fontFamily:el("elemFontFamily").value,fontSize:el("elemFontSize").value,fontWeight:el("elemFontWeight").value,fontStyle:el("elemItalic").checked?"italic":"normal",underline:el("elemUnderline").checked,strike:el("elemStrike").checked,textAlign:el("elemAlign").value,verticalAlign:el("elemVerticalAlign").value,color:el("elemColor").value,letterSpacing:el("elemLetterSpacing").value,lineHeight:el("elemLineHeight").value,opacity:el("elemOpacity").value,background:el("elemBackground").checked,backgroundColor:el("elemBackgroundColor").value,strokeAlignment:el("elemStrokeAlignment").value,strokeWidth:el("elemStrokeWidth").value,strokeColor:el("elemStrokeColor").value,shadow:el("elemShadow").checked,shadowX:el("elemShadowX").value,shadowY:el("elemShadowY").value,shadowBlur:el("elemShadowBlur").value,shadowColor:el("elemShadowColor").value});window.ACDLMonthlyColorUI?.save(item.style); }));
 bind("applyImageEffects",()=>changeElement(item=>{item.imageStyle={...item.imageStyle,softEdgePt:window.ACDLPhotoFrameModel.softEdgeSize(el("photoSoftEdgePt").value)};}));
 bind("applyImageStyle",()=>changeElement(item=>{window.ACDLInspectorElement.apply(item,"image-style",{fit:el("elemFit").value,alt:el("elemAlt").value,lockAspect:el("elemLockAspect")?.value,brightness:el("elemBrightness")?.value,contrast:el("elemContrast")?.value,saturation:el("elemSaturation")?.value,opacity:el("elemImageOpacity")?.value,flipX:el("elemImageFlipX")?.value,flipY:el("elemImageFlipY")?.value});}));
 bind("replaceImageBtn",()=>{pendingImageElementId=selectedElementId;pendingImageElementScope=selectedElementScope;el("elementImageInput").click()});
 bind("applyElementGeometry",()=>changeElement(item=>{window.ACDLInspectorElement.apply(item,"geometry",{x:el("elemX").value,y:el("elemY").value,width:el("elemW").value,height:el("elemH").value,pageSize:project.productType?.pageSize});if(el("posterApplyOtherPages")?.checked)window.ACDLSharedMiniCalendar.applyPosterPlacement(project,selectedPage().id,item);pendingCanvasGeometrySaveId=null}));
 bind("bringForward",()=>changeElement(item=>item.zIndex=(item.zIndex||0)+1));
 bind("sendBackward",()=>changeElement(item=>item.zIndex=Math.max(0,(item.zIndex||0)-1)));
 bind("duplicateFromInspector",duplicateSelected);bind("deleteFromInspector",deleteSelected);

 bind("applyPageTitle",()=>change(()=>selectedPage().overrides.monthTitle=el("pageTitle").value.trim()));
 bind("applySurfaceTitle",()=>change(()=>selectedPage().overrides.title=el("surfaceTitle").value.trim()));
 el("masterCalendarDesignPreset")?.addEventListener("change",event=>{let preset=event.target.value;if(project.template?.metadata?.sampleFamily==="desk-6"&&preset==="sample-3"){preset="sample-6";event.target.value=preset;showEditorToast("6번 템플릿에는 6번 원본형 조합만 적용할 수 있습니다. 개별 스타일은 아래에서 수정할 수 있습니다.")}const map={"sample-6":{title:"number-stack",align:"left",weekday:"filled-tabs",grid:"boxed"},"sample-3":{title:"number-inline",align:"center",weekday:"outlined-pills",grid:"open-rows"}}[preset];if(!map)return;el("masterMonthTitleStyle").value=map.title;el("masterMonthTitleAlign").value=map.align;el("masterWeekdayStyle").value=map.weekday;el("masterGridStyle").value=map.grid});
 bind("applyMonthComposition",()=>change(()=>{const title=project.template.masters.calendar.calendarLayout.monthTitle;title.style=window.ACDLSharedMonthTitle.normalizeTypography({...title.style,composition:el("monthComposition").value,arrangement:el("monthArrangement").value,verticalAlign:el("monthVerticalAlign").value,reverse:el("monthReverse").value==="yes",align:el("monthAlign").value,numberFormat:el("monthNumberFormat").value,englishFormat:el("monthEnglishFormat").value,yearFormat:el("monthYearFormat").value})}));
 bind("applyMonthTypography",()=>change(()=>{const input={fontFamily:el("monthFontFamily").value,fontWeight:el("monthFontWeight").value,gap:el("monthGap").value,metaGap:el("monthMetaGap").value};for(const key of ["number","year","english","text"]){input[key+"Size"]=el(`month-${key}-size`).value;input[key+"Color"]=el(`month-${key}-color`).value;if(key!=="text"){input[key+"FontFamily"]=el(`month-${key}-font`).value;input[key+"FontWeight"]=el(`month-${key}-weight`).value}}project.template.masters.calendar.calendarLayout.monthTitle.style=window.ACDLSharedMonthTitle.normalizeTypography({...project.template.masters.calendar.calendarLayout.monthTitle.style,...input});window.ACDLMonthlyColorUI?.save(project.template.masters.calendar.calendarLayout.monthTitle.style)}));
 bind("applyMaster",()=>change(()=>{const calendar=project.template.masters.calendar;if(el("grid-weekday-mode")){calendar.calendarLayout||={};calendar.calendarLayout.gridAppearance=readCalendarGridAppearance();if(el("masterGridStyle")?.value==="number-led-english"&&window.ACDLCalendarPresetCatalog.resolvePresentation(calendar).gridStyle!=="number-led-english"){delete calendar.calendarLayout.gridAppearance.dateSize;calendar.calendarLayout.gridAppearance.dateFitPercent=94;}project.settings.showAdjacentMiniCalendars=el("grid-mini-visible").checked;}calendar.design||={};calendar.design.monthTitleAlign=el("masterMonthTitleAlign")?.value||calendar.design.monthTitleAlign||"left";calendar.design.monthTitleStyle=el("masterMonthTitleStyle")?.value||calendar.design.monthTitleStyle||"number-stack";calendar.design.weekdayStyle=el("masterWeekdayStyle")?.value||calendar.design.weekdayStyle||"filled-tabs";calendar.design.gridStyle=el("masterGridStyle")?.value||calendar.design.gridStyle||"boxed";calendar.design.presetId=el("masterCalendarDesignPreset")?.value||"custom";calendar.design.eventStyle="strong-bars";calendar.calendarOverrides={...(calendar.calendarOverrides||{}),monthTitleAlign:calendar.design.monthTitleAlign,monthTitleStyle:calendar.design.monthTitleStyle,weekdayStyle:calendar.design.weekdayStyle,gridStyle:calendar.design.gridStyle,eventStyle:calendar.design.eventStyle};if(el("masterTitleSize"))calendar.monthTitleSize=Number(el("masterTitleSize").value);if(el("masterMaxEvents")&&!el("applyRangeEventStyle"))calendar.eventMaxVisiblePerDay=Number(el("masterMaxEvents").value)}));
 const schedulePanel=el('applyRangeEventStyle')?.closest('.desk-schedule-inspector');
 if(schedulePanel){
  const modeInput=el('rangeDisplayMode');
  const modeButtons=schedulePanel.querySelectorAll('[data-desk-schedule-mode]');
  modeInput.addEventListener('input',()=>{
   const textMode=modeInput.value==='text';
   el('rangeTextOptions').hidden=!textMode;
   el('rangeAdaptiveOptions').hidden=modeInput.value!=='bar';
   el('rangeHeightLabel').textContent=textMode?'일정 줄 높이(px)':'일정 영역 높이(px)';
   modeButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.deskScheduleMode===modeInput.value)));
  });
  el('rangeAutoBarHeight').addEventListener('change',()=>{el('rangeAdaptiveFields').hidden=!el('rangeAutoBarHeight').checked;});
  modeButtons.forEach(button=>button.addEventListener('click',()=>{
   modeInput.value=button.dataset.deskScheduleMode;
   modeInput.dispatchEvent(new Event('input',{bubbles:true}));
   modeInput.dispatchEvent(Object.assign(new Event('change',{bubbles:true}),{acdlStyleChoice:true}));
  }));
 }
 bind("applyRangeEventStyle",()=>change(()=>{
  const calendar=project.template.masters.calendar;
  const mode=el('rangeDisplayMode').value;
  const s=window.ACDLSharedSchedule.transitionDisplayStyle(mode,calendar.rangeEventStyle);
  const font=el('rangeFontSizePt').valueAsNumber,height=el('rangeBarHeight').valueAsNumber;
  if(Number.isFinite(font))s.fontSizePt=s.minimumFontSizePt=Math.max(3,Math.min(18,font));
  else {delete s.fontSizePt;delete s.minimumFontSizePt;}
  if(Number.isFinite(height))s.barHeight=Math.max(1,Math.min(24,height));
  else delete s.barHeight;
  s.deskDateSchedule=true;
  if(el('rangeAutoBarHeight').checked){s.autoBarHeight=true;s.labelMaxLines=Number(el('rangeLabelMaxLines').value);s.labelMinPt=Number(el('rangeLabelMinPt').value);}
  else {s.autoBarHeight=false;delete s.labelMaxLines;delete s.labelMinPt;}
  s.bullet=el('rangeBullet').checked;
  s.joinText=el('rangeJoinText').checked;
  s.rangeEachDay=el('rangeEachDay').checked;
  s.maxLanes=window.ACDLCalendarDomain.SCHEDULE_MAX_LANES;
  s.overflowStyle=el('rangeOverflowStyle').value;
  calendar.rangeEventStyle=s;
 }));
 bind("applyMonthlyObjectFormat",()=>{if(inspectorDirty){showEditorToast("먼저 변경한 표시 방식을 저장하세요.");return;}const item=sourceElement();applyPageMonthFormatToAll(item,item?.format);});
 bind("applyImportedMonthFormat",()=>{if(inspectorDirty){showEditorToast("먼저 변경한 설정을 저장하세요.");return;}applyPageMonthFormatToAll(importedPageMonthTitle(),el("importedMonthFormat")?.value);});
 bind("selectImportedMonthTitle",()=>{if(!confirmDiscardInspectorChanges())return;const page=selectedPage(),item=importedPageMonthTitle(page);if(!item)return;calendarEditing=false;monthTitleEditing=false;selectedElementId=item.id;selectedElementScope=pageElements(page).includes(item)?"page":"master";inspectorActiveTab="design";render();});
 bind("applyMemoTitleStyle",()=>changeElement(item=>{
  const style={fontFamily:el("memoTitleFont").value,fontSize:Number(el("memoTitleSize").value),fontWeight:Number(el("memoTitleWeight").value),color:el("memoTitleColor").value,textAlign:el("memoTitleAlign").value};
  if(!window.ACDLSharedScreenComposition.applyMemoHeadingStyle(project,selectedPage(),item,style))item.style={...item.style,...style};
 }));
 bind("applyMemoLineStyle",()=>changeElement(item=>{
   item.style={...item.style,lineColor:el("memoLineColor").value,lineWidth:Number(el("memoLineWidth").value),lineStyle:el("memoLineStyle").value,lineOpacity:Number(el("memoLineOpacity").value),background:el("memoBackground").checked,backgroundColor:el("memoBackgroundColor").value,backgroundOpacity:Number(el("memoBackgroundOpacity").value)};
  }));
  bind("applyMonthlyObjectStyle",()=>applySelectedMonthlySettings("style"));
 bind("applyMonthlyObjectGeometry",()=>applySelectedMonthlySettings("geometry"));
 bind("promoteToMonthlyMaster",promoteSelectedToMonthlyMaster);
 bind("detachMonthlyMaster",()=>{
  const item=sourceElement();
  if(!item||selectedElementScope!=="master")return;
  snapshot();
  ensureCurrentPageEditTarget(item.id,"master",{explicit:true});
  markDirty();render();
  showEditorToast("이 월만 별도로 편집합니다. 이후 공통 개체 변경은 이 월에 반영되지 않습니다.");
 });
 bind("restoreMonthlyMaster",()=>{
  const item=sourceElement(),p=selectedPage();
  if(!item?.shadowOfMasterElementId||!masterElements(p).some(master=>master.id===item.shadowOfMasterElementId))return;
  if(!confirm("이 월의 별도 개체 설정을 제거하고 12개월 공통 개체로 되돌릴까요?"))return;
  snapshot();
  const arr=pageElements(p),idx=arr.findIndex(local=>local.id===item.id);
  if(idx<0)return;
  arr.splice(idx,1);
  selectedElementId=item.shadowOfMasterElementId;selectedElementScope="master";
  markDirty();render();showEditorToast("이 월을 공통 개체 설정으로 되돌렸습니다.");
 });
 bind("applyCoverMaster",()=>change(()=>applyCoverTitleSize(Number(el("coverTitleSize").value))));
 bind("addEvent",()=>openEventDialog());
 document.querySelectorAll("[data-delete-event]").forEach(b=>b.addEventListener("click",()=>change(()=>project.book.events=project.book.events.filter(e=>e.id!==b.dataset.deleteEvent))));
 document.querySelectorAll("[data-edit-event]").forEach(b=>b.addEventListener("click",()=>openEventDialog(project.book.events.find(e=>e.id===b.dataset.editEvent))));
}


function setupCalendarFontPreviews(container){
 for(const select of container.querySelectorAll('select')){
  if(![...select.options].some(option=>option.value==='Pretendard')||select.dataset.fontPreviewReady)continue;
  select.dataset.fontPreviewReady='1';
  const sample=document.createElement('span');sample.className='calendar-font-sample';sample.setAttribute('aria-label','선택한 글꼴 미리보기');select.insertAdjacentElement('afterend',sample);
  const update=()=>{const family=select.value||getComputedStyle(document.querySelector('.page')||document.body).fontFamily;sample.style.fontFamily=family+', "Noto Sans KR", sans-serif';sample.textContent=select.id==='grid-weekdayFont'?'일 월 화 수 목 금 토':select.id==='grid-dateFont'?'1 2 3 15 28 30 31':'2027 CALENDAR · 가나다';sample.title='선택한 글꼴: '+(select.selectedOptions[0]?.textContent||'템플릿 기본 글꼴');};
  select.addEventListener('change',update);select.addEventListener('input',update);update();
 }
}

const calendarGridPanelState={background:true,text:false,lines:false,mini:false};
function readCalendarGridAppearance(){
 const previous=window.ACDLSharedGridPresentation.normalizeAppearance(project.template.masters.calendar.calendarLayout?.gridAppearance);
 const value=previous.numberLedScheduleAware?{numberLedScheduleAware:true}:{};for(const key of ['weekday','date','mini']){
  const mode=el('grid-'+key+'-mode').value;
  value[key]=mode==='solid'?{mode,color:el('grid-'+key+'-color').value,opacity:Number(el('grid-'+key+'-opacity').value)}:{...previous[key],mode};
 }
 for(const key of ['weekdaySize','dateSize','weekdayColor','dateColor','weekdayFont','dateFont','lineColor','lineWidth'])value[key]=el('grid-'+key).value;
 for(const key of ['sundayBackground','saturdayBackground','weekdayRuleColor','weekdayRuleWidth','frameMode','weekdayRadius','datePadding'])value[key]=el('grid-'+key).value;
 for(const key of ['watermarkSize','watermarkOpacity','watermarkColor','watermarkFont','dateFitPercent'])if(el('grid-'+key))value[key]=el('grid-'+key).value;
 return window.ACDLSharedGridPresentation.normalizeAppearance(value);
}
function setupCalendarGridAppearance(container){
 const save=el('applyMaster');if(!save)return;const section=save.closest('.section'),s=window.ACDLSharedGridPresentation.normalizeAppearance(project.template.masters.calendar.calendarLayout?.gridAppearance),panels={};
 const add=(key,title)=>{const details=document.createElement('details');details.dataset.gridPanel=key;details.open=calendarGridPanelState[key];details.className='calendar-style-panel';details.innerHTML='<summary><span>'+title+'</span><small data-grid-summary></small></summary><div class="calendar-style-fields" data-grid-fields></div>';details.addEventListener('toggle',()=>calendarGridPanelState[key]=details.open);section.insertBefore(details,save);panels[key]=details;return details.querySelector('[data-grid-fields]')};
 const background=add('background','배경'),text=add('text','요일'),lines=add('lines','월 격자'),mini=add('mini','미니월력');
 const paint=(key,label)=>`<fieldset style="border:0;padding:6px 0;margin:0"><legend>${label}</legend><label>배경<select id="grid-${key}-mode">${(key==='mini'?[['inherit','날짜 격자와 동일'],['transparent','투명'],['solid','별도 색상'],['monthly','월별 배경색']]:[['transparent','투명'],['solid','단색']]).map(([value,name])=>`<option value="${value}" ${s[key].mode===value?'selected':''}>${name}</option>`).join('')}</select></label><div data-paint-fields="${key}"><label>배경색<input id="grid-${key}-color" type="color" value="${s[key].color}"></label><label>불투명도 (%)<input id="grid-${key}-opacity" type="number" min="0" max="100" value="${s[key].opacity}"></label></div></fieldset>`;
 background.innerHTML=paint('date','날짜 격자');
 if(['number-led','number-led-english'].includes(window.ACDLCalendarPresetCatalog.resolvePresentation(project.template.masters.calendar).gridStyle)){
  const english=window.ACDLCalendarPresetCatalog.resolvePresentation(project.template.masters.calendar).gridStyle==='number-led-english';
  background.innerHTML+=`<label>배경 월 표시 크기 (%)<input id="grid-watermarkSize" type="number" min="10" max="100" value="${s.watermarkSize??46}"></label><label>배경 월 표시 불투명도 (%)<input id="grid-watermarkOpacity" type="number" min="0" max="100" value="${s.watermarkOpacity??10}"></label><label>배경 월 표시 색상<input id="grid-watermarkColor" placeholder="월별 강조색" pattern="#[a-fA-F0-9]{6}" value="${s.watermarkColor??''}"></label>`;
  if(english)background.innerHTML+=`<label>배경 영문월 글꼴<select id="grid-watermarkFont"><option value="">기본 글꼴</option>${window.ACDLFontCatalog.choices(s.watermarkFont).map(f=>`<option ${s.watermarkFont===f?"selected":""}>${escapeAttr(f)}</option>`).join("")}</select></label>`;
 }
 const typographyFields=key=>`<label>${key==='weekday'?'요일':'날짜'} 글꼴<select id="grid-${key}Font"><option value="">기존 글꼴 유지</option>${window.ACDLFontCatalog.choices(s[key+"Font"]).map(font=>`<option ${s[key+'Font']===font?'selected':''}>${escapeAttr(font)}</option>`).join('')}</select></label><label>${key==='weekday'?'요일':'날짜'} 크기 (px)<input id="grid-${key}Size" data-optional="true" type="number" min="3" max="72" step=".5" placeholder="기존 크기 유지" value="${s[key+'Size']??''}"></label><label>${key==='weekday'?'요일':'평일 날짜'} 글자색<input id="grid-${key}Color" placeholder="기존 색 유지 · #RRGGBB" pattern="#[a-fA-F0-9]{6}" value="${s[key+'Color']||''}"></label>`;
 text.innerHTML=typographyFields('weekday')+paint('weekday','요일 행')+`<label>일요일 요일 배경<input id="grid-sundayBackground" placeholder="기존 배경 유지 · #RRGGBB" value="${s.sundayBackground||''}"></label><label>토요일 요일 배경<input id="grid-saturdayBackground" placeholder="기존 배경 유지 · #RRGGBB" value="${s.saturdayBackground||''}"></label>`+`<label>요일 모서리 반경 (px)<input id="grid-weekdayRadius" data-optional="true" type="number" min="0" max="20" value="${s.weekdayRadius??''}" placeholder="기존 모양 유지"></label>`;
 lines.innerHTML=typographyFields('date')+(window.ACDLCalendarPresetCatalog.resolvePresentation(project.template.masters.calendar).gridStyle==='number-led-english'?`<label>날짜 셀 최대 채움 (%)<input id="grid-dateFitPercent" type="number" min="20" max="100" value="${s.dateFitPercent??94}"></label>`:"")+`<label>날짜 안쪽 여백 (px)<input id="grid-datePadding" data-optional="true" type="number" min="0" max="20" value="${s.datePadding??''}" placeholder="기존 여백 유지"></label><label>선색<input id="grid-lineColor" placeholder="기존 선색 유지 · #RRGGBB" pattern="#[a-fA-F0-9]{6}" value="${s.lineColor||''}"></label><label>선 굵기 (px)<input id="grid-lineWidth" data-optional="true" type="number" min="0" max="8" step=".5" placeholder="기존 굵기 유지" value="${s.lineWidth??''}"></label>`;
 lines.innerHTML+=`<label>격자 외곽<select id="grid-frameMode"><option value="boxed" ${s.frameMode!=='internal'?'selected':''}>외곽선 포함</option><option value="internal" ${s.frameMode==='internal'?'selected':''}>내부선만</option></select></label><label>요일 아래 선 굵기<input id="grid-weekdayRuleWidth" data-optional="true" type="number" min="0" max="8" step=".5" placeholder="기존 굵기 유지" value="${s.weekdayRuleWidth??''}"></label><label>요일 아래 선색<input id="grid-weekdayRuleColor" placeholder="기존 선색 유지 · #RRGGBB" value="${s.weekdayRuleColor||''}"></label>`;
 el('masterMaxEvents')?.closest('label')?.remove();
 mini.innerHTML=`<label class="inline-check calendar-style-check"><input id="grid-mini-visible" type="checkbox" ${project.settings.showAdjacentMiniCalendars?'checked':''}>이전·다음 달 미니월력 표시</label>`+paint('mini','남은 날짜 칸의 미니월력');
 for(const [id,target] of [['masterWeekdayStyle',text],['masterGridStyle',lines]]){const node=el(id);if(node)target.prepend(node.closest('label'));}
 const update=()=>{for(const key of ['weekday','date','mini']){const mode=el('grid-'+key+'-mode').value;const fields=container.querySelector('[data-paint-fields="'+key+'"]');fields.hidden=mode!=='solid';fields.querySelectorAll('input,select').forEach(field=>field.disabled=mode!=='solid');}const brief=key=>el('grid-'+key+'-mode').value==='solid'?el('grid-'+key+'-color').value+' · '+el('grid-'+key+'-opacity').value+'%':el('grid-'+key+'-mode').selectedOptions[0].textContent;panels.text.querySelector('[data-grid-summary]').textContent='글자 '+(el('grid-weekdaySize').value||'기존')+' · '+el('masterWeekdayStyle').selectedOptions[0].textContent;panels.lines.querySelector('[data-grid-summary]').textContent=(el('grid-lineColor').value||'기존 선색')+' · '+(el('grid-lineWidth').value||'기존')+'px';panels.background.querySelector('[data-grid-summary]').textContent='요일 '+brief('weekday')+' / 날짜 '+brief('date');panels.mini.querySelector('[data-grid-summary]').textContent=el('grid-mini-visible').checked?brief('mini'):'표시 안 함';};
 section.addEventListener('input',update);section.addEventListener('change',update);update();
}

const calendarInspectorSectionState={};
function setupCalendarInspectorSections(container){
 for(const [id,title] of [['applyMonthComposition','월 표시 구성'],['applyMonthTypography','월 제목 글꼴·크기·색상'],['applyCalendarAnnotations','달력 부가정보'],['applyRangeEventStyle','일정 표시'],['applyCoverMaster','표지 제목']]){
  const button=el(id),section=button?.closest('.section');if(!section||section.parentElement?.tagName==='DETAILS')continue;
  const panel=document.createElement('details');panel.className='calendar-style-panel calendar-style-section';panel.open=id==='applyRangeEventStyle'||(calendarInspectorSectionState[id]??(monthTitleEditing&&id==='applyMonthComposition'));panel.innerHTML='<summary><span>'+title+'</span></summary>';section.parentNode.insertBefore(panel,section);panel.append(section);panel.addEventListener('toggle',()=>calendarInspectorSectionState[id]=panel.open);
  if(id==='applyCalendarAnnotations'){
   const brief=document.createElement('small');brief.dataset.gridSummary='';panel.querySelector('summary').appendChild(brief);
   const update=()=>{const select=el('annotationLayout');brief.textContent=(select?.selectedOptions[0]?.textContent||'기존 템플릿 표시 유지')+' · '+(el('annotationFontSize')?.value||6)+'pt';};
   section.addEventListener('change',update);section.addEventListener('input',update);update();
  }
 }
}










// Page-level controls are independent of object selection and never change page composition.
function pageSettingsEntryHTML(page){
 const mode=window.ACDLSharedScreenComposition.backgroundMode(page);
 const label=mode==='image'?'이미지 배경':mode==='color'?'단색 배경':'기존 배경';
 return `<div class="page-settings-entry" style="margin:0 0 10px"><button id="openPageBackgroundEditor" type="button" class="action secondary" aria-haspopup="dialog" style="margin:0;width:100%;display:flex;justify-content:space-between;align-items:center"><strong>페이지 설정</strong><span>${label} ›</span></button></div>`;
}
function pageBackgroundScopeTargets(project,page,scope){
 if(scope!=='all'||!['monthly-front','monthly-back'].includes(page.role))return [page];
 return project.book.pageInstances.filter(target=>target.role===page.role);
}
function openPageBackgroundEditor(){
 if(appMode!=='designer'||!project||!selectedPage()||document.querySelector('.page-background-dialog[open]'))return;
 const initial=project,page=selectedPage(),model=window.ACDLSharedScreenComposition,settings=page.overrides?.pageBackground||{},frame=model.productionFrame(project);
 const peers=pageBackgroundScopeTargets(initial,page,'all');
 const monthly=['monthly-front','monthly-back'].includes(page.role);
 const originalMode=model.backgroundMode(page);
 const layers=model.backgroundLayerManagementChoices(initial,page);
 const assignedCount=layers.filter(layer=>layer.assigned||layer.fullPage).length;
 const visualName={image:'이미지','image-frame':'사진 프레임',shape:'도형',vector:'벡터',group:'그룹',frame:'사진 프레임','semantic-object':'데이터 연결 이미지','school-object':'데이터 연결 이미지'};
 const assets=(project.template.resources?.assets||[]).filter(a=>a?.src&&a.kind==='image'&&['editor-page-background','editor-monthly-photo'].includes(a.origin));
 const initialAsset=window.ACDLProjectAssetResolver.asset(project,settings.assetId)||null;
 let asset=initialAsset,busy=false;
 const dialog=document.createElement('dialog');dialog.className='page-background-dialog inspector-controls';dialog.setAttribute('aria-label','페이지 설정');
 dialog.innerHTML=`<header class="background-dialog-header"><h2>페이지 설정</h2><button type="button" class="secondary background-close" data-close aria-label="닫기">×</button></header>
 <div class="background-dialog-body"><div class="background-dialog-fields">
 <label>페이지 배경<select id="pageBgMode"><option value="keep">기존 설정 유지</option><option value="original">원래 템플릿 배경 복원</option><option value="layers">배경 개체 관리</option><option value="color">단색 배경</option><option value="image">이미지 배경</option></select></label>
 <div data-layers hidden><p class="hint">체크된 개체는 표시되고, 체크를 해제하면 숨겨집니다. 배경 후보를 해제하면 배경 개체로 관리됩니다. 원래 템플릿 배경 복원으로 기존 배경을 다시 표시할 수 있습니다.</p>
 <div style="max-height:230px;overflow:auto;border:1px solid #dbe2ea;border-radius:6px;padding:6px">${layers.length?layers.map((layer,index)=>`<label class="inline-check" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 2px"><span>${escapeAttr(String(layer.name))}<small style="display:block;color:#64748b">${visualName[layer.type]||layer.type} · ${layer.scope==='master'?'공통 개체':'현재 면'}${layer.fullPage?' · 페이지 전체':''}${layer.replacement?' · 등록 배경':layer.candidate?' · 배경 후보':''}</small></span><input type="checkbox" data-background-layer="${index}" ${layer.shown?'checked':''}></label>`).join(''):'<p class="hint">관리할 배경 또는 시각 개체가 없습니다.</p>'}</div></div>
 <p class="hint">현재 배경 개체 ${assignedCount}개 · 표시 여부는 배경 개체 관리에서 설정</p>
 <div data-legacy hidden><label class="inline-check"><span>기존 테마 그림 다시 표시</span><input type="checkbox" id="pageBgLegacy"></label></div>
 <div data-color><label>배경색<input type="color" id="pageBgColor" value="#ffffff"></label></div>
 <div data-image><label>등록된 이미지<select id="pageBgAsset"><option value="">이미지 선택</option></select></label>
 <input id="pageBgFile" type="file" accept="image/png,image/jpeg,image/webp" hidden><button type="button" id="pageBgUpload" class="secondary">이미지 등록 / 교체</button>
 <label>이미지 맞춤<select id="pageBgFit"><option value="cover">페이지 채우기 (권장)</option><option value="contain">이미지 전체 표시</option><option value="fill">페이지 크기에 맞춰 늘이기</option></select></label>
 <div class="grid2"><label>가로 기준<select id="pageBgX"><option value="0">왼쪽</option><option value=".5">가운데</option><option value="1">오른쪽</option></select></label><label>세로 기준<select id="pageBgY"><option value="0">위쪽</option><option value=".5">가운데</option><option value="1">아래쪽</option></select></label></div>
 <label>이미지 불투명도 (%)<input id="pageBgOpacity" type="number" min="0" max="100" step="5" value="100"></label><label>이미지 확대 (%)<input id="pageBgZoom" type="number" min="100" max="200" step="5" value="100"></label><p class="hint">JPG · PNG · WebP · 최대 25MB</p></div>
 <label>적용 범위<select id="pageBgScope"><option value="page">현재 페이지</option>${monthly&&peers.length>1?`<option value="all">전체 월력 ${page.role==='monthly-front'?'앞면':'뒷면'} (${peers.length}면)</option>`:''}</select></label>
 </div><div class="background-preview-panel"><strong>도련 포함 배경 미리보기</strong><div class="background-preview" data-preview style="aspect-ratio:${frame.widthMm}/${frame.heightMm}"><img data-preview-image alt="페이지 배경"><div class="background-original-placeholder" data-original>기존 배경</div><div class="background-trim" style="inset:${-frame.y/frame.height*100}% ${-frame.x/frame.width*100}%"></div></div><p class="hint">빨간 점선: 재단선 · 제작 크기 ${frame.widthMm} × ${frame.heightMm} mm</p><p data-quality role="status"></p><p data-status role="status"></p></div></div>
 <footer class="background-dialog-footer"><button type="button" data-cancel class="secondary">취소</button><button type="button" data-save class="action">페이지 배경 저장</button></footer>`;
 document.body.append(dialog);
 const q=selector=>dialog.querySelector(selector),field=id=>q('#pageBg'+id);
 const mode=field('Mode'),color=field('Color'),fit=field('Fit'),x=field('X'),y=field('Y'),zoom=field('Zoom'),opacity=field('Opacity'),file=field('File'),choice=field('Asset'),save=q('[data-save]'),status=q('[data-status]'),quality=q('[data-quality]'),img=q('[data-preview-image]'),previewBox=q('[data-preview]');
 const optionValue=value=>String(value??.5).replace(/^0\./,'.');
 mode.value=originalMode==='image'&&initialAsset?'image':'keep';opacity.value=String((settings.opacity??1)*100);color.value=/^#[0-9a-f]{6}$/i.test(settings.color||'')?settings.color:window.ACDLPageObjectModel.solidPageBackgroundColor(el('page').style.backgroundColor,'#ffffff');
 fit.value=settings.fit||'cover';x.value=optionValue(settings.focalX);y.value=optionValue(settings.focalY);zoom.value=String((settings.zoom||1)*100);
 const addChoice=a=>{if(a&&!Array.from(choice.options).some(o=>o.value===a.id))choice.add(new Option(a.alt||a.name||'등록 이미지',a.id));};
 assets.forEach(addChoice);addChoice(asset);choice.value=asset?.id||'';
 const opacityValue=()=>opacity.value===''?1:Math.max(0,Math.min(1,Number(opacity.value)/100));
 const zoomValue=()=>fit.value==='fill'?1:Math.min(2,Math.max(1,Number(zoom.value)/100||1));
 function refresh(){
  const keep=mode.value==='keep',restore=mode.value==='original',image=mode.value==='image',manage=mode.value==='layers';
  const viewMode=keep||manage?originalMode:mode.value,viewAsset=keep||manage?initialAsset:asset;
  const viewFit=keep||manage?(settings.fit||'cover'):fit.value,viewZoom=keep||manage?(settings.zoom||1):zoomValue();
  const viewColor=keep||manage?(settings.color||'#ffffff'):color.value;
  const scopeTargets=pageBackgroundScopeTargets(initial,page,field('Scope').value);
  q('[data-legacy]').hidden=!restore||!scopeTargets.some(target=>target.overrides?.pageBackgroundArtworkHidden===true);
  q('[data-color]').hidden=keep||restore||manage;q('[data-image]').hidden=!image;
  q('[data-layers]').hidden=!manage;field('Scope').disabled=keep||manage;
  img.hidden=viewMode!=='image'||!viewAsset||((keep||manage)&&layers.some((layer,index)=>layer.replacement&&(manage?!q('[data-background-layer="'+index+'"]')?.checked:!layer.shown)));
  q('[data-original]').hidden=viewMode!=='original';
  q('[data-original]').textContent=keep||manage?'현재 배경 유지 (캔버스 참조)':'원래 템플릿 배경 복원';
  previewBox.style.backgroundColor=viewMode==='original'?'#f4f6f9':viewColor;
  if(viewMode==='image'&&viewAsset){const src=viewAsset.previewSrc||viewAsset.src;if(img.getAttribute('src')!==src)img.src=src;img.style.objectFit=viewFit;img.style.objectPosition=(keep||manage?(settings.focalX??.5):Number(x.value))*100+'% '+(keep||manage?(settings.focalY??.5):Number(y.value))*100+'%';img.style.transform='scale('+viewZoom+')';img.style.opacity=String(keep||manage?(settings.opacity??1):opacityValue());}
  x.disabled=y.disabled=zoom.disabled=fit.value==='fill';
  const dpi=image&&asset?model.backgroundDpi(initial,asset,fit.value,zoomValue()):null;
  quality.textContent=manage?'현재 면에만 표시 여부가 반영됩니다. 다른 면에는 영향이 없습니다.':keep?'현재 페이지 및 다른 페이지의 배경·인쇄 연결을 변경하지 않습니다.':restore?'새로 등록한 배경을 제거하고 원래 템플릿 배경으로 복원합니다.':image&&asset?(dpi===null?'원본 해상도 확인 필요':`${asset.width} × ${asset.height}px · 유효 ${dpi}dpi${dpi<300?' · 300dpi 미만 (인쇄 품질 확인)':''}`):image?'이미지를 선택하세요.':'단색 배경이 도련까지 채워집니다.';
  quality.classList.toggle('background-quality-warning',dpi!==null&&dpi<300);save.disabled=busy||image&&!asset;field('Upload').disabled=busy;choice.disabled=busy;
  save.textContent=keep?'닫기 (변경 없음)':manage?'배경 개체 표시 적용':'페이지 설정 적용';
 }

 const readDimensions=()=>{const current=asset;if(!current||current.width&&current.height)return;const source=new Image();source.onload=()=>{if(asset?.id===current.id){asset={...asset,width:source.naturalWidth,height:source.naturalHeight};refresh();}};source.src=current.src;};
 dialog.addEventListener('change',refresh);dialog.addEventListener('input',refresh);
 choice.onchange=()=>{asset=assets.find(a=>a.id===choice.value)||(asset?.id===choice.value?asset:null);refresh();readDimensions();};
 field('Upload').onclick=()=>file.click();
 file.onchange=async()=>{const f=file.files?.[0];file.value='';if(!f)return;busy=true;status.textContent='원본 이미지 읽는 중…';refresh();
  try{if(!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('JPG, PNG, WebP 파일을 선택하세요.');
   const stored=await window.ACDLAssetStore.storeImage(f,{previewMax:900,previewQuality:.85});
   asset={id:'page-bg.'+stored.assetId,assetId:stored.assetId,kind:'image',origin:'editor-page-background',src:stored.original,previewSrc:stored.preview,width:stored.width,height:stored.height,originalBytes:f.size,alt:f.name};
   if(initial.template?.nativePrintAuthoring?.enabled===true){const inspection=await window.ACDLNativePrintAuthoring.inspectPrintImageFile(f,initial.template.nativePrintAuthoring.contract?.outputIntent);if(inspection)asset.printSource={assetId:stored.assetId,...inspection};}
   assets.push(asset);addChoice(asset);choice.value=asset.id;mode.value='image';status.textContent='원본 이미지 등록 준비 완료';
  }catch(error){status.textContent=error.message||'이미지를 읽지 못했습니다.';}finally{busy=false;refresh();}
 };
 dialog.addEventListener('close',()=>dialog.remove());dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 q('[data-cancel]').onclick=q('[data-close]').onclick=()=>{if(!busy)dialog.close();};
 save.onclick=()=>{
  if(busy||project!==initial||selectedPage()!==page)return;
  if(mode.value==='keep'){dialog.close();return;}
  if(!confirmDiscardInspectorChanges())return;
  const changes=layers.flatMap((layer,index)=>{
   const shown=Boolean(q('[data-background-layer="'+index+'"]')?.checked);
   return shown!==layer.shown?[{scope:layer.scope,id:layer.id,shown}]:[];
  });
  if(mode.value==='layers'){
   try{if(!changes.length){dialog.close();return;}
    snapshot();if(model.setBackgroundLayerVisibility(initial,page,changes)){markDirty();dialog.close();render();showEditorToast('현재 면의 배경 개체 표시를 반영했습니다. 템플릿 저장으로 확정하세요.');}else dialog.close();
   }catch(error){status.textContent=error.message;}return;
  }
  const targets=pageBackgroundScopeTargets(initial,page,field('Scope').value);
  if(targets.length>1&&!confirm(`${targets.length}면의 배경을 변경하시겠습니까? 각 월의 기존 배경 표시가 바뀝니다. 다른 개체는 변경하지 않습니다.`))return;
  try{snapshot();if(changes.length&&mode.value!=='original')model.setBackgroundLayerVisibility(initial,page,changes);const count=model.setPageBackground(initial,targets,{mode:mode.value,color:color.value,fit:fit.value,zoom:zoomValue(),opacity:opacityValue(),focalX:Number(x.value),focalY:Number(y.value)},asset);if(mode.value==='original'&&field('Legacy').checked)for(const target of targets){if(target.overrides?.pageBackgroundArtworkHidden===true)target.overrides.pageBackgroundArtworkHidden=false;}markDirty();dialog.close();render();showEditorToast(`${count}면 배경을 반영했습니다. 템플릿 저장으로 확정하세요.`);}
  catch(error){status.textContent=error.message;}
 };
 refresh();readDimensions();dialog.showModal();
}

