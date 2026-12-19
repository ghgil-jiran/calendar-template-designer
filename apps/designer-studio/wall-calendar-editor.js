/* Wall-specific inspector. Appearance and data choices remain separate. */
(()=>{'use strict';const $=id=>document.getElementById(id),api=window.ACDLWallCalendar,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const flags=[['includeSchoolEvents','학교 일정'],['includeHolidays','공휴일'],['includeAnniversaries','기념일'],['includeSolarTerms','24절기'],['includeLunar','음력']];
 const numbers={titlePt:'월 제목 (pt)',weekdayPt:'요일 (pt)',datePt:'날짜 숫자 크기 (pt)',referencePt:'날짜 칸 · 공휴일·기념일 등 (pt)',eventPt:'날짜 칸 · 학교 일정 (pt)',listLineHeight:'목록 줄 높이 (px)',listPaddingTop:'위 (mm)',listPaddingRight:'오른쪽 (mm)',listPaddingBottom:'아래 (mm)',listPaddingLeft:'왼쪽 (mm)',listPt:'목록 · 전체 글자 (pt)',columnGapMm:'가로 간격 (mm)',rowGapMm:'세로 간격 (mm)',paddingMm:'월 안쪽 여백 (mm)',lineMm:'격자 두께 (mm)',listPercent:'하단 목록 기본 높이 (%)',listWidthPercent:'오른쪽 목록 폭 (%)'};
 const choices={scheduleDisplayMode:['날짜 칸 일정 표시',[['legacy','기존 방식'],['bar','색상 막대'],['text','텍스트만'],['line','가는 선']]],rangeMode:['기간 일정 표현',[['repeat','날짜마다 제목 표시'],['bars','날짜를 잇는 연결 막대']]],rangeLabelMode:['기간 일정 제목',[['every','매주 표시'],['first','첫 구간에만 표시'],['continued','다음 구간에 계속 표시']]],gridStyle:['날짜 격자',[['none','무선'],['horizontal','가로선'],['horizontal-sides','가로선 + 양쪽 세로선'],['boxed','전체 격자']]],weekdayFormat:['요일 표시',[['short','일·월·화'],['full','일요일·월요일'],['english','SUN·MON·TUE']]],schedulePlacement:['학교 일정 위치',[['list','월별 목록'],['cells','날짜 칸'],['both','날짜 칸과 목록']]],referencePlacement:['공휴일·기념일 등 위치',[['list','월별 목록'],['cells','날짜 칸'],['hidden','표시하지 않음']]],referenceLayout:['날짜 칸의 부가정보 배치',[['below','날짜 아래'],['beside','날짜 옆'],['basic-1','기본형 1'],['basic-2','기본형 2']]],listPosition:['목록 배치',[['bottom','월력 아래'],['right','월력 오른쪽']]],listLayout:['목록 단 수',[['auto','자동 · 2단/3단 비교'],['one','1단'],['two','2단'],['three','3단']]],listGrouping:['목록 구분',[['separate','학교 일정 / 공휴일·기념일 구분'],['merged','날짜순 통합']]],monthFormat:['월 제목 형식',[['korean','3월'],['bilingual','3 MAR'],['center-english','숫자와 영문 · 가운데'],['split-english','숫자와 영문 · 양쪽'],['number','숫자만']]],titleStyle:['월 제목 배경',[['band','색상 띠'],['plain','배경 없음'],['underline','밑줄'],['rounded','둥근 띠'],['rounded-top','위쪽 모서리만 둥근 띠']]],dateAlign:['날짜 정렬',[['auto','자동 · 목록형 가운데 / 일정형 왼쪽'],['left','왼쪽'],['center','가운데'],['right','오른쪽']]]};
 const optionalColors={titleColor:'월 제목 글자색',titleNumberColor:'월 숫자 글자색',titleEnglishColor:'영문 월 글자색',titleYearColor:'내년 연도 글자색',weekdayColor:'요일 글자색',weekdayBackgroundColor:'요일 배경색',gridColor:'격자 선색'};
 const remembered=new Map();
 function check(id,title,description='',checked=false){return '<label class="wall-check-row"><input id="'+id+'" type="checkbox" '+(checked?'checked':'')+'><span class="wall-check-copy"><span class="wall-check-title">'+title+'</span>'+(description?'<span class="wall-check-description">'+description+'</span>':'')+'</span></label>';}

 function section(key,title,content,open=false){return '<details class="poster-inspector-section" data-wall-section="'+key+'" '+(open?'open':'')+'><summary>'+title+'</summary>'+content+'</details>';}
 function form(v,prefix,columns,canChangeArrangement=false,sample,arrangementField=''){const bounds=key=>api.fontBounds[key]||({columnGapMm:[0,15],rowGapMm:[0,15],paddingMm:[0,5],lineMm:[.01,1],listPercent:[15,50],listWidthPercent:[20,55],listLineHeight:[8,48],listPaddingTop:[0,15],listPaddingRight:[0,15],listPaddingBottom:[0,15],listPaddingLeft:[0,15]}[key]||[0,100]);const n=(key,value=v[key],hint='')=>'<label>'+numbers[key]+'<input id="'+prefix+key+'" type="number"'+(key==='eventPt'?' data-optional="true"':'')+' min="'+bounds(key)[0]+'" max="'+bounds(key)[1]+'" step="'+(key==='lineMm'?'.01':'.1')+'" value="'+value+'" placeholder="'+esc(hint)+'"></label>',choice=key=>{const [label,options]=choices[key];return '<label>'+label+'<select id="'+prefix+key+'">'+options.map(([id,name])=>'<option value="'+id+'" '+(String(v[key])===String(id)?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';};
  const font=(key,label)=>'<label>'+label+'<select id="'+prefix+key+'"><option value="">공통 글꼴 사용</option>'+window.ACDLFontCatalog.choices(v[key]).map(name=>'<option'+(name===v[key]?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
  const color=key=>'<label>'+optionalColors[key]+'<select id="'+prefix+key+'Mode"><option value="">템플릿 색상 사용</option><option value="custom" '+(v[key]?'selected':'')+'>직접 지정</option></select></label><label data-wall-color="'+key+'">색상<input type="color" id="'+prefix+key+'" value="'+(v[key]||'#17202e')+'"></label>';
  const titlePart=(key,label)=>'<fieldset data-wall-title-part="'+key+'"><legend>'+label+'</legend>'+font('title'+key+'FontFamily',label+' 글꼴')+'<label>'+label+' 크기 (pt)<input type="number" data-optional="true" min="6" max="72" step="0.1" placeholder="'+(key==='Year'?'기본 크기 사용':'공통 크기 사용')+'" id="'+prefix+'title'+key+'Pt" value="'+(v['title'+key+'Pt']??'')+'"></label>'+color('title'+key+'Color')+'</fieldset>';
  const modeCards='<div class="schedule-style-options" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px" role="group" aria-label="일정 표시">'+[['bar','색상 막대'],['text','텍스트만'],['line','가는 선']].map(([mode,label])=>'<button type="button" class="action secondary" data-wall-mode="'+mode+'" aria-pressed="false">'+label+'</button>').join('')+'</div><div hidden>'+choice('scheduleDisplayMode')+'</div>';
  return section('layout','기본 구성','<label>적용 스타일<select id="'+prefix+'StylePreset">'+[['custom','사용자 설정'],...(canChangeArrangement?Object.entries(api.onePageStyles).map(([key,style])=>[key,style.label]):[]),['basic-1-1','기본형 1-1 · 아래 목록'],['basic-1-2','기본형 1-2 · 오른쪽 목록'],['basic-2-1','기본형 2-1 · 아래 목록'],['basic-2-2','기본형 2-2 · 오른쪽 목록'],['minimal','간결형 · 날짜와 하단 목록'],['grid','격자형 · 격자와 하단 목록'],['schedule','일정형 · 날짜 칸에 표시']].filter(([key])=>!['E','F'].includes(sample)||['custom','poster-bottom','poster-right'].includes(key)).map(([key,label])=>'<option value="'+key+'" '+(api.presetName(v,canChangeArrangement?columns:undefined)===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+choice('schedulePlacement')+choice('referencePlacement')+choice('listPosition')+arrangementField+'<p class="hint">스타일은 표시 형태만 바꿉니다. 연결 연월·일정 데이터·포함 정보·개체 배치는 유지됩니다.</p>',true)+'<p id="'+prefix+'SmallTypeHint" class="wall-small-type-hint" role="status"></p>'+
  section('dates','월 제목·요일·날짜',
   '<fieldset><legend>월 제목</legend>'+choice('monthFormat')+choice('titleStyle')+n('titlePt')+font('titleFontFamily','공통 글꼴')+color('titleColor')+
   titlePart('Number','월 숫자')+titlePart('English','영문 월명')+titlePart('Year','내년 연도')+'</fieldset>'+
   '<fieldset><legend>요일</legend>'+check(prefix+'showWeekdays','요일 표시','날짜 위에 요일을 표시합니다.',v.showWeekdays)+choice('weekdayFormat')+n('weekdayPt')+font('weekdayFontFamily','요일 글꼴')+color('weekdayColor')+color('weekdayBackgroundColor')+'</fieldset>'+
   '<fieldset><legend>날짜</legend>'+n('datePt')+choice('dateAlign')+'</fieldset>')+
  section('cell-info','날짜 칸 정보·일정',check(prefix+'cellAutoFit','날짜 칸 일정 자동 맞춤','일정 행간과 글자 크기를 조정합니다. 최소 3pt입니다.',v.cellAutoFit)+'<p id="'+prefix+'SizeHint" class="hint"></p><div data-wall-field="school">'+modeCards+n('eventPt',v.schedulePt??(v.autoSchedulePt==null?v.eventPt:''),v.autoSchedulePt==null?'':'자동 ('+v.autoSchedulePt+')')+check(prefix+'cellScheduleBullet','일정 앞 불릿 표시','',v.scheduleBullet)+'<label>일정 영역 높이 (px)<input id="'+prefix+'scheduleBarHeight" type="number" data-optional="true" min="1" max="24" placeholder="'+(v.autoScheduleHeight==null?'자동':'자동 ('+v.autoScheduleHeight+')')+'" step="0.1" value="'+(v.scheduleBarHeight??'')+'"></label>'+check(prefix+'scheduleRangeEachDay','기간 일정을 날짜마다 표시','',v.scheduleRangeEachDay)+check(prefix+'scheduleJoinText','텍스트 일정을 한 줄로 연결','',v.scheduleJoinText)+'<div data-wall-field="legacy-range">'+choice('rangeMode')+'</div>'+choice('rangeLabelMode')+'</div><div data-wall-field="references">'+choice('referenceLayout')+n('referencePt')+'</div>',true)+
  section('list','월별 일정 목록',check(prefix+'listAutoFit','월별 일정 목록 자동 맞춤','단 수를 직접 지정하면 글자와 행간을 맞춥니다. 단 수가 자동이면 글자 크기와 줄 높이를 유지합니다.',v.listAutoFit)+choice('listLayout')+font('listFontFamily','목록 글꼴')+n('listPt')+n('listLineHeight')+'<fieldset><legend>목록 안쪽 여백</legend><div class="grid2">'+['Top','Right','Bottom','Left'].map(side=>n('listPadding'+side)).join('')+'</div></fieldset>'+'<div data-wall-field="bottom-list">'+n('listPercent')+'</div><div data-wall-field="right-list">'+n('listWidthPercent')+'</div>'+choice('listGrouping')+check(prefix+'listColumnColors','단 구분선 표시','',v.listColumnColors)+check(prefix+'scheduleBullet','일정 앞 불릿 표시','',v.scheduleBullet)+check(prefix+'listHolidays','공휴일 표시','',v.includeHolidays))+
  section('grid','격자·간격',choice('gridStyle')+color('gridColor')+'<div class="grid2">'+n('lineMm')+n('paddingMm')+'</div>'+(prefix==='ctpWall'?gapFields(v,prefix):''))+
  section('fonts','글꼴·색상','<label>일정 자간 (em)<input type="number" id="'+prefix+'scheduleTracking" min="-0.1" max="0.2" step="0.01" value="'+(v.scheduleTracking??0)+'"></label><label>공통 글꼴<select id="'+prefix+'fontFamily">'+window.ACDLFontCatalog.choices(v.fontFamily).map(font=>'<option'+(font===v.fontFamily?' selected':'')+'>'+esc(font)+'</option>').join('')+'</select></label><div class="grid2">'+[['dateColor','평일','#17202e'],['sunday','일요일·공휴일','#d92d20'],['saturday','토요일','#175cd3']].map(([key,label,fallback])=>'<label>'+label+'<input type="color" id="'+prefix+key+'" value="'+esc(v[key]||fallback)+'"></label>').join('')+'</div><p class="hint">공공 정보 종류별 색상은 탁상형과 같은 공통 색상 설정을 사용합니다.</p>')+
  section('information','표시할 정보 · 모든 월 공통',flags.map(([k,label])=>check(prefix+k,label,'',v[k])).join('')+'<p class="hint">모든 월에 함께 적용합니다. 음력은 기존 달력과 동일한 자료·표시 기준을 사용합니다.</p>');
 }
 function gapFields(v,prefix){return '<div class="grid2">'+[['columnGapMm','가로 간격'],['rowGapMm','세로 간격']].map(([key,label])=>'<label>'+label+' (mm)<input id="'+prefix+key+'" type="number" min="0" max="15" step="any" value="'+v[key]+'"></label>').join('')+'</div>';}
 const dividerAxes=[['column','세로'],['row','가로']];
 function dividerFields(v){
  return dividerAxes.map(([axis,label])=>{
   const key=axis+'Divider',id='wall'+axis[0].toUpperCase()+axis.slice(1)+'Divider';
   const enabled=v[key+'Enabled']??(axis==='column'&&v[key+'Mm']>0&&v[key+'Opacity']>0);
   return '<fieldset><legend>월력 '+label+' 구분선</legend><label>표시<select id="'+id+'Enabled"><option value="true" '+(enabled?'selected':'')+'>표시함</option><option value="false" '+(!enabled?'selected':'')+'>표시하지 않음</option></select></label>'+
    '<label>색상<input id="'+id+'Color" type="color" value="'+v[key+'Color']+'"></label><div class="grid2"><label>두께 (mm)<input id="'+id+'Mm" type="number" min="0" max="2" step=".01" value="'+v[key+'Mm']+'"></label>'+
    '<label>불투명도 (%)<input id="'+id+'Opacity" type="number" min="0" max="100" step="any" value="'+v[key+'Opacity']+'"></label></div>'+
    '<label>선 종류<select id="'+id+'Style">'+[['solid','실선'],['dotted','점선'],['dashed','파선']].map(([value,name])=>'<option value="'+value+'" '+(v[key+'Style']===value?'selected':'')+'>'+name+'</option>').join('')+'</select></label></fieldset>';
  }).join('');
 }
 function read(prefix,base={}){const v={...base};for(const key of Object.keys(numbers)){const input=$(prefix+key);if(input)v[key]=Number(input.value);}for(const key of Object.keys(choices))v[key]=key==='listColumns'?Number($(prefix+key).value):$(prefix+key).value;v.showWeekdays=$(prefix+'showWeekdays').checked;v.scheduleBarHeight=Number($(prefix+'scheduleBarHeight').value)||undefined;for(const key of ['listColumnColors','scheduleBullet','scheduleRangeEachDay','scheduleJoinText'])v[key]=$(prefix+key).checked;const eventSize=$(prefix+'eventPt');if(base.autoSchedulePt!=null||base.schedulePt!=null){v.eventPt=base.eventPt;v.schedulePt=eventSize.value===''?undefined:Number(eventSize.value);}else if(eventSize.value==='')v.eventPt=base.eventPt;v.cellAutoFit=$(prefix+'cellAutoFit').checked;v.listAutoFit=$(prefix+'listAutoFit').checked;v.scheduleTracking=Number($(prefix+'scheduleTracking').value);for(const [key] of flags)v[key]=$(prefix+key).checked;for(const k of ['fontFamily','titleFontFamily','titleNumberFontFamily','titleEnglishFontFamily','titleYearFontFamily','weekdayFontFamily','listFontFamily','dateColor','sunday','saturday'])v[k]=$(prefix+k).value;for(const key of Object.keys(optionalColors))v[key]=$(prefix+key+'Mode').value==='custom'?$(prefix+key).value:undefined;for(const key of ['titleNumberPt','titleEnglishPt','titleYearPt'])v[key]=$(prefix+key).value||undefined;if(prefix==='wall')for(const [axis] of dividerAxes){
  const key=axis+'Divider',id='wall'+axis[0].toUpperCase()+axis.slice(1)+'Divider';
  v[key+'Enabled']=$(id+'Enabled').value==='true';
  v[key+'Color']=$(id+'Color').value;
  v[key+'Mm']=Number($(id+'Mm').value);
  v[key+'Opacity']=$(id+'Opacity').value===''?base[key+'Opacity']:Number($(id+'Opacity').value);
  v[key+'Style']=$(id+'Style').value;
 }return api.normalize(v);}
 function wire(prefix,host,stateKey,{sample,transition=true}={}){const sync=()=>{const school=$(prefix+'includeSchoolEvents').checked,publicInfo=flags.slice(1).some(([key])=>$(prefix+key).checked),schedule=$(prefix+'schedulePlacement').value,reference=$(prefix+'referencePlacement').value,event=school&&schedule!=='list',refs=publicInfo&&reference==='cells',list=(school&&schedule!=='cells')||(publicInfo&&reference==='list');for(const [key,active] of [['eventPt',event],['referencePt',refs],['listPt',list],['listFontFamily',list],['listPosition',list],['referenceLayout',refs],['listPercent',list],['listLayout',list],['listGrouping',list],['rangeMode',event],['rangeLabelMode',event&&$(prefix+'rangeMode').value==='bars'],['weekdayPt',$(prefix+'showWeekdays').checked],['weekdayFormat',$(prefix+'showWeekdays').checked]])$(prefix+key).disabled=!active;
  host.querySelector('[data-wall-title-part="English"]').hidden=!['bilingual','center-english','split-english'].includes($(prefix+'monthFormat').value);
  host.querySelector('[data-wall-title-part="Year"]').hidden=!transition;
  for(const key of Object.keys(optionalColors))host.querySelector('[data-wall-color="'+key+'"]').hidden=$(prefix+key+'Mode').value!=='custom';
  const mode=$(prefix+'scheduleDisplayMode').value, textOnly=mode==='text';
  const cellSection=host.querySelector('[data-wall-section="cell-info"]');
  cellSection.querySelectorAll('input,select,button').forEach(control=>{control.disabled=!(event||refs);});
  cellSection.querySelectorAll('[data-wall-field="school"] input,[data-wall-field="school"] select,[data-wall-mode]').forEach(control=>{control.disabled=!event;});
  cellSection.querySelectorAll('[data-wall-field="references"] input,[data-wall-field="references"] select').forEach(control=>{control.disabled=!refs;});
  for(const key of ['scheduleRangeEachDay','scheduleJoinText']){const control=$(prefix+key);control.disabled=!event||!textOnly;control.closest('label').hidden=!textOnly;}
  $(prefix+'rangeLabelMode').disabled=!event||!(mode==='bar'||mode==='line'||mode==='legacy'&&$(prefix+'rangeMode').value==='bars');
  cellSection.querySelector('[data-wall-field="legacy-range"]').hidden=mode!=='legacy';
  $(prefix+'scheduleBarHeight').parentElement.firstChild.textContent=textOnly?'일정 줄 높이 (px)':'일정 영역 높이 (px)';
  const activeMode=mode==='legacy'?($(prefix+'rangeMode').value==='bars'?'bar':'text'):mode;
  for(const button of host.querySelectorAll('[data-wall-mode]')){button.setAttribute('aria-pressed',String(button.dataset.wallMode===activeMode));button.style.outline=button.dataset.wallMode===activeMode?'2px solid currentColor':'';}
  const listSection=host.querySelector('[data-wall-section="list"]');
  if(sample){
   const lists=sample==='E'||sample==='F';
   for(const key of ['schedulePlacement',...(lists?['referencePlacement']:['StylePreset','listPosition'])])$(prefix+key).closest('label').hidden=true;
   if(!lists)listSection.hidden=!list;
   if(lists)cellSection.hidden=!(event||refs);
   if(sample==='G'&&prefix==='wallMonth'){
    for(const key of ['cellAutoFit','cellScheduleBullet','scheduleBullet','scheduleRangeEachDay','scheduleJoinText','rangeLabelMode','referenceLayout'])$(prefix+key).closest('label').hidden=true;
    for(const node of host.querySelectorAll('[data-wall-mode]'))node.parentElement.hidden=true;
    cellSection.querySelector('[data-wall-field="legacy-range"]').hidden=true;
    $(prefix+'scheduleTracking').closest('label').hidden=true;
   }
  }
  listSection.querySelectorAll('input,select').forEach(control=>{control.disabled=!list;});
  $(prefix+'listAutoFit').disabled=!list||$(prefix+'listLayout').value==='auto';
  $(prefix+'listPosition').disabled=!list&&!['E','F'].includes(sample);
  const right=$(prefix+'listPosition').value==='right';
  listSection.querySelector('[data-wall-field="bottom-list"]').hidden=prefix==='wallMonth'||right;
  listSection.querySelector('[data-wall-field="right-list"]').hidden=prefix==='wallMonth'||!right;
  $(prefix+'SizeHint').textContent='실제 인쇄 크기(pt)입니다. 자동 맞춤을 켜면 날짜 칸의 일반 일정에 적용됩니다.';
  const small=[['eventPt',event,'학교 일정'],['referencePt',refs,'공공 정보'],['listPt',list,'하단 목록']].filter(([key,active])=>active&&Number($(prefix+key).value)<6).map(([, ,label])=>label);$(prefix+'SmallTypeHint').textContent=small.length?small.join(' · ')+': 6pt 미만의 작은 글씨입니다. 실제 크기로 출력해 확인해 주세요. 저장과 적용은 가능합니다.':'';
 };
 for(const [canonical,mirror] of [['scheduleBullet','cellScheduleBullet'],['includeHolidays','listHolidays']]){
  const first=$(prefix+canonical),second=$(prefix+mirror);
  first.addEventListener('change',()=>{second.checked=first.checked;sync();});
  second.addEventListener('change',()=>{first.checked=second.checked;sync();});
 }
 for(const button of host.querySelectorAll('[data-wall-mode]'))button.onclick=()=>{const field=$(prefix+'scheduleDisplayMode');field.value=button.dataset.wallMode;field.dispatchEvent(new Event('change',{bubbles:true}));};for(const key of ['listPt','listFontFamily','listPercent','listWidthPercent','listLineHeight','listPaddingTop','listPaddingRight','listPaddingBottom','listPaddingLeft','listLayout','listPosition','listGrouping','listColumnColors','scheduleTracking']){for(const event of ['input','change'])$(prefix+key).addEventListener(event,()=>{const fit=$(prefix+'listAutoFit');fit.checked=false;fit.dataset.manualListEdit='true';});}for(const key of ['monthFormat',...Object.keys(optionalColors).map(key=>key+'Mode'),'schedulePlacement','referencePlacement','scheduleDisplayMode','rangeMode','listPosition','listLayout','showWeekdays','eventPt','referencePt','listPt',...flags.map(([key])=>key)]){for(const event of ['change','input'])$(prefix+key).addEventListener(event,sync);}sync();$(prefix+'StylePreset').onchange=()=>{const key=$(prefix+'StylePreset').value;if(!api.presets[key])return;const arrangement=api.onePageStyles[key],columns=$('wallColumns');if(arrangement&&columns&&!columns.disabled){columns.value=String(arrangement.columns);columns.dispatchEvent(new Event('change',{bubbles:true}));}for(const [field,val] of Object.entries(api.presets[key])){const input=$(prefix+field);if(!input)continue;if(typeof val==='boolean')input.checked=val;else input.value=val;input.dispatchEvent(new Event('change',{bubbles:true}));}sync();};host.querySelectorAll('[data-wall-section]').forEach(el=>{const key=stateKey+':'+el.dataset.wallSection;if(remembered.has(key))el.open=remembered.get(key);el.ontoggle=()=>remembered.set(key,el.open);});}
 let typeDefaults;
 function renderType(type){typeDefaults=type.wallCalendarDefaults;const section=document.createElement('section');section.className='type-setting-card';section.innerHTML='<h4>벽보형 · 전체 월력 기본 구성</h4><p>새 템플릿의 기본값입니다. 기존 템플릿은 전체 월력에서 적용합니다.</p>'+form(api.normalize(type.wallCalendarDefaults),'ctpWall');$('typeDetailPanel')?.querySelector('.type-detail-grid')?.append(section);wire('ctpWall',section,'type:'+type.id);}
 window.ACDLWallCalendarEditor={renderType,readType:()=>read('ctpWall',typeDefaults)};
 function renderObjectSharing(item,panel){
  const sharing=window.ACDLSharedMiniCalendar;if(project?.productType?.category!=='poster'||!panel||!sharing.posterPlacementKey(item))return;
  const pageId=selectedPage().id,style=sharing.posterSharingState(project,pageId,item,'style'),layout=sharing.posterSharingState(project,pageId,item,'layout'),region=sharing.posterObjectRegion(item),group=region?sharing.posterRegionState(project,pageId,region):null;if(!style.pages&&!group?.items)return;
  const host=document.createElement('section');host.className='section poster-object-sharing';host.innerHTML='<strong>다른 페이지에 공통 적용</strong><p class="hint">현재 개체의 변경사항을 먼저 저장하세요. 적용 후 템플릿 저장까지 해주세요.</p><button type="button" id="wallShareObjectBoth" class="action" '+(!(style.changed||layout.changed)?'disabled':'')+'>선택 개체 · 스타일·배치 함께 적용</button><button type="button" id="wallShareObjectStyle" class="action secondary" '+(!style.changed?'disabled':'')+'>스타일만 적용'+(!style.changed?' · 동일함':'')+'</button><button type="button" id="wallShareObjectLayout" class="action secondary" '+(!layout.changed?'disabled':'')+'>위치·크기만 적용'+(!layout.changed?' · 동일함':'')+'</button>'+(group?'<hr><strong>'+(region==='footer'?'하단 학교 정보 전체':'상단 제목·학교 정보 전체')+'</strong><p class="hint">현재 페이지의 '+group.items+'개 개체의 스타일·위치·크기를 다른 페이지에 함께 적용합니다.</p><button type="button" id="wallShareObjectRegion" class="action" '+(!group.changed||group.missing?'disabled':'')+'>'+(region==='footer'?'하단 정보 전체 적용':'상단 정보 전체 적용')+'</button>'+(group.missing?'<p role="alert">대응 개체 누락 또는 중복 '+group.missing+'곳이 있어 전체 적용을 중단합니다.</p>':''):'')+'<p class="hint">배경·월 연결·페이지 번호·각 페이지의 내용은 유지됩니다.</p>';panel.append(host);
  for(const [id,kind] of [['wallShareObjectStyle','style'],['wallShareObjectLayout','layout'],['wallShareObjectBoth','both'],['wallShareObjectRegion','region']]){const button=$(id);if(!button)continue;button.onclick=()=>{if(inspectorDirty){window.showEditorToast?.('현재 개체의 변경사항을 먼저 저장한 뒤 공통 적용하세요.');return;}const current=sourceElement();if(!current||selectedPage().id!==pageId)return;const state=kind==='region'?sharing.posterRegionState(project,pageId,region):null;if(state?.missing){window.showEditorToast?.('대응 개체가 없거나 중복되어 전체 적용을 중단했습니다.');return;}change(()=>{if(kind==='region')sharing.applyPosterRegion(project,pageId,region);else sharing.applyPosterAppearance(project,pageId,current,kind==='both'?{style:true,layout:true}:{[kind]:true});});const after=kind==='region'?sharing.posterRegionState(project,pageId,region):kind==='both'?{changed:sharing.posterSharingState(project,pageId,current,'style').changed+sharing.posterSharingState(project,pageId,current,'layout').changed}:sharing.posterSharingState(project,pageId,current,kind);window.showEditorToast?.(after.changed?'적용 후 다른 값이 남아 있습니다. 개체 연결과 자동 크기 설정을 확인해 주세요.':'다른 페이지에 적용했습니다. 템플릿을 저장해 주세요.');};}
 }
 let selection=null;
 const originalPointer=typeof startElementPointer==='function'?startElementPointer:null;
 if(originalPointer)startElementPointer=function(event,box=event.currentTarget,controls){
  if(event.button===0&&!event.target.dataset.handle&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey){
   if(box.querySelector('.academic-poster-grid')){
    if(!confirmDiscardInspectorChanges())return;
    selection={pageId:selectedPage().id,itemId:box.dataset.elementId,scope:box.dataset.scope,month:event.target.closest('[data-poster-month]')?.dataset.posterMonth};
    inspectorDirty=false;
   }
  }
  return originalPointer.call(this,event,box,controls);
 };

 function displaySettings(item,month){
  const value=api.resolve(item,project,month);
  value.scheduleDisplayMode??=Number(item.monthCount)===6&&value.schedulePlacement==='cells'&&value.rangeMode!=='bars'?'text':'legacy';
  value.cellAutoFit??=value.scheduleDisplayMode==='text';
  return value;
 }

 const commonOnly=new Set(['schedulePlacement','referencePlacement','listPosition','listPercent','listWidthPercent',...flags.map(([key])=>key)]);
 const original=renderInspector;
 renderInspector=function(){
  const result=original.apply(this,arguments),item=sourceElement(),panel=$('inspector')?.querySelector('[data-panel="design"]');
  const add=document.querySelector('[data-widget-add="year-calendar"] strong');
  if(add)add.textContent=project?.productType?.category==='poster'?'전체 월력':'연간 월력';
  if(!item?.academicPoster||!panel){selection=null;if(item)renderObjectSharing(item,panel);return result;}
  const selectedScope=typeof selectedElementScope==='undefined'?null:selectedElementScope;
  const page=selectedPage(),months=window.ACDLSharedMiniCalendar.resolveAnnualCalendar(item,page,{year:project.settings.year,startMonth:project.settings.startMonth,weekStart:project.settings.weekStart})?.months||[];
  const monthKey=m=>m.year+'-'+String(m.month).padStart(2,'0');
  if(selection&&(selection.pageId!==page.id||selection.itemId!==item.id||selection.scope!==selectedScope))selection=null;
  const selected=months.find(m=>monthKey(m)===selection?.month);
  const common=displaySettings(item),geometry=api.geometry(project,item,common);
  const columns=[...new Set([...(Number(item.monthCount)===6?[2,3]:[2,3,4]),geometry.columns])].sort((a,b)=>a-b);
  const sample=api.sampleType(project);
  const type=sample==='G'?'G · 2페이지 · 날짜 칸 일정':sample?sample+' · '+(common.listPosition==='right'?'오른쪽':'하단')+' 일정 목록':'전체 월력';
  const local=selected?displaySettings(item,selected.month):null;
  const sharing=project.book.pageInstances.length>1?check('wallAllPages','양면에 적용','변경한 공통 항목을 양면에 적용합니다.'):'';
  const monthForm=selected?'<div class="inspector-group" id="wallMonthFields"><h4>'+selected.year+'년 '+selected.month+'월 설정</h4>'+
   form(local,'wallMonth',geometry.columns,false,sample)+
   '<button type="button" class="action secondary" id="wallResetMonth">이 월의 개별 설정 초기화</button><button type="button" class="action" id="wallMonthApply">선택 월 설정 적용</button></div>':'';
  panel.innerHTML='<section class="section" data-wall-profile="'+(sample||'')+'"><strong>벽보형 '+type+'</strong>'+
   '<p class="hint">'+geometry.columns+'열 × '+geometry.rows+'행 · 월 영역 '+geometry.monthWidth.toFixed(1)+' × '+geometry.monthHeight.toFixed(1)+'mm · 날짜 칸 폭 '+geometry.dayWidth.toFixed(1)+'mm</p>'+
   '<div class="inspector-group" id="wallCommonFields"><h4>월력 공통 설정</h4>'+
   form(common,'wall',item.columns,project.book.pageInstances.length===1&&Number(item.monthCount)===12,sample,
    ['E','F'].includes(sample)?'<input type="hidden" id="wallColumns" value="'+geometry.columns+'">':
    sample==='G'?'<p>'+geometry.columns+'열 × '+geometry.rows+'행</p><input type="hidden" id="wallColumns" value="'+geometry.columns+'">':
    '<label>배열<select id="wallColumns">'+columns.map(c=>'<option value="'+c+'" '+(geometry.columns===c?'selected':'')+'>'+c+'열 × '+Math.ceil(item.monthCount/c)+'행</option>').join('')+'</select></label>')+
   section('columns','월 간격·구분선',gapFields(common,'wall')+dividerFields(common))+
   section('sharing','적용 범위·공간 검사',sharing+check('wallResetMonths','월별 개별 설정 초기화')+'<button type="button" id="wallCheck" class="action secondary">공간 부족 확인</button><p id="wallStatus" role="status"></p>')+
   '<p id="wallOverrideNotice" class="hint" role="status"></p><button type="button" id="wallApply" class="action">공통 설정 적용</button></div>'+
   '<label>편집할 월<select id="wallMonthScope"><option value="">공통 설정만 보기</option>'+months.map(m=>'<option value="'+monthKey(m)+'" '+(m===selected?'selected':'')+'>'+m.year+'년 '+m.month+'월</option>').join('')+'</select></label>'+monthForm+'</section>';

  const commonHost=$('wallCommonFields');
  wire('wall',commonHost,'common:'+item.id,{sample});
  for(const [axis] of dividerAxes){
   const id='wall'+axis[0].toUpperCase()+axis.slice(1)+'Divider';
   $(id+'Enabled').addEventListener('change',()=>{
    if($(id+'Enabled').value!=='true')return;
    if(Number($(id+'Mm').value)===0)$(id+'Mm').value='.3';
    if(Number($(id+'Opacity').value)===0)$(id+'Opacity').value='100';
   });
  }
  const initial=read('wall',common);
  const commonChanges=()=>{
   const value=read('wall',common);
   return {value,changedSettings:Object.keys({...initial,...value}).filter(key=>initial[key]!==value[key]),
    allPages:$('wallAllPages')?.checked||false,resetMonths:$('wallResetMonths').checked,newColumns:Number($('wallColumns').value)};
  };
  const explainOverrides=()=>{
   const {allPages,resetMonths,changedSettings,newColumns}=commonChanges();
   const candidates=allPages?[...Object.values(project.template.masterElements||{}),...Object.values(project.book.elementsByPage||{})].flat().filter(e=>e.academicPoster):[item];
   const months=candidates.reduce((count,e)=>count+Object.values(e.wallMonthOverrides||{}).filter(value=>Object.keys(value).length>0).length,0);
   $('wallOverrideNotice').textContent=!months?'':resetMonths
    ?'초기화를 적용하면 선택한 범위의 월별 개별 설정이 지워지고 공통값으로 바뀝니다.'
    :changedSettings.length||newColumns!==geometry.columns
     ?'공통 변경은 개별값이 없는 항목에 적용됩니다. 개별값은 유지되며, 배열·간격이나 표시 방식에 따라 개별 설정한 월의 배치와 표시가 달라질 수 있습니다.'
     :'개별 설정이 있는 월 '+months+'개 · 공통 변경 시 개별값은 유지됩니다.';
  };
  commonHost.addEventListener('input',explainOverrides);
  commonHost.addEventListener('change',explainOverrides);
  explainOverrides();
  $('wallApply').onclick=()=>change(()=>{
   const {value,changedSettings,allPages,resetMonths,newColumns}=commonChanges();
   api.apply(project,item,value,{allPages,columns:newColumns===geometry.columns?null:newColumns,resetMonths,changedSettings});
   for(const [key] of flags)if(changedSettings.includes(key))(project.settings.calendarData||={})[key]=value[key];
  });
  $('wallMonthScope').onchange=()=>{
   if(!confirmDiscardInspectorChanges()){$('wallMonthScope').value=selected?monthKey(selected):'';return;}
   inspectorDirty=false;
   selection={pageId:page.id,itemId:item.id,scope:selectedScope,month:$('wallMonthScope').value};
   renderInspector();
  };
  if(selected){
   const host=$('wallMonthFields');
   wire('wallMonth',host,'month:'+item.id,{sample,transition:selected.transition});
   for(const key of ['layout','information'])host.querySelector('[data-wall-section="'+key+'"]').hidden=true;
   const before=read('wallMonth',local);
   const reset=$('wallResetMonth');
   reset.disabled=!item.wallMonthOverrides?.[selected.month];
   reset.onclick=()=>{if(confirmDiscardInspectorChanges())change(()=>{delete item.wallMonthOverrides[selected.month];});};
   $('wallMonthApply').onclick=()=>change(()=>{
    const value=read('wallMonth',local);
    const changedSettings=Object.keys({...before,...value}).filter(key=>!commonOnly.has(key)&&!(sample==='G'&&api.isGCommonSetting(key))&&(selected.transition||!key.startsWith('titleYear'))&&before[key]!==value[key]);
    api.apply(project,item,value,{month:selected.month,changedSettings});
   });
  }
  $('wallCheck').onclick=()=>{
   const issues=api.inspect($('page'));
   $('wallStatus').textContent=issues.length?'공간 부족 '+issues.length+'곳: '+issues.slice(0,5).map(i=>(i.date||i.month)+' '+({list:'목록',day:'날짜 칸',month:'월력',range:'기간 일정'}[i.region]||i.region)).join(', '):'현재 화면에서 넘침이 없습니다.';
  };
  inspectorTracked=inspectorTracked.filter(entry=>entry.button.isConnected);
  registerInspectorSaveButton($('wallApply'));
  if(selected)registerInspectorSaveButton($('wallMonthApply'));
  return result;
 };
})();
