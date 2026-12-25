/* Shared mini-calendar model and screen markup for authoring and user preview. */
(function (root) {
  "use strict";
  const version = "0.1.0-preview.1";
  const escapeText = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"})[char]);
  const hex = (value, fallback) => typeof value === "string" && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
  const align = value => ["left", "center", "right"].includes(value) ? value : "left";
  function resolveMiniCalendar(element, page, defaults = {}) {
    const sourceYear = Number(page?.calendarYear || defaults.year);
    const sourceMonth = Number(page?.calendarMonth || defaults.startMonth || 1);
    if (!Number.isInteger(sourceYear) || sourceYear < 2000 || sourceYear > 2200 || !Number.isInteger(sourceMonth) || sourceMonth < 1 || sourceMonth > 12) return null;
    const shift = element?.type === "mini-calendar-prev" ? -1 : element?.type === "mini-calendar-next" ? 1 : 0;
    const target = new Date(Date.UTC(sourceYear, sourceMonth - 1 + shift, 1));
    const year = target.getUTCFullYear(), month = target.getUTCMonth() + 1;
    const monday = (element?.weekStart || defaults.weekStart) === "monday";
    const offset = monday ? (target.getUTCDay() + 6) % 7 : target.getUTCDay();
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const configured = Number(element?.calendarRows ?? defaults.calendarRows ?? 6);
    const adaptive = (element?.calendarRowsMode ?? defaults.calendarRowsMode) === "adaptive";
    const rows = adaptive ? Math.max(5, Math.min(6, Math.ceil((offset + days) / 7))) : configured === 5 ? 5 : 6;
    const start = new Date(Date.UTC(year, month - 1, 1 - offset));
    const dateCell = date => ({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), weekday: date.getUTCDay(), date: date.toISOString().slice(0, 10) });
    const all = Array.from({ length: 42 }, (_, index) => { const date = new Date(start); date.setUTCDate(start.getUTCDate() + index); return dateCell(date); });
    const cells = rows === 6 ? all : all.slice(0, 35).map(cell => ({ ...cell }));
    if (rows === 5) all.slice(35).forEach((cell, index) => { if (cell.month === month) cells[28 + index].extra = cell; });
    const desk6 = (element?.sampleFamily ?? defaults.sampleFamily) === "desk-6";
    const headers = desk6 ? (monday ? ["MON","TUE","WED","THU","FRI","SAT","SUN"] : ["SUN","MON","TUE","WED","THU","FRI","SAT"])
      : (monday ? ["월","화","수","목","금","토","일"] : ["일","월","화","수","목","금","토"]);
    const monthNames = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    const label = element?.monthLabelStyle === "number-en" ? month + " " + monthNames[month - 1] : year + "년 " + month + "월";
    return { year, month, rows, headers, label, showWeekdayHeader: element?.showWeekdayHeader !== false, showAdjacentMonths:element?.showAdjacentMonths !== false, cells };
  }
  function isNewYearDate(date) {
    return /^\d{4}-01-01$/.test(date);
  }
  function isNewYearName(name) {
    return /^(?:신정|1월1일|양력설|새해첫날)$/.test(String(name).replace(/\s+/g, ''));
  }
  function newYearHoliday(date) {
    return {date, name: '신정', kind: 'public_holiday', category: 'public_holiday', isHoliday: true};
  }
  function holidayDisplayName(date, name) {
    if (/^대체공휴일\s*\(\s*기독\s*탄신일\s*\)$/.test(String(name).trim())) return '대체공휴일(성탄절)';
    if (/^\d{4}-12-25$/.test(date) && /^(?:기독탄신일|성탄절)$/.test(String(name).replace(/\s+/g, ''))) return '성탄절';
    return name;
  }
  const holidayLunarDate = new Intl.DateTimeFormat('ko-KR-u-ca-dangi', {
    timeZone: 'UTC', month: 'numeric', day: 'numeric'
  });
  function hidesFestivalLabel(date, title, kind) {
    const name = String(title).replace(/\s+/g, '');
    if (kind === 'substitute_holiday' || name.includes('대체')) return false;
    if (/^(설날|추석)(연휴|전날|다음날)$/.test(name)) return true;
    if (!/^(설날|추석)$/.test(name) || holidayLunarDate.resolvedOptions().calendar !== 'dangi') return false;
    const day = new Date(date + 'T12:00:00Z');
    if (!Number.isFinite(day.getTime())) return false;
    const parts = holidayLunarDate.formatToParts(day);
    const month = parts.find(part => part.type === 'month')?.value;
    const number = parts.find(part => part.type === 'day')?.value;
    return name === '설날' ? month !== '1' || number !== '1' : month !== '8' || number !== '15';
  }
  // Rules are a display-only fallback, never written to the official reference cache.
  // Current Korean holiday regime (from 2026); historical years retain their supplied records.
  const estimatedYears = new Map();
  const dateKey = day => day.toISOString().slice(0,10);
  const shiftDay = (date, offset) => {const day=new Date(date+'T12:00:00Z');day.setUTCDate(day.getUTCDate()+offset);return dateKey(day);};
  const weekday = date => new Date(date+'T12:00:00Z').getUTCDay();
  function estimatedHolidayYear(year) {
    year=Number(year);
    if (!Number.isInteger(year)||year<2000||year>2200) return [];
    if (estimatedYears.has(year)) return estimatedYears.get(year);
    const records=[],add=(date,name,rule='none',kind='public_holiday')=>records.push({date,name,kind,category:'public_holiday',isHoliday:true,source:'rule_estimate',rule});
    add(year+'-01-01','신정');
    if(year>=2026){
      for(const [md,name,rule] of [['03-01','삼일절','weekend'],['05-01','노동절','weekend'],['05-05','어린이날','weekend'],['06-06','현충일','none'],['07-17','제헌절','weekend'],['08-15','광복절','weekend'],['10-03','개천절','weekend'],['10-09','한글날','weekend'],['12-25','성탄절','weekend']])add(year+'-'+md,name,rule);
      if(holidayLunarDate.resolvedOptions().calendar==='dangi'){
        for(let day=new Date(Date.UTC(year,0,1,12));day.getUTCFullYear()===year;day.setUTCDate(day.getUTCDate()+1)){
          const parts=holidayLunarDate.formatToParts(day),m=parts.find(p=>p.type==='month')?.value,d=parts.find(p=>p.type==='day')?.value,date=dateKey(day);
          if(m==='4'&&d==='8')add(date,'부처님오신날','weekend');
          if((m==='1'&&d==='1')||(m==='8'&&d==='15')){
            const name=m==='1'?'설날':'추석';
            add(shiftDay(date,-1),name+' 연휴','sunday');add(date,name,'sunday');add(shiftDay(date,1),name+' 연휴','sunday');
          }
        }
      }
      // Weekend and weekday-overlap triggers are grouped by date. Each substitute
      // is the next weekday not already a statutory or allocated substitute holiday.
      const byDate=new Map();
      for(const record of records){const group=byDate.get(record.date)||[];group.push(record);byDate.set(record.date,group);}
      for(const [date,group] of [...byDate].sort(([a],[b])=>a.localeCompare(b))){
        const day=weekday(date),eligible=group.filter(r=>r.rule!=='none'&&(day===0||(day===6&&r.rule==='weekend')||(day!==0&&day!==6&&group.length>1)));
        if(!eligible.length)continue;
        let next=shiftDay(date,1);
        while([0,6].includes(weekday(next))||byDate.has(next))next=shiftDay(next,1);
        add(next,'대체공휴일','none','substitute_holiday');byDate.set(next,[records.at(-1)]);
      }
    }
    const result=Object.freeze(records.map(({rule,...record})=>Object.freeze(record)).sort((a,b)=>a.date.localeCompare(b.date)));
    estimatedYears.set(year,result);return result;
  }
  function holidayYearItems(year,bucket) {
    const official=(Array.isArray(bucket?.items)?bucket.items:[]).filter(x=>x?.date&&x.name);
    const basic=estimatedHolidayYear(year);
    // A full official year wins, including any exceptional holidays. In partial
    // years fill missing statutory dates only; don't guess temporary/election days.
    const covered=new Set(official.filter(x=>x.isHoliday!==false).map(x=>x.date));
    const key=x=>x.date+'|'+String(holidayDisplayName(x.date,x.name)).replace(/\s+/g,'').replace(/근로자의날/g,'노동절').replace(/3[·ㆍ.]?1절/g,'삼일절').replace(/석가탄신일/g,'부처님오신날');
    const officialKeys=new Set(official.map(key));
    const officialSubstitutes=new Set(official.filter(x=>x.isHoliday!==false&&(x.kind==='substitute_holiday'||String(x.name).includes('대체'))).map(x=>x.date));
    const estimatedSubstitutes=basic.filter(x=>x.kind==='substitute_holiday');
    const complete=basic.filter(x=>x.kind!=='substitute_holiday').every(x=>covered.has(x.date))&&officialSubstitutes.size>=estimatedSubstitutes.length;
    if(complete)return official.slice().sort((a,b)=>a.date.localeCompare(b.date));
    const fallback=basic.filter(x=>!officialKeys.has(key(x))&&
      !(isNewYearDate(x.date)&&official.some(item=>item.date===x.date&&isNewYearName(item.name)))&&
      !(x.kind==='substitute_holiday'&&covered.has(x.date))&&
      // The official festival date/name takes priority; a different holiday on
      // the same date (e.g. Foundation Day + Chuseok) remains a distinct label.
      !official.some(item=>item.date===x.date&&item.isHoliday!==false&&
        /^(설날|추석)/.test(x.name)&&String(item.name).startsWith(x.name.split(' ')[0])));
    const records=[...official,...fallback];
    if(basic.length&&!records.some(x=>isNewYearDate(x.date)&&x.isHoliday!==false))records.push(newYearHoliday(String(year)+'-01-01'));
    return records.sort((a,b)=>a.date.localeCompare(b.date));
  }
  function projectHolidayItems(project,year) {
    return holidayYearItems(year,project?.book?.calendarReference?.years?.[String(year)]?.public_holiday);
  }
  // Project policy: leave the Korean source/cache intact. Custom holidays are
  // identified by the category ID, never by school or category display name.
  function koreanHolidayLabelsOnly(project) { return project?.settings?.calendarData?.koreanHolidayLabelsOnly===true; }
  function hideKoreanSubstituteHolidays(project) { return project?.settings?.calendarData?.hideKoreanSubstituteHolidays===true; }
  function isKoreanSubstituteHoliday(item) {
    return item?.kind==='substitute_holiday'||/대체\s*(?:공\s*)?휴일/.test(String(item?.name??item?.title??''));
  }
  function isCustomHolidayEvent(project,event) {
    return event?.category!=='holiday' && (project?.template?.resources?.eventCategories||[]).some(c=>c.id===event?.category&&c.calendarDisplay==='holiday');
  }
  function referenceTitleKey(name) {
    return String(name||'').normalize('NFKC').replace(/\s+/g,'').replace(/노동절/g,'근로자의날').replace(/3[·ㆍ.]?1절/g,'삼일절').replace(/석가탄신일/g,'부처님오신날').replace(/[()·ㆍ.,-]/g,'').toLowerCase();
  }
  // Match qualified substitute holidays independent of label ordering and spacing.
  // An unqualified substitute holiday is ambiguous and must not hide a distinct holiday.
  function qualifiedSubstituteKey(date,name) {
    const key=referenceTitleKey(holidayDisplayName(date,name));
    const marker=/대체(?:공)?휴일/;
    if(!marker.test(key))return null;
    const subject=key.replace(marker,'');
    return subject ? subject : null;
  }
  function sameQualifiedHoliday(date,a,b) {
    const x=referenceTitleKey(holidayDisplayName(date,a)),y=referenceTitleKey(holidayDisplayName(date,b));
    if(x&&x===y)return true;
    const left=qualifiedSubstituteKey(date,a),right=qualifiedSubstituteKey(date,b);
    return !!left&&left===right;
  }
  function sameHolidayLabel(date,a,b) {
    const x=referenceTitleKey(holidayDisplayName(date,a)),y=referenceTitleKey(holidayDisplayName(date,b));
    return x===y || (isNewYearDate(date)&&isNewYearName(a)&&isNewYearName(b)) ||
      (x==='대체공휴일'&&y.startsWith(x)) || (y==='대체공휴일'&&x.startsWith(y));
  }
  // An explicit link changes only the label of a single existing calendar
  // reference. The reference date, holiday status and visibility stay intact.
  function holidayOverrideTarget(project,event) {
    const date=event?.startDate, name=event?.holidayOverrideName;
    if(event?.reference||event?.source==='KASI'||(event?.category!=='holiday'&&!isCustomHolidayEvent(project,event))||!name||!String(event.title||'').trim()||
      !/^\d{4}-\d{2}-\d{2}$/.test(date||'')||(event.endDate||date)!==date)return null;
    const bucket=project?.book?.calendarReference?.years?.[date.slice(0,4)]?.public_holiday;
    return calendarHolidayItems(date,[],bucket).find(item=>item.isHoliday!==false&&!item.hideLabel&&
      (sameQualifiedHoliday(date,item.name,name)||(isNewYearDate(date)&&isNewYearName(item.name)&&isNewYearName(name))))||null;
  }
  function isHiddenKoreanSubstituteEvent(project,event) {
    if(!hideKoreanSubstituteHolidays(project)||isCustomHolidayEvent(project,event)||event?.category!=='holiday')return false;
    const target=holidayOverrideTarget(project,event);
    return target?isKoreanSubstituteHoliday(target):isKoreanSubstituteHoliday(event);
  }
  function projectHolidayOverrideOptions(project,years) {
    return [...new Set(years.map(Number))].flatMap(year=>{
      const bucket=project?.book?.calendarReference?.years?.[String(year)]?.public_holiday;
      const dates=[...new Set(projectHolidayItems(project,year).map(item=>item.date))];
      return dates.flatMap(date=>calendarHolidayItems(date,[],bucket).filter(item=>item.isHoliday!==false));
    });
  }
  function registeredHolidayRecords(project,year,onlyDate) {
    const from=onlyDate||String(year)+'-01-01',to=onlyDate||String(year)+'-12-31',result=[];
    if(!/^\d{4}$/.test(String(year)))return result;
    for(const event of project?.book?.events||[]) {
      const custom=isCustomHolidayEvent(project,event),korean=koreanHolidayLabelsOnly(project)&&event.category==='holiday';
      if((!custom&&!korean)||(!custom&&holidayOverrideTarget(project,event))||isHiddenKoreanSubstituteEvent(project,event))continue;
      const start=event.startDate,end=event.endDate||start,name=String(event.title||'').trim();
      if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||start>end||start>to||end<from)continue;
      for(let date=start<from?from:start;date<=end&&date<=to;date=shiftDay(date,1)){
        if(!Number.isFinite(Date.parse(date+'T12:00:00Z')))break;
        result.push({date,name,kind:'public_holiday',category:'public_holiday',isHoliday:custom,source:custom?'custom_category':'registered_korean',...(custom&&start!==end&&(event.holidayLabelMode==='none'||(event.holidayLabelMode==='first'&&date!==start))?{hideLabel:true}:{}),...(korean?{koreanLabelOnly:true}:{})});
      }
    }
    return result;
  }
  function projectCalendarHolidayItems(project,date) {
    const year=String(date).slice(0,4),bucket=project?.book?.calendarReference?.years?.[year]?.public_holiday;
    const labelsOnly=koreanHolidayLabelsOnly(project);
    const overrides=(project?.book?.events||[]).filter(event=>event.startDate===date&&!isHiddenKoreanSubstituteEvent(project,event)).map(event=>({event,target:holidayOverrideTarget(project,event)})).filter(entry=>entry.target);
    const localOverrides=overrides.filter(({event})=>isCustomHolidayEvent(project,event));
    const replacesKorean=item=>localOverrides.some(({target})=>sameQualifiedHoliday(date,target.name,item.name));
    const korean=calendarHolidayItems(date,[],bucket).filter(item=>(!hideKoreanSubstituteHolidays(project)||!isKoreanSubstituteHoliday(item))&&!replacesKorean(item)).map(item=>labelsOnly&&item.isHoliday!==false?{...item,isHoliday:false,koreanLabelOnly:true}:item);
    const extra=registeredHolidayRecords(project,year,date);
    // Prefer the official/fallback label when a registered Korean holiday
    // duplicates it; a custom holiday of the same name still determines tone.
    for(const item of extra){
      if(item.source==='registered_korean'&&replacesKorean(item))continue;
      const same=(other)=>labelsOnly?sameQualifiedHoliday(date,other.name,item.name):sameHolidayLabel(date,other.name,item.name);
      if(korean.some(other=>other.koreanLabelOnly&&item.koreanLabelOnly&&same(other)))continue;
      if(!korean.some(other=>other.isHoliday===item.isHoliday&&same(other)&&(!other.hideLabel||item.hideLabel)))korean.push(item);
    }
    // In local-holiday mode the Korean cache is label-only. Prefer the active
    // local holiday when the two labels describe the same named observance.
    // This is display-only: preserve all stored events and the reference cache.
    const activeLocal=extra.filter(item=>item.source==='custom_category'&&item.isHoliday!==false);
    const replaced=new Set();
    return korean.filter(item=>!item.koreanLabelOnly||!activeLocal.some(local=>!local.hideLabel&&sameQualifiedHoliday(date,local.name,item.name)))
      .map(item=>{
        const match=item.source==='custom_category'?null:overrides.find(({event,target})=>!isCustomHolidayEvent(project,event)&&sameQualifiedHoliday(date,target.name,item.name));
        return match?{...item,name:String(match.event.title).trim(),originalHolidayName:match.target.name}:item;
      }).sort((a,b)=>Number(b.isHoliday!==false)-Number(a.isHoliday!==false)).filter(item=>{
        if(!item.originalHolidayName)return true;
        const key=referenceTitleKey(item.originalHolidayName);
        if(replaced.has(key))return false;
        replaced.add(key);return true;
      });
  }
  function projectDisplayHolidayYear(project,year) {
    if(!hideKoreanSubstituteHolidays(project)&&!koreanHolidayLabelsOnly(project)&&!(project?.template?.resources?.eventCategories||[]).some(c=>c.id!=='holiday'&&c.calendarDisplay==='holiday')&&!(project?.book?.events||[]).some(event=>event.holidayOverrideName))return projectHolidayItems(project,year);
    const dates=new Set([...projectHolidayItems(project,year).map(item=>item.date),...registeredHolidayRecords(project,year).map(item=>item.date)]);
    return [...dates].sort().flatMap(date=>projectCalendarHolidayItems(project,date));
  }
  function isPromotedHolidayEvent(project,event) {
    const date=event?.startDate;
    const duplicateOfOverride=event?.category==='holiday'&&date&&(event.endDate||date)===date&&(project?.book?.events||[]).some(other=>{
      if(other===event||!other.holidayOverrideName||other.startDate!==date)return false;
      const target=holidayOverrideTarget(project,other);
      return target&&sameQualifiedHoliday(date,target.name,event.title);
    });
    return isHiddenKoreanSubstituteEvent(project,event)||!!holidayOverrideTarget(project,event)||duplicateOfOverride||isCustomHolidayEvent(project,event) || (koreanHolidayLabelsOnly(project)&&event?.category==='holiday');
  }
  function projectHolidayDates(project,{respectVisibility=true,years=[]}={}) {
    if(respectVisibility&&project?.settings?.calendarData?.includeHolidays===false)return [];
    const candidates=new Set([...Object.keys(project?.book?.calendarReference?.years||{}),...years]);
    for(const base of [project?.settings?.year,...(project?.book?.pageInstances||[]).map(p=>p.calendarYear)]){
      const y=Number(base);if(Number.isInteger(y)&&y>=2000&&y<=2200)for(let offset=-1;offset<=2;offset++)candidates.add(y+offset);
    }
    for(const event of project?.book?.events||[])if(isCustomHolidayEvent(project,event)){
      const start=Number(String(event.startDate||'').slice(0,4)),end=Number(String(event.endDate||event.startDate||'').slice(0,4));
      if(start>=1900&&end<=2200&&end>=start)for(let year=start;year<=end;year++)candidates.add(year);
    }
    const labelsOnly=koreanHolidayLabelsOnly(project);
    return [...new Set([...(labelsOnly?[]:(project?.book?.events||[]).filter(e=>e.category==='holiday'&&!isHiddenKoreanSubstituteEvent(project,e)).map(e=>e.startDate)),...[...candidates].flatMap(y=>[
      ...(labelsOnly?[]:projectHolidayItems(project,y).filter(x=>x.isHoliday!==false&&(!hideKoreanSubstituteHolidays(project)||!isKoreanSubstituteHoliday(x))).map(x=>x.date)),
      ...registeredHolidayRecords(project,y).filter(x=>x.isHoliday!==false).map(x=>x.date)
    ])])].filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(String(date)));
  }
  function legacyHolidayDates(project,dates) {
    if(koreanHolidayLabelsOnly(project))return [];
    if(!hideKoreanSubstituteHolidays(project))return dates||[];
    const visible=new Set(projectHolidayDates(project,{respectVisibility:false}));
    return (dates||[]).filter(date=>visible.has(date)||!projectHolidayItems(project,String(date).slice(0,4)).some(item=>item.date===date&&isKoreanSubstituteHoliday(item)));
  }
  function calendarHolidayItems(date, items=[], bucket) {
    const records=holidayYearItems(String(date).slice(0,4),bucket??{items}).filter(item=>item.date===date);
    if(isNewYearDate(date))return [newYearHoliday(date),...records.filter(item=>!isNewYearName(item.name))];
    return records.map(item => {
      const name = holidayDisplayName(date, item.name);
      if (item.isHoliday !== false && hidesFestivalLabel(date, name, item.kind)) return {...item, name, hideLabel: true};
      return name === item.name ? item : {...item, name};
    });
  }
  function miniDateLabel(cell, holidays, separator, project, palette) {
    const dateInk = day => root.ACDLCalendarDomain?.scheduleDateColor(project,day.date,holidays.has(day.date),palette);
    const override = day => {const ink=dateInk(day);return ink?'<span style="color:'+ink+'!important">'+day.day+'</span>':String(day.day);};
    if (!cell.extra) return override(cell);
    if (dateInk(cell)||dateInk(cell.extra)) {
      const label = day => !dateInk(day)&&holidays.has(day.date)?'<span class="mini-holiday-date">'+day.day+'</span>':override(day);
      return label(cell)+separator+label(cell.extra);
    }
    const first = holidays.has(cell.date), second = holidays.has(cell.extra.date);
    if (first === second) return cell.day + separator + cell.extra.day;
    const label = (day, holiday) => '<span class="' + (holiday ? 'mini-holiday-date' : '') + '">' + day + '</span>';
    return label(cell.day, first) + separator + label(cell.extra.day, second);
  }
  function renderMiniCalendarMarkup(model, options = {}) {
    if (!model || !Array.isArray(model.cells) || !Array.isArray(model.headers)) return "";
    const s = options.style || {};
    const datePalette={weekday:hex(s.dateColor,"#293878"),sunday:hex(s.sunday,"#ef3340"),saturday:hex(s.saturday,"#4777bd")};
    const reference = s.preset === "reference-photo";
    const size=(v,d)=>Math.max(0,Math.min(100,Number(v) || d));
    const font=v=>escapeText(String(v||"inherit").replace(/[;{}]/g,""));
    const css = `font-family:${font(s.dateFontFamily||s.fontFamily)};--mini-number-size:${size(s.monthNumberSize,s.titleStyle === "editorial-photo" ? 32 : s.titleSize||11)}px;--mini-english-size:${size(s.monthEnglishSize,11)}px;--mini-title-gap:${size(s.titleGap,8)}px;--mini-row-gap:${size(s.rowGap,0)}px;--mini-date-weight:${size(s.dateWeight,30)*10};--mini-rule-width:${size(s.ruleWidth == null ? 1 : s.ruleWidth,0)}px;--mini-rule-gap:${size(s.ruleGap,8)}px;--mini-date-size:${Math.max(3,Math.min(36,Number(s.dateSize)||7))}px;--mini-title-align:${align(s.titleAlign || (options.sampleFamily === "desk-3" ? "left" : "center"))};--mini-title-size:${Math.max(5,Math.min(40,Number(s.titleSize)||11))}px;--mini-primary:${hex(s.primary,"#293878")};--mini-weekday:${hex(s.weekdayColor,"#7a8291")};--mini-date:${hex(s.dateColor,"#293878")};--mini-sunday:${hex(s.sunday,"#ef3340")};--mini-saturday:${hex(s.saturday,"#4777bd")};--mini-line:${hex(s.lineColor,"#d8dbe2")};`;
    const label = reference ? `<span style="font-family:${font(s.monthNumberFontFamily||s.fontFamily)};font-size:var(--mini-number-size)">${model.month}</span><small style="font-family:${font(s.monthEnglishFontFamily||s.fontFamily)};font-size:var(--mini-english-size);margin-left:8px">${["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"][model.month-1]}</small>` : s.titleStyle === "editorial-photo" ? `<span style="font-family:${font(s.monthNumberFontFamily||s.fontFamily)};font-size:var(--mini-number-size);line-height:1">${model.month}</span><small style="font-family:${font(s.monthEnglishFontFamily||s.fontFamily)};font-size:var(--mini-english-size);margin-left:8px">${["January","February","March","April","May","June","July","August","September","October","November","December"][model.month-1]} · ${model.year}</small>` : options.monthLabelStyle === "number-en"
      ? `<span style="font-family:${font(s.monthNumberFontFamily||s.fontFamily)}">${model.month}</span> <small style="font-family:${font(s.monthEnglishFontFamily||s.fontFamily)}">${["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"][model.month-1]}</small>`
      : escapeText(model.label);
    const holidays = new Set(legacyHolidayDates(options.project,Array.isArray(options.holidayDates)?options.holidayDates:[]));
    if (options.includeHolidays !== false) for (const date of projectHolidayDates(options.project,{respectVisibility:false,years:[model.year-1,model.year,model.year+1]})) holidays.add(date);
    let inner = `<div class="widget-mini-calendar shared-screen-mini-calendar${reference ? " mini-reference-photo" : ""}${s.bottomRule && Number(s.ruleWidth) !== 0 ? " mini-bottom-rule" : ""}${s.gridLine ? " mini-grid-lines" : ""}" style="${css}"><strong${s.titleStyle === "editorial-photo"?' style="display:flex;align-items:baseline;justify-content:flex-start;border-bottom:1px dotted #9da7a5;padding-bottom:6px"':''}>${label}</strong><div class="mini-grid" style="--mini-calendar-rows:${model.rows};grid-template-rows:${model.showWeekdayHeader && !reference ? "auto " : ""}repeat(${model.rows},1fr)">`;
    if (model.showWeekdayHeader && !reference) model.headers.forEach(name => { inner += `<span class="mh">${escapeText(name)}</span>`; });
    model.cells.forEach(cell => {
      const adjacent = cell.month !== model.month;
      const holiday = holidays.has(cell.date) && (!cell.extra || holidays.has(cell.extra.date));
      const classes = [adjacent && !cell.extra ? "adj" : "", cell.weekday === 0 ? "sun" : "", cell.weekday === 6 ? "sat" : "", holiday ? "holiday" : ""].filter(Boolean).join(" ");
      const label = adjacent && !model.showAdjacentMonths
        ? cell.extra ? miniDateLabel(cell.extra, holidays, " · ", options.project,datePalette) : ""
        : miniDateLabel(cell, holidays, " · ", options.project,datePalette);
      const tone = adjacent && !model.showAdjacentMonths && cell.extra && holidays.has(cell.extra.date) ? classes + " holiday" : classes;
      inner += `<span class="${tone}">${label}</span>`;
    });
    return inner + "</div></div>";
  }
  function renderCellMiniCalendarMarkup(model, holidayDates = [], project) {
    if (!model || !Array.isArray(model.cells) || model.cells.length !== model.rows * 7) return "";
    const holidays = new Set(legacyHolidayDates(project,holidayDates));
    for (const date of projectHolidayDates(project,{respectVisibility:false,years:[model.year-1,model.year,model.year+1]})) holidays.add(date);
    let html = `<div class="cell-mini-calendar"><strong>${model.month}</strong><div class="cell-mini-grid" style="--mini-calendar-rows:${model.rows}">`;
    for (let index = 0; index < model.cells.length; index += 7) {
      html += '<div class="cell-mini-week">';
      model.cells.slice(index, index + 7).forEach(cell => {
        const current = cell.month === model.month;
        const holiday = holidays.has(cell.date) && (!cell.extra || holidays.has(cell.extra.date));
        const tone = !current && !cell.extra ? "adj" : holiday || (!current && holidays.has(cell.extra?.date)) || cell.weekday === 0 ? "sun-mini" : cell.weekday === 6 ? "sat-mini" : "";
        const label = current ? miniDateLabel(cell, holidays, "/", project,{weekday:"#202124",sunday:"#d92d20",saturday:"#175cd3"}) : cell.extra ? miniDateLabel(cell.extra,holidays,"/",project,{weekday:"#202124",sunday:"#d92d20",saturday:"#175cd3"}) : "";
        html += `<span class="${tone}${cell.extra ? " merged" : ""}">${label}</span>`;
      });
      html += "</div>";
    }
    return html + "</div></div>";
  }
  function resolveAnnualCalendar(element, page, defaults = {}) {
    let baseYear = Number(page?.calendarYear || defaults.year);
    let startMonth = Number(element?.startMonth || defaults.startMonth || 1);
    if(element?.academicPoster){const absolute=Number(element.posterStartMonth||defaults.startMonth||element.startMonth||1)-1+Number(element.posterMonthOffset||0);baseYear=Number(defaults.year||page?.calendarYear)+Math.floor(absolute/12);startMonth=((absolute%12)+12)%12+1;}
    if (!Number.isInteger(baseYear) || !Number.isInteger(startMonth) || startMonth < 1 || startMonth > 12) return null;
    const relative=element?.periodMode==="three-month"&&!element?.academicPoster;
    if(relative){const current=new Date(Date.UTC(baseYear,Number(page?.calendarMonth||defaults.startMonth||1)-2,1));baseYear=current.getUTCFullYear();startMonth=current.getUTCMonth()+1;}else if(!element?.academicPoster)baseYear+=Number(element?.yearOffset||0);
    const count = relative?3:Math.max(1, Math.min(12, Number(element?.monthCount || 12)));
    const layout = ["open-grid","individual-month-boxes","vertical-three-month-groups","horizontal-four-month-groups"].includes(element?.layoutType) ? element.layoutType : "individual-month-boxes";
    const columns = Math.max(1, Math.min(6, Number(element?.columns || 4)));
    const groupSize = layout === "vertical-three-month-groups" ? 3 : layout === "horizontal-four-month-groups" ? 4 : 0;
    const months = Array.from({ length: count }, (_, index) => {
      const absolute = startMonth - 1 + index;
      const year = baseYear + Math.floor(absolute / 12), month = absolute % 12 + 1;
      const rowMode = element?.academicPoster&&root.ACDLWallCalendar?"6":String(element?.rowsMode || "inherit");
      const mini = resolveMiniCalendar({
        type: "mini-calendar", weekStart: element?.weekStart ?? defaults.weekStart,
        calendarRows: rowMode === "5" || rowMode === "6" ? Number(rowMode) : defaults.calendarRows,
        calendarRowsMode: rowMode === "6" ? "fixed" : rowMode === "adaptive" ? "adaptive" : defaults.calendarRowsMode,
        sampleFamily: rowMode === "adaptive" || element?.style?.annualPresentation==="number-led" ? "desk-6" : defaults.sampleFamily,
      }, { calendarYear: year, calendarMonth: month }, { year, startMonth: month, ...defaults });
      const transition = element?.showTransitionYear !== false && year !== (element?.academicPoster ? Number(defaults.year || page?.calendarYear) : baseYear);
      const names = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
      const label = element?.monthLabelStyle === "english-only" ? names[month-1] + ((relative?year!==Number(page?.calendarYear||defaults.year):transition)?" · "+year:"") : element?.monthLabelStyle === "number-en" ? month + " " + names[month - 1] + (transition ? " · " + year : "") : (transition ? year + " " : "") + month + "월";
      return { year, month, transition, label, current:relative&&index===1, rows: mini?.rows ?? 6, cells: mini?.cells ?? [], headers: (element?.sampleFamily ?? defaults.sampleFamily) === "desk-6" ? (mini?.headers ?? []).map(label => label[0]) : (mini?.headers ?? []) };
    });
    return { baseYear, startMonth, columns, layout, groupSize, relative, showWeekdayHeader: element?.showWeekdayHeader !== false, months };
  }
  function posterDefaults(element){
    const two=Number(element.monthCount)===6;
    return {dateSize:two?13:10,titleSize:two?28:22,eventSize:two?6:5,listSize:two?7:6,referenceSize:two?5.5:4.5};
  }
  function normalizePosterElement(element){
    if(element?.academicPoster){element.label||='전체 월력';}
    if(!element?.academicPoster||element.posterPolicyVersion===2)return element;
    const d=posterDefaults(element);element.style||={};
    // Migrate the old shipped sizes once. Explicitly authored sizes remain intact.
    for(const [key,legacy,value] of [['dateSize',[15,18,21],d.dateSize],['titleSize',[22,24,27,30],d.titleSize]])if(element.style[key]==null||legacy.includes(Number(element.style[key])))element.style[key]=value;
    for(const [key,legacy,value] of [['posterEventSize',[6,7.5,8],d.eventSize],['posterListSize',[7.5,10.5],d.listSize]])if(element[key]==null||legacy.includes(Number(element[key])))element[key]=value;
    element.posterReferenceSize??=d.referenceSize;
    element.posterColorMode??='monthly';
    element.posterReferenceLayout??='inherit';
    element.posterPolicyVersion=2;return element;
  }
  function normalizePosterProject(project){
    if(project?.productType?.category!=='poster'||project.productionCorrection)return project;
    for(const items of [...Object.values(project.template?.masterElements||{}),...Object.values(project.book?.elementsByPage||{})])for(const item of Array.isArray(items)?items:[])normalizePosterElement(item);
    return project;
  }
  function posterSchoolSymbolKey(item){
    const binding=item?.bindingEnabled===false?'':item?.image?.binding||item?.binding||'';
    const linked=String(binding).match(/^school\.profile\.(tree|flower)(?:\.(image|name|description))?$/);
    if(linked&&item.type==='text')return 'school-symbol:text:'+linked[1]+':'+(linked[2]||'name');
    if(linked&&['semantic-object','image','image-frame'].includes(item.type)&&(!linked[2]||linked[2]==='image'))return 'school-symbol:'+item.type+':'+linked[1];
    if(item?.type==='semantic-object'&&item.bindingEnabled!==false&&/^school-(tree|flower)$/.test(item.role||'')&&!binding)return 'school-symbol:semantic-object:'+item.role.slice(7);
    if(item?.type==='text'&&!binding){
      const label=String(item.content||'').trim().replace(/\s*[-–—:：]\s*$/,'');
      if(label==='교목'||label==='교화')return 'school-symbol:text:label:'+label;
    }
    return '';
  }
  function posterPlacementKey(item){
    if(!item||item.academicPoster||item.role==='graphic-package-background'||item.type==='year-calendar'||/^(page-number|page-counter)$/.test(item.role||''))return '';
    const legacy=String(item.id||'').match(/^wall-b\.\d+\.(.+)$/)||String(item.shadowOfMasterElementId||'').match(/^wall-b\.\d+\.(.+)$/);
    if(legacy?.[1]==='page'||legacy?.[1]==='background')return '';
    const symbolKey=posterSchoolSymbolKey(item);if(symbolKey)return symbolKey;
    if(item.metadata?.correspondenceKey)return String(item.metadata.correspondenceKey);
    if(legacy&&item.type==='text')return 'wall-b.'+legacy[1];
    const binding=item.bindingEnabled===false?'':item.image?.binding||item.binding||'';
    if(item.type==='semantic-object'&&item.role==='school-building')return 'school-building';
    if(item.role==='school-logo'||binding==='school.profile.logo')return 'logo';
    if(item.type==='text'&&(binding==='calendar.year'||Number(item.y)<=16&&binding.startsWith('school.')))return binding;
    if(item.type==='text'&&!binding){
      const text=String(item.content??'').trim().replace(/\s+/g,' ');
      if(text)return 'text:'+text;
    }
    return '';
  }
  function posterCounterparts(project,pageId,item){
    const key=posterPlacementKey(item);if(project?.productType?.category!=='poster'||!key)return [];
    const result=[];
    for(const page of project.book.pageInstances||[]){if(page.id===pageId)continue;
      const local=project.book.elementsByPage?.[page.id]||[],shadowed=new Set(local.map(e=>e.shadowOfMasterElementId).filter(Boolean)),elements=[...(project.template?.masterElements?.[page.masterId]||[]).filter(e=>!shadowed.has(e.id)),...local];
      const matches=elements.filter(e=>e.type===item.type&&posterPlacementKey(e)===key);
      if(matches.length===1)result.push({pageId:page.id,item:matches[0]});
    }return result;
  }
  function posterSharedValue(item,kind){
    if(kind==='content')return {sampleContent:item.sampleContent,titleOverride:item.titleOverride};
    if(kind==='style'&&posterSchoolSymbolKey(item)&&item.type==='semantic-object')return {style:item.style||{},layoutPreset:item.layoutPreset,showTitle:item.showTitle,showCaption:item.showCaption,imageStyle:item.imageStyle,fit:item.fit,opacity:item.opacity};
    if(kind==='style'&&item.role==='school-building')return {style:item.style||{},layoutPreset:item.layoutPreset,imageStyle:item.imageStyle,fit:item.fit,opacity:item.opacity};
    return kind==='style'?{style:item.style||{},imageStyle:item.imageStyle,fit:item.fit,opacity:item.opacity}:Object.fromEntries(['x','y','width','height','rotation','autoSize'].map(key=>[key,item[key]??(key==='rotation'?0:undefined)]));}
  function posterSharingState(project,pageId,item,kind){const value=JSON.stringify(posterSharedValue(item,kind)),matches=posterCounterparts(project,pageId,item);return {pages:matches.length,changed:matches.filter(other=>JSON.stringify(posterSharedValue(other.item,kind))!==value).length};}
  function applyPosterAppearance(project,pageId,item,{style=false,layout=false,content=false}={}){
    const matches=posterCounterparts(project,pageId,item),seen=new Set();let count=0;
    for(const target of matches){const other=target.item;if(seen.has(other))continue;seen.add(other);let changed=false;
      for(const [kind,enabled] of [['style',style],['content',content&&item.role==='school-building'&&project.book.pageInstances.length===2]]){
        if(!enabled||JSON.stringify(posterSharedValue(other,kind))===JSON.stringify(posterSharedValue(item,kind)))continue;
        for(const [key,value] of Object.entries(posterSharedValue(item,kind))){if(value===undefined)delete other[key];else other[key]=structuredClone(value);}
        changed=true;
      }
      if(layout&&JSON.stringify(posterSharedValue(other,'layout'))!==JSON.stringify(posterSharedValue(item,'layout'))){for(const key of ['x','y','width','height'])other[key]=item[key];if(item.rotation!==undefined)other.rotation=item.rotation;else delete other.rotation;if(item.autoSize!==undefined)other.autoSize=item.autoSize;else delete other.autoSize;changed=true;}
      if(changed)count++;
    }return count;
  }
  function posterObjectRegion(item){
    const id=String(item?.shadowOfMasterElementId||item?.id||''),slot=id.match(/^wall-b\.\d+\.(.+)$/)?.[1];
    if(['logo','footer-name','footer-english','address','contacts'].includes(slot))return 'footer';
    if(['name','year','title','slogan'].includes(slot))return 'header';
    if(['header','footer'].includes(item?.metadata?.wallRegion))return item.metadata.wallRegion;
    return '';
  }
  function posterRegionItems(project,pageId,region){if(!['header','footer'].includes(region))return [];const page=project.book.pageInstances.find(p=>p.id===pageId);if(!page)return [];const local=project.book.elementsByPage?.[pageId]||[],shadowed=new Set(local.map(e=>e.shadowOfMasterElementId).filter(Boolean));return [...(project.template.masterElements?.[page.masterId]||[]).filter(e=>!shadowed.has(e.id)),...local].filter(e=>posterObjectRegion(e)===region&&posterPlacementKey(e));}
  function posterRegionState(project,pageId,region){const items=posterRegionItems(project,pageId,region);let changed=0,missing=0;for(const item of items){const matches=posterCounterparts(project,pageId,item);missing+=Math.max(0,(project.book.pageInstances.length-1)-matches.length);changed+=matches.filter(other=>JSON.stringify(posterSharedValue(other.item,'style'))!==JSON.stringify(posterSharedValue(item,'style'))||JSON.stringify(posterSharedValue(other.item,'layout'))!==JSON.stringify(posterSharedValue(item,'layout'))).length;}return {items:items.length,changed,missing};}
  function applyPosterRegion(project,pageId,region){const state=posterRegionState(project,pageId,region);if(state.missing)throw Error('다른 페이지의 대응 개체가 없거나 중복되어 있습니다. 개체 연결을 확인해 주세요.');let count=0;for(const item of posterRegionItems(project,pageId,region))count+=applyPosterAppearance(project,pageId,item,{style:true,layout:true});return count;}
  function applyPosterPlacement(project,pageId,item){return applyPosterAppearance(project,pageId,item,{layout:true});}
  function resolvePosterMonths(annual, element, project) {
    const options=root.ACDLWallCalendar?root.ACDLWallCalendar.resolve(element,project):project?.settings?.calendarData||{},book=project?.book||{},events=(book.events||[]).filter(e=>e.startDate&&e.title),categories=project?.template?.resources?.eventCategories||[];
    const references=[];
    const years=new Set([...annual.months.map(m=>m.year),...Object.keys(book.calendarReference?.years||{})].map(Number));
    for(const year of years)for(const key of ['public_holiday','anniversary','solar_term','lunar'])for(const item of key==='public_holiday'?projectDisplayHolidayYear(project,year):book.calendarReference?.years?.[year]?.[key]?.items||[])if(item.date&&item.name)references.push({id:'ref.'+key+'.'+item.date+'.'+item.name,startDate:item.date,endDate:item.date,holidayKind:key==='public_holiday'?item.kind:undefined,hideLabel:item.source==='custom_category'&&item.hideLabel===true,title:key==='public_holiday'&&item.isHoliday!==false?(isNewYearDate(item.date)&&isNewYearName(item.name)?'신정':holidayDisplayName(item.date,item.name)):item.name,category:key==='public_holiday'&&item.isHoliday!==false?'holiday':'reference',reference:true,koreanLabelOnly:item.koreanLabelOnly===true,referenceKind:key==='public_holiday'?(item.isHoliday===false&&!item.koreanLabelOnly?'anniversaries':'holidays'):{anniversary:'anniversaries',solar_term:'solarTerms',lunar:'lunars'}[key]});
    // Use exactly the existing calendar-reference records, including the basic calendar's lunar selection.
    const referenceKey=e=>e.startDate+'|'+String(holidayDisplayName(e.startDate,e.title)).replace(/\s/g,''),known=new Map(references.map(e=>[referenceKey(e),e])),kindOf=e=>e.referenceKind||(e.category==='holiday'?'holidays':e.reference?'anniversaries':'school'),flag={school:'includeSchoolEvents',holidays:'includeHolidays',anniversaries:'includeAnniversaries',solarTerms:'includeSolarTerms',lunars:'includeLunar'};
    const otherEvents=events.filter(event=>!isPromotedHolidayEvent(project,event)&&!(isNewYearDate(event.startDate)&&(!event.endDate||event.endDate===event.startDate)&&isNewYearName(event.title)));
    const all=[],seen=new Set();for(const entry of [...otherEvents,...references]){const original=entry.category==='holiday'?{...entry,title:holidayDisplayName(entry.startDate,entry.title)}:entry;const e=original.endDate&&original.endDate!==original.startDate?original:{...original,...known.get(referenceKey(original))};const key=e.startDate+'|'+(e.endDate||e.startDate)+'|'+String(e.title).replace(/\s/g,'')+(e.koreanLabelOnly?'|korean-label':'');if(seen.has(key))continue;seen.add(key);const appearance=root.ACDLCalendarDomain?.scheduleCategoryPresentation(e,categories)||{};all.push({...e,...(appearance.priority==null?{}:{priority:appearance.priority}),endDate:e.endDate||e.startDate,color:hex(appearance.color||e.color,['bar','line'].includes(options.scheduleDisplayMode)?hex(project?.template?.resources?.colorTheme?.accent,'#4777bd'):'#dce9f0')})}
    return annual.months.map(month=>{
      const monthOptions=root.ACDLWallCalendar?.resolve(element,project,month.month)||options;
      const first=`${month.year}-${String(month.month).padStart(2,'0')}-01`,last=`${month.year}-${String(month.month).padStart(2,'0')}-${new Date(Date.UTC(month.year,month.month,0)).getUTCDate()}`,visibleEvents=all.filter(e=>e.startDate<=last&&e.endDate>=first&&monthOptions[flag[kindOf(e)]]!==false),items=visibleEvents.filter(e=>!e.hideLabel&&(e.category!=='holiday'||!hidesFestivalLabel(e.startDate,e.title,e.holidayKind||e.kind))).sort((a,b)=>a.startDate.localeCompare(b.startDate)||(Number(b.priority)||0)-(Number(a.priority)||0)||a.title.localeCompare(b.title)),ranges=[];
      for(let row=0;row<month.rows;row++){const week=month.cells.slice(row*7,row*7+7),lanes=[];for(const event of items.filter(e=>e.endDate>e.startDate)){const columns=week.map((cell,index)=>cell.month===month.month&&cell.date>=event.startDate&&cell.date<=event.endDate?index:-1).filter(index=>index>=0);if(!columns.length)continue;const start=columns[0],end=columns.at(-1);let lane=lanes.findIndex(last=>last<start);if(lane<0)lane=lanes.length;lanes[lane]=end;ranges.push({...event,row,start,end,lane})}}
      const holidayDates=projectHolidayDates(project,{respectVisibility:false,years:[...years]});return {...month,items,ranges,holidayDates,visibleHolidayDates:visibleEvents.filter(e=>e.category==='holiday').map(e=>e.startDate),days:month.cells.map(cell=>({...cell,events:cell.month===month.month?items.filter(e=>e.startDate===cell.date&&e.endDate===cell.date):[]}))};
    });
  }
  function renderPosterCalendarMarkup(annual,element,project){
    if(root.ACDLWallCalendar)return root.ACDLWallCalendar.render(annual,element,project);
    element=normalizePosterElement(structuredClone(element));
    const months=resolvePosterMonths(annual,element,project),s=element.style||{},unit=n=>(Number(n)/10)+'cqw',dateSize=Number(s.dateSize)||18,titleSize=Number(s.titleSize)||27,eventSize=Number(element.posterEventSize)||7.5,listSize=Number(element.posterListSize)||10.5,columns=annual.columns,colors=element.posterColors||['#e9bccb','#b3d3e5','#b9d6c2','#cfc2df'];
    const text=e=>escapeText(e.title),dateLabel=e=>{const a=e.startDate.slice(5).replace('-','/'),b=e.endDate.slice(5).replace('-','/');return a+(e.endDate>e.startDate?'–'+b:'')};
    return '<div class="academic-poster-grid" data-poster-months="'+months.length+'" style="width:100%;height:100%;display:grid;grid-template-columns:repeat('+columns+',minmax(0,1fr));grid-template-rows:repeat('+Math.ceil(months.length/columns)+',minmax(0,1fr));column-gap:'+unit(s.columnGap??20)+';row-gap:'+unit(s.rowGap??20)+';font-family:inherit">'+months.map((month,index)=>{
      const accent=hex((element.posterColorMode==='rows'?colors[Math.floor(index/columns)%colors.length]:element.posterMonthColors?.[String(month.month)]||colors[index%colors.length]),'#b3d3e5'),holidayDates=new Set(month.visibleHolidayDates),tone=cell=>cell.weekday===0||holidayDates.has(cell.date)?hex(s.sunday,'#d92d20'):cell.weekday===6?hex(s.saturday,'#175cd3'):hex(s.dateColor,'#17202e');
      const referenceTone=e=>{
        if(!e.reference&&e.category!=='holiday')return '#344054';
        const weekday=new Date(e.startDate+'T00:00:00Z').getUTCDay(),kind=e.referenceKind||(e.category==='holiday'?'holidays':'anniversaries');
        if(e.koreanLabelOnly)return hex(s.dateColor,'#17202e');
         return root.ACDLSharedCalendarAnnotations?.context({weekday,isHoliday:holidayDates.has(e.startDate),referenceColors:project?.template?.masters?.calendar?.calendarLayout?.referenceColors,colors:{color:hex(s.dateColor,'#17202e'),saturdayColor:hex(s.saturday,'#175cd3'),holidayColor:hex(s.sunday,'#d92d20')}}).colorFor(kind)||(kind==='holidays'?hex(s.sunday,'#d92d20'):tone({weekday,date:e.startDate}));
      };
      const header='<header style="background:'+accent+';border-radius:'+unit(5)+';padding:'+unit(3)+';text-align:center;font-weight:800;font-size:'+unit(titleSize)+';line-height:1.1;color:#17202e">'+(month.transition?'<small style="font-size:.6em">'+month.year+' </small>':'')+month.month+' <small style="font-size:.48em">'+['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'][month.month-1]+'</small></header>';
      const weekdays='<div style="display:grid;grid-template-columns:repeat(7,1fr);font-size:'+unit(10)+';text-align:center;font-weight:700;line-height:1.4;margin-top:'+unit(3)+'">'+month.headers.map((name,col)=>{const weekday=project?.settings?.weekStart==='monday'?(col+1)%7:col;return '<span style="color:'+(weekday===0?hex(s.sunday,'#d92d20'):weekday===6?hex(s.saturday,'#175cd3'):hex(s.dateColor,'#17202e'))+'">'+escapeText(name)+'</span>'}).join('')+'</div>';
      const annotations=root.ACDLSharedCalendarAnnotations,annotationBase=project?.template?.masters?.calendar?.calendarLayout?.annotations,layout=element.posterReferenceLayout==='inherit'?(annotations?.normalize(annotationBase)?.layout||'basic-1'):element.posterReferenceLayout,referenceSize=Number(element.posterReferenceSize)||posterDefaults(element).referenceSize;
      const dayMarkup=cell=>{
        const dateInk=root.ACDLCalendarDomain?.scheduleDateColor(project,cell.date,holidayDates.has(cell.date),{weekday:hex(s.dateColor,"#17202e"),sunday:hex(s.sunday,"#d92d20"),saturday:hex(s.saturday,"#175cd3")});
        const refs=cell.events.filter(e=>e.reference||e.category==='holiday'),normal=cell.events.filter(e=>!e.reference&&e.category!=='holiday'),primary=refs.filter(e=>['holidays','anniversaries'].includes(e.referenceKind||'holidays')),secondary=refs.filter(e=>!primary.includes(e));
        const side=layout==='basic-1'?secondary:layout==='basic-2'?primary:layout==='beside'?refs:[],bottom=layout==='basic-1'?primary:layout==='basic-2'?secondary:layout==='below'?refs:[];
        const block=list=>list.length?'<span style="min-width:0;font-weight:400;font-size:'+unit(referenceSize)+';line-height:1.2;overflow-wrap:anywhere">'+list.map(e=>'<span data-reference-kind="'+(e.referenceKind||'holidays')+'" style="color:'+referenceTone(e)+'">'+text(e)+'</span>').join(' · ')+'</span>':'';
        return '<div style="display:flex;align-items:flex-start;gap:'+unit(2)+';color:'+tone(cell)+'"><b style="flex:none;font-size:'+unit(dateSize)+';font-weight:700;line-height:1.15;'+(dateInk?'color:'+dateInk:'')+'">'+cell.day+'</b>'+block(side)+'</div>'+block(bottom)+normal.map(e=>'<div style="font-size:'+unit(eventSize)+';line-height:1.2;overflow-wrap:anywhere;color:'+referenceTone(e)+'">'+text(e)+'</div>').join('');
      };
      const days=month.days.map((cell,i)=>{const lanes=month.ranges.filter(e=>e.row===Math.floor(i/7)).reduce((n,e)=>Math.max(n,e.lane+1),0);return '<div data-poster-date="'+cell.date+'" style="grid-column:'+(i%7+1)+';grid-row:'+(Math.floor(i/7)+1)+';min-width:0;min-height:0;border-top:1px solid '+accent+';'+(element.posterGridStyle==='boxed'?'border-right:1px solid '+accent+';':'')+'padding:'+unit(2)+' '+unit(1)+' '+unit(2+lanes*(eventSize*1.4+2))+';box-sizing:border-box;overflow:visible">'+(cell.month===month.month?dayMarkup(cell):'')+'</div>'}).join('');
      const ranges=month.ranges.map(e=>'<div data-poster-range="'+escapeText(e.id||e.title)+'" style="grid-column:'+(e.start+1)+' / span '+(e.end-e.start+1)+';grid-row:'+(e.row+1)+';align-self:end;z-index:2;margin-bottom:'+unit(e.lane*(eventSize*1.4+2))+';background:'+e.color+'33;border-bottom:2px solid '+e.color+';color:#17202e;text-align:center;font-size:'+unit(eventSize)+';line-height:1.1;overflow-wrap:anywhere">'+text(e)+'</div>').join('');
      const list=month.items.filter(e=>e.category!=='reference').map(e=>'<div data-poster-list-event="'+escapeText(e.id||e.title)+'" style="break-inside:avoid;margin-bottom:'+unit(1)+';overflow-wrap:anywhere"><b>'+dateLabel(e)+'</b> '+text(e)+'</div>').join('');
      return '<section class="academic-poster-month" data-poster-month="'+month.year+'-'+String(month.month).padStart(2,'0')+'" style="min-width:0;min-height:0;display:flex;flex-direction:column;border:1px solid '+accent+';border-radius:'+unit(7)+';padding:'+unit(4)+';box-sizing:border-box;background:#ffffff">'+header+weekdays+'<div style="position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat('+month.rows+',minmax(0,1fr));height:'+(element.posterShowList===false?'auto':'56%')+';flex:'+(element.posterShowList===false?'1':'none')+';min-height:0">'+days+ranges+'</div>'+(element.posterShowList===false?'':'<div class="academic-poster-month-list" style="flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:max-content;align-content:start;column-gap:'+unit(8)+';border-top:1px solid '+accent+';padding-top:'+unit(4)+';margin-top:'+unit(3)+';font-size:'+unit(listSize)+';line-height:1.22;overflow:visible">'+list+'</div>')+'</section>';
    }).join('')+'</div>';
  }
  function renderAnnualCalendarMarkup(annual, element = {}, context = {}) {
    if(annual&&element.academicPoster===true)return renderPosterCalendarMarkup(annual,element,context.project);
    if (!annual) return "";
    const style=element.style||{},brand=style.annualPresentation==="number-led",dateSize=Math.max(3,Math.min(36,Number(style.dateSize)||(brand?32:7))),titleSize=Math.max(5,Math.min(40,Number(style.monthLabelSize??style.titleSize)||10)),gridStyle=style.dayGridStyle||"none",line=hex(style.lineColor,"#d8dbe2"),holidayDates=new Set(context.project?.settings?.calendarData?.includeHolidays===false?[]:[...legacyHolidayDates(context.project,element.holidayDates),...projectHolidayDates(context.project,{years:annual.months.map(m=>m.year)})]),font=escapeText(String(style.fontFamily||"inherit").replace(/[;{}]/g,""));
    const unit=value=>Number(style.fontReferenceWidthPx)>0?(value/Number(style.fontReferenceWidthPx)*100)+"cqw":value+"px";
    const fontOverride=value=>value?'font-family:'+escapeText(String(value).replace(/[;{}]/g,""))+';':'';
    const monthFont=fontOverride(style.monthFontFamily),dayFont=fontOverride(style.dateFontFamily);
    const dateColor=hex(style.dateColor,"#293878"),sunday=hex(style.sunday,"#ef3340"),saturday=hex(style.saturday,"#4777bd");
    const day=(cell,mm)=>{
      if(element.showAdjacentMonths===false&&cell.month!==mm.month)return '<span></span>';
      const adjacent=cell.month!==mm.month,holiday=holidayDates.has(cell.date),color=root.ACDLCalendarDomain?.scheduleDateColor(context.project,cell.date,holiday,{weekday:dateColor,sunday,saturday})||(holiday?sunday:adjacent?"#aeb5c2":cell.weekday===0?sunday:cell.weekday===6?saturday:dateColor);
      return '<span data-date="'+cell.date+'" style="'+dayFont+'color:'+color+'">'+cell.day+'</span>';
    };
    const open=annual.layout==='open-grid',renderMonth=mm=>{
      const highlight=annual.relative&&mm.current&&style.currentMonthEmphasis==='current';
      const bg=hex(style.currentMonthBackground,'#ffffff'),alpha=Math.max(0,Math.min(100,Number(style.currentMonthBackgroundOpacity??85)||0))/100;
      const background=highlight?'background-color:rgba('+[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16)).join(',')+','+alpha+');border-radius:4px;':'';
      const numberAndEnglish=element.monthLabelStyle==='number-en';
      const numberStyle=fontOverride(style.monthNumberFontFamily||style.monthFontFamily)+'font-size:'+unit(Number(style.monthNumberSize)||titleSize);
      const englishStyle=fontOverride(style.monthEnglishFontFamily||style.monthFontFamily)+'font-size:'+unit(Number(style.monthEnglishSize)||titleSize);
      const label=numberAndEnglish?'<span style="'+numberStyle+'">'+mm.month+'</span> <span style="'+englishStyle+'">'+escapeText(mm.label.split(' ').slice(1).join(' '))+'</span>':escapeText(mm.label);
      const rule=style.monthTitleRule||{};
      const measure=(value,fallback,max)=>Math.max(0,Math.min(max,Number(value)||fallback));
      const hasRule=rule.mode==='line'||rule.mode==='accent';
      const accent=rule.mode==='accent'?'<span style="position:absolute;top:0;left:0;width:'+measure(rule.accentLength,15,100)+'%;height:'+measure(rule.accentWidth,.65,3)+'mm;background:'+hex(rule.accentColor,"#ef85a6")+'"></span>':'';
      const offset=Math.max(-5,Math.min(5,Number(rule.offset)||0));
      const divider=hasRule?'<span aria-hidden="true" style="display:block;position:relative;top:'+offset+'mm;height:'+measure(rule.width,.3,3)+'mm;background:'+hex(rule.color,"#7f91b5")+'">'+accent+'</span>':'';
      const border=gridStyle==='boxes'?'1px solid '+line:'none',underline=gridStyle==='underline'?'1px solid '+line:'none';
      let html='<section class="year-month'+(brand?' annual-number-led-month':'')+(mm.current?' annual-current-month':'')+'" data-month-key="'+mm.year+'-'+String(mm.month).padStart(2,'0')+'" style="min-height:0;display:flex;flex-direction:column;'+(open?'border:0;border-radius:0;background:transparent;overflow:visible;':'')+background+'"><strong style="'+(open?'background:transparent;padding:0 0 6px;':'')+monthFont+'font-size:'+unit(titleSize)+';color:'+hex(style.primary,dateColor)+';text-align:'+align(style.titleAlign||'center')+'">'+label+divider+'</strong><div class="year-month-grid" style="min-height:0;flex:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:'+(gridStyle==='none'?'0':'2px')+';font-size:'+unit(dateSize)+';'+(brand?'--annual-authored-date-size:'+dateSize+'px;':'')+'grid-template-rows:'+(annual.showWeekdayHeader?'auto ':'')+'repeat('+mm.rows+',1fr)">';
      if(annual.showWeekdayHeader)mm.headers.forEach((name,index)=>{const weekday=element.weekStart==='monday'?(index+1)%7:index;html+='<span class="mh" style="font-size:'+unit(brand?Math.max(3,Math.min(36,Number(style.weekdaySize)||8)):dateSize)+';'+(brand?fontOverride(style.weekdayFontFamily):"")+'color:'+(weekday===0?sunday:weekday===6?saturday:hex(style.weekdayColor,dateColor))+'">'+escapeText(name)+'</span>';});
      mm.cells.forEach(cell=>html+='<span class="annual-day" style="display:flex;align-items:center;justify-content:center;min-width:0;border:'+border+';border-bottom:'+underline+'">'+day(cell,mm)+(cell.extra?' · '+day(cell.extra,mm):'')+'</span>');
      return html+'</div></section>';
    };
    const grouped=annual.groupSize,columns=grouped?annual.layout==='vertical-three-month-groups'?Math.ceil(annual.months.length/grouped):1:annual.columns;
    let inner='<div class="year-calendar-object annual-layout-'+annual.layout+(brand?' annual-number-led':'')+'" style="height:100%;display:grid;min-height:0;'+(open?'padding:0;border:0;border-radius:0;background:transparent;':'')+'column-gap:'+unit(Math.max(0,Math.min(100,Number(style.columnGap??8))))+';row-gap:'+unit(Math.max(0,Math.min(100,Number(style.rowGap??8))))+';font-family:'+font+';grid-template-columns:repeat('+columns+',minmax(0,1fr));grid-template-rows:repeat('+(grouped?annual.layout==='vertical-three-month-groups'?1:Math.ceil(annual.months.length/grouped):Math.ceil(annual.months.length/columns))+',minmax(0,1fr))">';
    if(grouped)for(let index=0;index<annual.months.length;index+=grouped)inner+='<div class="year-calendar-group" style="display:grid;min-height:0;gap:6px;'+(annual.layout==='vertical-three-month-groups'?'grid-template-rows':'grid-template-columns')+':repeat('+grouped+',minmax(0,1fr))">'+annual.months.slice(index,index+grouped).map(renderMonth).join('')+'</div>';
    else inner+=annual.months.map(renderMonth).join('');
    return inner+'</div>';
  }
  root.ACDLSharedMiniCalendar = Object.freeze({version, calendarHolidayItems, holidayYearItems, projectHolidayItems, projectHolidayDates, projectCalendarHolidayItems, projectDisplayHolidayYear, projectHolidayOverrideOptions, holidayOverrideTarget, koreanHolidayLabelsOnly, hideKoreanSubstituteHolidays, isHiddenKoreanSubstituteEvent, isCustomHolidayEvent, isPromotedHolidayEvent, sameHolidayLabel, holidayDisplayName, isNewYearDate, isNewYearName, resolveMiniCalendar, renderMiniCalendarMarkup, renderCellMiniCalendarMarkup, resolveAnnualCalendar, renderAnnualCalendarMarkup, resolvePosterMonths, renderPosterCalendarMarkup, normalizePosterElement, normalizePosterProject, posterDefaults, posterSchoolSymbolKey, posterPlacementKey, posterCounterparts, posterSharingState, applyPosterAppearance, posterObjectRegion, posterRegionState, applyPosterRegion, applyPosterPlacement});
})(globalThis);




