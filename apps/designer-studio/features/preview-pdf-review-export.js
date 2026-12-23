(()=>{
 const $=id=>document.getElementById(id);
 const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const safeFilePart=value=>String(value||'template').trim().replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'-').slice(0,80)||'template';
 function workerPageSize(value){
  const trim=value?.productType?.pageSize||{},definition=value?.template?.calendarTypeSnapshot?.definition||{},expected=definition.finishedSize||{},production=value?.productType?.productionSize||{},expectedProduction=definition.productionSize||{},bleed=Number(value?.template?.resources?.exportSettings?.bleed??3);
  const width=Number(trim.width),height=Number(trim.height);
  if(!(width>0&&height>0)||(expected.width&&Number(expected.width)!==width)||(expected.height&&Number(expected.height)!==height))throw new Error('editor_print_size_mismatch');
  const sheetWidth=Number(production.width||width+2*bleed),sheetHeight=Number(production.height||height+2*bleed),left=(sheetWidth-width)/2,top=(sheetHeight-height)/2;
  if(!(left>=0&&top>=0&&Math.abs(left-top)<.001)||(expectedProduction.width&&Number(expectedProduction.width)!==sheetWidth)||(expectedProduction.height&&Number(expectedProduction.height)!==sheetHeight))throw new Error('editor_print_bleed_mismatch');
  return {width,height,sheetWidth,sheetHeight,left,top}
 }
 function waitForImages(root){
  return Promise.all([...root.querySelectorAll('img')].map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true})})));
 }
 async function bakeSemanticFeather(element,mask,canvas){
  const photo=element.querySelector('img');
  if(!photo?.naturalWidth)return;
  const style=getComputedStyle(photo),mediaStyle=getComputedStyle(element);
  const center=style.objectPosition==='50% 50%';
  const boxWidth=photo.offsetWidth,boxHeight=photo.offsetHeight;
  if(!center||!boxWidth||!boxHeight||!['cover','contain','fill'].includes(style.objectFit))return;
  const matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform);
  if(!matrix.is2D||matrix.b||matrix.c)return;
  const [originX,originY]=style.transformOrigin.split(' ').map(parseFloat);
  // Establish the image's local layout coordinates without measuring through page zoom or rotation.
  if(mediaStyle.position==='static')element.style.position='relative';
  if(photo.offsetParent!==element)return;
  const width=element.clientWidth,height=element.clientHeight;
  if(!width||!height)return;
  const px=canvas.width/width,py=canvas.height/height;
  const ctx=canvas.getContext('2d');
  const ratioX=boxWidth/photo.naturalWidth,ratioY=boxHeight/photo.naturalHeight;
  const ratio=style.objectFit==='cover'?Math.max(ratioX,ratioY):Math.min(ratioX,ratioY);
  const imageWidth=style.objectFit==='fill'?boxWidth:photo.naturalWidth*ratio;
  const imageHeight=style.objectFit==='fill'?boxHeight:photo.naturalHeight*ratio;
  let source=photo;
  if(/^https?:/i.test(photo.currentSrc)&&new URL(photo.currentSrc).origin!==location.origin){
   const response=await fetch(photo.currentSrc);
   if(!response.ok)throw new Error('editor_print_feather_photo_load_failed');
   source=await createImageBitmap(await response.blob());
  }
  try{
   ctx.save();
   ctx.scale(px,py);
   ctx.translate(photo.offsetLeft+originX,photo.offsetTop+originY);
   ctx.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f);
   ctx.translate(-originX,-originY);
   ctx.beginPath();ctx.rect(0,0,boxWidth,boxHeight);ctx.clip();
   ctx.drawImage(source,(boxWidth-imageWidth)/2,(boxHeight-imageHeight)/2,imageWidth,imageHeight);
   ctx.restore();
   ctx.globalCompositeOperation='destination-in';
   ctx.drawImage(mask,0,0,canvas.width,canvas.height);
   // Clear nearly invisible alpha left by rasterizing the SVG mask at its rectangular boundary.
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
   for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]<=3)pixels.data[i]=0;
   ctx.putImageData(pixels,0,0);
   const baked=new Image();
   baked.alt=photo.alt;baked.src=canvas.toDataURL('image/png');
   baked.style.cssText='position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:fill;transform:none;';
   await baked.decode();
   photo.style.visibility='hidden';
   element.style.maskImage='none';
   element.append(baked);
   return true;
  }finally{
   if(source!==photo)source.close();
  }
 }
 async function preparePrintFeatherMasks(root){
  const masks=new Map();
  for(const element of root.querySelectorAll('.frame-shell [style*="mask-image"], .semantic-media[style*="mask-image"]')){
   const source=element.style.maskImage.match(/^url\(["']?(data:image\/svg\+xml,[^"']+)["']?\)$/)?.[1];
   if(!source)continue;
   const cssWidth=element.offsetWidth,cssHeight=element.offsetHeight;
   if(!cssWidth||!cssHeight)continue;
   const scale=Math.min(300/96,4096/Math.max(cssWidth,cssHeight));
   const width=Math.max(1,Math.round(cssWidth*scale)),height=Math.max(1,Math.round(cssHeight*scale));
   const key=source+'|'+width+'x'+height;
   if(!masks.has(key)){
    const svg=decodeURIComponent(source.slice(source.indexOf(',')+1)).replace('<svg ',`<svg width="${width}" height="${height}" `);
    const image=new Image();image.src='data:image/svg+xml,'+encodeURIComponent(svg);
    await image.decode();
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('editor_print_feather_canvas_unavailable');
    context.drawImage(image,0,0,width,height);
    const png=new Image();png.src=canvas.toDataURL('image/png');
    await png.decode();
    masks.set(key,png);
    canvas.width=canvas.height=1;
   }
   const mask=masks.get(key);
   if(element.classList.contains('semantic-media')){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    try{
     if(await bakeSemanticFeather(element,mask,canvas))continue;
    }finally{canvas.width=canvas.height=1;}
   }
   element.style.maskImage=`url("${mask.src}")`;
   element.style.maskMode='alpha';
  }
 }
 function normalizePrintCompositing(root){
  [...root.querySelectorAll('*')].forEach(node=>{
   const computed=getComputedStyle(node),style=node.style;
   if(computed.filter&&computed.filter!=='none'&&!node.hasAttribute('data-print-preserve-filter')){node.dataset.printNormalizedFilter=computed.filter;style.setProperty('filter','none','important')}
   if(computed.backdropFilter&&computed.backdropFilter!=='none')style.setProperty('backdrop-filter','none','important');
   if(computed.mixBlendMode&&computed.mixBlendMode!=='normal')style.setProperty('mix-blend-mode','normal','important');
  });
 }
 async function optimizeReviewBackgrounds(root){
  const images=[...root.querySelectorAll('[data-element-role="ai-design-background"] img')];
  await Promise.all(images.map(async image=>{
   try{
    if(!image.complete)await new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true})});
    const sourceWidth=image.naturalWidth||0,sourceHeight=image.naturalHeight||0;if(!sourceWidth||!sourceHeight)return;
    const maxWidth=1400,scale=Math.min(1,maxWidth/sourceWidth),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(sourceWidth*scale));canvas.height=Math.max(1,Math.round(sourceHeight*scale));
    const context=canvas.getContext('2d',{alpha:false});context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);image.src=canvas.toDataURL('image/jpeg',.72);image.removeAttribute('style');image.dataset.reviewOptimized='true';
   }catch(error){console.warn('review background optimization skipped',error)}
  }));
 }
 async function prepareWorkerPrintPage(){
  const query=new URLSearchParams(location.search),jobId=query.get('templatePrintJob'),sha256=query.get('templatePrintSha'),pageNumber=Number(query.get('page'));
  if(!jobId&&!sha256)return false;
  const fail=error=>{document.body.dataset.printError='1';document.body.dataset.printErrorMessage=String(error?.message||error);console.error('[template-editor-print]',error)};
  try{
   if(!jobId||!sha256||!Number.isInteger(pageNumber)||pageNumber<1)throw new Error('editor_print_request_invalid');
   const reuse=query.get('reuseTemplate')==='1';
   const pageQuery=reuse?'':`&page=${pageNumber}`;
   const response=await fetch(`/api/templates?printRenderJob=${encodeURIComponent(jobId)}&sha256=${encodeURIComponent(sha256)}${pageQuery}`),source=await response.json();
   if(!response.ok)throw new Error(source?.message||source?.error||'editor_print_source_failed');
   project=await window.ACDLTemplateProjectLoader.prepare(source.projectData,{migrate:source.projectData.productionCorrection?undefined:window.ACDLProjectDocument?.migrateProject});
   const size=workerPageSize(project);
   const pages=window.ACDLPreviewState.pages(project);
   let previousNodes=[],rendering=false,fitPrintSchedule=null;
   const backgrounds=[document.documentElement,document.body].map(node=>({
    node,value:node.style.getPropertyValue('background'),priority:node.style.getPropertyPriority('background')
   }));
   async function renderWorkerPage(pageNumber){
    if(rendering)throw new Error('editor_print_page_busy');
    rendering=true;
    try{
     delete document.body.dataset.printReady;
     delete document.body.dataset.printGeometry;
     delete document.body.dataset.printError;
     delete document.body.dataset.printErrorMessage;
     delete document.body.dataset.printPageNumber;
     if(fitPrintSchedule){window.removeEventListener('beforeprint',fitPrintSchedule);fitPrintSchedule=null}
     previousNodes.forEach(node=>node.remove());
     previousNodes=[];
     document.body.classList.remove('review-pdf-printing');
     for(const {node,value,priority} of backgrounds){
      if(value)node.style.setProperty('background',value,priority);
      else node.style.removeProperty('background');
     }
     const pageInfo=Number.isInteger(pageNumber)?pages[pageNumber-1]:null;
     if(!pageInfo)throw new Error('editor_print_page_not_found');
     selectedPageId=pageInfo.id;selectedElementId=null;selectedElementScope=null;calendarEditing=false;preview=false;previewType=null;renderPage({deferDeskSchedule:true});applyThemeTokens();
     const live=$('page');if(!live)throw new Error('editor_print_page_render_missing');
     const clone=window.ACDLPreviewState.clonePage(live,pageInfo);
     // The live canvas can already have a viewport-fit transform on subsequent renders.
     clone.style.removeProperty('transform');
     clone.classList.remove('editor-bleed-visible','export-crop-marks','export-guides-visible');
     clone.classList.add('review-pdf-page');
     clone.style.setProperty('border','0','important');
     clone.style.width=`${size.width}mm`;
     clone.style.height=`${size.height}mm`;
     clone.style.position='absolute';
     clone.style.left=`${size.left}mm`;
     clone.style.top=`${size.top}mm`;
     clone.querySelectorAll('.empty-frame').forEach(node=>{const element=node.closest('.free-element');if(element)element.remove();else node.remove()});
     const pdfPlan=source.pdfBackgroundPlans?.[pageNumber-1];
     if(!pdfPlan||pdfPlan.schemaVersion!=='pdf-background-embedding.v1'||pdfPlan.pageId!==pageInfo.id)throw new Error('pdf_background_plan_required');
     const root=document.createElement('main');root.className='review-pdf-root editor-worker-print-root';root.dataset.rendererId=source.rendererId;const sheet=document.createElement('section');sheet.className='review-pdf-sheet';sheet.style.width=`${size.sheetWidth}mm`;sheet.style.height=`${size.sheetHeight}mm`;sheet.style.position='relative';sheet.appendChild(clone);root.appendChild(sheet);document.body.appendChild(root);previousNodes.push(root);if(!project.productionCorrection)normalizePrintCompositing(root);
     const style=document.createElement('style');style.textContent=`@page{size:${size.sheetWidth}mm ${size.sheetHeight}mm;margin:0}`+`body.review-pdf-printing .editor-worker-print-root .review-pdf-sheet>.page{position:absolute!important;inset:auto!important;left:${size.left}mm!important;top:${size.top}mm!important;width:${size.width}mm!important;height:${size.height}mm!important;overflow:visible!important}`+'.editor-worker-print-root{display:block!important}.editor-worker-print-root .review-pdf-sheet{margin:0!important;break-after:auto!important;overflow:hidden!important}.editor-worker-print-root .year-month-grid .adj{opacity:1!important;color:#c7cbd2!important}';document.head.appendChild(style);previousNodes.push(style);
     const fitSchedule=deskSchedulePageFitter(pageInfo);
     let scheduleLayer=fitSchedule&&clone.querySelector('.range-event-layer');
     const unfittedSchedule=scheduleLayer?.cloneNode(true);
     if(fitSchedule)fitPrintSchedule=()=>{
      if(scheduleLayer){
       const freshLayer=unfittedSchedule.cloneNode(true);
       scheduleLayer.replaceWith(freshLayer);
       scheduleLayer=freshLayer;
      }
      fitSchedule(clone);
     };
     if(document.fonts?.ready)await document.fonts.ready;if(!project.productionCorrection)await optimizeReviewBackgrounds(root);await waitForImages(root);const failedImages=[...root.querySelectorAll('img')].filter(image=>!image.naturalWidth);if(failedImages.length)throw new Error(`editor_print_image_load_failed:${failedImages.length}`);await nextFrame();document.body.classList.add('review-pdf-printing');await nextFrame();if(fitPrintSchedule)fitPrintSchedule();else window.ACDLSharedCalendarAnnotations?.fit(root);window.ACDLWallCalendar?.assertFits(root);await nextFrame();
     await preparePrintFeatherMasks(root);
     const localPlan=window.ACDLPdfBackgroundPrint.pagePlan(project,pageInfo);
     if(JSON.stringify(localPlan)!==JSON.stringify({...pdfPlan,layers:pdfPlan.layers.map(layer=>({...layer,source:Object.fromEntries(Object.entries(layer.source).filter(([key])=>key!=='chunks'))}))}))throw new Error('pdf_background_plan_identity_mismatch');
     window.ACDLPdfBackgroundPrint.assertWorkerContract(pdfPlan,query.get('pdfBackgroundEmbedding'));
     if(pdfPlan.layers.length&&query.get('pdfBackgroundStage')!=='post-color-preserve-v1')throw new Error('pdf_background_worker_upgrade_required: 원본 배경 보존 Worker로 업데이트하고 새 검사를 요청해주세요.');
     if(pdfPlan.layers.length){
      document.documentElement.style.setProperty('background','transparent','important');document.body.style.setProperty('background','transparent','important');
      root.style.setProperty('background','transparent','important');sheet.style.setProperty('background','transparent','important');window.ACDLPdfBackgroundPrint.prepareForeground(clone);
      const sheetRect=sheet.getBoundingClientRect(),factor=size.sheetWidth/sheetRect.width;
      for(const layer of pdfPlan.layers){
       const boxes=[...clone.querySelectorAll('[data-element-id]')].filter(node=>node.dataset.elementId===layer.elementId);
       if(boxes.length!==1)throw new Error('pdf_background_element_missing:'+layer.elementId);
       const rect=boxes[0].getBoundingClientRect(),actual={x:(rect.x-sheetRect.x)*factor,y:(rect.y-sheetRect.y)*factor,width:rect.width*factor,height:rect.height*factor};
       if(query.get('printGeometry')==='1'){
        const rect=clone.getBoundingClientRect();
        const pageMm={x:(rect.x-sheetRect.x)*factor,y:(rect.y-sheetRect.y)*factor,width:rect.width*factor,height:rect.height*factor};
        const snapshot=JSON.parse(document.body.dataset.printGeometry||'null')||{
         pageNumber,mode:reuse?'reuse':'fresh',sheetCssPx:sheetRect.toJSON(),
         sheetMm:{width:size.sheetWidth,height:size.sheetHeight},
         expectedPageMm:{x:size.left,y:size.top,width:size.width,height:size.height},pageMm,layers:[]
        };
        const deltaMm=Object.fromEntries(Object.keys(actual).map(key=>[key,actual[key]-layer.frameMm[key]]));
        snapshot.layers.push({elementId:layer.elementId,expectedMm:layer.frameMm,actualMm:actual,deltaMm});
        document.body.dataset.printGeometry=JSON.stringify(snapshot);
       }
       if(Object.keys(actual).some(key=>Math.abs(actual[key]-layer.frameMm[key])>.25))throw new Error('pdf_background_geometry_mismatch:'+layer.elementId);
       boxes[0].remove();
      }
      await nextFrame();
     }
     const planNode=document.createElement('script');planNode.type='application/json';planNode.id='pdf-background-print-plan';planNode.textContent=JSON.stringify(pdfPlan);document.body.appendChild(planNode);previousNodes.push(planNode);
     document.body.dataset.printPageNumber=String(pageNumber);document.body.dataset.totalPages=String(pages.length);document.body.dataset.pageWidthMm=String(size.sheetWidth);document.body.dataset.pageHeightMm=String(size.sheetHeight);document.body.dataset.rendererId=source.rendererId;document.body.dataset.packageSha256=source.sha256;
     if(fitPrintSchedule)window.addEventListener('beforeprint',fitPrintSchedule);
     document.body.dataset.printReady='1';
    }catch(error){fail(error)}
    finally{rendering=false}
   }
   if(reuse)window.ACDLWorkerPrintRenderPage=renderWorkerPage;
   await renderWorkerPage(pageNumber);
  }catch(error){fail(error)}
  return true;
 }
 const optimizerDialog=$('previewPdfOptimizeDialog');
 const optimizerInput=$('previewPdfOptimizeInput');
 const optimizerStatus=$('previewPdfOptimizeStatus');
 function openPreviewOptimizer(){
  optimizerInput.value='';
  optimizerStatus.textContent='';
  if(!optimizerDialog.open)optimizerDialog.showModal();
 }
 optimizerInput?.addEventListener('change',async()=>{
  const file=optimizerInput.files?.[0];if(!file)return;
  optimizerInput.disabled=true;
  optimizerStatus.textContent='PDF를 최적화하고 있습니다.';
  try{
   const bytes=await window.ACDLPreviewPdfLossless.optimize(new Uint8Array(await file.arrayBuffer()));
   const format=size=>`${(size/1e6).toFixed(2)} MB (${size.toLocaleString()} 바이트)`;
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   const download=document.createElement('a');
   download.href=url;download.download=`${safeFilePart(file.name.replace(/\.pdf$/i,'').replace(/-preview$/i,''))}-preview.pdf`;
   document.body.append(download);download.click();download.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
   optimizerStatus.textContent=bytes.length<file.size
    ? `최적화 완료 · ${format(file.size)} → ${format(bytes.length)}`
    : `무손실 최적화로 줄일 수 있는 용량이 없어 원본 크기로 저장했습니다. · ${format(file.size)}`;
  }catch(error){
   console.error('preview PDF optimization failed',error);
   optimizerStatus.textContent='PDF를 최적화하지 못했습니다. 인쇄 창에서 저장한 PDF를 선택해 주세요.';
  }finally{optimizerInput.disabled=false;optimizerInput.value=''}
 });
 let exportingReviewPdf=false;
 async function exportReviewPdf({optimize=false}={}){
  if(exportingReviewPdf)return;
  const pages=window.ACDLPreviewState?.pages(project)||[];
  if(!pages.length){showEditorToast('검토용 PDF로 저장할 페이지가 없습니다.');return}
  const size=project?.productType?.pageSize||{};
  const width=Number(size.width),height=Number(size.height);
  if(!(width>0&&height>0)){showEditorToast('페이지 규격을 확인할 수 없습니다.');return}
  exportingReviewPdf=true;
  const buttons=[$('reviewPdfBtn'),$('previewPdfBtn')].filter(Boolean);
  const finish=()=>{exportingReviewPdf=false;buttons.forEach(button=>{button.disabled=false})};
  buttons.forEach(button=>{button.disabled=true});
  $('templateMenuDropdown')?.classList.add('hidden');
  showEditorToast(`${pages.length}면 검토용 PDF를 준비하고 있습니다.`);
  const editingProject=project,remote=window.ACDLTemplateRemotePersistence;
  try{if(remote?.hasDeferredSources?.(editingProject)){const full=await remote.hydrateProjectData(editingProject,{reuseProject:editingProject,mode:'full'});if(project!==editingProject)throw Error('작업본이 변경되었습니다. 다시 실행해 주세요.');project=full;}}catch(error){finish();showEditorToast(error.message||'인쇄 이미지 원본을 읽지 못했습니다.');return}
  const saved=window.ACDLPreviewState.capture({pageId:selectedPageId,elementId:selectedElementId,scope:selectedElementScope,calendarEditing,preview,previewType});
  const root=document.createElement('main');root.className='review-pdf-root';root.setAttribute('aria-hidden','true');
  const layouts=[];
  let failed=null;
  try{
   selectedElementId=null;selectedElementScope=null;calendarEditing=false;preview=false;previewType=null;
   for(const pageInfo of pages){
    selectedPageId=pageInfo.id;renderPage({deferDeskSchedule:true});applyThemeTokens();
    const fitSchedule=deskSchedulePageFitter(pageInfo);
    const live=$('page');if(!live)throw new Error(`${roleLabel(pageInfo)} 렌더링 결과가 없습니다.`);
    const clone=window.ACDLPreviewState.clonePage(live,pageInfo);
    clone.classList.remove('editor-bleed-visible','export-crop-marks','export-guides-visible');clone.classList.add('review-pdf-page');clone.style.setProperty('border','0','important');clone.style.width='100%';clone.style.height='100%';window.ACDLCanvasProductionGuides?.binding(clone,project.productType,{review:true});
    clone.querySelectorAll('.empty-frame').forEach(node=>{const element=node.closest('.free-element');if(element)element.remove();else node.remove()});
    const sheet=document.createElement('section');sheet.className='review-pdf-sheet';sheet.dataset.pageId=pageInfo.id;sheet.setAttribute('aria-label',roleLabel(pageInfo));sheet.style.width=`${width}mm`;sheet.style.height=`${height}mm`;sheet.appendChild(clone);root.appendChild(sheet);
    const scheduleLayer=fitSchedule && clone.querySelector('.range-event-layer');
    layouts.push({clone,fitSchedule,scheduleLayer,unfittedSchedule:scheduleLayer?.cloneNode(true)});
   }
  }catch(error){failed=error;console.error('review PDF render failed',error)}
  project=editingProject;
  const restored=window.ACDLPreviewState.restore(project,saved);selectedPageId=restored.pageId;selectedElementId=restored.elementId;selectedElementScope=restored.scope;calendarEditing=restored.calendarEditing;preview=restored.preview;previewType=restored.previewType;
  try{render()}catch(error){console.error('editor restore failed',error)}
  if(failed){finish();showEditorToast(`검토용 PDF를 만들지 못했습니다: ${failed.message||failed}`);return}
  const pageStyle=document.createElement('style');pageStyle.id='reviewPdfPageStyle';pageStyle.textContent=`
   @page{size:${width}mm ${height}mm;margin:0}
   @media screen{
    .review-pdf-root.review-pdf-measuring{display:block!important;position:fixed;top:0;left:-100000px;visibility:hidden;pointer-events:none}
   }
   .review-pdf-measuring .review-pdf-sheet{position:relative;box-sizing:border-box;overflow:hidden}
   .review-pdf-measuring .review-pdf-sheet>.page{position:relative!important;inset:auto!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;margin:0!important;transform:none!important;zoom:1!important;overflow:hidden!important}`;
  root.classList.add('review-pdf-measuring');
  document.head.appendChild(pageStyle);document.body.appendChild(root);normalizePrintCompositing(root);
  const originalTitle=document.title;
  const metadata=project?.template?.metadata||{};document.title=`${safeFilePart(metadata.name||project?.book?.id)}-review-${safeFilePart(metadata.version||'draft')}`;
  const fitOutputSchedules=()=>{
   for(const layout of layouts){
    const {clone,fitSchedule,scheduleLayer,unfittedSchedule}=layout;
    if(fitSchedule){
     if(scheduleLayer){
      const freshLayer=unfittedSchedule.cloneNode(true);
      scheduleLayer.replaceWith(freshLayer);
      layout.scheduleLayer=freshLayer;
     }
     fitSchedule(clone);
    }else window.ACDLSharedCalendarAnnotations?.fit(clone);
   }
  };
  const cleanup=()=>{window.removeEventListener('beforeprint',fitOutputSchedules);document.body.classList.remove('review-pdf-printing');root.remove();pageStyle.remove();document.title=originalTitle;finish()};
  try{
   if(document.fonts?.ready)await document.fonts.ready;await optimizeReviewBackgrounds(root);await waitForImages(root);await nextFrame();
   document.body.classList.add('review-pdf-printing');
   await preparePrintFeatherMasks(root);
   await nextFrame();
   fitOutputSchedules();
   window.ACDLWallCalendar?.assertFits(root);
   // Printing can reflow the calendar after the off-screen layout has been measured.
   window.addEventListener('beforeprint',fitOutputSchedules);
   showEditorToast(optimize ? '인쇄 창에서 PDF로 저장한 다음, 최적화 창에서 저장한 파일을 선택하세요.' : '인쇄 화면에서 대상을 “PDF로 저장”으로 선택하세요. 이 파일은 검토용이며 인쇄 원고가 아닙니다.');
   window.print();
   if(optimize)setTimeout(openPreviewOptimizer,0);
  }catch(error){showEditorToast(error.message||'확인용 PDF를 만들지 못했습니다.');}finally{setTimeout(cleanup,0)}
 }
 $('reviewPdfBtn')?.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();exportReviewPdf()},true);
 $('previewPdfBtn')?.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();exportReviewPdf({optimize:true})},true);
 window.ACDLReviewPdf=Object.freeze({export:exportReviewPdf});
 prepareWorkerPrintPage();
})();


