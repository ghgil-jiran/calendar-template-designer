(()=>{
 const el=id=>document.getElementById(id);
 const catalog=window.ACDL_TEMPLATE_CATALOG||{types:[],templates:[]};
 const typeKey='acdl.calendarTypeDefinitions.v37';
 const validStates=new Set(['draft','ready','published','archived']);
 const stateLabels={draft:'초안',ready:'검토 완료',published:'게시됨',archived:'보관됨'};
 const scopeFilterStates={custom:['draft','archived'],base:['ready','published','archived']};
 const scopeSettingStates={custom:['draft','ready','archived'],base:['ready','published','archived']};
 const oldLibrary=typeof window.v22Library==='function'?window.v22Library:()=>[];
 const oldSaveLibrary=typeof window.v22SaveLibrary==='function'?window.v22SaveLibrary:()=>undefined;
 const oldRenderLibrary=typeof window.renderTemplateLibrary==='function'?window.renderTemplateLibrary:()=>{};
 const oldRenderUserChoices=typeof window.renderUserTemplateChoices==='function'?window.renderUserTemplateChoices:()=>{};
 const oldApplyType=typeof window.applyCalendarType==='function'?window.applyCalendarType:()=>undefined;
 let activeLibraryScope='base';
 let activeTypeFilter='all';
 let activeLibraryState='all';
 let activeStandardOnly=false;
 const thumbnailGenerations=new WeakMap();
 const thumbnailObjectUrls=new WeakMap();
 const versionHistoryCache=new Map();
 const restoringTemplates=new Set();
 let pendingClone=null;
 const catalogDeletionStorageKey='acdl.deletedTemplateCatalogKeys.v1';
 function readCatalogDeletions(){try{const values=JSON.parse(localStorage.getItem(catalogDeletionStorageKey)||'[]');return new Set(Array.isArray(values)?values:[])}catch{return new Set()}}
 let deletedCatalogKeys=readCatalogDeletions();
 function replaceCatalogDeletions(values){deletedCatalogKeys=new Set((Array.isArray(values)?values:[]).filter(Boolean));localStorage.setItem(catalogDeletionStorageKey,JSON.stringify([...deletedCatalogKeys]))}
 function hideCatalogKey(value){if(!value)return;deletedCatalogKeys.add(value);localStorage.setItem(catalogDeletionStorageKey,JSON.stringify([...deletedCatalogKeys]))}
 window.ACDLTemplateCatalogDeletions=Object.freeze({replace:replaceCatalogDeletions,hide:hideCatalogKey,list:()=>[...deletedCatalogKeys]});

 function installTemplateOpenProgress(){
  const overlay=document.createElement('div');overlay.id='templateOpenProgress';overlay.className='template-open-progress hidden';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-live','polite');overlay.innerHTML='<div class="template-open-progress-card"><div class="template-open-spinner" aria-hidden="true"></div><div><strong id="templateOpenProgressTitle">템플릿을 불러오고 있습니다.</strong><p id="templateOpenProgressMessage">저장 위치를 확인하고 있습니다.</p></div><span id="templateOpenProgressPercent">0%</span><div class="template-open-progress-track"><div id="templateOpenProgressBar"></div></div><ol id="templateOpenProgressSteps"><li data-open-step="local">브라우저 저장본 확인</li><li data-open-step="remote">원격 템플릿 다운로드</li><li data-open-step="asset-resolve">이미지 자산 복원</li><li data-open-step="validate">문서 무결성 검사</li><li data-open-step="render">편집 화면 구성</li></ol></div>';document.body.appendChild(overlay);
  const weights={local:10,remote:35,'asset-scan':40,'asset-resolve':70,validate:85,recovery:75,document:70,render:95,complete:100},labels={local:'브라우저 저장본을 확인하고 있습니다.',remote:'원격 템플릿 문서를 다운로드하고 있습니다.','asset-scan':'저장된 이미지 목록을 확인하고 있습니다.','asset-resolve':'이미지 자산을 복원하고 있습니다.',validate:'페이지와 이미지의 무결성을 검사하고 있습니다.',recovery:'브라우저 복구본을 확인하고 있습니다.',document:'복제할 템플릿 문서를 준비하고 있습니다.',render:'페이지와 편집 개체를 구성하고 있습니다.',complete:'편집 화면 준비가 완료되었습니다.'};
  let timer=0;
  const update=({phase='local',completed=0,total=1}={})=>{const base=weights[phase]??5,next=phase==='asset-resolve'&&total?40+(completed/total)*30:base,percent=Math.max(0,Math.min(100,Math.round(next)));el('templateOpenProgressMessage').textContent=labels[phase]||'템플릿을 준비하고 있습니다.';el('templateOpenProgressPercent').textContent=`${percent}%`;el('templateOpenProgressBar').style.width=`${percent}%`;overlay.querySelectorAll('[data-open-step]').forEach(step=>{const stepWeight=weights[step.dataset.openStep]||0;step.classList.toggle('done',stepWeight<percent);step.classList.toggle('active',step.dataset.openStep===phase)})};
  const start=(kind,name)=>{clearTimeout(timer);el('templateOpenProgressTitle').textContent=kind==='clone'?'새 템플릿의 기준을 불러오고 있습니다.':'템플릿 편집 화면을 준비하고 있습니다.';el('templateOpenProgressMessage').textContent=name?`${name} 저장 위치를 확인하고 있습니다.`:'저장 위치를 확인하고 있습니다.';overlay.classList.remove('hidden','error');update({phase:'local'})};
  const complete=()=>{clearTimeout(timer);update({phase:'complete',completed:1,total:1});overlay.classList.add('hidden')};
  const fail=error=>{overlay.classList.add('error');el('templateOpenProgressTitle').textContent='템플릿을 열지 못했습니다.';el('templateOpenProgressMessage').textContent=error?.message||String(error);el('templateOpenProgressPercent').textContent='오류';timer=setTimeout(()=>overlay.classList.add('hidden'),3500)};
  window.ACDLTemplateOpenProgress=Object.freeze({start,update,complete,fail});
 }

 function escape(value){return typeof v21Escape==='function'?v21Escape(value):String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
 function readCustomTypes(){try{const value=JSON.parse(localStorage.getItem(typeKey)||'null');return Array.isArray(value)?value:[]}catch{return[]}}
 function allTypes(){
  const map=new Map((catalog.types||[]).map(type=>[type.id,{...type}]));
  readCustomTypes().forEach(type=>{if(type?.id&&!map.has(type.id))map.set(type.id,{id:type.id,label:type.name||type.id,description:type.description||`${type.name||type.id} 유형 템플릿`,icon:'▦',enabled:true,sortOrder:100,baseType:type.baseType||'desk',custom:true,...type})});
  return [...map.values()].sort((a,b)=>(a.sortOrder??999)-(b.sortOrder??999)||String(a.label).localeCompare(String(b.label),'ko'));
 }
 function typeMeta(type){return allTypes().find(item=>item.id===type)||{id:type,label:type,description:'등록된 유형 설명이 없습니다.',enabled:true,sortOrder:999,baseType:type}}
 function stateOf(record){const state=record?.status||record?.state;return validStates.has(state)?state:'draft'}
 function scopeOf(record){
  const state=stateOf(record);
  if(state==='ready'||state==='published')return 'base';
  if(state==='draft')return 'custom';
  return record?.libraryScope==='base'||record?.source==='catalog'?'base':'custom';
 }
 function configureStateOptions(scope,currentState){
  const select=el('saveTemplateState');if(!select)return;
  const allowed=scopeSettingStates[scope]||scopeSettingStates.custom;
  select.replaceChildren(...allowed.map(state=>Object.assign(document.createElement('option'),{value:state,textContent:stateLabels[state]})));
  select.value=allowed.includes(currentState)?currentState:allowed[0];
 }
 function sizeOf(record){
  const snapshot=record.calendarTypeSize||record.projectData?.template?.calendarTypeSnapshot?.definition?.finishedSize;
  if(Number(snapshot?.width)>0&&Number(snapshot?.height)>0)return {width:Number(snapshot.width),height:Number(snapshot.height),unit:snapshot.unit||'mm',label:`${snapshot.width} × ${snapshot.height} ${snapshot.unit||'mm'}`};
  const preset=(window.SIZE_PRESETS?.[record.type]||[]).find(item=>item.recommended)||(window.SIZE_PRESETS?.[record.type]||[])[0];
  return record.size|| (preset?{width:preset.width,height:preset.height,unit:'mm',label:preset.label}:{});
 }
 function normalize(record, source='catalog'){
  const type=record?.type?.category||record?.type||'desk';
  const meta=typeMeta(type);
  const state=stateOf(record);
  const updatedAt=record?.updatedAt||new Date().toISOString();
  const templateId=record?.template||'school-basic';
  const version=Number(record?.version)||1;
  const familyId=record?.familyId||`${templateId}-${type}`;
  const calendarYear=Number(record?.calendarYear||record?.edition||2027);
  const templateKind=record?.templateKind||record?.kind||type;
  const publishedAt=record?.publishedAt|| (state==='published'?updatedAt:null);
  const readyAt=record?.readyAt|| (state==='ready'?updatedAt:null);
  const archivedAt=record?.archivedAt|| (state==='archived'?updatedAt:null);
  return {...record,
    source:record?.source||source,
    stableKey:record?.stableKey||record?.id,
    type,
    state,
    status:state,
    isStandard:record?.isStandard===true,
    name:record?.name||'이름 없는 템플릿',
    description:record?.description||'',
    edition:Number(record?.edition)||2027,
    calendarYear,
    template:templateId,
    templateKind,
    familyId,
    features:record?.features||[],
    size:sizeOf({...record,type}),
    pageSummary:record?.pageSummary||`${meta.duplex?'앞면·뒷면':'단면'} · ${meta.monthlyCount||12}개월`,
    thumbnail:record?.thumbnail||null,
    updatedAt,
    version,
    publishedAt,
    readyAt,
    archivedAt,
    templateData:record?.templateData||{preset:templateId}
  };
 }
 function records(){
  const remoteLibrary=window.ACDLTemplateRemotePersistence?.isRemote?.()&&window.ACDLTemplateRemotePersistence?.hasSession?.();
  const map=new Map((remoteLibrary?[]:(catalog.templates||[])).filter(record=>!deletedCatalogKeys.has(record.stableKey||record.id)).map(record=>[record.id,normalize(record,'catalog')]));
  oldLibrary().map(record=>normalize(record,'local')).forEach(record=>{
   const catalogMatch=[...map.values()].find(item=>item.source==='catalog'&&(item.id===record.stableKey||item.stableKey===record.stableKey));
   if(catalogMatch){map.delete(catalogMatch.id);map.set(record.id,normalize({...catalogMatch,...record,catalogId:catalogMatch.id,source:'catalog'},'catalog'));return}
   if(record.libraryOverride||!map.has(record.id))map.set(record.id,record)
  });
  return [...map.values()];
 }
 function saveRecords(list){oldSaveLibrary(list.map(record=>normalize(record,record?.source||'local')))}
 const TemplateLibraryRepository={
  list(){return records()},
  get(id){return records().find(record=>record.id===id)||null},
  async save(record){const normalized=normalize(record,record?.source||'local');const existing=records().filter(item=>item.id!==normalized.id);saveRecords([...existing,normalized]);return TemplateLibraryRepository.get(normalized.id)},
  remove(id){saveRecords(records().filter(record=>record.id!==id));},
  async loadProject(id){return typeof loadTemplateProjectData==='function'?await loadTemplateProjectData(id):null},
  async saveProject(id,data){return typeof saveTemplateProjectData==='function'?await saveTemplateProjectData(id,data):null}
 };
 window.TemplateLibraryRepository=TemplateLibraryRepository;
 function label(type){return typeMeta(type).label}
 function cardStateLabel(record){return record.state==='published'?'게시됨':record.state==='archived'?'보관됨':record.state==='ready'?'검토 완료':'초안'}
 function internalVersionLabel(record){const packageVersion=record.packageVersion||record.lastReviewPackage?.version;return packageVersion?`편집 이력 v${record.version} · Package ${packageVersion}`:`편집 이력 v${record.version}`}
 function publishedCount(type){return records().filter(record=>record.type===type&&record.state==='published').length}
 function typeOptions(){return allTypes().filter(type=>type.enabled!==false)}
 function ensureTypeOptions(){
  const select=el('setupType');if(!select)return;
  const current=select.value;select.innerHTML=typeOptions().map(type=>`<option value="${escape(type.id)}">${escape(label(type.id))}</option>`).join('');if(typeOptions().some(type=>type.id===current))select.value=current;
 }
 function renderTypeChoices(){
  const grid=document.querySelector('.calendar-type-grid');if(!grid)return;
  grid.innerHTML=typeOptions().map(type=>{const count=publishedCount(type.id);const selected=type.id===selectedCalendarType;return `<button type="button" class="calendar-type-choice ${selected?'selected':''}" data-calendar-type="${escape(type.id)}" aria-pressed="${selected}"><div class="type-icon">${type.icon||'▦'}</div><strong>${escape(type.label)}</strong><small>${escape(type.description)}</small><span class="catalog-type-count">게시 템플릿 ${count}개 · ${type.enabled===false?'사용 불가':'사용 가능'}</span></button>`}).join('');
  grid.querySelectorAll('[data-calendar-type]').forEach(button=>button.addEventListener('click',()=>applyCalendarType(button.dataset.calendarType)));
 }
 function renderTypeFilters(){
  const host=el('libraryTypeFilters');if(!host)return;
  host.innerHTML=[`<button class="library-type-filter ${activeTypeFilter==='all'?'active':''}" data-library-type="all">모든 유형</button>`,...typeOptions().map(type=>`<button class="library-type-filter ${activeTypeFilter===type.id?'active':''}" data-library-type="${escape(type.id)}">${escape(type.label)} <span>${records().filter(record=>record.type===type.id&&filterActive(record,{ignoreType:true})).length}</span></button>`)].join('');
  host.querySelectorAll('[data-library-type]').forEach(button=>button.addEventListener('click',()=>{activeTypeFilter=button.dataset.libraryType;renderLibrary(activeLibraryState)}));
 }
 function renderStateFilters(){
  const host=el('libraryStateFilters');if(!host)return;
  const states=scopeFilterStates[activeLibraryScope]||scopeFilterStates.custom;
  if(activeLibraryState!=='all'&&!states.includes(activeLibraryState))activeLibraryState='all';
  host.replaceChildren(...['all',...states].map(state=>{
   const button=document.createElement('button');button.dataset.libraryState=state;button.textContent=state==='all'?'전체':stateLabels[state];button.classList.toggle('active',state===activeLibraryState);return button
  }));
  host.querySelectorAll('[data-library-state]').forEach(button=>button.addEventListener('click',()=>{activeLibraryState=button.dataset.libraryState;renderLibrary(activeLibraryState)}));
 }
 function cardMarkup(record){
  const meta=typeMeta(record.type);
  const features=record.features?.length?record.features.map(item=>`<span>${escape(item)}</span>`).join(''):`<span>${escape(meta.description)}</span>`;
  const displayScope=scopeOf(record);
  const kindLabel=displayScope==='custom'?'내 템플릿':'시스템 베이스';
  const kindClass=displayScope==='custom'?'custom-template':'base-template';
  const remoteStored=record.storage==='supabase';
  const storageBadge=record.source==='local'?`<span class="${remoteStored?'storage-remote':'storage-local'}">${remoteStored?'Supabase 원격 저장':'브라우저 저장 · 원격 저장 필요'}</span>`:'';
  const remoteHistory=remoteStored?`<button data-library-history="${escape(record.id)}" aria-expanded="false">버전 이력</button>`:'';
  const qualityCheck=`<button type="button" data-library-quality-check="${escape(record.id)}">인쇄·출력 품질 검사</button>`;
  const locked=record.isStandard===true;
  const editAction=locked?'':`<button data-library-edit="${escape(record.id)}">편집</button>`;

  return `<article class="library-template-card ${kindClass}" data-template-id="${escape(record.id)}" data-library-state="${record.state}" data-library-type="${escape(record.type)}"><div class="library-thumb library-first-page-thumb" data-library-thumbnail="${escape(record.id)}"><span class="thumbnail-placeholder">첫 페이지를 불러오는 중입니다.</span></div><div class="library-card-body"><div class="library-card-badges"><span class="state-badge state-${record.state}">${escape(cardStateLabel(record))}</span>${record.isStandard?'<span class="standard-badge">표준</span>':''}</div><div class="library-meta-line"><h3>${escape(record.name)}</h3><span class="edition-badge">${record.edition} Edition</span></div><small class="library-card-version">${escape(internalVersionLabel(record))}</small><p>${escape(record.description)}</p><div class="library-card-meta"><span class="badge-base">${escape(kindLabel)}</span>${storageBadge}<span>${escape(meta.label)}</span><span>${escape(record.size?.label||`${record.size?.width||'-'} × ${record.size?.height||'-'} ${record.size?.unit||'mm'}`)}</span></div><div class="template-tags catalog-card-features">${features}</div><small>수정 ${escape(String(record.updatedAt).slice(0,10))}</small><div class="library-card-actions"><button class="primary" data-library-use="${escape(record.id)}">이 템플릿으로 새로 만들기</button>${editAction}<button data-library-settings="${escape(record.id)}">설정</button>${remoteHistory}${qualityCheck}</div><div class="library-version-history hidden" data-library-history-panel="${escape(record.id)}"></div></div></article>`;
 }
 function versionStateLabel(state){return state==='published'?'게시됨':state==='archived'?'보관됨':state==='ready'?'검토 완료':'초안'}
 function versionKindLabel(kind){return kind==='restore'?'복원':kind==='publish'?'게시 저장':'직접 저장'}
 function versionDate(value){try{return new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value))}catch{return String(value||'-')}}
 function historyMarkup(templateId,versions,currentVersion){
  if(!versions.length)return '<p class="library-version-empty">저장된 버전이 없습니다.</p>';
  return versions.map(version=>`<div class="library-version-row ${Number(version.versionNumber)===Number(currentVersion)?'current':''}"><div class="library-version-summary"><strong>v${escape(String(version.versionNumber))}</strong><span>${escape(versionDate(version.createdAt))}</span><span>${escape(versionStateLabel(version.state))} · ${escape(versionKindLabel(version.saveKind))}</span>${version.saveNote?`<small>${escape(version.saveNote)}</small>`:''}</div><div class="library-version-actions">${Number(version.versionNumber)===Number(currentVersion)?'<span>현재 버전</span>':`<button data-version-restore="${escape(version.id)}" data-template-id="${escape(templateId)}">이 버전 복원</button>`}</div></div>`).join('');
 }
 async function restoreVersion(templateId,versionId){
  const remote=window.ACDLTemplateRemotePersistence,version=versionHistoryCache.get(templateId)?.versions.find(item=>item.id===versionId);if(!remote||!version||restoringTemplates.has(templateId))return;
  if(!confirm(`v${version.versionNumber}의 내용을 새 최신 버전으로 복원할까요?\n기존 버전은 그대로 보존됩니다.`))return;
  restoringTemplates.add(templateId);
  try{await remote.restore(templateId,versionId,`v${version.versionNumber}에서 복원`);versionHistoryCache.delete(templateId);
   await refreshRemoteTemplateLibrary();showEditorToast(`v${version.versionNumber}의 내용을 새 버전으로 복원했습니다.`);
  }finally{restoringTemplates.delete(templateId)}
 }
 async function toggleVersionHistory(button){
  const templateId=button.dataset.libraryHistory,panel=document.querySelector(`[data-library-history-panel="${CSS.escape(templateId)}"]`),record=records().find(item=>item.id===templateId);if(!panel||!record)return;
  const opening=panel.classList.contains('hidden');panel.classList.toggle('hidden',!opening);button.setAttribute('aria-expanded',String(opening));if(!opening)return;
  const revision=Number(record.version),requestToken=Symbol();panel.historyRequest=requestToken;
  panel.innerHTML='<p class="library-version-loading">버전 이력을 불러오는 중입니다.</p>';
  const current=()=>panel.isConnected&&panel.historyRequest===requestToken&&!panel.classList.contains('hidden');
  try{
   // Metadata-only reads are cheap; validate cached history against the card revision.
   let entry=versionHistoryCache.get(templateId);if(!entry||entry.revision!==revision){const result=await window.ACDLTemplateRemotePersistence.versions(templateId);const versions=result.versions||[];const newest=Math.max(0,...versions.map(item=>Number(item.versionNumber)||0));entry={revision:newest,versions};if(!current())return;if(newest<revision)throw new Error('최신 편집 이력이 아직 확인되지 않습니다. 다시 열어 주세요.');versionHistoryCache.set(templateId,entry)}
   if(!current())return;
   panel.innerHTML=historyMarkup(templateId,entry.versions,entry.revision);panel.querySelectorAll('[data-version-restore]').forEach(item=>item.addEventListener('click',()=>restoreVersion(templateId,item.dataset.versionRestore).catch(error=>showEditorToast(error?.message||'버전을 복원하지 못했습니다.'))))
  }catch(error){if(current())panel.innerHTML=`<p class="library-version-error">${escape(error?.message||'버전 이력을 불러오지 못했습니다.')}</p>`}
 }
 function releaseThumbnailObjectUrls(container){thumbnailObjectUrls.get(container)?.forEach(url=>URL.revokeObjectURL?.(url));thumbnailObjectUrls.set(container,new Set())}
 async function hydrateThumbnails(list,container){
  if(!container)return;
  const generation=(thumbnailGenerations.get(container)||0)+1;
  thumbnailGenerations.set(container,generation);releaseThumbnailObjectUrls(container);
  const current=host=>generation===thumbnailGenerations.get(container)&&host.isConnected;
  const showMissing=(host,message,status)=>{if(!current(host))return;host.innerHTML=`<span class="thumbnail-placeholder">${message}</span>`;host.dataset.rendered=status};
  const showImage=async(host,record,src)=>{
   const image=new Image();image.className='library-uploaded-thumbnail';image.alt=`${record.name} 첫 페이지 이미지`;image.src=src;
   try{await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw new Error('Empty thumbnail');if(!current(host))return;host.replaceChildren(image);host.dataset.rendered='true'}
   catch(error){showMissing(host,'저장된 첫 페이지 이미지 파일을 표시할 수 없습니다.','failed');console.warn('Template thumbnail decode failed',record.id,error)}
  };
  const pending=[],direct=[];
  list.forEach(record=>{
   const host=container.querySelector(`[data-library-thumbnail="${CSS.escape(record.id)}"]`);if(!host)return;
   const src=record.thumbnail?.kind==='upload'?record.thumbnail.dataUrl||'':'';
   const marker=String(src).match(/^acdl-asset:\/\/([0-9a-f-]{36})$/i);
   if(marker){pending.push({record,host,assetId:marker[1]});return}
   if(src){direct.push(showImage(host,record,src));return}
   showMissing(host,'저장된 첫 페이지 이미지가 없습니다.','missing');
  });
  if(!pending.length)return Promise.all(direct);
  try{
   const result=await window.ACDLTemplateRemotePersistence.assetObjectUrls(pending.map(item=>item.assetId));
   const urls=result.urls||{};
   if(generation!==thumbnailGenerations.get(container)){Object.values(urls).forEach(url=>URL.revokeObjectURL(url));return}
   await Promise.all([...direct,...pending.map(async({record,host,assetId})=>{
    const src=urls[assetId];if(!src){showMissing(host,'저장된 첫 페이지 이미지 파일을 불러오지 못했습니다.','failed');return}
    if(!current(host)){URL.revokeObjectURL(src);return}
    thumbnailObjectUrls.get(container).add(src);await showImage(host,record,src);
   })]);
   if(result.failures?.length)console.warn('Template thumbnail assets failed',result.failures.map(item=>({id:item.id,status:item.error?.status,code:item.error?.code})));
  }catch(error){pending.forEach(({host})=>showMissing(host,'저장된 첫 페이지 이미지 파일을 불러오지 못했습니다.','failed'));console.warn('Template thumbnail batch failed',error)}
 }
 function editionOptions(){
  return [...new Set(records().map(record=>Number(record.edition)))].filter(Number).sort((a,b)=>b-a);
 }
 function renderEditionOptions(){
  const select=el('libraryEditionFilter');
  if(!select)return;
  const current=select.value||'all';
  select.innerHTML=[`<option value="all">모든 Edition</option>`,...editionOptions().map(edition=>`<option value="${edition}">${edition} Edition</option>`)];
  if([...select.options].some(option=>option.value===current))select.value=current;
 }
 function scopeLabel(scope){return scope==='custom'?'내 템플릿':'시스템 베이스';}
 function updateLibrarySummary(listCount){
  const summary=el('templateLibrarySummary');
  if(!summary)return;
  const scopeText=scopeLabel(activeLibraryScope);
  const countText=listCount==null?records().filter(filterActive).length:listCount;
  summary.textContent=`${scopeText} · ${countText}개 템플릿 · Edition ${el('libraryEditionFilter')?.value||'all'}`;
 }
 async function projectForRecord(record,{onProgress,assetMode='full',strictRemote=false,reuseProject}={}){
  if(record.productionProject)return structuredClone(record.productionProject);
  let source=await loadTemplateProjectData(record.id,{onProgress,assetMode,strictRemote,reuseProject});
  if(source)return structuredClone(source);
  const preset=(SIZE_PRESETS[record.type]||SIZE_PRESETS.desk||[]).find(item=>item.recommended)||(SIZE_PRESETS[record.type]||SIZE_PRESETS.desk||[])[0];
  source=makeProject({type:record.type,year:record.edition,startMonth:3,template:record.packageVersion?'school-basic':record.template,frontInsertCount:record.packageVersion?0:1,rearInsertCount:0,calendarRows:record.packageVersion?5:6,weekStart:'sunday',showAdjacentMiniCalendars:true,posterColumns:4,sizePresetId:preset?.id});
  return record.packageVersion?await window.ACDLPackageProjectAdapter.loadAndApply(source,record.packageBase):source;
 }
 async function startNewFrom(record){
  if(!record)return;
  const progress=window.ACDLTemplateOpenProgress;progress?.start?.('clone',record.name);
  let source;try{source=await projectForRecord(record,{onProgress:detail=>progress?.update?.(detail)});progress?.update?.({phase:'validate',completed:1,total:1})}catch(error){progress?.fail?.(error);throw error}pendingClone={record,source};
  el('cloneTemplateName').value=`${record.name} 복사본`;el('cloneTemplateDescription').value=record.description||'';el('cloneTemplateEdition').value=record.edition;el('cloneTemplateStartMonth').value=source.settings?.startMonth||3;
  el('templateLibraryModal').classList.add('hidden');el('templateCloneDialog').classList.remove('hidden');progress?.complete?.()
 }
 function clonedProject(source,record,values){
  const copy=structuredClone(source);copy.template||={};copy.template.id=null;delete copy.template.remoteId;delete copy.template.remoteStableKey;delete copy.template.remoteVersionNumber;copy.template.publishing={...(copy.template.publishing||{})};delete copy.template.publishing.packageId;delete copy.template.publishing.lastReviewPackage;delete copy.template.publishing.lastPrintInspectionPackage;if(copy.template.package)copy.template.package={...copy.template.package,id:null};copy.template.librarySource='local';copy.template.libraryScope='custom';copy.template.derivedFromTemplateId=record.id;copy.template.cloneProvenance={sourceTemplateId:record.id,sourceVersion:Number(record.version)||null,clonedAt:new Date().toISOString(),designPreserved:true};copy.template.metadata={...(copy.template.metadata||{}),name:values.name,description:values.description,edition:values.edition,state:'draft',isStandard:false};
  if(copy.template.aiDesignDraft){const draft=copy.template.aiDesignDraft;delete draft.session;delete draft.selectedVariant;draft.cloneState='applied-design-preserved';draft.clonedFrom={templateId:record.id,version:Number(record.version)||null}}
  window.ACDLTemplateYearSynchronizer.synchronize(copy,{year:values.edition,startMonth:values.startMonth});window.ACDLTEImageLibrary.pruneUnusedSampleImages(copy);return copy
 }
 function installCloneDialog(){
  const dialog=document.createElement('div');dialog.id='templateCloneDialog';dialog.className='template-save-dialog hidden';dialog.innerHTML='<div class="template-save-card"><h2>이 템플릿으로 새로 만들기</h2><p>현재 디자인·페이지·Master·편집 개체와 사용 중인 이미지 자산을 유지하고 미사용 샘플 이미지는 제외합니다.</p><label>새 템플릿 이름<input id="cloneTemplateName"></label><label>설명<textarea id="cloneTemplateDescription" rows="3"></textarea></label><label>Edition 및 달력 연도<input id="cloneTemplateEdition" type="number" min="2000" max="2200"></label><label>시작월<select id="cloneTemplateStartMonth"></select></label><div class="template-save-actions"><button id="cancelTemplateCloneBtn">취소</button><button id="confirmTemplateCloneBtn" class="primary">복제하여 편집 시작</button></div></div>';document.body.appendChild(dialog);el('cloneTemplateStartMonth').innerHTML=Array.from({length:12},(_,index)=>`<option value="${index+1}">${index+1}월</option>`).join('');
  el('cancelTemplateCloneBtn').onclick=()=>{pendingClone=null;dialog.classList.add('hidden');el('templateLibraryModal').classList.remove('hidden')};
  el('confirmTemplateCloneBtn').onclick=async()=>{if(!pendingClone)return;const {record,source}=pendingClone,name=el('cloneTemplateName').value.trim()||`${record.name} 복사본`,description=el('cloneTemplateDescription').value.trim(),edition=Number(el('cloneTemplateEdition').value)||record.edition,startMonth=Number(el('cloneTemplateStartMonth').value)||source.settings?.startMonth||3,copy=clonedProject(source,record,{name,description,edition,startMonth});pendingClone=null;dialog.classList.add('hidden');await openDesignerProjectFromRecord({...record,id:null,remoteId:null,stableKey:null,source:'local',name,description,edition,state:'draft',isStandard:false,projectData:copy});window.ACDLResetAIDesignCloneRuntime?.();window.render?.();showEditorToast(`${record.name}의 디자인을 보존한 새 템플릿을 만들었습니다.`)}
 }
 async function downloadTemplateSource(record){
  const remote=window.ACDLTemplateRemotePersistence;
  if(!remote?.isRemote?.())throw new Error('원격 저장본 다운로드는 관리자 로그인 후 사용할 수 있습니다.');
  const loaded=await remote.load(record.remoteId||record.id,{deferAssets:true}),data=loaded?.version?.storedProjectData||loaded?.version?.projectData;
  if(!data)throw new Error('원격 템플릿 원본을 찾지 못했습니다.');
  const revision=Number(loaded.version.versionNumber)||record.version,blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=`template-source-v${revision}.acdl.json`;link.textContent=`저장 원본 v${revision} 파일 저장`;
  let details=el('templateSourceExport');if(details){const old=details.querySelector('a');if(old)URL.revokeObjectURL(old.href);details.remove();}details=document.createElement('details');details.id='templateSourceExport';details.open=true;const summary=document.createElement('summary');summary.textContent='저장 원본 확인';const text=document.createElement('textarea');text.readOnly=true;text.setAttribute('aria-label','저장 원본 JSON');text.style.width='100%';text.rows=5;text.value=JSON.stringify(data);details.append(summary,link,text);el('templateSaveDialogHelp').append(details);
 }
 function setupPaperCatalog(record){
  let panel=el('templatePaperCatalog');
  if(!panel){
   panel=document.createElement('div');
   panel.id='templatePaperCatalog';
   panel.innerHTML='<label>연결 템플릿<select id="linkedPaperTemplate"></select></label><label><span>사용자 서비스 목록에 표시</span><input type="checkbox" id="visibleInCustomerCatalog"></label>';
   el('saveTemplateState').closest('label').after(panel);
  }
  const size=r=>{
   const {width,height}=r?.calendarTypeSize||{};
   if(r?.type==='poster')return width===297&&height===420?'base':width===420&&height===594?'large':null;
   if(r?.type==='desk')return width===260&&height===180?'base':width===297&&height===205.615?'large':null;
   return null;
  };
  panel.hidden=!(record.remoteId&&record.paperCatalog&&size(record));
  if(panel.hidden)return;
  const select=el('linkedPaperTemplate'),linked=record.paperCatalog.linkedId;
  select.replaceChildren(new Option(linked?'연결된 템플릿':'연결 안 함',''));
  const candidates=records().filter(r=>r.remoteId&&r.remoteId!==record.remoteId&&(
   linked?r.remoteId===linked:r.type===record.type&&size(r)&&size(r)!==size(record)&&r.paperCatalog?.duplex===record.paperCatalog.duplex&&!r.paperCatalog?.linkedId
  ));
  for(const candidate of candidates)select.add(new Option(candidate.name,candidate.remoteId));
  if(linked&&!candidates.length)select.add(new Option('연결된 템플릿',linked));
  select.value=linked||'';
  select.disabled=Boolean(linked);
  const visible=el('visibleInCustomerCatalog');
  visible.checked=record.paperCatalog.visible;
  select.onchange=()=>{
   visible.checked=record.type==='desk'&&select.value?size(record)==='base':record.paperCatalog.visible;
  };
 }
 function openSettings(record){
  if(!record)return;const dialog=el('templateSaveDialog');setupPaperCatalog(record);dialog.dataset.mode='settings';dialog.dataset.recordId=record.id;el('templateSaveDialogTitle').textContent='템플릿 설정';el('templateSaveDialogHelp').textContent='디자인은 변경하지 않고 라이브러리 관리 정보만 저장합니다.';el('saveTemplateName').value=record.name;el('saveTemplateDescription').value=record.description||'';el('saveTemplateEdition').value=record.edition;configureStateOptions(scopeOf(record),record.state);el('saveTemplateStandard').checked=record.isStandard===true;el('templateSaveFeedback').className='save-feedback hidden';el('deleteTemplatePermanentlyBtn')?.classList.remove('hidden');dialog.classList.remove('hidden');let download=el('downloadTemplateSourceBtn');if(!download){download=document.createElement('button');download.id='downloadTemplateSourceBtn';download.type='button';download.className='action';download.textContent='저장 원본 다운로드';el('templateSaveDialogHelp').append(download)}download.onclick=async()=>{download.disabled=true;try{await downloadTemplateSource(record)}catch(error){showEditorToast(error?.message||'원본 다운로드 실패')}finally{download.disabled=false}}
 }
 function installPermanentDeleteDialog(){
  const button=el('deleteTemplatePermanentlyBtn');if(!button)return;
  const dialog=document.createElement('div');dialog.id='templatePermanentDeleteDialog';dialog.className='template-save-dialog hidden';dialog.innerHTML='<div class="template-save-card template-delete-card" role="alertdialog" aria-modal="true" aria-labelledby="templateDeleteTitle" aria-describedby="templateDeleteDescription"><h2 id="templateDeleteTitle">템플릿을 완전히 삭제할까요?</h2><p id="templateDeleteDescription">이 템플릿과 모든 버전 이력은 복구할 수 없습니다. 다른 템플릿에서 사용하지 않는 전용 이미지도 함께 삭제됩니다.</p><div class="template-delete-target"><span>삭제 대상</span><strong id="templateDeleteTarget"></strong></div><div id="templateDeleteFeedback" class="save-feedback hidden"></div><div class="template-save-actions"><button id="cancelTemplateDeleteBtn" type="button">취소</button><button id="confirmTemplateDeleteBtn" class="danger" type="button">완전히 삭제</button></div></div>';document.body.appendChild(dialog);
  let target=null;
  const close=()=>{if(dialog.getAttribute('aria-busy')==='true')return;dialog.classList.add('hidden');target=null};
  button.onclick=()=>{const record=records().find(item=>item.id===el('templateSaveDialog')?.dataset.recordId);if(!record)return;target=record;el('templateDeleteTarget').textContent=record.name;el('templateDeleteFeedback').className='save-feedback hidden';el('templateSaveDialog').classList.add('hidden');dialog.classList.remove('hidden');el('cancelTemplateDeleteBtn').focus()};
  el('cancelTemplateDeleteBtn').onclick=()=>{close();el('templateSaveDialog').classList.remove('hidden')};
  el('confirmTemplateDeleteBtn').onclick=async()=>{
   if(!target)return;const confirmButton=el('confirmTemplateDeleteBtn'),cancelButton=el('cancelTemplateDeleteBtn'),feedback=el('templateDeleteFeedback'),remote=window.ACDLTemplateRemotePersistence,hideCatalog=target.source==='catalog'||Boolean(target.catalogId),remoteId=target.remoteId||(/^[0-9a-f-]{36}$/i.test(String(target.id))?target.id:null);
   dialog.setAttribute('aria-busy','true');confirmButton.disabled=true;cancelButton.disabled=true;confirmButton.textContent='삭제 중…';feedback.className='save-feedback info';feedback.textContent='템플릿과 버전 이력을 삭제하고 있습니다.';
   try{
    if(remote?.isRemote?.()){await remote.remove({templateId:remoteId,stableKey:target.stableKey||target.catalogId||target.id,hideCatalog});await window.ACDLTemplatePublishing?.synchronizeCatalog?.();}
    if(hideCatalog)hideCatalogKey(target.stableKey||target.catalogId||target.id);
    await deleteTemplateProjectData(target.id);if(remoteId&&remoteId!==target.id)await deleteTemplateProjectData(remoteId);
    const remaining=oldLibrary().filter(item=>item.id!==target.id&&item.id!==remoteId&&item.stableKey!==(target.stableKey||target.id));saveRecords(remaining);versionHistoryCache.delete(target.id);if(remoteId)versionHistoryCache.delete(remoteId);
    dialog.classList.add('hidden');el('templateSaveDialog').classList.add('hidden');target=null;renderLibrary(activeLibraryState);renderUserChoices();showEditorToast('템플릿을 완전히 삭제했습니다.');
   }catch(error){feedback.className='save-feedback error';feedback.textContent=error?.message||'템플릿을 삭제하지 못했습니다.'}
   finally{dialog.removeAttribute('aria-busy');confirmButton.disabled=false;cancelButton.disabled=false;confirmButton.textContent='완전히 삭제'}
  };
 }
 function installTemplateSaveProgress(){
  const dialog=el('templateSaveDialog'),jobDialog=el('templateSaveJobDialog'),confirmButton=el('confirmTemplateSaveBtn'),cancelButton=el('cancelTemplateSaveBtn'),stepsNode=el('templateSaveJobSteps'),summary=el('templateSaveJobSummary'),percent=el('templateSaveJobPercent'),errorNode=el('templateSaveJobError'),retryButton=el('retryTemplateSaveJobBtn'),closeButton=el('closeTemplateSaveJobBtn');
  if(!dialog||!jobDialog||!confirmButton||!cancelButton||!stepsNode||!summary||!percent||!errorNode||!retryButton||!closeButton)return;
  const steps=[['prepare','저장 준비','템플릿 정보와 새 버전을 확인합니다.'],['representative','대표 이미지','표지를 PNG 대표 이미지로 생성합니다.'],['assets','이미지 전송','템플릿 이미지 자산을 청크로 전송합니다.'],['package','패키지 전송','전체 템플릿 구조를 전송합니다.'],['validate','패키지 검증','누락·해시·구조 무결성을 검사합니다.'],['activate','버전 전환','새 버전을 활성화하고 이전 버전을 보관합니다.'],['library','라이브러리 저장','편집 원본과 관리 정보를 저장합니다.'],['synchronize','목록 동기화','사용자 서비스 노출 목록을 맞춥니다.']];
  let states={},active='prepare',retryAction=null,jobId='';
  const escape=value=>String(value||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function render(){const activeIndex=Math.max(0,steps.findIndex(([id])=>id===active)),done=steps.filter(([id])=>states[id]==='done').length,ratio=states.synchronize==='done'?100:Math.round((done+(states[active]==='active'?.35:0))/steps.length*100);percent.textContent=`${ratio}%`;stepsNode.innerHTML=steps.map(([id,title,help],index)=>{const state=states[id]||(index<activeIndex?'done':index===activeIndex?'active':'pending'),mark=state==='done'?'✓':state==='failed'?'!':String(index+1).padStart(2,'0'),label=state==='done'?'완료':state==='failed'?'중단':state==='active'?'진행 중':'대기';return `<div class="template-save-job-step ${state}"><i>${mark}</i><div><strong>${title}</strong><small>${help}</small></div><em>${label}</em></div>`}).join('')}
  function begin({retry=false}={}){jobId=jobId||`save-${Date.now().toString(36)}`;if(!retry){states={prepare:'active'};active='prepare'}else{states[active]='active'};errorNode.classList.add('hidden');retryButton.classList.add('hidden');closeButton.disabled=true;summary.textContent=retry?'중단된 단계부터 저장을 다시 진행합니다.':`작업 ID ${jobId} · 창을 닫지 않아도 각 단계가 자동으로 이어집니다.`;dialog.classList.add('hidden');jobDialog.classList.remove('hidden');render()}
  function stageOf({phase,stage}){if(phase==='publishing'){if(stage==='version')return'prepare';if(stage==='prepare')return'representative';if(['asset-upload','recover-assets'].includes(stage))return'assets';if(['upload','recover-package'].includes(stage))return'package';if(['validate','recover'].includes(stage))return'validate';if(stage==='activate')return'activate';if(stage==='cleanup')return'synchronize'}if(phase==='assets'||phase==='save-record')return'assets';if(['prepare','publish','version'].includes(phase))return'library';if(phase==='complete')return'synchronize';return active}
  function update(event={}){const next=stageOf(event),nextIndex=steps.findIndex(([id])=>id===next),activeIndex=steps.findIndex(([id])=>id===active);if(nextIndex>activeIndex)for(let index=0;index<nextIndex;index++)states[steps[index][0]]='done';active=next;states[active]='active';summary.textContent=event.detail||(event.phase==='assets'?`원본 이미지 서버 보관 ${event.completed||0}/${event.total||0}`:steps[nextIndex]?.[2])||'저장 중입니다.';render()}
  function fail(error,retry){states[active]='failed';retryAction=retry;confirmButton.disabled=false;summary.textContent=`${steps.find(([id])=>id===active)?.[1]||'저장'} 단계에서 중단되었습니다.`;errorNode.classList.remove('hidden');errorNode.innerHTML=`<strong>${escape(error?.message||'저장 중 오류가 발생했습니다.')}</strong><code>작업 ID ${escape(jobId)}${error?.code?` · ${escape(error.code)}`:''}</code>`;retryButton.classList.remove('hidden');closeButton.disabled=false;render()}
  function complete(detail='템플릿 저장과 사용자 서비스 목록 동기화가 완료되었습니다.'){for(const [id]of steps)states[id]='done';active='synchronize';confirmButton.disabled=false;cancelButton.disabled=false;summary.textContent=detail;retryAction=null;retryButton.classList.add('hidden');closeButton.disabled=false;render()}
  window.ACDLTemplateSaveProgress=update;
  window.ACDLTemplateSaveJob=Object.freeze({begin,fail,complete,progress:update});
  confirmButton.addEventListener('click',()=>{if(dialog.classList.contains('hidden'))return;begin();confirmButton.disabled=true;cancelButton.disabled=true},true);
  retryButton.addEventListener('click',()=>{if(!retryAction)return;begin({retry:true});retryAction()});
  closeButton.addEventListener('click',()=>jobDialog.classList.add('hidden'));
 }
 async function saveSettings(recordId,values){
  const record=records().find(item=>item.id===recordId);if(!record)throw new Error('설정할 템플릿을 찾지 못했습니다.');const remoteState=window.ACDLTemplateRemotePersistence;
  const paperPanel=el('templatePaperCatalog');
  const paper=paperPanel&&!paperPanel.hidden?{linkedId:el('linkedPaperTemplate').value||null,visible:el('visibleInCustomerCatalog').checked}:null;
  const paperChanged=paper&&(paper.linkedId!==record.paperCatalog.linkedId||paper.visible!==record.paperCatalog.visible);
  const sameMetadata=values.state===record.state&&values.name===record.name&&
   (values.description||'')===(record.description||'')&&Number(values.edition)===Number(record.edition)&&
   (values.isStandard===true)===(record.isStandard===true);
  if(sameMetadata&&!paperChanged&&(record.state!=='published'||Number(record.lastReviewPackage?.sourceEditorRevision)===Number(record.version))){showEditorToast('변경된 설정이 없습니다.');return record;}
  if(sameMetadata&&paperChanged){
   window.ACDLTemplateSaveProgress?.({phase:'save-record',detail:'용지 연결과 목록 표시 설정을 저장합니다.'});
   await remoteState.savePaperCatalog(record.remoteId,paper);
   await remoteState.list().then(list=>saveRecords([...list,...oldLibrary().filter(item=>!item.remoteId)]));
   renderLibrary(activeLibraryState);renderUserChoices();
   return;
  }
  if(!paperChanged&&record.remoteId&&remoteState?.isRemote?.()&&['ready','archived'].includes(values.state)&&values.name===record.name&&(values.description||'')===(record.description||'')&&Number(values.edition)===Number(record.edition)&&(values.isStandard===true)===(record.isStandard===true)){
   window.ACDLTemplateSaveProgress?.({phase:'save-record',detail:'서버에 저장된 이미지와 디자인을 유지하고 상태만 변경합니다.'});
   const result=await remoteState.changeState(record.remoteId,values.state,record.version),nextScope=values.state==='ready'?'base':scopeOf(record),saved=normalize({...record,...result.template,remoteId:result.template.id,state:values.state,status:values.state,version:result.template.latestVersionNumber,libraryScope:nextScope,storage:'supabase'},'local');
   saveRecords([saved,...oldLibrary().filter(item=>item.id!==record.id&&item.id!==saved.id)]);
   versionHistoryCache.delete(record.id);
   window.ACDLTemplateSaveProgress?.({phase:'publishing',stage:'cleanup',detail:'사용자 서비스의 게시 목록을 동기화합니다.'});
   await window.ACDLTemplatePublishing.synchronizeCatalog();
   renderLibrary(activeLibraryState);renderUserChoices();showEditorToast('템플릿 상태를 저장했습니다.');return saved;
  }
  const archiving=values.state==='archived',persistence=window.ACDLTemplateRemotePersistence,stored=archiving&&persistence?.isRemote?.()&&record.remoteId?await persistence.load(record.remoteId,{deferAssets:true}):null,sourceProject=stored?.version?.storedProjectData||stored?.version?.projectData||await projectForRecord(record),projectData=window.ACDLPersistenceProject.clone(sourceProject);projectData.template||={};projectData.template.metadata={...(projectData.template.metadata||{}),...values};
  window.ACDLTemplateYearSynchronizer.synchronize(projectData,{year:Number(values.edition)||record.edition,startMonth:projectData.settings?.startMonth||3});
  if(!archiving&&values.state!=='published'){window.ACDLTemplateSaveProgress?.({phase:'publishing',stage:'prepare',detail:'변경된 대표 페이지를 확인하고 있습니다.'});await window.ACDLRepresentativePreview.refreshPages(projectData,{fileName:`${record.stableKey||record.id}-${Date.now()}-page-1.png`});}else window.ACDLTemplateSaveProgress?.({phase:'save-record',detail:'기존 원본과 미리보기 정보를 유지하고 보관 상태를 저장합니다.'});
  window.ACDLNativePrintPackageCompiler?.assertLifecycleReady?.(projectData,values.state);
  const nextScope=values.state==='ready'||values.state==='published'?'base':values.state==='draft'?'custom':scopeOf(record);projectData.template.libraryScope=nextScope;
  const remote=window.ACDLTemplateRemotePersistence;let saved={...record,...values,status:values.state,libraryScope:nextScope,updatedAt:new Date().toISOString(),source:'local',libraryOverride:true},publicationResult=null;
  if(values.state==='published'){publicationResult=await window.ACDLTemplatePublishing.publish({record,projectData,name:values.name||record.name,productType:record.type});values.name=publicationResult.name||values.name;projectData.template.metadata.name=values.name;saved={...saved,name:values.name}}
  else if(record.state==='published')await window.ACDLTemplatePublishing.withdraw(projectData);
  if(remote?.isRemote?.()){const result=await remote.save({templateId:record.remoteId||(/^[0-9a-f-]{36}$/i.test(String(record.id))?record.id:null),stableKey:record.stableKey||record.catalogId||record.id,name:values.name||record.name,description:values.description||'',edition:Number(values.edition)||record.edition,state:values.state,isStandard:values.isStandard===true,productType:record.type,templateKey:record.template,saveKind:values.state==='published'?'publish':'manual',saveNote:'라이브러리 설정 변경',schemaVersion:'2.0',projectData},{onProgress:window.ACDLTemplateSaveProgress,verifyThumbnail:!archiving});const persistedThumbnail=result.version?.projectData?.template?.thumbnail||projectData.template.thumbnail;saved=normalize({...record,...result.template,id:result.template.id,remoteId:result.template.id,stableKey:result.template.stableKey,name:result.template.name,description:result.template.description,edition:result.template.edition,state:result.template.state,status:result.template.state,isStandard:result.template.isStandard,libraryScope:nextScope,type:result.template.productType,template:result.template.templateKey,thumbnail:persistedThumbnail,version:result.template.latestVersionNumber,storage:'supabase',source:'local',catalogId:record.catalogId||record.id},'local');projectData.template.thumbnail=window.ACDLPersistenceProject.clone(persistedThumbnail);await saveTemplateProjectData(saved.id,{...result.version.projectData,template:{...result.version.projectData.template,remoteVersionNumber:result.version.versionNumber}},{remoteVersionId:result.version.id});if(values.state==='published'||archiving){window.ACDLTemplateSaveProgress?.({phase:'publishing',stage:'cleanup',detail:'사용자 서비스의 활성 템플릿 목록을 동기화하고 있습니다.'});await window.ACDLTemplatePublishing.synchronizeCatalog()}}else await saveTemplateProjectData(saved.id,projectData);
  const list=oldLibrary().filter(item=>item.id!==record.id&&item.id!==saved.id&&item.stableKey!==saved.stableKey),updated=[saved,...list];saveRecords(updated);
  if(paperChanged){
   await remoteState.savePaperCatalog(saved.remoteId,paper);
   await remoteState.list().then(list=>saveRecords([...list,...oldLibrary().filter(item=>!item.remoteId)]));
  }
  if(publicationResult)window.ACDLTemplatePublishing.completePublication?.(publicationResult.templateId,publicationResult.version);renderLibrary(activeLibraryState);renderUserChoices();showEditorToast('템플릿 설정과 사용자 서비스 게시 목록을 동기화했습니다.');return saved
 }
 window.ACDLTemplateLibrarySettings=Object.freeze({open:openSettings,save:saveSettings,startNewFrom,clonedProject,scopeOf,configureStateOptions});
 function filterActive(record,{ignoreType=false}={}){
  if(scopeOf(record)!==activeLibraryScope)return false;
  if(activeLibraryState==='all'&&record.state==='archived')return false;
  if(activeLibraryState!=='all'&&record.state!==activeLibraryState)return false;
  if(!ignoreType&&activeTypeFilter!=='all'&&record.type!==activeTypeFilter)return false;
  if(activeStandardOnly&&!record.isStandard)return false;
  const edition=el('libraryEditionFilter')?.value||'all';
  if(edition!=='all'&&String(record.edition)!==edition)return false;
  return true;
 }
 function renderLibrary(filter='all'){
  activeLibraryState=filter||activeLibraryState;
  ensureTypeOptions();renderEditionOptions();renderTypeFilters();
  renderStateFilters();
  const list=records().filter(filterActive);
  const grid=el('templateLibraryGrid');if(!grid)return;
  const expandedHistory=new Set([...grid.querySelectorAll('[data-library-history][aria-expanded="true"]')].map(button=>button.dataset.libraryHistory));
  if(!list.length && activeLibraryScope==='custom'){
    grid.innerHTML=`<div class="library-empty-state user-empty"><strong>등록된 템플릿이 없습니다.</strong><p>새 템플릿을 만들어 이 영역에 저장하세요.</p><button class="primary" id="createCustomTemplateBtn">새 템플릿 만들기</button></div>`;
    const button=el('createCustomTemplateBtn');if(button)button.addEventListener('click',()=>{closeTemplateLibrary();openDesignerStudio({mode:'designer',source:'library'});});
  } else {
    grid.innerHTML=list.length?list.map(cardMarkup).join(''):`<div class="library-empty-state"><strong>${activeTypeFilter==='all'?'등록된 템플릿이 없습니다.':`${escape(label(activeTypeFilter))}에 등록된 템플릿이 없습니다.`}</strong><p>새 템플릿을 만들어 보세요.</p></div>`;
    grid.querySelectorAll('[data-library-use]').forEach(button=>button.addEventListener('click',()=>startNewFrom(records().find(record=>record.id===button.dataset.libraryUse)).catch(error=>showEditorToast(error?.message||'새 템플릿 설정을 시작하지 못했습니다.'))));
    grid.querySelectorAll('[data-library-edit]').forEach(button=>button.addEventListener('click',()=>{const source=records().find(record=>record.id===button.dataset.libraryEdit);if(source&&!source.isStandard)openDesignerProjectFromRecord(source).catch(error=>showEditorToast(error?.message||'템플릿 편집 화면을 열지 못했습니다.'))}));
    grid.querySelectorAll('[data-library-settings]').forEach(button=>button.addEventListener('click',()=>openSettings(records().find(record=>record.id===button.dataset.librarySettings))));
    grid.querySelectorAll('[data-library-history]').forEach(button=>{button.addEventListener('click',()=>toggleVersionHistory(button));if(expandedHistory.has(button.dataset.libraryHistory))void toggleVersionHistory(button)});
    grid.querySelectorAll('[data-library-quality-check]').forEach(button=>button.addEventListener('click',()=>openPrintPreflight(records().find(record=>record.id===button.dataset.libraryQualityCheck))));
    hydrateThumbnails(list,grid);
  }
  updateLibrarySummary(list.length);
 }
 let preflightRecord=null,preflightProject=null,preflightRuntimeDocument=null,preflightRenderParity=undefined,preflightIdentity=null,preflightHistory=[];
 let preflightProductionInspection=null;
 let outputVariant=null,outputSelection='standard',outputPollTimer=null,outputRequestBusy=false,outputRequestError='',outputPollError='';
 let preflightReport=null,preflightArtifact=null,preflightFilter='all',preflightActiveGate=null,preflightStatusMessage='',preflightPollTimer=null,preflightRequestedJob=null;
 function preflightCount(entries){return Object.entries(entries||{}).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([name,count])=>`<span><b>${escape(name)}</b> ${count}</span>`).join('')||'<span>사용 항목 없음</span>'}
 function preflightIssueGate(item){const code=String(item?.code||'');if(code.startsWith('AI_IMAGE_'))return 3;if(code.startsWith('RENDER_')||code.startsWith('RGB_')||(code.startsWith('PRINT_')&&!code.includes('ARTIFACT')))return 1;if(code.startsWith('PDF_')||code.includes('ARTIFACT'))return 2;return 0}
 function renderPreflightIssues(){const host=el('templatePreflightIssues');if(!host||!preflightReport)return;if(preflightActiveGate===4){const state=outputVariantState();host.innerHTML=`<p class="template-preflight-empty ${state.status==='passed'?'success':''}" role="${state.status==='blocked'?'alert':'status'}">${escape(state.message)}</p>`;return;}const gateGroups=(preflightReport.issueGroups||[]).filter(item=>preflightIssueGate(item)===preflightActiveGate),groups=gateGroups.filter(item=>preflightFilter==='all'||item.severity===preflightFilter);host.innerHTML=groups.length?groups.map(item=>`<article class="${item.severity}"><i>${item.severity==='error'?'!':'△'}</i><div><strong>${escape(item.message)}${item.count>1?`<span class="issue-count">${item.count}곳</span>`:''}</strong><small>${escape(item.code)}</small>${item.paths?.length?`<details><summary>영향 위치 ${item.count}곳 중 ${item.paths.length}곳 보기</summary>${item.paths.map(path=>`<code>${escape(path)}</code>`).join('')}</details>`:''}</div></article>`).join(''):`<p class="template-preflight-empty ${gateGroups.length?'':'success'}">${gateGroups.length?'선택한 항목이 없습니다.':preflightActiveGate===3?'AI 생성 기준과 검사 로직을 연결한 뒤 결과를 판정합니다.':'현재 단계에서 발견된 오류나 경고가 없습니다.'}</p>`}
 function renderPreflightStages(report){const labels={passed:'완료',review:'확인 필요',blocked:'수정 필요',pending:'미진행'},gates=report.gates||[];el('templatePreflightStages').innerHTML=gates.map((stage,index)=>{if(index===4){const state=outputVariantState();stage={...stage,status:state.status,errors:state.status==='blocked'?1:0,warnings:state.status==='review'?1:0};}const locked=stage.access==='locked',label=locked?`${stage.blockedBy}단계 완료 후 진행`:stage.disposition==='not_applicable'?'검사 제외 · 완료':index===4&&outputSelection==='enlarged'&&outputVariant?.status==='queued'?'Worker 실행 대기':index===4&&outputSelection==='enlarged'&&outputVariant?.status==='processing'?'생성·검사 중':labels[stage.status];return `<button type="button" data-preflight-gate="${index}" class="${stage.status} ${locked?'locked':''} ${index===preflightActiveGate?'active':''}" aria-current="${index===preflightActiveGate?'step':'false'}" aria-disabled="${locked?'true':'false'}" ${locked?'disabled':''}><span>${index+1}단계</span><strong>${escape(index===4?'출력 규격·최종 확인':stage.name)}</strong><small>${label}${stage.errors||stage.warnings?` · 오류 ${stage.errors} / 경고 ${stage.warnings}`:''}</small></button>`}).join('')}
 function downloadPreflightReport(){if(!preflightReport)return;const blob=new Blob([JSON.stringify(preflightReport,null,2)],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`template-preflight-${preflightReport.identity.templateId||'report'}-${Date.now()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),0)}
 function formatArtifactBytes(value){const bytes=Number(value)||0;if(!bytes)return '-';return bytes>=1024*1024?`${(bytes/1024/1024).toFixed(2)}MB`:`${Math.ceil(bytes/1024)}KB`}
 function formatArtifactTime(value){if(!value)return '-';const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleString('ko-KR',{hour12:false})}
 function formatElapsed(startedAt){const started=new Date(startedAt).getTime();if(!Number.isFinite(started))return '-';const seconds=Math.max(0,Math.round((Date.now()-started)/1000)),minutes=Math.floor(seconds/60);return minutes?`${minutes}분 ${seconds%60}초`:`${seconds}초`}
 function progressMarkup(artifact){const progress=artifact?.progress;if(!progress||!['queued','processing'].includes(artifact?.status))return '';const current=Number(progress.current)||0,total=Number(progress.total)||0,percent=total>0?Math.min(100,Math.round(current/total*100)):null,eta=current>0&&total>current?Math.max(0,Math.round((Date.now()-new Date(progress.startedAt).getTime())/current*(total-current)/1000)):null;return `<section class="template-preflight-worker-progress" aria-label="현재 작업"><span>현재 작업</span><strong>${escape(progress.label||progress.stage||'처리 중')}</strong><small>${total>0?`${current}/${total}${percent!==null?` · ${percent}%`:''}`:'단계 준비 중'} · 경과 ${formatElapsed(progress.startedAt)}${progress.updatedAt?` · 마지막 단계 갱신 ${formatArtifactTime(progress.updatedAt)}`:''}${eta!==null?` · 이 단계 예상 잔여 ${Math.floor(eta/60)}분 ${eta%60}초`:''}</small>${progress.fileName?`<small>${escape(progress.fileName)}${Number(progress.fileSizeBytes)>0?` · ${formatArtifactBytes(progress.fileSizeBytes)}`:''}</small>`:''}</section>`}
 function artifactValue(artifact,...keys){for(const key of keys){const value=key.split('.').reduce((current,part)=>current?.[part],artifact);if(value!==undefined&&value!==null&&value!=='')return value}return null}
  function artifactCheck(artifact,key){const checks=artifact?.checks||artifact?.preflight?.checks||artifact?.details||{},aliases={pdfx4:['pdfx4','pdfX4','pdfStandard'],outputIntent:['outputIntent','icc','colorProfile'],cmyk:['cmyk','colorMode'],k100:['k100','black'],trimBox:['trimBox','trimbox'],bleedBox:['bleedBox','bleedbox'],fontOutline:['fontOutline','fontOutlined','fontsOutlined','outline']}[key]||[key];let value=null;for(const name of aliases){value=checks[name]??artifact?.[name];if(value!==undefined&&value!==null)break}if(value&&typeof value==='object'){const status=String(value.status||'').toLowerCase();return {status:status||((value.passed===true||value.valid===true)?'passed':(value.passed===false||value.valid===false)?'failed':'not_run'),message:value.message||value.reason||'',evidence:value.evidence||value.metrics||null,reviewedAt:value.reviewedAt||null,reviewType:value.reviewType||null,approvalLevel:value.approvalLevel||null}}if(value===undefined||value===null)return {status:'not_run',message:'검사 기록 없음',evidence:null,reviewedAt:null,reviewType:null,approvalLevel:null};const passed=value===true||value==='passed'||value==='valid'||value==='PDF/X-4'||value==='CMYK'||value==='K100'||value==='outline';return {status:passed?'passed':'failed',message:'',evidence:null,reviewedAt:null,reviewType:null,approvalLevel:null}}
 function artifactFilename(identity,artifact,displayName){
  const safePart=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40).replace(/-+$/,'');
  const name=String(displayName||identity?.name||identity?.displayName||identity?.templateName||'').normalize('NFKC');
  const sample=name.match(/(?:샘플|\bsample)[\s._·-]*([A-Za-z](?:[0-9]+)?|[0-9]+)(?![A-Za-z0-9])/i);
  const templateId=String(identity?.templateId||'');
  const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const template=sample?'Sample-'+sample[1].toUpperCase():safePart(name)||(!uuid.test(templateId)&&safePart(templateId))||'calendar';
  const completed=new Date(artifact?.completedAt||artifact?.finishedAt||artifact?.createdAt||Date.now());
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(Number.isNaN(completed.getTime())?new Date():completed);
  const date=parts.filter(part=>['year','month','day'].includes(part.type));
  const dateStamp=['year','month','day'].map(type=>date.find(part=>part.type===type).value).join('');
  return [template,artifact?.outputProfile?'297mm':'','CMYK','draft',dateStamp].filter(Boolean).join('-')+'.pdf';
 }
 function artifactDownloadUrl(value){const direct=artifactValue(value,'downloadUrl','signedUrl','url','artifact.downloadUrl','artifact.signedUrl'),filePath=artifactValue(value,'filePath','artifact.filePath');return direct||(/^https?:\/\//.test(String(filePath||''))?filePath:null)}
 function workerRenderOrigin(artifact){
  return artifact?.status==='error'||artifact?.outputProfile
   ? String(artifact.editorPrintOrigin||location.origin).replace(/\/$/,'')
   : location.origin;
 }
 function workerPowerShellCommand(artifact){
  const quote=value=>"'"+String(value).replace(/'/g,"''")+"'";
  const jobId=artifact?.id||artifact?.jobId||'';
  const mode=artifact?.status==='error'?'--resume-job':'--job';
  const reuse=mode==='--job'&&!artifact?.outputProfile?' --reuse-template':'';
  return `$env:TEMPLATE_EDITOR_PRINT_ORIGIN=${quote(workerRenderOrigin(artifact))}\r\nnpm.cmd run pdf:worker -- ${mode} ${quote(jobId)} --once${reuse}`;
 }
 function workerCommandMarkup(artifact){
  const active=['queued','processing'].includes(artifact?.status);
  const resumable=artifact?.status==='error'&&artifact?.superseded!==true&&artifact?.cancelled!==true;
  if(!active&&!resumable)return '';
  const title=resumable?'실패 단계부터 재개':'이 잡만 실행';
  const note=resumable?'로컬 산출물의 마지막 체크포인트에서 이어서 처리합니다. 체크포인트가 없으면 새 검사를 요청하세요.':'사용자 서비스 폴더의 PowerShell에서 실행하세요.';
  return `<section class="template-preflight-worker-command"><div class="template-preflight-worker-command-heading"><h4>${title}</h4><button id="copyTemplateWorkerCommandBtn" type="button">PowerShell 명령어 복사</button></div><pre><code>${escape(workerPowerShellCommand(artifact))}</code></pre><p>${note}</p></section>`;
 }
 async function copyPreflightCommand(command,message){
  try{await navigator.clipboard.writeText(command)}catch{
   const area=document.createElement('textarea');
   area.value=command;area.style.position='fixed';area.style.opacity='0';
   document.body.appendChild(area);
   try{
    area.select();
    if(!document.execCommand('copy')){showEditorToast('명령어 복사에 실패했습니다.');return}
   }finally{area.remove()}
  }
  showEditorToast(message);
 }
 function copyWorkerPowerShellCommand(artifact){
  return copyPreflightCommand(workerPowerShellCommand(artifact),'PowerShell 명령어를 복사했습니다.');
 }

 function renderPreflightArtifact(identity,artifact){
  const host=el('templatePreflightArtifact'),button=el('downloadTemplatePrintPdfBtn');preflightArtifact=artifact||null;updateWebPrintButton();if(button)button.disabled=!artifact||artifact.status!=='done';if(!host)return;
  if(!artifact){host.innerHTML='<h3>최종 PDF 자동검사</h3><p>아직 생성된 CMYK PDF가 없습니다. 선행 단계 통과 후 최종 PDF 생성·검사를 실행하세요.</p>';return}
  const groups=[
   {scope:'core',label:'핵심 자동검사',checks:[['PDF 태그 구조','tagStructure'],['PDF 레이어 참조 구조','optionalContent'],['재단 표시·인쇄 용지','printMarks'],['PDF/X-4','pdfx4'],['ICC·OutputIntent','outputIntent'],['CMYK','cmyk'],['K100','k100'],['TrimBox','trimBox'],['BleedBox','bleedBox'],['서체 아웃라인','fontOutline'],['벡터·래스터 구조','vectorContentPreserved']]},
   {scope:'follow-up',label:'완료 근거',checks:[['재단영역 내용 동등성','trimContentParity']]}
  ];
  let hasPdfBackgrounds=false;try{hasPdfBackgrounds=Boolean(preflightProject&&window.ACDLPdfBackgroundPrint?.projectPlans(preflightProject).some(page=>page.layers.length));}catch{hasPdfBackgrounds=true;}
  if(hasPdfBackgrounds||artifactCheck(artifact,'pdfBackgroundEmbedding').status!=='not_run')groups[0].checks.push(['원본 PDF 배경 합성','pdfBackgroundEmbedding'],['원본 배경 보존','pdfBackgroundPreservation']);
  const results=groups.flatMap(group=>group.checks.map(([label,key])=>({label,key,scope:group.scope,result:artifactCheck(artifact,key)})));
  const core=results.filter(item=>item.scope==='core'),coreFailed=core.filter(item=>item.result.status==='failed'),coreNotRun=core.filter(item=>!['passed','failed'].includes(item.result.status)),followUpOpen=results.filter(item=>item.scope==='follow-up'&&item.result.status!=='passed');
   const summary=artifact.status==='queued'?'운영 PDF 워커 처리 대기':artifact.status==='processing'?'최종 PDF 생성·검사 중':artifact.status==='error'?'PDF 작업 실패 · 체크포인트 재개 가능':coreFailed.length?'핵심 자동검사 실패':coreNotRun.length?'핵심 자동검사 확인 필요':followUpOpen.length?'핵심 자동검사 완료 · 재단 비교 필요':'핵심 자동검사 완료';
   const card=item=>{const {label,key,scope,result}=item,state=result.status==='passed'?'passed':scope==='core'&&result.status==='failed'?'blocked':'pending',manual=result?.evidence&&artifactValue(result,'evidence.sourceArtifact','evidence.targetArtifact'),conditional=result.approvalLevel==='conditional',title=scope==='runtime'?'사용자 서비스에서 검사':result.status==='passed'?(scope==='core'?'통과':conditional?'조건부 완료':manual?'통과 · 수동 비교':'완료'):scope==='follow-up'?'후속 확인':result.status==='failed'?'실패':'검사 전';return `<div class="${state}"><span>${label}</span><strong>${title}</strong>${result.message?`<small>${escape(result.message)}</small>`:''}${manual?`<small>${escape(artifactValue(result,'evidence.sourceArtifact'))} ↔ ${escape(artifactValue(result,'evidence.targetArtifact'))} · ${escape(formatArtifactTime(artifactValue(result,'reviewedAt')))}</small>`:''}${conditional&&Array.isArray(result.evidence?.findings)?result.evidence.findings.map(finding=>`<small>· ${escape(finding)}</small>`).join(''):''}</div>`};
   const trimReview=artifactCheck(artifact,'trimContentParity'),canRecordTrim=artifact.status==='done'&&trimReview.status!=='passed';
   host.innerHTML=`<h3>핵심 자동검사</h3><div class="template-preflight-artifact-summary"><strong>${summary}</strong><div><span>${escape(artifactFilename(identity,artifact,preflightRecord?.name))}</span><small>잡 ${escape(artifact.id||artifact.jobId||'-')} · ${formatArtifactTime(artifactValue(artifact,'completedAt','finishedAt','updatedAt','createdAt'))}</small></div></div><p class="template-preflight-artifact-wait">핵심 자동검사 ${core.length}개와 재단영역 비교가 3단계 완료 판정을 결정합니다. AI 생성 이미지와 사용자 서비스 이미지는 별도 단계와 범위에서 검사합니다.</p>${['queued','processing'].includes(artifact.status)?'<p class="template-preflight-artifact-wait">워커 처리가 완료되면 아래 자동검사 결과가 자동으로 갱신됩니다.</p>':''}${workerCommandMarkup(artifact)}${progressMarkup(artifact)}${groups.map(group=>`<h4>${group.label}</h4><div class="template-preflight-artifact-grid">${results.filter(item=>item.scope===group.scope).map(card).join('')}</div>`).join('')}${canRecordTrim?'<div class="template-preflight-actions"><button id="recordTrimContentParityBtn" type="button">재단영역 수동 비교 결과 기록</button></div>':''}<div class="template-preflight-artifact-grid"><div class="${Number(artifactValue(artifact,'pageCount','pages'))>0?'passed':'pending'}"><span>페이지 수</span><strong>${escape(artifactValue(artifact,'pageCount','pages')||'-')}면</strong></div><div class="${Number(artifactValue(artifact,'fileSize','fileSizeBytes','byteLength','size'))>0?'passed':'pending'}"><span>파일 크기</span><strong>${formatArtifactBytes(artifactValue(artifact,'fileSize','fileSizeBytes','byteLength','size'))}</strong></div></div>`;
   el('copyTemplateWorkerCommandBtn')?.addEventListener('click',()=>copyWorkerPowerShellCommand(artifact));el('recordTrimContentParityBtn')?.addEventListener('click',recordTrimContentParityReview);
  }
 function aiInspectionAssets(project){return window.ACDLTemplateImageInspection.inventory(project).items}
 let templateImageProbeBusy=false,templateImageProbeFeedback='';
 async function inspectTemplateImageOriginals(){
  if(templateImageProbeBusy||!preflightProject)return;
  templateImageProbeBusy=true;templateImageProbeFeedback='이미지 원본·배치 해상도를 검사하고 있습니다…';
  renderAiImageInspection(preflightReport);
  try{
   await window.ACDLTemplateImageInspection.probe(preflightProject);
   templateImageProbeFeedback='원본·배치 해상도 검사를 완료했습니다. 아래 자동검사 결과와 사용 위치별 DPI를 확인해주세요.';
  }catch(error){templateImageProbeFeedback=`검사 실행 실패: ${error?.message||'이미지 검사를 완료하지 못했습니다.'}`;showEditorToast(templateImageProbeFeedback)}
  finally{templateImageProbeBusy=false;renderCurrentPreflight(templateImageProbeFeedback)}
 }
 let templateImageReviewBusy=false,templateImageReviewFeedback='';
 async function recordAiImageCriterion(key,status){
  const artifact=preflightArtifact,inspection=preflightReport?.aiImageInspection||{},manualKeys=new Set(['placementIntegrity','visualArtifacts','contentLegibility','generationStandard']);
  if(!artifact?.id||artifact.status!=='done'){showEditorToast('완료된 최종 PDF 검사 결과가 있어야 이미지 검사 결과를 저장할 수 있습니다.');return}
  if(!manualKeys.has(key)||!['passed','failed'].includes(status))return;
  if(templateImageReviewBusy)return;
  const criteria=inspection.criteria||[];
  if(!criteria.some(c=>c.key===key)||!inspection.inventorySignature){showEditorToast('검사 대상과 기준을 먼저 불러와주세요.');return}
  templateImageReviewBusy=true;templateImageReviewFeedback='검사 결과를 저장하고 있습니다…';
  renderAiImageInspection(preflightReport);
  const next=criteria.map(c=>c.key===key?{...c,status,message:`${c.label} ${status==='passed'?'통과':'실패'}`,evidence:{reviewType:'manual-visual-inspection'}}:c);
  try{
   const updated=await window.ACDLTemplatePublishing.recordTemplateImagePrintQualityReview(artifact.id,{criteriaVersion:inspection.criteriaVersion,inventorySignature:inspection.inventorySignature,aiImageCount:inspection.aiImageCount,imageCount:inspection.imageCount,imageIds:inspection.images.map(i=>i.id),criteria:next.map(c=>({key:c.key,status:c.status==='not_run'?'review':c.status,message:c.message,evidence:c.evidence||{}}))});
   if(preflightArtifact?.id!==artifact.id)return;
   preflightArtifact=normalizedArtifact(updated);
   templateImageReviewFeedback=`${criteria.find(c=>c.key===key).label}: ${status==='passed'?'통과':'실패'} 기록을 저장했습니다.`;
   renderCurrentPreflight(templateImageReviewFeedback);
   try{await loadPreflightHistory();renderCurrentPreflight(templateImageReviewFeedback)}catch(error){templateImageReviewFeedback+=' 저장은 완료됐지만 검사 이력을 다시 읽지 못했습니다.';renderCurrentPreflight(templateImageReviewFeedback)}
  }catch(error){templateImageReviewFeedback=`저장 실패: ${error.message||'이미지 검사 결과를 저장하지 못했습니다.'}`;renderCurrentPreflight(templateImageReviewFeedback);showEditorToast(templateImageReviewFeedback)}
  finally{templateImageReviewBusy=false;if(preflightActiveGate===3)renderAiImageInspection(preflightReport)}
 }
 function renderAiImageInspection(report){
  const host=el('templatePreflightArtifact'),inspection=report?.aiImageInspection||{},criteria=inspection.criteria||[],assets=inspection.placements?.length?inspection.placements:inspection.images||[],manualKeys=new Set(['placementIntegrity','visualArtifacts','contentLegibility','generationStandard']);if(!host)return;
  const card=c=>`<div class="${c.status==='passed'?'passed':c.status==='failed'?'blocked':'pending'}"><span>${manualKeys.has(c.key)?'육안·근거 확인':'자동검사'}</span><strong>${escape(c.label)}</strong><small>${escape(c.message)}</small><small>${escape(c.status==='passed'?'통과':c.status==='failed'?'실패':'확인 필요')}</small>${manualKeys.has(c.key)?`<div class="ai-image-inspection-actions"><button id="recordAiImage-${c.key}-passed" type="button" ${templateImageReviewBusy?'disabled':''}>통과 기록</button><button id="recordAiImage-${c.key}-failed" type="button" ${templateImageReviewBusy?'disabled':''}>실패 기록</button></div>`:''}</div>`;
  host.innerHTML=`<h3>템플릿 이미지 인쇄 품질 검사</h3><p id="templateImageReviewFeedback" role="status" aria-live="polite">${escape(templateImageReviewFeedback||'육안 결과는 자동검사 진행 전에도 기록할 수 있습니다. 필수 검사 전체 통과 후 4단계가 완료됩니다.')}</p><p>${inspection.imageCount||0}개 사용 위치 · AI ${inspection.aiImageCount||0}개 · ${templateImageProbeBusy?'원본·배치 해상도 검사 중':inspection.status==='passed'?'검사 완료':inspection.placements?.length?'자동검사 완료 · '+(criteria.some(c=>c.status==='failed')?'수정·육안 확인 필요':'육안·근거 확인 필요'):'원본·배치 해상도 검사 전'}</p><p>배경·사진·일러스트·공통 그래픽을 모두 검사합니다. 확대 선명도와 잘림은 원본·페이지에서, CMYK 색상·계조는 최종 PDF에서 확인해주세요. 사용자 교체 이미지는 사용자 서비스에서 다시 검사합니다. 별도 ‘AI 생성 이미지 검토용 PDF’는 선택적인 보조 자료이며 완료 조건이 아닙니다.</p>${inspection.required?`<div class="template-preflight-actions"><button id="inspectTemplateImageOriginalsBtn" class="primary" type="button" ${templateImageProbeBusy?'disabled':''} aria-busy="${templateImageProbeBusy}">${templateImageProbeBusy?'검사 중…':inspection.placements?.length?'재검사':'원본·배치 해상도 검사'}</button></div><p role="status" aria-live="polite">${escape(templateImageProbeFeedback)}</p>`:'<p>검사 대상 이미지가 없습니다. 1~3단계 검사는 계속 필요합니다.</p>'}<div class="template-preflight-artifact-grid ai-image-criteria-grid">${criteria.map(card).join('')}</div><h4>사용 위치별 이미지 원본</h4><div class="ai-image-inspection-gallery">${assets.map((a,i)=>`<button type="button" class="ai-image-inspection-thumb" data-ai-inspection-image="${i}">${a.src?`<img src="${escape(a.src)}" alt="${escape(a.id)}">`:''}<span>${escape(a.id)} · ${a.ai?'AI':escape(a.origin)} · ${Number(a.widthMm).toFixed(1)}×${Number(a.heightMm).toFixed(1)}mm${a.pdfSource?' · 인쇄 원본 PDF':a.dpi?' · '+Math.floor(a.dpi)+' DPI':''}</span><small>${escape(a.message||'')}${a.pdfSource&&a.previewMessage?'<br>'+escape(a.previewMessage):''}</small></button>`).join('')}</div>`;
  el('inspectTemplateImageOriginalsBtn')?.addEventListener('click',inspectTemplateImageOriginals);
  criteria.filter(c=>manualKeys.has(c.key)).forEach(c=>['passed','failed'].forEach(status=>el(`recordAiImage-${c.key}-${status}`)?.addEventListener('click',()=>recordAiImageCriterion(c.key,status))));
  host.querySelectorAll('[data-ai-inspection-image]').forEach(b=>b.addEventListener('click',()=>{const a=assets[Number(b.dataset.aiInspectionImage)];if(a?.originalSrc||a?.src)window.open(a.originalSrc||a.src,'_blank','noopener,noreferrer')}));
 }
 function renderPreflightHistory(history,identity,artifact){
  const host=el('templatePreflightHistory');if(!host)return;const items=Array.isArray(history)?history:Array.isArray(history?.jobs)?history.jobs:Array.isArray(history?.history)?history.history:artifact?[artifact]:[],currentId=String(artifact?.id||artifact?.jobId||'');
  const actions=item=>item.status==='queued'?`<button type="button" data-preflight-cancel="${escape(item.id)}">대기 취소</button>`:['done','error'].includes(item.status)?`<button type="button" data-preflight-delete="${escape(item.id)}">기록 삭제</button>`:'';
  host.innerHTML=`<h3>최근 산출물과 검사 이력</h3>${items.length?`<div class="template-preflight-history-list">${items.slice(0,8).map(item=>{const current=String(item.id||item.jobId||'')===currentId;return `<article><strong>${escape(artifactFilename(identity,item,preflightRecord?.name))}${current?' · 현재':''}</strong><span>${escape(item?.report?.superseded?'완료본 재사용으로 종료':item.status||'-')}</span><span>${formatArtifactBytes(artifactValue(item,'fileSize','fileSizeBytes','byteLength','size'))}</span><small>${formatArtifactTime(artifactValue(item,'completedAt','finishedAt','updatedAt','createdAt'))}</small>${actions(item)}</article>`}).join('')}</div>`:'<p>저장된 검사 이력이 없습니다.</p>'}`;
  host.querySelectorAll('[data-preflight-cancel]').forEach(button=>button.addEventListener('click',()=>cancelQueuedPreflight(button.dataset.preflightCancel)));
  host.querySelectorAll('[data-preflight-delete]').forEach(button=>button.addEventListener('click',()=>deleteFinishedPreflight(button.dataset.preflightDelete)));
 }
 async function cancelQueuedPreflight(id){
  if(!id||!window.confirm('이 대기 작업을 취소할까요? 아직 워커가 시작하지 않은 잡만 취소됩니다.'))return;
  try{await window.ACDLTemplatePublishing.cancelPrintPreflight(id);await loadPreflightHistory();preflightActiveGate=suggestedPreflightGate(composePreflightReport());renderCurrentPreflight('선택한 대기 작업을 취소했습니다.')}catch(error){showEditorToast(error?.message||'대기 작업을 취소하지 못했습니다.')}
 }
 async function deleteFinishedPreflight(id){
  if(!id||!window.confirm('이 검사 기록과 저장된 CMYK PDF를 삭제할까요? 삭제 후에는 복구할 수 없습니다.'))return;
  try{await window.ACDLTemplatePublishing.deletePrintPreflight(id);if(preflightRequestedJob?.id===id)preflightRequestedJob=null;await loadPreflightHistory();preflightActiveGate=suggestedPreflightGate(composePreflightReport());renderCurrentPreflight('선택한 종료 작업과 PDF를 삭제했습니다.')}catch(error){showEditorToast(error?.message||'검사 기록을 삭제하지 못했습니다.')}
 }
 function selectedPrintArtifact(){return preflightActiveGate===4&&outputSelection==='enlarged'?outputVariant:preflightArtifact}
 async function fetchPrintPdf(artifact){
  let url=artifactDownloadUrl(artifact);
  if(!url){
   const result=await window.ACDLTemplatePublishing.printPreflightDownload(artifact.id||artifact.jobId);
   url=artifactDownloadUrl(result);
   if(!url)throw new Error('PDF 다운로드 주소를 받지 못했습니다.');
  }
  const response=await fetch(url);
  if(!response.ok)throw new Error(`PDF 다운로드에 실패했습니다. (${response.status})`);
  return response;
 }
 function savePrintBlob(blob,name){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 }
 async function downloadPrintPdf(){
  const artifact=selectedPrintArtifact();
  if(artifact?.status!=='done')return;
  const name=artifactFilename(preflightReport?.identity,artifact,preflightRecord?.name);
  const button=el('downloadTemplatePrintPdfBtn'),oldText=button?.textContent;
  if(button){button.disabled=true;button.textContent='PDF 준비 중'}
  try{savePrintBlob(await (await fetchPrintPdf(artifact)).blob(),name)}
  catch(error){showEditorToast(error?.message||'PDF를 다운로드하지 못했습니다.')}
  finally{if(button){button.disabled=selectedPrintArtifact()?.status!=='done';button.textContent=oldText}}
 }
 let webPrintBusy=false;
 function updateWebPrintButton(){
  const button=el('downloadTemplateWebPdfBtn');
  if(button)button.disabled=webPrintBusy||selectedPrintArtifact()?.status!=='done';
 }
 async function downloadWebPrintPdf(){
  const artifact=selectedPrintArtifact();
  if(webPrintBusy||artifact?.status!=='done')return;
  const name=artifactFilename(preflightReport?.identity,artifact,preflightRecord?.name).replace('-CMYK-draft-','-Web-');
  const desk=preflightProject?.productType?.category==='desk';
  const button=el('downloadTemplateWebPdfBtn');
  webPrintBusy=true;
  updateWebPrintButton();
  button.textContent='인쇄본 받는 중…';
  try{
   const {createWebPrintPdf}=await import(new URL('./web-print-pdf.js?v=20261204.vector-220',document.baseURI));
   const response=await fetchPrintPdf(artifact);
   const bytes=await createWebPrintPdf(new Uint8Array(await response.arrayBuffer()),{
    desk,onProgress:(n,total)=>{button.textContent=`웹용 PDF 준비 중 · ${n}/${total}`}
   });
   savePrintBlob(new Blob([bytes],{type:'application/pdf'}),name);
   showEditorToast('웹용 PDF를 저장했습니다.');
  }catch(error){showEditorToast(error?.message||'웹용 PDF를 저장하지 못했습니다.')}
  finally{
   webPrintBusy=false;
   button.textContent='웹용 PDF 저장';
   updateWebPrintButton();
  }
 }
  async function recordTrimContentParityReview(){
   const artifact=preflightArtifact,button=el('recordTrimContentParityBtn');if(!artifact||artifact.status!=='done'||!artifact.id)return;
   const pageCount=Number(artifactValue(artifact,'pageCount','pages'));if(!(pageCount>0)){showEditorToast('비교 페이지 수를 확인할 수 없습니다.');return}
   if(!window.confirm(`확인한 merged_rgb.pdf와 final_cmyk.pdf의 TrimBox 기준 ${pageCount}면 비교 결과를 이 Job에 기록할까요?`))return;
   setPreflightBusy('recordTrimContentParityBtn',true,'기록 중…');
   try{const updated=await window.ACDLTemplatePublishing.recordTrimContentParityReview(artifact.id,{pageCount,sourceArtifact:'merged_rgb.pdf',targetArtifact:'final_cmyk.pdf',structuralDifferences:0,colorDifferenceNote:'RGB→CMYK 변환에 따른 정상적인 색상 차이만 확인됨'});preflightArtifact=normalizedArtifact(updated);await loadPreflightHistory();renderCurrentPreflight(`재단영역 ${pageCount}면 수동 비교 결과를 기록했습니다.`)}catch(error){showEditorToast(error?.message||'수동 비교 결과를 기록하지 못했습니다.');if(button)setPreflightBusy('recordTrimContentParityBtn',false,'재단영역 수동 비교 결과 기록')}
  }
  async function recordTemplateImageReview(){
   const artifact=preflightArtifact,button=el('recordTemplateImageReviewBtn'),pageCount=Number(artifactValue(artifact,'pageCount','pages'));if(!artifact||artifact.status!=='done'||!artifact.id||!(pageCount>0))return;
   if(!window.confirm('템플릿 이미지 배치는 통과로, AI 생성 이미지의 인쇄 품질 개선은 미완료 잔여 과제로 기록할까요?'))return;
   setPreflightBusy('recordTemplateImageReviewBtn',true,'기록 중…');
   try{const updated=await window.ACDLTemplatePublishing.recordTemplateImageReview(artifact.id,{pageCount,imagePageCount:14,verdict:'conditional',findings:['템플릿 이미지의 배치 누락·깨짐·프레임 이탈은 확인되지 않음','AI 생성 이미지의 인쇄용 생성 해상도와 실배치 크기 기준 개선 필요','확대 선명도와 CMYK 변환 후 색상·계조 품질 재검증 필요','흐림·노이즈·인공 흔적·반복 이미지의 상업 인쇄 품질 개선 필요']});preflightArtifact=normalizedArtifact(updated);await loadPreflightHistory();renderCurrentPreflight('이미지 배치는 통과했으며 AI 생성 이미지 인쇄 품질은 잔여 과제로 기록했습니다.')}catch(error){showEditorToast(error?.message||'이미지 조건부 검토 결과를 기록하지 못했습니다.');if(button)setPreflightBusy('recordTemplateImageReviewBtn',false,'이미지 배치·AI 이미지 조건부 검토 기록')}
  }
 async function captureRenderParity(candidate){
  const api=window.ACDLRenderParityPreflight;if(!api||!window.ACDLPreviewState)return {generated:false,pages:0,screenObjects:0,rgbObjects:0,issues:[{severity:'error',code:'RENDER_PARITY_API_MISSING',message:'화면·RGB PDF 비교 모듈을 불러오지 못했습니다.',path:'render.parity'}]};
  const savedProject=project,saved=window.ACDLPreviewState.capture({pageId:selectedPageId,elementId:selectedElementId,scope:selectedElementScope,calendarEditing,preview,previewType}),results=[],livePage=el('page'),savedPageSize={width:livePage?.style.width||'',height:livePage?.style.height||''};
  const outputRoot=document.createElement('main');outputRoot.className='review-pdf-root';outputRoot.style.cssText='position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none';document.body.appendChild(outputRoot);
  try{
   project=candidate;selectedElementId=null;selectedElementScope=null;calendarEditing=false;preview=false;previewType=null;
   if(document.fonts?.ready)await document.fonts.ready;
   for(const [index,pageInfo] of window.ACDLPreviewState.pages(candidate).entries()){
    selectedPageId=pageInfo.id;renderPage();applyThemeTokens();
    const live=el('page');if(!live)throw new Error(`${pageInfo.id} 화면 렌더링 결과가 없습니다.`);
    if(!(live.offsetWidth>0&&live.offsetHeight>0)){const physical=candidate?.productType?.pageSize||{},width=pageInfo.role==='poster-annual'?720:960,height=pageInfo.role==='poster-annual'?1018:Math.round(width*(Number(physical.height)||180)/(Number(physical.width)||260));live.style.width=`${width}px`;live.style.height=`${height}px`}
    for(const image of live.querySelectorAll('img'))image.loading='eager';
    const imageReady=Promise.all([...live.querySelectorAll('img')].map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true})})));
    await Promise.race([imageReady,new Promise(resolve=>setTimeout(resolve,8000))]);
    const clone=window.ACDLPreviewState.clonePage(live,pageInfo);clone.classList.add('review-pdf-page');outputRoot.appendChild(clone);
    results.push(api.auditPage(live,clone,pageInfo,index));clone.remove();
   }
   return api.aggregate(results);
  }catch(error){console.error('render parity preflight failed',error);return {generated:false,pages:results.length,screenObjects:0,rgbObjects:0,issues:[{severity:'error',code:'RENDER_PARITY_FAILED',message:error?.message||'화면·RGB PDF 비교에 실패했습니다.',path:'render.parity'}]};
  }finally{
   outputRoot.remove();if(livePage){livePage.style.width=savedPageSize.width;livePage.style.height=savedPageSize.height}project=savedProject;const restored=window.ACDLPreviewState.restore(savedProject,saved);selectedPageId=restored.pageId;selectedElementId=restored.elementId;selectedElementScope=restored.scope;calendarEditing=restored.calendarEditing;preview=restored.preview;previewType=restored.previewType;if(project)try{render()}catch(error){console.error('preflight editor restore failed',error)}
  }
 }
 function outputVariantSourceProblem(){
  if(!preflightArtifact?.id)return '기본형 CMYK PDF 작업이 없습니다. 먼저 3단계에서 기본형 PDF를 생성·검사해 주세요.';
  if(preflightArtifact.status!=='done')return `기본형 PDF가 완료되지 않았습니다. 현재 상태: ${preflightArtifact.status||'확인 필요'}. 3단계 결과를 확인해 주세요.`;
  if(preflightArtifact.verified!==true){const checks=preflightArtifact.checks||{},pending=Object.entries(checks).filter(([,value])=>value&&typeof value==='object'&&value.status!=='passed'&&value.passed!==true).map(([key,value])=>value.message||key);return `기본형 PDF 작업은 완료됐지만 서버의 최종 검증 승인(verified)이 없어 확대 작업을 등록할 수 없습니다.${pending.length?' 확인 항목: '+pending.join(' / '):' 3단계 검사 결과와 Worker 보고서를 확인해 주세요.'} 원본 검사 상태를 다시 확인할 수 있습니다.`;}
  return '';
 }
 function outputVariantState(){
  if(outputSelection!=='enlarged')return preflightArtifact?.status==='done'?{status:'passed',message:'기본형 CMYK PDF가 준비되었습니다. 아래 다운로드 버튼으로 받을 수 있습니다.'}:{status:'pending',message:'기본형 CMYK PDF 생성·검사가 필요합니다.'};
  if(outputRequestError)return {status:'blocked',message:outputRequestError};
  if(outputRequestBusy)return {status:'pending',message:'확대 PDF 작업을 요청하고 있습니다.'};
  const variant=outputVariant;
  if(variant?.status==='error')return {status:'blocked',message:`확대 PDF 생성 실패: ${variant.error||'Worker 검사 결과를 확인해 주세요.'}`};
  if(variant?.status==='queued')return {status:'pending',message:'확대 작업이 등록됐습니다. 아래 새 작업 ID의 PowerShell 명령을 실행해 주세요. --once로 종료된 Worker는 다시 실행해야 합니다.'};
  if(variant?.status==='processing')return {status:'pending',message:'Worker에서 확대 PDF를 생성·검사하고 있습니다.'};
  if(variant?.status==='done'){const failed=Object.values(variant.checks||{}).some(check=>check?.status==='failed'||check?.passed===false);return variant.verified===true&&!failed?{status:'passed',message:'확대 PDF 생성·검사가 완료되었습니다. 아래 다운로드 버튼으로 받을 수 있습니다.'}:{status:'review',message:'확대 PDF는 생성됐지만 검사 항목에 확인이 필요합니다. 아래 결과를 확인해 주세요.'};}
  const problem=outputVariantSourceProblem();return {status:problem?'blocked':'pending',message:problem||'확대 PDF가 아직 생성되지 않았습니다. 생성·검사를 누르면 새 작업과 Worker 실행 명령이 표시됩니다.'};
 }
 function outputVariantErrorMessage(error){
  const code=String(error?.code||''),detail=String(error?.message||'확대 PDF 요청에 실패했습니다.'),status=error?.status;
  const known={verified_source_pdf_required:'기본형 PDF의 서버 검증 승인이 없어 확대 작업을 등록하지 못했습니다. 원본 검사 상태와 3단계 결과를 확인해 주세요.',master_admin_required:'Master Admin 로그인 권한을 확인해 주세요.',INVALID_REVIEW_MODE:'연결된 인쇄 API가 확대 PDF 요청을 지원하지 않습니다. 인쇄 API 배포 버전을 확인해야 합니다.'};
  return `${known[code]||detail}${status?' (HTTP '+status+')':''}${code?' ['+code+']':''} 요청이 성공하지 않아 새 Worker 명령을 표시할 수 없습니다.`;
 }
 async function requestOutputVariant(){
  if(outputRequestBusy)return;
  outputRequestError='';outputPollError='';const problem=outputVariantSourceProblem();if(problem){outputRequestError=problem;renderOutputVariant();return;}
  outputRequestBusy=true;const id=preflightArtifact.id,previousVariant=outputVariant,force=previousVariant?.status==='done';renderOutputVariant();
  try{const minimumDpi=Number(preflightProject?.template?.resources?.exportSettings?.imageQualityPolicy?.orderMinimumDpi||200),result=await window.ACDLTemplatePublishing.ensurePrintOutputVariant(id,minimumDpi,{force});if(preflightArtifact?.id!==id)return;const variant=normalizedArtifact(result);if(!variant?.id||variant.id===id||variant.sourceJobId!==id||variant.outputProfile!=='desk-297-uniform.v1'||!['queued','processing','done','error'].includes(variant.status))throw new Error('확대 작업 응답에 유효한 새 작업 ID 또는 원본 연결 정보가 없습니다. 연결된 인쇄 API 버전을 확인해 주세요.');if(force&&variant.id===previousVariant.id&&variant.status==='done')throw new Error('인쇄 API가 기존 완료 결과를 반환했습니다. 재생성을 지원하는 API 연결을 확인해 주세요.');outputVariant=variant;syncOutputPolling();}
  catch(error){if(preflightArtifact?.id===id)outputRequestError=outputVariantErrorMessage(error);}
  finally{outputRequestBusy=false;renderOutputVariant();}
 }
 function renderOutputVariant(){
  updateWebPrintButton();
  let host=el('templateOutputVariant');if(!host){host=document.createElement('section');host.id='templateOutputVariant';host.className='template-preflight-inventory';el('templatePreflightArtifact')?.before(host);}
  host.classList.toggle('hidden',preflightActiveGate!==4);if(preflightActiveGate!==4){const button=el('downloadTemplatePrintPdfBtn');if(button){button.textContent='CMYK PDF 다운로드';button.disabled=preflightArtifact?.status!=='done';}return;}
  const size=preflightProject?.productType?.pageSize||{},supported=preflightProject?.productType?.category==='desk'&&Math.abs(Number(size.width)-260)<.01&&Math.abs(Number(size.height)-180)<.01;
  const variant=outputVariant,ready=variant?.status==='done',active=['queued','processing'].includes(variant?.status),checks=variant?.checks||{},state=outputVariantState(),problem=outputVariantSourceProblem();
  host.innerHTML=`<h3>출력 규격·최종 확인</h3><p>편집 원본은 유지하고 선택한 규격의 CMYK PDF를 다운로드합니다.</p><label>출력 규격 <select id="templateOutputSize"><option value="standard" ${outputSelection==='standard'?'selected':''}>기본형 · ${escape(size.width)}×${escape(size.height)}mm</option>${supported?`<option value="enlarged" ${outputSelection==='enlarged'?'selected':''}>확대형 · 297×205.615mm</option>`:''}</select></label>${supported?'<p>확대형은 114.230769% 균등 확대합니다. 사방 3mm 도련과 재단선을 다시 생성하고 이미지 해상도를 재검사합니다.</p>':''}<p role="${state.status==='blocked'?'alert':'status'}">${escape(state.message)}</p>${outputSelection==='enlarged'?`<div class="template-preflight-actions"><button id="createTemplateOutputVariant" type="button" ${active||outputRequestBusy||problem?'disabled':''}>${outputRequestBusy?'요청 중…':active?'확대 PDF 처리 대기·진행 중':ready?'확대 PDF 다시 생성·검사':outputRequestError?'확대 PDF 요청 다시 시도':'확대 PDF 생성·검사'}</button>${problem?`<button id="refreshOutputVariantSource" type="button" ${outputRequestBusy?'disabled':''}>원본 검사 상태 다시 확인</button>`:''}</div>${preflightArtifact?.id?`<p>기본형 작업 ID: <code>${escape(preflightArtifact.id)}</code></p>`:''}${outputPollError?`<p role="alert">${escape(outputPollError)}</p>`:''}${variant?`<p>확대 작업 ID: <code>${escape(variant.id)}</code></p>${progressMarkup(variant)}${workerCommandMarkup(variant).replace('id="copyTemplateWorkerCommandBtn"','id="copyOutputVariantWorkerCommandBtn"')}${ready?`<div class="template-preflight-artifact-grid">${Object.entries(checks).map(([key,value])=>`<div class="${value.status==='passed'?'passed':'pending'}"><strong>${escape(value.message||key)}</strong></div>`).join('')}</div>`:''}`:''}`:''}`;
  const download=el('downloadTemplatePrintPdfBtn');if(download){download.disabled=outputSelection==='enlarged'?!ready:preflightArtifact?.status!=='done';download.textContent=outputSelection==='enlarged'?'확대형 CMYK PDF 다운로드':'CMYK PDF 다운로드';}
  el('copyOutputVariantWorkerCommandBtn')?.addEventListener('click',()=>copyWorkerPowerShellCommand(variant));
  el('templateOutputSize')?.addEventListener('change',event=>{outputSelection=event.target.value;renderOutputVariant()});
  el('createTemplateOutputVariant')?.addEventListener('click',requestOutputVariant);
  el('refreshOutputVariantSource')?.addEventListener('click',async()=>{if(outputRequestBusy||!preflightArtifact?.id)return;const id=preflightArtifact.id;outputRequestBusy=true;outputRequestError='';renderOutputVariant();try{const result=await window.ACDLTemplatePublishing.printPreflightStatus(id);if(preflightArtifact?.id===id)preflightArtifact=normalizedArtifact(result);}catch(error){if(preflightArtifact?.id===id)outputRequestError=outputVariantErrorMessage(error);}finally{outputRequestBusy=false;renderOutputVariant();}});
  const status=el('templatePreflightStatus');if(status){status.className=`template-preflight-status ${state.status}`;status.innerHTML=`<strong>출력 규격·최종 확인</strong><span>${escape(state.message)}</span>`;}
  const badge=el('templatePreflightCurrentBadge');if(badge){badge.className=state.status;badge.textContent={passed:'완료',review:'확인 필요',blocked:'확인 필요',pending:active?'대기·진행 중':'미진행'}[state.status];}
  if(preflightReport){renderPreflightStages(preflightReport);renderPreflightIssues();}
 }
 function syncOutputPolling(){
  clearTimeout(outputPollTimer);if(!['queued','processing'].includes(outputVariant?.status)||el('templatePreflightDialog')?.classList.contains('hidden'))return;
  const id=outputVariant.id;outputPollTimer=setTimeout(async()=>{try{const value=await window.ACDLTemplatePublishing.printPreflightStatus(id);if(outputVariant?.id!==id)return;outputVariant=normalizedArtifact(value);outputPollError='';renderOutputVariant();}catch(error){if(outputVariant?.id===id){outputPollError=`확대 작업 상태를 확인하지 못했습니다: ${error.message||'통신 오류'}. 기존 작업 ID로 자동 재확인합니다.`;renderOutputVariant();}}finally{syncOutputPolling()}},4000);
 }
 function historyItems(history){return Array.isArray(history)?history:Array.isArray(history?.jobs)?history.jobs:Array.isArray(history?.history)?history.history:[]}
 function normalizedArtifact(job){return job?.report?{...job.report,id:job.id||job.report.id,status:job.status,filePath:job.filePath,error:job.error,outputProfile:job.outputProfile||job.report.outputProfile,sourceJobId:job.sourceJobId||job.report.sourceJobId,editorPrintOrigin:job.editorPrintOrigin||job.report.editorPrintOrigin,downloadUrl:job.downloadUrl||job.report.downloadUrl}:job||null}
 function latestPreflightArtifact(history){const items=historyItems(history).map(normalizedArtifact).filter(item=>!item.outputProfile).sort((a,b)=>String(artifactValue(b,'completedAt','finishedAt','updatedAt','createdAt')||'').localeCompare(String(artifactValue(a,'completedAt','finishedAt','updatedAt','createdAt')||'')));return items.find(item=>item?.superseded!==true&&item?.cancelled!==true)||items[0]||null}
 function setPreflightButtonLabel(buttonId,text){const button=el(buttonId);if(!button)return;button.dataset.idleText=text;button.textContent=text}
 function setPreflightBusy(buttonId,busy,text){const button=el(buttonId);if(!button)return;if(!button.dataset.idleText)button.dataset.idleText=button.textContent;button.disabled=busy;button.classList.toggle('is-busy',busy);button.textContent=busy?(text||'처리 중…'):button.dataset.idleText}
 function composePreflightReport(){
  const printOutput=window.ACDLPrintOutputPreflight?.inspect?.(preflightProject,{artifact:preflightArtifact})||null;
  return window.ACDLTemplatePrintPreflight.analyze(preflightProject,{templateId:preflightIdentity?.templateId||preflightRecord?.stableKey||preflightRecord?.id,version:preflightIdentity?.version||preflightRecord?.packageVersion||preflightRecord?.version,runtimeDocument:preflightRuntimeDocument,renderParity:preflightRenderParity,printOutput});
 }
 function suggestedPreflightGate(report){const gates=report.gates||[];if(preflightArtifact&&['queued','processing'].includes(preflightArtifact.status))return 2;const blocked=gates.findIndex(item=>item.status==='blocked');if(blocked>=0)return blocked;const next=gates.findIndex(item=>item.status!=='passed');return next>=0?next:4}
 function renderCurrentPreflight(message){
  const report=composePreflightReport(),status=el('templatePreflightStatus'),download=el('downloadTemplatePreflightBtn');preflightReport=report;download&&(download.disabled=false);
  if(preflightActiveGate===null)preflightActiveGate=suggestedPreflightGate(report);preflightStatusMessage=message||preflightStatusMessage;
  const gate=report.gates?.[preflightActiveGate]||{name:'검사 준비',status:'pending'},badgeLabels={passed:'완료',review:'확인 필요',blocked:'수정 필요',pending:'미진행'},defaultMessages=['Package·페이지·Runtime 계약을 검사합니다.','전체 페이지의 Print Document와 화면·RGB 결과를 비교합니다.','최종 CMYK PDF의 핵심 자동검사와 재단영역 비교 결과를 확인합니다.','실제 사용한 모든 이미지의 원본·해상도·육안 품질을 검사합니다.','출력 규격을 선택하고 해당 PDF의 검사 결과를 확인합니다.'];el('templatePreflightCurrentStep').textContent=`${preflightActiveGate+1}단계`;el('templatePreflightCurrentTitle').textContent=preflightActiveGate===4?'출력 규격·최종 확인':gate.name;const badge=el('templatePreflightCurrentBadge');badge.className=gate.status;badge.textContent=preflightActiveGate===2&&preflightArtifact?.status==='queued'?'처리 대기':preflightActiveGate===2&&preflightArtifact?.status==='processing'?'처리 중':badgeLabels[gate.status];status.className=`template-preflight-status ${gate.status==='blocked'?'blocked':gate.status==='passed'?'passed':gate.status==='review'?'review':'working'}`;status.innerHTML=`<strong>${escape(preflightStatusMessage||defaultMessages[preflightActiveGate])}</strong><span>${escape(defaultMessages[preflightActiveGate])}</span>`;
  if(preflightActiveGate===4&&gate.status==='passed')status.innerHTML='<strong>에디터 내부 인쇄 품질 검사가 완료되었습니다.</strong><span>외부 Preflight와 대표 실물 출력은 대량 생산 전 후속 권장 절차이며 별도 저장 대상이 아닙니다.</span>';
  renderPreflightStages(report);el('templatePreflightMetrics').innerHTML=[['원본 페이지',report.summary.pages],['Runtime 페이지',report.runtime?.pages||0],['화면 확인',report.renderParity?.pages||'미실행'],['최종 PDF',preflightArtifact?.status||'미생성'],['오류',report.summary.errors],['경고',report.summary.warnings],['잔여 개선',report.summary.remainingImprovements||0],['후속 검사',report.summary.followUpChecks||0]].map(([name,value])=>`<div><strong>${escape(value)}</strong><span>${name}</span></div>`).join('');renderPreflightIssues();if(preflightActiveGate===3)renderAiImageInspection(report);else renderPreflightArtifact(preflightIdentity,preflightArtifact);renderPreflightHistory(preflightHistory,preflightIdentity,preflightArtifact);
  const pp=report.printOutput?.profile||{},mapping=pp.coordinateMapping||{},markGeometry=preflightArtifact?.checks?.printMarks?.evidence?.pages?.[0];el('templatePreflightInventory').innerHTML=`<h4>CMYK·PDF/X-4 준비 상태</h4><div><span>계약 <b>${report.printOutput?.contractReady?'준비 완료':'수정 필요'}</b></span><span>실제 PDF <b>${report.printOutput?.artifactVerified?'검증 완료':preflightArtifact?.status==='processing'?'생성 중':preflightArtifact?.status==='queued'?'대기열 등록':'미검증'}</b></span><span><b>${escape(pp.pdfStandard||'-')}</b></span><span><b>${escape(pp.colorProfile||'-')}</b></span><span>도련 포함 콘텐츠 <b>${pp.productionSize?.width||0}×${pp.productionSize?.height||0}mm</b></span>${markGeometry?`<span>최종·MediaBox <b>${(markGeometry.media.width*25.4/72).toFixed(1)}×${(markGeometry.media.height*25.4/72).toFixed(1)}mm · 재단 표시 포함</b></span>`:''}<span>완성·TrimBox <b>${pp.trimSize?.width||0}×${pp.trimSize?.height||0}mm</b></span><span>도련 <b>사방 ${pp.bleed?.top||0}mm</b></span><span>편집→도련영역 매핑 <b>${mapping.mode==='translate-no-scale'?`+${mapping.offsetX||0}mm 이동 · 확대 없음`:'확인 필요'}</b></span><span>검정 <b>${escape(pp.blackRule||'-')}</b></span><span>서체 <b>${escape(pp.fontHandling||'-')}</b></span></div><h4>화면·RGB PDF 결과</h4><div><span>화면 개체 <b>${report.renderParity?.screenObjects||'미실행'}</b></span><span>RGB PDF 개체 <b>${report.renderParity?.rgbObjects||'미실행'}</b></span></div><h4>Runtime 결과</h4><div><span><b>${escape(report.runtime?.version||'미생성')}</b></span><span>진단 <b>${report.runtime?.diagnostics||0}</b></span></div><h4>페이지 역할</h4><div>${preflightCount(report.inventory.pageRoles)}</div><h4>개체 종류</h4><div>${preflightCount(report.inventory.elementTypes)}</div><h4>스타일 속성</h4><div>${preflightCount(report.inventory.styleKeys)}</div>`;
  ['runTemplateQuickPreflightBtn','runTemplateRenderCheckBtn','runTemplateFinalPreflightBtn','rerunTemplatePreflightBtn'].forEach((id,index)=>el(id)?.classList.toggle('hidden',preflightActiveGate!==Math.min(index,2)));if(preflightActiveGate===2)el('rerunTemplatePreflightBtn')?.classList.remove('hidden');el('templatePreflightArtifact')?.classList.toggle('hidden',![2,3].includes(preflightActiveGate));setPreflightButtonLabel('runTemplateFinalPreflightBtn',preflightArtifact?.status==='done'?'검사 완료 · 다시 검사':['queued','processing'].includes(preflightArtifact?.status)?'중단하고 다시 검사':'최종 PDF 생성·검사');el('runTemplateFinalPreflightBtn').disabled=false;if(preflightRecord?.productionProject&&preflightProductionInspection){preflightReport={...report,productionInspection:preflightProductionInspection};if(preflightActiveGate===2)renderProductionPreflight(preflightProductionInspection);}preflightRecord.preflightReport=report;renderOutputVariant();
 }
 async function loadPreflightHistory(){
  if(!preflightIdentity?.templateId||!preflightIdentity?.version||!preflightIdentity?.sha256){preflightRequestedJob=null;preflightHistory=[];preflightArtifact=null;return}
  try{const identity=preflightIdentity,history=await window.ACDLTemplatePublishing.printPreflightHistory(identity);if(identity!==preflightIdentity)return preflightArtifact;
   const tracked=preflightRequestedJob;
   const artifact=tracked ? historyItems(history).map(normalizedArtifact).find(item=>item.id===tracked.id)
     || (preflightArtifact?.id===tracked.id?preflightArtifact:tracked) : latestPreflightArtifact(history);preflightHistory=history;preflightArtifact=artifact;outputVariant=historyItems(history).map(normalizedArtifact).find(item=>item.outputProfile==='desk-297-uniform.v1'&&item.sourceJobId===artifact?.id)||null;syncOutputPolling();return artifact}catch(error){console.info('print preflight history is not available yet',error);throw error}
 }
 function stopPreflightPolling(){if(preflightPollTimer){clearInterval(preflightPollTimer);preflightPollTimer=null}}
 function syncPreflightPolling(){
  stopPreflightPolling();
  if(!['queued','processing'].includes(preflightArtifact?.status))return;
  preflightPollTimer=setInterval(async()=>{
   if(el('templatePreflightDialog')?.classList.contains('hidden')){stopPreflightPolling();return}
   try{await loadPreflightHistory();preflightActiveGate=2;renderCurrentPreflight(preflightArtifact?.status==='done'?'Worker가 PDF 생성을 마쳤습니다. 아래 핵심 자동검사와 재단영역 비교 판정을 확인하세요.':'워커 진행 상태를 자동으로 갱신했습니다.');if(!['queued','processing'].includes(preflightArtifact?.status))stopPreflightPolling()}catch(error){console.info('print preflight polling failed',error);preflightActiveGate=2;renderCurrentPreflight(error?.status===401||error?.status===403||error?.code==='master_admin_required'?'관리자 인증이 만료되어 상태 갱신을 잠시 중단했습니다. 다시 로그인하면 동일 Job을 이어서 확인합니다.':'상태 갱신에 실패했습니다. 마지막으로 확인된 Job 상태를 유지합니다.')}
  },5000)
 }
 function printInspectionPackage(project){
  const publishing=project?.template?.publishing||{};
  if(preflightRecord?.productionProject)return publishing.lastPrintInspectionPackage||publishing.lastReviewPackage;
  const revision=Number(preflightRecord?.version||project?.template?.remoteVersionNumber||0);
  return [publishing.lastPrintInspectionPackage,publishing.lastReviewPackage].find(identity=>revision>0&&Number(identity?.sourceEditorRevision)===revision)||null
 }
 async function prepareDraftPrintInspectionPackage(onProgress){
  const publishing=window.ACDLTemplatePublishing,remote=window.ACDLTemplateRemotePersistence;
  if(preflightRecord?.productionProject){
   if(preflightIdentity?.sha256)return preflightIdentity;
   const candidate=structuredClone(preflightProject);
   const readiness=await window.ACDLProductionEditor.inspectNativeReadiness();if(readiness.status!=='ready'){const reasons=[...readiness.blockers.map(item=>item.message),...readiness.items.slice(0,8).map(item=>`${item.pageNumber||'?'}면 · ${item.role||item.type} (${item.objectId}): ${item.message}${item.effectiveDpi!=null?' · '+item.effectiveDpi+' DPI':''}`)];throw new Error(`교정 v${readiness.revisionNumber} 출력 준비: ${readiness.counts.blocked}개 해결 필요, ${readiness.counts.pending}개 보관 필요. ${reasons.join(' / ')}${readiness.items.length>8?' / 전체 항목은 교정 에디터의 출력 준비 확인에서 조회하세요.':''}`);}
   await window.ACDLProductionEditor.inlinePrintAssets(candidate);
   const result=await publishing.preparePrintInspection({onProgress,record:{packageId:candidate.template.publishing.packageId},projectData:candidate,name:preflightRecord.name,productType:preflightRecord.type});
   preflightProject=candidate;preflightRecord.productionProject=structuredClone(candidate);publishing.completePublication?.(result.templateId,result.version);
   return candidate.template.publishing.lastPrintInspectionPackage;
  }
  if(!publishing?.preparePrintInspection)throw new Error('인쇄검사용 Package 준비 기능을 불러오지 못했습니다.');
  if(!remote?.isRemote?.())throw new Error('초안 인쇄검사 식별 정보를 저장하려면 원격 저장 연결이 필요합니다.');
  const record=preflightRecord;const candidate=await projectForRecord(record,{assetMode:'full',strictRemote:true,reuseProject:preflightProject});if(preflightRecord!==record||Number(candidate?.template?.remoteVersionNumber)!==Number(record.version))throw new Error('저장 버전이 변경되었습니다. 최신 버전에서 검사를 다시 시작해 주세요.');const state=record.state||candidate?.template?.metadata?.state||'draft';
  // Published records also need a fresh inspection package when the saved revision changed.
  const result=await publishing.preparePrintInspection({onProgress,record:{id:record.id,stableKey:record.stableKey,packageVersion:record.packageVersion,editorRevision:record.version,type:record.type},projectData:candidate,name:record.name,productType:record.type});
  const identity=candidate?.template?.publishing?.lastPrintInspectionPackage;
  if(!identity?.templateId||!identity?.version||!identity?.sha256)throw new Error('인쇄검사용 Package 식별 정보를 만들지 못했습니다.');
  onProgress?.({stage:'save',detail:'검사용 Package 연결을 저장하고 있습니다.'});
  const saved=await remote.save({templateId:candidate.template.remoteId||record.remoteId||record.id,stableKey:candidate.template.remoteStableKey||record.stableKey,name:record.name,description:record.description||'',edition:Number(record.edition)||2027,state,isStandard:record.isStandard===true,productType:record.type,templateKey:record.template||candidate.template?.preset||candidate.settings?.template||'school-basic',saveKind:'manual',saveNote:`${record.name} 인쇄검사용 Package 저장`,schemaVersion:'2.0',projectData:candidate},{onProgress:window.ACDLTemplateSaveProgress});
  const savedId=saved.template.id,versionNumber=Number(saved.version?.versionNumber)||Number(record.version)||1;
  candidate.template.id=savedId;candidate.template.remoteId=savedId;candidate.template.remoteStableKey=saved.template.stableKey;candidate.template.remoteVersionNumber=versionNumber;
  await saveTemplateProjectData(savedId,window.ACDLPersistenceProject.clone(candidate));
  const updated={...record,id:savedId,remoteId:savedId,stableKey:saved.template.stableKey||record.stableKey,version:versionNumber,packageVersion:identity.version,lastPrintInspectionPackage:identity,thumbnail:candidate.template.thumbnail||record.thumbnail,updatedAt:new Date().toISOString(),storage:'supabase'};
  const list=records().filter(item=>item.id!==record.id&&item.id!==savedId&&(!updated.stableKey||item.stableKey!==updated.stableKey));list.unshift(updated);saveRecords(list);
  preflightRecord=updated;preflightProject=candidate;publishing.completePublication?.(result.templateId,result.version);
  return identity
 }
let quickPreflightPending=null,renderPreflightPending=false;
async function runQuickPreflight(){
  const record=preflightRecord;if(!record)return false;
  if(quickPreflightPending?.record===record)return quickPreflightPending.promise;
  const started=performance.now(),status=el('templatePreflightStatus');
  const current=()=>preflightRecord===record&&!el('templatePreflightDialog')?.classList.contains('hidden');
  const operation=(async()=>{
   preflightActiveGate=0;setPreflightBusy('runTemplateQuickPreflightBtn',true,'검사 중…');
   status.className='template-preflight-status working';status.innerHTML='<strong>생성 준비 검사 중</strong><span>Package·페이지·Runtime 계약을 확인합니다. PDF 작업은 만들지 않습니다.</span>';
   try{
    const candidate=await projectForRecord(record,{assetMode:'editor',strictRemote:true,reuseProject:project});
    if(!current())return false;
    if(candidate?.template?.assetRecovery?.status==='pending')throw new Error('인쇄 검사를 진행하려면 저장된 이미지 자산을 모두 복구해야 합니다.');
    if(record.remoteId&&Number(candidate?.template?.remoteVersionNumber)!==Number(record.version))throw new Error('저장 버전이 변경되었습니다. 라이브러리를 다시 열어 최신 버전을 선택해 주세요.');
    preflightProject=candidate;preflightRuntimeDocument=window.ACDLRuntimeBridge?.resolve?.(candidate)||null;
    const packageIdentity=printInspectionPackage(candidate);preflightIdentity=packageIdentity?{...packageIdentity,name:record.name||candidate?.template?.metadata?.name}:null;
    // The local contract result must not wait for unrelated historical PDF jobs.
    renderCurrentPreflight('생성 준비 검사를 완료했습니다.');
    console.info('[template-performance] preflight-prepare',{durationMs:Math.round(performance.now()-started),pages:candidate?.book?.pageInstances?.length||0});
    void loadPreflightHistory().then(()=>{if(current())renderPreflightHistory(preflightHistory,preflightIdentity,preflightArtifact)}).catch(error=>{if(current()){el('templatePreflightHistory').innerHTML='<h3>최근 산출물과 검사 이력</h3><p>검사 이력을 불러오지 못했습니다. 다시 검사할 수 있습니다.</p>';console.warn('print preflight history failed',error)}});
    return current();
   }catch(error){if(current()){preflightProject=null;preflightRuntimeDocument=null;preflightReport=null;status.className='template-preflight-status blocked';status.innerHTML=`<strong>검사 중단</strong><span>${escape(error?.message||'템플릿을 불러오지 못했습니다.')}</span>`;el('templatePreflightIssues').innerHTML='<p class="template-preflight-empty">생성 준비를 완료하지 못했습니다. 다시 검사해 주세요.</p>';for(const id of ['runTemplateRenderCheckBtn','runTemplateFinalPreflightBtn','rerunTemplatePreflightBtn'])el(id)?.classList.add('hidden');el('runTemplateQuickPreflightBtn')?.classList.remove('hidden');el('templatePreflightCurrentBadge').textContent='수정 필요';console.error('quick print preflight failed',error)}return false}
   finally{if(current()){setPreflightBusy('runTemplateQuickPreflightBtn',false);setPreflightButtonLabel('runTemplateQuickPreflightBtn','다시 검사')}}
  })();
  quickPreflightPending={record,promise:operation};
  try{return await operation}finally{if(quickPreflightPending?.promise===operation)quickPreflightPending=null}
 }
async function runRenderPreflight(){
  if(renderPreflightPending)return false;if(!preflightProject&&!(await runQuickPreflight()))return false;if(!preflightProject||renderPreflightPending)return false;renderPreflightPending=true;const record=preflightRecord;preflightActiveGate=1;const status=el('templatePreflightStatus');setPreflightBusy('runTemplateRenderCheckBtn',true,'검사 중…');status.className='template-preflight-status working';status.innerHTML='<strong>Print Document·화면 검사 중</strong><span>전체 페이지를 화면과 RGB PDF 경로로 비교합니다. 최종 CMYK PDF는 만들지 않습니다.</span>';
  try{const result=await captureRenderParity(preflightProject);if(preflightRecord!==record)return false;preflightRenderParity=result;renderCurrentPreflight(result?.generated?'Print Document·화면 검사를 완료했습니다.':'Print Document·화면 검사 결과를 확인해 주세요.');return result?.generated===true}finally{renderPreflightPending=false;if(preflightRecord===record){setPreflightBusy('runTemplateRenderCheckBtn',false);setPreflightButtonLabel('runTemplateRenderCheckBtn','검사 완료 · 다시 검사')}}
 }
function renderProductionPreflight(inspection){
  const status=el('templatePreflightStatus'),host=el('templatePreflightArtifact');
  status.className='template-preflight-status blocked';status.innerHTML=`<strong>교정 v${inspection.identity.revisionNumber} · 기존 PDF 검사 연결 전</strong><span>${escape(inspection.message)}</span>`;
  host.classList.remove('hidden');host.innerHTML=`<h3>저장 교정 버전의 인쇄 검사</h3><p>${inspection.inventory.pages}면 · 원본 ${inspection.inventory.sources}개 · 이미지 배치 ${inspection.inventory.imageUses}곳.</p><p>기존 PDF Worker에 이 교정 버전의 문서와 보관 원본을 연결하는 작업이 필요합니다. PDF 작업과 최종 인쇄 승인 결과는 아직 없습니다.</p>`;
  el('downloadTemplatePrintPdfBtn').disabled=true;
 }
 async function runProductionFinalPreflight(){
  preflightActiveGate=2;setPreflightBusy('runTemplateFinalPreflightBtn',true,'저장 버전 확인 중…');
  try{const inspection=await window.ACDLProductionEditor.preparePrintPreflight();preflightProductionInspection=inspection;renderCurrentPreflight();}catch(error){const status=el('templatePreflightStatus');status.className='template-preflight-status blocked';status.innerHTML=`<strong>교정 버전 검사 중단</strong><span>${escape(error.message)}</span>`;}finally{setPreflightBusy('runTemplateFinalPreflightBtn',false);setPreflightButtonLabel('runTemplateFinalPreflightBtn','검사 연결 상태 확인');}
 }
 let confirmedWorkerVersion='';
 async function showPrintWorkerVersion(){
  const stages=el('templatePreflightStages');
  let panel=el('templatePrintWorkerVersion');
  if(!panel){
   panel=document.createElement('div');panel.id='templatePrintWorkerVersion';panel.className='template-preflight-worker-version';
   const versionCommand='node scripts/pdf-worker.mjs --print-version';
   panel.innerHTML=`<strong role="status">검사 API 버전 확인 중…</strong><div class="template-preflight-worker-version-row"><label>로컬 Worker 버전 <input autocomplete="off" spellcheck="false" placeholder="실행 결과 붙여넣기"></label><code>${versionCommand}</code><button type="button">버전 확인 명령어 복사</button></div>`;
   panel.querySelector('button').addEventListener('click',()=>copyPreflightCommand(versionCommand,'Worker 버전 확인 명령어를 복사했습니다.'));
   stages.before(panel);
   panel.querySelector('input').addEventListener('input',event=>{
    confirmedWorkerVersion=event.target.value.trim();
    updatePrintWorkerVersion(panel);
   });
  }
  panel.querySelector('input').value=confirmedWorkerVersion;
  try{
   const result=await window.ACDLTemplatePublishing.printPreflightVersion();
   if(!result?.pipelineVersion)throw new Error('버전 응답이 비어 있습니다.');
   panel.dataset.expected=result.pipelineVersion;
   panel.dataset.service=[result.deployment,result.commit?.slice(0,8)].filter(Boolean).join(' · ');
   updatePrintWorkerVersion(panel);
  }catch(error){
   delete panel.dataset.expected;
   panel.querySelector('strong').textContent='검사 API 버전을 확인하지 못했습니다. '+(error.message||'');
  }
  return panel;
 }
 function updatePrintWorkerVersion(panel){
  const expected=panel.dataset.expected;
  if(!expected)return;
  const state=!confirmedWorkerVersion?'로컬 Worker 미확인':expected===confirmedWorkerVersion?'버전 일치':'버전 불일치 · Worker '+confirmedWorkerVersion;
  panel.querySelector('strong').textContent='검사 API '+expected+' · '+panel.dataset.service+' · '+state;
 }
 async function measurePrintPackage(task,status){
  const started=performance.now(),rows=[];
  let stage='prepare',detail='검사용 Package 준비',stageStarted=started;
  const panel=document.createElement('div');
  panel.id='templatePrintPackageTiming';
  panel.className='template-preflight-status';
  const summary=document.createElement('strong'),current=document.createElement('span');
  panel.append(summary,current);
  el(panel.id)?.remove();
  status.after(panel);
  const elapsed=()=>Math.max(0,Math.round(performance.now()-started));
  const seconds=ms=>`${Math.floor(ms/60000)}분 ${(ms%60000/1000).toFixed(1)}초`;
  const draw=()=>{summary.textContent=`Package 준비 경과 ${seconds(elapsed())}`;current.textContent=detail;};
  const mark=event=>{
   const now=performance.now();
   if(event.stage!==stage){
    rows.push({stage,detail,elapsedMs:Math.round(now-stageStarted)});
    stage=event.stage;stageStarted=now;
   }
   detail=event.detail;draw();
  };
  const finish=(outcome,error)=>{
   rows.push({stage,detail,elapsedMs:Math.round(performance.now()-stageStarted)});
   const elapsedMs=elapsed();
   summary.textContent=`Package 준비 ${outcome} · ${seconds(elapsedMs)}`;
   current.textContent=error?.message||rows.map(item=>`${item.detail} ${seconds(item.elapsedMs)}`).join(' · ');
   const result={elapsedMs,stages:rows,...(error?{error:error.message,failedStage:stage}:{})};
   if(error)console.warn('인쇄검사 Package 준비 실패',result);
   else console.info('인쇄검사 Package 신규 생성 완료',result);
  };
  draw();
  const timer=setInterval(draw,1000);
  try{
   const identity=await task(mark);
   finish('완료');
   return identity;
  }catch(error){
   finish('실패',error);
   throw error;
  }finally{
   clearInterval(timer);
  }
 }
 async function runFinalPreflight(){
  if(renderPreflightPending)return;
  if(preflightRecord?.productionProject)return runProductionFinalPreflight();
  const versionPanel=await showPrintWorkerVersion();
  if(!versionPanel.dataset.expected||versionPanel.dataset.expected!==confirmedWorkerVersion){
   versionPanel.querySelector('input').focus();
   return;
  }
  if(!preflightProject&&!(await runQuickPreflight()))return;if(!preflightProject)return;if(preflightRenderParity===undefined&&!(await runRenderPreflight()))return;if(!preflightRenderParity?.generated)return;preflightActiveGate=2;const status=el('templatePreflightStatus');stopPreflightPolling();if(!preflightIdentity?.templateId||!preflightIdentity?.version||!preflightIdentity?.sha256){setPreflightBusy('runTemplateFinalPreflightBtn',true,'Package 준비 중…');status.className='template-preflight-status working';status.innerHTML='<strong>현재 저장본 인쇄검사용 Package 준비 중</strong><span>현재 저장본과 동일한 새 Package를 만들며 게시 상태는 변경하지 않습니다.</span>';try{const identity=await measurePrintPackage(prepareDraftPrintInspectionPackage,status);preflightIdentity={...identity,name:preflightRecord.name||preflightProject?.template?.metadata?.name};preflightRuntimeDocument=window.ACDLRuntimeBridge?.resolve?.(preflightProject)||null;preflightRenderParity=await captureRenderParity(preflightProject);await loadPreflightHistory()}catch(error){status.className='template-preflight-status blocked';status.innerHTML=`<strong>검사용 Package 준비 실패</strong><span>${escape(error?.message||'인쇄검사용 Package를 준비하지 못했습니다.')}</span>`;setPreflightBusy('runTemplateFinalPreflightBtn',false);return}}
  setPreflightBusy('runTemplateFinalPreflightBtn',true,'요청 중…');status.className='template-preflight-status working';status.innerHTML='<strong>최종 PDF 검사 요청 중</strong><span>기존 검사 결과는 이력으로 보존하고 새 최종 PDF 작업을 요청합니다.</span>';
  try{
   const requestedArtifact=normalizedArtifact(await window.ACDLTemplatePublishing.ensurePrintPreflight(preflightIdentity,{force:true}));
   if(!requestedArtifact?.id)throw new Error('새 검사 작업 ID를 받지 못했습니다.');
   preflightRequestedJob=requestedArtifact;preflightArtifact=requestedArtifact;outputVariant=null;clearTimeout(outputPollTimer);
   renderCurrentPreflight('최종 PDF 작업이 대기열에 등록됐습니다.');
   syncPreflightPolling();
   await loadPreflightHistory().catch(()=>{});
   renderCurrentPreflight();
  }catch(error){
   status.className='template-preflight-status blocked';
   status.innerHTML=`<strong>요청 실패</strong><span>${escape(error?.message||'최종 PDF 검사를 요청하지 못했습니다.')}</span>`;
  }finally{
   setPreflightBusy('runTemplateFinalPreflightBtn',false);
   setPreflightButtonLabel('runTemplateFinalPreflightBtn',preflightArtifact?.status==='done'?'검사 완료 · 다시 검사':['queued','processing'].includes(preflightArtifact?.status)?'중단하고 다시 검사':'최종 PDF 생성·검사');
   el('runTemplateFinalPreflightBtn').disabled=false;
  }
 }
async function refreshPreflightResult(){
  if(preflightRecord?.productionProject)return runProductionFinalPreflight();
  if(!preflightProject)return;preflightActiveGate=2;setPreflightBusy('rerunTemplatePreflightBtn',true,'확인 중…');try{await loadPreflightHistory();renderCurrentPreflight(preflightArtifact?.status==='done'?'완료 결과를 불러왔습니다.':'현재 작업 상태를 갱신했습니다. 새 작업은 만들지 않았습니다.');syncPreflightPolling()}finally{setPreflightBusy('rerunTemplatePreflightBtn',false)}
 }
 async function openPrintPreflight(record){
  if(!record||renderPreflightPending)return;el('templatePrintPackageTiming')?.remove();clearTimeout(outputPollTimer);outputVariant=null;outputSelection='standard';outputRequestError='';outputPollError='';preflightProductionInspection=null;templateImageProbeFeedback='';templateImageReviewFeedback='';preflightRecord=record;preflightProject=null;preflightRuntimeDocument=null;preflightRenderParity=undefined;preflightIdentity=null;preflightRequestedJob=null;preflightHistory=[];preflightReport=null;preflightArtifact=null;preflightFilter='all';preflightActiveGate=null;preflightStatusMessage='';stopPreflightPolling();const dialog=el('templatePreflightDialog'),download=el('downloadTemplatePreflightBtn'),pdfDownload=el('downloadTemplatePrintPdfBtn');dialog.classList.remove('hidden');void showPrintWorkerVersion();download&&(download.disabled=true);pdfDownload&&(pdfDownload.disabled=true);dialog.querySelectorAll('[data-preflight-filter]').forEach(button=>button.classList.toggle('active',button.dataset.preflightFilter==='all'));el('templatePreflightTitle').textContent=`${record.name} · 인쇄 품질 검사`;el('templatePreflightDescription').textContent=`${record.type} · ${record.edition} Edition · ${internalVersionLabel(record)}`;el('templatePreflightStages').innerHTML='<button class="active pending"><span>1단계</span><strong>생성 준비</strong><small>검사 준비</small></button><button class="pending"><span>2단계</span><strong>Print Document·화면</strong><small>미진행</small></button><button class="pending"><span>3단계</span><strong>핵심 자동검사</strong><small>미진행</small></button><button class="pending"><span>4단계</span><strong>템플릿 이미지 인쇄 품질 검사</strong><small>미진행</small></button><button class="pending"><span>5단계</span><strong>출력 규격·최종 확인</strong><small>미진행</small></button>';el('templatePreflightCurrentStep').textContent='1단계';el('templatePreflightCurrentTitle').textContent='생성 준비';el('templatePreflightCurrentBadge').className='pending';el('templatePreflightCurrentBadge').textContent='검사 중';for(const id of ['runTemplateRenderCheckBtn','runTemplateFinalPreflightBtn','rerunTemplatePreflightBtn'])el(id)?.classList.add('hidden');el('runTemplateQuickPreflightBtn')?.classList.remove('hidden');el('templatePreflightMetrics').innerHTML='';el('templatePreflightIssues').innerHTML='<p class="template-preflight-empty">생성 준비 검사를 시작합니다.</p>';el('templatePreflightInventory').innerHTML='';el('templatePreflightArtifact').classList.add('hidden');el('templatePreflightHistory').innerHTML='<h3>최근 산출물과 검사 이력</h3><p>이력을 확인합니다.</p>';if(!(await runQuickPreflight())||preflightRecord!==record)return;preflightActiveGate=suggestedPreflightGate(preflightReport);renderCurrentPreflight(preflightArtifact?.status==='done'?'저장된 최종 PDF 검사 결과를 불러왔습니다.':'현재 검사 상태를 불러왔습니다.');syncPreflightPolling()
 }
 function renderUserChoices(){
  const grid=el('userTemplateChoiceGrid');if(!grid)return;const selectedType=selectedCalendarType;const list=records().filter(record=>record.type===selectedType&&record.state==='published').sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  grid.innerHTML=list.length?list.map(record=>`<button type="button" class="template-choice" data-user-library-id="${escape(record.id)}" data-user-template="${escape(record.template)}" data-user-type="${escape(record.type)}" data-state="published"><div class="template-preview" data-library-thumbnail="${escape(record.id)}"><span class="thumbnail-placeholder">저장된 첫 페이지 이미지가 없습니다.</span></div><div class="template-card-topline"><strong>${escape(record.name)}</strong><span class="edition-badge">${record.edition} Edition</span></div><small class="template-description">${escape(record.description)}</small><div class="template-tags"><span>${escape(label(record.type))}</span>${(record.features||[]).slice(0,2).map(item=>`<span>${escape(item)}</span>`).join('')}</div></button>`).join(''):`<div class="library-empty-state user-empty"><strong>현재 준비 중인 유형입니다.</strong><p>게시된 템플릿이 없습니다.</p></div>`;
  grid.querySelectorAll('[data-user-template]').forEach(button=>button.addEventListener('click',()=>{grid.querySelectorAll('[data-user-template]').forEach(item=>item.classList.remove('selected'));button.classList.add('selected');selectedUserTemplate={template:button.dataset.userTemplate,type:button.dataset.userType,libraryId:button.dataset.userLibraryId};renderUserSizeOptions();wizardStateApi?.persistWizardState?.({selectedType:selectedCalendarType,template:selectedUserTemplate.template,step:userWizardStep});updateWizardActions()}));
  updateWizardActions();
  hydrateThumbnails(list,grid);
 }
  window.v22Library=()=>records();window.v22SaveLibrary=saveRecords;window.v22StateLabel=state=>state==='published'?'게시됨':state==='archived'?'보관됨':state==='ready'?'검토 완료':'초안';
 window.renderTemplateLibrary=renderLibrary;renderTemplateLibrary=renderLibrary;
 window.renderUserTemplateChoices=renderUserChoices;renderUserTemplateChoices=renderUserChoices;
 window.applyCalendarType=type=>{oldApplyType(type);selectedCalendarType=type;el('selectedTypeLabel')&&(el('selectedTypeLabel').textContent=label(type));renderTypeChoices();renderUserChoices()};applyCalendarType=window.applyCalendarType;
 window.ACDLTemplateCatalog={allTypes,records,typeMeta,renderTypeChoices,renderTypeFilters};
 window.ACDLProductionPreflight={open:openPrintPreflight,inspect:async(record)=>{await openPrintPreflight(record);await runRenderPreflight();return window.ACDLTemplatePrintPreflight.analyze(preflightProject,{runtimeDocument:preflightRuntimeDocument,renderParity:preflightRenderParity});}};
 ensureTypeOptions();renderTypeChoices();renderTypeFilters();renderUserChoices();installTemplateSaveProgress();installCloneDialog();installPermanentDeleteDialog();installTemplateOpenProgress();
 document.querySelectorAll('[data-library-state]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-library-state]').forEach(x=>x.classList.toggle('active',x===button));activeLibraryState=button.dataset.libraryState;setTimeout(()=>renderLibrary(button.dataset.libraryState),0)}));
 el('libraryStandardFilter')?.addEventListener('click',event=>{activeStandardOnly=!activeStandardOnly;event.currentTarget.classList.toggle('active',activeStandardOnly);event.currentTarget.setAttribute('aria-pressed',String(activeStandardOnly));renderLibrary(activeLibraryState)});
 document.querySelectorAll('[data-library-scope]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-library-scope]').forEach(x=>x.classList.toggle('active',x===button));activeLibraryScope=button.dataset.libraryScope;setTimeout(()=>renderLibrary(activeLibraryState),0)}));
 el('libraryEditionFilter')?.addEventListener('change',()=>renderLibrary(activeLibraryState));
 document.querySelectorAll('#designerHomeLibrary,#libraryBtn').forEach(button=>button.addEventListener('click',()=>setTimeout(()=>renderLibrary('all'),0)));
 configureStateOptions('custom','draft');
 ['closeTemplatePreflightBtn','closeTemplatePreflightFooterBtn'].forEach(id=>el(id)?.addEventListener('click',()=>{if(renderPreflightPending){showEditorToast('화면 비교 검사를 마친 후 닫아 주세요.');return}stopPreflightPolling();clearTimeout(outputPollTimer);preflightRecord=null;preflightIdentity=null;el('templatePreflightDialog')?.classList.add('hidden')}));el('runTemplateQuickPreflightBtn')?.addEventListener('click',runQuickPreflight);el('runTemplateRenderCheckBtn')?.addEventListener('click',runRenderPreflight);el('runTemplateFinalPreflightBtn')?.addEventListener('click',runFinalPreflight);el('rerunTemplatePreflightBtn')?.addEventListener('click',refreshPreflightResult);
 el('templatePreflightStages')?.addEventListener('click',event=>{const button=event.target.closest('[data-preflight-gate]');if(!button||!preflightReport||renderPreflightPending)return;const next=Number(button.dataset.preflightGate),gate=preflightReport.gates?.[next];if(gate?.access==='locked'){showEditorToast(`${gate.blockedBy}단계를 완료한 뒤 진행할 수 있습니다.`);return}preflightActiveGate=next;preflightStatusMessage='';renderCurrentPreflight()});
 el('downloadTemplatePrintPdfBtn')?.addEventListener('click',downloadPrintPdf);el('downloadTemplatePreflightBtn')?.addEventListener('click',downloadPreflightReport);el('downloadTemplateWebPdfBtn')?.addEventListener('click',downloadWebPrintPdf);el('templatePreflightFilters')?.addEventListener('click',event=>{const button=event.target.closest('[data-preflight-filter]');if(!button)return;preflightFilter=button.dataset.preflightFilter;el('templatePreflightFilters').querySelectorAll('button').forEach(item=>item.classList.toggle('active',item===button));renderPreflightIssues()});
 document.querySelector('#closeTemplateLibraryBtn')?.addEventListener('click',()=>setTimeout(()=>{renderTypeChoices();renderUserChoices()},0));
})();




