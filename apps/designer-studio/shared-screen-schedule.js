/* Shared yearly schedule presentation for the designer and user service. */
(function (root) {
  "use strict";
  const version = "1.0.0-preview.1";
  const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  function resolveYearScheduleEvents(inputEvents, element, baseYear) {
    const year = Number(baseYear);
    const startMonth = Number(element?.startMonth || 1);
    if (!Number.isInteger(year) || !Number.isInteger(startMonth) || startMonth < 1 || startMonth > 12) {
      throw new Error("Invalid yearly schedule year or start month");
    }
    const events = Array.isArray(inputEvents) ? inputEvents.filter(item => item && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate || "")) : [];
    return { groups: Array.from({ length: 12 }, (_, offset) => {
      const from = new Date(Date.UTC(year, startMonth - 1 + offset, 1));
      const end = new Date(Date.UTC(year, startMonth + offset, 0));
      const first = from.toISOString().slice(0, 10), last = end.toISOString().slice(0, 10);
      return {
        year: from.getUTCFullYear(), month: from.getUTCMonth() + 1,
        items: events.filter(item => item.startDate <= last && (item.endDate || item.startDate) >= first)
          .sort((left, right) => left.startDate.localeCompare(right.startDate)),
      };
    }) };
  }
  function renderYearScheduleMarkup(schedule, element, baseYear) {
    const s=element?.style||{},color=(value,fallback)=>typeof value==='string'&&/^(#[0-9a-f]{3,8}|transparent)$/i.test(value)?value:fallback,num=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
    const layout=["schedule-open-grid","schedule-month-cards","schedule-vertical-groups","schedule-horizontal-groups","schedule-lined-grid"].includes(element?.scheduleLayoutType)?element.scheduleLayoutType:"schedule-open-grid";
    const fontSize=Math.max(3,Math.min(72,num(s.fontSize??element?.fontSize,8))),titleSize=Math.max(3,Math.min(72,num(s.titleSize,10))),font=escape(String(s.fontFamily||'inherit').replace(/[;{}]/g,'')),align=['left','center','right'].includes(s.titleAlign)?s.titleAlign:'left';
    if(layout==='schedule-lined-grid'){
      const columns=Math.max(2,Math.min(6,Math.round(num(element.columns,4)))),rows=Math.max(1,Math.min(12,Math.round(num(s.scheduleRowsPerMonth,3))));
      const notes=s.scheduleMonthNotes||{},names=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
      const noteSize=Math.max(3,Math.min(72,num(s.noteSize,fontSize))),lineColor=color(s.recordLineColor,color(s.lineColor,'#cbd4c8')),recordWidth=Math.max(0,Math.min(8,num(s.recordLineWidth,1))),recordStyle=['solid','dashed','dotted','none'].includes(s.recordLineStyle)?s.recordLineStyle:'solid';
      const gap=Math.max(0,Math.min(30,num(s.scheduleGap,8))),monthLabel=(group)=>group.month+'월'+(s.monthLabelStyle==='number-en'?' '+names[group.month-1]:'')+(group.year!==Number(baseYear)?' · '+group.year:'');
      const blocks=(schedule?.groups||[]).map(group=>{
        const list=group.items||[],note=escape(notes[group.month]??''),hasNotes=Object.values(notes).some(value=>String(value??'').trim());
        const cells=Array.from({length:rows},(_,i)=>{
          const ev=list[i],date=ev?String(ev.startDate||'').slice(5).replace('-','.'):'',end=ev&&element.showEndDate&&ev.endDate&&ev.endDate!==ev.startDate?'–'+String(ev.endDate).slice(5).replace('-','.'):'';
          return '<div class="academic-lined-row" data-print-rule="true" style="min-height:0;overflow:hidden;border-bottom:'+recordWidth+'px '+recordStyle+' '+lineColor+';display:flex;align-items:center;gap:4px;font-size:'+fontSize+'px;color:'+color(s.color,'#17202e')+';font-weight:'+Math.max(100,Math.min(900,num(s.fontWeight,400)))+'"><time style="flex:none">'+escape(date+end)+'</time><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+escape(ev?.title??ev?.name??'')+'</span></div>';
        }).join('');
        return '<section class="academic-month-card academic-lined-card" style="min-width:0;min-height:0;display:grid;grid-template-rows:auto '+(hasNotes?'minmax(2.5em,auto) ':'')+'minmax(0,1fr)'+(list.length>rows?' auto':'')+';background:'+color(s.monthBackground,'transparent')+';border:'+Math.max(0,Math.min(8,num(s.monthBorderWidth,0)))+'px solid '+color(s.lineColor,'#cbd4c8')+';padding:4px;overflow:hidden"><h5 style="margin:0;font-size:'+titleSize+'px;color:'+color(s.titleColor,color(s.color,'#17202e'))+';text-align:'+align+';background:'+color(s.titleBackground,'transparent')+'">'+escape(monthLabel(group))+'</h5>'+(hasNotes?'<div class="academic-month-note" style="font-size:'+noteSize+'px;color:'+color(s.noteColor,color(s.color,'#17202e'))+';line-height:1.25;overflow:hidden;overflow-wrap:anywhere">'+note+'</div>':'')+'<div style="display:grid;min-height:0;grid-template-rows:repeat('+rows+',minmax(0,1fr));background:'+color(s.contentBackground,'transparent')+'">'+cells+'</div>'+(list.length>rows?'<small class="non-output editor-only" style="color:#b45309">+'+(list.length-rows)+'건 · 줄 수 부족</small>':'')+'</section>';
      }).join('');
      return '<div class="widget-event-list academic-year-schedule schedule-lined-grid" data-event-fit="manual" style="height:100%;box-sizing:border-box;font-family:'+font+';padding:4px;background:'+color(s.containerBackground,'transparent')+'"><div class="academic-year-grid" style="display:grid;height:100%;min-height:0;grid-template-columns:repeat('+columns+',minmax(0,1fr));grid-template-rows:repeat('+Math.ceil(12/columns)+',minmax(0,1fr));gap:'+gap+'px">'+blocks+'</div></div>';
    }
    const titleCss='font-size:'+titleSize+'px;color:'+color(s.titleColor,color(s.color,'#17202e'))+';justify-content:'+(align==='center'?'center':align==='right'?'flex-end':'flex-start')+';text-align:'+align+';background:'+color(s.titleBackground,'transparent')+';padding:4px';
    const monthCss='min-height:0;overflow:hidden;border:'+Math.max(0,Math.min(8,num(s.monthBorderWidth,layout==='schedule-open-grid'?0:1)))+'px solid '+color(s.lineColor,'#d8dbe2')+';background:'+color(s.monthBackground,'transparent')+';display:flex;flex-direction:column;';
    const months=(schedule?.groups||[]).map(group=>{
      const transition=group.year!==Number(baseYear)?' <small>'+escape(group.year)+'</small>':'';
      const title='<h5 style="'+titleCss+'">'+escape(group.month)+'월'+transition+'</h5>';
      const entries=group.items.map(event=>{const start=String(event.startDate||'').slice(5).replace('-','.'),end=element?.showEndDate&&event.endDate&&event.endDate!==event.startDate?'–'+String(event.endDate).slice(5).replace('-','.') : '';return '<div class="academic-month-event" style="font-size:'+fontSize+'px;line-height:'+Math.max(.8,Math.min(4,num(s.lineHeight,1.3)))+';font-weight:'+Math.max(100,Math.min(900,num(s.fontWeight,400)))+';color:'+color(s.color,'#17202e')+'"><time style="color:inherit;font-weight:inherit">'+escape(start+end)+'</time><span>'+escape(event.title??event.name)+'</span></div>';}).join('');
      const body='<div class="academic-month-events" style="min-height:0;flex:1;background:'+color(s.contentBackground,'transparent')+'">'+entries+'</div>';
      return '<section class="academic-month-card" style="'+monthCss+'">'+(s.titlePosition==='bottom'?body+title:title+body)+'</section>';
    });
    const groupSize=layout==='schedule-vertical-groups'?3:layout==='schedule-horizontal-groups'?4:0;
    const content=groupSize?Array.from({length:Math.ceil(months.length/groupSize)},(_,index)=>'<div class="academic-schedule-group">'+months.slice(index*groupSize,(index+1)*groupSize).join('')+'</div>').join(''):months.join('');
    const outer='height:100%;box-sizing:border-box;font-family:'+font+';border:'+Math.max(0,Math.min(8,num(s.containerBorderWidth,0)))+'px solid '+color(s.containerBorderColor,'#d8dbe2')+';border-radius:'+Math.max(0,Math.min(40,num(s.containerBorderRadius,0)))+'px;overflow:hidden'+';background:'+color(s.containerBackground,'transparent')+';padding:4px';
    return '<div class="widget-event-list academic-year-schedule '+layout+'" data-event-fit="manual" style="'+outer+'"><div class="academic-year-grid">'+content+'</div></div>';
  }
  function renderScheduleMarkup(schedule, element, page = {}) {
    if(element?.scheduleEntry){
      const event=schedule?.items?.[0];
      return '<div style="height:100%;border-bottom:1px solid #cbd4c8;overflow:hidden;font-size:inherit">'+
        (event?escape(String(event.startDate||'').slice(5).replace('-','.')+' '+(event.title||'')):'')+'</div>';
    }
    const s = element?.style || {}, monthly = element?.type === 'monthly-schedule';
    const num = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
    const color = (value, fallback) => typeof value === 'string' && /^(#[0-9a-f]{3,8}|transparent)$/i.test(value) ? value : fallback;
    const scale = Math.max(.62, Math.min(1.35, Math.min(Number(element?.width || 35)/35, Number(element?.height || 28)/28)));
    const fontSize = Math.max(3, Math.min(72, num(s.fontSize ?? element?.fontSize, monthly ? 9*scale : 8)));
    const minSize = Math.max(3, Math.min(fontSize, num(element?.minFontSize, 6)));
    const columns = element?.columns === 'auto' ? 'auto' : Math.max(1, Math.min(4, num(element?.columns, 1)));
    const font = escape(String(s.fontFamily || 'inherit').replace(/[;{}]/g, ''));
    const align = ['left','center','right'].includes(s.titleAlign) ? s.titleAlign : 'left';
    const automaticTitle = schedule?.mode === 'month' && !monthly && (element?.titleMode === 'auto' || element?.titleMode !== 'custom' && (element?.titleTemplate || /^\d+월 학사일정$/.test(element?.title || '')));
    const title = automaticTitle ? (page.calendarMonth || schedule.groups?.[0]?.month || '')+'월 학사일정' : element?.title || (monthly ? '이달의 일정' : schedule?.mode === 'month' ? (page.calendarMonth || schedule.groups?.[0]?.month || '')+'월 학사일정' : '전체 학사일정');
    const titleCss = 'font-size:'+Math.max(3,Math.min(72,num(s.titleSize,monthly ? 12*scale : 10)))+'px;color:'+color(s.titleColor,color(s.color,'#17202e'))+';text-align:'+align+';background:'+color(s.titleBackground,'transparent');
    const textCss = 'font-size:'+(monthly?fontSize+'px':'var(--event-list-font-size,'+fontSize+'px)')+';color:'+color(s.color,'#17202e')+';font-weight:'+Math.max(100,Math.min(900,num(s.fontWeight,400)))+';line-height:'+Math.max(.8,Math.min(4,num(s.lineHeight,1.3)));
    const entries = (schedule?.items || []).map(event => {
      const start = monthly ? (element.schedulerDay??String(event.startDate || '').slice(8))+'일' : String(event.startDate || '').slice(5).replace('-','.');
      const end = element?.showEndDate && event.endDate && event.endDate !== event.startDate ? '–'+String(event.endDate).slice(5).replace('-','.') : '';
      return '<div class="'+(monthly?'schedule-item':'annual-event-item')+'" style="'+textCss+'"><time style="color:inherit;font-weight:inherit">'+escape(start+end)+'</time><span>'+escape(event.title ?? event.name)+'</span></div>';
    }).join('') || (element?.emptyStatePresentation === 'blank' ? '' : '<div class="annual-event-empty" style="'+textCss+'">등록된 일정이 없습니다.</div>');
    const body = '<div class="'+(monthly?'schedule-items':'annual-event-items')+'" style="--event-list-columns:'+(columns==='auto'?1:columns)+';--event-list-row-count:'+Math.max(1,Math.ceil((schedule?.items?.length||0)/(columns==='auto'?1:columns)))+';--event-list-font-size:'+fontSize+'px;min-height:0;flex:1;background:'+color(s.contentBackground,'transparent')+'">'+entries+'</div>';
    const heading = element?.hideTitle ? '' : '<strong style="'+titleCss+'">'+escape(title)+'</strong>';
    const outer = 'height:100%;box-sizing:border-box;display:flex;flex-direction:column;font-family:'+font+';background:'+color(s.containerBackground,'transparent')+';border:'+Math.max(0,Math.min(8,num(s.containerBorderWidth,0)))+'px solid '+color(s.containerBorderColor,'#d8dbe2')+';border-radius:'+Math.max(0,Math.min(40,num(s.containerBorderRadius,0)))+'px;overflow:hidden'+';--schedule-font-size:'+fontSize+'px;--schedule-line-height:'+Math.max(.8,Math.min(4,num(s.lineHeight,1.3)))+';--schedule-pad:'+(7*scale).toFixed(1)+'px;--schedule-date-width:'+(26*scale).toFixed(1)+'px;--schedule-gap:'+(4*scale).toFixed(1)+'px;--schedule-item-gap:'+(4*scale).toFixed(1)+'px';
    return '<div class="'+(monthly?'widget-schedule':'widget-event-list'+(schedule?.mode==='month'?' is-current-month-schedule':'')+(!schedule?.items?.length&&element?.emptyStatePresentation==='quiet-guide'?' is-empty-quiet-guide':''))+'" data-event-fit="'+(element?.autoShrink===false?'manual':'auto')+'" data-event-columns="'+columns+'" data-event-width="'+num(element?.width,20)+'" data-event-height="'+num(element?.height,40)+'" data-event-font-size="'+fontSize+'" data-event-min-font-size="'+minSize+'" style="'+outer+'">'+(s.titlePosition==='bottom'?body+heading:heading+body)+(monthly?'':'<div class="event-list-overflow-warning" aria-hidden="true"></div>')+'</div>';
  }
  function fitEventList(widget) {
    const list=widget?.querySelector('.annual-event-items');if(!list)return null;
    const count=list.querySelectorAll('.annual-event-item').length,requested=widget.dataset.eventColumns||'1';
    let cols=requested==='auto'?Math.max(1,Math.min(4,Math.ceil(count/Math.max(8,Math.floor(Number(widget.dataset.eventHeight||40)/3.2))))):Math.max(1,Math.min(4,Number(requested)||1));
    if(requested==='auto'&&Number(widget.dataset.eventWidth||20)<32)cols=Math.min(cols,2);
    let font=Math.max(3,Number(widget.dataset.eventFontSize||8)),minFont=Math.max(3,Math.min(font,Number(widget.dataset.eventMinFontSize||6)));
    const layout=()=>{list.style.setProperty('--event-list-columns',String(cols));list.style.setProperty('--event-list-row-count',String(Math.max(1,Math.ceil(count/cols))));list.style.setProperty('--event-list-font-size',font+'px')};
    layout();
    if(requested==='auto')while(list.scrollHeight>list.clientHeight+1&&cols<4){cols++;layout()}
    if(widget.dataset.eventFit==='auto')while(list.scrollHeight>list.clientHeight+1&&font>minFont){font=Math.max(minFont,font-.5);layout()}
    const overflow=list.scrollHeight>list.clientHeight+1||list.scrollWidth>list.clientWidth+1;
    widget.classList.toggle('has-event-overflow',overflow);
    const warning=widget.querySelector('.event-list-overflow-warning');if(warning)warning.textContent=overflow?'전체 '+count+'건 · 영역 초과':'';
    widget.dataset.resolvedColumns=String(cols);widget.dataset.resolvedFontSize=String(font);
    return {columns:cols,fontSize:font,overflow};
  }
  function resolveScheduleEvents(inputEvents, element, page, defaults = {}) {
    const events = Array.isArray(inputEvents) ? inputEvents.filter(item => item && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate || "")) : [];
    const type = element?.type === "monthly-schedule" ? "monthly-schedule" : "event-list";
    const mode = type === "monthly-schedule" ? "month" : element?.displayMode || "limit";
    const entry=Number(element?.scheduleEntry), entryMonth=Number(element?.scheduleMonth);
    const singleEntry=type==='monthly-schedule'&&Number.isInteger(entry)&&entry>0&&Number.isInteger(entryMonth)&&entryMonth>=1&&entryMonth<=12;
    const year = singleEntry?Number(defaults.year)+Number(entryMonth<Number(defaults.startMonth||1)):Number(mode === "month" ? page?.calendarYear || defaults.year : defaults.year || page?.calendarYear);
    const startMonth = singleEntry?entryMonth:Number(mode === "month" ? page?.calendarMonth || defaults.startMonth || 1 : element?.startMonth || defaults.startMonth || 1);
    if (!Number.isInteger(year) || !Number.isInteger(startMonth) || startMonth < 1 || startMonth > 12) return { mode, groups: [], items: [] };
    const count = mode === "month" ? 1 : mode === "year-by-month" ? 12 : Math.max(1, Math.min(12, Number(element?.monthCount || 12)));
    const group = offset => {
      const from = new Date(Date.UTC(year, startMonth - 1 + offset, 1));
      const end = new Date(Date.UTC(year, startMonth + offset, 0));
      const first = from.toISOString().slice(0, 10), last = end.toISOString().slice(0, 10);
      const monthYear = from.getUTCFullYear(), month = from.getUTCMonth() + 1;
      const matches = events.filter(item => item.startDate <= last && (item.endDate || item.startDate) >= first)
        .sort((left, right) => left.startDate.localeCompare(right.startDate));
      return { year: monthYear, month, key: monthYear + "-" + String(month).padStart(2, "0"), items: matches };
    };
    const groups = Array.from({ length: count }, (_, index) => group(index));
    if (type === "monthly-schedule") {
      const day=Number(element?.schedulerDay);
      const date=Number.isInteger(day)&&day>=1&&day<=31?groups[0].key+'-'+String(day).padStart(2,'0'):null;
      const matches=date?groups[0].items.filter(item=>item.startDate<=date&&(item.endDate||item.startDate)>=date):groups[0].items;
      const items = singleEntry?matches.slice(entry-1,entry):matches.slice(0, Number(element?.maxItems || 10));
      return { mode, groups: [{ ...groups[0], items }], items };
    }
    const first = groups[0].key + "-01", lastGroup = groups[groups.length - 1];
    const last = new Date(Date.UTC(lastGroup.year, lastGroup.month, 0)).toISOString().slice(0, 10);
    const all = events.filter(item => item.startDate <= last && (item.endDate || item.startDate) >= first)
      .sort((left, right) => left.startDate.localeCompare(right.startDate));
    const items = mode === "all" || mode === "year-by-month" ? all : all.slice(0, Number(element?.maxItems || 24));
    return { mode, groups, items };
  }
  const displayModes=Object.freeze(['bar','text','line']);
  function displayStyle(mode,current={}) {
    if(!displayModes.includes(mode))throw Error('일정 표시 스타일을 확인해 주세요.');
    return {...current,displayMode:mode,enabled:true,labelPosition:mode==='line'?'above':'inside',barHeight:14,laneGap:2,lineThickness:2};
  }
  // Authoring transition only; legacy replay continues to use displayStyle.
  function transitionDisplayStyle(mode,current={}) {
    const next=displayStyle(mode,current);
    for(const key of ['barHeight','laneGap','lineThickness']){
      const value=current[key];
      if(typeof value==='number'&&Number.isFinite(value)&&value>=(key==='laneGap'?0:1))next[key]=value;
    }
    return next;
  }
  function fitDisplayLanes(layout,style,grid,cellHeight){
    if(!['text','line'].includes(style.displayMode))return layout;
    const gap=Math.max(0,Number(style.laneGap)||0),cap=Math.max(1,Math.min(4,Math.floor((cellHeight-32+gap)/(14+gap)))),hiddenByDate={...layout.hiddenByDate};
    const segments=(layout.segments||[]).filter(seg=>{if(seg.lane<cap)return true;for(let col=seg.startCol;col<seg.startCol+seg.span;col++){const date=grid[seg.row*7+col]?.date;if(date)hiddenByDate[date]=(hiddenByDate[date]||0)+1;}return false;});
    return {...layout,segments,hiddenByDate:style.overflowStyle==='hide'?{}:hiddenByDate,maxLanes:Math.min(cap,Math.max(1,...segments.map(s=>s.lane+1)))};
  }
  function physicalFontPx(style,pageWidth,widthMm){const pt=Number(style?.fontSizePt);return pt>0&&pageWidth>0&&widthMm>0?pt*25.4/72*pageWidth/widthMm:0;}
  function fitPhysicalLanes(layout,style,grid,cellHeight,pageWidth,widthMm){
    const fontPx=physicalFontPx(style,pageWidth,widthMm);if(!fontPx)return layout;
    const gap=Math.max(0,Number(style.laneGap)||0),height=Math.max(Number(style.barHeight)||14,Math.ceil(fontPx*1.5)+4),cap=Math.max(0,Math.min(4,Math.floor((cellHeight-32+gap)/(height+gap)))),hiddenByDate={...layout.hiddenByDate};
    const segments=(layout.segments||[]).filter(seg=>{if(seg.lane<cap)return true;for(let col=seg.startCol;col<seg.startCol+seg.span;col++){const date=grid[seg.row*7+col]?.date;if(date)hiddenByDate[date]=(hiddenByDate[date]||0)+1;}return false;});
    return {...layout,segments,hiddenByDate,maxLanes:Math.max(1,...segments.map(s=>s.lane+1))};
  }
  function displaySegment(style,{label,color,height,fontPx,maxLines=2}) {
    if(!['text','line'].includes(style.displayMode))return null;
    const line=style.displayMode==='line'?1:0,gap=line?1:0;
    const safeFont=Math.min(fontPx,Math.max(1,(height-line-gap)/1.5));
    const lineHeight=Math.min(height-line-gap,Math.ceil(safeFont*1.5));
    const css='position:absolute;left:2px;right:2px;top:0;height:'+lineHeight+'px;overflow:hidden;white-space:nowrap;display:block;line-height:'+lineHeight+'px;text-overflow:ellipsis;text-align:left;color:'+color+';font-size:'+safeFont+'px';
    return '<span style="'+css+'">'+escape(label)+'</span>'+(line?'<i aria-hidden="true" style="position:absolute;left:2px;right:2px;top:'+(lineHeight+gap)+'px;height:1px;background:'+color+'"></i>':'');
  }

  function monthSchedule(layout, style = {}, singleLimit = 4) {
    if (style.enabled === false) return {segments: [], hiddenByDate: {}};
    const firstRows = new Map(), firstSegments=new Map(), deferredFirstSegments=new Map(), singles = new Map();
    const hiddenByDate = {...layout.hiddenByDate};
    const limit = singleLimit === Infinity ? Infinity : Math.max(1, Math.min(4, Number(singleLimit) || 4));
    for (const seg of layout.segments || []) {firstRows.set(seg.eventId, Math.min(firstRows.get(seg.eventId) ?? Infinity, seg.row));const prev=firstSegments.get(seg.eventId);if(!prev||seg.row<prev.row||seg.row===prev.row&&seg.startCol<prev.startCol)firstSegments.set(seg.eventId,seg);}
    // Defer to the next visible week in this or the following month. Keep every bar and original dates.
    for(const seg of layout.segments || []) {
      if(!Number.isInteger(seg.labelDeferredFromRow)||seg.row<=seg.labelDeferredFromRow)continue;
      const previous=deferredFirstSegments.get(seg.eventId);
      if(!previous||seg.row<previous.row||seg.row===previous.row&&seg.startCol<previous.startCol)deferredFirstSegments.set(seg.eventId,seg);
    }
    const segments = (layout.segments || []).filter(seg => {
      if (seg.startDate !== seg.endDate) return true;
      const count = (singles.get(seg.startDate) || 0) + 1;
      singles.set(seg.startDate, count);
      if (count <= limit) return true;
      hiddenByDate[seg.startDate] = (hiddenByDate[seg.startDate] || 0) + 1;
      return false;
    }).map(seg => {
      const deferred=deferredFirstSegments.get(seg.eventId);
      const first = deferred ? seg===deferred : seg.periodDisplay ? seg===firstSegments.get(seg.eventId) : seg.row === firstRows.get(seg.eventId);
      const beforeDeferred=deferred && seg.row<deferred.row;
      const label = seg.labelDeferredBeyondMonth || beforeDeferred || style.labelMode === 'none' || style.labelMode === 'first' && !first ? ''
        : style.labelMode === 'continued' && !first ? seg.title + ' · 계속' : seg.title;
      return {...seg, label};
    });
    return {segments, hiddenByDate: style.overflowStyle === 'hide' ? {} : hiddenByDate};
  }
  function deskScheduleDefaults(events=[],pages=[]){
    const counts=new Map(), months=new Set(pages.filter(p=>p.role==='monthly-front'&&p.calendarYear&&p.calendarMonth)
      .map(p=>p.calendarYear+'-'+String(p.calendarMonth).padStart(2,'0')));
    if(!months.size)return {};
    for(const month of months){
      const first=new Date(month+'-01T00:00:00Z');
      for(const date=new Date(first);date.getUTCMonth()===first.getUTCMonth();date.setUTCDate(date.getUTCDate()+1)){
        const key=date.toISOString().slice(0,10);
        const count=events.filter(event=>event.startDate<=key&&(event.endDate||event.startDate)>=key).length;
        counts.set(key,count);
      }
    }
    const peak=Math.min(5,Math.max(0,...counts.values()));
    if(!peak)return {};
    const [fontSizePt,barHeight]=[[9,13],[9,13],[9,13],[8,11],[7,10]][peak-1];
    return {fontSizePt,barHeight};
  }

  function deskScheduleMetrics(style,fontPx){
    const minimum=Math.ceil(fontPx*1.1)+(style.displayMode==='text'?0:2);
    return {minimum,height:Math.max(minimum,Number(style.barHeight)||minimum)};
  }

  function deskTextEventsForDate(events,date,rangeEachDay){
    if(rangeEachDay)return events.filter(event=>event.startDate<=date&&(event.endDate||event.startDate)>=date);
    return events.filter(event=>event.startDate===date).map(event=>{
      const end=event.endDate;
      if(!end||end<=date)return event;
      const [year,month,day]=date.split('-').map(Number);
      const [endYear,endMonth,endDay]=end.split('-').map(Number);
      const startLabel=year===endYear?month+'/'+day:year+'/'+month+'/'+day;
      const endLabel=year!==endYear?endYear+'/'+endMonth+'/'+endDay:month!==endMonth?endMonth+'/'+endDay:endDay;
      return {...event,title:event.title+' ('+startLabel+' - '+endLabel+')'};
    });
  }

  const vacationBackground = '#e6f0fb';
  const vacationColor = value => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value) ? value : vacationBackground;
  function isVacationRange(event) {
    return !event.reference && event.category !== 'holiday' &&
      /^(?:(?:여름|겨울|봄|가을|학년말)\s*)?방학(?:\s*[(（].*[)）])?$/.test(String(event.title || '').trim()) &&
      /^\d{4}-\d{2}-\d{2}$/.test(event.startDate) && /^\d{4}-\d{2}-\d{2}$/.test(event.endDate) &&
      event.endDate > event.startDate;
  }

  function vacationOnDate(events, date) {
    const active = events.filter(event => event.startDate <= date && event.endDate >= date);
    const shortDate = value => Number(value.slice(5,7)) + '/' + Number(value.slice(8,10));
    const labels = active.filter(event => event.startDate === date || date.endsWith('-01'))
      .map(event => '방학(' + shortDate(event.startDate) + ' - ' + shortDate(event.endDate) + ')');
    return {active: active.length > 0, labels: [...new Set(labels)]};
  }

  // Round to the physical point grid, not screen px. Keep the saved size
  // unchanged; only an individual label is reduced, never neighbouring bars.
  function deskLabelCandidates(base,pxPerPt,minPt=5.9){
    const sizes=[base],point=base/pxPerPt;
    for(let tenth=Math.ceil(point*10-1e-7)-1;tenth>=Math.round(minPt*10);tenth--)sizes.push(tenth/10*pxPerPt);
    return sizes;
  }

  function deskLabelFitsWidth(label){
    if(!label.clientWidth||label.scrollWidth>label.clientWidth)return false;
    const doc=label.ownerDocument;
    if(!doc?.createRange||!label.getBoundingClientRect)return true;
    const range=doc.createRange();range.selectNodeContents(label);
    const text=range.getBoundingClientRect(),box=label.getBoundingClientRect();
    return text.width<=box.width+.001;
  }

  // Measure the same unbounded line boxes that will be painted, including
  // font fallback ascenders/descenders (not just the nominal line-height).
  // DOM rects are scaled by editor zoom; candidates use layout coordinates.
  function deskLabelGeometry(bar,label,lineHeight){
    const declared=parseFloat(bar.style.height)||bar.offsetHeight;
    const barBox=bar.getBoundingClientRect?.(),box=label.getBoundingClientRect?.();
    const sy=barBox?.height>0&&declared>0?barBox.height/declared:1;
    const scroll=label.scrollHeight||0;
    let lines=Math.max(1,Math.ceil((scroll-.5)/lineHeight));
    let content=lines*lineHeight,placedContent=content;
    if(box?.height>0){
      const layoutHeight=box.height/sy;
      lines=Math.max(1,Math.round(layoutHeight/lineHeight));
      content=Math.max(layoutHeight,scroll,lines*lineHeight);
      let inkTop=box.top,inkBottom=box.bottom;
      const doc=label.ownerDocument;
      if(doc?.createRange){
        const range=doc.createRange();range.selectNodeContents(label);
        const rects=Array.from(range.getClientRects?.()||[]).filter(r=>r.width>.01&&r.height>.01);
        // In a mixed-font line, several glyph runs can have different
        // ascenders. Cluster their centres, rather than counting each run.
        const centers=[];
        for(const r of rects.sort((a,b)=>(a.top+a.bottom)-(b.top+b.bottom))){
          const center=(r.top+r.bottom)/2;
          if(!centers.some(y=>Math.abs(y-center)<lineHeight*sy*.65))centers.push(center);
        }
        lines=Math.max(lines,centers.length);
        const ink=range.getBoundingClientRect();
        if(ink.height>0){
          const center=(box.top+box.bottom)/2;
          content=Math.max(content,2*Math.max(center-ink.top,ink.bottom-center)/sy,lines*lineHeight);
          inkTop=Math.min(inkTop,ink.top);inkBottom=Math.max(inkBottom,ink.bottom);
        }
      }
      const center=barBox?.height>0?(barBox.top+barBox.bottom)/2:(box.top+box.bottom)/2;
      placedContent=Math.max(content,2*Math.max(center-inkTop,inkBottom-center)/sy);
    }
    return {lines,content,placedContent,widthFits:deskLabelFitsWidth(label)};
  }

  // Presentation-only break plans. Offsets use the original UTF-16 string;
  // no schedule data, punctuation, or dates are rewritten.
  function deskSemanticLabelPlans(value){
    const text=String(value??'');
    const script=c=>/\p{Script=Hangul}/u.test(c)?'ko':/\p{Script=Cyrillic}/u.test(c)?'cy':/\p{Script=Latin}/u.test(c)?'la':'';
    const language=[];
    for(const m of text.matchAll(/·/gu)){
      const i=m.index,left=[...text.slice(0,i)].reverse().map(script).find(Boolean),right=[...text.slice(i+1)].map(script).find(Boolean);
      if(left&&right&&left!==right)language.push({at:i,skip:1});
    }
    const groups=[],stack=[];
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='('||c==='（')stack.push({i,c});
      if(c===')'||c==='）'){
        const open=stack.pop();
        if(!open||(open.c==='(')!==(c===')')){stack.length=0;continue;}
        if(!stack.length)groups.push({start:open.i,end:i+1});
      }
    }
    // Parentheses are atomic inline groups, never mandatory new lines.
    // The optional bilingual break is evaluated against the natural layout.
    const breaks=language.filter(b=>!groups.some(g=>b.at>=g.start&&b.at<g.end));
    const plans=[];
    if(groups.length)plans.push({quality:1,groups,breaks:[]});
    if(breaks.length)plans.push({quality:2,groups,breaks});
    return plans;
  }
  // An atomic inline group can move to the next line when necessary but
  // never forces a break in advance. Only selected language separators are
  // hidden; the complete original label remains in textContent.
  function prepareDeskLabelBreaks(label,plan=null){
    const doc=label.ownerDocument;
    if(!doc?.createElement||!doc?.createTextNode||!label.replaceChildren)return;
    const text=label.textContent||'';
    const key=JSON.stringify([plan?.groups||[],plan?.breaks||[]]);
    if(label.dataset?.deskBreakLayout===key)return;
    if(!label.dataset?.deskBreakLayout&&label.children?.length)return;
    const nodes=[];
    const append=textPart=>{
      const parts=/\p{Script=Hangul}/u.test(text)&&/[\p{Script=Cyrillic}\p{Script=Latin}]/u.test(text)
        ?textPart.split(/(?<=·)(?=[\p{Script=Cyrillic}\p{Script=Latin}\p{Script=Hangul}])/u):[textPart];
      nodes.push(...parts.flatMap((part,i)=>i?[doc.createElement('wbr'),doc.createTextNode(part)]:[doc.createTextNode(part)]));
    };
    const tokens=[...(plan?.groups||[]).map(g=>({...g,group:true})),...(plan?.breaks||[]).map(b=>({start:b.at,end:b.at+b.skip}))].sort((a,b)=>a.start-b.start);
    let cursor=0;
    for(const token of tokens){
      append(text.slice(cursor,token.start));
      if(token.group){
        const span=doc.createElement('span');
        // Inline-block makes the group unbreakable, without changing the
        // outer label font, width or line-height.
        Object.assign(span.style,{display:'inline-block',whiteSpace:'nowrap',verticalAlign:'baseline',position:'static',width:'auto',height:'auto',maxWidth:'none',padding:'0',margin:'0',font:'inherit',lineHeight:'inherit',overflow:'visible'});
        span.textContent=text.slice(token.start,token.end);
        if(token.start>0)nodes.push(doc.createElement('wbr'));
        nodes.push(span);
      }else{
        const hidden=doc.createElement('span');hidden.style.display='none';
        hidden.textContent=text.slice(token.start,token.end);nodes.push(hidden,doc.createElement('br'));
      }
      cursor=token.end;
    }
    append(text.slice(cursor));label.replaceChildren(...nodes);
    if(label.dataset)label.dataset.deskBreakLayout=key;
  }
  function deskWrapStyle(emergency=false){
    return {whiteSpace:'normal',wordBreak:emergency?'normal':'keep-all',overflowWrap:emergency?'anywhere':'normal',hyphens:'manual'};
  }

  function deskApplyLabelFit(label,fit){
    const multi=fit.lines>1;
    prepareDeskLabelBreaks(label,multi?fit.breakPlan:null);
    Object.assign(label.style,{fontSize:fit.size+'px',lineHeight:fit.lineHeight+'px',height:'auto',maxHeight:'none',
      display:'block',alignSelf:'center',overflow:'visible',textOverflow:'clip',
      ...(multi?deskWrapStyle(fit.emergency):{whiteSpace:'nowrap',wordBreak:'normal',overflowWrap:'normal',hyphens:'manual'})});
    for(const wbr of label.querySelectorAll?.('wbr')||[])wbr.style.display=multi?'':'none';
  }

  function resetDeskBarLabel(bar){
    const label=bar.querySelector('span');
    if(!label?.textContent)return;
    prepareDeskLabelBreaks(label);
    delete bar.dataset.deskLabelLines;
    delete bar.dataset.deskLabelOverflow;
    delete bar.dataset.deskLabelWrap;
    bar.dataset.deskLabelFit='pending';
    if(bar.dataset.deskLabelOriginalTitle!==undefined)bar.title=bar.dataset.deskLabelOriginalTitle;
    bar.style.webkitLineClamp='unset';
    Object.assign(label.style,{display:'block',flex:'1 1 100%',width:'100%',boxSizing:'border-box',padding:'0',minWidth:'0',maxWidth:'100%',height:'auto',maxHeight:'none',lineHeight:'',overflow:'visible',whiteSpace:'nowrap',wordBreak:'normal',overflowWrap:'normal',textOverflow:'clip',webkitLineClamp:'unset',webkitBoxOrient:'unset',fontSize:''});
    for(const wbr of label.querySelectorAll?.('wbr')||[])wbr.style.display='none';
    return label;
  }

  function fitDeskBarLabel(bar,pxPerPt,baseFontPx,minPt=5.9){
    const label=resetDeskBarLabel(bar);
    if(!label||!(pxPerPt>0))return;
    const base=baseFontPx>0?baseFontPx:parseFloat(bar.ownerDocument.defaultView.getComputedStyle(bar).fontSize);
    if(!(base>0)||!label.clientWidth)return false;
    for(const size of deskLabelCandidates(base,pxPerPt,minPt)){
      label.style.fontSize=size===base&&!baseFontPx?'':size+'px';
      if(deskLabelFitsWidth(label)){
        bar.dataset.deskLabelFit='complete';
        label.style.overflow='hidden';
        return true;
      }
    }
    return false;
  }

  // Every line count restarts at the configured size. Measure the untruncated
  // text against the actual width and available height, not a character limit.
  function fitDeskMultilineLabel(bar,pxPerPt,maxHeight,baseFontPx,{minPt=5.9,lineLimit=Infinity,preferCompact=false}={}){
    const label=bar.querySelector('span');
    if(!label||!label.textContent||bar.dataset.deskLabelFit!=='pending'||!(pxPerPt>0)||!(maxHeight>0))return false;
    const base=baseFontPx>0?baseFontPx:parseFloat(bar.ownerDocument.defaultView.getComputedStyle(bar).fontSize);
    if(!(base>0)||!label.clientWidth)return false;
    const original=label.style.cssText, candidates=deskLabelCandidates(base,pxPerPt,minPt);
    const height=parseFloat(bar.style.height)||bar.offsetHeight;
    const smallestLine=Math.ceil(candidates[candidates.length-1]*1.14);
    const maxLines=Math.min(lineLimit,Math.floor((maxHeight-4)/smallestLine));
    prepareDeskLabelBreaks(label);
    Object.assign(label.style,{height:'auto',maxHeight:'none',overflow:'visible',textOverflow:'clip'});
    for(const wbr of label.querySelectorAll?.('wbr')||[])wbr.style.display='';
    // Try complete word/eojeol layouts at every allowed size before allowing
    // emergency character breaks, even if the latter could use larger type.
    const fits=[];
    const plans=label.dataset&&label.ownerDocument?.createElement&&label.ownerDocument?.createTextNode&&label.replaceChildren?deskSemanticLabelPlans(label.textContent):[];
    for(const emergency of [false,true]){
      Object.assign(label.style,deskWrapStyle(emergency));
      for(const size of candidates){
        const lineHeight=Math.ceil(size*1.14);
        if(2*lineHeight+4>maxHeight)continue;
        label.style.fontSize=size+'px';label.style.lineHeight=lineHeight+'px';
        let naturalLines;
        for(const breakPlan of [null,...(emergency?[]:plans)]){
          prepareDeskLabelBreaks(label,breakPlan);
          for(const wbr of label.querySelectorAll?.('wbr')||[])wbr.style.display='';
          const lines=Math.max(1,Math.ceil((label.scrollHeight-.5)/lineHeight));
          const widthFits=deskLabelFitsWidth(label);
          if(!breakPlan?.breaks.length)naturalLines=widthFits?lines:undefined;
          if(breakPlan?.breaks.length&&(!Number.isFinite(naturalLines)||lines>naturalLines))continue;
          const required=Math.max(height,lines*lineHeight+4);
          if(lines>=2&&lines<=maxLines&&widthFits&&required<=maxHeight)fits.push({size,lineHeight,lines,required,emergency,breakPlan});
        }
        if(!plans.length&&fits.some(f=>f.lines===2)&&!preferCompact)break;
      }
      if(fits.length)break;
    }
    const intact=fits.filter(f=>f.breakPlan?.groups?.length);
    const available=intact.length?intact:fits;
    available.sort((a,b)=>(preferCompact?a.required-b.required:0)||a.lines-b.lines||b.size-a.size||(b.breakPlan?.quality||0)-(a.breakPlan?.quality||0));
    const fit=available[0];
    if(fit){
      prepareDeskLabelBreaks(label,fit.breakPlan);
      for(const wbr of label.querySelectorAll?.('wbr')||[])wbr.style.display='';
      const bottom=parseFloat(bar.style.top)+height;
      bar.style.height=fit.required+'px';bar.style.top=(bottom-fit.required)+'px';
      bar.dataset.deskLabelLines=String(fit.lines);
      bar.dataset.deskLabelFit='complete';
      bar.dataset.deskLabelWrap=fit.emergency?'emergency':'word';
      Object.assign(label.style,deskWrapStyle(fit.emergency),{fontSize:fit.size+'px',lineHeight:fit.lineHeight+'px',overflow:'hidden'});
      return true;
    }
    prepareDeskLabelBreaks(label);
    label.style.cssText=original;
    return false;
  }

  // The only point that activates ellipsis. Keep the original label and
  // expose an explicit diagnostic to screen and print quality consumers.
  function finalizeDeskBarLabel(bar,lines=1){
    if(bar.dataset.deskLabelFit!=='pending')return false;
    const label=bar.querySelector('span');
    if(!label)return false;
    Object.assign(label.style,lines>1?{display:'-webkit-box',webkitBoxOrient:'vertical',webkitLineClamp:String(lines),
      ...deskWrapStyle(true),overflow:'hidden',textOverflow:'ellipsis',maxHeight:(lines*parseFloat(label.style.lineHeight))+'px'}
      :{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'});
    bar.dataset.deskLabelFit='truncated';
    bar.dataset.deskLabelOverflow='true';
    if(bar.dataset.deskLabelOriginalTitle===undefined)bar.dataset.deskLabelOriginalTitle=bar.title||label.textContent;
    bar.title=bar.dataset.deskLabelOriginalTitle+' · 일정 표시 공간 부족 (전체 문구 확인 필요)';
    return true;
  }

  function deskLabelOverflows(page){
    return [...page.querySelectorAll('[data-desk-label-overflow="true"]')].map(bar=>({title:bar.dataset.deskLabelOriginalTitle||bar.querySelector('span')?.textContent||'',text:bar.querySelector('span')?.textContent||''}));
  }

  // Reflow only one date column. A visible one-cell fragment (including a
  // period ending/starting at a week boundary) has the same width as a
  // one-day event. Adjacent columns and multi-column bars are fixed barriers.
  function fitDeskSingleColumnLabels(visible,areas,gap,pxPerPt,baseFontPx){
    const lane=bar=>Number(bar.dataset.deskLane);
    const start=bar=>Number(bar.dataset.deskStart),end=bar=>Number(bar.dataset.deskEnd);
    const top=bar=>parseFloat(bar.style.top),height=bar=>parseFloat(bar.style.height)||bar.offsetHeight;
    for(const bar of [...visible].sort((a,b)=>lane(a)-lane(b))){
      if(start(bar)!==end(bar))continue;
      const column=start(bar),matches=areas.filter(a=>a.column===column);
      // A shared/split date cell must not be reflowed into another date.
      if(matches.length!==1)continue;
      const area=matches[0],bottomEdge=top(bar)+height(bar);
      const above=visible.filter(other=>other!==bar&&lane(other)>lane(bar)&&start(other)<=column&&end(other)>=column).sort((a,b)=>lane(a)-lane(b));
      const movable=[];
      let upper=area.top;
      for(const other of above){
        if(start(other)!==end(other)){upper=Math.max(upper,top(other)+height(other)+gap);break;}
        movable.push(other);
      }
      // Reserve every already visible upper bar and its gap. If there is
      // not enough room for additional lines, keep all current geometry unchanged.
      const reserved=movable.reduce((sum,other)=>sum+height(other)+gap,0);
      if(!fitDeskMultilineLabel(bar,pxPerPt,Math.max(0,bottomEdge-upper-reserved),baseFontPx))continue;
      let cursor=top(bar);
      for(const other of movable){
        const next=Math.min(top(other),cursor-gap-height(other));
        other.style.top=next+'px';cursor=next;
      }
    }
    for(const bar of visible)finalizeDeskBarLabel(bar);
  }

  // Missing settings mean automatic recovery, not opt-out. An explicit false
  // preserves the fixed-height policy; the saved document is never mutated.
  function deskAdaptiveOptions(style={}){
    if(style.autoBarHeight===false||(style.displayMode&&style.displayMode!=='bar'))return null;
    return {minPt:Math.round(Math.max(5.3,Math.min(5.9,Number(style.labelMinPt)||5.3))*10)/10,
      lineLimit:Math.max(1,Math.min(4,Math.trunc(Number(style.labelMaxLines)||4)))};
  }

  // Only bars which share physical date blocks constrain each other. A
  // multi-day segment joins all of its overlapping date groups.
  function deskBarsOverlap(a,b,bounds){
    const x=bounds?.get(a),y=bounds?.get(b);
    if(x?.dates&&y?.dates&&!x.dates.some(date=>y.dates.includes(date)))return false;
    return Number(a.dataset.deskStart)<=Number(b.dataset.deskEnd)&&Number(a.dataset.deskEnd)>=Number(b.dataset.deskStart);
  }
  function deskBarOrder(a,b){return Number(a.dataset.deskLane)-Number(b.dataset.deskLane);}
  function packDeskAdaptiveBars(bars,top,bottom,gap,heights,bounds,onFailure){
    const ordered=[...bars].sort(deskBarOrder),placed=new Map();
    for(const bar of ordered){
      const area=bounds?.get(bar);
      let edge=area?.bottom??bottom;
      for(const [other,position] of placed)if(deskBarsOverlap(bar,other,bounds))edge=Math.min(edge,position.top-gap);
      const height=heights.get(bar),y=edge-height;
      if(y<(area?.top??top)-1e-8){onFailure?.(bar);return null;}
      placed.set(bar,{top:y,height});
    }
    return placed;
  }

  // Measure the full text at every allowed font and line spacing. Even if a
  // small single-line fit exists, a larger two-line fit can be more legible.
  // Partial candidates are measured only at the minimum size, and can be
  // selected only when a complete solution for all events is impossible.
  function deskAdaptiveCandidates(bar,pxPerPt,baseFontPx,options,originalHeight,emergency=false){
    const label=bar.querySelector('span');
    if(!label?.textContent)return [{required:Math.min(originalHeight,Math.ceil(options.minPt*pxPerPt*1.05)+2),lines:0,complete:true,blank:true,shown:1}];
    const base=baseFontPx>0?baseFontPx:parseFloat(bar.ownerDocument.defaultView.getComputedStyle(bar).fontSize);
    const sizes=deskLabelCandidates(base,pxPerPt,options.minPt),fits=[];
    prepareDeskLabelBreaks(label);
    const original=label.style.cssText;
    for(const size of sizes){
      for(const compact of [false,true]){
        const lineHeight=Math.ceil(size*(compact?1.05:1.14)*10)/10;
        deskApplyLabelFit(label,{size,lineHeight,lines:1});
        const measured=deskLabelGeometry(bar,label,lineHeight);
        if(measured.lines===1&&measured.widthFits)
          fits.push({size,lineHeight,lines:1,required:measured.content+2,complete:true,compact,shown:1});
      }
    }
    const minSize=sizes.at(-1);
    let minLines=Infinity;
    for(const size of sizes){
      for(const compact of [false,true]){
        const lineHeight=Math.ceil(size*(compact?1.05:1.14)*10)/10;
        deskApplyLabelFit(label,{size,lineHeight,lines:2,emergency});
        const measured=deskLabelGeometry(bar,label,lineHeight),lines=measured.lines;
        if(size===minSize&&compact&&measured.widthFits)minLines=lines;
        if(lines>=2&&lines<=options.lineLimit&&measured.widthFits)
          fits.push({size,lineHeight,lines,required:measured.content+(compact?2:4),complete:true,compact,shown:1,emergency});
      }
    }
    // Prefer intact parenthetical groups, but never add a line solely to
    // separate languages. Compare at identical font size and spacing.
    if(!emergency&&label.dataset&&label.ownerDocument?.createElement&&label.ownerDocument?.createTextNode&&label.replaceChildren&&!fits.some(f=>f.lines===1&&f.size>=base-1e-8)){
      const plans=deskSemanticLabelPlans(label.textContent);
      for(const size of sizes)for(const compact of [false,true]){
        const lineHeight=Math.ceil(size*(compact?1.05:1.14)*10)/10;
        const ordinary=fits.find(f=>f.size===size&&f.compact===compact&&f.complete);
        let naturalLines=ordinary?.lines;
        for(const breakPlan of plans){
          if(breakPlan.breaks.length+1>options.lineLimit)continue;
          deskApplyLabelFit(label,{size,lineHeight,lines:2,breakPlan});
          const measured=deskLabelGeometry(bar,label,lineHeight),lines=measured.lines;
          if(!breakPlan.breaks.length)naturalLines=measured.widthFits?lines:undefined;
          // Never force a language break if that adds lines. If an atomic
          // group itself exceeds the available width, use the old fallback.
          if(breakPlan.breaks.length&&(!Number.isFinite(naturalLines)||lines>naturalLines))continue;
          if(lines>=2&&lines<=options.lineLimit&&measured.widthFits)
            fits.push({size,lineHeight,lines,required:measured.content+(compact?2:4),complete:true,compact,shown:1,breakPlan});
        }
      }
    }
    prepareDeskLabelBreaks(label);
    // Approximate visible coverage from measured line boxes. Keep original
    // text in the DOM and let the final renderer apply the last-line ellipsis.
    const lineHeight=Math.ceil(minSize*1.05*10)/10;
    if(emergency&&!fits.some(f=>f.lines===1)){
      for(let lines=1;lines<=options.lineLimit&&lines<minLines;lines++)
        fits.push({size:minSize,lineHeight,lines,required:lines*lineHeight+2,complete:false,compact:true,shown:Number.isFinite(minLines)?lines/minLines:0,emergency:true});
    }
    label.style.cssText=original;
    return fits.length||!emergency?fits:[{size:minSize,lineHeight,lines:1,required:lineHeight+2,complete:false,compact:true,shown:0,emergency:true}];
  }

  // Remove options that cost at least as much height while improving none of
  // the objectives. Keep distinct normal/compact line-height tradeoffs.
  function deskParetoCandidates(list){
    const dominates=(a,b)=>a.required<=b.required+1e-8&&Number(a.complete)>=Number(b.complete)&&
      a.shown>=b.shown&&(a.breakPlan?.quality||0)>=(b.breakPlan?.quality||0)&&Number(!!a.emergency)<=Number(!!b.emergency)&&(a.size||0)>=(b.size||0)&&a.lines<=b.lines&&Number(!!a.compact)<=Number(!!b.compact)&&
      (a.required<b.required-1e-8||Number(a.complete)>Number(b.complete)||a.shown>b.shown||(a.breakPlan?.quality||0)>(b.breakPlan?.quality||0)||
       Number(!!a.emergency)<Number(!!b.emergency)||(a.size||0)>(b.size||0)||a.lines<b.lines||Number(!!a.compact)<Number(!!b.compact));
    return list.filter(b=>!list.some(a=>a!==b&&dominates(a,b)));
  }
  function deskFitScore(fits){
    const labels=fits.filter(f=>!f.blank),full=labels.filter(f=>f.complete);
    const fontSizes=full.map(f=>f.size),min=fontSizes.length?Math.min(...fontSizes):0,max=fontSizes.length?Math.max(...fontSizes):0;
    return [full.length,labels.reduce((sum,f)=>sum+(f.complete?0:f.shown),0),-full.filter(f=>f.emergency).length,min,
      fontSizes.reduce((sum,size)=>sum+size,0),-(max-min),-labels.reduce((sum,f)=>sum+f.lines,0),
      labels.reduce((sum,f)=>sum+(f.breakPlan?.quality||0),0),-labels.filter(f=>f.compact).length,-fits.reduce((sum,f)=>sum+f.required,0)];
  }
  function deskCompareScore(a,b){
    for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-7)return a[i]-b[i];
    return 0;
  }
  function deskAdaptiveGroups(bars,bounds){
    const remaining=new Set(bars),groups=[];
    while(remaining.size){
      const first=remaining.values().next().value,group=[first];remaining.delete(first);
      for(let i=0;i<group.length;i++)for(const bar of remaining)if(deskBarsOverlap(group[i],bar,bounds)){group.push(bar);remaining.delete(bar);}
      groups.push(group.sort(deskBarOrder));
    }
    return groups;
  }

  // Solve each connected date component, not individual bars. Narrow cases
  // (1–3 labels) are exhaustive after Pareto pruning; larger components use
  // a deterministic node budget, starting with a guaranteed feasible minimum
  // layout. Thus the search never loses a possible all-complete solution.
  function deskOptimizeGroup(group,lists,top,bottom,gap,bounds,onFailure){
    const n=group.length,minimum=list=>[...list].sort((a,b)=>a.required-b.required||deskCompareScore(deskFitScore([b]),deskFitScore([a])))[0];
    let fullLists=group.map(bar=>lists.get(bar).filter(f=>f.complete));
    const pack=fits=>packDeskAdaptiveBars(group,top,bottom,gap,new Map(group.map((bar,i)=>[bar,fits[i].required])),bounds);
    const allFull=fullLists.every(list=>list.length)&&pack(fullLists.map(minimum));
    // Protect parentheses if a complete solution exists for the group.
    // One-line fits are already intact. Do not require a language break;
    // the ordinary font/line objectives rank those optional alternatives.
    if(allFull){
      for(let i=0;i<n;i++){
        if(!fullLists[i].some(f=>f.breakPlan?.groups?.length))continue;
        const intact=f=>f.lines===1||!!f.breakPlan?.groups?.length;
        const trial=fullLists.map((list,j)=>j===i?list.filter(intact):list.filter(f=>!f.emergency));
        if(trial.every(list=>list.length)&&pack(trial.map(minimum)))fullLists=trial;
      }
    }
    let eligible=allFull?fullLists:group.map(bar=>lists.get(bar));
    // Maximize the weakest font exactly whenever every label can be shown.
    // Feasibility is monotone: the smallest-height candidate at a given font
    // floor cannot be beaten geometrically by a larger candidate. This also
    // guarantees balanced type even in long multi-date dependency chains.
    // A font-floor restriction is only safe after wrap quality is fixed.
    // Mixed emergency/word candidates must remain available to the search.
    if(allFull&&fullLists.every(list=>list.every(f=>!!f.emergency===!!list[0].emergency))){
      const levels=[...new Set(fullLists.flatMap(list=>list.filter(f=>!f.blank).map(f=>f.size)))].sort((a,b)=>a-b);
      const atFloor=floor=>fullLists.map(list=>list.filter(f=>f.blank||f.size>=floor-1e-8));
      let low=0,high=levels.length-1;
      while(low<=high){
        const mid=(low+high)>>1,trial=atFloor(levels[mid]);
        if(trial.every(list=>list.length)&&pack(trial.map(minimum))){eligible=trial;low=mid+1;}else high=mid-1;
      }
    }
    if(eligible.some((list,i)=>{if(list.length)return false;onFailure?.(group[i]);return true;}))return null;
    const choices=eligible.map(list=>[...list].sort((a,b)=>deskCompareScore(deskFitScore([b]),deskFitScore([a]))));
    let best=choices.map(minimum);
    if(!packDeskAdaptiveBars(group,top,bottom,gap,new Map(group.map((bar,i)=>[bar,best[i].required])),bounds,onFailure))return null;
    let bestScore=deskFitScore(best),visits=0;
    const limit=n<=3?Infinity:20000,selected=[],placed=new Map();
    // Suffix upper bound on complete labels; never prune a possible better
    // coverage solution. Minimum feasible future heights prune geometric dead ends.
    const remainingFull=new Array(n+1).fill(0);
    const suffix=Array.from({length:n+1},()=>({sum:0,min:Infinity,lines:0,quality:0,compact:0,height:0,emergency:0}));
    for(let i=n-1;i>=0;i--){
      const list=choices[i],after=suffix[i+1],label=list.some(f=>!f.blank),largest=Math.max(...list.map(f=>f.size||0));
      remainingFull[i]=remainingFull[i+1]+Number(list.some(f=>f.complete&&!f.blank));
      suffix[i]={sum:after.sum+largest,min:label?Math.min(after.min,largest):after.min,
        emergency:after.emergency+Math.min(...list.map(f=>Number(!!f.emergency))),
        lines:after.lines+Math.min(...list.map(f=>f.lines)),
        quality:after.quality+Math.max(...list.map(f=>f.breakPlan?.quality||0)),
        compact:after.compact+Math.min(...list.map(f=>Number(!!f.compact))),
        height:after.height+Math.min(...list.map(f=>f.required))};
    }
    const place=(bar,fit,positions)=>{
      const area=bounds?.get(bar);let edge=area?.bottom??bottom;
      for(const [other,position] of positions)if(deskBarsOverlap(bar,other,bounds))edge=Math.min(edge,position.top-gap);
      const y=edge-fit.required;
      return y>=(area?.top??top)-1e-8?{top:y,height:fit.required}:null;
    };
    const smallest=choices.map(minimum);
    const canFinish=i=>{
      const trial=new Map(placed);
      for(let j=i;j<n;j++){const pos=place(group[j],smallest[j],trial);if(!pos)return false;trial.set(group[j],pos);}
      return true;
    };
    function search(i,complete){
      if(++visits>limit||complete+remainingFull[i]<bestScore[0])return;
      if(allFull&&i<n){
        const now=deskFitScore(selected),rest=suffix[i],floor=Math.min(complete?now[3]:Infinity,rest.min);
        const upper=[complete+remainingFull[i],0,now[2]-rest.emergency,Number.isFinite(floor)?floor:0,now[4]+rest.sum,
          now[5],now[6]-rest.lines,now[7]+rest.quality,now[8]-rest.compact,now[9]-rest.height];
        if(deskCompareScore(upper,bestScore)<=0)return;
      }
      if(i===n){const score=deskFitScore(selected);if(deskCompareScore(score,bestScore)>0){bestScore=score;best=selected.slice();}return;}
      const bar=group[i];
      for(const fit of choices[i]){
        if(visits>=limit)break;
        const pos=place(bar,fit,placed);if(!pos)continue;
        selected.push(fit);placed.set(bar,pos);
        if(canFinish(i+1))search(i+1,complete+Number(fit.complete&&!fit.blank));
        selected.pop();placed.delete(bar);
      }
    }
    search(0,0);
    return best;
  }

  function fitDeskAdaptiveLabels(bars,top,bottom,gap,pxPerPt,baseFontPx,options,bounds,onFailure){
    if(!bars.length)return true;
    const original=new Map(bars.map(bar=>[bar,parseFloat(bar.style.height)||bar.offsetHeight]));
    const measuredLists=new Map(bars.map(bar=>[bar,deskAdaptiveCandidates(bar,pxPerPt,baseFontPx,options,original.get(bar))]));
    const chosen=new Map(),heights=new Map();
    for(const group of deskAdaptiveGroups(bars,bounds)){
      let emergencyMeasured=false;
      // Renew the joint layout if the final geometry differs from the
      // candidate measurement. Retain dominated alternatives until verified.
      while(true){
        const candidates=new Map(group.map(bar=>[bar,deskParetoCandidates(measuredLists.get(bar))]));
        const natural=group.map(bar=>candidates.get(bar).filter(f=>f.complete));
        const allNatural=natural.every(list=>list.length)&&packDeskAdaptiveBars(group,top,bottom,gap,
          new Map(group.map((bar,i)=>[bar,Math.min(...natural[i].map(f=>f.required))])),bounds);
        if(!allNatural&&!emergencyMeasured){
          emergencyMeasured=true;
          for(const bar of group){
            const extra=deskAdaptiveCandidates(bar,pxPerPt,baseFontPx,options,original.get(bar),true);
            measuredLists.get(bar).push(...extra.filter(f=>f.emergency));
          }
          continue;
        }
        const fits=deskOptimizeGroup(group,candidates,top,bottom,gap,bounds,onFailure);
        if(!fits)return false;
        group.forEach((bar,i)=>heights.set(bar,fits[i].required));
        const padding=group.map((bar,i)=>Math.max(0,original.get(bar)-fits[i].required));
        const setPadding=fraction=>group.forEach((bar,i)=>heights.set(bar,fits[i].required+padding[i]*fraction));
        const fitsPadding=fraction=>{setPadding(fraction);return !!packDeskAdaptiveBars(group,top,bottom,gap,heights,bounds);};
        if(!fitsPadding(1)){
          let low=0,high=1;
          for(let i=0;i<16;i++){const mid=(low+high)/2;if(fitsPadding(mid))low=mid;else high=mid;}
          setPadding(low);
        }
        const positions=packDeskAdaptiveBars(group,top,bottom,gap,heights,bounds,onFailure);
        if(!positions)return false;
        let retry=false;
        for(const [bar,p] of positions){
          const fit=fits[group.indexOf(bar)],label=bar.querySelector('span');
          bar.style.top=p.top+'px';bar.style.height=p.height+'px';
          if(!label?.textContent||fit.blank)continue;
          deskApplyLabelFit(label,fit);
          if(!fit.complete)continue;
          const actual=deskLabelGeometry(bar,label,fit.lineHeight);
          const needed=Math.max(actual.content,actual.placedContent)+(fit.lines===1||fit.compact?2:4);
          if(!actual.widthFits||actual.lines!==fit.lines||needed>p.height+.01){
            // A candidate that changed line count cannot be represented by
            // its old styles. A height discrepancy feeds back into packing.
            const list=measuredLists.get(bar),index=list.indexOf(fit);
            if(index>=0){
              if(!actual.widthFits||actual.lines!==fit.lines||fit.remeasured)list.splice(index,1);
              else {fit.required=Math.max(fit.required,needed);fit.remeasured=true;}
            }
            retry=true;
          }
        }
        if(retry)continue;
        group.forEach((bar,i)=>chosen.set(bar,fits[i]));
        break;
      }
    }
    const packed=packDeskAdaptiveBars(bars,top,bottom,gap,heights,bounds,onFailure);
    if(!packed)return false;
    for(const [bar,p] of packed){
      const fit=chosen.get(bar),label=bar.querySelector('span');
      bar.style.top=p.top+'px';bar.style.height=p.height+'px';
      if(!label?.textContent||fit.blank)continue;
      deskApplyLabelFit(label,fit);
      // The measured ink may extend outside a compact line box. The bar,
      // not the label, is the clipping boundary for complete text.
      label.style.overflow=fit.complete?'visible':'hidden';
      bar.dataset.deskLabelWrap=fit.lines>1?(fit.emergency?'emergency':'word'):'single';
      delete bar.dataset.deskLabelOverflow;delete bar.dataset.deskLabelLines;
      bar.dataset.deskLabelFit=fit.complete?'complete':'pending';
      if(fit.lines>1)bar.dataset.deskLabelLines=String(fit.lines);
      finalizeDeskBarLabel(bar,fit.lines);
    }
    return true;
  }

  function fitDeskCalendar(page,style,events,fontPx,fontFamily,widthMm){
    const layer=page.querySelector('.range-event-layer');
    if(!layer||!layer.offsetHeight)return;
    const bounds=layer.getBoundingClientRect();
    // The overlay has no padding or border. Preserve its fractional layout size
    // when converting the scaled cell rectangles back to overlay coordinates.
    const layout = layer.ownerDocument.defaultView.getComputedStyle(layer);
    const width = parseFloat(layout.width) || layer.offsetWidth;
    const layerHeight = parseFloat(layout.height) || layer.offsetHeight;
    const sx = bounds.width / width || 1;
    const sy = bounds.height / layerHeight || 1;
    const bottomInset=2;
    const laneGap=1.5;
    const cells=[...page.querySelectorAll('.calendar > .cell:not(.head)')];
    // In the new number-led preset, date-only weeks can use large numbers.
    // A week with schedule bars needs a shared compact date band because the
    // placement solver uses the highest header in the entire week.
    const grid=page.querySelector('.calendar-region.grid-number-led-english');
    if(grid&&layer.ownerDocument.defaultView.getComputedStyle(grid).getPropertyValue?.('--calendar-number-led-schedule-aware')?.trim()==='1'){
      const occupied=new Set();
      cells.forEach((cell,index)=>{
        const dates=[...cell.querySelectorAll('.day-block[data-date]')].filter(block=>block.children.length).map(block=>block.dataset.date);
        if(dates.some(date=>events.some(event=>event.startDate<=date&&(event.endDate||event.startDate)>=date)))occupied.add(Math.floor(index/7));
      });
      cells.forEach((cell,index)=>cell.toggleAttribute('data-number-led-schedule-row',occupied.has(Math.floor(index/7))));
    }
    const byDate=new Map();
    const rows=new Map();
    cells.forEach((cell,index)=>{
      const box=cell.getBoundingClientRect();
      const blocks=[...cell.querySelectorAll('.day-block[data-date]')];
      blocks.forEach((block,part)=>{
        if(!block.children.length)return;
        const start=block.getBoundingClientRect().top;
        const dateLine=block.querySelector('.ann-heading, .day-head-row');
        const belowDate=[...block.querySelectorAll('.ann-bottom, .calendar-reference.special, .calendar-vacation-label')];
        const dateBottom=dateLine?.getBoundingClientRect().bottom??start;
        const headerBottom=Math.max(dateBottom,...belowDate.map(node=>node.getBoundingClientRect().bottom));
        const headerGap=belowDate.length?1.5:2;
        const borderBottom = parseFloat(layer.ownerDocument.defaultView.getComputedStyle(cell).borderBottomWidth) || 0;
        const limit=part+1<blocks.length?block.nextElementSibling.getBoundingClientRect().top:box.bottom-borderBottom*sy;
        const row=Math.floor(index/7);
        const area={date:block.dataset.date,x:(box.left-bounds.left)/sx+2,width:box.width/sx-4,
          top:(headerBottom-bounds.top)/sy+headerGap,bottom:(limit-bounds.top)/sy-bottomInset,row,column:index%7};
        byDate.set(area.date,area);
        if(!rows.has(row))rows.set(row,[]);
        rows.get(row).push(area);
      });
    });
    const {minimum,height}=deskScheduleMetrics(style,fontPx);
    const markerHeight=8;
    const addBox=(area,top,className)=>{
      const node=layer.ownerDocument.createElement('div');
      node.className=className;
      Object.assign(node.style,{position:'absolute',left:area.x+'px',top:top+'px',width:Math.max(0,area.width)+'px',boxSizing:'border-box'});
      layer.append(node);
      return node;
    };
    const mark=(area,count)=>{
      if(!count||style.overflowStyle==='hide'||area.bottom-area.top<markerHeight)return;
      const marker=addBox(area,Math.max(area.top,area.bottom-markerHeight),'desk-schedule-overflow');
      marker.textContent='+'+count;
      marker.title='표시하지 못한 일정 '+count+'건';
      Object.assign(marker.style,{height:markerHeight+'px',lineHeight:markerHeight+'px',fontSize:'7px',fontWeight:'700',color:'#526071',textAlign:'right'});
    };
    if(style.displayMode==='text'){
      const sorted=[...events].sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0)||a.startDate.localeCompare(b.startDate));
      for(const area of byDate.values()){
        const active=deskTextEventsForDate(sorted,area.date,style.rangeEachDay);
        if(!active.length)continue;
        const node=addBox(area,area.top,'desk-schedule-text');
        const available=Math.max(0,Math.floor(area.bottom-area.top));
        const lineHeight=style.joinText?height:Math.max(minimum,Math.min(height,Math.floor(available/active.length)));
        Object.assign(node.style,{overflow:'hidden',fontFamily,fontSize:fontPx+'px',lineHeight:lineHeight+'px',maxHeight:available+'px',overflowWrap:'anywhere'});
        const fill=budget=>{
          node.replaceChildren();
          let shown=0;
          for(const event of active){
            const label=layer.ownerDocument.createElement('span');
            label.textContent=(style.joinText&&shown?' / ':'')+(style.bullet?'• ':'')+event.title;
            if(!style.joinText)Object.assign(label.style,{display:'block',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'});
            if(event.color)label.style.color=event.color;
            node.append(label);
            if(node.scrollHeight>budget){label.remove();break;}
            shown++;
          }
          return shown;
        };
        let shown=fill(available);
        if(shown<active.length&&style.overflowStyle!=='hide')shown=fill(Math.max(0,available-markerHeight));
        if(shown){
          const markerSpace=shown<active.length&&style.overflowStyle!=='hide'?markerHeight:0;
          node.style.top=Math.max(area.top,area.bottom-markerSpace-node.scrollHeight)+'px';
        }else node.remove();
        mark(area,active.length-shown);
      }
      return;
    }
    const pxPerPt=physicalFontPx({fontSizePt:1},page.clientWidth,widthMm);
    const adaptive=deskAdaptiveOptions(style);
    const hidden=JSON.parse(layer.dataset.hiddenSchedule||'{}');
    const bars=[...layer.querySelectorAll('[data-desk-lane]')];
    for(const [row,areas] of rows){
      const top=Math.max(...areas.map(area=>area.top));
      const bottom=Math.min(...areas.map(area=>area.bottom));
      const gap=laneGap;
      const rowBars=bars.filter(bar=>Number(bar.dataset.deskRow)===row);
      // Legacy documents keep their normal one-line layout. Only when the
      // fixed lanes cannot display everything do we use the joint solver.
      // Explicitly enabled adaptive mode always uses the joint solver.
      const legacyLanes=Math.max(0,...rowBars.map(bar=>Number(bar.dataset.deskLane)+1));
      const legacyAvailable=bottom-top-(style.overflowStyle!=='hide'&&areas.some(area=>hidden[area.date])?markerHeight:0);
      const legacyTooCrowded=legacyLanes*minimum+Math.max(0,legacyLanes-1)*gap>legacyAvailable;
      const configured=Number(style.fontSizePt)>0?fontPx:undefined;
      const legacyNeedsWrap=()=>rowBars.some(bar=>{
        if(!bar.querySelector('span')?.textContent)return false;
        if(configured)bar.style.fontSize=configured+'px';
        if(fitDeskBarLabel(bar,pxPerPt,configured)!==true)return true;
        const label=bar.querySelector('span');
        if(!label?.getBoundingClientRect||!bar.getBoundingClientRect)return false;
        const font=parseFloat(label.style.fontSize)||configured||parseFloat(bar.ownerDocument.defaultView.getComputedStyle(bar).fontSize);
        const lineHeight=parseFloat(bar.ownerDocument.defaultView.getComputedStyle(label).lineHeight)||font*1.14;
        const measured=deskLabelGeometry(bar,label,lineHeight);
        return measured.lines!==1||measured.placedContent>(parseFloat(bar.style.height)||bar.offsetHeight)+.01;
      });
      if(adaptive&&(style.autoBarHeight===true||legacyTooCrowded||legacyNeedsWrap())){
        // Do not reserve equally sized lanes or drop a lane before measuring
        // text. A segment only borrows space from the dates that it covers.
        // Preserve the date heading, split-cell boundary and overflow marker.
        const covered=bar=>areas.filter(area=>bar.dataset.deskVisibleDates
          ?bar.dataset.deskVisibleDates.split(',').includes(area.date)
          :area.column>=Number(bar.dataset.deskStart)&&area.column<=Number(bar.dataset.deskEnd));
        const relevant=new Map(rowBars.map(bar=>[bar,covered(bar)]));
        const visible=[...rowBars];
        for(const bar of visible){
          bar.style.height=height+'px';
          bar.style.boxShadow='none';
          if(configured)bar.style.fontSize=configured+'px';
          // Reset width/overflow from pristine markup, but never cap the
          // candidate font by the old equal-height lane.
          resetDeskBarLabel(bar);
        }
        const boundsFor=()=>new Map(visible.map(bar=>{
          const dates=relevant.get(bar);
          return [bar,{
            dates:dates.length?dates.map(a=>a.date):undefined,
            top:dates.length?Math.max(...dates.map(a=>a.top)):top,
            bottom:dates.length?Math.min(...dates.map(a=>a.bottom-(style.overflowStyle!=='hide'&&hidden[a.date]?markerHeight:0))):bottom
          }];
        }));
        // First attempt all events; only a true physical impossibility after
        // compact fitting can hide an event. Remove the lowest-priority lane
        // that conflicts with the others, not unrelated dates.
        while(visible.length){
          const bounds=boundsFor();
          let blocked;
          if(fitDeskAdaptiveLabels(visible,top,bottom,gap,pxPerPt,configured,adaptive,bounds,bar=>{blocked=bar;}))break;
          // The allocator reports the exact first unplaceable bar, not the
          // highest numerical lane in an unrelated part of the week.
          const remove=blocked||visible.at(-1);
          visible.splice(visible.indexOf(remove),1);
          for(const area of relevant.get(remove))hidden[area.date]=(hidden[area.date]||0)+1;
          remove.remove();
        }
        continue;
      }
      const lanes=Math.max(0,...rowBars.map(bar=>Number(bar.dataset.deskLane)+1));
      const available=Math.max(0,bottom-top);
      const minHeight=minimum;
      const withMarker=style.overflowStyle!=='hide'&&(areas.some(area=>hidden[area.date])||lanes*minHeight+Math.max(0,lanes-1)*gap>available);
      const space=Math.max(0,available-(withMarker?markerHeight:0));
      const limit=Math.min(lanes,Math.floor((space+gap)/(minHeight+gap)));
      const laneHeight=Math.min(height,Math.floor((space+gap)/Math.max(1,limit))-gap);
      for(const bar of rowBars){
        const lane=Number(bar.dataset.deskLane);
        if(lane>=limit){
          for(const area of areas)if(bar.dataset.deskVisibleDates?bar.dataset.deskVisibleDates.split(',').includes(area.date):area.column>=Number(bar.dataset.deskStart)&&area.column<=Number(bar.dataset.deskEnd))
            hidden[area.date]=(hidden[area.date]||0)+1;
          bar.remove();
          continue;
        }
        // Lane zero remains nearest the bottom, as in the original desk layout.
        bar.style.top=bottom-(withMarker?markerHeight:0)-(lane+1)*laneHeight-lane*gap+'px';
        bar.style.height=laneHeight+'px';
        bar.style.boxShadow='none';
        const label=bar.querySelector('span');
        if((!style.displayMode||style.displayMode==='bar')&&label){
          // Bar markup may have been cloned from a differently sized editor
          // canvas; use the target surface's physical font size.
          if(Number(style.fontSizePt)>0)bar.style.fontSize=fontPx+'px';
          const configured=Number(style.fontSizePt)>0?fontPx:undefined;
          fitDeskBarLabel(bar,pxPerPt,configured);
        }
        if(style.displayMode==='line'&&label){
          label.style.fontSize=fontPx+'px';
          label.style.lineHeight=Math.max(0,laneHeight-1)+'px';
          label.style.height=Math.max(0,laneHeight-1)+'px';
          bar.querySelector('i')?.style.setProperty('top',laneHeight-1+'px');
        }
      }
      if(!style.displayMode||style.displayMode==='bar'){
        const visible=rowBars.filter(bar=>bar.parentNode===layer);
        fitDeskSingleColumnLabels(visible,areas,gap,pxPerPt,Number(style.fontSizePt)>0?fontPx:undefined);
      }
    }
    for(const area of byDate.values())mark(area,hidden[area.date]||0);
  }
  root.ACDLSharedSchedule = Object.freeze({ version, isVacationRange, vacationOnDate, vacationBackground, vacationColor, deskScheduleDefaults, deskScheduleMetrics, deskTextEventsForDate, fitDeskBarLabel, fitDeskMultilineLabel, finalizeDeskBarLabel, deskLabelOverflows, deskSemanticLabelPlans, fitDeskSingleColumnLabels, deskAdaptiveOptions, packDeskAdaptiveBars, fitDeskAdaptiveLabels, fitDeskCalendar, physicalFontPx, fitPhysicalLanes, displayModes, displayStyle, transitionDisplayStyle, fitDisplayLanes, displaySegment, monthSchedule, resolveScheduleEvents, resolveYearScheduleEvents, renderYearScheduleMarkup, renderScheduleMarkup, fitEventList });
})(globalThis);



