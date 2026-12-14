'use client';
import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {previewAmount,type OrderOptions,type OrderSpec} from '@/lib/projects/order-draft';

export function OrderOptionsForm({spec,onSubmit,onClose}:{spec:OrderSpec|null;onSubmit:(options:OrderOptions)=>Promise<void>;onClose:()=>void}){
 const label=useId();
 const [quantity,setQuantity]=useState('1'),[requestedDate,setRequestedDate]=useState(''),[note,setNote]=useState('');
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const count=Number(quantity),amount=spec?previewAmount(spec,count):null;
 return <section className="editor-object-tools" aria-labelledby={label}>
  <div className="editor-page-heading"><h2 id={label}>주문 옵션</h2></div>
  <form className="editor-inspector-body" onSubmit={async event=>{
   event.preventDefault();
   if(!confirmed||amount===null||busy)return;
   setBusy(true);setError('');
   try{await onSubmit({quantity:count,requestedDate,note:note.trim()});}
   catch(error){setError(error instanceof Error?error.message:'장바구니에 담지 못했어요.');}
   finally{setBusy(false);}
  }}>
   <p className="field-hint">검토용 주문입니다. 우리학교인쇄 몰의 장바구니나 결제에는 반영되지 않습니다.</p>
   {spec?<div className="editor-tool-card editor-frame-style">
    <h3>{spec.label}</h3>
    <p>{spec.size} · {spec.pages}면</p><p>{spec.printing}{spec.coating?' · '+spec.coating:''}</p>
    <label>부수<input type="number" min={1} max={9999} required value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    <label>희망 수령일<input type="date" required value={requestedDate} onChange={e=>setRequestedDate(e.target.value)}/></label>
    <p className="field-hint">희망 수령일은 확정 납기와 다를 수 있습니다.</p>
    <label>요청사항<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
    <p>예상 제작비 <strong>{amount===null?'—':amount.toLocaleString('ko-KR')+'원'}</strong></p>
    <p className="field-hint">공개 견적 사례를 부수에 적용한 예시입니다. 배송비와 실제 몰 견적은 장바구니 연동 후 확인할 수 있습니다.</p>
    <label className="editor-style-check"><span>저장할 편집본의 날짜·문구·사진을 확인했습니다.</span><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/></label>
   </div>:<p role="status">이 규격에 해당하는 검토용 견적을 확인할 수 없습니다.</p>}
   {error&&<p role="alert" className="field-error">{error}</p>}
   <div className="actions"><Button type="submit" variant="primary" disabled={!confirmed||amount===null||busy}>장바구니 담기</Button><Button type="button" disabled={busy} onClick={onClose}>닫기</Button></div>
  </form>
 </section>;
}
