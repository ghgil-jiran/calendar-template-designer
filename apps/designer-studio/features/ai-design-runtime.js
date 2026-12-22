"use strict";
// Shared template setup and month-back composition. Legacy automatic whole-design generation retired.
window.ACDLResetAIDesignCloneRuntime=()=>{newTemplateSetupInProgress=false};
function escapeHtml(value){return v21Escape(value)}
const NEW_TEMPLATE_SETTINGS_PAGES=["basic","school","schedule","colors","masters","export","graphics","page-settings","design-types"];
function isThemeTemplateSetup(){return newTemplateSetupInProgress&&el("resourceModal")?.hasAttribute("data-theme-creation")}
function newTemplateSettingsPages(){return isThemeTemplateSetup()
 ? NEW_TEMPLATE_SETTINGS_PAGES.filter(page=>page!=="school").map(page=>page==="page-settings"?"theme-page-settings":page)
 : NEW_TEMPLATE_SETTINGS_PAGES}

const themeImportMonthChoices = new WeakMap();
// This file loads in the document head, before studio-runtime-core defines el()
// and before resourceStartMonth exists. Delegate the event without touching the DOM element during initialization.
document.addEventListener("change",event=>{
 if(event.target?.id!=="resourceStartMonth")return;
 if(isThemeTemplateSetup()&&project)themeImportMonthChoices.set(project.template,Number(event.target.value));
});
function themeImportStartMonth(selection, setupProject){
 const chosen=themeImportMonthChoices.get(setupProject.template);
 const source=selection?.source;
 const suggested=Number(source?.start_month??source?.design_spec?.canvas?.startMonth??1);
 return chosen??(Number.isInteger(suggested)&&suggested>=1&&suggested<=12?suggested:1);
}
function showThemeImportStartMonth(show, selection=window.ACDLThemeImportReview?.selection()){
 let label=el("themeImportStartMonthField");
 if(!label&&show){
  label=document.createElement("label");
  label.id="themeImportStartMonthField";
  label.append(document.createTextNode("초안 시작월 "));
  const select=document.createElement("select");
  select.replaceChildren(...Array.from({length:12},(_,i)=>new Option((i+1)+"월",i+1)));
  select.addEventListener("change",()=>themeImportMonthChoices.set(project.template,Number(select.value)));
  label.append(select);
  el("themePagePreviewFrame").before(label);
 }
 if(!label)return;
 label.classList.toggle("hidden",!show);
 if(show)label.querySelector("select").value=String(themeImportStartMonth(selection,project));
}
function updateNewTemplateSettingsActions(){const actions=el("newTemplateSettingsActions"),shell=el("resourceModal")?.querySelector(".resource-shell");if(!actions||!shell)return;actions.classList.toggle("hidden",!newTemplateSetupInProgress);shell.classList.toggle("creation-flow",newTemplateSetupInProgress);if(!newTemplateSetupInProgress){showThemeImportStartMonth(false);return}const pages=newTemplateSettingsPages(),theme=isThemeTemplateSetup(),index=Math.max(0,pages.indexOf(activeResourcePage)),last=pages.length-1,enter=el("newTemplateEnterEditorBtn");el("newTemplateSettingsStepLabel").textContent=`새 템플릿 설정 ${index+1}/${pages.length}`;el("newTemplateSettingsPrevBtn").disabled=index===0;el("newTemplateSettingsNextBtn").classList.toggle("hidden",index===last);enter.classList.toggle("hidden",index!==last);enter.disabled=theme?!window.ACDLThemeImportReview?.hasSelection():false;enter.textContent="편집 시작";showThemeImportStartMonth(theme&&activeResourcePage==="theme-page-settings")}
function switchResourcePage(page){if(isThemeTemplateSetup()&&page==="school")return false;activeResourcePage=page;document.querySelectorAll("[data-resource-page]").forEach(b=>b.classList.toggle("active",b.dataset.resourcePage===page));document.querySelectorAll("[data-resource-content]").forEach(n=>n.classList.toggle("active",n.dataset.resourceContent===page));if(page==="basic")populateResourceBasicForm();if(page==="school"){populateSchoolResourceForm();renderResourceAssetManager()}if(page==="schedule"&&project)populateEventCategories();if(page==="colors"){populateColorThemeForm();populateFontThemeForm()}if(page==="masters")populateMasterManager();if(page==="export")populateExportSettings();if(page==="page-settings")window.ACDLPageSettings?.render?.();const scroller=document.querySelector(".resource-main");if(scroller){scroller.scrollTop=0;scroller.scrollLeft=0;requestAnimationFrame(()=>{scroller.scrollTop=0;scroller.scrollLeft=0})}updateNewTemplateSettingsActions()}
function openResourceModal(page="basic"){if(!project){showEditorToast("먼저 새 달력 템플릿을 만들어 주세요.");return}document.body.classList.add("resource-modal-open");el("resourceModal").classList.remove("hidden");switchResourcePage(page)}
function returnToNewTemplateProductSetup(){document.body.classList.remove("resource-modal-open");el("resourceModal").classList.add("hidden");el("setup").classList.remove("hidden");newTemplateSetupInProgress=false;updateNewTemplateSettingsActions()}
const AI_DESIGN_ROLE_MAP={cover:["cover-front"],annual:["poster-annual","annual"],divider:["cover-back","school-symbols","front-insert-front","front-insert-back","rear-insert-front","rear-insert-back"],month:["monthly-front"],"month-back":["monthly-back"],"back-cover":["back-cover-front","back-cover-back"]};
function pageMatchesAIDesignRole(page,role){const semanticRole={"yearly-calendar":"divider","cover-continuation":"cover","school-symbols":"divider",divider:"divider","back-cover-information":"back-cover","back-cover-continuation":"back-cover"}[page.semanticPageRole];if(semanticRole)return semanticRole===role;return (AI_DESIGN_ROLE_MAP[role]||[]).includes(page.role)}
function aiDesignTargetPages(role,allMonths=false){const pages=(project.book?.pageInstances||[]).filter(page=>pageMatchesAIDesignRole(page,role));return ["month","month-back"].includes(role)&&!allMonths?pages.filter(page=>Number(page.calendarMonth)===Number(project.settings.startMonth||3)).slice(0,1):pages}
function isInheritedDesignDecoration(item){return item?.role==="background-decoration"||item?.role==="ai-design-background"||Boolean(item?.backgroundPresetId)}
function prepareNeutralPageBase(){project.book.elementsByPage||={};for(const role of Object.keys(AI_DESIGN_ROLE_MAP))for(const page of aiDesignTargetPages(role,true)){project.book.elementsByPage[page.id]=(project.book.elementsByPage[page.id]||[]).filter(item=>!isInheritedDesignDecoration(item))}}
const AI_MONTH_BACK_SAMPLE_PHOTOS=Object.freeze(["assets/sample-three/spring-field.webp","assets/sample-three/students.webp","assets/sample-three/classroom.webp","assets/sample-three/summer.webp","assets/sample-three/travel.webp","assets/sample-three/teamwork.webp","assets/sample-three/autumn-flowers.webp","assets/sample-three/reading.webp","assets/sample-three/stationery.webp","assets/sample-three/winter-campus.webp","assets/sample-three/graduation.webp","assets/sample-three/winter-trees.webp"]);
function aiMonthBackElement(box,index,pageIndex=0,mediaMode="sample-replaceable"){const base={id:`element.ai-month-back.${box.component}.${Date.now()}.${index}`,role:"ai-month-back-component",aiDesignComponent:box.component,x:box.x,y:box.y,width:box.width,height:box.height,rotation:Number(box.rotation||0),zIndex:Number(box.zIndex||2)};if(box.component.startsWith("image")){const schoolImage=project?.book?.school?.profile?.building?.image||project?.book?.school?.profile?.building||"",replaceable=["sample-replaceable","self-directed"].includes(mediaMode),bindings={image:"calendar.monthlyImages.current","image-2":"","image-3":""},seasonGroup=Math.floor(pageIndex/3)*3,src=mediaMode==="school-asset"&&typeof schoolImage==="string"&&schoolImage?schoolImage:AI_MONTH_BACK_SAMPLE_PHOTOS[(seasonGroup+index)%AI_MONTH_BACK_SAMPLE_PHOTOS.length];return {...base,type:"image-frame",frameType:"rect",image:{src,binding:replaceable?bindings[box.component]??"":"school.profile.building",fit:"cover",scale:1,offsetX:0,offsetY:0,sampleFallback:true},mediaPurpose:replaceable?"user-replaceable-photo":"bound-school-image",replacementPolicy:replaceable?"replace-source-preserve-frame":"managed-school-asset",style:{stroke:"transparent",strokeWidth:0,background:"#f8fafc"}}}const calendarStyle={background:true,primary:"#173b63",sunday:"#d04444",saturday:"#3569b8",gridLine:false,protectedClearArea:true};if(box.component==="current-calendar")return {...base,type:"mini-calendar",zIndex:3,style:{...calendarStyle}};if(box.component==="previous-mini-calendar")return {...base,type:"mini-calendar-prev",zIndex:3,style:{...calendarStyle}};if(box.component==="next-mini-calendar")return {...base,type:"mini-calendar-next",zIndex:3,style:{...calendarStyle}};if(box.component==="academic-schedule")return {...base,type:"event-list",binding:"calendar.events",title:"주요 학사일정",displayMode:"month",columns:1,maxItems:10,showEndDate:true,autoShrink:true,fontSize:8,minFontSize:6,zIndex:3};if(box.component==="month-date-strip")return {...base,type:"month-date-strip",monthSource:"page",showWeekday:true,showDate:true,equalCells:true,style:{weekdayColor:"#6b7280",dateColor:"#17202e",sundayColor:"#d04444",saturdayColor:"#3569b8",background:true}};const memoPreset={"planner-daily":{memoLayout:"daily-plan",title:"일일 자기주도 계획",dateBased:true},"planner-monthly-goal":{memoLayout:"goal",title:"MONTHLY GOAL"},"planner-checklist":{memoLayout:"checklist",title:"TO DO LIST",itemCount:9},"planner-weekly":{memoLayout:"weekly",title:"WEEKLY PLANNER",weekCount:5,showMemo:true},memo:{memoLayout:"lines",title:"MEMO",lineCount:8}}[box.component];return {...base,type:"memo",...memoPreset}}
const selfDirectedMonthBackElementBase=aiMonthBackElement;
aiMonthBackElement=function(box,index,pageIndex=0,mediaMode="sample-replaceable"){
 const item=selfDirectedMonthBackElementBase(box,index,pageIndex,mediaMode);
 if(mediaMode!=="self-directed")return item;
 if(box.component==="image")return {...item,frameType:"rounded",style:{...item.style,background:"transparent",stroke:"#ffffff",strokeWidth:3,borderRadius:14}};
 if(box.component==="current-calendar")return {...item,monthLabelStyle:"number-en",showAdjacentMonths:false,style:{...item.style,background:true,titleStyle:"editorial-photo",titleSize:24,titleAlign:"left",primary:"#343b3c",gridLine:false}};
 if(box.component==="planner-daily")return {...item,memoLayout:"daily-plan",title:"일일 자기주도 계획",dateBased:true,style:{titleColor:"#719da4",sundayColor:"#b53443",saturdayColor:"#35659b",lineColor:"#d5dbd7",stripeColor:"#edf0e9"}};
 return item;
};
const aiMonthBackElementBase=aiMonthBackElement;aiMonthBackElement=function(box,index,pageIndex=0,mediaMode="sample-replaceable"){const item=aiMonthBackElementBase(box,index,pageIndex,mediaMode);if(box.component!=="academic-schedule")return item;return {...item,titleTemplate:"{month}월 학사일정",displayMode:"month",columns:1,maxItems:31,showEndDate:true,showEmptyMessage:false,emptyStatePresentation:"blank",autoShrink:true,fontSize:8,minFontSize:6,zIndex:3,style:{...(item.style||{}),containerStyle:"boxed",...(mediaMode==="self-directed"?{titleBackground:"#747070",titleColor:"#ffffff",titleAlign:"center",contentBackground:"#f5f5f1",containerBackground:"#ffffff",containerBorderRadius:12,titleSize:11,color:"#333b3d"}:{})}}};
function monthBackLayoutForPage(selected,baseLayout,pageIndex,variationMode){if(variationMode==="cycle"){const layouts=selected.monthBackLayouts||[];return layouts[pageIndex%layouts.length]||baseLayout}return baseLayout}
function monthBackBoxesForPage(layout,pageIndex,variationMode){const mirror=variationMode==="alternating"&&pageIndex%2===1;return (layout.boxes||[]).map(box=>box.component==="month-date-strip"?{...box,x:6,y:81,width:88,height:13,rotation:0,zIndex:4}:mirror?{...box,x:100-box.x-box.width}:{...box})}
function materializeMonthBackLayout(spec,baseLayout,{pages=null,variationMode="fixed",reapplyEdited=false}={}){if(!baseLayout)return null;const type=spec?.pageTypes?.['month-back'],mediaMode=type==='illustration-led'?'template-design':spec?.pageSettings?.monthBackMediaMode||'sample-replaceable',targets=pages||(project.book.pageInstances||[]).filter(page=>page.role==="monthly-back");if(!targets.length)return null;project.book.elementsByPage||={};const selected={monthBackLayouts:[baseLayout]},appliedLayouts=[];targets.forEach((target,pageIndex)=>{const layout=monthBackLayoutForPage(selected,baseLayout,pageIndex,variationMode),boxes=monthBackBoxesForPage(layout,pageIndex,variationMode).filter(box=>mediaMode!=="template-design"||!box.component.startsWith("image")),current=project.book.elementsByPage[target.id]||[],kept=current.filter(item=>!isMonthBackCompositionElement(item)&&item.role!=="ai-month-back-component"),elements=boxes.map((box,index)=>{const fresh={...aiMonthBackElement(box,index,pageIndex,mediaMode),id:`element.ai-month-back.${box.component}.${target.monthKey||target.calendarMonth}.${pageIndex}.${index}`},existing=current.find(item=>item.role==="ai-month-back-component"&&item.aiDesignComponent===box.component)||(mediaMode==="self-directed"&&box.component==="image"?current.find(item=>item.type==="image-frame"&&item.image?.src):null);return window.ACDLAIDesignSettings.mergeMonthBackPlacement(existing,fresh,{reapplyEdited})});project.book.elementsByPage[target.id]=[...kept,...elements];target.aiMonthBackComposition={schemaVersion:"ai-month-back-composition.v1",mode:type==='illustration-led'?"illustration-led":"generated-layout",typeId:type||null,mediaMode,variationMode,variationIndex:pageIndex,representativeMonth:Number(target.calendarMonth)||project.settings.startMonth||3,layoutId:layout.id,mirrored:false,components:boxes.map(box=>box.component),editable:true,designerFinalizationRequired:true,ignoreReferenceComposition:true,samplePhotoFallback:['sample-replaceable','self-directed'].includes(mediaMode),protectedCalendarClearArea:true};appliedLayouts.push(layout.id)});return {pageId:targets[0].id,month:targets[0].calendarMonth,typeId:type||null,layoutId:baseLayout.id,mediaMode,variationMode,appliedLayouts,pageCount:targets.length,elementCount:baseLayout.boxes.length,totalElementCount:targets.reduce((sum,page)=>sum+(project.book.elementsByPage[page.id]||[]).filter(item=>item.role==="ai-month-back-component").length,0),designerFinalizationRequired:true}}
function configuredMonthBackLayout(spec){const settings=spec?.pageSettings||{},imageCount=Math.max(1,Math.min(6,Number(settings.monthBackImageCount)||1)),components=[...(settings.monthBackComponents||[])],expanded=components.includes("image")?[...components,...Array.from({length:imageCount-1},(_,index)=>`image-${index+2}`)]:components,layouts=window.ACDLAIDesignSettings?.monthBackLayouts?.([...new Set(expanded)],{overlap:settings.monthBackOverlap===true,mode:settings.monthBackMediaMode})||[];return layouts.find(layout=>layout.id===settings.monthBackLayoutId)||layouts[0]||null}
function applyConfiguredMonthBackLayout(spec,options={}){return materializeMonthBackLayout(spec,configuredMonthBackLayout(spec),options)}
window.ACDLMonthBackComposition=Object.freeze({applyConfigured:applyConfiguredMonthBackLayout,configuredLayout:configuredMonthBackLayout});
async function buildThemeImportDraft(selection,setupProject){
   const {year,sizePreset}=setupProject.settings;
   const startMonth=themeImportStartMonth(selection,setupProject);
   const incoming=(selection.assets??[]).filter(asset=>
    typeof asset.slotId==="string"&&typeof asset.src==="string"&&
    (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(asset.src)||
     /^\.\/template-designer\/preview-assets\/[\w%./-]+$/.test(asset.src)||
     (asset.status==="original"&&URL.canParse(asset.src)&&new URL(asset.src).protocol==="https:"))
   );
   const inlined=new Map();
   const assets=Object.create(null);
   for(let offset=0;offset<incoming.length;offset+=6){
    await Promise.all(incoming.slice(offset,offset+6).map(async asset=>{
     if(!inlined.has(asset.src))inlined.set(asset.src,representativeInlineUrl(asset.src).catch(()=>null));
     const src=await inlined.get(asset.src);
     if(src&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))assets[asset.slotId]={...asset,src};
    }));
   }
   return window.ACDLProjectDocument.createThemeDeskDraft(
    {...selection.source,title:selection.title,year,start_month:startMonth},{...setupProject.settings,sizePresetId:sizePreset.id},
    {sizePresets:{...SIZE_PRESETS,desk:[sizePreset]},buildMonths:monthSequence},assets,{allowMissingOriginals:true});
}
async function startTemplateEditorAfterGeneration(){
 if(isThemeTemplateSetup()){
  const selection=window.ACDLThemeImportReview?.selection();
  if(!selection)return;
  const enter=el("newTemplateEnterEditorBtn");
  enter.disabled=true;
  try{
   const setupProject=project;
   const draft=await buildThemeImportDraft(selection,setupProject);
   if(project!==setupProject||!isThemeTemplateSetup())return;
   draft.template.calendarTypeSnapshot=project.template.calendarTypeSnapshot;
   draft.template.resources={...draft.template.resources,...project.template.resources};
   draft.book.events=project.book.events;
   draft.book.school=project.book.school;
   if(project.book.calendarReference)draft.book.calendarReference=project.book.calendarReference;
   beginProjectTransition({clearProject:true});
   project=draft;selectedPageId=draft.book.pageInstances[0]?.id;
   el("resourceModal").removeAttribute("data-theme-creation");
   window.ACDLThemeImportReview.reset();
   newTemplateSetupInProgress=false;
   document.body.classList.remove("resource-modal-open");
   el("resourceModal").classList.add("hidden");
   setEditorContext("새 템플릿 만들기 · 테마 시안 초안");
   stable();render();
   window.ACDLReturnToLibraryOnSaveCancel=true;
   updateNewTemplateSettingsActions();
   const count=draft.template.themeSource.assetWarnings?.length??0;
   showEditorToast(count?`테마 시안 초안을 열었습니다. 제작 원본 확인이 필요한 이미지 ${count}개가 있습니다.`:"테마 시안 초안을 열었습니다.");
  }catch(error){showEditorToast(error.message||"테마 시안 초안을 만들 수 없습니다.");updateNewTemplateSettingsActions();}
  return;
 }
 return startTemplateEditorWithoutAI();
}
function hideTemplateEditorBuildModal(){el("templateEditorBuildModal")?.classList.add("hidden")}
