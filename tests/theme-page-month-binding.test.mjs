import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/project-document.js';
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
