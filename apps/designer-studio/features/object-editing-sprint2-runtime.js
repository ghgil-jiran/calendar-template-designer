(()=>{
 let gesture=null,releasePointer=null;
 const selection=window.ACDLCanvasSelection.createSelectionStore((id,scope)=>getItem(id,scope));
 const key=selection.key;
 const selectedViews=selection.views;
 // Canvas gestures already update the selected page/master object in the draft.
 // TE must not require a second Inspector save; library Save/Publish remains explicit.
 const autoCommitCanvasGeometry=()=>appMode==='designer'&&project?.mode!=='calendar-workspace';
 function commitCanvasGeometry(keys){
  if(autoCommitCanvasGeometry()){
   pendingCanvasGeometrySaveId=null;
   inspectorDirty=false;
  }else pendingCanvasGeometrySaveId=selectedElementId;
  syncInspectorCanvasGeometry(keys);
 }
 const syncPrimary=()=>{
  const next=selection.sync(selectedElementId&&selectedElementScope?{id:selectedElementId,scope:selectedElementScope}:null);
  if(!next)setPrimary(null,null)
 };
 const setPrimary=(id,scope)=>{selectedElementId=id;selectedElementScope=scope};
 function selectOnly(id,scope){const next=selection.selectOnly(id,scope);setPrimary(next.id,next.scope)}
 function toggleSelection(id,scope){const next=selection.toggle(id,scope,selectedElementId&&selectedElementScope?{id:selectedElementId,scope:selectedElementScope}:null);setPrimary(next?.id||null,next?.scope||null)}
 function clearSelection(){selection.clear();setPrimary(null,null);inspectorDirty=false}
 function getItem(id,scope){const arr=scope==='master'?masterElements():pageElements();return arr.find(x=>x.id===id)}
 function ensureOverlay(pageNode){
  let v=pageNode.querySelector('.s2-snap-line.v');if(!v){v=document.createElement('div');v.className='s2-snap-line v';pageNode.appendChild(v)}
  let h=pageNode.querySelector('.s2-snap-line.h');if(!h){h=document.createElement('div');h.className='s2-snap-line h';pageNode.appendChild(h)}
  const hint=document.createElement('div');hint.className='s2-key-hint';hint.textContent='Shift 다중 선택 · 방향키 이동 · Delete 삭제 · Ctrl+Z 실행 취소';pageNode.appendChild(hint)
 }
 const baseRenderFreeElements=renderFreeElements;
 renderFreeElements=function(pageNode,reuseSurface=false){
  syncPrimary();
  pageNode.querySelectorAll('.s2-element-controls,.s2-key-hint').forEach(node=>node.remove());
  baseRenderFreeElements(pageNode,reuseSurface);
  ensureOverlay(pageNode);
  pageNode.querySelectorAll('.free-element').forEach(box=>{
   const k=key(box.dataset.elementId,box.dataset.scope),isSel=selection.has(k);box.classList.toggle('s2-selected',isSel);box.classList.toggle('s2-secondary',isSel&&!(box.dataset.elementId===selectedElementId&&box.dataset.scope===selectedElementScope));
   const item=getItem(box.dataset.elementId,box.dataset.scope);box.classList.toggle('s2-locked',!!item?.locked);if(item?.visible===false)box.style.display='none';
   if(!isSel||!box.classList.contains('active')||preview)return;
   const layer=box.parentElement;
   const controls=document.createElement('div');
   controls.className='s2-element-controls editor-only non-output';
   controls.style.zIndex=String(Math.max(0,...Array.from(layer.children,node=>Number(node.style.zIndex)||0))+1);
   syncControls(box,controls);
   const positions=item?.type==='shape'&&item.shapeType==='line'?['w','e']:['n','s','e','w','nw','ne','sw','se'];
   box.querySelectorAll('.elem-handle,.elem-rotate-handle').forEach(handle=>handle.remove());
   if(!item?.locked){
    for(const position of [...positions,'rotate']){
     if(project?.mode==='calendar-workspace'&&item?.permissions?.[position==='rotate'?'rotate':'resize']===false)continue;
     const handle=document.createElement('span');
     handle.className=position==='rotate'?'elem-rotate-handle':'elem-handle '+position;
     handle.dataset.handle=position;
     controls.appendChild(handle);
    }
   }
   controls.addEventListener('pointerdown',event=>startElementPointer(event,box,controls));
   layer.appendChild(controls);
  });
 };
 function syncControls(box,controls){
  for(const property of ['left','top','width','height','transform'])controls.style[property]=box.style[property];
 }
 startElementPointer=function(e,box=e.currentTarget,controls){let id=box.dataset.elementId,scope=box.dataset.scope,item=getItem(id,scope);if(!item||item.locked)return;
  e.preventDefault();e.stopPropagation();if((autoCommitCanvasGeometry()||id!==selectedElementId||scope!==selectedElementScope)&&!confirmDiscardInspectorChanges())return;
  const multi=e.shiftKey||e.ctrlKey||e.metaKey,wasSelected=selection.has(key(id,scope));
  let snapshotTaken=false;
  if(multi)toggleSelection(id,scope);else if(!wasSelected)selectOnly(id,scope);else setPrimary(id,scope);
  inspectorDirty=false;inspectorNotice={type:'ready',message:'선택한 개체를 Canvas에서 직접 편집할 수 있습니다.'};
  const rect=el('page').getBoundingClientRect(),handle=e.target.dataset.handle||'move';
  gesture=window.ACDLCanvasGesture.begin({pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,handle,rect,views:selectedViews(),primary:{id,scope,item},node:box,pageSize:project.productType?.pageSize});
  gesture.controls=controls??(wasSelected&&box.classList.contains('active')?box.parentElement.querySelector('.s2-element-controls'):null);gesture.snapshotTaken=snapshotTaken;gesture.needsFullRender=multi||!wasSelected||selectedViews().length>1;
  releasePointer=window.ACDLCanvasInput.capturePointer(box,e.pointerId,{move:moveElementPointer,end:endElementPointer});box.classList.add('s2-selected');
 };
 moveElementPointer=function(e){
  if(!gesture)return;if(!gesture.snapshotTaken){const dx=(e.clientX-gesture.startX)/gesture.rect.width*100,dy=(e.clientY-gesture.startY)/gesture.rect.height*100;if(Math.abs(dx)<=.05&&Math.abs(dy)<=.05)return;snapshot();gesture.snapshotTaken=true}const p=window.ACDLCanvasGesture.update(gesture,{clientX:e.clientX,clientY:e.clientY,shiftKey:e.shiftKey}),n=gesture.node;n.style.left=p.x+'%';n.style.top=p.y+'%';n.style.width=p.width+'%';n.style.height=p.height+'%';n.style.transform=`rotate(${p.rotation||0}deg)`;if(gesture.controls)syncControls(n,gesture.controls);
 };
 endElementPointer=function(e){if(!gesture)return;const g=gesture,result=window.ACDLCanvasGesture.finish(g);releasePointer?.(e.pointerId);releasePointer=null;if(result.discardSnapshot&&g.snapshotTaken){history.pop();el('undoBtn').disabled=!history.length}gesture=null;if(result.changed){if(selectedElementId&&selectedElementScope)selectOnly(selectedElementId,selectedElementScope);commitCanvasGeometry(["x","y","width","height"])}markDirty();inspectorNotice={type:'success',message:result.message};if(g.needsFullRender||!result.changed)render();else{renderInspector();renderObjectRecommendations()}};
 document.addEventListener('pointerdown',e=>{if(!project||preview)return;const page=e.target.closest('#page');if(page&&!e.target.closest('.free-element')&&!e.target.closest('.s2-element-controls')&&!e.target.closest('.s2-selection-toolbar')&&!e.target.closest('.calendar-region')&&!e.target.closest('.monthly-title-region')){clearSelection();render()}},true);
 document.addEventListener('keydown',e=>{if(!project||preview)return;const views=selectedViews(),command=window.ACDLCanvasInput.keyboardCommand(e,document.activeElement?.tagName,views.length>0,project.productType?.pageSize);if(!command)return;e.preventDefault();
  if(command.type==='select-all'){const last=selection.replace(allVisibleElements().map(v=>({id:v.id,scope:v._scope})));if(last)setPrimary(last.id,last.scope);render();return}
  if(command.type==='delete'){snapshot();views.filter(v=>!v.item.locked).forEach(v=>{const arr=v.scope==='master'?masterElements():pageElements();const i=arr.findIndex(x=>x.id===v.id);if(i>=0)arr.splice(i,1)});clearSelection();markDirty();render();return}
  if(command.type==='nudge'){if(autoCommitCanvasGeometry()&&!confirmDiscardInspectorChanges())return;snapshot();views.filter(v=>!v.item.locked).forEach(v=>{Object.assign(v.item,window.ACDLCanvasGeometry.nudgeFrame(v.item,command.deltaX,command.deltaY));});if(selectedElementId&&selectedElementScope)selectOnly(selectedElementId,selectedElementScope);commitCanvasGeometry(["x","y"]);markDirty();render()}
 },true);
 function cancelInteraction(){if(gesture)releasePointer?.(gesture.pointerId);releasePointer=null;gesture=null;selection.clear();}
 const oldReset=resetEditorViewState;resetEditorViewState=function(){cancelInteraction();oldReset()};
 window.ACDLSprint2Editor={version:'2.0-product',cancelInteraction,getSelection:()=>selectedViews().map(v=>({id:v.id,scope:v.scope})),clearSelection};
})();
