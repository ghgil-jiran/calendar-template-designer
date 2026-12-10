(() => {
    'use strict';

    const {recommendYearStyle} = window.ACDLDesignerYearStyle;

    const coverTypes = {"full":"전면 사진형","split":"사진·제목 분할형","center":"여백 있는 중앙 사진형","multi":"여러 사진 배열형","graphic":"사진 + 그래픽형","illustration":"일러스트·도형 중심형","type":"타이포그래피·라벨형","numeric":"숫자형 · 연도 그래픽"};
    const version = '1.5';
    const coverTypesAssets = Object.freeze({
        full:{counts:[1],required:['photo'],defaults:['title','year'],layouts:['full_bleed_overlay'],background:false},
        split:{counts:[1],required:['photo','title'],defaults:['year'],layouts:['frame_margin_split','pet_photo_lower']},
        center:{counts:[1],required:['photo'],defaults:['title','year'],layouts:['art_canvas_footnote']},
        multi:{counts:[2,3,4,8],required:['photo'],defaults:['title','year'],layouts:['photo_album_grid']},
        graphic:{counts:[1],required:['photo','symbol'],defaults:['title','year'],layouts:['flower_framed_portrait','illustrated_left_photo_right']},
        illustration:{counts:[0],required:['illustration'],defaults:['title','year'],layouts:['symbol_year_merge','calendar_icon_grid']},
        type:{counts:[0],required:['title'],defaults:['year'],layouts:['typo_poster','editorial_ticket_split']},
        numeric:{counts:[0],required:['year'],defaults:[],layouts:['year_only_focus']}
    });
    const themeCoverTypes = {
        'child-growth':['split','center','multi'],'family-home':['full','multi','center'],
        'couple-anniversary':['center','full','type'],'pet-care':['split','full','multi','illustration'],
        'seasonal-travel':['full','multi','split'],'home-cafe':['center','graphic','illustration'],
        'modern-office':['type','numeric'],'lucky-characters':['illustration','type','numeric'],
        'school-class':['split','multi','graphic'],'color-grid':['numeric','illustration','type'],
        'plant-observation':['center','multi','illustration'],
        'youth-daily':['full','split','multi'],'korea-small-cities':['full','multi','split'],
        'city-illustration':['full','split','illustration'],'indoor-plants':['illustration','graphic','center']
    };

    function photoAlbumIntent(values) {
        const text = [values.title,values.description,values.direction].filter(Boolean).join(' ');
        return /포토\s*앨범|사진\s*(?:앨범|중심)|사진을 넣|photo\s*album/i.test(text) &&
            !/사진\s*(?:없이|없는|없음)|무사진|0\s*(?:장|컷)/.test(text);
    }

    function recommendNewCoverDesigns(values,selected,variation,history,count) {
        if (!values.forceNewConcept && (values.preset || values.coverPresetType==='typo_design_element' || selected.yearFocus==='only' ||
            /(?:연도|숫자)\s*(?:만|로만)/.test(values.direction ?? ''))) {
            return recommendCoverAlternatives(values,selected,variation,history);
        }
        const brief = [values.title,values.description,values.direction].filter(Boolean).join(' ');
        const withoutPhotos = /사진\s*(?:없이|없는|없음)|무사진|0\s*(?:장|컷)/.test(brief);
        const requestedCount = values.coverCount === '' || values.coverCount == null ? (withoutPhotos ? 0 : null) : Number(values.coverCount);
        const intentTypes = requestedCount!==0 && photoAlbumIntent(values) ? ['full','split','multi','center','graphic']
            : [...(themeCoverTypes[values.themeKey] ?? [selected.type]),...Object.keys(coverTypesAssets)];
        const types = (values.coverType ? [values.coverType] : [...new Set(intentTypes)])
            .filter(type=>coverTypesAssets[type]?.counts.some(photos=>requestedCount===null||photos===requestedCount));
        const selectedType = types.includes(selected.type) && types.length>1
            ? [...types.filter(type=>type!==selected.type),...(values.forceNewConcept ? [] : [selected.type])] : types;
        if (!selectedType.length) return [];
        return Array.from({length:count},(_,index)=>{
            const type = selectedType[(Math.floor(variation/count)*count+index)%selectedType.length];
            const asset = coverTypesAssets[type];
            const step = variation + index;
            const photos = requestedCount ?? (type==='multi' ? [3,4,2,8][Math.floor(step/selectedType.length)%4] : asset.counts[0]);
            const archetype = asset.layouts[Math.floor(step/selectedType.length)%asset.layouts.length];
            const input = {...values,coverType:type,coverCount:photos,coverArchetype:archetype};
            const candidate = composeCover(input,recommendCover(input,step,history),step);
            return type==='full' ? placeFullCoverCopy(candidate,step) : candidate;
        });
    }

    const coverLayouts = {
        full:['전면 사진', 'full'], splitTop:['상하 분할', 'split'], splitSide:['좌우 분할','split'],
        center:['중앙 사진','center'], row:['가로 나열','multi'], grid:['2×2 격자','multi'],
        feature:['대표 사진 + 보조 사진','multi'], surround:['중앙 제목 격자','multi'],
        decorated:['중앙 사진 + 주변 그래픽','graphic'], graphicSide:['사진·그래픽 분할','graphic'],
        illustration:['도형·일러스트 중심','illustration'], type:['중앙 타이포그래피·라벨','type'], numeric:['연도 벡터','numeric']
    };
    const coverBackgrounds = { plain:'단색', band:'색 띠·색면', geometry:'기하 도형', pattern:'반복 패턴', theme:'테마 장식', texture:'질감·빛' };
    const coverTitleStyles = { editorial:'제목 중심', year:'연도 강조', stacked:'제목·연도 두 줄' };
    function coverComposition(design) {
        const {layout, photos} = design;
        if (layout === 'numeric') return {layout, photoCount:0, areas:['year-art'], rows:[1]};
        const titleOnly = layout === 'type';
        const singleRow = ['full','splitSide','graphicSide','surround','type'].includes(layout);
        return {layout, photoCount:photos,
            areas:titleOnly ? ['title'] : ['title', layout === 'illustration' ? 'illustration' : 'photos'],
            rows:singleRow ? [1] : ['auto',1],
            ...(['splitSide','graphicSide','feature'].includes(layout) ? {columns:[2,1]} : {}),
            ...(layout === 'surround' ? {gridColumns:3, titleSlot:4} : layout === 'grid' ? {gridColumns:2} : layout === 'row' ? {gridColumns:photos} : {}),
            ...(layout === 'center' ? {photoWidth:2/3} : layout === 'decorated' ? {photoWidth:3/4} : {})};
    }

    function withComposition(design) {
        return {...design, composition:coverComposition(design)};
    }

    function resolveCoverComposition(design) {
        const expected = coverComposition(design);
        return JSON.stringify(design.composition) === JSON.stringify(expected) ? design.composition : expected;
    }

    function recommendCover(values, variation = 0, seen = []) {
        const brief = [values.title, values.description, values.direction].filter(Boolean).join(' ');
        const onlyYear = values.coverYearFormat !== 'year-calendar' && /(?:연도|숫자)\s*(?:만|로만|외에는\s*없이)/.test(brief);
        const largeYear = /(?:연도|숫자)(?:\s*(?:만|를|을|는|가|은|도|숫자))*\s*(?:아주\s*|더\s*)?(?:크게|큰|크다|크고|커야|대형)|(?:큰|대형)\s*(?:연도|숫자)/.test(brief);
        const yearFocus = (onlyYear || largeYear) && !['numeric','multi'].includes(values.coverType)
            ? onlyYear ? 'only' : 'large' : null;
        if (!yearFocus && (values.coverType === 'numeric' || (!values.coverType && values.suggestedCoverType === 'numeric' && !values.coverCount && !/사진|이미지/.test(brief)) || (!values.coverType && /숫자형|숫자로\s*표현|연도\s*(그래픽|조형)/.test(brief)))) {
            if (values.coverCount && Number(values.coverCount) !== 0) {
                throw new Error('숫자형 표지는 사진 장수를 자동 또는 0장으로 지정해 주세요.');
            }
            return withComposition({...recommendNumericCover(2027, [values.title, values.description].filter(Boolean).join(' '), values.direction, seen, values.numericOptions, values.previousYearAsset),yearFormat:window.ThemeCurator.coverYearFormat(values)});
        }
        const child = /어린이|성장|유아|놀이|키즈|발랄|경쾌/.test(brief);
        const family = /가족|세대|부모님|손주|추억/.test(brief);
        const quiet = /차분|기록|고급|클래식|전통|기념/.test(brief);
        const corporate = /기업|브랜드|기념판|타이포|로고/.test(brief);
        const graphic = /도형|일러스트|캐릭터|벡터|그래픽/.test(brief);
        const themeDecoration = /꽃|숲|계절|자연|성장|어린이/.test(brief);
        const noPhoto = /사진\s*(없이|없는|없음)|무사진|0\s*(장|컷)/.test(brief);
        const countMatch = brief.match(/(?:사진|이미지)\s*(?:은|는)?\s*([0-9]+)\s*(?:장|컷)/);
        const suggestsThreePhotos = /(?:사진\s*세\s*장|3\s*컷\s*사진)/.test(brief);
        const namedSample = !values.coverType && window.DesignerSampleCatalog.forPage('cover').find(sample =>
            brief.includes(sample.layout.label) || brief.includes(sample.style.label));
        const sampleSuggestsNoPhotos = !photoAlbumIntent(values) && !values.coverType && !countMatch && !suggestsThreePhotos
            && window.DesignerSampleCatalog.forPage('cover').some(sample =>
                sample.layout.photoCount === 0 && sample.layout.keywords?.test(brief));
        const onePhoto = /사진\s*(?:도|은|는|을)?\s*한\s*(?:장|컷)/.test(brief);
        const count = values.coverCount !== '' && values.coverCount != null ? Number(values.coverCount)
            : noPhoto ? 0 : countMatch ? Number(countMatch[1]) : suggestsThreePhotos ? 3 : onePhoto ? 1 : yearFocus && !values.coverType ? 0 : namedSample ? namedSample.layout.photoCount : sampleSuggestsNoPhotos ? 0 : null;
        const locked = values.coverType || '';
        const zeroType = ['illustration','type'].includes(locked);
        if (count !== null && ![0,1,2,3,4,8].includes(count)) throw new Error('표지 사진 수는 0~4장 또는 8장으로 지정해 주세요.');
        if (locked && count !== null && (zeroType ? count !== 0 : locked === 'multi' ? count < 2 : count !== 1)) {
            throw new Error('표지 구성과 사진 장수가 맞지 않습니다. 예를 들어 여러 사진 배열형은 2장 이상을 사용합니다.');
        }
        const type = locked || (count === null ? (photoAlbumIntent(values) ? 'full' : values.suggestedCoverType) : '') || (count === 0 ? corporate ? 'type' : 'illustration'
            : count > 1 ? 'multi' : count === 1 ? child || graphic ? 'graphic' : /풍경|여행|전면/.test(brief) ? 'full' : 'split'
            : corporate ? 'type' : graphic && !child ? 'illustration' : child ? 'graphic' : family ? 'multi'
            : /풍경|여행/.test(brief) ? 'full' : 'center');
        const photos = count ?? (['illustration','type'].includes(type) ? 0 : type === 'multi' ? 4 : 1);
        const pick = options => options[variation % options.length];
        const layout = type === 'split' ? pick(/좌우|오른쪽/.test(brief) ? ['splitSide'] : /상하|하단|상단/.test(brief) ? ['splitTop'] : ['splitSide','splitTop'])
            : type === 'graphic' ? pick(['decorated','graphicSide'])
            : type === 'multi' ? photos === 8 ? 'surround' : /대표|주인공|보조/.test(brief) ? 'feature'
                : /2\s*[×xX]\s*2/.test(brief) ? (photos === 4 ? 'grid' : 'feature')
                : pick(photos === 4 ? ['grid','feature','row'] : ['row','feature'])
            : type;
        const palettes = /따뜻|포근|아이보리/.test(brief) || family
            ? [['#F8F1E4','#29483C','#C7A47C'],['#F5E6DC','#623F38','#A95E4C'],['#F4EFDE','#454329','#829270']]
            : child ? [['#FFF3D5','#253A60','#EF955C'],['#E7F6F3','#244B66','#55AFA5'],['#FFF1F1','#603649','#E5859C']]
            : [['#F6F4EE','#263F48','#79A0A2'],['#E8F0F8','#25395D','#7795B5'],['#F3EEE7','#383233','#8B746C']];
        const additionalPalettes = [['#F2EDE4','#41372F','#A86953'],['#EDF1E8','#304738','#789066'],
            ['#F2EAF1','#4B3349','#9E7091'],['#E8EFF0','#284750','#528D98']];
        const [paper, ink, accent] = [...palettes, ...additionalPalettes][variation % 7];
        const background = type === 'full' ? 'plain' : pick(type === 'illustration'
            ? themeDecoration ? ['theme','geometry','pattern'] : ['geometry','pattern','band']
            : child ? ['band','pattern','geometry'] : graphic ? ['geometry','theme','band'] : quiet ? ['plain','texture','band'] : ['plain','band','texture']);
        const serif = /명조|세리프/.test(brief) || (!/고딕|산세리프/.test(brief) && (quiet || family) && variation % 3 !== 1);
        const direction = values.direction || '';
        const titleBrief = direction + ' ' + [values.title, values.description].join(' ');
        const explicitTitleStyle = text => /연도\s*(강조|크게)|숫자\s*강조/.test(text) ? 'year'
            : /두\s*줄|분리/.test(text) ? 'stacked' : /제목\s*(강조|중심|크게)/.test(text) ? 'editorial' : null;
        const titleStyle = explicitTitleStyle(direction) || explicitTitleStyle(titleBrief) ||
            pick(type === 'type' ? ['year','stacked','editorial'] : type === 'split' ? ['stacked','editorial','year'] : ['editorial','stacked','year']);
        const yearStyle = type === 'type' ? recommendYearStyle(variation) : {};
        return withComposition({type,layout,photos,background,paper,ink,accent,serif,titleStyle,
            ...yearStyle, yearFocus,
            reason: type === 'multi' ? '여러 장면을 한 면에 모아 주제의 흐름을 보여줍니다.'
                : type === 'full' ? '대표 장면을 표지 전체로 펼쳐 첫인상을 만듭니다.'
                : type === 'illustration' ? '사진 없이 도형과 장식으로 주제를 표현합니다.'
                : type === 'type' ? '제목과 연도를 중심에 두고 여백을 살립니다.'
                : type === 'graphic' ? '사진을 중심에 두고 색과 장식으로 테마를 드러냅니다.'
                : '사진과 제목이 각각 잘 읽히도록 공간을 배분합니다.'});
    }

    function composeCover(values, design, variation = 0, excluded = []) {
        const brief = [values.direction, values.title, values.description].filter(Boolean).join(' · ');
        const architect = window.LayoutArchitect;
        const yearChoices = design.yearFocus ? architect.recommendYearCoverArchetypes(design.photos,design.yearFocus === 'only') : [];
        const named = window.DesignerSampleCatalog.forPage('cover').filter(sample => sample.layout.photoCount === design.photos && (brief.includes(sample.layout.label) || brief.includes(sample.style.label)));
        const choices = yearChoices.length ? [...new Set([...named.map(sample => sample.layout.id), ...yearChoices])] : architect.recommendCoverArchetypes(brief,design.photos,design.type);
        const retainAlbumYear = photoAlbumIntent(values) && !/연도\s*(?:숨김|없이|생략)|연도\s*(?:는|를)?\s*빼/.test(brief);
        const hasAlbumYear = id => !retainAlbumYear || architect.coverLayoutFor(id,design.photos,variation)?.slots.some(slot=>slot.role==='year');
        const eligible = choices.filter(choice => !excluded.includes(choice) && hasAlbumYear(choice));
        const keepPhotoStrip = choices[0] === 'three_photo_strip' && /사진\s*(띠|스트립)|동일\s*크기|같은\s*크기/.test(brief);
        const typography = values.coverPresetType === 'typo_design_element';
        const requestedArchetype = hasAlbumYear(values.coverArchetype) ? values.coverArchetype : undefined;
        const archetype = requestedArchetype ?? (!typography && design.type==='full' && (values.coverType==='full' || photoAlbumIntent(values)) ? 'full_bleed_overlay' : typography ? 'typo_poster' : keepPhotoStrip ? choices[0] : eligible[0] ?? choices.find(hasAlbumYear) ?? choices[0]);
        const layout = architect.coverLayoutFor(archetype,design.photos,variation);
        if (typography) {
            layout.slots = layout.slots.filter(slot => ['title','year'].includes(slot.role)).map(slot =>
                slot.role === 'title' ? {...slot,xPct:[8,6,10][variation%3],yPct:20,wPct:86,hPct:78} : {...slot,yPct:6,hPct:12});
        }
        const style = window.VisualStylist.coverStyle(archetype,design,values.direction ?? '',variation);
        const yearOnly = !typography && (archetype === 'year_only_focus' && values.coverArchetype === archetype || design.yearFocus === 'only'
            || (!values.coverArchetype && yearChoices.length > 0 && design.yearFocus === 'large' && design.photos === 0 && excluded.length === 0));
        const yearFormat = window.ThemeCurator.coverYearFormat(values);
        const visibleSlots = architect.planCoverYear(yearOnly ? layout.slots.filter(slot => slot.role === 'year') : layout.slots,yearFormat);
        const plannedSlots = archetype==='full_bleed_overlay' && design.type==='full'
            ? visibleSlots.filter(slot=>!['panel','blank'].includes(slot.role)) : visibleSlots;
        const slots = plannedSlots.map(slot => {
            if (!slot.displayLabel && slot.role !== 'year') return slot;
            const assetType = slot.role === 'year' ? 'year_graphic' : (slot.role === 'photo' || slot.role === 'art' && design.photos) ? 'photo' : 'illustration';
            const intent = assetType === 'year_graphic'
                ? (window.ACDLDesignerYearStyle.vectorYearLibrary.find(asset => asset.id === design.yearArt?.assetId)?.label ?? '연도 타이포그래피') + ' · 2027'
                : window.ThemeCurator.describeCoverDirection(brief, assetType === 'photo');
            return {...slot, assetSpec:{assetType,intent,promptSeed:intent},
                ...(slot.role==='art' && archetype==='photo_album_grid' ? {frameColumns:design.photos===8 ? 4 : design.photos===4 ? 2 : design.photos} : {}),
                ...(slot.displayLabel ? {frameEffects:style.frameEffects, uploadGuideText:window.ThemeCopywriter.uploadGuideText(assetType)} : {})};
        });
        return {...design, ...(typography ? {photos:0,copyPreset:'typo_design_element'} : {}), archetype, coverStyleTokens:style,
            yearOnly,yearFormat,
            artDirection:{contractVersion:'cover-direction.v1',producerVersion:version,type:design.type,
                yearFormat,layoutId:archetype,photoAlbum:photoAlbumIntent(values),photoCount:typography ? 0 : design.photos,
                elements:slots.map(slot=>slot.role),...(layout.sampleId ? {sampleId:layout.sampleId} : {})},
            conceptNote:[`${layout.label} · ${style.backgroundType} 배경으로 ‘${values.title}’ 표현`,
                values.coverGuidance?.guidance].filter(Boolean).join(' · '), wireframe:{...layout,slots,label:yearOnly
                ? `대형 숫자 · ${yearTreatmentLabels[style.yearTreatment] ?? (style.yearTreatment === 'accent' ? '강조색' : '단색')}`
                : layout.label}};
    }

    const yearTreatmentLabels = {
        outline:'윤곽선', 'two-tone':'두 가지 색', overprint:'숫자 겹침', serif:'명조체',
        solid:'굵은 단색', light:'가는 숫자', shadow:'입체 그림자', stencil:'절개형'
    };
    const backgroundLabels = {
        wave:'물결 색면', ribbon:'가로 띠', blocks:'비대칭 색면', window:'창문 그림자',
        motifs:'테마 패턴', gradient:'그라데이션', arc:'곡선 색면'
    };

    function placeFullCoverCopy(design,step) {
        const variants = [
            ['중앙 하단',[34,64,32,11],[15,77,70,15]],
            ['좌우 하단',[63,78,28,12],[8,76,48,16]],
            ['왼쪽 여백',[7,49,36,13],[7,65,43,18]],
            ['오른쪽 여백',[58,49,35,13],[51,65,42,18]],
            ['중앙',[34,32,32,12],[15,47,70,15]]
        ];
        const [label,year,title] = variants[step % variants.length];
        const slots = design.wireframe.slots.map(slot=>{
            const bounds = slot.role==='year' ? year : slot.role==='title' ? title : null;
            if (!bounds) return slot;
            const [xPct,yPct,wPct,hPct] = bounds;
            return {...slot,xPct,yPct,wPct,hPct};
        });
        return {...design,artDirection:{...design.artDirection,placement:label},wireframe:{...design.wireframe,slots,label:'전면 사진 · '+label}};
    }

    function reviseCover(values, selected, mode, variation, history, count = 2) {
        const direction = values.direction ?? '';
        const placementOffset = /왼쪽|좌측/.test(direction) ? 2 : /오른쪽|우측/.test(direction) ? 3
            : /가운데|중앙/.test(direction) ? 4 : /아래|하단/.test(direction) ? 1 : 0;
        values = {...values,coverYearFormat:values.coverYearFormat ?? selected.yearFormat};
        const wireframe = selected.wireframe;
        if (mode==='new' || (!mode && photoAlbumIntent(values))) {
            return recommendNewCoverDesigns(values,selected,variation,history,count);
        }
        if (mode==='background' && selected.type==='full' && selected.archetype==='full_bleed_overlay') return [];
        if (mode==='layout' && selected.type==='full' && selected.archetype==='full_bleed_overlay') {
            return Array.from({length:count},(_,offset)=>placeFullCoverCopy(selected,variation+offset+placementOffset));
        }
        if (mode==='background' && !wireframe) {
            const colors=['#F8F1E4','#E9F1EB','#EDF0F6','#F5EBE6'];
            const options=colors.filter(color=>color!==selected.paper);
            const offset=/따뜻|아이보리/.test(direction) ? 0 : /차갑|푸른/.test(direction) ? 2 : variation;
            return Array.from({length:count},(_,index)=>({...selected,
                paper:options[(offset+index)%options.length]}));
        }
        if (mode==='layout' && !wireframe) {
            const templates=['center','split','graphic'];
            return Array.from({length:count},(_,index)=>{
                const step=variation+index;
                const type=templates[(step+placementOffset)%templates.length];
                const archetype=window.LayoutArchitect.recommendCoverArchetypes(direction,selected.photos,type)[0];
                return composeCover({...values,coverArchetype:archetype},selected,step);
            });
        }
        if (!mode || !wireframe) {
            return recommendCoverAlternatives(values,selected,variation,history);
        }
        if (mode === 'layout' && selected.copyPreset === 'typo_design_element') {
            return Array.from({length:count},(_,offset) => {
                const variant=composeCover({...values,coverPresetType:selected.copyPreset},selected,variation+offset);
                return {...selected,wireframe:variant.wireframe};
            });
        }
        if (mode === 'expression') {
            const query = [values.title,values.description,values.direction].filter(Boolean).join(' ');
            return window.VisualStylist.recommendCoverExpressions(selected,query,variation,count,values.recentExpressions,values.direction);
        }
        if (mode==='background' && !/그라데이션|배경 없이|단색/.test(direction)) {
            const registered=window.CoverBackgroundCatalog?.recommend(values,selected.coverStyleTokens.backgroundAssetId,variation,count);
            if(registered?.length)return registered.map(asset=>({...selected,
                coverStyleTokens:{...selected.coverStyleTokens,backgroundAssetId:asset.id,ink:asset.recommendedTextContrast==='light' ? '#FFFFFF' : '#242424'},
                wireframe:{...wireframe,label:asset.title}}));
        }
        const style = selected.coverStyleTokens;
        return Array.from({length:count}, (_, offset) => {
            const step = variation + offset;
            if (mode === 'number') {
                if (!wireframe.slots.some(slot => slot.role === 'year')) return selected;
                const treatments = Object.keys(yearTreatmentLabels);
                const current = style.yearTreatment ?? 'solid';
                const proposed = treatments[step % treatments.length];
                const yearTreatment = proposed === current ? treatments[(step+1)%treatments.length] : proposed;
                const yearWeight = [800,600,900][Math.floor(step / treatments.length) % 3];
                const query = [values.title, values.description, values.direction].filter(Boolean).join(' ');
                const library = window.DesignerYearAssets;
                const currentAsset = library.forCover(selected,query);
                const choices = library.coverChoices(selected,query,true).filter(asset => asset.id !== currentAsset?.id);
                const option = step % (choices.length + 1);
                const asset = choices[option];
                return {...selected,yearImageId:asset?.id ?? null,coverStyleTokens:{...style,yearTreatment,yearWeight},
                    wireframe:{...wireframe,label:'숫자 표현 · ' + (asset?.description ?? yearTreatmentLabels[yearTreatment])}};
            }
            if (mode === 'background') {
                const types = Object.keys(backgroundLabels);
                const preferred = /그라데이션/.test(direction) ? 'gradient' : /패턴|무늬/.test(direction) ? 'motifs'
                    : /가로 띠/.test(direction) ? 'ribbon' : /곡선/.test(direction) ? 'arc' : null;
                const choices = types.filter(type=>type!==style.backgroundType);
                if(preferred && choices.includes(preferred))choices.unshift(...choices.splice(choices.indexOf(preferred),1));
                const backgroundType = choices[step % choices.length];
                const brief = [values.title,values.description,direction].join(' ');
                const motif = /기업|회사|company/i.test(brief) ? 'city' : /생일|축하|birthday/i.test(brief) ? 'confetti' : 'leaves';
                const photo = wireframe.slots.find(slot => ['photo','art'].includes(slot.role));
                const beat = Math.floor(step / types.length);
                const anchor = photo ? Math.round(photo.yPct + photo.hPct/2) : 53;
                const boundary = Math.min(76,Math.max(28,anchor + [0,-9,9][beat % 3]));
                return {...selected,coverStyleTokens:{...style,backgroundAssetId:undefined,backgroundType,backgroundDesign:{motif,boundary,
                    angle:20+(beat*29)%150, density:8+(beat*3)%17, intensity:15+(beat*7)%18}},
                    wireframe:{...wireframe,label:'다른 배경 · '+backgroundLabels[backgroundType]}};
            }
            const media = wireframe.slots.filter(slot => ['photo','art','symbol','blank','index','scatter'].includes(slot.role));
            const copy = wireframe.slots.filter(slot => !media.includes(slot));
            const placements = [
                [[7,7,86,61],[12,72,76,22]],
                [[7,32,86,61],[12,6,76,22]],
                [[6,9,62,82],[72,15,22,70]],
                [[32,9,62,82],[6,15,22,70]],
                [[17,23,66,57],[10,5,80,15]],
                [[9,14,48,74],[62,14,29,74]]
            ];
            const variant = (step + placementOffset) % placements.length;
            const [mediaBox,copyBox] = placements[variant];
            const names = ['상단 이미지','하단 이미지','왼쪽 이미지','오른쪽 이미지','중앙 이미지','비대칭 분할'];
            const inset = 1 + Math.floor(step / placements.length)%6;
            const fit = (slot,box,index,length) => {
                const [x,y,w,h] = box;
                const horizontal = length > 1 && w/h > 2;
                const width = horizontal ? w/length : w;
                const height = horizontal ? h : h/length;
                return {...slot,xPct:x+(horizontal ? index*width : 0)+inset/2,
                    yPct:y+(horizontal ? 0 : index*height)+inset/2,
                    wPct:Math.max(1,width-inset),hPct:Math.max(1,height-inset)};
            };
            const slots = wireframe.slots.map(slot => {
                if (!media.length && copy.length === 1) {
                    const [xPct,yPct,wPct,hPct] = [[8,12,84,51],[8,26,84,51],[8,42,84,48],
                        [12,19,76,62],[19,15,62,68],[6,33,88,34]][variant];
                    return {...slot,xPct:xPct+inset/2,yPct:yPct+inset/2,wPct:wPct-inset,hPct:hPct-inset};
                }
                const group = media.includes(slot) ? media : copy;
                const box = group === media ? mediaBox : media.length ? copyBox : [[8,9,84,82],[12,18,76,65],
                    [7,12,66,76],[27,12,66,76],[19,9,62,82],[8,22,84,59]][variant];
                const index = group.indexOf(slot);
                if (group === media && media.length > 1) {
                    const columns = [2,3,1,2,3,2][variant];
                    const rows = Math.ceil(media.length/columns);
                    const [x,y,w,h] = box;
                    return fit(slot,[x+(index%columns)*w/columns,y+Math.floor(index/columns)*h/rows,w/columns,h/rows],0,1);
                }
                const arranged = fit(slot,box,index,group.length);
                return slot.role === 'art' ? {...arranged,frameColumns:[2,3,2,1,3,1][variant]} : arranged;
            });
            const label = media.length ? names[variant] : ['상단 강조','중앙 강조','하단 강조','오른쪽 정렬','좁은 중앙','가로 강조'][variant];
            return {...selected,artDirection:{...selected.artDirection,placement:label},wireframe:{...wireframe,slots,label:'다른 구성 · '+label}};
        });
    }

    function recommendCoverAlternatives(values, selected, variation = 0, seen = []) {
        const history = [...seen, selected.yearArt?.digits].filter(Boolean);
        const habitCompositions = ['grid','check','dots'];
        const requestedHabit = /점|원형/.test(values.direction) ? 'dots'
            : /격자|그리드/.test(values.direction) ? 'grid'
            : /큰 체크|굵은 체크/.test(values.direction) ? 'check' : null;
        const currentHabit = selected.habitComposition || 'grid';
        const alternatives = habitCompositions.filter(composition => composition !== currentHabit);
        if (requestedHabit && alternatives.includes(requestedHabit)) {
            alternatives.splice(alternatives.indexOf(requestedHabit), 1);
            alternatives.unshift(requestedHabit);
        }
        const brief = [values.title, values.description, values.direction].filter(Boolean).join(' ');
        const flexiblePhotos = !values.coverType && (values.coverCount === '' || values.coverCount == null)
            && !['numeric','multi'].includes(selected.type) && values.preset !== 'habits'
            && selected.yearFocus !== 'only'
            && !/사진|이미지\s*\d|무사진|\d\s*(?:장|컷)|숫자형/.test(brief)
            && !window.DesignerSampleCatalog.forPage('cover').some(sample => sample.layout.keywords?.test(brief));
        const previousYearAssets = [selected.yearArt?.assetId].filter(Boolean);
        const usedArchetypes = [selected.archetype].filter(Boolean);
        return [1,2].map((offset, index) => {
            const varyPhotoCount = flexiblePhotos && index === 0;
            const design = recommendCover({...values, coverType:varyPhotoCount ? '' : selected.type,
                coverCount:varyPhotoCount ? 1 - selected.photos : selected.photos, previousYearAsset:previousYearAssets},
                variation + offset, history);
            if (design.yearArt) {
                history.push(design.yearArt.digits);
                if (design.yearArt.assetId) previousYearAssets.push(design.yearArt.assetId);
            }
            if (values.preset === 'habits') design.habitComposition = alternatives[index];
            if (values.preset === 'habits' && !selected.wireframe) return design;
            const candidate = composeCover(values,design,variation+offset,usedArchetypes);
            usedArchetypes.push(candidate.archetype);
            return candidate;
        });
    }

    // The designer currently uses a 4:3 desk-cover canvas and a 2027 calendar.
    const numericCanvas = { width: 400, height: 300, artworkHeight: 246 };
    function composeNumericDigits(year) {
        const { width, artworkHeight } = numericCanvas;
        const digits = String(year).split('');
        const stacked = Math.random() < 0.4;
        const columns = stacked ? Math.ceil(digits.length / 2) : digits.length;
        const rows = Math.ceil(digits.length / columns);
        const glyphWidth = 84;
        const glyphHeight = 100;
        const gap = 12;
        const rowGap = 8;
        const blockWidth = columns * glyphWidth + (columns - 1) * gap;
        const blockHeight = rows * glyphHeight + (rows - 1) * rowGap;
        const scale = Math.min(width * 0.92 / blockWidth, artworkHeight * 0.98 / blockHeight)
            * (0.72 + Math.random() * 0.28);
        const align = [0.12, 0.5, 0.88][Math.floor(Math.random() * 3)];
        const left = (width - blockWidth * scale) * align;
        const top = (artworkHeight - blockHeight * scale) * (0.15 + Math.random() * 0.7);

        return digits.map((digit, index) => ({
            digit, fill: index,
            x: Math.round(left + (index % columns) * (glyphWidth + gap) * scale),
            y: Math.round(top + Math.floor(index / columns) * (glyphHeight + rowGap) * scale),
            width: Math.round(glyphWidth * scale), height: Math.round(glyphHeight * scale)
        }));
    }

    function recommendNumericCover(year, brief, direction = '', seen = [], options = {}, previousYearAsset) {
        const pick = options => options[Math.floor(Math.random() * options.length)];
        const distance = (a, b) => a.reduce((sum, digit, index) => {
            const other = b[index];
            return sum + Math.hypot(digit.x - other.x, digit.y - other.y,
                digit.width - other.width, digit.height - other.height);
        }, 0) / a.length;
        const history = seen.filter(candidate => candidate?.length === String(year).length);
        let best = null;
        let separation = -1;
        for (let attempt = 0; attempt < 72; attempt++) {
            const candidate = composeNumericDigits(year);
            const nearest = history.reduce((minimum, previous) => Math.min(minimum, distance(candidate, previous)), Infinity);
            if (nearest > separation) {
                best = candidate;
                separation = nearest;
            }
            if (nearest >= 14) break;
        }
        const warm = [['#FFF4E4','#512F2C','#A33E2A','#75471B','#375B48'], ['#FCEBDC','#5B263E','#944233','#4C5033','#385693']];
        const cool = [['#F1F4FF','#162B55','#3349A5','#285D54','#91402C'], ['#EAF4ED','#123F3A','#35549A','#785227','#852F62']];
        const temperatureOf = text => /따뜻|포근|아이보리/.test(text) ? warm
            : /차분|차갑|시원/.test(text) ? cool : null;
        const [paper, ink, accent, third, fourth] = pick(temperatureOf(direction) ?? temperatureOf(brief)
            ?? [...warm, ...cool, ['#181F32','#F4F2E0','#FFAA94','#A1DED9','#BFC4FC']]);
        const backgroundOf = text => /배경\s*(없|없이)/.test(text) ? 'plain'
            : /그라데이션|색 변화/.test(text) ? 'texture'
            : /도형\s*배경/.test(text) ? 'geometry' : null;
        const background = backgroundOf(direction) ?? backgroundOf(brief) ?? pick(['plain','band','geometry','texture']);
        const colorPreference = ['mono','pair','digit'].includes(options.color) ? options.color : 'auto';
        const formPreference = ['vector','font'].includes(options.form) ? options.form : 'auto';
        const colorModeOf = text => /단색/.test(text) ? 'mono' : /숫자별/.test(text) ? 'digit' : null;
        const colorMode = colorPreference === 'auto'
            ? colorModeOf(direction) ?? colorModeOf(brief) ?? pick(['mono','mono','pair','digit'])
            : colorPreference;
        const preferredPath = window.VisualStylist.recommendYearVector(direction || brief, previousYearAsset);
        const form = formPreference === 'auto' ? (['split-flap','dot-mosaic'].includes(preferredPath.assetId) ? 'vector' : pick(['vector','font'])) : formPreference;
        const font = /명조|세리프/.test(direction) ? 'serif' : pick(['sans','serif']);
        const palette = [ink, accent, third, fourth];
        const pathStyle = form === 'vector' ? preferredPath : {stroke:16, round:false};
        const digits = best.map(({ fill, ...digit }) => ({
            ...digit,
            color: colorMode === 'mono' ? ink : colorMode === 'pair' ? (fill < best.length / 2 ? ink : accent)
                : palette[fill % palette.length]
        }));
        return { type:'numeric', layout:'numeric', photos:0, background, paper, ink, accent, titleStyle:'year',
            yearArt: { year, digits, ...pathStyle, form, font, colorMode, preferences: {color:colorPreference, form:formPreference}, orbit: Math.round(Math.random() * numericCanvas.width) } };
    }

    function renderObjectHint(type) {
        const labels = {photo:'사진', illustration:'일러스트', shape:'도형'};
        const icons = {
            photo:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/>',
            illustration:'<path d="m10 13 8-9 2 2-8 9zM11 14c-3-1-5 0-5 3 0 2-1 3-3 3 4 2 9 0 9-4z"/>',
            shape:'<rect x="3" y="3" width="10" height="10" rx="1"/><circle cx="15" cy="15" r="6"/>'
        };
        const label = labels[type];
        return `<span class="design-object-hint" aria-label="${label}" role="img"><svg viewBox="0 0 24 24" aria-hidden="true"
            fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[type]}</svg>
            <span aria-hidden="true">${label}</span></span>`;
    }

    function coverCopyBoxes(item, design, slot) {
        const designQuote = slot.role === 'title' && design.copyPreset === 'typo_design_element' ? item.design_quote : '';
        const title = designQuote || (slot.role === 'caption' ? item.cover_subtitle : item.title);
        const separateCaption = design.wireframe.slots.some(entry => entry.role === 'caption');
        const subtitle = !designQuote && slot.role === 'title' && !separateCaption ? item.cover_subtitle : '';
        const strip = design.archetype === 'three_photo_strip';
        const titleShare = Array.from(title ?? '').length > 22 ? .76 : .68;
        const subtitleShare = 1 - titleShare;
        const regions = subtitle ? [
            {role:'title',text:title,yPct:slot.yPct + (strip ? slot.hPct*subtitleShare : 0),hPct:slot.hPct*titleShare},
            {role:'subtitle',text:subtitle,yPct:slot.yPct + (strip ? 0 : slot.hPct*titleShare),hPct:slot.hPct*subtitleShare}
        ] : [{role:slot.role,text:title,yPct:slot.yPct,hPct:slot.hPct}];
        return regions.filter(region => region.text).map(region => {
            const role = designQuote ? 'design-quote' : region.role === 'caption' ? 'subtitle' : region.role === 'bubble' ? 'title' : region.role;
            const bounds = {xPct:slot.xPct,yPct:region.yPct,wPct:slot.wPct,hPct:region.hPct,zIndex:slot.zIndex};
            const placement = window.LayoutArchitect.copyBoxPlacement(role,slot.wPct,bounds);
            if (role === 'subtitle') placement.maxLines = 1;
            if (designQuote) Object.assign(placement,{preferredSize:7,minimumSize:2.4,maxLines:4});
            const textStyle = window.VisualStylist.styleCopyBox(placement,region.text,{
                font:strip || design.serif ? 'serif' : 'sans', typography:window.VisualStylist.coverExpressionFor(design) ?? window.VisualStylist.typographyFor(design),
                onPhoto:design.archetype==='full_bleed_overlay',ink:window.VisualStylist.coverTextInk(design), align:strip || slot.role === 'bubble' ? 'center' : 'left'
            });
            return {...placement,role,type:'text',slotId:`p1.${role}.${slot.zIndex}`,defaultText:region.text,textStyle};
        });
    }

    function renderCoverWireframe(item, design, {escapeHtml, monthlyPalette, previewQuery, yearQuery, yearPhoto, illustrationSource, imageSelections}) {
        const layout = design.wireframe;
        const style = design.coverStyleTokens;
        const hex = value => /^#[\da-f]{6}$/i.test(value);
        if (!layout || !style || ![style.paper,style.ink,style.accent].every(hex)) return '';
        const {paper,ink,accent,backgroundType} = style;
        const background = {
            paper:`repeating-linear-gradient(112deg,${ink}0c 0 1px, transparent 1px 4px),${paper}`,
            split:`linear-gradient(135deg,${paper} 62%,color-mix(in srgb,${paper} 85%,${accent}) 62%)`,
            band:`linear-gradient(0deg,${accent}33 15%,transparent 15%),${paper}`,
            ruled:`repeating-linear-gradient(0deg,transparent 0 10px,${ink}19 10px 11px),${paper}`,
            grid:`repeating-linear-gradient(0deg,transparent 0 9px,${ink}19 9px 10px),repeating-linear-gradient(90deg,transparent 0 9px,${ink}19 9px 10px),${paper}`,
            solid:paper,
            none:'transparent'
        };
        const catalog=window.CoverBackgroundCatalog;
        const backgroundAsset=catalog?.get(style.backgroundAssetId);
        const backgroundDesign = style.backgroundDesign;
        const layer = backgroundAsset
            ? `<img data-cover-background-asset="${escapeHtml(backgroundAsset.id)}" src="${escapeHtml(catalog.source(backgroundAsset))}" alt="" class="pointer-events-none absolute inset-0 h-full w-full object-cover">`
            : backgroundDesign && Object.hasOwn(backgroundLabels,backgroundType) ? (() => {
            const bound = (value,min,max,defaultValue) => Number.isFinite(value) ? Math.min(max,Math.max(min,value)) : defaultValue;
            const boundary = bound(backgroundDesign.boundary,28,76,53);
            const angle = bound(backgroundDesign.angle,0,180,45);
            const density = bound(backgroundDesign.density,8,24,12);
            const intensity = bound(backgroundDesign.intensity,15,32,18);
            const tint = `color-mix(in srgb,${paper},${accent} ${intensity}%)`;
            const layers = {
                wave:`<path d="M0 ${boundary} Q25 ${boundary-12} 50 ${boundary} T100 ${boundary} V100 H0Z" fill="${tint}"/>`,
                ribbon:`<rect y="${boundary-11}" width="100" height="22" fill="${tint}"/>`,
                blocks:`<path d="M0 0H${boundary}V100H0Z" fill="${tint}"/><path d="M${boundary} 70H100V100H${boundary}Z" fill="${accent}" opacity=".23"/>`,
                window:`<path d="M12 -28H24V132H12ZM38 -28H41V132H38ZM54 -28H57V132H54Z" transform="rotate(${angle/3} 50 50)" fill="${ink}" opacity=".09"/>`,
                motifs:backgroundDesign.motif === 'city'
                    ? Array.from({length:density},(_,i)=>`<rect x="${100*i/density}" y="${82-(i*7%17)}" width="${100/density-.4}" height="${18+i*7%17}" fill="${tint}"/>`).join('')
                    : Array.from({length:density},(_,i)=>{
                        const x = i%2 ? 95-i%3*3 : 5+i%3*3;
                        const y = 6+(i*19)%88;
                        return backgroundDesign.motif === 'confetti'
                            ? `<path d="M${x-2} ${y}h4m-2 -2v4" stroke="${accent}" opacity=".35"/>`
                            : `<ellipse cx="${x}" cy="${y}" rx="2" ry="4" transform="rotate(${angle} ${x} ${y})" fill="${tint}"/>`;
                    }).join(''),
                arc:`<ellipse cx="82" cy="105" rx="${boundary}" ry="53" fill="${tint}"/>`,
                gradient:''
            };
            background.gradient = `linear-gradient(${angle}deg,${paper},${tint})`;
            return `<svg aria-hidden="true" class="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">${layers[backgroundType]}</svg>`;
        })() : '';
        const palette = monthlyPalette?.length === 12 && monthlyPalette.every(hex) ? monthlyPalette : Array(12).fill(accent);
        const tiles = (dots = false) => palette.map((color,i) =>
            `<span class="grid place-items-center ${dots ? 'rounded-full aspect-square' : 'rounded'}" style="background:${color}33">${dots ? '' : i+1}</span>`).join('');
        const graphic = design.yearArt ? window.ACDLDesignerYearStyle.renderNumericCover(item,design,
            {numericCanvas,escapeHtml,monthlyPalette,artworkOnly:true}) : '';
        const usedPreviewImages = new Map();
        const preview = window.DesignerPreviewAssets;
        const authoredImage = illustrationSource?.(item.illustration_image);
        const slotKey = slot => `p1.${slot.role}.${slot.frameIndex ?? slot.zIndex}`;
        const planFor = slot => imageSelections?.filter(entry=>(entry.parentSlotId??entry.slotId)===slotKey(slot));
        const presetImage = !imageSelections && previewQuery && !authoredImage ? preview.selectCoverAsset(item.preview_file,'slot') : null;
        let usedPresetImage = false;
        const fullBleed = !imageSelections && previewQuery && !design.yearOnly && !authoredImage && layout.archetype === 'full_bleed_overlay'
            ? preview.selectCoverAsset(item.preview_file,'full_bleed') ?? preview.selectContextualGroup(previewQuery,[3/2],undefined,'full_bleed')[0] : null;
        const sample = (slot,kind,columns=1,rows=1,index=0) => {
            const hint = renderObjectHint(kind);
            if (imageSelections) {
                const {matched,fit} = planFor(slot)?.[index]?.selection ?? {};
                return hint + preview.renderSelection({matched,fit});
            }
            if (!previewQuery) return hint;
            if (presetImage && !usedPresetImage) {
                usedPresetImage = true;
                return hint + preview.renderSelection(presetImage);
            }
            return hint + preview.renderSelection(preview.selectContextualGroup(
                previewQuery,[4/3*slot.wPct*rows/(slot.hPct*columns)],usedPreviewImages)[0]);
        };
        const label = slot => {
            const count = slot.role === 'art' ? Math.max(1,design.photos) : 1;
            const columns = slot.frameColumns || Math.ceil(Math.sqrt(count));
            const rows = Math.ceil(count/columns);
            return `<div class="grid h-full auto-rows-fr gap-1" style="grid-template-columns:repeat(${columns},minmax(0,1fr))">
                ${Array.from({length:count}, (_,index) =>
                    `<div data-import-object="p1.${slot.role}.${slot.frameIndex ?? slot.zIndex}${count>1?'.'+(index+1):''}" class="design-object-frame relative grid place-items-center min-h-0 min-w-0 overflow-hidden rounded border border-dashed" style="background:${paper};border-color:${accent}">${sample(slot,slot.role === 'art' && design.photos ? 'photo' : 'illustration',columns,rows,index)}</div>`).join('')}</div>`;
        };
        const renderCopy = slot => coverCopyBoxes(item,design,slot).map(box =>
            `<div class="absolute grid content-center" style="top:${100*(box.yPct-slot.yPct)/slot.hPct}%;width:100%;height:${100*box.hPct/slot.hPct}%">${window.VisualStylist.renderCopyBox(box,escapeHtml)}</div>`).join('');
        const expression = window.VisualStylist.coverExpressionFor(design);
        const onPhoto = layout.archetype==='full_bleed_overlay';
        const yearInk = window.VisualStylist.coverTextInk(design);
        const renderYear = slot => {
            const asset = yearQuery === undefined || onPhoto && !design.yearImageId ? null : window.DesignerYearAssets.forCover(design,yearQuery);
            const photo = asset?.maskFile && yearPhoto?.(item,0);
            const frameContent = asset?.maskFile ? (photo?.src
                ? `<img class="absolute inset-0 h-full w-full object-cover" src="${escapeHtml(photo.src)}" alt="" style="object-position:${photo.x}% ${photo.y}%;transform:scale(${photo.zoom / 100})">`
                : window.DesignerPreviewAssets.render(previewQuery,asset.width/asset.height,0)) : '';
            const image = window.DesignerYearAssets.render(asset,{frameContent});
            if (image) return image;
            const typography = expression ?? window.VisualStylist.typographyFor(design);
            if (typography) {
                const family = typography.font==='serif' ? 'Georgia, serif' : 'system-ui, sans-serif';
                const [x,anchor]=typography.yearAlign==='left' ? [7,'start'] : typography.yearAlign==='right' ? [153,'end'] : [80,'middle'];
                return `<svg viewBox="0 0 160 58" width="100%" height="100%" role="img" aria-label="2027" data-cover-year-type><text x="${x}" y="44" text-anchor="${anchor}" font-family="${family}" font-size="${typography.yearSize ?? 49}" font-weight="${typography.yearWeight ?? typography.titleWeight}" fill="${yearInk}">2027</text></svg>`;
            }
            const treatment = style.yearTreatment;
            if (!design.yearFocus && !treatment && (layout.archetype==='full_bleed_overlay' || slot.yearGroup && !graphic)) {
                return '<svg viewBox="0 0 160 58" width="100%" height="100%" role="img" aria-label="2027"><text x="80" y="44" text-anchor="middle" font-family="sans-serif" font-size="48" font-weight="800" fill="currentColor">2027</text></svg>';
            }
            if (!design.yearFocus && !treatment) return graphic || `<b style="font-size:${layout.archetype === 'hello_year_ruled' ? 13 : 8}cqw">${layout.archetype === 'hello_year_ruled' ? 'Hello ' : ''}2027</b>`;
            const text = (digits,x,length,attributes) => `<text x="${x}" y="79" textLength="${length}" lengthAdjust="spacingAndGlyphs" ${attributes}>${digits}</text>`;
            let layers = text('2027',1,98,`fill="${onPhoto ? yearInk : treatment === 'accent' ? accent : ink}"`);
            if (treatment === 'two-tone') layers = text('20',1,48,`fill="${accent}"`) + text('27',51,48,`fill="${ink}"`);
            if (treatment === 'outline') layers = text('2027',2,96,`fill="none" stroke="${ink}" stroke-width="2"`);
            if (treatment === 'overprint') layers += text('2027',5,90,`fill="none" stroke="${accent}" stroke-width="1" font-family="cursive" font-style="italic" font-weight="400" font-size="63"`);
            if (treatment === 'shadow') layers = text('2027',4,95,`fill="${accent}" opacity=".68"`) + layers;
            if (treatment === 'stencil') layers += '<path d="M0 47h100v4H0z" fill="'+paper+'"/>';
            const weight = onPhoto ? 800 : treatment === 'light' ? 300 : [600,800,900].includes(style.yearWeight) ? style.yearWeight : 800;
            return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-label="2027" role="img" font-size="105" font-weight="${weight}" font-family="${treatment === 'serif' ? 'serif' : 'sans-serif'}">${layers}</svg>`;
        };
        const content = {
            art:slot => authoredImage
                ? `<img class="absolute inset-0 h-full w-full object-cover" src="${escapeHtml(item.illustration_image)}" alt="표지 이미지">`
                : layout.archetype === 'full_bleed_overlay' && imageSelections
                    ? preview.renderSelection(planFor(slot)?.[0]?.selection ?? {}) : fullBleed?.matched ? preview.renderSelection(fullBleed) : label(slot),
            symbol:label,
            caption:slot => renderCopy(slot),
            photo:slot => `<div data-import-object="${slotKey(slot)}" class="design-object-frame relative grid h-full place-items-center overflow-hidden" style="background:${accent}20;border-radius:${Number(style.frameEffects?.radius) || 0}px">${sample(slot,'photo')}</div>` ,
            title:slot => renderCopy(slot),
            panel:() => `<div class="h-full" style="background:${accent}66"></div>`,
            circle:() => '<div class="mx-auto h-full aspect-square rounded-full bg-white"></div>',
            bubble:slot => `<div class="h-full rounded-full border border-current bg-white">${renderCopy(slot)}</div>`,
            rules:() => `<div class="h-full" style="background:repeating-linear-gradient(to bottom,${accent}80 0 1px,transparent 1px 16.6%)"></div>`,
            card:() => '<div class="h-full border-4 border-double border-current bg-white/75"></div>',
            year:slot => window.VisualStylist.renderCoverYearGroup(slot,renderYear(slot),onPhoto,expression,slotKey(slot)),
            line:slot => `<div data-import-object="${slotKey(slot)}" class="border-t border-current" style="height:1px"></div>`,
            blank:slot => {
                const image = planFor(slot)?.[0]?.selection ?? presetImage;
                return `<div class="design-object-frame grid h-full ${image?.matched ? 'grid-cols-[2fr_1fr]' : ''} place-items-center rounded border border-dashed border-current">${renderObjectHint('shape')}${image?.matched ? `<div data-import-object="${slotKey(slot)}" class="relative h-full w-full">${preview.renderSelection(image)}</div>` : ''}</div>`;
            },
            index:slot => {
                const grid = `<div class="grid h-full grid-cols-4 grid-rows-3 gap-1">${tiles()}</div>`;
                const image = planFor(slot)?.[0]?.selection ?? presetImage;
                return image?.matched ? `<div class="grid h-full grid-cols-[2fr_1fr] gap-2">${grid}<div data-import-object="${slotKey(slot)}" class="relative">${preview.renderSelection(image)}</div></div>` : grid;
            },
            scatter:() => `<div class="grid grid-cols-12 gap-1">${tiles(true)}</div>`
        };
        return `<div data-theme-page-background data-cover-archetype="${layout.archetype}" class="relative h-full overflow-hidden" style="container-type:inline-size;background:${background[backgroundType] ?? paper};color:${ink};font-size:3cqw">${layer}${layout.slots.filter(slot => !design.yearOnly || slot.role === 'year').map(slot =>
            `<div class="absolute overflow-hidden" style="left:${slot.xPct}%;top:${slot.yPct}%;width:${slot.wPct}%;height:${slot.hPct}%;color:${onPhoto && ['title','year','caption'].includes(slot.role) ? yearInk : 'inherit'};${onPhoto && slot.role==='year' ? 'filter:drop-shadow(0 1px 1px #171717);' : ''}z-index:${layout.archetype==='full_bleed_overlay' && ['title','year','caption'].includes(slot.role) ? 100+slot.zIndex : slot.zIndex}">${content[slot.role](slot)}</div>`).join('')}</div>`;
    }

    function renderRecommendedCover(item, theme, {escapeHtml, illustrationSource, illustrationPlaceholder, yearPhoto, monthlyPalette, previewQuery, yearQuery, imageSelections}) {
        if (theme?.wireframe) {
            const preview = renderCoverWireframe(item,theme,{escapeHtml,monthlyPalette,previewQuery,yearQuery,yearPhoto,illustrationSource,imageSelections});
            if (preview) return preview;
        }
        if (theme?.type === 'numeric') return window.ACDLDesignerYearStyle.renderNumericCover(item, theme, {numericCanvas, escapeHtml, monthlyPalette});
        if (!theme || !Object.hasOwn(coverLayouts, theme.layout) || !Object.hasOwn(coverBackgrounds, theme.background) ||
            ![0,1,2,3,4,8].includes(theme.photos) || ![theme.paper,theme.ink,theme.accent].every(color => /^#[\da-f]{6}$/i.test(color))) return '';
        const frame = n => '<div class="relative grid min-h-0 min-w-0 place-items-center overflow-hidden border border-current/20 bg-white/35 text-[9px]">' +
            (n === 1 && illustrationSource(item.illustration_image) ? '<img class="absolute inset-0 h-full w-full object-cover" src="' + escapeHtml(item.illustration_image) + '" alt="표지 이미지">' : previewQuery ? window.DesignerPreviewAssets.render(previewQuery,composition.photoCount > 1 ? 1 : 4/3,n-1) : illustrationPlaceholder(n - 1, theme.accent)) + '</div>';
        const titleStyle = Object.hasOwn(coverTitleStyles, theme.titleStyle) ? theme.titleStyle : 'editorial';
        const compactTitle = ['splitSide','graphicSide','surround'].includes(theme.layout);
        const titleSize = compactTitle ? '5cqw' : String(item.title ?? '').length > 22 ? '5cqw' : '7cqw';
        const name = '<h3 class="leading-tight" style="font-weight:' + (theme.layout === 'full' ? '800' : '600') + ';font-size:' + (titleStyle === 'year' ? '4cqw' : titleSize) + '">' + escapeHtml(item.title) + '</h3>';
        const subtitle = typeof item.cover_subtitle === 'string' && item.cover_subtitle.trim()
            ? '<p class="leading-tight" style="font-size:2.5cqw">' + escapeHtml(item.cover_subtitle) + '</p>' : '';
        const year = '<span class="leading-none" style="font-size:' + (titleStyle === 'year' ? (compactTitle ? '9cqw' : '14cqw') : '4.5cqw') + '">2027</span>';
        const includeCalendar = theme.yearFormat !== 'year-only';
        const label = includeCalendar ? '<span class="font-sans tracking-[0.16em]" style="font-size:2.15cqw">CALENDAR</span>' : '';
        const heading = titleStyle === 'year' ? year + label + name + subtitle
            : titleStyle === 'stacked' ? name + year + label + subtitle
            : '<span class="font-sans tracking-[0.16em]" style="font-size:2.15cqw">2027' + (includeCalendar ? ' CALENDAR' : '') + '</span>' + name + subtitle;
        const title = '<div class="relative z-10 grid min-w-0 gap-1 break-words" data-cover-title-style="' + titleStyle + '">' + heading + '</div>';
        const composition = resolveCoverComposition(theme);
        const frames = Array.from({length:composition.photoCount}, (_,i) => frame(i+1));
        const columns = composition.columns?.map(track => track + 'fr').join(' ');
        const grid = (columns, contents) => '<div class="grid min-h-0 gap-1" style="grid-template-columns:repeat(' + columns + ',minmax(0,1fr))">' + contents.join('') + '</div>';
        let body;
        switch (composition.layout) {
            case 'full': body = '<div class="absolute inset-0 grid">' + frames[0] + '</div><div class="absolute bottom-4 left-4 max-w-[80%] font-bold text-white p-2">' + title + '</div>'; break;
            case 'splitSide':
            case 'graphicSide': body = '<div class="grid min-h-0 items-center gap-3" style="grid-template-columns:' + columns + '"><div class="grid h-full">' + frames[0] + '</div>' + title + '</div>'; break;
            case 'surround': body = grid(composition.gridColumns,[...frames.slice(0,composition.titleSlot),'<div class="grid place-items-center text-center">' + title + '</div>',...frames.slice(composition.titleSlot)]); break;
            case 'feature': body = title + '<div class="grid min-h-0 gap-1" style="grid-template-columns:' + columns + '">' + frames[0] + grid(1,frames.slice(1)) + '</div>'; break;
            case 'row': body = title + grid(composition.gridColumns,frames); break;
            case 'grid': body = title + grid(composition.gridColumns,frames); break;
            case 'illustration': body = title + (illustrationSource(item.illustration_image) ? frame(1) : '<div aria-hidden="true" class="grid grid-cols-3 items-center gap-2 opacity-80"><span class="aspect-square rounded-full" style="background:var(--accent)"></span><span class="aspect-square rotate-12 rounded-lg bg-current"></span><span class="aspect-square rounded-t-full border-4 border-current"></span></div>'); break;
            case 'type':
                if (theme.yearLayout) { body = window.ACDLDesignerYearStyle.renderYearTypography(item,theme,{yearPhoto,escapeHtml}); break; }
                body = '<div class="self-center justify-self-center rounded border border-current p-4 text-center">' + title + '</div>'; break;
            case 'center': body = title + '<div class="mx-auto grid" style="width:' + composition.photoWidth * 100 + '%">' + frames[0] + '</div>'; break;
            case 'decorated': body = title + '<div class="mx-auto grid border-4 border-white/70" style="width:' + composition.photoWidth * 100 + '%">' + frames[0] + '</div>'; break;
            default: body = title + frames[0];
        }
        const backgrounds = {
            plain:'none', band:'linear-gradient(0deg,var(--accent) 22%,transparent 22%)',
            geometry:'linear-gradient(140deg,var(--accent) 21%,transparent 21%)',
            pattern:'radial-gradient(var(--accent) 1px,transparent 1px)',
            theme:'radial-gradient(ellipse at 12% 22%,var(--accent) 0 8%,transparent 9%),radial-gradient(ellipse at 88% 80%,var(--accent) 0 9%,transparent 10%)',
            texture:'linear-gradient(125deg,transparent 28%,#ffffff77 28% 42%,transparent 42% 66%,#ffffff66 66% 79%,transparent 79%)'
        };
        return '<div class="relative grid h-full w-full min-h-0 gap-2 overflow-hidden p-4 ' + (theme.serif ? 'font-serif' : 'font-sans') + (theme.type === 'type' && theme.yearLayout === 'crop' ? ' cover-year-crop' : '') +
            '" style="--year-ink:' + theme.ink + ';--accent:' + theme.accent + ';container-type:inline-size;background-color:' + theme.paper + ';color:' + theme.ink + ';background-image:' +
            backgrounds[theme.background] + ';background-size:' + (theme.background==='pattern' ? '12px 12px' : 'cover') +
            ';grid-template-rows:' + composition.rows.map(track => track === 'auto' ? track : 'minmax(0,' + track + 'fr)').join(' ') + '">' + body + '</div>';
    }


    window.CoverArtDirector = Object.freeze({version,coverTypesAssets,coverTypes, coverLayouts, coverBackgrounds, coverTitleStyles, numericCanvas, renderObjectHint, recommendCover, coverCopyBoxes, composeCover, recommendCoverAlternatives, reviseCover, resolveCoverComposition, renderRecommendedCover});
})();
