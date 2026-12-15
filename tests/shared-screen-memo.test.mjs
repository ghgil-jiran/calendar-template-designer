import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../apps/designer-studio/shared-screen-memo.js', import.meta.url), 'utf8');
const sandbox = { globalThis: {} };
runInNewContext(source, sandbox);
const { renderChecklist, resolveYearlyPlan, renderYearlyPlan, version } = sandbox.globalThis.ACDLSharedMemo;

test('checklist preserves editor rows and escapes user supplied text', () => {
  assert.equal(version, '0.1.0-preview.1');
  const html = renderChecklist({ title: '<img src=x onerror=alert(1)>', itemCount: 9 });
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img/);
  assert.equal((html.match(/class="planner-check-row"/g) || []).length, 9);
  assert.match(html, /grid-template-rows:auto repeat\(9,1fr\)/);
  assert.equal((renderChecklist({ itemCount: 999 }).match(/class="planner-check-row"/g) || []).length, 20);
});

test('yearly plan keeps twelve months and the authored card or group layout', () => {
  for (const [layout, groupSize] of [
    ['yearly-open-grid', 0], ['yearly-month-cards', 0],
    ['yearly-vertical-groups', 3], ['yearly-horizontal-groups', 4],
  ]) {
    const model = resolveYearlyPlan({ title: '<Yearly Plan>', baseYear: 2027, startMonth: 3,
      yearlyLayoutType: layout, yearlyGroupSize: groupSize, linesPerMonth: 4 }, 2027);
    const html = renderYearlyPlan(model);
    assert.match(html, /3 MAR/);
    assert.match(html, /2 FEB · 2028/);
    assert.match(html, /&lt;Yearly Plan&gt;/);
    assert.equal((html.match(/<section>/g) || []).length, 12);
    assert.equal((html.match(/class="yearly-plan-group"/g) || []).length, groupSize ? 12 / groupSize : 0);
    assert.match(html, new RegExp(`yearly-layout-${layout}`));
  }
});

test('structured annual grid keeps one rendering with academic year and editable lines',()=>{
 const {renderStructuredYearlyPlan,annualPlannerStyles}=sandbox.globalThis.ACDLSharedMemo;
 for(const [yearlyLayoutType] of annualPlannerStyles){
  const e={memoLayout:'yearly-grid',yearlyLayoutType,yearlyColumns:4,linesPerMonth:3,hideTitle:true,style:{structuredPlanner:true,fontSize:12,fontFamily:'Georgia',lineColor:'#123456'}};
  const html=renderStructuredYearlyPlan(e,{year:2027,startMonth:3});
  assert.match(html,/3 MAR/);assert.match(html,/2 FEB · 2028/);assert.match(html,/Georgia/);assert.match(html,/#123456/);
  assert.equal((html.match(/<path /g)||[]).length,36);
 }
});
test('six structured monthly styles reflow leap-year dates, labels and lines safely',()=>{
 const {renderMonthlyScheduler,plannerStyles}=sandbox.globalThis.ACDLSharedMemo;
 const feb={calendarYear:2028,calendarMonth:2},apr={calendarYear:2027,calendarMonth:4};
 for(const [schedulerPreset] of plannerStyles){
  const e={memoLayout:'monthly-scheduler',hideTitle:true,style:{schedulerPreset,plannerLines:3,fontFamily:'Georgia',fontSize:12,schedulerLabels:['<script>','두 번째'],lineColor:'#123456'}};
  const html=renderMonthlyScheduler(e,feb,{weekStart:'monday'});
  assert.match(html,/data-memo-layout="monthly-scheduler"/);assert.match(html,/Georgia/);assert.doesNotMatch(html,/<script>/);
  if(['date-grid','member-lanes','daily-notes'].includes(schedulerPreset)){
   assert.equal((html.match(/data-plan-date=/g)||[]).length,29);
   assert.equal((renderMonthlyScheduler(e,apr).match(/data-plan-date=/g)||[]).length,30);
  }
  if(['weekly-bands','time-blocks'].includes(schedulerPreset))assert.match(html,/1~6일/);
 }
 assert.equal(renderMonthlyScheduler({},{}),'');
});
