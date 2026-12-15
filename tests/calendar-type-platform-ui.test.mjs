import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

const runtime=fs.readFileSync(new URL('../apps/designer-studio/calendar-type-platform-runtime.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../apps/designer-studio/index.html',import.meta.url),'utf8');
const migration=fs.readFileSync(new URL('../supabase/migrations/202609070003_calendar_type_platform.sql',import.meta.url),'utf8');
const objectEditing=fs.readFileSync(new URL('../apps/designer-studio/features/object-editing.js',import.meta.url),'utf8');

test('saved calendar type size reaches the library card and editor load',()=>{
 const library=fs.readFileSync(new URL('../apps/designer-studio/template-library-runtime.js',import.meta.url),'utf8');
 const remote=fs.readFileSync(new URL('../apps/designer-studio/template-remote-persistence.js',import.meta.url),'utf8');
 const settings=fs.readFileSync(new URL('../apps/designer-studio/features/template-settings-library.js',import.meta.url),'utf8');
 assert.match(remote,/calendarTypeSize:item\.calendarTypeSize/);
 assert.match(library,/record\.calendarTypeSize\|\|record\.projectData\?\.template\?\.calendarTypeSnapshot/);
 assert.match(settings,/reconcileProjectSize\?\.\(project\)/);
});

test('new wide and portrait covers start with distinct geometry while standard stays compatible',()=>{
 const source=objectEditing.slice(objectEditing.indexOf('function createCoverElements(p){'),objectEditing.indexOf('function ensureEditableCover(){'));
 const coverFor=id=>vm.runInNewContext(`${source};createCoverElements({id:'cover'})`,{project:{productType:{category:'desk',calendarTypeId:id},template:{},settings:{year:2027},book:{school:{name:'학교'}}}});
 const standard=coverFor('desk-standard'),wide=coverFor('desk-wide'),portrait=coverFor('desk-portrait');
 assert.deepEqual([standard[0].x,standard[0].y,standard[0].width,standard[0].height],[5,7,90,60]);
 assert.deepEqual([wide[0].x,wide[0].y,wide[0].width,wide[0].height],[5,9,57,82]);
 assert.deepEqual([portrait[0].x,portrait[0].y,portrait[0].width,portrait[0].height],[8,7,84,48]);
 for(const objects of [standard,wide,portrait])for(const item of objects)assert.ok(item.x>=0&&item.y>=0&&item.x+item.width<=100&&item.y+item.height<=100);
});

test('calendar type gallery exposes filters, status, settings and direct template creation',()=>{for(const value of ['typeFamilyFilter','typeStatusFilter','typeSearch','data-configure-type','data-create-type','typePlatformAdd'])assert.match(runtime,new RegExp(value))});
test('both calendar type entry paths start with active types only',()=>{assert.match(runtime,/<option value="active" selected>사용 중<\/option>/);assert.match(runtime,/statusFilter\.value='active'/);assert.match(runtime,/openManager\('service-home'\)/);assert.match(runtime,/openManager\('template-create'\)/)});
test('built-in desk types use fixed product photos and custom types retain the product fallback',()=>{const css=fs.readFileSync(new URL('../apps/designer-studio/calendar-type-platform.css',import.meta.url),'utf8');for(const asset of ['desk-standard-260x180.webp','desk-large-297x210.webp','desk-wide-297x148.webp','desk-portrait-180x260.webp']){assert.match(runtime,new RegExp(asset.replace('.','\\.')));assert.ok(fs.existsSync(new URL(`../apps/designer-studio/assets/calendar-types/${asset}`,import.meta.url)))}assert.match(runtime,/productImages\[type\.id\]\|\|type\.representativeImage/);assert.match(runtime,/function productVisual\(type\)/);assert.match(runtime,/calendar-product-visual/);assert.match(css,/minmax\(210px,1fr\)/);assert.match(css,/grid-auto-rows:max-content/);assert.match(css,/min-height:384px/);assert.match(css,/height:190px/);assert.match(css,/object-fit:contain/);assert.match(css,/flex:0 0 190px/);assert.match(css,/calendar-product-desk \.calendar-product-stand/)});
test('new calendar type opens one blank settings form without a clone menu',()=>{assert.match(runtime,/function blankType\(\)/);assert.match(runtime,/typePlatformAdd'\)\.onclick=\(\)=>detail\(blankType\(\),\{draft:true\}\)/);assert.match(runtime,/finishedSize:\{width:0,height:0/);assert.match(runtime,/name:''/);assert.doesNotMatch(runtime,/data-add-mode|현재 유형 복제|typeAddMenu/)});
test('desk type policy delegates cover-inside placement and annual objects to template settings',()=>{assert.doesNotMatch(runtime,/ctpShareCoverBack/);assert.doesNotMatch(runtime,/표지 안쪽면을 첫 월력 뒷면으로 함께 사용/);assert.doesNotMatch(runtime,/calendarTypeMinimum/);assert.match(runtime,/firstMonthBackPlacement\|\|'separate'/);assert.match(runtime,/value\.coverBackMode='template-defined'/);assert.match(runtime,/value\.policies\.annualSingle='unsupported'/)});
test('basic settings omit template-owned topology and calendar type save gives visible feedback',()=>{assert.match(runtime,/visiblePolicies=\{cover:'표지',backCover:'뒷표지',monthlyFront:'월력 앞면',monthlyBack:'월력 뒷면'\}/);assert.doesNotMatch(runtime,/policyRows=`<div><span>표지 안쪽면/);assert.match(runtime,/button\.textContent='저장 중…'/);assert.match(runtime,/button\.textContent='저장 완료'/);assert.match(runtime,/button\.textContent='다시 저장'/);assert.match(runtime,/setTimeout\(exitAfterSave,650\)/)});
test('calendar type detail hides legacy annual policy and guards unsaved closing',()=>{assert.match(runtime,/annual\)annual\.closest\('label'\)\.hidden=true/);assert.match(runtime,/변경사항이 저장되지 않습니다/);assert.match(runtime,/detailBaseline=JSON\.stringify\(readDetail\(\)\)/);assert.match(runtime,/>닫기<\/button>/)});
test('calendar type save enables only for valid changes and resets after verified persistence',()=>{assert.match(runtime,/button\.disabled=!check\.valid\|\|!changed/);assert.match(runtime,/changed\?'<strong>변경사항 확인<\/strong>/);assert.match(runtime,/변경된 내용이 없습니다/);assert.match(runtime,/saved\.status!==check\.definition\.status/);assert.match(runtime,/detailBaseline=JSON\.stringify\(readDetail\(\)\)/);assert.match(runtime,/if\(draft\)setTimeout\(exitAfterSave,650\)/);assert.match(runtime,/button\.textContent='저장 완료'/);assert.match(runtime,/button\.disabled=true/)});
test('calendar type save returns to the screen that opened the manager',()=>{assert.match(runtime,/managerOrigin='service-home'/);assert.match(runtime,/openManager\('service-home'\)/);assert.match(runtime,/openManager\('template-create'\)/);assert.match(runtime,/managerOrigin==='service-home'/);assert.match(runtime,/entryScreen'\)\?\.classList\.remove\('hidden'\)/)});
test('desk surface compaction runs after base constraints and preserves the outer back cover',()=>{assert.match(runtime,/const result=baseApplyConstraints\(type\);applyDeskSurfacePolicy\(type\)/);assert.match(runtime,/closing=pages\.find\(page=>page\.role==='back-cover-back'\)\|\|pages\.find\(page=>page\.role==='back-cover-front'\)/)});
test('calendar type UI uses the same control height and card hierarchy as template settings',()=>{const css=fs.readFileSync(new URL('../apps/designer-studio/calendar-type-platform.css',import.meta.url),'utf8');assert.match(css,/\.type-platform-shell button\{min-height:40px/);assert.match(css,/\.type-setting-card/);assert.match(css,/\.type-fields/);assert.match(css,/\.type-detail-footer/)});
test('calendar type workspace owns its background and scrolls only the card gallery',()=>{const css=fs.readFileSync(new URL('../apps/designer-studio/calendar-type-platform.css',import.meta.url),'utf8'),overrides=fs.readFileSync(new URL('../apps/designer-studio/designer-studio-overrides.css',import.meta.url),'utf8');assert.match(overrides,/\.type-manager-overlay\{[^}]*box-sizing:border-box[^}]*background:#eef2f7[^}]*overflow:hidden/);assert.match(css,/\.type-platform-shell\{[^}]*grid-template-rows:auto auto minmax\(0,1fr\)[^}]*height:100%[^}]*overflow:hidden/);assert.match(css,/\.type-gallery\{[^}]*min-height:0[^}]*overflow-x:hidden[^}]*overflow-y:auto/)});
test('reselect type action follows the shared template settings button scale',()=>{const css=fs.readFileSync(new URL('../apps/designer-studio/calendar-type-platform-basic.css',import.meta.url),'utf8');assert.match(css,/\.calendar-type-context-head > button \{[\s\S]*min-width: 108px;[\s\S]*height: 36px;[\s\S]*border-radius: 8px;[\s\S]*font-size: 10px;/)});
test('new templates start blank and show type constraints inside basic settings',()=>{assert.match(runtime,/creationMode='blank'/);assert.match(runtime,/renderBasicTypeContext/);assert.match(runtime,/빈 페이지 구성에서 시작하며 디자인과 AI 이미지는 새로 만듭니다/);assert.doesNotMatch(runtime,/creationProductPage|creationStartMode|기존 템플릿을 디자인 참고자료로 사용/);assert.match(runtime,/calendarTypeSnapshot/)});
test('direct type creation clears a stale library base before building the selected type',()=>{const start=runtime.match(/function startCreation\(typeId,fromTheme=false\)\{([^\n]+)\}/)?.[1]||'';assert.match(start,/clearNewTemplateBase\(\)/);assert.ok(start.indexOf('clearNewTemplateBase()')<start.indexOf('createFromSetup('));assert.match(html,/calendar-type-platform-runtime\.js\?v=[^"]+/)});
test('chosen type size is applied before first render and restored after basic settings rebuild',()=>{const core=fs.readFileSync(new URL('../apps/designer-studio/features/studio-runtime-core.js',import.meta.url),'utf8'),settings=fs.readFileSync(new URL('../apps/designer-studio/features/template-settings-library.js',import.meta.url),'utf8');assert.match(runtime,/createFromSetup\(\(\)=>applyConstraints\(type,\{showSettings:false\}\)\)/);assert.match(core,/newTemplateSetupInProgress=true;if\(typeof beforeRender==="function"\)beforeRender\(\);[^\n]*render\(\)/);assert.match(runtime,/baseRebuildProjectFromBasicSettings\(next\);if\(type\)\{const savedType=domain\.normalize\(type\);applyTypeSize\(project,savedType\)/);assert.match(settings,/presets\.find\(item=>item\.id===previous\.settings\.sizePreset\?\.id\)\?\.id\|\|presets\.find\(item=>item\.recommended\)/)});
test('direct type creation keeps the type chooser visible until setup succeeds and recovers on failure',()=>{const start=runtime.match(/function startCreation\(typeId,fromTheme=false\)\{([^\n]+)\}/)?.[1]||'';assert.ok(start.indexOf('createFromSetup(')<start.indexOf("overlay?.classList.add('hidden')"));assert.match(start,/catch\(error\)/);assert.match(start,/overlay\?\.classList\.remove\('hidden'\)/);assert.match(start,/newTemplateSetupInProgress=false/)});
test('legacy local calendar type manager is bypassed when the common domain is loaded',()=>{assert.match(html,/calendar-type-domain\.js/);assert.match(html,/calendar-type-platform-runtime\.js/);assert.match(fs.readFileSync(new URL('../apps/designer-studio/features/template-settings-workspace-runtime.js',import.meta.url),'utf8'),/if\(window\.ACDLCalendarTypeDomain\)return/)});
test('Supabase schema owns five normalized calendar type tables without changing template rows',()=>{for(const table of ['calendar_product_families','calendar_type_definitions','calendar_type_sizes','calendar_type_capabilities','calendar_type_page_rules'])assert.match(migration,new RegExp(`create table if not exists public\\.${table}`));assert.doesNotMatch(migration,/update public\.template_(projects|versions|assets)/)});

test('calendar type settings use a product visual while template covers own representative previews',()=>{assert.match(runtime,/type-image-policy/);assert.match(runtime,/실제 템플릿 대표 이미지는 템플릿 표지를 기본으로 사용/);assert.doesNotMatch(runtime,/대표 이미지 주소<input/)});
test('calendar type persistence avoids columns absent from the deployed capability schema',()=>{const persistence=fs.readFileSync(new URL('../server/calendar-type-persistence.js',import.meta.url),'utf8');assert.doesNotMatch(persistence,/cover_back_mode|back_cover_back_policy/)});

test('hidden annual policy does not interrupt change detection or save',()=>{assert.match(runtime,/annualSingle:\$\('ctpAnnual'\)\?\.value/);assert.match(runtime,/pageRules/);assert.match(runtime,/const verified=await request\(\)/);assert.match(runtime,/persisted\.status!==saved\.status/)});

test('desk kinds expose mm defaults only on new-project creation and verify saved settings',()=>{
 assert.match(runtime,/addMonthlyDefaultsSection\(type\)/);
 for(const id of ['ctpGridX','ctpGridY','ctpGridW','ctpGridH','ctpWeekdayH','ctpWeekdayGap'])assert.match(runtime,new RegExp(id));
 assert.match(runtime,/monthlyFrontDefaultsStorageReady!==false/);
 assert.match(runtime,/applyNewProject\(project,type,root\.ACDLSharedScreenComposition\)/);
 assert.match(runtime,/JSON\.stringify\(domain\.normalize\(persisted\)\.monthlyFrontDefaults/);
 assert.match(html,/monthly-front-defaults\.js\?v=20261002\.4/);
});

test('theme review stays in template settings and editing becomes available after confirmation',()=>{
 const source=fs.readFileSync(new URL('../apps/designer-studio/features/ai-design-runtime.js',import.meta.url),'utf8');
 const fragment=source.slice(source.indexOf('const NEW_TEMPLATE_SETTINGS_PAGES'),source.indexOf('function switchResourcePage'));
 const elements=new Map();
 const el=id=>{
  if(!elements.has(id))elements.set(id,{classList:{toggle(){}},addEventListener(){},querySelector:selector=>el(selector==='select'?'theme-month-select':'shell'),hasAttribute:()=>true});
  return elements.get(id);
 };
 let confirmed=false;
 const context=vm.createContext({el,document:{addEventListener(){}},newTemplateSetupInProgress:true,activeResourcePage:'ai-design',
  project:{template:{}},window:{ACDLThemeImportReview:{hasSelection:()=>confirmed,selection:()=>({source:{}})}}});
 const steps=JSON.parse(vm.runInContext(fragment+'\nupdateNewTemplateSettingsActions();JSON.stringify(newTemplateSettingsPages());',context));
 assert.ok(steps.includes('theme-page-settings'));
 assert.ok(!steps.includes('school'));
 assert.equal(el('newTemplateEnterEditorBtn').textContent,'편집 시작');
 assert.equal(el('newTemplateEnterEditorBtn').disabled,true);
 confirmed=true;
 vm.runInContext('updateNewTemplateSettingsActions()',context);
 assert.equal(el('newTemplateEnterEditorBtn').disabled,false);
 assert.equal(el('theme-month-select').value,undefined);
 vm.runInContext(`activeResourcePage='theme-page-settings'; updateNewTemplateSettingsActions()`,context);
 assert.equal(el('theme-month-select').value,'1');
 context.window.ACDLThemeImportReview.selection=()=>({source:{start_month:8}});
 vm.runInContext('updateNewTemplateSettingsActions()',context);
 assert.equal(el('theme-month-select').value,'8');
 assert.match(runtime,/data-theme-start="desk-standard"/);
 assert.match(html,/id="themePagePreviewFrame"/);
});
