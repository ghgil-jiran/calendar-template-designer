(() => {
    'use strict';

    const profilePapers = Object.freeze({soft:'#FFF4EC',warm:'#FBF1DF',neutral:'#FAFAF7',bright:'#F6F8FF'});

    function defaultPaperStyle(palette) {
        return {paper_bg:profilePapers[palette] ?? '#F5F1E8', ink_primary:'#23211E'};
    }

    function monthAccent(index) {
        return ['#45645A','#7D4F62','#355E80','#805C30'][Math.floor(index / 3)];
    }

    const numberPalette = Object.freeze(['#34526b','#803d53','#376548','#664882','#89501e','#216366','#8a422d','#425685','#675628','#834639','#4b5267','#60413c']);

    function monthPrimary(draft, index) {
        if (draft.design_preset === 'numbers') return numberPalette[index];
        const accent = draft.months?.find(month => month.month === index + 1)?.accent;
        return /^#[\da-f]{6}$/i.test(accent) ? accent : monthAccent(index);
    }

    function describeBookStyle(draft) {
        return {
            sharedStyleTokens: {
                baseBackgroundHex:draft.global_style_lock?.paper_bg ?? defaultPaperStyle().paper_bg,
                inkColor:draft.global_style_lock?.ink_primary ?? defaultPaperStyle().ink_primary
            },
            monthlyStyleTokens: Array.from({length:12}, (_, index) => ({
                month:index + 1, primary:monthPrimary(draft, index)
            }))
        };
    }

    const backgrounds = {
        frame_margin_split:['split','grid','band'], photo_album_grid:['paper','solid','grid'], full_bleed_overlay:['none'],
        year_only_focus:['paper','band'], symbol_year_merge:['solid','split'],
        typo_poster:['ruled','paper'], pattern_scatter_center:['solid','paper'],
        art_canvas_footnote:['paper','solid'], editorial_ticket_split:['grid','band'],
        index_grid_12:['solid','paper'], diy_blank_prompt:['grid','solid']
    };

    function coverStyle(archetype, design, direction, variation) {
        const sample = window.DesignerSampleCatalog.findLayout('cover',archetype);
        if (sample) {
            const index = variation % sample.style.variation.paper.length;
            const pool = backgrounds[archetype] ?? ['solid','paper','band'];
            const backgroundType = pool.length > 1 ? pool[(variation + Math.floor(variation / sample.style.variation.paper.length)) % pool.length] : pool[0] ?? 'solid';
            return {backgroundType,styleSampleId:sample.style.id,yearTreatment:sample.style.observed.yearTreatment,paper:sample.style.variation.paper[index],
                ink:sample.style.variation.ink[index],accent:sample.style.observed.accent ?? '#79746D',
                frameEffects:{radius:sample.style.observed.radius ?? 0,borderStyle:'none'},photoTone:sample.style.observed.photoTone};
        }
        const pool = backgrounds[archetype];
        const paper = /따뜻|아이보리/.test(direction) ? '#F8F1E4' : design.paper;
        const linear = channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        const luminance = hex => [.2126,.7152,.0722].reduce((sum, weight, i) =>
            sum + weight * linear(Number.parseInt(hex.slice(i*2+1,i*2+3),16) / 255), 0);
        const contrast = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        const paperLight = luminance(paper);
        const ink = contrast(luminance(design.ink),paperLight) >= 4.5 ? design.ink
            : contrast(0,paperLight) >= 4.5 ? '#000000' : '#FFFFFF';
        const backgroundType = /단색|배경 없이/.test(direction) && pool.includes('solid') ? 'solid' : pool[variation % pool.length];
        return {backgroundType,paper,ink,accent:design.accent,
            frameEffects:{radius:archetype === 'full_bleed_overlay' ? 0 : 8, borderStyle:'dashed'},
            ...(backgroundType === 'paper' ? {assetSpec:{assetType:'texture', intent:'색을 방해하지 않는 매트 종이의 미세한 결'}} : {})};
    }

    const monthBackStyles = [
        {id:'editorial',label:'계절 화보 · 월별 포인트',pattern:'solid',zone:'page',rhythm:'monthly',type:'serif',samples:[3,9,20]},
        {id:'album',label:'사진 앨범 · 고정 종이 질감',pattern:'paper',zone:'page',rhythm:'fixed',type:'serif',samples:[8,10,16]},
        {id:'blocks',label:'컬러 블록 · 월별 정보 영역',pattern:'block',zone:'information',rhythm:'monthly',type:'sans',samples:[2,6,15]},
        {id:'planner',label:'기록 중심 · 계절별 색면',pattern:'band',zone:'header',rhythm:'seasonal',type:'sans',samples:[5,12,13,18]},
        {id:'motifs',label:'테마 일러스트 · 계절 모티프와 특별 월',pattern:'motif',zone:'margin',rhythm:'seasonal-with-special-months',type:'sans',samples:[1,4,7,11,14,17]}
    ];
    function monthBackStyle(draft,page) {
        const style = monthBackStyles.find(item => item.id === draft.month_back_design?.style);
        if (!style || page.role !== 'month-back' || ['4','5'].includes(page.layout)) return null;
        const season = Math.floor((page.month % 12) / 3);
        const seasonal = [['#F0F4FA','#37567B'],['#F6EEF1','#88495F'],['#ECF5F2','#276956'],['#F9F0E4','#875328']];
        const [seasonPaper,seasonInk] = seasonal[season];
        const monthColor = draft.months?.find(month => month.month === page.month)?.accent;
        const accent = style.rhythm === 'monthly' ? (/^#[\da-f]{6}$/i.test(monthColor) ? monthColor : monthAccent(page.month-1)) : style.rhythm === 'fixed' ? '#68503B' : seasonInk;
        const special = style.id === 'motifs' && (page.month === 2 || page.month === 12);
        return {id:style.id,referenceSamples:style.samples, ink:'#23211E', accent,
            headingStyle:{font:style.type, emphasis:style.id === 'blocks' ? 'large' : 'standard'},
            background:{pattern:style.pattern, zone:style.zone, rhythm:style.rhythm,
                color:style.id === 'album' ? '#F7F3E9' : special ? '#FFF0E5' : style.id === 'editorial' || style.id === 'blocks' ? '#FFFCF8' : seasonPaper,
                edge:style.pattern === 'block' || style.pattern === 'band' ? 'straight' : 'none',
                texture:style.pattern === 'paper' ? 'paper-grain' : null,
                motif:style.pattern === 'motif' ? special ? 'celebration' : ['snow','petals','leaves','dots'][season] : null}};
    }

    const reviewFaceStyles = [
        {background:{pattern:'solid',color:'#F8F1E3'},ink:'#372C23',accent:'#92532C'},
        {background:{pattern:'solid',color:'#EAF1FA'},ink:'#20334F',accent:'#325F91'},
        {background:{pattern:'solid',color:'#EDF4EC'},ink:'#243B2B',accent:'#416D50'}
    ];
    const interiorProfiles={
        'theme-preset-2027-family-home':{
            colors:['#496573','#4e6c45','#4e6c45','#4e6c45','#4e6c45','#426e65','#426e65','#426e65','#8c513b','#8c513b','#8c513b','#496573'],
            decorations:['prev_32','prev_41'], motif:'album'
        },
        'theme-bundle-korea-small-cities':{
            colors:['#2f667a','#656080','#8b4e64','#93583f','#477650','#326e6a','#366783','#24756e','#5a723f','#77594a','#89553f','#4a6678'],
            decorations:['prev_32','prev_42','prev_43'], motif:'route'
        }
    };
    const hex=value=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value);
    const tint=(paper,color,opacity)=>'#'+[1,3,5].map(i=>Math.round(
        parseInt(paper.slice(i,i+2),16)*(1-opacity)+parseInt(color.slice(i,i+2),16)*opacity
    ).toString(16).padStart(2,'0')).join('');
    function coverBackground(draft) {
        const design=draft.cover?.cover_design ?? {};
        const tokens=design.coverStyleTokens ?? design;
        const asset=window.CoverBackgroundCatalog?.get(tokens.backgroundAssetId);
        const palette=asset?.activePalette?.colors?.filter(hex) ?? [];
        const fullPhoto=design.archetype==='full_bleed_overlay'&&design.type!=='illustration';
        if(fullPhoto){
            const paper=draft.global_style_lock?.paper_bg;
            return {paper:hex(paper)?paper:'#faf6ed',accent:monthPrimary(draft,0),type:'paper',key:'full-photo'};
        }
        return {
            paper:palette[0] ?? (hex(tokens.paper)?tokens.paper:'#faf6ed'),
            accent:palette[1] ?? (hex(tokens.accent)?tokens.accent:'#45645a'),
            type:asset?.category ?? tokens.backgroundType ?? 'solid',
            key:JSON.stringify([tokens.paper,tokens.accent,tokens.backgroundType,tokens.backgroundAssetId,tokens.backgroundDesign])
        };
    }

    function automaticInterior(draft,page,profile,config,override) {
        const cover=coverBackground(draft);
        const composition=window.LayoutArchitect.reviewComposition(page,draft);
        const monthly=page.role.startsWith('month-')&&page.month>=1&&page.month<=12;
        if(!monthly&&!['annual','scheduler','habit-annual','number-annual','scheduler-layout'].includes(composition.arrangement))return null;
        const seasonal=monthly?(profile?.colors[page.month-1]??tint(monthPrimary(draft,page.month-1),numberPalette[page.month-1],.62)):cover.accent;
        const accent=hex(override.accent)?override.accent:tint(tint(seasonal,cover.accent,.55),'#23211e',.27);
        const paper=tint('#ffffff',cover.paper,.45);
        const tintPaper=tint(paper,accent,.10);
        const shape=(x,y,width,height,fill)=>({x,y,width,height,fill});
        const corners=[shape(0,0,14,3,tintPaper),shape(91,0,9,6,tint(paper,accent,.34)),shape(0,97,18,3,tintPaper)];
        const back=page.role==='month-back';
        const planner=back&&['monthly-planner','habit-tracker','number-memo'].includes(composition.arrangement);
        const photoPage=back&&!planner&&composition.main?.includes('images');
        const photoPanel=photoPage&&['paper','none','solid','texture'].includes(cover.type);
        const annualTreatment=!monthly&&['paper','texture','pattern','illustration','organic'].includes(cover.type);
        let shapes=[];
        if(planner)shapes=[shape(2,2,96,96,'#ffffff')];
        else if(photoPanel)shapes=[shape(1,1,98,composition.arrangement==='rows'?82:98,tintPaper)];
        else if(annualTreatment)shapes=[shape(0,0,20,3,tintPaper),shape(93,94,7,6,tintPaper)];
        else if(page.role!=='month-front')shapes=corners;
        const decorations=profile?.decorations??['prev_32','prev_41','prev_42','prev_43'];
        const assetId=override.decoration??decorations[(page.month-1)%decorations.length];
        const decoration=back&&override.decoration!==false&&config.decoration!==false&&
            (planner||photoPage||profile||typeof override.decoration==='string')
            ? {assetId,x:92,y:2,width:4,height:4}:null;
        const color=hex(override.paper)?override.paper:photoPage?tint(paper,accent,.20):planner||page.role==='month-front'?tintPaper:paper;
        return {accent,color,weekdayFill:page.role==='month-front'?tint(color,accent,.18):null,
            shapes:config.motif===false||override.motif===false?[]:shapes,decoration};
    }

    function followCover(draft,previous) {
        if(previous&&coverBackground(draft).key===coverBackground(previous).key)return draft;
        return {...draft,interior_style:{...draft.interior_style,version:2}};
    }

    function interiorStyle(draft,page){
        const config=draft.interior_style??{};
        const profile=interiorProfiles[draft.set_id]??interiorProfiles[draft.theme_classification?.profileId];
        if(config.enabled===false||!['inside-front','inside-back','month-front','month-back'].includes(page.role))return null;
        const override=config.pages?.[page.number]??{};
        if(override.enabled===false)return null;
        if(config.version===2)return automaticInterior(draft,page,profile,config,override);
        if(!profile||(!page.month&&!['annual','scheduler'].includes(page.layout)))return null;
        const tokens=draft.cover?.cover_design?.coverStyleTokens??draft.cover?.cover_design??{};
        const paper=hex(tokens.paper)?tokens.paper:'#faf6ed';
        const sharedAccent=hex(tokens.accent)?tokens.accent:profile.colors[0];
        const accent=hex(override.accent)?override.accent:(page.month?profile.colors[page.month-1]:sharedAccent);
        const color=hex(override.paper)?override.paper:tint('#ffffff',page.month?accent:paper,page.month?0.09:0.68);
        const fill=tint(color,accent,.28);
        const shapes=config.motif===false||override.motif===false?[]:profile.motif==='route'
            ? [{x:0,y:0,width:100,height:1.5,fill},{x:0,y:1.5,width:24,height:.8,fill:accent}]
            : [{x:0,y:0,width:100,height:1.25,fill},{x:90,y:0,width:10,height:1.25,fill:accent}];
        const decoration=page.role==='month-back'&&override.decoration!==false&&config.decoration!==false
            ? {assetId:override.decoration??profile.decorations[(page.month-1)%profile.decorations.length],x:79,y:2,width:6,height:6} : null;
        return {accent,color,weekdayFill:page.role==='month-front'?tint(color,accent,.18):null,shapes,decoration};
    }
    function withInteriorStyle(draft){
        return !draft.interior_style&&interiorProfiles[draft.set_id]?{...draft,interior_style:{version:1}}:draft;
    }
    function reviewFaceStyle(draft,page) {
        const authored=monthBackStyle(draft,page) ?? (page.role !== 'cover' ? reviewFaceStyles[draft.face_designs?.[page.role]?.style] : null);
        const interior=interiorStyle(draft,page);
        if(!interior)return authored;
        const explicit=draft.face_designs?.[page.role]?.style!=null||
            (page.role==='month-back'&&draft.month_back_design?.style_locked===true);
        if(explicit&&draft.interior_style?.version===2)return authored;
        return {...authored,ink:authored?.ink??'#23211e',accent:explicit?(authored?.accent??interior.accent):interior.accent,
            background:{pattern:'solid',...authored?.background,color:explicit||(draft.interior_style?.version!==2&&authored?.background?.texture)
                ?(authored?.background?.color??interior.color):interior.color},interior};
    }

    function describePageStyle(draft, page) {
        const backStyle = reviewFaceStyle(draft,page);
        if (backStyle) return backStyle;
        const cover = page.role === 'cover' ? draft.cover?.cover_design : null;
        const month = page.month ? draft.months?.find(entry => entry.month === page.month) : null;
        const shared = draft.global_style_lock ?? {};
        return {
            background: {pattern: cover?.background ?? 'solid', color: cover?.paper ?? shared.paper_bg ?? '#F5F1E8'},
            ink: cover?.ink ?? shared.ink_primary ?? '#23211E',
            ...(cover?.accent || month?.accent ? {accent: cover?.accent ?? month.accent} : {}),
            ...(cover?.titleStyle ? {titleStyle: cover.titleStyle} : {}),
            ...(cover?.yearArt?.assetId ? {yearVectorAssetId:cover.yearArt.assetId} : {}),
            ...(cover?.yearLayout ? {yearStyle: {layout: cover.yearLayout, fill: cover.yearFill}} : {})
        };
    }

    const version = '1.6';
    const typographyPresets = Object.freeze({
        'album-type': {label:'앨범 명조 · 활자 연도',font:'serif',yearMode:'type',titleWeight:700,titleScale:1.18,copyScale:1.02,monthFormat:'number-month'},
        'album-art': {label:'간결한 고딕 · 일러스트 연도',font:'sans',yearMode:'artwork',titleWeight:650,titleScale:1.08,copyScale:1.07,monthFormat:'english-month'}
    });

    const coverExpressions = [
        {label:'굵은 고딕 · 연도 강조',font:'sans',yearMode:'type',yearWeight:900,yearSize:52,titleWeight:750,titleScale:1,copyScale:1,calendarWeight:750,calendarScale:.9},
        {label:'굵은 명조 · 제목 강조',font:'serif',yearMode:'type',yearWeight:700,yearSize:42,photoInk:'#FFF3DA',titleWeight:850,titleScale:1.24,copyScale:1.05,calendarWeight:800,calendarScale:1.1},
        {label:'일러스트 연도 · 굵은 제목',font:'sans',yearMode:'artwork',yearWeight:800,yearSize:47,titleWeight:850,titleScale:1.12,copyScale:1,calendarWeight:700,calendarScale:1}
    ];

    const expressionEmphases = [
        {id:'year',label:'연도 중심',yearSize:53,yearWeight:850,titleScale:.93,titleWeight:700},
        {id:'title',label:'제목 중심',yearSize:34,yearWeight:650,titleScale:1.27,titleWeight:850},
        {id:'image',label:'이미지 중심',yearSize:28,yearWeight:600,titleScale:.9,titleWeight:650}
    ];
    const expressionTreatments = [
        {id:'sans-start',label:'왼쪽 고딕',font:'sans',yearAlign:'left',calendarPlacement:'inline'},
        {id:'serif-center',label:'중앙 명조',font:'serif',yearAlign:'center',calendarPlacement:'stacked'},
        {id:'sans-end',label:'오른쪽 고딕',font:'sans',yearAlign:'right',calendarPlacement:'stacked'},
        {id:'serif-start',label:'왼쪽 명조',font:'serif',yearAlign:'left',calendarPlacement:'inline'},
        {id:'artwork',label:'일러스트 연도',font:'sans',yearMode:'artwork',calendarPlacement:'stacked'}
    ];
    const expressionVariants = new Map(expressionEmphases.flatMap(emphasis=>expressionTreatments
        .filter(treatment=>emphasis.id==='year' || treatment.id!=='artwork').map(treatment=>{
            const id=emphasis.id+'.'+treatment.id;
            return [id,{...emphasis,...treatment,id,emphasis:emphasis.id,label:emphasis.label+' · '+treatment.label}];
        })));

    function coverExpressionFor(design) {
        const key = design?.coverExpression;
        return Number.isInteger(key) ? coverExpressions[key] ?? null : expressionVariants.get(key) ?? null;
    }

    function recommendCoverExpressions(design, query, step, count, recent = [], direction = '') {
        const slot = design.wireframe.slots.find(entry=>entry.role==='year');
        const hasTitle=design.wireframe.slots.some(entry=>['title','bubble'].includes(entry.role));
        if(!slot && !hasTitle)return [];
        const artwork = slot?.wPct >= 20 && slot.hPct >= 14
            ? window.DesignerYearAssets.rank({pageRole:'cover',query,width:slot.wPct,height:slot.hPct,photos:design.photos,frame:false})
                .find(asset=>!asset.maskFile) : null;
        const preferred=/제목.{0,12}(강조|크게)|연도.{0,8}(작게|작은|작은 크기)/.test(direction) ? 'title'
            : /이미지.{0,8}(중심|강조)|사진.{0,8}(중심|강조|가리지)|인물.{0,8}가리지/.test(direction) ? 'image'
            : /연도.{0,8}(크게|강조|중심)/.test(direction) ? 'year' : null;
        const font=/명조/.test(direction) ? 'serif' : /고딕/.test(direction) ? 'sans' : null;
        const wantsArt=/일러스트|그림/.test(direction);
        const pool=[...expressionVariants.values()].filter(entry=>entry.id!==design.coverExpression && !recent.includes(entry.id)
            && (slot || entry.emphasis==='title') && (hasTitle || entry.emphasis!=='title')
            && (entry.yearMode!=='artwork' || artwork)
            && (!preferred || entry.emphasis===preferred));
        if (!pool.length)return [];
        const score=entry=>Number(wantsArt && entry.yearMode==='artwork')*2+Number(font===entry.font);
        const rotated=pool.map((_,index)=>pool[(step+index)%pool.length]).sort((a,b)=>score(b)-score(a));
        const chosen=preferred ? [] : expressionEmphases.map(({id})=>rotated.find(entry=>entry.emphasis===id)).filter(Boolean);
        for(const entry of rotated)if(chosen.length<count && !chosen.includes(entry))chosen.push(entry);
        return chosen.slice(0,count).map(expression=>{
            const yearImageId=expression.yearMode==='artwork' ? artwork.id : null;
            return {...design,coverExpression:expression.id,typographyPreset:undefined,yearImageId,
                wireframe:{...design.wireframe,label:expression.label}};
        });
    }

    function coverTextInk(design) {
        return design.archetype==='full_bleed_overlay' ? coverExpressionFor(design)?.photoInk ?? '#FFFFFF' : design.coverStyleTokens.ink ?? design.ink;
    }

    function renderCoverYearGroup(slot, yearMarkup, onPhoto, expression, slotId) {
        const marker=slotId?` data-import-object="${slotId}"`:'';
        if (!slot.yearGroup) return `<div${marker} class="h-full w-full">${yearMarkup}</div>`;
        const inline = expression?.calendarPlacement === 'inline' ? slot.wPct >= 2.2 * slot.hPct
            : slot.wPct >= 2.8 * slot.hPct && !(expression?.calendarPlacement === 'stacked' && slot.hPct >= 8);
        const labelSize = Math.min(3 * (expression?.calendarScale ?? 1), slot.wPct * (inline ? .075 : .19), slot.hPct * (inline ? .42 : .21));
        const grid = inline ? 'grid-template-columns:minmax(0,57%) minmax(0,43%)' : 'grid-template-rows:minmax(0,76%) minmax(0,24%)';
        return `<div data-cover-year-group class="grid h-full w-full items-center text-center" style="${grid}">
            <div${marker} class="relative h-full min-h-0 overflow-hidden">${yearMarkup}</div>
            <span data-cover-calendar-label${slotId?` data-import-object="${slotId}.calendar"`: ""} style="font:${expression?.calendarWeight ?? (onPhoto ? 800 : 650)} ${labelSize}cqw/1 system-ui,sans-serif;letter-spacing:.08em;${onPhoto ? 'text-shadow:0 0 2px #171717,0 1px 3px #171717' : ''}">CALENDAR</span>
        </div>`;
    }

    function typographyFor(design) {
        return Object.hasOwn(typographyPresets,design?.typographyPreset)
            ? typographyPresets[design.typographyPreset] : null;
    }

    function coverTypographyCandidates(draft) {
        const design = draft.cover?.cover_design;
        const slots = design?.wireframe?.slots;
        if (!slots?.some(slot=>slot.role==='year') ||
            !slots.some(slot=>['title','bubble'].includes(slot.role))) return [];
        const query = [draft.title,draft.description].filter(Boolean).join(' ');
        const yearSlot = slots.find(slot=>slot.role==='year');
        const artwork = Number(draft.year ?? 2027)===2027 && yearSlot.wPct>=16 && yearSlot.hPct>=8
            ? window.DesignerYearAssets.rank({pageRole:'cover',query,width:yearSlot.wPct,height:yearSlot.hPct,
                photos:design.photos,yearOnly:false,frame:false}).find(asset=>!asset.maskFile) : null;
        return Object.entries(typographyPresets).filter(([,preset])=>preset.yearMode!=='artwork'||artwork)
            .map(([id,preset])=>({id,label:preset.label,design:{
                ...design,coverExpression:undefined,typographyPreset:id,yearImageId:preset.yearMode==='artwork' ? artwork.id : null
            }}));
    }

    function styleCopyBox(box, text, options = {}) {
        const serif = (options.typography?.font ?? options.font) === 'serif';
        const headline = ['title','page-heading','family-title','month-heading'].includes(box.anchor);
        const preferredSize = box.preferredSize * (headline ? options.typography?.titleScale ?? 1 : options.typography?.copyScale ?? 1);
        const color = /^#[0-9a-f]{6}$/i.test(options.ink) ? options.ink : '#23211E';
        const units = Array.from(text).reduce((width, char) =>
            width + (/[^\x00-\x7f]/.test(char) ? 1 : /\s/.test(char) ? .32 : .62), 0);
        const lineHeight = 1.22;
        const verticalLimit = box.hPct ? box.hPct * .75 / (box.maxLines * lineHeight) : box.preferredSize;
        const widest = text.includes('\n') ? Math.max(...text.split('\n').map(line => Array.from(line).reduce((width,char)=>width + (/[^\x00-\x7f]/.test(char) ? 1 : .62),0))) : 0;
        const horizontalLimit = widest ? box.widthPct * .88 / widest : units ? box.widthPct * box.maxLines * .88 / units : box.preferredSize;
        const available = Math.min(verticalLimit,horizontalLimit);
        const size = Math.max(box.minimumSize, Math.min(preferredSize,available));
        return {family:serif ? 'Georgia, serif' : 'system-ui, sans-serif', sizeCqw:Math.round(size*100)/100,
            weight:Math.max(options.onPhoto ? 700 : 0, headline && options.typography ? options.typography.titleWeight : ['title','page-heading'].includes(box.anchor) ? 700 : 500),
            ...(options.onPhoto ? {onPhoto:true} : {}),
            ...(available < box.minimumSize ? {fit:'needs-space',minimumSizeCqw:box.minimumSize} : {}),
            lineHeight, letterSpacing:0, color, align:options.align === 'center' ? 'center' : 'left'};
    }

    function renderCopyBox(box, escapeHtml) {
        if (!box?.defaultText) return '';
        const {family,sizeCqw,weight,lineHeight,letterSpacing,color,align} = box.textStyle;
        return `<div data-copy-box="${escapeHtml(box.slotId)}"${box.textStyle.fit ? ` data-copy-fit="${box.textStyle.fit}"` : ''} style="font-family:${family};font-size:${sizeCqw}cqw;font-weight:${weight};line-height:${lineHeight};letter-spacing:${letterSpacing}em;color:${color};${box.textStyle.onPhoto ? 'text-shadow:0 0 2px #171717,0 1px 3px #171717;' : ''}text-align:${align};white-space:${box.role === 'design-quote' || box.defaultText.includes('\n') ? 'pre-line' : 'normal'};overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${box.maxLines};overflow:hidden">${escapeHtml(box.defaultText)}</div>`;
    }

    window.VisualStylist = Object.freeze({version,interiorStyle,followCover,withInteriorStyle,coverExpressionFor,recommendCoverExpressions,coverTextInk,renderCoverYearGroup,typographyFor,coverTypographyCandidates,styleCopyBox, renderCopyBox, reviewFaceStyles, reviewFaceStyle, monthBackStyles, monthBackStyle, defaultPaperStyle, monthAccent, monthPrimary, coverStyle, describeBookStyle, describePageStyle,
        recommendYearVector:window.ACDLDesignerYearStyle.recommendVectorYearStyle});
})();
