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

    window.DesignerSampleCatalog = Object.freeze({
        findLayout:(pageType,id) => samples.find(sample => sample.pageType === pageType && sample.layout.id === id),
        forPage:pageType => samples.filter(sample => sample.pageType === pageType)
    });
})();
