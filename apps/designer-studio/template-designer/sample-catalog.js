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

    for (const [index,reference] of references.entries()) {
        const [id,label,keywords,slots,styleId,styleLabel,paper,ink,accent,photoTone,titleTone,radius] = reference;
        samples.push({
            id:`cover-contact-sheet-${String(index+2).padStart(2,'0')}`,pageType:'cover',pagePosition:'first',
            source:{kind:'user-reference',filename:'image(20261129-013019).png',sheetPosition:index+2,reuse:'reference-only'},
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
