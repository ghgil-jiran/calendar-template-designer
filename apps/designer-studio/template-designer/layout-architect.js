(() => {
    'use strict';

    const version = '2.8';
    const contractVersion = 'layout-handoff.v1';
    const scheduler = Object.freeze({id:'annual-scheduler',version:1,months:12,entriesPerMonth:3,
        grids:Object.freeze([[4,3],[3,4],[6,2]].map(grid=>Object.freeze(grid)))});

    const frontThemeAreas = ['month-heading','memo-heading','memo-heading','memo-heading'];
    const backThemeAreas = ['memo-heading','image-caption','memo-heading'];
    const draftRecommendations = [
        ['annual','scheduler','2','2',1], ['scheduler','annual','1','1',1],
        ['annual','scheduler','3','8',2], ['scheduler','annual','4','9',1],
        ['annual','scheduler','1','10',4], ['scheduler','annual','2','11',3],
        ['annual','scheduler','4','12',3], ['annual','scheduler','2','2',2], ['scheduler','annual','1','3',1]
    ];

    // Areas are ordered within their grid. Relative tracks preserve the preview
    // proportions while auto tracks let text and the date strip size naturally.
    function describePage(page, preset) {
        const {role, layout, image_count: imageCount} = page;
        if (role === 'cover') return {arrangement:preset === 'habits' ? 'habit-cover' : 'cover', main:['title','artwork']};
        if (role === 'back-cover') return {arrangement:preset === 'habits' ? 'habit-ending' : 'ending', main:['year','title']};
        if (role === 'inside-front' || role === 'inside-back') {
            if (layout === 'family-timeline') return {arrangement:layout, rows:page.generation_count, columns:page.record_count, main:['family-records']};
            if (layout === 'photo') return {arrangement:'photo-focus', main:['images'], imageCount:1};
            if (layout === 'annual') {
                const arrangement = preset === 'numbers' ? 'number-annual' : preset === 'habits' ? 'habit-annual' : 'annual';
                return {arrangement, columns:4, rows:3, main:arrangement === 'number-annual' ? ['year-watermark','monthly-calendars'] : ['monthly-calendars']};
            }
            return {arrangement:'scheduler', columns:scheduler.grids[0][0], rows:scheduler.grids[0][1], entriesPerMonth:scheduler.entriesPerMonth, main:['month','theme-text','events']};
        }
        if (role === 'month-front') {
            if (preset === 'habits' && layout === '2') return {arrangement:'habit-month', main:['calendar','habit-prompt']};
            if (layout === '5') return {arrangement:'number-month', main:['calendar', 'month-watermark']};
            if (layout === '1') return {arrangement:'full', main:['calendar']};
            return {arrangement:'columns', tracks:[2,1], main:['calendar'],
                side:['memo', ...({3:['images'], 4:['adjacent-months']}[layout] ?? [])],
                ...(layout === '3' ? {imageCount:1} : {})};
        }
        if (role !== 'month-back') return null;
        if (layout === '4') return {arrangement:'number-memo', main:['calendar-with-daily-memo']};
        if (layout === '5') return {arrangement:'habit-tracker', main:['habit-tracker']};
        if (layout === 'scheduler') return {arrangement:'scheduler',main:[]};
        if (layout === '12') return {arrangement:'monthly-planner', main:['month','events','memo']};
        if (layout === '11') return {arrangement:'full', main:['images'], imageCount};
        if (layout === '10') return {arrangement:'columns', tracks:[2,1], main:['images'], side:['text-box'], imageCount};
        if (layout === '2') return {arrangement:'rows', tracks:[1,'auto'], main:['images','date-strip','caption'], imageCount};
        return {arrangement:'columns', tracks:[2,1], main:['images'], imageCount,
            side:['3','7','9'].includes(layout) ? ['memo','adjacent-months'] : ['memo'],
            ...(['8','9'].includes(layout) ? {imageSide:page.month % 2 === 0 ? 'right' : 'left'}
                : ['6','7'].includes(layout) ? {imageSide:'right'} : {})};
    }

    function familyTimelineSlots(page) {
        const rows = page.generation_count;
        const columns = page.record_count;
        const rowHeight = 77 / rows;
        const cardWidth = 75 / columns;
        const slot = (id,role,xPct,yPct,wPct,hPct,extra = {}) =>
            ({slotId:`p${page.number}.family.${id}`, role, type:role === 'photo' ? 'image' : 'text',
                xPct,yPct,wPct,hPct,...extra});
        const slots = [slot('title','title',4,4,92,8,{defaultText:'우리 가족의 연대기'}),
            slot('subtitle','subtitle',4,12,92,5,{defaultText:'세대가 함께 쌓아온 소중한 순간들'}),
            ...Array.from({length:rows},(_,row) => {
                const y = 19 + row * rowHeight;
                return [
                    slot(`g${row+1}.photo`,'photo',4,y+rowHeight*.17,15,rowHeight*.54),
                    slot(`g${row+1}.name`,'generation-name',4,y+rowHeight*.73,15,rowHeight*.23,
                        {defaultText:`${row+1}세대`}),
                    ...Array.from({length:columns},(_,column) => {
                        const id = `g${row+1}.r${column+1}`;
                        const x = 21+column*cardWidth;
                        return [
                            slot(id+'.year','event-year',x,y,cardWidth-1,rowHeight*.22,{
                                previewText:String(1968+row*9+column*2),
                                binding:{source:'template-editor.schedule', field:'year', group:row+1, record:column+1}
                            }),
                            slot(id+'.photo','photo',x,y+rowHeight*.24,cardWidth-1,rowHeight*.48),
                            slot(id+'.text','event-title',x,y+rowHeight*.74,cardWidth-1,rowHeight*.22,
                                {defaultText:'기록 제목'})
                        ];
                    }).flat()
                ];
            }).flat()
        ];
        return [...slots,...slots.filter(item=>item.role==='photo').map(item=>slot(
            item.slotId.split('.family.')[1]+'.title','photo-title',item.xPct,item.yPct-item.hPct*.29,
            item.wPct,item.hPct*.27,{defaultText:'사진 제목'}
        ))];
    }

    // Only accept known compositions. Legacy drafts derive the same layout
    // from their saved role, layout ID and image count.
    function pageComposition(page, preset) {
        const expected = describePage(page, preset);
        return JSON.stringify(page.composition) === JSON.stringify(expected) ? page.composition : expected;
    }

    const curator = window.ThemeCurator;

    function generatePageLayout(values, id, plan = curator.planPages(values, id)) {
        const {insideFront, insideBack, front, back, pages, imageCounts, imageCount, imageCountMode, imageCountMax} = plan;
        const rotation = insideImageRotation(values.monthBackImageRotation,back,imageCountMode);
        const rotated = rotateMonthlyImages(pages,rotation);
        const draftLayout = {page_count: pages.length, inside_front: insideFront, inside_back: insideBack,
            month_front: front, month_back: back, image_count: imageCount, image_count_mode: imageCountMode,
            ...(imageCountMax === 10 ? {image_count_max:imageCountMax} : {}),
            ...(rotation ? {image_count_rotation:rotation} : {}),
            pages: rotated.map(page => {
                const themeArea = page.role === 'month-front' ? frontThemeAreas[Number(front) - 1]
                    : page.role === 'month-back' ? backThemeAreas[Number(back) - 1] ?? (['6','7','8','9','12'].includes(back) ? 'memo-heading' : back === '10' ? 'text-box' : undefined) : undefined;
                const configuredPage = themeArea === undefined ? page : {...page, theme_area:themeArea};
                return {...configuredPage, composition:describePage(configuredPage, values.preset)};
            })};
        return {draftLayout, imageCounts:rotation ? rotated.filter(page=>page.role === 'month-back').map(page=>page.image_count) : imageCounts};
    }

    function insideImageRotation(value,layout,mode) {
        return layout === '11' && mode === 'random-plus' && Number.isInteger(value) && value >= 1 && value < 12 ? value : 0;
    }

    function rotateMonthlyImages(pages,rotation) {
        if (!rotation) return pages;
        const counts = pages.filter(page=>page.role === 'month-back').map(page=>page.image_count);
        return pages.map(page => {
            if (page.role !== 'month-back') return page;
            const image_count = counts[(page.month-1+rotation)%12];
            return {...page,image_count,...(page.composition ? {composition:{...page.composition,imageCount:image_count}} : {})};
        });
    }

    function nextMonthBackImageLayout(layout) {
        if (layout.month_back !== '11' || layout.image_count_mode !== 'random-plus') return layout;
        const pages = rotateMonthlyImages(layout.pages,1);
        const rotation = ((layout.image_count_rotation ?? 0)+1)%12;
        const next = {...layout,pages};
        if (rotation) next.image_count_rotation = rotation;
        else delete next.image_count_rotation;
        return next;
    }

    function galleryFrames(count,arrangement) {
        if (count < 1) return [];
        const frame = (x,y,w,h) => ({xPct:x,yPct:y,wPct:w,hPct:h});
        const grid = (size,cols,x,y,w,h) => {
            const rows = Math.ceil(size/cols);
            return Array.from({length:size},(_,index)=>{
                const row = Math.floor(index/cols);
                const rowSize = Math.min(cols,size-row*cols);
                return frame(x+index%cols*w/rowSize,y+row*h/rows,w/rowSize,h/rows);
            });
        };
        if (count === 1) return [frame(0,0,100,100)];
        if (arrangement === 'hero-left') return [frame(0,0,56,100),...grid(count-1,count>5?2:1,56,0,44,100)];
        if (arrangement === 'hero-top') return [frame(0,0,100,55),...grid(count-1,count>5?4:count-1,0,55,100,45)];
        if (arrangement === 'rows') return grid(count,2,0,0,100,100);
        return grid(count,count>6?4:count>=3?3:2,0,0,100,100);
    }

    const monthBackVariants = [
        {id:'memo',label:'줄 메모',layouts:['1','6','8','3','7','9'],samples:[6],information:'memo',mini:'none'},
        {id:'wide-memo',label:'넓은 줄 메모',layouts:['1','6','8','3','7','9'],samples:[6],information:'memo',mini:'none',tracks:[1,1]},
        {id:'calendar',label:'현재 월 + 전달·다음 달',layouts:['3','7','9'],samples:[20],information:'calendar',mini:'adjacent'},
        {id:'schedule',label:'월 일정 + 미니 월력',layouts:['3','7','9'],samples:[],information:'events',mini:'adjacent'},
        {id:'current-mini',label:'짧은 문구 + 현재 월 미니 월력',layouts:['3','7','9'],samples:[7,14],information:'text-box',mini:'current'},
        {id:'strip-feature',label:'대표 이미지 + 한 줄 띠 월력',layouts:['2'],samples:[1,3],imageTreatment:'feature'},
        {id:'strip-collage',label:'콜라주 + 한 줄 띠 월력',layouts:['2'],samples:[10],imageTreatment:'feature'},
        {id:'strip-two-row',label:'두 줄 띠 월력',layouts:['2'],samples:[15],stripRows:2},
        {id:'caption',label:'전폭 이미지 + 하단 캡션',layouts:['10'],samples:[9],placement:'below'},
        {id:'top-note',label:'상단 문구 + 하단 이미지',layouts:['10'],samples:[2,16],placement:'above'},
        {id:'image-quote',label:'이미지 위 인용문',layouts:['10'],samples:[4,11,17],placement:'overlay'},
        {id:'editorial',label:'큰 이미지 + 옆쪽 설명',layouts:['10'],samples:[8],imageTreatment:'feature'},
        {id:'planner-goals',label:'할 일과 월간 목표',layouts:['12'],samples:[12],planner:'goals'},
        {id:'planner-weekly',label:'요일별 계획과 월간 목표',layouts:['12'],samples:[13],planner:'weekly'},
        {id:'planner-tracker',label:'목표 추적과 줄 메모',layouts:['12'],samples:[5,18],planner:'tracker'},
        {id:'full-bleed',label:'전면 이미지',layouts:['11'],samples:[],placement:'bleed'},
        {id:'gallery-frame',label:'여백을 둔 이미지',layouts:['11'],samples:[],placement:'framed'},
        {id:'gallery-grid',label:'균등 격자',layouts:['11'],samples:[],gallery:'grid'},
        {id:'gallery-hero-left',label:'왼쪽 대표 이미지',layouts:['11'],samples:[],gallery:'hero-left'},
        {id:'gallery-hero-top',label:'상단 대표 이미지',layouts:['11'],samples:[],gallery:'hero-top'},
        {id:'gallery-rows',label:'가로 줄 배열',layouts:['11'],samples:[],gallery:'rows'}
    ];
    function monthBackComposition(page,preset,design) {
        const composition = pageComposition(page,preset);
        if (page.role !== 'month-back') return composition;
        const variant = monthBackVariants.find(item => item.id === design?.variant && item.layouts.includes(page.layout));
        if (!variant) return composition;
        const {id,samples,information,mini,stripRows,placement,imageTreatment,planner,tracks,gallery} = variant;
        return {...composition,variant:id,referenceSamples:samples, ...(gallery ? {imageFrames:galleryFrames(page.image_count,gallery)} : {}), ...(tracks ? {tracks} : {}),
            ...(information ? {side:[information,...(mini === 'none' ? [] : [mini === 'current' ? 'mini-current' : 'adjacent-months'])],mini} : {}),
            ...(stripRows ? {stripRows} : {}), ...(placement ? {placement} : {}),
            ...(imageTreatment ? {imageTreatment} : {}), ...(planner ? {planner,main:['month',...(planner === 'weekly' ? ['weekly-plan'] : []),'goals','checklist','memo']} : {})};
    }

    function monthBackWriting(page, composition) {
        if(page.role!=='month-back')return {};
        const {arrangement,side,mini,planner,tracks,imageSide}=composition;
        if(side?.includes('memo')){
            const adjacent=side.includes('adjacent-months');
            const width=(tracks[1]/(tracks[0]+tracks[1]))*92;
            return {memo:{lines:adjacent?7:10,x:imageSide==='right'?3:97-width,y:33,width,height:adjacent?30:63}};
        }
        if(planner){
            const palette=['#e9f0e1','#f7e6dc','#e5edf6'];
            const panel=(id,title,lines,x,y,w,h,fill)=>({slotId:`p${page.number}.planner.${id}`,role:'planner-note',type:'memo',
                title,lines,xPct:x,yPct:y,wPct:w,hPct:h,style:{backgroundColor:fill}});
            const panels=[];
            const weekly=planner==='weekly';
            if(weekly){
                [...'월화수목금토일'].forEach((day,i)=>panels.push(panel('day.'+i,day,1,3+i*13.5,18,13,25,'#edf0e7')));
                panels.push(panel('goals','월간 목표',6,3,46,28,50,palette[0]));
            }else if(planner==='tracker'){
                for(let i=0;i<3;i++)panels.push(panel('goal.'+i,'목표 '+(i+1)+' · 날짜 · 점수',2,3+i*31.5,18,30.5,25,palette[0]));
            }else panels.push(panel('goals','월간 목표',3,3,18,94,25,palette[0]));
            panels.push(panel('todo','할 일',7,weekly?32:3,46,weekly?28:46,50,palette[1]));
            panels.push(panel('notes','메모',7,weekly?61:51,46,weekly?36:46,50,palette[2]));
            return {panels};
        }
        return {headerCopy:arrangement==='rows'||arrangement==='monthly-planner'};
    }

    function reviewComposition(page,draft) {
        const schedulerLayout = window.SchedulerLayouts.selection(draft,page);
        if (schedulerLayout) {
            const elements = window.SchedulerLayouts.elements(draft,page,schedulerLayout,monthGrid);
            return {arrangement:'scheduler-layout',schedulerLayout:schedulerLayout.id,main:[],elements};
        }
        const base = monthBackComposition(page,draft.design_preset,draft.month_back_design);
        const variant = draft.face_designs?.[page.role]?.variant;
        if (!variant) return base;
        if (base.columns && base.rows && ['annual','scheduler'].includes(base.arrangement)) {
            const [columns,rows] = scheduler.grids[variant === 1 ? 1 : 2];
            return {...base,columns,rows};
        }
        if (base.arrangement === 'columns' && !(page.role === 'month-back' && base.variant))
            return {...base,imageSide:variant === 1 ? (base.imageSide === 'right' ? 'left' : 'right') : base.imageSide,tracks:variant === 1 ? [3,2] : [1,1]};
        return {...base,reviewInset:variant*2};
    }

    function placeEdgeDots(page, composition, ink, fixedInk) {
        const planned=['scheduler','scheduler-layout','monthly-planner','habit-tracker','number-memo']
            .includes(composition.arrangement);
        const subdued=page.role==='month-front'||planned||page.role.startsWith('inside-');
        const left=[[1,94],[2,97],[3,92],[4,96],[6,98],[8,96],[10,98]];
        const upper=[[92,2],[95,3],[97,1],[98,4]];
        const dots=subdued?[...left.slice(0,4),...upper.slice(1,3)]:[...left,...upper];
        return dots.map(([x,y],index)=>{
            const color=index===2?fixedInk:ink;
            const radius=subdued ? .24 : index%3===0 ? .44 : .30;
            return `radial-gradient(circle at ${x}% ${y}%,${color} ${radius}%,transparent ${radius+.08}%)`;
        }).join(',');
    }

    function placeStyleBackground(composition, treatment, source, paint) {
        const box=(x,y,width,height,fill)=>({x,y,width,height,fill});
        const {elements}=composition;
        if(treatment==='planner'&&elements?.length){
            const left=Math.min(...elements.map(slot=>slot.xPct));
            const top=Math.min(...elements.map(slot=>slot.yPct));
            const right=Math.max(...elements.map(slot=>slot.xPct+slot.wPct));
            const bottom=Math.max(...elements.map(slot=>slot.yPct+slot.hPct));
            if([left,top,right,bottom].every(Number.isFinite)&&right>left&&bottom>top){
                const x=Math.max(0,left-1), y=Math.max(0,top-1);
                return [box(x,y,Math.min(100,right+1)-x,Math.min(100,bottom+1)-y,paint.panel)];
            }
        }
        const accents=source==='cover-geometry'
            ? [box(0,0,12,3,paint.corner),box(88,97,12,3,paint.secondary)]
            : source==='cover-special'?[box(0,0,100,3,paint.secondary)]:[];
        if(treatment==='photos-with-strip'){
            return [...accents,box(1,15,98,70,paint.panel),box(1,86,98,12,paint.secondary)];
        }
        if(['photo-collage','single-photo','planner'].includes(treatment)){
            const columns=composition.arrangement==='columns'&&composition.side?.length;
            const tracks=composition.tracks??[2,1];
            const width=columns?96*tracks[0]/(tracks[0]+tracks[1]):98;
            const x=columns&&composition.imageSide==='right'?99-width:1;
            return [...accents,box(x,15,width,82,paint.panel)];
        }
        if(treatment==='family-timeline')return [box(2,25,96,69,paint.secondary)];
        if(treatment==='calendar-with-memo')return [...accents,box(69,16,29,81,paint.secondary)];
        if(treatment==='habit-tracker')return [box(2,15,96,7,paint.secondary)];
        if(treatment==='closing'&&source!=='basic')return [box(0,83,100,17,paint.secondary)];
        if(treatment==='calendar-grid')return accents;
        if(['cover-geometry','cover-special'].includes(source)){
            return placeInsideOrnaments(composition,[box(2,90,12,6,paint.corner),box(86,90,12,6,paint.secondary)]);
        }
        return [];
    }

    function placeInsideOrnaments(composition, candidates) {
        // Grid-based inside pages do not expose measured content bounds here.
        // Treat their space as occupied rather than putting ornaments over content.
        if (!composition.elements?.length) return [];
        const occupied = [{x:0,y:0,width:100,height:14}];
        for (const element of composition.elements) {
            const {xPct:x,yPct:y,wPct:width,hPct:height}=element;
            if (![x,y,width,height].every(Number.isFinite) || width<=0 || height<=0) return [];
            occupied.push({x,y,width,height});
        }
        const placed=[];
        const clearance=1;
        for (const candidate of candidates) {
            const {width,height}=candidate;
            if (!(width>0 && height>0 && width<=98 && height<=98)) continue;
            const x=Math.max(1,Math.min(candidate.x,99-width));
            const y=Math.max(1,Math.min(candidate.y,99-height));
            if (!Number.isFinite(x)||!Number.isFinite(y)) continue;
            if (occupied.some(box=> x < box.x+box.width+clearance && x+width+clearance > box.x &&
                y < box.y+box.height+clearance && y+height+clearance > box.y)) continue;
            const ornament={...candidate,x,y};
            placed.push(ornament);
            occupied.push(ornament);
        }
        return placed;
    }

    function schedulerSlots(page,composition) {
        if (composition.arrangement !== 'scheduler') return [];
        return Array.from({length:scheduler.months},(_,monthIndex)=>
            Array.from({length:composition.entriesPerMonth},(_,index)=>({
                slotId:`p${page.number}.schedule.${monthIndex+1}.${index+1}`,
                role:'schedule-entry', type:'schedule',zone:'main',month:monthIndex+1,entry:index+1,
                binding:{source:'template-editor.schedule',field:'events',month:monthIndex+1,entry:index+1}
            }))).flat();
    }

    function describeHandoff(page,draft,composition = reviewComposition(page,draft)) {
        const cover = page.role==='cover' ? draft.cover?.cover_design : undefined;
        const assetId = composition.schedulerLayout ?? (composition.arrangement==='scheduler' ? scheduler.id
            : cover ? `cover.${cover.archetype ?? cover.layout}` : `${page.role}.${page.layout ?? composition.arrangement}`);
        const sampleId = cover?.wireframe?.sampleId;
        const direction = draft.theme_classification?.requests?.layout?.pageIntents?.[page.role];
        const entryCount = schedulerSlots(page,composition).length;
        return {
            contractVersion,producerVersion:version,pageIndex:page.number,pageRole:page.role,
            asset:{id:assetId,version:composition.arrangement==='scheduler' ? scheduler.version : 1,...(sampleId ? {sampleId} : {}),
                ...(composition.referenceSamples?.length ? {referenceSamples:composition.referenceSamples} : {})},
            arrangement:composition.arrangement,
            ...(cover?.yearFormat ? {coverYearFormat:cover.yearFormat} : {}),
            elements:(cover?.wireframe?.slots ?? composition.elements ?? [...composition.main,...(composition.side ?? [])])
                .map(slot=>typeof slot==='string' ? {role:slot} : {
                    role:slot.role,xPct:slot.xPct,yPct:slot.yPct,wPct:slot.wPct,hPct:slot.hPct,
                    ...(slot.yearGroup ? {yearGroup:slot.yearGroup} : {})
                }),
            ...(composition.columns ? {grid:{columns:composition.columns,rows:composition.rows}} : {}),
            ...(composition.variant ? {variant:composition.variant} : {}),
            ...(direction ? {intent:direction} : {}),
            ...(entryCount ? {capacity:{entriesPerMonth:composition.entriesPerMonth,totalEntries:entryCount}} : {}),
            ...(cover ? {coverBrief:{archetype:cover.archetype,conceptNote:cover.conceptNote,photoCount:cover.photos,...(cover.artDirection ? {artDirection:cover.artDirection} : {})}} : {}),
            ...(page.theme_area ? {textRole:page.theme_area} : {})
        };
    }

    const faceTypeFields = {'inside-front':'insideFront','inside-back':'insideBack','month-front':'front','month-back':'back'};
    function canRecommendFaceType(values,role) {
        return Object.hasOwn(faceTypeFields,role) && (values[faceTypeFields[role]] ?? 'auto') === 'auto';
    }

    function recommendFaceType(values,draft,role) {
        if (!canRecommendFaceType(values,role)) return null;
        const current = draft.draft_layout;
        const key = faceTypeFields[role];
        const options = key.startsWith('inside') ? ['annual','scheduler','photo']
            : key === 'front' ? ['1','2','3','4','5'] : curator.monthBackOptions.map(([id])=>id).filter(id=>!['4','5'].includes(id));
        const target = current.pages.find(page=>page.role === role);
        const next = options[(options.indexOf(target.layout)+1)%options.length];
        return generatePageLayout({...values,title:draft.title,preset:draft.design_preset,insideFront:current.inside_front,insideBack:current.inside_back,
            front:current.month_front,back:current.month_back,
            insideFrontGenerations:current.pages[1].generation_count,insideFrontRecords:current.pages[1].record_count,
            insideBackGenerations:current.pages[26].generation_count,insideBackRecords:current.pages[26].record_count,
            imageCount:role === 'month-back' ? (Number(values.imageCount)>0 ? values.imageCount : 'auto') : current.image_count || 'auto',
            imageCountMode:role === 'month-back' ? values.imageCountMode : current.image_count_mode,
            imageCountMax:current.image_count_max, monthBackImageRotation:current.image_count_rotation,[key]:next},draft.set_id).draftLayout;
    }

    function monthBackArrangementKey(page, draft, variant) {
        const composition = monthBackComposition(page,draft.design_preset,{variant});
        return JSON.stringify([composition.main,composition.side,composition.tracks,
            composition.stripRows ?? 1,composition.placement === 'bleed' ? null : composition.placement,
            page.image_count > 1 ? composition.imageTreatment : null,composition.imageFrames,composition.planner]);
    }

    function refineFace(draft, values, role, action) {
        const page = draft.draft_layout.pages.find(entry=>entry.role===role);
        if (!page) return null;
        const face = {...draft.face_designs?.[role]};
        const back = {...draft.month_back_design};
        let layout = draft.draft_layout;
        if (action === 'style') {
            layout = recommendFaceType(values,draft,role);
            if (!layout) return null;
            delete face.variant;
            if (role === 'month-back') delete back.variant;
        } else {
            const variants = role === 'month-back' ? monthBackVariants.filter(option=>option.layouts.includes(page.layout)
                && (page.layout!=='11' || layout.image_count<2 || option.gallery)) : [];
            if (variants.length) {
                const options = [undefined,...variants.map(option=>option.id)];
                const current = options.indexOf(back.variant);
                const ordered = [...options.slice(current+1),...options.slice(0,current+1)];
                const pages = layout.pages.filter(entry=>entry.role===role);
                const distinct = ordered.findIndex(option=>pages.some(entry=>
                    monthBackArrangementKey(entry,draft,option)!==monthBackArrangementKey(entry,draft,back.variant)));
                if (distinct >= 0) back.variant = ordered[distinct];
                else face.variant = ((face.variant ?? 0)+1)%3;
            } else {
                face.variant = ((face.variant ?? 0)+1)%3;
            }
        }
        const result = {...draft,draft_layout:layout,face_designs:{...draft.face_designs,[role]:face}};
        if (role === 'month-back') {
            result.month_back_design = back;
            if (layout!==draft.draft_layout) {
                const counts = new Map(layout.pages.filter(entry=>entry.role===role).map(entry=>[entry.month,entry.image_count]));
                result.months = draft.months.map(month=>({...month,photo_slots:counts.get(month.month)}));
            }
        }
        return result;
    }

    function recommendPageLayout(values, current, id, previousIndex) {
        const keys = ['insideFront','insideBack','front','back','imageCount'];
        const signature = layout => JSON.stringify(layout.pages.map(page => [page.layout, page.image_count]));
        for (let step = 1; step <= draftRecommendations.length; step++) {
            const index = (previousIndex + step) % draftRecommendations.length;
            const next = {...values, imageCountMax:current.image_count_max,monthBackImageRotation:current.image_count_rotation};
            keys.forEach((key, position) => {
                if (values[key] === 'auto') next[key] = draftRecommendations[index][position];
            });
            if (values.imageCountMode === 'auto') next.imageCountMode = current.image_count_mode;
            const {draftLayout} = generatePageLayout(next, id);
            if (signature(draftLayout) !== signature(current)) return {draftLayout, index};
        }
        return null;
    }

    const coverArchetypes = {
        photo_album_grid:['사진 앨범 배열', ['art',6,20,88,65], ['year',69,5,25,10], ['title',6,5,59,12]],
        frame_margin_split:['여백과 프레임', ['art',8,15,58,70], ['year',69,33,23,16], ['title',69,53,23,26]],
        full_bleed_overlay:['전면 오버레이', ['art',0,0,100,100], ['year',8,63,36,12], ['title',8,77,84,14]],
        year_only_focus:['연도 단독', ['year',10,22,80,49], ['title',18,77,64,13]],
        symbol_year_merge:['심볼과 연도', ['symbol',20,17,60,55], ['year',12,27,76,43], ['title',17,76,66,14]],
        typo_poster:['타이포 포스터', ['year',10,16,35,11], ['title',10,33,80,50]],
        pattern_scatter_center:['패턴과 중앙 여백', ['scatter',7,14,86,76], ['year',22,34,56,28], ['title',22,65,56,13]],
        art_canvas_footnote:['아트 캔버스와 각주', ['art',10,14,80,65], ['year',11,82,22,9], ['title',36,82,54,9]],
        editorial_ticket_split:['에디토리얼 티켓', ['title',10,19,80,23], ['line',10,47,80,1], ['year',10,54,80,31]],
        index_grid_12:['12칸 인덱스', ['year',12,14,76,12], ['index',12,31,76,45], ['title',12,80,76,12]],
        diy_blank_prompt:['참여형 빈칸', ['year',12,14,34,12], ['blank',12,31,76,43], ['title',12,78,76,14]]
    };

    function planCoverYear(slots, format) {
        if (format !== 'year-calendar') return slots;
        if (!slots.some(slot=>slot.role==='year')) {
            const title = slots.find(slot=>slot.role==='title');
            if (!title) return slots;
            const yearHeight = title.hPct * .42;
            slots = slots.flatMap(slot=>slot===title ? [
                {...slot,role:'year',hPct:yearHeight},
                {...slot,yPct:slot.yPct+yearHeight,hPct:slot.hPct-yearHeight}
            ] : [slot]);
        }
        return slots.map(slot=>slot.role==='year' ? {...slot,yearGroup:{format,label:'CALENDAR'}} : slot);
    }

    function coverLayoutFor(archetype, photos, variation = 0) {
        const sample = window.DesignerSampleCatalog.findLayout('cover',archetype);
        if (sample?.layout.observed.slots && photos === sample.layout.photoCount) {
            let frameIndex = 0;
            return {archetype,label:sample.layout.label,sampleId:sample.id,variation,
                slots:sample.layout.observed.slots.map(([role,xPct,yPct,wPct,hPct],zIndex) => {
                    const inset = role === 'title' ? sample.layout.variation.titleInsetPct[variation % 2] : 0;
                    return {role,xPct:xPct+inset,yPct,wPct:wPct-inset*2,hPct,zIndex,
                        ...(role === 'photo' ? {frameIndex:++frameIndex,displayLabel:'사진 이미지'}
                            : role === 'symbol' ? {displayLabel:'일러스트 이미지'} : {})};
                })};
        }
        if (sample && photos === sample.layout.photoCount) {
            const {header,strip} = sample.layout.observed;
            const allowed = sample.layout.variation;
            const variant = variation % 3;
            const gap = variant === 1 ? allowed.photoGapPct[0] : strip.gapPct;
            const top = variant === 1 ? allowed.stripTopPct[0] : strip.yPct;
            const height = variant === 2 ? allowed.stripHeightPct[0] : strip.hPct;
            const width = (100 - gap * (photos - 1)) / photos;
            return {archetype,label:sample.layout.label,sampleId:sample.id,variation,slots:[
                {role:'title',...header,zIndex:0},
                ...Array.from({length:photos},(_,index) => ({
                    role:'photo',frameIndex:index+1,displayLabel:'사진 이미지',xPct:index*(width+gap),
                    yPct:top,wPct:width,hPct:height,zIndex:index+1
                }))
            ]};
        }
        if (!Object.hasOwn(coverArchetypes, archetype)) return null;
        const [label,...parts] = coverArchetypes[archetype];
        const slots = parts.map(([role,xPct,yPct,wPct,hPct], zIndex) => ({
            role,xPct,yPct,wPct,hPct,zIndex,
            ...(['art','symbol'].includes(role) ? {displayLabel:role === 'art' && photos ? '사진 이미지' : '일러스트 이미지'} : {})
        }));
        return {archetype,label,slots};
    }

    function recommendYearCoverArchetypes(photos, onlyYear) {
        const ranked = window.DesignerSampleCatalog.forPage('cover').flatMap(sample => {
            const {photoCount, observed} = sample.layout;
            const slots = observed.slots ?? [];
            const year = slots.find(([role]) => role === 'year');
            if (photoCount !== photos || !year || year[3] < 45 || year[4] < 20) return [];
            const [, , y, w, h] = year;
            const decoration = slots.some(([role]) => ['symbol','panel','card','bubble'].includes(role));
            return [{id:sample.layout.id, area:w*h, verticalBand:Math.floor((y+h/2)/25), decoration}];
        }).sort((a,b) => b.area - a.area);
        if (!ranked.length) return [];
        const distinct = ranked.filter((entry,index) => ranked.findIndex(other => other.verticalBand === entry.verticalBand) === index);
        const decorative = !onlyYear && ranked.find(entry => entry.decoration);
        return [...new Set([distinct[0], distinct[1], decorative, ...distinct, ...ranked].filter(Boolean).map(entry => entry.id))];
    }

    function recommendCoverArchetypes(text, photos, type) {
        const matches = window.DesignerSampleCatalog.forPage('cover').filter(sample =>
            sample.layout.photoCount === photos && sample.layout.keywords?.test(text)
            && (!/연도.{0,12}(표시|크게|두 줄|강조)/.test(text) || sample.layout.yearVisible));
        const named = matches.filter(sample => text.includes(sample.layout.label) || text.includes(sample.style.label));
        return [...new Set([...named.map(sample => sample.layout.id), ...matches.map(sample => sample.layout.id), ...defaultCoverArchetypes(text,photos,type)])];
    }

    function defaultCoverArchetypes(text, photos, type) {
        if (photos === 3 && type !== 'full' && !/연도.{0,12}(표시|크게|두 줄|강조)|대표 사진.{0,8}(강조|크게)/.test(text)) {
            return ['three_photo_strip','frame_margin_split','art_canvas_footnote','full_bleed_overlay'];
        }
        if (photos) return type === 'full'
            ? ['full_bleed_overlay','frame_margin_split','art_canvas_footnote']
            : ['frame_margin_split','art_canvas_footnote','full_bleed_overlay'];
        if (/열두 달의 색|12색|팔레트|컬러|색상/.test(text)) return ['index_grid_12','year_only_focus','symbol_year_merge','pattern_scatter_center'];
        if (/활동|체크|습관|기록표/.test(text)) return ['diy_blank_prompt','editorial_ticket_split','typo_poster'];
        if (/일러스트|그림|오브제/.test(text)) return ['art_canvas_footnote','symbol_year_merge','pattern_scatter_center','year_only_focus'];
        return ['year_only_focus','typo_poster','editorial_ticket_split','symbol_year_merge','pattern_scatter_center'];
    }

    function monthGrid(year, month, firstDayOfWeek = 'SUN') {
        const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + (firstDayOfWeek === 'MON' ? 6 : 0)) % 7;
        const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const weekRows = Math.max(5, Math.ceil((offset + days) / 7));
        return {firstDayOfWeek, offset, days, weekRows};
    }

    function copyBoxPlacement(anchor, widthPct, bounds) {
        const heading = anchor === 'title' || anchor === 'page-heading';
        return {
            anchor, widthPct, ...(bounds ?? {}),
            preferredSize:heading ? 4 : anchor === 'scheduler-card' ? 2 : 2.65,
            minimumSize:heading ? 2.4 : anchor === 'scheduler-card' ? 1.35 : 1.65,
            maxLines:anchor === 'title' ? 3 : 2
        };
    }

    function imageQuery(draft,item) {
        const intent = draft.theme_brief?.intent;
        const place = intent?.requirements?.place;
        const monthlySubject = intent?.monthlySubjects?.[item?.month-1];
        const profileHints = draft.theme_classification?.requests?.layout?.assetHints ?? [];
        const matchedHints = place || !item?.month ? [] : profileHints.filter(keyword=>item.theme_text?.includes(keyword));
        const subjects = place && intent.requirements.subjects.length
            ? intent.expansions.filter(group=>monthlySubject ? group.keyword===monthlySubject : intent.requirements.subjects.includes(group.keyword))
                .flatMap(group=>[group.keyword,...group.candidates]) : draft.theme_brief?.requiredSubjects;
        return {title:draft.title, description:[draft.description,draft.preset_category].filter(Boolean).join(' '),
            detail:[item?.copy_keyword,item?.prompt_subject,item?.theme_text,item?.cover_design?.recommendationDirection,...matchedHints].filter(Boolean).join(' '),
            requiredSubjects:subjects, preferredCategory:draft.theme_classification?.requests?.layout?.assetRules?.preferredCategory ?? draft.preset_category,
            requiredPlaceAliases:draft.theme_brief?.intent?.requirements?.placeAliases,
            requiredMedia:draft.theme_brief?.intent?.requirements?.place ? draft.theme_brief.intent.requirements.media : undefined,
            month:item?.month >= 1 && item.month <= 12 ? item.month : undefined,
            ...(draft.theme_classification?.requests?.layout?.assetRules ?? {})};
    }

    function imageRatio(composition,count,index) {
        const frame = composition.imageFrames?.[index];
        if (frame) return 4/3 * frame.wPct / frame.hPct;
        const columns = count > 6 ? 4 : count > 4 ? 3 : count > 1 ? 2 : 1;
        const rows = Math.ceil(count / columns);
        const widthShare = composition.arrangement === 'columns' && composition.tracks?.every(Number.isFinite)
            ? composition.tracks[0] / composition.tracks.reduce((sum,track)=>sum+track,0) : 1;
        const rowSpan = (count === 3 || composition.imageTreatment === 'feature' && count > 1) && index === 0 ? 2 : 1;
        return 4/3 * widthShare * rows / (columns * rowSpan);
    }

    function hasAuthoredImage(item,draft) {
        return Boolean(item?.illustration_image && !item.cover_design?.useRecommendedCoverAsset || (item?.svgType && !draft.cover?.cover_design?.wireframe));
    }

    function coverImageSlots(draft,design) {
        if (design?.yearOnly) return [];
        return (design?.wireframe?.slots ?? []).flatMap(slot=>{
            const base = 'p1.'+slot.role+'.'+(slot.frameIndex ?? slot.zIndex);
            const support = ['blank','index'].includes(slot.role) && draft.theme_brief?.coverSupportingImage;
            if (!['art','photo','symbol'].includes(slot.role) && !support) return [];
            const bleed = slot.role==='art' && design.archetype==='full_bleed_overlay';
            const count = slot.role==='art' && !bleed ? Math.max(1,design.photos) : 1;
            const columns = slot.frameColumns || Math.ceil(Math.sqrt(count));
            const rows = Math.ceil(count/columns);
            return Array.from({length:count},(_,index)=>({
                slotId:count===1 ? base : base+'.'+(index+1),
                parentSlotId:base, usage:bleed ? 'full_bleed' : 'slot',
                ratio:bleed ? 3/2 : 4/3*slot.wPct*rows/(slot.hPct*columns)
            }));
        });
    }

    function matchImagePage(draft,pageNumber,item,slots,used,previous) {
        const baseQuery = imageQuery(draft,item);
        const query = {...baseQuery, primarySubjectOnly:pageNumber===1 || baseQuery.primarySubjectOnly===true,
            ...(pageNumber===1 ? {coverRules:3,strictPrimarySubject:item.cover_design?.artDirection?.photoAlbum===true} : {})};
        const signature = JSON.stringify([query,slots]);
        const old = Array.isArray(previous) && previous.find(entry=>entry?.pageNumber===pageNumber && entry.signature===signature && Array.isArray(entry.slots));
        const assets = window.DesignerPreviewAssets;
        const byUsage = new Map();
        for (const slot of slots) {
            if (!byUsage.has(slot.usage)) byUsage.set(slot.usage,[]);
            byUsage.get(slot.usage).push(slot);
        }
        const matched = [];
        for (const [usage,group] of byUsage) {
            const restored = old && group.map(slot=>{
                const binding = old.slots.find(entry=>entry?.slotId===slot.slotId);
                if (binding?.assetId === null) return {assetId:null};
                return binding?.assetId ? assets.restoreAsset(binding.assetId,slot.ratio,binding.assetUsage ?? usage) : null;
            });
            const reused = restored && restored.every(Boolean);
            const selected = reused ? restored :
                assets.selectContextualGroup(query,group.map(slot=>slot.ratio),used,usage);
            if (reused) {
                let sequence = used.size ? [...used.values()].at(-1)+1 : 0;
                for (const selection of selected.filter(item=>item.assetKey)) {
                    used.delete(selection.assetKey);
                    used.set(selection.assetKey,sequence++);
                }
            }
            for (const [index,slot] of group.entries()) {
                const oldBinding = reused ? old.slots.find(entry=>entry.slotId===slot.slotId) : null;
                const alternative = !reused && usage==='full_bleed' && !selected[index]?.assetId
                    ? assets.selectContextualGroup(query,[slot.ratio],used,'slot')[0] : null;
                const assetId = selected[index]?.assetId ?? alternative?.assetId ?? null;
                const assetUsage = oldBinding?.assetUsage ?? (alternative?.assetId ? 'slot' : undefined);
                matched.push({...slot,assetId,...(assetUsage ? {assetUsage} : {}),
                    ...(!assetId ? {reason:draft.theme_brief?.intent?.requirements?.place ? draft.theme_brief.intent.requirements.place+(draft.theme_brief.intent.requirements.media==='photo' ? ' 사진 필요' : ' 이미지 필요') : '조건에 맞는 미리보기 자산 없음'} : {})});
            }
        }
        const key=draft.theme_brief?.sourceAssetBundle || draft.theme_classification?.key;
        const bundle=window.ThemeCreatorAssetBundles2027?.[key];
        const paths=pageNumber===1?bundle?.cover: item?.month && pageNumber===item.month*2+2?bundle?.monthly?.[item.month-1]:null;
        if(paths?.length) matched.forEach((slot,index)=>{
            const selection=assets.sourceThemeAsset(bundle,paths[index],slot.usage);
            if(selection){slot.assetId=selection.assetId;delete slot.reason;delete slot.assetUsage;}
        });
        if (pageNumber===1) item.cover_design?.coverAssetBindings?.forEach((binding,index)=>{
            const slot=matched[index];
            if(!slot || !assets.restoreAsset(binding.assetId,slot.ratio,binding.assetUsage ?? slot.usage))return;
            slot.assetId=binding.assetId;
            if(binding.assetUsage)slot.assetUsage=binding.assetUsage;
            else delete slot.assetUsage;
            delete slot.reason;
        });
        return {pageNumber,signature,slots:matched};
    }

    function planImages(draft, previous = draft.image_plan) {
        const used = new Map();
        const result = [];
        for (const page of draft.draft_layout?.pages ?? []) {
            const item = page.month ? draft.months?.[page.month-1] : draft.cover;
            const composition = reviewComposition(page,draft);
            const slots = page.role==='cover' ? coverImageSlots(draft,item?.cover_design).slice(Number(hasAuthoredImage(item,draft)))
                : composition.elements ? composition.elements.filter(slot=>slot.type==='image').map(slot=>({slotId:slot.slotId,usage:'slot',ratio:slot.wPct/slot.hPct*260/180}))
                : [...(composition?.main ?? []),...(composition?.side ?? [])].includes('images') && !composition.planner
                    ? Array.from({length:composition.imageCount ?? 0},(_,index)=>({slotId:`p${page.number}.images.${index+1}`,usage:'slot',
                        ratio:imageRatio(composition,composition.imageCount,index)})).slice(Number(hasAuthoredImage(item,draft)))
                    : [];
            if (item && slots.length) result.push(matchImagePage(draft,page.number,item,slots,used,previous));
        }
        return result;
    }

    function imageSelections(draft,pageNumber,item) {
        const assets = window.DesignerPreviewAssets;
        const page = pageNumber===1 && item && item.cover_design !== draft.cover?.cover_design
            ? matchImagePage(draft,1,item,coverImageSlots(draft,item.cover_design).slice(Number(hasAuthoredImage(item,draft))),new Map())
            : draft.image_plan?.find(entry=>entry.pageNumber===pageNumber);
        return page?.slots.map(slot=>({...slot, selection:assets.restoreAsset(slot.assetId,slot.ratio,slot.assetUsage ?? slot.usage) ?? {}})) ?? [];
    }

    window.LayoutArchitect = Object.freeze({version,contractVersion,placeEdgeDots,placeStyleBackground,placeInsideOrnaments,schedulerSlots,describeHandoff,planImages,imageSelections,imageQuery,imageRatio,copyBoxPlacement, nextMonthBackImageLayout, reviewComposition, canRecommendFaceType, recommendFaceType, refineFace, monthBackVariants, monthBackComposition, monthBackWriting, familyTimelineSlots, monthGrid, coverLayoutFor,planCoverYear, recommendCoverArchetypes, recommendYearCoverArchetypes, recommendPageLayout, frontThemeAreas, backThemeAreas, draftRecommendations, generatePageLayout, pageComposition, designerPresets:curator.designerPresets});
})();
