(function (root) {
    const types = {
        text: 'text', memo:'memo', 'image-frame': 'image-frame', image: 'image',
        'calendar-grid': 'calendar', 'mini-calendar': 'calendar',
        'year-calendar': 'year-calendar', 'monthly-schedule': 'monthly-schedule', 'month-date-strip': 'month-date-strip'
    };

    function build(page, year, resolveOriginal, resolvePreview = () => null, {startMonth = 1, holidayDates = []} = {}) {
        const issues = (page.unmappedPreviewObjects ?? []).map(slotId => ({
            slotId, source:'source', message:'시안에 표시되지만 전달 개체 없음'
        }));
        const objects = [];
        const slots = new Set();
        for (const object of page.editorObjects ?? []) {
            const {slotId, bounds, role} = object;
            const report = (source, message) => issues.push({slotId, source, message});
            if (!slotId || slots.has(slotId)) {
                report('source', '개체 ID 누락 또는 중복');
                continue;
            }
            slots.add(slotId);
            const validBounds = bounds && [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)
                && bounds.width > 0 && bounds.height > 0;
            if (!validBounds) report('source', '페이지 기준 좌표 누락 또는 오류');
            else if (bounds.x < -0.01 || bounds.y < -0.01 || bounds.x + bounds.width > 100.01
                || bounds.y + bounds.height > 100.01) report('source', '페이지 영역 밖 좌표');
            const type = (['background-decoration','cover-rule'].includes(role)||role?.startsWith('scheduler-'))&&object.type==='shape'?'shape':Object.hasOwn(types, object.type) ? types[object.type] : null;
            if (!object.type && object.sourceType) report('editor', 'TE 매칭 없음 · 대응 개체 유형 미등록');
            else if (!object.type) report('source', '개체 유형 정보 누락');
            else if (!type) report('editor', 'TE 매칭 없음 · 지원하지 않는 개체 유형');
            if (object.previewAsset && !object.yearArtwork) report('editor', '연도 이미지 개체 변환 미지원');
            let payload = object.valueSource === 'template-year' ? String(year) : object.text ?? '';
            let image = null;
            if (type === 'image' || type === 'image-frame') {
                const refs = object.assetRefs ?? [];
                const ref = refs[0];
                const original = ref?.originalAssetId ? resolveOriginal(ref) : null;
                const preview = ref ? resolvePreview(ref) : null;
                payload = original || preview?.src || '';
                image = {assetId:ref?.assetId, rendition:original ? 'original' : preview?.src ? 'preview' : null,
                    fit:object.fit ?? preview?.fit, original:original ? 'resolved' : ref?.originalAssetId ? 'unresolved' : 'missing'};
                if (refs.length > 1) report('editor', '첫 번째 이미지만 표시 · 나머지 이미지의 개별 배치 필요');
                if (!payload && object.assetMode !== 'empty-frame') {
                    report(ref ? 'editor' : 'source', ref ? '전달된 이미지 참조를 열 수 없음' : '이미지 연결 정보 누락');
                }
                if (ref && image.original !== 'resolved') {
                    report(ref.originalAssetId ? 'editor' : 'source',
                        ref.originalAssetId ? '제작 원본 참조를 열 수 없음' : '제작 원본 참조 누락');
                }
            }
            if (['calendar', 'month-date-strip', 'year-calendar', 'monthly-schedule'].includes(type)) {
                const month = object.month ?? page.month;
                if (!Number.isInteger(year) || (type !== 'year-calendar' && !(month >= 1 && month <= 12))) {
                    report('source', '달력 연도 또는 월 정보 누락');
                    continue;
                }
                const pageYear=year+Number(month<startMonth);
                const date=type==='year-calendar'?null:new Date(Date.UTC(pageYear,month-1+(object.monthOffset??0),1));
                payload = {year:date?.getUTCFullYear()??year,month:date?.getUTCMonth()+1||month,
                    startMonth, gridRows: 6, dateRows: object.sourceDisplay?.dateRows};
                if(Number.isInteger(object.entry))payload.entry=object.entry;
                if(type==='calendar')Object.assign(payload,{importGrid:true, mini:object.type==='mini-calendar',weekdayFill:page.style?.interior?.weekdayFill,
                    ...(object.gridStyle==='number-led'?{numberLed:true}:{})});
            }
            if(type==='memo'&&(object.lines||object.memoLayout))payload={
                lines:object.lines,title:object.title,background:object.style?.backgroundColor,
                memoLayout:object.memoLayout,habitRows:object.habitRows,calendarMonth:page.month,
                calendarYear:year+Number(page.month<startMonth),holidayDates
            };
            if (type === 'text' && !payload && object.valueSource !== 'editable-input') report('source', '텍스트 내용 누락');
            if (validBounds && type) objects.push({id: slotId, type, editorType:object.type, role, frame: bounds, payload, zIndex: object.zIndex ?? 0,
                style:object.style, shapeType:object.shapeType, rotation:object.rotation, opacity:object.opacity, themeMemo:object.themeMemo, yearArtwork:object.yearArtwork, textStyle: object.textStyle, exampleText:object.exampleText, yearStyle:object.yearStyle, valueSource: object.valueSource, image});
        }
        if (!page.editorObjects?.length) issues.push({source:'source', message:'개체 정보 없음'});
        return {objects, issues};
    }

    root.ACDLThemeImportPreview = Object.freeze({build});
})(globalThis);
