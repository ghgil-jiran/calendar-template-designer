/* Independent toolbar control: never depend on sidebar/image initialization. */
(function(){
 'use strict';
 const trigger=document.getElementById('openObjectDrawerBtn');
 const menu=document.getElementById('teAddPopover');
 if(!trigger||!menu)return;
 document.body.append(menu);
 const native=typeof menu.showPopover==='function'&&typeof menu.hidePopover==='function';
 if(native)menu.setAttribute('popover','manual');
 let opened=false;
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
   if(button&&!button.disabled)queueMicrotask(close);
   return;
  }
  if(opened)close();
 },true);
 document.getElementById('teOpenGraphics')?.addEventListener('click',()=>document.getElementById('openCommonGraphicsBtn')?.click());
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&opened){event.preventDefault();event.stopImmediatePropagation();close();trigger.focus();}
 },true);
 document.addEventListener('scroll',position,true);
 window.addEventListener('resize',position);
 window.visualViewport?.addEventListener('resize',position);
 // The menu is mounted as soon as the markup exists, before all shared runtimes.
 trigger.dataset.addMenuReady='true';
})();
