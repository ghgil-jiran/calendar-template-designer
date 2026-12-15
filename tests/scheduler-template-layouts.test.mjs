import assert from 'node:assert/strict';
import test from 'node:test';
import '../apps/designer-studio/shared-screen-schedule.js';
import '../apps/designer-studio/shared-screen-memo.js';
import '../apps/designer-studio/shared-page-object-model.js';
import '../apps/designer-studio/runtime-project-adapter.js';
import '../apps/designer-studio/native-print-authoring.js';
globalThis.window=globalThis;
await import('../apps/designer-studio/template-designer/scheduler-layouts.js');
await import('../apps/designer-studio/scheduler-template-layouts.js');
delete globalThis.window;
const editor=globalThis.ACDLSchedulerTemplateLayouts;
const catalog=globalThis.SchedulerLayouts;
const schedule=globalThis.ACDLSharedSchedule;
const annual={id:'cover-back',role:'cover-back',number:2};
const feb={id:'feb-2028',role:'monthly-back',number:28,calendarYear:2028,calendarMonth:2};
const january={id:'jan-2028',role:'monthly-back',number:26,calendarYear:2028,calendarMonth:1};
const project=()=>({settings:{year:2027,startMonth:3,weekStart:'monday'},book:{elementsByPage:{}}});

test('all 18 scheduler layouts produce native objects with dates scoped by page',()=>{
    assert.equal(catalog.choices('inside-front').length,8);
    assert.equal(catalog.choices('month-back').length,10);
    for(const page of [annual,feb,january]){
        for(const layout of catalog.choices(editor.roleFor(page))){
            const result=editor.create(project(),page,layout.id);
            const objects=result.objects;
            assert.ok(objects.length>1,layout.id);
            assert.equal(new Set(objects.map(object=>object.id)).size,objects.length);
            assert.ok(objects.every(object=>object.x>=0&&object.y>=0&&object.x+object.width<=100.001&&object.y+object.height<=100.001),layout.id);
            const events=objects.filter(object=>object.type==='monthly-schedule');
            if(page===annual)assert.equal(events.length,0,layout.id);
            else if(layout.id==='sched_monthly_09')assert.equal(objects.filter(object=>object.memoLayout==='monthly-scheduler').length,1);
            else assert.ok(events.length>0,layout.id);
        }
    }
    const february=editor.create(project(),feb,'sched_monthly_09').objects.find(object=>object.memoLayout==='monthly-scheduler');
    const memo=globalThis.ACDLSharedMemo;
    const events=[{startDate:'2027-02-28',title:'different year'},{startDate:'2028-02-10',title:'different day'},
        {startDate:'2028-02-28',endDate:'2028-03-01',title:'spanning event'}];
    const rendered=memo.renderMonthlyScheduler(february,feb,{events,weekStart:'monday'});
    assert.equal((rendered.match(/data-plan-date=/g)||[]).length,29);
    assert.equal((memo.renderMonthlyScheduler(february,january).match(/data-plan-date=/g)||[]).length,31);
    assert.match(rendered,/spanning/);
    assert.doesNotMatch(rendered,/different year/);
    assert.doesNotMatch(rendered,/등록된 일정이 없습니다/);
});

test('applying and reopening a scheduler preserves its background and native print objects',()=>{
    const doc=project();
    const background={id:'background',role:'graphic-library-background',type:'image'};
    doc.book.elementsByPage[feb.id]=[background,{id:'old-text',type:'text'}];
    editor.apply(doc,feb,'sched_monthly_12');
    const saved=JSON.parse(JSON.stringify(doc));
    assert.deepEqual(saved.book.elementsByPage[feb.id][0],background);
    assert.ok(saved.book.elementsByPage[feb.id].every(object=>object.id!=='old-text'));
    assert.equal(saved.book.elementsByPage[feb.id].filter(object=>object.memoLayout==='monthly-scheduler').length,1);
    for(const element of saved.book.elementsByPage[feb.id]){
        const intent=globalThis.ACDLNativePrintAuthoring.intentFor(element);
        assert.equal(intent.sourceObjectType,element.type);
    }
});

test('annual cards use authored memo lines, distinct fills, editable frames and scoped schedules',()=>{
    const objects=id=>editor.create(project(),annual,'sched_annual_0'+id).objects;
    const memos=id=>objects(id).filter(object=>object.type==='memo');
    assert.equal(memos(1).length,1);
    assert.equal(memos(1)[0].linesPerMonth,5);
    assert.equal(memos(1)[0].style.structuredPlanner,true);
    const events=objects(2).filter(object=>object.type==='event-list');
    assert.equal(events.length,1);
    assert.equal(events[0].startMonth,3);
    assert.equal(events[0].scheduleLayoutType,'schedule-lined-grid');
    assert.equal(events[0].style.scheduleRowsPerMonth,5);
    const input=[{startDate:'2027-02-02',title:'February'},{startDate:'2027-03-02',title:'March'},
        {startDate:'2028-02-02',title:'Next year'}];
    assert.deepEqual(schedule.resolveYearScheduleEvents(input,events[0],2027).groups.at(-1).items.map(item=>item.title),['Next year']);
    assert.equal(objects(3).filter(object=>object.type==='image-frame').length,12);
    assert.equal(new Set(objects(3).filter(object=>object.id.endsWith('.card')).map(object=>object.style.fill)).size,12);
    for(const id of [4,5]){
        const cards=objects(id);
        for(const marker of cards.filter(object=>object.content==='□')){
            const memo=cards.find(object=>object.id===marker.id.replace(/check\.\d+$/,'notes'));
            assert.ok(marker.x+marker.width<=memo.x);
        }
    }
    assert.deepEqual(memos(5).map(object=>object.lineCount),Array(4).fill(5));
    assert.equal(objects(6).filter(object=>object.id.endsWith('.challenge')).length,12);
    assert.equal(objects(7).filter(object=>/\.number\.\d+$/.test(object.id)).length,60);
    assert.deepEqual(memos(7).map(object=>object.lineCount),Array(6).fill(5));
    assert.equal(memos(8).length,1);
    assert.equal(memos(8)[0].linesPerMonth,7);
    assert.equal(objects(8).filter(object=>object.type==='year-calendar').length,1);
    const combination=editor.create(project(),feb,'sched_monthly_11').objects;
    assert.equal(combination.filter(object=>object.type==='mini-calendar').length,1);
    assert.equal(combination.filter(object=>object.type==='monthly-schedule').length,1);
    assert.equal(combination.filter(object=>object.memoLayout==='lines').length,1);
    const budget=editor.create(project(),feb,'sched_monthly_15').objects;
    assert.equal(budget.filter(object=>object.memoLayout==='monthly-scheduler').length,1);
    assert.equal(budget.filter(object=>object.memoLayout==='lines').length,4);
});

test('template serialization and runtime adaptation retain structured single-object planners',()=>{
 const doc=project();doc.template={masterElements:{}};doc.book.pageInstances=[annual,feb];
 editor.apply(doc,annual,'sched_annual_01');editor.apply(doc,feb,'sched_monthly_13');
 const saved=JSON.parse(JSON.stringify(doc));
 globalThis.ACDLPageObjectModel.normalizeProject(saved);
 const plan=saved.book.elementsByPage[annual.id].filter(e=>e.type==='memo');
 assert.equal(plan.length,1);
 assert.equal(plan[0].style.structuredPlanner,true);
 const yearly=globalThis.ACDLRuntimeProjectAdapter?.legacyObject;
 assert.ok(yearly,'runtime adapter should be present');
 const monthly=saved.book.elementsByPage[feb.id].find(e=>e.memoLayout==='monthly-scheduler');
 monthly.style.schedulerLabels=['가족 A','가족 B'];monthly.style.fontFamily='Georgia';
 const adapted=yearly(monthly,260,180,0,saved,feb);
 assert.equal(adapted.runtimeWidget.memoLayout,'monthly-scheduler');assert.equal(adapted.style.schedulerPreset,'member-lanes');
 assert.deepEqual(adapted.style.schedulerLabels,['가족 A','가족 B']);assert.equal(adapted.style.fontFamily,'Georgia');
});
