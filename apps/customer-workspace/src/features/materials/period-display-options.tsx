'use client';
import type {PeriodDisplay} from '@/lib/api/contracts';

export function PeriodDisplayOptions({value,onChange,disabled=false}:{value?:PeriodDisplay;onChange:(value:PeriodDisplay)=>void;disabled?:boolean}) {
  return <fieldset className="period-display-options" disabled={disabled}>
    <legend>구간 일정 표시</legend>
    <div className="period-display-exclusions">
      {([['excludeSaturday','토요일 제외'],['excludeSunday','일요일 제외'],['excludeHolidays','공휴일 제외']] as const).map(([key,label])=>
        <label className="period-display-check" key={key}><input type="checkbox" checked={value?.[key]===true} onChange={e=>onChange({...value,[key]:e.target.checked})}/><span>{label}</span></label>
      )}
    </div>
    <label className="period-display-check period-display-defer"><input type="checkbox" checked={value?.deferSaturdayLabel===true} onChange={e=>onChange({...value,deferSaturdayLabel:e.target.checked})}/><span>토요일 시작 일정명은 다음 주에 표시</span></label>
    <small className="period-display-help">막대형 일정의 날짜와 색상은 그대로 유지합니다.</small>
    <label className="period-display-alignment"><span>일정명 정렬</span><select value={value?.labelAlign||''} onChange={e=>onChange({...value,labelAlign:(e.target.value||undefined) as PeriodDisplay['labelAlign']})}><option value="">기존 정렬</option><option value="left">왼쪽</option><option value="center">가운데</option><option value="right">오른쪽</option></select></label>
  </fieldset>;
}
