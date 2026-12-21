import test from 'node:test';import assert from 'node:assert/strict';
import {academicMonths,eventInMonth,validSchedule,sortSchedules,partitionImportedSchedules} from '../src/lib/materials/schedule-review.ts';
import {normalizeSharedSchedules,extractWithSharedService} from '../src/server/shared-schedule-extraction.ts';
const event=(startDate,endDate=startDate,title='행사')=>({id:'test',startDate,endDate,title});
test('academic months roll into next year and spanning events appear in both without cloning',()=>{const months=academicMonths(2027,3);assert.equal(months[0].key,'2027-03');assert.equal(months[11].end,'2028-02-29');const e=event('2027-03-30','2027-04-02');assert.ok(eventInMonth(e,months[0]));assert.ok(eventInMonth(e,months[1]));assert.ok(!eventInMonth(e,months[2]));assert.equal(e.id,'test');assert.ok(!validSchedule([event('2027-02-30')]));assert.ok(!eventInMonth(event('',''),months[0]));});
test('shared AI dates preserve original years; invalid dates and duplicates are visible in diagnostics',()=>{const r=normalizeSharedSchedules({holidayExcluded:2,schedules:[{date:'2027-12-30',endDate:'2028-01-05',label:'겨울방학'},{date:'2027-12-30',endDate:'2028-01-05',label:'겨울방학'},{date:'2028-02-29',label:'윤일 일정'},{date:'2027-03-01',label:''}]},2028,3);assert.equal(r.events.length,2);assert.equal(r.events[0].startDate,'2027-12-30');assert.equal(r.events[0].endDate,'2028-01-05');assert.ok(r.warnings.some(w=>w.includes('공휴일 2건')));assert.ok(r.warnings.some(w=>w.includes('1건을 추가하지')));});
function pdfFixture(stream){
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
  `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
 ];
 let pdf='%PDF-1.4\n';
 const offsets=objects.map((object,index)=>{
  const offset=pdf.length;
  pdf+=`${index+1} 0 obj\n${object}\nendobj\n`;
  return offset;
 });
 const xref=pdf.length;
 pdf+=`xref\n0 ${offsets.length+1}\n0000000000 65535 f \n`;
 pdf+=offsets.map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('');
 pdf+=`trailer\n<< /Size ${offsets.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return new File([pdf],'school.pdf',{type:'application/pdf'});
}
test('PDF without readable text is rejected before model transcription',async()=>{
 const pdf=pdfFixture('72 700 200 10 re f');
 await assert.rejects(()=>extractWithSharedService(pdf,2027,3,{apiKey:'test',fetcher:()=>{
  assert.fail('PDF without readable text must not call the model');
 }}),/원문 텍스트로 확인할 수 없어요/);
});
test('PDF transcription keeps original row boundaries and flags conflicting candidates',async()=>{
 const rows=[
  {date:'2030-10-03',label:'개학식, 입학식',category:'event'},
  {date:'2031-02-16',label:'신학년집중준비기간',category:'event'},
  {date:'2031-02-17',label:'신학년집중준비기간',category:'event'},
  {date:'2031-08-18',label:'학부모상담기간',category:'event'},
  {date:'2031-08-18',endDate:'2031-08-20',label:'수업공개주간',category:'event'},
 ];
 const replies=[
  [...rows,{date:'2031-08-31',label:'우시기준 마감일',category:'event'}],
  [...rows,{date:'2031-08-31',label:'수시기준 마감일',category:'event'}],
 ];
 let calls=0;
 const r=await extractWithSharedService(pdfFixture('BT /F1 12 Tf 72 700 Td (Schedule 3) Tj ET'),2030,9,{apiKey:'test',fetcher:async(url,init)=>{
  assert.equal(new URL(url).origin,'https://api.anthropic.com');
  const request=JSON.parse(init.body);
  assert.equal(request.messages[0].content[0].type,'document');
  assert.match(request.system,/2030-09-01 ~ 2031-08-31/);
  assert.match(request.system,/맞춤법 교정/);
  const schedules=replies[calls++];
  return Response.json({id:'msg_test',type:'message',role:'assistant',stop_reason:'tool_use',
   content:[{type:'tool_use',id:'tool_test',name:'save_schedules',input:{documentDateCount:6,schedules}}],
   usage:{input_tokens:1,output_tokens:1}});
 }});
 assert.equal(calls,2);
 assert.equal(r.method,'shared-ai');
 assert.equal(r.engineVersion,'0.1.8');
 assert.deepEqual(r.events.map(item=>[item.startDate,item.endDate,item.title]).sort(),
  rows.map(row=>[row.date,row.endDate??row.date,row.label]).sort());
 assert.ok(r.warnings.some(w=>w.includes('판독 불일치')&&w.includes('우시기준')));
});
test('upstream failure retains useful basic parsing and explicitly reports limited fallback',async()=>{const r=await extractWithSharedService(new File(['2027-03-02 : 입학식'],'school.txt'),2027,3,{fetcher:async()=>new Response('',{status:503})});assert.equal(r.events.length,1);assert.equal(r.method,'basic');assert.ok(r.warnings[0].includes('기본 읽기'));await assert.rejects(()=>extractWithSharedService(new File(['fixture'],'school.pdf'),2027,3,{fetcher:async()=>new Response('',{status:503})}),/기존 일정은 유지/);await assert.rejects(()=>extractWithSharedService(new File(['fixture'],'school.hwp'),2027),/구형 HWP/);});

test('schedule additions sort by start and end date without changing IDs or input order',()=>{const original=[{...event('2027-03-24'),id:'late'},{...event('2027-03-08','2027-03-09'),id:'range'},{...event('2027-03-08'),id:'single'}];const sorted=sortSchedules(original);assert.deepEqual(sorted.map(e=>e.id),['single','range','late']);assert.equal(original[0].id,'late');assert.equal(sorted[0],original[2]);});

test('HWPX table preserves original title characters, whitespace, and line boundaries',async()=>{
 const {readMonthlyHwpx}=await import('../packages/schedule-import/hwpx-monthly-table.ts');
 const cell=(row,col,body)=>`<hp:tc id="1"><hp:cellAddr colAddr="${col}" rowAddr="${row}"/><hp:p id="1">${body}</hp:p></hp:tc>`;
 const xml='<hp:tbl id="1">'+cell(0,0,'<hp:t>월</hp:t>')+
  cell(0,1,'<hp:t>상세 일정</hp:t>')+cell(1,0,'<hp:t>3월</hp:t>')+
  cell(1,1,'<hp:t>3 : 개학씩,  입학식<hp:lineBreak/></hp:t><hp:t xml:space="preserve">18 : 글&#xB7;그림  한마당&#9314;</hp:t>')+'</hp:tbl>';
 assert.deepEqual(readMonthlyHwpx(xml),[{month:3,lines:['3 : 개학씩,  입학식','18 : 글·그림  한마당③']}]);
});

test('direct schedule import excludes default holidays and keeps school holidays',async()=>{
 const {extractPastedSchedule}=await import('../packages/schedule-import/index.ts');
 const result=await extractPastedSchedule('2027-07-19 : 대체 공휴일\n2027-07-20 : 재량휴업\n2027-07-21 : 학교 재량휴일',2027);
 assert.deepEqual(result.events.map(event=>event.title),['재량휴업','학교 재량휴일']);
 assert.match(result.warnings[0],/공휴일 1건을 학사일정에서 제외/);
});

test('vacation titles retain their original spelling and parse month and year boundaries',async()=>{
 const {parseScheduleText}=await import('../packages/schedule-import/schedule-extraction.ts');
 const titles=['여름방학 (7/20 - 8/15)','방학 (8/1 - 15)','겨울 방학(12/20- 1/20)','방학(12/20-28년 1/20)','방학 (12/20-1/20)','방학 (12월 20일 - 2028년 1월 20일)'];
 const result=parseScheduleText(titles[0],2027);
 assert.deepEqual(result.events.map(({title,startDate,endDate})=>[title,startDate,endDate]),[[titles[0],'2027-07-20','2027-08-15']]);
 for(const [index,title] of titles.entries()){
  const {events,warnings}=parseScheduleText(title,2027);
  assert.deepEqual(warnings,[]);
  assert.equal(events[0].title,title);
  if(index===1)assert.deepEqual([events[0].startDate,events[0].endDate],['2027-08-01','2027-08-15']);
  if(index>1)assert.deepEqual([events[0].startDate,events[0].endDate],['2027-12-20','2028-01-20']);
 }
 assert.equal(parseScheduleText('방학 (12월 20일 - 2027년 1월 20일)',2026).events[0].endDate,'2027-01-20');
});

test('vacation duration includes the start date and deduplicates equivalent spellings',async()=>{
 const {extractPastedSchedule}=await import('../packages/schedule-import/index.ts');
 const input='7/20 방학 18일\n7/20 방학 시작 18일\n7-20 여름방학 18일\n12/29 겨울방학 5일\n7/20 여름방학식 18일\n7/20~7/22 방학 18일';
 const {events}=await extractPastedSchedule(input,2027);
 assert.deepEqual(events.map(({startDate,endDate,title})=>[startDate,endDate,title]),[
  ['2027-07-20','2027-08-06','방학'],['2027-07-20','2027-08-06','여름방학'],
  ['2027-12-29','2028-01-02','겨울방학'],['2027-07-20','2027-07-20','여름방학식 18일'],
  ['2027-07-20','2027-07-22','방학 18일']
 ]);
});

test('import separates outside dates in both calendar periods while preserving a crossing range',()=>{
 const events=[event('2027-01-05'),event('2027-02-28','2027-03-02'),event('2028-03-01')];
 assert.deepEqual(partitionImportedSchedules(events,2027,3),{inPeriod:[events[1]],outside:[events[0],events[2]]});
 assert.deepEqual(partitionImportedSchedules(events,2027,1),{inPeriod:events.slice(0,2),outside:events.slice(2)});
});

test('shared multipart file contract preserves the 12/14-month split and explicit years',async()=>{
 const {extractScheduleForm}=await import(process.env.SCHEDULE_IMPORT_COMPILED==='1'?'../packages/schedule-import/dist/index.js':'../packages/schedule-import/index.ts');
 const file=new File(['2027-03-02 : 입학식\n2028-02-29 : 졸업식\n2028-03-02 : 개학식\n2028-04-20 : 학교행사\n2028-05-01 : 체육대회\n2027-05-05 : 어린이날'],'schedule.txt',{type:'text/plain'});
 function form(monthCount){const data=new FormData();data.set('year','2027');data.set('startMonth','3');data.set('monthCount',String(monthCount));data.set('file',file);return data;}
 const received=await new Request('https://localhost',{method:'POST',body:form(14)}).formData();
 const result=await extractScheduleForm(received,{apiKey:''});
 assert.equal(result.engineVersion,'0.1.8');
 assert.deepEqual(result.events.map(e=>e.startDate),['2027-03-02','2028-02-29','2028-03-02','2028-04-20','2028-05-01']);
 assert.equal(partitionImportedSchedules(result.events,2027,3,12).inPeriod.length,2);
 assert.equal(partitionImportedSchedules(result.events,2027,3,14).inPeriod.length,4);
 assert.equal(partitionImportedSchedules(result.events,2027,3,14).outside[0].startDate,'2028-05-01');
 assert.deepEqual((await extractScheduleForm(form(12),{apiKey:''})).events.map(e=>e.startDate),result.events.map(e=>e.startDate));
 await assert.rejects(()=>extractScheduleForm(form(25),{apiKey:''}),/달력 기간/);
});
test('shared multipart upload reads a real PDF and retains its explicit date',async()=>{
 const {extractScheduleForm}=await import(process.env.SCHEDULE_IMPORT_COMPILED==='1'?'../packages/schedule-import/dist/index.js':'../packages/schedule-import/index.ts');
 const file=pdfFixture('BT /F1 12 Tf 72 700 Td (2028-04-20 : School event) Tj ET');
 const data=new FormData();data.set('year','2027');data.set('startMonth','3');data.set('monthCount','14');data.set('file',file);
 const result=await extractScheduleForm(await new Request('https://localhost',{method:'POST',body:data}).formData(),{apiKey:''});
 assert.equal(result.events[0].startDate,'2028-04-20');assert.equal(result.events[0].title,'School event');
 assert.equal(partitionImportedSchedules(result.events,2027,3,14).inPeriod.length,1);
});
