import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/calendar-domain-bridge.js';
import '../apps/designer-studio/shared-screen-schedule.js';
import '../apps/designer-studio/shared-screen-mini-calendar.js';
const d=globalThis.ACDLCalendarDomain,mini=globalThis.ACDLSharedMiniCalendar;
const categories=[{id:'exam',color:'#e900a8',priority:80},{id:'qualification',color:'#009750',priority:50},{id:'vacation',color:'#008eac',priority:90},{id:'holiday-custom',color:'#0000ff',priority:100,calendarDisplay:'holiday'}];
const events=[{id:'a',category:'qualification',title:'2학년 과정평가형 산업기사 실기시험(~12.15)',startDate:'2027-11-24',color:'#687894',priority:99},{id:'b',category:'exam',title:'3학년 기말시험',startDate:'2027-11-24',color:'#ff0000',priority:1},{id:'c',category:'vacation',title:'방학',startDate:'2027-11-20',endDate:'2027-11-23',periodDisplay:{excludeSaturday:true,excludeSunday:true,labelAlign:'center'}},{id:'d',category:'other',title:'기타',startDate:'2027-11-25'}];
test('category colors and priority win over stale explicit and imported defaults without altering input',()=>{
 const snapshot=JSON.stringify({events,categories}),actual=d.assignCalendarScheduleColors(events,categories);
 assert.deepEqual(actual.map(e=>e.color),['#009750','#e900a8','#008eac','#687894']);
 assert.deepEqual(actual.slice(0,3).map(e=>e.priority),[50,80,90]);
 assert.equal(JSON.stringify({events,categories}),snapshot);
 const next=JSON.parse(snapshot);next.categories[1].color='#112233';next.categories[1].priority=95;
 assert.equal(d.assignCalendarScheduleColors(next.events,next.categories)[0].color,'#112233');
 assert.equal(d.assignCalendarScheduleColors(next.events,next.categories)[0].priority,95);
 assert.equal(d.assignCalendarScheduleColors(events,[])[1].color,'#ff0000');
});
test('high priority wins the visible lane when schedules overlap; equal priority retains prior order',()=>{
 const actual=d.assignCalendarScheduleColors(events,categories);
 const layout=d.buildCalendarScheduleLanes(2027,11,actual,'sunday',5,1);
 assert.ok(layout.segments.some(s=>s.eventId==='b'));
 assert.ok(!layout.segments.some(s=>s.eventId==='a'));
 assert.equal(layout.hiddenByDate['2027-11-24'],1);
 assert.ok(layout.segments.filter(s=>s.eventId==='c').flatMap(s=>s.visibleDates).every(x=>!['2027-11-20','2027-11-21'].includes(x)));
});
test('holiday and reference presentation remain separate',()=>{
 for(const event of [{category:'holiday'},{category:'holiday-custom'},{category:'exam',reference:true},{category:'exam',referenceKind:'holidays'}])assert.deepEqual(d.scheduleCategoryPresentation(event,categories),{});
});
test('poster resolver uses the same category values and JSON roundtrip preserves sources',()=>{
 const project={settings:{year:2027,startMonth:1,weekStart:'sunday',calendarData:{}},template:{resources:{eventCategories:categories,colorTheme:{accent:'#4777bd'}}},book:{events}};
 const before=JSON.stringify(project),element={academicPoster:true,posterStartMonth:1,monthCount:12};
 const annual=mini.resolveAnnualCalendar(element,{calendarYear:2027},{year:2027});
 const month=mini.resolvePosterMonths(annual,element,project).find(x=>x.month===11);
 assert.equal(month.items.find(x=>x.id==='a').color,'#009750');
 assert.equal(month.items.find(x=>x.id==='b').color,'#e900a8');
 assert.deepEqual(month.days.find(x=>x.date==='2027-11-24').events.map(x=>x.id),['b','a']);
 assert.equal(JSON.stringify(project),before);
 assert.deepEqual(mini.resolvePosterMonths(annual,element,JSON.parse(before)),mini.resolvePosterMonths(annual,element,project));
});

test('date ink is independently resolved by category priority and preserves old data and holiday behavior',()=>{
 const p={template:{resources:{eventCategories:[{id:'school',color:'#445566',priority:30},{id:'closure',color:'#008899',dateColor:'#d92d20',priority:90},{id:'other',color:'#123456',dateColor:'#662299',priority:80},{id:'fake',dateColor:'red',priority:100},{id:'holiday-custom',calendarDisplay:'holiday',dateColor:'#005500',priority:100}]}},book:{events:[{id:'a',category:'closure',startDate:'2027-03-05',endDate:'2027-03-08',periodDisplay:{excludeSaturday:true,excludeSunday:true}},{id:'b',category:'other',startDate:'2027-03-05'},{id:'c',category:'fake',startDate:'2027-03-05'},{id:'d',category:'holiday-custom',startDate:'2027-03-06'},{id:'e',category:'closure',reference:true,startDate:'2027-03-09'},{id:'f',category:'school',startDate:'2027-03-10'}]}};
 const before=JSON.stringify(p);
 assert.equal(d.scheduleDateColor(p,'2027-03-05'), '#d92d20');
 assert.equal(d.scheduleDateColor(p,'2027-03-06'), '#d92d20');
 assert.equal(d.scheduleDateColor(p,'2027-03-05',true),undefined);
 assert.equal(d.scheduleDateColor(p,'2027-03-09'),undefined);
 assert.equal(d.scheduleDateColor(p,'2027-03-10'),undefined);
 assert.equal(d.assignCalendarScheduleColors(p.book.events,p.template.resources.eventCategories)[0].color,'#008899');
 assert.equal(JSON.stringify(p),before);
 assert.equal(d.scheduleDateColor(JSON.parse(before),'2027-03-08'),'#d92d20');
 p.template.resources.eventCategories[2].priority=95;
 assert.equal(d.scheduleDateColor(p,'2027-03-05'),'#662299');
 delete p.template.resources.eventCategories[2].dateColor;
 assert.equal(d.scheduleDateColor(p,'2027-03-05'),'#d92d20');
});

test('date color affects only the date in shared annotations and mini/annual renderers',async()=>{
 await import('../apps/designer-studio/shared-screen-calendar-annotations.js');
 const p={settings:{year:2027,startMonth:3,calendarData:{}},template:{resources:{eventCategories:[{id:'closure',color:'#446688',dateColor:'#b00011',priority:90}]}},book:{events:[{id:'a',title:'자율휴업일',category:'closure',startDate:'2027-03-05'}]}};
 const anno=globalThis.ACDLSharedCalendarAnnotations;
 const render=holiday=>anno.render({day:5,weekday:5,isHoliday:holiday,dateInk:d.scheduleDateColor(p,'2027-03-05',holiday),refs:{solarTerms:[{name:'절기'}]},style:{layout:'basic-1',fontSize:6}});
 assert.match(render(false),/class="day ann-date" style="color:#b00011!important">5/);
 assert.doesNotMatch(render(false),/color:#b00011[^>]*>절기/);
 assert.doesNotMatch(render(true),/#b00011/);
 const model=mini.resolveAnnualCalendar({baseYear:2027,startMonth:3,monthCount:1},{calendarYear:2027},{year:2027});
 assert.match(mini.renderAnnualCalendarMarkup(model,{}, {project:p}),/data-date="2027-03-05" style="color:#b00011">5/);
 const html=mini.renderMiniCalendarMarkup({...model.months[0],showAdjacentMonths:true,showWeekdayHeader:true},{project:p});
 assert.match(html,/color:#b00011!important">5<\/span>/);
});

test('individual date color wins over holiday and category; Nov 1–3 and Saturday 20, roundtrip',async()=>{
 const p={settings:{year:2027,startMonth:3,calendarData:{}},template:{masters:{calendar:{calendarLayout:{gridAppearance:{dateColor:'#222222',sundayColor:'#cc2222',saturdayColor:'#2459c4'}}}},resources:{eventCategories:[{id:'closure',priority:90,color:'#008899',dateColor:'#123456'},{id:'school',priority:70,color:'#776655'}]}},book:{events:[{id:'a',title:'학교 자율휴업일',category:'closure',startDate:'2027-11-01',endDate:'2027-11-03',dateColorOverride:'sunday'},{id:'b',title:'학교 등교일',category:'school',startDate:'2027-11-20',endDate:'2027-11-20',dateColorOverride:'weekday'}]}};
 const before=JSON.stringify(p), restored=JSON.parse(before);
 for(const date of ['2027-11-01','2027-11-02','2027-11-03'])assert.equal(d.scheduleDateColor(restored,date,true),'#cc2222');
 assert.equal(d.scheduleDateColor(restored,'2027-11-20',false),'#222222');
 assert.equal(d.scheduleDateColor(restored,'2027-11-21'),undefined);
 assert.equal(d.scheduleDateColor(restored,'2027-11-20',true,{weekday:'#111111'}),'#111111');
 const anno=globalThis.ACDLSharedCalendarAnnotations;
 assert.match(anno.render({day:20,weekday:6,isHoliday:true,dateInk:'#222222',refs:{holidays:[{name:'공휴일'}]},style:{layout:'basic-1',fontSize:6}}),/class="day ann-date" style="color:#222222!important">20/);
 const model=mini.resolveAnnualCalendar({baseYear:2027,startMonth:11,monthCount:1},{calendarYear:2027},{year:2027});
 const html=mini.renderAnnualCalendarMarkup(model,{style:{dateColor:'#222222',sunday:'#cc2222'}},{project:restored});
 assert.match(html,/data-date="2027-11-20" style="[^"]*color:#222222">20/);
 for(const day of [1,2,3])assert.ok(html.includes('data-date="2027-11-0'+day+'" style="color:#cc2222">'+day));
 const miniHtml=mini.renderMiniCalendarMarkup({...model.months[0],showAdjacentMonths:true,showWeekdayHeader:true},{project:restored,style:{dateColor:"#222222",sunday:"#cc2222"}});
 assert.match(miniHtml,/color:#222222!important">20<\/span>/);
 assert.match(miniHtml,/color:#cc2222!important">1<\/span>/);
 assert.equal(JSON.stringify(p),before);
 assert.equal(d.assignCalendarScheduleColors(restored.book.events,restored.template.resources.eventCategories)[0].color,'#008899');
 restored.book.events[0].dateColorOverride=null;assert.equal(d.scheduleDateColor(restored,'2027-11-01'),'#123456');
 restored.book.events[1].dateColorOverride='invalid';assert.equal(d.scheduleDateColor(restored,'2027-11-20',true),undefined);
});
