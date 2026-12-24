/* Authoring-only presentation. Original controls remain the single source of truth.
 * The existing save groups, event listeners, validation, drafts and scope are intact.
 */
(function(root){
 'use strict';
 const deskGroups=[
  {title:'요일·월 격자·미니 월력',save:'applyMaster',fields:['masterWeekdayStyle','masterGridStyle','grid-mini-visible']},
  {title:'달력 부가정보',save:'applyCalendarAnnotations',fields:['annotationLayout']},
  {title:'일정 표시',save:'applyRangeEventStyle',cards:'.desk-schedule-modes'},
 ];
 const objectGroups=[
  {title:'월 표시 형식',save:'applyMonthComposition',fields:['monthComposition','monthArrangement','monthReverse','monthNumberFormat','monthEnglishFormat','monthYearFormat']},
  {title:'양식 선택',save:'saveStandardPlannerStyles',fields:['planner-layout','planner-title','planner-hideTitle','planner-monthLabel','planner-labels']},
  {title:'학교 상징 구성',save:'applySemanticTemplate',fields:['semanticLayout']},
  {title:'띠력 스타일',save:'applyDateStripDesign',fields:['dateStripStyle']},
  {title:'미니 월력 스타일',save:'applyMiniCalendarStyle',fields:['miniPreset']},
  {title:'연력 표시 구성',save:'applyYearCalendarDays',fields:['yearGridStyle']},
  {title:'일정 목록 양식',save:'savePageWidgetStyles',fields:['pageStyle-yearScheduleLayout','pageStyle-monthLabelStyle']},
 ];
 const wallFields=['StylePreset','schedulePlacement','referencePlacement','listPosition','Columns','monthFormat','titleStyle','showWeekdays','weekdayFormat','gridStyle','referenceLayout','listLayout','listGrouping','rangeMode','rangeLabelMode','includeSchoolEvents','includeHolidays','includeAnniversaries','includeSolarTerms','includeLunar'];
 function wallGroups(prefix){
  return {title:prefix==='wall'?'전체 월력 · 공통 표현 형식':'선택 월 · 표현 형식',save:prefix==='wall'?'wallApply':'wallMonthApply',
   fields:wallFields.map(k=>prefix+k),cards:'#'+(prefix==='wall'?'wallCommonFields':'wallMonthFields')+' [data-wall-section="cell-info"] .schedule-style-options',
   scope:prefix==='wall'?['wallAllPages','wallResetMonths','wallMonthScope']:[]};
 }
 // Do not use computed visibility: every inactive tab and collapsed accordion is hidden.
 // Only business-logic visibility rules decide whether a field is available.
 function available(node,design){
  for(let el=node;el&&el!==design;el=el.parentElement)if(el.hidden||el.style.display==='none'||el.classList.contains('hidden'))return false;
  return true;
 }
 function forwardValue(source,proxy){
  if(source.type==='checkbox'||source.type==='radio')source.checked=proxy.checked;
  else source.value=proxy.value;
  source.dispatchEvent(new Event('input',{bubbles:true}));
  if(source.isConnected)source.dispatchEvent(Object.assign(new Event('change',{bubbles:true}),{acdlStyleChoice:proxy.tagName==='SELECT'||proxy.type==='checkbox'||proxy.type==='radio'}));
 }
 function cloneField(source,design,refreshers,{mirror=false}={}){
  if(!source||!design.contains(source)||source.type==='hidden'||!source.closest('label'))return null;
  const label=source.closest('label');
  if(label.querySelectorAll('input,select,textarea').length!==1)return null;
  const copy=label.cloneNode(true),proxy=copy.querySelector('input,select,textarea');
  if(!proxy)return null;
  // A clone is never registered for persistence or confused with a source form field.
  for(const el of [copy,...copy.querySelectorAll('*')]){
   for(const attr of [...el.attributes])if(attr.name==='id'||attr.name==='for'||attr.name==='name'||attr.name.startsWith('data-')||attr.name.startsWith('on'))el.removeAttribute(attr.name);
  }
  copy.classList.remove('hidden');copy.style.display='';
  proxy.classList.add('property-proxy');proxy._propertySource=source;
  if(!mirror)label.classList.add('property-source');
  const sync=()=>{
   copy.hidden=!available(label,design);
   proxy.disabled=source.disabled;
   if(source.type==='checkbox'||source.type==='radio')proxy.checked=source.checked;
   else if(document.activeElement!==proxy||source.tagName==='SELECT')proxy.value=source.value;
  };
  refreshers.push(sync);sync();
  // Select/checkbox events must be delivered once, not as two separate proxy edits.
  proxy.addEventListener(source.tagName==='SELECT'||source.type==='checkbox'||source.type==='radio'?'change':'input',()=>forwardValue(source,proxy));
  return copy;
 }
 function mirrorCards(source,design,refreshers){
  if(!source)return null;
  const copy=source.cloneNode(true);
  copy.removeAttribute('id');
  const originals=[...source.querySelectorAll('button')],buttons=[...copy.querySelectorAll('button')];
  if(!originals.length||buttons.length!==originals.length)return null;
  source.classList.add('property-source');
  for(let i=0;i<buttons.length;i++){
   const b=buttons[i],from=originals[i];b.removeAttribute('id');
   for(const attr of [...b.attributes])if(attr.name.startsWith('data-')||attr.name.startsWith('on'))b.removeAttribute(attr.name);
   b.type='button';b.onclick=()=>from.click();
  }
  const sync=()=>{
   copy.hidden=!available(source,design);
   buttons.forEach((b,i)=>{b.disabled=originals[i].disabled;b.setAttribute('aria-pressed',originals[i].getAttribute('aria-pressed')||'false');});
   // Desk cards use checkbox semantics (button aria-pressed is also supported).
   buttons.forEach((b,i)=>{if(originals[i].hasAttribute('aria-checked'))b.setAttribute('aria-checked',originals[i].getAttribute('aria-checked'));});
  };
  refreshers.push(sync);sync();return copy;
 }
 // Poster annual calendars retain their original common/month forms and handlers.
 // Only one editing scope is presented. The canonical DOM stays in its original
 // position so policy restrictions, dirty signatures and save validation still run.
 const wallContentGroups=[
  ['연력 전체 스타일',['StylePreset']],
  ['월 제목 형식',['monthFormat','titleStyle']],
  ['요일 표시',['showWeekdays','weekdayFormat']],
  ['날짜 격자',['gridStyle']],
  ['일정·부가정보 구성',['schedulePlacement','referencePlacement','listPosition','referenceLayout']],
  ['날짜 칸 일정 표시',['rangeMode','rangeLabelMode'],'cards'],
  ['월별 일정 목록',['listLayout','listGrouping']],
  ['표시할 정보',['includeSchoolEvents','includeHolidays','includeAnniversaries','includeSolarTerms','includeLunar']],
 ];
 const wallDesignGroups=[
  ['공통 글꼴',['fontFamily']],
  ['월 제목',['titlePt','titleFontFamily','titleColorMode','titleColor','titleNumberFontFamily','titleNumberPt','titleNumberColorMode','titleNumberColor','titleEnglishFontFamily','titleEnglishPt','titleEnglishColorMode','titleEnglishColor','titleYearFontFamily','titleYearPt','titleYearColorMode','titleYearColor']],
  ['요일',['weekdayPt','weekdayFontFamily','weekdayColorMode','weekdayColor','weekdayBackgroundColorMode','weekdayBackgroundColor']],
  ['날짜',['datePt','dateAlign','dateColor','sunday','saturday']],
  ['격자·여백',['gridColorMode','gridColor','lineMm','paddingMm']],
  ['날짜 칸 일정·부가정보',['cellAutoFit','eventPt','scheduleBarHeight','cellScheduleBullet','scheduleRangeEachDay','scheduleJoinText','scheduleTracking','referencePt']],
  ['월별 일정 목록',['listAutoFit','listFontFamily','listPt','listLineHeight','listPaddingTop','listPaddingRight','listPaddingBottom','listPaddingLeft','listPercent','listWidthPercent','listColumnColors','scheduleBullet','listHolidays']],
  ['월력 배열·간격',['Columns','columnGapMm','rowGapMm']],
  ['세로 구분선',['ColumnDividerEnabled','ColumnDividerColor','ColumnDividerMm','ColumnDividerOpacity','ColumnDividerStyle']],
  ['가로 구분선',['RowDividerEnabled','RowDividerColor','RowDividerMm','RowDividerOpacity','RowDividerStyle']],
 ];
 // Tracking is shared by both render paths. For list-only poster profiles
 // expose the same canonical input with the other list typography settings.
 function wallTrackingGroup(profile,placement){
  return ['E','F'].includes(profile)&&placement==='list'?'월별 일정 목록':'날짜 칸 일정·부가정보';
 }
 function mountWall(inspector,content,design){
  const scope=design.querySelector('#wallMonthScope'),common=design.querySelector('#wallCommonFields');
  if(!scope||!common)return false;
  const source=common.closest('.section'),month=design.querySelector('#wallMonthFields');
  if(!source||!source.contains(scope))return false;
  const local=!!(scope.value&&month),host=local?month:common,prefix=local?'wallMonth':'wall';
  const cellCommon=source.dataset.wallProfile==='G';
  const original=design.querySelector('#'+prefix+'Apply');
  if(!original)return false;
  const refreshers=[],covered=new Set(),areas=[];
  const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el;};
  const field=(id,container)=>{
   const from=design.querySelector('#'+id);
   const copy=cloneField(from,design,refreshers,{mirror:true});
   if(copy){
    covered.add(from);copy.classList.add('wall-property-field');container.append(copy);
    if(id!== 'wallMonthScope'){
     const a=[...from.closest('label').childNodes].find(n=>n.nodeType===3),b=[...copy.childNodes].find(n=>n.nodeType===3);
     if(a&&b)refreshers.push(()=>{if(a.textContent!==b.textContent)b.textContent=a.textContent;});
    }
   }
   return copy;
  };
  const note=(id,container)=>{
   const from=design.querySelector('#'+id);
   if(!from)return;
   const copy=make('p','hint wall-property-note');copy.setAttribute('role','status');container.append(copy);
   refreshers.push(()=>{if(copy.textContent!==from.textContent)copy.textContent=from.textContent;copy.hidden=!from.textContent||!available(from,design);});
  };
  const action=(id,container)=>{
   const from=design.querySelector('#'+id);
   if(!from)return;
   const copy=make('button',from.className,from.textContent);
   copy.type='button';container.append(copy);
   refreshers.push(()=>{copy.disabled=from.disabled;copy.hidden=!available(from,design);});
   copy.onclick=()=>from.click();return copy;
  };
  const setup=(panel)=>{
   const area=make('div','wall-property-area'),top=make('section','wall-property-scope');
   const label=field('wallMonthScope',top);
   if(label){
    const select=label.querySelector('select');
    if(select?.options[0])select.options[0].textContent='전체 월 공통 설정';
    const caption=[...label.childNodes].find(n=>n.nodeType===3);if(caption)caption.textContent='설정 범위';
   }
   if(local){
    const shortcut=make('button','action secondary','전체 월 공통 설정 열기');
    shortcut.type='button';shortcut.onclick=()=>forwardValue(scope,{value:''});
    top.append(shortcut);
    if(cellCommon)top.append(make('p','hint','일정 표시 방식, 자동 맞춤, 불릿, 자간 및 부가정보 배치는 전체 월 공통 설정에서 변경합니다.'));
   }
   const geometry=source.querySelector(':scope > p.hint');
   if(geometry)top.append(make('p','hint',geometry.textContent));
   area.append(top);panel.append(area);areas.push(area);return area;
  };
  const c=setup(content),d=setup(design),designBodies=new Map();
  let tracking;
  const addGroup=(area,title,keys,details=false,cards=false)=>{
   const group=make(details?'details':'section','wall-property-group'),body=make('div','wall-property-body');
   group.append(make(details?'summary':'h4','wall-property-heading',title),body);
   for(const key of keys){
    const copy=field(prefix+key,body);
    if(area===d&&key==='scheduleTracking')tracking=copy;
   }
   if(cards){
    const copy=mirrorCards(host.querySelector('.schedule-style-options'),design,refreshers);
    if(copy)body.append(copy);
   }
   if(title==='날짜 칸 일정·부가정보')note(prefix+'SizeHint',body);
   if(!body.children.length)return;
   if(details&&title===(cellCommon&&!local?'날짜 칸 일정·부가정보':'공통 글꼴'))group.open=true;
   area.append(group);
   if(area===d)designBodies.set(title,body);
   refreshers.push(()=>{group.hidden=![...body.children].some(el=>!el.hidden);});
  };
  for(const [title,keys,cards] of wallContentGroups)addGroup(c,title,keys,false,!!cards);
  const groups=cellCommon&&!local?[...wallDesignGroups.filter(([title])=>title==='날짜 칸 일정·부가정보'),...wallDesignGroups.filter(([title])=>title!=='날짜 칸 일정·부가정보')]:wallDesignGroups;
  for(const [title,keys] of groups)addGroup(d,title,keys,true);
  // Future fields automatically remain reachable rather than silently disappearing.
  const sharing=new Set(['wallAllPages','wallResetMonths']);
  const other=[...host.querySelectorAll('input:not([type="hidden"]),select,textarea')].filter(el=>!covered.has(el)&&!sharing.has(el.id)&&el.id!==prefix+'scheduleDisplayMode');
  if(other.length)addGroup(d,'기타 설정',other.filter(el=>el.id.startsWith(prefix)).map(el=>el.id.slice(prefix.length)),true);
  for(const area of areas){
   const footer=make('section','wall-property-footer');
   note(prefix+'SmallTypeHint',footer);
   if(!local){
    field('wallAllPages',footer);field('wallResetMonths',footer);
    note('wallOverrideNotice',footer);
   }else action('wallResetMonth',footer);
   action('wallCheck',footer);note('wallStatus',footer);
   const save=action(prefix+'Apply',footer);
   if(save){
    save.classList.add('property-apply');
    save.onclick=()=>{
     if(original.disabled)return;
     original.click();
     if(!original.isConnected)return;
     const invalid=host.querySelector('.inspector-field-error');
     if(!invalid)return;
     for(const target of areas){
      const proxy=[...target.querySelectorAll('.property-proxy')].find(el=>el._propertySource===invalid);
      if(!proxy)continue;
      inspector.querySelector('[data-tab="'+(target===c?'content':'design')+'"]')?.click();
      const detail=proxy.closest('details');if(detail)detail.open=true;
      proxy.focus();break;
     }
    };
   }
   area.append(footer);
  }
  // Fail open if a future nonstandard editor control cannot be mirrored.
  if(!other.some(el=>!covered.has(el)))source.classList.add('wall-authoring-source');
  for(const empty of content.querySelectorAll('.inspector-tab-empty'))empty.hidden=true;
  const sync=()=>{
   const target=designBodies.get(wallTrackingGroup(source.dataset.wallProfile,host.querySelector('#'+prefix+'schedulePlacement')?.value));
   if(tracking&&target&&tracking.parentElement!==target)target.append(tracking);
   for(const refresh of refreshers)refresh();
  };
  let pending=false;
  const queued=()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;if(content.isConnected)sync();});};
  source.addEventListener('input',queued);source.addEventListener('change',queued);source.addEventListener('click',queued);
  const observer=new MutationObserver(queued);
  observer.observe(source,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['disabled','hidden','aria-pressed','aria-checked','class','style']});
  content._propertyObserver=observer;sync();return true;
 }
 // Keep the shared editor wording unchanged for UE; only TE has the split tabs.
 function guideText(text){
  return text.replace('스타일 탭에서 양식과 기록 영역을 수정합니다.','콘텐츠에서 양식을 선택하고 개체 설정에서 기록 영역을 수정합니다.')
   .replace('각 월 제목과 영역은 스타일 탭에서 편집합니다.','각 월 제목과 영역의 세부 속성은 개체 설정에서 편집합니다.')
   .replace('제목 글꼴은 스타일 탭에서 수정할 수 있습니다.','제목 글꼴은 개체 설정에서 수정할 수 있습니다.')
   .replace('콘텐츠·스타일·배치 설정','콘텐츠·개체 설정·배치 설정')
   .replace('선택한 개체의 디자인 설정이 없습니다.','선택한 개체의 개체 설정이 없습니다.');
 }
 // An entire group is redundant only if every editable field moved to Content
 // and every remaining action is a mirrored save or an accordion toggle.
 // Do not use visibility/disabled state: layout-dependent properties may appear later.
 function relocatedOnly(controls,saves){
  let moved=false;
  for(const control of controls){
   if(control.closest('.property-source')){moved=true;continue;}
   if(control.matches('.inspector-fold-toggle')||saves.has(control))continue;
   return false;
  }
  return moved;
 }
 function mount(inspector,item,options={}){
  const content=inspector.querySelector('[data-panel="content"]'),design=inspector.querySelector('[data-panel="design"]');
  if(!content||!design)return;
  const tab=inspector.querySelector('[data-tab="design"]');if(tab)tab.textContent='개체 설정';
  for(const note of inspector.querySelectorAll('.hint,.inspector-tab-empty')){
   if(!note.childElementCount){const revised=guideText(note.textContent);if(revised!==note.textContent)note.textContent=revised;}
  }
  if(!item&&!options.grid&&!options.monthTitle)return;
  if(item?.academicPoster&&mountWall(inspector,content,design))return;
  const groups=options.grid?deskGroups:item?.academicPoster?[wallGroups('wall'),wallGroups('wallMonth')]:objectGroups;
  const refreshers=[],mirroredSaves=new Set();
  for(const group of groups){
   const original=design.querySelector('#'+group.save);if(!original)continue;
   const block=document.createElement('section');block.className='property-content-group';
   const title=document.createElement('h4');title.textContent=group.save==='saveStandardPlannerStyles'&&item?.type==='year-calendar'?'연력 전체 스타일':group.title;block.append(title);
   let count=0;
   for(const id of group.fields||[]){
    const field=cloneField(design.querySelector('#'+id),design,refreshers);
    if(field){block.append(field);count++;}
   }
   if(group.cards){const cards=mirrorCards(design.querySelector(group.cards),design,refreshers);if(cards){block.append(cards);count++;}}
   if(!count)continue;
   mirroredSaves.add(original);
   for(const id of group.scope||[]){const field=cloneField(design.querySelector('#'+id),design,refreshers,{mirror:true});if(field)block.append(field);}
   const hint=document.createElement('p');hint.className='hint';hint.textContent='같은 설정 묶음의 개체 설정 변경값도 함께 적용됩니다.';block.append(hint);
   const save=document.createElement('button');save.type='button';save.className='action property-apply';save.textContent=group.save==='wallMonthApply'?'선택 월 설정 적용':group.save==='wallApply'?'공통 설정 적용':'선택 형식 적용';
   save.onclick=()=>{
    if(original.disabled)return;
    original.click();
    if(!original.isConnected)return; // successful save may rerender
    const invalid=design.querySelector('.inspector-field-error');
    if(invalid){
     const proxy=[...content.querySelectorAll('.property-proxy')].find(el=>el._propertySource===invalid);
     if(proxy)proxy.focus();else inspector.querySelector('[data-tab="design"]')?.click();
    }
   };block.append(save);
   refreshers.push(()=>{save.disabled=original.disabled;save.classList.toggle('has-changes',!original.disabled);block.hidden=![...block.children].some(el=>el.matches('label,[role="group"]')&&!el.hidden);});
   content.append(block);
  }
  if(!refreshers.length)return;
  for(const section of design.querySelectorAll('.inspector-group,.text-effect-group,.section,.poster-inspector-section')){
   const controls=[...section.querySelectorAll('input:not([type=hidden]),select,textarea,button')];
   if(relocatedOnly(controls,mirroredSaves))section.classList.add('property-source');
  }
  for(const empty of content.querySelectorAll('.inspector-tab-empty'))empty.hidden=true;
  // The legacy empty-state guide is not a setting and is misleading for the grid.
  if(options.grid)for(const guide of content.querySelectorAll('.template-help-card'))guide.hidden=true;
  const sync=()=>{for(const refresh of refreshers)refresh();};
  // Existing listeners may normalize inputs, select related styles or disable controls.
  const queued=()=>queueMicrotask(()=>{if(content.isConnected)sync();});
  design.addEventListener('input',queued);design.addEventListener('change',queued);design.addEventListener('click',queued);
  const observer=new MutationObserver(queued);
  observer.observe(design,{subtree:true,attributes:true,attributeFilter:['disabled','hidden','aria-pressed','aria-checked']});
  content._propertyObserver=observer;
  sync();
 }
 root.ACDLInspectorPropertyTabs={mount,available,forwardValue,guideText,relocatedOnly,deskGroups,objectGroups,wallGroups,wallContentGroups,wallDesignGroups,wallTrackingGroup};
 if(typeof renderInspector!=='function')return;
 const previous=renderInspector;
 let observer;
 renderInspector=function(){
  observer?.disconnect();
  const result=previous.apply(this,arguments);
  if(appMode!=='designer')return result;
  const inspector=document.getElementById('inspector');
  if(inspector){
   mount(inspector,sourceElement(),{grid:calendarEditing&&!monthTitleEditing,monthTitle:monthTitleEditing});
   observer=inspector.querySelector('[data-panel="content"]')?._propertyObserver;
  }
  return result;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
