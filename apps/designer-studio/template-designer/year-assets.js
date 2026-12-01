(() => {
    'use strict';

    const assets = [
        {"id":"yr27_01","group":"Hero_Cover","file":"hero_2027_village_4x3.webp","width":1200,"height":896,"tags":["히어로","마을","가족","강아지","카페"],"description":"표지 2/3~3/4 차지용 2027 마을 파노라마"},
        {"id":"yr27_02","group":"Hero_Cover","file":"hero_2027_garden_1x1.webp","width":1024,"height":1024,"tags":["히어로","식물","화원","자연","들꽃"],"description":"표지 2/3~3/4 차지용 2027 보태니컬 가든"},
        {"id":"yr27_03","group":"Hero_Cover","file":"hero_2027_playground_4x3.webp","width":1200,"height":896,"tags":["히어로","액티비티","어린이","학교","반려동물"],"description":"표지 2/3~3/4 차지용 2027 액티비티 놀이터"},
        {"id":"yr27_04","group":"Hero_Cover","file":"hero_2027_4seasons_1x1.webp","width":1024,"height":1024,"tags":["히어로","사계절","봄","여름","가을","겨울"],"description":"표지 2/3~3/4 차지용 2027 사계절 포스터"},
        {"id":"yr27_05","group":"Multi_Use","file":"multi_2027_cat_dog_4x3.webp","width":1200,"height":896,"tags":["강아지","고양이","반려동물"],"description":"0 안 고양이와 7 위 강아지"},
        {"id":"yr27_06","group":"Multi_Use","file":"multi_2027_sheep_0_4x3.webp","width":1200,"height":896,"tags":["양의해","2027","어린이","범용"],"description":"0을 양 얼굴로 대체한 2027"},
        {"id":"yr27_07","group":"Multi_Use","file":"multi_2027_botanical_1x1.webp","width":1024,"height":1024,"tags":["식물","꽃","자연"],"description":"2x2 적층 식물 결합 2027"},
        {"id":"yr27_08","group":"Multi_Use","file":"multi_2027_paw_4x3.webp","width":1200,"height":896,"tags":["강아지","발바닥","산책"],"description":"0을 강아지 발바닥으로 치환한 2027"},
        {"id":"yr27_09","group":"Multi_Use","file":"multi_2027_coffee_4x3.webp","width":1200,"height":896,"tags":["음식","카페","커피","일상"],"description":"0이 라떼아트 커피잔인 2027"},
        {"id":"yr27_10","group":"Multi_Use","file":"multi_2027_sun_moon_1x1.webp","width":1024,"height":1024,"tags":["자연","사계절","해","달"],"description":"0이 해와 달·구름인 2x2 2027"},
        {"id":"yr27_11","group":"Multi_Use","file":"multi_2027_peeking_4x3.webp","width":1200,"height":896,"tags":["사람","어린이","친구","학교"],"description":"숫자 뒤에서 빼꼼 손 흔드는 아이들"},
        {"id":"yr27_12","group":"Multi_Use","file":"multi_2027_reading_1x1.webp","width":1024,"height":1024,"tags":["일상오브제","독서","비즈니스","사람"],"description":"2에 기대어 책 읽는 사람 2027"},
        {"id":"yr27_13","group":"Multi_Use","file":"multi_2027_oneline_4x3.webp","width":1200,"height":896,"tags":["강아지","산책","리드줄","원라인"],"description":"강아지 리드줄이 이어진 원라인 2027"},
        {"id":"yr27_14","group":"Multi_Use","file":"multi_2027_stamp_4x3.webp","width":1200,"height":896,"tags":["비즈니스","스탬프","다이어리","건축"],"description":"빈티지 스탬프 뱃지형 2027"},
        {"id":"yr27_15","group":"Multi_Use","file":"multi_2027_papercut_1x1.webp","width":1024,"height":1024,"tags":["도형","그림","컬러","페이퍼컷"],"description":"페이퍼컷 레이어 2x2 2027"},
        {"id":"yr27_16","group":"Multi_Use","file":"multi_2027_confetti_4x3.webp","width":1200,"height":896,"tags":["축제","기념일","파티","뒷표지"],"description":"별·리본 콘페티 축제형 2027"},
        {"id":"yr27_17","group":"Pure_Number","file":"pure_2027_3d_block_4x3.webp","width":1200,"height":896,"tags":["순수숫자","입체","모던"],"description":"입체 3D 블록 스팟컬러 2027"},
        {"id":"yr27_18","group":"Pure_Number","file":"pure_2027_half_slice_4x3.webp","width":1200,"height":896,"tags":["순수숫자","분할","에디토리얼"],"description":"하프 솔리드 슬라이스 분할 2027"},
        {"id":"yr27_19","group":"Pure_Number","file":"pure_2027_pattern_fill_1x1.webp","width":1024,"height":1024,"tags":["순수숫자","패턴","2x2"],"description":"패턴 인필 2x2 적층 2027"},
        {"id":"yr27_20","group":"Photo_Frame","file":"frame_2027_horizontal_mask_4x3.webp","width":1200,"height":896,"tags":["프레임","사진삽입","포토마스크"],"description":"가로 일렬 2027 내부 투명 포토 프레임","maskFile":"frame_2027_horizontal_mask_4x3-opening.webp"},
        {"id":"yr27_21","group":"Photo_Frame","file":"frame_2027_stacked_2x2_mask_1x1.webp","width":1024,"height":1024,"tags":["프레임","사진삽입","2x2","포토마스크"],"description":"2x2 적층 2027 내부 투명 포토 프레임","maskFile":"frame_2027_stacked_2x2_mask_1x1-opening.webp"},
        {"id":"yr27_22","group":"Photo_Frame","file":"frame_2027_circle_0_mask_4x3.webp","width":1200,"height":896,"tags":["프레임","사진삽입","원형액자"],"description":"0 자리에 사진을 넣는 원형 액자 프레임 2027","maskFile":"frame_2027_circle_0_mask_4x3-opening.webp"}
    ];
    const year = 2027;
    const directory = './template-designer/year-assets/';
    const aliases = {
        '고양이':'cat|kitty|냥이|반려묘', '강아지':'dog|puppy|댕댕이|반려견',
        '반려동물':'pet|pets', '가족':'family', '어린이':'kids|children|아이들',
        '학교':'school', '사계절':'four seasons|4 seasons', '식물':'botanical|plant|garden|정원',
        '꽃':'flowers?|floral', '커피':'coffee|cafe|café', '독서':'reading|book|책',
        '컬러':'colou?r|색상', '모던':'modern', '미니멀':'minimal', '축제':'festival|celebration'
    };

    function rank({displayYear = year, pageRole, query = '', width, height, photos = 0, yearOnly = false, frame = false, variation = false, assetId}) {
        if (Number(displayYear) !== year || !width || !height) return [];
        const cover = pageRole === 'cover';
        const large = cover && width >= 50 && height >= 29;
        const expanded = query.toLowerCase() + ' ' + Object.entries(aliases)
            .filter(([,pattern]) => pattern.split('|').some(term => /[가-힣]/.test(term)
                ? query.includes(term) : new RegExp('\\b(?:'+term+')\\b', 'i').test(query)))
            .map(([tag]) => tag).join(' ');
        return assets.flatMap(asset => {
            const themeScore = asset.tags.filter(tag => !['2027','히어로','범용','순수숫자','뒷표지'].includes(tag) && expanded.includes(tag)).length;
            const group = asset.group;
            const selected = asset.id === assetId;
            if (asset.maskFile ? !(large && photos > 0 && frame)
                : group === 'Hero_Cover' ? !(large && photos === 0 && !yearOnly && (themeScore || selected))
                : group === 'Multi_Use' ? (yearOnly || !(themeScore || selected))
                : !(yearOnly || large || variation || themeScore)) return [];
            const fit = Math.abs(Math.log(asset.width / asset.height / (4/3 * width / height)));
            return [{asset, score:themeScore * 4 + (asset.maskFile ? 20 : group === 'Hero_Cover' ? 2 : 0) - fit}];
        }).sort((a,b) => b.score-a.score).map(({asset}) => asset);
    }

    function coverChoices(design, query, variation = false, assetId) {
        const slot = design?.wireframe?.slots.find(slot => slot.role === 'year');
        if (!slot || slot.hPct < 14 || slot.wPct < 20) return [];
        const explicitTypography = /윤곽선|테두리만|글꼴|폰트형|스플릿\s*플랩|outline|split flap/i.test(query);
        if (explicitTypography || design.yearArt?.preferences?.form === 'font') return [];
        return rank({pageRole:'cover',query,width:slot.wPct,height:slot.hPct,photos:design.photos,
            yearOnly:!!design.yearOnly,frame:design.yearFill === 'photo' || assets.some(asset => asset.id === design.yearImageId && asset.maskFile) || /포토\s*(마스크|프레임)|연도.{0,12}사진\s*(삽입|넣)|photo\s*mask/i.test(query),variation,assetId});
    }

    function forCover(design, query = '') {
        if (design?.yearImageId === null) return null;
        if (design?.typographyPreset==='album-art' && design.yearImageId) {
            const asset = assets.find(entry=>entry.id===design.yearImageId && !entry.maskFile);
            if (asset) return asset;
        }
        const choices = coverChoices(design,query,!!design?.yearImageId,design?.yearImageId);
        return design?.yearImageId ? choices.find(asset => asset.id === design.yearImageId) ?? choices[0] : choices[0];
    }

    function forPage(draft, page, composition) {
        const query = [draft.title,draft.description].filter(Boolean).join(' ');
        if (Number(draft.year ?? year) !== year) return null;
        if (page.role === 'cover') return forCover(draft.cover?.cover_design,query);
        if (page.role==='back-cover' && window.VisualStylist?.typographyFor(draft.cover?.cover_design)) return null;
        const {arrangement} = composition;
        const boxes = {'number-annual':[92,68],'annual':[22,18],'scheduler':[22,18],
            'habit-annual':[22,18],'habit-month':[18,16],'habit-ending':[32,25],'ending':[32,25]};
        const box = boxes[arrangement];
        if (!box) return null;
        return rank({displayYear:draft.year ?? year,pageRole:page.role,query,width:box[0],height:box[1]})[0];
    }

    const source = name => window.DesignerYearImageFiles ? window.DesignerYearImageFiles[name] : directory + name;
    function render(asset, {frameContent = '', width = '100%', height = '100%', decorative = false} = {}) {
        const src = asset && source(asset.file);
        if (!src) return '';
        const mask = asset.maskFile && source(asset.maskFile);
        const photo = mask && frameContent ? `<span class="absolute inset-0" style="mask:url('${mask}') center / 100% 100% no-repeat">${frameContent}</span>` : '';
        return `<span data-year-image="${asset.id}" class="relative inline-grid align-middle place-items-center" style="width:${width};height:${height};max-width:100%;container-type:size">
            <span class="relative block" style="width:min(100cqw, calc(100cqh * ${asset.width / asset.height}));aspect-ratio:${asset.width}/${asset.height}">
                ${photo}<img class="relative block w-full h-full object-contain" src="${src}" alt="${decorative ? '' : year}" decoding="async" data-year-artwork>
            </span><span hidden data-year-text>${decorative ? '' : year}</span>
        </span>`;
    }

    function describe(asset) {
        return asset && {id:asset.id, year, file:asset.file, group:asset.group, width:asset.width,height:asset.height,
            ...(asset.maskFile ? {maskFile:asset.maskFile,photoSlots:1} : {})};
    }

    if (typeof document !== 'undefined') document.addEventListener('error', event => {
        if (!event.target?.hasAttribute?.('data-year-artwork')) return;
        const wrapper = event.target.closest('[data-year-image]');
        event.target.parentElement.remove();
        wrapper.querySelector('[data-year-text]').hidden = false;
    },true);
    window.DesignerYearAssets = Object.freeze({rank,coverChoices,forCover,forPage,render,describe});
})();
