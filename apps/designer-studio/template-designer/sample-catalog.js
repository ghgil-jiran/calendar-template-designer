(() => {
    'use strict';

    const samples = [{
        id:'cover-three-photo-strip-01',
        pageType:'cover',
        pagePosition:'first',
        source:{kind:'user-reference',filename:'image(20261129-002621).png',reuse:'reference-only'},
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

    window.DesignerSampleCatalog = Object.freeze({
        findLayout:(pageType,id) => samples.find(sample => sample.pageType === pageType && sample.layout.id === id),
        forPage:pageType => samples.filter(sample => sample.pageType === pageType)
    });
})();
