(() => {
    'use strict';

    const text = value => typeof value === 'string' ? value.trim() : '';
    const criterion = (role, title, status, detail, action) => ({role,title,status,detail,action});
    const imageSlot = slot => ['art','symbol','photo'].includes(slot.role);
    const color = value => /^#[\da-f]{6}$/i.test(value ?? '');
    function contrast(a,b) {
        if (!color(a) || !color(b)) return null;
        const luminance = hex => [.2126,.7152,.0722].reduce((sum,weight,i)=>{
            const channel = parseInt(hex.slice(1+2*i,3+2*i),16)/255;
            return sum + weight*(channel <= .04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4);
        },0);
        const [x,y] = [luminance(a),luminance(b)].sort((left,right)=>right-left);
        return (x+.05)/(y+.05);
    }

    function evaluate(draft, evidence = {}) {
        const cover = draft.cover?.cover_design;
        const slots = cover?.wireframe?.slots ?? [];
        const pages = draft.draft_layout?.pages ?? [];
        const expectedRole = index => ({0:'cover',1:'inside-front',26:'inside-back',27:'back-cover'})[index] ?? (index%2 ? 'month-back' : 'month-front');
        const complete = pages.length === 28 && draft.months?.length === 12 && pages.every((page,index)=>
            page.number === index+1 && page.role === expectedRole(index) &&
            (index<2 || index>25 || page.month === Math.floor(index/2)));
        const direction = text(draft.description) || text(draft.cover?.concept_text);
        const theme = text(draft.title);
        const inside = draft.draft_layout;
        const bounds = slot => [slot.xPct,slot.yPct,slot.wPct,slot.hPct].every(Number.isFinite) &&
            slot.xPct>=0 && slot.yPct>=0 && slot.wPct>0 && slot.hPct>0 &&
            slot.xPct+slot.wPct<=100.01 && slot.yPct+slot.hPct<=100.01;
        const coverValid = slots.length>0 && slots.every(bounds);
        const hasCoverImageSlot = Boolean(evidence.coverSlots || slots.some(imageSlot));
        const missingCover = coverValid && hasCoverImageSlot && evidence.coverImage === false;
        const coverSubjects = [...new Set((evidence.coverAssets ?? []).map(asset=>asset.subject).filter(Boolean))];
        const coverAssetNote = !hasCoverImageSlot ? '표지에 외부 이미지 슬롯이 없는 유형입니다.'
            : coverSubjects.length ? `연결된 표지 자산의 주 소재 태그는 ‘${coverSubjects.join(', ')}’입니다.`
            : missingCover ? '핵심 소재가 주 피사체인 표지 자산을 찾지 못했습니다.' : '표지에 업로드한 이미지가 있습니다.';
        const selected = (evidence.monthImages ?? []).filter(Boolean);
        const empty = (evidence.monthImages ?? []).length-selected.length;
        const repeats = selected.length-new Set(selected).size;
        const copy = window.ThemeCopywriter.describeDraftCopy(draft);
        const materialPages = copy.pages.filter(page => {
            const layout = pages[page.pageIndex-1]?.layout;
            return !(page.pageRole === 'month-back' && layout === '11') &&
                !(page.pageRole.startsWith('inside-') && layout === 'photo') &&
                !(page.pageRole === 'cover' && cover?.yearOnly);
        });
        const missingCopy = materialPages.filter(page=>!text(page.text));
        const palette = cover?.coverStyleTokens;
        const coverContrast = contrast(palette?.paper,palette?.ink);
        const bookContrast = contrast(draft.global_style_lock?.paper_bg,draft.global_style_lock?.ink_primary);
        const lowContrast = [coverContrast,bookContrast].some(value=>value!==null && value<4.5);
        const monthStyle = window.VisualStylist.monthBackStyles.find(style=>style.id===draft.month_back_design?.style);
        const needsUsageStyle = ['4','12'].includes(inside?.month_back) && monthStyle && !['planner','blocks'].includes(monthStyle.id);
        const capacityNotes = complete ? pages.flatMap(page=>{
            const result = window.LayoutArchitect.describeHandoff(page,draft);
            const capacity = result.capacity;
            return capacity ? [`${page.number}면 스케줄러 월별 ${capacity.entriesPerMonth}개 · 총 ${capacity.totalEntries}개 기록 슬롯.`] : [];
        }) : [];
        const items = [
            criterion('curator','테마 큐레이터 · 테마와 사용 목적',theme && direction ? 'pass' : 'review',
                theme && direction ? `「${theme}」의 테마 방향이 정의돼 있습니다. 실제 페이지에서 그 목적이 읽히는지 확인하세요.` : '제목과 제작 목적 또는 핵심 소재를 명시해 주세요.'),
            criterion('cover','커버 아트 디렉터 · 표지 구성',coverValid ? missingCover ? 'review' : 'pass' : 'revise',
                !coverValid ? '표지 슬롯이 없거나 배치가 면 밖으로 벗어납니다. 표지 구성을 다시 추천합니다.'
                    : missingCover ? coverAssetNote
                    : cover.yearOnly ? '연도 중심 표지입니다.' : `${cover.wireframe.label ?? '표지'}의 슬롯 배치가 면 안에 있습니다. ${coverAssetNote}`,
                !coverValid ? 'composeCover' : missingCover ? 'coverAlternative' : undefined),
            criterion('layout','레이아웃 아키텍트 · 28면과 이미지 배치',!complete ? 'revise' : empty || (repeats && !draft.theme_brief?.assetReuseAllowed) || missingCover ? 'review' : 'pass',
                !complete ? '표지·내지·월력의 28면 순서나 12개월 데이터가 맞지 않습니다.'
                    : `28면 순서와 월 연결 확인. 내지 자산 ${selected.length}개 연결 · 미연결 ${empty}개 · 재사용 ${repeats}개. 연결 수는 실제 장면 적합도 점수와 별개입니다. ${capacityNotes.join(' ')}`,empty || (repeats && !draft.theme_brief?.assetReuseAllowed) ? 'compareImageLayout' : undefined),
            criterion('style','비주얼 스타일리스트 · 가독성',lowContrast || needsUsageStyle ? 'revise' : 'review',
                lowContrast ? '확인한 기본 글자색과 배경색의 대비가 낮습니다. 읽기 쉬운 글자색을 제안합니다.'
                    : needsUsageStyle ? '날짜별 기록 면에 맞는 기록 중심 스타일을 제안합니다.'
                    : '기본 색상과 지면 용도를 확인했습니다. 실제 이미지 위 글자와 작은 날짜는 화면에서 확인하세요.',
                lowContrast || needsUsageStyle ? 'adjustStyle' : undefined),
            criterion('copy','테마 카피라이터 · 면별 문구',missingCopy.length ? 'revise' : 'pass',
                missingCopy.length ? `문구가 필요한 면이 ${missingCopy.length}개 비었습니다 (${missingCopy.map(page=>page.pageIndex).join(', ')}면).`
                    : `문구가 필요한 ${materialPages.length}면에 기본 문구가 있습니다. 테마와 맞는 표현인지 검토하세요.`,
                missingCopy.length ? 'fillCopy' : undefined)
        ];
        return {items,complete,missingCopy,needsUsageStyle,overall:!complete ? '구성 보완 필요' :
            items.some(item=>item.status==='revise') ? '수정안 비교 권장' : '조건부 채택 · 화면 확인 필요'};
    }

    function recommend(source, report, options, makeDraft, id) {
        const draft = JSON.parse(JSON.stringify(source));
        draft.set_id=id;
        draft.preset_registered = false;
        const result = [];
        const has = action => report.items.some(item=>item.action===action);
        const director = window.CoverArtDirector;
        if (has('composeCover')) {
            draft.cover.cover_design = director.composeCover(options,director.recommendCover(options));
            draft.cover.photo_slots = draft.cover.cover_design.photos;
            result.push('커버 아트 디렉터 · 표지 구성을 다시 만들었습니다.');
        } else if (has('coverAlternative')) {
            result.push('커버 아트 디렉터 · 아래 표지 후보에서 이미지가 들어갈 구성을 비교해 주세요.');
        }
        if (report.complete && has('compareImageLayout')) {
            const layout = draft.draft_layout;
            const candidate = window.LayoutArchitect.monthBackVariants.find(item => item.layouts.includes(layout.month_back) &&
                item.id !== draft.month_back_design?.variant && (item.tracks || item.gallery && layout.image_count >= 2 ||
                    item.imageTreatment && layout.image_count >= 2 || item.placement === 'below'));
            if (candidate) {
                draft.month_back_design = {...draft.month_back_design,variant:candidate.id};
                result.push('레이아웃 아키텍트 · 이미지와 기록 영역의 비율을 비교할 안을 제안했습니다.');
            } else {
                result.push('레이아웃 아키텍트 · 미매칭이나 반복 자산은 아래 면별 구성에서 다시 비교해 주세요.');
            }
        }
        if (has('adjustStyle')) {
            const style = draft.cover.cover_design?.coverStyleTokens;
            for (const [target,paper,ink] of [[style,'paper','ink'],[draft.global_style_lock,'paper_bg','ink_primary']]) {
                const ratio = contrast(target?.[paper],target?.[ink]);
                if (ratio !== null && ratio < 4.5) {
                    target[ink] = contrast(target[paper],'#000000')>=4.5 ? '#000000' : '#FFFFFF';
                }
            }
            if (report.needsUsageStyle) draft.month_back_design = {...draft.month_back_design,style:'planner'};
            result.push('비주얼 스타일리스트 · 대비와 기록 면 스타일을 보완했습니다.');
        }
        if (has('fillCopy')) {
            const fallback = window.ThemeCopywriter.generateThemeCopy(options.title,options.description,Array.from({length:12},()=>({memo_title:'이번 달의 기록'}))).months;
            for (const page of report.missingCopy) {
                if (page.pageRole === 'cover') draft.cover.title = draft.title;
                else if (page.pageRole === 'back-cover') draft.back_cover = {...draft.back_cover,title:draft.title};
                else if (page.pageRole.startsWith('inside-')) {
                    const key = page.pageRole === 'inside-front' ? 'front' : 'back';
                    draft.inside_copy = {...draft.inside_copy,[key]:key==='front' ? '한 해의 계획' : '오래 남기고 싶은 순간'};
                } else {
                    const key = page.pageRole === 'month-front' ? 'front_text' : 'back_text';
                    const month = draft.months[page.month-1];
                    month[key] = key==='front_text' ? fallback[page.month-1].theme_text : fallback[page.month-1].back_text;
                }
            }
            result.push('테마 카피라이터 · 비어 있던 문구에 기본안을 채웠습니다.');
        }
        if (!report.complete) {
            const baseline = makeDraft(options,id);
            draft.draft_layout = baseline.draft_layout;
            draft.months = baseline.months.map((month,index)=>({...month,...source.months?.[index],month:index+1,photo_slots:month.photo_slots}));
            result.push('레이아웃 아키텍트 · 기존 설정을 바탕으로 28면 순서를 다시 만들었습니다.');
        }
        if (!result.length) {
            const index = draft.face_designs?.['month-front']?.style ?? -1;
            const styles = window.VisualStylist.reviewFaceStyles;
            const face = draft.face_designs?.['month-front'];
            draft.face_designs = {...draft.face_designs,'month-front':{...face, style:(index+1)%styles.length}};
            result.push('비주얼 스타일리스트 · 월력 앞면에 비교할 디자인을 제안했습니다.');
        }
        return {draft,result};
    }

    window.ThemeCuratorReview = Object.freeze({evaluate,recommend});
})();
