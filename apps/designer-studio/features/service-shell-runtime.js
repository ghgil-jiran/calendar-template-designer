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
 document.addEventListener('click',event=>{const button=event.target.closest('#designerHomeLibrary,#designerHomeThemeDraft,#designerHomeNew,#designerHomeTypes,#designerHomeGraphics,#designerHomeTemplateDesigner');if(!button||auth.isSignedIn())return;event.preventDefault();event.stopImmediatePropagation();openSignIn(()=>button.click())},true);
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
  if (source !== viewer.contentWindow || origin !== 'null' || !dialog.open ||
      !auth?.isSignedIn() || data?.channel !== 'template-designer-storage') return;

  const reply = payload => source.postMessage({ channel: data.channel, ...payload }, '*');
  if (data.action === 'generate-copy') {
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
    const graphics=registered.map(g=>({id:g.id,source:g.source,fileName:g.fileName,thumbnailDataUrl:g.thumbnailDataUrl,originalUrl:originalUrls[g.originalAssetId],width:g.width,height:g.height}));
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
     try { await migrateBrowserDesigns(); } catch { migrationFailed = true; }
     const { designs } = await request();
     return { designs, migrationFailed };
    });
    reply({ action: 'loaded', ...result });
   } catch {
    reply({ action: 'loaded', ok: false });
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
  if (!viewer.hasAttribute('src')) viewer.src = viewer.dataset.src;
  dialog.showModal();
 });
})();


(() => {
 const panel = el('themeDraftImport');
 if (!panel) return;
 el('designerHomeThemeDraft')?.addEventListener('click', () => {
  el('designerHomeNew').click();
  if (!el('setup').classList.contains('hidden')) {
   panel.open = true;
   panel.querySelector('summary').focus();
  }
 });
 const search = el('themeDraftSearch');
 const choice = el('themeDraftChoice');
 const size = el('themeDraftSize');
 const status = el('themeDraftStatus');
 const review = el('themeDraftReview');
 const cover = el('themeDraftCover');
 const missing = el('themeDraftMissing');
 const allowMissing = el('themeDraftAllowMissing');
 const create = el('themeDraftCreate');
 const editor = window.ACDLProjectDocument;
 const remote = window.ACDLTemplateRemotePersistence;
 let designs = [];
 let selected = null;
 let selectionRequest = 0;
 let loadRequest = 0;
 let building = false;

 size.replaceChildren(...SIZE_PRESETS.desk.map(preset =>
  new Option(preset.label, preset.id, false, !!preset.recommended)));

 function updateCreateButton() {
  create.disabled = building || !selected || (selected.unresolved.length > 0 && !allowMissing.checked);
 }

 async function loadOriginals(design) {
  const slots = design.design_spec.pages.flatMap(page => page.slots)
   .filter(slot => slot.type === 'image' || slot.role === 'art')
   .filter(slot => slot.previewBindings?.some(binding => binding.assetId));
  const graphicsNeeded = slots.some(slot => slot.previewBindings.some(binding =>
   String(binding.assetId).startsWith('theme-graphic:')));
  const graphics = new Map();
  if (graphicsNeeded) {
   const response = await window.ACDLAdminAuth.authorizedFetch('/api/template-assets?graphicLibrary=1');
   if (!response.ok) throw new Error('공통 그래픽 라이브러리의 원본을 조회하지 못했습니다.');
   for (const asset of (await response.json()).graphics ?? []) {
    graphics.set(`theme-graphic:${asset.id}`, asset.originalAssetId);
   }
  }
  const resolved = slots.map(slot => {
   const binding = slot.previewBindings.find(item => item.assetId);
   return { slotId: slot.slotId, assetId: graphics.get(binding.assetId) };
  });
  const { urls } = await remote.assetObjectUrls(resolved.map(item => item.assetId));
  return {
   photos: Object.fromEntries(resolved.filter(item => urls[item.assetId])
    .map(item => [item.slotId, { src: urls[item.assetId] }])),
   unresolved: resolved.filter(item => !urls[item.assetId]).map(item => item.slotId)
  };
 }

 async function inspectSelection() {
  const requestId = ++selectionRequest;
  selected = null;
  review.hidden = true;
  allowMissing.checked = false;
  cover.hidden = true;
  cover.removeAttribute('src');
  updateCreateButton();
  const design = designs.find(item => item.set_id === choice.value);
  if (!design) return;
  status.textContent = '면 구성과 사진 원본을 확인하고 있습니다.';
  try {
   editor.prepareFamilyTimeline(design.design_spec);
   const images = await loadOriginals(design);
   if (requestId !== selectionRequest || !panel.open) return;
   selected = { design, ...images };
   const coverPage = design.design_spec.pages.find(page => page.pageRole === 'cover');
   const original = coverPage.slots.map(slot => images.photos[slot.slotId]?.src).find(Boolean);
   const embeddedPreview = design.cover?.illustration_image;
   const preview = typeof embeddedPreview === 'string' && embeddedPreview.length <= 200000 &&
    /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(embeddedPreview)
    ? embeddedPreview : null;
   if (original || preview) {
    cover.src = original || preview;
    cover.hidden = false;
   }
   missing.hidden = !images.unresolved.length;
   el('themeDraftMapping').textContent =
    '탁상형 28면 · 2면 가족 연대기 · 스케줄러는 에디터의 월별 계획 칸으로 적용';
   status.textContent = images.unresolved.length
    ? `사진 ${images.unresolved.length}칸의 원본을 연결하지 못했습니다.` : '';
   review.hidden = false;
   updateCreateButton();
  } catch (error) {
   if (requestId === selectionRequest) status.textContent = error.message;
  }
 }

 function filterDesigns() {
  const query = search.value.trim().toLocaleLowerCase();
  const matches = designs.filter(design => [design.title, design.description, design.set_id]
   .some(value => String(value ?? '').toLocaleLowerCase().includes(query)));
  const previous = choice.value;
  choice.replaceChildren(new Option('시안을 선택하세요', ''), ...matches.map(design =>
   new Option(design.title, design.set_id)));
  if (matches.some(design => design.set_id === previous)) choice.value = previous;
  status.textContent = matches.length ? '' : '조건에 맞는 가족 연대기 시안이 없습니다.';
  inspectSelection();
 }

 panel.addEventListener('toggle', async () => {
  const requestId = ++loadRequest;
  if (!panel.open) {
   ++selectionRequest;
   selected = null;
   updateCreateButton();
   return;
  }
  designs = [];
  filterDesigns();
  status.textContent = '저장된 테마 시안을 불러오는 중입니다.';
  try {
   const response = await window.ACDLAdminAuth.authorizedFetch('/api/template-designs');
   if (!response.ok) throw new Error('저장된 테마 시안을 불러오지 못했습니다.');
   const result = await response.json();
   if (requestId !== loadRequest || !panel.open) return;
   designs = (result.designs ?? []).filter(design => design.design_spec?.pages?.length === 28 &&
    design.design_spec.pages.some(page => page.pageRole === 'inside-front' && page.arrangement === 'family-timeline'));
   filterDesigns();
  } catch (error) {
   if (requestId === loadRequest) status.textContent = error.message;
  }
 });
 search.addEventListener('input', filterDesigns);
 choice.addEventListener('change', inspectSelection);
 allowMissing.addEventListener('change', updateCreateButton);
 create.addEventListener('click', () => {
  if (create.disabled || !selected) return;
  building = true;
  updateCreateButton();
  try {
   const draft = editor.createThemeDeskDraft(selected.design, { sizePresetId: size.value },
    { sizePresets: SIZE_PRESETS, buildMonths: monthSequence }, selected.photos,
    { allowMissingOriginals: allowMissing.checked });
   if (hasUnsavedEditorChanges() && !confirm('현재 편집 중인 내용을 닫고 새 초안을 열까요?')) return;
   beginProjectTransition({ clearProject: true });
   clearNewTemplateBase();
   project = draft;
   selectedPageId = draft.book.pageInstances[0].id;
   newTemplateSetupInProgress = false;
   aiDesignMockSession = null;
   panel.open = false;
   el('setup').classList.add('hidden');
   setEditorContext('테마 시안으로 만든 초안');
   render();
   updateRoleIndicator();
   showEditorToast('28면 초안을 만들었습니다. 템플릿 저장에서 초안을 저장할 수 있습니다.');
  } catch (error) {
   status.textContent = error.message;
  } finally {
   building = false;
   updateCreateButton();
  }
 });
})();
