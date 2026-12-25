import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({});
for(const file of ['shared-screen-mini-calendar.js','shared-screen-calendar-annotations.js','calendar-domain-bridge.js'])vm.runInContext(readFileSync(new URL('../apps/designer-studio/'+file,import.meta.url),'utf8'),context);
const api=context.ACDLSharedMiniCalendar,ann=context.ACDLSharedCalendarAnnotations,date='2027-08-15',title='광복절 - День освобождения';
const linked={id:'override',category:'holiday',startDate:date,endDate:date,title,holidayOverrideName:'광복절'};
const original=()=>({settings:{year:2027,calendarData:{koreanHolidayLabelsOnly:true}},template:{resources:{eventCategories:[{id:'school'},{id:'holiday'}]}},book:{events:[{id:'school',category:'school',startDate:date,endDate:date,title:'학교 행사'}],calendarReference:{years:{'2027':{public_holiday:{items:[{date,name:'광복절',isHoliday:true},{date,name:'별도 공휴일',isHoliday:true}]}}}}}});
test('explicit bilingual label replaces only matching source and preserves unrelated holiday and event',()=>{
 const p=original();p.book.events.push(linked);const before=JSON.stringify(p);
 const items=api.projectCalendarHolidayItems(p,date);
 assert.equal(items.filter(i=>i.name===title).length,1);
 assert.equal(items.filter(i=>i.name==='광복절').length,0);
 assert.ok(items.some(i=>i.name==='별도 공휴일'));
 assert.equal(items.find(i=>i.name===title).isHoliday,false);
 assert.equal(items.find(i=>i.name===title).koreanLabelOnly,true);
 assert.equal(api.isPromotedHolidayEvent(p,linked),true);
 assert.equal(api.isPromotedHolidayEvent(p,p.book.events[0]),false);
 assert.equal(api.projectHolidayDates(p).includes(date),false);
 assert.equal(JSON.stringify(p),before);
});
test('normal color policy is retained; JSON round-trip and deletion restore the source',()=>{
 const p=original();p.settings.calendarData.koreanHolidayLabelsOnly=false;p.book.events.push(linked);
 const q=JSON.parse(JSON.stringify(p));
 assert.equal(api.projectCalendarHolidayItems(q,date).find(i=>i.name===title).isHoliday,true);
 assert.equal(api.projectHolidayDates(q).includes(date),true);
 assert.equal(api.projectDisplayHolidayYear(q,2027).filter(i=>i.date===date&&i.name===title).length,1);
 q.book.events.pop();assert.ok(api.projectCalendarHolidayItems(q,date).some(i=>i.name==='광복절'));
 assert.ok(!api.projectCalendarHolidayItems(q,date).some(i=>i.name===title));
});
test('invalid or unrelated reference does not replace another holiday; range not eligible',()=>{
 const p=original();
 for(const event of [{...linked,holidayOverrideName:'삼일절'},{...linked,endDate:'2027-08-16'},{...linked,category:'school'}]){
  p.book.events=[event];assert.equal(api.holidayOverrideTarget(p,event),null);
  assert.ok(api.projectCalendarHolidayItems(p,date).some(i=>i.name==='광복절'));
 }
});
test('reference formatting keeps Cyrillic and label-only ink in every annotation layout',()=>{
 const p=original();p.book.events.push(linked);
 for(const layout of ['basic-1','basic-2','below','beside']){
  const html=ann.render({day:15,weekday:0,isHoliday:false,refs:{holidays:api.projectCalendarHolidayItems(p,date)},style:{layout,fontSize:8.5},colors:{color:'#222222',holidayColor:'#d92d20'}});
  assert.ok(html.includes(title));assert.ok(html.includes('color:#222222">'+title));assert.ok(!html.includes('>광복절</span>'));
 }
});
test('poster rendering model preserves label and other schedule without original label; mini tone unchanged',()=>{
 const p=original();p.book.events.push(linked);
 const annual={months:[{year:2027,month:8,rows:1,cells:[{date,month:8,day:15,weekday:0}]}]};
 const month=api.resolvePosterMonths(annual,{},p)[0];
 assert.equal(month.items.filter(i=>i.title===title).length,1);
 assert.ok(month.items.some(i=>i.title==='학교 행사'));
 assert.ok(!month.items.some(i=>i.title==='광복절'));
 assert.ok(!month.visibleHolidayDates.includes(date));
 const options=api.projectHolidayOverrideOptions({book:{}},[2027]);assert.ok(options.some(i=>i.date===date&&i.name==='광복절'));
});

test('hide Korean substitute reference and imported duplicate without losing same-day local holiday or regular event',()=>{
 const day='2027-05-03',p=original();
 p.book.calendarReference.years['2027'].public_holiday.items.push({date:day,name:'대체공휴일(노동절)',kind:'substitute_holiday',isHoliday:true});
 p.template.resources.eventCategories.push({id:'local',calendarDisplay:'holiday'});
 const substitute={category:'holiday',startDate:day,title:'대체공휴일(노동절)'},local={category:'local',startDate:day,title:'노동절 대체 휴일'},ordinary={category:'school',startDate:day,title:'학교 행사'};
 p.book.events.push(substitute,local,ordinary);
 p.settings.calendarData.hideKoreanSubstituteHolidays=true;
 const before=JSON.stringify(p);
 assert.deepEqual(Array.from(api.projectCalendarHolidayItems(p,day),x=>x.name),[local.title]);
 assert.equal(api.isPromotedHolidayEvent(p,substitute),true);
 assert.equal(api.isPromotedHolidayEvent(p,ordinary),false);
 assert.equal(api.projectHolidayDates(p).includes(day),true);
 assert.equal(JSON.stringify(p),before);
 p.book.events=p.book.events.filter(e=>e!==local);p.settings.calendarData.koreanHolidayLabelsOnly=false;
 assert.equal(api.projectHolidayDates(p).includes(day),false);
 assert.ok(!api.projectDisplayHolidayYear(p,2027).some(x=>x.date===day));
 assert.equal(api.projectHolidayDates(p).includes('2027-08-15'),true);
 const model=api.resolveMiniCalendar({},{calendarYear:2027,calendarMonth:5});
 assert.ok(!api.renderMiniCalendarMarkup(model,{project:p,holidayDates:[day]}).includes('class="holiday">3</span>'));
 const poster=api.resolvePosterMonths({months:[{year:2027,month:5,rows:1,cells:[{date:day,month:5,day:3,weekday:1}]}]}, {},p)[0];
 assert.ok(poster.items.some(e=>e.title===ordinary.title));
 assert.ok(!poster.items.some(e=>e.title===substitute.title));
 assert.ok(!poster.visibleHolidayDates.includes(day));
 delete p.settings.calendarData.hideKoreanSubstituteHolidays;
 assert.ok(api.projectCalendarHolidayItems(p,day).some(e=>e.name===substitute.title));
});
test('hidden substitute label override remains stored and returns when option is disabled',()=>{
 const day='2027-05-03',p=original();
 p.book.calendarReference.years['2027'].public_holiday.items.push({date:day,name:'대체공휴일(노동절)',kind:'substitute_holiday',isHoliday:true});
 const event={category:'holiday',startDate:day,endDate:day,title:'День труда',holidayOverrideName:'대체공휴일(노동절)'};
 p.book.events.push(event);
 p.settings.calendarData.hideKoreanSubstituteHolidays=true;
 const q=JSON.parse(JSON.stringify(p));
 assert.ok(!api.projectCalendarHolidayItems(q,day).some(x=>x.name===event.title));
 assert.ok(api.isPromotedHolidayEvent(q,q.book.events.at(-1)));
 delete q.settings.calendarData.hideKoreanSubstituteHolidays;
 assert.ok(api.projectCalendarHolidayItems(q,day).some(x=>x.name===event.title));
});
