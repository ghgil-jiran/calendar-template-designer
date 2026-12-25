import type {ScheduleEvent,ScheduleCategory} from '../api/contracts';
export function academicMonths(year:number,startMonth:number,monthCount=12){return Array.from({length:monthCount},(_,i)=>{const date=new Date(Date.UTC(year,startMonth-1+i,1)),next=new Date(Date.UTC(year,startMonth+i,1)),key=date.toISOString().slice(0,7);return {key,label:`${date.getUTCFullYear()}년 ${date.getUTCMonth()+1}월`,start:key+'-01',end:new Date(next.getTime()-86400000).toISOString().slice(0,10)};});}
export function isScheduleDate(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
export function validSchedule(events:ScheduleEvent[]){return events.every(e=>e.title.trim().length>0&&e.title.length<=200&&isScheduleDate(e.startDate)&&isScheduleDate(e.endDate)&&e.endDate>=e.startDate);}
export function appendSchedules(current:ScheduleEvent[],incoming:ScheduleEvent[],id:()=>string=()=>crypto.randomUUID()){const keys=new Set(current.map(e=>JSON.stringify([e.startDate,e.endDate,e.title.trim().replace(/\s+/g,' ')])));const added=incoming.filter(e=>{const key=JSON.stringify([e.startDate,e.endDate,e.title.trim().replace(/\s+/g,' ')]);if(keys.has(key))return false;keys.add(key);return true;}).map(e=>({...e,id:id()}));if(current.length+added.length>2000)throw Error('일정은 최대 2,000건까지 추가할 수 있어요.');return [...current,...added];}
export function eventInMonth(event:ScheduleEvent,month:{start:string;end:string}){return isScheduleDate(event.startDate)&&isScheduleDate(event.endDate)&&event.endDate>=event.startDate&&event.startDate<=month.end&&event.endDate>=month.start;}

export type HolidayCategory = Pick<ScheduleCategory,'id'|'calendarDisplay'>;
export function isHolidayCategory(category:string|undefined,categories:HolidayCategory[]=[]){return category==='holiday'||categories.some(c=>c.id===category&&c.calendarDisplay==='holiday');}
export function holidayOverrideCategory(event:ScheduleEvent,name:string,categories:HolidayCategory[],defaultCategory='school'){return isHolidayCategory(event.category,categories)&&event.category!=='holiday'?event.category:name?'holiday':event.holidayOverrideName?defaultCategory:event.category;}
export function applyScheduleDraft(events:ScheduleEvent[],draft:ScheduleEvent,categories:HolidayCategory[]=[]){if(!validSchedule([draft]))throw Error('시작일·종료일·일정명을 확인해 주세요.');const next={...draft,title:draft.title.trim()};if(next.holidayOverrideName&&(!isHolidayCategory(next.category,categories)||next.startDate!==next.endDate))throw Error('공휴일 명칭 대체는 공휴일 분류의 하루 일정만 가능해요.');if(next.holidayOverrideName&&events.some(e=>e.id!==next.id&&e.startDate===next.startDate&&e.holidayOverrideName===next.holidayOverrideName))throw Error('이 공휴일의 대체 명칭이 이미 등록되어 있어요. 기존 일정을 수정해 주세요.');if(events.some(e=>e.id!==draft.id&&e.startDate===next.startDate&&e.endDate===next.endDate&&e.title.trim()===next.title))throw Error('같은 일정이 이미 있습니다.');return events.some(e=>e.id===draft.id)?events.map(e=>e.id===draft.id?next:e):[...events,next];}


export function sortSchedules(events:ScheduleEvent[]){return [...events].sort((a,b)=>a.startDate.localeCompare(b.startDate)||a.endDate.localeCompare(b.endDate));}

export function partitionImportedSchedules(events:ScheduleEvent[],year:number,startMonth:number,monthCount=12){
 const months=academicMonths(year,startMonth,monthCount);
 const period={start:months[0].start,end:months[months.length-1].end};
 const inPeriod=events.filter(event=>eventInMonth(event,period));
 const outside=events.filter(event=>!eventInMonth(event,period));
 return {inPeriod,outside};
}

export type SchedulePublicHoliday={date:string;name:string;isHoliday?:boolean;hideLabel?:boolean};
export function holidayOverrideOptions(holidays:SchedulePublicHoliday[],event:ScheduleEvent){return event.startDate===event.endDate?[...new Set(holidays.filter(item=>item.date===event.startDate&&item.isHoliday!==false&&!item.hideLabel).map(item=>item.name))]:[];}

export function excludeImportedScheduleHolidays<T extends ScheduleEvent>(events:T[],holidays:SchedulePublicHoliday[]){
 const normalize=(value:string)=>value.normalize('NFKC').replace(/[\s()·ㆍ.,-]/g,'').replace(/대체휴일/g,'대체공휴일').replace(/기독탄신일|크리스마스/g,'성탄절');
 const namesByDate=new Map<string,Set<string>>();
 for(const holiday of holidays){
  if(!holiday.date||!holiday.name||holiday.isHoliday===false)continue;
  const names=namesByDate.get(holiday.date)||new Set<string>();
  const name=normalize(holiday.name);
  names.add(name);
  if(name.includes('대체공휴일'))names.add('대체공휴일');
  namesByDate.set(holiday.date,names);
 }
 return events.filter(event=>{
  if(event.holidayOverrideName||(event.endDate||event.startDate)!==event.startDate)return true;
  const names=namesByDate.get(event.startDate);
  if(!names)return true;
  const title=normalize(event.title);
  return !names.has(title)&&!(title.includes('대체공휴일')&&[...names].some(name=>name.includes('대체공휴일')&&name.replace('대체공휴일','')===title.replace('대체공휴일','')));
 });
}
