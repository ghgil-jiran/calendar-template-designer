import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/calendar-domain-bridge.js';
import '../apps/designer-studio/shared-screen-schedule.js';
const {buildCalendarScheduleLanes}=globalThis.ACDLCalendarDomain;
const {monthSchedule}=globalThis.ACDLSharedSchedule;
const event={id:'vacation',title:'여름방학 39일간·летние каникулы',startDate:'2027-07-17',endDate:'2027-08-24',periodDisplay:{labelAlign:'center',deferSaturdayLabel:true}};
const render=(e,month=7,week='sunday',style='first',opts={})=>monthSchedule(buildCalendarScheduleLanes(2027,month,[e],week,6,4,opts),{labelMode:style}).segments;
const geometry=segs=>segs.map(({row,startCol,span,lane,visibleDates})=>({row,startCol,span,lane,visibleDates}));
test('Saturday start: move only the label to the following week, preserving every bar and date',()=>{
 const prior=render({...event,periodDisplay:{labelAlign:'center'}}), next=render(event);
 assert.equal(prior[0].label,event.title);assert.equal(next[0].label,'');assert.equal(next[1].label,event.title);assert.equal(next[1].span,7);
 assert.deepEqual(geometry(next),geometry(prior));assert.equal(next.filter(s=>s.label).length,1);
 assert.equal(event.startDate,'2027-07-17');assert.equal(event.endDate,'2027-08-24');
});
test('following month retains its own label, deferring a Saturday month boundary',()=>{
 assert.equal(render(event,8)[0].label,event.title);
 const cross={...event,startDate:'2027-04-29',endDate:'2027-05-20'};
 assert.equal(render(cross,5)[0].label,'');
 assert.equal(render(cross,5)[1].label,event.title);
});
test('short Saturday event without a later visible week falls back to normal',()=>{
 assert.equal(render({...event,endDate:'2027-07-17'})[0].label,event.title);
 assert.equal(render({...event,startDate:'2027-07-31',endDate:'2027-08-04'})[0].label,'');
 assert.equal(render({...event,startDate:'2027-07-31',endDate:'2027-08-04'},8)[0].label,event.title);
 assert.equal(render({...event,startDate:'2027-07-31',endDate:'2027-08-01',periodDisplay:{deferSaturdayLabel:true,excludeSunday:true}})[0].label,event.title);
});
test('Monday week start defers to Monday; exclusions and later label modes remain intact',()=>{
 const next=render(event,7,'monday');assert.equal(next[0].label,'');assert.equal(next[1].label,event.title);assert.equal(next[1].visibleDates[0],'2027-07-19');
 const excluded=render({...event,periodDisplay:{deferSaturdayLabel:true,excludeSaturday:true,excludeSunday:true}},7,'sunday');
 assert.equal(excluded[0].label,event.title);assert.equal(excluded[0].visibleDates[0],'2027-07-19');
 assert.equal(render(event,7,'sunday','every')[0].label,'');
 assert.equal(render(event,7,'sunday','continued')[1].label,event.title);
 assert.ok(render(event,7,'sunday','none').every(s=>s.label===''));
});
test('existing options default off, and weekday/single day schedules retain their labels',()=>{
 assert.equal(render({...event,periodDisplay:undefined})[0].label,event.title);
 assert.equal(render({...event,startDate:'2027-07-16'})[0].label,event.title);
});


test('April 30 Friday to May: preserve April label, defer May 1 to May 2 without changing date coverage',()=>{
 const cross={...event,id:'school-break',title:'학교 자율휴업일·Школьные Каникулы',startDate:'2027-04-30',endDate:'2027-05-05'};
 const april=render(cross,4),may=render(cross,5);
 assert.equal(april[0].label,cross.title);
 assert.deepEqual(april[0].visibleDates,['2027-04-30']);
 assert.equal(may[0].label,'');assert.deepEqual(may[0].visibleDates,['2027-05-01']);
 assert.equal(may[1].label,cross.title);assert.equal(may[1].visibleDates[0],'2027-05-02');
 assert.deepEqual(geometry(may),geometry(render({...cross,periodDisplay:{labelAlign:'center'}},5)));
 assert.equal(render({...cross,endDate:'2027-05-01'},5)[0].label,cross.title);
 assert.equal(render({...cross,periodDisplay:undefined},5)[0].label,cross.title);
});
test('clipped Saturday honors Monday-start weeks, excluded dates and label modes',()=>{
 const cross={...event,startDate:'2027-04-30',endDate:'2027-05-05'};
 const monday=render(cross,5,'monday');assert.equal(monday[0].label,'');assert.equal(monday[1].visibleDates[0],'2027-05-03');assert.equal(monday[1].label,cross.title);
 const excluded=render({...cross,periodDisplay:{...cross.periodDisplay,excludeSunday:true,excludeHolidays:true}},5,'sunday','first',{isHoliday:d=>d==='2027-05-03'});
 assert.equal(excluded[0].label,'');assert.equal(excluded[1].visibleDates[0],'2027-05-04');assert.equal(excluded[1].label,cross.title);
 assert.equal(render(cross,5,'sunday','every')[0].label,'');assert.equal(render(cross,5,'sunday','continued')[1].label,cross.title);
 assert.ok(render(cross,5,'sunday','none').every(s=>s.label===''));
});
