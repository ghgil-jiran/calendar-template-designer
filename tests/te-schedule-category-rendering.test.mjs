import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/calendar-domain-bridge.js';
import '../apps/designer-studio/shared-screen-schedule.js';
import '../apps/designer-studio/shared-screen-mini-calendar.js';
const d=globalThis.ACDLCalendarDomain,mini=globalThis.ACDLSharedMiniCalendar;
const categories=[{id:'exam',color:'#e900a8',priority:80},{id:'qualification',color:'#009750',priority:50},{id:'vacation',color:'#008eac',priority:90},{id:'holiday-custom',color:'#0000ff',priority:100,calendarDisplay:'holiday'}];
const events=[{id:'a',category:'qualification',title:'2학년 과정평가형 산업기사 실기시험(~12.15)',startDate:'2027-11-24',color:'#687894',priority:99},{id:'b',category:'exam',title:'3학년 기말시험',startDate:'2027-11-24',color:'#ff0000',priority:1},{id:'c',category:'vacation',title:'방학',startDate:'2027-11-20',endDate:'2027-11-23',periodDisplay:{excludeSaturday:true,excludeSunday:true,labelAlign:'center'}},{id:'d',category:'other',title:'기타',startDate:'2027-11-25'}];
test('category colors and priority win over stale explicit and imported defaults without altering input',()=>{
 const snapshot=JSON.stringify({events,categories}),actual=d.assignCalendarScheduleColors(events,categories);
 assert.deepEqual(actual.map(e=>e.color),['#009750','#e900a8','#008eac','#687894']);
 assert.deepEqual(actual.slice(0,3).map(e=>e.priority),[50,80,90]);
 assert.equal(JSON.stringify({events,categories}),snapshot);
 const next=JSON.parse(snapshot);next.categories[1].color='#112233';next.categories[1].priority=95;
 assert.equal(d.assignCalendarScheduleColors(next.events,next.categories)[0].color,'#112233');
 assert.equal(d.assignCalendarScheduleColors(next.events,next.categories)[0].priority,95);
 assert.equal(d.assignCalendarScheduleColors(events,[])[1].color,'#ff0000');
});
test('high priority wins the visible lane when schedules overlap; equal priority retains prior order',()=>{
 const actual=d.assignCalendarScheduleColors(events,categories);
 const layout=d.buildCalendarScheduleLanes(2027,11,actual,'sunday',5,1);
 assert.ok(layout.segments.some(s=>s.eventId==='b'));
 assert.ok(!layout.segments.some(s=>s.eventId==='a'));
 assert.equal(layout.hiddenByDate['2027-11-24'],1);
 assert.ok(layout.segments.filter(s=>s.eventId==='c').flatMap(s=>s.visibleDates).every(x=>!['2027-11-20','2027-11-21'].includes(x)));
});
test('holiday and reference presentation remain separate',()=>{
 for(const event of [{category:'holiday'},{category:'holiday-custom'},{category:'exam',reference:true},{category:'exam',referenceKind:'holidays'}])assert.deepEqual(d.scheduleCategoryPresentation(event,categories),{});
});
test('poster resolver uses the same category values and JSON roundtrip preserves sources',()=>{
 const project={settings:{year:2027,startMonth:1,weekStart:'sunday',calendarData:{}},template:{resources:{eventCategories:categories,colorTheme:{accent:'#4777bd'}}},book:{events}};
 const before=JSON.stringify(project),element={academicPoster:true,posterStartMonth:1,monthCount:12};
 const annual=mini.resolveAnnualCalendar(element,{calendarYear:2027},{year:2027});
 const month=mini.resolvePosterMonths(annual,element,project).find(x=>x.month===11);
 assert.equal(month.items.find(x=>x.id==='a').color,'#009750');
 assert.equal(month.items.find(x=>x.id==='b').color,'#e900a8');
 assert.deepEqual(month.days.find(x=>x.date==='2027-11-24').events.map(x=>x.id),['b','a']);
 assert.equal(JSON.stringify(project),before);
 assert.deepEqual(mini.resolvePosterMonths(annual,element,JSON.parse(before)),mini.resolvePosterMonths(annual,element,project));
});
