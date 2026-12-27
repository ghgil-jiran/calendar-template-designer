(() => {
    'use strict';

    const curator = window.ThemeCurator;
    const layout = window.LayoutArchitect;
    const cover = window.CoverArtDirector;
    const copy = window.ThemeCopywriter;
    const style = window.VisualStylist;
    const engineVersions = Object.freeze({CoverArtDirector:cover.version, ThemeCopywriter:'4.1', LayoutArchitect:layout.version, VisualStylist:style.version, ThemeCurator:'2.6'});
    const prepareDraft = draft => draft.draft_layout?.pages ? {...style.withInteriorStyle(draft),image_plan:layout.planImages(draft)} : draft;

    function editCoverTextOnly(source,initial,current) {
        if(!source?.draft_layout?.pages || !source.cover?.cover_design || !initial)return null;
        const changed=[...new Set([...Object.keys(initial),...Object.keys(current)])].filter(key=>initial[key]!==current[key]);
        if(!changed.length || changed.some(key=>!['title','coverSubtitle'].includes(key)))return null;
        const title=changed.includes('title')?current.title:source.title;
        const cover={...source.cover,
            ...(changed.includes('title')?{title}:{}),
            ...(changed.includes('coverSubtitle')?{cover_subtitle:current.coverSubtitle}:{})};
        return {...source,title,cover};
    }

    function recommendCoverMedia(draft,reviewed,input,step) {
        const selected=draft.cover.cover_design;
        const assets=window.DesignerPreviewAssets;
        const bindings=draft.image_plan?.find(page=>page.pageNumber===1)?.slots
            .map(({assetId,assetUsage})=>({assetId,assetUsage}))??[];
        const bundle=window.ThemeCreatorAssetBundles2027?.[draft.theme_brief?.sourceAssetBundle ?? input.themeKey];
        const bundleCovers=(bundle?.cover??[]).map(path=>assets.sourceThemeAsset(bundle,path,'full_bleed')?.assetId).filter(Boolean);
        const query={...layout.imageQuery(reviewed,reviewed.cover),
            ...(selected.type==='illustration'?{requiredMedia:'illustration'}:{})};
        const ranked=[...bundleCovers,...assets.alternativeCoverAssets(query,'full_bleed')];
        const available=[...new Set(ranked)].filter(id=>id!==bindings[0]?.assetId);
        return Array.from({length:Math.min(3,available.length)},(_,index)=>({
            ...selected,coverAssetBindings:[{assetId:available[(step+index)%available.length],assetUsage:'full_bleed'},...bindings.slice(1)],
            useRecommendedCoverAsset:true,
            wireframe:{...selected.wireframe,label:'전면 이미지 변경 '+(index+1)}
        }));
    }

    function presetRebuildInput(source) {
        return {
            title:source.title,description:source.description ?? '',
            themeProfile:source.theme_classification?.key ?? '',
            language:source.copy_language ?? 'auto',
            ...(source.cover_preferences?.yearFormat ? {coverYearFormat:source.cover_preferences.yearFormat} : {})
        };
    }

    function generateDraft(context, id, referenceMonths, normalizeHabitRows) {
        const {title, description, preset} = context.theme;
        const {options} = context;
        const decision = context.classification;
        const intent = context.intent;
        const requests = decision?.requests;
        const input = {...options, coverYearFormat:context.coverYearFormat, title, description, preset, direction:[intent?.direction,intent?.styleDirection].filter(Boolean).join(' · ')};
        if (decision?.status==='classified' && !preset) {
            for (const key of ['front','back','insideFront','insideBack']) {
                if (input[key]==='auto') input[key] = decision.requests.layout[key];
            }
        }
        const {draftLayout,imageCounts} = layout.generatePageLayout(input, id);
        const {theme, months} = copy.generateThemeCopy(title, description, referenceMonths, context.monthlyDirections);
        const coverInput = {...input,coverGuidance:requests?.cover, themeKey:decision?.key, suggestedCoverType:preset ? undefined : requests?.cover?.coverType};
        const design = cover.recommendCover(options.coverPresetType === 'typo_design_element'
            ? {...coverInput,coverType:'type',coverCount:0} : coverInput);
        const coverDesign = preset === 'habits' && options.coverPresetType !== 'typo_design_element' ? {...design,yearFormat:context.coverYearFormat} : cover.composeCover(coverInput,design);
        return {
            set_id:id, title, description, subtitle:description, target_type:`탁상달력 · ${context.canvas.totalPages}면`,
            ...(decision ? {theme_classification:decision} : {}),
            ...(decision?.key ? {preset_category:decision.label} : {}),
            theme_brief:{coverYearFormat:coverDesign.yearFormat,requiredSubjects:decision?.requiredSubjects,direction:intent?.direction ?? description,
                ...(intent ? {intent, monthlyDirections:context.monthlyDirections} : {})},
            design_preset:Object.hasOwn(layout.designerPresets, preset) ? preset : undefined,
            copy_language:options.language ?? 'auto', copy_preference:options.userPreference ?? '',
            cover_preferences:{type:options.coverType ?? '',count:options.coverCount ?? '',yearFormat:options.coverYearFormat ?? ''},
            cover_preset_type:options.coverPresetType ?? 'standard_textbox', back_copy_purpose:options.backPagePurpose ?? 'free_memo',
            global_style_lock:style.defaultPaperStyle(preset ? undefined : requests?.style?.palette),
            cover:{title, cover_subtitle:(options.coverSubtitle || '').trim(), concept_text:description,
                cover_design:coverDesign, photo_slots:coverDesign.photos, prompt_subject:[intent?.requirements.place ? intent.direction : theme,requests?.cover?.pageIntent].filter(Boolean).join(' · ') + ' · 표지 대표 이미지'},
            back_cover:{title},
            months:months.map((month, index) => ({...month, accent:style.monthAccent(index), photo_slots:imageCounts[index]})),
            draft_layout:draftLayout,
            interior_style:{version:2},
            scheduler_layouts:Object.fromEntries(Object.entries(window.SchedulerLayouts.fields)
                .map(([role,key])=>[key,options[key]==='auto' || window.SchedulerLayouts.get(options[key],role) ? options[key] : ''])),
            face_preferences:Object.fromEntries(['insideFront','insideBack','front','back'].map(key=>[key,options[key] ?? 'auto'])),
            ...(decision?.requests?.layout.back===draftLayout.month_back ? {month_back_design:{style:decision.requests.style.monthBackStyle}} : {}),
            ...(draftLayout.month_back === '5' ? {habit_rows:normalizeHabitRows(options.habitRows)} : {})
        };
    }

    const slotTypes = {
        title:'text', subtitle:'text', year:'text', 'year-art':'text', 'year-watermark':'text', month:'text',
        'theme-text':'text', caption:'text', 'habit-prompt':'text', 'month-watermark':'text',
        artwork:'illustration', illustration:'illustration', calendar:'monthly-calendar',
        'calendar-with-daily-memo':'monthly-calendar', 'monthly-calendars':'annual-calendar',
        'adjacent-months':'mini-calendar', 'mini-current':'mini-calendar', 'weekly-plan':'schedule', goals:'text', checklist:'tracker', 'date-strip':'date-strip', events:'schedule',
        memo:'memo', 'text-box':'text', 'habit-tracker':'tracker'
    };

    function pageCopyBoxes(draft, page, composition) {
        const month = draft.months?.[page.month - 1];
        const pageStyle = style.describePageStyle(draft,page);
        const add = (role, text, width, monthNumber, bounds, slotId) => {
            if (!text) return [];
            const placement = layout.copyBoxPlacement(role,width,bounds);
            return [{...placement,role,type:'text',slotId:slotId ?? `p${page.number}.${role}${monthNumber ? '.'+monthNumber : ''}`,
                ...(monthNumber ? {month:monthNumber} : {}),defaultText:text,
                textStyle:style.styleCopyBox(placement,text,{font:pageStyle.headingStyle?.font,ink:pageStyle.ink,typography:style.typographyFor(draft.cover?.cover_design)})}];
        };
        const arrangement = composition.arrangement;
        if (page.role === 'cover') return [];
        if (page.role === 'back-cover') return add('title',draft.back_cover?.title,80);
        if (page.role.startsWith('inside-')) {
            if (arrangement === 'photo-focus' || arrangement === 'number-annual') return [];
            const message = copy.insideFaceText(draft,page);
            if (arrangement === 'family-timeline') {
                const subtitle = layout.familyTimelineSlots(page).find(slot => slot.role === 'subtitle');
                const title = layout.familyTimelineSlots(page).find(slot => slot.role === 'title');
                const heading = draft.inside_copy?.[page.role === 'inside-front' ? 'frontTitle' : 'backTitle'];
                return [
                    ...add('subtitle',message ?? subtitle.defaultText,subtitle.wPct,undefined,
                        {xPct:subtitle.xPct,yPct:subtitle.yPct,wPct:subtitle.wPct,hPct:subtitle.hPct},subtitle.slotId),
                    ...add('family-title',heading,title.wPct,undefined,
                        {xPct:title.xPct,yPct:title.yPct,wPct:title.wPct,hPct:title.hPct},title.slotId)
                ];
            }
            return [...add('page-heading',message,74), ...(arrangement === 'scheduler' ?
                (draft.months ?? []).flatMap(entry => add('scheduler-card',(page.role === 'inside-back' ? entry.closing_text : undefined) ?? entry.scheduler_text ?? entry.theme_text,21,entry.month)) : [])];
        }
        if (!month || (arrangement === 'full' && composition.main[0] === 'images')) return [];
        const text = page.role === 'month-back' ? month.back_text ?? month.theme_text
            : (month.copy_details?.lineBreakHint || month.front_text) ?? month.theme_text;
        if (arrangement === 'number-month' || arrangement === 'number-memo' || arrangement === 'habit-tracker' || arrangement === 'habit-month') {
            return add('month-heading',text,76);
        }
        const elements = [...composition.main,...(composition.side ?? [])];
        const sideWidth = composition.tracks?.length === 2 && composition.tracks.every(Number.isFinite)
            ? 90 * composition.tracks[1] / (composition.tracks[0] + composition.tracks[1]) : 90;
        return [
            ...(page.theme_area === 'month-heading' ? add('month-heading',text,76) : []),
            ...(arrangement === 'rows' ? add('image-caption',text,90) : []),
            ...(elements.includes('memo') && !composition.planner ? add('memo-heading',text,sideWidth) : []),
            ...(elements.includes('text-box') ? add('text-box',text,composition.placement ? 76 : sideWidth) : []),
            ...(page.role === 'month-back' && draft.back_copy_purpose === 'quote_box' &&
                (arrangement === 'rows' || elements.includes('memo') || elements.includes('text-box'))
                ? add('proverb',month.copy_proverb,arrangement === 'rows' ? 90 : sideWidth) : [])
        ];
    }

    function arrangementHasSchedulerCopy(composition, copyBoxes) {
        return composition.arrangement === 'scheduler' && copyBoxes.some(box => box.role === 'scheduler-card');
    }

    function pageSlots(draft, page, composition) {
        if (composition.elements) return composition.elements.map(slot=>({...slot}));
        const copyBoxes = pageCopyBoxes(draft,page,composition);
        if (composition.arrangement === 'family-timeline') {
            return layout.familyTimelineSlots(page).map(slot => {
                const box = copyBoxes.find(item => item.slotId === slot.slotId);
                return box ? {...slot,...box,role:slot.role} : {...slot,
                    ...(slot.type==='text'?{textStyle:{sizeCqw:1.5,weight:400,align:'center',lineHeight:1.15,
                        ...(slot.role==='event-year'?{color:'#ffffff',backgroundColor:'#57534e',radiusCqw:1}:{})}}:{})};
            });
        }
        const month = draft.months?.find(entry => entry.month === page.month);
        const coverPage = page.role === 'cover';
        if (coverPage && draft.cover?.cover_design?.wireframe) {
            return draft.cover.cover_design.wireframe.slots.flatMap(slot => ['title','caption','bubble'].includes(slot.role)
                ? cover.coverCopyBoxes(draft.cover,draft.cover.cover_design,slot) : [{
                ...slot, slotId:`p1.${slot.role}.${slot.frameIndex ?? slot.zIndex}`, type:['title','caption','bubble'].includes(slot.role) ? 'text' : slot.role === 'photo' ? 'image' : 'graphic',
                ...(slot.role === 'art' ? {frameCount:draft.cover.photo_slots} : {})
            }]);
        }
        const areas = coverPage && draft.cover?.cover_design && composition.arrangement !== 'habit-cover'
            ? cover.resolveCoverComposition(draft.cover.cover_design).areas : composition.main;
        const roles = coverPage
            ? [...new Set([...areas, 'title', ...(draft.cover?.cover_subtitle ? ['subtitle'] : [])])]
            : areas;
        const photoCount = coverPage ? draft.cover?.photo_slots ?? 0 : composition.imageCount ?? page.image_count ?? 0;
        const defaultText = {
            title:coverPage ? draft.cover?.title : draft.back_cover?.title,
            subtitle:draft.cover?.cover_subtitle,
            'theme-text':month?.theme_text, caption:month?.back_text ?? month?.theme_text,
            'habit-prompt':month?.front_text, 'text-box':month?.back_text ?? month?.theme_text
        };
        const slots = [...roles.map(role=>({role, zone:'main'})), ...(composition.side ?? []).map(role=>({role, zone:'side'}))]
            .flatMap(({role, zone})=>{
                if (role === 'images' || role === 'photos') {
                    return Array.from({length:photoCount}, (_,index)=>({
                        slotId:`p${page.number}.${role}.${index+1}`, role, zone, type:'image',
                        ...(composition.imageFrames?.[index] ?? {}),
                        displayLabel:page.role === 'month-back' ? '사진 또는 일러스트 이미지' : '사진 이미지', uploadGuideText:copy.uploadGuideText('photo'),
                        assetSpec:{assetType:'photo', ...(page.role === 'month-back' ? {acceptedAssetTypes:['photo','illustration']} : {}),intent:month?.prompt_subject ?? draft.cover?.prompt_subject ?? draft.title}
                    }));
                }
                return [{slotId:`p${page.number}.${role}`, role, zone, type:slotTypes[role],
                    ...(defaultText[role] ? {defaultText:defaultText[role]} : {}),
                    ...(page.role === 'month-back' && role === 'events' ? {binding:{source:'template-editor.schedule',field:'events',month:page.month}} : {})}];
            });
        const writing=layout.monthBackWriting(page,composition);
        if(writing.panels)return [...writing.panels];
        const memo=slots.find(slot=>slot.role==='memo');
        if(memo&&composition.arrangement==='monthly-planner')memo.lines=4;
        if(memo&&writing.memo){
            const {lines,x,y,width,height}=writing.memo;
            Object.assign(memo,{lines,xPct:x,yPct:y,wPct:width,hPct:height});
        }
        if(page.role==='month-back'&&['number-memo','habit-tracker'].includes(composition.arrangement)){
            const tracker=composition.arrangement==='habit-tracker';
            const rows=draft.habit_rows?.length?draft.habit_rows:undefined;
            return [...copyBoxes,{slotId:`p${page.number}.writing-grid`,role:'month-writing-grid',type:'memo',
                memoLayout:tracker?'habit-tracker':'month-writing-grid',habitRows:rows,xPct:3,yPct:19,wPct:94,hPct:77}];
        }
        const scheduleSlots = layout.schedulerSlots(page,composition);
        if(composition.arrangement==='scheduler')for(let month=1;month<=12;month++){
            const short=new Intl.DateTimeFormat('en',{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2027,month-1,1))).toUpperCase();
            slots.push({slotId:`p${page.number}.scheduler-frame.${month}`,type:'shape',role:'scheduler-frame',shapeType:'rect',zIndex:-1,
                style:{fill:'transparent',stroke:'#d7dce5',strokeWidth:1}},
                {slotId:`p${page.number}.scheduler-heading.${month}`,type:'text',role:'scheduler-heading',month,
                    defaultText:`${month}월 ${short}`,textStyle:{sizeCqw:2,weight:700,align:'left'}});
        }
        const replaced = new Set(copyBoxes.map(box => box.role === 'image-caption' ? 'caption' :
            box.role === 'month-heading' ? 'habit-prompt' : box.role));
        return [...slots.filter(slot => !replaced.has(slot.role) && !(scheduleSlots.length && slot.role==='events') && !(arrangementHasSchedulerCopy(composition,copyBoxes) && slot.role === 'theme-text')),...scheduleSlots,...copyBoxes];
    }

    function selectCoverCandidate(draft, candidate) {
        return style.followCover({...draft, cover:{...draft.cover, cover_design:candidate, photo_slots:candidate.photos}},draft);
    }

    function recommendCoverYear(draft, brief, variation) {
        const design = draft.cover.cover_design;
        const yearStyle = window.ACDLDesignerYearStyle;
        if (design.yearArt) {
            const art = design.yearArt;
            const nextArt = art.form === 'font'
                ? {...art, font:art.font === 'serif' ? 'sans' : 'serif'}
                : {...art, ...style.recommendYearVector(brief, art.assetId)};
            const updated = {...design, yearArt:nextArt};
            if (design.wireframe) {
                const intent = (yearStyle.vectorYearLibrary.find(asset => asset.id === nextArt.assetId)?.label ?? '연도 타이포그래피') + ' · 2027';
                updated.wireframe = {...design.wireframe,slots:design.wireframe.slots.map(slot =>
                    slot.role === 'year' ? {...slot,assetSpec:{assetType:'year_graphic',intent,promptSeed:intent}} : slot)};
            }
            return selectCoverCandidate(draft, updated);
        }
        if (design.type !== 'type') return draft;
        let next = yearStyle.recommendYearStyle(variation);
        if (next.yearLayout === design.yearLayout && next.yearFill === design.yearFill) next = yearStyle.recommendYearStyle(variation + 1);
        return selectCoverCandidate(draft, {...design, ...next});
    }

    const editorTypes=Object.freeze({
        'date-strip':'month-date-strip','mini-calendar':'mini-calendar','monthly-calendar':'calendar-grid','annual-calendar':'year-calendar',
        image:'image-frame',illustration:'image',text:'text',shape:'shape',memo:'memo'
    });
    function describeEditorObject(slot,page,composition,measured={}){
        const {slotId,role}=slot;
        const type=slot.type==='monthly-calendar'&&composition.elements?'mini-calendar':Object.hasOwn(editorTypes,slot.type)?editorTypes[slot.type]:
            role==='mini-current'?'mini-calendar':role==='events'||slot.type==='schedule'?'monthly-schedule':null;
        const inset=composition.arrangement==='family-timeline'?(composition.reviewInset??0):0;
        const authored={x:slot.xPct+inset,y:slot.yPct,width:(slot.wPct??slot.widthPct)*(1-inset/50),height:slot.hPct};
        const bounds=composition.arrangement==='family-timeline'?authored:measured[slotId]??authored;
        const placed=[bounds.x,bounds.y,bounds.width,bounds.height].every(Number.isFinite)&&bounds.width>0&&bounds.height>0;
        const assetRefs=(slot.previewBindings??[]).filter(binding=>binding.assetId).map(binding=>{
            const {assetId,usage,assetUsage,ratio}=binding;
            const info=['cover-background','cover-upload','month-upload'].includes(usage)?{status:'catalog-preview',name:assetId}:window.DesignerPreviewAssets.importAssetStatus(assetId,assetUsage??usage);
            return {assetId,usage,...(assetUsage?{assetUsage}:{}),...(Number.isFinite(ratio)?{ratio}:{}),...info};
        });
        const input=composition.arrangement==='family-timeline' && !assetRefs.length &&
            ['photo','event-year','event-title'].includes(role);
        const valueSource=input?'editable-input':role==='year'?'template-year':
            ['monthly-schedule'].includes(type)||role==='schedule-entry'?'project-schedule':
            (['calendar-grid','mini-calendar','month-date-strip'].includes(type)||role==='month-label'&&type==='text')?'page-month':
            type==='year-calendar'?'template-period':assetRefs.length?'asset':'literal';
        // A photo slot can carry a photo or a sample illustration. Decoration is not a user photo.
        const photoPurpose=type==='image-frame'&&['photo','photos','images','image','art'].includes(role)
            ?'user-replaceable-photo': ['image','image-frame'].includes(type)?'template-artwork':null;
        return {slotId,role,type,valueSource,sourceType:slot.type??null,...(photoPurpose?{mediaPurpose:photoPurpose}:{}),bounds:placed?bounds:null,assetRefs,
            ...(Number.isInteger(slot.month)?{month:slot.month}:{}),
            ...(Number.isInteger(slot.monthOffset)?{monthOffset:slot.monthOffset}:{}),
            ...(Number.isInteger(slot.entry)?{entry:slot.entry}:{}),
            assetMode:assetRefs.length?'linked':(slot.previewBindings?.length?'unresolved':
                type==='image-frame'&&['family-timeline','scheduler-layout'].includes(composition.arrangement)?'empty-frame':null),
            ...(Number.isFinite(slot.zIndex)?{zIndex:slot.zIndex}:{}),
            ...(input && (slot.previewText??slot.defaultText)!=null?{exampleText:slot.previewText??slot.defaultText}:{}),
            ...(!input && (slot.defaultText!=null||slot.previewText!=null)?{text:slot.defaultText??slot.previewText}:{}),
            ...(slot.textStyle?{textStyle:slot.textStyle}:{}),
            ...(slot.gridStyle?{gridStyle:slot.gridStyle}:{}),
            ...(slot.yearStyle?{yearStyle:slot.yearStyle}:{}),
            ...(slot.shapeType?{shapeType:slot.shapeType}:{}),
            ...(Number.isFinite(slot.rotation)?{rotation:slot.rotation}:{}),
            ...(Number.isFinite(slot.opacity)?{opacity:slot.opacity}:{}),
            ...(slot.style?{style:slot.style}:{}),
            ...(slot.fit?{fit:slot.fit}:{}),
            ...(slot.type==='memo'?{memoLayout:slot.memoLayout,habitRows:slot.habitRows,title:slot.title,lines:slot.lines,themeMemo:slot.themeMemo}:{}),
            ...(!input&&slot.binding?{sourceBinding:slot.binding}:{}),
            ...(slot.previewAsset?{previewAsset:slot.previewAsset}:{}),
            ...(slot.yearArtwork?{yearArtwork:slot.yearArtwork}:{}),
            ...(type==='month-date-strip'?{settings:{monthSource:'page',showDate:true,showWeekday:false},sourceDisplay:{dateRows:composition.stripRows??1}}:{}),
            issues:[...(!type?['type']:[]),...(!placed?['bounds']:[]),...(slot.previewAsset?['artwork']:[])]};
    }

    function coverBackgroundSlots(tokens, asset) {
        const shape = (id, shapeType, xPct, yPct, wPct, hPct, fill, zIndex, opacity = 1) => ({
            slotId:`p1.background.${id}`, role:'background-decoration', type:'shape',
            shapeType, xPct, yPct, wPct, hPct, zIndex, opacity, style:{fill,strokeWidth:0}
        });
        if (asset) {
            const {columnWidths, rowHeights} = asset.composition ?? {};
            if (columnWidths && rowHeights) {
                return rowHeights.flatMap((height,row) => columnWidths.map((width,column) => {
                    const index = row * columnWidths.length + column;
                    const x = columnWidths.slice(0,column).reduce((sum,value)=>sum+value,0);
                    const y = rowHeights.slice(0,row).reduce((sum,value)=>sum+value,0);
                    return shape(index+1,'rect',x,y,width,height,asset.activePalette.colors[index],-1);
                }));
            }
            return [{slotId:'p1.background',role:'cover-background',type:'illustration',
                xPct:0,yPct:0,wPct:100,hPct:100,zIndex:-1,
                previewBindings:[{assetId:asset.id,usage:'cover-background'}]}];
        }
        const {backgroundType,backgroundDesign,paper,accent} = tokens;
        if (!backgroundType || ['none','solid'].includes(backgroundType)) return [];
        if (backgroundDesign && [paper,accent].every(color=>/^#[a-f0-9]{6}$/i.test(color))) {
            const clamp = (value,min,max,fallback) => Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;
            const boundary = clamp(backgroundDesign.boundary,28,76,53);
            const intensity = clamp(backgroundDesign.intensity,15,32,18)/100;
            const tint = '#'+[1,3,5].map(i=>Math.round(parseInt(paper.slice(i,i+2),16)*(1-intensity)
                +parseInt(accent.slice(i,i+2),16)*intensity).toString(16).padStart(2,'0')).join('');
            if (backgroundType==='blocks') return [
                shape('block-left','rect',0,0,boundary,100,tint,-3),
                shape('block-bottom','rect',boundary,70,100-boundary,30,accent,-2,.23)
            ];
            if (backgroundType==='ribbon') return [shape('ribbon','rect',0,boundary-11,100,22,tint,-1)];
            if (backgroundType==='arc') return [shape('arc','ellipse',82-boundary,52,2*boundary,106,tint,-1)];
        }
        return [shape(backgroundType,'background-'+backgroundType,0,0,100,100,'transparent',-1)];
    }

    function coverEditorSlots(draft, slots) {
        const design = draft.cover?.cover_design;
        if (!design?.wireframe) return slots;
        const tokens = design.coverStyleTokens ?? {};
        const background = window.CoverBackgroundCatalog?.get(tokens.backgroundAssetId);
        const fullPhoto=design.archetype==='full_bleed_overlay'&&design.type!=='illustration';
        const result = fullPhoto&&!background ? [] : coverBackgroundSlots(tokens, background);
        for (const slot of slots) {
            if (design.yearOnly && slot.role !== 'year') continue;
            if (slot.role === 'year') {
                const expression = style.coverExpressionFor(design);
                const inline = slot.yearGroup && (expression?.calendarPlacement === 'inline' ? slot.wPct >= 2.2*slot.hPct
                    : slot.wPct >= 2.8*slot.hPct && !(expression?.calendarPlacement === 'stacked' && slot.hPct >= 8));
                const span = slot.yearGroup ? (inline ? .57 : .76) : 1;
                result.push({...slot,type:'text',wPct:slot.wPct*(inline?span:1),hPct:slot.hPct*(inline?1:span),
                    yearStyle:{treatment:tokens.yearTreatment,ink:style.coverTextInk(design),accent:tokens.accent,
                        paper:tokens.paper,weight:expression?.yearWeight??tokens.yearWeight,align:expression?.yearAlign,natural:!tokens.yearTreatment}});
                if (slot.yearGroup) result.push({...slot,slotId:slot.slotId+'.calendar',role:'calendar-label',type:'text',
                    defaultText:'CALENDAR',xPct:slot.xPct+(inline?slot.wPct*span:0),yPct:slot.yPct+(inline?0:slot.hPct*span),
                    wPct:slot.wPct*(inline?1-span:1),hPct:slot.hPct*(inline?1:1-span),
                    textStyle:{sizeCqw:Math.min(3*(expression?.calendarScale??1),slot.wPct*(inline?.075:.19),slot.hPct*(inline?.42:.21)),
                        weight:expression?.calendarWeight??650,align:'center',color:style.coverTextInk(design)}});
                continue;
            }
            if(slot.role==='line'){
                result.push({...slot,type:'shape',role:'cover-rule',shapeType:'rect',hPct:Math.min(.22,slot.hPct),
                    style:{fill:style.coverTextInk(design),strokeWidth:0}});
                continue;
            }
            if(slot.role==='photo'){
                const binding=slot.previewBindings?.[0];
                result.push({...slot,type:'image',previewBindings:binding?[binding]:[]});
                continue;
            }
            if (['blank','index'].includes(slot.role) && slot.previewBindings?.[0]?.assetId) {
                const gap=slot.role==='index'?.8:.4;
                const usable=slot.wPct-gap;
                result.push({...slot,type:'image',xPct:slot.xPct+usable*2/3+gap,wPct:usable/3,
                    previewBindings:[slot.previewBindings[0]]});
                continue;
            }
            if (!['art','symbol'].includes(slot.role)) { result.push(slot);continue; }
            const bleed = slot.role==='art' && design.archetype==='full_bleed_overlay';
            const count = slot.role==='art' && !bleed ? Math.max(1,design.photos) : 1;
            const columns = slot.frameColumns || Math.ceil(Math.sqrt(count));
            const rows = Math.ceil(count/columns);
            for(let index=0;index<count;index++){
                const slotId=count===1?slot.slotId:slot.slotId+'.'+(index+1);
                const binding=slot.previewBindings?.find(entry=>entry.slotId===slotId);
                const direct=slot.role==='art' && draft.cover.illustration_image && !design.useRecommendedCoverAsset;
                result.push({...slot,slotId,type:bleed||!design.photos?'illustration':'image',
                    xPct:slot.xPct+slot.wPct*(index%columns)/columns,yPct:slot.yPct+slot.hPct*Math.floor(index/columns)/rows,
                    wPct:slot.wPct/columns,hPct:slot.hPct/rows,
                    previewBindings:direct?[{assetId:'p1.upload',usage:'cover-upload'}]:binding?[binding]:[],fit:bleed||direct?'cover':undefined});
            }
        }
        return result;
    }

    function withDesignSpec(draft,{keepImagePlan=false,measured={},presentations={},surfaceStyles={}}={}) {
        if (!draft.draft_layout?.pages) return draft;
        if (!keepImagePlan || !Array.isArray(draft.image_plan)) draft = prepareDraft(draft);
        else draft=style.withInteriorStyle(draft);
        const originalPages=keepImagePlan&&draft.design_spec?.editorObjectsVersion===1&&Array.isArray(draft.design_spec.pages)
            ? draft.design_spec.pages : [];
        const pages = draft.draft_layout.pages.map(page=>{
            const composition = layout.reviewComposition(page, draft);
            const baseStyle=style.describePageStyle(draft,page);
            const surface=surfaceStyles[page.number];
            const savedStyle=originalPages.find(face=>face.pageIndex===page.number)?.style;
            const savedCss=savedStyle?.interior?.designCase?.source==='cover-dot-pattern' ? undefined : savedStyle?.background?.css;
            const pageStyle={...baseStyle,accent:surface?.accent??baseStyle.accent,background:{...baseStyle.background,
                color:surface?.paper??baseStyle.background.color,css:baseStyle.background.css??surface?.backgroundCss??savedCss}};
            const yearLibrary = window.DesignerYearAssets;
            const yearImage = yearLibrary.describe(yearLibrary.forPage(draft,page,composition));
            const slots = pageSlots(draft,page,composition).map(slot => {
                const type = slot.assetSpec?.assetType ?? slot.type;
                if (!['photo','image','illustration'].includes(type)) return slot;
                return {...slot,uploadGuideText:draft.months?.[page.month-1]?.copy_details?.uploadGuideText || copy.uploadGuideText(type,{
                    title:draft.title, month:page.month, keyword:draft.months?.[page.month-1]?.copy_keyword, language:draft.copy_language
                })};
            });
            const media = draft.image_plan.find(entry=>entry.pageNumber===page.number)?.slots ?? [];
            for (const slot of slots) {
                const bindings = media.filter(binding=>(binding.parentSlotId ?? binding.slotId)===slot.slotId);
                if (bindings.length) slot.previewBindings = bindings.map(({slotId,assetId,usage,assetUsage,ratio,reason})=>({slotId,assetId,usage,assetUsage,ratio,reason}));
            }
            if(page.month && /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(draft.months?.[page.month-1]?.illustration_image??'')){
                const firstPhoto=slots.find(slot=>slot.role==='images'&&slot.slotId.endsWith('.1'));
                if(firstPhoto) firstPhoto.previewBindings=[{assetId:`p${page.number}.upload`,usage:'month-upload'}];
            }
            if (yearImage) {
                const yearSlot = slots.find(slot => ['year','year-art','year-watermark'].includes(slot.role));
                const yearSpec = {
                    displayYear:yearImage.year,
                    previewAsset:yearImage,
                    binding:{source:'template-editor.schedule',field:'year'}
                };
                if (yearSlot) Object.assign(yearSlot,yearSpec);
                else slots.push({slotId:`p${page.number}.year`,role:'year',zone:'heading',type:'text',...yearSpec});
            }
            const originalObjects=originalPages?.find(face=>face.pageIndex===page.number&&face.pageRole===page.role)?.editorObjects??[];
            const positions={...measured[page.number]};
            if(composition.arrangement==='number-month'){
                const grid=slots.find(slot=>slot.role==='calendar');
                if(grid)grid.gridStyle='number-led';
            }
            const monthLabelId=`p${page.number}.month-label`;
            const monthBackWriting=layout.monthBackWriting(page,composition);
            const authoredBackLabel=Boolean(monthBackWriting.headerCopy||monthBackWriting.panels||monthBackWriting.memo||
                (page.role==='month-back'&&['number-memo','habit-tracker'].includes(composition.arrangement)));
            if (page.month&&(positions[monthLabelId]||authoredBackLabel)) {
                slots.push({slotId:monthLabelId,type:'text',role:'month-label',binding:{source:'template-editor.schedule',field:'currentMonth'},
                    ...(authoredBackLabel?{xPct:3,yPct:3,wPct:26,hPct:11}:{}),
                    textStyle:{sizeCqw:composition.arrangement==='number-month'?22:4.2,weight:composition.arrangement==='number-month'?900:600,
                        color:pageStyle.accent,monthlyColorLinks:{color:page.role==='month-back'?'accent':'primary'},align:composition.arrangement==='number-month'?'center':'left'},
                    defaultText:composition.arrangement==='habit-tracker'?page.month+'월 기록표':
                        composition.arrangement==='number-memo'?new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2027,page.month-1,1))).toUpperCase():
                        composition.arrangement==='number-month'
                        ? new Intl.DateTimeFormat('en',{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2027,page.month-1,1))).toUpperCase()
                        : `${String(page.month).padStart(2,'0')} ${new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2027,page.month-1,1))).toUpperCase()}`});
            }
            if(page.role==='back-cover'){
                const surface=style.describePageStyle(draft,page);
                const endYear=slots.find(slot=>slot.role==='year');
                if(endYear) endYear.textStyle={sizeCqw:5,align:'center',color:surface.accent??surface.ink};
                const endTitle=slots.find(slot=>slot.role==='title');
                if(endTitle?.textStyle && positions[endTitle.slotId]){
                    endTitle.textStyle={...endTitle.textStyle,align:composition.reviewInset===2?'left':composition.reviewInset===4?'right':'center'};
                }
            }
            const editorSlots=page.role==='cover'?coverEditorSlots(draft,slots):slots.filter(slot=>composition.arrangement!=='number-month'||slot.role!=='month-watermark').flatMap(slot=>
                slot.role==='adjacent-months'?[-1,1].map(offset=>({...slot,
                    slotId:slot.slotId+(offset<0?'.previous':'.next'), monthOffset:offset
                })):slot);
            if(page.role==='month-back'&&pageStyle.background?.pattern==='band'&&pageStyle.background.zone==='header'){
                const paper=pageStyle.background.color, accent=pageStyle.accent;
                if([paper,accent].every(color=>/^#[a-f0-9]{6}$/i.test(color))){
                    const fill='#'+[1,3,5].map(i=>Math.round((parseInt(paper.slice(i,i+2),16)*219+parseInt(accent.slice(i,i+2),16)*36)/255).toString(16).padStart(2,'0')).join('');
                    editorSlots.unshift({slotId:`p${page.number}.header-band`,role:'background-decoration',type:'shape',
                        xPct:0,yPct:0,wPct:100,hPct:20,zIndex:-1,shapeType:'rect',style:{fill,strokeWidth:0}});
                }
            }
            const interior=pageStyle.interior;
            if(interior){
                const {shapes,decoration,backgroundAsset}=interior;
                if(backgroundAsset)editorSlots.unshift({
                    slotId:`p${page.number}.background`,role:'cover-background',type:'illustration',
                    xPct:0,yPct:0,wPct:100,hPct:100,zIndex:-2,
                    previewBindings:[{assetId:backgroundAsset.id,usage:'cover-background'}]
                });
                shapes.forEach((shape,index)=>editorSlots.push({slotId:`p${page.number}.interior.${index}`,role:'background-decoration',
                    type:'shape',shapeType:'rect',zIndex:-1,xPct:shape.x,yPct:shape.y,wPct:shape.width,hPct:shape.height,
                    style:{fill:shape.fill,strokeWidth:0,...(page.month&&index===0?{monthlyColorLinks:{fill:'background'}}:{})}}));
                if(decoration&&window.DesignerPreviewAssets.importPreviewSource({assetId:decoration.assetId,ratio:1})){
                    editorSlots.push({slotId:`p${page.number}.interior-art`,role:'page-decoration',type:'illustration',
                        xPct:decoration.x,yPct:decoration.y,wPct:decoration.width,hPct:decoration.height,fit:'contain',
                        previewBindings:[{assetId:decoration.assetId,usage:'page-decoration',ratio:1}]});
                }
            }
            const unmappedPreviewObjects=Object.keys(positions).filter(id=>!editorSlots.some(slot=>slot.slotId===id));
            for(const object of Array.isArray(originalObjects)?originalObjects:[]){
                if(object.bounds&&typeof object.slotId==='string'&&
                  [object.bounds.x,object.bounds.y,object.bounds.width,object.bounds.height].every(Number.isFinite)&&
                  object.bounds.width>0&&object.bounds.height>0 && !positions[object.slotId])positions[object.slotId]=object.bounds;
            }
            return {
                pageIndex:page.number, pageRole:page.role, ...(page.month ? {month:page.month} : {}),
                arrangement:composition.arrangement, composition, layoutHandoff:layout.describeHandoff(page,draft,composition),
                ...(draft.theme_classification?.requests?.layout?.pageIntents?.[page.role]
                    ? {pageIntent:draft.theme_classification.requests.layout.pageIntents[page.role]} : {}),
                ...(page.role === 'cover' && draft.cover?.cover_design?.wireframe
                    ? {coverArchetype:draft.cover.cover_design.archetype, coverStyleTokens:draft.cover.cover_design.coverStyleTokens,
                        conceptNote:draft.cover.cover_design.conceptNote,
                        ...(style.coverExpressionFor(draft.cover.cover_design) ? {coverExpression:style.coverExpressionFor(draft.cover.cover_design)} : {}),
                        ...(draft.cover.cover_design.wireframe.sampleId ? {
                            sourceSampleId:draft.cover.cover_design.wireframe.sampleId,
                            sourceStyleId:draft.cover.cover_design.coverStyleTokens.styleSampleId
                        } : {})} : {}),
                ...(['number-month','number-memo','monthly-planner'].includes(composition.arrangement)
                    ? {calendarSpec:layout.monthGrid(2027, page.month)} : {}),
                ...(page.role === 'cover' ? {coverYearFormat:draft.cover?.cover_design?.yearFormat ?? curator.coverYearFormat(draft)} : {}),
                slots, unmappedPreviewObjects, style:pageStyle,
                ...(page.month&&page.role.startsWith("month-")?{monthlyColorTheme:{accent:pageStyle.accent,background:pageStyle.interior?.shapes?.[0]?.fill}}:{}),
                editorObjects:editorSlots.map(slot=>{
                    const saved=originalObjects.find(object=>object.slotId===slot.slotId);
                    return describeEditorObject({...slot,...(saved?.yearArtwork?{yearArtwork:saved.yearArtwork}:{}),
                        ...presentations[page.number]?.[slot.slotId]},page,composition,positions);
                }),
                ...(page.role==='cover' && draft.cover?.cover_design?.coverStyleTokens?.backgroundAssetId
                    ? {coverBackgroundAssetId:draft.cover.cover_design.coverStyleTokens.backgroundAssetId} : {})

            };
        });
        const brief = curator.createBrief({
            title:draft.title, description:draft.description ?? '', preset:draft.design_preset, language:draft.copy_language
        });
        return {...draft, design_spec:{
            schemaVersion:'designer-slots.v1',
            editorObjectsVersion:1,
            editorCoordinateSpace:{unit:'percent',origin:'top-left',reference:'full-page'},
            theme:{title:draft.title, preset:draft.design_preset ?? null},
            canvas:{...brief.canvas, totalPages:pages.length},
            ...style.describeBookStyle(draft),
            roleOutputs:{
                themeBrief:{
                    ...curator.describeParticipation(draft),
                    theme:brief.theme, language:brief.language, monthlyDirections:draft.theme_brief?.monthlyDirections ?? brief.monthlyDirections,
                    guidance:draft.theme_brief, classification:draft.theme_classification, approval:draft.curator_review ?? {status:'pending'},
                    pagePlan:draft.draft_layout.pages.map(({composition, ...page}) => page)
                },
                copySet:{...copy.describeDraftCopy(draft),
                    slotGuides:pages.flatMap(page=>page.slots.filter(slot=>slot.uploadGuideText).map(slot=>({
                        pageIndex:page.pageIndex,slotId:slot.slotId,uploadGuideText:slot.uploadGuideText
                    })))},
                layoutGridSet:pages.map(({pageIndex, composition, layoutHandoff}) => ({pageIndex, composition, layoutHandoff})),
                imageBindings:draft.image_plan.map(({pageNumber,slots})=>({pageNumber,slots})),
                styleTokenSet:pages.map(({pageIndex, style:pageStyle, layoutHandoff, slots}) => ({
                    pageIndex,...pageStyle,layoutAsset:layoutHandoff.asset,
                    ...(style.typographyFor(draft.cover?.cover_design) ? {typographyPreset:draft.cover.cover_design.typographyPreset,
                        ...(['month-front','month-back'].includes(layoutHandoff.pageRole) ? {monthFormat:style.typographyFor(draft.cover.cover_design).monthFormat} : {})} : {}),
                    fitIssues:slots.filter(slot=>slot.textStyle?.fit==='needs-space')
                        .map(slot=>({slotId:slot.slotId,role:slot.role,minimumSizeCqw:slot.textStyle.minimumSizeCqw,widthPct:slot.widthPct,heightPct:slot.hPct}))
                })),
                coverCandidateSet:draft.cover?.cover_design ? [draft.cover.cover_design] : []
            },
            engineVersions, pages
        }};
    }

    window.ACDLDesignerOrchestrator = Object.freeze({pageCopyBoxes, editCoverTextOnly, recommendCoverMedia, presetRebuildInput, createContext:curator.createBrief, generateDraft, selectCoverCandidate, recommendCoverYear, prepareDraft, withDesignSpec});
})();

