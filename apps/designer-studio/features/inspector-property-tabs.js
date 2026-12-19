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
  if(source.isConnected)source.dispatchEvent(new Event('change',{bubbles:true}));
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
 function mount(inspector,item,options={}){
  const content=inspector.querySelector('[data-panel="content"]'),design=inspector.querySelector('[data-panel="design"]');
  if(!content||!design)return;
  const tab=inspector.querySelector('[data-tab="design"]');if(tab)tab.textContent='개체 설정';
  for(const empty of design.querySelectorAll('.inspector-tab-empty'))empty.textContent=empty.textContent.replace(/디자인 설정|스타일 설정/g,'개체 설정');
  if(!item&&!options.grid&&!options.monthTitle)return;
  const groups=options.grid?deskGroups:item?.academicPoster?[wallGroups('wall'),wallGroups('wallMonth')]:objectGroups;
  const refreshers=[];
  for(const group of groups){
   const original=design.querySelector('#'+group.save);if(!original)continue;
   const block=document.createElement('section');block.className='property-content-group';
   const title=document.createElement('h4');title.textContent=group.title;block.append(title);
   let count=0;
   for(const id of group.fields||[]){
    const field=cloneField(design.querySelector('#'+id),design,refreshers);
    if(field){block.append(field);count++;}
   }
   if(group.cards){const cards=mirrorCards(design.querySelector(group.cards),design,refreshers);if(cards){block.append(cards);count++;}}
   if(!count)continue;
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
 root.ACDLInspectorPropertyTabs={mount,available,forwardValue,deskGroups,objectGroups,wallGroups};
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
