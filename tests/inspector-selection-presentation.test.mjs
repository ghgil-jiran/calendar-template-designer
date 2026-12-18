import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=readFileSync(new URL('../apps/designer-studio/features/object-editing-workspace-layout-v38.js',import.meta.url),'utf8');
const core=readFileSync(new URL('../apps/designer-studio/features/studio-runtime-core.js',import.meta.url),'utf8');
const block=source.slice(source.indexOf(' function syncInspectorSelectionPresentation(){'),source.indexOf(' const priorRender=render;',source.indexOf(' function syncInspectorSelectionPresentation(){')));
function setup(){
 const title={textContent:''},summary={textContent:'',innerHTML:''},align={disabled:false};
 const c=vm.createContext({item:null,selectedElementScope:null,calls:0,sourceElement:()=>c.item,$:id=>id==='inspectorPanelTitle'?title:summary,document:{querySelectorAll:()=>[align]},renderInspector:()=>++c.calls});
 vm.runInContext(block,c);
 return {c,title,summary,align};
}
test('inspector-only page switch and deselection clear previous object heading and scope',()=>{
 const {c,title,summary,align}=setup();
 c.item={type:'memo',memoLayout:'monthly-scheduler'};c.selectedElementScope='master';
 assert.equal(c.renderInspector(),1);assert.equal(title.textContent,'선택 개체 속성');assert.match(summary.innerHTML,/월간 스케줄러.*같은 Master 전체/);assert.equal(align.disabled,false);
 c.item=null;c.selectedElementScope=null;
 assert.equal(c.renderInspector(),2);assert.equal(title.textContent,'페이지 스타일');assert.match(summary.textContent,/개체를 선택하면/);assert.equal(align.disabled,true);
 c.item={type:'text',binding:'calendar.currentMonth'};c.selectedElementScope='page';c.renderInspector();
 assert.match(summary.innerHTML,/텍스트.*현재 페이지.*데이터 연결/);assert.equal(align.disabled,false);
 c.item=null;c.renderInspector();assert.equal(title.textContent,'페이지 스타일');
});
test('optimized page navigation invokes the common inspector render without full redraw',()=>{
 const page=core.slice(core.indexOf('function pageButton(p)'),core.indexOf('\n',core.indexOf('function pageButton(p)')));
 assert.match(page,/selectedElementId=null;selectedElementScope=null/);
 assert.match(page,/renderPage\(\);applyThemeTokens\(\);renderInspector\(\)/);
 assert.match(block,/priorInspectorRender\.apply\(this,arguments\);\s*syncInspectorSelectionPresentation\(\)/);
});
