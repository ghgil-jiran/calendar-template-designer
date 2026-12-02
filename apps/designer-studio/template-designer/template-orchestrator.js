(() => {
    'use strict';

    const curator = window.ThemeCurator;
    const layout = window.LayoutArchitect;
    const cover = window.CoverArtDirector;
    const copy = window.ThemeCopywriter;
    const style = window.VisualStylist;
    const engineVersions = Object.freeze({CoverArtDirector:'v1_rule', ThemeCopywriter:'v4.1', LayoutArchitect:'v1_rule', VisualStylist:'v1_rule', ThemeCurator:'v1_rule'});

    function generateDraft(context, id, referenceMonths, normalizeHabitRows) {
        const {title, description, preset} = context.theme;
        const {options} = context;
        const input = {...options, title, description, preset};
        const plan = curator.planPages(input, id);
        const {draftLayout} = layout.generatePageLayout(input, id, plan);
        const {theme, months} = copy.generateThemeCopy(title, description, referenceMonths, context.monthlyDirections);
        const design = cover.recommendCover(input);
        const coverDesign = preset === 'habits' ? design : cover.composeCover(input,design);
        return {
            set_id:id, title, description, subtitle:description, target_type:`탁상달력 · ${context.canvas.totalPages}면`,
            design_preset:Object.hasOwn(layout.designerPresets, preset) ? preset : undefined,
            global_style_lock:style.defaultPaperStyle(),
            cover:{title, cover_subtitle:(options.coverSubtitle || '').trim(), concept_text:description,
                cover_design:coverDesign, photo_slots:coverDesign.photos, prompt_subject:theme + ' · 표지 대표 이미지'},
            back_cover:{title},
            months:months.map((month, index) => ({...month, accent:style.monthAccent(index), photo_slots:plan.imageCounts[index]})),
            draft_layout:draftLayout,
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

    function pageSlots(draft, page, composition) {
        if (composition.arrangement === 'family-timeline') return layout.familyTimelineSlots(page);
        const month = draft.months?.find(entry => entry.month === page.month);
        const coverPage = page.role === 'cover';
        if (coverPage && draft.cover?.cover_design?.wireframe) {
            return draft.cover.cover_design.wireframe.slots.map(slot => ({
                ...slot, slotId:`p1.${slot.role}${slot.frameIndex ? '.' + slot.frameIndex : '.' + slot.zIndex}`, type:['title','caption'].includes(slot.role) ? 'text' : slot.role === 'photo' ? 'image' : 'graphic',
                ...(slot.role === 'title' ? {defaultText:draft.cover.title, subtitle:draft.cover.cover_subtitle} : {}),
                ...(slot.role === 'art' ? {frameCount:draft.cover.photo_slots} : {})
            }));
        }
        const areas = coverPage && draft.cover?.cover_design && composition.arrangement !== 'habit-cover'
            ? cover.resolveCoverComposition(draft.cover.cover_design).areas : composition.main;
        const roles = coverPage
            ? [...new Set([...areas, 'title', ...(draft.cover?.cover_subtitle ? ['subtitle'] : [])])]
            : areas;
        const insideCopy = page.role === 'inside-front' ? draft.special_copy?.coverBack
            : page.role === 'inside-back' ? draft.special_copy?.backFront : undefined;
        const photoCount = coverPage ? draft.cover?.photo_slots ?? 0 : composition.imageCount ?? page.image_count ?? 0;
        const backText = month?.back_text ?? month?.theme_text;
        const defaultText = {
            'inside-message':insideCopy,
            title:coverPage ? draft.cover?.title : draft.back_cover?.title,
            subtitle:draft.cover?.cover_subtitle,
            'theme-text':month?.theme_text, caption:backText,
            'habit-prompt':month?.front_text, 'text-box':backText
        };
        return [...(insideCopy ? [{role:'inside-message',zone:'main'}] : []), ...roles.map(role=>({role, zone:'main'})), ...(composition.side ?? []).map(role=>({role, zone:'side'}))]
            .flatMap(({role, zone})=>{
                if (role === 'images' || role === 'photos') {
                    return Array.from({length:photoCount}, (_,index)=>({
                        slotId:`p${page.number}.${role}.${index+1}`, role, zone, type:'image',
                        ...(composition.imageFrames?.[index] ?? {}),
                        displayLabel:page.role === 'month-back' ? '사진 또는 일러스트 이미지' : '사진 이미지', uploadGuideText:month?.copy_details?.uploadGuideText || copy.uploadGuideText('photo'),
                        assetSpec:{assetType:'photo', ...(page.role === 'month-back' ? {acceptedAssetTypes:['photo','illustration']} : {}),intent:month?.prompt_subject ?? draft.cover?.prompt_subject ?? draft.title}
                    }));
                }
                return [{slotId:`p${page.number}.${role}`, role, zone, type:role === 'inside-message' ? 'text' : slotTypes[role],
                    ...(defaultText[role] ? {defaultText:defaultText[role]} : {}),
                    ...(page.role === 'month-back' && role === 'events' ? {binding:{source:'template-editor.schedule',field:'events',month:page.month}} : {})}];
            });
    }

    function selectCoverCandidate(draft, candidate) {
        return {...draft, cover:{...draft.cover, cover_design:candidate, photo_slots:candidate.photos}};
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

    function withDesignSpec(draft) {
        if (!draft.draft_layout?.pages) return draft;
        const pages = draft.draft_layout.pages.map(page=>{
            const composition = layout.reviewComposition(page, draft);
            const yearLibrary = window.DesignerYearAssets;
            const yearImage = yearLibrary.describe(yearLibrary.forPage(draft,page,composition));
            const slots = pageSlots(draft,page,composition);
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
            return {
                pageIndex:page.number, pageRole:page.role, ...(page.month ? {month:page.month} : {}),
                arrangement:composition.arrangement, composition,
                ...(page.role === 'cover' && draft.cover?.cover_design?.wireframe
                    ? {coverArchetype:draft.cover.cover_design.archetype, coverStyleTokens:draft.cover.cover_design.coverStyleTokens,
                        conceptNote:draft.cover.cover_design.conceptNote,
                        ...(draft.cover.cover_design.wireframe.sampleId ? {
                            sourceSampleId:draft.cover.cover_design.wireframe.sampleId,
                            sourceStyleId:draft.cover.cover_design.coverStyleTokens.styleSampleId
                        } : {})} : {}),
                ...(['number-month','number-memo','monthly-planner'].includes(composition.arrangement)
                    ? {calendarSpec:layout.monthGrid(2027, page.month)} : {}),
                slots, style:style.describePageStyle(draft, page)
            };
        });
        const brief = curator.createBrief({
            title:draft.title, description:draft.description ?? '', preset:draft.design_preset, language:draft.copy_language
        });
        return {...draft, design_spec:{
            schemaVersion:'designer-slots.v1',
            theme:{title:draft.title, preset:draft.design_preset ?? null},
            canvas:{...brief.canvas, totalPages:pages.length},
            ...style.describeBookStyle(draft),
            roleOutputs:{
                themeBrief:{
                    ...curator.describeParticipation(draft),
                    theme:brief.theme, language:brief.language, monthlyDirections:brief.monthlyDirections,
                    pagePlan:draft.draft_layout.pages.map(({composition, ...page}) => page)
                },
                copySet:copy.describeDraftCopy(draft),
                layoutGridSet:pages.map(({pageIndex, composition}) => ({pageIndex, composition})),
                styleTokenSet:pages.map(({pageIndex, style}) => ({pageIndex, ...style})),
                coverCandidateSet:draft.cover?.cover_design ? [draft.cover.cover_design] : []
            },
            engineVersions, pages
        }};
    }

    window.ACDLDesignerOrchestrator = Object.freeze({createContext:curator.createBrief, generateDraft, selectCoverCandidate, recommendCoverYear, withDesignSpec});
})();
