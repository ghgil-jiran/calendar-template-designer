/* Shared screen markup for the designer and user service checklist widget. */
(function (root) {
  "use strict";
  const version = "0.1.0-preview.1";
  function escapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  function renderChecklist(model) {
    const itemCount = Math.max(1, Math.min(20, Number.isFinite(Number(model?.itemCount)) ? Math.trunc(Number(model.itemCount)) : 6));
    const rows = Array.from({ length: itemCount }, () => '<div class="planner-check-row"><span></span><span></span><span></span></div>').join("");
    return '<div class="widget-memo shared-screen-memo" data-memo-layout="checklist"><strong class="planner-ribbon">' + escapeText(model?.title ?? "MEMO") + '</strong><div class="planner-check-list" style="grid-template-rows:auto repeat(' + itemCount + ',1fr)"><div class="planner-check-row header"><span>DATE</span><span>TO DO</span><span></span></div>' + rows + '</div></div>';
  }
  function resolveYearlyPlan(source, fallbackYear) {
    const number = (value, fallback, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : fallback));
    const startMonth = number(source?.startMonth, 1, 1, 12);
    const baseYear = Number(source?.baseYear) || Number(fallbackYear) || new Date().getFullYear();
    const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const yearlyMonths = Array.from({ length: 12 }, (_, index) => {
      const zero = startMonth - 1 + index, month = zero % 12 + 1, year = baseYear + Math.floor(zero / 12);
      const transition = year !== baseYear;
      return { year, month, transition, label: source?.monthLabelStyle === "number-ko"
        ? (transition ? year + " " : "") + month + "월"
        : month + " " + monthNames[month - 1] + (transition ? " · " + year : "") };
    });
    return {
      title: source?.title || "메모",
      yearlyColumns: number(source?.yearlyColumns, 4, 2, 6),
      linesPerMonth: number(source?.linesPerMonth, 4, 0, 12),
      yearlyGroupSize: [3, 4].includes(Number(source?.yearlyGroupSize)) ? Number(source.yearlyGroupSize) : 0,
      yearlyLayoutType: source?.yearlyLayoutType || "yearly-open-grid",
      yearlyContainerStyle: source?.yearlyContainerStyle || "none",
      yearlyMonths,
    };
  }
  function renderYearlyPlan(model) {
    const layouts = ["yearly-open-grid", "yearly-month-cards", "yearly-vertical-groups", "yearly-horizontal-groups"];
    const layout = layouts.includes(model?.yearlyLayoutType) ? model.yearlyLayoutType : "yearly-open-grid";
    const columns = Math.max(2, Math.min(6, Number(model?.yearlyColumns) || 4));
    const lines = Math.max(0, Math.min(12, Number(model?.linesPerMonth) || 0));
    const groupSize = [3, 4].includes(Number(model?.yearlyGroupSize)) ? Number(model.yearlyGroupSize) : 0;
    const months = Array.isArray(model?.yearlyMonths) ? model.yearlyMonths.slice(0, 12) : [];
    const renderMonth = (entry) => '<section><b>' + escapeText(entry.label) + '</b><div>' + Array.from({ length: lines }, () => '<i></i>').join('') + '</div></section>';
    const content = groupSize
      ? Array.from({ length: Math.ceil(months.length / groupSize) }, (_, index) => '<div class="yearly-plan-group">' + months.slice(index * groupSize, (index + 1) * groupSize).map(renderMonth).join('') + '</div>').join('')
      : months.map(renderMonth).join('');
    return '<div class="widget-memo yearly-plan-grid yearly-layout-' + layout + '" data-container-style="' + escapeText(model?.yearlyContainerStyle || "none") + '" style="--yearly-cols:' + columns + '"><strong class="yearly-plan-title">' + escapeText(model?.title || "메모") + '</strong><div class="yearly-plan-months">' + content + '</div></div>';
  }
  // A date-based presentation of the existing daily planner, shared by all surfaces.
  function projectHolidayDates(project, { respectVisibility = true } = {}) {
    return root.ACDLSharedMiniCalendar.projectHolidayDates(project,{respectVisibility});
  }
  function resolveDailyPlan(element, page = {}, defaults = {}) {
    const value = {...(element?.value || {}), ...(element?.runtimeWidget || {}), ...element};
    const year = Number(page.calendarYear ?? value.calendarYear ?? value.year ?? defaults.year);
    const month = Number(page.calendarMonth ?? value.calendarMonth ?? value.month ?? defaults.startMonth);
    if (!Number.isInteger(year) || year < 1900 || year > 9999 || !Number.isInteger(month) || month < 1 || month > 12) return null;
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const holidays = new Set(value.holidayDates ?? defaults.holidayDates ?? []);
    const date = day => {
      if (day > count || day < 1) return null;
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const key = year + '-' + String(month).padStart(2,'0') + '-' + String(day).padStart(2,'0');
      const dateInk=root.ACDLCalendarDomain?.scheduleDateColor(defaults.project,key,holidays.has(key),{weekday:element.style?.color||"#20282b",sunday:element.style?.sundayColor||"#b53443",saturday:element.style?.saturdayColor||"#35659b"});
      return {day, weekday, ...(dateInk?{dateInk}:{}),label:['일','월','화','수','목','금','토'][weekday], holiday:holidays.has(key), date:key};
    };
    return {year, month, title:value.title || '일일 자기주도 계획', rows:Array.from({length:16}, (_,i) => [i < 15 ? date(i+1) : null, date(i+16)])};
  }
  function renderDailyPlan(model, style = {}) {
    if (!model) return '';
    const color = (key, fallback) => /^#[0-9a-f]{3,8}$/i.test(style[key] || '') ? style[key] : fallback;
    const ink=color('color','#20282b'), sunday=color('sundayColor','#b53443'), saturday=color('saturdayColor','#35659b');
    const scale=key=>Math.max(.6,Math.min(2,Number(style[key]||100)/100));
    const dateScale=scale('dateScale'),titleScale=scale('titleScale');
    const accent=color('titleColor','#719da4'), line=color('lineColor','#d5dbd7'), stripe=color('stripeColor','#edf0e9');
    const rows=model.rows.map((pair,i) => {
      const y=136+i*47;
      return '<rect x="0" y="'+y+'" width="1000" height="47" fill="'+(i%2?stripe:'#ffffff')+'"/><path d="M0 '+(y+47)+'H1000" stroke="'+line+'" stroke-width=".7"/>'+pair.map((entry,col)=>entry?'<text data-plan-date="'+entry.date+'" data-weekday="'+entry.weekday+'" x="'+(col*500+22)+'" y="'+(y+30)+'" fill="'+(/^#[0-9a-f]{6}$/i.test(entry.dateInk||"")?entry.dateInk:entry.holiday||entry.weekday===0?sunday:entry.weekday===6?saturday:ink)+'" font-size="'+(23*dateScale)+'" font-weight="700">'+entry.day+'<tspan fill="'+(entry.holiday||entry.weekday===0?sunday:entry.weekday===6?saturday:ink)+'" font-size="'+(16*dateScale)+'"> '+entry.label+'</tspan></text>':'').join('');
    }).join('');
    return '<svg class="shared-daily-plan" style="font-family:'+escapeText(String(style.fontFamily||'inherit').replace(/[;{}]/g,''))+'" data-memo-layout="daily-plan" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 900" preserveAspectRatio="none" role="img" aria-label="'+model.year+'년 '+model.month+'월 '+escapeText(model.title)+'"><text x="500" y="48" text-anchor="middle" fill="'+accent+'" font-size="'+(35*titleScale)+'" font-weight="700">'+model.month+'월의</text><text x="500" y="100" text-anchor="middle" fill="'+accent+'" font-size="'+(40*titleScale)+'" font-weight="700">'+escapeText(model.title)+'</text>'+rows+'<path d="M88 136V888 M500 136V888 M588 136V888" stroke="'+line+'" stroke-width=".7"/></svg>';
  }
  function renderMonthlyWriting(element, page, defaults = {}) {
    const config={...element?.value,...element?.runtimeWidget,...element};
    if(!['month-writing-grid','habit-tracker'].includes(config.memoLayout))return '';
    const year=Number(page?.calendarYear??config.calendarYear??defaults.year);
    const month=Number(page?.calendarMonth??config.calendarMonth);
    if(!Number.isInteger(year)||!Number.isInteger(month)||month<1||month>12)return '';
    const dayCount=new Date(Date.UTC(year,month,0)).getUTCDate(), weekdays=[...'일월화수목금토'];
    const text=(x,y,value,size=22,color='#24372d')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}">${escapeText(value)}</text>`;
    const rect=(x,y,w,h,fill,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
    let content;
    if(config.memoLayout==='habit-tracker'&&['compact-column','compact-row','compact-column-v2','compact-row-v2'].includes(config.style?.habitTrackerLayout)){
      // Monthly-front variant only: 8-day blocks sized for the side panel,
      // without stretching the established full-page recorder.
      const improved=config.style.habitTrackerLayout.endsWith('-v2');
      const cols=config.style.habitTrackerLayout.startsWith('compact-column')?1:2;
      const rows=(Array.isArray(config.habitRows)&&config.habitRows.length?config.habitRows:[{label:'학습',mode:'check'},{label:'독서',mode:'check'},{label:'운동',mode:'check'}]).slice(0,3);
      const color=(key,fallback)=>/^#[0-9a-f]{6}$/i.test(config.style?.[key]||'')?config.style[key]:fallback;
      const ink=color('color','#243640'),line=color('lineColor','#b9c5ca'),accent=color('titleColor','#496a78');
      const bw=496,bh=improved?154:112,header=improved?30:24,labelW=improved?72:88,cell=(bw-labelW)/8;
      const mark=improved?28:14,fs=improved?21:14;
      const blocks=Array.from({length:Math.ceil(dayCount/8)},(_,period)=>{
        const x=period%cols*(bw+8),y=Math.floor(period/cols)*(bh+7),first=period*8+1,count=Math.min(8,dayCount-first+1);
        let body=rect(x,y,bw,bh,'none',line)+rect(x,y,bw,header,'#eef3f4')+text(x+5,y+(improved?22:17),'일자',fs,accent);
        for(let i=0;i<count;i++){
          const cx=x+labelW+i*cell;
          body+=text(cx+14,y+(improved?22:17),first+i,fs,ink);
          body+='<path d="M'+cx+' '+y+'v'+bh+'" stroke="'+line+'" stroke-width=".7"/>';
        }
        const rowH=(bh-header)/rows.length;
        rows.forEach((row,index)=>{
          const ry=y+header+index*rowH;
          body+='<path d="M'+x+' '+ry+'h'+bw+'" stroke="'+line+'" stroke-width=".7"/>'+text(x+5,ry+rowH*.68,row.label,fs,ink);
          for(let i=0;i<count;i++){
            const cx=x+labelW+i*cell+cell/2;
            body+=row.mode==='write'?'<path d="M'+(cx-12)+' '+(ry+rowH*.74)+'h24" stroke="'+line+'"/>':rect(cx-mark/2,ry+rowH/2-mark/2,mark,mark,'none',improved?accent:line);
          }
        });
        return body;
      }).join('');
      const width=cols*(bw+8)-8,height=Math.ceil(Math.ceil(dayCount/8)/cols)*(bh+7)-7;
      return '<svg class="shared-writing-planner" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+month+'월 습관 기록표" font-family="system-ui,sans-serif">'+blocks+'</svg>';
    }
    if(config.memoLayout==='habit-tracker'){
      const rows=Array.isArray(config.habitRows)&&config.habitRows.length ? config.habitRows.slice(0,5)
        : [{label:'운동',mode:'check'},{label:'식단 기록',mode:'check'},{label:'금주',mode:'check'},{label:'달리기 · km',mode:'write'},{label:'몸무게 · kg',mode:'write'}];
      const fills=['#dfe8d8','#dce8f3','#f5e5cd','#eadff0'];
      content=Array.from({length:4},(_,period)=>{
        const x=period%2*508,y=Math.floor(period/2)*308,first=period*8+1;
        const dates=Array.from({length:Math.min(8,dayCount-first+1)},(_,index)=>first+index);
        return rect(x,y,492,292,'#fffdf7')+rect(x,y,492,34,fills[period])+text(x+8,y+24,'일자',21)
          + dates.map((day,index)=>text(x+123+index*45,y+24,day,20)).join('')
          + rows.map((row,index)=>{
            const top=y+47+index*48;
            return text(x+8,top+24,row.label,17)+dates.map((_,col)=>{
              const left=x+122+col*45;
              return row.mode==='check'?rect(left,top+3,17,17,'none','#577062')
                : `<path d="M${left} ${top+23}h27" stroke="#577062"/>`;
            }).join('');
          }).join('');
      }).join('');
    }else{
      const weekStart=(config.weekStart??defaults.weekStart)==='monday'?1:0;
      const offset=(new Date(Date.UTC(year,month-1,1)).getUTCDay()-weekStart+7)%7;
      const rows=Math.max(5,Math.ceil((offset+dayCount)/7)), width=1000/7,height=560/rows;
      const holidays=new Set(defaults.holidayDates??config.holidayDates??[]);
      const color=(weekday,holiday)=>holiday||weekday===0?'#a63d39':weekday===6?'#355e80':'#24372d';
      content=Array.from({length:7},(_,i)=>text(i*width+7,29,weekdays[(i+weekStart)%7],19,color((i+weekStart)%7))).join('')
        +Array.from({length:rows*7},(_,i)=>{
          const x=i%7*width,y=40+Math.floor(i/7)*height,day=i-offset+1;
          const key=`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          return rect(x,y,width,height,'none','#c3cbd0')+(day>=1&&day<=dayCount
            ? text(x+8,y+19,day,20,(root.ACDLCalendarDomain?.scheduleDateColor(defaults.project,key,holidays.has(key),{weekday:color(1,false),sunday:color(0,false),saturday:color(6,false)})||color((i%7+weekStart)%7,holidays.has(key)))) : '');
        }).join('');
    }
    return `<svg class="shared-writing-planner" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 600" preserveAspectRatio="none" role="img" aria-label="${month}월 기록표" font-family="system-ui, sans-serif">${content}</svg>`;
  }
  // Writing-only planner layouts: SVG rules remain vector in both Runtime and print.
  function renderWritingPlanner(element) {
    const layout=element?.memoLayout;
    if(!['weekly-columns','striped-checklist','split-notes'].includes(layout)) return '';
    const style=element.style||{};
    const color=(key,fallback)=>/^#[0-9a-f]{6}$/i.test(style[key]||'')?style[key]:fallback;
    const ink=color('color','#dc9700'),line=color('lineColor',ink),stripe=color('stripeColor','#fcf0d1');
    const font=escapeText(String(style.fontFamily||'Arial').replace(/[;{}]/g,''));
    const defaultWidth=layout==='weekly-columns'?86:layout==='split-notes'?32.8:24.5;
    const width=Math.max(1,Number(element.width)||defaultWidth),heightPct=Math.max(1,Number(element.height)||(layout==='weekly-columns'?33:43));
    const unit=1000/(width*13),height=1000*heightPct*180/(width*260),fontSize=Math.max(8,Math.min(36,Number(style.fontSize)||18))*unit;
    const top=element.hideTitle?0:fontSize*1.9,lineWidth=.55*unit;
    const heading=element.hideTitle?'':'<text x="0" y="'+(fontSize*1.1)+'" fill="'+ink+'" font-size="'+fontSize+'" font-weight="700">'+escapeText(element.title||'')+'</text>';
    let body='';
    if(layout==='weekly-columns') {
      body=Array.from({length:7},(_,i)=>{
        const x=i*1000/7,w=1000/7,box=14*unit;
        return '<rect x="'+x+'" y="'+top+'" width="'+w+'" height="'+(height-top)+'" fill="none" stroke="'+line+'" stroke-width="'+lineWidth+'"/><rect x="'+(x+9*unit)+'" y="'+(top+8*unit)+'" width="'+box+'" height="'+box+'" fill="none" stroke="'+line+'" stroke-width="'+lineWidth+'"/><text x="'+(x+w/2+7*unit)+'" y="'+(top+23*unit)+'" text-anchor="middle" fill="'+ink+'" font-size="'+(17*unit)+'" font-weight="700">'+['MON','TUE','WED','THU','FRI','SAT','SUN'][i]+'</text>';
      }).join('');
    } else if(layout==='striped-checklist') {
      const count=Math.max(1,Math.min(20,Math.trunc(Number(element.itemCount)||11))),step=(height-top)/count,box=10*unit;
      body=Array.from({length:count},(_,i)=>{const y=top+i*step;return '<rect x="0" y="'+y+'" width="1000" height="'+step+'" fill="'+(i%2?'#ffffff':stripe)+'"/><path d="M0 '+(y+step)+'H1000" fill="none" stroke="'+line+'" stroke-width="'+lineWidth+'"/><rect x="'+(8*unit)+'" y="'+(y+(step-box)/2)+'" width="'+box+'" height="'+box+'" fill="none" stroke="'+line+'" stroke-width="'+lineWidth+'"/>';}).join('');
    } else {
      const step=(height-top)/11;
      body=Array.from({length:4},(_,i)=>'<path d="M0 '+(top+(i+1)*step)+'H1000" stroke="'+line+'" stroke-width="'+lineWidth+'"/>').join('');
      const y=top+5*step;
      body+='<rect x="0" y="'+y+'" width="1000" height="'+(height-y)+'" fill="'+stripe+'"/>'+[7.25,8.25,9.25,10.25].map(i=>'<path d="M35 '+(top+i*step)+'H960" stroke="'+line+'" stroke-width="'+lineWidth+'"/>').join('');
    }
    return '<svg class="shared-writing-planner" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 '+height+'" preserveAspectRatio="none" role="img" aria-label="'+escapeText(element.title||layout)+'" data-memo-layout="'+layout+'" style="font-family:'+font+'">'+heading+body+'</svg>';
  }
  // Structured planners are single editable objects; date and style changes reflow the entire grid.
  const plannerStyles=Object.freeze([
    ['date-grid','날짜별 메모 격자형'],['weekly-bands','주간 일정 메모형'],['habit-cards','습관 기록형'],
    ['member-lanes','다중 기록표형'],['time-blocks','시간대별 계획형'],['daily-notes','한 줄 기록형']
  ]);
  const annualPlannerStyles=Object.freeze([
    ['yearly-open-grid','월 구분 박스 없음'],['yearly-month-cards','월별 개별 박스형'],
    ['yearly-vertical-groups','세로 3개월 그룹형'],['yearly-horizontal-groups','가로 4개월 그룹형']
  ]);
  function plannerSurface(element){
    const style=element.style||{},bound=(value,fallback,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(value))?Number(value):fallback));
    const color=(key,fallback)=>/^#[0-9a-f]{3,8}$/i.test(style[key]||'')?style[key]:fallback;
    const font=escapeText(String(style.fontFamily||'inherit').replace(/[;{}]/g,''));
    const size=bound(style.fontSize,14,6,36)*1.65,ink=color('color','#253653'),line=color('lineColor','#afbac5'),accent=color('titleColor',ink),fill=color('cellBackground','none'),stroke=bound(style.lineWidth,.6,0,4);
    const dash=style.lineStyle==='dotted'?' stroke-dasharray="2 3"':style.lineStyle==='dashed'?' stroke-dasharray="7 4"':'';
    const text=(x,y,value,fs=size,c=ink,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+fs+'" fill="'+c+'"'+extra+'>'+escapeText(value)+'</text>';
    const border=color('plannerBorderColor',line),borderWidth=bound(style.plannerBorderWidth,stroke,0,4);
    const rect=(x,y,w,h,bg=fill,outline=border)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+bg+'" stroke="'+outline+'" stroke-width="'+borderWidth+'"/>';
    const rule=(x,y,w)=>style.lineStyle==='none'?'':'<path d="M'+x+' '+y+'h'+Math.max(0,w)+'" fill="none" stroke="'+line+'" stroke-width="'+stroke+'"'+dash+'/>';
    const lines=(x,y,w,h,count)=>Array.from({length:count},(_,i)=>rule(x,y+(i+1)*h/(count+1),w)).join('');
    const svg=(content,kind)=>'<svg class="shared-writing-planner" xmlns="http://www.w3.org/2000/svg" data-memo-layout="'+kind+'" width="100%" height="100%" viewBox="0 0 1000 650" preserveAspectRatio="none" font-family="'+font+'" overflow="hidden">'+content+'</svg>';
    const shorten=(value,width,fs=size)=>{const chars=Array.from(String(value??'')),max=Math.max(1,Math.floor(width/(fs*.88)));return chars.length>max?chars.slice(0,Math.max(0,max-1)).join('')+'…':chars.join('');};
    return {style,bound,color,size,ink,line,accent,fill,stroke,text,rect,rule,lines,svg,shorten};
  }
  function renderStructuredYearlyPlan(element,defaults={}){
    const p=plannerSurface(element),{style,bound,text,rect,lines,svg,size,accent,line}=p;
    const model=resolveYearlyPlan({...element,startMonth:element.startMonth||defaults.startMonth,baseYear:defaults.year||element.baseYear},defaults.year);
    const layout=annualPlannerStyles.some(([id])=>id===element.yearlyLayoutType)?element.yearlyLayoutType:'yearly-open-grid';
    const horizontal=layout==='yearly-horizontal-groups',vertical=layout==='yearly-vertical-groups';
    const cols=horizontal||vertical?4:model.yearlyColumns,rows=Math.ceil(12/cols),gap=bound(style.plannerGap,10,0,35),top=element.hideTitle?0:45;
    const w=(1000-gap*(cols-1))/cols,h=(650-top-gap*(rows-1))/rows;
    let content=element.hideTitle?'':text(8,32,element.title||'연간 계획표',size*1.15,accent,' font-weight="700"');
    if(horizontal)for(let r=0;r<rows;r++)content+=rect(0,top+r*(h+gap),1000,h,'none');
    if(vertical)for(let c=0;c<cols;c++)content+=rect(c*(w+gap),top,w,650-top,'none');
    model.yearlyMonths.forEach((m,i)=>{
      const c=vertical?Math.floor(i/3):i%cols,r=vertical?i%3:Math.floor(i/cols),x=c*(w+gap),y=top+r*(h+gap);
      if(layout==='yearly-month-cards')content+=rect(x,y,w,h);
      content+=text(x+6,y+size+5,p.shorten(m.label,w-12),size,accent,' font-weight="700"');
      content+=lines(x+6,y+size+10,w-12,Math.max(0,h-size-15),model.linesPerMonth);
    });
    return svg(content,'yearly-grid');
  }
  function renderMonthlyScheduler(element,page={},defaults={}){
    const year=Number(page.calendarYear),month=Number(page.calendarMonth);
    if(!Number.isInteger(year)||year<1900||year>9999||!Number.isInteger(month)||month<1||month>12)return '';
    const p=plannerSurface(element),{style,bound,color,size,text,rect,lines,svg,line,accent}=p;
    const mode=plannerStyles.some(([id])=>id===style.schedulerPreset)?style.schedulerPreset:'date-grid';
    const count=new Date(Date.UTC(year,month,0)).getUTCDate(),weekStart=(defaults.weekStart||element.weekStart)==='monday'?1:0;
    const offset=(new Date(Date.UTC(year,month-1,1)).getUTCDay()-weekStart+7)%7,weekCount=Math.ceil((offset+count)/7);
    const date=day=>year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
    const holidays=new Set(defaults.holidayDates||[]),dayColor=day=>root.ACDLCalendarDomain?.scheduleDateColor(defaults.project,date(day),holidays.has(date(day)),{weekday:p.ink,sunday:color("sundayColor","#ba4242"),saturday:color("saturdayColor","#3466ad")})||(holidays.has(date(day))||new Date(Date.UTC(year,month-1,day)).getUTCDay()===0?color('sundayColor','#ba4242'):new Date(Date.UTC(year,month-1,day)).getUTCDay()===6?color('saturdayColor','#3466ad'):p.ink);
    const events=(defaults.events||[]).filter(ev=>ev&&/^\d{4}-\d{2}-\d{2}$/.test(ev.startDate||''));
    const onDay=day=>events.filter(ev=>ev.startDate<=date(day)&&(ev.endDate||ev.startDate)>=date(day));
    const rowLines=bound(style.plannerLines,3,0,12),top=element.hideTitle?0:45;
    let content=element.hideTitle?'':text(8,32,element.title||month+'월 스케줄러',size*1.15,accent,' font-weight="700"');
    const cell=(x,y,w,h,label,ink=accent)=>rect(x,y,w,h)+text(x+5,y+size+4,p.shorten(label,w-10),size,ink,style.schedulerWeekLabelInline===true?' font-weight="700"':'');
    if(mode==='date-grid'){
      const w=1000/7,head=35,h=(650-top-head)/Math.max(5,weekCount);
      for(let col=0;col<7;col++)content+=text(col*w+8,top+size+4,['일','월','화','수','목','금','토'][(col+weekStart)%7],size,accent);
      for(let i=0;i<Math.max(5,weekCount)*7;i++){
        const day=i-offset+1,x=i%7*w,y=top+head+Math.floor(i/7)*h;
        content+=rect(x,y,w,h);
        if(day<1||day>count)continue;
        content+=text(x+6,y+size+3,day,size,dayColor(day),' data-plan-date="'+date(day)+'"');
        const items=onDay(day),eventSize=Math.max(8,size*.65),available=Math.max(0,h-size-9),display=Math.min(items.length,Math.max(0,Math.floor(available*.53/(eventSize+3))));
        items.slice(0,display).forEach((ev,j)=>{content+=text(x+6,y+size+8+(j+1)*eventSize,p.shorten(ev.title||ev.name||'',w-12,eventSize),eventSize);});
        if(items.length>display)content+=text(x+w-5,y+size+3,'+'+(items.length-display),Math.max(8,size*.65),p.ink,' text-anchor="end"');
        const used=display*(eventSize+3);
        content+=lines(x+6,y+size+7+used,w-12,Math.max(0,available-used),rowLines);
      }
    }else if(mode==='weekly-bands'||mode==='time-blocks'){
      const h=(650-top)/weekCount,labels=mode==='time-blocks'?['오전','오후','저녁']:['주간 일정','할 일'],headW=bound(style.schedulerWeekColumnPct,17,0,40)*10;
      const weights=mode==='weekly-bands'?[bound(style.schedulerWeekSchedulePct,50,20,80)/100,1-bound(style.schedulerWeekSchedulePct,50,20,80)/100]:[1/3,1/3,1/3];
      for(let i=0;i<weekCount;i++){
        const first=Math.max(1,i*7-offset+1),last=Math.min(count,(i+1)*7-offset),y=top+i*h;
        if(headW){
          if(style.schedulerWeekLabelInline===true){
            const label=(i+1)+'주 · '+first+'~'+last+'일',fs=Math.min(size,headW/(label.length*.72+1));
            if(style.schedulerWeekHeaderBorder!==false)content+=rect(0,y,headW,h);
            content+=text(5,y+fs+4,label,fs,accent,' font-weight="700"');
          }else content+=(style.schedulerWeekHeaderBorder===false?text(5,y+size+4,(i+1)+'주',size,accent):cell(0,y,headW,h,(i+1)+'주'))+text(5,y+size*2+9,first+'~'+last+'일',size*.78,accent);
        }
        let x=headW;labels.forEach((label,j)=>{
          const w=(1000-headW)*weights[j],title=headW?label:(i+1)+'주 · '+first+'~'+last+'일 · '+label;
          const todo=mode==='weekly-bands'&&j===1&&style.schedulerTodoChecks===true;
          content+=cell(x,y,w,h,title);
          if(todo){
            const n=Math.round(bound(style.schedulerTodoLines,2,0,12)),available=Math.max(0,h-size-13),stride=available/(n+1);
            const box=Math.max(0,Math.min(size*.64,stride*.65,w*.12));
            for(let k=0;k<n;k++){const ry=y+size+8+(k+1)*stride;content+='<g data-planner-todo-check="true">'+'<rect x="'+(x+7)+'" y="'+(ry-box)+'" width="'+box+'" height="'+box+'" fill="none" stroke="'+line+'" stroke-width="'+Math.max(.6,p.stroke)+'"/>'+'</g>'+lines(x+12+box,ry-1,w-19-box,2,1);}
          }else content+=lines(x+7,y+size+8,w-14,Math.max(0,h-size-13),rowLines);
          x+=w;
        });
      }
    }else if(mode==='habit-cards'){
      const names=(Array.isArray(style.schedulerLabels)&&style.schedulerLabels.length?style.schedulerLabels:['목표 1','목표 2','목표 3','목표 4']).slice(0,6),cols=names.length===1?1:2,rows=Math.ceil(names.length/cols),w=1000/cols,h=(650-top)/rows,checkCols=Math.round(bound(style.schedulerTrackerColumns,8,4,10)),dx=(w-24)/checkCols,dy=(h-size-15)/Math.ceil(count/checkCols);
      names.forEach((name,i)=>{
        const x=i%cols*w,y=top+Math.floor(i/cols)*h;content+=cell(x,y,w,h,name);
        for(let d=1;d<=count;d++){
          const cx=x+12+(d-1)%checkCols*dx+dx/2,cy=y+size+12+Math.floor((d-1)/checkCols)*dy+dy/2,r=Math.max(1,Math.min(dx,dy)*.32);
          content+=style.schedulerMark==='square'?rect(cx-r,cy-r,r*2,r*2,'none'): '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" stroke="'+line+'" stroke-width="'+p.stroke+'" fill="none"/>';
          content+=text(cx,cy+r*.35,d,Math.min(size*.65,r*.9),dayColor(d),' text-anchor="middle" data-plan-date="'+date(d)+'"');
        }
      });
    }else{
      const isLane=mode==='member-lanes',names=isLane?(Array.isArray(style.schedulerLabels)&&style.schedulerLabels.length?style.schedulerLabels:['구성원 1','구성원 2','구성원 3','구성원 4']).slice(0,6):['기록'];
      const cols=isLane?1:2,head=isLane?35:0,groupW=1000/cols,rows=Math.ceil(count/cols),h=(650-top-head)/rows,dateW=isLane?100:55,w=(groupW-dateW)/names.length;
      if(isLane){content+=cell(0,top,dateW,head,'날짜');names.forEach((name,j)=>content+=cell(dateW+j*w,top,w,head,name));}
      for(let d=1;d<=count;d++){
        const group=Math.floor((d-1)/rows),x=group*groupW,y=top+head+((d-1)%rows)*h,fs=Math.min(size,h*.68);
        content+=rect(x,y,dateW,h)+text(x+4,y+fs+2,d,fs,dayColor(d),' data-plan-date="'+date(d)+'"');
        names.forEach((_,j)=>{const cx=x+dateW+j*w;content+=rect(cx,y,w,h);if(!isLane&&style.schedulerMood!==false)for(let k=0;k<bound(style.schedulerMoodCount,1,1,3);k++)content+='<circle cx="'+(cx+9+k*13)+'" cy="'+(y+h/2)+'" r="'+Math.min(5,h*.28)+'" fill="none" stroke="'+line+'"/>';});
      }
    }
    return svg(content,'monthly-scheduler');
  }
  root.ACDLSharedMemo = Object.freeze({plannerStyles,annualPlannerStyles,renderStructuredYearlyPlan,renderMonthlyScheduler, version, renderWritingPlanner, renderMonthlyWriting, projectHolidayDates, resolveDailyPlan, renderDailyPlan, renderChecklist, resolveYearlyPlan, renderYearlyPlan });
})(globalThis);

