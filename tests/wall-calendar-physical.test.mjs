import '../apps/designer-studio/calendar-domain-bridge.js';
import '../apps/designer-studio/shared-screen-schedule.js';
import test from 'node:test';import assert from 'node:assert/strict';
import '../apps/designer-studio/wall-calendar-policy.js';import '../apps/designer-studio/project-document.js';import '../apps/designer-studio/calendar-type-domain.js';import '../apps/designer-studio/poster-one-page-sample.js';import '../apps/designer-studio/poster-two-page-sample.js';import '../apps/designer-studio/shared-screen-calendar-annotations.js';import '../apps/designer-studio/shared-screen-mini-calendar.js';
const wall=globalThis.ACDLWallCalendar,mini=globalThis.ACDLSharedMiniCalendar,grid=(p,index=0)=>p.book.elementsByPage[p.book.pageInstances[index].id].find(e=>e.academicPoster),html=(p,e=grid(p))=>mini.renderPosterCalendarMarkup(mini.resolveAnnualCalendar(e,p.book.pageInstances[0],p.settings),e,p);
test('A2 12-month geometry is physical and typography remains the same printed pt when the frame changes',()=>{const p=globalThis.ACDLPosterOnePageSample.create({}),g=grid(p),m=wall.geometry(p,g);assert.ok(m.dayWidth>16&&m.dayWidth<19);assert.ok(m.monthHeight>100);const font=Number(html(p).match(/<b style="font-size:([\d.]+)cqw/)[1]);assert.ok(Math.abs(font/100*m.width*72/25.4-12)<.001);g.width=80;const next=Number(html(p).match(/<b style="font-size:([\d.]+)cqw/)[1]);assert.ok(Math.abs(next/100*wall.geometry(p,g).width*72/25.4-12)<.001);});
test('school ranges appear once per affected month in list mode and holidays remain in their dates; six weeks retain all dates',()=>{const p=globalThis.ACDLPosterOnePageSample.create({});p.book.events=[{id:'period',title:'시험 기간',startDate:'2027-03-30',endDate:'2027-04-03',category:'school'},{id:'public',title:'공휴일',startDate:'2027-03-01',endDate:'2027-03-01',category:'holiday'}];const out=html(p);assert.equal((out.match(/data-poster-list-event="period"/g)||[]).length,2);assert.equal((out.match(/시험 기간/g)||[]).length,2);assert.match(out,/data-reference-kind="holidays"/);assert.ok(mini.resolveAnnualCalendar(grid(p),p.book.pageInstances[0],p.settings).months.every(m=>m.rows===6));assert.match(out,/2028-02-29/);});
test('month overrides and shared application preserve both page month offsets, ids, geometry and academic rollover',()=>{const p=globalThis.ACDLPosterTwoPageSample.create({}),before=structuredClone(p.book.pageInstances),e=grid(p),other=structuredClone(grid(p,1));wall.apply(p,e,{...wall.resolve(e,p),datePt:14},{month:3,allPages:true});assert.equal(grid(p).wallMonthOverrides['3'].datePt,14);assert.equal(wall.resolve(e,p,4).datePt,12);wall.apply(p,e,{datePt:13},{allPages:true});assert.deepEqual(p.book.pageInstances,before);for(const k of ['id','x','y','width','height','posterMonthOffset','monthCount'])assert.deepEqual(grid(p,1)[k],other[k]);const months=mini.resolveAnnualCalendar(grid(p,1),p.book.pageInstances[1],p.settings).months;assert.equal(months.at(-1).year,2028);assert.equal(months.at(-1).month,2);});
test('type snapshots retain wall defaults and customer patch allows display only',()=>{const d=globalThis.ACDLCalendarTypeDomain.normalize({...globalThis.ACDLCalendarTypeDomain.definition('poster-standard'),wallCalendarDefaults:{datePt:15}});assert.equal(globalThis.ACDLCalendarTypeDomain.snapshot(d).definition.wallCalendarDefaults.datePt,15);assert.deepEqual(wall.validateCustomer({gridStyle:'boxed',showWeekdays:false}),{gridStyle:'boxed',showWeekdays:false});assert.throws(()=>wall.validateCustomer({datePt:4}));assert.throws(()=>wall.validateCustomer({gridStyle:'bad'}));});

test('date-cell range event is not duplicated on its start date and physical units use the calendar frame container',()=>{const p=globalThis.ACDLPosterOnePageSample.create({});const e=grid(p);e.wallCalendarSettings={schedulePlacement:'cells'};p.book.events=[{id:'range',title:'고유시험',startDate:'2027-03-30',endDate:'2027-03-31',category:'school'}];const out=html(p);assert.equal((out.match(/고유시험/g)||[]).length,2);assert.match(out,/container-type:size/);});

test('wall default separates school and public lists while retaining reference filters',()=>{const p=globalThis.ACDLPosterOnePageSample.create({});p.book.events=[{id:'school',title:'학교행사',startDate:'2027-03-04',endDate:'2027-03-04',category:'school'}];p.book.calendarReference={years:{2027:{public_holiday:{items:[{date:'2027-03-01',name:'휴일명',isHoliday:true}]},anniversary:{items:[{date:'2027-03-02',name:'기념일명'}]},solar_term:{items:[{date:'2027-03-03',name:'절기명'}]},lunar:{items:[{date:'2027-03-05',name:'음력명'}]}}}};const out=html(p),firstMonth=out.split('data-poster-month="2027-04"')[0],gridOnly=firstMonth.split('class="academic-poster-month-list"')[0];assert.ok(!gridOnly.includes('휴일명')&&!gridOnly.includes('기념일명')&&!gridOnly.includes('학교행사'));assert.equal((out.match(/>휴일명<\/span>/g)||[]).length,1);assert.equal((out.match(/>기념일명<\/span>/g)||[]).length,1);assert.ok(!out.includes('절기명')&&!out.includes('음력명'));assert.ok(out.indexOf('학교 일정')<out.indexOf('학교행사'));assert.ok(out.indexOf('공휴일·기념일')<out.indexOf('휴일명'));assert.ok(out.indexOf('휴일명')<out.indexOf('기념일명'));grid(p).wallCalendarSettings={...grid(p).wallCalendarSettings,listGrouping:'merged'};const merged=html(p);assert.ok(merged.indexOf('휴일명')<merged.indexOf('기념일명')&&merged.indexOf('기념일명')<merged.indexOf('학교행사'));p.settings.calendarData.includeSolarTerms=true;p.settings.calendarData.includeLunar=true;assert.match(html(p),/절기명/);assert.match(html(p),/음력명/);p.settings.calendarData.includeHolidays=false;assert.ok(!html(p).includes('휴일명'));assert.match(html(p),/data-poster-date="2027-03-01"[\s\S]*?color:#d92d20/);});
test('lunar selection is the same cached reference set used by the basic calendar, with no extra wall filtering',()=>{const p=globalThis.ACDLPosterOnePageSample.create({});p.settings.calendarData.includeLunar=true;p.book.calendarReference={years:{2027:{lunar:{items:[{date:'2027-03-04',name:'음력 1.25'},{date:'2027-03-10',name:'음력 2.1'}]}}}};const out=html(p);assert.equal((out.match(/data-reference-kind="lunars"/g)||[]).length,2);assert.equal((out.match(/>음력 1\.25<\/span>/g)||[]).length,1);assert.equal((out.match(/>음력 2\.1<\/span>/g)||[]).length,1);});

test('wall range bars use desk segmentation, preserve cross-month dates and survive reopen',()=>{const p=globalThis.ACDLPosterOnePageSample.create({}),e=grid(p);e.wallCalendarSettings={schedulePlacement:'cells',rangeMode:'bars',rangeLabelMode:'continued',eventPt:5.5};p.book.events=[{id:'range',title:'기간시험',startDate:'2027-03-30',endDate:'2027-04-07',category:'school'}];const before=structuredClone(p.book.events),out=html(JSON.parse(JSON.stringify(p)));assert.match(out,/data-wall-range/);assert.match(out,/기간시험 · 계속/);assert.doesNotMatch(out,/data-wall-hidden-ranges/);assert.deepEqual(p.book.events,before);const expected=ACDLCalendarDomain.buildCalendarScheduleLanes(2027,3,p.book.events,'sunday',6).segments.length+ACDLCalendarDomain.buildCalendarScheduleLanes(2027,4,p.book.events,'sunday',6).segments.length;assert.equal((out.match(/data-wall-range /g)||[]).length,expected);});
test('range lane capacity never silently omits print content',()=>{const p=globalThis.ACDLPosterOnePageSample.create({}),e=grid(p);e.wallCalendarSettings={schedulePlacement:'cells',rangeMode:'bars'};p.book.events=Array.from({length:12},(_,i)=>({id:'r'+i,title:'겹침'+i,startDate:'2027-03-02',endDate:'2027-03-05',category:'school'}));assert.match(html(p),/data-wall-hidden-ranges/);});

test('poster column dividers preserve legacy colors, follow columns, and validate customer styles',()=>{
 const p=globalThis.ACDLPosterOnePageSample.create({}),e=grid(p);
 e.columns=3;
 e.wallCalendarSettings={...e.wallCalendarSettings,columnDividerMm:.4,columnDividerColor:'#123456'};
 const legacy=html(p);
 assert.equal((legacy.match(/data-wall-column-divider/g)||[]).length,2);
 assert.match(legacy,/opacity:1;background:#123456/);
 const patch={columnDividerMm:.4,columnDividerColor:'#123456',columnDividerStyle:'dashed',columnDividerOpacity:45};
 assert.deepEqual(wall.validateCustomer(patch),patch);
 assert.throws(()=>wall.validateCustomer({columnDividerOpacity:101}));
 assert.throws(()=>wall.validateCustomer({columnDividerStyle:'invalid'}));
 wall.apply(p,e,{...wall.resolve(e,p),...patch},{month:3});
 assert.equal(e.wallMonthOverrides['3'].columnDividerStyle,undefined);
 wall.apply(p,e,{...wall.resolve(e,p),...patch});
 assert.match(html(p),/opacity:0\.45;background:repeating-linear-gradient/);
 e.wallCalendarSettings.columnDividerMm=0;
 assert.doesNotMatch(html(p),/data-wall-column-divider/);
});

test('horizontal and vertical dividers toggle independently and retain their styles',()=>{
 const p=ACDLPosterOnePageSample.create({}),e=grid(p);
 e.columns=3;
 e.wallCalendarSettings={...e.wallCalendarSettings,columnDividerMm:.6,columnDividerColor:'#123456'};
 const count=(markup,axis)=>(markup.match(new RegExp('data-wall-'+axis+'-divider','g'))||[]).length;
 assert.equal(count(html(p),'column'),2);
 assert.equal(count(html(p),'row'),0);
 const patch={columnDividerEnabled:false,rowDividerEnabled:true,rowDividerMm:.4,rowDividerColor:'#abcdef'};
 wall.apply(p,e,{...wall.resolve(e,p),...wall.validateCustomer(patch)},{changedSettings:Object.keys(patch)});
 const reopened=JSON.parse(JSON.stringify(p)),out=html(reopened);
 assert.equal(count(out,'column'),0);
 assert.equal(count(out,'row'),3);
 assert.equal(wall.resolve(grid(reopened),reopened).columnDividerColor,'#123456');
 assert.match(out,/data-wall-row-divider[^>]*background:#abcdef/);
});

test('G keeps the schedule mode common and shows the next year on the correct face',()=>{
 const p=ACDLPosterTwoPageSample.create({}),e=grid(p,1);
 p.template.metadata.name='2027학년도 · 벽보형 샘플 G · 검토용';
 p.settings.startMonth=8;
 e.wallCalendarSettings={...e.wallCalendarSettings,scheduleDisplayMode:'line'};
 e.wallMonthOverrides={'2':{scheduleDisplayMode:'text',schedulePt:7}};
 assert.equal(wall.resolve(e,p,2).scheduleDisplayMode,'line');
 assert.equal(wall.resolve(e,p,2).schedulePt,7);
 assert.equal(e.wallMonthOverrides['2'].scheduleDisplayMode,'text');
 const annual=mini.resolveAnnualCalendar(e,p.book.pageInstances[1],p.settings);
 assert.equal(annual.months[0].year,2028);
 assert.ok(annual.months.every(m=>m.transition));
});
