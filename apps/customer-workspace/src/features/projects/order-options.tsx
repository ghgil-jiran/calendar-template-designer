'use client';
import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {previewAmount,type OrderOptions,type OrderSpec} from '@/lib/projects/order-draft';

export function OrderOptionsForm({spec,onSubmit,onClose,initialOptions}:{spec:OrderSpec|null;initialOptions?:OrderOptions;onSubmit:(options:OrderOptions)=>Promise<void>;onClose:()=>void}){
 const label=useId();
 const [quantity,setQuantity]=useState(String(initialOptions?.quantity??1)),[note,setNote]=useState(initialOptions?.note??'');
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const count=Number(quantity),amount=spec?previewAmount(spec,count):null;
 return <section className="editor-order" aria-labelledby={label}>
  <div className="editor-order-heading"><h2 id={label}>{initialOptions?'주문 수정하기':'주문 옵션'}</h2></div>
  <form className="editor-order-form" onSubmit={async event=>{
   event.preventDefault();
   if((!initialOptions&&!confirmed)||amount===null||busy)return;
   setBusy(true);setError('');
   try{await onSubmit({quantity:count,note:note.trim()});}
   catch(error){setError(error instanceof Error?error.message:'장바구니에 담지 못했어요.');}
   finally{setBusy(false);}
  }}>
   {spec?<div className="editor-order-card">
    <header className="editor-order-spec">
     <h3>{spec.label}</h3>
     <p>{spec.size} · {spec.pages}면</p>
     <p>{spec.printing}{spec.coating?' · '+spec.coating:''}</p>
    </header>
    <div className="editor-order-fields">
     <label>부수<input type="number" min={1} max={9999} required value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
     <label>요청사항 <span className="editor-order-hint">(선택)</span><textarea rows={2} maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
    </div>
    <div className="editor-order-totals">
     <p className="editor-order-total"><span>예상 제작비</span><strong>{amount===null?'—':amount.toLocaleString('ko-KR')+'원'}</strong></p>
     <p className="editor-order-hint">견적 예시 · 배송비 미포함</p>
    </div>
   </div>:<p role="status">이 규격에 해당하는 검토용 견적을 확인할 수 없습니다.</p>}
   {spec&&!initialOptions&&<label className="editor-order-confirm">
    <input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
    <span>저장할 편집본의 날짜·문구·사진을 확인했습니다.</span>
   </label>}
   {error&&<p role="alert" className="field-error">{error}</p>}
   <div className="editor-order-actions"><Button type="submit" variant="primary" disabled={(!initialOptions&&!confirmed)||amount===null||busy}>{initialOptions?'변경사항 저장':'장바구니 담기'}</Button><Button type="button" disabled={busy} onClick={onClose}>닫기</Button></div>
   <p className="editor-order-hint">이 프리뷰에서 담은 내역은 브라우저에 저장됩니다.</p>
  </form>
 </section>;
}
