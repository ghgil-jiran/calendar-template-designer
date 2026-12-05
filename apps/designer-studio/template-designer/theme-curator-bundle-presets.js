(() => {
    'use strict';
    const original = window.DesignerThemePresets2027;
    const bundles = window.ThemeCreatorAssetBundles2027 ?? {};
    if (!original?.create || !window.ACDLDesignerOrchestrator) return;
    const collection = [
        {
            id:'theme-bundle-youth-daily', key:'youth-daily', category:'청춘·일상 기록',
            title:'우리의 청춘, 열두 장면',
            description:'이솔과 해준, 반려동물이 함께 보내는 사계절의 일상을 월별 일러스트와 짧은 기록으로 담는 달력.',
            subtitle:'평범한 하루가 오래 남는 장면이 되도록',
            coverType:'full', coverCount:1, archetype:'full_bleed_overlay',
            insideFront:'scheduler', insideBack:'scheduler', front:'2', back:'10', imageCount:1,
            style:'editorial', paper:'#F4F0E8', accent:'#58736B',
            requiredSubjects:['친구','가족','연인'],
            monthly:[
                ['겨울 창가의 새해 다이어리','올해 함께 해보고 싶은 일을 한 가지 적어요.'],
                ['눈길을 걷는 오후','함께 걸었던 길과 대화를 남겨요.'],
                ['새봄 자전거 가로수길','처음 가보고 싶은 길을 표시해요.'],
                ['벚꽃 아래 공원 벤치','잠시 멈춰 바라본 풍경을 적어요.'],
                ['초록 공원 피크닉','함께 나누고 싶은 간식과 약속을 적어요.'],
                ['비 오는 날의 수국','비 오는 날 좋아하는 장소를 기록해요.'],
                ['여름 바다와 등대','다음 휴일에 가고 싶은 곳을 골라요.'],
                ['카페 테라스의 여름','오래 머물고 싶은 카페를 적어요.'],
                ['동네 독립서점','다시 읽고 싶은 책 한 권을 남겨요.'],
                ['가을 공원의 배드민턴','함께 움직인 시간을 기록해요.'],
                ['강변 노을과 이어폰','오늘의 기분을 노래 한 곡으로 남겨요.'],
                ['겨울밤 가로등 아래','올해 가장 기억에 남는 하루를 골라요.']
            ]
        },
        {
            id:'theme-bundle-korea-small-cities', key:'korea-small-cities', category:'한국 소도시 여행',
            title:'이솔·해준의 한국 소도시 여행 12선',
            description:'강릉부터 양평까지 한국의 소도시 열두 곳을 여행하며 명소와 지역 음식, 계절의 풍경을 기록하는 달력.',
            subtitle:'익숙한 나라에서 새롭게 만나는 열두 도시',
            coverType:'full', coverCount:1, archetype:'full_bleed_overlay',
            insideFront:'annual', insideBack:'scheduler', front:'4', back:'2', imageCount:1,
            style:'editorial', paper:'#F3F0E8', accent:'#4D655F',
            requiredSubjects:['풍경','도시','여행'],
            monthly:[
                ['강릉 · 겨울 동해와 커피','안목해변과 경포호에서 남기고 싶은 장면을 적어요.'],
                ['전주 · 눈 내린 한옥 골목','한옥마을에서 맛보고 싶은 음식을 골라요.'],
                ['광양 · 섬진강 매화마을','봄꽃이 가장 아름다운 산책길을 표시해요.'],
                ['경주 · 오래된 도시의 봄','다시 걷고 싶은 유적과 골목을 적어요.'],
                ['담양 · 대숲의 초록','대나무 숲에서 쉬어 갈 시간을 정해요.'],
                ['서귀포 · 바람이 머무는 해안','바닷길과 오름 중 가고 싶은 곳을 골라요.'],
                ['속초 · 여름 바다와 산','바다와 산을 함께 즐길 일정을 적어요.'],
                ['통영 · 항구와 골목','항구에서 맛보고 싶은 지역 음식을 남겨요.'],
                ['순천 · 정원과 강변','천천히 걷고 싶은 정원 길을 표시해요.'],
                ['단양 · 산과 강의 풍경','전망대와 강변에서 볼 풍경을 골라요.'],
                ['공주 · 금강과 오래된 거리','다시 보고 싶은 역사 공간을 적어요.'],
                ['양평 · 강변의 겨울','올해 가장 좋았던 여행 장면을 정리해요.']
            ]
        },
        {
            id:'theme-bundle-indoor-plants', key:'indoor-plants', category:'실내 관엽식물',
            title:'창가의 초록, 스무 가지 관엽식물',
            description:'실내 관엽식물 20종을 월별 2~3종씩 소개하고, 빛·물주기·난이도와 관찰 기록을 함께 담는 식물 달력.',
            subtitle:'매일 마주하는 잎의 모양과 자라는 시간',
            coverType:'illustration', coverCount:0, archetype:'symbol_year_merge',
            insideFront:'scheduler', insideBack:'scheduler', front:'2', back:'10', imageCount:3,
            style:'editorial', paper:'#F3F4E8', accent:'#55704C',
            requiredSubjects:['식물','잎','화분'],
            monthly:[
                ['몬스테라 · 알로카시아 · 스킨답서스','잎의 갈라짐과 무늬, 새잎의 변화를 관찰해요.'],
                ['극락조 · 테이블야자 · 아레카야자','잎이 뻗는 방향과 수형을 비교해요.'],
                ['고무나무 · 산세베리아','잎의 두께와 표면 광택을 기록해요.'],
                ['스투키 · 필레아 페페로미오이데스 · 호야','잎의 모양과 새순이 나오는 자리를 살펴요.'],
                ['아이비 · 금전수 · 아글라오네마','덩굴과 줄기, 잎 무늬의 차이를 기록해요.'],
                ['필로덴드론 · 싱고니움','잎 모양이 달라지는 모습을 관찰해요.'],
                ['드라세나 · 칼라테아 · 알로에 베라','빛과 습도에 따른 잎의 변화를 살펴요.'],
                ['켄챠야자 · 몬스테라','큰 잎과 가는 잎의 수형을 비교해요.'],
                ['알로카시아 · 필레아','잎맥과 잎 가장자리의 특징을 그려요.'],
                ['스킨답서스 · 호야 · 아이비','덩굴이 뻗는 방향과 길이를 기록해요.'],
                ['고무나무 · 금전수','새잎이 돋는 시기와 줄기 상태를 살펴요.'],
                ['산세베리아 · 스투키 · 테이블야자','한 해의 관리 기록과 다음 해 계획을 정리해요.']
            ]
        }
    ];
    function create(referenceMonths, normalizeHabitRows) {
        const engine = window.ACDLDesignerOrchestrator;
        return collection.map(entry => {
            const options = {
                title:entry.title, description:entry.description, coverSubtitle:entry.subtitle,
                coverType:entry.coverType, coverCount:entry.coverCount, coverArchetype:entry.archetype,
                insideFront:entry.insideFront, insideBack:entry.insideBack,
                front:entry.front, back:entry.back, imageCount:entry.imageCount,
                imageCountMax:4, imageCountMode:'fixed',
                referenceThemeKey:entry.key, referenceThemeMode:'selected',
                language:'ko', direction:entry.description
            };
            const draft = engine.generateDraft(engine.createContext(options),entry.id,referenceMonths,normalizeHabitRows);
            const bundle = bundles[entry.key] ?? {};
            const prepared = engine.prepareDraft({
                ...draft,
                preset_registered:true,
                preset_category:entry.category,
                target_type:entry.category,
                global_style_lock:{...draft.global_style_lock,paper_bg:entry.paper},
                theme_brief:{
                    ...draft.theme_brief,
                    requiredSubjects:entry.requiredSubjects,
                    direction:entry.description,
                    sourceAssetBundle:entry.key,
                    sourceAssetManifest:bundle.manifestFile ?? null,
                    sourceAssetStatus:bundle.status ?? 'asset-bundle-not-found',
                    sourceAssetCoverage:bundle.coverage ?? null,
                    assetReuseAllowed:entry.key==='indoor-plants'
                },
                cover:{...draft.cover,prompt_subject:entry.description,sourceAssetFiles:bundle.cover ?? []},
                month_back_design:{...draft.month_back_design,style:entry.style},
                months:draft.months.map((month,index)=>{
                    const [heading,record]=entry.monthly[index];
                    const sourceAssetFiles = bundle.monthly?.[index] ?? [];
                    return {...month,theme_text:heading,front_text:heading,back_text:record,
                        copy_keyword:heading,prompt_subject:heading+' · '+entry.description,
                        sourceAssetBundle:entry.key,sourceAssetFiles};
                })
            });
            return prepared;
        });
    }
    window.DesignerThemePresets2027 = Object.freeze({
        ...original,
        create(referenceMonths, normalizeHabitRows) {
            return [...original.create(referenceMonths, normalizeHabitRows), ...create(referenceMonths, normalizeHabitRows)];
        }
    });
})();
