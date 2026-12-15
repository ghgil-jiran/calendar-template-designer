import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source = path => readFileSync(new URL('../apps/designer-studio/'+path,import.meta.url),'utf8');
function fixture(){
 const pages=Array.from({length:12},(_,i)=>({id:'surface.'+(i+3)+'.back',number:i*2+4,role:'monthly-back',masterId:'master.monthly.back',calendarYear:i<10?2027:2028,calendarMonth:(i+2)%12+1}));
 const front={id:'front',role:'monthly-front',masterId:'master.monthly.front'};
 const master=[{id:'master.photo',role:'monthly-image',type:'image-frame',image:{src:'master.jpg'}},{id:'master.memo',type:'memo',role:'weekly-planner'},{id:'master.bg',role:'graphic-package-background',type:'image'}];
 const project={settings:{year:2027,startMonth:3,weekStart:'sunday'},template:{masterElements:{'master.monthly.back':master}},book:{school:{profile:{}},pageInstances:[...pages,front],elementsByPage:Object.fromEntries([...pages.map((p,i)=>[p.id,[{id:p.id+'.old',type:'image-frame',image:{src:'month-'+i+'.jpg'},zIndex:2},{id:p.id+'.old-title',type:'text'}]]),['front',[{id:'front.title',type:'text'}]]])}};
 const listeners=new Map();
 const context=vm.createContext({structuredClone,console,document:{addEventListener(type,fn){listeners.set(type,fn)}}});context.window=context;
 // Match the actual head script order: no el(), project, or resource DOM is available.
 for(const file of ['shared-screen-composition.js','features/ai-design-runtime.js','template-designer/scheduler-layouts.js','scheduler-template-layouts.js'])vm.runInContext(source(file),context,{filename:file});
 context.project=project;
 assert.equal(typeof context.ACDLMonthBackComposition.applyConfigured,'function');
 assert.equal(typeof listeners.get('change'),'function');
 context.headChangeListener=listeners.get('change');
 return {project,pages,front,context,api:context.ACDLSchedulerTemplateLayouts,shared:context.ACDLSharedScreenComposition,makeElement:context.aiMonthBackElement};
}
function visible(shared,project,page){return shared.visibleElements(page,project.template.masterElements[page.masterId]||[],project.book.elementsByPage[page.id]||[]);}
test('all basic layouts replace the selected page, retain its photo, and leave other pages unchanged',()=>{
 for(const id of ['photo','photo-mini','photo-memo','collage','strip','planner']){
  const {project,pages,api,shared,makeElement}=fixture(),before=JSON.stringify(project.book.elementsByPage[pages[1].id]);
  const result=api.applyBatch(project,[pages[0]],{basicId:id,makeElement});
  assert.equal(result.length,1);
  assert.equal(pages[0].aiMonthBackComposition.layoutId,'editor-basic-'+id);
  const objects=visible(shared,project,pages[0]);
  assert.equal(objects.length,1+api.basicPresets[id].boxes.length);
  assert.ok(objects.some(o=>o.id==='master.bg'));
  assert.ok(!objects.some(o=>o.id==='master.memo'||o.id.endsWith('.old-title')));
  if(id!=='planner')assert.equal(objects.find(o=>o.type==='image-frame').image.src,'month-0.jpg');
  assert.equal(JSON.stringify(project.book.elementsByPage[pages[1].id]),before);
 }
});
test('every scheduler and basic layout switches all months without inherited or previous objects',()=>{
 const {project,pages,front,api,shared,makeElement,context}=fixture();
 for(const layout of context.SchedulerLayouts.choices('month-back')){
  api.applyBatch(project,pages,{layoutId:layout.id});
  for(const page of pages){
   const objects=visible(shared,project,page);
   assert.equal(page.schedulerLayout.id,layout.id);
   assert.equal(objects.filter(o=>o._scope==='master').length,1);
   assert.ok(objects.slice(1).every(o=>o.id.startsWith('scheduler.')));
  }
  const saved=JSON.parse(JSON.stringify(project));
  for(const page of saved.book.pageInstances.filter(p=>p.role==='monthly-back'))assert.equal(visible(shared,saved,page).filter(o=>o._scope==='master').length,1);
 }
 api.applyBatch(project,pages,{basicId:'photo-mini',makeElement});
 for(const page of pages){assert.equal(page.schedulerLayout,undefined);assert.equal(visible(shared,project,page).length,5);}
 assert.equal(project.book.elementsByPage[front.id][0].id,'front.title');
});
test('new daily planner stays on its original month and has exactly one independent copy per month',()=>{
 const {project,pages,api,shared}=fixture();
 api.applyBatch(project,[pages[0]],{layoutId:'sched_monthly_09'});
 const item={id:'new-daily',type:'memo',memoLayout:'daily-plan',role:'daily-planner',style:{fontSize:12}};
 project.book.elementsByPage[pages[0].id].push(item);
 assert.equal(shared.addMonthlyPageCopies(project,pages[0],item),12);
 assert.equal(shared.addMonthlyPageCopies(project,pages[0],item),12);
 assert.equal(shared.monthlyKeyMatches(project,pages[0],item).length,12);
 const saved=JSON.parse(JSON.stringify(project));
 for(const page of saved.book.pageInstances.filter(p=>p.role==='monthly-back'))assert.equal(visible(shared,saved,page).filter(o=>o.monthlyObjectKey===item.monthlyObjectKey).length,1);
 const current=project.book.elementsByPage[pages[0].id].find(o=>o.id===item.id);
 assert.equal(current,item);
 api.applyBatch(project,pages,{layoutId:'sched_monthly_09'});
 assert.ok(pages.every(page=>!visible(shared,project,page).some(o=>o.monthlyObjectKey===item.monthlyObjectKey)));
 const selected=project.book.elementsByPage[pages[0].id].find(o=>o.type==='memo');
 assert.equal(shared.monthlyKeyMatches(project,pages[0],selected).length,12);
});
test('plan failure leaves all target pages unchanged',()=>{
 const {project,pages,api,makeElement}=fixture(),before=JSON.stringify(project);
 let count=0;assert.throws(()=>api.applyBatch(project,pages,{basicId:'photo',makeElement:(...args)=>{if(++count===3)throw new Error('factory error');return makeElement(...args);}}));
 assert.equal(JSON.stringify(project),before);
});

test('editor composition controls call the actual apply handler for basic and scheduler scope',()=>{
 const {project,pages,context,shared}=fixture(),editor=source('features/object-editing.js');
 const nodes=Object.fromEntries(['monthBackBasicSelect','schedulerChoiceGroup','applySchedulerLayoutBtn','applySchedulerScope','applySchedulerLayoutSelect'].map(id=>[id,{value:'',addEventListener(type,fn){this[type]=fn;}}]));
 nodes.monthBackBasicSelect.value='photo';
 nodes.applySchedulerScope.value='page';
 Object.assign(context,{el:id=>nodes[id],p:pages[0],confirm:()=>true,snapshot:()=>{},markDirty:()=>{},render:()=>{},resetInspectorEditState:()=>{},showEditorToast:message=>{context.message=message},selectedElementId:null,selectedElementScope:null});
 const start=editor.indexOf(' el("monthBackBasicSelect")?.addEventListener'),end=editor.indexOf(' el("applyRegisteredMonthlyPhoto")?.addEventListener',start);
 vm.runInContext(editor.slice(start,end),context,{filename:'inspector-composition-handlers'});
 nodes.monthBackBasicSelect.change();
 assert.equal(nodes.schedulerChoiceGroup.hidden,true);
 nodes.applySchedulerLayoutBtn.click();
 assert.equal(pages[0].aiMonthBackComposition.layoutId,'editor-basic-photo');
 assert.equal(visible(shared,project,pages[0]).length,2);
 nodes.monthBackBasicSelect.value='scheduler';nodes.applySchedulerLayoutSelect.value='sched_monthly_09';nodes.applySchedulerScope.value='all';
 nodes.monthBackBasicSelect.change();nodes.applySchedulerLayoutBtn.click();
 assert.ok(pages.every(p=>p.schedulerLayout.id==='sched_monthly_09'));
 assert.match(context.message,/12면/);
});

test('editor all-month add first aligns differing page compositions on confirmation, keeping the source',()=>{
 const {project,pages,api,shared,context}=fixture(),editor=source('features/object-editing.js');
 api.applyBatch(project,[pages[0]],{layoutId:'sched_monthly_09'});
 const item={id:'new-daily',type:'memo',memoLayout:'daily-plan',monthlyObjectKey:'added:new-daily'};
 project.book.elementsByPage[pages[0].id].push(item);
 let confirmValue=false;
 Object.assign(context,{selectedPage:()=>pages[0],selectedElementId:item.id,pageElements:p=>project.book.elementsByPage[p.id],monthlyPagesForRole:role=>pages.filter(p=>p.role===role),canPromoteSelectedToMonthlyMaster:()=>true,confirm:()=>confirmValue,snapshot:()=>{},markDirty:()=>{},render:()=>{},showEditorToast:()=>{}});
 const start=editor.indexOf('function promoteSelectedToMonthlyMaster(){'),end=editor.indexOf('function duplicateSelected()',start);
 vm.runInContext(editor.slice(start,end),context,{filename:'editor-monthly-add'});
 context.promoteSelectedToMonthlyMaster();
 assert.equal(pages[1].schedulerLayout,undefined);
 confirmValue=true;context.promoteSelectedToMonthlyMaster();
 assert.ok(pages.every(p=>p.schedulerLayout.id==='sched_monthly_09'));
 assert.ok(pages.every(p=>visible(shared,project,p).filter(o=>o.monthlyObjectKey===item.monthlyObjectKey).length===1));
 assert.equal(project.book.elementsByPage[pages[0].id].find(o=>o.id===item.id),item);
 assert.ok(pages.every(p=>!visible(shared,project,p).some(o=>o.id.endsWith('.old-title'))));
});

test('head script initializes sample photos and binds theme start-month changes after editor initialization',()=>{
 const {project,pages,context,api,makeElement}=fixture();
 const field={id:'resourceStartMonth',value:'7'};
 context.el=id=>id==='resourceModal'?{hasAttribute:()=>true}:undefined;
 context.newTemplateSetupInProgress=true;
 context.headChangeListener({target:{id:'unrelated-field'}});
 context.headChangeListener({target:field});
 assert.equal(context.themeImportStartMonth({source:{start_month:1}},project),7);
 // Explicitly generate a new picture: avoids passing just because an existing photo is reused.
 project.template.masterElements['master.monthly.back']=[];project.book.elementsByPage[pages[0].id]=[];
 api.applyBatch(project,[pages[0]],{basicId:'photo',makeElement});
 assert.match(project.book.elementsByPage[pages[0].id][0].image.src,/^assets\/sample-three\//);
});
