import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/project-document.js';
import '../apps/designer-studio/shared-page-object-model.js';
import '../apps/designer-studio/shared-screen-schedule.js';
import '../apps/designer-studio/inspector-graphic.js';
import '../apps/designer-studio/calendar-domain-bridge.js';
import '../apps/designer-studio/scheduler-template-layouts.js';
import '../apps/designer-studio/page-composition-runtime.js';
import '../apps/designer-studio/shared-screen-composition.js';
import '../apps/designer-studio/runtime-project-adapter.js';
const model=globalThis.ACDLProjectDocument;
const studio=new URL('../apps/designer-studio/',import.meta.url);
const html=readFileSync(new URL('template-designer.html',studio),'utf8');
const window={},context=vm.createContext({window});
for(const [,path] of html.matchAll(/<script src="(\.\/template-designer\/[^?]+)\?[^"]+"><\/script>/g))vm.runInContext(readFileSync(new URL(path,studio),'utf8'),context);
globalThis.SchedulerLayouts=window.SchedulerLayouts;
const engine=window.ACDLDesignerOrchestrator;
const gallery=window.DesignerThemePresets2027.create([],rows=>rows??[]);
const deps={sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths};
const makeDraft=design=>model.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},deps,{}, {allowMissingOriginals:true});
const measuredDesign=preset=>{
 const base=engine.withDesignSpec(preset);
 const measured=Object.fromEntries(base.design_spec.pages.filter(p=>['month-front','month-back'].includes(p.pageRole)).map(p=>[p.pageIndex,{['p'+p.pageIndex+'.month-label']:{x:4,y:3,width:24,height:8}}]));
 return engine.withDesignSpec(base,{keepImagePlan:true,measured});
};
test('every transferred monthly heading retains its appearance and becomes page relative',()=>{
 let count=0;
 for(const preset of gallery){
  const design=measuredDesign(preset),draft=makeDraft(design);
  for(const {source,target} of model.mapDeskThemePages(draft,design.design_spec)){
   if(!['monthly-front','monthly-back'].includes(target.role))continue;
   const labels=(draft.book.elementsByPage[target.id]??[]).filter(e=>['month-label','planner-month'].includes(e.role));
   if(source.arrangement==='number-month'){assert.equal(labels.length,0);continue}
   for(const label of labels){
    count++;
    assert.equal(label.binding,'calendar.currentMonth',preset.set_id);
    assert.equal(model.pageMonthText(label,target,draft.settings),label.content);
    const sourceObject=source.editorObjects.find(e=>e.slotId===label.themeOrigin?.slotId);
    if(sourceObject)assert.equal(sourceObject.valueSource,'page-month');
   }
   for(const item of draft.book.elementsByPage[target.id]??[]){
    if(item.type==='text'&&!['month-label','planner-month'].includes(item.role))assert.notEqual(item.binding,'calendar.currentMonth');
   }
  }
 }
 assert.ok(count>=300);
});
test('Korean compound headings retain the imported frame and follow the page month',()=>{
 const preset=gallery.find(p=>p.set_id==='theme-bundle-korea-small-cities');
 const design=JSON.parse(JSON.stringify(measuredDesign(preset)));
 for(const page of design.design_spec.pages.filter(p=>p.month===4)){
  const label=page.editorObjects.find(o=>o.role==='month-label');
  label.text='04 4월';
 }
 const draft=makeDraft(design);
 for(const {source,target} of model.mapDeskThemePages(draft,design.design_spec).filter(x=>x.source.month===4)){
  const label=draft.book.elementsByPage[target.id].find(e=>e.role==='month-label');
  assert.equal(label.format,'month-2-ko');
  assert.equal(label.binding,'calendar.currentMonth');
  assert.equal(model.pageMonthText(label,{calendarMonth:1,calendarYear:2028}),'01 1월');
  assert.deepEqual([label.x,label.y,label.width,label.height],[4,3,24,8]);
  const restored=JSON.parse(JSON.stringify(label));
  assert.equal(globalThis.ACDLRuntimeProjectAdapter.legacyObject(restored,260,180,0,draft,{calendarMonth:1,calendarYear:2028}).value,'01 1월');
 }
});
test('month formats, legacy bindings, missing data and explicitly fixed text',()=>{
 const formats={'month-ko':'1월','month-2':'01','month-number':'1','month-en-short':'JAN','month-en-long':'JANUARY','month-2-ko':'01 1월','month-ko-record':'1월 기록표','year-month-ko':'2028년 1월'};
 for(const [format,expected] of Object.entries(formats)){
  const element={binding:'calendar.currentMonth',format,content:'fallback'};
  assert.equal(model.pageMonthText(element,{calendarMonth:1,calendarYear:2028}),expected);
  assert.equal(model.pageMonthText(element,{}),'fallback');
  assert.equal(model.pageMonthText({...element,bindingEnabled:false},{calendarMonth:1,calendarYear:2028}),'fallback');
 }
 assert.equal(model.pageMonthText({binding:'calendar.month',format:'month-2'},{calendarMonth:4}),'04');
 assert.equal(model.inferPageMonthFormat('다시 걷고 싶은 4월',4,2027),null);
 assert.equal(model.pageMonthText({binding:'calendar.currentMonth'},{calendarMonth:4}),'4');
});

test('imported monthly titles are common peers within each side, including previously imported drafts',()=>{
 const design=measuredDesign(gallery.find(p=>p.set_id==='theme-bundle-korea-small-cities'));
 const draft=makeDraft(design),composition=globalThis.ACDLSharedScreenComposition;
 const fronts=draft.book.pageInstances.filter(p=>p.role==='monthly-front'),backs=draft.book.pageInstances.filter(p=>p.role==='monthly-back');
 const label=p=>draft.book.elementsByPage[p.id].find(item=>item.role==='month-label');
 const frontContents=fronts.map(p=>label(p).content),backFormats=backs.map(p=>label(p).format);
 // Existing imported drafts lack a persisted common key; derive the same stable source slot.
 for(const p of [...fronts,...backs])delete label(p).monthlyObjectKey;
 assert.equal(composition.monthlyKeyMatches(draft,fronts[1],label(fronts[1])).length,12);
 assert.equal(composition.applyMonthTextFormat(draft,fronts[1],label(fronts[1]),'month-number-en'),12);
 assert.deepEqual(fronts.map(p=>label(p).content),frontContents);
 assert.deepEqual(backs.map(p=>label(p).format),backFormats);
 assert.equal(model.pageMonthText(label(fronts[0]),fronts[0]),'1 JAN');
 assert.equal(model.pageMonthText(label(fronts[2]),fronts[2]),'3 MAR');
 assert.equal(composition.applyMonthTextFormat(draft,backs[1],label(backs[1]),'month-2-ko'),12);
 assert.equal(model.pageMonthText(label(backs[1]),backs[1]),'02 2월');
 const saved=JSON.parse(JSON.stringify(draft));
 assert.equal(composition.monthlyKeyMatches(saved,fronts[1],saved.book.elementsByPage[fronts[1].id].find(e=>e.role==='month-label')).length,12);
 // An ambiguous duplicate is not used as a common source.
 draft.book.elementsByPage[fronts[1].id].push({...label(fronts[1]),id:'duplicate'});
 assert.equal(composition.applyMonthTextFormat(draft,fronts[1],label(fronts[1]),'month-ko'),0);
});
test('memo heading typography is editable and shared without replacing monthly titles or geometry',()=>{
 const draft=makeDraft(measuredDesign(gallery.find(p=>p.set_id==='theme-bundle-korea-small-cities'))),composition=globalThis.ACDLSharedScreenComposition;
 const fronts=draft.book.pageInstances.filter(p=>p.role==='monthly-front');
 const memo=p=>draft.book.elementsByPage[p.id].find(e=>e.role==='memo');
 const headings=fronts.map(p=>composition.linkedMemoHeading(draft,p,memo(p)));
 assert.ok(headings.every(Boolean));
 const originals=headings.map(e=>({text:e.content,frame:[e.x,e.y,e.width,e.height]}));
 const style={fontFamily:'Georgia',fontSize:23,fontWeight:700,color:'#123456',textAlign:'center'};
 assert.equal(composition.applyMemoHeadingStyle(draft,fronts[2],memo(fronts[2]),style),true);
 const matches=composition.monthlyKeyMatches(draft,fronts[2],memo(fronts[2]));
 assert.equal(matches.length,12);
 assert.equal(composition.propagateMemoHeadingStyle(draft,fronts[2],memo(fronts[2]),matches),11);
 assert.deepEqual(headings.map(e=>({text:e.content,frame:[e.x,e.y,e.width,e.height]})),originals);
 for(const heading of headings)for(const [key,value] of Object.entries(style))assert.equal(heading.style[key],value);
});

test('TC measured memo colors become editable standard paint and survive serialization',()=>{
 const preset=gallery.find(p=>p.set_id==='theme-bundle-korea-small-cities'),initial=engine.withDesignSpec(preset);
 const page=initial.design_spec.pages.find(p=>p.pageRole==='month-front'),note=page.editorObjects.find(o=>o.type==='memo');
 const themeMemo={background:'rgb(234, 239, 239)',rule:'rgba(35, 33, 30, 0.2)',ruleWidth:1,ruleStyle:'dashed',positions:[51,65,79,93]};
 const design=engine.withDesignSpec(initial,{keepImagePlan:true,measured:{[page.pageIndex]:{[note.slotId]:{x:66,y:16,width:30,height:24}}},presentations:{[page.pageIndex]:{[note.slotId]:{themeMemo,lines:4}}}});
 const draft=makeDraft(design);
 const target=model.mapDeskThemePages(draft,design.design_spec).find(x=>x.source.pageIndex===page.pageIndex).target;
 const memo=draft.book.elementsByPage[target.id].find(e=>e.themeOrigin?.slotId===note.slotId);
 assert.equal(memo.lineCount,4);assert.equal(memo.style.lineColor,'#23211e');assert.equal(memo.style.lineOpacity,20);assert.equal(memo.style.lineStyle,'dashed');assert.equal(memo.style.backgroundColor,'#eaefef');
 const reopened=JSON.parse(JSON.stringify(memo)),paint=globalThis.ACDLPageObjectModel;
 assert.match(paint.renderPlanLines(reopened),/1px dashed rgba\(35,33,30,0.2\)/);
 reopened.style={...reopened.style,lineColor:'#334455',lineOpacity:100,lineWidth:2,lineStyle:'dotted',background:false};
 assert.match(paint.renderPlanLines(reopened),/2px dotted #334455/);
 assert.match(paint.renderPlanLines(reopened),/background:transparent/);
 assert.equal((paint.renderPlanLines({...reopened,lineCount:0}).match(/data-print-rule/g)||[]).length,0);
});
test('page background edits win while unedited TC gradient is preserved',()=>{
 const paint=globalThis.ACDLPageObjectModel;
 const page={overrides:{themeBackgroundCss:'linear-gradient(90deg, #112233, #abcdef)',pageBackgroundColor:'#112233'}};
 assert.equal(paint.resolvePageBackground(page),page.overrides.themeBackgroundCss);
 page.overrides.pageBackgroundColor='#ffcc33';page.overrides.pageBackgroundEdited=true;
 assert.equal(paint.resolvePageBackground(JSON.parse(JSON.stringify(page))),'#ffcc33');
 assert.equal(paint.resolvePageBackground({overrides:{themeBackgroundCss:'url(evil)'}},'#abcdef'),'#abcdef');
});
test('annual lined scheduler uses independent recording and card border colors',()=>{
 const element={scheduleLayoutType:'schedule-lined-grid',style:{lineColor:'#333333',recordLineColor:'#224466',recordLineWidth:2,recordLineStyle:'dashed',monthBorderWidth:1}};
 const html=globalThis.ACDLSharedSchedule.renderYearScheduleMarkup({groups:[{year:2027,month:1,items:[]}]},element,2027);
 assert.match(html,/border-bottom:2px dashed #224466/);
 assert.match(html,/border:1px solid #333333/);
});
test('imported rectangle fill updates independently of page color',()=>{
 const item={type:'shape',role:'background-decoration',shapeType:'rect',style:{fill:'#aabbcc',stroke:'#333333',strokeWidth:0}};
 const page={overrides:{pageBackgroundColor:'#eeeeee'}};
 globalThis.ACDLInspectorGraphic.apply(item,'style',{fill:'#445566',stroke:'#333333',strokeWidth:0});
 assert.equal(JSON.parse(JSON.stringify(item)).style.fill,'#445566');
 assert.equal(page.overrides.pageBackgroundColor,'#eeeeee');
});

test('weekly and annual scheduler import retain native labels, editable checklist and period bindings',async()=>{
 await import('../apps/designer-studio/shared-screen-memo.js');
 const values={title:'Work scheduler QA',description:'기업용 일정',insideFront:'annual',insideBack:'scheduler',front:'1',back:'scheduler',annualBackScheduler:'sched_annual_01',monthlyScheduler:'sched_monthly_10'};
 const design=engine.withDesignSpec(engine.generateDraft(engine.createContext(values),'scheduler-native-review-test',[],()=>[]));
 const draft=JSON.parse(JSON.stringify(makeDraft(design)));
 const audit=model.describeThemeImportMatches(draft,design.design_spec);
 const renderer=globalThis.ACDLSharedMemo,adapter=globalThis.ACDLRuntimeProjectAdapter;
 for(const {source,target} of model.mapDeskThemePages(draft,design.design_spec)){
  if(!['sched_monthly_10','sched_annual_01'].includes(source.composition?.schedulerLayout))continue;
  const items=draft.book.elementsByPage[target.id],heading=items.find(e=>e.type==='text'&&e.role==='scheduler-layout');
  const planner=items.find(e=>e.type==='memo'&&['monthly-scheduler','yearly-grid'].includes(e.memoLayout));
  assert.ok(heading&&planner);
  const rules=Object.values(audit.find(p=>p.pageIndex===source.pageIndex).rules);
  assert.ok(rules.some(r=>r.status==='standard'));
  assert.ok(rules.every(r=>['standard','matched'].includes(r.status)));
  if(planner.memoLayout==='monthly-scheduler'){
   assert.equal(heading.binding,'calendar.currentMonth');
   assert.equal(heading.format,'year-month-ko-title');
   const html=renderer.renderMonthlyScheduler(planner,target,{weekStart:draft.settings.weekStart});
   const count=Math.ceil((new Date(Date.UTC(target.calendarYear,target.calendarMonth-1,1)).getUTCDay()+new Date(Date.UTC(target.calendarYear,target.calendarMonth,0)).getUTCDate())/7);
   assert.equal(planner.style.schedulerTodoLines,count===6?2:3);
   assert.equal((html.match(/data-planner-todo-check/g)||[]).length,count*planner.style.schedulerTodoLines);
   assert.match(html,/1주 · 1~/);
   assert.ok(planner.style.lineWidth>=1);
   assert.equal(planner.style.schedulerWeekLabelInline,true);
   assert.equal((html.match(/주간 일정<\/text>/g)||[]).length,count);
   assert.match(html,/할 일<\/text>/);
   assert.ok(adapter.legacyObject(heading,260,180,0,draft,{calendarYear:2028,calendarMonth:2}).value.startsWith('2028년 2월 · '));
   assert.equal((renderer.renderMonthlyScheduler({...planner,style:{...planner.style,schedulerTodoChecks:false}},target).match(/data-planner-todo-check/g)||[]).length,0);
  }else{
   assert.equal(heading.binding,'calendar.year');
   assert.equal(heading.format,'year-scheduler-title');
   assert.equal(planner.yearlyColumns,4);assert.equal(planner.linesPerMonth,5);
   const html=renderer.renderStructuredYearlyPlan(planner,{year:2027,startMonth:1});
   for(let month=1;month<=12;month++)assert.ok(html.includes('>'+month+'월</text>'));
   assert.equal((html.match(/<rect /g)||[]).length,12);
   const updated={...draft,settings:{...draft.settings,year:2028}};
   assert.equal(adapter.legacyObject(heading,260,180,0,updated,target).value,'2028 · 12개월 박스 메모형');
   assert.equal(adapter.formatYearText(heading,target,updated),'2028 · 12개월 박스 메모형');
   assert.equal(model.schedulerYearText({...heading,bindingEnabled:false},updated.settings),heading.content);
   assert.equal(model.schedulerYearText({...heading,content:'2027'},updated.settings),'2028 · 12개월 박스 메모형');
   assert.ok(planner.style.plannerGap>0);
   assert.ok(planner.style.plannerBorderWidth>=1);
  }
 }
});

 test('TE resolves connected annual headings and retains source text when refreshing bound assets',()=>{
 const source=readFileSync(new URL('features/object-editing.js',studio),'utf8');
 const body=source.slice(source.indexOf('function resolveTextContent('),source.indexOf('function applyCoverTitleSize('));
 const core=readFileSync(new URL('features/studio-runtime-core.js',studio),'utf8');
 const apply=core.slice(core.indexOf('  function applyAllBoundAssets('),core.indexOf('  window.applyAllBoundAssets='));
 const heading={type:'text',binding:'calendar.year',format:'year-scheduler-title',content:'2027 · 임의 계획 제목'};
 const project={settings:{year:2029},book:{school:{},elementsByPage:{p:[heading]}},template:{masterElements:{}}};
 const scope={window:{ACDLProjectDocument:model},project,selectedPage:()=>({}),roleImage:()=>null};
 vm.runInNewContext(body+'\n'+apply+'\nthis.resolve=resolveTextContent;this.refresh=applyAllBoundAssets;',scope);
 assert.equal(scope.resolve(heading),'2029 · 임의 계획 제목');
 scope.refresh(project);
 assert.equal(heading.content,'2027 · 임의 계획 제목');
 assert.equal(scope.resolve(heading),'2029 · 임의 계획 제목');
 });

test('TC page artwork is resolved on open, while solid page paint survives save and runtime conversion',async()=>{
 await import('../apps/designer-studio/project-asset-resolver.js');
 const resolver=globalThis.ACDLProjectAssetResolver,shared=globalThis.ACDLSharedScreenComposition;
 const design=JSON.parse(JSON.stringify(measuredDesign(gallery[0])));
 const source=design.design_spec.pages[0],slotId='p1.background.regression';
 source.style.background={pattern:'solid',color:'#e4d8c7'};
 source.editorObjects.push({slotId,role:'cover-background',type:'image',bounds:{x:0,y:0,width:100,height:100},assetRefs:[{assetId:'catalog-background',usage:'cover-background'}]});
 const url='data:image/png;base64,iVBORw0KGgo=';
 const draft=model.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},deps,{[slotId]:{src:url,status:'preview',fit:'cover'}},{allowMissingOriginals:true});
 const cover=draft.book.pageInstances.find(page=>page.role==='cover-front');
 const items=draft.book.elementsByPage[cover.id],background=items.find(item=>item.themeOrigin?.slotId===slotId);
 assert.equal(background.type,'image');assert.equal(background.role,'graphic-library-background');
 assert.equal(resolver.elementSource(draft,background),url);
 assert.equal(background.themeAssetStatus,'preview');
 const adapt=globalThis.ACDLRuntimeProjectAdapter.create({datasetDomain:{resolvePageBinding:binding=>binding}}).adapt;
 const render=(project,page)=>adapt(project,[page],{calendar:{events:[]},monthlyQuotes:{}}).template.pages[0];
 const initial=render(draft,cover);assert.equal(initial.background.fill,'#e4d8c7');
 assert.equal(initial.objects.find(item=>item.id===background.id).value.src,url);
 // Existing image-frame data and its user-editable crop stay untouched.
 const photo={id:'photo.test',type:'image-frame',role:'photo',image:{src:'/photo.png',scale:1.4},x:10,y:10,width:30,height:30};
 items.push(photo);
 assert.equal(shared.isImportedPageBackground(photo),false);
 assert.equal(shared.savePageBackgroundColor(cover,'#cc8855',items),true);
 const restored=JSON.parse(JSON.stringify(draft)),page=restored.book.pageInstances.find(p=>p.id===cover.id),saved=restored.book.elementsByPage[page.id];
 assert.equal(globalThis.ACDLPageObjectModel.resolvePageBackground(page),'#cc8855');
 assert.equal(saved.find(item=>item.id===background.id).image.src,url);
 assert.equal(shared.visibleElements(page,[],saved).some(item=>item.id===background.id),false);
 assert.ok(shared.visibleElements(page,[],saved).some(item=>item.id===photo.id));
 const edited=render(restored,page);assert.equal(edited.background.fill,'#cc8855');
 assert.equal(edited.objects.some(item=>item.id===background.id),false);
 assert.equal(edited.objects.find(item=>item.id===photo.id).value.scale,1.4);
 page.overrides.pageBackgroundArtworkHidden=false;
 assert.equal(render(restored,page).objects.find(item=>item.id===background.id).value.src,url);
 delete saved.find(item=>item.id===background.id).image.src;
 assert.equal(render(restored,page).objects.some(item=>item.id===background.id),false);
 assert.equal(render(restored,page).background.fill,'#cc8855');
 const noOriginal=makeDraft(design);
 assert.equal(noOriginal.book.elementsByPage[cover.id].some(item=>item.themeOrigin?.slotId===slotId),false);
 assert.ok(noOriginal.template.themeSource.assetWarnings.some(w=>w.slotId===slotId));
});

test('paper background panel updates on every page role without changing independently editable ornament or scheduler paint',()=>{
 const shared=globalThis.ACDLSharedScreenComposition,paint=globalThis.ACDLPageObjectModel;
 const panel={id:'panel',type:'shape',role:'background-decoration',shapeType:'rect',x:2,y:2,width:96,height:95,style:{fill:'#f8f5f1',stroke:'#897966',strokeWidth:2}};
 const decorative={...panel,id:'ornament',x:10,y:10,width:20,height:20};
 const planner={...panel,id:'planner',role:'scheduler-frame'};
 const transparent={...panel,id:'transparent',style:{fill:'transparent'}};
 const rotated={...panel,id:'rotated',rotation:45};
 const offPage={...panel,id:'offset',x:25};
 for(const role of ['cover-front','cover-back','monthly-front','monthly-back','back-cover-front','back-cover-back','front-insert']){
  const page={role,overrides:{themeBackgroundCss:'rgb(203, 209, 217)',pageBackgroundColor:'#b4beca'}};
  assert.equal(paint.solidPageBackgroundColor(paint.resolvePageBackground(page)),'#cbd1d9');
  const objects=structuredClone([panel,decorative,planner,transparent,rotated,offPage]);
  assert.ok(shared.savePageBackgroundColor(page,'#e9c4ab',objects));
  assert.equal(objects[0].style.fill,'#e9c4ab');
  assert.equal(objects[0].style.stroke,panel.style.stroke);
  assert.deepEqual(objects.slice(1),[decorative,planner,transparent,rotated,offPage]);
  const restored=JSON.parse(JSON.stringify({page,objects}));
  assert.equal(paint.resolvePageBackground(restored.page),'#e9c4ab');
  assert.equal(shared.visibleElements(restored.page,[],restored.objects)[0].style.fill,'#e9c4ab');
  const master={...panel,id:'master'};
  assert.equal(shared.visibleElements(restored.page,[master],[])[0].style.fill,'#e9c4ab');
  assert.equal(master.style.fill,'#f8f5f1');
 }
});

test('normal and scheduler year formats share the real TE entry point and no workspace override',()=>{
 const src=readFileSync(new URL('features/object-editing.js',studio),'utf8');
 const body=src.slice(src.indexOf('function resolveTextContent('),src.indexOf('function applyCoverTitleSize('));
 const wrapper=readFileSync(new URL('features/template-settings-workspace-runtime.js',studio),'utf8');
 assert.doesNotMatch(wrapper,/window\.resolveTextContent\s*=/);
 const adapter=globalThis.ACDLRuntimeProjectAdapter;
 const project={settings:{year:2029},book:{school:{}},template:{}};
 const scope={window:{ACDLProjectDocument:model,ACDLPageObjectModel:globalThis.ACDLPageObjectModel,ACDLRuntimeProjectAdapter:adapter},project,selectedPage:()=>({})};
 vm.runInNewContext(body+'\nthis.resolve=resolveTextContent;',scope);
 for(const [format,expected] of [['year-scheduler-title','2029 · 임의 계획 제목'],['academic-year','2029학년도'],['year-range','2029–2030'],['year-ko','2029년'],['year-plain','2029']]){
  const heading={type:'text',binding:'calendar.year',format,content:'2027 · 임의 계획 제목'};
  assert.equal(scope.resolve(heading),expected);
  assert.equal(adapter.formatYearText(heading,{},project),expected);
  assert.equal(scope.resolve({...heading,bindingEnabled:false}),heading.content);
 }
});
