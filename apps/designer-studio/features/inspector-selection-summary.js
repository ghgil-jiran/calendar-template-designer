/* TE inspector presentation only. Derive from existing storage and runtime rules;
   never persist a label, create a binding, or propagate an object. */
(function(root){
 const typeNames={text:'텍스트',image:'이미지','image-frame':'사진 프레임',frame:'사진 프레임',shape:'도형',vector:'벡터',group:'그룹','semantic-object':'학교 개체','school-object':'학교 개체','mini-calendar':'미니 월력','mini-calendar-prev':'이전달 미니 월력','mini-calendar-next':'다음달 미니 월력','year-calendar':'연력','monthly-calendar':'월력 격자',calendar:'월력 격자','monthly-schedule':'월 일정','event-list':'학사일정','month-date-strip':'띠력','monthly-quote':'월 명언',memo:'메모'};
 const roleNames={'school-logo':'교표','school-image':'학교 전경','school-building':'학교 전경','school-name':'학교명','school-english-name':'영문 학교명','school-slogan':'학교 슬로건',slogan:'슬로건','school-address':'학교 주소','school-contact':'학교 연락처','school-motto':'교훈','school-motto-text':'교훈','school-tree':'교목','school-flower':'교화','school-song':'교가','school-custom-image':'학교 이미지','school-history':'학교 연혁','year':'연도','calendar-label':'CALENDAR','cover-calendar-label':'CALENDAR','month-label':'월 표시','planner-month':'월 표시','yearly-plan-month':'월 표시','monthly-image':'월별 사진','monthly-image-secondary':'월별 사진','monthly-image-tertiary':'월별 사진','memo-heading':'메모 제목','calendar-divider':'구분선'};
 // Explicit data bindings determine the semantic name of generic text/frame
 // objects; roles can survive a repurpose and must not override an active binding.
 const bindingNames={
  'calendar.year':'연도','calendar.currentMonth':'월 표시','calendar.month':'월 표시',
  'school.name':'학교명','school.englishName':'영문 학교명','school.slogan':'학교 슬로건',
  'school.address':'학교 주소','school.contacts':'학교 연락처','school.website':'학교 홈페이지',
  'school.contacts.academic.phone':'교무실 연락처','school.contacts.admin.phone':'행정실 연락처',
  'school.profile.tree.name':'교목명','school.profile.flower.name':'교화명',
  'school.profile.logo':'교표','school.profile.building':'학교 전경','school.profile.flower':'교화',
  'school.profile.tree':'교목','school.profile.song':'교가','school.profile.motto':'교훈',
  'school.profile.flower.description':'교화 설명','school.profile.tree.description':'교목 설명',
  'school.profile.song.description':'교가 설명','school.profile.motto.description':'교훈',
  'school.customAssets[]':'학교 이미지','calendar.monthlyImages.current':'월별 사진','calendar.events':'학사일정'
 };
 const activeBinding=item=>item.bindingEnabled===false||item.image?.bindingEnabled===false?null:item.binding||item.image?.binding;
 function semanticName(item,type){
  const binding=activeBinding(item);
  // A month caption in a yearly plan binds to the year, but describes the month.
  if(item.type==='text'&&item.format==='plan-month')return '월 표시';
  if(item.type==='text'&&item.format==='year-scheduler-title')return '연도';
  const boundName=['text','image-frame','frame'].includes(item.type)&&binding&&Object.hasOwn(bindingNames,binding)?bindingNames[binding]:null;
  return boundName||roleNames[item.role]||String(item.name||'').trim()||type;
 }
 function backgroundIdentity(composition,project,page,item,scope){
  if(composition?.replacementBackground?.(item)||composition?.originalBackground?.(item,page,scope))return '배경';
  // Match the page settings list, not image dimensions alone. An unassigned
  // full-page candidate must stay distinct from an explicitly managed layer.
  if(project?.book&&project?.template&&page?.id&&item.id&&composition?.backgroundLayerManagementChoices){
   const layer=composition.backgroundLayerManagementChoices(project,page).find(ref=>ref.id===item.id&&ref.scope===scope);
   if(layer?.candidate&&layer.fullPage)return '배경 후보';
  }
  return '';
 }
 const memoNames={lines:'자유 메모',goal:'월 목표',weekly:'주간 계획','weekly-columns':'주간 계획',checklist:'할 일','striped-checklist':'할 일','split-notes':'메모','daily-plan':'자기주도계획표','yearly-grid':'연간 계획표','monthly-scheduler':'월간 스케줄러','month-writing-grid':'날짜별 메모 격자','habit-tracker':'일일 기록표'};
 const schoolImageRoles=new Set(['school-image','school-building','school-logo','school-flower','school-tree','school-song','school-custom-image']);
 const generatedTypes=new Set(['mini-calendar','mini-calendar-prev','mini-calendar-next','year-calendar','monthly-calendar','calendar','monthly-schedule','event-list','month-date-strip','monthly-quote']);
 const generatedMemos=new Set(['monthly-scheduler','month-writing-grid','habit-tracker','daily-plan','yearly-grid']);
 const monthly=page=>['monthly-front','monthly-back'].includes(page?.role);
 function dataInfo(item,page){
  const binding=item.binding||item.image?.binding;
  // Calendar widgets consume calendar data even without an explicit binding.
  if(generatedTypes.has(item.type)){
   if(item.type==='month-date-strip'&&(item.monthSource??item.runtimeWidget?.monthSource)==='fixed')return {label:'고정 월',detail:'띠력의 연도·월을 직접 지정 (날짜 및 달력 정보는 자동 생성)'};
   return {label:'연결',detail: ['event-list','monthly-schedule'].includes(item.type)?'학사일정 데이터 연결':item.type==='monthly-quote'?'월별 명언 데이터 연결':'달력 연도·월 및 달력 설정 연결'};
  }
  if(item.type==='memo'&&generatedMemos.has(item.memoLayout)&&(!item.themeMemo||item.memoLayout==='monthly-scheduler'||item.memoLayout==='yearly-grid'&&item.style?.structuredPlanner)&&(!item.hideTitle||item.memoLayout!=='yearly-grid'||item.style?.structuredPlanner)){
   return {label:'연결',detail:'달력 연도·월 또는 계획표 기준 연도 연결'};
  }
  if(item.bindingEnabled===false||item.image?.bindingEnabled===false)return {label:'고정',detail:'데이터 연결 해제 설정'};
  if(binding)return {label:'연결',detail:'데이터 연결: '+binding};
  if(['semantic-object','school-object'].includes(item.type)&&item.binding!==null&&Object.hasOwn(roleNames,item.role)&&item.role.startsWith('school-'))return {label:'연결',detail:'학교 정보 연결'};
  if(item.type==='image'&&schoolImageRoles.has(item.role))return {label:'연결',detail:'학교 이미지 역할 기반 연결 (기존 방식)'};
  if(item.type==='text'&&item.role==='year'&&['cover-front','back-cover-back'].includes(page?.role)&&!item.metadata?.coverYearPart)return {label:'연결',detail:'표지 연도 자동 표시 (기존 방식)'};
  return {label:'고정',detail:'별도 데이터 연결 없이 저장된 콘텐츠 사용'};
 }
 function describe({project,page,item,scope,calendarPart,pageLabel,composition}){
  if(!item){
   if(monthly(page)&&page.role==='monthly-front'&&['month-title','calendar-grid'].includes(calendarPart))return {name:calendarPart==='month-title'?'월 표시':'월력 격자',data:'연결',scope:'공통',detail:'페이지 연도·월과 연결 · 월력 앞면 공통 설정'};
   return {name:pageLabel||'페이지',data:'',scope:'',detail:'개체 선택 안 됨'};
  }
  const background=backgroundIdentity(composition,project,page,item,scope);
  const type=typeNames[item.type]||'개체';
  const name=background||(item.type==='memo'?memoNames[item.memoLayout||'lines']||type:item.type==='event-list'&&item.displayMode==='year-by-month'?'연간 일정·메모':item.type==='shape'&&item.shapeType==='line'?'선':semanticName(item,type));
  const info=dataInfo(item,page);
  let scopeName='개별',scopeDetail='현재 페이지에 저장';
  if(scope==='master'){
   const count=(project?.book?.pageInstances||[]).filter(p=>p.masterId===page?.masterId).length;
   scopeName=count>1?'공통':'개별';scopeDetail=count>1?'같은 Master를 사용하는 '+count+'개 면에 공통 저장 (월별 재정의 제외)':'현재 페이지 Master에 저장';
  }else if(monthly(page)){
   scopeName='월별';scopeDetail='현재 월에 개별 저장 (다른 월에 자동 반영되지 않음)';
   if(item.shadowOfMasterElementId)scopeDetail+=' · 공통 개체의 월별 재정의';
   else if(composition?.monthlyObjectKey?.(page,item))scopeDetail+=' · 월별 대응 개체 식별 가능';
  }
  const detail=[name===type?type:name+' ('+type+')',info.detail,scopeDetail];
  if(background==='배경 후보')detail.push('페이지 설정에서 관리 가능한 전체 면 배경 후보 (아직 배경으로 지정되지 않음)');
  const storedRole=roleNames[item.role];
  if(storedRole&&storedRole!==name&&(background||activeBinding(item)))detail.push('기존 역할: '+storedRole);
  return {name,data:info.label,scope:scopeName,detail:detail.join(' · ')};
 }
 const api=Object.freeze({describe});
 root.ACDLInspectorSelectionSummary=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
