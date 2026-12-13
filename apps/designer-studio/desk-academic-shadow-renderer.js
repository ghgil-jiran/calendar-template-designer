(function (root) {
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function imageSource(payload) {
    if (typeof payload === 'string') return payload;
    return payload?.image || payload?.src || '';
  }

  function pctStyle(frame) {
    if (!frame) return '';
    const values = [frame.x, frame.y, frame.width, frame.height];
    if (!values.every(Number.isFinite)) return '';
    return `left:${frame.x}%;top:${frame.y}%;width:${frame.width}%;height:${frame.height}%`;
  }

  function renderImage(object, className = '') {
    const source = imageSource(object.payload);
    if (!source) return `<div class="shadow-empty-image ${className}" data-empty-image="true"></div>`;
    const id=object.metadata?.frameType;
    if(id&&root.ACDLPhotoFrameModel)return `<div style="position:relative;width:100%;height:100%;overflow:hidden;clip-path:${root.ACDLPhotoFrameModel.clip(id)}"><img class="shadow-image ${className}" src="${escapeHtml(source)}" alt="" />${root.ACDLPhotoFrameModel.outline(id,object.style?.stroke,object.style?.strokeWidth??3)}</div>`;
    return `<img class="shadow-image ${className}" src="${escapeHtml(source)}" alt="" />`;
  }

  function renderCalendar(object) {
    const { year, month, gridRows = 5, importGrid, mini, numberLed } = object.payload || {};
    const cells = root.ACDLCalendarDomain.buildCalendarGrid(year, month, 'sunday', gridRows);
    const headers=numberLed?['SUN','MON','TUE','WED','THU','FRI','SAT']:WEEKDAYS;
    const weekdayFill=object.payload?.weekdayFill;
    const weekdayPaint=/^#[a-f0-9]{6}$/i.test(weekdayFill??'')?` style="background-color:${weekdayFill}"`:'';
    const heads = headers.map((name, index) => `<div class="shadow-calendar-head day-${index}"${weekdayPaint}>${name}</div>`).join('');
    const body = cells.map(cell => {
      const extra = cell.extra ? `<span class="shadow-calendar-extra">${cell.extra.day}</span>` : '';
      const adjacent = cell.month === Number(month) ? '' : ' is-adjacent';
      return `<div class="shadow-calendar-cell day-${cell.dow}${adjacent}" data-date="${cell.date}"><span>${importGrid && adjacent ? '' : cell.day}</span>${extra}</div>`;
    }).join('');
    if (object.contract?.version === 'desk-runtime-parity.v1') {
      return `<section class="shadow-monthly-calendar is-parity-layout" data-layout-contract="desk-runtime-parity.v1" data-calendar-rows="${gridRows}"><header style="${pctStyle(object.contract.headerFramePct)}"><small>ACADEMIC CALENDAR</small><h2>${year}년 ${month}월</h2></header><div class="shadow-calendar-weekdays" style="${pctStyle(object.contract.weekdayFramePct)}">${heads}</div><div class="shadow-calendar-grid" style="${pctStyle(object.contract.calendarFramePct)}">${body}</div></section>`;
    }
    if(importGrid) return `<section class="shadow-monthly-calendar theme-import-grid${mini?' theme-import-mini':''}${numberLed?' theme-import-number-grid':''}">${numberLed?`<span class="theme-import-month-watermark" aria-hidden="true">${month}</span>`:''}${mini?`<h2>${month}월</h2>`:''}<div class="shadow-calendar-grid">${heads}${body}</div></section>`;
    return `<section class="shadow-monthly-calendar" data-calendar-rows="${gridRows}"><h2>${year}년 ${month}월</h2><div class="shadow-calendar-grid">${heads}${body}</div></section>`;
  }

  function renderYearCalendar(object) {
    const { year, startMonth = 1, monthCount = 12 } = object.payload || {};
    const months = Array.from({ length: Number(monthCount) }, (_, offset) => {
      const date = new Date(Number(year), Number(startMonth) - 1 + offset, 1);
      const monthYear = date.getFullYear();
      const month = date.getMonth() + 1;
      const cells = root.ACDLCalendarDomain.buildCalendarGrid(monthYear, month, 'sunday', 5);
      const dates = cells.map(cell => `<span class="day-${cell.dow}${cell.month === month ? '' : ' is-adjacent'}">${cell.day}</span>`).join('');
      return `<section class="shadow-year-month"><h3>${String(month).padStart(2, '0')} <small>${monthYear}</small></h3><div>${WEEKDAYS.map(day => `<b>${day}</b>`).join('')}${dates}</div></section>`;
    }).join('');
    const contract = object.contract || {};
    if (contract.version === 'desk-runtime-parity.v1') {
      return `<section class="shadow-year-calendar is-parity-layout" data-layout-contract="desk-runtime-parity.v1"><p style="${pctStyle(contract.eyebrowFramePct)}">ACADEMIC CALENDAR</p><h2 style="${pctStyle(contract.titleFramePct)}">${year} 학사달력</h2><div class="shadow-year-grid" style="${pctStyle(contract.calendarFramePct)}">${months}</div></section>`;
    }
    return `<section class="shadow-year-calendar"><div class="shadow-year-grid">${months}</div></section>`;
  }

  function renderPhotoMemo(object) {
    const photo = object.contract?.children?.find(child => child.id === 'monthly-photo') || {};
    const memo = object.contract?.children?.find(child => child.id === 'monthly-memo') || {};
    const source = imageSource(photo.payload);
    const photoHtml = source
      ? `<img class="shadow-photo-memo-image" src="${escapeHtml(source)}" alt="" />`
      : '<div class="shadow-photo-memo-empty" data-screen-only="true"></div>';
    const lineCount = Math.max(1, Number(memo.lineCount || 7));
    const drawnLineCount = Math.max(0, Math.min(lineCount - 1, Number(memo.drawnLineCount || 6)));
    const rules = Array.from({ length: drawnLineCount }, (_, index) => {
      const y = ((index + 1) / lineCount) * 100;
      return `<i class="shadow-memo-rule" data-print-rule="true" style="top:${y}%"></i>`;
    }).join('');
    const lines = `<div class="shadow-memo-rules" data-print-memo-lines="true" aria-hidden="true">${rules}</div>`;
    const motto = memo.footer?.leftBinding || '';
    const site = memo.footer?.rightBinding || '';
    const exact = object.contract?.model === 'absolute-safe-area';
    return `<section class="shadow-photo-memo${exact ? ' is-parity-layout' : ''}" data-layout="${exact ? 'absolute-safe-area' : 'photo-1.7-memo-1'}"><div class="shadow-photo-area"${exact ? ` style="${pctStyle(photo.framePct)}"` : ''}>${photoHtml}</div><div class="shadow-memo-area"${exact ? ` style="${pctStyle(memo.framePct)}"` : ''}><header><strong>MEMO</strong><span>자유 기록 · Free Notes</span></header><div class="shadow-memo-lines">${lines}</div><footer><em>${escapeHtml(motto)}</em><span>${escapeHtml(site)}</span></footer></div></section>`;
  }

  function renderContactCard(object) {
    const values = object.payload || {};
    const fields = [
      ['교무실', values.academicPhone],
      ['행정실', values.adminPhone],
      ['FAX', values.fax],
      ['홈페이지', values.site]
    ].filter(([, value]) => value);
    if (!values.address && fields.length === 0 && object.metadata?.hideWhenAllEmpty) return '';
    const address = values.address ? `<p class="shadow-contact-address">${escapeHtml(values.address)}</p>` : '';
    const cells = fields.map(([label, value]) => `<div><small>${label}</small><strong>${escapeHtml(value)}</strong></div>`).join('');
    return `<section class="shadow-contact-card"><h3>CONTACT INFORMATION</h3>${address}<div class="shadow-contact-fields" style="--contact-columns:${fields.length || 1}">${cells}</div></section>`;
  }

  function renderDateStrip(object) {
    const {year, month, dateRows} = object.payload;
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const dates = Array.from({length:count}, (_, index) => {
      const day = index + 1;
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      return `<span class="day-${weekday}">${day}</span>`;
    });
    const rows = dateRows === 2 ? [dates.slice(0,16), dates.slice(16)] : [dates];
    return `<div class="shadow-date-strip">${rows.map(row => `<div>${row.join('')}</div>`).join('')}</div>`;
  }

  function renderCoverYear(object) {
    const style = object.yearStyle;
    const color = (value,fallback) => /^#[0-9a-f]{6}$/i.test(value ?? '') ? value : fallback;
    const ink=color(style.ink,'#23211e'),accent=color(style.accent,ink),paper=color(style.paper,'#fff');
    const year=escapeHtml(object.payload);
    const treatment=style.treatment;
    if(style.natural){
      const family=treatment==='serif'?'Georgia, serif':'system-ui, sans-serif';
      return `<svg viewBox="0 0 160 58" width="100%" height="100%" role="img" aria-label="${year}"><text x="80" y="44" text-anchor="middle" font-family="${family}" font-size="48" font-weight="${Number(style.weight)||800}" fill="${ink}">${year}</text></svg>`;
    }
    const align=style.align==='left'?'start':style.align==='right'?'end':'middle';
    const x=align==='start'?1:align==='end'?99:50;
    const weight=Number(style.weight)|| (treatment==='light'?300:800);
    const glyph=(at,fill,stroke='none')=>`<text x="${at}" y="81" text-anchor="${align}" textLength="96" lengthAdjust="spacingAndGlyphs" fill="${fill}" stroke="${stroke}">${year}</text>`;
    const shadow=treatment==='shadow'?glyph(x+3,accent):'';
    const letters=treatment==='outline'?glyph(x,'none',ink):glyph(x,treatment==='accent'?accent:ink);
    const cut=treatment==='stencil'?`<path d="M0 47h100v4H0z" fill="${paper}"/>`:'';
    return `<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${year}" font-size="105" font-family="${treatment==='serif'?'serif':'sans-serif'}" font-weight="${weight}">${shadow}${letters}${cut}</svg>`;
  }

  function renderObject(object) {
    if (object.exampleText && object.valueSource==='editable-input' && object.type==='text') return `<div class="shadow-object" title="입력용 예시">${escapeHtml(object.exampleText)}</div>`;
    if(/^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(object.yearArtwork??'')&&String(object.payload)==='2027'){
      return `<img class="shadow-image" style="object-fit:contain" alt="2027" src="${object.yearArtwork}">`;
    }
    if (object.yearStyle) return renderCoverYear(object);
    if(object.type==='memo'&&object.themeMemo){
      const memo=object.themeMemo;
      const color=(value,fallback)=>typeof value==='string'&&/^(?:#[0-9a-f]{3,8}|(?:rgb|rgba|color)\([a-z0-9 .,%/+-]+\))$/i.test(value)?value:fallback;
      const saved=Array.isArray(memo.positions)?memo.positions.slice(0,20).filter(value=>Number.isFinite(value)&&value>=0&&value<=100):[];
      const count=Math.min(20,Math.max(1,Number(object.lineCount)||saved.length||4));
      const positions=saved.length===count?saved:Array.from({length:count},(_,i)=>40+55*(i+1)/count);
      return `<div class="theme-import-memo" style="position:relative;width:100%;height:100%;box-sizing:border-box;border:1px solid ${color(memo.border,'#d7dce5')};border-radius:.6cqw;background:${color(memo.background,'transparent')}">${positions.map(top=>`<i data-print-rule="true" style="position:absolute;left:4%;right:4%;top:${top}%;border-bottom:1px solid ${color(memo.rule,'#c3cbd0')}"></i>`).join('')}</div>`;
    }
    if (object.type==='memo' && object.valueSource) {
      const memo=object.payload;
      if(memo?.memoLayout)return globalThis.ACDLSharedMemo?.renderMonthlyWriting(memo,memo,{holidayDates:memo.holidayDates})??'';
      const fill=/^#[0-9a-f]{6}$/i.test(memo?.background??'')?memo.background:'transparent';
      const lines=Array.from({length:Math.max(0,Math.min(20,Number(memo?.lines)||0))},()=>'<span style="flex:1;border-bottom:1px solid #c3cbd0"></span>').join('');
      return `<div class="theme-import-memo" aria-label="메모 영역" style="height:100%;display:flex;flex-direction:column;background:${fill}">${memo?.title?`<b>${escapeHtml(memo.title)}</b>`:''}${lines}</div>`;
    }
    if(object.type==='shape'){
      const fill=/^#[a-f0-9]{6}$/i.test(object.style?.fill)?object.style.fill:'transparent';
      const stroke=/^#[a-f0-9]{6}$/i.test(object.style?.stroke)?object.style.stroke:'transparent';
      const type=object.shapeType??'rect';
      if(type.startsWith('background-')) return '';
      const clip={triangle:'polygon(50% 4%,96% 94%,4% 94%)',diamond:'polygon(50% 3%,97% 50%,50% 97%,3% 50%)',
        pentagon:'polygon(50% 3%,97% 38%,79% 94%,21% 94%,3% 38%)',hexagon:'polygon(25% 4%,75% 4%,98% 50%,75% 96%,25% 96%,2% 50%)',
        octagon:'polygon(30% 3%,70% 3%,97% 30%,97% 70%,70% 97%,30% 97%,3% 70%,3% 30%)'}[type];
      const radius=['ellipse','circle'].includes(type)?'50%':object.role==='scheduler-frame'||type==='rounded'?'.6cqw':'0';
      const width=Number(object.style?.strokeWidth)||0;
      const rotation=Number(object.rotation)||0;
      const opacity=Number.isFinite(object.opacity)?Math.max(0,Math.min(1,object.opacity)):1;
      return `<div style="width:100%;height:100%;background:${fill};border:${width}px solid ${stroke};border-radius:${radius};opacity:${opacity};transform:rotate(${rotation}deg);${clip?`clip-path:${clip}`:''}"></div>`;
    }
    if (object.type === 'monthly-schedule') {
      if(Number.isInteger(object.payload.entry))return '<div class="shadow-object" style="border-bottom:1px solid #cbd4c8;height:100%"></div>';
      return `<div class="shadow-object" data-role="monthly-schedule">${escapeHtml(object.payload.month)}월 일정 · 등록된 일정 없음</div>`;
    }
    if (object.type === 'month-date-strip') return renderDateStrip(object);
    if (object.type === 'calendar') return renderCalendar(object);
    if (object.type === 'year-calendar') return renderYearCalendar(object);
    if (object.type === 'composite-master') return renderPhotoMemo(object);
    if (object.type === 'contact-card') return renderContactCard(object);
    if(object.type==='image-frame'&&object.valueSource==='editable-input'&&!object.payload){
      return '<div class="shadow-object" style="display:grid;place-content:center;text-align:center;background:#e8e4de;border:1px dashed #a8a29e;border-radius:.4cqw;font-size:1.5cqw"><span aria-hidden="true">▣</span><span>사진</span></div>';
    }
    if (object.type === 'image' || object.type === 'image-frame') return renderImage(object, object.role || '');
    const value = typeof object.payload === 'object'
      ? object.payload?.name || object.payload?.description || ''
      : object.payload || '';
    return `<div class="shadow-object shadow-${escapeHtml(object.type)}" data-role="${escapeHtml(object.role)}">${escapeHtml(value)}</div>`;
  }

  function frameStyle(object) {
    const frame = object.renderFrame || object.frame || {};
    const values = [frame.x, frame.y, frame.width, frame.height];
    if (!values.every(Number.isFinite)) return '';
    return `left:${frame.x}mm;top:${frame.y}mm;width:${frame.width}mm;height:${frame.height}mm;z-index:${Number(object.zIndex || 0)}`;
  }

  function renderPage(page) {
    const objects = (page.objects || []).filter(object => object.visible !== false).sort((a, b) => a.zIndex - b.zIndex);
    const size = page.size || { width: 260, height: 180, unit: 'mm' };
    const body = objects.map(object => `<div class="shadow-positioned-object" data-object-id="${escapeHtml(object.id)}" style="${frameStyle(object)}">${renderObject(object)}</div>`).join('');
    return `<article class="shadow-package-page role-${escapeHtml(page.role)}" data-page-id="${escapeHtml(page.id)}" data-page-role="${escapeHtml(page.role)}" style="--page-width:${Number(size.width)};--page-height:${Number(size.height)}">${body}</article>`;
  }

  function renderDocument(document) {
    const pages = document?.template?.pages || [];
    return { pageCount: pages.length, pages: pages.map(page => ({ id: page.id, role: page.role, html: renderPage(page) })) };
  }

  root.ACDLDeskAcademicShadowRenderer = Object.freeze({ renderObject, renderPage, renderDocument });
})(typeof window !== 'undefined' ? window : globalThis);
