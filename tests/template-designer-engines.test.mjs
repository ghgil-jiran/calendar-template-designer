import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const studio = new URL('../apps/designer-studio/', import.meta.url);
const html = readFileSync(new URL('template-designer.html', studio), 'utf8');

function engines(expectedScriptCount = 18) {
    const window = {};
    const context = vm.createContext({window});
    const scripts = [...html.matchAll(/<script src="(\.\/template-designer\/[^?]+)\?[^"]+"><\/script>/g)];
    if (expectedScriptCount !== null) assert.equal(scripts.length, expectedScriptCount);
    for (const [,path] of scripts) {
        vm.runInContext(readFileSync(new URL(path, studio), 'utf8'), context);
    }
    return window;
}

test('cover recommendations retain theme composition and independent year styles', () => {
    const {CoverArtDirector: cover, ACDLDesignerYearStyle: year} = engines();
    assert.equal(cover.recommendCover({title:'가족 사진 4장', coverType:'multi'}).layout, 'grid');
    assert.equal(cover.recommendCover({title:'가족 사진 4장', coverType:'multi'}, 1).layout, 'feature');
    const label = cover.recommendCover({title:'기록', coverType:'type', coverCount:0}, 1);
    assert.equal(label.yearLayout, 'split');
    assert.equal(year.recommendYearStyle(1).yearFill, 'mixed');
    const rendered = year.renderYearTypography({title:'2027 가족'}, label, {escapeHtml:String});
    assert.match(rendered, /year-layout-split.*year-fill-mixed/);
    assert.match(rendered, /aria-label="2027"/);
});

test('page layout and copy keep the 28-page result, image counts, and preset copy', () => {
    const {LayoutArchitect: layout, ThemeCopywriter: copy} = engines();
    const values = {title:'THE YEAR IN OBJECTS', insideFront:'annual', insideBack:'scheduler',
        front:'3', back:'2', imageCount:2, imageCountMode:'random-plus'};
    const result = layout.generatePageLayout(values, 'saved-draft');
    assert.equal(result.draftLayout.pages.length, 28);
    assert.equal(result.draftLayout.pages[1].layout, 'annual');
    assert.equal(result.draftLayout.pages[26].layout, 'scheduler');
    assert.equal(result.draftLayout.pages[27].number, 28);
    assert.deepEqual(result.imageCounts, layout.generatePageLayout(values, 'saved-draft').imageCounts);
    const referenceMonths = Array.from({length:12}, (_, index) => ({memo_title:'기존 문구 '+index}));
    const {months} = copy.generateThemeCopy(values.title, '기록', referenceMonths);
    for (const [index, month] of months.entries()) {
        assert.equal(month.theme_text, referenceMonths[index].memo_title);
        assert.equal(result.imageCounts[index], result.draftLayout.pages[index * 2 + 3].image_count);
    }
    const habits = layout.generatePageLayout({...values, back:'5'}, 'saved-draft');
    assert.ok(habits.imageCounts.every(count => count === 0));
});

test('monthly compositions are saved and legacy pages resolve to the same elements and proportions', () => {
    const {LayoutArchitect: layout} = engines();
    const values = {title:'기록 달력', insideFront:'annual', insideBack:'scheduler', imageCount:2};
    for (const front of ['1','2','3','4','5']) {
        for (const back of ['1','2','3','4','5']) {
            const {draftLayout} = layout.generatePageLayout({...values, front, back}, 'layout-test');
            for (const page of draftLayout.pages.slice(2,26)) {
                const {composition, ...legacyPage} = page;
                assert.ok(composition.main.length > 0);
                assert.deepEqual(layout.pageComposition(legacyPage), composition);
                const saved = JSON.parse(JSON.stringify(page));
                assert.equal(layout.pageComposition(saved), saved.composition);
            }
        }
    }
    const {draftLayout} = layout.generatePageLayout({...values, front:'4', back:'2'}, 'layout-test');
    assert.equal(draftLayout.pages[2].composition.side.join(','), 'memo,adjacent-months');
    assert.equal(draftLayout.pages[3].composition.tracks.join(','), '1,auto');
    assert.equal(draftLayout.pages[3].composition.main.join(','), 'images,date-strip,caption');
    assert.equal(draftLayout.pages[3].composition.imageCount, 2);
});

test('cover, annual and scheduler compositions support stored and pre-upgrade drafts', () => {
    const {CoverArtDirector: covers, LayoutArchitect: layout} = engines();
    const cover = covers.recommendCover({title:'여행', coverType:'split', coverCount:1}, 0);
    assert.equal(cover.composition.columns.join(':'), '2:1');
    const {composition, ...legacyCover} = cover;
    assert.deepEqual(covers.resolveCoverComposition(legacyCover), composition);
    assert.equal(covers.recommendCover({title:'숫자형', coverType:'numeric'}).composition.areas[0], 'year-art');
    const values = {title:'기록 달력', insideFront:'annual', insideBack:'scheduler', front:'2', back:'5'};
    for (const [preset, annual] of [['','annual'], ['numbers','number-annual'], ['habits','habit-annual']]) {
        const {draftLayout} = layout.generatePageLayout({...values, preset}, 'layout-test');
        assert.equal(draftLayout.pages[1].composition.arrangement, annual);
        assert.equal(draftLayout.pages[26].composition.entriesPerMonth, 3);
        for (const page of draftLayout.pages) {
            const {composition, ...legacyPage} = page;
            assert.deepEqual(layout.pageComposition(legacyPage, preset), composition);
        }
    }
});

test('separated engines render recommended covers and preserve edited habit copy', () => {
    const {CoverArtDirector: cover, LayoutArchitect: layout, ThemeCopywriter: copy} = engines();
    const hooks = {escapeHtml: String, illustrationSource: () => '', illustrationPlaceholder: () => '<span>sample</span>'};
    for (const preset of Object.values(layout.designerPresets)) {
        const design = cover.recommendCover({title: preset.title, ...preset.layout});
        assert.match(cover.renderRecommendedCover({title: preset.title}, design, hooks), /<svg|data-cover-title-style/);
    }
    const draft = {cover: {}, back_cover: {}, months: [{month: 1}, {month: 2}]};
    copy.applyHabitCopy(draft, {cover: {title:'저장한 표지'}, months:[{month:1,front_text:'기존 문구'}]});
    assert.equal(draft.cover.title, '저장한 표지');
    assert.equal(draft.months[0].front_text, '기존 문구');
    assert.equal(draft.months[1].front_text, copy.habitMonths[1][0]);
});

test('orchestrator adds stable slots to both existing 28-page presets without changing their layouts', () => {
    const {ACDLDesignerOrchestrator: designer, LayoutArchitect: layout} = engines();
    for (const [preset, defaults] of Object.entries(layout.designerPresets)) {
        const values = {title:defaults.title, description:'', preset, insideBack:'annual', imageCount:1, ...defaults.layout};
        const context = designer.createContext(values);
        const draft = designer.generateDraft(context, 'fixture-'+preset, [], () => []);
        assert.deepEqual(draft.draft_layout, layout.generatePageLayout(values, draft.set_id).draftLayout);
        draft.cover.title = '검토 후 바꾼 제목';
        const published = designer.withDesignSpec(draft);
        const {pages, canvas, engineVersions, roleOutputs} = published.design_spec;
        assert.equal(pages.length, 28);
        assert.equal(canvas.totalPages, 28);
        assert.deepEqual(Object.keys(engineVersions), ['CoverArtDirector', 'ThemeCopywriter', 'LayoutArchitect', 'VisualStylist', 'ThemeCurator']);
        assert.equal(roleOutputs.themeBrief.pagePlan.length, 28);
        assert.equal(roleOutputs.copySet.cover.title, draft.cover.title);
        assert.equal(roleOutputs.layoutGridSet.length, 28);
        assert.equal(roleOutputs.styleTokenSet.length, 28);
        assert.equal(roleOutputs.coverCandidateSet[0], draft.cover.cover_design);
        assert.deepEqual(draft.months.map(month => month.photo_slots),
            layout.generatePageLayout(values, draft.set_id).imageCounts);
        assert.equal(pages[1].pageRole, 'inside-front');
        assert.equal(pages[26].arrangement, preset === 'numbers' ? 'number-annual' : 'habit-annual');
        assert.equal(pages[0].slots.find(slot=>slot.role === 'title')?.defaultText,
            draft.cover.title);
        const ids = pages.flatMap(page=>page.slots.map(slot=>slot.slotId));
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(pages.every(page=>page.slots.every(slot=>slot.type)));
        assert.equal(draft.design_spec, undefined);
    }
    const legacy = {title:'기본 시안'};
    assert.equal(designer.withDesignSpec(legacy), legacy);
});

test('the existing built-in designs keep their legacy cover and monthly preview pairs', () => {
    const {ACDLDesignerOrchestrator: designer} = engines();
    const registry = html.slice(html.indexOf('const CALENDAR_SETS_REGISTRY = ['), html.indexOf('// Active State Pointer'));
    const pairs = html.match(/function designPairs\(\) \{[^]*?\n        \}/)[0];
    const sets = vm.runInNewContext(registry + pairs + `
        let calendarDataset;
        CALENDAR_SETS_REGISTRY.map(set => {
            calendarDataset = set;
            return {set, pairs: designPairs()};
        });
    `);
    assert.ok(sets.length > 0);
    for (const {set, pairs} of sets) {
        assert.equal(designer.withDesignSpec(set), set);
        assert.equal(pairs.length, 13);
        assert.equal(pairs[0], set.cover);
        assert.deepEqual(Array.from(pairs.slice(1), page => page.month),
            Array.from({length:12}, (_, index) => index + 1));
    }
});

test('cover candidate selection only replaces the cover and keeps both presets intact', () => {
    const {ACDLDesignerOrchestrator: designer, LayoutArchitect: layout, CoverArtDirector: director} = engines();
    for (const [preset, defaults] of Object.entries(layout.designerPresets)) {
        const values = {title:defaults.title, description:'', preset, insideBack:'annual', imageCount:1, ...defaults.layout};
        const draft = designer.generateDraft(designer.createContext(values), 'cover-choice-'+preset, [], () => []);
        const initial = draft.cover.cover_design;
        const options = director.recommendCoverAlternatives(values, initial);
        assert.equal(options.length, 2);
        assert.equal(new Set([initial, ...options].map(design => JSON.stringify(design))).size, 3);
        assert.ok(options.every(option => option.photos === initial.photos));
        if (preset === 'habits') assert.equal(options.map(option => option.habitComposition).join(','), 'check,dots');
        const selected = designer.selectCoverCandidate(draft, options[1]);
        assert.equal(selected.cover.cover_design, options[1]);
        assert.equal(selected.cover.title, draft.cover.title);
        assert.equal(draft.cover.cover_design, initial);
        assert.equal(selected.months, draft.months);
        assert.equal(selected.draft_layout, draft.draft_layout);
        assert.deepEqual(designer.withDesignSpec(selected).design_spec.pages.slice(1),
            designer.withDesignSpec(draft).design_spec.pages.slice(1));
        assert.equal(designer.withDesignSpec(selected).design_spec.roleOutputs.coverCandidateSet[0], options[1]);
    }
});

test('review renders the five non-cover representative faces, including both January sides', () => {
    const window = engines();
    const designer = window.ACDLDesignerOrchestrator;
    const values = {title:'검토 시안', description:'', insideFront:'scheduler', insideBack:'annual', front:'1', back:'1'};
    const draft = designer.generateDraft(designer.createContext(values), 'review-faces', [], () => []);
    const summary = {};
    const review = {open:false, showModal() { this.open = true; }};
    const context = vm.createContext({
        window, draft, evaluationSummary:null, rebuildingPreset:false, draftReview:review, reviewScroll:summary,
        selectReviewTab:() => {}, renderSchedulerChoices:() => '', document:{getElementById:() => summary},
        renderMonthBackRecommendations:() => '', renderCoverCandidates:() => '', renderCoverReview:() => '', renderDesignCopyReview:() => '',
        renderDraftFace: (item, back, dataset, face) => `<div data-rendered-face="${face.number}"></div>`,
        escapeHtml:String
    });
    const render = html.slice(html.indexOf('        function showDraftReview('), html.indexOf("        document.getElementById('returnToDraft')"));
    vm.runInContext(render + '\nshowDraftReview(draft);', context);
    assert.equal(review.open, true);
    assert.deepEqual([...summary.innerHTML.matchAll(/data-rendered-face="(\d+)"/g)].map(match => Number(match[1])),
        [2,3,4,27,28]);
    assert.match(summary.innerHTML, /id="reviewPanel-curator" role="tabpanel" aria-labelledby="reviewTab-curator" tabindex="0">/);
    assert.match(summary.innerHTML, /id="reviewPanel-layout"[^>]* hidden>/);
    assert.match(summary.innerHTML, /review-face-grid/);
    assert.match(summary.innerHTML, /3면 · 1월 앞면/);
    assert.match(summary.innerHTML, /4면 · 1월 뒷면/);
});

test('title and vector year recommendations preserve the other cover fields and all inner faces', () => {
    const {CoverArtDirector: director, ThemeCopywriter: copy, ACDLDesignerOrchestrator: designer} = engines();
    const values = {title:'모던 달력', description:'', preset:'numbers', insideFront:'scheduler',
        insideBack:'annual', front:'5', back:'4', coverType:'numeric'};
    const draft = designer.generateDraft(designer.createContext(values), 'scoped-cover', [], () => []);
    draft.cover.cover_design = director.recommendCover({...values, numericOptions:{form:'vector'}});
    const initial = draft.cover.cover_design;
    assert.equal(initial.yearArt.assetId, 'angular');
    const title = copy.recommendCoverTitle(draft, 'ko');
    assert.notEqual(title, draft.cover.title);
    const titled = {...draft, cover:{...draft.cover, title}};
    assert.equal(titled.cover.cover_design, initial);
    const updated = designer.recommendCoverYear(titled, '굵은 숫자 강조', 0);
    assert.equal(updated.cover.title, title);
    assert.equal(updated.cover.cover_design.yearArt.assetId, 'bold');
    assert.equal(updated.cover.cover_design.yearArt.digits, initial.yearArt.digits);
    assert.equal(updated.cover.cover_design.yearArt.orbit, initial.yearArt.orbit);
    const spec = designer.withDesignSpec(updated).design_spec;
    assert.equal(spec.pages[0].style.yearVectorAssetId, 'bold');
    assert.deepEqual(spec.pages.slice(1), designer.withDesignSpec(draft).design_spec.pages.slice(1));
});

test('an analog theme recommends a split-flap vector and retains its identity on reopening', () => {
    const {CoverArtDirector: director, ACDLDesignerOrchestrator: designer} = engines();
    const values = {title:'아날로그 기록', description:'기계식 달력', coverType:'numeric', numericOptions:{form:'vector'},
        insideFront:'scheduler', insideBack:'annual', front:'1', back:'1'};
    const draft = designer.generateDraft(designer.createContext(values), 'split-flap', [], () => []);
    const cover = draft.cover.cover_design;
    assert.equal(cover.yearArt.assetId, 'split-flap');
    const alternatives = director.recommendCoverAlternatives(values, cover);
    assert.equal(new Set([cover, ...alternatives].map(option => option.yearArt.assetId)).size, 3);
    const stored = JSON.parse(JSON.stringify(designer.withDesignSpec(designer.selectCoverCandidate(draft, cover))));
    assert.equal(stored.design_spec.pages[0].style.yearVectorAssetId, 'split-flap');
    assert.match(director.renderRecommendedCover(stored.cover, stored.cover.cover_design, {escapeHtml:String}),
        /aria-label="2027" data-year-art>.*rx="6".*viewBox="0 50 100 50"/s);
});

test('the number preset exports its 12 monthly colors and renders the same palette on the mosaic cover', () => {
    const window = engines();
    const {ACDLDesignerOrchestrator: designer, CoverArtDirector: director, LayoutArchitect: layout} = window;
    const values = {title:'열두 달의 색', description:'12색 도트 모자이크', preset:'numbers',
        ...layout.designerPresets.numbers.layout, insideBack:'annual'};
    const draft = designer.generateDraft(designer.createContext(values), 'monthly-color-sync', [], () => []);
    const spec = designer.withDesignSpec(draft).design_spec;
    const monthlyPalette = spec.monthlyStyleTokens.map(token => token.primary);
    assert.equal(new Set(monthlyPalette).size, 12);
    assert.equal(spec.roleOutputs.themeBrief.hasUserPhoto, false);
    assert.equal(new Set(spec.roleOutputs.themeBrief.monthlyPlan.map(month => month.crossKeyword)).size, 12);
    assert.equal(draft.cover.cover_design.yearArt.assetId, 'dot-mosaic');
    const svg = director.renderRecommendedCover(draft.cover, draft.cover.cover_design, {escapeHtml:String, monthlyPalette});
    const pattern = svg.match(/<pattern[^>]*>([\s\S]*?)<\/pattern>/)[1];
    assert.deepEqual([...pattern.matchAll(/fill="(#[\da-f]+)"/gi)].map(match => match[1]), [...monthlyPalette]);
    assert.equal(layout.monthGrid(2027, 2, 'MON').weekRows, 5);
    assert.equal(layout.monthGrid(2027, 1).weekRows, 6);
    assert.equal(spec.pages[2].calendarSpec.weekRows, 6);
});

test('automatic choices resolve preset layouts and explicit photo pages support up to ten images', () => {
    const {LayoutArchitect: layout, ACDLDesignerOrchestrator: designer} = engines();
    const auto = {title:'새 시안', description:'', preset:'numbers', insideFront:'auto', insideBack:'auto',
        front:'auto', back:'auto', imageCount:'auto', imageCountMode:'auto', imageCountMax:10};
    const {draftLayout: preset} = layout.generatePageLayout(auto, 'auto');
    assert.deepEqual([preset.inside_front, preset.inside_back, preset.month_front, preset.month_back, preset.image_count],
        ['scheduler','annual','5','4',0]);

    const values = {...auto, preset:'', insideFront:'photo', insideBack:'photo', back:'7', imageCount:'8', imageCountMode:'random-plus'};
    const draft = designer.generateDraft(designer.createContext(values), 'photo-focus', [], () => []);
    const {design_spec: spec} = designer.withDesignSpec(draft);
    assert.equal(spec.pages.length, 28);
    assert.equal(spec.pages[1].arrangement, 'photo-focus');
    assert.equal(spec.pages[26].slots[0].type, 'image');
    assert.equal(spec.pages[3].composition.imageSide, 'right');
    assert.equal(spec.pages[3].composition.side.join(','), 'memo,adjacent-months');
    assert.equal(Math.max(...draft.months.map(month => month.photo_slots)), 10);
    assert.equal(Math.min(...draft.months.map(month => month.photo_slots)), 8);
    assert.equal(spec.roleOutputs.themeBrief.pageChoices.backImageCountMax, 10);
    const legacy = layout.generatePageLayout({...values, back:'2', imageCount:'2', imageCountMax:undefined}, 'legacy');
    assert.equal(Math.max(...legacy.imageCounts), 4);
    assert.equal(legacy.draftLayout.image_count_max, undefined);

    const fixed = layout.generatePageLayout({...values, back:'1', imageCount:'10', imageCountMode:'fixed'}, 'ten');
    assert.ok(fixed.imageCounts.every(count => count === 10));
});

test('layout recommendations change only automatic fields and preserve explicit image settings', () => {
    const {LayoutArchitect: layout} = engines();
    const values = {title:'선택 구성', insideFront:'photo', insideBack:'auto', front:'3', back:'7',
        imageCount:'8', imageCountMode:'random-plus', imageCountMax:10};
    const {draftLayout: current} = layout.generatePageLayout(values, 'locked-layout');
    const {draftLayout: next} = layout.recommendPageLayout(values, current, 'locked-layout', -1);
    assert.notEqual(next.inside_back, current.inside_back);
    assert.equal(next.inside_front, 'photo');
    assert.equal(next.month_front, '3');
    assert.equal(next.month_back, '7');
    assert.equal(next.image_count, 8);
    assert.equal(next.image_count_mode, 'random-plus');
    assert.deepEqual(next.pages.filter(page => page.role === 'month-back'),
        current.pages.filter(page => page.role === 'month-back'));
    assert.equal(layout.recommendPageLayout({...values, insideBack:current.inside_back},
        current, 'locked-layout', -1), null);
});

test('applying reviewed copy updates titles and monthly text without modifying layout or image data', () => {
    const source = html.slice(html.indexOf('        function applyReviewCopy('), html.indexOf('        function designCopyField('));
    const draft = {cover:{title:'이전', cover_design:{type:'numeric'}}, back_cover:{}, draft_layout:{page_count:28},
        months:[{month:1, photo_slots:3, illustration_image:'saved-image'}]};
    const copy = {cover:'표지 수정', backCover:'뒷표지 수정', coverImagePrompt:'표지 이미지',
        annual:'연력', scheduler:'스케줄러', months:[{front:'새 앞면', back:'새 뒷면', scheduler:'카드', imagePrompt:'월 이미지'}]};
    vm.runInNewContext(source + '\napplyReviewCopy(draft, copy);', {draft, copy});
    assert.equal(draft.cover.title, '표지 수정');
    assert.equal(draft.back_cover.title, '뒷표지 수정');
    assert.equal(draft.months[0].theme_text, '새 앞면');
    assert.equal(draft.months[0].back_text, '새 뒷면');
    assert.equal(draft.months[0].illustration_image, 'saved-image');
    assert.equal(draft.months[0].photo_slots, 3);
    assert.equal(draft.draft_layout.page_count, 28);
});

test('photo recommendations render labelled frames and keep asset descriptions in the exported specification', () => {
    const {ACDLDesignerOrchestrator: designer, CoverArtDirector: director} = engines();
    const values = {title:'가족 여행', description:'추억', coverType:'multi', coverCount:4,
        insideFront:'annual',insideBack:'scheduler',front:'1',back:'1',imageCount:1};
    const draft = designer.generateDraft(designer.createContext(values), 'wireframe', [], () => []);
    const cover = draft.cover.cover_design;
    const candidates = [cover, ...director.recommendCoverAlternatives(values, cover)];
    assert.equal(new Set(candidates.map(candidate => candidate.archetype)).size, 3);
    const markup = director.renderRecommendedCover({...draft.cover, illustration_image:'example.png'},cover,{escapeHtml:String});
    assert.equal([...markup.matchAll(/aria-label="사진"/g)].length,4);
    assert.doesNotMatch(markup, /example\.png/);
    const spec = designer.withDesignSpec(draft).design_spec;
    const slot = spec.pages[0].slots.find(slot => slot.role === 'art');
    assert.equal(slot.frameCount,4);
    assert.equal(slot.assetSpec.assetType,'photo');
    assert.ok(slot.uploadGuideText);
});

test('the first reference drives the recommended cover and preserves the three equal photo frames', () => {
    const {DesignerSampleCatalog: catalog, ACDLDesignerOrchestrator: designer, CoverArtDirector: director} = engines();
    const [sample] = catalog.forPage('cover');
    assert.equal(catalog.forPage('monthly_front').length, 0);
    assert.equal(sample.measurement.confidence, 'estimated');
    const values = {title:'일상의 세 장면', description:'같은 크기의 사진 세 장을 아래 가로 사진 띠에 배치', coverType:'',
        insideFront:'annual',insideBack:'scheduler',front:'1',back:'1',imageCount:1};
    const draft = designer.generateDraft(designer.createContext(values), 'reference', [], () => []);
    const cover = draft.cover.cover_design;
    const candidates = [cover, ...director.recommendCoverAlternatives(values, cover)];
    assert.equal(new Set(candidates.map(candidate => candidate.wireframe.slots.find(slot=>slot.role==='photo').yPct + '/' + candidate.wireframe.slots.find(slot=>slot.role==='photo').hPct)).size, 3);
    for (const candidate of candidates) {
        const selected = designer.selectCoverCandidate(draft, candidate);
        const page = designer.withDesignSpec(selected).design_spec.pages[0];
        assert.equal(page.sourceSampleId, sample.id);
        assert.equal(page.sourceStyleId, sample.style.id);
        const photos = page.slots.filter(slot => slot.type === 'image');
        assert.equal(photos.length, 3);
        assert.ok(photos.every(slot => slot.wPct === photos[0].wPct));
        assert.equal(page.slots.find(slot => slot.role === 'year').yearGroup.label,'CALENDAR');
        const preview = director.renderRecommendedCover(selected.cover,candidate,{escapeHtml:String});
        assert.equal([...preview.matchAll(/aria-label="사진"/g)].length, 3);
    }
});

test('the contact sheet links twelve distinct cover layouts and styles to renderable recommendations', () => {
    const {DesignerSampleCatalog: catalog, LayoutArchitect: architect, CoverArtDirector: director} = engines();
    const samples = catalog.forPage('cover').slice(0,12);
    assert.equal(samples.length, 12);
    assert.equal(new Set(samples.map(sample => sample.layout.id)).size, 12);
    assert.equal(new Set(samples.map(sample => sample.style.id)).size, 12);
    const inputs = ['8컷','단체','독서','꽃','4컷','전면','반려','파티','폴라로이드','모노톤','동물 일러스트'];
    for (const [index,sample] of samples.slice(1).entries()) {
        const {layout,style} = sample;
        assert.ok(architect.recommendCoverArchetypes(inputs[index],layout.photoCount,'center').includes(layout.id));
        const candidate = director.composeCover({title:inputs[index]},
            {...director.recommendCover({title:inputs[index],coverCount:layout.photoCount}),photos:layout.photoCount},
            0, architect.recommendCoverArchetypes(inputs[index],layout.photoCount,'center').filter(id => id !== layout.id));
        assert.equal(candidate.wireframe.sampleId,sample.id);
        assert.equal(candidate.coverStyleTokens.styleSampleId,style.id);
        const markup = director.renderRecommendedCover({title:'Calendar'},candidate,{escapeHtml:String});
        assert.equal([...markup.matchAll(/aria-label="사진"/g)].length,layout.photoCount);
    }
});

test('eleven illustrated and typographic samples are indexed without adding photo frames', () => {
    const {DesignerSampleCatalog: catalog, CoverArtDirector: director} = engines();
    const covers = catalog.forPage('cover');
    const added = covers.slice(12,23);
    const inputs = ['계절 아이콘','두들','파스텔 모티프','흑백 인물','원형 배지','줄노트','중앙 연도','월별 일러스트','목표 트래커','말풍선','인셋 색면'];
    assert.equal(covers.length, 107);
    assert.equal(new Set(covers.map(sample => sample.layout.id)).size, 107);
    for (const [index,sample] of added.entries()) {
        const values = {title:inputs[index],coverType:'',coverCount:''};
        const candidate = director.composeCover(values,director.recommendCover(values));
        assert.equal(candidate.wireframe.sampleId,sample.id);
        assert.equal(candidate.coverStyleTokens.styleSampleId,sample.style.id);
        assert.equal(candidate.photos,0);
        assert.doesNotMatch(director.renderRecommendedCover({title:values.title},candidate,{escapeHtml:String}),/aria-label="사진"/);
        assert.equal(sample.source.sheetPosition,index+1);
    }
});

test('all 84 additional cover samples recommend their layout and style and render their photo slots', () => {
    const {DesignerSampleCatalog: catalog, CoverArtDirector: director} = engines();
    const added = catalog.forPage('cover').slice(23);
    assert.equal(added.length, 84);
    assert.equal(new Set(added.map(sample => sample.source.filename)).size, 7);
    for (const [index, sample] of added.entries()) {
        assert.equal(sample.source.sheetPosition, index % 12 + 1);
        const values = {title: sample.layout.label, coverType:'', coverCount:''};
        const candidate = director.composeCover(values, director.recommendCover(values));
        assert.equal(candidate.wireframe.sampleId, sample.id, values.title);
        assert.equal(candidate.coverStyleTokens.styleSampleId, sample.style.id, values.title);
        assert.equal(candidate.photos, sample.layout.photoCount, values.title);
        const markup = director.renderRecommendedCover(values, candidate, {escapeHtml:String});
        assert.equal([...markup.matchAll(/aria-label="사진"/g)].length, sample.layout.photoCount, values.title);
        for (const [,x,y,w,h] of sample.layout.observed.slots) {
            assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 100 && y+h <= 100);
        }
    }
});

test('short large-year briefs use sample geometry and respect the requested cover elements', () => {
    const {CoverArtDirector: director} = engines();
    for (const [title, photos, only] of [
        ['숫자만 크게 있는 표지', 0, true],
        ['숫자가 큰 표지', 0, false],
        ['숫자는 크게, 사진도 한 장', 1, false]
    ]) {
        const values = {title, coverType:'', coverCount:''};
        const first = director.composeCover(values, director.recommendCover(values));
        const candidates = [first, ...director.recommendCoverAlternatives(values, first)];
        assert.equal(new Set(candidates.map(candidate => candidate.archetype)).size, 3, title);
        for (const candidate of candidates) {
            assert.ok(candidate.wireframe.sampleId, title);
            assert.equal(candidate.photos, !only && photos === 0 && candidate === candidates[1] ? 1 : photos, title);
            assert.ok(candidate.wireframe.slots.find(slot => slot.role === 'year').wPct >= 45, title);
            const preview = director.renderRecommendedCover({title}, candidate, {escapeHtml:String});
            assert.match(preview, /aria-label="2027"/);
            assert.equal([...preview.matchAll(/aria-label="사진"/g)].length, candidate.photos, title);
            if (only) {
                assert.deepEqual(Array.from(candidate.wireframe.slots, slot => slot.role), ['year']);
                assert.ok(!preview.includes(title));
            }
        }
        if (!only && photos === 0) {
            assert.ok(candidates[0].yearOnly);
            assert.ok(candidates[1].wireframe.slots.some(slot => slot.role === 'title'));
            assert.ok(candidates[2].wireframe.slots.some(slot => slot.role === 'title'));
        }
    }
});

test('reference number treatments render and scoped cover recommendations preserve other fields', () => {
    const {CoverArtDirector: director} = engines();
    const render = (title, candidate) => director.renderRecommendedCover({title}, candidate, {escapeHtml:String});
    for (const [title, treatment, markup] of [
        ['검정 바탕과 이중 연도 타이포', 'overprint', /font-family="cursive"/],
        ['검정 헤더와 투톤 대형 연도', 'two-tone', />20<\/text>.*>27<\/text>/],
        ['코랄 연도와 상단 타이틀', 'accent', /fill="#EE6669"/]
    ]) {
        const input = {title,coverType:'',coverCount:''};
        const candidate = director.composeCover(input, director.recommendCover(input));
        assert.equal(candidate.coverStyleTokens.yearTreatment, treatment);
        assert.match(render(title, candidate), markup);
    }
    for (const title of ['숫자만 크게 있는 표지','사진 띠 사진 3장','두들']) {
        const input = {title,coverType:'',coverCount:''};
        const candidate = director.composeCover(input, director.recommendCover(input));
        for (const layout of director.reviseCover(input, candidate, 'layout', 0, [])) {
            assert.equal(layout.coverStyleTokens, candidate.coverStyleTokens);
            assert.equal(layout.photos, candidate.photos);
            assert.deepEqual(Array.from(layout.wireframe.slots, slot => slot.role),
                Array.from(candidate.wireframe.slots, slot => slot.role));
            assert.notEqual(render(title, layout), render(title, candidate));
        }
        for (const background of director.reviseCover(input, candidate, 'background', 0, [])) {
            assert.equal(background.wireframe.slots, candidate.wireframe.slots);
            assert.equal(background.coverStyleTokens.ink, candidate.coverStyleTokens.ink);
            assert.notEqual(render(title, background), render(title, candidate));
        }
        if (candidate.wireframe.slots.some(slot => slot.role === 'year')) {
            for (const number of director.reviseCover(input, candidate, 'number', 0, [])) {
                assert.equal(number.wireframe.slots, candidate.wireframe.slots);
                assert.equal(number.coverStyleTokens.paper, candidate.coverStyleTokens.paper);
                assert.notEqual(render(title, number), render(title, candidate));
            }
        }
    }
});

test('automatic cover options compare photo-free and single-photo layouts', () => {
    const {CoverArtDirector: director} = engines();
    const values = {title:'No. 2027', description:'표지에 큰 숫자가 들어가고, 그 아래에 Calendar 영문 문구',coverType:'',coverCount:''};
    const first = director.composeCover(values,director.recommendCover(values));
    const candidates = [first,...director.recommendCoverAlternatives(values,first)];
    assert.deepEqual(candidates.map(candidate => candidate.photos),[0,1,0]);
    assert.ok(candidates.every(candidate => candidate.wireframe.slots.some(slot => slot.role === 'year' && slot.wPct >= 45)));
    for (const coverCount of ['0','1']) {
        const fixed = {...values,coverCount};
        const selected = director.composeCover(fixed,director.recommendCover(fixed));
        assert.ok(director.recommendCoverAlternatives(fixed,selected).every(candidate => candidate.photos === Number(coverCount)));
    }
});

test('cover refinements produce three distinct layouts and preserve each candidate for style changes', () => {
    const {CoverArtDirector: director} = engines();
    const values = {title:'가족 사진 4장', coverType:'multi', coverCount:'4'};
    const selected = director.composeCover(values,director.recommendCover(values));
    const render = candidate => director.renderRecommendedCover(values,candidate,{escapeHtml:String});
    const candidates = director.reviseCover(values,selected,'layout',0,[],3);
    const next = director.reviseCover(values,selected,'layout',3,[],3);
    assert.equal(new Set([...candidates,...next].map(render)).size,6);
    const numbers = candidates.map((candidate,index) => director.reviseCover(values,candidate,'number',index,[],1)[0]);
    const backgrounds = numbers.map((candidate,index) => director.reviseCover(values,candidate,'background',index,[],1)[0]);
    assert.equal(new Set(numbers.map(candidate => candidate.coverStyleTokens.yearTreatment)).size,3);
    assert.equal(new Set(backgrounds.map(candidate => candidate.coverStyleTokens.backgroundType)).size,3);
    for (const [index, candidate] of backgrounds.entries()) {
        assert.equal(candidate.wireframe.slots,candidates[index].wireframe.slots);
        assert.equal(candidate.coverStyleTokens.yearTreatment,numbers[index].coverStyleTokens.yearTreatment);
        assert.equal([...render(candidate).matchAll(/aria-label="사진"/g)].length,4);
        assert.match(render(candidate),/pointer-events-none absolute inset-0/);
    }
});

test('an upgraded habit preset uses editable cover candidates instead of legacy alternatives', () => {
    const {CoverArtDirector: director} = engines();
    const input = {title:'365일 체크하기',preset:'habits',coverType:'illustration',coverCount:'0'};
    const legacy = director.recommendCover(input);
    const upgraded = director.composeCover(input,legacy);
    assert.ok(upgraded.wireframe.slots.length);
    assert.ok(director.recommendCoverAlternatives(input,upgraded).every(candidate => candidate.wireframe));
    assert.equal(director.reviseCover(input,upgraded,'layout',0,[],3).length,3);
});

test('family timelines on the two inside faces keep independent counts and schedule-year bindings', () => {
    const {LayoutArchitect:layout} = engines();
    const values = {title:'Family Story',insideFront:'family-timeline',insideBack:'family-timeline',
        insideFrontGenerations:3,insideFrontRecords:4,insideBackGenerations:6,insideBackRecords:7,
        front:'1',back:'1',imageCount:1,imageCountMode:'fixed'};
    const {draftLayout} = layout.generatePageLayout(values,'family-story');
    assert.equal(draftLayout.pages.length,28);
    for (const [index, groups, records] of [[1,3,4],[26,6,7]]) {
        const page = draftLayout.pages[index];
        const slots = layout.familyTimelineSlots(page);
        assert.equal(page.composition.arrangement,'family-timeline');
        assert.equal(slots.filter(slot => slot.type === 'image').length,groups*(records+1));
        const years = slots.filter(slot => slot.role === 'event-year');
        assert.equal(years.length,groups*records);
        assert.ok(years.every(slot => slot.binding.source === 'template-editor.schedule' &&
            slot.binding.field === 'year' && slot.previewText && slot.defaultText === undefined));
        assert.equal(new Set(slots.map(slot => slot.slotId)).size,slots.length);
    }
});

test('new monthly back options produce distinct page specs and alternate images by month', () => {
    const {ACDLDesignerOrchestrator: designer, ThemeCurator: curator} = engines();
    assert.ok(curator.monthBackOptions.some(([id])=>id==='scheduler'));
    for (const [back, arrangement] of [['8','columns'],['9','columns'],['10','columns'],['11','full'],['12','monthly-planner']]) {
        const context = designer.createContext({title:'월력',description:'',insideFront:'annual',insideBack:'scheduler',
            front:'1',back,imageCount:'2',imageCountMode:'fixed'});
        const draft = designer.generateDraft(context,'month-back-test',[],()=>[]);
        const pages = designer.withDesignSpec(draft).design_spec.pages.filter(page => page.pageRole === 'month-back');
        assert.equal(pages.length,12);
        for (const page of pages) {
            assert.equal(page.arrangement,arrangement);
            assert.equal(page.slots.filter(slot => slot.type === 'image').length,back === '12' ? 0 : 2);
            if (['8','9'].includes(back)) assert.equal(page.composition.imageSide,page.month % 2 ? 'left' : 'right');
            if (back === '9') assert.ok(page.slots.some(slot => slot.type === 'mini-calendar'));
            if (back === '10') assert.ok(page.slots.some(slot => slot.role === 'text-box' && slot.type === 'text'));
            if (back === '12') assert.ok(page.calendarSpec && page.slots.some(slot => slot.type === 'schedule'));
        }
    }
});

test('monthly back recommendations keep layout and visual choices independent across the year', () => {
    const {ACDLDesignerOrchestrator: designer} = engines();
    const context = designer.createContext({title:'사계절',description:'',insideFront:'annual',insideBack:'scheduler',
        front:'1',back:'9',imageCount:'1',imageCountMode:'fixed'});
    const draft = designer.generateDraft(context,'monthly-recommendations',[],()=>[]);
    const backs = () => designer.withDesignSpec(draft).design_spec.pages.filter(page => page.pageRole === 'month-back');
    draft.month_back_design = {variant:'schedule',style:'blocks'};
    const blocks = backs();
    assert.ok(blocks.every(page => page.slots.some(slot => slot.binding?.field === 'events' && slot.binding.month === page.month)));
    assert.ok(blocks.every(page => page.composition.imageSide === (page.month % 2 ? 'left' : 'right')));
    assert.ok(blocks.every(page => page.style.background.zone === 'information'));
    draft.month_back_design.style = 'motifs';
    const motifs = backs();
    assert.deepEqual(motifs.map(page => page.composition),blocks.map(page => page.composition));
    assert.equal(motifs[1].style.background.motif,'celebration');
    assert.notEqual(motifs[0].style.background.motif,motifs[3].style.background.motif);
    draft.month_back_design.variant = 'calendar';
    const calendar = backs();
    assert.deepEqual(calendar.map(page => page.style),motifs.map(page => page.style));
    assert.ok(calendar.every(page => page.slots.some(slot => slot.type === 'monthly-calendar')));
});

test('review recommendations change only the targeted face role and respect fixed selections', () => {
    const {LayoutArchitect: architect, ACDLDesignerOrchestrator: designer} = engines();
    const input = {title:'월력',description:'',insideFront:'family-timeline',insideBack:'annual',
        insideFrontGenerations:3,insideFrontRecords:6,front:'2',back:'auto',imageCount:'1',imageCountMode:'fixed'};
    const draft = designer.generateDraft(designer.createContext(input),'face-review',[],()=>[]);
    const original = draft.draft_layout;
    const next = architect.recommendFaceType(input,draft,'month-back');
    assert.notEqual(next.month_back,original.month_back);
    assert.deepEqual(next.pages.filter(page=>page.role !== 'month-back'),original.pages.filter(page=>page.role !== 'month-back'));
    assert.equal(architect.recommendFaceType(input,draft,'month-front'),null);
    draft.face_designs = {'month-front':{variant:1,style:1}};
    const pages = designer.withDesignSpec(draft).design_spec.pages;
    assert.ok(pages.filter(page=>page.pageRole === 'month-front').every(page=>page.composition.tracks[0] === 3 && page.style.background.color === '#EAF1FA'));
    assert.notEqual(pages[0].style.background.color,'#EAF1FA');
});

test('image-only recommendations preserve fixed counts and persist redistributed counts and frame geometry', () => {
    const {LayoutArchitect: architect, ACDLDesignerOrchestrator: designer} = engines();
    const input = {title:'사진',description:'',insideFront:'annual',insideBack:'scheduler',front:'1',back:'11',
        imageCount:'3',imageCountMode:'random-plus',imageCountMax:10};
    const id = 'gallery-recommendation';
    const original = architect.generatePageLayout(input,id).draftLayout;
    const next = architect.nextMonthBackImageLayout(original);
    const reopened = architect.generatePageLayout({...input,monthBackImageRotation:next.image_count_rotation},id).draftLayout;
    assert.deepEqual(next,reopened);
    assert.notDeepEqual(next.pages,original.pages);
    const fixed = architect.generatePageLayout({...input,imageCountMode:'fixed'},id).draftLayout;
    assert.equal(architect.nextMonthBackImageLayout(fixed),fixed);
    const draft = designer.generateDraft(designer.createContext(input),id,[],()=>[]);
    draft.draft_layout = next;
    draft.month_back_design = {variant:'gallery-hero-left'};
    const backs = designer.withDesignSpec(draft).design_spec.pages.filter(page=>page.pageRole === 'month-back');
    for (const page of backs) {
        const images = page.slots.filter(slot=>slot.type === 'image');
        assert.equal(images.length,next.pages[page.pageIndex-1].image_count);
        assert.equal(images[0].wPct,56);
        assert.ok(images.every(image=>image.xPct+image.wPct<=100.001 && image.yPct+image.hPct<=100.001));
    }
});

test('preview image matching chooses themed assets and keeps same-ratio common images underneath', () => {
    const {DesignerPreviewAssets: assets} = engines();
    const family = assets.select('Family Story',4/3);
    assert.match(family.matched,/family3_4x3\.webp$/);
    assert.match(family.fallback,/common-4x3\.webp$/);
    assert.equal(assets.select('unknown theme',.75).matched,null);
    assert.match(assets.render('unknown theme',.75),/common-3x4\.webp/);
    assert.match(assets.render('고양이',1),/common-1x1\.webp.*prev2?_cat_[\w]+_1x1\.webp.*data-preview-match/);
});

test('year images match eligible cover and inside slots, with year bindings kept in the spec', () => {
    const {DesignerYearAssets: assets, ACDLDesignerOrchestrator: orchestrator, CoverArtDirector: director} = engines();
    const largeCover = {wireframe:{slots:[{role:'year',wPct:80,hPct:55}]},photos:0};
    assert.equal(assets.forCover(largeCover,'사계절').group,'Hero_Cover');
    assert.equal(assets.forCover({...largeCover,yearOnly:true},'사계절').group,'Pure_Number');
    assert.equal(assets.forCover(largeCover,'2027 스플릿 플랩'),undefined);
    const frameCover = {...largeCover, photos:1, yearFill:'photo'};
    const frame = assets.forCover(frameCover,'가족');
    assert.equal(frame.group,'Photo_Frame');
    assert.match(assets.render(frame,{frameContent:'PHOTO'}),/mask:url.*opening.webp.*PHOTO/);
    const title = '내 사랑 냥이';
    const draft = orchestrator.generateDraft(orchestrator.createContext({title,description:'',insideFront:'annual',insideBack:'scheduler',front:'2',back:'2',imageCount:1}),'cat-year',[],()=>[]);
    const pages = orchestrator.withDesignSpec(draft).design_spec.pages;
    for (const page of [pages[1],pages[26],pages[27]]) {
        const yearSlot = page.slots.find(slot=>slot.role==='year');
        assert.equal(yearSlot.displayYear,2027);
        assert.equal(yearSlot.previewAsset.group,'Multi_Use');
        assert.equal(yearSlot.binding.field,'year');
    }
    assert.equal(assets.forPage({...draft,year:2028},{role:'inside-front'},{arrangement:'annual'}),null);
    const changed = director.reviseCover({title},draft.cover.cover_design,'number',0,[],1)[0];
    assert.deepEqual(changed.wireframe.slots,draft.cover.cover_design.wireframe.slots);
});

test('copy set retains an independent message for each of the 28 faces', () => {
    const {ACDLDesignerOrchestrator: orchestrator} = engines();
    const values = {title:'Family Story',description:'함께 쌓은 이야기',front:'2',back:'2',
        insideFront:'family-timeline',insideBack:'family-timeline',imageCount:1};
    const draft = orchestrator.generateDraft(orchestrator.createContext(values),'copy-faces',[],()=>[]);
    const initial = orchestrator.withDesignSpec(draft).design_spec.roleOutputs.copySet.pages;
    assert.equal(initial.length,28);
    assert.ok(initial.every(page=>page.text));
    assert.notEqual(initial[1].text,initial[26].text);
    assert.notEqual(initial[2].text,initial[3].text);
    draft.inside_copy = {front:'첫 번째 이야기를 적어 보세요.',back:'기억에 남는 한 장면을 골라 보세요.'};
    const spec = orchestrator.withDesignSpec(draft).design_spec;
    assert.equal(spec.roleOutputs.copySet.pages[1].text,draft.inside_copy.front);
    assert.equal(spec.roleOutputs.copySet.pages[26].text,draft.inside_copy.back);
    assert.equal(spec.pages[1].slots.find(slot=>slot.role==='subtitle').defaultText,draft.inside_copy.front);
    assert.equal(spec.pages[26].slots.find(slot=>slot.role==='subtitle').defaultText,draft.inside_copy.back);
});

test('short copy is exported as styled text boxes and excluded from image-only layouts', () => {
    const {ACDLDesignerOrchestrator: orchestrator,CoverArtDirector: director} = engines();
    const values = {title:'우리 가족의 특별한 순간들',description:'함께한 이야기',coverSubtitle:'한 장씩 남기는 가족의 히스토리',
        coverType:'split',coverCount:1,insideFront:'annual',insideBack:'scheduler',front:'2',back:'11',imageCount:1};
    const draft = orchestrator.generateDraft(orchestrator.createContext(values),'text-boxes',[],()=>[]);
    const spec = orchestrator.withDesignSpec(draft).design_spec;
    const title = spec.pages[0].slots.find(slot=>slot.role==='title');
    const subtitle = spec.pages[0].slots.find(slot=>slot.role==='subtitle');
    assert.ok(title.textStyle.sizeCqw >= title.minimumSize);
    assert.ok(subtitle.textStyle && subtitle.slotId !== title.slotId);
    for (const box of [title,subtitle]) {
        const markup = director.renderRecommendedCover(draft.cover,draft.cover.cover_design,{escapeHtml:String});
        assert.ok(markup.includes('data-copy-box="'+box.slotId+'"'));
    }
    assert.ok(spec.pages[2].slots.some(slot=>slot.role==='memo-heading' && slot.textStyle));
    assert.ok(!spec.pages[3].slots.some(slot=>slot.textStyle));
    assert.ok(spec.roleOutputs.copySet.pages[3].text);
    assert.equal(spec.pages[26].slots.filter(slot=>slot.role==='scheduler-card').length,12);
});

test('copy v4 uses separate typography, family headings, and image guides', () => {
    const {ACDLDesignerOrchestrator: orchestrator,CoverArtDirector: director} = engines();
    const values = {title:'냥이와 함께',description:'고양이와 생활을 기록',language:'mixed',
        coverPresetType:'typo_design_element',backPagePurpose:'quote_box',
        insideFront:'family-timeline',insideBack:'family-timeline',front:'2',back:'10',imageCount:1};
    const draft = orchestrator.generateDraft(orchestrator.createContext(values),'copy-v4',[],()=>[]);
    draft.cover.design_quote = '햇살이 머무는 창가에서\n너와 나의 하루가 천천히 시작된다';
    draft.inside_copy = {frontTitle:'첫 발자국',backTitle:'기억의 장면'};
    draft.months[0].copy_keyword = '따스한 발자국';
    draft.months[0].copy_proverb = '시작이 반이다';
    const {pages,roleOutputs:{copySet}} = orchestrator.withDesignSpec(draft).design_spec;
    const quote = pages[0].slots.find(slot=>slot.role==='design-quote');
    assert.equal(quote.defaultText,draft.cover.design_quote);
    assert.match(director.renderRecommendedCover(draft.cover,draft.cover.cover_design,{escapeHtml:String}),/white-space:pre-line/);
    assert.equal(pages[1].slots.find(slot=>slot.role==='title').defaultText,'첫 발자국');
    assert.equal(pages[26].slots.find(slot=>slot.role==='title').defaultText,'기억의 장면');
    assert.equal(pages[3].slots.find(slot=>slot.role==='proverb').defaultText,'시작이 반이다');
    assert.ok(copySet.slotGuides.some(guide=>guide.pageIndex===4 && guide.uploadGuideText.includes('따스한 발자국')));
    assert.equal(copySet.input.language,'mixed');
    assert.equal(copySet.pages.length,28);
});

test('child growth previews keep a child subject across aspect ratios and multiple slots', () => {
    const {DesignerPreviewAssets: assets} = engines();
    const query = {title:'우리 아이의 2027년',description:'우리 아이의 성장 포토, 기록 달력',
        detail:'가을 숲의 나뭇잎과 창가의 화분, 카메라'};
    for (const ratio of [4/3,1,3/4,.55]) {
        for (let slot=0;slot<10;slot++) {
            assert.match(assets.select(query,ratio,slot).matched,/prev_people2_|prev_people1_family3/);
        }
    }
    assert.match(assets.select(query,1).matched,/baby_sofa_1x1/);
    assert.match(assets.select(query,3/4).matched,/toddlers2_3x4/);
    assert.match(assets.select({title:'내 사랑 냥이',description:'아이와 함께 보는 고양이 달력',detail:'봄 벚꽃'},1).matched,/prev2?_cat_/);
    assert.equal(assets.select({title:'한 해의 사진 기록'},1).matched,null);
});

test('tag ranking expands a theme and only recommends portrait images in portrait slots', () => {
    const {DesignerPreviewAssets: assets} = engines();
    assert.match(assets.select({title:'주말 베이킹',description:'디저트와 쿠키',detail:'봄 들판'},4/3).matched,/coffee_croissant/);
    assert.match(assets.select({title:'우리 가족',detail:'가족과 함께 저녁 식탁'},4/3).matched,/dinner_table/);
    assert.match(assets.select({title:'사계절',detail:'겨울 눈'},4/3).matched,/winter_mug/);
    for (const ratio of [1,4/3,2]) {
        assert.doesNotMatch(assets.select({title:'고양이',detail:'소파 낮잠'},ratio).matched,/_3x4/);
    }
    assert.match(assets.select({title:'고양이',detail:'소파 낮잠'},.75).matched,/_3x4/);
    const fallback = assets.select({title:'우리 가족'},.6);
    assert.equal(fallback.fit,'contain');
});

test('new catalog images use scene and style tags alongside the original pool', () => {
    const {DesignerPreviewAssets: assets} = engines();
    assert.match(assets.select('학교 졸업 학사모',.75).matched,/prev2_school_gouache_graduation/);
    assert.match(assets.select('가족 유모차 모노라인',4/3).matched,/prev2_people1_monoline_stroller/);
    assert.match(assets.select('비 오는 날 우비',.75).matched,/prev2_people2_gouache_raincoat/);
    assert.doesNotMatch(assets.select('학교 졸업 학사모',4/3).matched,/_3x4/);
});

test('page image selection uses unused direct and related assets before repeating', () => {
    const {DesignerPreviewAssets: assets} = engines();
    const query = {title:'우리 아이의 2027년',description:'성장 사진 기록',detail:'엄마 품에서 느끼는 가족의 온기'};
    const selection = assets.selectGroup(query,Array(8).fill(1.8));
    const files = selection.map(entry=>entry.matched);
    assert.equal(new Set(files).size,8);
    assert.match(files[0],/people/);
    assert.ok(files.every(file=>file && !file.endsWith('_3x4.webp')));
    assert.match(assets.select('고양이 실타래',1).matched,/riso_yarn/);
    assert.match(assets.select('고양이 상자',1).matched,/gouache_box/);
});

test('the contextual catalog separates illustration slots from cover scenes and honors the month', () => {
    const {DesignerPreviewAssets: assets, DesignerPreviewCatalog: catalog} = engines();
    assert.equal(catalog.length,408);
    assert.equal(catalog.filter(asset=>asset.usage==='full_bleed').length,18);
    const [summer] = assets.selectContextualGroup({title:'고양이의 일년',month:7,detail:'선풍기 수박'},[1]);
    assert.match(summer.matched,/cat.*(?:fan|watermelon)/);
    assert.equal(summer.fit,'contain');
    assert.doesNotMatch(summer.matched,/\/full\//);
    const [cover] = assets.selectContextualGroup({title:'우리 가족'},[3/2],undefined,'full_bleed');
    assert.match(cover.matched,/\/full\/.*family.*_3x2\.webp$/);
    assert.equal(cover.fit,'cover');
    assert.equal(cover.fallback,null);
    const [january] = assets.selectContextualGroup({title:'우리 가족',month:1,detail:'크리스마스트리 선물상자'},[4/3]);
    assert.doesNotMatch(january.matched,/xmas|winter_tree_gifts/);
});

test('across monthly image groups unused candidates precede reused ones', () => {
    const {DesignerPreviewAssets: assets} = engines();
    const used = new Map();
    const query = {title:'우리 가족',month:4};
    const first = assets.selectContextualGroup(query,[4/3,1],used);
    const next = assets.selectContextualGroup({...query,month:5},[4/3],used);
    assert.equal(new Set([...first,...next].map(entry=>entry.matched)).size,3);
    assert.ok([...first,...next].every(entry=>entry.matched && !entry.matched.includes('/full/')));
});

test('2027 gallery presets use the existing 28-face rules with distinct covers, copy and monthly compositions', () => {
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine} = engines();
    const normalizeRows = rows => rows ?? [];
    const presets = gallery.create([],normalizeRows);
    assert.equal(presets.length,11);
    assert.equal(new Set(presets.map(draft=>draft.set_id)).size,11);
    assert.equal(new Set(presets.map(draft=>draft.cover.cover_design.archetype)).size,9);
    assert.equal(new Set(presets.map(draft=>draft.draft_layout.month_back)).size,9);
    assert.equal(presets[1].draft_layout.pages[1].layout,'family-timeline');
    assert.equal(presets[7].habit_rows[0].label,'한 가지 시도');
    assert.equal(presets[9].cover.cover_design.yearOnly,true);
    for (const preset of presets) {
        assert.equal(preset.preset_registered,true);
        assert.equal(preset.draft_layout.pages.length,28);
        assert.equal(new Set(preset.months.map(month=>month.front_text)).size,12);
        assert.equal(new Set(preset.months.map(month=>month.back_text)).size,12);
        assert.ok(preset.months.every(month=>month.prompt_subject && !month.illustration_image));
        assert.equal(engine.withDesignSpec(preset).draft_layout.pages.length,28);
    }
});

test('curator evaluation identifies role findings and revises a copy without changing the preset', () => {
    const {DesignerThemePresets2027: gallery, ThemeCuratorReview: curator} = engines();
    const source = gallery.create([],rows=>rows ?? [])[0];
    source.cover.cover_design.coverStyleTokens.ink = source.cover.cover_design.coverStyleTokens.paper;
    source.months[0].front_text = '';
    const snapshot = JSON.stringify(source);
    const report = curator.evaluate(source,{coverImage:false,monthImages:[null,'a','a']});
    assert.equal(report.complete,true);
    assert.equal(report.items.length,5);
    assert.match(report.items.find(item=>item.role==='layout').detail,/미연결 1개 · 재사용 1개/);
    assert.equal(report.items.find(item=>item.role==='copy').status,'revise');
    const {draft} = curator.recommend(source,report,{title:source.title,description:source.description},null,'review-copy');
    assert.equal(JSON.stringify(source),snapshot);
    assert.equal(draft.set_id,'review-copy');
    assert.equal(draft.preset_registered,false);
    assert.ok(draft.months[0].front_text);
    assert.notEqual(draft.cover.cover_design.coverStyleTokens.ink,source.cover.cover_design.coverStyleTokens.ink);
});

test('layout architect binds the eleven presets by catalog ID and keeps bindings on reopen', () => {
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine,
        DesignerPreviewCatalog: catalog} = engines();
    const presets = gallery.create([],rows=>rows ?? []);
    const ids = new Set(catalog.map(asset=>asset.id));
    for (const draft of presets) {
        assert.equal(draft.cover.preview_file,undefined);
        assert.ok(draft.image_plan.flatMap(page=>page.slots).every(slot=>slot.assetId ? ids.has(slot.assetId) : slot.reason));
        const serialized = engine.withDesignSpec(draft);
        assert.deepEqual(serialized.image_plan,draft.image_plan);
        assert.deepEqual(engine.prepareDraft(serialized).image_plan,draft.image_plan);
    }
    const coverAsset = draft => catalog.find(asset=>asset.id===draft.image_plan.find(page=>page.pageNumber===1)?.slots[0]?.assetId);
    assert.match(coverAsset(presets[1]).category,/가족/);
    assert.match(coverAsset(presets[4]).category,/풍경/);
    assert.match(coverAsset(presets[3]).axes.subject[0],/고양이|강아지|반려동물/);
    assert.equal(coverAsset(presets[9]),undefined);
});

test('changing a single scene retains unrelated page bindings', () => {
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine} = engines();
    const draft = gallery.create([],rows=>rows ?? [])[4];
    const original = draft.image_plan;
    draft.months[0].prompt_subject += ' · 겨울 바다';
    const next = engine.prepareDraft(draft).image_plan;
    const unaffected = plan=>plan.filter(page=>page.pageNumber!==4);
    assert.deepEqual(unaffected(next),unaffected(original));
    assert.notEqual(next.find(page=>page.pageNumber===4).signature,original.find(page=>page.pageNumber===4).signature);
});

test('dog cover uses the registered full-bleed dog scene when its subject and applicable theme agree', () => {
    const {DesignerThemePresets2027: gallery, LayoutArchitect: layout, DesignerPreviewCatalog: catalog,
        ACDLDesignerOrchestrator: designer} = engines();
    const presets = gallery.create([],rows=>rows ?? []);
    const draft = {...presets[4],title:'우리 강아지의 사계절',theme_brief:presets[3].theme_brief};
    const prepared = designer.prepareDraft(draft);
    const [binding] = layout.imageSelections(prepared,1,prepared.cover);
    assert.ok(binding.selection.matched);
    const asset = catalog.find(asset=>asset.id===binding.assetId);
    assert.equal(asset.usage,'full_bleed');
    assert.ok(asset.axes.subject.includes('강아지'));
    assert.ok(asset.axes.applicableThemes.includes('반려견'));
    assert.deepEqual(designer.prepareDraft(prepared).image_plan,prepared.image_plan);
});

test('curator routes title and description to a main theme, an expansion, or an unresolved result', () => {
    const {ThemeCurator: curator} = engines();
    const pet = curator.classifyTheme({title:'봄날의 발자국',description:'강아지 산책 기록'});
    assert.equal(pet.key,'pet-care');
    assert.deepEqual(Array.from(pet.requiredSubjects),['강아지']);
    assert.equal(pet.group,'main');
    assert.equal(curator.classifyTheme({title:'창가 식물 관찰',description:'월별 도판 기록'}).group,'expansion');
    assert.equal(curator.classifyTheme({title:'우리의 하루',description:''}).status,'unresolved');
    assert.equal(curator.classifyTheme({title:'가족 여행',description:''}).status,'unresolved');
    const conflict = {title:'강아지 산책 기록',referenceThemeKey:'family-home'};
    assert.equal(curator.classifyTheme({...conflict,referenceThemeMode:'selected'}).key,'family-home');
    assert.equal(curator.classifyTheme({...conflict,referenceThemeMode:'current'}).key,'pet-care');
    assert.equal(curator.classifyTheme({title:'새 제목',referenceThemeKey:'family-home',referenceThemeMode:'current'}).key,'family-home');
});

test('new draft consumes the curator theme classification before selecting layout and assets', () => {
    const {ACDLDesignerOrchestrator: engine,DesignerPreviewCatalog: catalog} = engines();
    const values = {title:'봄날의 발자국',description:'강아지 산책 기록',coverType:'full',coverCount:1,
        insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'};
    const draft = engine.withDesignSpec(engine.generateDraft(engine.createContext(values),'theme-routing',[],()=>[]));
    assert.equal(draft.theme_classification.key,'pet-care');
    assert.equal(draft.draft_layout.month_back,'9');
    const cover = draft.image_plan.find(page=>page.pageNumber===1)?.slots[0];
    assert.ok(catalog.find(asset=>asset.id===cover?.assetId)?.axes.subject.includes('강아지'));
});

test('Seattle intent expands before classification and keeps unverified location assets unbound', () => {
    const {ACDLDesignerOrchestrator: engine} = engines();
    const values = {title:'시애틀의 도시와 자연 사진을 중심으로 한 달력',description:'',coverType:'',coverCount:'',
        insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'};
    const context = engine.createContext(values);
    assert.equal(context.classification.key,'seasonal-travel');
    assert.equal(context.intent.requirements.place,'시애틀');
    assert.equal(context.intent.requirements.media,'photo');
    assert.match(context.monthlyDirections[0],/시애틀 도시 사진/);
    assert.match(context.monthlyDirections[1],/시애틀 자연 사진/);
    const draft = engine.withDesignSpec(engine.generateDraft(context,'seattle-review',[],()=>[]));
    assert.equal(draft.cover.cover_design.type,'full');
    assert.equal(draft.draft_layout.month_back,'2');
    assert.equal(draft.image_plan.length,13);
    assert.ok(draft.image_plan.every(page=>page.slots.every(slot=>slot.assetId===null && slot.reason==='시애틀 사진 필요')));
});

test('all registered themes have complete reusable profiles and carry them into the presets', () => {
    const {ThemeProfiles, DesignerThemePresets2027} = engines();
    const presets = DesignerThemePresets2027.create([],()=>[]);
    assert.equal(ThemeProfiles.profiles.length, 11);
    assert.equal(new Set(ThemeProfiles.profiles.map(profile=>profile.id)).size, 11);
    for (const {theme_classification:classification,draft_layout:layout} of presets) {
        const profile = ThemeProfiles.get(classification.key);
        assert.equal(classification.profile.version, profile.version);
        assert.equal(profile.status,'active');
        assert.ok(new Set(profile.coreKeywords).size >= 5, profile.id);
        assert.ok(new Set(profile.expandedKeywords).size >= 20, profile.id);
        for (const role of ['cover','inside-front','month-front','month-back','inside-back','back-cover']) {
            assert.ok(profile.pageIntents[role]);
        }
        for (const role of ['cover','layout','style','copy']) {
            assert.equal(classification.requests[role].guidance, profile.roleGuidance[role]);
        }
        assert.equal(layout.pages.length,28);
    }
});

test('profiles supply automatic layout, cover guidance, style and copy while honoring explicit options', () => {
    const {ACDLDesignerOrchestrator: engine} = engines();
    const input = {title:'유아 성장 달력',description:'',coverType:'',coverCount:'',
        insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'};
    const draft = engine.withDesignSpec(engine.generateDraft(engine.createContext(input),'growth',[],()=>[]));
    assert.equal(draft.cover.cover_design.type,'split');
    assert.match(draft.cover.cover_design.conceptNote,/아이의 표정/);
    assert.equal(draft.draft_layout.inside_front,'scheduler');
    assert.equal(draft.draft_layout.inside_back,'family-timeline');
    assert.match(draft.months[0].theme_text,/첫걸음/);
    assert.equal(draft.design_spec.pages[0].pageIntent,'아이의 실제 대표 사진');
    assert.equal(draft.global_style_lock.paper_bg,'#FFF4EC');

    const override = {...input,coverCount:2,insideFront:'annual',back:'12'};
    const changed = engine.generateDraft(engine.createContext(override),'override',[],()=>[]);
    assert.equal(changed.cover.cover_design.photos,2);
    assert.equal(changed.draft_layout.inside_front,'annual');
    assert.equal(changed.draft_layout.month_back,'12');
});

test('an approved city travel profile can classify a later draft and be explicitly selected', () => {
    const {ThemeProfiles,ThemeCurator,ACDLDesignerOrchestrator: engine} = engines();
    const input = {title:'시애틀의 도시와 자연 사진을 중심으로 한 달력',description:'',coverType:'',coverCount:'',
        insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'};
    const initial = engine.generateDraft(engine.createContext(input),'city-candidate',[],()=>[]);
    const proposed = ThemeCurator.proposeProfile(initial);
    assert.equal(proposed.label,'도시·여행');
    assert.ok(proposed.expandedKeywords.length >= 20);
    assert.doesNotMatch(JSON.stringify(proposed),/시애틀/);
    assert.equal(ThemeCurator.classifyTheme(input).key,'seasonal-travel');
    const approved = {...proposed,id:'custom-'+'1'.repeat(32),version:1,status:'active'};
    ThemeProfiles.replaceRegistered([approved,{...approved,id:'custom-'+'2'.repeat(32),status:'draft'}]);
    const context = engine.createContext(input);
    assert.equal(context.classification.key,approved.id);
    assert.equal(context.classification.group,'expansion');
    const draft = engine.withDesignSpec(engine.generateDraft(context,'city-approved',[],()=>[]));
    assert.equal(draft.cover.cover_design.type,'full');
    assert.equal(draft.draft_layout.month_back,'2');
    assert.match(draft.months[1].theme_text,/시애틀 자연 사진/);
    assert.ok(draft.image_plan.every(page=>page.slots.every(slot=>slot.assetId===null && slot.reason==='시애틀 사진 필요')));
    assert.equal(ThemeCurator.classifyTheme({title:'강아지 달력',description:'도시',referenceThemeKey:approved.id,referenceThemeMode:'selected'}).key,approved.id);
    assert.equal(ThemeCurator.classifyTheme({title:'강아지 달력',description:'도시'}).key,'pet-care');
});

test('editing every gallery preset preselects its own preset and curator theme with editable concept copy', () => {
    const window = engines();
    const sets = window.DesignerThemePresets2027.create([],()=>[]);
    const fields = Object.fromEntries(['preset','themeProfile','title','description','coverSubtitle'].map(key=>[key,{value:''}]));
    fields.namedItem = name => fields[name] ?? {value:''};
    const start = html.indexOf('        function populateDraftForm(source)');
    const end = html.indexOf('        function openDraftForm(',start);
    assert.ok(start >= 0 && end > start);
    const populate = vm.runInNewContext(html.slice(start,end)+'\npopulateDraftForm', {
        window, savedPresets:()=>sets, draftForm:{reset(){},elements:fields}, coverTypes:window.CoverArtDirector.coverTypes,
        refreshPresetOptions(){},refreshThemeProfileOptions(){},timelineValues:new Map(),timelineSides:[],
        draftDialog:{dispatchEvent(){}},Event,syncDraftControls(){}
    });
    for (const set of sets) {
        populate(set);
        assert.equal(fields.preset.value,'saved:'+set.set_id);
        assert.equal(fields.themeProfile.value,set.theme_classification.key);
        assert.equal(fields.title.value,set.title);
        assert.equal(fields.description.value,set.description);
        assert.ok(fields.description.value.length > 60);
        assert.notEqual(fields.description.value,fields.coverSubtitle.value);
    }
});

test('rebuilding eleven presets regenerates all pages using only current concept inputs', () => {
    const window = engines();
    const engine = window.ACDLDesignerOrchestrator;
    for (const preset of window.DesignerThemePresets2027.create([],()=>[])) {
        const source = {...preset,face_designs:{cover:{style:'old'}},
            cover:{...preset.cover,illustration_image:'previous-cover'},
            months:preset.months.map(month=>({...month,front_text:'old text',illustration_image:'previous-photo'}))};
        const values = engine.presetRebuildInput(source);
        assert.deepEqual(Object.keys(values),['title','description','themeProfile','language']);
        const context = engine.createContext({...values,referenceThemeKey:values.themeProfile,referenceThemeMode:'selected',
            insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'});
        const candidate = engine.withDesignSpec(engine.generateDraft(context,source.set_id,[],()=>[]));
        assert.equal(candidate.set_id,source.set_id);
        assert.equal(candidate.theme_classification.key,source.theme_classification.key);
        assert.equal(candidate.design_spec.pages.length,28);
        assert.equal(candidate.face_designs,undefined);
        assert.equal(candidate.cover.illustration_image,undefined);
        assert.ok(candidate.months.every(month=>month.front_text!=='old text' && !month.illustration_image));
        assert.equal(source.months[0].front_text,'old text');
    }
});

test('a rebuilt child cover renders its embedded subject asset and never an unrelated placeholder image', () => {
    const window = engines();
    const {ACDLDesignerOrchestrator:engine, LayoutArchitect:layout, CoverArtDirector:cover, DesignerPreviewCatalog:catalog} = window;
    const source = window.DesignerThemePresets2027.create([],()=>[])[0];
    const values = {...engine.presetRebuildInput(source),referenceThemeKey:'child-growth',referenceThemeMode:'selected',
        insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'};
    const draft = engine.prepareDraft(engine.generateDraft(engine.createContext(values),source.set_id,[],()=>[]));
    const bindings = layout.imageSelections(draft,1,draft.cover);
    assert.equal(bindings.length,1);
    const asset = catalog.find(entry=>entry.id===bindings[0].assetId);
    assert.equal(asset.axes.subject[0],'아기');
    const key = asset.file.split('/').map(encodeURIComponent).join('/');
    assert.match(key,/^v4\/.*%/);
    window.DesignerPreviewImageFiles = {[key]:'data:image/webp;base64,CHILD'};
    const render = imageSelections => cover.renderRecommendedCover(draft.cover,draft.cover.cover_design,{escapeHtml:String,imageSelections});
    assert.match(render(bindings),/data:image\/webp;base64,CHILD/);
    assert.doesNotMatch(render(bindings),/data-preview-fallback/);
    assert.doesNotMatch(render([{...bindings[0],selection:{fallback:bindings[0].selection.fallback}}]),/<img[^>]+data-preview-(match|fallback)/);
});

test('the versioned annual scheduler asset drives output slots and curator capacity in all review grids', () => {
    const {ACDLDesignerOrchestrator:engine,LayoutArchitect:layout,ThemeCuratorReview:review} = engines();
    const input = {title:'연간 일정 기록',description:'한 해의 계획',insideFront:'scheduler',insideBack:'photo',
        front:'1',back:'12',imageCount:'auto'};
    const source = engine.generateDraft(engine.createContext(input),'scheduler-contract',[],()=>[]);
    for (const [variant,columns,rows] of [[0,4,3],[1,3,4],[2,6,2]]) {
        const draft = engine.withDesignSpec({...source,face_designs:{'inside-front':{variant}}});
        const page = draft.design_spec.pages[1];
        const spec = page.layoutHandoff;
        assert.equal(spec.contractVersion,layout.contractVersion);
        assert.equal(spec.producerVersion,draft.design_spec.engineVersions.LayoutArchitect);
        assert.equal(spec.asset.id,'annual-scheduler');
        assert.equal(spec.grid.columns,columns);
        assert.equal(spec.grid.rows,rows);
        assert.equal(spec.capacity.entriesPerMonth,3);
        assert.equal(spec.capacity.totalEntries,36);
        const entries = page.slots.filter(slot=>slot.role==='schedule-entry');
        assert.equal(entries.length,spec.capacity.totalEntries);
        assert.equal(new Set(entries.map(slot=>slot.slotId)).size,36);
        assert.equal(entries.filter(slot=>slot.binding.month===1).length,3);
        assert.equal(draft.design_spec.roleOutputs.layoutGridSet[1].layoutHandoff,spec);
        assert.match(review.evaluate(draft).items.find(item=>item.role==='layout').detail,/월별 3개 · 총 36개/);
        assert.ok(draft.design_spec.pages.every(entry=>entry.layoutHandoff.asset.id));
    }
});

test('a pet photo album keeps composition changes within the selected cover and reconsiders only automatic preferences', () => {
    const {ACDLDesignerOrchestrator:engine,CoverArtDirector:cover,LayoutArchitect:layout,DesignerPreviewAssets:assets} = engines();
    const values = {title:'내 사랑 냥이',description:'고양이를 주제로 한 포토앨범 컨셉으로 월별로 계절과 어울리는 디자인 스타일에 사진을 넣을 수 있었으면 좋겠어.',
        coverType:'',coverCount:'',insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:'auto'};
    const draft = engine.prepareDraft(engine.generateDraft(engine.createContext(values),'cat-album',[],()=>[]));
    const current = draft.cover.cover_design;
    assert.equal(current.type,'full');
    assert.equal(draft.cover_preferences.type,'');
    assert.equal(draft.cover_preferences.count,'');
    assert.equal(assets.describeAsset(draft.image_plan[0].slots[0].assetId).subject,'고양이');
    const alternatives = (input,mode) => cover.reviseCover(input,current,mode,0,[],3);
    const placements = alternatives(values,'layout');
    assert.ok(placements.every(candidate=>candidate.type==='full' && candidate.photos===1));
    assert.ok(placements.every(candidate=>candidate.wireframe.slots[0].wPct===100));
    assert.equal(new Set(placements.map(candidate=>JSON.stringify(candidate.wireframe.slots))).size,3);
    assert.ok(alternatives(values,undefined).some(candidate=>candidate.type!==current.type));
    const fresh = alternatives(values,'new');
    assert.ok(new Set(fresh.map(candidate=>candidate.type)).size >= 3);
    assert.ok(fresh.some(candidate=>candidate.photos===3));
    assert.ok(fresh.every(candidate=>layout.imageSelections(draft,1,{...draft.cover,cover_design:candidate})
        .some(binding=>assets.describeAsset(binding.assetId)?.subject==='고양이')));
    assert.ok(alternatives({...values,coverType:'full'},'new').every(candidate=>candidate.type==='full'));
    assert.ok(alternatives({...values,coverCount:'1'},'new').every(candidate=>candidate.photos===1));
    assert.ok(alternatives({...values,coverCount:'0'},'new').every(candidate=>candidate.photos===0));
    assert.equal(engine.withDesignSpec(draft).design_spec.pages[0].layoutHandoff.coverBrief.artDirection.contractVersion,'cover-direction.v1');
});

test('cover typography compares text and library artwork without moving slots and flows into the interior', () => {
    const {ACDLDesignerOrchestrator:engine,VisualStylist:style,DesignerYearAssets:years,CoverArtDirector:cover} = engines();
    const input = {title:'내 사랑 냥이',description:'고양이 사계절 포토앨범',coverType:'split',coverCount:'1',
        insideFront:'annual',insideBack:'scheduler',front:'2',back:'2',imageCount:'auto'};
    const draft = engine.generateDraft(engine.createContext(input),'cat-typography',[],()=>[]);
    const choices = style.coverTypographyCandidates(draft);
    assert.deepEqual(Array.from(choices,entry=>entry.id),['album-type','album-art']);
    assert.ok(choices.every(({design})=>design.wireframe===draft.cover.cover_design.wireframe));
    const variants = choices.map(({design})=>engine.withDesignSpec(engine.selectCoverCandidate(draft,design)));
    assert.equal(years.forCover(variants[0].cover.cover_design),null);
    assert.equal(years.forCover(variants[1].cover.cover_design).id,choices[1].design.yearImageId);
    assert.match(cover.renderRecommendedCover(variants[0].cover,choices[0].design,{escapeHtml:String,yearQuery:''}),/data-cover-year-type/);
    assert.match(cover.renderRecommendedCover(variants[1].cover,choices[1].design,{escapeHtml:String,yearQuery:''}),/data-year-artwork/);
    const tokens = variants.map(value=>value.design_spec.roleOutputs.styleTokenSet[2]);
    assert.notEqual(tokens[0].monthFormat,tokens[1].monthFormat);
    assert.notEqual(variants[0].design_spec.pages[2].slots.find(s=>s.textStyle)?.textStyle.family,
        variants[1].design_spec.pages[2].slots.find(s=>s.textStyle)?.textStyle.family);
    assert.equal(style.styleCopyBox({anchor:'title',preferredSize:5,minimumSize:2.5,maxLines:1,widthPct:4,hPct:2},
        '공간이 부족한 제목입니다').fit,'needs-space');
});

test('cover year format flows from the curator through recommendations, layout and preview', () => {
    const {ACDLDesignerOrchestrator: designer,CoverArtDirector: director} = engines();
    const values = {title:'내 사랑 냥이',description:'고양이 포토앨범',coverType:'full',coverCount:1,insideFront:'annual',insideBack:'scheduler',front:'1',back:'1',imageCount:1};
    const run = options => designer.generateDraft(designer.createContext({...values,...options}), 'cat', [], () => []);
    const preview = (draft, design = draft.cover.cover_design) =>
        director.renderRecommendedCover(draft.cover,design,{escapeHtml:String});
    const draft = run();
    const design = draft.cover.cover_design;
    assert.equal(draft.theme_brief.coverYearFormat,'year-calendar');
    assert.equal(design.artDirection.yearFormat,'year-calendar');
    assert.equal(designer.withDesignSpec(draft).design_spec.pages[0].layoutHandoff.coverYearFormat,'year-calendar');
    assert.equal((preview(draft).match(/>CALENDAR</g) ?? []).length,1);
    assert.match(preview(draft),/내 사랑 냥이/);
    for (const mode of ['layout','number','new']) {
        const recommendations = director.reviseCover(values,design,mode,1,[],3);
        assert.equal(recommendations.length,3);
        assert.ok(recommendations.every(candidate => candidate.yearFormat==='year-calendar' && />CALENDAR</.test(preview(draft,candidate))));
    }
    const only = run({coverYearFormat:'year-only'});
    assert.equal(only.cover_preferences.yearFormat,'year-only');
    assert.equal(designer.presetRebuildInput(only).coverYearFormat,'year-only');
    assert.doesNotMatch(preview(only),/>CALENDAR</);
    assert.match(preview(only),/내 사랑 냥이/);
    assert.equal(run({description:'연도만 표시'}).cover.cover_design.yearFormat,'year-only');
    assert.equal(run({description:'연도만 표시',coverYearFormat:'year-calendar'}).cover.cover_design.yearFormat,'year-calendar');
});

test('cover expression recommendations keep the same slots and update the year and title styling', () => {
    const {ACDLDesignerOrchestrator: designer,CoverArtDirector: director} = engines();
    const values = {title:'함께 걷는 우리의 시간',description:'벚꽃길 사진',coverType:'full',coverCount:1,
        insideFront:'annual',insideBack:'scheduler',front:'1',back:'1',imageCount:1};
    const draft = designer.generateDraft(designer.createContext(values),'cover-expression',[],()=>[]);
    const current = draft.cover.cover_design;
    const candidates = director.reviseCover(values,current,'expression',0,[],3);
    const titleStyle = design => director.coverCopyBoxes(draft.cover,design,design.wireframe.slots.find(slot=>slot.role==='title'))[0].textStyle;
    assert.equal(titleStyle(current).color,'#FFFFFF');
    assert.ok(candidates.every(candidate=>candidate.wireframe.slots===current.wireframe.slots && candidate.yearFormat==='year-calendar'));
    assert.notDeepEqual(titleStyle(candidates[0]),titleStyle(candidates[1]));
    for (const candidate of candidates) {
        const markup = director.renderRecommendedCover(draft.cover,candidate,{escapeHtml:String,yearQuery:'벚꽃길'});
        assert.match(markup, />CALENDAR</);
        assert.match(markup, /함께 걷는 우리의 시간/);
    }
});

test('face refinement keeps type for composition and changes only an automatic target type for design', () => {
    const {ACDLDesignerOrchestrator: designer,LayoutArchitect: architect} = engines();
    const input = {title:'사진과 함께',description:'일상의 기록',insideFront:'auto',insideBack:'auto',front:'auto',back:'auto',imageCount:1};
    const draft = designer.generateDraft(designer.createContext(input),'face-refinement',[],()=>[]);
    for (const role of ['inside-front','inside-back','month-front','month-back']) {
        const page = draft.draft_layout.pages.find(entry=>entry.role===role);
        const arranged = architect.refineFace(draft,input,role,'layout');
        assert.equal(arranged.draft_layout,draft.draft_layout);
        const arrangement = architect.reviewComposition(page,arranged);
        const before = architect.reviewComposition(page,draft);
        assert.notDeepEqual(arrangement,before);
        if (role === 'month-back' && page.layout === '1') assert.notDeepEqual(arrangement.tracks,before.tracks);
        const redesigned = architect.refineFace(arranged,input,role,'style');
        assert.equal(redesigned.draft_layout.pages.length,28);
        assert.ok(redesigned.draft_layout.pages.every((entry,index)=>entry.role===role
            ? entry.layout!==draft.draft_layout.pages[index].layout : entry.layout===draft.draft_layout.pages[index].layout));
    }
    assert.equal(architect.refineFace(draft,{...input,insideFront:'scheduler'},'inside-front','style'),null);
});

test('scheduler catalog resolves all 18 layouts with page-specific live elements and stable export', () => {
    const {SchedulerLayouts:scheduler,LayoutArchitect:architect,ACDLDesignerOrchestrator:designer} = engines();
    const values = {title:'학교 학사 일정',description:'학사 일정 표시',insideFront:'scheduler',insideBack:'scheduler',front:'1',back:'scheduler',
        annualFrontScheduler:'auto',annualBackScheduler:'sched_annual_03',monthlyScheduler:'sched_monthly_12'};
    const draft = designer.generateDraft(designer.createContext(values),'scheduler-test',[],()=>[]);
    draft.months.find(item=>item.month===2).events = [{date:'2027-02-11',title:'졸업식'}];
    assert.equal(scheduler.recommend('inside-front',draft).length,8);
    assert.equal(scheduler.recommend('month-back',draft).length,10);
    assert.equal(scheduler.get('sched_annual_01','month-back'),undefined);
    const serialized = JSON.parse(JSON.stringify(designer.withDesignSpec(draft)));
    const annual = serialized.design_spec.pages[1];
    assert.equal(annual.layoutHandoff.asset.id,'sched_annual_02');
    assert.match(annual.slots.find(slot=>slot.month===2).content[0],/졸업식/);
    const february = serialized.design_spec.pages.find(page=>page.pageRole==='month-back' && page.month===2);
    assert.ok(february.slots.filter(slot=>slot.type==='habit').every(slot=>slot.count===28));
    for (const role of ['inside-front','inside-back','month-back']) {
        const page = draft.draft_layout.pages.find(item=>item.role===role);
        for (const entry of scheduler.recommend(role,draft)) {
            const next = {...draft,scheduler_layouts:{[scheduler.fields[role]]:entry.id}};
            const composition = architect.reviewComposition(page,next);
            assert.equal(composition.schedulerLayout,entry.id);
            assert.ok(composition.elements.length>1);
            assert.equal(new Set(composition.elements.map(slot=>slot.slotId)).size,composition.elements.length);
            assert.ok(composition.elements.every(slot=>slot.xPct+slot.wPct<=100.001 && slot.yPct+slot.hPct<=100.001));
        }
    }
    const sixWeeks = draft.draft_layout.pages.find(page=>page.role==='month-back' && architect.monthGrid(2027,page.month).weekRows===6);
    const weekly = architect.reviewComposition(sixWeeks,{...draft,scheduler_layouts:{monthlyScheduler:'sched_monthly_10'}});
    assert.equal(weekly.elements.filter(slot=>slot.label==='주간 일정').length,6);
    for(const back of ['9','12']){
        const changed=designer.generateDraft(designer.createContext({...values,insideFront:'annual',back,imageCount:'2'}),'scheduler-switch',[],()=>[]);
        const pages=designer.withDesignSpec(changed).design_spec.pages;
        assert.equal(pages[1].arrangement,'annual');
        assert.equal(pages[26].composition.schedulerLayout,'sched_annual_03');
        assert.ok(pages.filter(page=>page.pageRole==='month-back').every(page=>
            page.arrangement===(back==='12'?'monthly-planner':'columns')&&!page.composition.schedulerLayout));
    }

});

test('theme creator entry and integrated copy output preserve the configured scheduler and inside pages', () => {
    const entry = readFileSync(new URL('index.html', studio), 'utf8');
    assert.match(entry, /id="designerHomeTemplateDesigner"[^>]*>[^\n]+<strong>테마 크리에이터<\/strong>/);
    assert.match(html, /id="copyFeedback"/);
    assert.match(html, /name="copyLength"/);
    const {ThemeCopywriter:copy} = engines();
    const longText = '달마다 관찰할 장면을 기록하는 도감 문구입니다. '.repeat(5).trim();
    const output = copy.describeDraftCopy({
        title:'고래 도감', copy_length:'long', inside_copy:{front:'도입',back:'회고',scheduler:'월별 계획'},
        months:[{month:1,front_text:'첫 장면',back_text:longText,copy_keyword:'바다',
            copy_details:{lineBreakHint:'첫\n장면',uploadGuideText:'고래 이미지를 넣어 주세요'}}]
    });
    assert.equal(output.rulesVersion,'4.1');
    assert.equal(output.specialPages.coverBack,'도입');
    assert.equal(output.inside.scheduler,'월별 계획');
    assert.equal(output.months[0].backContent,longText);
    assert.equal(output.months[0].frontKeyword,'바다');
});

test('family theme cover reverse becomes editable objects in a standard 28-face desk draft', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine} = engines(null);
    const family = gallery.create([], rows => rows ?? [])
        .find(draft => draft.set_id === 'theme-preset-2027-family-home');
    assert.ok(family);
    const spec = structuredClone(engine.withDesignSpec(family).design_spec);
    const source = spec.pages.find(page => page.pageRole === 'inside-front');
    assert.equal(source.pageIndex, 2);
    const {createProject, mapDeskThemePages, prepareFamilyTimeline, applyFamilyTimeline} = globalThis.ACDLProjectDocument;
    const draft = createProject({
        type: 'desk', template: 'school-basic', sizePresetId: 'desk-standard',
        year: 2027, startMonth: 3, frontInsertCount: 0, rearInsertCount: 0
    }, {
        sizePresets: {desk: [{id: 'desk-standard', width: 260, height: 180}]},
        buildMonths: globalThis.ACDLCalendarDomain.buildTwelveMonths
    });
    const [cover, reverse, firstMonth] = draft.book.pageInstances;
    assert.equal(draft.book.pageInstances.length, 28);
    assert.equal(reverse.role, 'cover-back');
    assert.equal(firstMonth.calendarMonth, 3);

    const mapped = mapDeskThemePages(draft, spec);
    assert.equal(mapped.length, 28);
    assert.equal(mapped.find(item => item.source === source).target, reverse);
    const january = mapped.find(item => item.source.pageRole === 'month-front' && item.source.month === 1);
    assert.equal(january.target.calendarYear, 2028);
    assert.notEqual(january.target.number, january.source.pageIndex);
    assert.throws(() => mapDeskThemePages(draft, {...spec, pages: [...spec.pages.slice(0, 27), source]}),
        /연결할 수 없는/);

    // Use a selected photo binding to distinguish an intentional empty frame from a missing original.
    source.slots.filter(slot => slot.role === 'photo').forEach(slot => { delete slot.previewBindings; });
    const photo = source.slots.find(slot => slot.role === 'photo');
    photo.previewBindings = [{assetId: 'test-asset'}];
    const {createThemeDeskDraft} = globalThis.ACDLProjectDocument;
    const options = {sizePresetId: 'desk-standard'};
    const dependencies = {
        sizePresets: {desk: [{id: 'desk-standard', width: 260, height: 180}]},
        buildMonths: globalThis.ACDLCalendarDomain.buildTwelveMonths
    };
    const design = {...family, design_spec: spec, year: 2027, start_month: 3};
    assert.throws(() => createThemeDeskDraft(design, options, dependencies), /사진 원본/);
    const imported = createThemeDeskDraft(design, options, dependencies,
        {[photo.slotId]: {src: '/test/family-original.webp'}}, {allowMissingOriginals: true});
    const secondImport = createThemeDeskDraft(design, options, dependencies, {}, {allowMissingOriginals: true});
    assert.match(imported.template.id, /^tpl-[0-9a-f-]{36}$/);
    assert.notEqual(imported.template.id, secondImport.template.id);
    assert.equal(imported.template.themeSource.setId, secondImport.template.themeSource.setId);
    assert.equal(imported.template.remoteId, undefined);
    assert.equal(imported.template.remoteStableKey, undefined);
    assert.equal(imported.template.metadata.name, family.title);
    assert.equal(imported.template.metadata.state, 'draft');
    assert.equal(Object.keys(imported.book.elementsByPage).length, 28);
    assert.equal(imported.book.pageInstances[2].calendarMonth, 3);
    const coverYear = imported.book.elementsByPage['surface.1.front'].find(item=>item.role==='year');
    assert.equal(coverYear.binding, 'calendar.year');
    const januaryPage = imported.book.pageInstances.find(page=>page.role==='monthly-back'&&page.calendarMonth===1);
    assert.equal(januaryPage.calendarYear,2028);
    const schedule = imported.book.elementsByPage[januaryPage.id].find(item=>item.type==='monthly-schedule');
    assert.equal(schedule.themeOrigin.valueSource,'project-schedule');
    assert.ok(imported.book.elementsByPage['surface.1.front'].some(item => item.type === 'image-frame'));
    assert.ok(imported.book.elementsByPage['surface.1.back'].some(item => item.image?.src === '/test/family-original.webp'));
    assert.ok(imported.book.elementsByPage['surface.2.back'].some(item => item.type === 'monthly-schedule'));
    const annualSchedule=imported.book.elementsByPage['surface.14.front'].find(item=>item.scheduleLayoutType==='schedule-lined-grid');
    assert.ok(annualSchedule,'unmeasured regular scheduler uses a single editable annual calendar schedule');
    assert.equal(annualSchedule.monthCount,12);
    assert.equal(annualSchedule.startMonth,3);
    assert.equal(annualSchedule.themeOrigin.sourceIds.filter(id=>id.includes('scheduler')&&id.includes('frame')).length,12);

    const before = JSON.stringify(draft);
    assert.deepEqual(prepareFamilyTimeline(spec).pendingPhotos, [{slotId: photo.slotId, assetIds: ['test-asset']}]);
    assert.throws(() => applyFamilyTimeline(draft, spec), /사진 원본/);
    assert.equal(JSON.stringify(draft), before);

    const original = {src: '/test/family-original.webp'};
    assert.equal(applyFamilyTimeline(draft, spec, {[photo.slotId]: original}), reverse);
    const elements = draft.book.elementsByPage[reverse.id];
    const background = elements.filter(item => item.role === 'background-decoration');
    assert.equal(elements.length - background.length, source.slots.length);
    assert.deepEqual(background.map(item=>item.themeOrigin.slotId),
        source.editorObjects.filter(item=>item.role==='background-decoration').map(item=>item.slotId));
    const frame = elements.find(item => item.type === 'image-frame');
    assert.equal(frame.image.src, original.src);
    const sampleYear = elements.find(item => item.role === 'event-year');
    const recordYear = source.editorObjects.find(item => item.role === 'event-year');
    assert.equal(recordYear.valueSource, 'editable-input');
    assert.equal(recordYear.exampleText, source.slots.find(slot => slot.role === 'event-year').previewText);
    assert.equal(sampleYear.content, '');
    assert.equal(sampleYear.binding, undefined);
    assert.equal(draft.book.elementsByPage[cover.id], undefined);
    const title = elements.find(item => item.role === 'title');
    title.content = '수정한 가족 연대기';
    frame.image.src = '/test/updated-family.webp';
    const {project: reopened} = globalThis.ACDLProjectDocument.migrateProject(JSON.parse(JSON.stringify(draft)));
    const saved = reopened.book.elementsByPage[reverse.id];
    assert.equal(saved.find(item => item.id === title.id).content, title.content);
    assert.equal(saved.find(item => item.id === frame.id).image.src, frame.image.src);
});

test('import review retains saved image IDs and reports an unresolved original separately from an empty frame', () => {
    const {ACDLDesignerOrchestrator: designer, DesignerThemePresets2027: gallery} = engines();
    const family=gallery.create([],rows=>rows??[]).find(set=>set.set_id==='theme-preset-2027-family-home');
    const initial=designer.withDesignSpec(family);
    const reverse=initial.design_spec.pages.find(page=>page.pageRole==='inside-front');
    const photo=reverse.editorObjects.find(object=>object.type==='image-frame');
    const bounds=photo.bounds;
    const id='theme-graphic:00000000-0000-0000-0000-000000000001';
    initial.image_plan=[{pageNumber:reverse.pageIndex,slots:[{slotId:photo.slotId,assetId:id,usage:'slot'}]}];
    const selected=JSON.parse(JSON.stringify(designer.withDesignSpec(initial,{keepImagePlan:true})));
    const objects=selected.design_spec.pages.find(page=>page.pageRole==='inside-front').editorObjects;
    const linked=objects.find(object=>object.slotId===photo.slotId);
    assert.deepEqual(linked.bounds,{...bounds});
    assert.deepEqual(linked.assetRefs,[{assetId:id,usage:'slot',status:'unavailable'}]);
    assert.ok(objects.some(object=>object.assetMode==='empty-frame'));
    assert.equal(selected.image_plan[0].slots[0].assetId,id);
});

test('import review leaves the strip unplaced until preview geometry is available',()=>{
    const {ACDLDesignerOrchestrator:designer}=engines();
    const draft=designer.generateDraft(designer.createContext({
        title:'띠력',description:'',insideFront:'annual',insideBack:'annual',front:'1',back:'2',imageCount:1
    }),'strip-review',[],()=>[]);
    const prepared=designer.withDesignSpec(draft);
    const page=prepared.design_spec.pages.find(page=>page.pageRole==='month-back');
    const strip=page.editorObjects.find(object=>object.type==='month-date-strip');
    assert.equal(strip.bounds,null);
    const measured={x:3,y:87,width:94,height:6};
    const resolved=designer.withDesignSpec(prepared,{keepImagePlan:true,measured:{
        [page.pageIndex]:{[strip.slotId]:measured}
    }});
    const stored=JSON.parse(JSON.stringify(resolved.design_spec.pages[page.pageIndex-1].editorObjects.find(object=>object.slotId===strip.slotId)));
    assert.deepEqual(stored.bounds,measured);
    assert.equal(stored.settings.monthSource,'page');
    assert.equal(stored.sourceDisplay.dateRows,1);
});

test('theme import rebuild uses only transferred objects and reports source and editor failures', async () => {
    await import('../apps/designer-studio/theme-import-preview.js');
    const bounds = {x:5,y:70,width:90,height:12};
    const result = globalThis.ACDLThemeImportPreview.build({
        month:2,
        unmappedPreviewObjects:['unexported'],
        editorObjects:[
            {slotId:'caption', type:'text', bounds, text:'Family Story'},
            {slotId:'strip', type:'month-date-strip', bounds, sourceDisplay:{dateRows:2}},
            {slotId:'photo', type:'image-frame', bounds, assetRefs:[{status:'catalog-preview',assetId:'sample'}]},
            {slotId:'original', type:'image-frame', bounds, assetRefs:[{status:'original-reference',originalAssetId:'a'}]},
            {slotId:'missing', type:'text', text:'Missing bounds'},
            {slotId:'memo', type:'shape', bounds}
        ]
    }, 2028, ref => ref.originalAssetId === 'a' ? 'https://assets.example/a.png' : null, ref => ref.assetId === 'sample' ? {src:'/sample.webp',fit:'contain'} : null);
    assert.deepEqual(result.objects.map(object=>object.id), ['caption','strip','photo','original']);
    assert.deepEqual(result.objects[0].frame,bounds);
    assert.deepEqual(result.objects[1].payload,{year:2028,month:2,gridRows:6,dateRows:2,startMonth:1});
    assert.equal(result.objects[2].payload,'/sample.webp');
    assert.deepEqual(result.objects[2].image,{assetId:'sample',rendition:'preview',fit:'contain',original:'missing'});
    assert.equal(result.objects[3].payload,'https://assets.example/a.png');
    const january = globalThis.ACDLThemeImportPreview.build({
        month:1, editorObjects:[
            {slotId:'year',type:'text',valueSource:'template-year',bounds},
            {slotId:'input',type:'text',valueSource:'editable-input',exampleText:'1968',bounds},
            {slotId:'strip',type:'month-date-strip',valueSource:'page-month',bounds}
        ]
    },2027,()=>null,()=>null,{startMonth:3});
    assert.deepEqual(january.issues,[]);
    assert.equal(january.objects[0].payload,'2027');
    assert.equal(january.objects[1].payload,'');
    assert.equal(january.objects[2].payload.year,2028);
    assert.deepEqual(result.issues.map(({slotId,source})=>[slotId,source]),
        [['unexported','source'],['photo','source'],['missing','source'],['memo','editor']]);
});

test('theme cover hands off each collage image, the background and the year separately', async () => {
    await import('../apps/designer-studio/theme-import-preview.js');
    const {ACDLDesignerOrchestrator: engine, DesignerThemePresets2027: gallery} = engines();
    const family=gallery.create([],rows=>rows??[]).find(set=>set.set_id==='theme-preset-2027-family-home');
    const cover=family.cover.cover_design;
    cover.archetype='photo_collage';
    cover.photos=4;
    cover.coverStyleTokens={...cover.coverStyleTokens,backgroundAssetId:'bg_geo_02',yearTreatment:'stencil'};
    cover.wireframe={...cover.wireframe,slots:[
        {role:'art',xPct:7,yPct:7,wPct:86,hPct:60,zIndex:0,frameColumns:2},
        {role:'year',xPct:10,yPct:70,wPct:36,hPct:20,zIndex:1,yearGroup:true}
    ]};
    family.image_plan=[{pageNumber:1,slots:Array.from({length:4},(_,index)=>({
        parentSlotId:'p1.art.0',slotId:'p1.art.0.'+(index+1),assetId:'image-'+index,usage:'slot'
    }))}];
    const frame={x:8,y:8,width:41,height:28};
    const design=engine.withDesignSpec(family,{keepImagePlan:true,measured:{1:{'p1.art.0.1':frame}}});
    const page=design.design_spec.pages[0];
    const frames=page.editorObjects.filter(object=>object.type==='image-frame');
    assert.equal(frames.length,4);
    assert.equal(new Set(frames.map(object=>object.slotId)).size,4);
    assert.equal(frames.map(object=>object.assetRefs[0]?.assetId).join(','),'image-0,image-1,image-2,image-3');
    assert.deepEqual(frames[0].bounds,frame);
    assert.equal(page.editorObjects.find(object=>object.role==='cover-background').assetRefs[0].assetId,'bg_geo_02');
    assert.equal(page.editorObjects.find(object=>object.role==='calendar-label').text,'CALENDAR');
    const rebuilt=globalThis.ACDLThemeImportPreview.build(page,2028,()=>null,ref=>({src:'/sample/'+ref.assetId}));
    assert.equal(rebuilt.objects.find(object=>object.role==='year').payload,'2028');
    assert.equal(rebuilt.objects.find(object=>object.role==='year').yearStyle.treatment,'stencil');
    assert.equal(rebuilt.objects.filter(object=>object.type==='image-frame').length,4);
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    const doc=globalThis.ACDLProjectDocument;
    const media=Object.fromEntries(rebuilt.objects.filter(object=>object.image&&object.payload)
        .map(object=>[object.id,{src:object.payload,status:'preview',fit:'contain'}]));
    const deps={sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
        buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths};
    const options={sizePresetId:'desk-standard'};
    assert.throws(()=>doc.createThemeDeskDraft({...design,year:2027},options,deps,media),/사진 원본/);
    const draft=doc.createThemeDeskDraft({...design,year:2027},options,deps,media,{allowMissingOriginals:true});
    const first=draft.book.pageInstances[0].id;
    const elements=draft.book.elementsByPage[first];
    const background=elements.find(element=>element.role==='graphic-library-background');
    assert.equal(background.type,'image');
    assert.equal(background.image.src,'/sample/bg_geo_02');
    const photos=elements.filter(element=>element.type==='image-frame');
    assert.equal(photos.length,4);
    assert.deepEqual([photos[0].x,photos[0].y,photos[0].width,photos[0].height],[8,8,41,28]);
    assert.equal(photos[0].themeAssetStatus,'preview');
    photos[0].image.src='/test/replacement.webp';
    const {project:reopened}=doc.migrateProject(JSON.parse(JSON.stringify(draft)));
    const saved=reopened.book.elementsByPage[first];
    assert.equal(saved.find(element=>element.id===photos[0].id).image.src,'/test/replacement.webp');
    assert.equal(saved.find(element=>element.id===photos[1].id).image.src,'/sample/image-1');
    assert.equal(saved.find(element=>element.id===background.id).image.src,'/sample/bg_geo_02');
});

test('theme import places adjacent mini calendars and applies measured image fit', async () => {
    await import('../apps/designer-studio/theme-import-preview.js');
    const bounds={x:70,y:60,width:13,height:35};
    const review=globalThis.ACDLThemeImportPreview.build({month:1,editorObjects:[
        {slotId:'previous',type:'mini-calendar',monthOffset:-1,bounds},
        {slotId:'next',type:'mini-calendar',monthOffset:1,bounds},
        {slotId:'image',type:'image-frame',fit:'contain',bounds,assetRefs:[{assetId:'asset'}]}
    ]},2027,()=>null,()=>({src:'/sample.webp',fit:'cover'}),{startMonth:3});
    assert.deepEqual(review.objects.slice(0,2).map(({payload})=>[payload.year,payload.month,payload.mini]),
        [[2027,12,true],[2028,2,true]]);
    assert.equal(review.objects[2].image.fit,'contain');
});

test('a transient measurement cannot replace authored family timeline coordinates', () => {
    const {ACDLDesignerOrchestrator:engine,DesignerThemePresets2027:gallery}=engines();
    const family=gallery.create([],rows=>rows??[]).find(set=>set.set_id==='theme-preset-2027-family-home');
    const prepared=engine.withDesignSpec(family);
    const page=prepared.design_spec.pages.find(face=>face.pageRole==='inside-front');
    const photo=page.editorObjects.find(object=>object.type==='image-frame');
    const transient={x:0,y:0,width:100,height:10};
    const reviewed=engine.withDesignSpec(prepared,{keepImagePlan:true,measured:{[page.pageIndex]:{[photo.slotId]:transient}}});
    assert.deepEqual(reviewed.design_spec.pages[page.pageIndex-1].editorObjects.find(object=>object.slotId===photo.slotId).bounds,photo.bounds);
});

test('theme strip preserves two date rows in the shared page renderer', async () => {
    await import('../apps/designer-studio/page-composition-runtime.js');
    const runtime=globalThis.ACDLPageCompositionRuntime;
    const strip=runtime.resolveMonthDateStrip({showWeekday:false,style:{dateRows:2}}, {calendarYear:2028,calendarMonth:2});
    assert.equal(strip.cells.length,29);
    assert.equal(strip.dateRows,2);
    const markup=runtime.renderMonthDateStripMarkup(strip);
    assert.match(markup,/grid-template-columns:repeat\(16,/);
    assert.match(markup,/grid-template-columns:repeat\(13,/);
});

test('cover background and an overlaid photo retain independent asset bindings', async () => {
    await import('../apps/designer-studio/theme-import-preview.js');
    const {ACDLDesignerOrchestrator:engine,DesignerThemePresets2027:gallery,DesignerPreviewAssets:assets}=engines();
    const family=gallery.create([],rows=>rows??[]).find(set=>set.set_id==='theme-preset-2027-family-home');
    const design=family.cover.cover_design;
    design.coverStyleTokens={...design.coverStyleTokens,backgroundAssetId:'bg_geo_02'};
    design.wireframe={...design.wireframe,slots:[{role:'photo',frameIndex:0,zIndex:3,xPct:15,yPct:20,wPct:70,hPct:55}]};
    const image=assets.selectContextualGroup({title:'Family Story',requiredSubjects:['가족']},[1.4])[0];
    assert.ok(image.assetId);
    assert.equal(assets.restoreAsset(image.assetId,1.4,'full_bleed'),null);
    family.image_plan=[{pageNumber:1,slots:[{
        parentSlotId:'p1.photo.0',slotId:'p1.photo.0',assetId:image.assetId,usage:'full_bleed',assetUsage:'slot',ratio:1.4
    }]}];
    const page=engine.withDesignSpec(family,{keepImagePlan:true}).design_spec.pages[0];
    const rebuilt=globalThis.ACDLThemeImportPreview.build(page,2027,()=>null,ref=>
        ref.usage==='cover-background'?{src:'/background.webp'}:assets.importPreviewSource(ref));
    const photo=rebuilt.objects.find(object=>object.role==='photo');
    const background=rebuilt.objects.find(object=>object.role==='cover-background');
    assert.equal(photo.id,'p1.photo.0');
    assert.equal(photo.payload,image.matched);
    assert.equal(photo.image.fit,image.fit);
    assert.equal(background.payload,'/background.webp');
    assert.ok(background.zIndex<photo.zIndex);
});

test('number-led theme hands off the grid and month title into the editable draft', async () => {
    await import('../apps/designer-studio/theme-import-preview.js');
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    const {ACDLDesignerOrchestrator:engine}=engines();
    const draft=engine.generateDraft(engine.createContext({title:'숫자로 표현하는 디자인 달력',description:'숫자',front:'5',
        insideFront:'family-timeline',insideBack:'annual',back:'2',imageCount:1}),'number-led',[],()=>[]);
    const grid={x:8,y:34,width:84,height:60},title={x:8,y:4,width:84,height:26};
    const design=engine.withDesignSpec({...draft,year:2027},{measured:{3:{'p3.calendar':grid,'p3.month-label':title}},
        surfaceStyles:{3:{paper:'#eaf2f7',accent:'#33526a'}}});
    const january=design.design_spec.pages.find(page=>page.pageIndex===3);
    const review=globalThis.ACDLThemeImportPreview.build(january,2027,()=>null);
    assert.equal(review.objects.find(object=>object.role==='calendar').payload.numberLed,true);
    assert.equal(review.objects.find(object=>object.role==='month-label').payload,'JAN');
    const project=globalThis.ACDLProjectDocument.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
        sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
        buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
    },{}, {allowMissingOriginals:true});
    assert.equal(project.template.masters.calendar.design.gridStyle,'number-led');
    assert.deepEqual(project.template.masters.calendar.calendarRegion,grid);
    assert.deepEqual(project.template.masters.calendar.calendarLayout.monthTitle.frame,title);
    assert.equal(project.book.pageInstances[2].overrides.pageBackgroundColor,'#eaf2f7');
});

test('all revised annual scheduler designs round-trip into editable desk drafts', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/scheduler-template-layouts.js');
    const {SchedulerLayouts:catalog, DesignerThemePresets2027:gallery, ACDLDesignerOrchestrator:engine}=engines(null);
    const previous=globalThis.SchedulerLayouts;
    globalThis.SchedulerLayouts=catalog;
    try{
        const base=gallery.create([],rows=>rows??[])[0];
        const options={sizePresetId:'desk-standard'};
        const dependencies={sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
            buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths};
        for(const layout of catalog.choices('inside-front')){
            const draft_layout={...base.draft_layout,inside_front:'scheduler',pages:base.draft_layout.pages.map(page=>
                page.role==='inside-front'?{...page,layout:'scheduler'}:page)};
            const design=engine.withDesignSpec({...base,draft_layout,year:2027,scheduler_layouts:{annualFrontScheduler:layout.id}});
            const saved=JSON.parse(JSON.stringify(design));
            const source=saved.design_spec.pages[1];
            assert.equal(source.composition.schedulerLayout,layout.id);
            const photo=source.slots.find(slot=>slot.type==='image');
            const assets=photo?{[photo.slotId]:{src:'/test/family.webp',status:'original'}}:{};
            const imported=globalThis.ACDLProjectDocument.createThemeDeskDraft(saved,options,dependencies,assets,{allowMissingOriginals:true});
            const target=imported.book.pageInstances[1];
            const objects=imported.book.elementsByPage[target.id];
            assert.equal(target.schedulerLayout.id,layout.id);
            for(const slot of source.slots.filter(slot=>slot.lines)){
                if(layout.id==='sched_annual_02'){
                    assert.equal(objects.find(object=>object.scheduleLayoutType==='schedule-lined-grid').style.scheduleRowsPerMonth,slot.lines);
                }else if(['sched_annual_01','sched_annual_08'].includes(layout.id)){
                    assert.equal(objects.find(object=>object.memoLayout==='yearly-grid').linesPerMonth,slot.lines);
                }else{
                    const memo=objects.find(object=>object.id.endsWith(slot.slotId+'.notes'));
                    assert.equal(memo.lineCount,slot.lines);
                }
            }
            if(photo)assert.equal(objects.find(object=>object.id.endsWith(photo.slotId+'.photo')).image.src,'/test/family.webp');
            if(layout.id==='sched_annual_02'){
                assert.equal(objects.filter(object=>object.type==='event-list').length,1);
                assert.equal(source.editorObjects.filter(object=>object.valueSource==='project-schedule').length,12);
            }
        }
    }finally{
        if(previous===undefined)delete globalThis.SchedulerLayouts;
        else globalThis.SchedulerLayouts=previous;
    }
});

test('monthly back writing layouts preserve lines, titles and widgets when imported',async()=>{
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/shared-screen-memo.js');
    await import('../apps/designer-studio/theme-import-preview.js');
    const {ACDLDesignerOrchestrator:engine}=engines(null);
    const cases=[['1','memo',10],['6','memo',10],['8','wide-memo',10],['3','',7],['7','',7],['9','',7],
        ['2','strip-feature'],['2','strip-collage'],['2','strip-two-row'],['12',''],
        ['12','planner-goals',7],['12','planner-weekly',7],['12','planner-tracker',7],['4',''],['5','']];
    const size={sizePresetId:'desk-standard'};
    const dependencies={sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths};
    for(const [back,variant,lineCount] of cases){
        const draft=engine.generateDraft(engine.createContext({title:'Monthly notes',description:'Notes',front:'1',insideFront:'annual',
            insideBack:'annual',back,imageCount:2}),'monthly-back-test',[],()=>[]);
        const design=engine.withDesignSpec({...draft,year:2027,month_back_design:{variant}});
        const source=design.design_spec.pages[3];
        const imported=globalThis.ACDLProjectDocument.createThemeDeskDraft(design,size,dependencies,{}, {allowMissingOriginals:true});
        const page=imported.book.pageInstances[3],objects=imported.book.elementsByPage[page.id];
        assert.equal(page.role,'monthly-back');
        assert.ok(objects.some(object=>object.role==='month-label'));
        if(lineCount){
            assert.ok(objects.some(object=>object.type==='memo'&&object.lineCount===lineCount),back+' '+variant);
            assert.ok(globalThis.ACDLThemeImportPreview.build(source,2027,()=>null).objects.some(object=>object.payload?.lines===lineCount),JSON.stringify({back,variant,memos:source.editorObjects.filter(object=>object.type==="memo")}));
        }
        if(variant.startsWith('planner-'))assert.ok(new Set(objects.filter(object=>object.role==='planner-panel').map(object=>object.style.fill)).size>=2);
        if(back==='4'||back==='5'){
            const widget=objects.find(object=>object.role==='month-writing-grid');
            const svg=globalThis.ACDLSharedMemo.renderMonthlyWriting(widget,page,{holidayDates:['2027-01-01']});
            assert.match(svg,/<svg/);
            if(back==='4'){
                assert.match(svg,/fill="#a63d39" font-size="20">1</);
                assert.match(svg,/fill="#355e80" font-size="20">2</);
            }else assert.equal((svg.match(/height="34"/g)||[]).length,4);
        }
    }
});

test('family theme preserves transferred grid, band, schedule lines and cover typography in the draft', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/theme-import-preview.js');
    await import('../apps/designer-studio/shared-screen-schedule.js');
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine} = engines(null);
    const family = gallery.create([], rows => rows ?? []).find(draft => draft.set_id === 'theme-preset-2027-family-home');
    const initial = engine.withDesignSpec(family);
    const measured = Object.fromEntries(initial.design_spec.pages.map(page => [page.pageIndex,
        Object.fromEntries(page.editorObjects.filter(object => ['calendar-grid','monthly-schedule'].includes(object.type))
            .map((object,index) => [object.slotId,{x:9+(page.month??0),y:12+index,width:52,height:5}]))]));
    const design = structuredClone(engine.withDesignSpec(initial,{measured,keepImagePlan:true}));
    const document = globalThis.ACDLProjectDocument;
    const draft = document.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
        sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
        buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
    },{},{allowMissingOriginals:true});
    const audit = new Map(document.describeThemeImportMatches(draft,design.design_spec).map(page => [page.pageIndex,page]));
    const commonGrid = draft.template.masters.calendar.calendarRegion;
    let entries = 0;
    for(const {source,target} of document.mapDeskThemePages(draft,design.design_spec)){
        const review = globalThis.ACDLThemeImportPreview.build(source,2027,()=>null);
        const elements = draft.book.elementsByPage[target.id];
        const bySlot = slotId => elements.find(element=>element.themeOrigin?.slotId===slotId);
        for(const object of review.objects){
            if(object.editorType==='calendar-grid'){
                assert.equal(target.overrides.calendarRegion,undefined);
                const page = audit.get(source.pageIndex);
                assert.deepEqual(page.output.find(item => item.sourceId === object.id).bounds,commonGrid);
                assert.equal(page.rules[object.id].status,'review');
            }else if(object.role==='background-decoration'||object.role==='schedule-entry'){
                const element=bySlot(object.id);
                assert.ok(element,object.id);
                assert.deepEqual([element.x,element.y,element.width,element.height],Object.values(object.frame),object.id);
                if(object.role==='schedule-entry'){
                    assert.equal(element.scheduleEntry,object.payload.entry);
                    assert.equal(element.scheduleMonth,object.payload.month);
                    entries++;
                }else assert.equal(element.style.fill,object.style.fill);
            }else if(source.pageRole==='cover'&&object.role==='year'){
                assert.deepEqual(bySlot(object.id).themeYearStyle,object.yearStyle);
            }else if(source.pageRole==='cover'&&object.role==='title'){
                const style=bySlot(object.id).style;
                assert.equal(style.fontFamily,object.textStyle.family);
                assert.equal(style.lineHeight,object.textStyle.lineHeight);
                assert.equal(style.letterSpacingEm,object.textStyle.letterSpacing);
                assert.equal(style.themeOnPhoto,object.textStyle.onPhoto);
            }
        }
    }
    assert.equal(entries,36);
    const events=[{startDate:'2028-01-03',title:'첫째'},{startDate:'2028-01-07',title:'둘째'}];
    const result=globalThis.ACDLSharedSchedule.resolveScheduleEvents(events,{type:'monthly-schedule',scheduleMonth:1,scheduleEntry:2},null,{year:2027,startMonth:3});
    assert.equal(result.items[0].title,'둘째');
});

test('theme handoff retains cover artwork, scheduler cards, timeline badges and page backgrounds', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/theme-import-preview.js');
    await import('../apps/designer-studio/desk-academic-shadow-renderer.js');
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine} = engines(null);
    const presets=gallery.create([],rows=>rows??[]);
    const cases=['theme-preset-2027-pet-care','theme-preset-2027-family-home','theme-preset-2027-couple-anniversary','theme-preset-2027-school-class'];
    const artwork='data:image/webp;base64,UklGRg==';
    const css='repeating-linear-gradient(115deg, transparent 0px, rgb(120, 110, 80) 4px), rgb(245, 238, 227)';
    let lineCount=0, badgeCount=0, schedulerCount=0, miniCount=0;
    for(const id of cases){
        const initial=engine.withDesignSpec(presets.find(preset=>preset.set_id===id));
        const coverYear=initial.design_spec.pages[0].editorObjects.find(object=>object.role==='year');
        const measured=Object.fromEntries(initial.design_spec.pages.map(page=>[page.pageIndex,Object.fromEntries(page.editorObjects.filter(object=>!object.bounds).map((object,index)=>[object.slotId,{x:5,y:10+index,width:50,height:4}]))]));
        const design=structuredClone(engine.withDesignSpec(initial,{keepImagePlan:true,measured,
            presentations:{1:{[coverYear.slotId]:{yearArtwork:artwork}}},surfaceStyles:{4:{backgroundCss:css}}}));
        const document=globalThis.ACDLProjectDocument;
        const draft=document.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
            sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
            buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
        },{},{allowMissingOriginals:true});
        for(const {source,target} of document.mapDeskThemePages(draft,design.design_spec)){
            const result=globalThis.ACDLThemeImportPreview.build(source,2027,()=>null);
            const elements=draft.book.elementsByPage[target.id];
            const bySlot=slot=>elements.find(element=>element.themeOrigin?.slotId===slot);
            if(source.pageIndex===4)assert.equal(target.overrides.themeBackgroundCss,css);
            for(const object of result.objects){
                if(source.pageRole==='cover'&&object.id===coverYear.slotId){
                    assert.equal(object.yearArtwork,artwork);
                    assert.equal(bySlot(object.id).themeYearArtwork,artwork);
                    assert.match(globalThis.ACDLDeskAcademicShadowRenderer.renderObject(object),/object-fit:contain/);
                }else if(['scheduler-heading','scheduler-frame','cover-rule'].includes(object.role)){
                    assert.ok(bySlot(object.id),object.id);
                    if(object.role==='cover-rule')lineCount++;
                    else schedulerCount++;
                }else if(object.role==='event-year'){
                    assert.equal(object.textStyle.backgroundColor,'#57534e');
                    assert.equal(bySlot(object.id).style.backgroundColor,'#57534e');
                    badgeCount++;
                }else if(object.editorType==='mini-calendar'&&source.pageRole==='month-back')miniCount++;
            }
        }
    }
    assert.ok(lineCount>0);
    assert.ok(badgeCount>0);
    assert.ok(schedulerCount>=24);
    assert.ok(miniCount>0);
});

test('front memo carries the measured card and four rules into review and draft', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/shared-screen-month-title.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/theme-import-preview.js');
    await import('../apps/designer-studio/desk-academic-shadow-renderer.js');
    const {DesignerThemePresets2027: gallery, ACDLDesignerOrchestrator: engine} = engines(null);
    const preset=gallery.create([], rows=>rows??[]).find(item=>item.set_id==='theme-bundle-korea-small-cities');
    const initial=engine.withDesignSpec(preset);
    const page=initial.design_spec.pages.find(item=>item.pageRole==='month-front');
    const note=page.editorObjects.find(item=>item.type==='memo');
    const bounds={x:66,y:16,width:30,height:24};
    const themeMemo={background:'rgb(234, 239, 239)',rule:'rgba(35, 33, 30, 0.2)',positions:[51,65,79,93]};
    const design=structuredClone(engine.withDesignSpec(initial,{keepImagePlan:true,
        measured:{[page.pageIndex]:{[note.slotId]:bounds,[`p${page.pageIndex}.month-label`]:{x:4,y:3,width:24,height:8}}},
        presentations:{[page.pageIndex]:{[note.slotId]:{themeMemo,lines:4}}}}));
    const document=globalThis.ACDLProjectDocument;
    const draft=document.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
        sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
        buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
    },{},{allowMissingOriginals:true});
    const {source,target}=document.mapDeskThemePages(draft,design.design_spec).find(item=>item.source.pageIndex===page.pageIndex);
    const reviewed=globalThis.ACDLThemeImportPreview.build(source,2027,()=>null).objects.find(item=>item.id===note.slotId);
    const imported=draft.book.elementsByPage[target.id].find(item=>item.themeOrigin?.slotId===note.slotId);
    assert.deepEqual(reviewed.frame,bounds);
    assert.deepEqual([imported.x,imported.y,imported.width,imported.height],Object.values(bounds));
    assert.equal(imported.lineCount,4);
    const {hasImportedTitle}=globalThis.ACDLSharedMonthTitle;
    const monthLabel=draft.book.elementsByPage[target.id].find(item=>item.role==='month-label');
    assert.ok(hasImportedTitle([monthLabel]));
    assert.equal(hasImportedTitle([{...monthLabel,visible:false}]),false);
    assert.equal(hasImportedTitle([{...monthLabel,themeOrigin:undefined}]),false);
    assert.equal(imported.themeMemo,undefined);
    assert.equal(document.describeThemeImportMatches(draft,design.design_spec)
        .find(item=>item.pageIndex===page.pageIndex).rules[note.slotId].status,'review');
});

test('interior pilot styles reopen consistently and reach editable drafts', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/theme-import-preview.js');
    const {DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine,DesignerPreviewAssets:assets} = engines(null);
    for(const id of ['theme-preset-2027-family-home','theme-bundle-korea-small-cities']){
        const preset=gallery.create([],rows=>rows??[]).find(item=>item.set_id===id);
        const design=engine.withDesignSpec(preset);
        const reopened=engine.withDesignSpec(JSON.parse(JSON.stringify(design)),{keepImagePlan:true});
        const style=page=>page.style.interior;
        const front=month=>design.design_spec.pages.find(page=>page.month===month&&page.pageRole==='month-front');
        const back=month=>design.design_spec.pages.find(page=>page.month===month&&page.pageRole==='month-back');
        assert.notEqual(style(front(1)).accent,style(front(4)).accent);
        assert.equal(style(front(1)).accent,style(back(1)).accent);
        assert.equal(JSON.stringify(reopened.design_spec.pages.map(style)),JSON.stringify(design.design_spec.pages.map(style)));
        const january=back(1);
        const checked=globalThis.ACDLThemeImportPreview.build(january,2027,()=>null,ref=>assets.importPreviewSource(ref));
        const decoration=checked.objects.find(object=>object.role==='page-decoration');
        assert.equal(decoration,undefined);
        const projectDocument=globalThis.ACDLProjectDocument;
        const draft=projectDocument.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
            sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
        },{},{allowMissingOriginals:true});
        const mapping=projectDocument.mapDeskThemePages(draft,design.design_spec);
        const target=mapping.find(({source})=>source===january).target;
        assert.ok(!draft.book.elementsByPage[target.id].some(item=>item.role==='page-decoration'));
        assert.equal(mapping.find(({source})=>source===front(1)).target.overrides.themeWeekdayFill,style(front(1)).weekdayFill);
        const optedOut=engine.withDesignSpec({...preset,interior_style:{version:1,pages:{[january.pageIndex]:{decoration:false}}}});
        assert.ok(!optedOut.design_spec.pages.find(page=>page.pageIndex===january.pageIndex).editorObjects.some(item=>item.role==='page-decoration'));
    }
});

test('cover background refreshes automatic interiors while preserving manual selections', () => {
    const {ACDLDesignerOrchestrator:engine,DesignerThemePresets2027:gallery}=engines(null);
    const preset=gallery.create([],rows=>rows??[]).find(item=>item.set_id==='theme-preset-2027-family-home');
    const annual=preset.draft_layout.pages.find(page=>page.layout==='annual'||page.layout==='scheduler');
    const front=preset.draft_layout.pages.find(page=>page.role==='month-front');
    const back=preset.draft_layout.pages.find(page=>page.role==='month-back');
    const source={...preset,interior_style:{version:1,pages:{[front.number]:{paper:'#fff0aa'},[back.number]:{decoration:false}}}};
    const design=source.cover.cover_design;
    const tokens=design.coverStyleTokens??design;
    const old=engine.withDesignSpec(source);
    const changed=engine.selectCoverCandidate(old,{...design,archetype:'photo_album_grid',coverStyleTokens:{...tokens,backgroundAssetId:undefined,
        backgroundType:'geometric',paper:'#f9caaa',accent:'#a13b42'}});
    assert.equal(changed.draft_layout,source.draft_layout);
    assert.equal(changed.interior_style.version,4);
    const model=engine.withDesignSpec(changed);
    const styleFor=(draft,page)=>draft.design_spec.pages.find(face=>face.pageIndex===page.number).style.interior;
    assert.equal(styleFor(model,front).color,'#fff0aa');
    assert.equal(styleFor(model,back).decoration,null);
    assert.notEqual(styleFor(model,back).color,styleFor(old,back).color);
    assert.notEqual(styleFor(model,annual).accent,styleFor(old,annual).accent);
    const again=engine.withDesignSpec(JSON.parse(JSON.stringify(model)),{keepImagePlan:true});
    assert.deepEqual(JSON.parse(JSON.stringify(styleFor(model,back))),JSON.parse(JSON.stringify(styleFor(again,back))));
    const textOnly=engine.selectCoverCandidate(model,{...changed.cover.cover_design,titleStyle:'editorial'});
    assert.equal(textOnly.interior_style,model.interior_style);
    const manuallyStyled=engine.withDesignSpec({...changed,month_back_design:{style:1,style_locked:true}});
    assert.equal(styleFor(manuallyStyled,back),undefined);
    const general={...changed,set_id:'existing-photo-album',theme_classification:null};
    const geometric=engine.withDesignSpec(engine.selectCoverCandidate(general,{...changed.cover.cover_design,
        coverStyleTokens:{...tokens,backgroundAssetId:'bg_geo_02'}}));
    const titleColors=geometric.design_spec.pages.filter(page=>page.pageRole==='month-front').map(page=>page.style.accent);
    assert.equal(new Set(titleColors).size,12);
    assert.equal(styleFor(geometric,front).designCase.source,'cover-geometry');
    assert.equal(styleFor(geometric,front).designCase.coverAssetId,'bg_geo_02');
    const photo=engine.selectCoverCandidate(general,{...changed.cover.cover_design,type:'photo',archetype:'full_bleed_overlay'});
    const imageSwap=engine.selectCoverCandidate(photo,{...photo.cover.cover_design,
        coverAssetBindings:[{assetId:'new-photo'}],coverStyleTokens:{paper:'#000000',accent:'#ffffff'}});
    const photoModel=engine.withDesignSpec(photo);
    const swapModel=engine.withDesignSpec(imageSwap);
    assert.deepEqual(JSON.parse(JSON.stringify(styleFor(photoModel,back))),JSON.parse(JSON.stringify(styleFor(swapModel,back))));
    assert.equal(styleFor(photoModel,back).decoration,null);

});

test('all bundled presets apply interior defaults when reopened with existing layouts', () => {
    const {ACDLDesignerOrchestrator:engine,DesignerThemePresets2027:gallery,DesignerPreviewAssets:assets}=engines(null);
    const presets=gallery.create([],rows=>rows??[]);
    const rows=presets.map(preset=>{
        const original=engine.withDesignSpec(preset);
        const saved=JSON.parse(JSON.stringify(original));
        delete saved.interior_style;
        const restored=engine.withDesignSpec(saved,{keepImagePlan:true});
        assert.equal(restored.interior_style.version,4,preset.title);
        assert.equal(restored.design_spec.pages.length,28,preset.title);
        const pages=restored.design_spec.pages;
        const fronts=pages.filter(page=>page.pageRole==='month-front');
        const backs=pages.filter(page=>page.pageRole==='month-back');
        const annual=pages.filter(page=>['annual','number-annual','habit-annual','scheduler','scheduler-layout'].includes(page.arrangement));
        const colors=faces=>new Set(faces.map(page=>page.style.interior?.color).filter(Boolean)).size;
        const decorations=backs.flatMap(page=>page.editorObjects.filter(object=>object.role==='page-decoration'));
        assert.ok(decorations.every(object=>assets.importPreviewSource(object.assetRefs[0])?.src),preset.title);
        const minis=pages.flatMap(page=>page.editorObjects.filter(object=>object.type==='mini-calendar'));
        assert.equal(fronts.filter(page=>page.style.interior).length,12,preset.title);
        assert.equal(backs.filter(page=>page.style.interior).length,12,preset.title);
        assert.ok(colors(fronts)>1&&colors(backs)>1,preset.title);
        assert.equal(new Set(fronts.map(page=>page.style.interior?.accent)).size,12,preset.title);
        assert.ok(fronts.every(page=>page.style.interior?.designCase?.version===4),preset.title);
        assert.ok(annual.every(page=>page.style.interior?.color),preset.title);
        assert.ok(annual.every(page=>page.style.interior.shapes.every(({x,y,width,height})=>x>=0&&y>=0&&x+width<=100&&y+height<=100)),preset.title);
        assert.equal(JSON.stringify(restored.draft_layout),JSON.stringify(saved.draft_layout),preset.title);
        const geometry=model=>model.design_spec.pages.flatMap(page=>page.editorObjects.filter(object=>object.type==='mini-calendar')
            .map(object=>[object.slotId,object.monthOffset,object.bounds]));
        assert.deepEqual(JSON.parse(JSON.stringify(geometry(restored))),JSON.parse(JSON.stringify(geometry(original))),preset.title);
        return [preset.title,colors(fronts),colors(backs),annual.length,decorations.length,minis.length].join(' | ');
    });
    if(process.env.CALENDAR_PRINT_STYLE_AUDIT==='1')console.log(rows.join('\n'));
});

test('ink dot background is recommended and carries the same monthly color across both faces', () => {
    const {CoverBackgroundCatalog:catalog,DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const asset=catalog.get('bg_pattern_ink_dot');
    assert.ok(asset);
    assert.equal(catalog.recommend({title:'잉크 도트'},null,0,3)[0].id,asset.id);
    assert.ok(readFileSync(new URL('template-designer/preview-assets/cover-backgrounds/'+asset.fileName,studio)).length>0);
    const draft=gallery.create([],rows=>rows??[]).find(item=>item.set_id==='theme-preset-2027-family-home');
    const cover=draft.cover.cover_design;
    const selected=engine.selectCoverCandidate(draft,{...cover,
        coverStyleTokens:{...cover.coverStyleTokens,backgroundAssetId:asset.id}});
    const spec=engine.withDesignSpec(selected).design_spec;
    const monthlyStyles=spec.pages.filter(page=>page.month).map(page=>page.style);
    assert.equal(spec.pages[0].coverBackgroundAssetId,asset.id);
    assert.equal(new Set(monthlyStyles.map(style=>style.accent)).size,12);
    for(const month of [3,4,5]){
        const [front,back]=spec.pages.filter(page=>page.month===month).map(page=>page.style);
        assert.equal(front.accent,back.accent);
        assert.equal(front.interior.designCase.source,'cover-dot-pattern');
        assert.match(front.background.css,/radial-gradient/);
        assert.ok(back.background.css.includes(front.accent));
        assert.ok(back.background.css.includes(asset.interiorTreatment.fixedDotInk));
        assert.ok(front.background.css.length<2048&&back.background.css.length<2048);
    }
    const restored=engine.withDesignSpec(engine.selectCoverCandidate({...selected,design_spec:spec},cover),{keepImagePlan:true});
    assert.ok(restored.design_spec.pages.filter(page=>page.month).every(page=>!page.style.background.css?.includes('radial-gradient')));
});

test('lavender coast is one catalog choice with the five supplied page backgrounds', () => {
    const {CoverBackgroundCatalog:catalog,DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const id='bg_watercolor_lavender_coast';
    const asset=catalog.get(id);
    assert.equal(catalog.recommend({title:'라벤더 해안'},null,0,3)[0].id,id);
    assert.equal(catalog.assets.filter(entry=>entry.id.startsWith(id)).length,1);
    const sources=new Set(Object.values(asset.pageBackgrounds).map(entry=>entry.fileName));
    assert.equal(sources.size,5);
    for(const name of sources)assert.ok(readFileSync(new URL('template-designer/preview-assets/cover-backgrounds/'+name,studio)).length);
    const draft=gallery.create([],rows=>rows??[]).find(item=>item.set_id==='theme-preset-2027-family-home');
    const cover=draft.cover.cover_design;
    const selected=engine.selectCoverCandidate(draft,{...cover,coverStyleTokens:{...cover.coverStyleTokens,backgroundAssetId:id}});
    const pages=engine.withDesignSpec(selected).design_spec.pages;
    assert.equal(pages.length,28);
    for(const page of pages){
        const expected=asset.pageBackgrounds[page.pageRole];
        assert.equal(catalog.get(expected.id).fileName,expected.fileName);
        if(page.pageRole==='cover')assert.equal(page.coverBackgroundAssetId,id);
        else {
            assert.equal(page.style.interior.backgroundAsset.id,expected.id);
            const background=page.editorObjects.find(object=>object.role==='cover-background');
            assert.equal(background.assetRefs[0].assetId,expected.id);
        }
    }
});

test('bamboo ink wash is recommended as a cover background with its own palette', () => {
    const {CoverBackgroundCatalog:catalog,DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const id='bg_ink_wash_bamboo';
    const asset=catalog.get(id);
    assert.equal(catalog.recommend({title:'대나무 수묵화'},null,0,3)[0].id,id);
    assert.ok(readFileSync(new URL('template-designer/preview-assets/cover-backgrounds/'+asset.fileName,studio)).length);
    const draft=gallery.create([],rows=>rows??[]).find(item=>item.set_id==='theme-preset-2027-family-home');
    const cover=draft.cover.cover_design;
    const source=engine.selectCoverCandidate(draft,{...cover,coverStyleTokens:{...cover.coverStyleTokens,backgroundAssetId:id}});
    const pages=engine.withDesignSpec(source).design_spec.pages;
    assert.equal(pages[0].coverBackgroundAssetId,id);
    assert.ok(pages.slice(1).every(page=>!page.style.interior?.backgroundAsset));
});

test('bamboo seasons is a 28-page preset with registered bamboo backgrounds', () => {
    const {CoverBackgroundCatalog:catalog,DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const id='bg_ink_wash_bamboo';
    const draft=gallery.bambooSeasons([],rows=>rows??[]);
    const pages=engine.withDesignSpec(JSON.parse(JSON.stringify(draft))).design_spec.pages;
    assert.equal(draft.preset_registered,true);
    assert.equal(pages.length,28);
    assert.equal(pages[0].coverBackgroundAssetId,id);
    const {pageBackgrounds}=catalog.get(id);
    for(const page of pages.slice(1)){
        const asset=pageBackgrounds[page.pageRole];
        assert.ok(asset,page.pageRole);
        assert.equal(page.style.interior.backgroundAsset.id,asset.id);
        assert.ok(readFileSync(new URL('template-designer/preview-assets/cover-backgrounds/'+asset.fileName,studio)).length);
    }
    assert.equal(draft.draft_layout.month_back,'2');
    assert.equal(draft.draft_layout.image_count,3);
    assert.equal(new Set(pages.filter(page=>page.pageRole==='month-front').map(page=>page.style.interior.accent)).size,4);
});

test('gallery cover flips use the interior background of the same page as the content', () => {
    const window=engines(null);
    const draft=window.DesignerThemePresets2027.bambooSeasons([],rows=>rows??[]);
    const start=html.indexOf('        function renderDraftFace(');
    const end=html.indexOf('        function renderDraftFaceContent(',start);
    const render=vm.runInNewContext(html.slice(start,end)+'\nrenderDraftFace',{
        window,escapeHtml:String,renderDraftFaceContent:(_item,_dataset,page)=>page.role
    });
    for (const [month,back,page,role,asset] of [
        [0,true,2,'inside-front','annual'],
        [13,false,27,'inside-back','quiet'],
        [13,true,28,'back-cover','ending']
    ]) {
        const markup=render({month},back,draft);
        assert.ok(markup.includes(`data-import-object="p${page}.background"`));
        assert.ok(markup.includes(`bamboo-ink-${asset}.webp`));
        assert.ok(markup.includes(`>${role}</div>`));
    }
});

test('a block cover transfers its paper and both editable decorations', () => {
    const {DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const draft=gallery.create([],rows=>rows??[])[0];
    const style=draft.cover.cover_design.coverStyleTokens;
    Object.assign(style,{backgroundType:'blocks',backgroundAssetId:undefined,paper:'#FBF1DF',accent:'#8FAAAF',backgroundDesign:{boundary:53}});
    const cover=engine.withDesignSpec(draft).design_spec.pages[0];
    assert.equal(cover.style.background.css,'#FBF1DF');
    assert.ok(cover.editorObjects.find(object=>object.slotId==='p1.background.block-left'));
    assert.ok(cover.editorObjects.find(object=>object.slotId==='p1.background.block-bottom'));
});

test('theme import audit maps all 28 faces and reports only objects generated by TE', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    const {DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const design=engine.withDesignSpec(gallery.create([],rows=>rows??[])[0]);
    design.start_month=3;
    const spec=design.design_spec;
    const front=spec.pages.find(page=>page.pageRole==='month-front'&&page.month===3);
    const stripPage=spec.pages.find(page=>page.pageRole==='month-back');
    front.editorObjects.push({slotId:'test.unmapped',type:'unsupported'});
    const {createThemeDeskDraft,describeThemeImportMatches}=globalThis.ACDLProjectDocument;
    const draft=createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
        sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
        buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
    },{},{allowMissingOriginals:true});
    const audit=describeThemeImportMatches(draft,spec);
    assert.equal(audit.length,28);
    assert.equal(new Set(audit.map(face=>face.targetPageId)).size,28);
    const page=audit.find(face=>face.pageIndex===front.pageIndex);
    assert.ok(page.output.some(object=>object.sourceId===front.editorObjects.find(object=>object.type==='calendar-grid').slotId));
    assert.ok(!page.output.some(object=>object.sourceId==='test.unmapped'));
    for(const face of audit){
        const generated=draft.book.elementsByPage[face.targetPageId];
        assert.ok(face.output.filter(object=>object.type!=='calendar-grid').every(object=>generated.some(element=>element.id===object.id)));
    }
    assert.ok(audit.find(face=>face.pageIndex===stripPage.pageIndex));
});

test('import audit checks native memo, mini calendar direction and editable strip settings', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    const {DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const design=engine.withDesignSpec(gallery.create([],rows=>rows??[])[0]);
    const doc=globalThis.ACDLProjectDocument;
    const draft=doc.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
        sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
        buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
    },{},{allowMissingOriginals:true});
    const spec=design.design_spec;
    const {source,target}=doc.mapDeskThemePages(draft,spec).find(({source})=>source.pageRole==='month-back');
    source.editorObjects.push(
        {slotId:'audit.strip',type:'month-date-strip',sourceDisplay:{dateRows:2}},
        {slotId:'audit.memo',type:'memo',lines:4},
        {slotId:'audit.previous',type:'mini-calendar',monthOffset:-1}
    );
    draft.book.elementsByPage[target.id].push(
        {id:'strip',type:'month-date-strip',monthSource:'page',themeOrigin:{slotId:'audit.strip'}},
        {id:'memo',type:'memo',lineCount:4,themeOrigin:{slotId:'audit.memo'}},
        {id:'next',type:'mini-calendar-next',themeOrigin:{slotId:'audit.previous'}}
    );
    const page=doc.describeThemeImportMatches(draft,spec).find(face=>face.pageIndex===source.pageIndex);
    assert.equal(page.rules['audit.memo'].status,'matched');
    assert.equal(page.rules['audit.strip'].status,'review');
    assert.match(page.rules['audit.strip'].notes[0],/줄 수/);
    assert.equal(page.rules['audit.previous'].expectedType,'mini-calendar-prev');
    assert.equal(page.rules['audit.previous'].status,'missing');
});

test('catalog color blocks and native cover shapes survive the TE draft save format', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/persistence-project.js');
    const {DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const designs=gallery.create([],rows=>rows??[]).filter(draft=>draft.cover?.cover_design?.coverStyleTokens);
    assert.ok(designs.length>=2);
    for(const [index,draft] of designs.slice(0,2).entries()){
        const source=structuredClone(draft);
        const tokens=source.cover.cover_design.coverStyleTokens;
        tokens.backgroundAssetId=index===0?'bg_split_04':undefined;
        tokens.backgroundType=index===0?'blocks':'arc';
        tokens.backgroundDesign={boundary:48,intensity:22};
        if(source.cover.cover_design.archetype==='full_bleed_overlay')source.cover.cover_design.type='illustration';
        const design=engine.withDesignSpec(source,{keepImagePlan:true});
        const spec=design.design_spec;
        const cover=spec.pages[0];
        cover.editorObjects.push({
            slotId:'p1.independent',role:'background-decoration',type:'shape',shapeType:'triangle',
            bounds:{x:2,y:3,width:6,height:7},rotation:25,opacity:.5,style:{fill:'#246648'}
        },{
            slotId:'p1.unsupported',role:'background-decoration',type:'shape',shapeType:'custom-path',
            bounds:{x:2,y:3,width:6,height:7}
        });
        const doc=globalThis.ACDLProjectDocument;
        const project=doc.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{
            sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},
            buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths
        },{},{allowMissingOriginals:true});
        const persistence=globalThis.ACDLPersistenceProject;
        const restored=persistence.deserialize(persistence.serialize(project));
        const shapes=restored.book.elementsByPage[restored.book.pageInstances[0].id].filter(object=>object.type==='shape');
        const backgrounds=shapes.filter(object=>object.themeOrigin.slotId.startsWith('p1.background.'));
        assert.deepEqual(backgrounds.map(object=>object.shapeType),index===0?['rect','rect','rect','rect']:['ellipse']);
        if(index===0){
            assert.deepEqual(backgrounds.map(({x,y,width,height})=>[x,y,width,height]),[[0,0,56,48],[56,0,44,48],[0,48,56,52],[56,48,44,52]]);
            assert.deepEqual(backgrounds.map(object=>object.style.fill),['#F9F6F0','#E3ECE6','#F4E3D7','#E4E8F0']);
            assert.ok(!cover.editorObjects.some(object=>object.slotId==='p1.background'));
        }
        const triangle=shapes.find(object=>object.themeOrigin.slotId==='p1.independent');
        assert.deepEqual([triangle.shapeType,triangle.rotation,triangle.opacity],['triangle',25,.5]);
        const audit=doc.describeThemeImportMatches(restored,spec)[0];
        assert.equal(audit.rules['p1.independent'].status,'matched');
        assert.equal(audit.rules['p1.unsupported'].status,'missing');
        assert.match(audit.rules['p1.unsupported'].notes[0],/대응 도형 없음/);
    }
});


test('all 18 scheduler styles preserve source coverage across annual faces and twelve monthly backs', async () => {
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/scheduler-template-layouts.js');
    const {SchedulerLayouts:catalog,DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine}=engines(null);
    const previous=globalThis.SchedulerLayouts;
    globalThis.SchedulerLayouts=catalog;
    try {
        const base=gallery.create([],rows=>rows??[])[0], doc=globalThis.ACDLProjectDocument;
        const options={sizePresetId:'desk-standard'};
        const deps={sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths};
        let count=0;
        for(const role of ['inside-front','inside-back','month-back']){
            for(const layout of catalog.choices(role)){
                const design=engine.withDesignSpec({...base,year:2027,start_month:3,
                    draft_layout:{...base.draft_layout,pages:base.draft_layout.pages.map(p=>p.role===role?{...p,layout:'scheduler'}:p)},
                    scheduler_layouts:{[catalog.fields[role]]:layout.id}});
                const draft=doc.createThemeDeskDraft(design,options,deps,{}, {allowMissingOriginals:true});
                const audit=doc.describeThemeImportMatches(draft,design.design_spec);
                if(role==='inside-front'&&layout.id==='sched_annual_01'){
                    const unavailable=JSON.parse(JSON.stringify(design));
                    const source=unavailable.design_spec.pages.find(p=>p.pageRole===role);
                    source.composition.schedulerLayout='unavailable-scheduler';
                    const fallback=doc.createThemeDeskDraft(unavailable,options,deps,{}, {allowMissingOriginals:true});
                    assert.equal(doc.describeThemeImportMatches(fallback,unavailable.design_spec).find(a=>a.pageIndex===source.pageIndex).schedulerMatch.status,'missing');
                }
                for(const source of design.design_spec.pages.filter(p=>p.pageRole===role)){
                    const result=audit.find(a=>a.pageIndex===source.pageIndex);
                    assert.ok(result.output.length,layout.id);
                    assert.equal(result.schedulerMatch.status,'review');
                    const ids=new Set(result.output.map(o=>o.sourceId));
                    for(const object of source.editorObjects){
                        assert.ok(ids.has(object.slotId),layout.id+' missing '+object.slotId);
                        assert.notEqual(result.rules[object.slotId]?.status,'missing');
                    }
                    count++;
                }
            }
        }
        assert.equal(count,136);
    }finally{
        if(previous===undefined)delete globalThis.SchedulerLayouts;
        else globalThis.SchedulerLayouts=previous;
    }
});


test('TC pet and other preset photos retain UE replacement permissions through actual draft handoff', async()=>{
    await import('../apps/designer-studio/project-document.js');
    await import('../apps/designer-studio/calendar-domain-bridge.js');
    await import('../apps/designer-studio/scheduler-template-layouts.js');
    await import('../apps/designer-studio/persistence-project.js');
    await import('../apps/designer-studio/shared-screen-composition.js');
    await import('../apps/designer-studio/editor-session.js');
    const {DesignerThemePresets2027:gallery,ACDLDesignerOrchestrator:engine,SchedulerLayouts}=engines(null);
    const prior=globalThis.SchedulerLayouts;globalThis.SchedulerLayouts=SchedulerLayouts;
    try {
      const doc=globalThis.ACDLProjectDocument,policy=globalThis.ACDLUserEditingPolicy,session=globalThis.ACDLEditorSession;
      let photoCount=0,petPhotos=0,artCount=0;
      for(const raw of gallery.create([],rows=>rows??[])){
        const design=engine.withDesignSpec(raw);
        const assets=Object.fromEntries(design.design_spec.pages.flatMap(page=>page.editorObjects.filter(e=>e.mediaPurpose==='user-replaceable-photo').map(e=>[e.slotId,{src:'https://example.test/sample.webp',status:'original'}])));
        const draft=doc.createThemeDeskDraft(design,{sizePresetId:'desk-standard'},{sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths},assets,{allowMissingOriginals:true});
        policy.normalizeProject(draft);
        for(const {source,target} of doc.mapDeskThemePages(draft,design.design_spec)){
          const elements=draft.book.elementsByPage[target.id];
          for(const sourcePhoto of source.editorObjects.filter(e=>e.mediaPurpose==='user-replaceable-photo')){
            const item=elements.find(e=>e.themeOrigin?.slotId===sourcePhoto.slotId&&e.type==='image-frame');
            assert.ok(item,raw.set_id+' '+sourcePhoto.slotId);
            assert.equal(item.mediaPurpose,'user-replaceable-photo');
            const ueTarget=session.targets(draft,target.id,'school-basic-v2').find(t=>t.elementId===item.id);
            assert.equal(ueTarget?.rights.replaceImage,true,raw.set_id+' '+sourcePhoto.slotId);
            photoCount++;
            if(raw.set_id==='theme-preset-2027-pet-care'){
              petPhotos++;
              if(petPhotos===1){
                const state={version:1,pageId:target.id,edits:[{pageId:target.id,scope:'page',elementId:item.id,photoId:'user-cat'}]};
                const edited=session.apply(draft,state,[{id:'user-cat',url:'https://example.test/cat.webp'}],{capabilities:'school-basic-v2'});
                const output=edited.book.elementsByPage[target.id].find(e=>e.id===item.id);
                assert.equal(output.image.src,'https://example.test/cat.webp');
                for(const k of ['x','y','width','height','rotation'])assert.equal(output[k],item[k]);
              }
            }
          }
          for(const item of elements.filter(e=>e.themeOrigin?.mediaPurpose==='template-artwork'||e.role==='graphic-library-background'||e.role==='page-decoration')){
            artCount++;
            assert.notEqual(policy.effectivePermissions(draft,target,item).replaceImage,true);
          }
        }
      }
      assert.ok(photoCount>20);assert.ok(petPhotos>0);assert.ok(artCount>0);
      console.log('TC photo slots checked:',photoCount,'pet:',petPhotos,'protected artwork:',artCount);
    }finally{globalThis.SchedulerLayouts=prior;}
});
