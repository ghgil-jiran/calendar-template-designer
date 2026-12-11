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
        ['scheduler','월별 스케줄러'],
        ['4','프리셋 구성 1 · 숫자 중심 + 일 메모'],
        ['5','프리셋 구성 2 · 일일 기록표']
    ]);
    const monthBackUsesImages = layout => !['4','5','12','scheduler'].includes(layout);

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

    const themes = [
        ['child-growth','아이·육아·성장',/육아|성장 기록|돌잔치|아기|아이의|유모차/gi,['아이','아기','어린이'],'split','3','10'],
        ['family-home','가족·우리집',/가족|우리 집|온 가족|가정 행사/gi,['가족'],'full','2','12'],
        ['couple-anniversary','커플·웨딩·기념일',/커플|웨딩|연인|부부|결혼|데이트/gi,['커플','연인','웨딩'],'type','2','10'],
        ['pet-care','반려동물',/강아지|반려견|댕댕이|고양이|반려묘|냥이|반려동물|애완동물|\bdogs?\b|\bcats?\b/gi,['강아지','고양이','반려동물'],'illustration','1','9'],
        ['seasonal-travel','감성풍경·사계절여행',/여행|풍경|관광|목적지|여행지|명소/gi,['풍경','여행'],'full','4','2'],
        ['home-cafe','홈카페·디저트·식물',/홈카페|카페|디저트|커피|베이킹|레시피|찻잔/gi,['카페','디저트','음료'],'illustration','3','8'],
        ['modern-office','심플·모던오피스',/오피스|업무|분기 목표|우선순위|회의|프로젝트 일정/gi,[],'type','4','4'],
        ['lucky-characters','귀여운 캐릭터·응원행운',/캐릭터|마스코트|응원행운|소원|칭찬 기록/gi,['캐릭터'],'illustration','3','5'],
        ['school-class','학교·학급·유치원',/학교|학급|유치원|우리 반|학사|등교/gi,['학교','학생','유치원'],'split','1','3'],
        ['color-grid','디자인 달력',/숫자 중심|연도 단독|기하학|색면|타이포그래피|포스터형|조형/gi,['도형','기하','색면'],'numeric','5','11'],
        ['plant-observation','스페셜 테마 달력',/식물 관찰|식물도감|식물 도감|도판|관찰 일지|관찰 기록|도감|탐조|별자리|제철 식재료/gi,[],'illustration','2','10'],
        ['youth-daily','청춘·일상 기록',/청춘|청소년|일상 기록|이솔|해준|구름|보리|청춘 일상/gi,['친구','가족','연인'],'full','2','10'],
        ['korea-small-cities','한국 소도시 여행',/한국 소도시|소도시 여행|국내 소도시|강릉|전주|광양|경주|담양|서귀포|속초|통영|순천|단양|공주|양평/gi,['소도시','도시','여행'],'full','4','2'],
        ['city-illustration','도시 골목·카페 일러스트',/도시 일러스트|도시 스케치|카페 거리|도시 골목|건축 일러스트|도시 풍경/gi,['도시','건축','카페'],'full','4','2'],
        ['indoor-plants','실내 관엽식물',/실내 식물|실내식물|관엽식물|플랜테리어|식물 관찰|몬스테라|알로카시아|스킨답서스|극락조|테이블야자|아레카야자|고무나무|산세베리아|스투키|필레아|호야|아이비|금전수|아글라오네마|필로덴드론|싱고니움|드라세나|칼라테아|알로에 베라|켄챠야자/gi,['식물','잎','화분'],'illustration','2','10']
    ];

    const placeVocabulary = [
        {name:'시애틀', aliases:['시애틀','Seattle'], candidates:['스페이스 니들','커피 문화','비','스타벅스','기술기업','에메랄드 시티']},
        {name:'서울', aliases:['서울','Seoul'], candidates:['스카이라인','수변','골목','도시 야경']},
        {name:'부산', aliases:['부산','Busan'], candidates:['항구','해안','도시 야경']},
        {name:'제주', aliases:['제주','Jeju'], candidates:['해안','오름','숲']}
    ];
    const subjectVocabulary = [
        ['도시',/도시|스카이라인|도심|건축/i,['마천루','대중교통','거리','주거지','야경']],
        ['자연',/자연|숲|산과 바다/i,['숲','나무','산','바다','강']]
    ];

    function interpretTheme(title, description) {
        const input = [title,description].filter(Boolean).join(' ');
        const place = placeVocabulary.find(entry=>entry.aliases.some(alias=>input.toLowerCase().includes(alias.toLowerCase())));
        const subjects = subjectVocabulary.filter(([,pattern])=>pattern.test(input));
        const photo = /사진|photograph/i.test(input) && !/사진\s*없이|무사진|사진이?\s*아닌/.test(input);
        const expansions = [
            ...(place ? [{keyword:place.name,candidates:place.candidates}] : []),
            ...subjects.map(([keyword,,candidates])=>({keyword,candidates})),
            ...(photo ? [{keyword:'사진 중심',candidates:['넓은 전경','거리 디테일','계절에 따라 달라지는 빛과 날씨']}] : [])
        ];
        const photoCalendar = photo && Boolean(place || subjects.length);
        const direction = photoCalendar
            ? `${place ? place.name+'의 ' : ''}${subjects.map(([name])=>name).join('와 ') || '장소 풍경'}을 열두 달의 사진으로 보여주는 달력. 표지와 월별 지면에서 사진이 먼저 읽히도록 구성한다.`
            : input;
        const monthlySubjects = Array.from({length:12},(_,index)=>subjects.length ? subjects[index%subjects.length][0] : null);
        return {input,monthlySubjects,requirements:{place:place?.name,placeAliases:place?.aliases ?? [], subjects:subjects.map(([name])=>name),media:photo ? 'photo' : undefined},
            expansions,direction,styleDirection:photoCalendar ? '사진 중심 · 단색 여백' : '',themeHint:photoCalendar ? 'seasonal-travel' : undefined};
    }

    function classifyTheme(values, intent = interpretTheme(values.title, values.description)) {
        const title = values.title ?? '';
        const description = values.description ?? '';
        const text = title+' '+description;
        const registered = window.ThemeProfiles.registered.map(profile=>{
            const {coverType,front,back} = profile.defaults;
            return [profile.id,profile.label,null,profile.requiredSubjects,coverType,front,back];
        });
        const available = [...themes,...registered];
        const source = available.find(theme=>theme[0]===values.referenceThemeKey);
        const inferred = available.map(theme=>{
            const profile = window.ThemeProfiles.get(theme[0]);
            const hits = input => [...new Set([
                ...(theme[2] ? input.match(theme[2]) ?? [] : []),
                ...profile.coreKeywords.filter(keyword=>input.includes(keyword))
            ].map(value=>value.toLowerCase()))];
            const titleHits = hits(title);
            const descriptionHits = hits(description);
            const combined = new Set([...titleHits,...descriptionHits]);
            const fullLabel = !theme[2] && [title,description].some(input=>input.includes(profile.label));
            // New themes need positive evidence from more than one term unless named explicitly.
            const score = !theme[2] && !fullLabel && combined.size < 2 ? 0
                : titleHits.length*2+descriptionHits.length+(fullLabel ? 4 : 0);
            return {theme, score, evidence:[...combined,...(fullLabel ? [profile.label] : [])]};
        }).sort((a,b)=>b.score-a.score);
        const [first,second] = inferred;
        const inferredTheme = first.score && first.score>second.score ? first.theme : themes.find(theme=>theme[0]===intent.themeHint);
        const retained = source && (values.referenceThemeMode==='selected' || !inferredTheme || source===inferredTheme);
        const theme = retained ? source : inferredTheme;
        if (!theme) return {status:'unresolved', evidence:[], candidateKeys:inferred.filter(entry=>entry.score&&entry.score===first.score).map(entry=>entry.theme[0])};
        const [key,label,,subjects,coverType,front,back] = theme;
        const profile = window.ThemeProfiles.get(key);
        const {pageIntents, roleGuidance} = profile;
        const {insideFront,insideBack,palette} = profile.defaults ?? profile;
        const pets = [['강아지',/강아지|반려견|댕댕이|\bdogs?\b/i],['고양이',/고양이|반려묘|냥이|\bcats?\b/i]].filter(([,rx])=>rx.test(text)).map(([name])=>name);
        const requiredSubjects = key==='pet-care' && pets.length ? pets :
            key==='plant-observation' && /식물|도판|꽃|잎/.test(text) ? ['식물','꽃','잎'] : subjects;
        return {status:'classified',key,label,group:themes.includes(theme) && themes.indexOf(theme)<9 ? 'main' : 'expansion',
            origin:retained ? values.referenceThemeMode : 'inferred', evidence:inferred.find(row=>row.theme===theme).evidence,
            requiredSubjects, profile:{id:profile.id,version:profile.version},
            requests:{cover:{coverType,guidance:roleGuidance.cover,pageIntent:pageIntents.cover,
                    assetBundle:window.ThemeCreatorAssetBundles2027?.[key]?.id ?? null},
                layout:{front,back,requiredSubjects,insideFront,insideBack,
                    guidance:roleGuidance.layout,pageIntents,assetHints:profile.expandedKeywords,
                    assetBundle:window.ThemeCreatorAssetBundles2027?.[key]?.id ?? null,
                    assetBundleStatus:window.ThemeCreatorAssetBundles2027?.[key]?.status ?? null,
                    assetRules:key==='indoor-plants' ? {primarySubjectOnly:true,excludeTags:['튤립','데이지','부케','꽃다발','꽃집','들꽃']} :
                        key==='youth-daily' ? {preferredCategory:'사람 1'} :
                        key==='korea-small-cities' ? {preferredCategory:'05_감성풍경_사계절여행'} :
                        key==='city-illustration' ? {preferredCategory:'환경'} : {}},
                copy:{themeLabel:label,direction:description,guidance:roleGuidance.copy,pageIntents},
                style:{themeLabel:label,guidance:roleGuidance.style,palette,monthBackStyle:['4','12'].includes(back) ? 'planner' : back==='5' ? 'motifs' : back==='11' ? 'blocks' : 'editorial'}}};
    }

    function coverYearFormat(values) {
        if (['year-only','year-calendar'].includes(values.coverYearFormat)) return values.coverYearFormat;
        const instruction = [values.title,values.description,values.direction].filter(Boolean).join(' ');
        return /(?:연도|숫자)\s*(?:만|로만|외에는\s*없이)|calendar\s*(?:없이|생략|빼)/i.test(instruction)
            ? 'year-only' : 'year-calendar';
    }

    function refineDraft(draft, feedback) {
        const request = String(feedback ?? '').trim().slice(0,600);
        if (!request) throw new Error('큐레이터에게 전달할 추가 요청을 입력해 주세요.');
        const previous = draft.theme_brief?.options ?? {};
        const originalDescription = String(previous.description ?? draft.description ?? '');
        const description = [originalDescription, request].filter(Boolean).join(' · ');
        const values = {
            ...previous, title:draft.title, description, userPreference:request,
            referenceThemeKey:draft.theme_classification?.key ?? '',
            referenceThemeMode:'selected'
        };
        const brief = createBrief(values);
        const profile = window.ThemeProfiles.get(brief.classification?.key);
        const pageIntents = {...(profile?.pageIntents ?? {})};
        const roleGuidance = {...(profile?.roleGuidance ?? {})};
        const stopWords = new Set(['실제','보다','사진보다','중심으로','정보는','월별로','짧게','표시해줘','해줘','해주세요','하고','으로','에서','및','더','좀','매우','또한']);
        const knownWords = new Set([...(profile?.coreKeywords ?? []),...(profile?.expandedKeywords ?? [])]);
        const additionalKeywords = [...new Set(request.replace(/[.!?~]/g,'').split(/[\s,，、·/]+/).map(word=>word.trim()).filter(word=>word.length>1 && word.length<20 && !stopWords.has(word) && ![...knownWords].some(known=>known.includes(word)||word.includes(known))))].slice(0,12);
        const classification = brief.classification ? {
            ...brief.classification,
            requests:{
                ...brief.classification.requests,
                cover:{...brief.classification.requests.cover,guidance:[brief.classification.requests.cover.guidance,request].filter(Boolean).join(' · '),userRequest:request},
                layout:{...brief.classification.requests.layout,guidance:[brief.classification.requests.layout.guidance,request].filter(Boolean).join(' · '),
                    pageIntents:Object.fromEntries(Object.entries(brief.classification.requests.layout.pageIntents??{}).map(([key,value])=>[key,[value,request].filter(Boolean).join(' · ')])),
                    userRequest:request},
                copy:{...brief.classification.requests.copy,guidance:[brief.classification.requests.copy.guidance,request].filter(Boolean).join(' · '),userRequest:request},
                style:{...brief.classification.requests.style,guidance:[brief.classification.requests.style.guidance,request].filter(Boolean).join(' · '),userRequest:request}
            }
        } : brief.classification;
        const months = (draft.months ?? []).map((month,index) => ({
            ...month,
            prompt_subject:[month.prompt_subject,brief.monthlyDirections[index],request].filter(Boolean).join(' · ')
        }));
        return {
            ...draft,
            description:originalDescription,
            theme_brief:{
                ...brief,
                options:{...values,description:originalDescription},
                originalDescription,
                curatorFeedback:request,
                additionalKeywords,
                pageIntents,
                roleGuidance
            },
            theme_classification:classification,
            cover:{
                ...draft.cover,
                prompt_subject:[draft.cover?.prompt_subject,roleGuidance.cover,request].filter(Boolean).join(' · ')
            },
            months
        };
    }

    function createBrief(values) {
        const {title, description, preset, language} = values;
        const intent = interpretTheme(title,description);
        const classification = classifyTheme(values,intent);
        const profile = window.ThemeProfiles.get(classification.key);
        const directions = intent.requirements.subjects.length>1 && intent.requirements.media==='photo'
            ? monthlyDirections.map((direction,index)=>`${intent.requirements.place ?? ''} ${intent.requirements.subjects[index%intent.requirements.subjects.length]} 사진 · ${direction}`.trim())
            : profile ? monthlyDirections.map((direction,index)=>`${profile.expandedKeywords[index]} · ${direction}`) : [...monthlyDirections];
        return {
            theme: {title:title.trim(), description:description.trim(), preset:preset || null},
            canvas: {year:2027, totalPages, aspectRatio:[4,3]},
            language: language ?? null,
            classification, intent,
            monthlyDirections: directions,
            coverYearFormat:coverYearFormat(values),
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

    function proposeProfile(draft) {
        const intent = draft.theme_brief?.intent ?? interpretTheme(draft.title,draft.description);
        const cityTravel = intent.requirements.place && intent.requirements.media==='photo' &&
            intent.requirements.subjects.includes('도시') && intent.requirements.subjects.includes('자연');
        const layout = draft.draft_layout;
        const inherited = window.ThemeProfiles.get(draft.theme_classification?.key);
        const defaults = {coverType:draft.cover?.cover_design?.type ?? 'split',front:layout.month_front,
            back:layout.month_back,insideFront:layout.inside_front,insideBack:layout.inside_back,
            palette:inherited?.defaults?.palette ?? inherited?.palette ?? 'neutral'};
        if (!cityTravel) return {label:'',description:'',coreKeywords:[],expandedKeywords:[],requiredSubjects:[],
            pageIntents:{...inherited?.pageIntents},roleGuidance:{...inherited?.roleGuidance},defaults};
        return {
            label:'도시·여행',
            description:'한 도시의 거리와 건축, 주변 자연을 열두 달의 사진으로 보여주는 여행 달력.',
            coreKeywords:['도시','자연','도시 여행','도시 사진','스카이라인','도시와 자연'],
            expandedKeywords:['거리','골목','광장','마천루','대중교통','시장','카페 거리','항구','공원','수변','전망대',
                '보행로','숲길','산책로','해안선','호수','강변','도심 야경','새벽 안개','우천 풍경','해질녘','계절의 빛'],
            requiredSubjects:['도시','자연','풍경'],
            pageIntents:{cover:'도시의 정체성이 드러나는 전경 사진', 'inside-front':'여행 동선과 방문하고 싶은 장소',
                'month-front':'다음 방문 계획과 주요 일정','month-back':'계절에 맞는 도시와 자연의 사진 및 날짜 띠',
                'inside-back':'다시 가고 싶은 장소를 기록','back-cover':'도시 여행의 여운을 남기는 사진 또는 문구'},
            roleGuidance:{cover:'장소를 알아볼 수 있는 전경 사진에 시선이 먼저 닿게 구성',
                layout:'도시와 자연 장면을 번갈아 쓰고 명시된 장소는 태그로 확인',
                style:'사진을 살리는 단색 여백과 읽기 쉬운 날짜 대비',copy:'장소와 빛, 날씨의 감각을 짧은 문장으로 기록'},
            defaults:{...defaults,coverType:'full',front:'4',back:'2',insideFront:'annual',insideBack:'scheduler',palette:'neutral'}
        };
    }

    const profileOptions = () => [...themes.map(([id,label])=>({id,label})),
        ...window.ThemeProfiles.registered.map(({id,label})=>({id,label}))];

    window.ThemeCurator = Object.freeze({refineDraft,profileOptions, createBrief,coverYearFormat, classifyTheme, proposeProfile, describeCoverDirection, describeParticipation, planPages, monthBackOptions, monthBackUsesImages, designerPresets, monthlyDirections:Object.freeze(monthlyDirections)});
})();
