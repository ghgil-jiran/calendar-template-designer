import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const src=readFileSync(new URL('../apps/designer-studio/features/editor-inspector-controls.js',import.meta.url),'utf8');
const monthly=readFileSync(new URL('../apps/designer-studio/features/object-editing.js',import.meta.url),'utf8');
const header=src.slice(src.indexOf(" const groupSelectors="),src.indexOf(" const previous=renderInspector;"));
const ctx=vm.createContext({});vm.runInContext(header+'; this.policy={directHeading,sectionTitle}',ctx);
const {directHeading,sectionTitle}=ctx.policy;
function group({heading,kind='layer-chip',action=[],explicit}={}){
 const g={dataset:{inspectorTitle:explicit},children:[],querySelectorAll:()=>action.map(textContent=>({textContent,closest:()=>g}))};
 if(heading!==undefined)g.children.push({matches:s=>s.split(',').includes(kind.startsWith('.')?kind:kind==='layer-chip'?'.layer-chip':kind),textContent:heading,querySelector:()=>null});
 return g;
}
test('monthly front legacy headings are preserved without generic style names',()=>{
 const headings=['12개월 공통 월력 디자인','${monthlyMasterLabel(p)} · 월 표시','달력 부가정보','일정 표시'];
 for(const title of headings){
  assert.ok(monthly.includes('<span class="layer-chip">'+title+'</span>'));
  const g=group({heading:title});assert.equal(sectionTitle(g,directHeading(g)),title);
 }
});
test('explicit and authored names take precedence over action-derived fallback',()=>{
 let g=group({heading:'페이지 배경',kind:'strong',action:['배경 설정']});assert.equal(sectionTitle(g,directHeading(g)),'페이지 배경');
 g=group({heading:'원래 이름',explicit:'새 이름',action:['스타일 저장']});assert.equal(sectionTitle(g,directHeading(g)),'새 이름');
});
test('untitled single-action groups use meaningful action name; generic or ambiguous groups stay expanded',()=>{
 for(const [action,want] of [[['표지 Master 설정 저장'],'표지 Master 설정'],[['스타일 저장'],''],[['설정 저장'],''],[['저장'],''],[['설정 1 저장','설정 2 저장'],''],[[],'']]){
  const g=group({action});assert.equal(sectionTitle(g,directHeading(g)),want);
 }
 assert.match(src,/const title=sectionTitle\(group,heading\);\s*if\(!title\)continue;/);
 assert.doesNotMatch(src,/panelNames\[tab\]/);
});
