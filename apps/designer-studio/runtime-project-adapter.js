(function(root){
 function readPath(source,path){if(!path)return undefined;return path.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean).reduce((value,key)=>value==null?undefined:value[key],source)}
 function pct(value,total){return Number(value||0)/100*total}
 const TYPE_ALIASES=Object.freeze({frame:'image-frame','monthly-calendar':'calendar','school-object':'semantic-object'});
 function objectType(value){const type=String(value||'shape');return TYPE_ALIASES[type]||type}
 function hasRenderableValue(value){if(value===undefined||value===null)return false;if(typeof value==='string')return value.trim().length>0;if(Array.isArray(value))return value.length>0;if(typeof value==='object')return Object.keys(value).length>0;return true}
 const widgetValue=(element,page,defaults)=>root.ACDLPageCompositionRuntime.widgetValue(element,page,defaults);
 function pageScopedBindingValue(binding,page,projectYear){
  if(binding==='calendar.year'&&Number.isInteger(Number(projectYear)))return Number(projectYear);
  if(binding==='calendar.currentMonth'&&Number.isInteger(Number(page?.calendarMonth)))return Number(page.calendarMonth);
  if(binding==='calendar.currentYear'&&Number.isInteger(Number(page?.calendarYear)))return Number(page.calendarYear);
  return undefined
 }
 function formatYearText(element,page,project){
  if(element?.format==='year-scheduler-title')return root.ACDLProjectDocument.schedulerYearText(element,project?.settings);
  if(element?.binding==='calendar.year'&&element.bindingEnabled===false)return element.content??element.value??'';
  if(element?.format==='year-calendar-single-space'&&element.binding==='calendar.year'&&element.bindingEnabled!==false)return String(project?.settings?.year||page?.calendarYear||'')+' CALENDAR';
  if(element?.metadata?.coverYearPart==='year'){
   if(element.binding!=='calendar.year'||element.bindingEnabled===false)return element.content||'';
   const year=String(project?.settings?.year||page?.calendarYear||element.content||'');
   return root.ACDLPageObjectModel.coverYearText(element,year);
  }
  if(element?.format==='plan-month'&&element?.binding==='calendar.year'&&element?.bindingEnabled!==false)return root.ACDLPageObjectModel.monthText(element,project?.settings?.year);
  const year=String(page?.calendarYear||project?.settings?.year||element?.value||element?.content||'');
  const role=page?.role==='cover-front'?'cover':page?.role==='back-cover-back'?'back-cover-back':null;
  const composition=role?project?.template?.settings?.aiDesignSpec?.pageSettings?.roleCompositions?.[role]:null;
  const format=composition?.yearFormat||element?.yearFormat||element?.runtimeWidget?.yearFormat;
  const lines=composition?.yearLines||element?.yearLines||element?.runtimeWidget?.yearLines;
  if(!composition){
   if(element?.format==='academic-year')return year?year+'학년도':'';
   if(element?.format==='year-range')return year?year+'–'+(Number(year)+1):'';
   if(element?.format==='year-ko')return year?year+'년':'';
  }
  return format==='number-calendar'?`${year}${lines==='two'?'\n':' '}CALENDAR`:year
 }
 function pageScopedEvents(object,page,dataset,project){
  const widget=object.runtimeWidget;
  const scheduleEvents=(dataset.calendar?.events||[]).filter(event=>!root.ACDLSharedMiniCalendar?.isPromotedHolidayEvent(project,event));
  if(object.type==='monthly-schedule'&&widget?.scheduleEntry){
   return root.ACDLSharedSchedule.resolveScheduleEvents(scheduleEvents,{...widget,type:object.type,maxItems:1},page,{year:project.settings?.year,startMonth:project.settings?.startMonth}).items;
  }
  const fixedMonth=object.type==='event-list'&&object.role==='scheduler-layout'&&widget?.displayMode==='limit'&&widget.monthCount===1;
  if(fixedMonth){
   const defaults={year:project.settings?.year,startMonth:1};
   return root.ACDLSharedSchedule.resolveScheduleEvents(scheduleEvents,{...widget,maxItems:object.style?.maxItems},page,defaults).items;
  }
  if(!['event-list','monthly-schedule'].includes(object.type)||object.runtimeWidget?.displayMode!=='month')return undefined;
  const year=Number(page?.calendarYear),month=Number(page?.calendarMonth);if(!Number.isInteger(year)||month<1||month>12)return [];
  const day=Number(object.runtimeWidget?.schedulerDay), single=Number.isInteger(day)&&day>=1&&day<=31;
  const from=new Date(Date.UTC(year,month-1,single?day:1)),to=single
   ?new Date(Date.UTC(year,month-1,day,23,59,59)):new Date(Date.UTC(year,month,0,23,59,59));
  return scheduleEvents.filter(event=>new Date(`${event.startDate}T00:00:00Z`)<=to&&new Date(`${event.endDate||event.startDate}T00:00:00Z`)>=from)
 }
 function legacyObject(element,width,height,index,project,page){
  element=root.ACDLPageObjectModel?.resolveMonthlyElement?.(project,page,element)??element;
  const sourceStyle=element.style||{},calendar=project?.template?.masters?.calendar||{},isCalendar=["calendar","calendar-grid"].includes(objectType(element.type));
  const style=isCalendar?{...(calendar.design||{}),...sourceStyle,design:{...(calendar.design||{}),...(sourceStyle.design||{})},calendarLayout:{...(calendar.calendarLayout||{}),...(sourceStyle.calendarLayout||{})},calendarPreset:{...(calendar.calendarPreset||{}),...(sourceStyle.calendarPreset||{})},calendarOverrides:{...(calendar.calendarOverrides||{}),...(sourceStyle.calendarOverrides||{})},rangeEventStyle:{...(calendar.rangeEventStyle||{}),...(sourceStyle.rangeEventStyle||{})},monthTitleSize:sourceStyle.monthTitleSize??calendar.monthTitleSize,calendarFontFamily:sourceStyle.calendarFontFamily||project?.template?.resources?.fontTheme?.calendar||project?.template?.resources?.fontTheme?.body||"Arial",monthTitleFontFamily:sourceStyle.monthTitleFontFamily||project?.template?.resources?.fontTheme?.title||"Arial",showAdjacentMonths:sourceStyle.showAdjacentMonths??calendar.showAdjacentMonths}:sourceStyle;
  if(isCalendar&&root.ACDLPageObjectModel?.resolveMonthlyStyle&&style.calendarLayout?.monthTitle?.style)style.calendarLayout={...style.calendarLayout,monthTitle:{...style.calendarLayout.monthTitle,style:root.ACDLPageObjectModel.resolveMonthlyStyle(project,page,style.calendarLayout.monthTitle.style)}};
  if(isCalendar&&root.ACDLSharedScreenComposition){style.authoredRegionFramePct=root.ACDLSharedScreenComposition.contentRelativeFrame({...element,width:element.width??10,height:element.height??10},root.ACDLSharedScreenComposition.contentFrame(project,page));style.authoredRegionHeightPct=sourceStyle.authoredRegionHeightPct??Number(element.height??10);}

  const isLine=element.type==='shape'&&element.shapeType==='line';
  const thickness=isLine?Math.max(.01,Math.min(20,Number(sourceStyle.lineWidthMm)||.2)):undefined;
  const lineStyle=isLine?{strokeWidth:thickness,fill:'none',dash:sourceStyle.dash==='dashed'?[thickness*4,thickness*3]:[]}:null;
  let value=element.value!==undefined?element.value:element.content;
  if(root.ACDLProjectDocument?.isPageMonthBinding(element.binding))value=root.ACDLProjectDocument.pageMonthText(element,page,project?.settings);
  if(value===undefined&&(element.type==='image'||element.type==='image-frame'))value=root.ACDLProjectAssetResolver?.elementValue(project,element)||element.src||element.image||null;
  const monthBound=root.ACDLProjectDocument?.isPageMonthBinding(element.binding),schedulerYear=element.format==='year-scheduler-title'&&element.binding==='calendar.year';
  if(schedulerYear)value=formatYearText(element,page,project);
  const binding=(element.metadata?.coverYearPart==='year'||monthBound||element.binding==='calendar.year')&&element.bindingEnabled===false?undefined:typeof element.binding==='string'?element.binding:typeof element.image?.binding==='string'?element.image.binding:undefined;
  const printIntent=element.style?.monthlyColorLinks?root.ACDLNativePrintAuthoring?.intentFor(element):element.printIntent||root.ACDLNativePrintAuthoring?.intentFor(element),compiled=project?.template?.nativePrintAuthoring?.enabled===true?root.ACDLNativePrintPackageCompiler?.compileElement({...element,printIntent},project.template.resources?.nativePrint||{}):null;
  return {id:String(element.id||`legacy.object.${index}`),sourceObjectId:String(element.id||`legacy.object.${index}`),type:objectType(element.type),role:String(element.role||''),...(isLine?{shapeType:'line',rotation:element.rotation,opacity:element.opacity}:element.shapeType?{shapeType:element.shapeType}:{}),...(!isLine&&Number.isFinite(element.opacity)?{opacity:Math.max(0,Math.min(1,element.opacity))}:{}),frame:{x:pct(element.x,width),y:pct(element.y,height),width:pct(element.width==null?10:element.width,width),height:pct(element.height==null?10:element.height,height)},binding:monthBound||schedulerYear?undefined:binding,value,metadata:{...element.metadata,...(element.frameType?{frameType:element.frameType}:{})},...(element.binding==='school.contacts'?{contactSelection:element.contactSelection,contactLayout:element.contactLayout,contactBindingEnabled:element.bindingEnabled!==false}:{}),...((element.metadata?.coverYearPart||element.format==='school-song-title'&&element.binding==='school.name'&&element.bindingEnabled!==false)?{format:element.format}:{}),...(printIntent?{printIntent:structuredClone(printIntent)}:{}),...(compiled?.status==='promoted'?{print:structuredClone(compiled.policy),...(compiled.asset?{printAsset:structuredClone(compiled.asset)}:{})}:{}),runtimeWidget:{scheduleMonth:element.scheduleMonth,scheduleEntry:element.scheduleEntry,schedulerDay:element.schedulerDay,hideTitle:element.hideTitle,year:element.year,yearFormat:element.yearFormat,yearLines:element.yearLines,month:element.month,rows:element.rows,weekStart:element.weekStart,showWeekday:element.showWeekday,showDate:element.showDate,memoLayout:element.memoLayout,habitRows:element.habitRows,title:element.title,lineCount:element.lineCount,itemCount:element.itemCount,weekCount:element.weekCount,showMemo:element.showMemo,columns:element.columns,startMonth:element.startMonth,monthCount:element.monthCount,monthLabelStyle:element.monthLabelStyle,yearlyColumns:element.yearlyColumns,linesPerMonth:element.linesPerMonth,baseYear:element.baseYear,yearlyLayoutType:element.yearlyLayoutType,yearlyGroupSize:element.yearlyGroupSize,yearlyContainerStyle:element.yearlyContainerStyle,scheduleLayoutType:element.scheduleLayoutType,displayMode:element.displayMode,dateBased:element.dateBased,equalCells:element.equalCells,monthSource:element.monthSource,showEmptyMessage:element.showEmptyMessage,emptyStatePresentation:element.emptyStatePresentation,layoutType:element.layoutType},style:{...style,...lineStyle,legacyRole:element.role,maxItems:element.maxItems},visible:element.visible!==false,zIndex:Number(element.zIndex==null?index:element.zIndex)}
 }
 function create(options={}){
  const datasetDomain=options.datasetDomain||root.ACDLDatasetDomain;
  const userServiceDataset=options.userServiceDataset||root.ACDLUserServiceDatasetBridge;
  const userServiceAssets=options.userServiceAssets||null;
  const parity=options.parity||root.ACDLIntegrationParity;
  const pageAdapter=options.pageAdapter||root.ACDLDeskAcademicPageAdapter;
  function adapt(project,pageInstances=project.book.pageInstances||[],datasetOverride){
   root.ACDLPageObjectModel?.normalizeProject(project);
   if(project.productionCorrection&&root.ACDLProductionEditorAdapter){const document=root.ACDLProductionEditorAdapter.toDocument(project);return {template:{...document.template,pages:document.template.pages.map(page=>({...page,objects:page.objects.map(object=>({...object,value:object.payload}))}))},dataset:document.dataset};}
   const size=project.productType.pageSize,dataset=datasetOverride||datasetDomain.buildRuntimeDataset(project);
   const pages=pageInstances.map((page,index)=>{
    const sourcePageId=page.sourcePageId||page.id,master=project.template.masterElements?.[page.masterId]||[],pageElements=project.book.elementsByPage||{},local=Object.prototype.hasOwnProperty.call(pageElements,page.id)?pageElements[page.id]:(pageElements[sourcePageId]||[]),visibleElements=root.ACDLPageCompositionRuntime.visibleElements(page,master,local),objects=visibleElements.filter(element=>!root.ACDLSharedScreenComposition.isImportedPageBackground(element)||Boolean(root.ACDLProjectAssetResolver?.elementSource(project,element)||element.src||element.image?.src)).map((element,objectIndex)=>legacyObject(element,size.width,size.height,objectIndex,project,page));
    const surfaceRole=String(page.surfaceRole||page.role||'page'),contentPurpose=String(page.contentPurpose||page.semanticPageRole||page.packageRole||'');
    const resolvedPaint=root.ACDLPageObjectModel?.resolvePageBackground?.(page,'');
    const fill=root.ACDLPageObjectModel?.solidPageBackgroundColor?.(resolvedPaint,page.overrides?.pageBackgroundColor)??page.overrides?.pageBackgroundColor;
    const background=(page.overrides?.pageBackgroundEdited===true||root.ACDLSharedScreenComposition.backgroundMode(page)!=="original"||project.template.themeSource||['monthly-front','monthly-back'].includes(surfaceRole))&&/^#[0-9a-f]{6}$/i.test(fill??'')?{fill}:{};
    const hasExplicitCalendar=objects.some(object=>['calendar','calendar-grid'].includes(object.type)||object.role==='current-calendar');
    if((surfaceRole==='monthly-front'||contentPurpose==='monthly-calendar')&&!hasExplicitCalendar){
     const region=page.overrides?.calendarRegion||project.template.masters?.calendar?.calendarRegionsByType?.[project.productType.category]||project.template.masters?.calendar?.calendarRegion||{x:5,y:16,width:90,height:79};
     const calendar=project.template.masters?.calendar||{},settings=project.settings||{};
     objects.unshift(legacyObject({id:`${page.id}.calendar`,type:'calendar',role:'current-calendar',...root.ACDLSharedScreenComposition.pageFrame(region,root.ACDLSharedScreenComposition.contentFrame(project,page)),zIndex:0,value:{year:page.calendarYear,month:page.calendarMonth,rows:Number(calendar.rows||settings.calendarRows||5),weekStart:calendar.weekStart||settings.weekStart||'sunday',calendarLayout:calendar.calendarLayout,calendarPreset:calendar.calendarPreset,calendarOverrides:calendar.calendarOverrides},style:{...(calendar.design||{}),design:{...(calendar.design||{})},calendarLayout:{...(calendar.calendarLayout||{})},calendarPreset:{...(calendar.calendarPreset||{})},calendarOverrides:{...(calendar.calendarOverrides||{})},authoredRegionHeightPct:Number(region.height),authoredRegionFramePct:{...region},rangeEventStyle:{...(calendar.rangeEventStyle||{})},monthTitleSize:calendar.monthTitleSize,calendarFontFamily:project.template.resources?.fontTheme?.calendar||project.template.resources?.fontTheme?.body||"Arial",monthTitleFontFamily:project.template.resources?.fontTheme?.title||"Arial",eventMaxVisiblePerDay:calendar.eventMaxVisiblePerDay,showAdjacentMonths:calendar.showAdjacentMonths}},size.width,size.height,-1,project,page));
    }
    return {id:String(page.id||`page.${index+1}`),sourcePageId:String(sourcePageId||page.id||`page.${index+1}`),role:surfaceRole,size:{width:size.width,height:size.height,unit:size.unit||'mm'},background,objects:objects.map(object=>{const events=pageScopedEvents(object,page,dataset,project),scoped=events??pageScopedBindingValue(object.binding,page,project.settings?.year),binding=scoped===undefined?datasetDomain.resolvePageBinding(object.binding,page):undefined,bound=binding?readPath(dataset,binding):undefined,widget=widgetValue(object,page,{weekStart:project.settings?.weekStart,holidayDates:project.settings?.calendarData?.includeHolidays===false?[]:root.ACDLSharedMiniCalendar?.projectHolidayDates({...project,book:{...project.book,events:dataset.calendar?.events||project.book.events||[]}},{years:[Number(page.calendarYear)||Number(project.settings?.year)]})??[...(dataset.calendar?.events||[]).filter(e=>e.category==='holiday').map(e=>e.startDate),...Object.values(project.book?.calendarReference?.years||{}).flatMap(year=>(year.public_holiday?.items||[]).filter(item=>item.isHoliday!==false).map(item=>item.date))]});if(object.binding==='school.contacts'){const resolved=object.contactBindingEnabled?root.ACDLPageObjectModel.schoolContactsText(dataset.school||project.book.school,object):object.value;return {...object,binding:undefined,value:object.contactBindingEnabled&&Array.isArray(object.contactSelection)?resolved:resolved||object.value||''};}return {...object,binding:object.format==='school-song-title'?undefined:binding,value:object.format==='school-song-title'?root.ACDLPageObjectModel.schoolText(object,dataset.school||project.book.school):object.type==='monthly-quote'?dataset.monthlyQuotes[`${page.calendarYear}-${String(page.calendarMonth).padStart(2,'0')}`]:(object.binding==='calendar.year'||object.type==='text'&&object.role==='year'&&['cover-front','back-cover-back'].includes(page.role))?formatYearText(object,page,project):scoped!==undefined?scoped:bound!==undefined?bound:widget!==undefined?widget:object.value}}).sort((a,b)=>a.zIndex-b.zIndex),metadata:{number:page.number,side:page.side,calendarYear:page.calendarYear,calendarMonth:page.calendarMonth,masterId:page.masterId,surfaceRole,contentPurpose,integrationSourceRole:page.integrationSourceRole}};
   });
   const authoring=project.template.nativePrintAuthoring,contract=authoring?.contract;
   return {template:{schemaVersion:'1.0',id:String(project.template.id||'legacy.template'),revision:Number(project.template.revision||1),pages,...(authoring?.enabled===true&&contract?{printContract:{schemaVersion:'print-contract.v1',profile:contract.outputIntent,pdfStandard:contract.pdfStandard,coordinateUnit:'mm',productionSizeMm:{...contract.productionSizeMm},trimSizeMm:{...contract.trimSizeMm},bleedMm:contract.bleedMm,safeInsetMm:contract.safeInsetMm,minimumImageDpi:contract.minimumImageDpi}}:{})},dataset}
  }
  function adaptDeskAcademic(project,datasetOverride){const plan=parity.buildDeskAcademicSurfacePlan(project.settings?.year,project.settings?.startMonth||3),composition=pageAdapter.compose(project,plan);return {...adapt(project,composition.pages,datasetOverride),composition}}
  function adaptUserService(project,adapterResult){
   if(!userServiceDataset)throw new Error('User Service Dataset Bridge is not available');
   const accepted=userServiceDataset.accept(adapterResult);
   if(accepted.hasErrors)return {dataset:accepted.dataset,diagnostics:accepted.diagnostics,hasErrors:true,template:null,composition:null};
   const runtimeDataset=userServiceDataset.toRuntimeView?userServiceDataset.toRuntimeView(accepted.dataset):accepted.dataset;
   const runtime=adaptDeskAcademic(project,runtimeDataset);
   return {...runtime,diagnostics:accepted.diagnostics,hasErrors:false};
  }
  async function adaptUserServiceWithAssets(project,adapterResult){
   if(!userServiceDataset)throw new Error('User Service Dataset Bridge is not available');
   if(!userServiceAssets)throw new Error('User Service Asset Resolver is not available');
   const accepted=userServiceDataset.accept(adapterResult);
   if(accepted.hasErrors)return {dataset:accepted.dataset,diagnostics:accepted.diagnostics,hasErrors:true,template:null,composition:null};
   const runtimeDataset=userServiceDataset.toRuntimeView?userServiceDataset.toRuntimeView(accepted.dataset):accepted.dataset;
   const resolved=await userServiceAssets.resolveDataset(runtimeDataset);
   const runtime=adaptDeskAcademic(project,resolved.dataset);
   return {...runtime,diagnostics:[...accepted.diagnostics,...resolved.diagnostics],hasErrors:false};
  }
  return Object.freeze({readPath,objectType,hasRenderableValue,widgetValue,legacyObject,adapt,adaptDeskAcademic,adaptUserService,adaptUserServiceWithAssets})
 }
 root.ACDLRuntimeProjectAdapter=Object.freeze({readPath,hasRenderableValue,legacyObject,formatYearText,create})
})(typeof window!=='undefined'?window:globalThis);

