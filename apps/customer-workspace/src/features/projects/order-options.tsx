'use client';
import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {coatingOptions,defaultPrinting,referenceQuote,validOrderOptions,type Coating,type Printing,type OrderOptions,type OrderSpec} from '@/lib/projects/order-draft';

export function OrderOptionsForm({spec,onSubmit,onClose,initialOptions}:{spec:OrderSpec|null;initialOptions?:OrderOptions;onSubmit:(options:OrderOptions)=>Promise<void>;onClose:()=>void}){
 const label=useId();
 const [quantity,setQuantity]=useState(String(initialOptions?.quantity??1)),[note,setNote]=useState(initialOptions?.note??'');
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [printing,setPrinting]=useState<Printing>(initialOptions?.printing??(spec?defaultPrinting(spec):'컬러양면'));
 const [coating,setCoating]=useState<Coating>(initialOptions?.coating??coatingOptions[0]);
 const options:OrderOptions={quantity:Number(quantity),note:note.trim(),printing,...(spec?.productId===41?{coating}:{})};
 const valid=!!spec&&validOrderOptions(spec,options);
 const quote=spec?referenceQuote(spec,options):null;
 const money=(value:number|undefined)=>value===undefined?'—':value.toLocaleString('ko-KR')+'원';
 return <section className="editor-order" aria-labelledby={label}>
  <div className="editor-order-heading"><h2 id={label}>{initialOptions?'주문 수정하기':'주문 옵션'}</h2></div>
  <form className="editor-order-form" onSubmit={async event=>{
   event.preventDefault();
   if((!initialOptions&&!confirmed)||!valid||busy)return;
   setBusy(true);setError('');
   try{await onSubmit(options);}
   catch(error){setError(error instanceof Error?error.message:'장바구니에 담지 못했어요.');}
   finally{setBusy(false);}
  }}>
   {spec?<div className="editor-order-card">
    <header className="editor-order-spec">
     <h3>{spec.label}</h3>
     <p>{spec.size} · {spec.pages}면</p>
    </header>
    <div className="editor-order-fields">
     {spec.productId===41&&spec.pages===2?<label>인쇄 방식<select value={printing} onChange={e=>setPrinting(e.target.value as Printing)}>
      <option value="컬러양면">컬러양면</option><option value="컬러단면">컬러단면</option>
     </select></label>:<div className="editor-order-fixed"><span>인쇄 방식</span><strong>{printing}</strong></div>}
     <div className="editor-order-fixed"><span>용지 종류</span><strong>스노우지 200g</strong></div>
     {spec.productId===41&&<label>코팅 종류<select value={coating} onChange={e=>setCoating(e.target.value as Coating)}>
      {coatingOptions.map(value=><option key={value}>{value}</option>)}
     </select></label>}
     <label>부수<input type="number" min={1} max={9999} required value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
     <label>요청사항 <span className="editor-order-hint">(선택)</span><textarea rows={2} maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
    </div>
    <div className="editor-order-totals">
     <p className="editor-order-price-row"><span>상품 금액</span><span>{money(quote?.productAmount)}</span></p>
     <p className="editor-order-price-row"><span>배송비</span><span>{money(quote?.shipping)}</span></p>
     <p className="editor-order-total"><span>총합계 <small>(VAT 포함)</small></span><strong>{money(quote?.total)}</strong></p>
     <p className="editor-order-hint">{quote?'우리학교인쇄 공개 견적 사례':spec.productId===41&&spec.pages===2&&printing==='컬러단면'?'2면 단면 제작의 부수 기준 확인이 필요합니다.':'이 조건의 금액은 몰 견적 연동 후 확인할 수 있습니다.'}</p>
    </div>
   </div>:<p role="status">이 규격에 해당하는 검토용 견적을 확인할 수 없습니다.</p>}
   {spec&&!initialOptions&&<label className="editor-order-confirm">
    <input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
    <span>저장할 편집본의 날짜·문구·사진을 확인했습니다.</span>
   </label>}
   {error&&<p role="alert" className="field-error">{error}</p>}
   <div className="editor-order-actions"><Button type="submit" variant="primary" disabled={(!initialOptions&&!confirmed)||!valid||busy}>{initialOptions?'변경사항 저장':'장바구니 담기'}</Button><Button type="button" disabled={busy} onClick={onClose}>닫기</Button></div>
   <p className="editor-order-hint">이 프리뷰에서 담은 내역은 브라우저에 저장됩니다.</p>
  </form>
 </section>;
}
