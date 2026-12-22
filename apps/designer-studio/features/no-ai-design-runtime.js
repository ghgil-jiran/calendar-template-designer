(function(){const design=document.querySelector('[data-resource-content="design-types"]');if(!design)return;const options=document.createElement('div');options.className='ai-optional-content hidden';[...design.children].filter(item=>item.tagName!=='H3').forEach(item=>options.append(item));design.append(options);})();
async function startTemplateEditorWithoutAI(){
 if(!newTemplateSetupInProgress||isThemeTemplateSetup())return;
 if(project.template?.settings?.vectorBackgroundEnabled&&!project.template.settings.graphicPackage){showEditorToast('디자인 유형 설정에서 그래픽 패키지를 선택해주세요.');return}
 const before=structuredClone(project),button=el('newTemplateEnterEditorBtn');
 try{
  button.disabled=true;
  if(project.productType?.category==='poster'){window.ACDLGraphicTemplateSettings?.apply();newTemplateSetupInProgress=false;document.body.classList.remove('resource-modal-open');el('resourceModal').classList.add('hidden');updateNewTemplateSettingsActions();markDirty();render();showEditorToast('선택한 벽보형 구성과 배경으로 편집을 시작했습니다.');return}
  const spec=window.ACDLDesignSpec.read(project,window.ACDLDesignTypeCatalog);
  prepareNeutralPageBase();
  window.ACDLDesignLayoutApplication.apply(project,spec);
  window.ACDLMonthBackComposition.applyConfigured(spec);
  for(const page of project.book.pageInstances||[]){for(const item of project.book.elementsByPage[page.id]||[]){if(item.type!=='image-frame')continue;const schoolBound=item.binding?.startsWith('school.')||item.image?.binding?.startsWith('school.');if(schoolBound)continue;item.image={...(item.image||{}),src:'',binding:'',sampleFallback:false};item.emptyBehavior='placeholder';item.replaceable=true;item.mediaPurpose='user-replaceable-photo';item.style={...(item.style||{}),background:'#eef2f7',stroke:'#cbd5e1',strokeWidth:1}}}
  window.ACDLGraphicTemplateSettings?.apply();
  project.template.metadata={...(project.template.metadata||{}),state:'draft',isStandard:false};
  newTemplateSetupInProgress=false;document.body.classList.remove('resource-modal-open');el('resourceModal').classList.add('hidden');updateNewTemplateSettingsActions();setEditorContext('새 템플릿 만들기 · 기본 구성');stable();render();window.ACDLReturnToLibraryOnSaveCancel=true;showEditorToast('페이지 설정의 기본 개체와 사진 프레임으로 편집을 시작했습니다.');
 }catch(error){project=before;showEditorToast(error.message||'편집 화면을 시작하지 못했습니다.');updateNewTemplateSettingsActions()}
}
