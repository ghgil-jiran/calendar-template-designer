/* Dedicated annual/schedule styles, including a page-level annual inspector. */
(()=>{
 const $=id=>document.getElementById(id),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function target(){
  const selected=sourceElement();if(selected)return selected;
  const candidates=allVisibleElements().filter(e=>e.type==='year-calendar');if(candidates.length!==1)return null;const annual=candidates[0];
  return (project.book.elementsByPage[selectedPage().id]||[]).find(e=>e.id===annual.id)||(project.template.masterElements[selectedPage().masterId]||[]).find(e=>e.id===annual.id)||null;
 }
 const limits={dateScale:[60,200,5],titleScale:[60,200,5],dateSize:[3,36,.5],titleSize:[3,72,.5],fontSize:[3,72,.5],lineHeight:[.8,4,.05],monthBorderWidth:[0,8,.5],containerBorderWidth:[0,8,.5],scheduleRowsPerMonth:[1,12,1],scheduleGap:[0,30,1],noteSize:[3,72,.5],recordLineWidth:[0,8,.1]};
 const input=(key,label,type,value)=>`<label>${label}<input data-page-style="${key}" type="${type}" ${type==='number'?`min="${limits[key][0]}" max="${limits[key][1]}" step="${limits[key][2]}"`:''} value="${escape(value)}"></label>`;
 const select=(key,label,value,options)=>`<label>${label}<select data-page-style="${key}">${options.map(([id,name])=>`<option value="${escape(id)}" ${String(value)===String(id)?'selected':''}>${escape(name)}</option>`).join('')}</select></label>`;
 function addPlannerStyles(panel,item){
  const s=item.style||{},yearly=item.memoLayout==='yearly-grid',annual=item.type==='year-calendar',section=document.createElement('fieldset');
  section.className='inspector-group';section.id='standardPlannerStyles';
  const fonts=[['','기본 글꼴'],...window.ACDLFontCatalog.choices(s.fontFamily).map(f=>[f,f])];
  const field=(key,label,value,min,max,step=1)=>'<label>'+label+'<input id="planner-'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+escape(value)+'"></label>';
  const choice=(key,label,value,options)=>'<label>'+label+'<select id="planner-'+key+'">'+options.map(([id,name])=>'<option value="'+escape(id)+'" '+(String(value)===String(id)?'selected':'')+'>'+escape(name)+'</option>').join('')+'</select></label>';
  const color=(key,label,value)=>'<label>'+label+'<input id="planner-'+key+'" type="color" value="'+escape(value)+'"></label>';
  const string=(key,label,value)=>'<label>'+label+'<input id="planner-'+key+'" type="text" value="'+escape(value)+'"></label>';
  const annualStyles=[['open-grid','월 구분 박스 없음'],['individual-month-boxes','월별 개별 박스형'],['vertical-three-month-groups','세로 3개월 그룹형'],['horizontal-four-month-groups','가로 4개월 그룹형']];
  const choices=annual?annualStyles:yearly?window.ACDLSharedMemo.annualPlannerStyles:window.ACDLSharedMemo.plannerStyles;
  const value=annual?item.layoutType||'individual-month-boxes':yearly?item.yearlyLayoutType||'yearly-open-grid':s.schedulerPreset||'date-grid';
  let html='<legend>스케줄러 양식</legend>'+choice('layout','양식',value,choices);
  if(!annual){
   html+=string('title','제목',item.title||'')+choice('hideTitle','제목 표시',item.hideTitle?'hide':'show',[['show','표시'],['hide','숨김']]);
   if(yearly){
    html+=field('columns','월 배열 열 수 (열린 격자·박스형)',item.yearlyColumns??4,2,6)+field('lines','월별 기록 줄 수',item.linesPerMonth??5,0,12)+field('gap','월 사이 간격',s.plannerGap??10,0,35)+choice('monthLabel','월 제목',item.monthLabelStyle||'number-en',[['number-en','숫자와 영문'],['number-ko','숫자 월']]);
   }else{
    html+=field('lines','기록 줄 수 (격자·주간형)',s.plannerLines??3,0,12)+string('labels','목표·구성원 이름 (쉼표 구분)',(s.schedulerLabels||[]).join(', '))+choice('mark','습관 체크 모양',s.schedulerMark||'circle',[['circle','원형'],['square','사각형']])+choice('mood','한 줄 기록 감정 표시',s.schedulerMood===false?'hide':'show',[['show','표시'],['hide','숨김']]);
    html+=field('trackerColumns','습관 체크 열 수',s.schedulerTrackerColumns??8,4,10)+field('weekColumnPct','주차 머리글 폭 (%)',s.schedulerWeekColumnPct??17,0,40)+field('weekSchedulePct','주간 일정 영역 비율 (%)',s.schedulerWeekSchedulePct??50,20,80)+field('moodCount','감정 표시 수',s.schedulerMoodCount??1,1,3);
    html+=choice('weekLabelInline','주차·기간 표시',s.schedulerWeekLabelInline===true?'inline':'stacked',[['inline','한 줄'],['stacked','두 줄']])+choice('weekHeaderBorder','주차 영역 테두리',s.schedulerWeekHeaderBorder===false?'hide':'show',[['show','표시'],['hide','숨김']])+choice('todoChecks','할 일 체크박스',(s.schedulerTodoChecks===true||s.schedulerTodoChecks===undefined&&value!=='weekly-bands')?'show':'hide',[['show','표시'],['hide','숨김']])+field('todoLines','할 일 기록 줄 수',s.schedulerTodoLines??2,0,12);
   }
   if(!yearly)html+=color('sunday','일요일·공휴일색',s.sundayColor||'#ba4242')+color('saturday','토요일색',s.saturdayColor||'#3466ad');
   html+=choice('cellFill','영역 배경',s.cellBackground&&s.cellBackground!=='#ffffff00'?'fill':'none',[['none','없음'],['fill','색상 지정']])+color('cellBackground','영역 배경색',/^#[0-9a-f]{6}$/i.test(s.cellBackground||'')?s.cellBackground:'#ffffff');
   html+=choice('font','글꼴',s.fontFamily||'',fonts)+field('size','글자 크기',s.fontSize??14,6,36,.5)+color('ink','글자색',s.color||'#253653')+color('accent','제목색',s.titleColor||'#253653')+color('line','선 색',s.lineColor||'#afbac5')+field('lineWidth','기록선 두께',s.lineWidth??.6,0,4,.1)+color('border','칸 테두리 색',s.plannerBorderColor||s.lineColor||'#afbac5')+field('borderWidth','칸 테두리 두께',s.plannerBorderWidth??s.lineWidth??.6,0,4,.1)+choice('lineStyle','기록선 모양',s.lineStyle||'solid',[['solid','실선'],['dotted','점선'],['dashed','파선'],['none','없음']]);
  }
  section.innerHTML=html+'<p class="hint">'+(annual?'선택한 연력 개체의 배치만 변경합니다. 위치와 상세 글꼴은 유지됩니다.':'날짜와 반복 구조는 달력에 연결되어 자동으로 구성됩니다.')+'</p><button id="saveStandardPlannerStyles" type="button" class="action" disabled>스타일 저장</button>';
  panel.querySelector('.inspector-tab-empty')?.remove();panel.prepend(section);
  const button=$('saveStandardPlannerStyles'),read=key=>$('planner-'+key)?.value;
  const groups=[];
  function group(title,keys){
   const box=document.createElement('div');box.className='text-effect-group';
   const heading=document.createElement('strong');heading.className='text-effect-heading';heading.textContent=title;box.append(heading);
   for(const key of keys){const label=$('planner-'+key)?.closest('label');if(label)box.append(label);}
   if(box.children.length>1){section.insertBefore(box,section.querySelector('.hint'));groups.push(box);}
  }
  group('양식별 설정',['columns','lines','gap','monthLabel','labels','mark','trackerColumns','weekColumnPct','weekSchedulePct','weekLabelInline','weekHeaderBorder','todoChecks','todoLines','mood','moodCount']);
  group('제목 스타일',['hideTitle','title','accent']);
  group('글꼴과 날짜색',['font','size','ink','sunday','saturday']);
  group('기록선과 배경',['line','lineWidth','lineStyle','border','borderWidth','cellFill','cellBackground']);
  const active=key=>{const el=$('planner-'+key);return el&&!el.disabled;};
  function refresh(){
   const layout=read('layout'),weekly=layout==='weekly-bands',time=layout==='time-blocks',habit=layout==='habit-cards',members=layout==='member-lanes',daily=layout==='daily-notes',dates=layout==='date-grid'||habit||members||daily;
   const show={title:read('hideTitle')!=='hide',accent:read('hideTitle')!=='hide',columns:['yearly-open-grid','yearly-month-cards'].includes(layout),lines:yearly||layout==='date-grid'||weekly||time,labels:habit||members,mark:habit,trackerColumns:habit,weekColumnPct:weekly||time,weekSchedulePct:weekly,weekLabelInline:weekly||time,weekHeaderBorder:weekly||time,todoChecks:weekly,todoLines:weekly,mood:daily,moodCount:daily&&read('mood')!=='hide',sunday:dates,saturday:dates,cellBackground:read('cellFill')==='fill'};
   for(const [key,visible] of Object.entries(show)){const el=$('planner-'+key);if(el){el.disabled=!visible;el.closest('label').hidden=!visible;}}
   for(const box of groups)box.hidden=![...box.querySelectorAll('label')].some(label=>!label.hidden);
  }
  section.addEventListener('change',refresh);section.addEventListener('input',refresh);refresh();
  registerInspectorSaveButton(button);
  button.onclick=()=>{if(button.disabled)return;changeElement(i=>{
    if(annual){i.layoutType=read('layout');return;}
    i.hideTitle=read('hideTitle')==='hide';i.style={...i.style};
    const assign=(obj,prop,key,convert=v=>v)=>{if(active(key))obj[prop]=convert(read(key));};
    assign(i,'title','title');
    for(const [prop,key] of Object.entries({fontFamily:'font',color:'ink',titleColor:'accent',lineColor:'line',plannerBorderColor:'border',lineStyle:'lineStyle',sundayColor:'sunday',saturdayColor:'saturday'}))assign(i.style,prop,key);
    for(const [prop,key] of Object.entries({fontSize:'size',lineWidth:'lineWidth',plannerBorderWidth:'borderWidth'}))assign(i.style,prop,key,Number);
    if(read('cellFill')==='fill')i.style.cellBackground=read('cellBackground');else delete i.style.cellBackground;
    if(yearly){i.yearlyLayoutType=read('layout');assign(i,'yearlyColumns','columns',Number);assign(i,'linesPerMonth','lines',Number);assign(i,'monthLabelStyle','monthLabel');assign(i.style,'plannerGap','gap',Number);i.style.structuredPlanner=true;}
    else{
     i.style.schedulerPreset=read('layout');
     for(const [prop,key] of Object.entries({plannerLines:'lines',schedulerTrackerColumns:'trackerColumns',schedulerWeekColumnPct:'weekColumnPct',schedulerWeekSchedulePct:'weekSchedulePct',schedulerMoodCount:'moodCount',schedulerTodoLines:'todoLines'}))assign(i.style,prop,key,Number);
     assign(i.style,'schedulerLabels','labels',v=>v.split(',').map(v=>v.trim()).filter(Boolean).slice(0,6));assign(i.style,'schedulerMark','mark');
     for(const [prop,key] of Object.entries({schedulerMood:'mood',schedulerTodoChecks:'todoChecks',schedulerWeekHeaderBorder:'weekHeaderBorder'}))assign(i.style,prop,key,v=>v==='show');
     assign(i.style,'schedulerWeekLabelInline','weekLabelInline',v=>v==='inline');i.dateBased=true;
    }
  });};
 }
 const previous=renderInspector;
 renderInspector=function(){
  const result=previous.apply(this,arguments),item=target(),panel=$('inspector')?.querySelector('[data-panel="design"]');
  if(item&&panel&&sourceElement()&&((item.type==='year-calendar'&&!item.academicPoster)||(item.type==='memo'&&(item.memoLayout==='monthly-scheduler'||item.memoLayout==='yearly-grid'&&item.style?.structuredPlanner)))){addPlannerStyles(panel,item);return result;}
  if(!item||!panel||!(['year-calendar','event-list','monthly-schedule'].includes(item.type)||item.type==='memo'&&item.memoLayout==='daily-plan'))return result;
  const daily=item.type==='memo';
  const s=item.style||{},annual=item.type==='year-calendar',yearly=item.type==='event-list'&&item.displayMode==='year-by-month';limits.titleSize=annual?[5,40,.5]:[3,72,.5];
  panel.querySelector('.inspector-tab-empty')?.remove();
  const poster=annual&&item.academicPoster;
  if(annual&&!poster)return result;
  const section=document.createElement(poster?'details':'div');section.className='section element-inspector';section.id='pageWidgetStyles';if(poster)section.classList.add('poster-inspector-section');
  let html=`<strong>${daily?'자기주도계획표 · 글자와 표 스타일':annual?(poster?'벽보형 글꼴과 날짜색':'연력 · 월 영역 스타일'):'학사일정 · 글자와 월 영역 스타일'}</strong><p class="hint">${annual?'요일·날짜 색과 날짜 격자를 이 연력 개체에 저장합니다.':'저장한 글꼴·색·크기는 사용자 서비스와 출력에도 동일하게 전달됩니다.'}</p>`;
  if(!sourceElement())html+=`<p class="hint">선택 전 설정 대상: 이 페이지의 연력 개체 · ${escape(item.id)}</p>`;
  html+=select('fontFamily','글꼴',s.fontFamily||'',[['','템플릿 기본 글꼴'],...window.ACDLFontCatalog.choices(s.fontFamily).map(font=>[font,font])]);
  if(daily){
   html+=input('dateScale','날짜·요일 크기 (%)','number',s.dateScale??100)+input('titleScale','제목 크기 (%)','number',s.titleScale??100)+input('titleColor','제목 색','color',s.titleColor||'#719da4')+input('color','평일 날짜색','color',s.color||'#20282b')+input('sundayColor','일요일·공휴일색','color',s.sundayColor||'#b53443')+input('saturdayColor','토요일색','color',s.saturdayColor||'#35659b')+input('stripeColor','교차 행 배경색','color',s.stripeColor||'#edf0e9')+input('lineColor','표 선색','color',s.lineColor||'#d5dbd7');
  }else if(annual){
   html+=input('dateColor','평일 날짜색','color',s.dateColor||'#293878')+input('sunday','일요일·공휴일색','color',s.sunday||'#ef3340')+input('saturday','토요일색','color',s.saturday||'#4777bd')+(poster?'':input('lineColor','격자 선색','color',s.lineColor||'#d8dbe2'));
  }else{
   if(yearly){
    html+=select('yearScheduleLayout','연간 스케줄러 구성',item.scheduleLayoutType||'schedule-open-grid',[['schedule-open-grid','기본 열린 격자'],['schedule-month-cards','월별 카드'],['schedule-vertical-groups','세로 그룹'],['schedule-horizontal-groups','가로 그룹'],['schedule-lined-grid','월별 일정·메모 밑줄형']]);
    html+=input('scheduleRowsPerMonth','월별 줄 수 (밑줄형)','number',s.scheduleRowsPerMonth??3)+input('scheduleGap','월 간격 (밑줄형)','number',s.scheduleGap??8)+select('monthLabelStyle','월 제목 표시 (밑줄형)',s.monthLabelStyle||'number-ko',[['number-ko','3월'],['number-en','3월 MAR']])+input('noteSize','월별 설명 글자 크기 (밑줄형)','number',s.noteSize??s.fontSize??8)+input('noteColor','월별 설명 색','color',s.noteColor||s.color||'#17202e');
    html+=input('recordLineColor','기록선 색 (밑줄형)','color',s.recordLineColor||s.lineColor||'#cbd4c8')+input('recordLineWidth','기록선 굵기 (px)','number',s.recordLineWidth??1)+select('recordLineStyle','기록선 종류',s.recordLineStyle||'solid',[['solid','실선'],['dashed','파선'],['dotted','점선'],['none','없음']]);
    html+='<details><summary>월별 설명 편집 (밑줄형)</summary>'+Array.from({length:12},(_,i)=>'<label>'+(i+1)+'월<input type="text" data-schedule-note="'+(i+1)+'" value="'+escape(s.scheduleMonthNotes?.[i+1]??'')+'"></label>').join('')+'</details>';
   }
   html+=input('fontSize','일정 글자 크기 (px)','number',s.fontSize??item.fontSize??8)+select('fontWeight','글자 굵기',s.fontWeight||400,[[400,'보통'],[500,'중간'],[700,'굵게']])+input('color','일정 글자색','color',s.color||'#17202e')+input('lineHeight','행간','number',s.lineHeight??1.3);
   html+=input('titleSize',yearly?'각 월 제목 크기 (px)':'제목 크기 (px)','number',s.titleSize??10)+input('titleColor',yearly?'각 월 제목 글자색':'제목 글자색','color',s.titleColor||'#173b63')+select('titleAlign',yearly?'각 월 제목 정렬':'제목 정렬',s.titleAlign||'left',[['left','왼쪽'],['center','가운데'],['right','오른쪽']])+select('titlePosition',yearly?'각 월 제목 위치':'제목 위치',s.titlePosition||'top',[['top','내용 위'],['bottom','내용 아래']]);
   for(const [key,label] of [['titleBackground',yearly?'월 제목 배경':'제목 배경'],['contentBackground',yearly?'월 내용 배경':'내용 배경'],...(yearly?[['monthBackground','각 월 전체 영역 배경']]:[]),['containerBackground','전체 일정 영역 배경']])html+=`<label class="inline-check"><input type="checkbox" data-page-background="${key}" ${s[key]&&s[key]!=='transparent'?'checked':''}><span>${label} 사용</span></label>`+input(key,label,'color',s[key]&&s[key]!=='transparent'?s[key]:'#ffffff');
   if(yearly)html+=input('monthBorderWidth','각 월 사각 테두리 두께 (px)','number',s.monthBorderWidth??0)+input('lineColor','각 월 테두리색','color',s.lineColor||'#d8dbe2');
   html+=input('containerBorderWidth','전체 영역 사각 테두리 두께 (px)','number',s.containerBorderWidth??0)+input('containerBorderColor','전체 영역 테두리색','color',s.containerBorderColor||'#d8dbe2');
  }
  section.innerHTML=(poster?'<summary>글꼴·요일·날짜색</summary>':'')+html+'<button id="savePageWidgetStyles" type="button" class="action" disabled>스타일 저장</button>';panel.append(section);
  const notes=[...section.querySelectorAll('[data-schedule-note]')],controls=[...section.querySelectorAll('[data-page-style]')],modes=[...section.querySelectorAll('[data-page-background]')],button=$('savePageWidgetStyles');
  notes.forEach(control=>control.id='scheduleMonthNote-'+control.dataset.scheduleNote);controls.forEach(control=>control.id='pageStyle-'+control.dataset.pageStyle);modes.forEach(mode=>mode.id='pageBackground-'+mode.dataset.pageBackground);
  const linedKeys=['scheduleRowsPerMonth','scheduleGap','monthLabelStyle','noteSize','noteColor','recordLineColor','recordLineWidth','recordLineStyle'],groups=[];
  if(yearly||item.type==='monthly-schedule'||item.type==='event-list'){
   const group=(title,keys,includeNotes=false)=>{
    const box=document.createElement('div');box.className='text-effect-group';const heading=document.createElement('strong');heading.className='text-effect-heading';heading.textContent=title;box.append(heading);
    for(const key of keys){const mode=modes.find(e=>e.dataset.pageBackground===key);if(mode)box.append(mode.closest('label'));const control=controls.find(e=>e.dataset.pageStyle===key);if(control)box.append(control.closest('label'));}
    if(includeNotes&&notes.length)box.append(notes[0].closest('details'));
    if(box.children.length>1){section.insertBefore(box,button);groups.push(box);}
   };
   group('일정 글꼴과 간격',['fontFamily','fontSize','fontWeight','color','lineHeight']);
   group('제목 스타일',['titleSize','titleColor','titleAlign','titlePosition']);
   group('양식별 기록선과 설명',linedKeys,true);
   group('영역 배경과 테두리',['titleBackground','contentBackground','monthBackground','containerBackground','monthBorderWidth','lineColor','containerBorderWidth','containerBorderColor']);
  }
  const refresh=()=>{
   const lined=controls.find(e=>e.dataset.pageStyle==='yearScheduleLayout')?.value==='schedule-lined-grid';
   for(const e of controls.filter(e=>linedKeys.includes(e.dataset.pageStyle))){e.disabled=!lined;e.closest('label').hidden=!lined;}
   for(const e of notes){e.disabled=!lined;e.closest('details').hidden=!lined;}
   modes.forEach(mode=>{const color=controls.find(e=>e.dataset.pageStyle===mode.dataset.pageBackground);if(color){color.disabled=!mode.checked;color.closest('label').hidden=!mode.checked;}});
   for(const box of groups)box.hidden=![...box.children].some(child=>child.matches('label,details')&&!child.hidden);
  };
  controls.find(e=>e.dataset.pageStyle==='yearScheduleLayout')?.addEventListener('change',refresh);
  modes.forEach(control=>{control.addEventListener('change',refresh);control.addEventListener('input',refresh);});refresh();
  registerInspectorSaveButton(button);
  button.onclick=()=>{
   if(button.disabled)return;
   const values=Object.fromEntries(controls.filter(e=>!e.disabled).map(e=>[e.dataset.pageStyle,e.type==='number'||e.dataset.pageStyle==='fontWeight'?Number(e.value):e.value]));
   modes.forEach(mode=>{if(!mode.checked)values[mode.dataset.pageBackground]='transparent';});
   for(const key of ['titleBackground','contentBackground','monthBackground','containerBackground'])if(values[key]&&!/^(#[0-9a-f]{3,8}|transparent)$/i.test(values[key])){showEditorToast('배경색은 #RRGGBB 또는 transparent로 입력해 주세요.');return;}
   const apply=item=>{if(yearly){item.scheduleLayoutType=values.yearScheduleLayout;delete values.yearScheduleLayout;if(item.scheduleLayoutType==='schedule-lined-grid')values.scheduleMonthNotes=Object.fromEntries(notes.map(n=>[n.dataset.scheduleNote,n.value]));}item.style={...item.style,...values};if(values.fontSize!==undefined){item.fontSize=values.fontSize;item.minFontSize=Math.min(item.minFontSize||values.fontSize,values.fontSize);}};
   if(sourceElement())changeElement(apply);else change(()=>apply(item));
  };
  return result;
 };
})();


