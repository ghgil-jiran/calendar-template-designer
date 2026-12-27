/* Versioned page-space contract shared by authoring and Runtime adapters. */
(function (root) {
  "use strict";
  const version = "1.0.0-preview.1";
  const legacyContentFrame = Object.freeze({ x: 5, y: 7, width: 90, height: 88 });
  const finite = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;

  function contentFrame(project, page) {
    const screen = project?.template?.screenComposition;
    if (screen && screen.schemaVersion !== "screen-composition.v1") {
      throw new Error("Unsupported screen composition contract");
    }
    if (page?.screenComposition && page.screenComposition.schemaVersion !== "screen-composition.v1") {
      throw new Error("Unsupported page screen composition contract");
    }
    const saved = page?.screenComposition?.contentFramePct
      || screen?.surfaces?.[page?.role]?.contentFramePct
      || legacyContentFrame;
    const frame = {
      x: finite(saved.x, legacyContentFrame.x),
      y: finite(saved.y, legacyContentFrame.y),
      width: finite(saved.width, legacyContentFrame.width),
      height: finite(saved.height, legacyContentFrame.height),
    };
    if (frame.width <= 0 || frame.height <= 0 || frame.x < 0 || frame.y < 0
      || frame.x + frame.width > 100 || frame.y + frame.height > 100) {
      throw new Error("Invalid screen composition content frame");
    }
    return frame;
  }

  function pageFrame(frame, content) {
    return {
      x: content.x + finite(frame.x, 0) * content.width / 100,
      y: content.y + finite(frame.y, 0) * content.height / 100,
      width: finite(frame.width, 100) * content.width / 100,
      height: finite(frame.height, 100) * content.height / 100,
    };
  }

  function isMonthBackCompositionElement(element) {
    const type = ({ frame: "image-frame", "monthly-calendar": "calendar", "school-object": "semantic-object" })[element?.type] || element?.type;
    return element?.role === "ai-month-back-component" || Boolean(element?.aiDesignComponent)
      || ["image-frame", "mini-calendar", "mini-calendar-prev", "mini-calendar-next", "month-date-strip", "memo"].includes(type)
      || ["monthly-goal", "monthly-todo", "weekly-planner"].includes(element?.role);
  }

  // Page objects use page percentages; calendar Master frames use content percentages.
  // Invert pageFrame before computing a detached title relative to an explicit grid.
  function contentRelativeFrame(frame, content) {
    if (!(content?.width > 0 && content?.height > 0)) throw new Error("Invalid content frame");
    return {
      x: (finite(frame?.x, 0) - content.x) / content.width * 100,
      y: (finite(frame?.y, 0) - content.y) / content.height * 100,
      width: finite(frame?.width, 100) / content.width * 100,
      height: finite(frame?.height, 100) / content.height * 100,
    };
  }

  function isImportedPageBackground(element) {
    return ['image','image-frame'].includes(element?.type) &&
      ['graphic-library-background','cover-background'].includes(element.role) &&
      Boolean(element.themeOrigin?.slotId);
  }
  // A near-full, axis-aligned background rectangle is the paper surface, not
  // a scheduler cell or an independent decorative object. Use the same rule
  // for every page role, including imported annual and special pages.
  function isPageBackgroundPanel(element) {
    if(element?.type!=='shape'||element.role!=='background-decoration'||(element.shapeType||'rect')!=='rect'
      ||element.visible===false||element.hidden===true||Number(element.rotation||0)!==0
      ||!/^#[0-9a-f]{6}$/i.test(element.style?.fill||''))return false;
    const {x,y,width,height}=element;
    return [x,y,width,height].every(Number.isFinite)&&x<=5&&y<=5&&width>=95&&height>=90&&x+width>=95&&y+height>=90;
  }
  function savePageBackgroundColor(page,color,elements=[],masterElements=[]) {
    if(!page||!/^#[0-9a-f]{6}$/i.test(color))return false;
    page.overrides||={};
    page.overrides.pageBackgroundColor=color;
    page.overrides.pageBackgroundEdited=true;
    if([...elements,...masterElements].some(isImportedPageBackground))page.overrides.pageBackgroundArtworkHidden=true;
    for(const element of elements.filter(isPageBackgroundPanel))element.style={...element.style,fill:color};
    return true;
  }
  // A page-local replacement never overwrites authored or native PDF artwork.
  const replacementBackground = e => e?.metadata?.pageBackgroundReplacement === true;
  // Persist intent independently of shape/image format and of the owning Master.
  const backgroundRoles = new Set(['background','page-background','graphic-package-background','graphic-library-background','ai-design-background','cover-background']);
  const visualLayerTypes = new Set(['image','image-frame','shape','vector','group']);
  function coversPage(e){
    const {x,y,width,height}=e||{};
    return [x,y,width,height].every(Number.isFinite)&&Number(e.rotation||0)===0&&x<=5&&y<=5&&x+width>=95&&y+height>=95&&width>=90&&height>=90;
  }
  // A semantic image still draws artwork even when its source is school data.
  // Offer it for an explicit page-local designation, never infer that data
  // binding or a full-page frame alone makes it an authored background.
  function assignableVisualLayer(e){
    if(visualLayerTypes.has(e?.type)||e?.type==='frame')return true;
    if(!['semantic-object','school-object'].includes(e?.type))return false;
    return (e.layoutPreset==='image-only'&&e.showTitle!==true&&e.showCaption!==true)
      || (['school-building','school-image'].includes(e.role)&&coversPage(e));
  }
  function declaredBackground(e){
    if(!e||replacementBackground(e))return false;
    if(backgroundRoles.has(e.role)||e.metadata?.isBackground===true||Boolean(e.backgroundPresetId)||Boolean(e.graphicSource?.pdfSource)||isPageBackgroundPanel(e))return true;
    // A decoration role alone on a small raster object may be an annual
    // calendar rule, not paper artwork. Full-page artwork and authored shapes
    // are background layers; other ambiguous objects can be assigned explicitly.
    return e.role==='background-decoration'&&(e.type==='shape'&&e.shapeType!=='line'||coversPage(e));
  }
  const layerKey=(scope,id)=>JSON.stringify([scope,id]);
  function originalBackground(e,page,scope=e?._scope){
    return !replacementBackground(e)&&(declaredBackground(e)||Boolean(scope&&Array.isArray(page?.overrides?.pageBackgroundLayers)&&page.overrides.pageBackgroundLayers.some(ref=>ref?.scope===scope&&ref?.id===e?.id)));
  }
  function backgroundLayerChoices(project,page){
    const local=project.book.elementsByPage?.[page.id]||[],master=project.template.masterElements?.[page.masterId]||[],shadowed=new Set(local.map(e=>e.shadowOfMasterElementId).filter(Boolean));
    return [...master.filter(e=>!shadowed.has(e.id)).map(e=>({e,scope:'master'})),...local.map(e=>({e,scope:'page'}))]
      .filter(({e,scope})=>e.id&&!replacementBackground(e)&&(declaredBackground(e)||assignableVisualLayer(e)||originalBackground(e,page,scope))&&e.visible!==false&&e.hidden!==true)
      .map(({e,scope})=>({id:e.id,scope,type:e.type,role:e.role||'',name:e.name||e.alt||e.title||({'school-building':'학교 전경 이미지','school-image':'학교 전경 이미지'}[e.role])||e.role||e.type,declared:declaredBackground(e),assigned:originalBackground(e,page,scope),fullPage:coversPage(e)}))
      .sort((a,b)=>Number(b.assigned)-Number(a.assigned)||Number(b.fullPage)-Number(a.fullPage));
  }
  function setBackgroundLayers(project,page,refs){
    if(!project.book.pageInstances.includes(page)||!Array.isArray(refs))throw Error('현재 페이지의 배경 개체를 확인하세요.');
    const allowed=new Map(backgroundLayerChoices(project,page).filter(item=>!item.declared).map(item=>[layerKey(item.scope,item.id),item]));
    const previous=Array.isArray(page.overrides?.pageBackgroundLayers)?page.overrides.pageBackgroundLayers:[],next=[];
    // Keep existing assignments to currently unavailable/hidden objects.
    for(const ref of previous)if(!allowed.has(layerKey(ref.scope,ref.id)))next.push(ref);
    for(const ref of refs){const key=layerKey(ref.scope,ref.id);if(!allowed.has(key))throw Error('배경 개체를 확인하세요.');if(!next.some(item=>layerKey(item.scope,item.id)===key))next.push({scope:ref.scope,id:ref.id});}
    if(JSON.stringify(previous)===JSON.stringify(next))return false;
    page.overrides||={};if(next.length)page.overrides.pageBackgroundLayers=next;else delete page.overrides.pageBackgroundLayers;
    return true;
  }
  // Visibility is independent of background classification. Missing overrides
  // preserve every pre-existing template's screen and PDF behavior.
  const hiddenBackgroundLayers = page => Array.isArray(page?.overrides?.pageBackgroundHiddenLayers)?page.overrides.pageBackgroundHiddenLayers:[];
  const backgroundLayerHidden = (element,page,scope=element?._scope) => hiddenBackgroundLayers(page).some(ref=>ref?.scope===scope&&ref?.id===element?.id);
  function backgroundLayerManagementChoices(project,page){
    const mode=backgroundMode(page);
    const originals=backgroundLayerChoices(project,page).filter(layer=>{
      // Replaced originals cannot be accidentally resurrected in the active
      // background list. Restore is the explicit route back to them.
      if(mode!=='original'&&layer.assigned)return false;
      return mode==='original'||layer.fullPage||backgroundLayerHidden({id:layer.id},page,layer.scope);
    }).map(layer=>({...layer,shown:!backgroundLayerHidden({id:layer.id},page,layer.scope),candidate:!layer.assigned}));
    const replacements=(project.book.elementsByPage?.[page.id]||[]).filter(e=>mode!=='original'&&replacementBackground(e)&&e.type==='image')
      .map(e=>({id:e.id,scope:'page',type:e.type,role:e.role,name:e.alt||'등록 이미지 배경',assigned:true,declared:true,fullPage:true,replacement:true,shown:!backgroundLayerHidden(e,page,'page')}));
    return [...replacements,...originals];
  }
  function setBackgroundLayerVisibility(project,page,changes){
    if(!project.book.pageInstances.includes(page)||!Array.isArray(changes))throw Error('현재 페이지의 배경 개체를 확인하세요.');
    const choices=new Map(backgroundLayerManagementChoices(project,page).map(layer=>[layerKey(layer.scope,layer.id),layer]));
    const before=hiddenBackgroundLayers(page),hidden=before.slice(),assigned=(page.overrides?.pageBackgroundLayers||[]).slice();
    for(const change of changes){
      const key=layerKey(change.scope,change.id),layer=choices.get(key);
      if(!layer||typeof change.shown!=='boolean')throw Error('배경 개체를 확인하세요.');
      if(layer.shown===change.shown)continue;
      const ref={scope:layer.scope,id:layer.id},index=hidden.findIndex(r=>layerKey(r.scope,r.id)===key);
      if(change.shown&&index>=0)hidden.splice(index,1);
      if(!change.shown&&index<0)hidden.push(ref);
      // A manually hidden full-page candidate is explicitly a background.
      // Never remove a background designation when hiding it.
      if(backgroundMode(page)==='original'&&!layer.replacement&&!layer.assigned&&!assigned.some(r=>layerKey(r.scope,r.id)===key))assigned.push(ref);
    }
    if(JSON.stringify(before)===JSON.stringify(hidden))return false;
    page.overrides||={};
    if(hidden.length)page.overrides.pageBackgroundHiddenLayers=hidden;else delete page.overrides.pageBackgroundHiddenLayers;
    if(assigned.length)page.overrides.pageBackgroundLayers=assigned;
    return true;
  }
  function coverFallbackAllowed(page,elements){
    return backgroundMode(page)==='original'&&!hiddenBackgroundLayers(page).length&&!hasAuthoredBackground(elements);
  }
  const backgroundMode = p => ['image','color'].includes(p?.overrides?.pageBackground?.mode)?p.overrides.pageBackground.mode:'original';
  function originalBackgroundPage(page){
    if(backgroundMode(page)==='original')return page;
    const overrides={...page.overrides};delete overrides.pageBackground;return {...page,overrides};
  }
  function productionFrame(project){
    const size=project?.productType?.pageSize||{},prod=project?.productType?.productionSize||{},w=Number(size.width),h=Number(size.height),bleed=Number(project?.template?.resources?.exportSettings?.bleed??3),W=Number(prod.width??w+2*bleed),H=Number(prod.height??h+2*bleed);
    if((size.unit&&size.unit!=='mm')||![w,h,W,H].every(Number.isFinite)||w<=0||h<=0||W<w||H<h)throw Error('달력 제작 규격을 확인하세요.');
    return {x:-(W-w)/2/w*100,y:-(H-h)/2/h*100,width:W/w*100,height:H/h*100,widthMm:W,heightMm:H};
  }
  function backgroundDpi(project,asset,fit='cover',zoom=1){
    const f=productionFrame(project),x=Number(asset?.width)/f.widthMm*25.4,y=Number(asset?.height)/f.heightMm*25.4;
    return !Number.isFinite(x)||!Number.isFinite(y)||x<=0||y<=0?null:Math.floor((fit==='contain'?Math.max(x,y):Math.min(x,y))/(fit==='fill'?1:Math.max(1,zoom)));
  }
  function setPageBackground(project,pages,settings,asset){
    const mode=settings?.mode,color=settings?.color||'#ffffff',fit=settings?.fit||'cover';
    if(!Array.isArray(pages)||!pages.length||!['original','image','color'].includes(mode)||!/^#[0-9a-f]{6}$/i.test(color))throw Error('배경 설정을 확인하세요.');
    if(mode==='image'&&(!asset?.id||!asset.src||!['cover','contain','fill'].includes(fit)))throw Error('배경 이미지를 선택하세요.');
    const opacity=Number.isFinite(Number(settings.opacity??1))?Math.max(0,Math.min(1,Number(settings.opacity??1))):1;
    const {x,y,width,height}=productionFrame(project),zoom=fit==='fill'?1:Math.max(1,Math.min(2,Number(settings.zoom)||1)),focal={x:Math.max(0,Math.min(1,Number(settings.focalX??.5))),y:Math.max(0,Math.min(1,Number(settings.focalY??.5)))};
    if(!Number.isFinite(focal.x)||!Number.isFinite(focal.y))throw Error('이미지 위치를 확인하세요.');
    const layer=(page,suffix,zIndex)=>({id:'page-background.'+page.id+'.'+suffix,role:'graphic-library-background',x,y,width,height,zIndex,locked:true,selectable:false,editable:false,replaceable:false,userReplaceable:false,permissions:{move:false,resize:false,delete:false,replaceImage:false,imageFit:false,editText:false,editStyle:false},metadata:{pageBackgroundReplacement:true},style:{exactFrame:true}});
    const targets=pages.map(page=>{
      if(!project.book.pageInstances.includes(page))throw Error('현재 템플릿의 페이지를 선택하세요.');
      const list=(project.book.elementsByPage?.[page.id]||[]).filter(e=>!replacementBackground(e));
      if(mode!=='original')list.push({...layer(page,'color',-10000),type:'shape',shapeType:'rect',style:{exactFrame:true,fill:color,strokeWidth:0,borderRadius:0}});
      if(mode==='image')list.push({...layer(page,'image',-9999),type:'image',src:asset.src,assetId:asset.id,assetRef:{ref:'template',id:asset.id},alt:asset.alt||'페이지 배경',opacity,fit,focalPoint:focal,image:{src:asset.src,fit,scale:zoom,offsetX:0,offsetY:0},...(asset.printSource?{printSource:{...asset.printSource,approved:false}}:{})});
      const originalLayers=backgroundLayerChoices(project,page),scopeRefs=(page.overrides?.pageBackgroundLayers||[]).slice();
      if(mode!=='original')for(const choice of originalLayers){
        // Full-page raster artwork and full-page school-building artwork are
        // background candidates only when the author explicitly replaces the page background.
        if(choice.assigned||!(backgroundLayerHidden({id:choice.id},page,choice.scope)||(choice.fullPage&&(choice.type==='image'||['school-building','school-image'].includes(choice.role)))))continue;
        if(!scopeRefs.some(ref=>ref.scope===choice.scope&&ref.id===choice.id))scopeRefs.push({scope:choice.scope,id:choice.id});
      }
      return {page,list,scopeRefs};
    });
    project.book.elementsByPage||={};
    if(mode==='image'){project.template.resources||={};project.template.resources.assets||=[];if(!project.template.resources.assets.some(a=>a.id===asset.id))project.template.resources.assets.push(asset);}
    for(const {page,list,scopeRefs} of targets){
      page.overrides||={};
      // A new replacement must be visible; restoration restores all original layers.
      delete page.overrides.pageBackgroundHiddenLayers;
      if(mode==='original')delete page.overrides.pageBackground;
      else {page.overrides.pageBackground={mode,color,...(mode==='image'?{assetId:asset.id,fit,zoom,opacity,focalX:focal.x,focalY:focal.y}:{})};
        if(scopeRefs.length)page.overrides.pageBackgroundLayers=scopeRefs;}
      project.book.elementsByPage[page.id]=list;
    }
    return targets.length;
  }
  function visibleElements(page, masterElements = [], localElements = []) {
    const shadowed = new Set(localElements.map(element => element.shadowOfMasterElementId).filter(Boolean));
    return [
      ...masterElements.filter(element => !shadowed.has(element.id)
        && (!page?.monthFrontComposition?.replaceMasterContent || originalBackground(element,page,'master') || replacementBackground(element))
        && (!(page?.schedulerLayout?.replaceMasterContent || page?.aiMonthBackComposition?.layoutId?.startsWith("editor-basic-")) || ["graphic-package-background","graphic-library-background","ai-design-background","background-decoration"].includes(element.role))
        && (page?.aiDesignBase?.mode !== "neutral" || !(
          element.role === "background-decoration" || element.role === "ai-design-background" || Boolean(element.backgroundPresetId)
        ))
        && (page?.aiMonthBackComposition?.mode !== "generated-layout" || !isMonthBackCompositionElement(element))
      ).map(element => ({ ...element, _scope: "master" })),
      ...localElements.map(element => ({ ...element, _scope: "page" })),
    ].map(element=>element._scope==='master'&&page?.overrides?.pageBackgroundEdited===true
      &&/^#[0-9a-f]{6}$/i.test(page.overrides.pageBackgroundColor||'')&&isPageBackgroundPanel(element)
      ?{...element,style:{...element.style,fill:page.overrides.pageBackgroundColor}}:element)
    .filter(element => element.visible !== false && element.hidden !== true && !backgroundLayerHidden(element,page) && (replacementBackground(element)?backgroundMode(page)!=="original":backgroundMode(page)==="original"||!originalBackground(element,page)) && !(page?.overrides?.pageBackgroundArtworkHidden===true&&isImportedPageBackground(element))).sort((left, right) => (Number(left.zIndex) || 0) - (Number(right.zIndex) || 0));
  }

  // Object identity is independent of the month and of the surface number.
  function monthlyObjectKey(page, item) {
    if (item?.monthlyObjectKey) return item.monthlyObjectKey;
    if (["monthly-front","monthly-back"].includes(page?.role)) {
      const slot = item?.themeOrigin?.slotId;
      if (typeof slot === "string" && /^p\d+\./.test(slot))
        return "theme:"+slot.replace(/^p\d+\./,"");
      if (item?.id?.startsWith("theme.") && item.type==="text" && ["month-label","planner-month"].includes(item.role))
        return "theme:month-label";
    }
    if (page?.schedulerLayout?.id && item?.id?.startsWith("scheduler."+page.id+".")) {
      return "scheduler:"+page.schedulerLayout.id+":"+item.id.slice(("scheduler."+page.id+".").length).replace(/^p\d+\./,"");
    }
    if (page?.aiMonthBackComposition?.layoutId?.startsWith("editor-basic-") && item?.aiDesignComponent)
      return "basic:"+page.aiMonthBackComposition.layoutId+":"+item.aiDesignComponent;
    return "";
  }

  function visibleObjectRefs(project, page) {
    const masters=project.template.masterElements?.[page.masterId]||[],locals=project.book.elementsByPage?.[page.id]||[];
    return visibleElements(page,masters,locals).map(view=>(view._scope==="master"?masters:locals).find(item=>item.id===view.id)).filter(Boolean);
  }

  function monthlyKeyMatches(project,page,item) {
    const key=monthlyObjectKey(page,item);
    if(!key)return null;
    if(visibleObjectRefs(project,page).filter(candidate=>monthlyObjectKey(page,candidate)===key&&candidate.type===item.type).length!==1)return [item];
    return (project.book.pageInstances||[]).filter(target=>target.role===page.role).flatMap(target=>{
      const matches=visibleObjectRefs(project,target).filter(candidate=>monthlyObjectKey(target,candidate)===key&&candidate.type===item.type);
      return matches.length===1?matches:[];
    }).filter((value,index,array)=>array.indexOf(value)===index);
  }

  // The imported note and its heading are independently editable text/lines,
  // but use their stable source-slot identity to expose the title on the note too.
  function linkedMemoHeading(project,page,memo) {
    if(memo?.type!=="memo"||monthlyObjectKey(page,memo)!=="theme:memo")return null;
    const visible=visibleObjectRefs(project,page);
    if(visible.filter(candidate=>candidate.type==="memo"&&monthlyObjectKey(page,candidate)==="theme:memo").length!==1)return null;
    const headings=visible.filter(candidate=>candidate.type==="text"&&candidate.role==="memo-heading"&&monthlyObjectKey(page,candidate)==="theme:memo-heading");
    return headings.length===1?headings[0]:null;
  }
  function applyMonthTextFormat(project,page,item,format) {
    const model=root.ACDLProjectDocument;
    if(!model?.isPageMonthBinding(item?.binding)||!model.monthTextFormats.includes(format))return 0;
    const matches=monthlyKeyMatches(project,page,item);
    if(!matches||matches.length<2)return 0;
    for(const other of matches){
      other.binding="calendar.currentMonth";other.bindingEnabled=true;other.format=format;
    }
    return matches.length;
  }
  function applyMemoHeadingStyle(project,page,item,style) {
    const heading=linkedMemoHeading(project,page,item);
    if(!heading)return false;
    heading.style={...heading.style,...style};
    return true;
  }
  function propagateMemoHeadingStyle(project,page,item,matches) {
    const heading=linkedMemoHeading(project,page,item);
    if(!heading)return 0;
    let count=0;
    for(const target of project.book.pageInstances||[]){
      if(target.role!==page.role||target.id===page.id)continue;
      const memo=visibleObjectRefs(project,target).find(candidate=>matches.includes(candidate));
      const other=linkedMemoHeading(project,target,memo);
      if(!other||other===heading)continue;
      // Only typography is copied. The destination's own text, frame and month remain intact.
      other.style||={};
      for(const key of ["fontFamily","fontSize","fontWeight","color","textAlign"]){
        if(Object.hasOwn(heading.style||{},key))other.style[key]=heading.style[key];else delete other.style[key];
      }
      count++;
    }
    return count;
  }

  // On a per-page composition, a shared Master object would be hidden on the
  // replaced page and visible on unreplaced pages. Add explicit page copies instead.
  function addMonthlyPageCopies(project, page, item) {
    const key=item.monthlyObjectKey||"added:"+item.id;
    item.monthlyObjectKey=key;
    const pages=(project.book.pageInstances||[]).filter(target=>target.role===page.role);
    for(const target of pages){
      if(target.id===page.id)continue;
      const items=project.book.elementsByPage[target.id]||=([]);
      if(items.some(candidate=>monthlyObjectKey(target,candidate)===key))continue;
      const copy=typeof structuredClone==="function"?structuredClone(item):JSON.parse(JSON.stringify(item));
      copy.id=target.id+".monthly-add."+item.id;
      delete copy.shadowOfMasterElementId;delete copy.originScope;delete copy.masterId;delete copy.masterRole;
      items.push(copy);
    }
    return pages.length;
  }

  // A legacy cover placeholder must never compete with an authored background,
  // including when its screen preview is replaced with a native PDF at print time.
  function hasAuthoredBackground(elements) {
    return (elements || []).some(element => element.visible !== false && element.hidden !== true
      && element.printable !== false && Number(element.opacity ?? 1) !== 0
      && ["graphic-package-background", "graphic-library-background", "ai-design-background", "background-decoration"].includes(element.role));
  }

  function frameFromPercent(frame, size) {
    if (!(size?.width > 0 && size?.height > 0)) throw new Error("Invalid page size");
    return {
      x: finite(frame?.x, 0) / 100 * size.width,
      y: finite(frame?.y, 0) / 100 * size.height,
      width: finite(frame?.width, 100) / 100 * size.width,
      height: finite(frame?.height, 100) / 100 * size.height,
    };
  }

  function frameToPercent(frame, size) {
    if (!(size?.width > 0 && size?.height > 0)) throw new Error("Invalid page size");
    const round = value => Math.round(value * 1000000) / 1000000;
    return {
      x: round(finite(frame?.x, 0) / size.width * 100),
      y: round(finite(frame?.y, 0) / size.height * 100),
      width: round(finite(frame?.width, 0) / size.width * 100),
      height: round(finite(frame?.height, 0) / size.height * 100),
    };
  }

  const api = Object.freeze({ version, contentFrame, pageFrame, contentRelativeFrame, visibleElements, isImportedPageBackground, isPageBackgroundPanel, savePageBackgroundColor, backgroundMode, originalBackgroundPage, productionFrame, backgroundDpi, setPageBackground, replacementBackground, originalBackground, backgroundLayerChoices, setBackgroundLayers, backgroundLayerManagementChoices, setBackgroundLayerVisibility, backgroundLayerHidden, coverFallbackAllowed, visibleObjectRefs, monthlyObjectKey, monthlyKeyMatches, linkedMemoHeading, applyMonthTextFormat, applyMemoHeadingStyle, propagateMemoHeadingStyle, addMonthlyPageCopies, hasAuthoredBackground, isMonthBackCompositionElement, frameFromPercent, frameToPercent });
  root.ACDLSharedScreenComposition = api;
  // This package is ESM; consumers share the explicit global API.
  // A free module.exports here can overwrite the enclosing Next.js page bundle.
})(globalThis);

