(()=>{
 const PAGE_ROLES=new Set(['cover','cover-front','cover-back','cover-inside','front-cover-inside','inside-cover','divider','divider-front','divider-back','front-divider','front-divider-front','front-divider-back','front-insert-front','front-insert-back','rear-divider','rear-divider-front','rear-divider-back','rear-insert-front','rear-insert-back','yearly-calendar','yearly-plan','school-symbol','school-symbols','school-introduction','academic-schedule','monthly-calendar','monthly-front','monthly-back','month-calendar','month-back','back-cover-inside','rear-cover-inside','back-cover','back-cover-front','back-cover-back','back-cover-information','back-contact','poster-annual','page']);
 const ELEMENT_TYPES=new Set(['text','year-text','image','image-frame','frame','shape','line','vector','graphic','calendar','calendar-grid','mini-calendar','mini-calendar-prev','mini-calendar-next','year-calendar','monthly-schedule','event-list','month-date-strip','monthly-quote','planner-goal','planner-weekly','planner-checklist','memo','semantic-object','contact-card','group']);
 const STYLE_KEYS=new Set(['fontReferenceWidthPx','exactFrame','fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textAlign','verticalAlign','whiteSpace','textDecoration','color','background','backgroundColor','border','borderColor','borderWidth','borderStyle','borderRadius','fill','stroke','strokeColor','strokeWidth','lineColor','gridLine','primary','titleColor','dateColor','weekdayColor','sunday','sundayColor','saturday','saturdayColor','opacity','rotation','rotate','transform','boxShadow','shadow','shadowColor','shadowX','shadowY','shadowBlur','fit','objectFit','objectPosition','focalPoint','clipPath','mask','overflow','zIndex','legacyRole','containerStyle','sectionDivider','protectedClearArea','titleAlign','titleSize','descriptionSize','padding','paddingTop','paddingRight','paddingBottom','paddingLeft']);
 // Calendar metadata emitted by runtime-project-adapter and resolved by the shared calendar modules.
 // Scope these keys to calendar objects; unrelated objects must still report unknown styles.
 const WIDGET_STYLE_KEYS={
  'month-date-strip':new Set(['stripStyle']),
  'mini-calendar':new Set(['titleStyle','dateSize','dayGridStyle','preset','monthNumberSize','monthEnglishSize','monthNumberFontFamily','monthEnglishFontFamily','dateFontFamily','titleGap','rowGap','dateWeight','ruleWidth','ruleGap','bottomRule']),
  'mini-calendar-prev':new Set(['titleStyle','dateSize','dayGridStyle','preset','monthNumberSize','monthEnglishSize','monthNumberFontFamily','monthEnglishFontFamily','dateFontFamily','titleGap','rowGap','dateWeight','ruleWidth','ruleGap','bottomRule']),
  'mini-calendar-next':new Set(['titleStyle','dateSize','dayGridStyle','preset','monthNumberSize','monthEnglishSize','monthNumberFontFamily','monthEnglishFontFamily','dateFontFamily','titleGap','rowGap','dateWeight','ruleWidth','ruleGap','bottomRule']),
  'year-calendar':new Set(['monthLabelSize','monthFontFamily','dateFontFamily','monthNumberSize','monthEnglishSize','monthNumberFontFamily','monthEnglishFontFamily','columnGap','rowGap','dateSize','dayGridStyle','monthBorderWidth','containerBorderWidth','containerBorderColor','showAdjacentMonths']),
  'event-list':new Set(['titleBackground','contentBackground','containerBackground','containerBorderRadius','containerBorderWidth','containerBorderColor','titlePosition']),
  'monthly-schedule':new Set(['titleBackground','contentBackground','containerBackground','containerBorderRadius','containerBorderWidth','containerBorderColor','titlePosition']),
  memo:new Set(['dateScale','titleScale','stripeColor'])
 };
 // Legacy inlineContacts marks the built-in school.contacts text layout, already rendered by the shared contact renderer.
 // Catalog it only for that binding and boolean values; unrelated/unknown properties must still warn.
 const CONTACT_TEXT_STYLE_KEYS=new Set(['inlineContacts']);
 // The editor and renderer share the range validator. A stale text anchor or an
 // invalid range must still warn instead of being silently treated as supported.
 const FIXED_TEXT_RUN_KEYS=new Set(['textRuns','textRunSource']);
 function supportedTextRunStyle(element,key){
  if(!FIXED_TEXT_RUN_KEYS.has(key)||element.type!=='text'||element.binding||element.dataBinding||element.bindingPath)return false;
  const style=element.style||{};
  return typeof element.content==='string'&&style.textRunSource===element.content&&globalThis.ACDLPageObjectModel?.validTextRuns(style.textRunSource,style.textRuns)===true;
 }
 // Authored by Sample A and consumed by the shared authoring renderer used for
 // editor, customer pages and worker DOM printing. Keep these scoped: a text
 // decoration on an image or a physical radius on another shape is unsupported.
 function supportedAuthoredStyle(element,key,value){
  const memoLayout=element.memoLayout||element.runtimeWidget?.memoLayout,structuredMemo=element.type==='memo'&&(memoLayout==='monthly-scheduler'||memoLayout==='yearly-grid'&&element.style?.structuredPlanner===true);
  if(structuredMemo){
   if(key==='structuredPlanner')return memoLayout==='yearly-grid'&&value===true;
   if(key==='plannerGap')return Number.isFinite(value)&&value>=0&&value<=35;
   if(key==='plannerLines')return Number.isInteger(value)&&value>=0&&value<=12;
   if(key==='schedulerPreset')return memoLayout==='monthly-scheduler'&&['date-grid','weekly-bands','habit-cards','member-lanes','time-blocks','daily-notes'].includes(value);
   if(key==='schedulerLabels')return Array.isArray(value)&&value.length<=6&&value.every(label=>typeof label==='string');
   if(key==='schedulerMark')return ['circle','square'].includes(value);
   const schedulerLimits={schedulerTrackerColumns:[4,10],schedulerWeekColumnPct:[0,40],schedulerWeekSchedulePct:[20,80],schedulerMoodCount:[1,3]};
   if(Object.hasOwn(schedulerLimits,key))return memoLayout==='monthly-scheduler'&&Number.isInteger(value)&&value>=schedulerLimits[key][0]&&value<=schedulerLimits[key][1];
   if(key==='schedulerMood')return typeof value==='boolean';
   if(key==='lineWidth')return Number.isFinite(value)&&value>=0&&value<=4;
   if(key==='lineStyle')return ['solid','dotted','dashed','none'].includes(value);
   if(key==='cellBackground')return typeof value==='string'&&/^#[0-9a-f]{3,8}$/i.test(value);
  }
  if(element.type==='event-list'&&((element.scheduleLayoutType||element.runtimeWidget?.scheduleLayoutType)==='schedule-lined-grid'||(element.displayMode||element.runtimeWidget?.displayMode)==='year-by-month')){
   if(key==='monthBorderWidth')return Number.isFinite(value)&&value>=0&&value<=8;
   if(key==='monthBackground')return typeof value==='string'&&/^(#[0-9a-f]{3,8}|transparent)$/i.test(value);
   if(key==='scheduleRowsPerMonth')return Number.isInteger(value)&&value>=1&&value<=12;
   if(key==='scheduleGap')return Number.isFinite(value)&&value>=0&&value<=30;
   if(key==='noteSize')return Number.isFinite(value)&&value>=3&&value<=72;
   if(key==='noteColor')return typeof value==='string'&&/^#[0-9a-f]{3,8}$/i.test(value);
   if(key==='scheduleMonthNotes')return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>Number(k)>=1&&Number(k)<=12&&typeof value[k]==='string');
   if(key==='monthLabelStyle')return ['number-ko','number-en'].includes(value);
  }
  if(key==='fillSoftEdgePt')return element.type==='shape'&&Number.isFinite(value)&&value>=0&&value<=50;
  if(key==='cornerRadiusMm')return element.type==='shape'&&element.shapeType==='rounded'&&Number.isFinite(value)&&value>0;
  if(key==='lineWidthMm')return element.type==='shape'&&Number.isFinite(value)&&value>=.01&&value<=20;
  if(key==='dash')return element.type==='shape'&&['solid','dashed','dotted'].includes(value);
  if(key==='monthTitleRule'){
   if(element.type!=='year-calendar'||!value||typeof value!=='object'||Array.isArray(value))return false;
   const limits={width:[.05,3],accentWidth:[.05,3],accentLength:[1,100],offset:[-5,5]};
   return ['none','line','accent'].includes(value.mode)&&Object.entries(value).every(([k,v])=>k==='mode'||(['color','accentColor'].includes(k)?typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v):Object.hasOwn(limits,k)&&Number.isFinite(v)&&v>=limits[k][0]&&v<=limits[k][1]));
  }
  // Some published school photos retain a legacy setting next to the active pt value.
  if(key==='edgeFeather')return element.type==='semantic-object'&&element.role==='school-building'&&Number.isFinite(value)&&value>=0&&supportedAuthoredStyle(element,'softEdgePt',element.style?.softEdgePt);
  if(key==='softEdgePt')return (element.type==='image-frame'||element.type==='semantic-object'&&element.role==='school-building')&&Number.isFinite(value)&&value>=0&&value<=80;
  if(element.type!=='text')return false;
  if(FIXED_TEXT_RUN_KEYS.has(key))return supportedTextRunStyle(element,key);
  if(key==='strokeAlignment')return ['center','outside'].includes(value);
  if(key==='textStrokeColor')return typeof value==='string'&&/^(?:#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|transparent|currentColor)$/i.test(value);
  if(key==='textStrokeWidth')return Number.isFinite(value)&&value>=0;
  if(key==='textDecorationColor')return typeof value==='string'&&/^(#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|currentColor)$/i.test(value);
  if(key==='textDecorationThickness')return Number.isFinite(value)&&value>0;
  if(key==='textUnderlineOffset')return Number.isFinite(value);
  return false;
 }
 const CALENDAR_TYPES=new Set(['calendar','calendar-grid']);
 const CALENDAR_STYLE_KEYS=new Set(['design','presetId','gridStyle','eventStyle','sampleFamily','weekdayStyle','calendarLayout','calendarPreset','gridBackground','monthTitleSize','monthTitleAlign','monthTitleStyle','rangeEventStyle','calendarOverrides','showAdjacentMonths','calendarFontFamily','monthTitleFontFamily','eventMaxVisiblePerDay','authoredRegionFramePct','authoredRegionHeightPct']);
 const issue=(severity,code,message,path='')=>({severity,code,message,path});
 const objectOf=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const listOf=value=>Array.isArray(value)?value:[];
 const text=value=>String(value??'').trim();
 const pageRole=page=>text(page?.semanticPageRole||page?.surfaceRole||page?.role||page?.pageRole||'page').toLowerCase();
 const elementType=element=>text(element?.type||element?.kind||'').toLowerCase();
 const elementsFor=(project,page)=>{
  const pageId=text(page?.id),masterId=text(page?.masterId);
  return [...listOf(project?.template?.masterElements?.[masterId]),...listOf(project?.book?.elementsByPage?.[pageId]),...listOf(page?.elements),...listOf(page?.objects)];
 };
 function styleEntries(element){const style=objectOf(element?.style);return Object.keys(style).map(key=>[key,style[key]])}
 function imageSource(element){const image=objectOf(element?.image),value=objectOf(element?.value);return text(element?.src||element?.assetRef||element?.assetId||image.src||image.assetRef||image.assetId||value.src||value.assetRef||value.assetId)}
 function isRequiredImage(element){const role=text(element?.role||element?.semanticRole||element?.style?.legacyRole).toLowerCase();return element?.required===true||element?.print?.required===true||role.includes('background')||role.includes('ai-')}
 function bleedValue(project,template){const print=objectOf(project?.print||template?.print||project?.settings?.print),resources=objectOf(template?.resources),exportSettings=objectOf(resources.exportSettings),bleed=print.bleed;return Number(typeof bleed==='object'?(bleed.top??bleed.left):bleed??print.bleedMm??exportSettings.bleed??project?.productType?.bleed??0)}
 function groupIssues(items){
  const groups=new Map();
  items.forEach(item=>{const detail=item.message.includes(':')?item.message.slice(item.message.lastIndexOf(':')+1).trim():item.message,key=`${item.severity}|${item.code}|${detail}`,group=groups.get(key)||{severity:item.severity,code:item.code,message:item.message,count:0,paths:[]};group.count+=1;if(item.path&&group.paths.length<5)group.paths.push(item.path);groups.set(key,group)});
  return [...groups.values()].sort((a,b)=>a.severity===b.severity?b.count-a.count:a.severity==='error'?-1:1);
 }
 // Non-PDF full-page backgrounds also print into the configured bleed.
 // Only explicit full-page backgrounds qualify; content outside trim still warns.
 function isBackgroundWithinBleed(project,page,objectId){
  const element=elementsFor(project,page).find(element=>element?.id===objectId);
  if(!element||element.visible===false||element.hidden===true||element?.graphicSource?.pdfSource)return false;
  const shared=globalThis.ACDLSharedScreenComposition,type=elementType(element);
  const replacement=element.role==='graphic-library-background'&&element.metadata?.pageBackgroundReplacement===true&&element.style?.exactFrame===true&&['shape','image'].includes(type)&&shared?.backgroundMode(page)!=='original';
  if(!replacement&&(element.role!=='background-decoration'||type!=='shape'))return false;
  if(elementType(element)==='shape'&&element.shapeType!=='rect')return false;
  const style=objectOf(element.style);
  if([element.rotation,style.rotation,style.rotate].some(value=>value!=null&&(!Number.isFinite(Number(value))||Number(value)%360!==0))||style.transform||style.shadow||style.boxShadow||style.shadowBlur)return false;
  if(elementType(element)==='shape'&&(Number(style.strokeWidth||0)!==0||Number(style.borderWidth||0)!==0))return false;
  const size=project?.productType?.pageSize,bleed=bleedValue(project,project?.template),w=Number(size?.width),h=Number(size?.height);
  if(size?.unit&&size.unit!=='mm'||!(w>0&&h>0&&bleed>0&&Number.isFinite(bleed)))return false;
  const [x,y,width,height]=[element.x,element.y,element.width,element.height].map(Number);
  if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0)return false;
  if(replacement){
   if(!shared?.productionFrame)return false;
   try{const frame=shared.productionFrame(project);if(![x,y,width,height].every((value,index)=>Math.abs(value-[frame.x,frame.y,frame.width,frame.height][index])<=.001))return false;}catch{return false;}
  }
  const left=x*w/100,top=y*h/100,right=(x+width)*w/100,bottom=(y+height)*h/100,tolerance=.02;
  return left<=tolerance&&top<=tolerance&&right>=w-tolerance&&bottom>=h-tolerance&&left>=-bleed-tolerance&&top>=-bleed-tolerance&&right<=w+bleed+tolerance&&bottom<=h+bleed+tolerance;
 }
 function runtimeIssues(project,runtimeDocument){
  const problems=[],sourcePages=listOf(project?.book?.pageInstances||project?.pages),runtimePages=listOf(runtimeDocument?.pages);
  if(!runtimeDocument)return [issue('error','RUNTIME_DOCUMENT_MISSING','공통 Runtime 문서를 생성하지 못했습니다.','runtime.document')];
  if(runtimePages.length!==sourcePages.length)problems.push(issue('error','RUNTIME_SURFACE_COUNT_MISMATCH',`원본 ${sourcePages.length}면과 Runtime ${runtimePages.length}면이 다릅니다.`,'runtime.pages'));
  const runtimeById=new Map(runtimePages.map(page=>[text(page.sourcePageId||page.id),page]));
  sourcePages.forEach((page,pageIndex)=>{
   const sourceId=text(page.sourcePageId||page.id),resolved=runtimeById.get(sourceId);
   if(!resolved){problems.push(issue('error','RUNTIME_SURFACE_MISSING',`Runtime에서 페이지가 누락됐습니다: ${sourceId}`,`pages[${pageIndex}]`));return;}
   const sourceRole=text(page.surfaceRole||page.role||'page'),resolvedRole=text(resolved.surfaceRole||resolved.role||'page');
   if(sourceRole!==resolvedRole)problems.push(issue('error','RUNTIME_SURFACE_ROLE_MISMATCH',`페이지 역할이 달라졌습니다: ${sourceRole} → ${resolvedRole}`,`runtime.pages[${pageIndex}].role`));
   const ids=new Set(listOf(resolved.objects).map(object=>text(object.sourceObjectId||object.id)));
   const pageElements=objectOf(project?.book?.elementsByPage),local=listOf(Object.hasOwn(pageElements,page.id)?pageElements[page.id]:pageElements[sourceId]);
   const composition=globalThis.ACDLPageCompositionRuntime||globalThis.ACDLSharedScreenComposition;
   // Background replacement preserves the original source objects for restoration.
   // Check only the local objects the shared renderer actually intends to display.
   const expected=composition?.visibleElements?composition.visibleElements(page,listOf(project?.template?.masterElements?.[page.masterId]),local).filter(element=>element._scope==='page'):local.filter(element=>element?.visible!==false&&element?.hidden!==true);
   expected.forEach(element=>{const id=text(element?.id);if(id&&!ids.has(id))problems.push(issue('error','RUNTIME_OBJECT_MISSING',`Runtime에서 개체가 누락됐습니다: ${id}`,`pages[${pageIndex}].elements`));});
  });
  listOf(runtimeDocument.diagnostics).forEach((item,index)=>{
   // Percentage bounds are trim bounds. Eligible backgrounds may occupy declared bleed.
   if(item.code==='OBJECT_OUT_OF_BOUNDS'){
    const page=sourcePages.find(page=>page.id===item.pageId);
    if(page&&isBackgroundWithinBleed(project,page,item.objectId))return;
    try{const page=sourcePages.find(page=>page.id===item.pageId),plan=page&&globalThis.ACDLPdfBackgroundPrint?.pagePlan(project,page),layer=plan?.layers.find(layer=>layer.elementId===item.objectId),f=layer?.frameMm;
     if(f&&f.x>=-.02&&f.y>=-.02&&f.x+f.width<=plan.sheetWidth+.02&&f.y+f.height<=plan.sheetHeight+.02)return;
    }catch{ /* Invalid source or placement remains a blocking contract finding. */ }
   }
   problems.push(issue(item.severity==='error'?'error':'warning',`RUNTIME_${text(item.code||'DIAGNOSTIC')}`,text(item.message||'Runtime 진단 항목입니다.'),item.pageId?`runtime.pages.${item.pageId}${item.objectId?`.objects.${item.objectId}`:''}`:`runtime.diagnostics[${index}]`));});
  return problems;
 }
 function renderParityIssues(renderParity){
  if(renderParity===undefined)return [];
  if(!renderParity?.generated)return [issue('error','RENDER_PARITY_NOT_GENERATED','화면·RGB PDF 비교 결과를 생성하지 못했습니다.','render.parity')];
  return listOf(renderParity.issues).map(item=>issue(item.severity==='warning'?'warning':'error',text(item.code||'RENDER_PARITY_FAILED'),text(item.message||'화면·RGB PDF 비교 항목입니다.'),text(item.path)));
 }
 function printOutputIssues(printOutput){
  if(printOutput===undefined)return [];
  if(!printOutput)return [issue('error','PRINT_PREFLIGHT_NOT_GENERATED','인쇄 출력 계약 검사 결과를 생성하지 못했습니다.','print.output')];
  return listOf(printOutput.issues).map(item=>issue(item.severity==='warning'?'warning':'error',text(item.code||'PRINT_PREFLIGHT_FAILED'),text(item.message||'인쇄 출력 검사 항목입니다.'),text(item.path)));
 }
 function artifactReport(artifact){
  if(!artifact||typeof artifact!=='object')return null;
  const keys=['id','jobId','status','schemaVersion','verified','pageCount','byteLength','pipelineVersion','completedAt','resumedFrom','optimized','jpegQuality','imageResolutionDpi','checks','metrics','issues','pdfBackgroundEmbedding'];
  return Object.fromEntries(keys.filter(key=>artifact[key]!==undefined).map(key=>[key,artifact[key]]));
 }
 function analyze(project,{templateId=null,version=null,runtimeDocument=undefined,renderParity=undefined,printOutput=undefined}={}){
  const problems=[],capabilities=new Set(),pages=listOf(project?.book?.pageInstances||project?.pages),size=objectOf(project?.productType?.pageSize||project?.print?.pageSize),template=objectOf(project?.template);
  if(!project||typeof project!=='object')problems.push(issue('error','PROJECT_MISSING','템플릿 문서를 불러오지 못했습니다.'));
  if(!text(template.id||templateId))problems.push(issue('warning','TEMPLATE_ID_MISSING','Package ID가 아직 고정되지 않았습니다.','template.id'));
  if(!pages.length)problems.push(issue('error','SURFACE_PLAN_EMPTY','출력할 페이지가 없습니다.','book.pageInstances'));
  if(!(Number(size.width)>0&&Number(size.height)>0))problems.push(issue('error','PAGE_SIZE_INVALID','제작 페이지 크기가 올바르지 않습니다.','productType.pageSize'));
  else capabilities.add(`page-size.${Number(size.width)}x${Number(size.height)}.${text(size.unit||'mm')}`);
  let pdfPlans=[];try{pdfPlans=globalThis.ACDLPdfBackgroundPrint?.projectPlans(project)||[];}catch(error){problems.push(issue('error','PDF_BACKGROUND_PLAN_INVALID',error.message,'print.pdfBackgrounds'));}
  const expectedPdfCount=pdfPlans.reduce((n,page)=>n+page.layers.length,0),pdfEvidence=printOutput?.artifact?.checks?.pdfBackgroundEmbedding;
  if(expectedPdfCount)capabilities.add('pdf-background.original-source-required');
  const pageRoles=new Map(),elementTypes=new Map(),styleKeys=new Map(),bindings=new Set(),assets=new Set();
  pages.forEach((page,pageIndex)=>{
   const role=pageRole(page);pageRoles.set(role,(pageRoles.get(role)||0)+1);capabilities.add(`page.${role}`);
   if(!PAGE_ROLES.has(role))problems.push(issue('error','PAGE_ROLE_UNSUPPORTED',`지원 목록에 없는 페이지 역할입니다: ${role}`,`pages[${pageIndex}].role`));
   const elements=elementsFor(project,page);
   elements.forEach((element,elementIndex)=>{
    const type=elementType(element),path=`pages[${pageIndex}].elements[${elementIndex}]`;
    if(element?.graphicSource?.pdfSource&&!globalThis.ACDLPdfBackgroundPrint)problems.push(issue('error','PDF_SOURCE_EMBEDDING_REQUIRED','원본 PDF 합성 모듈을 불러오지 못했습니다.',path));
    if(!type){problems.push(issue('error','ELEMENT_TYPE_MISSING','개체 종류가 없습니다.',path));return}
    elementTypes.set(type,(elementTypes.get(type)||0)+1);capabilities.add(`element.${type}`);
    if(!ELEMENT_TYPES.has(type))problems.push(issue('error','ELEMENT_TYPE_UNSUPPORTED',`공통 Runtime 지원 목록에 없는 개체입니다: ${type}`,`${path}.type`));
    const binding=text(element?.binding||element?.dataBinding||element?.bindingPath);if(binding){bindings.add(binding);capabilities.add(`binding.${binding.split('.')[0]}`)}
    styleEntries(element).forEach(([key,value])=>{styleKeys.set(key,(styleKeys.get(key)||0)+1);capabilities.add(`style.${key}`);if(!STYLE_KEYS.has(key)&&!WIDGET_STYLE_KEYS[type]?.has(key)&&!supportedAuthoredStyle(element,key,value)&&!(type==='text'&&element.binding==='school.contacts'&&CONTACT_TEXT_STYLE_KEYS.has(key)&&typeof value==='boolean')&&!(CALENDAR_TYPES.has(type)&&CALENDAR_STYLE_KEYS.has(key)))problems.push(issue('warning','STYLE_NOT_CATALOGED',`아직 공식 스타일 목록에 등록되지 않은 속성입니다: ${key}`,`${path}.style.${key}`))});
    if(['image','image-frame','frame'].includes(type)){const source=imageSource(element);if(source)assets.add(source);else if(isRequiredImage(element)&&!globalThis.ACDLProductionEditorAdapter?.isEmptyPlaceholder(element))problems.push(issue('error','REQUIRED_IMAGE_MISSING','필수 이미지 또는 AI 배경 자산이 없습니다.',path))}
   });
  });
  const expected=Number(project?.settings?.surfaceCount||project?.template?.surfacePlan?.surfaceCount||0);if(expected&&expected!==pages.length)problems.push(issue('error','SURFACE_COUNT_MISMATCH',`페이지 구성 ${expected}면과 실제 ${pages.length}면이 다릅니다.`,'book.pageInstances'));
  const bleed=bleedValue(project,template);
  if(!(bleed>0))problems.push(issue('warning','BLEED_NOT_DECLARED','도련 값이 Package 인쇄 정보에 명시되지 않았습니다.','print.bleed'));
  const contractIssueCount=problems.length;if(runtimeDocument!==undefined)problems.push(...runtimeIssues(project,runtimeDocument));const runtimeIssueCount=problems.length;if(renderParity!==undefined)problems.push(...renderParityIssues(renderParity));const renderIssueCount=problems.length;if(printOutput!==undefined)problems.push(...printOutputIssues(printOutput));
  const errors=problems.filter(item=>item.severity==='error').length,warnings=problems.filter(item=>item.severity==='warning').length;
  const stage=(name,items)=>({name,status:items.some(item=>item.severity==='error')?'blocked':items.some(item=>item.severity==='warning')?'review':'passed',errors:items.filter(item=>item.severity==='error').length,warnings:items.filter(item=>item.severity==='warning').length});
  const approvalStage=(name,value)=>({name,status:value?.status==='passed'?'passed':value?.status==='failed'?'blocked':'pending',errors:value?.status==='failed'?1:0,warnings:0});
  const mergeGate=(name,indexes)=>{const items=indexes.map(index=>stages[index]),states=items.map(item=>item.status);return {name,status:states.includes('blocked')?'blocked':states.includes('review')?'review':states.includes('pending')?'pending':'passed',errors:items.reduce((sum,item)=>sum+item.errors,0),warnings:items.reduce((sum,item)=>sum+item.warnings,0)}};
  const outputProblems=problems.slice(renderIssueCount),contractOutputProblems=outputProblems.filter(item=>!text(item.path).startsWith('print.artifact')),artifactOutputProblems=outputProblems.filter(item=>text(item.path).startsWith('print.artifact'));
  const printDocumentGate=printOutput===undefined?{name:'Print Document·화면',status:'pending',errors:0,warnings:0}:printOutput.contractReady===false?stage('Print Document·화면',contractOutputProblems):renderParity===undefined?{name:'Print Document·화면',status:'pending',errors:0,warnings:0}:stage('Print Document·화면',[...problems.slice(runtimeIssueCount,renderIssueCount),...contractOutputProblems]);
  const trimParityStatus=text(printOutput?.contentParity?.status),coreOutputReady=Boolean(printOutput?.artifactVerified)&&trimParityStatus==='passed';
  const corePdfGate=!printOutput?.artifact?{name:'핵심 자동검사',status:'pending',errors:0,warnings:0}:coreOutputReady?{name:'핵심 자동검사',status:'passed',errors:0,warnings:0}:stage('핵심 자동검사',artifactOutputProblems);
  const aiInspection=printOutput?.templateImageInspection||printOutput?.aiImageInspection||{status:'pending',criteria:[],result:null,legacyReview:null};
  const imageCriteria=listOf(aiInspection.criteria),resolution=imageCriteria.find(c=>c.key==='effectiveResolution');
  const resolutionWarningOnly=Boolean(resolution&&['failed','review'].includes(resolution.status)&&imageCriteria.filter(c=>c.key!=='effectiveResolution').length>=4&&imageCriteria.filter(c=>c.key!=='effectiveResolution').every(c=>c.status==='passed'));
  const aiImageGate={name:'템플릿 이미지 인쇄 품질 검사',status:resolutionWarningOnly?'review':aiInspection.status==='blocked'?'blocked':aiInspection.status==='passed'?'passed':'pending',proceedAllowed:resolutionWarningOnly,errors:!resolutionWarningOnly&&aiInspection.status==='blocked'?1:0,warnings:resolutionWarningOnly?1:0,disposition:aiInspection.disposition||'required'};
  const internalInspectionComplete=!errors&&!warnings&&runtimeDocument!==undefined&&renderParity!==undefined&&coreOutputReady&&aiImageGate.status==='passed';
  const sourceApproval=printOutput?.approval||{};
  const approval=Object.freeze({automated:sourceApproval.automated||{status:printOutput?.artifactVerified?'passed':'pending',label:'자동 인쇄 Preflight'},external:{status:internalInspectionComplete?'passed':'not_run',label:'Acrobat 외부 Preflight (후속 권장)',required:false,autoCompleted:internalInspectionComplete},physical:{status:internalInspectionComplete?'passed':'not_run',label:'대표 실물 출력 (후속 권장)',required:false,autoCompleted:internalInspectionComplete},finalApproved:internalInspectionComplete,artifactClass:sourceApproval.artifactClass||(printOutput?.artifact?'legacy-converted':'not-generated')});
  const finalReviewPending=printOutput!==undefined&&!approval.finalApproved&&!errors;
  const stages=[stage('Package 계약',problems.slice(0,contractIssueCount)),stage('Runtime 문서',runtimeDocument===undefined?[issue('warning','NOT_RUN','실행 전')]:problems.slice(contractIssueCount,runtimeIssueCount)),renderParity===undefined?{name:'화면·RGB PDF',status:'pending',errors:0,warnings:0}:stage('화면·RGB PDF',problems.slice(runtimeIssueCount,renderIssueCount)),printOutput===undefined?{name:'자동 인쇄 Preflight',status:'pending',errors:0,warnings:0}:stage('자동 인쇄 Preflight',problems.slice(renderIssueCount)),approvalStage('외부 Preflight 후속 권장',approval.external),approvalStage('대표 실물 출력 후속 권장',approval.physical)];
  const finalApprovalGate=mergeGate('검사 완료',[4,5]),baseGates=[mergeGate('생성 준비',[0,1]),printDocumentGate,corePdfGate,aiImageGate,finalApprovalGate];
  const gates=[];baseGates.forEach((gate,index)=>{const prerequisite=index===3?2:index===4?3:null,prior=prerequisite===null?null:gates[prerequisite],available=prerequisite===null||(prior?.access==='available'&&(prior?.status==='passed'||prior?.proceedAllowed===true));gates.push({...gate,access:available?'available':'locked',blockedBy:available?null:prerequisite+1})});
  return Object.freeze({schemaVersion:'template-preflight-report.v6',generatedAt:new Date().toISOString(),identity:{templateId:text(template.id||templateId)||null,version:text(template.version||version)||null},status:errors?'blocked':warnings||finalReviewPending||(printOutput!==undefined&&aiImageGate.status!=='passed')?'review':'passed',approvalLevel:approval.finalApproved?'final-approved':coreOutputReady?'core-print-preflight':'composition-check',finalApproved:approval.finalApproved===true,approval,summary:{pages:pages.length,pageRoles:pageRoles.size,elements:[...elementTypes.values()].reduce((sum,count)=>sum+count,0),elementTypes:elementTypes.size,styles:styleKeys.size,bindings:bindings.size,assets:assets.size,errors,warnings,remainingImprovements:printOutput===undefined?0:aiImageGate.status==='passed'?0:1,followUpChecks:listOf(printOutput?.runtimeArtifactChecks).length,issueGroups:groupIssues(problems).length},stages,gates,coreOutput:{status:corePdfGate.status,artifactVerified:Boolean(printOutput?.artifactVerified),trimContentParity:trimParityStatus||'not_run'},aiImageInspection:aiInspection,userServiceInspection:{status:'deferred',checks:listOf(printOutput?.runtimeArtifactChecks)},runtime:runtimeDocument===undefined?null:{generated:Boolean(runtimeDocument),pages:listOf(runtimeDocument?.pages).length,objects:listOf(runtimeDocument?.pages).reduce((sum,page)=>sum+listOf(page.objects).length,0),diagnostics:listOf(runtimeDocument?.diagnostics).length,version:text(runtimeDocument?.runtimeVersion)||null},renderParity:renderParity===undefined?null:{generated:Boolean(renderParity?.generated),pages:Number(renderParity?.pages)||0,screenObjects:Number(renderParity?.screenObjects)||0,rgbObjects:Number(renderParity?.rgbObjects)||0},printOutput:printOutput===undefined?null:{contractReady:Boolean(printOutput?.contractReady),artifactVerified:Boolean(printOutput?.artifactVerified),artifactChecksComplete:Boolean(printOutput?.artifactChecksComplete),failedArtifactChecks:listOf(printOutput?.failedArtifactChecks),missingArtifactChecks:listOf(printOutput?.missingArtifactChecks),contentParity:printOutput?.contentParity||null,artifact:artifactReport(printOutput?.artifact),worker:text(printOutput?.worker)||null,profile:printOutput?.profile||null},pdfBackgrounds:{required:expectedPdfCount,verified:Boolean(expectedPdfCount&&globalThis.ACDLPdfBackgroundPrint?.verifyEvidence(project,pdfEvidence))},inventory:{pageRoles:Object.fromEntries(pageRoles),elementTypes:Object.fromEntries(elementTypes),styleKeys:Object.fromEntries(styleKeys),bindings:[...bindings].sort(),capabilities:[...capabilities].sort()},issueGroups:groupIssues(problems),issues:problems});
 }
 globalThis.ACDLTemplatePrintPreflight=Object.freeze({analyze,catalog:Object.freeze({pageRoles:[...PAGE_ROLES],elementTypes:[...ELEMENT_TYPES],styleKeys:[...STYLE_KEYS],contactTextStyleKeys:[...CONTACT_TEXT_STYLE_KEYS],fixedTextRunStyleKeys:[...FIXED_TEXT_RUN_KEYS]})});
})();
