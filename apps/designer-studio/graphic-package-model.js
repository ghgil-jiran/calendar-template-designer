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
 function pdfCount(pkg){return (pkg.pdfDocuments||[]).filter(d=>d.kind==='background').length}
 function summary(pkg){return [count(pkg)+'개 이미지 배경',pdfCount(pkg)+'개 배경 PDF',(pkg.pdfDocuments||[]).filter(d=>d.kind==='reference').length+'개 참고 시안'].join(' · ')}
 function nameKey(name){return String(name||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}
 function sameName(a,b){return a.id!==b.id&&a.size===b.size&&nameKey(a.name)===nameKey(b.name)}
 // Only a candidate: matching immutable assets and arrangement, not a visual
 // comparison. Empty packages are never considered identical content.
 function contentKey(pkg,findGraphic){
  const image=id=>id?(findGraphic(id)?.originalAssetId||id):'';
  const docs=pkg.pdfDocuments||[],pdf=id=>docs.find(d=>d.id===id)?.sha256||id||'';
  const background=docs.filter(d=>d.kind==='background').map(d=>pdf(d.id)).sort();
  const assets=assetIds(pkg).map(image).sort();
  const slots=Object.entries(pkg.pages||{}).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>[key,image(v?.graphicId),v?.pdfSource?[pdf(v.pdfSource.documentId),v.pdfSource.pageNumber]:null]);
  const registered=Object.entries(pkg.registeredPdfPages||{}).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>[key,value]);
  if(!assets.length&&!background.length&&!slots.some(v=>v[2]))return null;
  return JSON.stringify([pkg.size,pkg.pageLayout||null,assets,background,slots,registered]);
 }
 function duplicateGroups(packages,findGraphic){
  const byName=new Map(),byContent=new Map(),result=new Map();
  const add=(map,key,pkg)=>{if(key===null)return;const group=map.get(key)||[];group.push(pkg);map.set(key,group)};
  const keys=packages.map(pkg=>[pkg,JSON.stringify([pkg.size,nameKey(pkg.name)]),contentKey(pkg,findGraphic)]);
  for(const [pkg,name,key] of keys){add(byName,name,pkg);add(byContent,key,pkg)}
  for(const [pkg,name,key] of keys)result.set(pkg.id,[...new Set([...(byName.get(name)||[]),...(byContent.get(key)||[])])].filter(other=>other.id!==pkg.id));
  return result;
 }
 function representative(pkg,findGraphic){
  const ids=assetIds(pkg),preferred=pkg.representativeGraphicId;
  const thumbnail=(preferred&&findGraphic(preferred)?.thumbnailDataUrl)||pkg.thumbnailDataUrl||ids.map(id=>findGraphic(id)?.thumbnailDataUrl).find(Boolean);
  if(thumbnail)return {thumbnail,label:'대표 이미지'};
  return {thumbnail:null,label:pdfCount(pkg)?'PDF 원본 등록됨 · 미리보기 미준비':ids.length?'대표 이미지 없음':(pkg.pdfDocuments||[]).some(d=>d.kind==='reference')?'참고 시안 등록됨':'등록된 배경 없음'};
 }
 function outdated(pkg,page){const slot=pkg.pages?.[page];return Boolean(page!=='cover'&&slot?.derivedFromCoverId&&slot.derivedFromCoverId!==pkg.pages?.cover?.graphicId)}
 root.ACDLGraphicPackageModel=Object.freeze({pages,metadata,derive,count,assetIds,pdfCount,summary,nameKey,sameName,duplicateGroups,representative,outdated,imageSlots});
})(typeof window==='undefined'?globalThis:window);




