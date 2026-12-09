import {useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {Button} from '@/components/ui/button';
import {ScheduleInput, validSchedule, type TemplateScheduleOptions} from './schedule-input';
import type {SchedulePublicHoliday} from '@/lib/materials/schedule-review';
import type {ScheduleEvent, ScheduleExtraction} from '@/lib/api/contracts';

type Props = {
 year:number;
 startMonth:number;
 monthCount:number;
 importTitle?:string;
 events:(ScheduleEvent & {category?:string})[];
 publicHolidays?:SchedulePublicHoliday[];
 categories:TemplateScheduleOptions['categories'];
 extract:TemplateScheduleOptions['extract'];
 save:(events:Props['events'], extraction:ScheduleExtraction|null)=>Promise<boolean>;
};

function TemplateScheduleEditor({year,startMonth,monthCount,events,categories,publicHolidays,extract,save,importTitle}:Props) {
 const [rows,setRows]=useState(events);
 const [extraction,setExtraction]=useState<ScheduleExtraction|null>(null);
 const [busy,setBusy]=useState(false);
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState('');
 const defaults={includeHolidays:true,includeAnniversaries:true,includeSolarTerms:true,includeLunar:true};
 async function commit(){
  setSaving(true);
  try{setMessage(await save(rows,extraction)?'일정을 저장했습니다.':'현재 문서에 반영했습니다. 라이브러리 저장 상태를 확인해 주세요.');}
  catch(error){setMessage(error instanceof Error?error.message:'일정을 저장하지 못했습니다.');}
  finally{setSaving(false);}
 }
 return <>{monthCount>12&&<p role="note">12개월을 넘는 달력은 가져온 일정의 연도를 원본과 대조해 주세요. 필요한 날짜는 일정 목록에서 직접 수정할 수 있습니다.</p>}<div inert={saving}><ScheduleInput publicHolidays={publicHolidays} embedded year={year} startMonth={startMonth} calendarDefaults={defaults}
  onCalendarDisplay={()=>{}} onBack={()=>{}} onNext={()=>{}} events={rows} onChange={setRows}
  onBusyChange={setBusy} template={{importTitle,categories,defaultCategory:categories.find(item=>item.id==='school')?.id||'',monthCount,extract,onExtracted:setExtraction}}/></div>
  <Button variant="primary" disabled={busy||saving||!validSchedule(rows)} onClick={()=>void commit()}>일정 저장</Button>
  {message&&<p role="status">{message}</p>}</>;
}

const roots=new WeakMap<HTMLElement,Root>();
Object.assign(window,{ACDLTemplateScheduleEditor:{
 mount(node:HTMLElement,props:Props){
  roots.get(node)?.unmount();
  const root=createRoot(node);
  roots.set(node,root);
  root.render(<TemplateScheduleEditor {...props}/>);
 }
}});
