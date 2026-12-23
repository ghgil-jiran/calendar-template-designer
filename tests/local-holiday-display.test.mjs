import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({});
vm.runInContext(readFileSync(new URL('../apps/designer-studio/shared-screen-mini-calendar.js',import.meta.url),'utf8'),context);
const api=context.ACDLSharedMiniCalendar;
const date='2027-05-03';
const project=()=>({settings:{calendarData:{koreanHolidayLabelsOnly:true}},template:{resources:{eventCategories:[{id:'local',calendarDisplay:'holiday'}]}},book:{events:[{category:'local',startDate:date,title:'노동절 대체 휴일'},{category:'holiday',startDate:date,title:'대체공휴일(노동절)'},{category:'school',startDate:date,title:'체육 대회'}]}});
test('local holiday takes precedence over equivalent Korean label, without mutating data',()=>{
 const p=project(),before=JSON.stringify(p);
 const items=api.projectCalendarHolidayItems(p,date);
 assert.equal(items.filter(x=>x.name.includes('노동절')).length,1);
 assert.equal(items.find(x=>x.name.includes('노동절')).name,'노동절 대체 휴일');
 assert.equal(items.find(x=>x.name.includes('노동절')).isHoliday,true);
 assert.equal(api.projectDisplayHolidayYear(p,2027).filter(x=>x.date===date&&x.name.includes('노동절')).length,1);
 assert.equal(JSON.stringify(p),before);
});
test('unrelated holidays, generic substitute and school events are not suppressed',()=>{
 const p=project();
 p.book.events.push({category:'holiday',startDate:date,title:'대체공휴일(어린이날)'},{category:'holiday',startDate:date,title:'대체공휴일'});
 const items=api.projectCalendarHolidayItems(p,date);
 assert.ok(items.some(x=>x.name.includes('어린이날')));
 assert.ok(items.some(x=>x.name==='대체공휴일'));
 assert.equal(api.isPromotedHolidayEvent(p,p.book.events[2]),false);
});
test('country policy is not changed for normal Korean calendars',()=>{
 const p=project();p.settings.calendarData.koreanHolidayLabelsOnly=false;
 assert.ok(api.projectCalendarHolidayItems(p,date).some(x=>x.name==='노동절 대체 휴일'));
 assert.equal(api.koreanHolidayLabelsOnly(p),false);
});
