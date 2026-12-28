(function(root){
 'use strict';
 const vector=root.ACDLGraphicVectorDesign;
 const pages={cover:'표지','cover-inside':'표지 안쪽','interleaf-front':'간지 앞면','interleaf-back':'간지 뒷면','month-front':'월력 앞면 · 12개월','month-back':'월력 뒷면 · 12개월','rear-interleaf-front':'뒷간지 앞면','rear-interleaf-back':'뒷간지 뒷면','back-cover':'뒷표지',symbols:'학교 상징',year:'연력',planner:'플래너'};
 const fail=message=>{throw new Error(message)};
 function metadata(body={}){const name=String(body.name||'').trim();if(!name||name.length>120||body.size&&!['desk-standard','poster-a2','poster-a3'].includes(body.size))fail('패키지 이름과 규격을 확인해주세요.');return {name,size:body.size||'desk-standard',tags:String(body.tags||'').trim().slice(0,500),source:String(body.source||'').trim().slice(0,500)}}
 function derive(cover,page){if(!pages[page]||!cover?.design||cover.design.page!=='cover')fail('표지를 먼저 저장해주세요.');const p=vector.normalize(cover.design);if(page==='cover')return p;return vector.normalize({...p,page,composition:null,coverTuning:null,scene:null,layout:'auto',variation:'same',familyTuning:p.coverTuning||p.familyTuning||null});}
 function imageSlots(pkg){const physical=root.ACDLGraphicPdfPackageModel?.packageSlots(pkg)||{};return pkg.size?.startsWith('poster-')?physical:{...physical,...pages}}
 function assetIds(pkg){return [...new Set([...Object.values(pkg.pages||{}).map(slot=>slot?.graphicId).filter(Boolean),...(pkg.registeredGraphicIds||[])])]}
 function count(pkg){return assetIds(pkg).length}
 function representative(pkg,findGraphic){
  const ids=assetIds(pkg),preferred=pkg.representativeGraphicId;
  const thumbnail=(preferred&&findGraphic(preferred)?.thumbnailDataUrl)||pkg.thumbnailDataUrl||ids.map(id=>findGraphic(id)?.thumbnailDataUrl).find(Boolean);
  if(thumbnail)return {thumbnail,label:'대표 이미지'};
  return {thumbnail:null,label:ids.length?'대표 이미지 없음':(pkg.pdfDocuments||[]).some(d=>d.kind==='background')?'PDF 배경 준비 대기':(pkg.pdfDocuments||[]).some(d=>d.kind==='reference')?'참고 시안 등록됨':'배경 미등록'};
 }
 function outdated(pkg,page){const slot=pkg.pages?.[page];return Boolean(page!=='cover'&&slot?.derivedFromCoverId&&slot.derivedFromCoverId!==pkg.pages?.cover?.graphicId)}
 root.ACDLGraphicPackageModel=Object.freeze({pages,metadata,derive,count,assetIds,representative,outdated,imageSlots});
})(typeof window==='undefined'?globalThis:window);



