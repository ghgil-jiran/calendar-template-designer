import type {NativeProject} from '@/lib/materials/native-project';

export type OrderSpec={productId:40|41;label:string;size:string;printing:string;pages:number;coating?:string;exampleUnitPrice?:number;referenceOnly?:boolean};
export const coatingOptions=['무광 (단면)','유광 (단면)','코팅없음'] as const;
export type Coating=(typeof coatingOptions)[number];
export type Printing='컬러단면'|'컬러양면';
export type OrderOptions={quantity:number;note:string;printing?:Printing;coating?:Coating};

export function defaultPrinting(spec:OrderSpec):Printing{
 return spec.productId===41&&spec.pages===1?'컬러단면':'컬러양면';
}

export function validOrderOptions(spec:OrderSpec,options:OrderOptions){
 const {quantity,printing,coating}=options;
 return Number.isSafeInteger(quantity)&&quantity>0&&quantity<=9999&&
  (!printing||printing===defaultPrinting(spec)||(spec.productId===41&&spec.pages===2&&printing==='컬러단면'))&&
  (!coating||(spec.productId===41&&coatingOptions.includes(coating)));
}

// Only values observed together in the mall are shown as reference quotes.
export function referenceQuote(spec:OrderSpec,options:OrderOptions){
 if(spec.referenceOnly||!validOrderOptions(spec,options))return null;
 const printing=options.printing??defaultPrinting(spec);
 const coating=options.coating??coatingOptions[0];
 const {quantity}=options;
 if(spec.productId===40&&quantity===1)return {productAmount:13800,shipping:4000,total:17800};
 if(spec.productId===40&&quantity===101)return {productAmount:606000,shipping:12000,total:618000};
 if(spec.productId!==41||coating!==coatingOptions[0])return null;
 if(spec.pages===1&&printing==='컬러단면'){
  if(quantity===1)return {productAmount:900,shipping:4000,total:4900};
  if(quantity===100)return {productAmount:90000,shipping:4000,total:94000};
 }
 if(spec.pages===2&&printing==='컬러양면'&&quantity===100)return {productAmount:140000,shipping:4000,total:144000};
 return null;
}
export type CartDraft={projectId:string;revision:number;spec:OrderSpec;options:OrderOptions;createdAt:string};

export function orderSpec(project:NativeProject):OrderSpec|null{
 const {category,pageSize}=project.productType;
 const width=Number(pageSize.width),height=Number(pageSize.height);
 const pages=project.book.pageInstances.length;
 const size=`${width} × ${height} mm`;
 if(category==='desk'&&width===260&&height===180&&pages===28)return {
  productId:40,label:'탁상형 · 링제본',size,printing:'컬러 양면 · 스노우지 200g',pages,exampleUnitPrice:6000
 };
 if(category==='poster'&&Math.min(width,height)===297&&Math.max(width,height)===420&&[1,2].includes(pages))return {
  productId:41,label:'벽보형 · A3',size,printing:`컬러 ${pages===1?'단면':'양면'} · 스노우지 200g`,pages,
  coating:'무광 단면',exampleUnitPrice:pages===1?900:1400
 };
 if(category==='desk'||category==='poster')return {
  productId:category==='desk'?40:41,label:category==='desk'?'탁상형 · 링제본':'벽보형 · 포스터',
  size,printing:category==='desk'||pages>1?'컬러양면':'컬러단면',pages,referenceOnly:true
 };
 return null;
}

export function previewAmount(spec:OrderSpec,quantity:number):number|null{
 return spec.exampleUnitPrice!==undefined&&Number.isSafeInteger(quantity)&&quantity>0&&quantity<=9999
  ?spec.exampleUnitPrice*quantity:null;
}

const cartKey='calendar-order-preview-cart-v1';
export function previewCart():CartDraft[]{
 try{
  const value:unknown=JSON.parse(localStorage.getItem(cartKey)??'[]');
  return Array.isArray(value)?value:[];
 }catch{return [];}
}

export function putPreviewCart(projectId:string,revision:number,spec:OrderSpec,options:OrderOptions){
 if(!projectId||!Number.isSafeInteger(revision)||revision<1||spec.referenceOnly||!validOrderOptions(spec,options))throw Error('저장본과 주문 옵션을 확인해 주세요.');
 const item:CartDraft={projectId,revision,spec,options,createdAt:new Date().toISOString()};
 localStorage.setItem(cartKey,JSON.stringify([...previewCart().filter(entry=>entry.projectId!==projectId),item]));
}

export function updatePreviewCart(projectId:string,options:OrderOptions){
 const cart=previewCart();
 const item=cart.find(entry=>entry.projectId===projectId);
 if(!item||item.spec.referenceOnly||!validOrderOptions(item.spec,options))throw Error('장바구니에 담긴 주문과 부수를 확인해 주세요.');
 localStorage.setItem(cartKey,JSON.stringify(cart.map(entry=>entry===item?{...entry,options}:entry)));
}
