import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=name=>fs.readFileSync(new URL('../apps/designer-studio/'+name,import.meta.url),'utf8');
const ctx=vm.createContext({Event:class{constructor(type,options){this.type=type;this.bubbles=options.bubbles;}}});
vm.runInContext(read('features/inspector-property-tabs.js'),ctx);
const api=ctx.ACDLInspectorPropertyTabs,desk=read('features/object-editing.js'),poster=read('wall-calendar-editor.js'),planner=read('features/page-widget-styles.js');
test('selected monthly grid choices point to the existing fields and save actions',()=>{
 for(const group of api.deskGroups){
  assert.ok(desk.includes(group.save));
  for(const field of group.fields||[])assert.ok(desk.includes(field),field);
 }
 assert.ok(desk.includes('readCalendarGridAppearance'));
 assert.ok(desk.includes('setupCalendarGridAppearance'));
});
test('poster common and individual month use the same existing separate save handlers and scope',()=>{
 for(const prefix of ['wall','wallMonth']){
  const g=api.wallGroups(prefix);
  assert.equal(g.save,prefix==='wall'?'wallApply':'wallMonthApply');
  assert.ok(poster.includes(g.save));
  assert.ok(g.fields.includes(prefix+'gridStyle'));
  assert.ok(g.fields.includes(prefix+'monthFormat'));
  assert.ok(g.fields.includes(prefix+'schedulePlacement'));
 }
 assert.ok(api.wallGroups('wall').scope.includes('wallAllPages'));
 assert.ok(api.wallGroups('wall').scope.includes('wallResetMonths'));
 assert.match(poster,/api.apply\(project,item,value,\{month:selected.month,changedSettings\}\)/);
});
test('planner, strip and mini preset keep their existing save handler',()=>{
 for(const g of api.objectGroups)assert.ok(desk.includes(g.save)||planner.includes(g.save),g.save);
});
test('proxy input forwards original values and bubbles native events, without saving',()=>{
 for(const [type,val] of [['select-one','boxed'],['text','test'],['checkbox',true]]){
  const events=[],source={type,isConnected:true,dispatchEvent:e=>events.push([e.type,e.bubbles])};
  api.forwardValue(source,type==='checkbox'?{checked:val}:{value:val});
  assert.equal(type==='checkbox'?source.checked:source.value,val);
  assert.deepEqual(events,[['input',true],['change',true]]);
 }
});
test('availability honors restricted poster fields without confusing collapsed tabs with hidden fields',()=>{
 const design={},node=(parent,hidden=false,display='',cls=[])=>({parentElement:parent,hidden,style:{display},classList:{contains:s=>cls.includes(s)}});
 const collapsed=node(design,false,'',['inspector-fold-closed']);
 assert.equal(api.available(node(collapsed),design),true);
 assert.equal(api.available(node(node(design,true)),design),false);
 assert.equal(api.available(node(node(design,false,'none')),design),false);
});
test('authoring decoration does not overwrite underlying field markup, presets or scope',()=>{
 const src=read('features/inspector-property-tabs.js');
 assert.match(src,/label.cloneNode\(true\)/);
 assert.match(src,/original.click\(\)/);
 assert.match(src,/source.dispatchEvent\(new Event\('change'/);
 assert.doesNotMatch(src,/\.innerHTML\s*=|\.remove\(\)|wallCalendarSettings\s*=|wallMonthOverrides\s*=/);
 assert.match(read('index.html'),/inspector-property-tabs\.js/);
});
test('TE guide wording describes the split tabs without modifying shared runtime',()=>{
 assert.equal(api.guideText('스타일 탭에서 양식과 기록 영역을 수정합니다.'),'콘텐츠에서 양식을 선택하고 개체 설정에서 기록 영역을 수정합니다.');
 assert.match(api.guideText('콘텐츠·스타일·배치 설정'),/콘텐츠·개체 설정·배치/);
 assert.doesNotMatch(read('index.html'),/스케줄러의 세부 양식은 개체 선택 후 스타일에서/);
});
test('only fully relocated groups are hidden; conditional and independent fields stay reachable',()=>{
 const ctl=(moved=false,fold=false)=>({closest:()=>moved?{}:null,matches:()=>fold});
 const save=ctl(),mirror=new Set([save]),moved=ctl(true),toggle=ctl(false,true),conditional=ctl();
 assert.equal(api.relocatedOnly([moved,save,toggle],mirror),true);
 assert.equal(api.relocatedOnly([moved,save,toggle,conditional],mirror),false);
 assert.equal(api.relocatedOnly([save,toggle],mirror),false);
 assert.equal(api.relocatedOnly([moved,ctl()],mirror),false);
});

test('poster presentation splits format choices from every existing property family',()=>{
 const c=api.wallContentGroups.flatMap(g=>g[1]),d=api.wallDesignGroups.flatMap(g=>g[1]),all=[...c,...d];
 assert.equal(new Set(all).size,all.length);
 for(const key of ['StylePreset','monthFormat','titleStyle','showWeekdays','weekdayFormat','gridStyle','schedulePlacement','referencePlacement','listPosition','listLayout','listGrouping','referenceLayout','rangeMode','rangeLabelMode','includeSchoolEvents','includeHolidays','includeAnniversaries','includeSolarTerms','includeLunar'])assert.ok(c.includes(key),key);
 for(const key of ['fontFamily','datePt','dateAlign','dateColor','sunday','saturday','titlePt','weekdayPt','referencePt','eventPt','scheduleBarHeight','scheduleTracking','cellAutoFit','listAutoFit','listPt','listLineHeight','listPercent','listWidthPercent','Columns','columnGapMm','rowGapMm','gridColorMode','gridColor','lineMm','paddingMm','cellScheduleBullet','scheduleBullet','listHolidays','listColumnColors','scheduleRangeEachDay','scheduleJoinText'])assert.ok(d.includes(key),key);
 for(const part of ['Number','English','Year'])for(const suffix of ['FontFamily','Pt','ColorMode','Color'])assert.ok(d.includes('title'+part+suffix));
 for(const axis of ['Column','Row'])for(const suffix of ['Enabled','Color','Mm','Opacity','Style'])assert.ok(d.includes(axis+'Divider'+suffix));
 for(const side of ['Top','Right','Bottom','Left'])assert.ok(d.includes('listPadding'+side));
});
test('wall scope preserves original per-page, per-month and both-page actions',()=>{
 const src=read('features/inspector-property-tabs.js');
 assert.match(src,/local=!!\(scope.value&&month\),host=local\?month:common/);
 assert.match(src,/field\('wallAllPages',footer\);field\('wallResetMonths',footer\)/);
 for(const id of ['wallCheck','wallResetMonth','wallOverrideNotice','wallMonthScope'])assert.ok(src.includes(id));
 assert.match(src,/observer.observe\(source,/);
 assert.match(src,/other.some\(el=>!covered.has\(el\)\)/);
});

test('list-only E and F expose tracking under list typography, preserving G and mixed placement',()=>{
 for(const profile of ['E','F']){
  assert.equal(api.wallTrackingGroup(profile,'list'),'월별 일정 목록');
  for(const placement of ['cells','both'])assert.equal(api.wallTrackingGroup(profile,placement),'날짜 칸 일정·부가정보');
 }
 for(const profile of ['G','B',undefined])for(const placement of ['list','cells','both'])assert.equal(api.wallTrackingGroup(profile,placement),'날짜 칸 일정·부가정보');
 const src=read('features/inspector-property-tabs.js');
 assert.match(src,/tracking\.parentElement!==target\)target\.append\(tracking\)/);
 assert.match(src,/host\.querySelector\('#'\+prefix\+'schedulePlacement'\)/);
});
