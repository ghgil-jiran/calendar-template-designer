import type {NativeProject} from '@/lib/materials/native-project';

export type OrderSpec={productId:40|41;label:string;size:string;printing:string;pages:number;coating?:string;exampleUnitPrice?:number};
export type OrderOptions={quantity:number;note:string};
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
 if(!projectId||!Number.isSafeInteger(revision)||revision<1||previewAmount(spec,options.quantity)===null)throw Error('저장본과 주문 옵션을 확인해 주세요.');
 const item:CartDraft={projectId,revision,spec,options,createdAt:new Date().toISOString()};
 localStorage.setItem(cartKey,JSON.stringify([...previewCart().filter(entry=>entry.projectId!==projectId),item]));
}

export function updatePreviewCart(projectId:string,options:OrderOptions){
 const cart=previewCart();
 const item=cart.find(entry=>entry.projectId===projectId);
 if(!item||previewAmount(item.spec,options.quantity)===null)throw Error('장바구니에 담긴 주문과 부수를 확인해 주세요.');
 localStorage.setItem(cartKey,JSON.stringify(cart.map(entry=>entry===item?{...entry,options}:entry)));
}
