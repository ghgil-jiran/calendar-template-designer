(() => {
    'use strict';

    const totalPages = 28;
    const monthlyDirections = [
        '새해의 시작과 첫인상', '겨울의 끝과 다음 계절의 기대', '봄의 시작과 새로운 일상',
        '봄의 변화와 발견', '초록이 짙어지는 계절', '상반기를 돌아보는 여유',
        '한여름의 활기', '여름의 쉼과 여운', '가을의 시작과 새로운 리듬',
        '가을의 깊이와 수확', '한 해를 돌아보는 기록', '한 해의 마무리와 다음 해의 기대'
    ];

    const monthBackOptions = Object.freeze([
        ['1','왼쪽(고정) 이미지 + 메모'],
        ['6','오른쪽(고정) 이미지 + 메모'],
        ['8','왼쪽·오른쪽(월별 교차) 이미지 + 메모'],
        ['3','왼쪽 이미지 + 메모 + 미니 월력'],
        ['7','오른쪽 이미지 + 메모 + 미니 월력'],
        ['9','왼쪽·오른쪽(월별 교차) 이미지 + 메모 + 미니 월력'],
        ['2','상단 이미지 + 하단 띠 월력'],
        ['10','이미지 + 텍스트 박스'],
        ['11','이미지'],
        ['12','월간 플래너'],
        ['4','프리셋 구성 1 · 숫자 중심 + 일 메모'],
        ['5','프리셋 구성 2 · 일일 기록표']
    ]);
    const monthBackUsesImages = layout => !['4','5','12'].includes(layout);

    function planPages(values, id) {
        const preset = designerPresets[values.preset]?.layout ?? {};
        const insideFront = values.insideFront === 'auto'
            ? (values.insideBack === 'annual' ? 'scheduler' : values.insideBack === 'scheduler' ? 'annual' : preset.insideFront ?? 'annual')
            : values.insideFront;
        const insideBack = values.insideBack === 'auto' ? (insideFront === 'annual' ? 'scheduler' : 'annual') : values.insideBack;
        const front = values.front === 'auto' ? preset.front ?? '1' : values.front;
        const back = values.back === 'auto' ? preset.back ?? '1' : values.back;
        const imageCountMax = values.imageCountMax === 10 ? 10 : 4;
        const noImages = !monthBackUsesImages(back);
        const imageCount = noImages ? 0 : (back === '1' && imageCountMax === 4) || values.imageCount === 'auto' ? 1 : Number(values.imageCount);
        const imageCountMode = imageCount > 0 && !(back === '1' && imageCountMax === 4) && imageCount < imageCountMax && values.imageCountMode === 'random-plus' ? 'random-plus' : 'fixed';
        if (!values.title.trim() || !['annual','scheduler','photo','family-timeline'].includes(insideFront) || !['annual','scheduler','photo','family-timeline'].includes(insideBack)
            || !['1','2','3','4','5'].includes(front) || !monthBackOptions.some(([id]) => id === back)
            || !Number.isInteger(imageCount) || imageCount < (noImages ? 0 : 1) || imageCount > imageCountMax) {
            throw new Error('제목과 면 구성을 확인해 주세요.');
        }
        const imageCounts = Array.from({length:12}, (_,index) =>
            imageCountMode === 'random-plus' ? imageCount + index % (imageCountMax + 1 - imageCount) : imageCount);
        if (imageCountMode === 'random-plus') {
            // Shuffle deterministically so editing, reopening, and exporting retain the same counts.
            let seed = Array.from(id).reduce((hash, char) => Math.imul(hash ^ char.codePointAt(0),16777619),2166136261);
            for (let i = imageCounts.length - 1; i > 0; i--) {
                seed = Math.imul(seed,1664525) + 1013904223 | 0;
                const j = (seed >>> 0) % (i + 1);
                [imageCounts[i],imageCounts[j]] = [imageCounts[j],imageCounts[i]];
            }
        }
        const insideOptions = (kind, side) => {
            if (kind === 'photo') return {image_count:1};
            if (kind !== 'family-timeline') return {};
            const count = (value,min,max,fallback) =>
                Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max ? Number(value) : fallback;
            return {generation_count:count(values[side+'Generations'],2,6,4),
                record_count:count(values[side+'Records'],4,7,5)};
        };
        const pages = [{ number: 1, role: 'cover' }, { number: 2, role: 'inside-front', layout: insideFront, ...insideOptions(insideFront,'insideFront') },
            ...imageCounts.flatMap((count, index) => {
                const month = index + 1;
                return [
                    { number: month * 2 + 1, role: 'month-front', month, layout: front, image_count: front === '3' ? 1 : 0 },
                    { number: month * 2 + 2, role: 'month-back', month, layout: back, image_count: count }
                ];
            }),
            { number: totalPages - 1, role: 'inside-back', layout: insideBack, ...insideOptions(insideBack,'insideBack') }, { number: totalPages, role: 'back-cover' }];
        return {pages, imageCounts, imageCount, imageCountMode, imageCountMax, insideFront, insideBack, front, back};
    }

    const designerPresets = Object.freeze({
        numbers:{title:'숫자로 표현하는 디자인 달력',layout:{coverType:'numeric',insideFront:'scheduler',front:'5',back:'4'}},
        habits:{title:'하루하루 체크하기',layout:{coverType:'illustration',insideFront:'scheduler',front:'2',back:'5'}}
    });

    function createBrief(values) {
        const {title, description, preset, language} = values;
        return {
            theme: {title:title.trim(), description:description.trim(), preset:preset || null},
            canvas: {year:2027, totalPages, aspectRatio:[4,3]},
            language: language ?? null,
            monthlyDirections: [...monthlyDirections],
            options: {...values}
        };
    }

    function describeCoverDirection(brief, photos) {
        return photos ? `${brief} · 제목을 놓을 여백이 있는 대표 장면`
            : `${brief} · 테마의 색과 상징을 단순한 형태로 표현한 그래픽`;
    }

    function describeParticipation(draft) {
        const layout = draft.draft_layout;
        const pagePlan = layout.pages;
        return {
            coverDirection:{coverPhotoSlots:draft.cover?.photo_slots ?? 0, assetDirectionNote:describeCoverDirection(draft.title, draft.cover?.photo_slots)},
            pageChoices:{
                insideFront:layout.inside_front, insideBack:layout.inside_back,
                monthlyFront:layout.month_front, monthlyBack:layout.month_back,
                backImageCount:layout.image_count, backImageCountMode:layout.image_count_mode,
                backImageCountMax:layout.image_count_max ?? 4,
                monthlyBackImageCounts:pagePlan.filter(page => page.role === 'month-back').map(page => page.image_count)
            },
            hasUserPhoto: Boolean(draft.cover?.photo_slots || pagePlan.some(page => page.image_count > 0)),
            backPagePurpose: ({'5':'habit_tracker','11':'image','12':'monthly_planner'})[draft.draft_layout.month_back] ?? 'free_memo',
            monthlyPlan: monthlyDirections.map((crossKeyword, index) => ({month:index + 1, crossKeyword, assetHint:`${draft.title} · ${crossKeyword}를 보여주는 장면`}))
        };
    }

    window.ThemeCurator = Object.freeze({createBrief, describeCoverDirection, describeParticipation, planPages, monthBackOptions, monthBackUsesImages, designerPresets, monthlyDirections:Object.freeze(monthlyDirections)});
})();
