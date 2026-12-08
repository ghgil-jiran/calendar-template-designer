import assert from 'node:assert/strict';
import test from 'node:test';
import '../apps/designer-studio/shared-screen-schedule.js';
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
            else assert.ok(events.length>0,layout.id);
        }
    }
    const february=editor.create(project(),feb,'sched_monthly_09').objects.filter(object=>object.schedulerDay);
    assert.equal(february.length,29);
    assert.equal(editor.create(project(),january,'sched_monthly_09').objects.filter(object=>object.schedulerDay).length,31);
    const feb29=february.find(object=>object.schedulerDay===29);
    const events=[{startDate:'2027-02-28',title:'different year'},{startDate:'2028-02-10',title:'different day'},
        {startDate:'2028-02-28',endDate:'2028-03-01',title:'spanning event'}];
    const matches=schedule.resolveScheduleEvents(events,feb29,feb);
    assert.deepEqual(matches.items.map(event=>event.title),['spanning event']);
    assert.match(schedule.renderScheduleMarkup(matches,feb29,feb),/29일/);
    assert.doesNotMatch(schedule.renderScheduleMarkup(schedule.resolveScheduleEvents([],feb29,feb),feb29,feb),/등록된 일정이 없습니다/);
});

test('applying and reopening a scheduler preserves its background and native print objects',()=>{
    const doc=project();
    const background={id:'background',role:'graphic-library-background',type:'image'};
    doc.book.elementsByPage[feb.id]=[background,{id:'old-text',type:'text'}];
    editor.apply(doc,feb,'sched_monthly_12');
    const saved=JSON.parse(JSON.stringify(doc));
    assert.deepEqual(saved.book.elementsByPage[feb.id][0],background);
    assert.ok(saved.book.elementsByPage[feb.id].every(object=>object.id!=='old-text'));
    assert.ok(saved.book.elementsByPage[feb.id].some(object=>object.shapeType==='circle'));
    for(const element of saved.book.elementsByPage[feb.id]){
        const intent=globalThis.ACDLNativePrintAuthoring.intentFor(element);
        assert.equal(intent.sourceObjectType,element.type);
    }
});
