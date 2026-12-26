(function(root){
 function invalid(message,details={}){return Object.assign(new Error(message),{code:'TEMPLATE_PROJECT_INVALID',details})}
 function validate(project,{expectedPageCount}={}){
  if(!project||typeof project!=='object'||Array.isArray(project))throw invalid('저장된 템플릿 문서가 올바르지 않습니다.');
  const pages=project?.book?.pageInstances;
  if(!Array.isArray(pages)||!pages.length)throw invalid('저장된 템플릿에 편집할 페이지가 없습니다.',{pageCount:Array.isArray(pages)?pages.length:null});
  const ids=pages.map(page=>page?.id).filter(Boolean),uniqueIds=new Set(ids);
  if(ids.length!==pages.length||uniqueIds.size!==pages.length)throw invalid('저장된 템플릿의 페이지 식별자가 올바르지 않습니다.',{pageCount:pages.length,identifiedPageCount:ids.length,uniquePageCount:uniqueIds.size});
  if(!project.book.elementsByPage||typeof project.book.elementsByPage!=='object'||Array.isArray(project.book.elementsByPage))project.book.elementsByPage={};
  pages.forEach(page=>{if(!Array.isArray(project.book.elementsByPage[page.id]))project.book.elementsByPage[page.id]=[]});
  if(Number.isInteger(expectedPageCount)&&expectedPageCount>0&&pages.length!==expectedPageCount){project.template||={};project.template.pageRecovery={status:'opened-with-actual-pages',pageCount:pages.length,declaredPageCount:expectedPageCount}}
  return project
 }
 function expectedPageCount(project){
  const declared=Number(project?.template?.pageComposition?.pageCount);
  if(Number.isInteger(declared)&&declared>0)return declared;
  const type=project?.productType?.category||project?.settings?.type;
  if(type==='desk'&&/applied|complete/.test(project?.template?.aiDesignDraft?.status||''))return 28;
  return null
 }
 async function prepare(projectData,{hydrate,migrate,assertIntegrity,onProgress,reuseProject,allowAssetFallback=false,owned=false}={}){
  if(!projectData)throw invalid('불러올 템플릿 문서가 없습니다.');
  onProgress?.({phase:'document',completed:0,total:1});
  let project=owned?projectData:(root.ACDLPersistenceProject?.copyData?.(projectData)??structuredClone(projectData));
  if(typeof migrate==='function')project=migrate(project)?.project||project;
  const assetResolver=(typeof window!=='undefined'?window:globalThis).ACDLProjectAssetResolver;if(typeof hydrate!=='function')assetResolver?.normalize?.(project);
  validate(project,{expectedPageCount:expectedPageCount(project)});
  onProgress?.({phase:'document',completed:1,total:1});
  if(typeof hydrate==='function'){
   try{project=await hydrate(project,{onProgress,reuseProject,owned:true})}
   catch(error){if(!allowAssetFallback)throw error;assetResolver?.normalize?.(project);project.template||={};project.template.assetRecovery={status:'pending',code:error?.code||'ASSET_RECOVERY_FAILED',message:error?.message||String(error)}}
  }
  onProgress?.({phase:'validate',completed:0,total:1});
  if(typeof assertIntegrity==='function'){
   try{assertIntegrity(project)}
   catch(error){if(!allowAssetFallback)throw error;project.template||={};project.template.assetRecovery={status:'pending',code:error?.code||'AI_DESIGN_INCOMPLETE',message:error?.message||String(error)}}
  }
  validate(project,{expectedPageCount:expectedPageCount(project)});
  onProgress?.({phase:'validate',completed:1,total:1});
  return project
 }
 const normalSteps={local:[2,12],remote:[12,38],document:[38,45],'asset-scan':[45,48],'asset-resolve':[48,82],validate:[82,91],recovery:[12,38],render:[92,99]};
 const fileSteps={'file-read':[2,38],originals:[38,51],portable:[51,56],document:[56,62],'asset-scan':[62,64],'asset-resolve':[64,87],validate:[87,94],render:[94,99]};
 const messages={local:'브라우저 저장본을 확인하고 있습니다.',remote:'원격 템플릿 문서를 다운로드하고 있습니다.','file-read':'파일을 읽고 있습니다.',originals:'사진 원본을 확인하고 있습니다.',portable:'이미지 연결을 복원하고 있습니다.',document:'문서 구조를 준비하고 있습니다.','asset-scan':'저장된 이미지 목록을 확인하고 있습니다.','asset-resolve':'이미지 자산을 복원하고 있습니다.',validate:'페이지와 이미지의 무결성을 검사하고 있습니다.',recovery:'브라우저 복구본을 확인하고 있습니다.',render:'페이지와 편집 개체를 구성하고 있습니다.'};
 function createProgressTracker(kind='edit'){
  let percent=0;const steps=kind==='file'?fileSteps:normalSteps;
  return event=>{const {phase='local',completed=0,total=1}=event||{},range=steps[phase]||[percent,percent],ratio=total>0?Math.max(0,Math.min(1,completed/total)):0;
   percent=Math.max(percent,Math.min(99,Math.round(range[0]+(range[1]-range[0])*ratio)));
   const suffix=phase==='file-read'&&total>1?' ('+(completed/1048576).toFixed(1)+' / '+(total/1048576).toFixed(1)+' MB)':phase==='asset-resolve'||phase==='originals'?' ('+completed+' / '+total+')':'';
   const step=phase==='file-read'?'local':phase==='originals'||phase==='portable'||phase==='document'?'remote':phase==='asset-scan'?'asset-resolve':phase==='recovery'?'local':phase;
   return {percent,message:(messages[phase]||'템플릿을 준비하고 있습니다.')+suffix,step};
  };
 }
 let activeProgress=0;
 function beginOpenProgress(kind='edit',name=''){
  const token=++activeProgress,api=root.ACDLTemplateOpenProgress,doc=root.document,track=createProgressTracker(kind);
  const get=id=>doc?.getElementById(id),set=(id,value)=>{const node=get(id);if(node)node.textContent=value};
  api?.start?.(kind,name);
  const steps=get('templateOpenProgressSteps'),labels=kind==='file'?['파일 읽기','사진 원본·문서 준비','이미지 자산 복원','문서 무결성 검사','편집 화면 구성']:['브라우저 저장본 확인','원격 템플릿 다운로드','이미지 자산 복원','문서 무결성 검사','편집 화면 구성'];
  steps?.querySelectorAll('[data-open-step]').forEach((node,index)=>{node.textContent=labels[index]||node.textContent});
  if(kind==='file')set('templateOpenProgressTitle','템플릿 파일을 불러오고 있습니다.');
  const update=event=>{if(token!==activeProgress)return;const state=track(event);set('templateOpenProgressMessage',state.message);set('templateOpenProgressPercent',state.percent+'%');const bar=get('templateOpenProgressBar');if(bar){bar.style.width=state.percent+'%';bar.parentElement?.setAttribute('role','progressbar');bar.parentElement?.setAttribute('aria-valuemin','0');bar.parentElement?.setAttribute('aria-valuemax','100');bar.parentElement?.setAttribute('aria-valuenow',String(state.percent))}
   const order=['local','remote','asset-resolve','validate','render'],index=order.indexOf(state.step);steps?.querySelectorAll('[data-open-step]').forEach((node,i)=>{node.classList.toggle('done',i<index);node.classList.toggle('active',i===index)});
  };
  update({phase:kind==='file'?'file-read':'local',completed:0,total:1});
  return {update,complete(){if(token===activeProgress){api?.complete?.();activeProgress++}},fail(error){if(token===activeProgress){api?.fail?.(error);activeProgress++}}};
 }
 root.ACDLTemplateProjectLoader=Object.freeze({validate,expectedPageCount,prepare,createProgressTracker,beginOpenProgress});
})(typeof window!=='undefined'?window:globalThis);
