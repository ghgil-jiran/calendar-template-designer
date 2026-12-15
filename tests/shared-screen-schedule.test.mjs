import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../apps/designer-studio/shared-screen-schedule.js', import.meta.url), 'utf8');
const sandbox = { globalThis: {} };
runInNewContext(source, sandbox);
const { resolveYearScheduleEvents, renderYearScheduleMarkup } = sandbox.globalThis.ACDLSharedSchedule;

test('yearly schedule uses authored monthly cards, full dates, and no extra title', () => {
  const events = [
    { startDate: '2027-03-03', endDate: '2027-03-04', title: '<개학식>' },
    { startDate: '2027-04-29', endDate: '2027-05-02', title: '연속 일정' },
  ];
  const options = { startMonth: 3, scheduleLayoutType: 'schedule-month-cards', showEndDate: true };
  const html = renderYearScheduleMarkup(resolveYearScheduleEvents(events, options, 2027), options, 2027);
  assert.equal((html.match(/class="academic-month-card"/g) || []).length, 12);
  assert.match(html, /03\.03–03\.04/);
  assert.match(html, /04\.29–05\.02/);
  assert.match(html, /&lt;개학식&gt;/);
  assert.doesNotMatch(html, /전체 학사일정/);
  assert.match(html, /2월 <small>2028<\/small>/);
});

test('lined annual layout shares one column/row/font setting and retains monthly notes and connected events',()=>{
 const opts={startMonth:3,columns:3,scheduleLayoutType:'schedule-lined-grid',style:{scheduleRowsPerMonth:4,scheduleMonthNotes:{3:'학교 일정 <메모>'},monthLabelStyle:'number-en',fontFamily:'Noto Serif KR',titleSize:18,noteSize:12}};
 const data=[{startDate:'2027-03-05',title:'개학식'},{startDate:'2028-01-02',title:'다음 해 일정'}];
 const html=renderYearScheduleMarkup(resolveYearScheduleEvents(data,opts,2027),opts,2027);
 assert.equal((html.match(/class="academic-lined-row"/g)||[]).length,48);
 assert.equal((html.match(/academic-lined-card/g)||[]).length,12);
 assert.match(html,/repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(html,/3월 MAR/);
 assert.match(html,/1월 JAN · 2028/);
 assert.match(html,/학교 일정 &lt;메모&gt;/);
 assert.match(html,/개학식/);assert.match(html,/다음 해 일정/);
 assert.match(html,/font-family:Noto Serif KR/);
});
