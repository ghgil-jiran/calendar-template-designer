(() => {
    'use strict';

    const {recommendYearStyle} = window.ACDLDesignerYearStyle;

    const coverTypes = {"full":"전면 사진형","split":"사진·제목 분할형","center":"여백 있는 중앙 사진형","multi":"여러 사진 배열형","graphic":"사진 + 그래픽형","illustration":"일러스트·도형 중심형","type":"타이포그래피·라벨형","numeric":"숫자형 · 연도 그래픽"};
    const coverLayouts = {
        full:['전면 사진', 'full'], splitTop:['상하 분할', 'split'], splitSide:['좌우 분할','split'],
        center:['중앙 사진','center'], row:['가로 나열','multi'], grid:['2×2 격자','multi'],
        feature:['대표 사진 + 보조 사진','multi'], surround:['중앙 제목 격자','multi'],
        decorated:['중앙 사진 + 주변 그래픽','graphic'], graphicSide:['사진·그래픽 분할','graphic'],
        illustration:['도형·일러스트 중심','illustration'], type:['중앙 타이포그래피·라벨','type'], numeric:['연도 벡터','numeric']
    };
    const coverBackgrounds = { plain:'단색', band:'색 띠·색면', geometry:'기하 도형', pattern:'반복 패턴', theme:'테마 장식', texture:'질감·빛' };
    const coverTitleStyles = { editorial:'제목 중심', year:'연도 강조', stacked:'제목·연도 두 줄' };
    function coverComposition(design) {
        const {layout, photos} = design;
        if (layout === 'numeric') return {layout, photoCount:0, areas:['year-art'], rows:[1]};
        const titleOnly = layout === 'type';
        const singleRow = ['full','splitSide','graphicSide','surround','type'].includes(layout);
        return {layout, photoCount:photos,
            areas:titleOnly ? ['title'] : ['title', layout === 'illustration' ? 'illustration' : 'photos'],
            rows:singleRow ? [1] : ['auto',1],
            ...(['splitSide','graphicSide','feature'].includes(layout) ? {columns:[2,1]} : {}),
            ...(layout === 'surround' ? {gridColumns:3, titleSlot:4} : layout === 'grid' ? {gridColumns:2} : layout === 'row' ? {gridColumns:photos} : {}),
            ...(layout === 'center' ? {photoWidth:2/3} : layout === 'decorated' ? {photoWidth:3/4} : {})};
    }

    function withComposition(design) {
        return {...design, composition:coverComposition(design)};
    }

    function resolveCoverComposition(design) {
        const expected = coverComposition(design);
        return JSON.stringify(design.composition) === JSON.stringify(expected) ? design.composition : expected;
    }

    function recommendCover(values, variation = 0, seen = []) {
        const brief = [values.title, values.description, values.direction].filter(Boolean).join(' ');
        const onlyYear = /(?:연도|숫자)\s*(?:만|로만|외에는\s*없이)/.test(brief);
        const largeYear = /(?:연도|숫자)(?:\s*(?:만|를|을|는|가|은|도|숫자))*\s*(?:아주\s*|더\s*)?(?:크게|큰|크다|크고|커야|대형)|(?:큰|대형)\s*(?:연도|숫자)/.test(brief);
        const yearFocus = (onlyYear || largeYear) && !['numeric','multi'].includes(values.coverType)
            ? onlyYear ? 'only' : 'large' : null;
        if (!yearFocus && (values.coverType === 'numeric' || (!values.coverType && /숫자형|숫자로\s*표현|연도\s*(그래픽|조형)/.test(brief)))) {
            if (values.coverCount && Number(values.coverCount) !== 0) {
                throw new Error('숫자형 표지는 사진 장수를 자동 또는 0장으로 지정해 주세요.');
            }
            return withComposition(recommendNumericCover(2027, [values.title, values.description].filter(Boolean).join(' '), values.direction, seen, values.numericOptions, values.previousYearAsset));
        }
        const child = /어린이|성장|유아|놀이|키즈|발랄|경쾌/.test(brief);
        const family = /가족|세대|부모님|손주|추억/.test(brief);
        const quiet = /차분|기록|고급|클래식|전통|기념/.test(brief);
        const corporate = /기업|브랜드|기념판|타이포|로고/.test(brief);
        const graphic = /도형|일러스트|캐릭터|벡터|그래픽/.test(brief);
        const themeDecoration = /꽃|숲|계절|자연|성장|어린이/.test(brief);
        const noPhoto = /사진\s*(없이|없는|없음)|무사진|0\s*(장|컷)/.test(brief);
        const countMatch = brief.match(/(?:사진|이미지)\s*(?:은|는)?\s*([0-9]+)\s*(?:장|컷)/);
        const suggestsThreePhotos = /(?:사진\s*세\s*장|3\s*컷\s*사진)/.test(brief);
        const namedSample = !values.coverType && window.DesignerSampleCatalog.forPage('cover').find(sample =>
            brief.includes(sample.layout.label) || brief.includes(sample.style.label));
        const sampleSuggestsNoPhotos = !values.coverType && !countMatch && !suggestsThreePhotos
            && window.DesignerSampleCatalog.forPage('cover').some(sample =>
                sample.layout.photoCount === 0 && sample.layout.keywords?.test(brief));
        const onePhoto = /사진\s*(?:도|은|는|을)?\s*한\s*(?:장|컷)/.test(brief);
        const count = values.coverCount !== '' && values.coverCount != null ? Number(values.coverCount)
            : noPhoto ? 0 : countMatch ? Number(countMatch[1]) : suggestsThreePhotos ? 3 : onePhoto ? 1 : yearFocus && !values.coverType ? 0 : namedSample ? namedSample.layout.photoCount : sampleSuggestsNoPhotos ? 0 : null;
        const locked = values.coverType || '';
        const zeroType = ['illustration','type'].includes(locked);
        if (count !== null && ![0,1,2,3,4,8].includes(count)) throw new Error('표지 사진 수는 0~4장 또는 8장으로 지정해 주세요.');
        if (locked && count !== null && (zeroType ? count !== 0 : locked === 'multi' ? count < 2 : count !== 1)) {
            throw new Error('표지 구성과 사진 장수가 맞지 않습니다. 예를 들어 여러 사진 배열형은 2장 이상을 사용합니다.');
        }
        const type = locked || (count === 0 ? corporate ? 'type' : 'illustration'
            : count > 1 ? 'multi' : count === 1 ? child || graphic ? 'graphic' : /풍경|여행|전면/.test(brief) ? 'full' : 'split'
            : corporate ? 'type' : graphic && !child ? 'illustration' : child ? 'graphic' : family ? 'multi'
            : /풍경|여행/.test(brief) ? 'full' : 'center');
        const photos = count ?? (['illustration','type'].includes(type) ? 0 : type === 'multi' ? 4 : 1);
        const pick = options => options[variation % options.length];
        const layout = type === 'split' ? pick(/좌우|오른쪽/.test(brief) ? ['splitSide'] : /상하|하단|상단/.test(brief) ? ['splitTop'] : ['splitSide','splitTop'])
            : type === 'graphic' ? pick(['decorated','graphicSide'])
            : type === 'multi' ? photos === 8 ? 'surround' : /대표|주인공|보조/.test(brief) ? 'feature'
                : /2\s*[×xX]\s*2/.test(brief) ? (photos === 4 ? 'grid' : 'feature')
                : pick(photos === 4 ? ['grid','feature','row'] : ['row','feature'])
            : type;
        const palettes = /따뜻|포근|아이보리/.test(brief) || family
            ? [['#F8F1E4','#29483C','#C7A47C'],['#F5E6DC','#623F38','#A95E4C'],['#F4EFDE','#454329','#829270']]
            : child ? [['#FFF3D5','#253A60','#EF955C'],['#E7F6F3','#244B66','#55AFA5'],['#FFF1F1','#603649','#E5859C']]
            : [['#F6F4EE','#263F48','#79A0A2'],['#E8F0F8','#25395D','#7795B5'],['#F3EEE7','#383233','#8B746C']];
        const additionalPalettes = [['#F2EDE4','#41372F','#A86953'],['#EDF1E8','#304738','#789066'],
            ['#F2EAF1','#4B3349','#9E7091'],['#E8EFF0','#284750','#528D98']];
        const [paper, ink, accent] = [...palettes, ...additionalPalettes][variation % 7];
        const background = type === 'full' ? 'plain' : pick(type === 'illustration'
            ? themeDecoration ? ['theme','geometry','pattern'] : ['geometry','pattern','band']
            : child ? ['band','pattern','geometry'] : graphic ? ['geometry','theme','band'] : quiet ? ['plain','texture','band'] : ['plain','band','texture']);
        const serif = /명조|세리프/.test(brief) || (!/고딕|산세리프/.test(brief) && (quiet || family) && variation % 3 !== 1);
        const direction = values.direction || '';
        const titleBrief = direction + ' ' + [values.title, values.description].join(' ');
        const explicitTitleStyle = text => /연도\s*(강조|크게)|숫자\s*강조/.test(text) ? 'year'
            : /두\s*줄|분리/.test(text) ? 'stacked' : /제목\s*(강조|중심|크게)/.test(text) ? 'editorial' : null;
        const titleStyle = explicitTitleStyle(direction) || explicitTitleStyle(titleBrief) ||
            pick(type === 'type' ? ['year','stacked','editorial'] : type === 'split' ? ['stacked','editorial','year'] : ['editorial','stacked','year']);
        const yearStyle = type === 'type' ? recommendYearStyle(variation) : {};
        return withComposition({type,layout,photos,background,paper,ink,accent,serif,titleStyle,
            ...yearStyle, yearFocus,
            reason: type === 'multi' ? '여러 장면을 한 면에 모아 주제의 흐름을 보여줍니다.'
                : type === 'full' ? '대표 장면을 표지 전체로 펼쳐 첫인상을 만듭니다.'
                : type === 'illustration' ? '사진 없이 도형과 장식으로 주제를 표현합니다.'
                : type === 'type' ? '제목과 연도를 중심에 두고 여백을 살립니다.'
                : type === 'graphic' ? '사진을 중심에 두고 색과 장식으로 테마를 드러냅니다.'
                : '사진과 제목이 각각 잘 읽히도록 공간을 배분합니다.'});
    }

    function composeCover(values, design, variation = 0, excluded = []) {
        const brief = [values.direction, values.title, values.description].filter(Boolean).join(' · ');
        const architect = window.LayoutArchitect;
        const yearChoices = design.yearFocus ? architect.recommendYearCoverArchetypes(design.photos,design.yearFocus === 'only') : [];
        const named = window.DesignerSampleCatalog.forPage('cover').filter(sample => sample.layout.photoCount === design.photos && (brief.includes(sample.layout.label) || brief.includes(sample.style.label)));
        const choices = yearChoices.length ? [...new Set([...named.map(sample => sample.layout.id), ...yearChoices])] : architect.recommendCoverArchetypes(brief,design.photos,design.type);
        const eligible = choices.filter(choice => !excluded.includes(choice));
        const keepPhotoStrip = choices[0] === 'three_photo_strip' && /사진\s*(띠|스트립)|동일\s*크기|같은\s*크기/.test(brief);
        const archetype = keepPhotoStrip ? choices[0] : eligible[0] ?? choices[0];
        const layout = architect.coverLayoutFor(archetype,design.photos,variation);
        const style = window.VisualStylist.coverStyle(archetype,design,values.direction ?? '',variation);
        const yearOnly = design.yearFocus === 'only'
            || (yearChoices.length > 0 && design.yearFocus === 'large' && design.photos === 0 && excluded.length === 0);
        const visibleSlots = yearOnly ? layout.slots.filter(slot => slot.role === 'year') : layout.slots;
        const slots = visibleSlots.map(slot => {
            if (!slot.displayLabel && slot.role !== 'year') return slot;
            const assetType = slot.role === 'year' ? 'year_graphic' : (slot.role === 'photo' || slot.role === 'art' && design.photos) ? 'photo' : 'illustration';
            const intent = assetType === 'year_graphic'
                ? (window.ACDLDesignerYearStyle.vectorYearLibrary.find(asset => asset.id === design.yearArt?.assetId)?.label ?? '연도 타이포그래피') + ' · 2027'
                : window.ThemeCurator.describeCoverDirection(brief, assetType === 'photo');
            return {...slot, assetSpec:{assetType,intent,promptSeed:intent},
                ...(slot.displayLabel ? {frameEffects:style.frameEffects, uploadGuideText:window.ThemeCopywriter.uploadGuideText(assetType)} : {})};
        });
        return {...design, archetype, coverStyleTokens:style,
            yearOnly,
            conceptNote:`${layout.label} · ${style.backgroundType} 배경으로 ‘${values.title}’ 표현`, wireframe:{...layout,slots,label:yearOnly
                ? `대형 숫자 · ${yearTreatmentLabels[style.yearTreatment] ?? (style.yearTreatment === 'accent' ? '강조색' : '단색')}`
                : layout.label}};
    }

    function reviseCover(values, selected, mode, variation, history) {
        const wireframe = selected.wireframe;
        if (!mode || mode === 'new' || !wireframe) {
            return recommendCoverAlternatives(values,selected,variation,history);
        }
        const style = selected.coverStyleTokens;
        const offsets = [0,1];
        if (mode === 'number') {
            const treatments = ['outline','two-tone','overprint','serif','solid'].filter(treatment => treatment !== (style.yearTreatment ?? 'solid'));
            return offsets.map(offset => {
                const yearTreatment = treatments[(variation + offset) % treatments.length];
                return {...selected,coverStyleTokens:{...style,yearTreatment},
                    wireframe:{...wireframe,label:'숫자 표현 · ' + yearTreatmentLabels[yearTreatment]}};
            });
        }
        if (mode === 'background') {
            const papers = ['#FFF4E2','#E9EFF9','#F0E9F6','#20242B','#173332','#322337'];
            const luminance = color => [.2126,.7152,.0722].reduce((sum,weight,index) => {
                const channel = parseInt(color.slice(1+index*2,3+index*2),16)/255;
                return sum + weight*(channel <= .04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4);
            },0);
            const colors = [style.ink, ...(['two-tone','overprint','accent'].includes(style.yearTreatment) ? [style.accent] : [])];
            const contrast = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
            const candidates = papers.filter(paper => paper !== style.paper &&
                colors.every(color => contrast(luminance(paper),luminance(color)) >= 3));
            return offsets.map(offset => {
                const paper = candidates.length ? candidates[(variation+offset)%candidates.length] : style.paper;
                const backgroundType = ['solid','paper','grid'].filter(type => type !== style.backgroundType)[offset];
                return {...selected,coverStyleTokens:{...style,paper,backgroundType},
                    wireframe:{...wireframe,label:'다른 배경 · ' + ({solid:'단색',paper:'종이 질감',grid:'격자'})[backgroundType]}};
            });
        }
        const alternatives = recommendCoverAlternatives(values,selected,variation,history);
        return offsets.map(offset => {
            const other = alternatives[offset]?.wireframe;
            const signature = frame => frame?.slots.map(slot => slot.role).sort().join(',');
            const geometry = frame => frame.slots.map(({xPct,yPct,wPct,hPct}) => [xPct,yPct,wPct,hPct]).join(';');
            const reuse = other && signature(other) === signature(wireframe) &&
                geometry(other) !== geometry(wireframe);
            const slotGroups = new Map();
            const slots = wireframe.slots.map(slot => {
                if (reuse) {
                    const index = slotGroups.get(slot.role) ?? 0;
                    slotGroups.set(slot.role,index+1);
                    const {xPct,yPct,wPct,hPct} = other.slots.filter(part => part.role === slot.role)[index];
                    return {...slot,xPct,yPct,wPct,hPct};
                }
                const scale = offset ? .9 : .84;
                return {...slot,xPct:offset ? 100-(slot.xPct+slot.wPct)*scale-5 : slot.xPct*scale+8,
                    yPct:offset ? slot.yPct*scale+5 : 100-(slot.yPct+slot.hPct)*scale-8,
                    wPct:slot.wPct*scale,hPct:slot.hPct*scale};
            });
            return {...selected,wireframe:{...wireframe,slots,label:reuse ? '다른 구성 · ' + other.label : offset ? '다른 구성 · 좌우 재배치' : '다른 구성 · 상하 재배치'}};
        });
    }

    const yearTreatmentLabels = {outline:'윤곽선', 'two-tone':'두 가지 색',overprint:'숫자 겹침',serif:'명조체',solid:'굵은 단색'};

    function recommendCoverAlternatives(values, selected, variation = 0, seen = []) {
        const history = [...seen, selected.yearArt?.digits].filter(Boolean);
        const habitCompositions = ['grid','check','dots'];
        const requestedHabit = /점|원형/.test(values.direction) ? 'dots'
            : /격자|그리드/.test(values.direction) ? 'grid'
            : /큰 체크|굵은 체크/.test(values.direction) ? 'check' : null;
        const currentHabit = selected.habitComposition || 'grid';
        const alternatives = habitCompositions.filter(composition => composition !== currentHabit);
        if (requestedHabit && alternatives.includes(requestedHabit)) {
            alternatives.splice(alternatives.indexOf(requestedHabit), 1);
            alternatives.unshift(requestedHabit);
        }
        const brief = [values.title, values.description, values.direction].filter(Boolean).join(' ');
        const flexiblePhotos = !values.coverType && (values.coverCount === '' || values.coverCount == null)
            && !['numeric','multi'].includes(selected.type) && values.preset !== 'habits'
            && selected.yearFocus !== 'only'
            && !/사진|이미지\s*\d|무사진|\d\s*(?:장|컷)|숫자형/.test(brief)
            && !window.DesignerSampleCatalog.forPage('cover').some(sample => sample.layout.keywords?.test(brief));
        const previousYearAssets = [selected.yearArt?.assetId].filter(Boolean);
        const usedArchetypes = [selected.archetype].filter(Boolean);
        return [1,2].map((offset, index) => {
            const varyPhotoCount = flexiblePhotos && index === 0;
            const design = recommendCover({...values, coverType:varyPhotoCount ? '' : selected.type,
                coverCount:varyPhotoCount ? 1 - selected.photos : selected.photos, previousYearAsset:previousYearAssets},
                variation + offset, history);
            if (design.yearArt) {
                history.push(design.yearArt.digits);
                if (design.yearArt.assetId) previousYearAssets.push(design.yearArt.assetId);
            }
            if (values.preset === 'habits') design.habitComposition = alternatives[index];
            if (values.preset === 'habits') return design;
            const candidate = composeCover(values,design,variation+offset,usedArchetypes);
            usedArchetypes.push(candidate.archetype);
            return candidate;
        });
    }

    // The designer currently uses a 4:3 desk-cover canvas and a 2027 calendar.
    const numericCanvas = { width: 400, height: 300, artworkHeight: 246 };
    function composeNumericDigits(year) {
        const { width, artworkHeight } = numericCanvas;
        const digits = String(year).split('');
        const stacked = Math.random() < 0.4;
        const columns = stacked ? Math.ceil(digits.length / 2) : digits.length;
        const rows = Math.ceil(digits.length / columns);
        const glyphWidth = 84;
        const glyphHeight = 100;
        const gap = 12;
        const rowGap = 8;
        const blockWidth = columns * glyphWidth + (columns - 1) * gap;
        const blockHeight = rows * glyphHeight + (rows - 1) * rowGap;
        const scale = Math.min(width * 0.92 / blockWidth, artworkHeight * 0.98 / blockHeight)
            * (0.72 + Math.random() * 0.28);
        const align = [0.12, 0.5, 0.88][Math.floor(Math.random() * 3)];
        const left = (width - blockWidth * scale) * align;
        const top = (artworkHeight - blockHeight * scale) * (0.15 + Math.random() * 0.7);

        return digits.map((digit, index) => ({
            digit, fill: index,
            x: Math.round(left + (index % columns) * (glyphWidth + gap) * scale),
            y: Math.round(top + Math.floor(index / columns) * (glyphHeight + rowGap) * scale),
            width: Math.round(glyphWidth * scale), height: Math.round(glyphHeight * scale)
        }));
    }

    function recommendNumericCover(year, brief, direction = '', seen = [], options = {}, previousYearAsset) {
        const pick = options => options[Math.floor(Math.random() * options.length)];
        const distance = (a, b) => a.reduce((sum, digit, index) => {
            const other = b[index];
            return sum + Math.hypot(digit.x - other.x, digit.y - other.y,
                digit.width - other.width, digit.height - other.height);
        }, 0) / a.length;
        const history = seen.filter(candidate => candidate?.length === String(year).length);
        let best = null;
        let separation = -1;
        for (let attempt = 0; attempt < 72; attempt++) {
            const candidate = composeNumericDigits(year);
            const nearest = history.reduce((minimum, previous) => Math.min(minimum, distance(candidate, previous)), Infinity);
            if (nearest > separation) {
                best = candidate;
                separation = nearest;
            }
            if (nearest >= 14) break;
        }
        const warm = [['#FFF4E4','#512F2C','#A33E2A','#75471B','#375B48'], ['#FCEBDC','#5B263E','#944233','#4C5033','#385693']];
        const cool = [['#F1F4FF','#162B55','#3349A5','#285D54','#91402C'], ['#EAF4ED','#123F3A','#35549A','#785227','#852F62']];
        const temperatureOf = text => /따뜻|포근|아이보리/.test(text) ? warm
            : /차분|차갑|시원/.test(text) ? cool : null;
        const [paper, ink, accent, third, fourth] = pick(temperatureOf(direction) ?? temperatureOf(brief)
            ?? [...warm, ...cool, ['#181F32','#F4F2E0','#FFAA94','#A1DED9','#BFC4FC']]);
        const backgroundOf = text => /배경\s*(없|없이)/.test(text) ? 'plain'
            : /그라데이션|색 변화/.test(text) ? 'texture'
            : /도형\s*배경/.test(text) ? 'geometry' : null;
        const background = backgroundOf(direction) ?? backgroundOf(brief) ?? pick(['plain','band','geometry','texture']);
        const colorPreference = ['mono','pair','digit'].includes(options.color) ? options.color : 'auto';
        const formPreference = ['vector','font'].includes(options.form) ? options.form : 'auto';
        const colorModeOf = text => /단색/.test(text) ? 'mono' : /숫자별/.test(text) ? 'digit' : null;
        const colorMode = colorPreference === 'auto'
            ? colorModeOf(direction) ?? colorModeOf(brief) ?? pick(['mono','mono','pair','digit'])
            : colorPreference;
        const preferredPath = window.VisualStylist.recommendYearVector(direction || brief, previousYearAsset);
        const form = formPreference === 'auto' ? (['split-flap','dot-mosaic'].includes(preferredPath.assetId) ? 'vector' : pick(['vector','font'])) : formPreference;
        const font = /명조|세리프/.test(direction) ? 'serif' : pick(['sans','serif']);
        const palette = [ink, accent, third, fourth];
        const pathStyle = form === 'vector' ? preferredPath : {stroke:16, round:false};
        const digits = best.map(({ fill, ...digit }) => ({
            ...digit,
            color: colorMode === 'mono' ? ink : colorMode === 'pair' ? (fill < best.length / 2 ? ink : accent)
                : palette[fill % palette.length]
        }));
        return { type:'numeric', layout:'numeric', photos:0, background, paper, ink, accent, titleStyle:'year',
            yearArt: { year, digits, ...pathStyle, form, font, colorMode, preferences: {color:colorPreference, form:formPreference}, orbit: Math.round(Math.random() * numericCanvas.width) } };
    }

    function renderObjectHint(type) {
        const labels = {photo:'사진', illustration:'일러스트', shape:'도형'};
        const icons = {
            photo:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/>',
            illustration:'<path d="m10 13 8-9 2 2-8 9zM11 14c-3-1-5 0-5 3 0 2-1 3-3 3 4 2 9 0 9-4z"/>',
            shape:'<rect x="3" y="3" width="10" height="10" rx="1"/><circle cx="15" cy="15" r="6"/>'
        };
        const label = labels[type];
        return `<span class="design-object-hint" aria-label="${label}" role="img"><svg viewBox="0 0 24 24" aria-hidden="true"
            fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[type]}</svg>
            <span aria-hidden="true">${label}</span></span>`;
    }

    function renderCoverWireframe(item, design, {escapeHtml, monthlyPalette}) {
        const layout = design.wireframe;
        const style = design.coverStyleTokens;
        const hex = value => /^#[\da-f]{6}$/i.test(value);
        if (!layout || !style || ![style.paper,style.ink,style.accent].every(hex)) return '';
        const {paper,ink,accent,backgroundType} = style;
        const background = {
            paper:`repeating-linear-gradient(112deg,${ink}0c 0 1px, transparent 1px 4px),${paper}`,
            split:`linear-gradient(135deg,${paper} 62%,color-mix(in srgb,${paper} 85%,${accent}) 62%)`,
            band:`linear-gradient(0deg,${accent}33 15%,transparent 15%),${paper}`,
            ruled:`repeating-linear-gradient(0deg,transparent 0 10px,${ink}19 10px 11px),${paper}`,
            grid:`repeating-linear-gradient(0deg,transparent 0 9px,${ink}19 9px 10px),repeating-linear-gradient(90deg,transparent 0 9px,${ink}19 9px 10px),${paper}`
        };
        const palette = monthlyPalette?.length === 12 && monthlyPalette.every(hex) ? monthlyPalette : Array(12).fill(accent);
        const tiles = (dots = false) => palette.map((color,i) =>
            `<span class="grid place-items-center ${dots ? 'rounded-full aspect-square' : 'rounded'}" style="background:${color}33">${dots ? '' : i+1}</span>`).join('');
        const graphic = design.yearArt ? window.ACDLDesignerYearStyle.renderNumericCover(item,design,
            {numericCanvas,escapeHtml,monthlyPalette,artworkOnly:true}) : '';
        const label = slot => `<div class="grid h-full auto-rows-fr gap-1" style="grid-template-columns:repeat(${Math.ceil(Math.sqrt(slot.role === 'art' ? Math.max(1,design.photos) : 1))},minmax(0,1fr))">
            ${Array.from({length:slot.role === 'art' ? Math.max(1,design.photos) : 1}, () =>
                `<div class="design-object-frame grid place-items-center min-h-0 min-w-0 overflow-hidden rounded border border-dashed" style="background:${paper};border-color:${accent}">${renderObjectHint((slot.role === 'photo' || slot.role === 'art' && design.photos) ? 'photo' : 'illustration')}</div>`).join('')}</div>`;
        const content = {
            art:label, symbol:label,
            caption:() => `<small>${escapeHtml(item.cover_subtitle)}</small>`,
            photo:() => `<div class="design-object-frame grid h-full place-items-center" style="background:${accent}20;border-radius:${Number(style.frameEffects?.radius) || 0}px">${renderObjectHint('photo')}</div>` ,
            title:() => layout.archetype === 'three_photo_strip'
                ? `<div class="grid h-full place-content-center gap-1 overflow-hidden text-center">
                    <small style="font-size:1.6cqw;letter-spacing:.28em">${escapeHtml(item.cover_subtitle || 'Calendar')}</small>
                    <span class="truncate" style="font:italic 4cqw Georgia,serif">${escapeHtml(item.title)}</span></div>`
                : `<div class="grid h-full content-center overflow-hidden" style="background:${design.archetype === 'full_bleed_overlay' ? paper : 'transparent'}">
                <strong class="line-clamp-3 leading-tight break-words" style="font-size:${design.archetype === 'typo_poster' ? 8 : 4}cqw">${escapeHtml(item.title)}</strong>
                <small class="truncate" style="font-size:2cqw">${escapeHtml(item.cover_subtitle)}</small></div>`,
            panel:() => `<div class="h-full" style="background:${accent}66"></div>`,
            circle:() => '<div class="mx-auto h-full aspect-square rounded-full bg-white"></div>',
            bubble:() => `<div class="grid h-full place-items-center rounded-full border border-current bg-white px-1 text-center text-[2cqw]">${escapeHtml(item.title)}</div>`,
            rules:() => `<div class="h-full" style="background:repeating-linear-gradient(to bottom,${accent}80 0 1px,transparent 1px 16.6%)"></div>`,
            card:() => '<div class="h-full border-4 border-double border-current bg-white/75"></div>',
            year:() => {
                const treatment = style.yearTreatment;
                if (!design.yearFocus && !treatment) return graphic || `<b style="font-size:${layout.archetype === 'hello_year_ruled' ? 13 : 8}cqw">${layout.archetype === 'hello_year_ruled' ? 'Hello ' : ''}2027</b>`;
                const text = (digits,x,length,attributes) => `<text x="${x}" y="79" textLength="${length}" lengthAdjust="spacingAndGlyphs" ${attributes}>${digits}</text>`;
                let layers = text('2027',1,98,`fill="${treatment === 'accent' ? accent : ink}"`);
                if (treatment === 'two-tone') layers = text('20',1,48,`fill="${accent}"`) + text('27',51,48,`fill="${ink}"`);
                if (treatment === 'outline') layers = text('2027',2,96,`fill="none" stroke="${ink}" stroke-width="2"`);
                if (treatment === 'overprint') layers += text('2027',5,90,`fill="none" stroke="${accent}" stroke-width="1" font-family="cursive" font-style="italic" font-weight="400" font-size="63"`);
                return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-label="2027" role="img" font-size="105" font-weight="800" font-family="${treatment === 'serif' ? 'serif' : 'sans-serif'}">${layers}</svg>`;
            },
            line:() => '<div class="border-t border-current"></div>',
            blank:() => `<div class="design-object-frame grid h-full place-items-center rounded border border-dashed border-current">${renderObjectHint('shape')}</div>`,
            index:() => `<div class="grid h-full grid-cols-4 grid-rows-3 gap-1">${tiles()}</div>`,
            scatter:() => `<div class="grid grid-cols-12 gap-1">${tiles(true)}</div>`
        };
        return `<div data-cover-archetype="${layout.archetype}" class="relative h-full overflow-hidden" style="container-type:inline-size;background:${background[backgroundType] ?? paper};color:${ink};font-size:3cqw">${layout.slots.filter(slot => !design.yearOnly || slot.role === 'year').map(slot =>
            `<div class="absolute overflow-hidden" style="left:${slot.xPct}%;top:${slot.yPct}%;width:${slot.wPct}%;height:${slot.hPct}%;z-index:${slot.zIndex}">${content[slot.role](slot)}</div>`).join('')}</div>`;
    }

    function renderRecommendedCover(item, theme, {escapeHtml, illustrationSource, illustrationPlaceholder, yearPhoto, monthlyPalette}) {
        if (theme?.wireframe) {
            const preview = renderCoverWireframe(item,theme,{escapeHtml,monthlyPalette});
            if (preview) return preview;
        }
        if (theme?.type === 'numeric') return window.ACDLDesignerYearStyle.renderNumericCover(item, theme, {numericCanvas, escapeHtml, monthlyPalette});
        if (!theme || !Object.hasOwn(coverLayouts, theme.layout) || !Object.hasOwn(coverBackgrounds, theme.background) ||
            ![0,1,2,3,4,8].includes(theme.photos) || ![theme.paper,theme.ink,theme.accent].every(color => /^#[\da-f]{6}$/i.test(color))) return '';
        const frame = n => '<div class="relative grid min-h-0 min-w-0 place-items-center overflow-hidden border border-current/20 bg-white/35 text-[9px]">' +
            (n === 1 && illustrationSource(item.illustration_image) ? '<img class="absolute inset-0 h-full w-full object-cover" src="' + escapeHtml(item.illustration_image) + '" alt="표지 이미지">' : illustrationPlaceholder(n - 1, theme.accent)) + '</div>';
        const titleStyle = Object.hasOwn(coverTitleStyles, theme.titleStyle) ? theme.titleStyle : 'editorial';
        const compactTitle = ['splitSide','graphicSide','surround'].includes(theme.layout);
        const titleSize = compactTitle ? '5cqw' : String(item.title ?? '').length > 22 ? '5cqw' : '7cqw';
        const name = '<h3 class="font-semibold leading-tight" style="font-size:' + (titleStyle === 'year' ? '4cqw' : titleSize) + '">' + escapeHtml(item.title) + '</h3>';
        const subtitle = typeof item.cover_subtitle === 'string' && item.cover_subtitle.trim()
            ? '<p class="leading-tight" style="font-size:2.5cqw">' + escapeHtml(item.cover_subtitle) + '</p>' : '';
        const year = '<span class="leading-none" style="font-size:' + (titleStyle === 'year' ? (compactTitle ? '9cqw' : '14cqw') : '4.5cqw') + '">2027</span>';
        const label = '<span class="font-sans tracking-[0.16em]" style="font-size:2.15cqw">CALENDAR</span>';
        const heading = titleStyle === 'year' ? year + label + name + subtitle
            : titleStyle === 'stacked' ? name + year + label + subtitle
            : '<span class="font-sans tracking-[0.16em]" style="font-size:2.15cqw">2027 CALENDAR</span>' + name + subtitle;
        const title = '<div class="relative z-10 grid min-w-0 gap-1 break-words" data-cover-title-style="' + titleStyle + '">' + heading + '</div>';
        const composition = resolveCoverComposition(theme);
        const frames = Array.from({length:composition.photoCount}, (_,i) => frame(i+1));
        const columns = composition.columns?.map(track => track + 'fr').join(' ');
        const grid = (columns, contents) => '<div class="grid min-h-0 gap-1" style="grid-template-columns:repeat(' + columns + ',minmax(0,1fr))">' + contents.join('') + '</div>';
        let body;
        switch (composition.layout) {
            case 'full': body = '<div class="absolute inset-0 grid">' + frames[0] + '</div><div class="absolute bottom-4 left-4 max-w-[80%] bg-white/90 p-2">' + title + '</div>'; break;
            case 'splitSide':
            case 'graphicSide': body = '<div class="grid min-h-0 items-center gap-3" style="grid-template-columns:' + columns + '"><div class="grid h-full">' + frames[0] + '</div>' + title + '</div>'; break;
            case 'surround': body = grid(composition.gridColumns,[...frames.slice(0,composition.titleSlot),'<div class="grid place-items-center text-center">' + title + '</div>',...frames.slice(composition.titleSlot)]); break;
            case 'feature': body = title + '<div class="grid min-h-0 gap-1" style="grid-template-columns:' + columns + '">' + frames[0] + grid(1,frames.slice(1)) + '</div>'; break;
            case 'row': body = title + grid(composition.gridColumns,frames); break;
            case 'grid': body = title + grid(composition.gridColumns,frames); break;
            case 'illustration': body = title + (illustrationSource(item.illustration_image) ? frame(1) : '<div aria-hidden="true" class="grid grid-cols-3 items-center gap-2 opacity-80"><span class="aspect-square rounded-full" style="background:var(--accent)"></span><span class="aspect-square rotate-12 rounded-lg bg-current"></span><span class="aspect-square rounded-t-full border-4 border-current"></span></div>'); break;
            case 'type':
                if (theme.yearLayout) { body = window.ACDLDesignerYearStyle.renderYearTypography(item,theme,{yearPhoto,escapeHtml}); break; }
                body = '<div class="self-center justify-self-center rounded border border-current p-4 text-center">' + title + '</div>'; break;
            case 'center': body = title + '<div class="mx-auto grid" style="width:' + composition.photoWidth * 100 + '%">' + frames[0] + '</div>'; break;
            case 'decorated': body = title + '<div class="mx-auto grid border-4 border-white/70" style="width:' + composition.photoWidth * 100 + '%">' + frames[0] + '</div>'; break;
            default: body = title + frames[0];
        }
        const backgrounds = {
            plain:'none', band:'linear-gradient(0deg,var(--accent) 22%,transparent 22%)',
            geometry:'linear-gradient(140deg,var(--accent) 21%,transparent 21%)',
            pattern:'radial-gradient(var(--accent) 1px,transparent 1px)',
            theme:'radial-gradient(ellipse at 12% 22%,var(--accent) 0 8%,transparent 9%),radial-gradient(ellipse at 88% 80%,var(--accent) 0 9%,transparent 10%)',
            texture:'linear-gradient(125deg,transparent 28%,#ffffff77 28% 42%,transparent 42% 66%,#ffffff66 66% 79%,transparent 79%)'
        };
        return '<div class="relative grid h-full w-full min-h-0 gap-2 overflow-hidden p-4 ' + (theme.serif ? 'font-serif' : 'font-sans') + (theme.type === 'type' && theme.yearLayout === 'crop' ? ' cover-year-crop' : '') +
            '" style="--year-ink:' + theme.ink + ';--accent:' + theme.accent + ';container-type:inline-size;background-color:' + theme.paper + ';color:' + theme.ink + ';background-image:' +
            backgrounds[theme.background] + ';background-size:' + (theme.background==='pattern' ? '12px 12px' : 'cover') +
            ';grid-template-rows:' + composition.rows.map(track => track === 'auto' ? track : 'minmax(0,' + track + 'fr)').join(' ') + '">' + body + '</div>';
    }


    window.CoverArtDirector = Object.freeze({coverTypes, coverLayouts, coverBackgrounds, coverTitleStyles, numericCanvas, renderObjectHint, recommendCover, composeCover, recommendCoverAlternatives, reviseCover, resolveCoverComposition, renderRecommendedCover});
})();
