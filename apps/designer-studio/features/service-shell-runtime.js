(()=>{
 const home=el('returnHomeBtn');if(!home)return;
 home.addEventListener('click',()=>{
  const changed=hasUnsavedEditorChanges();
  if(changed&&!confirm('저장하지 않은 변경 사항이 있습니다. 처음 화면으로 돌아갈까요?'))return;
  el('templateLibraryModal')?.classList.add('hidden');el('templateMenuDropdown')?.classList.add('hidden');el('templateSaveDialog')?.classList.add('hidden');el('resourceModal')?.classList.add('hidden');el('objectDrawer')?.classList.add('hidden');el('workflowModal')?.classList.add('hidden');
  document.body.classList.remove('user-mode');
  showEntry();
  el('designerHome')?.classList.add('hidden');
  updateRoleIndicator?.();
 });
})();

(()=>{
 const $=id=>document.getElementById(id),auth=window.ACDLAdminAuth;
 if(!auth)return;
 let pendingAction=null;
 const modal=$('adminAuthModal'),form=$('adminAuthForm'),error=$('adminAuthError'),submit=$('submitAdminAuthBtn'),testOption=$('adminAuthTestOption'),testInput=$('adminAuthTestLogin');
 function updateAuthView(){const user=auth.currentUser(),signed=auth.isSignedIn();$('landingSignInBtn').textContent=signed?'Sign Out':'Sign In';$('landingAdminUser').textContent='';$('landingAdminUser').hidden=true;$('adminSessionBtn').textContent=signed?'Sign Out':'Sign In';document.body.dataset.adminAuthenticated=signed?'true':'false';document.querySelectorAll('.production-review-nav').forEach(link=>link.hidden=!signed)}
 function syncTestLoginFields(){const automatic=testInput.checked;$('adminAuthEmail').disabled=automatic;$('adminAuthPassword').disabled=automatic;$('adminAuthEmail').required=!automatic;$('adminAuthPassword').required=!automatic;submit.textContent=automatic?'테스트 로그인':'Sign In'}
 async function openSignIn(action=null){pendingAction=action;error.textContent='';form.reset();syncTestLoginFields();testOption.hidden=true;modal.classList.remove('hidden');const available=(await auth.capabilities?.())?.testAutoLoginEnabled===true;testOption.hidden=!available;requestAnimationFrame(()=>$(available?'adminAuthTestLogin':'adminAuthEmail').focus())}
 function closeSignIn(){modal.classList.add('hidden');pendingAction=null}
 document.addEventListener('click',event=>{const button=event.target.closest('#designerHomeLibrary,#designerHomeNew,#designerHomeTypes,#designerHomeGraphics,#designerHomeTemplateDesigner');if(!button||auth.isSignedIn())return;event.preventDefault();event.stopImmediatePropagation();openSignIn(()=>button.click())},true);
 $('landingSignInBtn').addEventListener('click',()=>{if(auth.isSignedIn()){auth.signOut();showEntry();updateAuthView()}else openSignIn()});
 $('adminSessionBtn').addEventListener('click',()=>{if(auth.isSignedIn()){auth.signOut();showEntry();updateAuthView()}else openSignIn()});
 $('closeAdminAuthBtn').addEventListener('click',closeSignIn);
 modal.addEventListener('click',event=>{if(event.target===modal)closeSignIn()});
 testInput.addEventListener('change',syncTestLoginFields);
 form.addEventListener('submit',async event=>{event.preventDefault();error.textContent='';submit.disabled=true;submit.textContent='확인 중…';try{if(testInput.checked)await auth.signInForTesting();else await auth.signIn($('adminAuthEmail').value,$('adminAuthPassword').value);const next=pendingAction;modal.classList.add('hidden');pendingAction=null;updateAuthView();next?.()}catch(reason){error.textContent=reason?.message||'로그인할 수 없습니다.'}finally{submit.disabled=false;submit.textContent=testInput.checked?'테스트 로그인':'Sign In'}});
 auth.onChange(updateAuthView);auth.ensureSession().finally(updateAuthView);updateAuthView();
})();

document.querySelectorAll('.production-review-nav').forEach(link=>link.addEventListener('click',event=>{
 const changed=hasUnsavedEditorChanges();
 if(changed&&!confirm('저장하지 않은 변경 사항이 있습니다. 제작 검수로 이동할까요?'))event.preventDefault();
}));

(() => {
 const button = document.getElementById('designerHomeTemplateDesigner');
 const dialog = document.getElementById('templateDesignerDialog');
 if (!button || !dialog) return;

 const viewer = dialog.querySelector('iframe');
 const viewerStatus = document.getElementById('templateDesignerStatus');
 const viewerRetry = document.getElementById('templateDesignerRetry');
 let viewerTimer;
 let viewerReady = false;
 function openViewer() {
  clearTimeout(viewerTimer);
  viewerReady = false;
  viewerStatus.textContent = '테마 크리에이터를 불러오는 중입니다.';
  viewerStatus.hidden = false;
  viewerRetry.hidden = true;
  viewer.src = viewer.dataset.src;
  viewerTimer = setTimeout(() => {
   viewerStatus.textContent = '테마 크리에이터가 아직 열리지 않았습니다.';
   viewerRetry.hidden = false;
  }, 25000);
 }
 viewerRetry.addEventListener('click', openViewer);
 dialog.addEventListener('close', () => {
  clearTimeout(viewerTimer);
  if (!viewerReady) viewer.removeAttribute('src');
 });
 const reviewFrame = document.getElementById('themePagePreviewFrame');
 const resourceModal = document.getElementById('resourceModal');
 const reviewStatus = document.getElementById('themePagePreviewStatus');
 const reviewRetry = document.getElementById('themePagePreviewRetry');
 let confirmedTheme = null;
 let reviewDraft=null,reviewRequestId=null;
 let reviewTimer;
 // Capture the exact authoring renderer, not the older TC-slot approximation.
 // The temporary canvas is mounted offscreen, so dimensions resolve even in setup mode.
 function renderThemeImportPage(draft,pageId){
  const original=document.getElementById('page');
  const face=draft.book.pageInstances.find(p=>p.id===pageId);
  if(!original||!face)throw new Error('미리보기 페이지 없음');
  const state={project,selectedPageId,selectedElementId,selectedElementScope,selectedDate,calendarEditing,monthTitleEditing,preview};
  const host=document.createElement('div'),canvas=document.createElement('div');
  const width=850,height=width*draft.productType.pageSize.height/draft.productType.pageSize.width;
  host.style.cssText='position:fixed;left:-20000px;top:0;width:'+width+'px;height:'+height+'px;pointer-events:none;';
  original.id='theme-import-original-page';
  canvas.id='page';
  canvas.style.cssText='width:'+width+'px!important;height:'+height+'px!important;max-width:none!important;max-height:none!important;transform:none!important;zoom:1!important;position:relative!important;left:0!important;top:0!important;box-sizing:border-box;overflow:hidden;';
  host.append(canvas);document.body.append(host);
  try{
   project=draft;selectedPageId=pageId;selectedElementId=null;selectedElementScope=null;selectedDate=null;calendarEditing=false;monthTitleEditing=false;preview=true;
   renderPage({deferDeskSchedule:true});applyThemeTokens();
   const fit=typeof deskSchedulePageFitter==='function'?deskSchedulePageFitter(face):null;
   if(fit)fit(canvas);else window.ACDLSharedCalendarAnnotations?.fit(canvas);
   const clone=canvas.cloneNode(true);
   const originals=[canvas,...canvas.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
   // Computed layout values are retained when the sandboxed review scales the
   // page. Only render markup is passed, never the project or event handlers.
   const properties=('display position inset top right bottom left width height min-width min-height max-width max-height box-sizing margin margin-top margin-right margin-bottom margin-left padding padding-top padding-right padding-bottom padding-left border border-top border-right border-bottom border-left border-radius background background-color background-image background-size background-position background-repeat color font-family font-size font-style font-weight line-height letter-spacing text-align text-decoration text-transform white-space overflow overflow-wrap word-break text-overflow vertical-align opacity transform transform-origin z-index box-shadow text-shadow object-fit object-position flex flex-direction flex-wrap align-items align-self align-content justify-content justify-items justify-self grid-template-columns grid-template-rows grid-column grid-row gap row-gap column-gap visibility clip-path filter mix-blend-mode -webkit-text-stroke paint-order text-box-trim text-box-edge').split(' ');
   originals.forEach((node,i)=>{
    const copy=copies[i],computed=getComputedStyle(node);
    for(const name of properties){const value=computed.getPropertyValue(name);if(value)copy.style.setProperty(name,value);}
    if(node instanceof HTMLImageElement){copy.src=node.currentSrc||node.src;copy.removeAttribute('loading');}
   });
   clone.removeAttribute('id');
   clone.className='theme-import-native-surface';
   clone.style.cssText+=';position:relative!important;left:0!important;top:0!important;margin:0!important;width:'+width+'px!important;height:'+height+'px!important;transform:none!important;zoom:1!important;overflow:hidden!important;';
   clone.querySelectorAll('.editor-only,.non-output,.resize-handle,.elem-handle,.elem-label,.semantic-role-badge,.binding-status-badge,.workspace-binding-badge,.cover-role-badge,.s2-selection-toolbar,.s2-key-hint,script,iframe').forEach(node=>node.remove());
   return {html:clone.outerHTML,width,height};
  }finally{
   host.remove();original.id='page';
   ({project,selectedPageId,selectedElementId,selectedElementScope,selectedDate,calendarEditing,monthTitleEditing,preview}=state);
  }
 }
 function resetReviewFrame(){
  clearTimeout(reviewTimer);
  confirmedTheme=null;reviewDraft=null;reviewRequestId=null;
  if(!reviewFrame)return;
  reviewFrame.style.display='none';
  reviewFrame.style.height='';
  reviewFrame.removeAttribute('src');
  reviewStatus.hidden=false;
  reviewStatus.textContent='테마 시안 검토 화면을 불러오는 중입니다.';
  reviewRetry.hidden=true;
 }
 function openReviewFrame(){
  if(!reviewFrame||reviewFrame.hasAttribute('src'))return;
  reviewFrame.src=reviewFrame.dataset.src;
  reviewTimer=setTimeout(()=>{
   reviewStatus.textContent='테마 시안 검토 화면을 불러오지 못했습니다.';
   reviewRetry.hidden=false;
  },25000);
 }
 reviewRetry?.addEventListener('click',()=>{resetReviewFrame();updateNewTemplateSettingsActions();openReviewFrame();});
 resourceModal?.addEventListener('change',event=>{
  if(event.target?.closest('#themeImportStartMonthField')&&reviewFrame?.hasAttribute('src'))
   reviewFrame.contentWindow.postMessage({channel:'template-designer-storage',action:'review-refresh'},'*');
 });
 window.ACDLThemeImportReview = Object.freeze({
  open:openReviewFrame,
  reset:resetReviewFrame,
  hasSelection(){return confirmedTheme!==null;},
  selection(){return confirmedTheme?structuredClone(confirmedTheme):null;}
 });
 const legacyKey = 'acdl.template-designer.designs.v1';
 const endpoint = '/api/template-designs';
 const auth = window.ACDLAdminAuth;
 let migration;
 let storageQueue = Promise.resolve();

 function queueStorage(operation) {
  const result = storageQueue.then(operation);
  storageQueue = result.catch(() => {});
  return result;
 }

 function removeLegacyDesign(setId) {
  const source = localStorage.getItem(legacyKey);
  if (!source) return;
  let designs;
  try { designs = JSON.parse(source); } catch { return; }
  if (!Array.isArray(designs)) return;
  const remaining = designs.filter(design => design?.set_id !== setId);
  if (remaining.length === designs.length) return;
  if (remaining.length) localStorage.setItem(legacyKey, JSON.stringify(remaining));
  else localStorage.removeItem(legacyKey);
 }

 async function request(options) {
  const response = await auth.authorizedFetch(endpoint, options);
  if (!response.ok) throw new Error('Design storage request failed');
  return response.json();
 }

 function saveDesign(design, importExisting = false) {
  return request({
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({ design, importExisting })
  });
 }

 function migrateBrowserDesigns() {
  if (migration) return migration;
  migration = (async () => {
   const source = localStorage.getItem(legacyKey);
   if (!source) return;
   const designs = JSON.parse(source);
   if (!Array.isArray(designs)) throw new Error('Invalid browser designs');
   for (const design of designs) await saveDesign(design, true);
   if (localStorage.getItem(legacyKey) === source) localStorage.removeItem(legacyKey);
  })().finally(() => { migration = undefined; });
  return migration;
 }

 window.addEventListener('message', async ({ source, origin, data }) => {
  if (origin !== 'null' || !auth?.isSignedIn() || data?.channel !== 'template-designer-storage') return;
  const review = source === reviewFrame?.contentWindow && reviewFrame.hasAttribute('src') &&
   resourceModal?.hasAttribute('data-theme-creation');
  if (!review && (source !== viewer.contentWindow || !dialog.open)) return;
  if (review && !['load','load-new-theme-assets','review-ready','review-height','review-selection','review-audit','review-render-page'].includes(data.action)) return;

  const reply = payload => source.postMessage({ channel: data.channel, ...payload }, '*');
  if (data.action === 'creator-ready') {
   if (review) return;
   clearTimeout(viewerTimer);
   viewerReady = true;
   viewerStatus.hidden = true;
   viewerRetry.hidden = true;
  } else if (data.action === 'review-ready') {
   if (!review) return;
   clearTimeout(reviewTimer);
   reviewFrame.style.display='';
   reviewStatus.hidden=true;
   reviewRetry.hidden=true;
  } else if (data.action === 'review-height') {
   if (review && Number.isFinite(data.height)) reviewFrame.style.height=`${Math.max(160,Math.min(6000,Math.ceil(data.height)))}px`;
  } else if (data.action === 'review-audit') {
   if (!review || !Number.isSafeInteger(data.design?.requestId)) return;
   const {requestId,source:theme,assets}=data.design;
   reviewRequestId=requestId;reviewDraft=null;
   if (theme?.design_spec?.pages?.length!==28 || !Array.isArray(assets)) {
    reply({action:'review-audit-result',requestId,error:'시안의 28면 또는 에셋 정보를 확인할 수 없습니다.'});
    return;
   }
   try {
    if(activeResourcePage==="theme-page-settings")showThemeImportStartMonth(true,{source:theme});
    const draft=await buildThemeImportDraft({source:theme,title:theme.title,assets},project);
    if(reviewRequestId!==requestId)return;
    const pages=window.ACDLProjectDocument.describeThemeImportMatches(draft,theme.design_spec);
    reviewDraft={draft,pages};
    reply({action:'review-audit-result',requestId,pages});
   } catch (error) {
    reply({action:'review-audit-result',requestId,error:error.message});
   }
  } else if (data.action === 'review-render-page') {
   if(!review||!reviewDraft||data.design?.requestId!==reviewRequestId)return;
   const {requestId,pageIndex}=data.design;
   const mapping=reviewDraft.pages.find(item=>item.pageIndex===pageIndex);
   if(!mapping)return;
   try{
    const markup=renderThemeImportPage(reviewDraft.draft,mapping.targetPageId);
    reply({action:'review-render-page-result',requestId,pageIndex,markup});
   }catch(error){
    console.warn('실제 TE 초안 미리보기 실패',error);
    reply({action:'review-render-page-result',requestId,pageIndex,error:'실제 TE 초안 화면을 표시할 수 없습니다.'});
   }
  } else if (data.action === 'review-selection') {
   if (!review) return;
   const candidate=data.design;
   if (candidate===null) {confirmedTheme=null;reviewDraft=null;reviewRequestId=null;updateNewTemplateSettingsActions();}
   else if (typeof candidate?.setId==='string' && typeof candidate.title==='string' &&
            Array.isArray(candidate.pages) && candidate.pages.length>0 && candidate.pages.length<=100) {
    confirmedTheme=structuredClone(candidate);
    updateNewTemplateSettingsActions();
    reply({action:"review-accepted",ok:true});
   } else reply({action:"review-accepted",ok:false});
  } else if (data.action === 'generate-copy') {
   const {requestId} = data;
   try {
    const response = await auth.authorizedFetch('/api/template-design-copy',{
     method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data.input)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.details?.message || result.error?.message || 'AI 문구를 생성하지 못했습니다.');
    reply({action:'copy-result',requestId,copy:result.copy});
   } catch (error) {
    reply({action:'copy-result',requestId,error:error.message || 'AI 문구를 생성하지 못했습니다.'});
   }
  } else if (data.action === 'load-new-theme-assets') {
   try {
    const response=await auth.authorizedFetch('/api/template-assets?graphicLibrary=1');
    const result=await response.json();
    if(!response.ok) throw Error('테마 이미지 조회 실패');
    const registered=(result.graphics||[]).filter(g=>g.status==='active'&&String(g.source||'').startsWith('theme-bundle:'));
    const originalUrls=await window.ACDLTemplateRemotePersistence.resolveAssetUrls(registered.map(g=>g.originalAssetId)).catch(()=>({}));
    const graphics=registered.map(g=>({id:g.id,source:g.source,fileName:g.fileName,originalAssetId:g.originalAssetId,thumbnailDataUrl:g.thumbnailDataUrl,originalUrl:originalUrls[g.originalAssetId],width:g.width,height:g.height}));
    reply({action:'theme-profiles-result',requestId:data.requestId,graphics});
   } catch(error){reply({action:'theme-profiles-result',requestId:data.requestId,error:error.message});}
  } else if (['load-theme-profiles','register-theme-profile'].includes(data.action)) {
   const {requestId} = data;
   try {
    const options = data.action === 'register-theme-profile'
     ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data.design)} : undefined;
    const response = await auth.authorizedFetch('/api/theme-profiles',options);
    const result = await response.json();
    if (!response.ok) throw new Error(result.details?.message || '테마 프로필을 처리할 수 없습니다.');
    reply({action:'theme-profiles-result',requestId,...result});
   } catch (error) {
    reply({action:'theme-profiles-result',requestId,error:error.message});
   }
  } else if (data.action === 'load') {
   try {
    const result = await queueStorage(async () => {
     let migrationFailed = false;
     if (!review) { try { await migrateBrowserDesigns(); } catch { migrationFailed = true; } }
     const { designs,revisions } = await request();
     return { designs,revisions,migrationFailed };
    });
    reply({ action: 'loaded', ...result });
   } catch {
    reply({ action: 'loaded', ok: false });
   }
  } else if (data.action === 'restyle-save') {
   const {requestId,design,revision} = data.design ?? {};
   try {
    const result = await queueStorage(() => request({
     method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({design,revision})
    }));
    reply({action:'restyle-saved',requestId,revision:result.revision});
   } catch {
    reply({action:'restyle-saved',requestId,error:'저장 실패 또는 다른 편집에서 변경됨'});
   }
  } else if (data.action === 'save') {
   try {
    await queueStorage(() => saveDesign(data.design));
    reply({ action: 'saved', ok: true });
   } catch {
    reply({ action: 'saved', ok: false });
   }
  } else if (data.action === 'delete') {
   const { setId, requestId } = data.design ?? {};
   try {
    await queueStorage(async () => {
     await request({
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ setId })
     });
     removeLegacyDesign(setId);
    });
    reply({ action: 'deleted', setId, requestId, ok: true });
   } catch {
    reply({ action: 'deleted', setId, requestId, ok: false });
   }
  }
 });

 button.addEventListener('click', () => {
  dialog.showModal();
  if (!viewerReady) openViewer();
 });
})();

