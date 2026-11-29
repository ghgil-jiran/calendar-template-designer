(() => {
    'use strict';

    function defaultPaperStyle() {
        return {paper_bg:'#F5F1E8', ink_primary:'#23211E'};
    }

    function monthAccent(index) {
        return ['#45645A','#7D4F62','#355E80','#805C30'][Math.floor(index / 3)];
    }

    const numberPalette = Object.freeze(['#34526b','#803d53','#376548','#664882','#89501e','#216366','#8a422d','#425685','#675628','#834639','#4b5267','#60413c']);

    function monthPrimary(draft, index) {
        if (draft.design_preset === 'numbers') return numberPalette[index];
        const accent = draft.months?.find(month => month.month === index + 1)?.accent;
        return /^#[\da-f]{6}$/i.test(accent) ? accent : monthAccent(index);
    }

    function describeBookStyle(draft) {
        return {
            sharedStyleTokens: {
                baseBackgroundHex:draft.global_style_lock?.paper_bg ?? defaultPaperStyle().paper_bg,
                inkColor:draft.global_style_lock?.ink_primary ?? defaultPaperStyle().ink_primary
            },
            monthlyStyleTokens: Array.from({length:12}, (_, index) => ({
                month:index + 1, primary:monthPrimary(draft, index)
            }))
        };
    }

    const backgrounds = {
        frame_margin_split:['split','grid','band'], full_bleed_overlay:['none'],
        year_only_focus:['paper','band'], symbol_year_merge:['solid','split'],
        typo_poster:['ruled','paper'], pattern_scatter_center:['solid','paper'],
        art_canvas_footnote:['paper','solid'], editorial_ticket_split:['grid','band'],
        index_grid_12:['solid','paper'], diy_blank_prompt:['grid','solid']
    };

    function coverStyle(archetype, design, direction, variation) {
        const sample = window.DesignerSampleCatalog.findLayout('cover',archetype);
        if (sample) {
            const index = variation % sample.style.variation.paper.length;
            return {backgroundType:'solid',styleSampleId:sample.style.id,yearTreatment:sample.style.observed.yearTreatment,paper:sample.style.variation.paper[index],
                ink:sample.style.variation.ink[index],accent:sample.style.observed.accent ?? '#79746D',
                frameEffects:{radius:sample.style.observed.radius ?? 0,borderStyle:'none'},photoTone:sample.style.observed.photoTone};
        }
        const pool = backgrounds[archetype];
        const paper = /따뜻|아이보리/.test(direction) ? '#F8F1E4' : design.paper;
        const linear = channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        const luminance = hex => [.2126,.7152,.0722].reduce((sum, weight, i) =>
            sum + weight * linear(Number.parseInt(hex.slice(i*2+1,i*2+3),16) / 255), 0);
        const contrast = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        const paperLight = luminance(paper);
        const ink = contrast(luminance(design.ink),paperLight) >= 4.5 ? design.ink
            : contrast(0,paperLight) >= 4.5 ? '#000000' : '#FFFFFF';
        const backgroundType = /단색|배경 없이/.test(direction) && pool.includes('solid') ? 'solid' : pool[variation % pool.length];
        return {backgroundType,paper,ink,accent:design.accent,
            frameEffects:{radius:archetype === 'full_bleed_overlay' ? 0 : 8, borderStyle:'dashed'},
            ...(backgroundType === 'paper' ? {assetSpec:{assetType:'texture', intent:'색을 방해하지 않는 매트 종이의 미세한 결'}} : {})};
    }

    const monthBackStyles = [
        {id:'editorial',label:'계절 화보 · 월별 포인트',pattern:'solid',zone:'page',rhythm:'monthly',type:'serif',samples:[3,9,20]},
        {id:'album',label:'사진 앨범 · 고정 종이 질감',pattern:'paper',zone:'page',rhythm:'fixed',type:'serif',samples:[8,10,16]},
        {id:'blocks',label:'컬러 블록 · 월별 정보 영역',pattern:'block',zone:'information',rhythm:'monthly',type:'sans',samples:[2,6,15]},
        {id:'planner',label:'기록 중심 · 계절별 색면',pattern:'band',zone:'header',rhythm:'seasonal',type:'sans',samples:[5,12,13,18]},
        {id:'motifs',label:'테마 일러스트 · 계절 모티프와 특별 월',pattern:'motif',zone:'margin',rhythm:'seasonal-with-special-months',type:'sans',samples:[1,4,7,11,14,17]}
    ];
    function monthBackStyle(draft,page) {
        const style = monthBackStyles.find(item => item.id === draft.month_back_design?.style);
        if (!style || page.role !== 'month-back' || ['4','5'].includes(page.layout)) return null;
        const season = Math.floor((page.month % 12) / 3);
        const seasonal = [['#F0F4FA','#37567B'],['#F6EEF1','#88495F'],['#ECF5F2','#276956'],['#F9F0E4','#875328']];
        const [seasonPaper,seasonInk] = seasonal[season];
        const monthColor = draft.months?.find(month => month.month === page.month)?.accent;
        const accent = style.rhythm === 'monthly' ? (/^#[\da-f]{6}$/i.test(monthColor) ? monthColor : monthAccent(page.month-1)) : style.rhythm === 'fixed' ? '#68503B' : seasonInk;
        const special = style.id === 'motifs' && (page.month === 2 || page.month === 12);
        return {id:style.id,referenceSamples:style.samples, ink:'#23211E', accent,
            headingStyle:{font:style.type, emphasis:style.id === 'blocks' ? 'large' : 'standard'},
            background:{pattern:style.pattern, zone:style.zone, rhythm:style.rhythm,
                color:style.id === 'album' ? '#F7F3E9' : special ? '#FFF0E5' : style.id === 'editorial' || style.id === 'blocks' ? '#FFFCF8' : seasonPaper,
                edge:style.pattern === 'block' || style.pattern === 'band' ? 'straight' : 'none',
                texture:style.pattern === 'paper' ? 'paper-grain' : null,
                motif:style.pattern === 'motif' ? special ? 'celebration' : ['snow','petals','leaves','dots'][season] : null}};
    }

    const reviewFaceStyles = [
        {background:{pattern:'solid',color:'#F8F1E3'},ink:'#372C23',accent:'#92532C'},
        {background:{pattern:'solid',color:'#EAF1FA'},ink:'#20334F',accent:'#325F91'},
        {background:{pattern:'solid',color:'#EDF4EC'},ink:'#243B2B',accent:'#416D50'}
    ];
    function reviewFaceStyle(draft,page) {
        return monthBackStyle(draft,page) ?? (page.role !== 'cover' ? reviewFaceStyles[draft.face_designs?.[page.role]?.style] : null);
    }

    function describePageStyle(draft, page) {
        const backStyle = reviewFaceStyle(draft,page);
        if (backStyle) return backStyle;
        const cover = page.role === 'cover' ? draft.cover?.cover_design : null;
        const month = page.month ? draft.months?.find(entry => entry.month === page.month) : null;
        const shared = draft.global_style_lock ?? {};
        return {
            background: {pattern: cover?.background ?? 'solid', color: cover?.paper ?? shared.paper_bg ?? '#F5F1E8'},
            ink: cover?.ink ?? shared.ink_primary ?? '#23211E',
            ...(cover?.accent || month?.accent ? {accent: cover?.accent ?? month.accent} : {}),
            ...(cover?.titleStyle ? {titleStyle: cover.titleStyle} : {}),
            ...(cover?.yearArt?.assetId ? {yearVectorAssetId:cover.yearArt.assetId} : {}),
            ...(cover?.yearLayout ? {yearStyle: {layout: cover.yearLayout, fill: cover.yearFill}} : {})
        };
    }

    window.VisualStylist = Object.freeze({reviewFaceStyles, reviewFaceStyle, monthBackStyles, monthBackStyle, defaultPaperStyle, monthAccent, monthPrimary, coverStyle, describeBookStyle, describePageStyle,
        recommendYearVector:window.ACDLDesignerYearStyle.recommendVectorYearStyle});
})();
