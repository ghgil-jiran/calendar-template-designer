(() => {
    'use strict';

    const assets = [
        ["prev_people1_family3_4x3.webp", "4:3", ["사람 1", "가족", "부모", "아이", "3명", "나들이"]],
        ["prev_people1_couple_1x1.webp", "1:1", ["사람 1", "연인", "커플", "데이트", "사랑", "커피"]],
        ["prev_people1_teens_bball_3x4.webp", "3:4", ["사람 1", "친구", "우정", "청소년", "농구", "스포츠"]],
        ["prev_people2_kid_park_4x3.webp", "4:3", ["사람 2", "어린아이", "공원", "놀이", "성장"]],
        ["prev_people2_baby_sofa_1x1.webp", "1:1", ["사람 2", "영유아", "아기", "1살", "육아", "집"]],
        ["prev_people2_toddlers2_3x4.webp", "3:4", ["사람 2", "유아", "2살", "형제", "자매", "블록"]],
        ["prev_dog_park_group_4x3.webp", "4:3", ["강아지", "강아지", "반려견", "공원", "여러마리"]],
        ["prev_dog_sleeping_1x1.webp", "1:1", ["강아지", "강아지", "낮잠", "휴식", "반려견"]],
        ["prev_dog_two_owner_3x4.webp", "3:4", ["강아지", "강아지", "산책", "사람", "두마리"]],
        ["prev_cat_row_group_1x1.webp", "1:1", ["고양이", "고양이", "여러마리", "반려묘"]],
        ["prev_cat_sofa_sleep_3x4.webp", "3:4", ["고양이", "고양이", "소파", "낮잠", "집"]],
        ["prev_cat_mom_kittens_4x3.webp", "4:3", ["고양이", "고양이", "어미", "새끼", "가족", "산책"]],
        ["prev_shape_geometric_stack_1x1.webp", "1:1", ["도형", "도형", "기하학", "미니멀", "컬러"]],
        ["prev_shape_wave_blocks_4x3.webp", "4:3", ["도형", "도형", "물결", "패턴", "리듬", "디자인"]],
        ["prev_shape_mobile_3x4.webp", "3:4", ["도형", "도형", "모빌", "인테리어", "추상"]],
        ["prev_art_painter_easel_3x4.webp", "3:4", ["그림", "그림", "화가", "이젤", "창작", "예술"]],
        ["prev_art_palette_brushes_4x3.webp", "4:3", ["그림", "그림", "팔레트", "붓", "미술", "컬러"]],
        ["prev_art_framed_canvas_1x1.webp", "1:1", ["그림", "그림", "액자", "풍경화", "전시"]],
        ["prev_nature_mountains_4x3.webp", "4:3", ["자연", "자연", "산", "구름", "풍경", "등산"]],
        ["prev_nature_sea_sailboat_1x1.webp", "1:1", ["자연", "자연", "바다", "수평선", "배", "여름"]],
        ["prev_nature_forest_path_3x4.webp", "3:4", ["자연", "자연", "숲", "나무", "산책길", "초록"]],
        ["prev_env_city_street_4x3.webp", "4:3", ["환경", "환경", "도시", "건물", "거리", "카페"]],
        ["prev_env_countryside_1x1.webp", "1:1", ["환경", "환경", "시골", "마을", "들판", "평화"]],
        ["prev_env_alley_lamp_3x4.webp", "3:4", ["환경", "환경", "골목", "가로등", "벤치", "저녁"]],
        ["prev_act_hiking_3x4.webp", "3:4", ["Activity", "액티비티", "등산", "산", "건강", "도전"]],
        ["prev_act_running_bike_4x3.webp", "4:3", ["Activity", "액티비티", "러닝", "자전거", "운동", "공원"]],
        ["prev_act_fishing_1x1.webp", "1:1", ["Activity", "액티비티", "낚시", "강", "여유", "취미"]],
        ["prev_season_spring_bench_4x3.webp", "4:3", ["사계절", "사계절", "봄", "벚꽃", "벤치", "3월", "4월"]],
        ["prev_season_summer_beach_1x1.webp", "1:1", ["사계절", "사계절", "여름", "해변", "파라솔", "7월", "8월"]],
        ["prev_season_autumn_walk_3x4.webp", "3:4", ["사계절", "사계절", "가을", "단풍", "스웨터", "10월", "11월"]],
        ["prev_season_winter_mug_1x1.webp", "1:1", ["사계절", "사계절", "겨울", "눈", "머그컵", "12월", "1월"]],
        ["prev_food_coffee_croissant_1x1.webp", "1:1", ["음식/카페", "음식", "카페", "커피", "빵", "여유"]],
        ["prev_food_dinner_table_4x3.webp", "4:3", ["음식/카페", "음식", "식탁", "가족", "저녁", "모임"]],
        ["prev_food_cake_candle_3x4.webp", "3:4", ["음식/카페", "음식", "디저트", "케이크", "기념일", "축하"]],
        ["prev_produce_fruit_basket_1x1.webp", "1:1", ["과일/채소", "과일", "바구니", "사과", "귤", "건강"]],
        ["prev_produce_veggie_stand_4x3.webp", "4:3", ["과일/채소", "채소", "마켓", "토마토", "당근", "요리"]],
        ["prev_produce_citrus_branch_3x4.webp", "3:4", ["과일/채소", "과일", "귤", "체리", "나뭇가지", "싱그러움"]],
        ["prev_plant_potted_window_1x1.webp", "1:1", ["식물/꽃/화원", "식물", "화분", "창가", "집", "초록"]],
        ["prev_plant_flower_shop_4x3.webp", "4:3", ["식물/꽃/화원", "화원", "꽃집", "화분", "꽃", "정원"]],
        ["prev_plant_vase_bouquet_3x4.webp", "3:4", ["식물/꽃/화원", "꽃", "화병", "부케", "인테리어"]],
        ["prev_obj_desk_book_4x3.webp", "4:3", ["일상 오브제", "오브제", "책", "안경", "기록", "자기계발"]],
        ["prev_obj_film_camera_1x1.webp", "1:1", ["일상 오브제", "오브제", "카메라", "사진", "추억", "기록"]],
        ["prev_obj_luggage_travel_3x4.webp", "3:4", ["일상 오브제", "오브제", "여행", "캐리어", "여권", "출발"]],
        ["prev_biz_clean_desk_4x3.webp", "4:3", ["비즈니스/건축", "비즈니스", "오피스", "노트북", "업무", "투자"]],
        ["prev_biz_arch_facade_3x4.webp", "3:4", ["비즈니스/건축", "건축", "아치", "빌딩", "모던", "디자인"]],
        ["prev_biz_meeting_1x1.webp", "1:1", ["비즈니스/건축", "비즈니스", "회의", "팀", "협업", "아이디어"]],
        ["prev_fest_fireworks_3x4.webp", "3:4", ["축제", "축제", "불꽃놀이", "밤", "새해", "축하"]],
        ["prev_fest_garden_party_4x3.webp", "4:3", ["축제", "축제", "파티", "가랜드", "플리마켓", "야외"]],
        ["prev_fest_birthday_hat_1x1.webp", "1:1", ["축제", "축제", "생일", "파티모자", "축하"]],
        ["prev_school_walk_4x3.webp", "4:3", ["학교/학교활동", "학교", "등교", "학생", "친구", "책가방"]],
        ["prev_school_classroom_1x1.webp", "1:1", ["학교/학교활동", "학교", "교실", "칠판", "책상", "공부"]],
        ["prev_school_field_day_3x4.webp", "3:4", ["학교/학교활동", "학교", "운동장", "체육", "달리기", "응원"]]
    ];
    const ratios = {'4:3':4/3,'1:1':1,'3:4':3/4};
    const aliases = {family:'가족',children:'아이',school:'학교',spring:'봄',summer:'여름',
        autumn:'가을',winter:'겨울',nature:'자연',coffee:'커피',travel:'여행',dog:'강아지',
        cat:'고양이',business:'비즈니스',flower:'꽃',food:'음식',objects:'오브제'};
    const directory = './template-designer/preview-assets/';
    const subjects = [
        {prefix:'prev_people2_', pattern:/아이(?!디어|콘|템|돌)|아기|어린이|영유아|육아|유아|첫돌|\b(children|child|kids?|bab(?:y|ies)|toddlers?)\b/i},
        {prefix:'prev_cat_', pattern:/고양이|냥이|반려묘|\b(cats?|kittens?)\b/i},
        {prefix:'prev_dog_', pattern:/강아지|반려견|댕댕이|\b(dogs?|pupp(?:y|ies))\b/i},
        {prefix:'prev_school_', pattern:/학교|학교생활|등교|학사|\bschool\b/i},
        {prefix:'prev_people1_family', pattern:/가족|\bfamily\b/i}
    ];
    const genericTags = new Set(['기록','사진','추억','성장','디자인','집']);

    function expand(value) {
        const words = String(value ?? '').toLowerCase();
        return words + ' ' + Object.entries(aliases).filter(([english]) =>
            new RegExp('\\b'+english+'\\b').test(words)).map(([,korean])=>korean).join(' ');
    }

    function select(query,ratio,index=0) {
        const {title,description,detail} = typeof query === 'string' ? {title:query} : (query ?? {});
        const theme = expand(title) + ' ' + expand(description);
        const scene = expand(detail);
        const primary = subjects.filter(subject => subject.pattern.test(title ?? ''));
        const relevant = primary.length ? primary : subjects.filter(subject => subject.pattern.test(description ?? ''));
        const target = Number.isFinite(ratio) && ratio > 0 ? ratio : 4/3;
        const distance = shape => Math.abs(Math.log(ratios[shape]/target));
        const format = Object.keys(ratios).sort((a,b)=>distance(a)-distance(b))[0];
        const fallback = directory + 'common-' + format.replace(':','x') + '.webp';
        const rank = (file,shape,tags) => {
            const thematic = [...new Set(tags)].filter(tag => !genericTags.has(tag) && theme.includes(tag.toLowerCase())).length;
            const contextual = [...new Set(tags)].filter(tag => !genericTags.has(tag) && scene.includes(tag.toLowerCase())).length;
            const subject = relevant.some(entry=>file.startsWith(entry.prefix));
            if (relevant.length ? !subject : !thematic && !contextual) return null;
            return {file,shape,score:thematic*2 + Math.min(2,contextual)*.35 - distance(shape)*5};
        };
        const ranked = assets.map(args=>rank(...args)).filter(Boolean).sort((a,b)=>b.score-a.score);
        const best = ranked[0];
        const alternatives = ranked.filter(asset=>asset.shape === best?.shape || asset.score >= best.score-1);
        const selected = alternatives[index % alternatives.length];
        return {fallback,matched:selected ? directory + selected.file : null};
    }

    function render(query,ratio,index) {
        const {fallback,matched} = select(query,ratio,index);
        const embedded = window.DesignerPreviewImageFiles;
        const source = path => embedded ? embedded[path.slice(directory.length)] : path;
        const image = (src, extra='') => `<img class="pointer-events-none absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" alt="" src="${src}" ${extra}>`;
        const common = source(fallback);
        const themed = matched && source(matched);
        return (common ? image(common) : '') + (themed ? image(themed,'data-preview-match') : '');
    }
    if (typeof document !== 'undefined') document.addEventListener('error', event => {
        if (event.target?.hasAttribute?.('data-preview-match')) event.target.remove();
    },true);

    window.DesignerPreviewAssets = Object.freeze({select,render});
})();
