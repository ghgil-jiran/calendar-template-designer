import type {ScheduleEvent} from '@/lib/api/contracts';

const modes = ['weekday','sunday','saturday'];
export function ScheduleDateColor({value,onChange,disabled=false}:{value:ScheduleEvent['dateColorOverride'];onChange:(value:string|null)=>void;disabled?:boolean}) {
 const custom=typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
 const mode=custom?'custom':value&&modes.includes(value)?value:'';
 return <div className="schedule-date-color-option"><label>날짜 숫자 색상<select disabled={disabled} value={mode} onChange={e=>onChange(e.target.value==='custom'?'#202124':e.target.value||null)}>
 <option value="">기본값 유지</option><option value="weekday">평일 색상</option><option value="sunday">일요일 색상</option><option value="saturday">토요일 색상</option><option value="custom">사용자 지정</option>
 </select></label>{custom&&<label>사용자 지정 색상<input aria-label="날짜 숫자 사용자 지정 색상" disabled={disabled} type="color" value={value!} onChange={e=>onChange(e.target.value)}/></label>}
 {mode&&<small className="field-hint">일정 기간의 날짜 숫자만 변경하며 공휴일보다 우선합니다.</small>}</div>;
}
