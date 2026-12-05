import test from 'node:test';import assert from 'node:assert/strict';
import {academicMonths,eventInMonth,validSchedule,sortSchedules,partitionImportedSchedules,excludeImportedScheduleHolidays} from '../src/lib/materials/schedule-review.ts';
import {normalizeSharedSchedules,extractWithSharedService} from '../src/server/shared-schedule-extraction.ts';
const event=(startDate,endDate=startDate,title='행사')=>({id:'test',startDate,endDate,title});
test('academic months roll into next year and spanning events appear in both without cloning',()=>{const months=academicMonths(2027,3);assert.equal(months[0].key,'2027-03');assert.equal(months[11].end,'2028-02-29');const e=event('2027-03-30','2027-04-02');assert.ok(eventInMonth(e,months[0]));assert.ok(eventInMonth(e,months[1]));assert.ok(!eventInMonth(e,months[2]));assert.equal(e.id,'test');assert.ok(!validSchedule([event('2027-02-30')]));assert.ok(!eventInMonth(event('',''),months[0]));});
test('shared AI dates preserve supplied years; invalid dates and duplicates are visible in diagnostics',()=>{const r=normalizeSharedSchedules({holidayExcluded:2,schedules:[{date:'2027-12-30',endDate:'2028-01-05',label:'겨울방학'},{date:'2027-12-30',endDate:'2028-01-05',label:'겨울방학'},{date:'2028-02-29',label:'윤일 일정'},{date:'2027-03-01',label:''}]},2028,3);assert.equal(r.events.length,2);assert.equal(r.events[0].startDate,'2027-12-30');assert.equal(r.events[0].endDate,'2028-01-05');assert.ok(r.warnings.some(w=>w.includes('공휴일 2건')));assert.ok(r.warnings.some(w=>w.includes('1건을 추가하지')));});
test('shared import accepts PDF/HWPX/XLS and forwards only server-selected endpoint and academic period',async()=>{for(const ext of ['pdf','hwpx','xls']){const r=await extractWithSharedService(new File(['fixture'],'school.'+ext),2030,9,{origin:'https://fixture.invalid',fetcher:async(url,init)=>{assert.equal(url,'https://fixture.invalid/api/ai/schedule-extract');assert.equal(init.body.get('academicYear'),'2030');assert.equal(init.body.get('startMonth'),'9');return Response.json({schedules:[{date:'2027-09-01',label:'개학'}]});}});assert.equal(r.events[0].startDate,'2027-09-01');assert.equal(r.method,'shared-ai');}});
test('upstream failure retains useful basic parsing and explicitly reports limited fallback',async()=>{const r=await extractWithSharedService(new File(['3/2 : 입학식'],'school.txt'),2027,3,{fetcher:async()=>new Response('',{status:503})});assert.equal(r.events.length,1);assert.equal(r.method,'basic');assert.ok(r.warnings[0].includes('기본 읽기'));await assert.rejects(()=>extractWithSharedService(new File(['fixture'],'school.pdf'),2027,3,{fetcher:async()=>new Response('',{status:503})}),/기존 일정은 유지/);await assert.rejects(()=>extractWithSharedService(new File(['fixture'],'school.hwp'),2027),/구형 HWP/);});

test('schedule additions sort by start and end date without changing IDs or input order',()=>{const original=[{...event('2027-03-24'),id:'late'},{...event('2027-03-08','2027-03-09'),id:'range'},{...event('2027-03-08'),id:'single'}];const sorted=sortSchedules(original);assert.deepEqual(sorted.map(e=>e.id),['single','range','late']);assert.equal(original[0].id,'late');assert.equal(sorted[0],original[2]);});

test('import keeps original dates, clips neither boundary, and separates outside rows',async()=>{
 const dates=['2027-01-10','2027-03-10','2027-12-10','2028-03-10'];
 const rows=dates.map(date=>event(date));
 const crossing=event('2027-02-27','2027-03-02');
 const academic=partitionImportedSchedules([...rows,crossing],2027,3);
 assert.deepEqual(academic.inPeriod,[rows[1],rows[2],crossing]);
 assert.deepEqual(academic.outside,[rows[0],rows[3]]);
 const calendarYear=partitionImportedSchedules(rows,2027,1);
 assert.deepEqual(calendarYear.inPeriod,rows.slice(0,3));
 assert.deepEqual(calendarYear.outside,[rows[3]]);
 const file=new File(['2027-01-10 입학 준비\n2027-03-10 학교 행사'],'school.txt');
 const explicit=await extractWithSharedService(file,2027,3,{fetcher:()=>{throw Error('explicit dates use the file');}});
 assert.deepEqual(explicit.events.map(row=>row.startDate),dates.slice(0,2));
 const inferred=normalizeSharedSchedules({schedules:[{date:'1/10',label:'행사'}]},2027,3);
 assert.equal(inferred.events[0].startDate,'2028-01-10');
 assert.deepEqual(excludeImportedScheduleHolidays([event('2027-08-16','2027-08-16','대체휴일'),event('2027-08-16')],[{date:'2027-08-16',name:'대체공휴일(광복절)'}]).map(e=>e.title),['행사']);
});
