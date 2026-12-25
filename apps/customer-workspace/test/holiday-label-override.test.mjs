import test from 'node:test';
import assert from 'node:assert/strict';
import {applyMaterials,schedulePublicHolidays} from '../src/lib/materials/native-project.ts';
import {applyScheduleDraft,holidayOverrideOptions,excludeImportedScheduleHolidays} from '../src/lib/materials/schedule-review.ts';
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
