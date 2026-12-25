import test from 'node:test';
import assert from 'node:assert/strict';
import {applyMaterials,schedulePublicHolidays} from '../src/lib/materials/native-project.ts';
import {applyScheduleDraft,holidayOverrideOptions,excludeImportedScheduleHolidays,holidayOverrideCategory} from '../src/lib/materials/schedule-review.ts';
import {prepareSnapshot,hydrateSnapshot} from '../src/lib/projects/store.ts';
const date='2027-08-15',title='광복절 - День освобождения';
const source=()=>({format:'acdl-project',productType:{pageSize:{width:260,height:180}},settings:{year:2027,startMonth:3,calendarData:{koreanHolidayLabelsOnly:true}},template:{masters:{calendar:{}},masterElements:{},resources:{eventCategories:[{id:'school',name:'학교 행사',color:'#4777bd'}]}},book:{school:{name:'검사'},events:[],pageInstances:[{id:'p',role:'monthly-front',number:1}],elementsByPage:{p:[]}}});
const event={id:'new',title,category:'holiday',startDate:date,endDate:date,holidayOverrideName:'광복절'};
test('picker lists same-day reference even with no cached holiday; validates one override and preserves import',()=>{
 const opts=schedulePublicHolidays(source());assert.ok(holidayOverrideOptions(opts,event).includes('광복절'));
 assert.equal(holidayOverrideOptions(opts,{...event,endDate:'2027-08-16'}).length,0);
 assert.throws(()=>applyScheduleDraft([event],{...event,id:'new2',title:'다른 이름'}),/이미 등록/);
 assert.deepEqual(excludeImportedScheduleHolidays([event],opts),[event]);
});
test('UE materials and real snapshot hydration preserve explicit link and source',async()=>{
 const p=source(),before=JSON.stringify(p),school={values:{},hidden:[]};
 assert.equal(applyMaterials(p,[],school,[event],{}).book.events[0].category,'holiday');
 const draft={name:'검증용',template:{id:'holiday-label-test',version:1,name:'검사',fields:[],pages:[{label:'8월',number:1}],composition:[],widthMm:260,heightMm:180,previewKind:'published'},source:p,school,events:[event],photos:[],assignments:{},step:'editor'};
 const restored=hydrateSnapshot(await prepareSnapshot(draft));
 try{assert.equal(restored.record.events[0].holidayOverrideName,'광복절');const result=globalThis.ACDLSharedMiniCalendar.projectCalendarHolidayItems(restored.appliedProject,date);assert.equal(result.find(i=>i.name===title).isHoliday,false);assert.equal(result.filter(i=>i.name===title).length,1);assert.equal(JSON.stringify(p),before);}
 finally{restored.urls.forEach(URL.revokeObjectURL);}
});
test('UE snapshot persists substitute visibility and accepts legacy calendar display without new property',async()=>{
 const p=source(),display={includeHolidays:true,includeAnniversaries:true,includeSolarTerms:true,includeLunar:true};
 const makeDraft=calendarDisplay=>({name:'검증용',template:{id:'holiday-label-test',version:1,name:'검사',fields:[],pages:[{label:'5월',number:1}],composition:[],widthMm:260,heightMm:180,previewKind:'published'},source:p,school:{values:{},hidden:[],calendarDisplay},events:[],photos:[],assignments:{},step:'editor'});
 for(const setting of [display,{...display,hideKoreanSubstituteHolidays:true}]){
   const restored=hydrateSnapshot(await prepareSnapshot(makeDraft(setting)));
   try{assert.deepEqual(restored.record.school.calendarDisplay,setting);assert.equal(restored.appliedProject.settings.calendarData.hideKoreanSubstituteHolidays,setting.hideKoreanSubstituteHolidays);assert.equal(globalThis.ACDLSharedMiniCalendar.projectCalendarHolidayItems(restored.appliedProject,'2027-05-03').some(x=>x.name.includes('대체')),setting.hideKoreanSubstituteHolidays!==true);}
   finally{restored.urls.forEach(URL.revokeObjectURL);}
 }
});

test('custom holiday link and range label mode survive UE snapshot and material binding',async()=>{
 const p=source(),school={values:{},hidden:[]},local={id:'local',name:'러시아 국경일',color:'#d92d20',calendarDisplay:'holiday'};
 p.template.resources.eventCategories.push(local);
 const day='2027-05-01',may={id:'may',category:'local',title:'노동절·Праздник весны и труда',startDate:day,endDate:day,holidayOverrideName:'노동절'};
 const jan={id:'jan',category:'local',title:'신년 연휴·Выходной в Новый год',startDate:'2028-01-01',endDate:'2028-01-08',holidayLabelMode:'first'};
 assert.equal(holidayOverrideCategory(may,'노동절',[local]),'local');
 assert.equal(holidayOverrideCategory(may,'',[local]),'local');
 assert.throws(()=>applyScheduleDraft([],{...may,category:'school'},[local]),/하루 일정/);
 const events=applyScheduleDraft([jan],may,[local]);
 const draft={name:'검증용',template:{id:'holiday-range-test',version:1,name:'검사',fields:[],pages:[{label:'5월',number:1}],composition:[],widthMm:260,heightMm:180,previewKind:'published'},source:p,school,events,photos:[],assignments:{},step:'editor'};
 const before=JSON.stringify(p),restored=hydrateSnapshot(await prepareSnapshot(draft));
 try{
  assert.equal(restored.record.events.find(e=>e.id==='may').category,'local');
  assert.equal(restored.record.events.find(e=>e.id==='jan').holidayLabelMode,'first');
  const api=globalThis.ACDLSharedMiniCalendar,applied=restored.appliedProject;
  assert.ok(api.projectCalendarHolidayItems(applied,day).some(i=>i.name===may.title&&i.isHoliday));
  assert.ok(!api.projectCalendarHolidayItems(applied,day).some(i=>i.name==='노동절'));
  assert.ok(api.projectCalendarHolidayItems(applied,'2028-01-02').some(i=>i.name===jan.title&&i.hideLabel));
  assert.ok(api.projectHolidayDates(applied).includes('2028-01-08'));
  assert.equal(JSON.stringify(p),before);
 }finally{restored.urls.forEach(URL.revokeObjectURL);}
});
