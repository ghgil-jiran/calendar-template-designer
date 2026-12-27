(()=>{
 const model=window.ACDLMonthlyStyleSettings,escape=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fields=[['color','강조색','fallback'],['accent','보조색','accentFallback'],['background','배경색','backgroundFallback']];
 const host=document.querySelector('[data-resource-content="colors"]');
 if(host){
  const panel=document.createElement('section');panel.className='settings-card';panel.id='monthlyStyleSettings';host.append(panel);let initial='';
  function refresh(){if(!project)return;const rows=model.rows(project);panel.hidden=!rows.length;if(!rows.length)return;
   panel.innerHTML='<h4>월별 색상 테마</h4><p>각 월의 강조색·보조색·배경색입니다. 개체에서 연결한 색상만 자동으로 바뀝니다. 빈 값은 기본 색상을 사용합니다.</p><div class="monthly-theme-table"><div class="monthly-theme-row"><strong>월</strong>'+fields.map(([,label])=>'<strong>'+label+'</strong>').join('')+'</div>'+rows.map(r=>'<div class="monthly-theme-row"><strong>'+r.year+'년 '+r.month+'월</strong>'+fields.map(([key,label,fallback])=>`<div class="monthly-theme-cell"><input type="color" data-month-picker aria-label="${r.month}월 ${label} 색상 선택" value="${escape(r[key]||r[fallback])}"><input data-month-style="${escape(r.key)}" data-month-field="${key}" value="${escape(r[key])}" placeholder="${escape(r[fallback])}" pattern="#[a-fA-F0-9]{6}" aria-label="${r.month}월 ${label}"></div>`).join('')+'</div>').join('')+'</div><button type="button" id="saveMonthlyStyles" disabled>월별 색상 적용</button><p id="monthlyStyleFeedback" role="status"></p>';
   const values=()=>rows.map(r=>Object.fromEntries([['key',r.key],...fields.map(([key])=>[key,panel.querySelector('[data-month-style="'+r.key+'"][data-month-field="'+key+'"]').value.trim()])]));
   initial=JSON.stringify(values());panel.oninput=e=>{const cell=e.target.closest('.monthly-theme-cell');if(cell){const picker=cell.querySelector('[data-month-picker]'),input=cell.querySelector('[data-month-style]');if(e.target===picker)input.value=picker.value;else if(/^#[a-f0-9]{6}$/i.test(input.value))picker.value=input.value;}panel.querySelector('button').disabled=JSON.stringify(values())===initial};
   panel.querySelector('button').onclick=()=>{try{const data=values();if(data.some(v=>fields.some(([key])=>v[key]&&!/^#[a-f0-9]{6}$/i.test(v[key]))))throw Error('색상은 #RRGGBB 형식으로 입력해 주세요.');snapshot();model.apply(project,data);markDirty();render();initial=JSON.stringify(data);panel.querySelector('button').disabled=true;panel.querySelector('#monthlyStyleFeedback').textContent='월별 색상을 적용했습니다. 템플릿 저장으로 확정해 주세요.';}catch(e){panel.querySelector('#monthlyStyleFeedback').textContent=e.message;}};
  }
  const original=switchResourcePage;switchResourcePage=function(key){const result=original.apply(this,arguments);if(key==='colors')refresh();return result};
 }
 const style=document.createElement('style');style.textContent='.monthly-theme-table{display:grid;gap:6px;margin:12px 0}.monthly-theme-row{display:grid;grid-template-columns:minmax(90px,.7fr) repeat(3,minmax(0,1fr));gap:8px;align-items:center}.monthly-theme-row>strong{font-size:12px}.monthly-theme-cell{display:flex;gap:5px;align-items:center}.monthly-theme-cell input[type=color]{width:30px;min-width:30px;height:32px;padding:2px}.monthly-theme-cell input[data-month-style]{width:100%;min-width:0}.monthly-color-link{display:grid;gap:4px;margin:4px 0 8px;font-size:12px}.monthly-color-link label{display:flex;gap:5px;align-items:center;font-size:12px}.monthly-color-link input[type=checkbox]{width:auto;min-width:0}.monthly-color-link .monthly-color-effective{display:flex;gap:6px;align-items:center;font-size:11px}.monthly-color-link [hidden]{display:none!important}.monthly-color-link .monthly-color-effective i{width:16px;height:16px;border:1px solid #aab2bf;border-radius:3px}';document.head.append(style);
 const mappings={elemColor:'color',elemBackgroundColor:'backgroundColor',elemStrokeColor:'strokeColor',graphicFill:'fill',graphicStroke:'stroke','month-number-color':'numberColor','month-year-color':'yearColor','month-english-color':'englishColor','month-text-color':'textColor'};
 function mount(){
  if(!project||!['monthly-front','monthly-back'].includes(selectedPage()?.role)||appMode!=='designer')return;
  const item=sourceElement(),s=item?.style||(monthTitleEditing?project.template.masters.calendar.calendarLayout?.monthTitle?.style:null)||{};
  for(const [id,key] of Object.entries(mappings)){
   const input=document.getElementById(id);if(!input||input.disabled||document.getElementById('monthly-link-'+id))continue;
   if(id.startsWith('graphic')&&!['shape','image-frame'].includes(item?.type))continue;
   const parent=input.closest('label');if(!parent)continue;
   const token=s.monthlyColorLinks?.[key],checked=['primary','accent','background'].includes(token);
   const wrap=document.createElement('div');wrap.style.minWidth='0';parent.before(wrap);wrap.append(parent);
   const control=document.createElement('div');control.className='monthly-color-link';control.dataset.monthlyColorProperty=key;
   control.innerHTML=`<label><input type="checkbox" id="monthly-link-${id}" ${checked?'checked':''}>월별 테마 색상 사용</label><select id="monthly-token-${id}" aria-label="연결할 월별 테마 색상"><option value="primary">강조색</option><option value="accent">보조색</option><option value="background">배경색</option></select><span class="monthly-color-effective"><i></i><span></span></span>`;
   wrap.append(control);const toggle=control.querySelector('input'),select=control.querySelector('select'),effective=control.querySelector('.monthly-color-effective');select.value=checked?token:'primary';
   const update=()=>{select.hidden=!toggle.checked;effective.hidden=!toggle.checked;input.disabled=toggle.checked;const color=window.ACDLPageObjectModel.monthlyColor(project,selectedPage(),select.value);effective.querySelector('i').style.background=color||'transparent';effective.querySelector('span').textContent=color||'';};toggle.addEventListener('change',update);select.addEventListener('change',update);update();
  }
 }
 function save(style){if(!style)return;const links={...style.monthlyColorLinks};for(const node of document.querySelectorAll('#inspector [data-monthly-color-property]')){const key=node.dataset.monthlyColorProperty;if(node.querySelector('input').checked)links[key]=node.querySelector('select').value;else delete links[key];}const clean=window.ACDLPageObjectModel.validMonthlyLinks(links);if(Object.keys(clean).length)style.monthlyColorLinks=clean;else delete style.monthlyColorLinks;}
 window.ACDLMonthlyColorUI=Object.freeze({mount,save});
})();
