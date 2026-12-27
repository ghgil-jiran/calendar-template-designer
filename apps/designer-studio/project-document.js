(function (root) {
  const palette = ['#2fb79d', '#f47c20', '#ec407a', '#3275c8', '#2cb7d5', '#6758ba', '#f47c20', '#8b4a24', '#2cb7d5', '#7554b8', '#ec407a', '#7b8798'];
  const pastel = ['#dff4ee', '#fff0df', '#fde6ee', '#e7edf9', '#e4f7fc', '#eee9f8', '#fff0df', '#f4e9e1', '#e4f7fc', '#eee9f8', '#fde6ee', '#edf0f5'];
  const protectedPlannerPermissions = { move: false, resize: false, rotate: false, color: false, delete: false, duplicate: false, layer: false, content: false };
  const deskPlannerStandard = { catalogId: 'tpl-2028-desk-planner-standard-01', templateKey: 'desk-sample-6', documentVersion: 13 };
  const deskImageCalendarReview = { catalogId: 'tpl-2028-desk-image-calendar-review-02', templateKey: 'desk-sample-3', documentVersion: 4 };
  const sampleThreePhotoAssets = [
    'assets/sample-three/school-building.webp', 'assets/sample-three/students.webp', 'assets/sample-three/spring-field.webp',
    'assets/sample-three/travel.webp', 'assets/sample-three/bicycle.webp', 'assets/sample-three/summer.webp',
    'assets/sample-three/stationery.webp', 'assets/sample-three/reading.webp', 'assets/sample-three/message.webp',
    'assets/sample-three/classroom.webp', 'assets/sample-three/autumn-flowers.webp', 'assets/sample-three/winter-trees.webp',
    'assets/sample-three/winter-campus.webp', 'assets/sample-three/teamwork.webp', 'assets/sample-three/graduation.webp'
  ];
  const deskSixReviewAssets = [
    { id: 'asset.sample.desk-6.building', name: '지란중학교 전경', role: 'school-building', binding: 'school.profile.building', kind: '학교 전경', image: 'assets/sample-school/jiran-building.webp' },
    { id: 'asset.sample.desk-6.logo', name: '지란중학교 교표', role: 'school-logo', binding: 'school.profile.logo', kind: '교표', image: 'assets/sample-school/jiran-logo.webp' },
    { id: 'asset.sample.desk-6.song', name: '지란중학교 교가', role: 'school-song', binding: 'school.profile.song', kind: '교가', image: 'assets/sample-school/jiran-song.webp' },
    { id: 'asset.sample.desk-6.tree', name: '목련나무', role: 'school-tree', binding: 'school.profile.tree', kind: '교목', image: 'assets/sample-school/jiran-tree.webp' },
    { id: 'asset.sample.desk-6.flower', name: '개나리', role: 'school-flower', binding: 'school.profile.flower', kind: '교화', image: 'assets/sample-school/jiran-flower.webp' }
  ];
  const deskSixReviewProfile = {
    building: { name: '지란중학교', description: '학교 전경', image: 'assets/sample-school/jiran-building.webp', assetId: 'asset.sample.desk-6.building' },
    logo: { name: '지란중학교 교표', description: '', image: 'assets/sample-school/jiran-logo.webp', assetId: 'asset.sample.desk-6.logo' },
    motto: { name: '교훈', description: '바르게 배우고 함께 성장하자', image: '' },
    song: { name: '교가', description: '지란중학교 교가', image: 'assets/sample-school/jiran-song.webp', assetId: 'asset.sample.desk-6.song' },
    tree: { name: '목련나무', description: '희망과 성장을 상징하는 교목', image: 'assets/sample-school/jiran-tree.webp', assetId: 'asset.sample.desk-6.tree' },
    flower: { name: '개나리', description: '밝은 배움과 새로운 시작을 상징하는 교화', image: 'assets/sample-school/jiran-flower.webp', assetId: 'asset.sample.desk-6.flower' }
  };
  const defaultSchoolData = Object.freeze({
    name: '지란중학교',
    englishName: 'JIRAN MIDDLE SCHOOL',
    slogan: '배움으로 성장하고 함께 미래를 여는 학교',
    address: '경기도 성남시 수정구 금토로80번길 37 알파니티타워 WEST 10층',
    phone: '031-608-9724',
    fax: '031-608-9724',
    website: 'www.jirantech.com'
  });

  function applyNewTemplateSampleDefaults(project) {
    project.template.resources.sampleAssets = deskSixReviewAssets.map(asset => ({ ...asset }));
    project.book.school = {
      ...defaultSchoolData,
      contacts: [
        { label: '교무실', phone: '031-608-9724', fax: '031-608-9724' },
        { label: '행정실', phone: '031-608-9724', fax: '031-608-9724' }
      ],
      profile: Object.fromEntries(Object.entries(deskSixReviewProfile).map(([key, value]) => [key, { ...value }]))
    };
    return project;
  }
  const deskSixBackgroundPresets = {
    cover: { id: 'background.desk-6.cover', name: '6번 표지 청록 블록', roles: ['cover-front'], parts: [[4,9,89,27,'#3bbcd124'],[-3,31,15,22,'#3bbcd117'],[86,22,14,23,'#3bbcd114'],[8,48,82,18,'#3bbcd118'],[84,55,18,18,'#3bbcd114'],[-2,86,15,18,'#316cbe12'],[92,76,11,21,'#3bbcd117']] },
    yearly: { id: 'background.desk-6.yearly', name: '6번 연력 흰 패널', roles: ['cover-back'], parts: [[82,5,20,22,'#3bbcd11a'],[-2,22,14,25,'#3bbcd114'],[84,49,18,22,'#3bbcd117'],[-2,70,16,28,'#3bbcd114'],[6,10,88,83,'#fffffff8']] },
    symbols: { id: 'background.desk-6.symbols', name: '6번 학교 상징 패널', roles: ['front-insert-front'], parts: [[0,5,100,95,'#e7f8f7'],[5,12,90,80,'#fffffff8'],[-4,7,28,29,'#3bbcd114'],[78,69,25,28,'#3bbcd112'],[-9,9,76,18,'#ffffff38'],[41,-2,72,18,'#ffffff38']] },
    backCover: { id: 'background.desk-6.back-cover', name: '6번 뒷표지 청록 블록', roles: ['back-cover-back'], parts: [[15,28,74,31,'#3bbcd124'],[84,47,19,24,'#3bbcd117'],[-2,34,19,28,'#3bbcd117'],[17,40,72,18,'#3bbcd114'],[82,87,20,18,'#316cbe17'],[-2,86,15,18,'#3bbcd112']] }
  };

  function createBackgroundPresetElements(key) {
    const preset = deskSixBackgroundPresets[key];
    return preset.parts.map(([x, y, width, height, fill], index) => ({ id: `${preset.id}.part.${index + 1}`, type: 'shape', role: 'background-decoration', backgroundPresetId: preset.id, backgroundPartId: index + 1, shapeType: 'rect', x, y, width, height, zIndex: 0, opacity: 1, style: { fill, stroke: 'transparent', strokeWidth: 0 }, permissions: { move: true, resize: true, rotate: false, color: true, delete: true, duplicate: true, layer: true, content: false } }));
  }

  function ensureDeskSixBackgroundPresetRegistry(project) {
    project.template.resources ||= {};
    project.template.resources.backgroundPresetLibraryVersion = 1;
    project.template.resources.backgroundPresets = Object.values(deskSixBackgroundPresets).map(({ parts, ...preset }) => ({ ...preset, kind: 'shape-composition', editable: true, supportsBleed: true }));
  }

  function ensureDeskSixReviewSampleData(project) {
    project.template.resources ||= {};
    project.template.resources.sampleAssets ||= [];
    const existingRoles = new Set(project.template.resources.sampleAssets.map(asset => asset.role));
    deskSixReviewAssets.forEach(asset => {
      if (!existingRoles.has(asset.role)) project.template.resources.sampleAssets.push({ ...asset });
    });
    project.template.review ||= {};
    Object.assign(project.template.review, {
      status: 'review',
      reviewId: 'tpl-2028-desk-planner-standard-01-review-01',
      sourceCatalogId: deskPlannerStandard.catalogId,
      referenceSample: 'desk-6',
      publicPackage: false
    });
    project.book.school ||= {};
    const school = project.book.school;
    if (!school.name || school.name === '샘플 학교' || school.name === '학교명 미입력') school.name = '지란중학교';
    if (!school.englishName || school.englishName === 'SAMPLE SCHOOL') school.englishName = 'JIRAN MIDDLE SCHOOL';
    if (!school.slogan) school.slogan = defaultSchoolData.slogan;
    if (!school.address) school.address = '경기도 성남시 수정구 금토로80번길 37 인피니티타워 WEST 10층';
    if (!school.phone) school.phone = '031-608-9735';
    if (!school.fax) school.fax = '031-608-9735';
    if (!school.website) school.website = 'schoolp.co.kr';
    if (!Array.isArray(school.contacts) || !school.contacts.length) school.contacts = [
      { label: '교무실', phone: '031-608-9735', fax: '' },
      { label: '행정실', phone: '031-608-9735', fax: '' },
      { label: '팩스', phone: '', fax: '031-608-9735' }
    ];
    school.contacts.forEach(contact => {
      if (!contact?.value || contact.phone || contact.fax) return;
      if (String(contact.label || '').includes('팩스')) contact.fax = contact.value;
      else contact.phone = contact.value;
      delete contact.value;
    });
    school.profile ||= {};
    Object.entries(deskSixReviewProfile).forEach(([key, sample]) => {
      const current = school.profile[key] ||= {};
      if (!current.name) current.name = sample.name;
      if (!current.description) current.description = sample.description;
      if (!current.image) current.image = sample.image;
      if (!current.assetId && current.image === sample.image) current.assetId = sample.assetId;
    });
    const samplesByRole = Object.fromEntries(Object.entries(deskSixReviewProfile).map(([key, value]) => [`school-${key}`, { ...value, ...school.profile[key] }]));
    Object.values(project.book.elementsByPage || {}).forEach(elements => (elements || []).forEach(item => {
      const sample = samplesByRole[item.role];
      if (!sample || item.type !== 'semantic-object') return;
      item.sampleContent ||= {};
      if (!item.sampleContent.name || ['학교 전경', '교훈', '교가', '교목', '교화'].includes(item.sampleContent.name)) item.sampleContent.name = sample.name;
      if (!item.sampleContent.description || ['바르게 배우고 함께 성장합니다.', '우리 학교 교가', '곧은 마음과 푸른 꿈', '아름다운 배움과 우정'].includes(item.sampleContent.description)) item.sampleContent.description = sample.description;
      if (!item.sampleContent.image) item.sampleContent.image = sample.image;
      if (!item.sampleAssetId && sample.assetId) item.sampleAssetId = sample.assetId;
    }));
  }

  function createPlannerMasterElements() {
    return [
      { id: 'master.planner.goal', type: 'memo', role: 'monthly-goal', memoLayout: 'goal', x: 4, y: 9.6, width: 35, height: 40.8, zIndex: 2, title: 'MONTHLY GOAL', required: true, permissions: { ...protectedPlannerPermissions }, style: {} },
      { id: 'master.planner.todo', type: 'memo', role: 'monthly-todo', memoLayout: 'checklist', x: 4, y: 52.1, width: 35, height: 42.5, zIndex: 2, title: 'TO DO LIST', itemCount: 9, required: true, permissions: { ...protectedPlannerPermissions }, style: {} },
      { id: 'master.planner.weekly', type: 'memo', role: 'weekly-planner', memoLayout: 'weekly', x: 41, y: 9.6, width: 55, height: 85, zIndex: 2, title: 'WEEKLY PLANNER', weekCount: 5, showMemo: true, required: true, permissions: { ...protectedPlannerPermissions }, style: {} }
    ];
  }

  function sampleThreeDecorations(prefix = 'sample-3') {
    return [
      { id: `${prefix}.stripe.1`, type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 4, y: 0, width: 1, height: 10, rotation: -45, zIndex: 0, style: { fill: '#c8d3e4', stroke: 'transparent', strokeWidth: 0 } },
      { id: `${prefix}.stripe.2`, type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 7, y: 0, width: 1, height: 10, rotation: -45, zIndex: 0, style: { fill: '#c8d3e4', stroke: 'transparent', strokeWidth: 0 } },
      { id: `${prefix}.corner.gray`, type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 70, y: -8, width: 16, height: 16, rotation: 45, zIndex: 0, opacity: .65, style: { fill: '#d6deeb', stroke: 'transparent', strokeWidth: 0 } },
      { id: `${prefix}.corner.accent`, type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 91, y: -8, width: 17, height: 17, rotation: 45, zIndex: 0, opacity: .82, style: { fill: '#f36d83', stroke: 'transparent', strokeWidth: 0 } },
      { id: `${prefix}.chevron`, type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 91, y: 7, width: 15, height: 15, rotation: 45, zIndex: 0, style: { fill: '#293878', stroke: 'transparent', strokeWidth: 0 } }
    ];
  }

  function createSampleThreePhotoMaster() {
    return [
      ...sampleThreeDecorations('master.sample-3.photo'),
      { id: 'master.sample-3.photo.large', type: 'image-frame', role: 'monthly-image', x: 6.5, y: 15, width: 26.5, height: 75, zIndex: 1, image: { binding: 'calendar.monthlyImages.current', src: sampleThreePhotoAssets[0], fit: 'cover', focalPoint: { x: .18, y: .5 } }, fit: 'cover', style: { borderRadius: 0 } },
      { id: 'master.sample-3.photo.top', type: 'image-frame', role: 'monthly-image-secondary', x: 33.7, y: 15, width: 26.3, height: 37, zIndex: 1, image: { binding: 'calendar.monthlyImages.current', src: sampleThreePhotoAssets[1], fit: 'cover', focalPoint: { x: .55, y: .22 } }, fit: 'cover', style: { borderRadius: 0 } },
      { id: 'master.sample-3.photo.bottom', type: 'image-frame', role: 'monthly-image-tertiary', x: 33.7, y: 53, width: 26.3, height: 37, zIndex: 1, image: { binding: 'calendar.monthlyImages.current', src: sampleThreePhotoAssets[2], fit: 'cover', focalPoint: { x: .62, y: .78 } }, fit: 'cover', style: { borderRadius: 0 } },
      { id: 'master.sample-3.calendar.current', type: 'mini-calendar', role: 'mini-calendar-current', x: 63, y: 20, width: 30, height: 34, zIndex: 2, monthSource: 'page', showWeekdayHeader: true, monthLabelStyle: 'number-en', style: { background: false, primary: '#293878', sunday: '#ef3340', saturday: '#4777bd', titleSize: 14, titleAlign: 'left', weekdayColor: '#7a8291', dateColor: '#293878', gridLine: false } },
      { id: 'master.sample-3.divider.top', type: 'shape', role: 'calendar-divider', shapeType: 'rect', x: 63, y: 65.5, width: 30, height: .4, zIndex: 1, style: { fill: '#e4e9f2', stroke: 'transparent', strokeWidth: 0 } },
      { id: 'master.sample-3.calendar.prev', type: 'mini-calendar-prev', role: 'mini-calendar-prev', x: 63, y: 69, width: 14.2, height: 19, zIndex: 2, showWeekdayHeader: true, monthLabelStyle: 'number-en', style: { background: false, primary: '#293878', sunday: '#ef3340', saturday: '#4777bd', titleSize: 9, titleAlign: 'left', weekdayColor: '#7a8291', dateColor: '#293878', gridLine: false } },
      { id: 'master.sample-3.calendar.next', type: 'mini-calendar-next', role: 'mini-calendar-next', x: 78.8, y: 69, width: 14.2, height: 19, zIndex: 2, showWeekdayHeader: true, monthLabelStyle: 'number-en', style: { background: false, primary: '#293878', sunday: '#ef3340', saturday: '#4777bd', titleSize: 9, titleAlign: 'left', weekdayColor: '#7a8291', dateColor: '#293878', gridLine: false } },
      { id: 'master.sample-3.divider.bottom', type: 'shape', role: 'calendar-divider', shapeType: 'rect', x: 63, y: 89.5, width: 30, height: .4, zIndex: 1, style: { fill: '#e4e9f2', stroke: 'transparent', strokeWidth: 0 } }
    ];
  }

  function createSampleThreeCalendarMasterElements() {
    return [
      { id: 'master.sample-3.calendar.motto', type: 'text', role: 'school-motto-text', binding: 'school.profile.motto.description', x: 4, y: 3.4, width: 27, height: 3.2, zIndex: 8, content: '슬기롭게, 화목하게, 튼튼하게', style: { fontSize: 7.5, fontWeight: 800, textAlign: 'left', background: false, color: '#ef536a' } },
      { id: 'master.sample-3.calendar.slogan', type: 'text', role: 'school-slogan', binding: 'school.slogan', x: 4, y: 6.6, width: 29, height: 4.2, zIndex: 8, content: '사랑을 실천하는 교육', style: { fontSize: 10.5, fontWeight: 800, textAlign: 'left', background: false, color: '#293878' } },
      { id: 'master.sample-3.calendar.logo', type: 'semantic-object', role: 'school-logo', x: 84, y: 3.6, width: 12, height: 7, zIndex: 8, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { image: 'assets/sample-school/jiran-logo-composite.svg' }, style: {} }
    ];
  }

  function applySampleThreeDetailParity(project) {
    project.template.masterElements ||= {};
    project.template.masterElements['master.monthly.front'] = createSampleThreeCalendarMasterElements();
    const calendar = project.template.masters.calendar;
    calendar.calendarRegion = { x: 3.8, y: 2.8, width: 92.4, height: 92 };
    calendar.monthTitleSize = 27;
    calendar.calendarLayout = { rowsMode: 'adaptive', columns: 7, weekStartsOn: 'sunday', regions: { titlePercent: 21, weekdayPercent: 4, dateGridPercent: 75 } };
    const yearlyPage = project.book.pageInstances.find(page => page.role === 'cover-back');
    const yearly = yearlyPage && (project.book.elementsByPage[yearlyPage.id] || []).find(item => item.type === 'year-calendar');
    if (yearly) Object.assign(yearly, { startMonth: 1, monthCount: 12, columns: 4, rowsMode: 'adaptive', showWeekdayHeader: true, monthLabelStyle: 'number-en' });
    const backPage = project.book.pageInstances.find(page => page.role === 'back-cover-back');
    if (backPage) {
      const elements = project.book.elementsByPage[backPage.id] || [];
      if (!elements.some(item => item.id === 'page.sample-3.back.school')) elements.push({ id: 'page.sample-3.back.school', type: 'text', role: 'school-name', binding: 'school.name', x: 38, y: 84, width: 24, height: 4, zIndex: 3, content: '지란중학교', style: { fontSize: 10, fontWeight: 800, textAlign: 'center', background: false, color: '#293878' } });
      if (!elements.some(item => item.id === 'page.sample-3.back.website')) elements.push({ id: 'page.sample-3.back.website', type: 'text', role: 'school-contact', binding: 'school.website', x: 62, y: 91, width: 13, height: 3, zIndex: 3, content: 'schoolp.co.kr', style: { fontSize: 7, textAlign: 'left', background: false, color: '#303030' } });
    }
    (project.book.monthlyStyleOverrides || []).forEach(item => { item.tokens.plannerBackground = '#ffffff'; });
  }

  function createSampleThreeMonthlyPhotoOverrides(monthIndex) {
    const source = createSampleThreePhotoMaster().filter(item => item.type === 'image-frame');
    const assetAt = offset => sampleThreePhotoAssets[(monthIndex * 3 + offset) % sampleThreePhotoAssets.length];
    const heroLayout = [2, 3, 5, 6, 9, 10, 11].includes(monthIndex);
    return source.map((item, index) => {
      const override = structuredClone(item);
      override.id = `page.sample-3.photo.${monthIndex + 1}.${index + 1}`;
      override.shadowOfMasterElementId = item.id;
      override.originScope = 'master';
      override.image.src = assetAt(index);
      override.image.binding = 'calendar.monthlyImages.current';
      if (heroLayout) {
        if (index === 0) Object.assign(override, { x: 6.5, y: 15, width: 53.5, height: 75 });
        else Object.assign(override, { width: 0, height: 0, opacity: 0 });
      }
      return override;
    });
  }

  function applySampleThreeMonthlyPhotoPages(project) {
    const pages = project.book.pageInstances.filter(page => page.role === 'monthly-back');
    pages.forEach((page, index) => {
      const preserved = (project.book.elementsByPage[page.id] || []).filter(item => !item.shadowOfMasterElementId?.startsWith('master.sample-3.photo.'));
      project.book.elementsByPage[page.id] = [...preserved, ...createSampleThreeMonthlyPhotoOverrides(index)];
      page.photoLayout = [2, 3, 5, 6, 9, 10, 11].includes(index) ? 'hero' : 'triptych';
    });
  }

  function applySampleThreeFinalParity(project, year, startMonth) {
    const preservedCoverSecondary = (project.book.elementsByPage[project.book.pageInstances.find(page => page.role === 'cover-front')?.id] || [])
      .find(item => item.id === 'page.sample-3.cover.students')?.image?.src;
    applySampleThreeSpecialSurfaces(project, year, startMonth);
    if (preservedCoverSecondary && !sampleThreePhotoAssets.includes(preservedCoverSecondary)) {
      const cover = project.book.pageInstances.find(page => page.role === 'cover-front');
      const secondary = (project.book.elementsByPage[cover?.id] || []).find(item => item.id === 'page.sample-3.cover.students');
      if (secondary?.image) secondary.image.src = preservedCoverSecondary;
    }
    const existing = project.template.masterElements?.['master.monthly.back'] || [];
    const next = createSampleThreePhotoMaster();
    const existingImages = existing.filter(item => item.type === 'image-frame');
    project.template.masterElements['master.monthly.back'] = [
      ...next.filter(item => item.type !== 'image-frame'),
      ...(existingImages.length ? existingImages : next.filter(item => item.type === 'image-frame'))
    ];
    applySampleThreeDetailParity(project);
  }

  function applySampleThreeSpecialSurfaces(project, year, startMonth) {
    const byRole = role => project.book.pageInstances.find(page => page.role === role);
    const set = (role, semanticPageRole, elements) => { const page = byRole(role); if (!page) return; page.semanticPageRole = semanticPageRole; project.book.elementsByPage[page.id] = elements; };
    set('cover-front', 'cover-front', [
      ...sampleThreeDecorations('page.sample-3.cover'),
      { id: 'page.sample-3.cover.motto', type: 'text', role: 'school-motto-text', binding: 'school.profile.motto.description', x: 15, y: 13.5, width: 25, height: 4, zIndex: 3, content: '슬기롭게, 화목하게, 튼튼하게', style: { fontSize: 8.5, fontWeight: 800, textAlign: 'left', background: false, color: '#ef536a' } },
      { id: 'page.sample-3.cover.slogan', type: 'text', role: 'school-slogan', binding: 'school.slogan', x: 15, y: 17.5, width: 25, height: 5.5, zIndex: 3, content: '사랑을 실천하는 교육', style: { fontSize: 13, fontWeight: 800, textAlign: 'left', background: false, color: '#293878' } },
      { id: 'page.sample-3.cover.year', type: 'text', role: 'year', binding: 'calendar.year', format: 'year-plain', x: 15, y: 23, width: 25, height: 15, zIndex: 3, content: String(year), style: { fontSize: 54, fontWeight: 900, textAlign: 'left', background: false, color: '#293878' } },
      { id: 'page.sample-3.cover.label', type: 'text', role: 'calendar-label', x: 15, y: 38, width: 25, height: 5, zIndex: 3, content: 'C A L E N D A R', style: { fontSize: 12, fontWeight: 700, textAlign: 'center', background: false, color: '#8b8b8b' } },
      { id: 'page.sample-3.cover.building', type: 'semantic-object', role: 'school-building', x: 43, y: 18, width: 44, height: 56, zIndex: 1, binding: 'school.profile.building', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { image: sampleThreePhotoAssets[0] }, style: { borderRadius: 0 } },
      { id: 'page.sample-3.cover.students', type: 'image-frame', role: 'cover-image-secondary', frameType: 'hexagon', x: 68, y: 51, width: 23, height: 37, zIndex: 2, image: { src: sampleThreePhotoAssets[1], fit: 'cover', focalPoint: { x: .5, y: .5 } }, fit: 'cover', style: { background: '#eef2f7', stroke: '#ffffff', strokeWidth: 4 } },
      { id: 'page.sample-3.cover.logo', type: 'semantic-object', role: 'school-logo', x: 17, y: 90, width: 18, height: 6, zIndex: 3, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, sampleContent: { image: 'assets/sample-school/jiran-logo-composite.svg' }, style: {} }
    ]);
    set('cover-back', 'yearly-calendar', [
      ...sampleThreeDecorations('page.sample-3.yearly'),
      { id: 'page.sample-3.yearly.label', type: 'text', role: 'calendar-label', x: 29, y: 7, width: 27, height: 11, zIndex: 2, content: 'CALENDAR', style: { fontSize: 26, fontWeight: 900, lineHeight: 1, verticalAlign: 'middle', textAlign: 'right', background: false, color: '#293878' } },
      { id: 'page.sample-3.yearly.title', type: 'text', role: 'year', binding: 'calendar.year', format: 'year-plain', x: 57, y: 7, width: 17, height: 11, zIndex: 2, content: String(year), style: { fontSize: 26, fontWeight: 900, lineHeight: 1, verticalAlign: 'middle', textAlign: 'left', background: false, color: '#ef536a' } },
      { id: 'page.sample-3.yearly.calendar', type: 'year-calendar', role: 'year-calendar', x: 7, y: 22, width: 86, height: 70, zIndex: 1, startMonth: 1, monthCount: 12, columns: 4, rowsMode: 'adaptive', showWeekdayHeader: true, monthLabelStyle: 'number-en', style: { primary: '#293878' } }
    ]);
    set('front-insert-front', 'school-symbols', [
      ...sampleThreeDecorations('page.sample-3.symbols'),
      { id: 'page.sample-3.symbols.title', type: 'text', role: 'insert-title', x: 34, y: 10, width: 32, height: 8, zIndex: 3, content: '우리학교 상징', style: { fontSize: 25, fontWeight: 900, textAlign: 'center', background: false, color: '#293878' } },
      { id: 'page.sample-3.symbols.panel', type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 5, y: 22, width: 90, height: 73, zIndex: 0, style: { fill: '#e9edf8', stroke: 'transparent', strokeWidth: 0 } },
      { id: 'page.sample-3.symbols.motto', type: 'semantic-object', role: 'school-motto', titleOverride: '교훈', x: 10, y: 30, width: 38, height: 17, zIndex: 2, binding: 'school.profile.motto', bindingEnabled: true, fallbackToSample: true, sampleContent: { name: '교훈', description: '슬기롭게, 화목하게, 튼튼하게' }, style: { titleSize: 12, descriptionSize: 10 } },
      { id: 'page.sample-3.symbols.tree', type: 'semantic-object', role: 'school-tree', titleOverride: '교목', x: 10, y: 54, width: 18, height: 32, zIndex: 2, binding: 'school.profile.tree', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교목', image: 'assets/sample-school/jiran-tree.webp' }, style: { titleSize: 11, descriptionSize: 8 } },
      { id: 'page.sample-3.symbols.flower', type: 'semantic-object', role: 'school-flower', titleOverride: '교화', x: 30, y: 54, width: 18, height: 32, zIndex: 2, binding: 'school.profile.flower', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교화', image: 'assets/sample-school/jiran-flower.webp' }, style: { titleSize: 11, descriptionSize: 8 } },
      { id: 'page.sample-3.symbols.song', type: 'semantic-object', role: 'school-song', titleOverride: '교가', x: 53, y: 30, width: 37, height: 56, zIndex: 2, binding: 'school.profile.song', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교가', image: 'assets/sample-school/jiran-song.webp' }, style: { titleSize: 11, descriptionSize: 8 } }
    ]);
    set('back-cover-back', 'back-cover-information', [
      { id: 'page.sample-3.back.year', type: 'text', role: 'year', binding: 'calendar.year', format: 'year-plain', x: 37, y: 39, width: 26, height: 12, zIndex: 3, content: String(year), style: { fontSize: 46, fontWeight: 900, textAlign: 'center', background: false, color: '#293878' } },
      { id: 'page.sample-3.back.label', type: 'text', role: 'calendar-label', x: 39, y: 52, width: 22, height: 4, zIndex: 3, content: 'C A L E N D A R', style: { fontSize: 10, fontWeight: 700, textAlign: 'center', background: false, color: '#8b8b8b' } },
      { id: 'page.sample-3.back.panel', type: 'shape', role: 'background-decoration', shapeType: 'rect', x: 0, y: 68, width: 100, height: 32, zIndex: 0, style: { fill: '#e9edf8', stroke: 'transparent', strokeWidth: 0 } },
      { id: 'page.sample-3.back.logo', type: 'semantic-object', role: 'school-logo', x: 42, y: 77, width: 16, height: 7, zIndex: 3, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, sampleContent: { image: 'assets/sample-school/jiran-logo-composite.svg' }, style: {} },
      { id: 'page.sample-3.back.school', type: 'text', role: 'school-name', binding: 'school.name', x: 37, y: 84.5, width: 26, height: 4, zIndex: 3, content: '지란중학교', style: { fontSize: 10, fontWeight: 800, lineHeight: 1, textAlign: 'center', background: false, color: '#293878' } },
      { id: 'page.sample-3.back.english', type: 'text', role: 'school-english-name', binding: 'school.englishName', x: 32, y: 88.2, width: 36, height: 3, zIndex: 3, content: 'JIRAN MIDDLE SCHOOL', style: { fontSize: 6.5, fontWeight: 700, lineHeight: 1, textAlign: 'center', background: false, color: '#65708a' } },
      { id: 'page.sample-3.back.address', type: 'text', role: 'school-contact', binding: 'school.address', x: 25, y: 90, width: 50, height: 2.8, zIndex: 3, content: '학교 주소', style: { fontSize: 7.5, lineHeight: 1, textAlign: 'center', background: false, color: '#303030' } },
      { id: 'page.sample-3.back.contacts', type: 'text', role: 'school-contact', binding: 'school.contacts', x: 20, y: 93.2, width: 60, height: 2.8, zIndex: 3, content: '학교 연락처', style: { fontSize: 7, lineHeight: 1, textAlign: 'center', background: false, color: '#303030', inlineContacts: true } },
      { id: 'page.sample-3.back.website', type: 'text', role: 'school-contact', binding: 'school.website', x: 37, y: 96.3, width: 26, height: 2.3, zIndex: 3, content: 'schoolp.co.kr', style: { fontSize: 6.5, lineHeight: 1, textAlign: 'center', background: false, color: '#303030' } }
    ]);
  }

  function createCoverFrontElements(year) {
    return [
      ...createBackgroundPresetElements('cover'),
      { id: 'page.cover.building', type: 'semantic-object', role: 'school-building', x: 18.5, y: 14, width: 63, height: 52, zIndex: 1, binding: 'school.profile.building', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { name: '학교 전경', description: '', image: '' }, style: { borderRadius: 4 } },
      { id: 'page.cover.year', type: 'text', role: 'year', binding: 'calendar.year', format: 'year-plain', x: 32, y: 68, width: 23, height: 12, zIndex: 3, content: String(year), style: { fontSize: 50, fontWeight: 900, textAlign: 'right', background: false, color: '#20abc3' } },
      { id: 'page.cover.calendar', type: 'text', role: 'calendar-label', x: 56, y: 74, width: 16, height: 5, zIndex: 3, content: 'CALENDAR', style: { fontSize: 13, textAlign: 'left', background: false, color: '#777f88' } },
      { id: 'page.cover.logo', type: 'semantic-object', role: 'school-logo', x: 19, y: 89, width: 17, height: 7, zIndex: 3, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, sampleContent: { image: '' }, style: {} },
      { id: 'page.cover.address', type: 'text', role: 'school-contact', binding: 'school.address', x: 39, y: 89, width: 43, height: 3.5, zIndex: 3, content: '학교 주소', style: { fontSize: 7.5, textAlign: 'left', background: false, color: '#475467' } },
      { id: 'page.cover.contacts', type: 'text', role: 'school-contact', binding: 'school.contacts', x: 39, y: 92.5, width: 43, height: 3.5, zIndex: 3, content: '학교 연락처', style: { fontSize: 7.5, textAlign: 'left', background: false, color: '#475467', inlineContacts: true } }
    ];
  }

  function createYearlyElements(year, startMonth) {
    return [
      ...createBackgroundPresetElements('yearly'),
      { id: 'page.yearly.title', type: 'text', role: 'year', binding: 'calendar.year', format: 'year-plain', x: 34, y: 4.5, width: 32, height: 15, zIndex: 2, content: String(year), style: { fontSize: 50, fontWeight: 900, textAlign: 'center', background: false, color: '#20abc3' } },
      { id: 'page.yearly', type: 'year-calendar', role: 'year-calendar', x: 9, y: 22, width: 82, height: 66, zIndex: 1, startMonth, monthCount: 12, columns: 4, rowsMode: 'inherit', showWeekdayHeader: true, style: {} }
    ];
  }

  function createFrontInsertFrontElements() {
    return [
      { id: 'page.insert.history.title', type: 'text', role: 'insert-title', x: 10, y: 10, width: 80, height: 9, zIndex: 3, content: '우리 학교 이야기', style: { fontSize: 28, textAlign: 'center', background: false, color: '#20abc3' } },
      { id: 'page.insert.history.building', type: 'semantic-object', role: 'school-building', x: 8, y: 23, width: 42, height: 60, zIndex: 2, binding: 'school.profile.building', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { name: '학교 전경', description: '', image: '' }, style: { borderRadius: 5 } },
      { id: 'page.insert.history.school', type: 'text', role: 'school-name', binding: 'school.name', x: 55, y: 25, width: 35, height: 7, zIndex: 3, content: '샘플 학교', style: { fontSize: 22, textAlign: 'left', background: false, color: '#17202e' } },
      { id: 'page.insert.history.slogan', type: 'text', role: 'school-slogan', binding: 'school.slogan', x: 55, y: 34, width: 35, height: 10, zIndex: 3, content: '배움으로 성장하고 함께 미래를 여는 학교', style: { fontSize: 12, textAlign: 'left', background: false, color: '#475467' } },
      { id: 'page.insert.history.heading', type: 'text', role: 'history-heading', x: 55, y: 50, width: 35, height: 6, zIndex: 3, content: '학교 연혁', style: { fontSize: 15, textAlign: 'left', background: false, color: '#20abc3' } },
      { id: 'page.insert.history.body', type: 'text', role: 'school-history', x: 55, y: 58, width: 35, height: 27, zIndex: 3, content: '학교의 주요 연혁을 입력하세요.\n\n설립과 성장의 기록을 간결하게 정리할 수 있습니다.', style: { fontSize: 10, textAlign: 'left', background: false, color: '#475467' } }
    ];
  }

  function createFrontInsertBackElements() {
    return [
      { id: 'page.insert.vision.title', type: 'text', role: 'insert-title', x: 10, y: 10, width: 80, height: 9, zIndex: 3, content: '교육 비전', style: { fontSize: 28, textAlign: 'center', background: false, color: '#20abc3' } },
      { id: 'page.insert.vision.motto', type: 'semantic-object', role: 'school-motto', x: 18, y: 25, width: 64, height: 22, zIndex: 2, binding: 'school.profile.motto', bindingEnabled: true, fallbackToSample: true, sampleContent: { name: '교훈', description: '바르게 배우고 함께 성장합니다.' }, style: { titleSize: 18, descriptionSize: 13 } },
      { id: 'page.insert.vision.left', type: 'text', role: 'education-direction', x: 10, y: 57, width: 37, height: 25, zIndex: 3, content: '함께 배우는 학교\n\n서로 존중하고 협력하며 배움의 즐거움을 키웁니다.', style: { fontSize: 12, textAlign: 'center', background: true, color: '#475467' } },
      { id: 'page.insert.vision.right', type: 'text', role: 'education-direction', x: 53, y: 57, width: 37, height: 25, zIndex: 3, content: '미래를 여는 학교\n\n학생의 가능성을 발견하고 창의적인 성장을 지원합니다.', style: { fontSize: 12, textAlign: 'center', background: true, color: '#475467' } }
    ];
  }

  function createBackCoverElements(year) {
    return [
      ...createBackgroundPresetElements('backCover'),
      { id: 'page.back.year', type: 'text', role: 'year', binding: 'calendar.year', format: 'year-plain', x: 36, y: 14, width: 17, height: 12, zIndex: 3, content: String(year), style: { fontSize: 47, fontWeight: 900, textAlign: 'right', background: false, color: '#20abc3' } },
      { id: 'page.back.calendar', type: 'text', role: 'calendar-label', x: 53, y: 19, width: 14, height: 4, zIndex: 3, content: 'CALENDAR', style: { fontSize: 11, textAlign: 'left', background: false, color: '#8a8a8a' } },
      { id: 'page.back.building', type: 'semantic-object', role: 'school-building', x: 29.5, y: 28.5, width: 40.5, height: 35.5, zIndex: 1, binding: 'school.profile.building', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { name: '학교 전경', description: '', image: '' }, style: { borderRadius: 4 } },
      { id: 'page.back.logo', type: 'semantic-object', role: 'school-logo', x: 40, y: 77, width: 20, height: 7, zIndex: 3, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, sampleContent: { image: '' }, style: {} },
      { id: 'page.back.address', type: 'text', role: 'school-contact', binding: 'school.address', x: 27, y: 86.5, width: 46, height: 3.5, zIndex: 3, content: '학교 주소', style: { fontSize: 7, textAlign: 'center', background: false, color: '#475467' } },
      { id: 'page.back.contacts', type: 'text', role: 'school-contact', binding: 'school.contacts', x: 23, y: 90, width: 54, height: 4, zIndex: 3, content: '학교 연락처', style: { fontSize: 7, textAlign: 'center', background: false, color: '#475467', inlineContacts: true } }
    ];
  }

  function createSchoolSymbolElements() {
    return [
      ...createBackgroundPresetElements('symbols'),
      { id: 'page.symbols.title', type: 'text', role: 'symbols-title', x: 10, y: 8, width: 80, height: 8, zIndex: 3, content: '우리학교 상징', style: { fontSize: 27, textAlign: 'center', background: false, color: '#20abc3' } },
      { id: 'page.symbols.motto', type: 'semantic-object', role: 'school-motto', layoutPreset: 'desk-six-symbol-card', x: 15, y: 25, width: 32, height: 17, zIndex: 1, binding: 'school.profile.motto', bindingEnabled: true, fallbackToSample: true, sampleContent: { name: '교훈', description: '바르게 배우고 함께 성장합니다.' }, style: { titleSize: 15, descriptionSize: 11 } },
      { id: 'page.symbols.song', type: 'semantic-object', role: 'school-song', layoutPreset: 'desk-six-symbol-card', x: 52, y: 24, width: 38, height: 62, zIndex: 1, binding: 'school.profile.song', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { name: '교가', description: '' }, style: { titleSize: 15, descriptionSize: 8 } },
      { id: 'page.symbols.tree', type: 'semantic-object', role: 'school-tree', layoutPreset: 'desk-six-symbol-card', x: 10, y: 48, width: 18, height: 37, zIndex: 1, binding: 'school.profile.tree', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교목', description: '곧은 마음과 푸른 꿈' }, style: { titleSize: 13, descriptionSize: 8 } },
      { id: 'page.symbols.flower', type: 'semantic-object', role: 'school-flower', layoutPreset: 'desk-six-symbol-card', x: 31, y: 48, width: 18, height: 37, zIndex: 1, binding: 'school.profile.flower', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교화', description: '아름다운 배움과 우정' }, style: { titleSize: 13, descriptionSize: 8 } }
    ];
  }

  function applyDeskPlannerFixedSurfaces(project, options) {
    ensureDeskSixBackgroundPresetRegistry(project);
    const byRole = role => project.book.pageInstances.find(page => page.role === role);
    const assign = (role, semanticPageRole, elements) => {
      const page = byRole(role);
      if (!page) return;
      page.semanticPageRole = semanticPageRole;
      project.book.elementsByPage[page.id] = elements;
    };
    assign('cover-front', 'cover-front', createCoverFrontElements(options.year));
    assign('cover-back', 'yearly-calendar', createYearlyElements(options.year, options.startMonth));
    assign('front-insert-front', 'school-symbols', createSchoolSymbolElements());
    assign('back-cover-back', 'back-cover-information', createBackCoverElements(options.year));
  }

  function applyDeskSixBackCoverParity(project, year) {
    ensureDeskSixBackgroundPresetRegistry(project);
    const page = project.book.pageInstances.find(item => item.role === 'back-cover-back');
    if (!page) return;
    page.semanticPageRole = 'back-cover-information';
    project.book.elementsByPage[page.id] = createBackCoverElements(year);
  }

  function applyDeskSixSpecialPageParity(project, role, semanticPageRole, elements) {
    const page = project.book.pageInstances.find(item => item.role === role);
    if (!page) return;
    const previous = project.book.elementsByPage[page.id] || [];
    const previousByRole = Object.fromEntries(previous.filter(item => item.type === 'semantic-object').map(item => [item.role, item]));
    elements.forEach(item => {
      if (item.type !== 'semantic-object') return;
      const prior = previousByRole[item.role];
      if (!prior) return;
      item.sampleContent = { ...(item.sampleContent || {}), ...(prior.sampleContent || {}) };
      if (prior.sampleAssetId) item.sampleAssetId = prior.sampleAssetId;
    });
    page.semanticPageRole = semanticPageRole;
    project.book.elementsByPage[page.id] = elements;
  }

  function applyDeskSixYearCaptionParity(project, year) {
    const byRole = role => project.book.pageInstances.find(page => page.role === role);
    const updateYear = (role, id, geometry) => {
      const page = byRole(role);
      const item = page && (project.book.elementsByPage[page.id] || []).find(element => element.id === id);
      if (!item) return;
      item.binding = 'calendar.year';
      item.format = 'year-plain';
      item.content = String(year);
      Object.assign(item, geometry || {});
    };
    updateYear('cover-front', 'page.cover.year');
    updateYear('cover-back', 'page.yearly.title', { x: 34, y: 4.5, width: 32, height: 15 });
    updateYear('back-cover-back', 'page.back.year');
    const symbolsPage = byRole('front-insert-front');
    const song = symbolsPage && (project.book.elementsByPage[symbolsPage.id] || []).find(item => item.role === 'school-song');
    if (song) song.showCaption = false;
  }

  function applyDeskSixCalendarLayoutParity(project) {
    const calendar = project.template?.masters?.calendar;
    if (!calendar) return;
    const design = calendar.design || {};
    const sampleThreeApplied = design.presetId === 'sample-3'
      || (design.monthTitleStyle === 'number-inline' && design.monthTitleAlign === 'center' && design.weekdayStyle === 'outlined-pills' && design.gridStyle === 'open-rows');
    if (sampleThreeApplied) {
      calendar.calendarRegion = { x: 0, y: 8, width: 100, height: 91 };
      calendar.monthTitleSize = 25;
      calendar.design = { ...design, monthTitleAlign: 'left', monthTitleStyle: 'number-stack', weekdayStyle: 'filled-tabs', gridStyle: 'boxed', eventStyle: 'strong-bars', presetId: 'sample-6' };
    }
    Object.values(project.book?.elementsByPage || {}).forEach(elements => (elements || []).forEach(item => {
      if (item.type === 'year-calendar' && !item.rowsMode) item.rowsMode = 'inherit';
    }));
  }

  function ensureDeskSixVisualParity(project) {
    const year = Number(project.settings?.year || 2028);
    const startMonth = Number(project.settings?.startMonth || 3);
    project.settings.calendarRowsMode = 'adaptive';
    project.settings.weekStart = 'sunday';
    project.settings.showAdjacentMiniCalendars = true;
    project.template.resources ||= {};
    project.template.resources.fontTheme = { title: 'Pretendard', body: 'Pretendard', calendar: 'Pretendard', event: 'Pretendard', fallback: '"Noto Sans KR", Arial, sans-serif' };
    project.template.masters ||= {};
    project.template.masters.calendar ||= {};
    Object.assign(project.template.masters.calendar, {
      calendarRegion: { x: 0, y: 8, width: 100, height: 91 },
      calendarLayout: { rowsMode: 'adaptive', columns: 7, weekStartsOn: 'sunday', regions: { titlePercent: 10, weekdayPercent: 4, dateGridPercent: 86 } },
      calendarPreset: { schemaVersion: 'monthly-calendar-preset.v1', presetId: 'academic-boxed', presetVersion: '1.0.0', supportedRows: [5, 6] },
      calendarOverrides: {},
      monthTitleSize: 25,
      eventMaxVisiblePerDay: 3,
      showAdjacentMonths: true,
      design: { monthTitleAlign: 'left', monthTitleStyle: 'number-stack', weekdayStyle: 'filled-tabs', gridStyle: 'boxed', eventStyle: 'strong-bars', presetId: 'sample-6' }
    });
    project.template.masters.calendar.rangeEventStyle = { ...(project.template.masters.calendar.rangeEventStyle || {}), enabled: true, labelMode: 'first', labelPosition: 'inside', barHeight: 11, laneGap: 2, maxLanes: 4, continuationStyle: 'none', overflowStyle: 'count' };
    project.template.masterElements ||= {};
    project.template.masterElements['master.monthly.back'] = createPlannerMasterElements();
    applyDeskPlannerFixedSurfaces(project, { year, startMonth });
    const months = (project.book.pageInstances || []).filter(page => page.role === 'monthly-front');
    project.book.monthlyStyleOverrides = months.map((page, index) => ({ monthKey: page.monthKey || `${page.calendarYear}-${String(page.calendarMonth).padStart(2, '0')}`, tokens: { primary: palette[index], accent: palette[index], calendarHeader: palette[index], plannerBackground: pastel[index] } }));
    project.book.events ||= [];
    if (!project.book.events.length) {
      const iso = (monthOffset, day) => { const date = new Date(year, startMonth - 1 + monthOffset, day); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
      project.book.events.push(
        { id: 'sample.review.opening', title: '개학식', startDate: iso(0, 4), endDate: iso(0, 4), category: 'school', color: '#4777bd', sample: true },
        { id: 'sample.review.counsel', title: '학부모 상담 기간', startDate: iso(0, 11), endDate: iso(0, 13), category: 'safety', color: '#f47c20', sample: true },
        { id: 'sample.review.science', title: '과학 탐구 주간', startDate: iso(0, 20), endDate: iso(0, 21), category: 'student', color: '#2fb79d', sample: true },
        { id: 'sample.review.sports', title: '한마음 체육대회', startDate: iso(2, 17), endDate: iso(2, 17), category: 'school', color: '#ec407a', sample: true },
        { id: 'sample.review.vacation', title: '여름방학', startDate: iso(4, 24), endDate: iso(5, 16), category: 'vacation', color: '#2cb7d5', sample: true },
        { id: 'sample.review.festival', title: '학교 축제', startDate: iso(7, 20), endDate: iso(7, 21), category: 'education', color: '#7554b8', sample: true }
      );
    }
  }

  function normalizeDeskPlannerSampleSixSequence(project) {
    const oldPages = project.book.pageInstances || [];
    const oldElements = project.book.elementsByPage || {};
    const byRole = role => oldPages.find(page => page.role === role);
    const monthPages = role => oldPages.filter(page => page.role === role).sort((a, b) => (a.sequenceIndex ?? a.number ?? 0) - (b.sequenceIndex ?? b.number ?? 0));
    const fronts = monthPages('monthly-front');
    const backs = monthPages('monthly-back');
    const symbolSource = oldPages.find(page => page.semanticPageRole === 'school-symbols') || byRole('front-insert-front') || byRole('back-cover-back');
    const backCoverSource = oldPages.find(page => page.semanticPageRole === 'back-cover-information') || byRole('back-cover-front') || byRole('back-cover-back');
    const sources = [byRole('cover-front'), byRole('cover-back'), symbolSource];
    for (let index = 0; index < 12; index += 1) sources.push(backs[index], fronts[index]);
    sources.push(backCoverSource);
    const roles = ['cover-front', 'cover-back', 'front-insert-front'];
    for (let index = 0; index < 12; index += 1) roles.push('monthly-back', 'monthly-front');
    roles.push('back-cover-back');
    const pages = [];
    const elementsByPage = {};
    for (let index = 0; index < 28; index += 1) {
      const number = index + 1;
      const sheetNumber = Math.ceil(number / 2);
      const side = number % 2 ? 'front' : 'back';
      const role = roles[index];
      const source = sources[index] || {};
      const id = `surface.${sheetNumber}.${side}`;
      const page = { ...source, id, number, sequenceIndex: index, sheetNumber, side, role, masterId: role === 'monthly-front' ? 'master.monthly.front' : role === 'monthly-back' ? 'master.monthly.back' : `master.${role.replace(/-(front|back)$/, '.$1')}` };
      pages.push(page);
      elementsByPage[id] = oldElements[source.id] || [];
    }
    project.book.pageInstances = pages;
    project.book.elementsByPage = elementsByPage;
    project.book.sheets = Array.from({ length: 14 }, (_, index) => ({ id: `sheet.${index + 1}`, sheetNumber: index + 1, role: 'sample-6-sequence', surfaces: pages.slice(index * 2, index * 2 + 2) }));
    project.settings.frontInsertCount = 0;
    project.settings.rearInsertCount = 0;
  }

  function isDeskPlannerStandardDocument(project) {
    const pages = project?.book?.pageInstances || [];
    return project?.settings?.template === deskPlannerStandard.templateKey
      && (pages.length === 28 || pages.length === 30)
      && pages.filter(page => page.role === 'monthly-front').length === 12
      && pages.filter(page => page.role === 'monthly-back').length === 12;
  }

  function isDeskSampleThreeDocument(project) {
    const pages = project?.book?.pageInstances || [];
    return project?.settings?.template === deskImageCalendarReview.templateKey
      && pages.length === 28
      && pages.filter(page => page.role === 'monthly-front').length === 12
      && pages.filter(page => page.role === 'monthly-back').length === 12;
  }

  function migrateDeskSampleThreeProject(project) {
    const applied = [];
    project.template ||= {};
    const fromVersion = Number(project.template.documentVersion || 0);
    project.template.metadata ||= {};
    if (project.template.metadata.sampleFamily !== 'desk-3') {
      project.template.metadata.sampleFamily = 'desk-3';
      applied.push('desk-sample-3-family-v2');
    }
    if (project.template.standardIdentity?.catalogId !== deskImageCalendarReview.catalogId) {
      project.template.standardIdentity = { catalogId: deskImageCalendarReview.catalogId, templateKey: deskImageCalendarReview.templateKey };
      applied.push('desk-sample-3-review-identity-v2');
    }
    if (fromVersion < 2) {
      project.template.masterElements ||= {};
      project.template.masterElements['master.monthly.back'] = createSampleThreePhotoMaster();
      applySampleThreeMonthlyPhotoPages(project);
      project.template.documentVersion = deskImageCalendarReview.documentVersion;
      applied.push('desk-sample-3-photo-layouts-v2', 'desk-sample-3-document-version-2');
    }
    if (fromVersion < 3) {
      applySampleThreeDetailParity(project);
      project.template.documentVersion = deskImageCalendarReview.documentVersion;
      applied.push('desk-sample-3-calendar-details-v3', 'desk-sample-3-document-version-3');
    }
    if (fromVersion < 4) {
      applySampleThreeFinalParity(project, Number(project.settings?.year || 2028), Number(project.settings?.startMonth || 3));
      project.template.documentVersion = deskImageCalendarReview.documentVersion;
      applied.push('desk-sample-3-mini-calendar-styles-v4', 'desk-sample-3-fixed-surface-parity-v4', 'desk-sample-3-document-version-4');
    }
    const report = { applied, source: deskImageCalendarReview.catalogId, fromVersion, toVersion: deskImageCalendarReview.documentVersion };
    project.template.migrationReport = report;
    return { project, report };
  }

  function migrateProject(project) {
    if (!project || typeof project !== 'object') return { project, report: { applied: [], source: 'invalid' } };
    if (project.settings?.template !== 'native-desk-academic-full' && project.template?.nativePrintAuthoring?.origin === 'new-template') {
      delete project.template.nativePrintAuthoring;
    }
    if (isDeskSampleThreeDocument(project)) return migrateDeskSampleThreeProject(project);
    if (!isDeskPlannerStandardDocument(project)) return { project, report: { applied: [], source: 'not-desk-planner-standard-01' } };
    const applied = [];
    project.template ||= {};
    project.template.metadata ||= {};
    if (project.template.metadata.sampleFamily !== 'desk-6') {
      project.template.metadata.sampleFamily = 'desk-6';
      applied.push('desk-planner-sample-family');
    }
    if (project.template.standardIdentity?.catalogId !== deskPlannerStandard.catalogId) {
      project.template.standardIdentity = { catalogId: deskPlannerStandard.catalogId, templateKey: deskPlannerStandard.templateKey };
      applied.push('desk-planner-standard-identity');
    }
    const fromVersion = Number(project.template.documentVersion || 0);
    if (fromVersion < 2) {
      project.template.masterElements ||= {};
      project.template.masterElements['master.monthly.back'] = createPlannerMasterElements();
      applied.push('desk-planner-master-source-match-v2');
    }
    if (fromVersion < 3) {
      applyDeskPlannerFixedSurfaces(project, { year: Number(project.settings?.year || 2028), startMonth: Number(project.settings?.startMonth || 3) });
      applied.push('desk-planner-fixed-surfaces-v3');
    }
    if (fromVersion < 4 || project.book.pageInstances.length !== 28) {
      normalizeDeskPlannerSampleSixSequence(project);
      applyDeskPlannerFixedSurfaces(project, { year: Number(project.settings?.year || 2028), startMonth: Number(project.settings?.startMonth || 3) });
      project.template.pageComposition = { type: 'desk-sample-6-sequence', pageCount: 28, monthPairCount: 12, leadingSurfaceCount: 3, trailingSurfaceCount: 1 };
      applied.push('desk-planner-sample-6-sequence-v4');
    }
    if (fromVersion < 5) {
      applyDeskPlannerFixedSurfaces(project, { year: Number(project.settings?.year || 2028), startMonth: Number(project.settings?.startMonth || 3) });
      applied.push('desk-planner-fixed-surfaces-v5');
    }
    if (fromVersion < 6) {
      applyDeskPlannerFixedSurfaces(project, { year: Number(project.settings?.year || 2028), startMonth: Number(project.settings?.startMonth || 3) });
      applied.push('desk-planner-editable-background-presets-v6');
    }
    if (fromVersion < 7) {
      ensureDeskSixReviewSampleData(project);
      applied.push('desk-planner-review-sample-data-v7');
    }
    if (fromVersion < 8) {
      ensureDeskSixReviewSampleData(project);
      applied.push('desk-planner-review-color-contact-fix-v8');
    }
    if (fromVersion < 9) {
      ensureDeskSixVisualParity(project);
      ensureDeskSixReviewSampleData(project);
      applied.push('desk-planner-sample-six-visual-parity-v9');
    }
    if (fromVersion < 10) {
      applyDeskSixBackCoverParity(project, Number(project.settings?.year || 2028));
      applied.push('desk-planner-back-cover-parity-v10');
    }
    if (fromVersion < 11) {
      const year = Number(project.settings?.year || 2028);
      applyDeskSixSpecialPageParity(project, 'cover-front', 'cover-front', createCoverFrontElements(year));
      applyDeskSixSpecialPageParity(project, 'back-cover-back', 'back-cover-information', createBackCoverElements(year));
      ensureDeskSixReviewSampleData(project);
      applied.push('desk-planner-special-page-text-image-parity-v11');
    }
    if (fromVersion < 12) {
      applyDeskSixYearCaptionParity(project, Number(project.settings?.year || 2028));
      applied.push('desk-planner-year-caption-parity-v12');
    }
    if (fromVersion < 13) {
      applyDeskSixCalendarLayoutParity(project);
      applied.push('desk-planner-calendar-layout-parity-v13');
    }
    if (fromVersion < deskPlannerStandard.documentVersion) {
      project.template.documentVersion = deskPlannerStandard.documentVersion;
      applied.push(`desk-planner-document-version-${deskPlannerStandard.documentVersion}`);
    }
    const report = { applied, source: 'desk-planner-standard-01', fromVersion, toVersion: deskPlannerStandard.documentVersion };
    project.template.migrationReport = report;
    return { project, report };
  }

  function applyDeskRepresentativePreset(project, options) {
    if (options.type !== 'desk' || !['desk-sample-6', 'desk-sample-3', 'desk-sample-2'].includes(options.template)) return project;
    const isPlanner = options.template === 'desk-sample-6';
    const isSampleThree = options.template === 'desk-sample-3';
    const months = project.book.pageInstances.filter(page => page.role === 'monthly-front');
    project.template.metadata = { name: isPlanner ? '탁상형 6번 · 월별 플래너형' : isSampleThree ? '탁상형 3번 · 이미지 미니월력형' : '탁상형 2번 · 이미지 콜라주형', sampleFamily: isPlanner ? 'desk-6' : isSampleThree ? 'desk-3' : 'desk-2', productRuntime: 'desk-sequence' };
    if (isPlanner) {
      project.template.standardIdentity = { catalogId: deskPlannerStandard.catalogId, templateKey: deskPlannerStandard.templateKey };
      project.template.documentVersion = deskPlannerStandard.documentVersion;
    }
    if (isSampleThree) {
      project.template.standardIdentity = { catalogId: deskImageCalendarReview.catalogId, templateKey: deskImageCalendarReview.templateKey };
      project.template.documentVersion = deskImageCalendarReview.documentVersion;
      project.template.review = { status: 'review', reviewId: 'tpl-2028-desk-image-calendar-review-02-review-01', sourceCatalogId: deskImageCalendarReview.catalogId, referenceSample: 'desk-3', publicPackage: false };
    }
    project.template.pageComposition = { type: isSampleThree ? 'desk-sample-3-sequence' : 'desk-sample-6-sequence', pageCount: 28, monthPairCount: 12, leadingSurfaceCount: 3, trailingSurfaceCount: 1 };
    project.template.masters.calendar.calendarRegion = isSampleThree ? { x: 3.8, y: 13.2, width: 92.4, height: 81.2 } : { x: 3, y: 10, width: 94, height: 87 };
    project.template.masters.calendar.eventMaxVisiblePerDay = 3;
    project.template.masters.calendar.design = isSampleThree
      ? { monthTitleAlign: 'center', monthTitleStyle: 'number-inline', weekdayStyle: 'outlined-pills', gridStyle: 'open-rows', eventStyle: 'soft-bars', presetId: 'sample-3' }
      : { monthTitleAlign: 'left', monthTitleStyle: 'number-stack', weekdayStyle: 'filled-tabs', gridStyle: 'boxed', eventStyle: 'strong-bars' };
    if (isSampleThree) {
      Object.assign(project.template.masters.calendar, { monthTitleSize: 27, calendarLayout: { rowsMode: 'adaptive', columns: 7, weekStartsOn: 'sunday', regions: { titlePercent: 21, weekdayPercent: 4, dateGridPercent: 75 } }, calendarPreset: { schemaVersion: 'monthly-calendar-preset.v1', presetId: 'segmented-underline', presetVersion: '1.0.0', supportedRows: [5, 6] }, calendarOverrides: { lineLength: 100 } });
    }
    project.template.masterElements['master.monthly.back'] = isPlanner ? createPlannerMasterElements() : isSampleThree ? createSampleThreePhotoMaster() : [
      { id: 'master.collage.large', type: 'image-frame', role: 'monthly-image', x: 5, y: 6, width: 57, height: 58, zIndex: 1, image: { binding: 'calendar.monthlyImages.current', fit: 'cover', focalPoint: { x: .5, y: .5 } }, fit: 'cover', style: { borderRadius: 3 } },
      { id: 'master.collage.small-a', type: 'image-frame', role: 'monthly-image-secondary', x: 65, y: 6, width: 30, height: 27, zIndex: 1, image: { binding: 'calendar.monthlyImages.current', fit: 'cover', focalPoint: { x: .25, y: .5 } }, fit: 'cover', style: { borderRadius: 3 } },
      { id: 'master.collage.small-b', type: 'image-frame', role: 'monthly-image-tertiary', x: 65, y: 37, width: 30, height: 27, zIndex: 1, image: { binding: 'calendar.monthlyImages.current', fit: 'cover', focalPoint: { x: .75, y: .5 } }, fit: 'cover', style: { borderRadius: 3 } },
      { id: 'master.collage.strip', type: 'month-date-strip', role: 'month-date-strip', x: 5, y: 72, width: 90, height: 20, zIndex: 2, monthSource: 'page', showWeekday: true, showDate: true, style: { background: true } }
    ];
    if (isSampleThree) {
      applySampleThreeSpecialSurfaces(project, Number(options.year), Number(options.startMonth));
      applySampleThreeMonthlyPhotoPages(project);
      applySampleThreeDetailParity(project);
    }
    const coverFront = project.book.pageInstances.find(page => page.role === 'cover-front');
    if (isPlanner && coverFront) {
      project.book.elementsByPage[coverFront.id] = [
        { id: 'page.cover.building', type: 'semantic-object', role: 'school-building', x: 16, y: 11, width: 68, height: 55, zIndex: 1, binding: 'school.profile.building', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { name: '학교 전경', description: '', image: '' }, style: { borderRadius: 5 } },
        { id: 'page.cover.year', type: 'text', role: 'year', binding: 'calendar.year', x: 29, y: 68, width: 25, height: 11, zIndex: 3, content: String(options.year), style: { fontSize: 44, textAlign: 'right', background: false, color: '#20a9c2' } },
        { id: 'page.cover.calendar', type: 'text', role: 'calendar-label', x: 55, y: 72, width: 18, height: 6, zIndex: 3, content: 'CALENDAR', style: { fontSize: 14, textAlign: 'left', background: false, color: '#8a8a8a' } },
        { id: 'page.cover.logo', type: 'semantic-object', role: 'school-logo', x: 17, y: 84, width: 6, height: 9, zIndex: 3, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, sampleContent: { image: '' }, style: {} },
        { id: 'page.cover.school', type: 'text', role: 'school-name', binding: 'school.name', x: 24, y: 84, width: 23, height: 5, zIndex: 3, content: '샘플 학교', style: { fontSize: 16, textAlign: 'left', background: false, color: '#17202e' } },
        { id: 'page.cover.english', type: 'text', role: 'school-english-name', binding: 'school.englishName', x: 24, y: 89, width: 23, height: 4, zIndex: 3, content: 'SAMPLE SCHOOL', style: { fontSize: 8, textAlign: 'left', background: false, color: '#667085' } },
        { id: 'page.cover.address', type: 'text', role: 'school-contact', binding: 'school.address', x: 48, y: 84, width: 35, height: 4, zIndex: 3, content: '학교 주소', style: { fontSize: 8, textAlign: 'left', background: false, color: '#475467' } },
        { id: 'page.cover.contacts', type: 'text', role: 'school-contact', binding: 'school.contacts', x: 48, y: 88, width: 35, height: 6, zIndex: 3, content: '학교 연락처', style: { fontSize: 8, textAlign: 'left', background: false, color: '#475467' } }
      ];
      project.book.coverElementsInitialized = { [coverFront.id]: true };
    }
    const coverBack = project.book.pageInstances.find(page => page.role === 'cover-back');
    if (!isSampleThree && coverBack) {
      coverBack.semanticPageRole = 'yearly-calendar';
      project.book.elementsByPage[coverBack.id] = [
        { id: 'page.yearly.title', type: 'text', role: 'year', binding: 'calendar.year', x: 35, y: 7, width: 30, height: 10, zIndex: 2, content: String(options.year), style: { fontSize: 42, textAlign: 'center', background: false, color: '#20a9c2' } },
        { id: 'page.yearly', type: 'year-calendar', role: 'year-calendar', x: 7, y: 21, width: 86, height: 70, zIndex: 1, startMonth: options.startMonth, monthCount: 12, columns: 4, rowsMode: 'inherit', showWeekdayHeader: true, style: {} }
      ];
    }
    const symbolPage = project.book.pageInstances.find(page => page.role === 'front-insert-front');
    if (!isSampleThree && symbolPage) {
      symbolPage.semanticPageRole = 'school-symbols';
      project.book.elementsByPage[symbolPage.id] = [
        { id: 'page.symbols.motto', type: 'semantic-object', role: 'school-motto', x: 5, y: 10, width: 43, height: 35, zIndex: 1, binding: 'school.profile.motto', bindingEnabled: true, fallbackToSample: true, sampleContent: { name: '교훈', description: '바르게 배우고 함께 성장합니다.' }, style: {} },
        { id: 'page.symbols.song', type: 'semantic-object', role: 'school-song', x: 52, y: 10, width: 43, height: 35, zIndex: 1, binding: 'school.profile.song', bindingEnabled: true, fallbackToSample: true, sampleContent: { name: '교가', description: '우리 학교 교가' }, style: {} },
        { id: 'page.symbols.tree', type: 'semantic-object', role: 'school-tree', x: 5, y: 52, width: 43, height: 35, zIndex: 1, binding: 'school.profile.tree', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교목', description: '곧은 마음과 푸른 꿈' }, style: {} },
        { id: 'page.symbols.flower', type: 'semantic-object', role: 'school-flower', x: 52, y: 52, width: 43, height: 35, zIndex: 1, binding: 'school.profile.flower', bindingEnabled: true, fallbackToSample: true, showCaption: true, sampleContent: { name: '교화', description: '아름다운 배움과 우정' }, style: {} }
      ];
    }
    const backCover = project.book.pageInstances.find(page => page.role === 'back-cover-back');
    if (isPlanner && backCover) {
      backCover.semanticPageRole = 'back-cover-information';
      project.book.elementsByPage[backCover.id] = [
        { id: 'page.back.year', type: 'text', role: 'year', binding: 'calendar.year', x: 31, y: 7, width: 25, height: 10, zIndex: 3, content: String(options.year), style: { fontSize: 40, textAlign: 'right', background: false, color: '#20a9c2' } },
        { id: 'page.back.calendar', type: 'text', role: 'calendar-label', x: 57, y: 11, width: 18, height: 5, zIndex: 3, content: 'CALENDAR', style: { fontSize: 13, textAlign: 'left', background: false, color: '#8a8a8a' } },
        { id: 'page.back.building', type: 'semantic-object', role: 'school-building', x: 30, y: 22, width: 45, height: 39, zIndex: 1, binding: 'school.profile.building', bindingEnabled: true, fallbackToSample: true, showCaption: false, sampleContent: { name: '학교 전경', description: '', image: '' }, style: { borderRadius: 5 } },
        { id: 'page.back.logo', type: 'semantic-object', role: 'school-logo', x: 33, y: 68, width: 6, height: 9, zIndex: 3, binding: 'school.profile.logo', bindingEnabled: true, fallbackToSample: true, sampleContent: { image: '' }, style: {} },
        { id: 'page.back.school', type: 'text', role: 'school-name', binding: 'school.name', x: 40, y: 68, width: 27, height: 5, zIndex: 3, content: '샘플 학교', style: { fontSize: 16, textAlign: 'left', background: false, color: '#17202e' } },
        { id: 'page.back.english', type: 'text', role: 'school-english-name', binding: 'school.englishName', x: 40, y: 73, width: 27, height: 4, zIndex: 3, content: 'SAMPLE SCHOOL', style: { fontSize: 8, textAlign: 'left', background: false, color: '#667085' } },
        { id: 'page.back.address', type: 'text', role: 'school-contact', binding: 'school.address', x: 28, y: 82, width: 48, height: 4, zIndex: 3, content: '학교 주소', style: { fontSize: 8, textAlign: 'center', background: false, color: '#475467' } },
        { id: 'page.back.contacts', type: 'text', role: 'school-contact', binding: 'school.contacts', x: 25, y: 87, width: 54, height: 6, zIndex: 3, content: '학교 연락처', style: { fontSize: 8, textAlign: 'center', background: false, color: '#475467' } }
      ];
    }
    if (isPlanner) {
      normalizeDeskPlannerSampleSixSequence(project);
      ensureDeskSixVisualParity(project);
      ensureDeskSixReviewSampleData(project);
    }
    project.book.pageInstances.forEach((page, index) => {
      page.sequenceIndex = index;
      if (page.role === 'cover-front') page.semanticPageRole = 'cover-front';
      if (page.role === 'monthly-front' || page.role === 'monthly-back') {
        const monthKey = `${page.calendarYear}-${String(page.calendarMonth).padStart(2, '0')}`;
        page.semanticPageRole = page.role === 'monthly-front' ? 'month-calendar' : 'month-back';
        page.monthKey = monthKey;
        page.pairId = `month-pair.${monthKey}`;
      }
      if (page.role === 'back-cover-back' && !page.semanticPageRole) page.semanticPageRole = 'back-cover';
    });
    project.book.monthlyStyleOverrides = months.map((page, index) => ({ monthKey: page.monthKey, tokens: { primary: palette[index], accent: palette[index], calendarHeader: palette[index], plannerBackground: isSampleThree ? '#ffffff' : pastel[index] } }));
    project.book.monthlyImages = Object.fromEntries(months.map(page => [page.monthKey, '']));
    return project;
  }

  function createProject(options, dependencies) {
    const months = dependencies.buildMonths(options.year, options.startMonth);
    const isDesk = options.type === 'desk';
    const isPoster = options.type === 'poster';
    const preset = dependencies.sizePresets[options.type]?.find(item => item.id === options.sizePresetId);
    if (!preset) throw new RangeError(`Unknown size preset: ${options.type}/${options.sizePresetId}`);
    const project = { format: 'acdl-project', version: '2.18.0', settings: { ...options, calendarRows: Number(options.calendarRows || 6), weekStart: options.weekStart || 'sunday', showAdjacentMiniCalendars: options.showAdjacentMiniCalendars !== false, sizePreset: { id: preset.id, label: preset.label, width: preset.width, height: preset.height } }, productType: { id: isDesk ? 'desk-landscape-duplex' : isPoster ? 'poster-annual-single' : 'wall-portrait-single', category: options.type, duplex: isDesk, pageSize: { width: preset.width, height: preset.height, unit: 'mm' } }, template: { id: `template.${options.template}`, revision: 1, resources: { sampleAssetLibraryVersion: 2, sampleAssets: [], colorTheme: { primary: '#315e9e', secondary: '#667085', accent: '#4777bd', holiday: '#d92d20', weekend: '#175cd3', background: '#ffffff', line: '#d7dce5' }, fontTheme: { title: 'Arial', body: 'Arial', calendar: 'Arial', event: 'Arial', fallback: '"Noto Sans KR", sans-serif' }, eventCategories: [{ id: 'holiday', name: '공휴일', color: '#d92d20', priority: 100 }, { id: 'school', name: '학교 행사', color: '#4777bd', priority: 70 }, { id: 'education', name: '교육', color: '#7f56d9', priority: 60 }, { id: 'student', name: '학생', color: '#039855', priority: 50 }, { id: 'safety', name: '안전', color: '#dc6803', priority: 80 }, { id: 'vacation', name: '방학', color: '#0891b2', priority: 90 }], exportSettings: { format: 'pdf', dpi: 300, bleed: 3, cropMarks: true, colorMode: 'cmyk', pageRange: 'all', imageQuality: 'high', guides: false } }, masters: { calendar: { eventMaxVisiblePerDay: 2, monthTitleSize: 22, showAdjacentMonths: true, calendarRegion: { x: 5, y: 16, width: 90, height: 79 }, rangeEventStyle: { enabled: true, labelMode: 'first', labelPosition: 'inside', barHeight: 11, laneGap: 2, maxLanes: 4, continuationStyle: 'arrow', overflowStyle: 'count' } }, cover: { titleSize: 34 } }, masterElements: {} }, book: { id: `book.${options.type}.${options.year}.${String(options.startMonth).padStart(2, '0')}`, school: { name: '샘플 학교', englishName: 'SAMPLE SCHOOL', slogan: '배움으로 성장하고 함께 미래를 여는 학교', address: '', phone: '', website: '' }, sheets: [], pageInstances: [], events: [], elementsByPage: {} } };
    project.template.userEditing={preset:'basic'};
    applyNewTemplateSampleDefaults(project);
    if (isPoster) {
      const count=Number(options.posterPageCount)===2?2:1;project.settings.posterPageCount=count;
      for(let index=0;index<count;index++)project.book.pageInstances.push({id:index?'page.poster.annual.2':'page.poster.annual',number:index+1,side:'front',role:'poster-annual',masterId:'master.poster.annual',calendarYear:options.year,calendarMonth:null,posterMonthOffset:index*(12/count),overrides:{}});
    } else if (isDesk) {
      if (options.template === 'desk-sample-6' || options.template === 'desk-sample-3') {
        const specs = [
          ['cover-front', null], ['cover-back', null], ['front-insert-front', null],
          ...months.flatMap(month => [['monthly-back', month], ['monthly-front', month]]),
          ['back-cover-back', null]
        ];
        specs.forEach(([role, calendar], index) => {
          const number = index + 1;
          const sheetNumber = Math.ceil(number / 2);
          const side = number % 2 ? 'front' : 'back';
          const page = { id: `surface.${sheetNumber}.${side}`, number, sheetNumber, side, role, masterId: role === 'monthly-front' ? 'master.monthly.front' : role === 'monthly-back' ? 'master.monthly.back' : `master.${role.replace(/-(front|back)$/, '.$1')}`, calendarYear: calendar?.year || null, calendarMonth: calendar?.month || null, overrides: {} };
          project.book.pageInstances.push(page);
        });
        project.book.sheets = Array.from({ length: 14 }, (_, index) => ({ id: `sheet.${index + 1}`, sheetNumber: index + 1, role: options.template === 'desk-sample-3' ? 'sample-3-sequence' : 'sample-6-sequence', surfaces: project.book.pageInstances.slice(index * 2, index * 2 + 2) }));
        project.settings.frontInsertCount = 0;
        project.settings.rearInsertCount = 0;
        return applyDeskRepresentativePreset(project, options);
      }
      const specs = [['cover', null, null]];
      const frontInsertCount = options.template === 'desk-sample-6' ? 1 : Number(options.frontInsertCount || 0);
      const rearInsertCount = options.template === 'desk-sample-6' ? 0 : Number(options.rearInsertCount || 0);
      project.settings.frontInsertCount = frontInsertCount;
      project.settings.rearInsertCount = rearInsertCount;
      for (let index = 1; index <= frontInsertCount; index += 1) specs.push(['front-insert', null, index]);
      months.forEach(month => specs.push(['monthly', month, null]));
      for (let index = 1; index <= rearInsertCount; index += 1) specs.push(['rear-insert', null, index]);
      specs.push(['back-cover', null, null]);
      let sheetNumber = 1;
      let pageNumber = 1;
      specs.forEach(([role, calendar, insertIndex]) => {
        const sheet = { id: `sheet.${sheetNumber}`, sheetNumber, role, calendar, insertIndex, surfaces: [] };
        ['front', 'back'].forEach(side => {
          const page = { id: `surface.${sheetNumber}.${side}`, number: pageNumber++, sheetNumber, side, role: role === 'monthly' ? `monthly-${side}` : `${role}-${side}`, insertIndex, masterId: role === 'monthly' ? `master.monthly.${side}` : `master.${role}.${side}`, calendarYear: calendar?.year || null, calendarMonth: calendar?.month || null, overrides: {} };
          sheet.surfaces.push(page);
          project.book.pageInstances.push(page);
        });
        project.book.sheets.push(sheet);
        sheetNumber += 1;
      });
    } else {
      const specs = [['cover-front', null, null]];
      for (let index = 1; index <= options.frontInsertCount; index += 1) specs.push(['front-insert-front', null, index]);
      months.forEach(month => specs.push(['monthly-front', month, null]));
      for (let index = 1; index <= options.rearInsertCount; index += 1) specs.push(['rear-insert-front', null, index]);
      specs.push(['back-cover-front', null, null]);
      let pageNumber = 1;
      specs.forEach(([role, calendar, insertIndex]) => project.book.pageInstances.push({ id: `page.${pageNumber}`, number: pageNumber++, side: 'front', role, insertIndex, masterId: role === 'monthly-front' ? 'master.monthly.front' : `master.${role}`, calendarYear: calendar?.year || null, calendarMonth: calendar?.month || null, overrides: {} }));
    }
    return applyDeskRepresentativePreset(project, options);
  }

  function mapDeskThemePages(project, spec) {
    const targetPages = project.book?.pageInstances;
    if (project.productType?.category !== 'desk' || !Array.isArray(targetPages) || targetPages.length !== 28 ||
        spec?.schemaVersion !== 'designer-slots.v1' || !Array.isArray(spec.pages) || spec.pages.length !== 28) {
      throw new RangeError('테마 시안과 탁상형 초안 모두 28면이어야 합니다.');
    }
    const roles = new Map([
      ['cover', 'cover-front'], ['inside-front', 'cover-back'], ['month-front', 'monthly-front'],
      ['month-back', 'monthly-back'], ['inside-back', 'back-cover-front'], ['back-cover', 'back-cover-back']
    ]);
    const mappedTargets = new Set();
    return spec.pages.map(source => {
      const role = roles.get(source.pageRole);
      const isMonthly = role === 'monthly-front' || role === 'monthly-back';
      const target = targetPages.find(page => page.role === role &&
        (!isMonthly || page.calendarMonth === source.month));
      if (!target || mappedTargets.has(target.id)) {
        throw new RangeError(`연결할 수 없는 시안 페이지: ${source.pageIndex}`);
      }
      mappedTargets.add(target.id);
      return { source, target };
    });
  }

  function themeBounds(object) {
    const {x,y,width,height} = object?.bounds ?? {};
    return [x,y,width,height].every(Number.isFinite) && width > 0 && height > 0
      ? [x,y,width,height] : null;
  }

  // Convert CSS computed colors to editable standard paint; keep alpha separately.
  function themeMemoPaint(memo) {
    if(!memo)return {};
    const parse=value=>{
      if(/^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(value||''))return {color:value.slice(0,7),opacity:value.length===9?Math.round(parseInt(value.slice(7),16)/255*100):100};
      const rgb=String(value||'').match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
      if(!rgb){
        const srgb=String(value||'').match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i);
        if(!srgb||srgb.slice(1,4).some(v=>Number(v)>1))return null;
        return {color:'#'+srgb.slice(1,4).map(v=>Math.round(Number(v)*255).toString(16).padStart(2,'0')).join(''),opacity:Math.round(Math.max(0,Math.min(1,Number(srgb[4]??1)))*100)};
      }
      if(rgb.slice(1,4).some(v=>Number(v)>255))return null;
      return {color:'#'+rgb.slice(1,4).map(v=>Number(v).toString(16).padStart(2,'0')).join(''),opacity:Math.round(Math.max(0,Math.min(1,Number(rgb[4]??1)))*100)};
    };
    const rule=parse(memo.rule),background=parse(memo.background),style={};
    if(rule){style.lineColor=rule.color;style.lineOpacity=rule.opacity;}
    if(Number.isFinite(memo.ruleWidth))style.lineWidth=Math.max(0,Math.min(8,memo.ruleWidth));
    if(['solid','dashed','dotted','none'].includes(memo.ruleStyle))style.lineStyle=memo.ruleStyle;
    if(background&&background.opacity>0){style.background=true;style.backgroundColor=background.color;style.backgroundOpacity=background.opacity;}
    return style;
  }
  const themeShapeTypes = new Set(['line','rect','rounded','circle','ellipse','triangle','diamond',
    'pentagon','hexagon','octagon','star','heart','cross','speech','ribbon','cloud','arch']);

  function themeShapeValues(object) {
    const shapeType = object.shapeType ?? 'rect';
    if (!themeShapeTypes.has(shapeType)) return null;
    const color = value => /^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(value ?? '') ? value : 'transparent';
    return {
      shapeType, zIndex:object.role==='cover-rule'?1:0,
      ...(Number.isFinite(object.rotation)?{rotation:object.rotation}:{}),
      ...(Number.isFinite(object.opacity)?{opacity:Math.max(0,Math.min(1,object.opacity))}:{}),
      themeOrigin:{slotId:object.slotId,placement:'transferred'},
      style:{
        fill:color(object.style?.fill),stroke:color(object.style?.stroke),
        strokeWidth:Number.isFinite(object.style?.strokeWidth)?Math.max(0,object.style.strokeWidth):object.role==='scheduler-frame'?1:0,
        ...(object.role==='scheduler-frame'?{borderRadius:3}:{})
      }
    };
  }

  function themeShapes(source) {
    return (source.editorObjects ?? []).filter(object => object.type==='shape')
      .sort((a,b)=>(a.zIndex??0)-(b.zIndex??0))
      .flatMap(object=>{
        const bounds=themeBounds(object);
        const values=themeShapeValues(object);
        return bounds&&values?[{object,bounds,values}]:[];
      });
  }

  function themeBackgroundDecorations(source, prefix) {
    return themeShapes(source).filter(({object})=>object.role==='background-decoration')
      .map(({object,bounds:[x,y,width,height],values})=>({
        id:`${prefix}.${object.slotId}`,type:'shape',role:object.role,x,y,width,height,...values
      }));
  }

  // Convert the editable source slots, including intentionally empty photo frames.
  function prepareFamilyTimeline(spec, resolvedPhotos = {}) {
    if (spec?.schemaVersion !== 'designer-slots.v1' || !Array.isArray(spec.pages)) {
      throw new TypeError('지원하지 않는 테마 시안 형식입니다.');
    }
    const source = spec.pages.find(page => page.pageRole === 'inside-front');
    if (source?.arrangement !== 'family-timeline' || !Array.isArray(source.slots) || !source.slots.length) {
      throw new TypeError('표지 뒷면의 가족 연대기 구성이 필요합니다.');
    }
    const inset = source.composition?.reviewInset ?? 0;
    if (!Number.isFinite(inset) || inset < 0 || inset >= 50) {
      throw new RangeError('가족 연대기 여백을 확인해 주세요.');
    }
    const pendingPhotos = [];
    const slotIds = new Set();
    const objects = new Map((source.editorObjects ?? []).map(object => [object.slotId, object]));
    const elements = source.slots.map(slot => {
      const { slotId, xPct, yPct, wPct, hPct, role } = slot;
      if (typeof slotId !== 'string' || !slotId || slotIds.has(slotId) ||
          ![xPct, yPct, wPct, hPct].every(Number.isFinite) || xPct < 0 || yPct < 0 ||
          wPct <= 0 || hPct <= 0 || xPct + wPct > 100.001 || yPct + hPct > 100.001) {
        throw new RangeError('가족 연대기의 개체 ID 또는 배치를 확인해 주세요.');
      }
      slotIds.add(slotId);
      const object = objects.get(slotId);
      const received = themeBounds(object);
      const [x,y,width,height] = received ?? [xPct + inset,yPct,wPct * (1 - inset / 50),hPct];
      const element = {
        id: `theme.family-timeline.${slotId}`, role, x,y,width,height,zIndex:object?.zIndex ?? 1,
        themeOrigin:{slotId,placement:received?'transferred':'source-slot',valueSource:object?.valueSource}
      };
      if (role === 'photo') {
        // The caller supplies a resolved original from the editor asset pipeline.
        const original = Object.hasOwn(resolvedPhotos, slotId) ? resolvedPhotos[slotId] : null;
        const src = typeof original?.src === 'string' ? original.src : '';
        if (!src && slot.previewBindings?.length) {
          pendingPhotos.push({ slotId, assetIds: slot.previewBindings.map(binding => binding.assetId).filter(Boolean) });
        }
        return { ...element, type: 'image-frame', fit: 'cover',
          themeAssetStatus:src?(original.status??'original'):(slot.previewBindings?.length?'unresolved':'empty-frame'),
          image: { ...(src ? { src } : {}), fit: 'cover', focalPoint: { x: 0.5, y: 0.5 } },
          style: { background: '#e8e4de', stroke: '#a8a29e', strokeWidth: 1, borderRadius: 3 }
        };
      }
      if (slot.type !== 'text') throw new TypeError(`지원하지 않는 가족 연대기 개체: ${slotId}`);
      const text = slot.textStyle ?? {};
      const heading = role === 'title' || role === 'subtitle';
      const year = role === 'event-year';
      return { ...element, type: 'text', content: object?.valueSource === 'editable-input' ? '' : String(object?.text ?? slot.defaultText ?? slot.previewText ?? ''),
        style: {
          fontSize: (text.sizeCqw > 0 ? text.sizeCqw : role === 'title' ? 4 : 1.5) * 10,
          fontReferenceWidthPx: 1000, fontWeight: text.weight ?? (role === 'title' ? 700 : 400),
          ...(text.family ? { fontFamily: text.family } : {}),
          lineHeight: text.lineHeight ?? 1.22, padding: 0, verticalAlign: 'middle',
          textAlign: heading ? text.align ?? 'left' : 'center',
          color: year ? '#ffffff' : text.color ?? source.style?.ink ?? '#292524',
          ...(year ? { background: true, backgroundColor: '#57534e', themeBadgeRadius:1 } : {})
        }
      };
    });
    return {
      elements:[...themeBackgroundDecorations(source,'theme.family-background'),...elements], pendingPhotos,
      backgroundColor: source.style?.background?.color ?? '#fafaf9'
    };
  }

  function applyFamilyTimeline(project, spec, resolvedPhotos, { allowMissingOriginals = false } = {}) {
    const target = project.book?.pageInstances?.find(page => page.role === 'cover-back');
    if (project.productType?.category !== 'desk' || target?.number !== 2) {
      throw new RangeError('탁상형 초안의 2면(표지 뒷면)이 필요합니다.');
    }
    const plan = prepareFamilyTimeline(spec, resolvedPhotos);
    if (plan.pendingPhotos.length && !allowMissingOriginals) {
      throw new Error('가족 연대기에 연결할 사진 원본을 먼저 확인해 주세요.');
    }
    target.overrides = { ...target.overrides, pageBackgroundColor: plan.backgroundColor };
    project.book.elementsByPage[target.id] = plan.elements;
    return target;
  }


  // Page-relative month text is shared by editor, customer runtime and print adapter.
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const monthFormats = Object.freeze({
    'month-ko': (m)=>m+'월',
    'month-2': (m)=>String(m).padStart(2,'0'),
    'month-number': (m)=>String(m),
    'month-en-short': (m)=>monthNames[m-1].slice(0,3).toUpperCase(),
    'month-en-long': (m)=>monthNames[m-1].toUpperCase(),
    'month-en-title': (m)=>monthNames[m-1],
    'month-en-short-title': (m)=>monthNames[m-1].slice(0,3),
    'month-number-en': (m)=>m+' '+monthNames[m-1].slice(0,3).toUpperCase(),
    'month-2-en-short': (m)=>String(m).padStart(2,'0')+' '+monthNames[m-1].slice(0,3).toUpperCase(),
    'month-2-en-long': (m)=>String(m).padStart(2,'0')+' '+monthNames[m-1].toUpperCase(),
    'month-2-en-title': (m)=>String(m).padStart(2,'0')+' '+monthNames[m-1],
    'month-2-ko': (m)=>String(m).padStart(2,'0')+' '+m+'월',
    'month-2-ko-tight': (m)=>String(m).padStart(2,'0')+m+'월',
    'month-ko-record': (m)=>m+'월 기록표',
    'year-month-ko': (m,y)=>y+'년 '+m+'월',
    'year-month-ko-title': (m,y)=>y+'년 '+m+'월 · 제목'
  });
  const monthTextFormats = Object.freeze(Object.keys(monthFormats));
  function isPageMonthBinding(binding){return binding==='calendar.currentMonth'||binding==='calendar.month'}
  function schedulerYearText(element,settings={}){
    const fallback=String(element?.content??element?.value??'');
    if(element?.binding!=='calendar.year'||element.bindingEnabled===false)return fallback;
    const year=Number(settings.year);
    if(!Number.isInteger(year)||year<1)return fallback;
    const title=fallback.replace(/^\d{4}\s*[·・]\s*/,'').replace(/^\d{4}$/,'').trim()||element.schedulerHeadingTitle||'';
    return title?year+' · '+title:String(year);
  }
  function pageMonthText(element,page,settings={}){
    const legacy=element.binding==='calendar.month';
    const month=Number(page?.calendarMonth??(legacy?settings.startMonth:undefined));
    const year=Number(page?.calendarYear??(legacy?settings.year:undefined));
    const fallback=String(element.content??element.value??'');
    if(element.bindingEnabled===false||!Number.isInteger(month)||month<1||month>12)return fallback;
    const format=monthFormats[element.format]||monthFormats[legacy?'month-ko':'month-number'];
    if(['year-month-ko','year-month-ko-title'].includes(element.format)&&(!Number.isInteger(year)||year<1))return fallback;
    if(element.format==='year-month-ko-title')return year+'년 '+month+'월 · '+(fallback.replace(/^\d{4}년 \d{1,2}월 · /,'')||'제목');
    return format(month,year);
  }
  function inferPageMonthFormat(content,month,year){
    const m=Number(month),y=Number(year);
    if(!Number.isInteger(m)||m<1||m>12)return null;
    return monthTextFormats.find(key=>key!=='year-month-ko-title'&&(!['year-month-ko','year-month-ko-title'].includes(key)||Number.isInteger(y)&&y>0)&&monthFormats[key](m,y)===String(content))??null;
  }
  function monthLabelFields(role,content,source,target,year){
    if(!['monthly-front','monthly-back'].includes(target.role)||!['month-label','planner-month'].includes(role))return {};
    const format=inferPageMonthFormat(content,source.month??target.calendarMonth,year);
    return format?{binding:'calendar.currentMonth',format,bindingEnabled:true}:{};
  }

  // Keep existing text styling and user-authored copy when the calendar period moves.
  function syncImportedThemePeriod(previous, rebuilt) {
    if (!previous.template?.themeSource) return;
    const oldStart = Number(previous.book.pageInstances.find(page=>page.role==='monthly-front')?.calendarMonth ?? previous.settings.startMonth);
    const newStart = Number(rebuilt.settings.startMonth);
    if (oldStart === newStart) return;
    const indexes = new Map();
    const oldByRole = new Map();
    for (const page of previous.book.pageInstances) {
      if (!oldByRole.has(page.role)) oldByRole.set(page.role, []);
      oldByRole.get(page.role).push(page);
    }
    const monthName = month => new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'})
      .format(new Date(Date.UTC(2000,month-1,1)));
    const pad = month => String(month).padStart(2,'0');
    for (const page of rebuilt.book.pageInstances) {
      const index = indexes.get(page.role) ?? 0;
      const oldPage = oldByRole.get(page.role)?.[index];
      indexes.set(page.role,index+1);
      for (const element of rebuilt.book.elementsByPage[page.id] ?? []) {
        if ((element.type === 'year-calendar'||element.type==='event-list'&&element.role==='annual-scheduler'||element.type==='memo'&&element.memoLayout==='yearly-grid') && element.themeOrigin && Number(element.startMonth) === oldStart) {
          element.startMonth = newStart;
        }
        const oldMonth=oldPage?.calendarMonth, month=page.calendarMonth;
        if (isPageMonthBinding(element.binding) || element.bindingEnabled===false || !oldMonth || !month || element.type !== 'text' || !['month-label','planner-month'].includes(element.role)) continue;
        const forms = [
          m=>pad(m)+' '+monthName(m).toUpperCase(),
          m=>pad(m)+' '+monthName(m),
          m=>pad(m)+' '+String(m)+'월',
          m=>pad(m)+String(m)+'월',
          m=>monthName(m).toUpperCase(),
          m=>String(m)+'월 기록표',
          m=>String(m)+'월'
        ];
        const format = forms.find(render=>render(oldMonth)===element.content);
        if (format) element.content = format(month);
      }
    }
  }

  // A regular 12-month scheduler can be represented by the existing annual
  // event-list widget with the shared lined-grid layout. Non-regular geometry
  // stays editable as authored parts rather than silently losing custom layout.
  function matchLinedAnnual(source, startMonth) {
    if(source.arrangement!=='scheduler')return null;
    const objects=source.editorObjects??[],frames=objects.filter(o=>o.role==='scheduler-frame');
    const headings=objects.filter(o=>o.role==='scheduler-heading'),entries=objects.filter(o=>o.role==='schedule-entry'),notes=objects.filter(o=>o.role==='scheduler-card');
    if(frames.length!==12||headings.length!==12||!entries.length)return null;
    const all=[...frames,...headings,...entries,...notes];
    const completelyUnmeasured=all.every(object=>!themeBounds(object));
    if(completelyUnmeasured){
      const columns=Math.min(6,Math.max(2,Number(source.composition?.columns)||4));
      const counts=Array.from({length:12},(_,i)=>entries.filter(o=>o.month===i+1).length);
      if(!counts[0]||counts[0]>12||counts.some(n=>n!==counts[0])||new Set(frames.map(o=>Number(o.slotId?.split('.').at(-1)))).size!==12||
        Array.from({length:12},(_,i)=>i+1).some(m=>!frames.some(o=>Number(o.slotId?.split('.').at(-1))===m)||headings.filter(o=>o.month===m).length!==1||notes.filter(o=>o.month===m).length>1))return null;
      return {sourceIds:all.map(o=>o.slotId),bounds:[4,15,92,79],columns,startMonth,unmeasured:true,style:{
        scheduleRowsPerMonth:counts[0],scheduleMonthNotes:Object.fromEntries(notes.map(o=>[o.month,o.text??''])),
        monthLabelStyle:'number-en',titleSize:18,noteSize:13,fontSize:13,titleColor:source.style?.accent??source.style?.ink??'#292524',
        color:source.style?.ink??'#292524',lineColor:'#cbd4c8'}};
    }
    const frameByMonth=new Map(frames.map(o=>[Number(o.slotId?.split('.').at(-1)),themeBounds(o)]));
    if(frameByMonth.size!==12||Array.from({length:12},(_,i)=>i+1).some(m=>!frameByMonth.get(m)))return null;
    const inside=(o,f)=>{const b=themeBounds(o);return b&&b[0]>=f[0]-1.5&&b[1]>=f[1]-1.5&&b[0]+b[2]<=f[0]+f[2]+1.5&&b[1]+b[3]<=f[1]+f[3]+1.5;};
    const month=m=>[...headings,...entries,...notes].filter(o=>o.month===m);
    const counts=Array.from({length:12},(_,i)=>entries.filter(o=>o.month===i+1).length);
    if(!counts[0]||counts[0]>12||counts.some(n=>n!==counts[0]))return null;
    if(Array.from({length:12},(_,i)=>i+1).some(m=>headings.filter(o=>o.month===m).length!==1||notes.filter(o=>o.month===m).length>1||month(m).some(o=>!inside(o,frameByMonth.get(m)))))return null;
    const f=[...frameByMonth.values()],x=Math.min(...f.map(b=>b[0])),y=Math.min(...f.map(b=>b[1])),right=Math.max(...f.map(b=>b[0]+b[2])),bottom=Math.max(...f.map(b=>b[1]+b[3]));
    const columns=Math.min(6,Math.max(2,Number(source.composition?.columns)||4));
    const rows=Math.ceil(12/columns),cw=(right-x)/columns,ch=(bottom-y)/rows;
    if(f.some(b=>Math.abs(b[2]-f[0][2])>2||Math.abs(b[3]-f[0][3])>2||Math.abs((b[0]-x)/cw-Math.round((b[0]-x)/cw))>.16||Math.abs((b[1]-y)/ch-Math.round((b[1]-y)/ch))>.16))return null;
    const heading=headings[0],note=notes[0],fontSize=o=>Number(o?.textStyle?.sizeCqw)>0?Number(o.textStyle.sizeCqw)*10:undefined;
    const sourceIds=[...frames,...headings,...entries,...notes].map(o=>o.slotId);
    return {sourceIds,bounds:[x,y,right-x,bottom-y],columns,style:{
      scheduleRowsPerMonth:counts[0],scheduleMonthNotes:Object.fromEntries(notes.map(o=>[o.month,o.text??''])),
      monthLabelStyle:'number-en',titleSize:fontSize(heading)||18,noteSize:fontSize(note)||13,fontSize:fontSize(note)||13,
      fontFamily:heading.textStyle?.family||note?.textStyle?.family||'',titleColor:heading.textStyle?.color||source.style?.ink||'#292524',
      color:note?.textStyle?.color||source.style?.ink||'#292524',lineColor:'#cbd4c8'
    },startMonth};
  }

  // Only authored TC photo slots qualify; a frame alone does not establish intent.
  const THEME_PHOTO_PURPOSE='user-replaceable-photo';
  const themePhotoRoles=new Set(['photo','photos','image','images','monthly-image','monthly-image-secondary','monthly-image-tertiary','cover-photo']);
  function themePhotoProtected(item) {
    const role=String(item?.role||'');
    return item?.type!=='image-frame'||item.locked===true||item.selectable===false||item.visible===false||
      item.productionObject||/background|decoration|symbol|school-/i.test(role)||
      item.graphicSource?.pdfSource||item.backgroundPresetId||item.metadata?.isBackground||
      /^(school\.|calendar\.monthlyImages\.)/.test(item.image?.binding||item.binding||'')||
      item.customerEditingRestrictions?.replaceImage===false||item.themeOrigin?.mediaPurpose==='template-artwork';
  }
  function themePhotoIntent(item,sourceObject) {
    if(themePhotoProtected(item))return false;
    if(sourceObject?.mediaPurpose==='template-artwork')return false;
    if(sourceObject?.mediaPurpose===THEME_PHOTO_PURPOSE)return true;
    if(sourceObject&&sourceObject.type==='image-frame'&&(themePhotoRoles.has(sourceObject.role)||sourceObject.role==='art'))return true;
    return themePhotoRoles.has(item.role)||item.themeOrigin?.mediaPurpose===THEME_PHOTO_PURPOSE||
      (item.role==='scheduler-layout'&&/\.photo$/.test(item.id||''));
  }
  function enableThemePhoto(item) {
    item.mediaPurpose=THEME_PHOTO_PURPOSE;
    item.replacementPolicy='replace-source-preserve-frame';
    item.userReplaceable=true;
    item.replaceable=true;
    item.permissions={...item.permissions,replaceImage:true,imageFit:item.customerEditingRestrictions?.imageFit!==false};
    item.themeOrigin={...item.themeOrigin,mediaPurpose:THEME_PHOTO_PURPOSE};
  }
  function markThemePhotoAuthorChoice(project,item) {
    // An author can explicitly opt an ambiguous legacy frame (e.g. cover art) into photo replacement.
    if(!project?.template?.themeSource||!item?.themeOrigin?.slotId||themePhotoProtected(item)||item.permissions?.replaceImage!==true)return false;
    enableThemePhoto(item);
    return true;
  }
  function themePhotoRepairCandidates(project) {
    if(!project?.template?.themeSource||project.productionCorrection)return [];
    const result=[];
    const collect=(items,scope,key)=>{
      for(const item of items||[]){
        if(!item?.themeOrigin?.slotId||!themePhotoIntent(item))continue;
        if(item.themeOrigin.mediaPurpose===THEME_PHOTO_PURPOSE)continue; // preserve subsequent manual choices
        if(item.permissions?.replaceImage===true&&item.mediaPurpose===THEME_PHOTO_PURPOSE)continue;
        result.push({scope,key,item});
      }
    };
    for(const [key,items] of Object.entries(project.book.elementsByPage||{}))collect(items,'page',key);
    for(const [key,items] of Object.entries(project.template.masterElements||{}))collect(items,'master',key);
    return result;
  }
  function repairThemePhotoRights(project) {
    const candidates=themePhotoRepairCandidates(project);
    for(const {item} of candidates)enableThemePhoto(item);
    return candidates.length;
  }
  function applyImportedThemePhotoRights(project,mapping) {
    for(const {source,target} of mapping){
      const objects=new Map((source.editorObjects||[]).map(object=>[object.slotId,object]));
      for(const item of project.book.elementsByPage[target.id]||[]){
        if(!item.themeOrigin?.slotId)continue;
        if(themePhotoIntent(item,objects.get(item.themeOrigin.slotId)))enableThemePhoto(item);
        else if(item.type==='image-frame'&&objects.get(item.themeOrigin.slotId)?.mediaPurpose==='template-artwork')
          item.themeOrigin.mediaPurpose='template-artwork';
      }
    }
  }

  function createThemeDeskDraft(design, options, dependencies, resolvedPhotos = {}, { allowMissingOriginals = false } = {}) {
    const spec = design?.design_spec;
    const year = Number(design?.year ?? spec?.canvas?.year);
    const startMonth = Number(design?.start_month ?? spec?.canvas?.startMonth ?? 1);
    if (!Number.isInteger(year) || year < 1900 || year > 2100 ||
        !Number.isInteger(startMonth) || startMonth < 1 || startMonth > 12) {
      throw new RangeError('시안의 연도와 시작월을 확인해 주세요.');
    }
    const draft = createProject({ ...options, year, startMonth, type: 'desk',
      template: 'minimal', frontInsertCount: 0, rearInsertCount: 0 }, dependencies);
    draft.template.id = `tpl-${root.crypto.randomUUID()}`;
    const mapping = mapDeskThemePages(draft, spec);
    const timeline = spec.pages.find(page=>page.pageRole==='inside-front')?.arrangement==='family-timeline';
    if(timeline) applyFamilyTimeline(draft, spec, resolvedPhotos, { allowMissingOriginals });
    draft.template.metadata = { name: design.title, description: design.description ?? '',
      edition: year, isStandard: false, state: 'draft' };
    draft.template.themeSource = { setId: design.set_id, schemaVersion: spec.schemaVersion };
    const months = draft.book.pageInstances.filter(page => page.role === 'monthly-front');
    draft.template.masters.calendar.calendarRegion = mapping.some(({ source }) =>
      source.pageRole === 'month-front' && source.slots.some(slot => slot.role === 'memo'))
      ? { x: 4, y: 13, width: 60, height: 82 } : { x: 4, y: 13, width: 92, height: 82 };

    const gridBounds = mapping.filter(({ target }) => target.role === 'monthly-front').map(({ source }) =>
      themeBounds(source.editorObjects?.find(object => object.type === 'calendar-grid')));
    const commonGrid = gridBounds[0];
    if (commonGrid && gridBounds.every(bounds => bounds?.every((value, index) => Math.abs(value - commonGrid[index]) < 0.01))) {
      const [x, y, width, height] = commonGrid;
      draft.template.masters.calendar.calendarRegion = { x, y, width, height };
    }

    const numberPage=mapping.find(({source})=>source.arrangement==='number-month')?.source;
    if(numberPage){
      const calendar=draft.template.masters.calendar;
      const bounds=role=>numberPage.editorObjects?.find(object=>object.role===role)?.bounds;
      calendar.design={...calendar.design,gridStyle:'number-led',monthTitleStyle:'english-month',monthTitleAlign:'center'};
      calendar.calendarOverrides={...calendar.calendarOverrides,gridStyle:'number-led',monthTitleStyle:'english-month',monthTitleAlign:'center'};
      if(bounds('calendar'))calendar.calendarRegion={...bounds('calendar')};
      calendar.calendarLayout={...calendar.calendarLayout,monthTitle:{
        frame:{...(bounds('month-label')??{x:8,y:4,width:84,height:24})},
        style:{composition:'english',englishFormat:'short',englishSize:200,fontWeight:900,align:'center'}
      }};
      draft.settings.showAdjacentMiniCalendars=false;
    }
    const warnings = [];
    for (const { source, target } of mapping) {
      if (timeline && target.role === 'cover-back') continue;
      if(/^#[a-f0-9]{6}$/i.test(source.style?.interior?.weekdayFill??''))
        target.overrides.themeWeekdayFill=source.style.interior.weekdayFill;
      const interiorPaper=source.style?.interior&&source.style?.background?.color;
      const backgroundCss=source.style?.background?.css??(/^#[a-f0-9]{6}$/i.test(interiorPaper??'')?interiorPaper:null);
      if(typeof backgroundCss==='string'&&backgroundCss.length<2048&&/^[a-z0-9 ,.()%#/+\-]+$/i.test(backgroundCss)&&!/url\s*\(/i.test(backgroundCss))
        target.overrides.themeBackgroundCss=backgroundCss;
      const schedulerId=source.composition?.schedulerLayout;
      if(schedulerId&&root.SchedulerLayouts?.get(schedulerId,root.ACDLSchedulerTemplateLayouts?.roleFor(target))){
        const plan=root.ACDLSchedulerTemplateLayouts.apply(draft,target,schedulerId,resolvedPhotos,source);
        target.schedulerMatch=plan.match;
        const native=draft.book.elementsByPage[target.id];
        const used=new Set(native.flatMap(element=>element.themeOrigin?.sourceIds??[element.themeOrigin?.slotId]));
        // Page-level artwork is not part of the scheduler widget itself.
        // Preserve every supported independent ornament instead of dropping it.
        for(const object of source.editorObjects??[]){
          if(used.has(object.slotId)||object.slotId?.includes('.'+schedulerId+'.'))continue;
          const b=themeBounds(object);if(!b)continue;
          const [x,y,width,height]=b,id=`theme.${target.id}.extra.${object.slotId}`;
          const common={id,x,y,width,height,role:object.role,themeOrigin:{slotId:object.slotId,placement:'transferred'}};
          if(object.type==='shape'){
            const values=themeShapeValues(object);
            if(values)native.push({...common,type:'shape',...values});
          }else if(['image','image-frame'].includes(object.type)){
            const asset=resolvedPhotos[object.slotId],background=object.role==='cover-background';
            const fit=object.fit==='contain'?'contain':'cover';
            if(background&&!asset?.src)continue;
            native.push({...common,type:background||object.role==='page-decoration'?'image':'image-frame',
              role:background?'graphic-library-background':object.role,zIndex:background?-2:object.zIndex??native.length+1,
              fit,image:{fit,...(asset?.src?{src:asset.src}:{})},themeAssetStatus:asset?.src?(asset.status??'original'):(object.assetMode==='empty-frame'?'empty-frame':'unresolved')});
          }else if(object.type==='text'&&object.text){
            native.push({...common,type:'text',zIndex:object.zIndex??native.length+1,content:object.text,style:{padding:0,fontSize:(object.textStyle?.sizeCqw??2.2)*10,fontReferenceWidthPx:1000,verticalAlign:'middle',color:object.textStyle?.color??source.style?.ink,fontFamily:object.textStyle?.family,fontWeight:object.textStyle?.weight,textAlign:object.textStyle?.align}});
          }
        }
        for(const slot of [...source.slots,...(source.editorObjects??[]).filter(object=>!source.slots.some(slot=>slot.slotId===object.slotId))].filter(slot=>['image','image-frame','illustration'].includes(slot.type)&&(slot.previewBindings?.length||slot.assetRefs?.length))){
          const asset=resolvedPhotos[slot.slotId];
          if(!asset?.src||asset.status==='preview')warnings.push({pageIndex:source.pageIndex,slotId:slot.slotId});
        }
        if(source.style?.background?.color)target.overrides.pageBackgroundColor=source.style.background.color;
        continue;
      }
      const lined=matchLinedAnnual(source,startMonth);
      if(schedulerId)target.schedulerMatch={status:"missing",note:"표준 스케줄러 ID를 지원하지 않습니다 · 개별 전달 개체 확인 필요"};
      if(!schedulerId&&source.arrangement==="scheduler")target.schedulerMatch=lined?{status:"review",style:"schedule-lined-grid",note:lined.unmeasured?"시안 좌표 미전달 · 12개월 표준 일정 격자로 복원":"월별 일정·메모 밑줄형으로 통합 · 개별 위치 대신 공통 격자 사용"}:{status:"review",note:"표준 밑줄형과 배치가 달라 기존 개별 개체 유지"};
      const elements = [];
      const add = (type, role, bounds, values = {}) => elements.push({
        id: `theme.${target.id}.${elements.length + 1}`, type, role, zIndex: elements.length + 1,
        x: bounds[0], y: bounds[1], width: bounds[2], height: bounds[3], ...values
      });
      const text = (role, content, bounds, style = {}, fields = {}) => add('text', role, bounds, {
        ...fields,
        content: String(content), style: { padding: 0, fontSize: 22, fontReferenceWidthPx: 1000,
          color: source.style?.ink ?? '#292524', verticalAlign: 'middle', ...style }
      });
      const slots = source.slots;
      const objects = new Map((source.editorObjects ?? []).map(object => [object.slotId, object]));
      for(const {object,bounds,values} of themeShapes(source)){
        if(lined?.sourceIds.includes(object.slotId))continue;
        add('shape',object.role,bounds,values);
      }
      const columns = Math.min(6, Math.max(2, Number(source.composition?.columns) || 4));
      const cardWidth = 92 / columns;
      const cardHeight = 79 / Math.ceil(12 / columns);
      const cardX = index => 4 + index % columns * cardWidth;
      const cardY = index => 15 + Math.floor(index / columns) * cardHeight;
      const positioned = slot => [slot.xPct, slot.yPct, slot.wPct ?? slot.widthPct, slot.hPct];
      const boundsFor = (slot, fallback) => themeBounds(objects.get(slot.slotId)) ??
        (positioned(slot).every(Number.isFinite) ? positioned(slot) : fallback);
      const origin = slot => slot ? {...(["monthly-front","monthly-back"].includes(target.role)&&/^p\d+\./.test(slot.slotId)?{monthlyObjectKey:"theme:"+slot.slotId.replace(/^p\d+\./,"")}:{}),themeOrigin:{slotId:slot.slotId,
        placement:themeBounds(objects.get(slot.slotId))?'transferred':'fallback',
        valueSource:objects.get(slot.slotId)?.valueSource}} : {};
      const deliveredImages=(source.editorObjects??[]).filter(object=>['image','image-frame'].includes(object.type));
      const images=deliveredImages.length ? deliveredImages : slots.filter(slot=>slot.type==='image'||slot.role==='art');
      const imageSide = source.composition?.imageSide === 'right';
      const stacked = source.arrangement === 'rows';
      images.forEach((slot, index) => {
        const asset = Object.hasOwn(resolvedPhotos, slot.slotId) ? resolvedPhotos[slot.slotId] : null;
        const original = asset?.src;
        if ((!original || asset?.status==='preview') && (slot.assetRefs??slot.previewBindings)?.some(binding => binding.assetId)) {
          warnings.push({ pageIndex: source.pageIndex, slotId: slot.slotId });
        }
        const fallback = target.role === 'monthly-front' ? [68, 54, 28, 38]
          : stacked ? [4 + index * 92 / images.length, 7, 88 / images.length, 68]
          : [imageSide ? 46 : 4, 8 + index * 80 / images.length, 50, 76 / images.length];
        const fit = (slot.fit??asset?.fit) === 'contain' ? 'contain' : 'cover';
        const isBackground=slot.role==='cover-background';
        if(isBackground && !original)return;
        add(isBackground||slot.role==='page-decoration'?'image':'image-frame',isBackground?'graphic-library-background':slot.role,boundsFor(slot,fallback),{
          ...origin(slot),...(isBackground?{zIndex:0}:{}),fit,
          themeAssetStatus:original?(asset.status??'original'):(slot.assetMode==='empty-frame'?'empty-frame':'unresolved'),image: { ...(original ? { src: original } : {}), fit, focalPoint: { x: 0.5, y: 0.5 } }
        });
      });
      if (target.role === 'monthly-back' && source.arrangement === 'monthly-planner') {
        if(!slots.some(slot=>slot.role==='month-label'))text('planner-month', `${target.calendarMonth}월`, [4, 4, 24, 9], { fontSize: 30, fontWeight: 700 }, {binding:'calendar.currentMonth',format:'month-ko',bindingEnabled:true,monthlyObjectKey:'theme:month-label'});
        const schedule = slots.find(slot => slot.role === 'events');
        add('monthly-schedule', 'monthly-schedule', schedule ? boundsFor(schedule,[4,17,45,68]) : [4,17,45,68],
          { title:'이달의 일정',maxItems:10,...origin(schedule) });
      }
      if (source.arrangement === 'annual') {
        const annual=slots.find(slot=>slot.role==='monthly-calendars');
        add('year-calendar', 'year-calendar', annual?boundsFor(annual,[4,8,92,87]):[4,8,92,87], { columns: source.composition?.columns ?? 4,
          startMonth, monthCount: 12, rowsMode: 'inherit', showWeekdayHeader: true, ...origin(annual) });
      }
      if(lined){
        add('event-list','annual-scheduler',lined.bounds,{binding:'calendar.events',displayMode:'year-by-month',scheduleLayoutType:'schedule-lined-grid',startMonth:lined.startMonth,monthCount:12,columns:lined.columns,hideTitle:true,style:lined.style,themeOrigin:{sourceIds:lined.sourceIds,placement:'standard-style'}});
      }else if (['scheduler', 'scheduler-layout'].includes(source.arrangement)) {
        const entries=[...objects.values()].filter(object=>object.role==='schedule-entry'&&themeBounds(object)&&
          Number.isInteger(object.month)&&Number.isInteger(object.entry));
        for(const entry of entries)add('monthly-schedule','schedule-entry',themeBounds(entry),{
          ...origin(entry),scheduleMonth:entry.month,scheduleEntry:entry.entry,maxItems:1,hideTitle:true,showEmptyMessage:false
        });
        months.forEach((page, index) => {
          const x = cardX(index);
          const y = cardY(index);
          if(!slots.some(slot=>slot.role==='scheduler-heading'&&slot.month===page.calendarMonth&&themeBounds(objects.get(slot.slotId))))text('scheduler-month', `${page.calendarMonth}월`, [x, y, cardWidth - 1, cardHeight * 0.22], { fontWeight: 700 });
          if(!entries.some(entry=>entry.month===page.calendarMonth))add('memo', 'scheduler-memo', [x, y + cardHeight * 0.48, cardWidth - 1, cardHeight * 0.48],
            { memoLayout: 'lines', title: '', lineCount: 3 });
        });
      }
      for(const memoSlot of slots.filter(slot=>slot.type==='memo')){
        if(memoSlot.role==='month-writing-grid'){
          add('memo',memoSlot.role,boundsFor(memoSlot,[3,19,94,77]),{
            memoLayout:memoSlot.memoLayout,habitRows:memoSlot.habitRows,hideTitle:true,...origin(memoSlot)
          });
          if(!slots.some(slot=>slot.role==='month-label')){
            const title=memoSlot.memoLayout==='habit-tracker'?`${target.calendarMonth}월 기록표`:
              new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(target.calendarYear,target.calendarMonth-1,1))).toUpperCase();
            text('month-label',title,[4,4,26,10],{fontSize:35,fontWeight:700},{binding:'calendar.currentMonth',format:memoSlot.memoLayout==='habit-tracker'?'month-ko-record':'month-en-long',bindingEnabled:true,monthlyObjectKey:'theme:month-label'});
          }
          continue;
        }
        const fallback=target.role==='monthly-front'?[68,28,28,images.length?24:64]:[imageSide?4:54,27,42,65];
        const bounds=boundsFor(memoSlot,fallback);
        if(memoSlot.role==='planner-note'){
          const [x,y,w,h]=bounds;
          add('shape','planner-panel',bounds,{shapeType:'rect',style:{fill:memoSlot.style?.backgroundColor??'#ffffff',stroke:'#d7dce5',strokeWidth:.5}});
          const band=Math.min(4,h/4);
          text('planner-panel-title',memoSlot.title,[x+.8,y+.3,w-1.6,band],{fontSize:15,fontWeight:650});
          if(/\.day\./.test(memoSlot.slotId))add('shape','planner-weekday-rule',[x+.8,y+band+.3,w-1.6,.2],{shapeType:'rect',style:{fill:'#cbd4c8'}});
          add('memo','memo',[x+.6,y+band+.6,w-1.2,h-band-1.2],{memoLayout:'lines',hideTitle:true,lineCount:memoSlot.lines,...origin(memoSlot)});
          continue;
        }
        const received=objects.get(memoSlot.slotId);
        const lines=received?.lines??memoSlot.lines;
        add('memo','memo',bounds,{memoLayout:'lines',title:'',hideTitle:Number.isInteger(lines),lineCount:lines??6,style:themeMemoPaint(received?.themeMemo),
          ...origin(memoSlot)});
      }
      const strip = slots.find(slot => slot.role === 'date-strip');
      if (strip) {
        const display = objects.get(strip.slotId)?.settings;
        add('month-date-strip','month-date-strip',boundsFor(strip,[4,82,92,12]),{
          monthSource:'page', showDate:display?.showDate ?? true, showWeekday:display?.showWeekday ?? true,
          ...origin(strip)
        });
      }
      const minis=(source.editorObjects??[]).filter(object=>object.type==='mini-calendar');
      const miniTypes={'-1':'mini-calendar-prev',0:'mini-calendar',1:'mini-calendar-next'};
      for(const mini of minis){
        const type=miniTypes[mini.monthOffset??0];
        const bounds=themeBounds(mini);
        if(type&&bounds)add(type,type,bounds,origin(mini));
      }
      if(target.role==='monthly-front'&&slots.some(slot=>slot.role==='adjacent-months')){
        for(const [offset,type,bounds] of [[-1,'mini-calendar-prev',[68,57,13,30]],[1,'mini-calendar-next',[83,57,13,30]]]){
          const sourceMini=minis.find(mini=>mini.monthOffset===offset);
          if(sourceMini&&themeBounds(sourceMini))continue;
          add(type,type,bounds,sourceMini?origin(sourceMini):{});
        }
      }
      const textSlots=target.role==='cover-front'&&(source.editorObjects??[]).some(object=>object.role==='year'&&object.type==='text')
        ? source.editorObjects.filter(object=>object.type==='text') : slots.filter(slot=>slot.type==='text'||slot.role==='year');
      textSlots.forEach(slot => {
        if(lined?.sourceIds.includes(slot.slotId))return;
        if(source.arrangement==='number-month'&&['month-label','month-watermark'].includes(slot.role))return;
        if(slot.role==='scheduler-heading'&&!themeBounds(objects.get(slot.slotId)))return;
        if (slot.role === 'scheduler-card') {
          const index = months.findIndex(page => page.calendarMonth === slot.month);
          if (index < 0) return;
          text(slot.role, slot.defaultText ?? '', boundsFor(slot,[cardX(index), cardY(index) + cardHeight * 0.23,
            cardWidth - 1, cardHeight * 0.24]), { fontSize: 13 },origin(slot));
          return;
        }
        const object = objects.get(slot.slotId);
        const boundYear = object?.valueSource === 'template-year' || slot.role === 'year';
        const content = boundYear ? year : object?.text ?? slot.defaultText ?? slot.previewText;
        if (!content) return;
        const fallback = slot.role === 'year' ? [5, 8, 90, 15]
          : target.role === 'monthly-front' ? [68, 13, 28, 12]
          : target.role === 'monthly-back' && (['rows','monthly-planner'].includes(source.arrangement)||slot.role==='month-heading') ? [28,4,58,10]
          : target.role === 'monthly-back' ? [imageSide ? 4 : 54, 16, 42, 10]
          : [5, slot.role === 'page-heading' ? 4 : 73, 90, 10];
        const bounds = boundsFor(slot, fallback);
        const fontSize = (slot.textStyle?.sizeCqw ?? (slot.role === 'year' ? 5 : 2.2)) * 10;
        if (target.role === 'cover-front' && slot.role === 'year' && source.coverYearFormat === 'year-calendar' && !textSlots.some(item=>item.role==='calendar-label')) {
          const [x, y, width, height] = bounds;
          text('year', content, [x, y, width, height * 0.72], { fontSize, fontWeight: 700 }, {binding:'calendar.year',...origin(slot)});
          text('year-calendar-label', 'CALENDAR', [x, y + height * 0.72, width, height * 0.28],
            { fontSize: fontSize * 0.32, fontWeight: 600 });
          return;
        }
        text(slot.role, content, bounds, {
          fontSize,
          fontWeight: slot.textStyle?.weight ?? 500, textAlign: slot.textStyle?.align ?? 'left',
          ...(slot.textStyle?.color?{color:slot.textStyle.color}:{}),
          ...(slot.textStyle?.family ? { fontFamily: slot.textStyle.family } : {}),
          ...(Number.isFinite(slot.textStyle?.lineHeight)?{lineHeight:slot.textStyle.lineHeight}:{}),
          ...(Number.isFinite(slot.textStyle?.letterSpacing)?{letterSpacingEm:slot.textStyle.letterSpacing}:{}),
          ...(slot.textStyle?.onPhoto?{themeOnPhoto:true}:{}),
          ...(['month-label','calendar-label'].includes(slot.role)?{whiteSpace:'nowrap'}:{})
        }, {...origin(slot), ...(boundYear ? {binding:'calendar.year'} : monthLabelFields(slot.role,content,source,target,year)),...(slot.yearStyle?{themeYearStyle:{...slot.yearStyle}}:{}),...(slot.yearArtwork?{themeYearArtwork:slot.yearArtwork}:{})});
      });
      if (source.style?.background?.color) target.overrides.pageBackgroundColor = source.style.background.color;
      draft.book.elementsByPage[target.id] = elements;
    }
    if(timeline){
      const reverse=draft.book.pageInstances.find(page=>page.role==='cover-back');
      for(const element of draft.book.elementsByPage[reverse.id]??[]){
        if(['preview','unresolved'].includes(element.themeAssetStatus))warnings.push({pageIndex:2,slotId:element.themeOrigin.slotId});
      }
    }
    // Only new TC specifications explicitly opt into the shared month theme.
    // A prior imported project or old specification keeps its authored literal colors.
    const themeMonths=new Map(),validColor=value=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value);
    for(const {source,target} of mapping){
      if(!source.monthlyColorTheme||!['monthly-front','monthly-back'].includes(target.role))continue;
      const key=target.monthKey||`${target.calendarYear}-${String(target.calendarMonth).padStart(2,'0')}`;
      const entry=themeMonths.get(key)||{monthKey:key,tokens:{}};
      const t=source.monthlyColorTheme,front=target.role==='monthly-front';
      if(validColor(t.accent))entry.tokens[front?'primary':'accent']=t.accent;
      if(validColor(t.background)&&(front? !entry.tokens.background:true))entry.tokens.background=t.background;
      themeMonths.set(key,entry);
    }
    for(const entry of themeMonths.values()){
      draft.book.monthlyStyleOverrides||=[];
      const old=draft.book.monthlyStyleOverrides.find(x=>x.monthKey===entry.monthKey);
      if(old)old.tokens={...old.tokens,...entry.tokens};else draft.book.monthlyStyleOverrides.push(entry);
    }
    for(const {source,target} of mapping){
      if(!source.monthlyColorTheme)continue;
      const key=target.monthKey||`${target.calendarYear}-${String(target.calendarMonth).padStart(2,'0')}`,tokens=themeMonths.get(key)?.tokens||{};
      const objects=new Map([...(source.slots||[]),...(source.editorObjects||[])].map(o=>[o.slotId,o]));
      for(const item of draft.book.elementsByPage[target.id]||[]){
        const o=objects.get(item.themeOrigin?.slotId),links=o?.style?.monthlyColorLinks||o?.textStyle?.monthlyColorLinks;
        if(!links||!item.style)continue;
        // Do not change the generated appearance if front/back use different tints.
        for(const [property,token] of Object.entries(links)){
          if(!['color','fill','stroke'].includes(property)||!validColor(tokens[token])||tokens[token].toLowerCase()!==String(item.style[property]).toLowerCase())continue;
          item.style.monthlyColorLinks={...item.style.monthlyColorLinks,[property]:token};
        }
      }
    }
    applyImportedThemePhotoRights(draft,mapping);
    if (warnings.length) draft.template.themeSource.assetWarnings=warnings;
    if (warnings.length && !allowMissingOriginals) throw new Error('시안 사진 원본을 먼저 확인해 주세요.');
    return draft;
  }

  // A source slot can generate several objects. Validate the native calendar or
  // memo among them, rather than counting a decorative object as a match.
  function reviewThemeImportRule(source, matches) {
    if(source.type==='text'&&source.role==='month-label'&&matches.length){
      const native=matches.find(object=>object.type==='text'&&isPageMonthBinding(object.binding));
      return {expectedType:'text',status:native?'matched':'review',notes:native?[]:['월 표시 형식 자동 매칭 불가 · 고정 텍스트 유지, 월 데이터 연결 확인 필요']};
    }
    let expectedType;
    switch(source.type) {
      case 'shape': expectedType='shape'; break;
      case 'calendar-grid': expectedType='calendar-grid'; break;
      case 'month-date-strip': expectedType='month-date-strip'; break;
      case 'memo': expectedType='memo'; break;
      case 'mini-calendar':
        expectedType=({'-1':'mini-calendar-prev',0:'mini-calendar',1:'mini-calendar-next'})[source.monthOffset??0];
        break;
      default: return null;
    }
    const native=matches.find(object=>object.type===expectedType);
    const notes=[];
    if(expectedType==='shape'&&!themeShapeValues(source))
      notes.push('TE 대응 도형 없음 · '+source.shapeType);
    if(native){
      if(expectedType==='calendar-grid'&&themeBounds(source)&&
        !themeBounds(source).every((value,index)=>Math.abs(value-themeBounds(native)?.[index])<0.01))
        notes.push('격자 위치·크기 매칭 없음 · TE 공통 월력 설정을 사용합니다.');
      if(expectedType==='month-date-strip'){
        if(native.monthSource!=='page')notes.push('현재 면의 월과 연결되지 않았습니다.');
        if([1,2].includes(source.sourceDisplay?.dateRows))notes.push('날짜 줄 수 매칭 없음 · TE 기본 띠력 스타일을 사용합니다.');
      }
      if(expectedType==='memo'&&source.themeMemo)notes.push('메모 줄 위치는 TE 표준 균등 간격으로 매칭합니다.');
      if(expectedType==='memo'&&Number.isInteger(source.lines)&&native.lineCount!==source.lines)
        notes.push(`메모 줄 수가 다릅니다 (${source.lines} → ${native.lineCount??'미지정'}).`);
    }
    return {
      expectedType, status:!native?'missing':notes.length?'review':'matched',notes
    };
  }

  function describeThemeImportMatches(draft,spec) {
    return mapDeskThemePages(draft,spec).map(({source,target})=>{
      const elements=draft.book.elementsByPage[target.id]??[];
      const schedulerPrefix=`scheduler.${target.id}.`;
      const schedulerIds=(source.editorObjects??[]).map(object=>object.slotId).sort((a,b)=>b.length-a.length);
      const schedulerSource=element=>source.composition?.schedulerLayout&&element.id.startsWith(schedulerPrefix)
        ? schedulerIds.find(id=>element.id.startsWith(schedulerPrefix+id.replace(/^p\d+\./,`p${target.number}.`)+'.'))
        : undefined;
      const output=elements.flatMap(element=>(element.themeOrigin?.sourceIds??[element.themeOrigin?.slotId??schedulerSource(element)]).map(sourceId=>({
        sourceId, id:element.id,type:element.type,role:element.role,shapeType:element.shapeType,
        bounds:{x:element.x,y:element.y,width:element.width,height:element.height},
        assetStatus:element.themeAssetStatus
      })));
      const gridId=target.role==='monthly-front'?(source.editorObjects??[]).find(object=>object.type==='calendar-grid')?.slotId:null;
      if(gridId)output.push({sourceId:gridId,id:target.id+'.calendar-grid',type:'calendar-grid',
        role:'calendar',bounds:target.overrides?.calendarRegion??draft.template.masters.calendar.calendarRegion});
      const nativeById=new Map([...elements,...output.filter(object=>object.type==='calendar-grid')].map(element=>[element.id,element]));
      const matchesBySlot=new Map();
      for(const object of output){
        if(!object.sourceId||!nativeById.has(object.id))continue;
        if(!matchesBySlot.has(object.sourceId))matchesBySlot.set(object.sourceId,[]);
        matchesBySlot.get(object.sourceId).push(nativeById.get(object.id));
      }
      const rules=Object.fromEntries((source.editorObjects??[]).flatMap(object=>{
        const matches=matchesBySlot.get(object.slotId)??[];
        const unified=matches.find(element=>element.themeOrigin?.placement==='standard-style'&&element.themeOrigin?.sourceIds?.includes(object.slotId));
        const nativeRule=reviewThemeImportRule(object,matches);
        const result=unified?{expectedType:unified.type,status:'standard',notes:['표준 달력 개체로 통합 · 개체 스타일에서 공통 편집 가능']}:
          target.schedulerLayout&&matches.length&&object.slotId?.includes('.'+target.schedulerLayout.id+'.')?{expectedType:matches[0].type,status:matches.length>1?'standard':'matched',notes:matches.length>1?['표준 편집 개체 조합으로 구성']:[]}:
          nativeRule??(!matches.length?{expectedType:object.type??object.sourceType,status:'missing',notes:[!themeBounds(object)?'시안 좌표 또는 개체 내용 미전달':'TE 대응 개체 없음']}:
          {expectedType:matches[0].type,status:'matched',notes:[]});
        return [[object.slotId,result]];
      }));
      return {pageIndex:source.pageIndex, targetPageId:target.id, output, rules,...(target.schedulerMatch?{schedulerMatch:target.schedulerMatch}:{})};
    });
  }

  function createPrintReadyProject(options,dependencies){const project=createProject(options,dependencies);return root.ACDLNativePrintAuthoring?.initializeProject(project)??project}
  root.ACDLProjectDocument = Object.freeze({ createProject, createPrintReadyProject, monthTextFormats, isPageMonthBinding, pageMonthText, schedulerYearText, inferPageMonthFormat, mapDeskThemePages, matchLinedAnnual, syncImportedThemePeriod, prepareFamilyTimeline, applyFamilyTimeline, createThemeDeskDraft, themePhotoRepairCandidates, repairThemePhotoRights, markThemePhotoAuthorChoice, describeThemeImportMatches, migrateProject, isDeskPlannerStandardDocument, isDeskSampleThreeDocument });
})(typeof window !== 'undefined' ? window : globalThis);

