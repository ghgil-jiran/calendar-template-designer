import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../apps/designer-studio/calendar-preset-catalog.js';
import '../apps/designer-studio/shared-screen-grid-presentation.js';
import '../apps/designer-studio/shared-screen-mini-calendar.js';
const {resolveAnnualCalendar,renderAnnualCalendarMarkup}=globalThis.ACDLSharedMiniCalendar;
const grid=globalThis.ACDLSharedGridPresentation;
const defaults={year:2027,startMonth:1,weekStart:'sunday',calendarRows:6};
const brand={periodMode:'annual',startMonth:1,columns:4,layoutType:'open-grid',rowsMode:'adaptive',monthLabelStyle:'english-only',showAdjacentMonths:false,style:{annualPresentation:'number-led',dateSize:32,weekdaySize:8,dateFontFamily:'Arial'}};
test('annual number style keeps twelve correct months and leap day on next-year cover',()=>{
 for(const yearOffset of [0,1]){
  const e={...brand,yearOffset};const m=resolveAnnualCalendar(e,{},defaults);
  assert.equal(m.months.length,12);assert.equal(m.months[0].year,2027+yearOffset);
  assert.equal(m.months[0].label,'JAN');
  assert.equal(m.months[1].cells.filter(c=>c.month===2).length,yearOffset?29:28);
  const html=renderAnnualCalendarMarkup(m,e);assert.match(html,/annual-number-led/);assert.match(html,/color:#ef3340">1</);
  assert.equal((html.match(/data-month-key=/g)||[]).length,12);
  assert.equal(html,renderAnnualCalendarMarkup(resolveAnnualCalendar(JSON.parse(JSON.stringify(e)),{},defaults),JSON.parse(JSON.stringify(e))));
 }
});
test('three months cross both year boundaries without repeating dates',()=>{
 const e={...brand,periodMode:'three-month',columns:3,style:{...brand.style,currentMonthEmphasis:'current'}};
 for(const [month,expected] of [[1,['2026-12','2027-01','2027-02']],[12,['2027-11','2027-12','2028-01']]]){
  const m=resolveAnnualCalendar(e,{calendarYear:2027,calendarMonth:month},defaults);
  assert.deepEqual(m.months.map(x=>x.year+'-'+String(x.month).padStart(2,'0')),expected);
  assert.equal(m.months.filter(x=>x.current).length,1);
  assert.match(renderAnnualCalendarMarkup(m,e),/annual-current-month/);
 }
});
test('new grid is opt-in and persisted visual options round trip without replacing old grid style',()=>{
 for(const style of ['boxed','number-led','number-led-english'])assert.equal(grid.resolve(style).kind,style);
 assert.equal(globalThis.ACDLCalendarPresetCatalog.resolvePresentation({}).gridStyle,'boxed');
 const a=grid.normalizeAppearance({dateFitPercent:94,watermarkFont:'Arial',watermarkOpacity:15,watermarkColor:'#aaaaaa'});
 const vars=grid.appearanceVariables(JSON.parse(JSON.stringify(a)));
 assert.equal(vars['--calendar-date-fit'],.94);assert.equal(vars['--calendar-watermark-font'],'Arial');assert.equal(vars['--calendar-watermark-opacity'],'0.15');
 const legacy=resolveAnnualCalendar({columns:4},{},defaults);
 assert.equal(legacy.months.length,12);assert.equal(legacy.layout,'individual-month-boxes');assert.doesNotMatch(renderAnnualCalendarMarkup(legacy,{}),/annual-number-led/);
});

test('watermark width honors ink overhang rather than letter count',()=>{
 assert.equal(grid.watermarkInkWidth({width:500,actualBoundingBoxLeft:0,actualBoundingBoxRight:500}),5);
 assert.equal(grid.watermarkInkWidth({width:500,actualBoundingBoxLeft:10,actualBoundingBoxRight:520}),5.4);
 assert.equal(grid.watermarkInkWidth({width:500}),5);
});
