const asset = path => new URL(path, import.meta.url).href;
const blankCanvas = () => document.createElement('canvas');

function trimViewport(page, box, scale) {
 const viewport=page.getViewport({scale});
 const [x1,y1]=viewport.convertToViewportPoint(box.x,box.y);
 const [x2,y2]=viewport.convertToViewportPoint(box.x+box.width,box.y+box.height);
 const left=Math.min(x1,x2),top=Math.min(y1,y2);
 const width=Math.abs(x2-x1),height=Math.abs(y2-y1);
 if(!(width>0&&height>0)||left<-.1||top<-.1||left+width>viewport.width+.1||top+height>viewport.height+.1)
  throw new Error('최종 인쇄본의 재단 영역이 페이지 범위를 벗어났습니다.');
 return {viewport,left,top,width,height};
}

export async function createWebPrintPdf(bytes, {desk=false,onProgress=()=>{}}={}) {
 const [pdfjs,{PDFDocument,PDFName}]=await Promise.all([
  import(asset('./pdfjs/pdf.mjs')),
  import(asset('./pdf-tools/pdf-lib.esm.min.js'))
 ]);
 pdfjs.GlobalWorkerOptions.workerSrc=asset('./pdfjs/pdf.worker.mjs');
 // Read the final PDF's TrimBox, including enlarged outputs and asymmetric margins.
 const trimBoxes=await (async()=>{
  const source=await PDFDocument.load(bytes,{updateMetadata:false});
  return source.getPages().map(page=>{
   if(!page.node.has(PDFName.of('TrimBox')))throw new Error('최종 인쇄본에 재단 영역(TrimBox)이 없습니다.');
   return page.getTrimBox();
  });
 })();
 const task=pdfjs.getDocument({data:bytes,isEvalSupported:false,useWasm:true,iccUrl:asset('./pdfjs/iccs/'),
  wasmUrl:asset('./pdfjs/wasm/'),cMapUrl:asset('./pdfjs/cmaps/'),cMapPacked:true,standardFontDataUrl:asset('./pdfjs/standard_fonts/')});
 const canvas=blankCanvas();
 try {
  const source=await task.promise, result=await PDFDocument.create();
  if(!source.numPages||source.numPages!==trimBoxes.length)throw new Error('최종 인쇄본의 페이지 수를 확인할 수 없습니다.');
  result.setTitle('Calendar Web Preview');
  for(let n=1;n<=source.numPages;n++){
   onProgress(n,source.numPages);
   const page=await source.getPage(n),box=trimBoxes[n-1],points=trimViewport(page,box,1);
   const scale=Math.min(2,2400/Math.max(points.width,points.height));
   const {viewport,left,top,width,height}=trimViewport(page,box,scale);
   canvas.width=Math.ceil(width);
   canvas.height=Math.ceil(height);
   const ctx=canvas.getContext('2d',{alpha:false});
   if(!ctx)throw new Error('웹용 PDF를 그릴 화면을 준비할 수 없습니다.');
   await page.render({canvas,canvasContext:ctx,viewport,transform:[1,0,0,1,-left,-top],background:'#ffffff'}).promise;
   if(desk){
    ctx.fillStyle='rgba(198,200,202,.55)';
    for(const r of window.ACDLCanvasProductionGuides.bindingRects(canvas.width,canvas.height)){
     ctx.beginPath();
     ctx.roundRect(r.x,r.y,r.width,r.height,scale*.6*72/25.4);
     ctx.fill();
    }
   }
   const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.90));
   if(!jpg)throw new Error('웹용 PDF의 페이지를 압축하지 못했습니다.');
   const image=await result.embedJpg(await jpg.arrayBuffer());
   result.addPage([points.width,points.height]).drawImage(image,{x:0,y:0,width:points.width,height:points.height});
   page.cleanup();
  }
  return await result.save();
 } finally {
  canvas.width=canvas.height=1;
  await task.destroy();
 }
}
