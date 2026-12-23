/* Independent toolbar control: never depend on sidebar/image initialization. */
(function(){
 'use strict';
 const trigger=document.getElementById('openObjectDrawerBtn');
 const menu=document.getElementById('teAddPopover');
 if(!trigger||!menu)return;
 document.body.append(menu);
 const native=typeof menu.showPopover==='function'&&typeof menu.hidePopover==='function';
 if(native)menu.setAttribute('popover','manual');
 let opened=false,pickerKind=null,unmountPicker=null;
 const pickerHost=document.getElementById('teObjectPicker');
 function closePicker(){
  unmountPicker?.();unmountPicker=null;pickerKind=null;
  if(pickerHost)pickerHost.hidden=true;
  menu.querySelectorAll?.('[data-open-library]').forEach(button=>button.setAttribute('aria-expanded','false'));
 }
 function openPicker(kind,button){
  if(!pickerHost||!window.ACDLEditorSession||!window.ACDLTEObjectPickerOptions)return false;
  const previous=pickerKind;closePicker();
  if(previous===kind){position();return true;}
  pickerKind=kind;pickerHost.hidden=false;
  button.setAttribute('aria-expanded','true');
  unmountPicker=window.ACDLEditorSession.mountObjectPicker(pickerHost,{
   kind,options:window.ACDLTEObjectPickerOptions(kind),
   onClose:()=>{closePicker();button.focus();position();},
   onPick:id=>{
    try{const item=window.createGraphicElement(kind==='frame'?'image-frame':kind==='illustration'?'vector':'shape',id,{scope:'page'});if(item){closePicker();button.focus();}}
    catch(error){console.error('[object-add] graphic insertion failed',error);window.showEditorToast?.('개체 추가 실패: '+error.message);}
    position();
   }
  });
  position();return true;
 }
 function position(){
  if(!opened)return;
  const rect=trigger.getBoundingClientRect();
  if(!trigger.getClientRects().length){close();return;}
  const width=menu.offsetWidth,height=menu.offsetHeight;
  const below=rect.bottom+5,above=rect.top-height-5;
  menu.style.top=Math.max(8,Math.min(below+height<=window.innerHeight-8?below:above,window.innerHeight-height-8))+'px';
  menu.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-width-8))+'px';
 }
 function close(){
  if(!opened)return;
  opened=false;
  closePicker();
  if(native&&menu.matches(':popover-open'))menu.hidePopover();
  menu.classList.add('hidden');
  trigger.setAttribute('aria-expanded','false');
 }
 function open(){
  document.getElementById('objectDrawer')?.classList.add('hidden');
  menu.classList.remove('hidden');
  try{if(native)menu.showPopover();}catch(error){menu.removeAttribute('popover');}
  opened=true;
  trigger.setAttribute('aria-expanded','true');
  position();
 }
 // Register before editor runtime. Legacy drawer listeners must not run for
 // this button, but native menu item actions retain their own click handlers.
 document.addEventListener('click',event=>{
  if(trigger.contains(event.target)){
   if(trigger.disabled)return;
   event.preventDefault();event.stopImmediatePropagation();
   if(opened)close();else open();
   return;
  }
  if(menu.contains(event.target)){
   const button=event.target.closest('button');
   if(button&&!button.disabled){
    if(pickerHost?.contains(button))return;
    const kind={shapes:'shape',frames:'frame',vectors:'illustration'}[button.dataset?.openLibrary];
    if(kind&&openPicker(kind,button)){event.preventDefault();event.stopImmediatePropagation();return;}
    setTimeout(close,0);
   }
   return;
  }
  const card=event.target.closest?.('#objectDrawer [data-frame-add],#objectDrawer [data-shape-add],#objectDrawer [data-vector-add]');
  if(card&&!card.disabled){
   event.preventDefault();event.stopImmediatePropagation();
   const [kind,id]=card.dataset.frameAdd?['image-frame',card.dataset.frameAdd]:card.dataset.shapeAdd?['shape',card.dataset.shapeAdd]:['vector',card.dataset.vectorAdd];
   try{
    if(typeof window.createGraphicElement!=='function')throw new Error('개체 생성 기능이 준비되지 않았습니다.');
    window.createGraphicElement(kind,id,{scope:'page'});
   }catch(error){
    console.error('[object-add] graphic insertion failed',error);
    if(typeof window.showEditorToast==='function')window.showEditorToast('개체 추가 실패: '+error.message);
    else window.alert('개체 추가 실패: '+error.message);
   }
   return;
  }
  if(opened)close();
 },true);
 document.getElementById('teOpenGraphics')?.addEventListener('click',()=>document.getElementById('openCommonGraphicsBtn')?.click());
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&opened){event.preventDefault();event.stopImmediatePropagation();if(pickerKind){const button=menu.querySelector?.('[aria-expanded=true]');closePicker();button?.focus();position();}else{close();trigger.focus();}}
 },true);
 document.addEventListener('scroll',position,true);
 window.addEventListener('resize',position);
 window.visualViewport?.addEventListener('resize',position);
 // The menu is mounted as soon as the markup exists, before all shared runtimes.
 trigger.dataset.addMenuReady='true';
})();
