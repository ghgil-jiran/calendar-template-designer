(() => {
    'use strict';
    const layouts = [
    {
        "id": "sched_annual_01",
        "scope": "annual",
        "title": "12개월 박스 메모형",
        "description": "1~12월을 4×3 카드 박스로 구성해 월별 목표와 한 해 계획을 직관적으로 메모하는 범용 연간 스케줄러",
        "themes": [
            "child-growth",
            "family-home",
            "home-cafe",
            "school-class"
        ]
    },
    {
        "id": "sched_annual_02",
        "scope": "annual",
        "title": "사전 입력 일정 표시형",
        "description": "학사 일정, 가족 생일, 기념일 등 미리 입력받은 일정을 12개월 세로 컬럼에 컬러 배지로 표기하는 구성",
        "themes": [
            "family-home",
            "couple-anniversary",
            "school-class"
        ]
    },
    {
        "id": "sched_annual_03",
        "scope": "annual",
        "title": "가족 연대기 복합형 (월력 제외)",
        "description": "월력 숫자 없이 12개월 타임라인 바, 폴라로이드 사진 프레임, 추억 메모 박스를 복합 구성한 아카이브형",
        "themes": [
            "child-growth",
            "family-home",
            "couple-anniversary"
        ]
    },
    {
        "id": "sched_annual_04",
        "scope": "annual",
        "title": "분기별(Q1~Q4) 로드맵 & 타임라인형",
        "description": "Q1~Q4 4개 분기 블록에 간트 타임라인과 마일스톤 체크리스트를 배치한 프로젝트·업무형",
        "themes": [
            "modern-office",
            "color-grid"
        ]
    },
    {
        "id": "sched_annual_05",
        "scope": "annual",
        "title": "분기별(Q1~Q4) 4사분면 시즌 목표형",
        "description": "봄·여름·가을·겨울 4사분면으로 나누어 분기별 월간 핵심 목표와 할 일 체크리스트를 정리하는 구성",
        "themes": [
            "modern-office",
            "home-cafe",
            "color-grid"
        ]
    },
    {
        "id": "sched_annual_06",
        "scope": "annual",
        "title": "연간 버킷리스트 & 스탬프 보드형",
        "description": "12가지 연간 도전 과제를 일러스트 카드와 원형 완료 스탬프 영역으로 구성한 챌린지형",
        "themes": [
            "lucky-characters",
            "plant-observation",
            "seasonal-travel"
        ]
    },
    {
        "id": "sched_annual_07",
        "scope": "annual",
        "title": "카테고리별 버킷리스트 & 진행률 트래커형",
        "description": "여행·독서·건강·취미·재테크·관계 6대 영역별 번호 체크리스트와 10단계 진행률 바를 제공하는 구성",
        "themes": [
            "lucky-characters",
            "plant-observation",
            "family-home"
        ]
    },
    {
        "id": "sched_annual_08",
        "scope": "annual",
        "title": "미니 연력 + 월별 Top 3 대시보드형",
        "description": "좌측 12개월 미니 연력과 우측 월별 핵심 목표 3줄 대시보드를 결합한 심플·실용형",
        "themes": [
            "modern-office",
            "color-grid"
        ]
    },
    {
        "id": "sched_monthly_09",
        "scope": "monthly",
        "title": "날짜별 메모 빅 그리드형",
        "description": "월력 뒷면 전체를 넓은 7열 날짜 칸과 점선 메모 줄로 채워 일일 일정을 넉넉히 적는 구성",
        "themes": [
            "family-home",
            "pet-care",
            "home-cafe",
            "school-class"
        ]
    },
    {
        "id": "sched_monthly_10",
        "scope": "monthly",
        "title": "주간 단위(Week 1~5) 일정 메모형",
        "description": "한 달을 5개 가로 주간 밴드로 나누어 주별 날짜, 주간 일정, 투두 체크리스트를 관리하는 구성",
        "themes": [
            "child-growth",
            "modern-office",
            "school-class"
        ]
    },
    {
        "id": "sched_monthly_11",
        "scope": "monthly",
        "title": "월 일정 요약 + 프리 메모형",
        "description": "좌측 40%에 미니 월력과 핵심 일정 태그를, 우측 60%에 도트·줄노트 자유 메모를 배치한 구성",
        "themes": [
            "couple-anniversary",
            "seasonal-travel",
            "modern-office"
        ]
    },
    {
        "id": "sched_monthly_12",
        "scope": "monthly",
        "title": "테마별 목표·습관 체크 트래커형",
        "description": "달리기·책읽기·식단(살빼기)·금주 등 4가지 월간 목표를 31일 원형 체크 버블로 매일 기록하는 구성",
        "themes": [
            "lucky-characters",
            "plant-observation"
        ]
    },
    {
        "id": "sched_monthly_13",
        "scope": "monthly",
        "title": "가족·팀원 다중 레인 공유형",
        "description": "1~31일 날짜 옆에 4명의 컬러별 세로 레인을 나란히 배치해 구성원 일정을 한눈에 조율하는 구성",
        "themes": [
            "family-home",
            "school-class"
        ]
    },
    {
        "id": "sched_monthly_14",
        "scope": "monthly",
        "title": "우선순위(4사분면) & 투두 보드형",
        "description": "좌측 아이젠하워 4사분면 매트릭스와 우측 월간 투두·핵심 집중·월말 회고를 결합한 생산성 구성",
        "themes": [
            "modern-office",
            "color-grid"
        ]
    },
    {
        "id": "sched_monthly_15",
        "scope": "monthly",
        "title": "월간 가계부 & 무지출 챌린지형",
        "description": "좌측 31일 무지출 챌린지 달력과 우측 예산 목표·고정비·저축 트래커·소비 메모를 결합한 실속형",
        "themes": [
            "family-home",
            "home-cafe",
            "lucky-characters"
        ]
    },
    {
        "id": "sched_monthly_16",
        "scope": "monthly",
        "title": "오전·오후·저녁 타임블록 플래너형",
        "description": "주간별 오전·오후·저녁 시간 블록과 데일리 루틴·우선순위 사이드바를 결합한 시간 관리형",
        "themes": [
            "modern-office",
            "school-class"
        ]
    },
    {
        "id": "sched_monthly_17",
        "scope": "monthly",
        "title": "31일 감정·감사 한 줄 일기형",
        "description": "31일 날짜마다 감정 이모지 체크와 한 줄 감사 기록, 월말 베스트 순간 하이라이트를 담는 감성형",
        "themes": [
            "couple-anniversary",
            "home-cafe",
            "lucky-characters"
        ]
    },
    {
        "id": "sched_monthly_18",
        "scope": "monthly",
        "title": "이달의 책·영화·전시 문화 리뷰 보드형",
        "description": "이번 달 읽은 책, 본 영화, 다녀온 전시·카페를 별점·한줄평 카드로 아카이빙하는 취향 기록형",
        "themes": [
            "seasonal-travel",
            "home-cafe",
            "plant-observation"
        ]
    }
];
    const fields = {'inside-front':'annualFrontScheduler','inside-back':'annualBackScheduler','month-back':'monthlyScheduler'};
    const scopeFor = role => role === 'month-back' ? 'monthly' : Object.hasOwn(fields,role) ? 'annual' : null;
    const byId = new Map(layouts.map((entry,index)=>[entry.id,{...entry,index}]));
    const get = (id,role) => {
        const entry = byId.get(id);
        return entry?.scope === scopeFor(role) ? entry : undefined;
    };
    const keywords = [/월별|메모/,/학사|기념일|생일|일정 표시/,/연대기|앨범|추억/,/로드맵|프로젝트/,/분기|계절/,/스탬프|도전/,/버킷|진행률/,/톱\s*3|핵심 목표|대시보드/,
        /일일|날짜별/,/주간|주차/,/요약|자유 메모/,/습관|루틴/,/가족 일정|공유|구성원|팀원/,/우선순위|할 일/,/예산|가계부|무지출/,/시간대|타임블록/,/감정|감사|일기/,/독서|영화|전시|문화/];

    function recommend(role, draft) {
        const theme = draft.theme_classification?.key;
        const purpose = [draft.title,draft.description,draft.theme_classification?.requests?.layout?.pageIntents?.[role]].filter(Boolean).join(' ');
        const hasEvents = draft.months?.some(month=>month.events?.length);
        const score = entry => (keywords[entry.index].test(purpose) ? 5 : 0)
            + (entry.themes.includes(theme) ? 3 : 0) + (hasEvents && [1,10].includes(entry.index) ? 2 : 0);
        return [...byId.values()].filter(entry=>entry.scope===scopeFor(role)).sort((a,b)=>score(b)-score(a));
    }

    function selection(draft,page) {
        if (page.layout !== 'scheduler' || !Object.hasOwn(fields,page.role)) return undefined;
        const id = draft.scheduler_layouts?.[fields[page.role]];
        const chosen = get(id,page.role);
        return chosen ?? (id === 'auto' || page.role === 'month-back' ? recommend(page.role,draft)[0] : undefined);
    }

    function elements(draft,page,entry,monthGrid) {
        const year = Number(draft.year) || 2027;
        const month = page.month ?? 1;
        const slots = [];
        const put = (id,type,label,x,y,w,h,extra = {}) => slots.push({
            slotId:`p${page.number}.${entry.id}.${id}`,role:type,type,label,xPct:x,yPct:y,wPct:w,hPct:h,...extra
        });
        const tile = (labels,columns,{x=3,y=14,w=94,h=82,type='memo',prefix='card'} = {}) => {
            const rows = Math.ceil(labels.length/columns);
            labels.forEach((label,index)=>put(prefix+'.'+index,type,label,x+(index%columns)*w/columns,y+Math.floor(index/columns)*h/rows,w/columns,h/rows));
        };
        const months = Array.from({length:12},(_,index)=>index+1);
        const monthColors = ['#edf3fb','#f8eaf0','#edf5e8','#fcf1dd','#eeeafb','#e4f3ef',
            '#faeade','#e8eef6','#f5eddb','#f0eaf1','#e5eff3','#f6e8e4'];
        const schedule = (index,x,y,w,h,extra) => {
            const events = draft.months?.find(item=>item.month===index)?.events ?? [];
            const content = (Array.isArray(events) ? events : []).map(event=>typeof event==='string' ? event : [event?.date,event?.title].filter(Boolean).join(' '));
            put('events.'+index,'schedule',index+'월',x,y,w,h,{month:index,content,binding:{source:'template-editor.schedule',field:'events',month:index},...extra});
        };
        const mini = (index,x,y,w,h,extra) => put('calendar.'+index,'monthly-calendar',index+'월',x,y,w,h,{month:index,grid:monthGrid(year,index),...extra});
        const grid = monthGrid(year,month);
        const days = Array.from({length:grid.days},(_,index)=>index+1);
        const dates = days.map(day=>day+'일');
        const weeks = Array.from({length:Math.ceil((grid.offset+grid.days)/7)},(_,index)=>{
            const first = Math.max(1,index*7-grid.offset+1);
            const last = Math.min(grid.days,(index+1)*7-grid.offset);
            return `${index+1}주 · ${first}~${last}일`;
        });
        put('heading','text',`${year}${page.month ? '년 '+month+'월' : ''} · ${entry.title}`,3,3,94,8);
        switch(entry.index) {
            case 0:
            case 1:
                months.forEach((i,index)=>{
                    const x=3+index%4*23.5,y=14+Math.floor(index/4)*82/3;
                    if(entry.index===0) put('card.'+index,'memo',i+'월',x,y,23.5,82/3,{lines:5});
                    else schedule(i,x,y,23.5,82/3,{lines:5});
                });
                break;
            case 2:
                months.forEach((i,index)=>{
                    const x=3+index%4*23.5,y=14+Math.floor(index/4)*82/3;
                    put('card.'+index,'memo',i+'월',x,y,23.5,82/3,{fill:monthColors[index],lines:4,photo:true});
                    put('photo.'+index,'image','',x+1,y+5,8,19);
                });
                break;
            case 3:
                months.forEach((i,index)=>{
                    const quarter=Math.floor(index/3),y=14+quarter*20.5;
                    if(index%3===0)put('card.'+quarter,'checklist','Q'+(quarter+1),3,y,20,20.5,{fill:monthColors[quarter],lines:3});
                    put('roadmap.'+index,'memo',i+'월',23+index%3*74/3,y,74/3,20.5,{fill:monthColors[quarter],lines:3});
                });
                break;
            case 4:
                ['Q1 · 봄','Q2 · 여름','Q3 · 가을','Q4 · 겨울'].forEach((label,index)=>
                    put('card.'+index,'checklist',label,3+index%2*47,14+Math.floor(index/2)*41,47,41,{fill:monthColors[index],lines:5}));
                break;
            case 5:
                months.forEach((i,index)=>
                    put('card.'+index,'stamp','도전 '+i,3+index%4*23.5,14+Math.floor(index/4)*82/3,23.5,82/3,{fill:monthColors[index],editable:true}));
                break;
            case 6:
                ['여행','독서','건강','취미','재테크','관계'].forEach((label,index)=>
                    put('card.'+index,'progress',label,3+index%3*94/3,14+Math.floor(index/3)*41,94/3,41,{fill:monthColors[index],lines:5}));
                break;
            case 7:
                months.forEach((i,index)=>{
                    mini(i,3+index%3*15,14+Math.floor(index/3)*20.5,15,20.5,{fill:monthColors[index]});
                    put('goals.'+index,'goal',i+'월 · 핵심 목표 3가지',49+index%2*24,14+Math.floor(index/2)*82/6,24,82/6,{fill:monthColors[index],lines:7});
                });
                break;
            case 8: {
                const cells = Array.from({length:grid.weekRows*7},(_,index)=>dates[index-grid.offset] ?? '');
                tile([...'일월화수목금토'],7,{y:13,h:5,type:'text',prefix:'weekday'});
                tile(cells,7,{y:18,h:78,type:'day-memo'});
                break;
            }
            case 9:
                tile(weeks,1,{w:25,type:'text',prefix:'week'});
                tile(weeks.map(()=> '주간 일정'),1,{x:28,w:44,type:'memo',prefix:'week-schedule'});
                tile(weeks.map(()=> '할 일'),1,{x:72,w:25,type:'checklist',prefix:'week-todo'});
                break;
            case 10:
                mini(month,3,14,36,33);
                schedule(month,3,47,36,49);
                tile(['자유 메모'],1,{x:40,w:57});
                break;
            case 11: tile(['습관 1','습관 2','습관 3','습관 4'],2,{type:'habit'}); break;
            case 12:
                tile(['날짜','구성원 1','구성원 2','구성원 3','구성원 4'],5,{y:13,h:7,type:'text',prefix:'lanes'});
                tile(days.flatMap(day=>[String(day),'','','','']),5,{y:20,h:76,type:'lane',prefix:'day'});
                break;
            case 13:
                tile(['긴급하고 중요','중요하지만 여유 있음','긴급하지만 중요도 낮음','여유 있을 때'],2,{w:54,type:'checklist'});
                tile(['월간 할 일','핵심 집중','월말 회고'],1,{x:57,w:40,type:'checklist',prefix:'todo'});
                break;
            case 14:
                tile(['무지출 챌린지'],1,{w:51,type:'habit'});
                tile(['예산 목표','고정비','저축 트래커','소비 메모'],1,{x:55,w:42,prefix:'budget'});
                break;
            case 15:
                tile(weeks.flatMap(week=>['오전','오후','저녁'].map(time=>week+' · '+time)),3,{w:71,type:'time-block'});
                tile(['데일리 루틴','우선순위'],1,{x:75,w:22,type:'checklist',prefix:'sidebar'});
                break;
            case 16:
                tile(dates,2,{h:73,type:'mood'});
                tile(['이달의 기억'],1,{y:87,h:9,prefix:'highlight'});
                break;
            case 17:
                tile(['책 1','책 2','책 3','영화 1','영화 2','영화 3','전시·카페 1','전시·카페 2','전시·카페 3'],3,{type:'review'});
                break;
        }
        return slots.map(slot=>['habit','progress'].includes(slot.type) ? {...slot,count:slot.type==='habit' ? grid.days : 10} : slot);
    }

    function presentation(slot) {
        const fit = (min=1,max=12) => Math.max(min,Math.min(max,Math.floor((slot.hPct-4)/4)));
        const titleInput = ['habit','review'].includes(slot.type)||slot.slotId.includes('.budget.');
        const lines = {
            goal:3, progress:fit(2,5), schedule:fit(2,slot.hPct>35?10:5), review:fit(2,5),
            mood:1, 'day-memo':slot.label?fit(1,3):0, checklist:fit(2,9),
            memo:fit(1,slot.photo?4:12), 'time-block':fit(), timeline:fit()
        }[slot.type] ?? 0;
        return {lines,titleInput,columns:slot.type==='progress'?5:slot.type==='habit'?Math.min(7,slot.count):0};
    }

    function editorSlots(composition, style) {
        const objects=[];
        for(const slot of composition.elements){
            const {xPct:x,yPct:y,wPct:w,hPct:h,type,label}=slot;
            const {lines,titleInput,columns}=presentation(slot);
            const add=(part,type,xPct,yPct,wPct,hPct,fields={})=>objects.push({
                slotId:slot.slotId+'.'+part,role:'scheduler-'+part,type,xPct,yPct,wPct,hPct,...fields
            });
            const text=(part,value,left,top,width,height,textStyle={})=>add(part,'text',left,top,width,height,{
                defaultText:value,textStyle:{sizeCqw:1.3,color:style.ink??'#292524',...textStyle}
            });
            const shape=(part,left,top,width,height,shapeType='rect',fill='transparent')=>add(part,'shape',left,top,width,height,{
                shapeType,style:{fill,stroke:style.accent??'#527363',strokeWidth:.4}
            });
            if(type==='image'){
                objects.push({...slot,role:'scheduler-photo'}); continue;
            }
            if(type==='text'){
                text('label',label,x,y,w,h,{weight:700,sizeCqw:slot.slotId.endsWith('.heading')?2.5:1.1}); continue;
            }
            shape('frame',x,y,w,h,'rect',slot.fill??'#ffffff');
            const pad=Math.min(.6,w*.08,h*.08), header=label?Math.min(h*.36,4):0;
            const top=y+header+pad,left=x+pad,width=w-pad*2,height=h-header-pad*2;
            if(label){
                if(titleInput)shape('title-frame',left,y+pad,width,header-pad);
                text('label',label,left,y+pad,width,header-pad,{weight:650});
            }
            if(type==='monthly-calendar'){
                add('calendar','mini-calendar',left,top,width,height,{month:slot.month}); continue;
            }
            if(slot.editable){
                shape('topic-frame',left,top,width,height*.55);
                text('topic','월별 주제',left,top,width,height*.55);
                const stamp=Math.min(width*.35,height*.38);
                shape('stamp',x+(w-stamp)/2,top+height*.6,stamp,stamp,'circle');
                text('stamp-label','완료',x+(w-stamp)/2,top+height*.6,stamp,stamp,{align:'center'});
                continue;
            }
            if(type==='schedule'){
                add('schedule','schedule',left,top,width,height,{month:slot.month,lines,
                    scheduleScope:composition.schedulerLayout==='sched_annual_02'?'annual':'monthly'});
                continue;
            }
            if(type==='review'||type==='mood'){
                text('rating',type==='review'?'☆ ☆ ☆ ☆ ☆':'○ ○ ○',left,top,width,height*.22);
            }
            const writingTop=top+(['review','mood'].includes(type)?height*.24:0);
            const writingHeight=type==='progress'?height*.55:top+height-writingTop;
            if(lines){
                const checkbox=type==='checklist'?Math.min(1.5,width*.2,writingHeight/lines*.65):0;
                const memoLeft=slot.photo?Math.max(left,x+w*.38):left+checkbox*1.4;
                add('notes','memo',memoLeft,writingTop,x+w-pad-memoLeft,writingHeight,{lines,memoLayout:'lines'});
                if(checkbox) for(let row=0;row<lines;row++){
                    shape('check.'+row,left,writingTop+(row+.5)*writingHeight/lines-checkbox/2,checkbox,checkbox);
                }
            }
            if(columns){
                const markTop=type==='progress'?top+height*.57:top;
                const cellWidth=width/columns, cellHeight=(top+height-markTop)/Math.ceil(slot.count/columns);
                const size=Math.min(cellWidth*.82,cellHeight*.82);
                for(let index=0;index<slot.count;index++){
                    const markX=left+(index%columns+.5)*cellWidth-size/2;
                    const markY=markTop+(Math.floor(index/columns)+.5)*cellHeight-size/2;
                    shape('mark.'+index,markX,markY,size,size,'circle');
                    text('number.'+index,index+1,markX,markY,size,size,{align:'center',sizeCqw:Math.min(1.3,size*.8)});
                }
            }
        }
        return objects.map((object,index)=>({...object,zIndex:index+1}));
    }

    window.SchedulerLayouts = Object.freeze({fields,get,recommend,selection,elements,presentation,editorSlots,
        choices:role=>[...byId.values()].filter(item=>item.scope===scopeFor(role))});
})();
