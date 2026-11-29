(() => {
    'use strict';

    const samples = [{
        id:'cover-three-photo-strip-01',
        pageType:'cover',
        pagePosition:'first',
        source:{kind:'user-reference',filename:'image(20261129-002621).png',reuse:'reference-only',additionalReference:{filename:'image(20261129-013019).png',sheetPosition:1}},
        measurement:{unit:'percent',origin:'trimmed-face-top-left',confidence:'estimated',orientation:'landscape'},
        setContext:{observedPages:['cover'],monthlyVariation:'unobserved'},
        layout:{
            id:'three_photo_strip', label:'상단 중앙 문구 + 하단 3컷 사진 띠형',
            tags:['사진 중심','3컷','가로 사진 띠','동일 비중','상단 문구','연도 숨김'],
            photoCount:3, yearVisible:false,
            observed:{header:{xPct:15,yPct:15,wPct:70,hPct:15},strip:{yPct:39.2,hPct:43.8,gapPct:1.1}},
            invariants:['equal-photo-width','full-width-strip','centered-header-above-strip','no-year'],
            variation:{stripTopPct:[37,42],stripHeightPct:[40,46],photoGapPct:[.8,1.4]}
        },
        style:{
            id:'bright_lifestyle_script', label:'밝은 생활 사진 + 미니멀 필기체',
            observed:{paper:'#FFFFFF',titleTone:'가는 필기체',eyebrowTone:'작은 영문과 넓은 자간',
                photoTone:'밝고 낮은 채도, 부드러운 자연광',frames:'직각, 흰 구분, 그림자 없음'},
            invariants:['light-paper','soft-photo-tone'],
            variation:{paper:['#FFFFFF','#FAF6EF','#F6F7F3'],ink:['#3F3B36','#43352C','#303C37']}
        }
    }];

    // Each slot is [role, x, y, width, height] in percent of the cover face.
    const grid = (cols,rows,x,y,w,h,skip = -1) => Array.from({length:cols*rows},(_,index) =>
        [index === skip ? 'title' : 'photo',x + index%cols*w,y + Math.floor(index/cols)*h,w-.8,h-.8]);
    const references = [
        ['eight_photo_grid','중앙 문구 + 8컷 격자',/8컷|모자이크|콜라주|격자/,[...grid(3,3,7.5,4,28.5,28.5,4)],
            'bright_photo_mosaic','밝은 사진 모자이크','#FFFFFF','#315B61','#79ACAA','인물과 소품을 교차하고 사진마다 포인트색 사용','작은 영문·넓은 자간',0],
        ['group_photo_upper','상단 단체 사진 + 하단 중앙 문구',/단체|졸업|그룹/,[['photo',0,0,100,75],['title',15,78,70,18]],
            'clean_group_portrait','고명도 단체 인물 사진','#FFFFFF','#282522','#90999E','밝은 회백색 배경·정면 단체 사진','굵은 영문 대문자·작은 보조 문구',0],
        ['photo_left_title_right','왼쪽 사진 + 오른쪽 좁은 문구',/독서|책|커피|좌우 분할/,[['photo',0,0,72,100],['title',74,39,24,25]],
            'warm_reading_minimal','따뜻한 생활 사진 + 미니멀 문구','#FFFEFC','#332B24','#9C8067','책과 차·베이지 직물·부드러운 빛','굵은 영문과 가는 필기체',0],
        ['flower_framed_portrait','중앙 인물 사진 + 양쪽 꽃 장식',/꽃|플라워|사랑스러운/,[['title',16,11,68,11],['photo',19,25,62,57],['symbol',4,55,19,32],['symbol',77,50,19,36]],
            'pastel_flower_pop','크림·핑크와 꽃 캐릭터','#FFF5EA','#69423F','#E7577D','밝은 야외 인물 사진과 꽃 모티프','컬러 영문 대문자',2],
        ['four_photo_left_vertical','왼쪽 4컷 + 오른쪽 세로 문구',/4컷|네 장|우정|세로 문구/,[...grid(2,2,9,13,28.5,33),['title',74,21,18,50]],
            'warm_vertical_editorial','베이지 사진 앨범 + 세로 문구','#F4EDDD','#4E4136','#A58A6B','따뜻한 야외 인물 사진','작은 세로 글자와 별 장식',0],
        ['full_photo_center_plate','전면 사진 + 중앙 문구 라벨',/전면|풀블리드|배경 사진/,[['photo',0,0,100,100],['title',39,41,22,14]],
            'soft_candid_plate','야외 스냅 + 아이보리 라벨','#F7F3E8','#4A433A','#87866B','배경이 흐린 야외 스냅·피사체는 오른쪽','작은 중앙 영문 라벨',1],
        ['pet_photo_lower','상단 문구 + 하단 가로 사진',/반려|강아지|고양이|펫/,[['title',15,4,70,16],['photo',0,23,100,77]],
            'warm_pet_editorial','따뜻한 반려동물 사진 + 상단 필기체','#FFFDF9','#41362D','#BC9164','따뜻한 실내·눈높이에 맞춘 사진','가는 필기체와 연한 영문',0],
        ['party_framed_portrait','중앙 사진 + 양쪽 파티 장식',/파티|생일|풍선|축하/,[['title',17,9,66,15],['photo',21,25,58,61],['symbol',4,43,15,27],['symbol',81,43,15,28]],
            'sunny_party_pop','노란 색면과 파티 일러스트','#FFFEFA','#4F4026','#E9BF10','선명한 실내 사진과 풍선·별 모티프','둥글고 다채로운 영문',0],
        ['matted_photo_right_notes','왼쪽 매트 사진 + 오른쪽 두 문구',/폴라로이드|매트|여백|필기체/,[['photo',10,20,51,60],['title',71,13,22,29],['caption',66,62,30,19]],
            'soft_shadow_script','흰 매트와 빛 그림자 + 필기체','#F7F6F3','#4D4239','#AA8964','창가 자연광·흰 매트 프레임','작은 자간 넓은 문구와 필기체',0],
        ['mono_year_cartouche','중앙 테두리 카드 + 연도·문구',/모노|모노톤|중앙 카드|테두리 카드/,[['card',34,32,34,36],['year',40,40,20,10],['title',36,51,28,13]],
            'warm_gray_mono','웜그레이 단색 + 이중 테두리','#DDD9D4','#302D29','#77716B','사진 없음','작은 세리프 연도와 영문',0],
        ['illustrated_left_photo_right','왼쪽 일러스트 + 오른쪽 사진',/동물 일러스트|동화|캐릭터|일러스트.{0,8}사진/,[['symbol',3,13,24,80],['title',23,28,20,26],['photo',45,0,55,100]],
            'sky_storybook_split','하늘색 동화 일러스트 + 생활 사진','#B3DDE8','#294551','#E29A4D','동물 일러스트와 따뜻한 실내 사진','작은 흰 영문과 한글 보조 문구',0]
    ];

    const illustrationGrid = (cols,rows,x,y,w,h) => grid(cols,rows,x,y,w,h)
        .map(([,left,top,width,height]) => ['symbol',left,top,width,height]);
    const illustratedReferences = [
        ['calendar_icon_grid','상단 타이틀 + 12개 계절 아이콘',/계절 아이콘|미니 아이콘|사계절 소품/,
            [['year',42,13,16,5],['title',17,19,66,17],...illustrationGrid(4,3,32,45,9,13),['caption',25,86,50,7]],
            'white_season_icon_index','흰 바탕·파스텔 계절 아이콘','#FFFFFF','#303030','#F5A985','작은 계절·생활 아이콘 12종','굵은 검정 타이틀',0],
        ['surrounding_doodles','가장자리 낙서 + 중앙 연도와 제목',/낙서|두들|doodle|손그림 기호/i,
            [['symbol',0,4,18,30],['symbol',26,0,26,28],['symbol',73,0,27,28],['symbol',9,32,26,25],['symbol',49,25,27,24],['symbol',78,53,22,26],['symbol',0,66,20,32],['year',34,52,32,12],['title',22,65,56,18],['caption',22,84,56,8]],
            'rainbow_doodle','원색 손그림 선과 흰 바탕','#FFFFFF','#232323','#219BDA','다채로운 손그림 기호를 가장자리에 배치','둥근 손글씨',0],
        ['pastel_scatter_year','좌상단 큰 연도 + 흩어진 모티프',/연두.{0,8}모티프|파스텔.{0,8}모티프|별과 꽃|파스텔 산포/,
            [['title',6,14,43,14],['year',6,29,48,23],['symbol',49,0,19,16],['symbol',78,11,17,20],['symbol',52,43,19,24],['symbol',0,57,15,22],['symbol',71,74,18,24],['caption',6,86,34,8]],
            'lime_white_scatter','연두 타이포와 흰 모티프','#F3F7D4','#386A3C','#8FD88E','꽃·별·눈꽃의 밝은 실루엣','좌측 정렬 대형 산세리프 연도',0],
        ['four_illustrated_portraits','상단 문구와 연도 + 하단 인물 4컷',/일러스트.{0,8}4컷|인물.{0,6}(4컷|네 컷)|흑백 인물/,
            [['title',5,10,49,30],['year',75,9,20,16],...illustrationGrid(4,1,6,56,22,30),['caption',35,90,30,6]],
            'yellow_monochrome_portraits','노란색과 흑백 인물 카드','#FFEB80','#25221D','#68593A','흑백 인물 일러스트 네 컷','굵고 짧은 좌측 영문',4],
        ['green_round_badge','단색 바탕 + 중앙 원형 연도 배지',/원형 배지|원형.{0,6}연도|중앙 원형/,
            [['circle',29,20,42,59],['year',36,38,28,15],['title',34,53,32,15],['caption',36,66,28,7]],
            'green_white_badge','연두 바탕과 흰 원형 배지','#ABD080','#294638','#FDFDF7','원형 배지 이외 장식 최소화','가운데 정렬 굵은 산세리프',0],
        ['hello_year_ruled','상단 대형 연도 인사 + 하단 줄노트',/줄노트|hello\s*2027|노트형 표지/i,
            [['year',5,9,90,24],['title',4,63,92,9],['rules',4,72,92,26]],
            'blue_notebook_minimal','선명한 블루 타이포와 가는 노트선','#FFFFFF','#126AB2','#1C83DB','하단 가로 노트선','상단 대형 굵은 산세리프',0],
        ['minimal_year_center','흰 여백 + 중앙 연도·타이틀·구분선',/흰 여백|화이트 미니멀|중앙 연도|미니멀 연도/,
            [['year',33,38,34,12],['title',32,51,36,9],['line',34,64,32,2],['caption',22,69,56,9]],
            'white_black_center_type','흰 여백과 검정 중앙 타이포','#FFFFFF','#202020','#C6C4C1','가는 회색 구분선','굵은 연도와 작은 자간 넓은 영문',0],
        ['monthly_illustration_border','12개 월별 카드 테두리 + 중앙 연도',/12.{0,6}(월별 카드|일러스트 카드)|월별.{0,8}(테두리|둘레)|월별 일러스트/,
            [...illustrationGrid(4,1,5,11,22.5,20),...illustrationGrid(1,2,5,32,22.5,20),...illustrationGrid(1,2,72.5,32,22.5,20),...illustrationGrid(4,1,5,72,22.5,20),['year',29,40,42,22],['title',28,62,44,8]],
            'colorful_monthly_cards','월별 컬러 카드와 굵은 중앙 숫자','#FFFFFF','#252525','#C28442','월별 소재가 담긴 컬러 프레임 12개','중앙 대형 연도',0],
        ['blue_goal_tracker','블루 단색 + 중앙 두 줄 제목·연도',/골 트래커|목표 트래커|goal tracker|블루 단색/i,
            [['caption',26,26,48,9],['title',18,37,64,15],['year',28,52,44,15],['line',4,90,92,2]],
            'blue_white_goal_type','블루 바탕과 흰 중앙 타이포','#5085CA','#FFFFFF','#DCEBFF','장식 없는 단색과 하단 헤어라인','가벼운 두 줄 영문 타이포',0],
        ['character_speech_center','중앙 캐릭터 + 말풍선과 양옆 문구',/말풍선|직장인 공감|대화형 캐릭터/,
            [['bubble',27,24,46,17],['symbol',34,41,34,35],['title',5,47,27,13],['caption',69,47,26,13]],
            'yellow_comic_speech','노란 바탕의 캐릭터 말풍선','#FAE28B','#322821','#9B7C3E','귀여운 캐릭터와 만화 말풍선','손글씨 느낌의 짧은 문구',0],
        ['inset_illustration_year','안쪽 색면 + 중앙 일러스트·하단 연도',/새해.{0,8}일러스트|중앙 일러스트|안쪽 색면|인셋 색면/,
            [['panel',5,13,90,79],['symbol',31,23,38,43],['year',32,67,36,14],['title',25,81,50,8]],
            'warm_story_scene','크림색 색면·주황 연도','#FFFFFF','#843D24','#F5D29E','따뜻한 중앙 일러스트와 바깥 흰 여백','따뜻한 색의 손글씨 연도',0]
    ];

    for (const [index,reference] of [...references,...illustratedReferences].entries()) {
        const [id,label,keywords,slots,styleId,styleLabel,paper,ink,accent,photoTone,titleTone,radius] = reference;
        const illustrated = index >= references.length;
        const sheetPosition = illustrated ? index - references.length + 1 : index + 2;
        samples.push({
            id:`cover-contact-sheet-${String(index+2).padStart(2,'0')}`,pageType:'cover',pagePosition:'first',
            source:{kind:'user-reference',filename:illustrated ? 'image(20261129-013704).png' : 'image(20261129-013019).png',sheetPosition,reuse:'reference-only'},
            measurement:{unit:'percent',origin:'trimmed-face-top-left',confidence:'estimated',orientation:'landscape'},
            setContext:{observedPages:['cover'],monthlyVariation:'unobserved'},
            layout:{id,label,keywords,photoCount:slots.filter(slot => slot[0] === 'photo').length,
                yearVisible:slots.some(slot => slot[0] === 'year'),observed:{slots},
                invariants:['element-count','relative-placement','visual-hierarchy'],
                variation:{titleInsetPct:[0,2]}},
            style:{id:styleId,label:styleLabel,observed:{paper,ink,accent,photoTone,titleTone,radius},
                invariants:['photo-treatment','type-hierarchy'],variation:{paper:[paper],ink:[ink]}}
        });
    }


    // Each sheet is read left to right, top to bottom. Rectangles are estimated against each trimmed face.
    const additionalCoverSheets = [
        ["013813", [
            ["소품 띠와 중앙 연도","생활 소품 띠",["#FFFFFF","#34404B","#5CA4B8"],[["title",32,28,36,7],["year",27,37,46,20],["symbol",29,59,42,17],["panel",0,0,100,12]]],
            ["아웃라인 연도와 하단 반원","아웃라인 반원",["#FFFFFF","#222222","#9DCBE4"],[["year",4,20,39,25],["title",4,45,44,10],["symbol",0,65,100,35]]],
            ["언덕 풍경과 중앙 필기체","언덕 교회 풍경",["#EDF8FD","#194467","#8BB8D6"],[["photo",0,0,100,100],["year",35,29,30,20],["title",32,49,36,10]]],
            ["꽃밭 일러스트와 크림색 연도","데이지 꽃밭",["#4386CA","#FFF8D8","#86C746"],[["year",30,7,40,20],["title",25,28,50,15],["symbol",0,49,100,51]]],
            ["하늘색 타원 타이틀과 양쪽 룰","하늘색 타원",["#FFFFFF","#3372AB","#8DC8F4"],[["card",20,33,60,28],["year",37,35,26,9],["title",23,43,54,14],["line",6,20,88,2],["line",6,82,88,2]]],
            ["주황 민속 모티프와 상단 타이틀","주황 민속 새",["#FFF2E7","#9A4216","#F57731"],[["year",37,6,26,10],["title",12,16,76,15],["symbol",8,34,84,53]]],
            ["전통 장식 프레임과 중앙 3컷","전통 장식 3컷",["#F4F7ED","#2F6550","#73A587"],[["card",8,9,84,82],["year",27,35,46,13],["photo",24,51,17,15],["photo",42,51,16,15],["photo",59,51,17,15]]],
            ["중앙 기업 타이틀과 캡슐 라벨","기업 캡슐 라벨",["#FFFFFF","#171717","#8C8C8C"],[["year",22,25,56,26],["title",15,54,70,13],["panel",38,66,24,8]]],
            ["복고 프레임과 대형 연도","복고 청회색 프레임",["#CFDEE3","#253C52","#F7F1E0"],[["card",4,10,92,82],["title",15,25,70,11],["year",15,39,70,26]]],
            ["검정 헤더와 투톤 대형 연도","검정 헤더 투톤",["#FFFFFF","#1C1C1C","#A08E4E"],[["panel",0,0,100,17],["title",23,2,54,13],["year",5,57,90,38]]],
            ["검정 바탕과 이중 연도 타이포","이중 연도 타이포",["#222222","#B3E6F5","#FFFFFF"],[["year",5,10,90,72],["title",21,83,58,12]]],
            ["코랄 연도와 상단 타이틀","코랄 대형 연도",["#F8F1EA","#49423B","#EE6669"],[["title",18,19,64,16],["year",7,44,86,53]]]
        ]],
        ["013830", [
            ["모듈 격자와 노란 원","모듈 노란 원",["#FBFBF5","#222222","#F9E6A3"],[["title",4,12,92,17],["line",4,32,92,2],["year",7,43,58,30],["card",66,32,29,42],["line",4,75,92,2]]],
            ["핑크 대형 연도와 하단 각주","핑크 대형 연도",["#FFF3F6","#BC3475","#EA7BB0"],[["year",3,12,94,36],["title",4,78,33,15],["caption",65,78,31,15]]],
            ["세이지 연도와 측면 줄무늬","세이지 측면 줄무늬",["#E9F4DB","#43643B","#8CB77A"],[["year",16,30,57,42],["title",5,10,52,12],["rules",78,0,22,100]]],
            ["중앙 생활 캐릭터와 상단 연도","크림 생활 캐릭터",["#FFFBE5","#24221E","#D4DE94"],[["year",32,17,36,14],["title",27,31,46,10],["symbol",25,43,50,47]]],
            ["도시 실루엣과 청색 중앙 연도","청색 도시 실루엣",["#FFFFFF","#1867AD","#BBD9EA"],[["year",17,19,66,34],["title",15,55,70,14],["symbol",0,74,100,26]]],
            ["좌상단 다색 연도와 우하단 도형","인디고 다색 숫자",["#39499C","#FFFFFF","#F1D933"],[["year",7,16,38,21],["title",7,38,51,12],["symbol",60,50,34,42]]],
            ["명절 인물 일러스트와 상단 연도","명절 인물과 꽃",["#DDF6FC","#182526","#F47B3F"],[["year",35,11,30,13],["title",28,24,44,8],["symbol",10,33,80,62]]],
            ["튤립 이미지와 좌하단 연도","튤립 올리브 타이포",["#EFEAE5","#5A602B","#A74D61"],[["photo",37,7,63,93],["year",5,62,55,25],["title",5,88,44,8]]],
            ["노란 모듈 색면과 대형 연도","노랑 모듈 색면",["#FAED47","#492824","#97DDF0"],[["panel",0,0,67,40],["year",4,42,62,29],["title",68,18,30,22],["symbol",69,43,29,49]]],
            ["중앙 파스텔 타이틀과 흩뿌린 장식","파스텔 종이조각",["#FFFFFF","#565A5D","#A2DDF1"],[["title",12,39,76,20],["caption",20,61,60,8],["symbol",2,10,12,15],["symbol",84,20,12,15],["symbol",12,75,18,15],["symbol",83,75,15,15]]],
            ["가족 자전거와 상단 연도","가족 자전거 초록",["#FFFFFF","#286231","#69AE54"],[["year",32,20,36,13],["title",31,32,38,8],["symbol",4,42,92,50]]],
            ["점묘 지구와 우측 기업 연도","점묘 지구 기업형",["#FFFFFF","#17418C","#2371D1"],[["symbol",33,12,65,71],["year",21,47,71,34],["title",20,82,72,9]]]
        ]],
        ["013847", [
            ["구름 배경과 상단 중앙 타이포","구름 네이비 타이포",["#E8F7FF","#142554","#AED2E7"],[["photo",0,0,100,100],["year",27,28,46,13],["title",16,42,68,17]]],
            ["가족 일러스트와 좌상단 타이틀","코랄 가족 일러스트",["#F8F2E9","#713C2E","#F79780"],[["title",4,16,44,19],["year",76,14,20,12],["symbol",24,35,70,51]]],
            ["녹색 모눈과 중앙 스케줄 제목","녹색 모눈 스케줄",["#246A46","#FFF9DF","#72A789"],[["rules",0,0,100,100],["year",40,24,20,10],["title",20,40,60,24]]],
            ["노을 호수 사진과 중앙 흰 연도","노을 호수 오버레이",["#FADFC9","#614865","#E6A58C"],[["photo",0,0,100,100],["year",30,28,40,20],["title",27,77,46,12]]],
            ["하단 레몬 캐릭터와 상단 손글씨","레몬 캐릭터 풍경",["#DBF4FC","#253228","#A8E399"],[["year",30,10,40,17],["title",24,27,52,13],["symbol",6,45,88,50]]],
            ["중앙 스토리 문구와 사진 8컷","디지털 앨범 콜라주",["#FAFAFA","#282828","#A9D3E0"],[["photo",6,12,13,19],["photo",10,34,13,19],["photo",6,57,13,19],["photo",62,9,12,20],["photo",77,18,13,19],["photo",78,46,12,20],["photo",39,77,13,18],["photo",59,74,13,18],["title",25,32,50,37]]],
            ["직물 클로즈업과 하단 대형 타이틀","크림 직물 에디토리얼",["#FCF7ED","#332D27","#CAB493"],[["photo",4,7,92,62],["title",5,72,90,20],["caption",7,93,86,5]]],
            ["핑크 바탕과 노란 상단 띠","핑크 노랑 레트로",["#F19FBC","#482B36","#F9E081"],[["panel",0,0,100,13],["year",24,25,52,16],["title",11,42,78,18],["line",5,86,90,2]]],
            ["좌측 연도와 우측 보태니컬","블루와 노란 보태니컬",["#69A8DD","#173958","#F4C749"],[["year",5,18,60,30],["title",5,47,56,14],["symbol",62,18,34,70],["line",5,90,90,2]]],
            ["대형 연도와 하단 캐릭터 행렬","흑백 숫자와 캐릭터",["#F8F8F2","#171717","#A29B80"],[["year",18,14,64,38],["symbol",18,42,64,29],["title",13,77,74,9],["line",0,86,100,1]]],
            ["좌상단 파스텔 연도와 책 도형","파스텔 책·원 도형",["#F0F2F5","#324969","#83A9E6"],[["year",6,14,42,17],["title",6,32,49,10],["symbol",49,39,47,53]]],
            ["우측 연도와 반원 도트","블루 반원 도트",["#FFFFFF","#165C8B","#6AB8DB"],[["symbol",36,13,56,68],["year",56,36,28,17],["title",56,53,30,10],["caption",6,81,38,8]]]
        ]],
        ["013904", [
            ["좌측 연도와 우측 우표 3개","하늘색 우표 콜라주",["#A7CBE5","#203E61","#E4EFF7"],[["year",8,35,33,18],["title",8,54,37,12],["symbol",51,35,15,29],["symbol",68,24,16,20],["symbol",67,49,24,26]]],
            ["노랑 바탕과 생활 아이콘","노란 생활 소품 일러스트",["#FBFA73","#203247","#65899A"],[["year",32,16,36,15],["symbol",17,34,66,36],["title",10,72,80,14]]],
            ["잎사귀 사진과 하단 작은 연도","청록 식물 사진과 흰 여백",["#FFFFFF","#263E39","#9EC1C1"],[["photo",12,0,76,77],["year",37,79,26,11],["title",36,90,28,7]]],
            ["도시 공원 전면 사진과 하단 문구","도시 공원 그린 오버레이",["#E8F5E0","#243F32","#59753E"],[["photo",0,0,100,100],["title",14,61,72,18],["year",36,79,27,9]]],
            ["상단 제목과 수평선 위 소형 인물","흰 바탕과 올리브 만화",["#FFFFFF","#222222","#84B047"],[["year",42,11,16,9],["title",24,20,52,15],["symbol",24,39,52,39],["line",5,75,90,1]]],
            ["곰 캐릭터와 하단 황토 색면","하늘과 황토 캐릭터",["#E7F1F6","#69402B","#CE9369"],[["panel",0,65,100,35],["year",30,12,40,14],["title",26,28,48,14],["symbol",35,42,32,44]]],
            ["핑크 파티 장면과 하단 캡션","핑크 파티 색면",["#F6C2F1","#382731","#DE86CD"],[["panel",0,0,100,76],["symbol",17,10,66,64],["title",18,79,64,16]]],
            ["좌측 파란 연도와 우측 선 격자","파란 선 미니멀",["#FFFFFF","#174F90","#548FE4"],[["year",6,13,35,17],["title",6,32,35,11],["symbol",49,15,47,62]]],
            ["언덕 사진 위 노란 타이포","언덕과 청록 하늘",["#E9F4FB","#314D50","#E8C846"],[["photo",0,0,100,100],["year",27,30,46,15],["title",16,44,68,17]]],
            ["좌측 기업 타이틀과 우측 기하 도형","원색 기업 기하형",["#F0F4F6","#202020","#F3AC25"],[["year",9,22,49,23],["title",9,44,46,23],["symbol",56,22,40,52]]],
            ["축하 캐릭터와 하단 연도 타이틀","청록 축하 캐릭터",["#FFFFFF","#233E38","#55BDA5"],[["symbol",15,13,70,60],["title",18,74,64,12],["caption",20,88,60,7]]],
            ["상단 심볼과 중앙 연도·하단 띠","화이트 그린 기업형",["#FFFFFF","#262D27","#54A352"],[["symbol",37,11,26,19],["year",26,35,48,23],["title",24,59,52,12],["panel",0,88,100,12]]]
        ]],
        ["013922", [
            ["종이 질감과 전통 중앙 일러스트","크림 전통 일러스트",["#F7F2E9","#604A32","#BFA36E"],[["year",40,13,20,8],["title",21,23,58,20],["symbol",29,45,42,43]]],
            ["왼쪽 미술 이미지와 우측 갤러리 제목","화이트 갤러리 세리프",["#FFFFFF","#222222","#8FA9BD"],[["symbol",4,7,41,89],["title",53,9,44,25],["year",69,35,23,8],["caption",63,74,32,20]]],
            ["왼쪽 한글 문구와 오른쪽 인물 장면","초록 띠와 선명한 인물",["#FFFFFF","#223326","#309757"],[["year",6,13,39,8],["title",6,24,43,31],["symbol",48,15,47,74],["panel",0,85,100,15]]],
            ["파란 헤더와 중앙 붉은 명판","파랑 주황 전통 명판",["#F2F2F2","#214E79","#E85532"],[["panel",0,0,100,14],["year",33,19,34,17],["bubble",23,39,54,34],["title",25,47,50,17]]],
            ["상단 링 모티프와 하단 연도","파스텔 원과 갈색 타이포",["#FAF4E9","#693C30","#F0A66A"],[["symbol",5,14,90,47],["year",5,65,44,28],["title",52,74,43,19]]],
            ["좌측 문구와 우측 조형 구성","원색 조형 포스터",["#F2F3F2","#222222","#F2AB19"],[["title",6,7,60,18],["symbol",39,21,56,73],["caption",6,81,33,13]]],
            ["중앙 타이틀과 비대칭 3컷","자연색 비대칭 사진",["#FCFAF7","#403C37","#7C9161"],[["year",40,12,20,6],["title",16,20,68,13],["photo",12,35,46,46],["photo",59,35,29,22],["photo",59,58,29,23]]],
            ["넓은 흰 여백과 소형 세로 사진","미니멀 커피 세로 사진",["#FFFFFF","#373C3E","#C6D6DB"],[["year",41,16,18,8],["photo",36,26,28,55],["title",31,84,38,8]]],
            ["작은 건물 사진과 아래 연도","청색 건물 미니멀",["#FFFFFF","#254E83","#65A4D9"],[["photo",31,17,38,38],["title",30,59,40,10],["year",29,69,42,17]]],
            ["가운데 파노라마와 위아래 문구","크림 여행 에디토리얼",["#F8F2E9","#273B54","#7DA7B0"],[["title",5,15,90,17],["photo",7,35,86,42],["caption",7,80,46,12],["year",74,80,19,10]]],
            ["사계절 4컷과 하단 연도","사계절 자연 사진 격자",["#FFFFFF","#343839","#80BAD3"],[["photo",5,13,44,30],["photo",50,13,44,30],["photo",5,44,44,31],["photo",50,44,44,31],["year",5,78,28,15],["title",35,79,35,9]]],
            ["좌상단 연도와 파랑·검정 도형","파랑 검정 유기 도형",["#FFFFFF","#222222","#1894D5"],[["year",5,15,36,17],["title",5,33,42,9],["symbol",27,26,72,72]]]
        ]],
        ["013939", [
            ["강아지 중앙 사진과 하단 띠","레몬색 반려견 클럽",["#FCFBD2","#4B393D","#A8DDFA"],[["title",5,9,90,15],["photo",28,25,52,63],["year",76,57,20,11],["panel",0,88,100,12]]],
            ["왼쪽 연도와 큰 꽃 선화","크림과 민트 꽃 선화",["#FFF9E9","#28616A","#9ED9D8"],[["year",4,10,38,19],["title",4,32,39,14],["symbol",40,10,60,74],["panel",0,88,100,12]]],
            ["줄무늬 측면과 연도 아래 풍경","갈색 연도와 산 풍경",["#F1EFEB","#643F35","#6AA7AE"],[["rules",0,0,16,100],["year",23,1,76,39],["photo",16,42,84,54]]],
            ["상단 연도와 중앙 시니어 일러스트","코랄 연도와 밝은 시니어",["#FFFFFF","#274A63","#F07D67"],[["title",29,13,42,9],["year",35,23,30,14],["symbol",25,43,55,37],["card",28,74,47,18]]],
            ["보라 단색과 중앙 노란 타이틀","퍼플과 옐로 타이포",["#674ED1","#FFF08A","#F3D42D"],[["year",42,34,16,10],["title",20,44,60,18],["caption",36,64,28,8]]],
            ["상단 건축 사진과 하단 안내","청록 건축 에디토리얼",["#FFFFFF","#1C5C58","#70A49D"],[["photo",5,13,90,51],["panel",5,13,43,51],["year",8,34,35,13],["title",8,47,39,12],["caption",5,70,82,15]]],
            ["상단 중앙 연도와 하단 실내 사진","화이트 우드 인테리어",["#FFFFFF","#4E493E","#B69A78"],[["symbol",46,0,8,19],["year",35,26,30,13],["title",37,39,26,8],["photo",0,46,100,54]]],
            ["큰 초록 숫자 사이 중앙 인물","초록 연도와 지구 일러스트",["#FFFFFF","#087538","#69BF69"],[["title",23,11,54,8],["year",15,33,70,30],["symbol",40,33,24,33],["caption",35,77,30,14]]],
            ["가느다란 상단 제목과 중앙 꽃병","화이트 꽃병 일러스트",["#FAFAF8","#59534C","#DCC8B6"],[["title",18,12,64,16],["symbol",31,32,38,49],["caption",20,85,60,8]]],
            ["노랑 바탕과 식탁 일러스트","노란 식탁 만화",["#FFD553","#26251A","#509A47"],[["year",34,13,32,13],["title",31,26,38,8],["symbol",20,40,64,50]]],
            ["큰 초록 숫자 사이 반려견 사진","그린 숫자와 반려견",["#F8F9F8","#07793A","#5DBD68"],[["title",5,12,32,10],["year",4,25,91,43],["photo",23,30,40,45],["caption",6,84,88,9]]],
            ["전면 도시 사진과 녹색 틴트","그린 도시 오버레이",["#E3F2EA","#165746","#428D74"],[["photo",0,0,100,89],["panel",0,0,100,89],["year",28,32,44,22],["title",19,54,62,14],["caption",5,91,90,6]]]
        ]],
        ["013955", [
            ["상단 전통 문구와 하단 반복 패턴","녹색 전통 반복 패턴",["#FCFDF8","#31574B","#DEA88F"],[["title",12,13,76,22],["caption",20,36,60,10],["symbol",0,50,100,50]]],
            ["상단 노을 실루엣과 아래 연도","노을의 십자가 풍경",["#FFFFFF","#322822","#DD7737"],[["photo",0,18,100,36],["title",27,58,46,8],["year",27,66,46,17],["caption",20,85,60,8]]],
            ["교회 풍경과 좌상단 흰 글상자","청명한 교회 사진",["#F9FCFC","#395265","#83B8D9"],[["photo",0,0,100,81],["card",4,0,22,49],["title",5,19,20,25],["caption",5,83,89,13]]],
            ["좌상단 제목과 우측 과일 일러스트","청색 타이포와 과일",["#F6F6EA","#106C97","#DEB845"],[["year",6,13,24,8],["title",6,21,52,17],["symbol",31,12,68,82]]],
            ["학교 사진과 하단 캐릭터 장식","학교 풍경과 밝은 삽화",["#EDF7FF","#294A68","#7DB9E8"],[["photo",0,0,100,81],["title",60,9,37,21],["symbol",0,56,59,41],["caption",64,78,33,17]]],
            ["좌측 연도와 인물·잎사귀 일러스트","청록 바탕과 식물 일러스트",["#76ACCA","#1D455D","#76AD60"],[["year",11,27,36,17],["title",9,45,42,12],["symbol",45,29,55,71]]],
            ["노트 콜라주와 비대칭 2컷","블루 스크랩북 사진",["#C6E7F8","#223344","#3399CB"],[["card",12,18,82,82],["title",25,14,66,22],["photo",17,47,24,32],["photo",46,40,46,60]]],
            ["중앙 인물 리스와 하단 연도","연노랑 식물 리스",["#FFFBDC","#422D23","#729345"],[["symbol",24,18,52,54],["year",28,73,44,11],["title",30,84,40,8]]],
            ["상단 연도와 하단 두 인물 선화","민트와 흰 구름 선화",["#DAEAEB","#275951","#83AA9B"],[["year",31,19,38,15],["title",29,35,42,9],["symbol",23,43,54,48]]],
            ["상단 대형 제목과 웨딩 사진·하단 띠","블랙 타이포와 노란 웨딩 띠",["#FFFFFF","#1D1D1D","#F1DA38"],[["title",4,10,92,26],["photo",0,38,100,48],["panel",0,87,100,13],["year",4,89,25,9]]],
            ["파스텔 구름과 중앙 버블 연도","홀로그램 파스텔 버블",["#E5E8FC","#5C5082","#9EDCEC"],[["symbol",0,0,100,100],["title",27,18,46,12],["year",12,33,76,58]]],
            ["바다 웨딩 사진과 상하 문구","아쿠아 웨딩 에디토리얼",["#FBF7ED","#285D70","#93D0D9"],[["year",36,10,28,7],["title",28,17,44,10],["photo",0,28,100,59],["caption",22,89,56,9]]]
        ]],
    ];

    const yearTreatments = {
        'cover-013813-2':'outline',
        'cover-013813-10':'two-tone',
        'cover-013813-11':'overprint',
        'cover-013813-12':'accent'
    };
    for (const [sheet, entries] of additionalCoverSheets) {
        for (const [index, [label, styleLabel, [paper, ink, accent], slots]] of entries.entries()) {
            const sheetPosition = index + 1;
            const id = `cover-${sheet}-${sheetPosition}`;
            const keywords = [label, styleLabel];
            samples.push({
                id, pageType:'cover', pagePosition:'first',
                source:{kind:'user-reference',filename:`image(20261129-${sheet}).png`,sheetPosition,reuse:'reference-only'},
                measurement:{unit:'percent',origin:'trimmed-face-top-left',confidence:'estimated',orientation:'landscape'},
                setContext:{observedPages:['cover'],monthlyVariation:'unobserved'},
                layout:{id,label,keywords:new RegExp(keywords.join('|'),'i'),
                    photoCount:slots.filter(([role]) => role === 'photo').length,
                    yearVisible:slots.some(([role]) => role === 'year'),observed:{slots},
                    invariants:['element-count','relative-placement','visual-hierarchy'],variation:{titleInsetPct:[0,2]}},
                style:{id:`${id}-style`,label:styleLabel,
                    observed:{paper,ink,accent,yearTreatment:yearTreatments[id],photoTone:styleLabel,titleTone:styleLabel,radius:0},
                    invariants:['type-hierarchy'],variation:{paper:[paper],ink:[ink]}}
            });
        }
    }

    window.DesignerSampleCatalog = Object.freeze({
        findLayout:(pageType,id) => samples.find(sample => sample.pageType === pageType && sample.layout.id === id),
        forPage:pageType => samples.filter(sample => sample.pageType === pageType)
    });
})();
