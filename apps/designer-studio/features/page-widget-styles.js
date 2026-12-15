/* Dedicated annual/schedule styles, including a page-level annual inspector. */
(()=>{
 const $=id=>document.getElementById(id),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function target(){
  const selected=sourceElement();if(selected)return selected;
  const candidates=allVisibleElements().filter(e=>e.type==='year-calendar');if(candidates.length!==1)return null;const annual=candidates[0];
  return (project.book.elementsByPage[selectedPage().id]||[]).find(e=>e.id===annual.id)||(project.template.masterElements[selectedPage().masterId]||[]).find(e=>e.id===annual.id)||null;
 }
 const limits={dateScale:[60,200,5],titleScale:[60,200,5],dateSize:[3,36,.5],titleSize:[3,72,.5],fontSize:[3,72,.5],lineHeight:[.8,4,.05],monthBorderWidth:[0,8,.5],containerBorderWidth:[0,8,.5],scheduleRowsPerMonth:[1,12,1],scheduleGap:[0,30,1],noteSize:[3,72,.5]};
 const input=(key,label,type,value)=>`<label>${label}<input data-page-style="${key}" type="${type}" ${type==='number'?`min="${limits[key][0]}" max="${limits[key][1]}" step="${limits[key][2]}"`:''} value="${escape(value)}"></label>`;
 const select=(key,label,value,options)=>`<label>${label}<select data-page-style="${key}">${options.map(([id,name])=>`<option value="${escape(id)}" ${String(value)===String(id)?'selected':''}>${escape(name)}</option>`).join('')}</select></label>`;
 const previous=renderInspector;
 renderInspector=function(){
  const result=previous.apply(this,arguments),item=target(),panel=$('inspector')?.querySelector('[data-panel="design"]');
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
  const refresh=()=>modes.forEach(mode=>{const color=controls.find(e=>e.dataset.pageStyle===mode.dataset.pageBackground);if(color)color.disabled=!mode.checked;});
  modes.forEach(control=>{control.addEventListener('change',refresh);control.addEventListener('input',refresh);});refresh();
  registerInspectorSaveButton(button);
  button.onclick=()=>{
   if(button.disabled)return;
   const values=Object.fromEntries(controls.map(e=>[e.dataset.pageStyle,e.type==='number'||e.dataset.pageStyle==='fontWeight'?Number(e.value):e.value]));
   modes.forEach(mode=>{if(!mode.checked)values[mode.dataset.pageBackground]='transparent';});
   for(const key of ['titleBackground','contentBackground','monthBackground','containerBackground'])if(values[key]&&!/^(#[0-9a-f]{3,8}|transparent)$/i.test(values[key])){showEditorToast('배경색은 #RRGGBB 또는 transparent로 입력해 주세요.');return;}
   const apply=item=>{if(yearly){item.scheduleLayoutType=values.yearScheduleLayout;delete values.yearScheduleLayout;values.scheduleMonthNotes=Object.fromEntries(notes.map(n=>[n.dataset.scheduleNote,n.value]));}item.style={...item.style,...values};if(values.fontSize!==undefined){item.fontSize=values.fontSize;item.minFontSize=Math.min(item.minFontSize||values.fontSize,values.fontSize);}};
   if(sourceElement())changeElement(apply);else change(()=>apply(item));
  };
  return result;
 };
})();


