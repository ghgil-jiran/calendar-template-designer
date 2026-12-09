(() => {
    'use strict';

    const assets = [
        ["prev_people1_family3_4x3.webp", "4:3", ["사람 1", "가족", "부모", "아이", "3명", "나들이"]],
        ["prev_people1_couple_1x1.webp", "1:1", ["사람 1", "연인", "커플", "데이트", "사랑", "커피"]],
        ["prev_people1_teens_bball_3x4.webp", "3:4", ["사람 1", "친구", "우정", "청소년", "농구", "스포츠"]],
        ["prev_people2_kid_park_4x3.webp", "4:3", ["아이", "사람 2", "어린아이", "공원", "놀이", "성장"]],
        ["prev_people2_baby_sofa_1x1.webp", "1:1", ["아이", "사람 2", "영유아", "아기", "1살", "육아", "집"]],
        ["prev_people2_toddlers2_3x4.webp", "3:4", ["아이", "사람 2", "유아", "2살", "형제", "자매", "블록", "놀이"]],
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
        ["prev_food_coffee_croissant_1x1.webp", "1:1", ["음식/카페", "음식", "카페", "커피", "빵", "베이킹", "디저트", "여유"]],
        ["prev_food_dinner_table_4x3.webp", "4:3", ["음식/카페", "음식", "식탁", "가족", "저녁", "모임"]],
        ["prev_food_cake_candle_3x4.webp", "3:4", ["음식/카페", "음식", "디저트", "케이크", "베이킹", "디저트", "기념일", "축하"]],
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
        ["prev_school_field_day_3x4.webp", "3:4", ["학교/학교활동", "학교", "운동장", "체육", "달리기", "응원"]],
        ["prev2_people1_gouache_picnic_4x3.webp", "4:3", ["가족", "피크닉", "소풍", "나들이", "소프트과슈", "사람 1", "소프트 과슈 그림책", "gouache"]],
        ["prev2_people1_gouache_couple_1x1.webp", "1:1", ["연인", "커플", "벚꽃", "봄데이트", "소프트과슈", "사람 1", "소프트 과슈 그림책", "gouache"]],
        ["prev2_people1_gouache_friends_3x4.webp", "3:4", ["친구", "우정", "음료", "웃음", "소프트과슈", "사람 1", "소프트 과슈 그림책", "gouache"]],
        ["prev2_people1_monoline_stroller_4x3.webp", "4:3", ["가족", "유모차", "산책", "육아", "모노라인", "사람 1", "모노라인 에디토리얼", "monoline"]],
        ["prev2_people1_monoline_embrace_1x1.webp", "1:1", ["연인", "커플", "포옹", "기념일", "모노라인", "사람 1", "모노라인 에디토리얼", "monoline"]],
        ["prev2_people1_monoline_coffee_3x4.webp", "3:4", ["친구", "카페", "커피", "대화", "모노라인", "사람 1", "모노라인 에디토리얼", "monoline"]],
        ["prev2_people2_gouache_bubbles_4x3.webp", "4:3", ["어린아이", "비눗방울", "놀이", "성장", "소프트과슈", "사람 2", "소프트 과슈 그림책", "gouache"]],
        ["prev2_people2_gouache_baby_1x1.webp", "1:1", ["아기", "영유아", "낮잠", "구름이불", "소프트과슈", "사람 2", "소프트 과슈 그림책", "gouache"]],
        ["prev2_people2_gouache_raincoat_3x4.webp", "3:4", ["유아", "우비", "장화", "비오는날", "소프트과슈", "사람 2", "소프트 과슈 그림책", "gouache"]],
        ["prev2_people2_clay3d_bike_4x3.webp", "4:3", ["유아", "균형자전거", "야외놀이", "클레이3D", "사람 2", "소프트 클레이 3D", "clay3d"]],
        ["prev2_people2_clay3d_teddy_1x1.webp", "1:1", ["아기", "곰인형", "딸랑이", "출산", "클레이3D", "사람 2", "소프트 클레이 3D", "clay3d"]],
        ["prev2_people2_clay3d_balloon_3x4.webp", "3:4", ["어린아이", "풍선", "멜빵바지", "클레이3D", "사람 2", "소프트 클레이 3D", "clay3d"]],
        ["prev2_dog_gouache_running_4x3.webp", "4:3", ["강아지", "골든리트리버", "잔디밭", "산책", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_dog_gouache_basket_1x1.webp", "1:1", ["강아지", "바구니", "낮잠", "반려견", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_dog_gouache_corgi_3x4.webp", "3:4", ["강아지", "웰시코기", "산책", "리드줄", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_dog_clay3d_ball_4x3.webp", "4:3", ["강아지", "공놀이", "두마리", "반려견", "클레이3D", "소프트 클레이 3D", "clay3d"]],
        ["prev2_dog_clay3d_dachshund_1x1.webp", "1:1", ["강아지", "닥스훈트", "목도리", "겨울", "클레이3D", "소프트 클레이 3D", "clay3d"]],
        ["prev2_dog_clay3d_poodle_3x4.webp", "3:4", ["강아지", "푸들", "앞발인사", "반려견", "클레이3D", "소프트 클레이 3D", "clay3d"]],
        ["prev2_cat_gouache_stretch_4x3.webp", "4:3", ["고양이", "치즈냥", "기지개", "햇살", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_cat_gouache_box_1x1.webp", "1:1", ["고양이", "삼색냥", "박스", "반려묘", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_cat_gouache_blackcat_3x4.webp", "3:4", ["고양이", "검은고양이", "화분", "실내", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_cat_riso_armchair_4x3.webp", "4:3", ["고양이", "소파", "두마리", "휴식", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_cat_riso_yarn_1x1.webp", "1:1", ["고양이", "털실", "낮잠", "반려묘", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_cat_riso_books_3x4.webp", "3:4", ["고양이", "책", "독서", "빈티지", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_shape_riso_bauhaus_4x3.webp", "4:3", ["도형", "바우하우스", "아치", "추상", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_shape_riso_pebbles_1x1.webp", "1:1", ["도형", "조약돌", "초승달", "균형", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_shape_riso_totem_3x4.webp", "3:4", ["도형", "토템", "별", "수직", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_shape_monoline_waves_4x3.webp", "4:3", ["도형", "물결", "원", "미니멀", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_shape_monoline_celestial_1x1.webp", "1:1", ["도형", "태양", "달", "궤도", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_shape_monoline_arch_3x4.webp", "3:4", ["도형", "아치", "나뭇잎", "수직", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_art_gouache_hills_4x3.webp", "4:3", ["그림", "풍경", "언덕", "작은집", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_art_gouache_moonsea_1x1.webp", "1:1", ["그림", "초승달", "별", "밤바다", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_art_gouache_cypress_3x4.webp", "3:4", ["그림", "사이프러스", "오솔길", "풍경화", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_art_riso_lighthouse_4x3.webp", "4:3", ["그림", "등대", "돛단배", "바다", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_art_riso_palette_1x1.webp", "1:1", ["그림", "팔레트", "붓", "스케치북", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_art_riso_stilllife_3x4.webp", "3:4", ["그림", "정물화", "액자", "식물", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_nature_gouache_forest_4x3.webp", "4:3", ["자연", "숲", "오솔길", "버섯", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_nature_gouache_lake_1x1.webp", "1:1", ["자연", "산", "호수", "나룻배", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_nature_gouache_pines_3x4.webp", "3:4", ["자연", "소나무", "새", "안개숲", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_nature_monoline_mountain_4x3.webp", "4:3", ["자연", "산", "일출", "강", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_nature_monoline_wave_1x1.webp", "1:1", ["자연", "파도", "조개", "바다", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_nature_monoline_waterfall_3x4.webp", "3:4", ["자연", "폭포", "고사리", "계곡", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_eco_riso_planting_4x3.webp", "4:3", ["환경", "나무심기", "식목", "에코", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_eco_riso_totebag_1x1.webp", "1:1", ["환경", "에코백", "텀블러", "제로웨이스트", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_eco_riso_solarhouse_3x4.webp", "3:4", ["환경", "태양광", "풍력발전", "친환경집", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_eco_monoline_bicycle_4x3.webp", "4:3", ["환경", "자전거", "꽃바구니", "친환경이동", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_eco_monoline_earth_1x1.webp", "1:1", ["환경", "지구", "새싹", "보호", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_eco_monoline_terrarium_3x4.webp", "3:4", ["환경", "테라리움", "새싹", "식물", "모노라인", "모노라인 에디토리얼", "monoline"]],
        ["prev2_act_riso_camping_4x3.webp", "4:3", ["액티비티", "캠핑", "텐트", "모닥불", "리소그래프", "Activity", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_act_riso_luggage_1x1.webp", "1:1", ["액티비티", "여행", "캐리어", "카메라", "리소그래프", "Activity", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_act_riso_hiking_3x4.webp", "3:4", ["액티비티", "등산", "트레킹", "하이킹", "리소그래프", "Activity", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_act_monoline_campervan_4x3.webp", "4:3", ["액티비티", "캠퍼밴", "로드트립", "서핑", "모노라인", "Activity", "모노라인 에디토리얼", "monoline"]],
        ["prev2_act_monoline_journal_1x1.webp", "1:1", ["액티비티", "다이어리", "만년필", "헤드폰", "모노라인", "Activity", "모노라인 에디토리얼", "monoline"]],
        ["prev2_act_monoline_yoga_3x4.webp", "3:4", ["액티비티", "요가", "스트레칭", "웰니스", "모노라인", "Activity", "모노라인 에디토리얼", "monoline"]],
        ["prev2_season_gouache_spring_4x3.webp", "4:3", ["사계절", "봄", "벚꽃", "나비", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_season_gouache_summer_1x1.webp", "1:1", ["사계절", "여름", "수박", "밀짚모자", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_season_gouache_autumn_3x4.webp", "3:4", ["사계절", "가을", "단풍", "목도리", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_season_gouache_winter_1x1.webp", "1:1", ["사계절", "겨울", "눈사람", "눈송이", "소프트과슈", "소프트 과슈 그림책", "gouache"]],
        ["prev2_season_riso_spring_4x3.webp", "4:3", ["사계절", "봄", "튤립", "피크닉바구니", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_season_riso_summer_1x1.webp", "1:1", ["사계절", "여름", "아이스음료", "선글라스", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_season_riso_autumn_3x4.webp", "3:4", ["사계절", "가을", "호박", "도토리", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_season_riso_winter_1x1.webp", "1:1", ["사계절", "겨울", "오두막", "리스", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_food_riso_bakery_4x3.webp", "4:3", ["음식", "카페", "바게트", "딸기잼", "리소그래프", "음식/카페", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_food_riso_mokapot_1x1.webp", "1:1", ["카페", "모카포트", "에스프레소", "비스코티", "리소그래프", "음식/카페", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_food_riso_icedcake_3x4.webp", "3:4", ["카페", "아이스커피", "케이크", "디저트", "리소그래프", "음식/카페", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_food_gouache_pancakes_4x3.webp", "4:3", ["음식", "브런치", "팬케이크", "베리", "소프트과슈", "음식/카페", "소프트 과슈 그림책", "gouache"]],
        ["prev2_food_gouache_soup_1x1.webp", "1:1", ["음식", "단호박스프", "빵", "따뜻한", "소프트과슈", "음식/카페", "소프트 과슈 그림책", "gouache"]],
        ["prev2_food_gouache_macarons_3x4.webp", "3:4", ["카페", "디저트", "마카롱", "티타임", "소프트과슈", "음식/카페", "소프트 과슈 그림책", "gouache"]],
        ["prev2_fruit_gouache_crate_4x3.webp", "4:3", ["과일", "복숭아", "무화과", "청포도", "소프트과슈", "과일/채소", "소프트 과슈 그림책", "gouache"]],
        ["prev2_fruit_gouache_citrus_1x1.webp", "1:1", ["과일", "오렌지", "레몬", "시트러스", "소프트과슈", "과일/채소", "소프트 과슈 그림책", "gouache"]],
        ["prev2_fruit_gouache_veggies_3x4.webp", "3:4", ["채소", "당근", "래디시", "수확", "소프트과슈", "과일/채소", "소프트 과슈 그림책", "gouache"]],
        ["prev2_fruit_clay3d_berries_4x3.webp", "4:3", ["과일", "딸기", "블루베리", "체리", "클레이3D", "과일/채소", "소프트 클레이 3D", "clay3d"]],
        ["prev2_fruit_clay3d_avocado_1x1.webp", "1:1", ["과일", "채소", "아보카도", "캐릭터", "클레이3D", "과일/채소", "소프트 클레이 3D", "clay3d"]],
        ["prev2_fruit_clay3d_banana_3x4.webp", "3:4", ["과일", "바나나", "사과", "클레이3D", "과일/채소", "소프트 클레이 3D", "clay3d"]],
        ["prev2_plant_gouache_windowsill_4x3.webp", "4:3", ["식물", "화분", "다육이", "선반", "소프트과슈", "식물/꽃/화원", "소프트 과슈 그림책", "gouache"]],
        ["prev2_plant_gouache_bouquet_1x1.webp", "1:1", ["꽃", "튤립", "데이지", "꽃다발", "소프트과슈", "식물/꽃/화원", "소프트 과슈 그림책", "gouache"]],
        ["prev2_plant_gouache_monstera_3x4.webp", "3:4", ["식물", "몬스테라", "라탄바구니", "플랜테리어", "소프트과슈", "식물/꽃/화원", "소프트 과슈 그림책", "gouache"]],
        ["prev2_plant_monoline_herbs_4x3.webp", "4:3", ["식물", "화원", "물뿌리개", "허브", "모노라인", "식물/꽃/화원", "모노라인 에디토리얼", "monoline"]],
        ["prev2_plant_monoline_wildflower_1x1.webp", "1:1", ["꽃", "들꽃", "부케", "리본", "모노라인", "식물/꽃/화원", "모노라인 에디토리얼", "monoline"]],
        ["prev2_plant_monoline_vase_3x4.webp", "3:4", ["식물", "유칼립투스", "올리브", "화병", "모노라인", "식물/꽃/화원", "모노라인 에디토리얼", "monoline"]],
        ["prev2_obj_riso_lamp_4x3.webp", "4:3", ["오브제", "스탠드", "라디오", "LP", "리소그래프", "일상 오브제", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_obj_riso_polaroid_1x1.webp", "1:1", ["오브제", "필름카메라", "폴라로이드", "추억", "리소그래프", "일상 오브제", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_obj_riso_bookshelf_3x4.webp", "3:4", ["오브제", "책장", "시계", "캔들", "리소그래프", "일상 오브제", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_obj_monoline_glasses_4x3.webp", "4:3", ["오브제", "안경", "책", "머그컵", "모노라인", "일상 오브제", "모노라인 에디토리얼", "monoline"]],
        ["prev2_obj_monoline_clock_1x1.webp", "1:1", ["오브제", "알람시계", "열쇠", "트레이", "모노라인", "일상 오브제", "모노라인 에디토리얼", "monoline"]],
        ["prev2_obj_monoline_armchair_3x4.webp", "3:4", ["오브제", "플로어램프", "안락의자", "리빙", "모노라인", "일상 오브제", "모노라인 에디토리얼", "monoline"]],
        ["prev2_biz_monoline_storefront_4x3.webp", "4:3", ["건축", "카페외관", "유럽", "어닝", "모노라인", "비즈니스/건축", "모노라인 에디토리얼", "monoline"]],
        ["prev2_biz_monoline_laptop_1x1.webp", "1:1", ["비즈니스", "노트북", "만년필", "노트", "모노라인", "비즈니스/건축", "모노라인 에디토리얼", "monoline"]],
        ["prev2_biz_monoline_doorway_3x4.webp", "3:4", ["건축", "아치문", "클래식", "랜턴", "모노라인", "비즈니스/건축", "모노라인 에디토리얼", "monoline"]],
        ["prev2_biz_riso_skyline_4x3.webp", "4:3", ["건축", "도시", "스카이라인", "빌딩", "리소그래프", "비즈니스/건축", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_biz_riso_desk_1x1.webp", "1:1", ["비즈니스", "탁상달력", "커피", "오피스", "리소그래프", "비즈니스/건축", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_biz_riso_townhouse_3x4.webp", "3:4", ["건축", "타운하우스", "벽돌건물", "어닝", "리소그래프", "비즈니스/건축", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_fest_clay3d_cake_4x3.webp", "4:3", ["축제", "생일케이크", "초", "가랜드", "클레이3D", "소프트 클레이 3D", "clay3d"]],
        ["prev2_fest_clay3d_giftbox_1x1.webp", "1:1", ["축제", "선물상자", "리본", "기념일", "클레이3D", "소프트 클레이 3D", "clay3d"]],
        ["prev2_fest_clay3d_xmastree_3x4.webp", "3:4", ["축제", "크리스마스", "트리", "오너먼트", "클레이3D", "소프트 클레이 3D", "clay3d"]],
        ["prev2_fest_riso_fireworks_4x3.webp", "4:3", ["축제", "불꽃놀이", "샴페인", "신년", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_fest_riso_crown_1x1.webp", "1:1", ["축제", "파티왕관", "콘페티", "별봉", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_fest_riso_lanterns_3x4.webp", "3:4", ["축제", "풍선", "등불", "가랜드", "리소그래프", "리소그래프 2~3도 판화", "risograph"]],
        ["prev2_school_gouache_bus_4x3.webp", "4:3", ["학교", "스쿨버스", "등굣길", "아이들", "소프트과슈", "학교/학교활동", "소프트 과슈 그림책", "gouache"]],
        ["prev2_school_gouache_supplies_1x1.webp", "1:1", ["학교", "그림책", "색연필", "사과", "소프트과슈", "학교/학교활동", "소프트 과슈 그림책", "gouache"]],
        ["prev2_school_gouache_graduation_3x4.webp", "3:4", ["학교", "졸업", "학사모", "졸업장", "소프트과슈", "학교/학교활동", "소프트 과슈 그림책", "gouache"]],
        ["prev2_school_clay3d_backpack_4x3.webp", "4:3", ["학교", "책가방", "공책", "연필", "클레이3D", "학교/학교활동", "소프트 클레이 3D", "clay3d"]],
        ["prev2_school_clay3d_globe_1x1.webp", "1:1", ["학교", "지구본", "연필꽂이", "공부", "클레이3D", "학교/학교활동", "소프트 클레이 3D", "clay3d"]],
        ["prev2_school_clay3d_trophy_3x4.webp", "3:4", ["학교", "트로피", "별", "시상식", "클레이3D", "학교/학교활동", "소프트 클레이 3D", "clay3d"]]
    ];
    const ratios = {'4:3':4/3,'1:1':1,'3:4':3/4};
    const directory = './template-designer/preview-assets/';
    const aliases = {
        가족:/\bfamily\b/i, 아이:/아이(?!디어|콘|템|돌)|아기|어린이|영유아|육아|유아|첫돌|\b(children|child|kids?|bab(?:y|ies)|toddlers?)\b/i,
        고양이:/냥이|반려묘|\b(cats?|kittens?)\b/i, 강아지:/반려견|댕댕이|\b(dogs?|pupp(?:y|ies))\b/i,
        학교:/학기|학사|\bschool\b/i, 봄:/\bspring\b/i, 여름:/\bsummer\b/i,
        가을:/\b(autumn|fall)\b/i, 겨울:/\bwinter\b/i, 자연:/\bnature\b/i,
        커피:/\bcoffee\b/i, 카페:/\bcaf[eé]/i, 여행:/\btravel\b/i,
        박스:/상자/i, 털실:/실타래/i, 음식:/\bfood\b/i, 베이킹:/제과|제빵|쿠키|\bbaking\b/i, 디저트:/\bdesserts?\b/i,
        비즈니스:/\bbusiness\b/i, 꽃:/\bflowers?\b/i, 오브제:/\bobjects?\b/i
    };
    const subjectTags = new Set(['고양이','강아지','가족','아이','학교']);
    const genericTags = new Set(['기록','사진','추억','성장','디자인','집','사람 1','사람 2']);
    const searchAssets = assets.map(([file,shape,tags]) =>
        [file,shape,[...new Set(tags.flatMap(tag=>tag.split('/')))]]);
    const catalogTags = [...new Set(searchAssets.flatMap(([, , tags])=>tags))];

    function extract(value) {
        const words = String(value ?? '').toLowerCase().replace(/([가-힣])\s+(?=[가-힣])/g,'$1');
        return new Set(catalogTags.filter(tag => !genericTags.has(tag) &&
            (aliases[tag]?.test(words) || (tag !== '아이' && words.includes(tag.toLowerCase().replace(/([가-힣])\s+(?=[가-힣])/g,'$1'))))));
    }

    function searchContext(query) {
        const {title,description,detail} = typeof query === 'string' ? {title:query} : (query ?? {});
        const primary = extract(title);
        const direct = new Set([...primary,...extract(description)]);
        const scene = extract(detail);
        const seeds = direct.size ? direct : scene;
        const subjects = new Set([...primary].filter(tag=>subjectTags.has(tag)));
        const hits = (tags, words) => tags.filter(tag=>words.has(tag)).length;
        const candidates = searchAssets.map(([file,shape,tags])=>({
            file,shape,tags,subjectHits:hits(tags,subjects),directHits:hits(tags,seeds),titleHits:hits(tags,primary),sceneHits:hits(tags,scene)
        }));
        const relatedCounts = new Map();
        for (const image of candidates.filter(image=>image.directHits)) {
            for (const tag of image.tags) {
                if (!seeds.has(tag) && !genericTags.has(tag) && !/과슈|클레이|모노라인|리소그래프|gouache|clay3d|monoline|risograph/i.test(tag)) {
                    relatedCounts.set(tag,(relatedCounts.get(tag) ?? 0)+1);
                }
            }
        }
        const relatedTags = [...relatedCounts].sort(([a,ac],[b,bc])=>Number(scene.has(b))-Number(scene.has(a)) || bc-ac)
            .slice(0,5).map(([tag])=>tag);
        const related = new Set(relatedTags);
        return candidates.map(image=>({...image,relatedHits:hits(image.tags,related)}));
    }

    function rankForSlot(candidates, ratio) {
        const target = Number.isFinite(ratio) && ratio > 0 ? ratio : 4/3;
        const portrait = target < .9;
        const distance = shape => Math.abs(Math.log(ratios[shape]/target));
        const format = portrait ? '3:4' : target >= Math.sqrt(4/3) ? '4:3' : '1:1';
        const fallback = directory + 'common-' + format.replace(':','x') + '.webp';
        const ranked = candidates.filter(image=>(portrait || image.shape !== '3:4') && (image.directHits || image.relatedHits))
            .sort((a,b)=>b.subjectHits-a.subjectHits || b.directHits-a.directHits || b.titleHits-a.titleHits || b.sceneHits-a.sceneHits ||
                (!a.directHits ? b.relatedHits-a.relatedHits : 0) || distance(a.shape)-distance(b.shape));
        return {ranked,fallback,portrait};
    }

    function result({fallback,portrait}, image) {
        return {fallback,matched:image ? directory + image.file : null,
            ...(portrait && image && image.shape !== '3:4' ? {fit:'contain'} : {})};
    }

    function select(query,ratio,index=0) {
        const slot = rankForSlot(searchContext(query),ratio);
        const best = slot.ranked[0];
        if (!best) return result(slot);
        const choices = slot.ranked.filter(image=>image.subjectHits === best.subjectHits && image.directHits === best.directHits && image.titleHits === best.titleHits &&
            image.sceneHits === best.sceneHits && (!best.directHits ? image.relatedHits === best.relatedHits : true));
        return result(slot,choices[index % choices.length]);
    }

    function selectGroup(query, slotRatios, offset = 0) {
        const candidates = searchContext(query);
        const used = new Map();
        return slotRatios.map((ratio,index)=>{
            const slot = rankForSlot(candidates,ratio);
            const best = slot.ranked[0];
            const fresh = slot.ranked.filter(image=>!used.has(image.file));
            const choices = fresh.length ? fresh : [...slot.ranked].sort((a,b)=>used.get(a.file)-used.get(b.file));
            const firstTier = index === 0 && best ? choices.filter(image=>image.subjectHits === best.subjectHits && image.directHits === best.directHits &&
                image.titleHits === best.titleHits && image.sceneHits === best.sceneHits) : [];
            const image = firstTier.length ? firstTier[offset % firstTier.length] : choices[0];
            if (image) used.set(image.file,index);
            return result(slot,image);
        });
    }

    const contextualCatalog = (window.DesignerPreviewCatalog ?? []).map(asset => ({
        ...asset,
        url: directory + asset.file.split('/').map(encodeURIComponent).join('/')
    }));
    const normalize = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9가-힣]/g,'');
    const canonicalSubject = tag => /^(아이|아기|어린이|영유아|유아)$/.test(tag) ? '아이'
        : /^(고양이|반려묘)$/.test(tag) ? '고양이'
        : /^(강아지|반려견)$/.test(tag) ? '강아지'
        : /^(학교|학생|졸업생)$/.test(tag) ? '학교' : tag;
    const categoryLabel = value => normalize(value.replace(/^\d+_/,''));
    const themeTags = new Set(contextualCatalog.flatMap(image => [
        ...image.axes.applicableThemes, ...image.axes.crossCategories, image.category
    ]));
    const contextualSubjects = new Set(contextualCatalog.map(image => canonicalSubject(image.axes.subject[0])));
    const overlaps = (a,b) => a.some(tag => b.has(tag));

    function contextualCandidates(query, usage) {
        const title = normalize(query.title);
        const theme = normalize(query.title + ' ' + (query.description ?? ''));
        const subjects = new Set([...extract(query.title)].map(canonicalSubject).filter(tag => contextualSubjects.has(tag)));
        for (const tag of contextualSubjects) {
            if (tag !== '아이' && title.includes(normalize(tag))) subjects.add(tag);
        }
        const themeMatches = new Set([...themeTags].map(categoryLabel).filter(tag => tag.length > 1 && theme.includes(tag)));
        const declared = Array.isArray(query.requiredSubjects) ? query.requiredSubjects : [];
        const namedPets = ['강아지','고양이'].filter(tag=>title.includes(tag) || aliases[tag].test(query.title ?? ''));
        const petScope = !declared.length || declared.every(tag=>['강아지','고양이','반려동물'].includes(canonicalSubject(tag)));
        const required = (petScope && namedPets.length ? namedPets : declared).map(normalize).filter(Boolean);
        const preferredCategory = categoryLabel(String(query.preferredCategory ?? ''));
        const detail = normalize(query.detail);
        const legacy = new Map(searchContext(query).map(image=>[image.file,image]));
        const scores = [];
        for (const asset of contextualCatalog) {
            const {axes, file} = asset;
            const excluded = (Array.isArray(query.excludeTags) ? query.excludeTags : []).map(normalize).filter(Boolean);
            if (excluded.some(tag=>[...axes.subject,...axes.object,...axes.activity].some(value=>normalize(value).includes(tag)))) continue;
            const neededPlaces = Array.isArray(query.requiredPlaceAliases) ? query.requiredPlaceAliases : [];
            const taggedPlaces = Array.isArray(asset.places) ? asset.places.map(normalize) : [];
            if (neededPlaces.length && !neededPlaces.some(place=>taggedPlaces.includes(normalize(place)))) continue;
            if (query.requiredMedia && asset.media !== query.requiredMedia) continue;
            if (usage === 'full_bleed' ? asset.usage !== usage : asset.usage === 'full_bleed') continue;
            const keys = (query.primarySubjectOnly ? axes.subject.slice(0,1) : usage === 'full_bleed' ? axes.subject : [...axes.subject,asset.category]).map(tag=>normalize(canonicalSubject(tag)));
            const primaryMatch = required.some(tag=>normalize(canonicalSubject(axes.subject[0])).includes(tag));
            const confirmedCoverScene = usage === 'full_bleed' && query.primarySubjectOnly && !query.strictPrimarySubject &&
                required.some(tag=>axes.subject.some(subject=>normalize(canonicalSubject(subject)).includes(tag)) &&
                    axes.applicableThemes.some(theme=>normalize(canonicalSubject(theme))===tag));
            if (required.length && !required.some(tag=>keys.some(key=>key.includes(tag))) && !confirmedCoverScene) continue;
            if (query.month && !axes.months.includes(query.month)) continue;
            const main = axes.subject.map(canonicalSubject);
            const matchedSubject = overlaps(main,subjects);
            const yearRound = axes.months.length === 12;
            const sceneHits = [...new Set([...axes.object,...axes.activity])].filter(tag=>normalize(tag).length>1 && detail.includes(normalize(tag))).length;
            const applicable = [asset.category,...axes.applicableThemes].some(tag=>themeMatches.has(categoryLabel(tag)));
            const cross = axes.crossCategories.some(tag=>themeMatches.has(categoryLabel(tag)));
            const old = legacy.get(file);
            const tier = matchedSubject ? (query.month && !yearRound ? 5 : 4)
                : applicable || required.length ? 3 : cross && sceneHits ? 2 : (old?.directHits || old?.relatedHits || sceneHits) ? 1 : 0;
            if (tier) scores.push({asset,tier,sceneHits,categoryHit:Number(Boolean(preferredCategory && preferredCategory===categoryLabel(asset.category))),primary:primaryMatch || subjects.has(main[0]),
                moodHit:Number(axes.mood.some(tag=>normalize(tag).length>1 && detail.includes(normalize(tag)))),
                styleHit:Number(Boolean(asset.style && (asset.style === query.style || theme.includes(normalize(asset.style)))))});
        }
        return scores;
    }

    function alternativeCoverAssets(query, usage) {
        return contextualCandidates({...query,primarySubjectOnly:true},usage)
            .sort((a,b)=>b.tier-a.tier || b.sceneHits-a.sceneHits || b.moodHit-a.moodHit)
            .map(({asset})=>asset.id);
    }

    function selectContextualGroup(query, slotRatios, used = new Map(), usage = 'slot') {
        const pageUsed = new Set();
        const scores = contextualCandidates(query,usage);
        const shapeRatios = {...ratios,'3:2':3/2};
        let sequence = (Array.from(used.values()).at(-1) ?? -1) + 1;
        return slotRatios.map(ratio => {
            const distance = entry => Math.abs(Math.log(shapeRatios[entry.asset.shape]/ratio));
            const ranked = scores.filter(({asset})=>ratio < .9 || asset.shape !== '3:4')
                .sort((a,b)=>b.tier-a.tier || Number(b.primary)-Number(a.primary) || b.categoryHit-a.categoryHit ||
                    b.sceneHits-a.sceneHits || b.styleHit-a.styleHit || b.moodHit-a.moodHit || distance(a)-distance(b));
            const best = ranked[0];
            const sameTier = best ? ranked.filter(entry=>entry.tier===best.tier && entry.primary===best.primary && entry.categoryHit===best.categoryHit) : [];
            const lastFile = Array.from(used.keys()).at(-1);
            const sameSubjectAlternative = best?.tier === 5 && sameTier.every(entry=>entry.asset.file===lastFile)
                ? ranked.find(entry=>entry.tier===4 && entry.primary===best.primary && !used.has(entry.asset.file)) : undefined;
            const chosen = sameTier.find(entry=>!used.has(entry.asset.file)) ?? sameSubjectAlternative ??
                sameTier.filter(entry=>!pageUsed.has(entry.asset.file)).sort((a,b)=>used.get(a.asset.file)-used.get(b.asset.file))[0] ??
                ranked.find(entry=>!pageUsed.has(entry.asset.file)) ??
                sameTier.sort((a,b)=>used.get(a.asset.file)-used.get(b.asset.file))[0];
            if (!chosen) return {fallback:usage === 'full_bleed' ? null : rankForSlot([],ratio).fallback,matched:null};
            const {asset} = chosen;
            used.delete(asset.file);
            used.set(asset.file,sequence++);
            pageUsed.add(asset.file);
            return {
                fallback:usage === 'full_bleed' ? null : rankForSlot([],ratio).fallback,
                matched:asset.url, assetId:asset.id,
                fit:asset.usage === 'slot_transparent' || ratio < .9 && asset.shape !== '3:4' ? 'contain' : 'cover'
            };
        });
    }

    function describeAsset(id) {
        if (id?.startsWith('theme-catalog:')) {
            const file=id.slice('theme-catalog:'.length);
            for (const bundle of Object.values(window.ThemeCreatorAssetBundles2027 ?? {})) {
                const source=Object.entries(bundle.catalogFiles ?? {}).find(([,path])=>path===file)?.[0];
                if (source)return {id,subject:source.split('/').at(-1)};
            }
        }
        const asset = contextualCatalog.find(entry=>entry.id === id);
        return asset ? {id, category:asset.category, subject:asset.axes.subject[0] ?? ''} : null;
    }

    const importedThemeAssets=new Map();
    function registerThemeAssets(records){
        importedThemeAssets.clear();
        for(const graphic of records||[]){
            if(!/^[a-f0-9-]{36}$/i.test(graphic.id))continue;
            const thumbnail=/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(graphic.thumbnailDataUrl||'') ? graphic.thumbnailDataUrl : null;
            const original=URL.canParse(graphic.originalUrl) ? new URL(graphic.originalUrl) : null;
            const source=original?.protocol==='https:' ? original.href : null;
            if(source||thumbnail)importedThemeAssets.set('theme-graphic:'+graphic.id,{...graphic,originalUrl:source,thumbnailDataUrl:thumbnail});
        }
    }
    function importOriginalUrl(ref) {
        const graphic=importedThemeAssets.get(ref.assetId);
        return graphic && graphic.originalAssetId === ref.originalAssetId ? graphic.originalUrl : null;
    }

    function importPreviewSource(ref) {
        const selection = restoreAsset(ref.assetId,ref.ratio ?? 1,ref.assetUsage ?? ref.usage);
        const path = selection?.matched;
        if (!path) return null;
        return {
            src: window.DesignerPreviewImageFiles?.[path.slice(directory.length)] ?? path,
            fit: selection.fit
        };
    }

    function importAssetStatus(id,usage) {
        const graphic=importedThemeAssets.get(id);
        if (graphic) return {
            status:graphic.originalUrl?'original-reference':'thumbnail-only',
            ...(graphic.originalAssetId?{originalAssetId:graphic.originalAssetId}:{}),
            ...(graphic.fileName?{name:graphic.fileName}:{})
        };
        const asset=restoreAsset(id,1,usage);
        return asset ? {status:'catalog-preview',name:describeAsset(id)?.subject||id} : {status:'unavailable'};
    }

    function sourceThemeAsset(bundle,path,usage){
        const catalogFile=bundle.catalogFiles?.[path];
        if(catalogFile)return restoreAsset('theme-catalog:'+catalogFile,1,usage);
        const filename=String(path||'').split('/').pop();
        if(!filename)return null;
        const matches=[...importedThemeAssets].filter(([,g])=>g.source.startsWith('theme-bundle:'+bundle.sourceFile+'/')&&g.fileName===filename);
        return matches.length===1?restoreAsset(matches[0][0],1,usage):null;
    }
    function restoreAsset(id, ratio, usage) {
        if(/^theme-catalog:theme-catalog\/[a-z-]+\/\d+\.webp$/.test(id ?? '')){
            const file=id.slice('theme-catalog:'.length);
            return {assetId:id,assetKey:file,matched:directory+file,fallback:null,fit:usage==='full_bleed'?'cover':'contain'};
        }
        const imported=importedThemeAssets.get(id);
        if(imported){
            const fit=usage==='full_bleed'?'cover':'contain';
            return {assetId:id,assetKey:id,matched:imported.originalUrl||imported.thumbnailDataUrl,
                fallback:imported.originalUrl ? imported.thumbnailDataUrl : null,fallbackFit:fit,fit};
        }
        const asset = contextualCatalog.find(entry=>entry.id === id);
        if (!asset || (usage==='full_bleed') !== (asset.usage==='full_bleed')) return null;
        return {assetId:id, assetKey:asset.file, matched:asset.url,
            fallback:usage==='full_bleed' ? null : rankForSlot([],ratio).fallback,
            fit:asset.usage==='slot_transparent' || ratio < .9 && asset.shape !== '3:4' ? 'contain' : 'cover'};
    }

    function selectCoverAsset(file, usage) {
        if (!file) return null;
        const asset = contextualCatalog.find(entry => entry.file.split('/').at(-1) === file);
        if (!asset || (usage === 'full_bleed') !== (asset.usage === 'full_bleed')) return null;
        return {matched:asset.url,fallback:null,fit:asset.usage === 'slot_transparent' ? 'contain' : 'cover'};
    }

    function render(query,ratio,index) {
        return renderSelection(select(query,ratio,index));
    }

    function renderSelection({fallback,matched,fit,fallbackFit}) {
        const embedded = window.DesignerPreviewImageFiles;
        const source = path => path && (embedded?.[path.slice(directory.length)] ?? path);
        const image = (src, extra='', sizing='cover') => `<img class="pointer-events-none absolute inset-0 h-full w-full object-${sizing}" loading="lazy" decoding="async" alt="" src="${src.replaceAll('&','&amp;').replaceAll('"','&quot;')}" ${extra}>`;
        const common = source(fallback);
        const themed = matched && source(matched);
        return (common ? image(common,'data-preview-fallback',fallbackFit) : '') + (themed ? image(themed,'data-preview-match',fit) : '');
    }
    if (typeof document !== 'undefined') {
        document.addEventListener('load', event => {
            const target = event.target;
            if (target?.hasAttribute?.('data-preview-match') && target.previousElementSibling?.hasAttribute('data-preview-fallback')) {
                target.previousElementSibling.hidden = true;
            }
        },true);
        document.addEventListener('error', event => {
            if (event.target?.hasAttribute?.('data-preview-match')) event.target.remove();
        },true);
    }

    window.DesignerPreviewAssets = Object.freeze({select,selectGroup,selectContextualGroup,alternativeCoverAssets,describeAsset,restoreAsset,selectCoverAsset,render,renderSelection,registerThemeAssets,sourceThemeAsset,importAssetStatus,importOriginalUrl,importPreviewSource});
})();
