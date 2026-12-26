// The portable snapshot, local storage and backup reader share a single total
// size budget. Template images and customer originals count together.
export const MAX_PROJECT_IMAGE_BYTES=350*1024*1024;
export const MAX_TEMPLATE_IMAGE_BYTES=30*1024*1024;
export const MAX_CUSTOMER_PHOTO_BYTES=25*1024*1024;
export function createImageBudget(initialBytes=0){
 let total=0;
 function add(bytes:number){
  if(!Number.isSafeInteger(bytes)||bytes<0||total+bytes>MAX_PROJECT_IMAGE_BYTES)throw Error('프로젝트 파일 합계가 350MB를 초과해요.');
  total+=bytes;return total;
 }
 add(initialBytes);
 return {add,get total(){return total}};
}
