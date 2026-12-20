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

test('current month alone receives the authored background; annual and equal layouts do not',()=>{
 const e={...brand,periodMode:'three-month',columns:3,style:{...brand.style,currentMonthEmphasis:'current',currentMonthBackground:'#abc123',currentMonthBackgroundOpacity:40}};
 for(let month=1;month<=12;month++){
  const page={calendarYear:2027,calendarMonth:month};
  const html=renderAnnualCalendarMarkup(resolveAnnualCalendar(e,page,defaults),e);
  assert.equal((html.match(/background-color:rgba\(171,193,35,0\.4\)/g)||[]).length,1);
  assert.match(html,new RegExp('annual-current-month[^>]+data-month-key="2027-'+String(month).padStart(2,'0')+'[^>]+background-color:rgba'));
  assert.doesNotMatch(html,/opacity:\.65/);
  const equal={...e,style:{...e.style,currentMonthEmphasis:'equal'}};
  assert.doesNotMatch(renderAnnualCalendarMarkup(resolveAnnualCalendar(equal,page,defaults),equal),/background-color:rgba/);
 }
 assert.doesNotMatch(renderAnnualCalendarMarkup(resolveAnnualCalendar(brand,{},defaults),brand),/background-color:rgba/);
});

await import('../apps/designer-studio/shared-screen-composition.js');
test('page image opacity persists independently from the underlying solid background and other pages',()=>{
 const p={id:'p',role:'cover'},other={id:'q',role:'cover'};
 const project={productType:{pageSize:{width:260,height:180,unit:'mm'}},template:{resources:{}},book:{pageInstances:[p,other],elementsByPage:{p:[],q:[]}}};
 const model=globalThis.ACDLSharedScreenComposition,asset={id:'asset',src:'data:image/png;base64,AA'};
 for(const opacity of [undefined,0,.35,1,2,-1]){
  model.setPageBackground(project,[p],{mode:'image',color:'#ffffff',opacity},asset);
  const expected=opacity==null?1:Math.max(0,Math.min(1,opacity));
  const copy=JSON.parse(JSON.stringify(project));
  assert.equal(copy.book.pageInstances[0].overrides.pageBackground.opacity,expected);
  const layers=copy.book.elementsByPage.p;
  assert.equal(layers.find(l=>l.type==='image').opacity,expected);
  assert.equal(layers.find(l=>l.type==='shape').opacity,undefined);
  assert.deepEqual(copy.book.elementsByPage.q,[]);
 }
 model.setPageBackground(project,[p],{mode:'original'},null);
 assert.equal(p.overrides.pageBackground,undefined);
 assert.deepEqual(project.book.elementsByPage.p,[]);
});
