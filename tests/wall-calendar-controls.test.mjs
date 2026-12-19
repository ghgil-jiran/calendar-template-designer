import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/wall-calendar-policy.js';
import '../apps/designer-studio/shared-screen-font-catalog.js';
import '../apps/designer-studio/project-document.js';
import '../apps/designer-studio/calendar-type-domain.js';
import '../apps/designer-studio/poster-one-page-sample.js';
import '../apps/designer-studio/poster-two-page-sample.js';
import '../apps/designer-studio/wall-sample-b.js';
import '../apps/designer-studio/shared-screen-calendar-annotations.js';
import '../apps/designer-studio/shared-screen-mini-calendar.js';
const wall=ACDLWallCalendar,mini=ACDLSharedMiniCalendar,grid=(p,i)=>p.book.elementsByPage[p.book.pageInstances[i].id].find(e=>e.academicPoster);
function inspector(project=ACDLWallSampleB.create()){
 const nodes=new Map();let html='';
 const host={addEventListener(){},querySelector:()=>({querySelector:()=>({}),querySelectorAll:()=>[]}),querySelectorAll:()=>[]};
 function node(id,attrs=''){const listeners=new Map();return {id,disabled:false,value:attrs.match(/value="([^"]*)"/)?.[1]||'',checked:/\bchecked\b/.test(attrs),min:attrs.match(/min="([^"]*)"/)?.[1]||'',max:attrs.match(/max="([^"]*)"/)?.[1]||'',parentElement:{firstChild:{}},dataset:{},closest:()=>({}),after(){},addEventListener(name,fn){listeners.set(name,[...(listeners.get(name)||[]),fn]);},dispatchEvent(e){for(const fn of listeners.get(e.type)||[])fn(e);this['on'+e.type]?.(e);}};}
 const panel={get innerHTML(){return html},set innerHTML(value){html=value;nodes.clear();for(const m of value.matchAll(/<[a-z]+\b([^>]*\bid="([^"]+)"[^>]*)>/g))nodes.set(m[2],node(m[2],m[1]));for(const m of value.matchAll(/<select\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const opts=[...m[2].matchAll(/<option([^>]*)>([^<]*)<\/option>/g)],selected=opts.find(o=>/selected/.test(o[1]))||opts[0];nodes.get(m[1]).value=selected?.[1].match(/value="([^"]*)"/)?.[1]??selected?.[2]??'';}},querySelector:()=>({querySelector:()=>({}),querySelectorAll:()=>[]}),querySelectorAll:()=>[]};
 const ctx=vm.createContext({ACDLFontCatalog:globalThis.ACDLFontCatalog,ACDLWallCalendar:wall,ACDLSharedMiniCalendar:mini,project,renderInspector(){},startElementPointer(){},sourceElement:()=>grid(project,0),selectedPage:()=>project.book.pageInstances[0],document:{createElement:()=>({}),getElementById:id=>id==='inspector'?{querySelector:()=>panel}:['wallCommonFields','wallMonthFields'].includes(id)?host:nodes.get(id),querySelector:()=>null},inspectorDirty:false,inspectorTracked:[],registerInspectorSaveButton(){},change:fn=>{fn();ctx.renderInspector()},confirmDiscardInspectorChanges:()=>true,Event:class {constructor(type){this.type=type}},structuredClone});ctx.window=ctx;vm.runInContext(fs.readFileSync(new URL('../apps/designer-studio/wall-calendar-editor.js',import.meta.url),'utf8'),ctx);ctx.renderInspector();
 return {project,ctx,nodes,panel,apply:()=>nodes.get('wallApply').onclick(),change(key,value){const n=nodes.get('wall'+key);if(typeof value==='boolean')n.checked=value;else n.value=String(value);n.dispatchEvent({type:'change'});}};
}
test('cell-mode typography is immediately visible and only the relevant controls are enabled',()=>{const ui=inspector();assert.match(ui.panel.innerHTML,/data-wall-section="cell-info" open/);for(const key of ['eventPt','referencePt'])assert.equal(ui.nodes.get('wall'+key).disabled,false);assert.equal(ui.nodes.get('walllistPt').disabled,true);assert.match(ui.panel.innerHTML,/wall-check-copy/);assert.equal(ui.nodes.get('walleventPt').min,'3');assert.equal(ui.nodes.get('walleventPt').max,'24');ui.change('StylePreset','minimal');assert.equal(ui.nodes.get('walleventPt').disabled,true);assert.equal(ui.nodes.get('wallreferencePt').disabled,true);assert.equal(ui.nodes.get('walllistPt').disabled,false);ui.apply();assert.equal(grid(ui.project,0).wallCalendarSettings.eventPt,9);ui.change('schedulePlacement','both');assert.equal(ui.nodes.get('walleventPt').disabled,false);assert.equal(ui.nodes.get('walllistPt').disabled,false);});
test('actual inspector applies font sizes and month arrangement to both sheets without changing their identities',()=>{const ui=inspector(),p=ui.project,before=structuredClone(p.book.pageInstances);ui.change('eventPt',14.2);ui.change('referencePt',11.3);assert.equal(ui.nodes.get('walllistPt').disabled,true);ui.change('Columns',3);ui.change('AllPages',true);ui.apply();const reopened=JSON.parse(JSON.stringify(p));for(const i of [0,1]){const e=grid(reopened,i),v=wall.resolve(e,reopened);assert.equal(e.columns,3);assert.equal(v.schedulePt,14.2);assert.equal(wall.cellSchedulePt(v),14.2);assert.equal(v.referencePt,11.3);assert.equal(v.listPt,wall.resolve(grid(ACDLWallSampleB.create(),i),ACDLWallSampleB.create()).listPt);}assert.deepEqual(reopened.book.pageInstances,before);assert.deepEqual([grid(p,0).posterMonthOffset,grid(p,1).posterMonthOffset],[0,6]);});
test('horizontal and vertical gaps save independently and survive reopening',()=>{
 const p=ACDLWallSampleB.create(),item=grid(p,0),ui=inspector(p);
 const old=wall.resolve(item,p),before=wall.geometry(p,item,old);
 ui.change('rowGapMm',2.5);
 ui.apply();
 const reopened=JSON.parse(JSON.stringify(p)),saved=wall.resolve(grid(reopened,0),reopened),after=wall.geometry(reopened,grid(reopened,0),saved);
 assert.equal(saved.columnGapMm,old.columnGapMm);
 assert.equal(saved.rowGapMm,2.5);
 assert.equal(after.monthWidth,before.monthWidth);
 assert.ok(after.monthHeight>before.monthHeight);
});

test('clicking a month shows both panels and editing its title preserves common layout',()=>{
 const p=ACDLWallSampleB.create(),item=grid(p,0);
 item.wallMonthOverrides={3:{gapMm:12,eventPt:11}};
 const ui=inspector(p);
 const point=month=>({
  button:0,
  currentTarget:{dataset:{elementId:item.id,scope:null},querySelector:()=>({})},
  target:{dataset:{},closest:()=>month?{dataset:{posterMonth:month}}:null}
 });
 assert.equal(ui.nodes.has('wallMonthApply'),false);
 const firstMonth=mini.resolveAnnualCalendar(item,p.book.pageInstances[0],p.settings).months[0];
 ui.ctx.startElementPointer(point(firstMonth.year+'-'+String(firstMonth.month).padStart(2,'0')));
 ui.ctx.renderInspector();
 assert.equal(ui.nodes.has('wallApply'),true);
 assert.equal(ui.nodes.has('wallMonthApply'),true);
 assert.equal(ui.nodes.has('wallMonthcolumnGapMm'),false);
 ui.nodes.get('wallMonthtitleNumberPt').value='31';
 ui.nodes.get('wallMonthApply').onclick();
 const saved=JSON.parse(JSON.stringify(p)),reopened=grid(saved,0);
 assert.equal(wall.resolve(reopened,saved,3).titleNumberPt,31);
 assert.equal(wall.resolve(reopened,saved,3).gapMm,6);
 assert.equal(reopened.wallMonthOverrides[3].gapMm,12);
 assert.equal(reopened.wallMonthOverrides[4],undefined);
 ui.ctx.startElementPointer(point(null));
 ui.ctx.renderInspector();
 assert.equal(ui.nodes.has('wallMonthApply'),false);
});

test('applying one common field to both pages preserves their distinct styles and stored month values',()=>{
 const p=ACDLWallSampleB.create(),first=grid(p,0),second=grid(p,1);
 first.wallCalendarSettings.titleYearPt=8;
 second.wallCalendarSettings.titleYearPt=11.5;
 second.wallCalendarSettings.titlePalette=['#ef8348'];
 first.wallMonthOverrides={3:{titleNumberPt:31}};
 const ui=inspector(p),before=structuredClone(p);
 ui.apply();
 assert.deepEqual(p,before);
 ui.change('columnGapMm',4);
 ui.change('AllPages',true);
 ui.apply();
 for(const item of [first,second])assert.equal(item.wallCalendarSettings.columnGapMm,4);
 assert.equal(first.wallCalendarSettings.titleYearPt,8);
 assert.equal(second.wallCalendarSettings.titleYearPt,11.5);
 assert.deepEqual(second.wallCalendarSettings.titlePalette,['#ef8348']);
 assert.equal(first.wallMonthOverrides[3].titleNumberPt,31);
});
test('month overrides survive by default and reset only when explicitly selected, across both pages',()=>{const p=ACDLWallSampleB.create();grid(p,0).wallMonthOverrides={3:{eventPt:20}};grid(p,1).wallMonthOverrides={9:{eventPt:18}};const ui=inspector(p);assert.match(ui.panel.innerHTML,/월력 공통 설정/);ui.change('eventPt',13);ui.change('AllPages',true);ui.apply();assert.equal(wall.cellSchedulePt(wall.resolve(grid(p,0),p,3)),20);assert.equal(wall.cellSchedulePt(wall.resolve(grid(p,1),p,9)),18);assert.deepEqual(grid(p,0).wallMonthOverrides,{3:{eventPt:20}});assert.deepEqual(grid(p,1).wallMonthOverrides,{9:{eventPt:18}});for(const [i,pt] of [[0,20],[1,18]]){const e=grid(p,i);assert.ok(mini.renderPosterCalendarMarkup(mini.resolveAnnualCalendar(e,p.book.pageInstances[i],p.settings),e,p).includes('data-wall-cell-fit="'+pt+'"'));}ui.change('ResetMonths',true);ui.change('AllPages',true);ui.apply();for(const i of [0,1]){assert.equal(grid(p,i).wallMonthOverrides,undefined);assert.equal(wall.cellSchedulePt(wall.resolve(grid(p,i),p)),13);}});
test('shared arrangement leaves a different month-count layout intact',()=>{const p=ACDLWallSampleB.create(),a=grid(p,0),b=grid(p,1);b.monthCount=12;b.columns=4;wall.apply(p,a,wall.resolve(a,p),{allPages:true,columns:3});assert.equal(a.columns,3);assert.equal(b.columns,4);assert.equal(b.monthCount,12);});
test('boxed date grid closes every left edge and bottom row; horizontal and no-line styles remain distinct',()=>{const p=ACDLWallSampleB.create(),page=p.book.pageInstances[0],e=grid(p,0),render=()=>mini.renderPosterCalendarMarkup(mini.resolveAnnualCalendar(e,page,p.settings),e,p),cells=()=>[...render().matchAll(/data-poster-date="[^"]+" data-wall-region="day"[^>]* style="([^"]*)"/g)].slice(0,42).map(m=>m[1]);for(const [i,style] of cells().entries()){assert.equal(style.includes('border-left:'),i%7===0);assert.equal(style.includes('border-bottom:'),i>=35);}e.wallCalendarSettings.gridStyle='horizontal';for(const [i,style] of cells().entries()){assert.equal(style.includes('border-left:'),false);assert.equal(style.includes('border-right:'),false);assert.equal(style.includes('border-bottom:'),i>=35);}e.wallCalendarSettings.gridStyle='none';for(const style of cells()){assert.match(style,/border-top:0;/);assert.doesNotMatch(style,/border-(left|right|bottom):/);}});

test('small type preserves exact values through save/reopen and warns without blocking',()=>{const ui=inspector();assert.equal(ui.nodes.get('wallSmallTypeHint').textContent,'');ui.change('eventPt',5.2);ui.change('referencePt',5.5);assert.match(ui.nodes.get('wallSmallTypeHint').textContent,/6pt 미만/);ui.apply();const p=JSON.parse(JSON.stringify(ui.project));assert.equal(wall.cellSchedulePt(wall.resolve(grid(p,0),p)),5.2);assert.equal(inspector(p).nodes.get('walleventPt').value,'5.2');assert.equal(wall.resolve(grid(p,0),p).referencePt,5.5);ui.change('eventPt',6);ui.change('referencePt',6);assert.equal(ui.nodes.get('wallSmallTypeHint').textContent,'');ui.change('eventPt','');assert.equal(ui.nodes.get('wallSmallTypeHint').textContent,'');ui.apply();assert.equal(wall.cellSchedulePt(wall.resolve(grid(ui.project,0),ui.project)),9);});

test('below and side layouts share the inspector and keep their saved arrangement',()=>{
 for(const [style,position,columns] of [['basic-2-1','bottom',3],['basic-1-2','right',2]]){
  const project=ACDLWallSampleB.create(),item=grid(project,0);
  item.monthCount=12;
  item.columns=columns;
  item.wallCalendarSettings={...wall.presets[style],listWidthPercent:47,columnGapMm:3,rowGapMm:6};
  const ui=inspector(project);
  assert.match(ui.panel.innerHTML,/data-wall-section="list"/);
  assert.match(ui.panel.innerHTML,/data-wall-section="cell-info"/);
  assert.equal(ui.nodes.get('wallStylePreset').value,style);
  assert.equal(ui.nodes.get('walllistPosition').value,position);
  ui.change('listPt',10);
  ui.apply();
  assert.equal(item.columns,columns);
  assert.equal(item.wallCalendarSettings.listPosition,position);
  assert.equal(item.wallCalendarSettings.listWidthPercent,47);
  assert.equal(item.wallCalendarSettings.columnGapMm,3);
  assert.equal(item.wallCalendarSettings.rowGapMm,6);
  assert.equal(wall.presetName(item.wallCalendarSettings),style);
 }
});

test('poster auto-fit and tracking settings survive applying and reopening',()=>{
 const ui=inspector();
 ui.change('cellAutoFit',true);
 ui.change('listAutoFit',true);
 ui.change('scheduleTracking',-.04);
 ui.apply();
 const reopened=inspector(JSON.parse(JSON.stringify(ui.project)));
 assert.equal(reopened.nodes.get('wallcellAutoFit').checked,true);
 assert.equal(reopened.nodes.get('walllistAutoFit').checked,true);
 assert.equal(reopened.nodes.get('wallscheduleTracking').value,'-0.04');
});

test('cell fit tests leading before shrinking and stops at 3pt on overflow',()=>{
 const values={};
 let required=4.2;
 const cell={clientHeight:10,clientWidth:10,scrollWidth:10,
  get scrollHeight(){return parseFloat(values['--wall-cell-fit-size'])*Number(values['--wall-cell-fit-leading'])>required?12:10;}};
 const wallGrid={clientHeight:100,querySelectorAll:()=>[{closest:()=>cell}]};
 const month={querySelector:selector=>selector==='[data-wall-grid]'?wallGrid:null,
  dataset:{wallCellFit:'4',wallPtUnit:'1'},style:{setProperty:(key,value)=>{values[key]=value;}}};
 const scope={querySelectorAll:selector=>selector==='[data-wall-cell-fit]'?[month]:[]};
 wall.fit(scope);
 assert.equal(values['--wall-cell-fit-size'],'3.5cqw');
 assert.equal(values['--wall-cell-fit-leading'],'1.15');
 required=2;
 wall.fit(scope);
 assert.equal(values['--wall-cell-fit-size'],'3cqw');
 assert.equal(cell.scrollHeight,12);
});

test('one-page style changes columns and placement without modifying the month sequence',()=>{
 const project=ACDLWallSampleB.create();
 project.book.pageInstances.splice(1);
 const item=grid(project,0);
 item.monthCount=12;item.columns=3;
 const before=structuredClone(project.book.pageInstances);
 const ui=inspector(project);
 for(const [preset,columns,placement] of [['poster-right',2,'list'],['poster-cells',3,'cells'],['poster-bottom',3,'list']]){
  ui.change('StylePreset',preset);
  ui.apply();
  assert.equal(item.columns,columns);
  assert.equal(item.wallCalendarSettings.schedulePlacement,placement);
  assert.deepEqual(project.book.pageInstances,before);
 }
});

test('wall editor exposes and saves the list column separator option',()=>{
 const ui=inspector();
 assert.match(ui.panel.innerHTML,/단 구분선 표시/);
 assert.equal(ui.nodes.get('walllistColumnColors').checked,false);
 ui.change('listColumnColors',true);
 ui.apply();
 assert.equal(inspector(JSON.parse(JSON.stringify(ui.project))).nodes.get('walllistColumnColors').checked,true);
});

test('month fields survive switching months and reloading, with common values inherited per field',()=>{
 const ui=inspector(),p=ui.project;
 const select=(editor,month)=>{
  const field=editor.nodes.get('wallMonthScope');
  field.value=month;
  field.onchange();
 };
 const set=(editor,id,value)=>{editor.nodes.get('wallMonth'+id).value=String(value);};
 select(ui,'2027-03');
 set(ui,'titleNumberPt',31);
 set(ui,'titleNumberFontFamily','ONE Mobile POP');
 set(ui,'dateAlign','center');
 ui.nodes.get('wallMonthApply').onclick();
 select(ui,'2027-04');
 set(ui,'titleEnglishPt',14);
 set(ui,'titleEnglishColorMode','custom');
 set(ui,'titleEnglishColor','#123456');
 ui.nodes.get('wallMonthApply').onclick();
 select(ui,'2027-03');
 assert.equal(ui.nodes.get('wallMonthtitleNumberFontFamily').value,'ONE Mobile POP');
 assert.equal(ui.nodes.get('wallMonthdateAlign').value,'center');
 assert.match(ui.nodes.get('wallOverrideNotice').textContent,/개별 설정이 있는 월 2개/);
 ui.change('titleNumberPt',26);
 ui.apply();

 const reopened=inspector(JSON.parse(JSON.stringify(p)));
 select(reopened,'2027-03');
 assert.equal(reopened.nodes.get('wallMonthtitleNumberPt').value,'31');
 assert.equal(reopened.nodes.get('wallMonthtitleNumberFontFamily').value,'ONE Mobile POP');
 assert.equal(reopened.nodes.get('wallMonthdateAlign').value,'center');
 select(reopened,'2027-04');
 assert.equal(reopened.nodes.get('wallMonthtitleNumberPt').value,'26');
 assert.equal(reopened.nodes.get('wallMonthtitleEnglishPt').value,'14');
 assert.equal(reopened.nodes.get('wallMonthtitleEnglishColor').value,'#123456');
});

// Legacy template IDs mirror the actual E/F/G library documents; the titles
// intentionally change and are not used by the policy.
function profileFixture(type){
 const p=type==='G'?ACDLPosterTwoPageSample.create():ACDLPosterOnePageSample.create();
 delete p.template.metadata.posterSample;
 p.template.metadata.name='벽보형 샘플 '+type+' · 원본';
 for(let i=0;i<p.book.pageInstances.length;i++){
  const page=p.book.pageInstances[i],item=grid(p,i);
  p.book.elementsByPage[page.id].push({id:type==='G'?'wall-g.'+(i?'back':'front')+'.calendar-panel':'wall-'+type.toLowerCase()+'.calendar-panel',type:'shape'});
  item.columns=type==='E'?3:2;
  item.wallCalendarSettings={schedulePlacement:type==='G'?'cells':'list',referencePlacement:type==='G'?'cells':'list',listPosition:type==='F'?'right':'bottom',scheduleBullet:true,cellAutoFit:true,scheduleDisplayMode:'text',listPt:9,referencePt:7};
 }
 return p;
}
test('E/F/G profile is unchanged by rename, duplication and serialization',()=>{
 for(const type of ['E','F','G']){
  const p=profileFixture(type),before=structuredClone(p);
  assert.equal(wall.sampleType(p),type);
  assert.deepEqual(p,before);
  const copy=JSON.parse(JSON.stringify(p));
  copy.template.metadata.name='검증용 복제본';
  assert.equal(wall.sampleType(copy),type);
  for(let i=0;i<p.book.pageInstances.length;i++){
   assert.deepEqual(wall.resolve(grid(copy,i),copy,3),wall.resolve(grid(p,i),p,3));
   const render=(project)=>mini.renderPosterCalendarMarkup(mini.resolveAnnualCalendar(grid(project,i),project.book.pageInstances[i],project.settings),grid(project,i),project);
   assert.equal(render(copy),render(p));
  }
 }
 const generic=ACDLPosterTwoPageSample.create();
 generic.template.metadata.name='벽보형 샘플 G · 임의 이름';
 assert.equal(wall.sampleType(generic),undefined);
 generic.template.metadata.wallCalendarProfile='poster-two-page-cells';
 assert.equal(wall.sampleType(generic),'G');
});
test('E/F/G common and month settings round-trip; G common-only settings preserve raw overrides',()=>{
 for(const type of ['E','F','G']){
  const p=profileFixture(type);p.template.metadata.name='임의 이름';
  const item=grid(p,0);
  item.wallMonthOverrides={3:{titleNumberPt:31,scheduleBullet:false,cellAutoFit:false,scheduleDisplayMode:'line'}};
  const baseline=structuredClone(item.wallMonthOverrides);
  wall.apply(p,item,{...wall.resolve(item,p),scheduleBullet:true,cellAutoFit:true,scheduleTracking:-.04,listPt:11},{allPages:type==='G',changedSettings:['scheduleBullet','cellAutoFit','scheduleTracking','listPt']});
  wall.apply(p,item,{...wall.resolve(item,p,3),titleNumberPt:35},{month:3,changedSettings:['titleNumberPt']});
  const reopened=JSON.parse(JSON.stringify(p)),r=grid(reopened,0);
  assert.equal(wall.sampleType(reopened),type);
  assert.equal(wall.resolve(r,reopened).listPt,11);
  assert.equal(wall.resolve(r,reopened,3).titleNumberPt,35);
  assert.deepEqual(r.wallMonthOverrides[3],{...baseline[3],titleNumberPt:35});
  assert.equal(wall.resolve(r,reopened,3).scheduleBullet,type==='G');
  assert.equal(wall.resolve(r,reopened,3).cellAutoFit,type==='G');
  if(type==='G'){
   assert.equal(wall.resolve(grid(reopened,1),reopened).scheduleTracking,-.04);
   assert.equal(wall.resolve(r,reopened,3).scheduleDisplayMode,'text');
  }
 }
});

test('legacy monthly size, modern explicit override and clearing inherit consistently',()=>{
 const p=ACDLWallSampleB.create(),e=grid(p,0);
 e.wallCalendarSettings.schedulePt=13;
 const {schedulePt,...snapshot}=wall.normalize(e.wallCalendarSettings);
 e.wallMonthOverrides={3:{eventPt:20},4:{eventPt:18,schedulePt:12},5:snapshot};
 const before=structuredClone(e.wallMonthOverrides);
 assert.equal(wall.cellSchedulePt(wall.resolve(e,p,3)),20);
 assert.equal(wall.cellSchedulePt(wall.resolve(e,p,4)),12);
 assert.equal(wall.cellSchedulePt(wall.resolve(e,p,5)),13);
 assert.deepEqual(e.wallMonthOverrides,before);
 const ui=inspector(p);ui.nodes.get('wallMonthScope').value='2027-03';ui.nodes.get('wallMonthScope').onchange();
 assert.equal(ui.nodes.get('wallMontheventPt').value,'20');
 ui.nodes.get('wallMontheventPt').value='';ui.nodes.get('wallMonthApply').onclick();
 assert.equal(wall.cellSchedulePt(wall.resolve(e,p,3)),13);
 assert.equal(e.wallMonthOverrides[3],undefined);
});
test('E/F active list fit and B/G active cells retain settings through reload and render',()=>{
 for(const type of ['B','E','F','G']){
  const p=type==='B'?ACDLWallSampleB.create():profileFixture(type),ui=inspector(p),list=['E','F'].includes(type);
  if(list){
   ui.change('listLayout','two');assert.equal(ui.nodes.get('walllistAutoFit').disabled,false);
   ui.change('listAutoFit',true);ui.change('listPt',11);ui.change('scheduleTracking',-.04);
  }else{
   ui.change('cellAutoFit',true);ui.change('eventPt',12);ui.change('scheduleTracking',-.04);
   ui.change('AllPages',true);
  }
  ui.apply();
  const r=JSON.parse(JSON.stringify(p)),reopened=inspector(r);
  assert.equal(reopened.nodes.get('wallscheduleTracking').value,'-0.04');
  for(let i=0;i<r.book.pageInstances.length;i++){
   const e=grid(r,i),v=wall.resolve(e,r),markup=mini.renderPosterCalendarMarkup(mini.resolveAnnualCalendar(e,r.book.pageInstances[i],r.settings),e,r);
   if(list){assert.equal(v.listAutoFit,true);assert.equal(v.listPt,11);assert.match(markup,/data-wall-list-fit="11"/);}
   else{assert.notEqual(v.cellAutoFit,false);assert.equal(wall.cellSchedulePt(v),12);assert.match(markup,/data-wall-cell-fit="12"/);}
  }
  if(list){reopened.change('listAutoFit',false);reopened.apply();assert.equal(wall.resolve(grid(r,0),r).listAutoFit,false);}
 }
});
