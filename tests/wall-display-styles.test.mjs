import {measuredMonth,withCss} from './helpers/wall-month-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/wall-calendar-policy.js';
import '../apps/designer-studio/calendar-domain-bridge.js';
import '../apps/designer-studio/shared-screen-schedule.js';
import '../apps/designer-studio/project-document.js';
import '../apps/designer-studio/calendar-type-domain.js';
import '../apps/designer-studio/poster-one-page-sample.js';
import '../apps/designer-studio/poster-two-page-sample.js';
import '../apps/designer-studio/shared-screen-calendar-annotations.js';
import '../apps/designer-studio/shared-screen-mini-calendar.js';
const wall=ACDLWallCalendar,mini=ACDLSharedMiniCalendar;
function model(){const p=ACDLPosterTwoPageSample.create({}),page=p.book.pageInstances[0],item=p.book.elementsByPage[page.id].find(e=>e.academicPoster);return {p,page,item};}
const html=({p,page,item})=>wall.render(mini.resolveAnnualCalendar(item,page,p.settings),item,p);
test('display presets retain physical typography, reference flags, geometry and both pages month bindings',()=>{
 const {p,item}=model(),before=structuredClone(p);const value={...wall.resolve(item,p),datePt:17,listPt:9,includeLunar:true,includeSolarTerms:true};
 for(const name of Object.keys(wall.presets)){const next=wall.preset(value,name);assert.equal(next.datePt,17);assert.equal(next.listPt,9);assert.equal(next.includeLunar,true);assert.equal(next.includeSolarTerms,true);assert.equal(wall.presetName(next,wall.onePageStyles[name]?.columns),name);wall.apply(p,item,next,{allPages:true});}
 assert.deepEqual(p.book.pageInstances,before.book.pageInstances);assert.deepEqual(p.book.events,before.book.events);for(const page of p.book.pageInstances){const a=p.book.elementsByPage[page.id].find(e=>e.academicPoster),b=before.book.elementsByPage[page.id].find(e=>e.academicPoster);for(const key of ['id','x','y','width','height','posterMonthOffset','monthCount'])assert.equal(a[key],b[key]);}
});
test('weekday order and date columns agree for every displayed month and both week starts',()=>{
 const {p,page,item}=model();for(const weekStart of ['sunday','monday']){p.settings.weekStart=weekStart;for(const pg of p.book.pageInstances){const calendar=p.book.elementsByPage[pg.id].find(e=>e.academicPoster),annual=mini.resolveAnnualCalendar(calendar,pg,p.settings);for(const month of annual.months){const offset=weekStart==='monday'?1:0;for(const [i,day] of month.cells.entries()){assert.equal((i%7+offset)%7,new Date(day.date+'T00:00:00Z').getUTCDay());}assert.equal(month.cells.filter(d=>d.month===month.month).length,new Date(Date.UTC(month.year,month.month,0)).getUTCDate());}}}
});
test('date-only month centers numbers; schedule style retains the date-side reference layout',()=>{
 const m=model();m.item.wallCalendarSettings=wall.preset(wall.resolve(m.item,m.p),'minimal');assert.match(html(m),/justify-content:center/);assert.doesNotMatch(html(m),/overflow:hidden/);m.item.wallCalendarSettings=wall.preset(m.item.wallCalendarSettings,'schedule');assert.match(html(m),/justify-content:flex-start/);
});
test('list groups preserve all events once in date order, with aligned dates and vertical column flow',()=>{
 const m=model();m.item.wallCalendarSettings={schedulePlacement:'list',referencePlacement:'list',listLayout:'three'};m.p.book.events=[{id:'s2',title:'후행 학교 일정',startDate:'2027-03-12',endDate:'2027-03-14'},{id:'s1',title:'선행 학교 일정',startDate:'2027-03-02',endDate:'2027-03-02'},{id:'h',title:'공휴일 테스트',category:'holiday',startDate:'2027-03-01',endDate:'2027-03-01'}];const out=html(m);for(const id of ['s1','s2','h'])assert.equal(out.split('data-poster-list-event="'+id+'"').length-1,1);assert.ok(out.indexOf('선행 학교 일정')<out.indexOf('후행 학교 일정'));assert.match(out,/학교 일정/);assert.match(out,/공휴일·기념일/);assert.match(out,/column-count:3/);assert.match(out,/column-fill:balance/);assert.match(out,/12–14/);
});
test('automatic list columns compare measured wrapped heights and retain every entry',()=>withCss(()=>{
 const f=measuredMonth({two:230,three:204});wall.fit(f.scope);assert.equal(f.list.dataset.wallResolvedColumns,'3');
 const tied=measuredMonth({two:230,three:230});wall.fit(tied.scope);assert.equal(tied.list.dataset.wallResolvedColumns,'1');
 tied.list.dataset.wallListLayout='three';wall.fit(tied.scope);assert.equal(tied.list.dataset.wallResolvedColumns,'3');
}));
test('customer display changes cannot alter sizes or reference inclusion flags',()=>{for(const name of Object.keys(wall.presets))assert.deepEqual(wall.validateCustomer(wall.presets[name]),wall.presets[name]);assert.deepEqual(wall.validateCustomer({listLayout:'three',titleStyle:'underline',weekdayFormat:'english'}),{listLayout:'three',titleStyle:'underline',weekdayFormat:'english'});assert.throws(()=>wall.validateCustomer({listLayout:'four'}));assert.throws(()=>wall.validateCustomer({includeLunar:true}));assert.throws(()=>wall.validateCustomer({datePt:4}));});

test('wall schedules keep their configured size and draw column rules only when enabled',()=>{
 const fixture=model(),{p,item}=fixture;
 p.book.events=[{id:'wall-options',title:'개학식',startDate:'2027-03-02',endDate:'2027-03-02'}];
 item.wallCalendarSettings={schedulePlacement:'list',listLayout:'two',listColumnColors:true};
 assert.match(html(fixture),/data-wall-list-columns style="[^"]*column-rule:/);
 item.wallCalendarSettings={schedulePlacement:'cells',scheduleDisplayMode:'text',eventPt:11};
 const markup=html(fixture);
 const cell=markup.match(/data-wall-cell-event style="[^"]+"/)?.[0];
 assert.ok(cell);
 assert.ok(cell.includes(100*(11*25.4/72)/wall.geometry(p,item).width+'cqw'),cell);
 assert.doesNotMatch(markup,/column-rule:/);
});

test('poster switches holiday label placement while retaining the substitute holiday date color',()=>{
 const fixture=model(),{p,item}=fixture;
 p.book.calendarReference={years:{2027:{public_holiday:{items:[{date:'2027-03-02',name:'대체공휴일',isHoliday:true}]}}}};
 const monthOptions=fixture.item.wallMonthOverrides={3:{scheduleHolidays:true}};
 item.wallCalendarSettings={scheduleHolidays:false,schedulePlacement:'list',referencePlacement:'list'};
 assert.match(html(fixture),/data-poster-list-event="ref.public_holiday.2027-03-02.대체공휴일"/);
 item.wallCalendarSettings={...wall.presets['poster-cells'],scheduleHolidays:true,schedulePt:3};
 delete monthOptions[3];
 const markup=html(fixture);
 assert.match(markup,/data-poster-date="2027-03-02"[^>]*>[\s\S]*?color:#d92d20">2<\/b>[\s\S]*?대체공휴일[\s\S]*?data-wall-cell-text style="[^"]*margin-top:auto/);
 assert.doesNotMatch(markup,/data-poster-list-event="ref.public_holiday.2027-03-02/);
 item.wallCalendarSettings.scheduleHolidays=false;
 const hidden=html(fixture);
 assert.doesNotMatch(hidden,/대체공휴일/);
 assert.match(hidden,/data-poster-date="2027-03-02"[^>]*>[\s\S]*?color:#d92d20">2<\/b>/);
 assert.deepEqual(wall.validateCustomer({schedulePt:3}),{schedulePt:3});
});

test('boxed weekday bands extend the date grid edges with the same month color',()=>{
 const m=model();
 m.item.wallCalendarSettings={showWeekdays:true,gridStyle:'boxed',titlePalette:['#f08349','#318267'],titleColorMode:'month'};
 const monthMarkup=()=>html(m).split('data-poster-month=').slice(1);
 const weekdayStyles=markup=>markup.match(/data-wall-weekdays[^>]*>(.*?)<\/div>/)?.[1]||'';
 const months=monthMarkup();
 assert.ok(months.length>1);
 for(const [index,month] of months.entries()){
  const color=index%2===0?'#f08349':'#318267';
  const dateBorder=month.match(/data-wall-grid[^]*?border-left:([^;]+);/)?.[1];
  assert.ok(dateBorder?.endsWith(' solid '+color),dateBorder);
  for(const edge of ['left','right']){
   assert.ok(weekdayStyles(month).includes('border-'+edge+':'+dateBorder+';'));
   assert.equal(weekdayStyles(month).split('border-'+edge+':').length,2);
  }
 }
 m.item.wallCalendarSettings.gridStyle='horizontal-sides';
 for(const month of monthMarkup()){
  const weekday=weekdayStyles(month);
  assert.match(weekday,/data-wall-grid-edge="left"[^>]*fill=/);
  assert.match(weekday,/data-wall-grid-edge="right"[^>]*fill=/);
  assert.equal((weekday.match(/data-wall-grid-edge=/g)||[]).length,2);
  assert.doesNotMatch(month,/linear-gradient/);
  assert.match(month,/data-wall-grid-edge="top"[^>]*height:[^"]+/);
 }
 m.item.wallCalendarSettings.gridStyle='none';
 for(const month of monthMarkup())assert.doesNotMatch(weekdayStyles(month),/border-(left|right):/);
});

test('poster months draw one continuous bottom edge and retain internal split-week lines',()=>{
 const m=model();
 for(const weekRows of ['six','split-five']){
  for(const style of ['boxed','horizontal-sides','horizontal','none']){
   m.item.wallCalendarSettings={weekRows,gridStyle:style,lineMm:.08,gridColor:'#318267'};
   const months=html(m).split('data-poster-month=').slice(1);
   assert.ok(months.length);
   for(const month of months){
    assert.equal((month.match(/data-wall-grid-bottom /g)||[]).length,style==='none'?0:1);
    assert.doesNotMatch(month,/data-wall-grid-edge="bottom"|border-bottom:[^;"]+ solid #318267/);
    if(style!=='none'){
     assert.match(month,/data-wall-grid-bottom[^>]*viewBox="0 0 1 1" preserveAspectRatio="none"[^>]*width:100%;[^>]*height:[^;]+cqw[^>]*><rect width="1" height="1" fill="#318267"/);
     assert.match(month,/data-wall-grid-edge="top"/);
    }
   }
  }
 }
});

test('regular poster grids use the same resolved CSS border for the bottom and inner rules',()=>{
 const m=model();
 for(const weekRows of ['six','split-five']){
  for(const lineMm of [.1,.18,.3]){
   m.item.wallCalendarSettings={weekRows,lineMm,gridStyle:'boxed',gridColor:'#318267',boxStyle:'plain'};
   for(const month of html(m).split('data-poster-month=').slice(1)){
    const inside=month.match(/data-poster-date="[^"]+"[^>]*border-top:([^;"]+)/)?.[1];
    const bottom=month.match(/<div data-wall-grid-bottom[^>]*border-bottom:([^;"]+)/)?.[1];
    assert.ok(inside?.endsWith(' solid #318267'));
    assert.equal(bottom,inside);
    assert.equal((month.match(/border-bottom:[^;"]+ solid #318267/g)||[]).length,1);
   }
  }
 }
});

test('poster title overrides survive common updates and saved data reload',()=>{
 const {p,item}=model();
 const otherPage=p.book.pageInstances[1];
 const other=p.book.elementsByPage[otherPage.id].find(e=>e.academicPoster);
 const titles={titleNumberPt:31,titleEnglishPt:17,titleNumberColor:'#127899',titleEnglishColor:'#444444'};
 wall.apply(p,item,{...wall.resolve(item,p),...titles},{month:4,changedSettings:Object.keys(titles)});
 assert.deepEqual({...item.wallMonthOverrides['4']},titles);
 assert.equal(other.wallMonthOverrides?.['4'],undefined);
 wall.apply(p,item,{...wall.resolve(item,p),titleNumberPt:22,titleEnglishPt:14},{
  allPages:true,changedSettings:['titleNumberPt','titleEnglishPt']
 });
 const saved=JSON.parse(JSON.stringify(p));
 const reopened=saved.book.elementsByPage[p.book.pageInstances[0].id].find(e=>e.academicPoster);
 assert.equal(wall.resolve(reopened,saved,4).titleNumberPt,31);
 assert.equal(wall.resolve(reopened,saved,4).titleEnglishPt,17);
 assert.equal(wall.resolve(reopened,saved,5).titleNumberPt,22);
 assert.equal(wall.resolve(other,p,10).titleEnglishPt,14);
 wall.apply(p,item,{...wall.resolve(item,p,4),titleNumberColor:undefined},{month:4,changedSettings:['titleNumberColor']});
 assert.equal(item.wallMonthOverrides['4'].titleNumberColor,undefined);
 assert.equal(item.wallMonthOverrides['4'].titleEnglishColor,'#444444');
 wall.apply(p,item,wall.resolve(item,p),{resetMonths:true});
 assert.equal(item.wallMonthOverrides,undefined);
});
