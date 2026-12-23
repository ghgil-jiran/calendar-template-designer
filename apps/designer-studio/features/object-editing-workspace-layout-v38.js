function openEditorImageRegistration(){
 if(!project||!confirmDiscardInspectorChanges())return;
 const initialProject=project,staged=[],selected=new Set(),pendingRemoval=new Set();let busy=false;
 const dialog=document.createElement("dialog");dialog.setAttribute("aria-label","이미지 추가");dialog.style.cssText="width:min(1000px,94vw);max-height:90vh;padding:24px;border:1px solid #dbe1e8;border-radius:16px;color:#17202e;overflow:auto";
 const roles=[["school-logo","교표"],["school-building","학교 전경"],["school-song","교가"],["school-tree","교목"],["school-flower","교화"],["school-custom-image","기타 학교 이미지"]];
 dialog.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><h2>이미지 추가</h2><button type="button" data-close>닫기 ×</button></div><h3>이미지를 라이브러리에 등록하기</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><section style="border:1px solid #dbe1e8;border-radius:12px;padding:16px"><strong>학교 공통 이미지</strong><p>교표·학교 전경·교가·교목·교화 등의 용도를 지정하세요.</p><input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-files="school"><button type="button" data-upload="school">학교 공통 이미지 올리기</button><div data-list="school"></div></section><section style="border:1px solid #dbe1e8;border-radius:12px;padding:16px"><strong>샘플 이미지</strong><p>사진을 여러 장 등록하고 편집기에서 나중에 배정하세요.</p><input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-files="month"><button type="button" data-upload="month">샘플 이미지 올리기</button><div data-list="month"></div></section></div><p>JPG·PNG·WebP · 한 장 25MB · 이번 등록 최대 50장, 합계 250MB</p><p>학교 공통 이미지는 연결된 개체에 반영됩니다. 샘플 이미지는 왼쪽 목록에서 사진 영역으로 끌어다 놓으세요. 템플릿 저장 시 최종 저장됩니다.</p><p role="status" data-status></p><div style="display:flex;justify-content:flex-end"><button type="button" class="primary" data-save>저장하기</button></div>`;
 document.body.append(dialog);const $q=s=>dialog.querySelector(s),status=$q("[data-status]"),save=$q("[data-save]");
 const close=()=>{if(busy)return;if((staged.length||pendingRemoval.size)&&!confirm("저장하지 않은 이미지 추가·삭제를 취소할까요?"))return;dialog.close()};dialog.addEventListener("close",()=>dialog.remove());dialog.addEventListener("cancel",e=>{e.preventDefault();close()});$q("[data-close]").onclick=close;
 function refresh(){
  const library=window.ACDLTEImageLibrary,protectedIds=library.protectedSampleImageIds(project);
  for(const type of ["school","month"]){const list=$q(`[data-list="${type}"]`);const count=window.ACDLTEImageLibrary.entries(project,type==="school"?"school":"sample").length;
   list.replaceChildren();const caption=document.createElement("p");caption.textContent=`등록 ${count}장 · 추가 예정 ${staged.filter(a=>a.type===type).length}장`;list.append(caption);
   if(type==="month"){
    const controls=document.createElement("div");controls.style.cssText="display:flex;gap:6px;flex-wrap:wrap;align-items:center";
    const available=library.entries(project,"sample").filter(a=>!protectedIds.has(a.id)&&!pendingRemoval.has(a.id));
    const button=(label,action,disabled)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=busy||disabled;b.onclick=action;controls.append(b);};
    button("미사용 전체 선택",()=>{available.forEach(a=>selected.add(a.id));refresh();},!available.length);
    button("선택 해제",()=>{selected.clear();refresh();},!selected.size);
    button(`선택 삭제 (${selected.size})`,()=>{for(const id of selected)if(!protectedIds.has(id))pendingRemoval.add(id);selected.clear();refresh();},!selected.size);
    if(pendingRemoval.size)button(`삭제 예정 ${pendingRemoval.size}장 취소`,()=>{pendingRemoval.clear();refresh();},false);
    list.append(controls);const help=document.createElement("small");help.textContent="사용 중인 이미지와 Master 등에서 참조하는 이미지는 삭제할 수 없습니다.";list.append(help);
   }
   const registered=window.ACDLTEImageLibrary.entries(project,type==="school"?"school":"sample");
   if(registered.length){const tray=document.createElement("div");tray.style.cssText="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0";for(const asset of registered){const thumb=document.createElement("img");window.ACDLTemplateRemotePersistence?.bindDeferredImage?window.ACDLTemplateRemotePersistence.bindDeferredImage(thumb,asset.thumbnail):thumb.src=asset.thumbnail;thumb.alt=asset.name||asset.alt||"등록 이미지";thumb.title=thumb.alt;thumb.style.cssText="width:48px;height:40px;object-fit:cover;border-radius:4px";if(type==="month"){
     const card=document.createElement("label");card.style.cssText="display:flex;align-items:center;gap:3px;position:relative;padding:3px;border:1px solid #dbe1e8;border-radius:5px";
     if(pendingRemoval.has(asset.id)){card.style.opacity=".4";card.title="삭제 예정";}else if(protectedIds.has(asset.id)){card.title="사용 중 또는 참조 중";const mark=document.createElement("small");mark.textContent="사용";card.append(mark);}else{const check=document.createElement("input");check.type="checkbox";check.checked=selected.has(asset.id);check.disabled=busy;check.setAttribute("aria-label",asset.name+" 삭제 선택");check.onchange=()=>{if(check.checked)selected.add(asset.id);else selected.delete(asset.id);refresh();};card.append(check);}
     card.append(thumb);tray.append(card);
    }else tray.append(thumb);}list.append(tray);}
   staged.filter(a=>a.type===type).forEach(a=>{const row=document.createElement("div");row.style.cssText="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap";const img=document.createElement("img");img.src=a.preview||a.image;img.style.cssText="width:46px;height:38px;object-fit:cover";const name=document.createElement("span");name.textContent=a.file.name;name.style.overflowWrap="anywhere";row.append(img,name);
    if(type==="school"){const select=document.createElement("select");for(const [value,label] of roles)select.add(new Option(label,value));select.value=a.role;select.onchange=()=>{a.role=select.value};row.append(select);}
    const remove=document.createElement("button");remove.type="button";remove.textContent="삭제";remove.disabled=busy;remove.onclick=()=>{staged.splice(staged.indexOf(a),1);refresh()};row.append(remove);list.append(row);});
  }
  save.disabled=busy||(!staged.length&&!pendingRemoval.size);dialog.querySelectorAll("[data-upload]").forEach(b=>b.disabled=busy);
 }
 dialog.querySelectorAll("[data-upload]").forEach(b=>b.onclick=()=>$q(`[data-files="${b.dataset.upload}"]`).click());
 dialog.querySelectorAll("[data-files]").forEach(input=>input.onchange=async()=>{const files=[...input.files];input.value="";busy=true;refresh();const errors=[];
  for(const file of files){if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>25*1024*1024||staged.length>=50||staged.reduce((n,a)=>n+a.file.size,0)+file.size>250*1024*1024){errors.push(file.name);continue;}
   try{if(input.dataset.files==="school")staged.push({type:"school",file,role:"school-custom-image",image:await compressImageFile(file)});else{const stored=await window.ACDLAssetStore.storeImage(file,{previewMax:900,previewQuality:.78});const inspection=initialProject.template?.nativePrintAuthoring?.enabled===true?await window.ACDLNativePrintAuthoring.inspectPrintImageFile(file,initialProject.template.nativePrintAuthoring.contract?.outputIntent):null;staged.push({type:"month",file,stored,preview:stored.preview,inspection});}}catch(err){errors.push(file.name);}
  }busy=false;status.textContent=errors.length?"등록할 수 없는 파일: "+errors.join(", "):"";refresh();
 });
 save.onclick=()=>{if(busy||(!staged.length&&!pendingRemoval.size)||project!==initialProject)return;const school=staged.filter(a=>a.type==="school"),specific=school.filter(a=>a.role!=="school-custom-image");if(new Set(specific.map(a=>a.role)).size!==specific.length){status.textContent="학교 공통 이미지 용도가 중복되었습니다. 용도별 한 장을 선택하세요.";return;}
  if(specific.some(a=>projectSampleAssets().some(b=>a.role===b.role))&&!confirm("이미 등록된 학교 공통 이미지의 연결을 새 이미지로 교체할까요?"))return;
  const library=window.ACDLTEImageLibrary,protectedIds=library.protectedSampleImageIds(project);
  if([...pendingRemoval].some(id=>protectedIds.has(id))){status.textContent="사용 중인 이미지가 포함되어 삭제하지 않았습니다. 다시 선택해 주세요.";pendingRemoval.clear();refresh();return;}
  snapshot();ensureAssetResources();project.template.resources.assets||=[];
  const removed=library.removeUnusedSampleImages(project,pendingRemoval).removed;
  for(const a of staged){if(a.type==="school"){registerEditorSchoolImage({role:a.role,name:a.file.name,image:a.image,fileName:a.file.name,mimeType:a.file.type,enteredName:""});continue;}
   const asset={id:"editor-photo."+a.stored.assetId,assetId:a.stored.assetId,kind:"image",origin:"editor-monthly-photo",src:a.stored.original,previewSrc:a.stored.preview,alt:a.file.name,originalBytes:a.file.size,...(a.inspection?{printSource:{assetId:a.stored.assetId,...a.inspection}}:{})};
   const index=project.template.resources.assets.findIndex(b=>b.id===asset.id);if(index<0)project.template.resources.assets.push(asset);else project.template.resources.assets[index]=asset;
  }if(staged.every(a=>a.type==="month"))editorImageLibraryTab="sample";else if(staged.every(a=>a.type==="school"))editorImageLibraryTab="school";
   editorImageLibrarySelectedId=null;markDirty();dialog.close();render();showEditorToast(`이미지 ${staged.length}장 등록 · ${removed.length}장 삭제. 템플릿을 저장하면 최종 반영됩니다.`);
 };
 refresh();dialog.showModal();
}

(()=>{

 const policy=window.ACDLUserEditingPolicy;
 const previousNormalize=normalizeElementData;
 normalizeElementData=function(){const result=previousNormalize.apply(this,arguments);policy.normalizeProject(project);return result};
 const permissionControls=[['move','위치 이동'],['resize','크기 변경'],['rotate','개체 회전'],['color','색상·스타일 변경'],['content','콘텐츠 편집'],['delete','삭제'],['duplicate','복제'],['layer','겹침 순서 변경']];
 const previousPermissionHTML=permissionHTML;
 permissionHTML=function(item){
  if(project?.productionCorrection)return previousPermissionHTML(item);
  policy.normalizeProject(project);policy.normalizeElement(item);
  const page=selectedPage(),pageObjects=['desk','poster'].includes(project.productType?.category),defaults=pageObjects?window.ACDLEditorSession?.customerRights?.(project,page,item,item.permissions):null,p=defaults?{...item.permissions,...defaults,color:defaults.textStyle||defaults.fill,delete:defaults.visibility,...item.customerEditingRestrictions}:item.permissions,editing=project.template.userEditing,photo=policy.isImage(item),managed=policy.managedImage(item);
  const checkbox=(key,label,disabled=false)=>`<label class="permission-compact-option"><input type="checkbox" data-user-permission="${key}" ${p[key]?'checked':''} ${disabled?'disabled':''}><span>${label}</span></label>`;
  const additionLabel={image:'새 이미지 추가',text:'자유 텍스트 추가'};
  const additions=['image','text'].map(key=>`<label class="permission-compact-option"><input type="checkbox" data-template-addition="${key}" ${(pageObjects?editing.restrictions?.additions?.[key]!==false:editing.additions[key])?'checked':''}><span>${additionLabel[key]} 허용</span></label>`).join('');
  const overrides=['image','text'].map(key=>{const value=pageObjects?page?.userEditing?.restrictions?.additions?.[key]:page?.userEditing?.additions?.[key],selected=typeof value==='boolean'?String(value):'inherit';return `<label>${additionLabel[key]}<select data-page-addition="${key}" ${page?'':'disabled'}>${[['inherit','템플릿 기본값 사용'],['true','이 면에서 허용'],['false','이 면에서 금지']].map(([value,label])=>`<option value="${value}" ${selected===value?'selected':''}>${label}</option>`).join('')}</select></label>`}).join('');
  const monthlyScope=['monthly-front','monthly-back'].includes(page?.role)&&matchingMonthlyObjectsFor(item).length>1;
  return `<div class="section element-inspector"><div class="inspector-group"><div class="inspector-group-title"><span>선택 개체의 사용자 편집</span></div><p class="permission-help">사용자가 바꿀 수 있는 항목을 선택합니다. 학교 정보·일정 입력은 연결 데이터에서 관리합니다.</p>${photo?checkbox('replaceImage','이미지 교체',managed)+checkbox('imageFit','프레임 안쪽 위치·확대·회전 조정'):''}${managed?'<p class="hint">학교 공통 이미지는 입력 정보에서 교체합니다. 면별 이미지 교체는 보호됩니다.</p>':''}${permissionControls.map(([key,label])=>checkbox(key,label,key==='delete'&&item.required===true)).join('')}<label class="permission-compact-option"><input type="checkbox" id="graphicRequired" ${item.required?'checked':''}><span>필수 개체 · 사용자 삭제 방지</span></label>${monthlyScope?`<label class="permission-compact-option"><input type="checkbox" id="applyMonthlyPermissions" ${item.shadowOfMasterElementId?'':'checked'}><span>같은 월력 ${page.role==='monthly-front'?'앞면':'뒷면'} 전체에 개체 권한 적용</span></label>`:''}</div><div class="inspector-group"><div class="inspector-group-title"><span>템플릿의 추가 허용</span></div>${additions}<p class="hint">추가한 이미지·텍스트는 사용자가 편집할 수 있습니다. 면수·순서·출력 규격은 보호됩니다.</p></div><div class="inspector-group"><div class="inspector-group-title"><span>현재 면의 추가 허용</span></div>${overrides}</div><p class="hint">사용자 서비스의 편집 기능 연결은 다음 단계에서 적용됩니다.</p><button id="applyGraphicPermissions" class="action">권한 설정 저장</button></div>`;
 };
 const $=id=>document.getElementById(id),host=$('insertSidebarHost'),drawer=$('objectDrawer'),body=drawer?.querySelector('.drawer-body');
 if(!host||!body)return;
 const previewMenu=$('previewMenuBtn'),previewDropdown=$('previewMenuDropdown');
 previewMenu?.addEventListener('click',event=>{event.stopPropagation();previewDropdown?.classList.toggle('hidden');$('templateMenuDropdown')?.classList.add('hidden')});
 document.addEventListener('click',event=>{if(!event.target.closest('.preview-menu-wrap'))previewDropdown?.classList.add('hidden')});
 previewDropdown?.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>previewDropdown.classList.add('hidden')));
 const panels={
  school:$('insertSchoolPanel'),
  calendar:$('insertCalendarPanel'),
  images:$('insertImagesPanel')
 };
 const schoolSections=[...body.querySelectorAll('[data-library-section="school"]')]
  .filter(section=>section.id!=='registeredAssetSection');
 panels.school.append(...schoolSections);
 const calendarSection=$('calendarObjectSection');
 calendarSection.querySelector('.object-grid').prepend(...body.querySelectorAll('[data-v36-year],[data-v36-month]'));
 panels.calendar.append(calendarSection);
 panels.images.append($('registeredAssetSection'));

 const sidebarButtons=[...host.parentElement.querySelectorAll('[data-insert-panel]')];
 function selectInsertPanel(panel){
  sidebarButtons.forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.insertPanel===panel)));
  Object.entries(panels).forEach(([name,node])=>node.classList.toggle('hidden',name!==panel));
  if(panel==='images')renderRegisteredAssetLibrary();
 }
 sidebarButtons.forEach(button=>button.addEventListener('click',()=>{
  if(button.dataset.insertPanel==='images'){selectInsertPanel('images');openEditorImageRegistration();return;}
  selectInsertPanel(button.getAttribute('aria-expanded')==='true'?null:button.dataset.insertPanel);
 }));
 const schoolButtons=[...panels.school.querySelectorAll('[data-insert-school]')];
 function selectSchoolObjects(group){
  schoolButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.insertSchool===group)));
  schoolSections.forEach(section=>{
   const sectionGroup=section.querySelector('[data-school-text-add]')?'text':'objects';
   section.classList.toggle('hidden',sectionGroup!==group);
  });
 }
 schoolButtons.forEach(button=>button.addEventListener('click',()=>selectSchoolObjects(button.dataset.insertSchool)));
 selectSchoolObjects('objects');

 $('sidebarSchoolInfo').addEventListener('click',()=>openResourceModal('school'));
 $('sidebarSchedule').addEventListener('click',()=>openResourceModal('schedule'));
 $('repairThemePhotoRights')?.addEventListener('click',()=>{
  if(!project||preview||appMode!=='designer'||project.productionCorrection||!confirmDiscardInspectorChanges())return;
  const count=window.ACDLProjectDocument.themePhotoRepairCandidates(project).length;
  if(!count)return;
  if(!confirm(`TC에서 전달된 사진 프레임 ${count}개의 사용자 사진 교체 권한을 보완할까요? 배치·이미지·배경은 유지됩니다. 적용 후 템플릿 저장 및 게시가 필요합니다.`))return;
  snapshot();const changed=window.ACDLProjectDocument.repairThemePhotoRights(project);
  policy.normalizeProject(project);resetInspectorEditState();markDirty();render();
  showEditorToast(`사진 프레임 ${changed}개의 교체 권한을 보완했습니다. 템플릿을 저장하고 다시 게시하세요.`);
 });
 const imageTabs=[...panels.images.querySelectorAll('[data-image-library-tab]')];
 imageTabs.forEach(button=>button.addEventListener('click',()=>{
  editorImageLibraryTab=button.dataset.imageLibraryTab;editorImageLibrarySelectedId=null;
  imageTabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));
  renderRegisteredAssetLibrary();
 }));
 // Delegate to the stable page container because drawing rebuilds the page's objects.
 const imageMime=window.ACDLTEImageLibrary.MIME;
 let dropHighlight=null;
 function clearImageDrop(){dropHighlight?.classList.remove('te-image-drop-target');dropHighlight=null;}
 function endImageDrag(){clearImageDrop();document.body.classList.remove('te-image-dragging');}
 function imageDropTarget(event){
  if(!project||preview||appMode!=='designer'||project.productionCorrection)return null;
  const page=$('page');if(!page||!page.contains(event.target))return null;
  const box=event.target.closest('.free-element')||document.elementsFromPoint(event.clientX,event.clientY).map(node=>node.closest('.free-element')).find(node=>node&&page.contains(node));
  if(!box||!page.contains(box))return null;
  const scope=box.dataset.scope,id=box.dataset.elementId;
  if(!['page','master'].includes(scope)||!id)return null;
  const item=(scope==='master'?masterElements():pageElements()).find(object=>object.id===id);
  return {box,scope,id,item};
 }
 function carriesLibraryImage(event){return Array.from(event.dataTransfer?.types||[]).includes(imageMime);}
 document.addEventListener('dragover',event=>{
  if(!carriesLibraryImage(event))return;
  if(!$('page')?.contains(event.target)){clearImageDrop();return;}
  event.preventDefault();
  const target=imageDropTarget(event),asset=window.ACDLTEImageLibrary.find(project,editorImageLibrarySelectedId);
  const allowed=target&&window.ACDLTEImageLibrary.eligible(target.item,asset);
  event.dataTransfer.dropEffect=allowed?'copy':'none';
  if(dropHighlight!==target?.box||!allowed)clearImageDrop();
  if(allowed){dropHighlight=target.box;dropHighlight.classList.add('te-image-drop-target');}
 },true);
 document.addEventListener('drop',event=>{
  if(!carriesLibraryImage(event))return;
  event.preventDefault();event.stopPropagation();
  const target=imageDropTarget(event),asset=window.ACDLTEImageLibrary.find(project,event.dataTransfer.getData(imageMime));
  endImageDrag();
  if(!target||!window.ACDLTEImageLibrary.eligible(target.item,asset)){showEditorToast('사진을 넣을 수 있는 이미지 영역에 놓아 주세요.');return;}
  applyEditorLibraryImage(asset,target.id,target.scope);
 },true);
 document.addEventListener('dragend',endImageDrag,true);
 document.addEventListener('dragleave',event=>{if(!$('page')?.contains(event.relatedTarget))clearImageDrop();});

 const popover=$('teAddPopover'),addButton=$('openObjectDrawerBtn');
 // Keep the flyout outside the scrollable toolbar and its stacking context.
 document.body.append(popover);
 function positionAddPopover(){
  if(popover.classList.contains('hidden'))return;
  const bounds=addButton.getBoundingClientRect(),height=popover.offsetHeight;
  popover.style.top=`${Math.max(8,Math.min(bounds.bottom+5,window.innerHeight-height-8))}px`;
  popover.style.left=`${Math.max(8,Math.min(bounds.left,window.innerWidth-popover.offsetWidth-8))}px`;
 }
 function showAddPopover(open){popover.classList.toggle('hidden',!open);addButton.setAttribute('aria-expanded',String(open));if(open)positionAddPopover();}
 addButton.addEventListener('click',event=>{
  event.stopImmediatePropagation();
  drawer.classList.add('hidden');
  showAddPopover(popover.classList.contains('hidden'));
 },true);
 popover.addEventListener('click',event=>{if(event.target.closest('button'))showAddPopover(false)},true);
 document.addEventListener('click',event=>{
  if(!popover.contains(event.target)&&!addButton.contains(event.target))showAddPopover(false);
 });
 window.addEventListener('resize',positionAddPopover);
 document.addEventListener('scroll',positionAddPopover,true);
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!popover.classList.contains('hidden')){
   showAddPopover(false);
   addButton.focus();
  }
 });
 $('teOpenGraphics').addEventListener('click',()=>$('openCommonGraphicsBtn').click());
 const legacySwitch= switchObjectLibrary;
 switchObjectLibrary=function(tab){
  if(tab==='school'||tab==='calendar'||tab==='basic'){
   selectInsertPanel(tab==='basic'?'calendar':tab);
   return;
  }
  legacySwitch('graphics');
  host.querySelectorAll('.library-filter-hidden').forEach(section=>section.classList.remove('library-filter-hidden'));
 };
 window.switchObjectLibrary=switchObjectLibrary;
 body.querySelectorAll('[data-library-tab],.recommend-strip').forEach(node=>node.classList.add('hidden'));
 const priorNavigator=renderNavigator;
 renderNavigator=function(){
  priorNavigator();
  const pages=project?.book?.pageInstances||[],index=Math.max(0,pages.findIndex(page=>page.id===selectedPageId));if($('pageDockStatus'))$('pageDockStatus').textContent=pages.length?`${index+1} / ${pages.length}`:'페이지 없음';
  requestAnimationFrame(()=>$('navigator')?.querySelector('.page-btn.active')?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'}));
 };
 // Page navigation and deselection also render the inspector without a full render.
 function syncInspectorSelectionPresentation(){
  const item=typeof sourceElement==='function'?sourceElement():null,title=$('inspectorPanelTitle');
  document.querySelectorAll('.toolbar-align-tools [data-menu-action]').forEach(button=>button.disabled=!item);
  if(!title)return;
  const page=selectedPage(),calendarPart=monthTitleEditing?'month-title':calendarEditing?'calendar-grid':null;
  const info=window.ACDLInspectorSelectionSummary.describe({project,page,item,scope:selectedElementScope,calendarPart,pageLabel:page?roleLabel(page):'페이지',composition:window.ACDLSharedScreenComposition});
  const name=document.createElement('span');name.className='inspector-selection-name';name.textContent=info.name;
  title.replaceChildren(name);
  for(const [kind,value] of [['data',info.data],['scope',info.scope]]){
   if(!value)continue;
   const chip=document.createElement('span');chip.className='inspector-selection-tag';chip.dataset.kind=kind;chip.dataset.value=value;chip.textContent=value;title.append(chip);
  }
  title.title=info.detail;title.setAttribute('aria-label',[info.name,info.data,info.scope,info.detail].filter(Boolean).join(' · '));

 }
 const priorInspectorRender=renderInspector;
 renderInspector=function(){
  const result=priorInspectorRender.apply(this,arguments);
  syncInspectorSelectionPresentation();
  return result;
 };
 const priorRender=render;
 render=function(){
  const result=priorRender.apply(this,arguments);
  if(!panels.images.classList.contains('hidden'))renderRegisteredAssetLibrary();
  return result;
 };
 const objectCards=[...body.querySelectorAll('.object-card')];
 objectCards.forEach(card=>card.dataset.search ||= card.textContent.trim().replace(/\s+/g,' '));
 const search=$('objectLibrarySearch'),empty=document.createElement('div');empty.className='library-search-empty hidden';empty.textContent='이 범주에서 일치하는 개체가 없습니다.';body.appendChild(empty);
 const filterObjects=()=>{
  const query=(search?.value||'').trim().toLowerCase(),category=body.querySelector('[data-library-tab].active')?.dataset.libraryTab||'school';let visible=0;
  body.querySelectorAll('[data-library-section]').forEach(section=>{
   if(section.dataset.librarySection!==category)return;
   section.querySelectorAll('.object-card').forEach(card=>{const match=!query||(card.dataset.search||card.textContent).toLowerCase().includes(query);card.style.display=match?'':'none';if(match)visible++});
  });
  empty.classList.toggle('hidden',visible>0||!query);
 };
 search?.addEventListener('input',()=>setTimeout(filterObjects,0));
 body.querySelectorAll('[data-library-tab]').forEach(button=>button.addEventListener('click',()=>setTimeout(filterObjects,0)));
 const bindingFor=item=>{
  const widgetBindings={'mini-calendar':'calendar.currentMonth','mini-calendar-prev':'calendar.previousMonth','mini-calendar-next':'calendar.nextMonth','year-calendar':'calendar.year','monthly-schedule':'calendar.events','event-list':'calendar.events','month-date-strip':'calendar.currentMonth','monthly-quote':'calendar.monthlyQuotes'};
  return item?.binding||item?.image?.binding||widgetBindings[item?.type]||(item?.type==='semantic-object'&&item?.bindingEnabled!==false?`school.profile.${String(item.role||'').replace('school-','')}`:'');
 };
 const ensureInspectorSupport=()=>{
  const item=typeof sourceElement==='function'?sourceElement():null,ins=$('inspector');if(!item||!ins)return;
  const tabs=ins.querySelector('.inspector-tabs');
  [['data','데이터'],['permission','권한']].forEach(([id,label])=>{if(tabs&&!tabs.querySelector(`[data-tab="${id}"]`)){const button=document.createElement('button');button.type='button';button.className=`inspector-tab ${inspectorActiveTab===id?'active':''}`;button.dataset.tab=id;button.textContent=label;tabs.appendChild(button)}});
  const binding=bindingFor(item);
  let dataPanel=ins.querySelector('[data-panel="data"]');if(!dataPanel){dataPanel=document.createElement('div');dataPanel.className='inspector-tab-panel';dataPanel.dataset.panel='data';ins.appendChild(dataPanel)}
  dataPanel.innerHTML=binding?`<div class="section element-inspector"><div class="inspector-group"><div class="inspector-group-title"><span>데이터 연결</span><small>연결됨</small></div><div class="binding-path">${binding}</div><div class="hint">샘플 학교 자료 또는 사용자 서비스 데이터가 이 개체에 연결됩니다.</div></div></div>`:'<div class="inspector-tab-empty">고정 콘텐츠 개체입니다. 콘텐츠 탭에서 직접 값을 설정합니다.</div>';
  let permissionPanel=ins.querySelector('[data-panel="permission"]');if(!permissionPanel){permissionPanel=document.createElement('div');permissionPanel.className='inspector-tab-panel';permissionPanel.dataset.panel='permission';ins.appendChild(permissionPanel)}permissionPanel.innerHTML=permissionHTML(item);
  const permissionSave=permissionPanel.querySelector('#applyGraphicPermissions');
  if(permissionSave){
   const controls=[...permissionPanel.querySelectorAll('[data-user-permission],[data-template-addition],[data-page-addition],#graphicRequired,#applyMonthlyPermissions,#allowUserImageFit')];
   const controlValue=control=>control.type==='checkbox'?control.checked:control.value;
   const baseline=controls.map(controlValue);
   const refresh=()=>{
    const changed=controls.some((control,index)=>controlValue(control)!==baseline[index]);
    permissionSave.disabled=!changed;
    permissionSave.classList.toggle('has-changes',changed);
   };
   controls.forEach(control=>{control.addEventListener('change',()=>{const required=permissionPanel.querySelector('#graphicRequired'),remove=permissionPanel.querySelector('[data-user-permission="delete"]');if(remove&&required){remove.disabled=required.checked;if(required.checked)remove.checked=false}refresh()});control.addEventListener('input',refresh)});
   refresh();
  }
  ins.querySelectorAll('.inspector-tab').forEach(button=>button.onclick=()=>{inspectorActiveTab=button.dataset.tab;ins.querySelectorAll('.inspector-tab').forEach(n=>n.classList.toggle('active',n.dataset.tab===inspectorActiveTab));ins.querySelectorAll('.inspector-tab-panel').forEach(n=>n.classList.toggle('active',n.dataset.panel===inspectorActiveTab))});
  ins.querySelectorAll('.inspector-tab-panel').forEach(panel=>panel.classList.toggle('active',panel.dataset.panel===inspectorActiveTab));
 };
 const renderedWithSupport=render;
 render=function(){const result=renderedWithSupport.apply(this,arguments);ensureInspectorSupport();return result};
 $('inspector')?.addEventListener('click',event=>{
  const button=event.target.closest('#applyGraphicPermissions');if(!button||button.disabled)return;
  event.preventDefault();event.stopImmediatePropagation();
  const item=sourceElement();if(!item)return;
  if(project?.productionCorrection){
   const imageFit=$('allowUserImageFit'),required=$('graphicRequired'),applyAll=$('applyMonthlyPermissions')?.checked===true,targets=applyAll?matchingMonthlyObjectsFor(item):[item];
   snapshot();targets.forEach(target=>{target.permissions={...(target.permissions||{}),move:false,resize:false,rotate:false,color:false,delete:false,duplicate:false,layer:false};if(imageFit){target.permissions.replaceImage=imageFit.checked;target.permissions.content=imageFit.checked;target.userReplaceable=imageFit.checked}if(required)target.required=required.checked});markDirty();render();showEditorToast('현재 개체의 사용자 편집 설정을 저장했습니다.');return;
  }
  const panel=button.closest('[data-panel="permission"]'),required=$('graphicRequired');
  const applyAll=$('applyMonthlyPermissions')?.checked===true;
  const targets=applyAll?matchingMonthlyObjectsFor(item):[item];
  const values=Object.fromEntries([...panel.querySelectorAll('[data-user-permission]')].map(control=>[control.dataset.userPermission,control.checked]));
  snapshot();
  targets.forEach(target=>{
   target.permissions={...(target.permissions||{}),...values};
   if(['desk','poster'].includes(project.productType?.category))target.customerEditingRestrictions={...values};
   if(required)target.required=required.checked;
   if(policy.isImage(target)){
    target.userReplaceable=values.replaceImage===true;
    if(typeof target.replaceable==='boolean')target.replaceable=target.userReplaceable;
    if(values.replaceImage===true)window.ACDLProjectDocument.markThemePhotoAuthorChoice(project,target);
   }
   policy.normalizeElement(target);
  });
  const pageObjects=['desk','poster'].includes(project.productType?.category);
  const additionPolicy=editing=>((editing.restrictions||={}).additions||={});
  for(const control of panel.querySelectorAll('[data-template-addition]')){
   const additions=pageObjects?additionPolicy(project.template.userEditing):project.template.userEditing.additions;
   additions[control.dataset.templateAddition]=control.checked;
  }
  const page=selectedPage();
  if(page)for(const control of panel.querySelectorAll('[data-page-addition]')){
   const key=control.dataset.pageAddition;
   const additions=pageObjects?additionPolicy(page.userEditing):page.userEditing.additions;
   if(control.value==='inherit')delete additions[key];else additions[key]=control.value==='true';
  }
  policy.normalizeProject(project);
  markDirty();render();
  showEditorToast(applyAll?`같은 월력 ${selectedPage().role==="monthly-front"?"앞면":"뒷면"}의 개체 ${targets.length}개에 권한을 저장했습니다.`:'현재 개체의 사용자 편집 설정을 저장했습니다.');
 },true);
 selectInsertPanel(null);
})();

(()=>{
 const page=()=>document.getElementById('page'),viewport=()=>document.getElementById('editorPageViewport'),canvas=()=>document.querySelector('.workspace>.center .canvas-wrap');
 let frame=0,mode='fit',manualScale=1,documentKey='';
 const isPoster=()=>typeof project!=='undefined'&&project?.productType?.category==='poster';
 const clamp=value=>window.ACDLEditorCanvasFit.clampCanvasScale(value,isPoster()?.05:.5,isPoster()?4:1.5);
 function updateControls(scale){
  const percent=Math.round(scale*100),range=document.getElementById('canvasZoomRange'),percentButton=document.getElementById('canvasZoomPercentBtn'),fitButton=document.getElementById('canvasFitBtn');
  if(range){range.min=isPoster()?'5':'50';range.max=isPoster()?'400':'150';range.value=String(Math.round(percent/5)*5);}
  if(percentButton)percentButton.textContent=`${percent}%`;
  if(fitButton){fitButton.classList.toggle('active',mode==='fit');fitButton.setAttribute('aria-pressed',String(mode==='fit'))}
 }
 function fitEditorPageToViewport(){
  frame=0;
  const node=page(),frameNode=viewport(),host=canvas(),size=typeof project!=='undefined'?project?.productType?.pageSize:null;
  if(!node||!frameNode||!host||!size||document.body.classList.contains('review-pdf-printing'))return;
  const width=Number(size.width),height=Number(size.height),key=[project.template?.remoteId||'',project.productType.category,width,height].join('|');if(key!==documentKey){documentKey=key;mode='fit';}
  if(!(width>0&&height>0)||host.clientWidth<1||host.clientHeight<1)return;
  const style=getComputedStyle(host),horizontalPadding=parseFloat(style.paddingLeft||0)+parseFloat(style.paddingRight||0),verticalPadding=parseFloat(style.paddingTop||0)+parseFloat(style.paddingBottom||0);
  const availableWidth=Math.max(240,host.clientWidth-horizontalPadding-12),availableHeight=Math.max(240,host.clientHeight-verticalPadding-12),fit=window.ACDLEditorCanvasFit.fixedCanvasViewport({pageWidth:width,pageHeight:height,availableWidth,availableHeight,...(isPoster()?{physicalSize:true,minimumScale:.05,maximumScale:4}:{})}),scale=mode==='fit'?fit.scale:clamp(manualScale);
  node.style.width=`${fit.designWidth}px`;node.style.height=`${fit.designHeight}px`;node.style.transform=`scale(${scale})`;
  frameNode.style.width=`${fit.designWidth*scale}px`;frameNode.style.height=`${fit.designHeight*scale}px`;
  frameNode.dataset.canvasScale=scale.toFixed(4);frameNode.dataset.canvasZoomMode=mode;frameNode.dataset.designWidth=String(fit.designWidth);frameNode.dataset.designHeight=fit.designHeight.toFixed(4);
  node.dataset.fitAxis=fit.fitAxis;
  updateControls(scale);
 }
 function scheduleFit(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>requestAnimationFrame(fitEditorPageToViewport))}
 function setManualScale(scale){mode='manual';manualScale=clamp(scale);scheduleFit()}
 function setFitMode(){mode='fit';scheduleFit()}
 const priorRenderPage=window.renderPage;
 if(typeof priorRenderPage==='function')window.renderPage=function(){const result=priorRenderPage.apply(this,arguments);scheduleFit();return result};
 const host=canvas();
 host?.addEventListener('wheel',event=>{
  if(!project||preview||event.ctrlKey||event.deltaY===0||Math.abs(event.deltaX)>Math.abs(event.deltaY)||(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable]')))return;
  const frameNode=viewport(),scale=Number(frameNode?.dataset.canvasScale);
  if(!frameNode||!scale)return;
  event.preventDefault();
  const before=frameNode.getBoundingClientRect();
  const x=(event.clientX-before.left)/before.width,y=(event.clientY-before.top)/before.height;
  const next=clamp(scale+(event.deltaY<0?.05:-.05));
  if((event.deltaY<0&&next<=scale)||(event.deltaY>0&&next>=scale))return;
  mode='manual';manualScale=next;
  fitEditorPageToViewport();
  const after=frameNode.getBoundingClientRect();
  host.scrollLeft+=after.left+after.width*x-event.clientX;
  host.scrollTop+=after.top+after.height*y-event.clientY;
 },{passive:false});
 if(host&&'ResizeObserver'in window)new ResizeObserver(scheduleFit).observe(host);
 window.addEventListener('resize',scheduleFit,{passive:true});
 window.visualViewport?.addEventListener('resize',scheduleFit,{passive:true});
 document.getElementById('canvasZoomRange')?.addEventListener('input',event=>setManualScale(Number(event.currentTarget.value)/100));
 document.getElementById('canvasZoomOutBtn')?.addEventListener('click',()=>setManualScale((Number(viewport()?.dataset.canvasScale)||1)-.05));
 document.getElementById('canvasZoomInBtn')?.addEventListener('click',()=>setManualScale((Number(viewport()?.dataset.canvasScale)||1)+.05));
 document.getElementById('canvasZoomPercentBtn')?.addEventListener('click',setFitMode);
 document.getElementById('canvasFitBtn')?.addEventListener('click',setFitMode);
 window.ACDLEditorPageFit=Object.freeze({fit:fitEditorPageToViewport,schedule:scheduleFit,setFit:setFitMode,setScale:setManualScale,state:()=>({mode,scale:Number(viewport()?.dataset.canvasScale)||manualScale}),designSize:()=>{const node=viewport();return node?{width:Number(node.dataset.designWidth),height:Number(node.dataset.designHeight),scale:Number(node.dataset.canvasScale)}:null}});
 scheduleFit();
})();


