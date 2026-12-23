import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({});
for(const file of ['calendar-domain-bridge.js','shared-screen-schedule.js'])vm.runInContext(readFileSync(new URL('../apps/designer-studio/'+file,import.meta.url),'utf8'),context);
const {buildCalendarScheduleLanes}=context.ACDLCalendarDomain;
const {monthSchedule}=context.ACDLSharedSchedule;
const range=(id,startDate,endDate,periodDisplay)=>({id,startDate,endDate,title:id,periodDisplay});
const summer=range('여름방학','2027-07-31','2027-08-20',{excludeSaturday:true,excludeSunday:true,labelAlign:'center'});
const winter=range('겨울방학','2028-01-01','2028-02-09',{excludeSaturday:true,excludeSunday:true,excludeHolidays:true,labelAlign:'center'});
const holidays=new Set(['2028-01-03','2028-01-26','2028-02-02']);
const option={isHoliday:d=>holidays.has(d)};
const days=layout=>Array.from(layout.segments).flatMap(s=>Array.from(s.visibleDates||[]));
test('summer excludes weekends, moves label start and preserves original period',()=>{
 for(const [y,m] of [[2027,7],[2027,8]]){
  const out=buildCalendarScheduleLanes(y,m,[summer],'sunday',6,Infinity,option);
  assert.ok(days(out).every(d=>![0,6].includes(new Date(d+'T12:00:00Z').getUTCDay())));
  if(m===7)assert.equal(out.segments.length,0);
  else {assert.equal(days(out)[0],'2027-08-02');assert.equal(monthSchedule(out,{labelMode:'first'},Infinity).segments[0].label,'여름방학');}
 }
 assert.equal(summer.startDate,'2027-07-31');
});
test('winter excludes configured holidays and weekends; no false overflow',()=>{
 for(const month of [1,2]){
  const out=buildCalendarScheduleLanes(2028,month,[winter],'sunday',6,Infinity,option);
  assert.ok(days(out).length);
  assert.ok(days(out).every(d=>!holidays.has(d)&&![0,6].includes(new Date(d+'T12:00:00Z').getUTCDay())));
  const hidden=buildCalendarScheduleLanes(2028,month,[winter],'monday',6,0,option);
  assert.ok(Object.keys(hidden.hiddenByDate).every(d=>!holidays.has(d)&&![0,6].includes(new Date(d+'T12:00:00Z').getUTCDay())));
  const roundTrip=JSON.parse(JSON.stringify(winter));
  assert.deepEqual(JSON.stringify(buildCalendarScheduleLanes(2028,month,[roundTrip],'sunday',6,Infinity,option)),JSON.stringify(out));
 }
});
test('excluded dates do not reserve a lane; one-day or legacy events unchanged',()=>{
 const weekdayHoliday=range('holiday event','2028-01-03','2028-01-03',{excludeHolidays:true});
 const out=buildCalendarScheduleLanes(2028,1,[winter,weekdayHoliday],'sunday',6,Infinity,option);
 assert.equal(out.segments.find(s=>s.eventId==='holiday event').lane,0);
 const legacy=range('legacy','2028-01-01','2028-01-04',undefined);
 const old=buildCalendarScheduleLanes(2028,1,[legacy],'sunday',6,Infinity,option);
 assert.equal(old.segments.reduce((n,s)=>n+s.span,0),4);
});
test('first label only on first fragment of same week',()=>{
 const e=range('period','2028-02-01','2028-02-05',{excludeHolidays:true,labelAlign:'center'});
 const layout=buildCalendarScheduleLanes(2028,2,[e],'sunday',6,Infinity,option);
 const out=monthSchedule(layout,{labelMode:'first'},Infinity);
 assert.equal(out.segments.filter(s=>s.label==='period').length,1);
 assert.equal(out.segments[0].label,'period');
});
