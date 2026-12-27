import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/shared-screen-schedule.js';
const {deskSemanticLabelPlans,fitDeskAdaptiveLabels,fitDeskBarLabel,fitDeskMultilineLabel}=globalThis.ACDLSharedSchedule;
const title='개학식/입학식(4교시,급식)·Начало семестра(4 урока, питание)';
const july='학기말탄력적학사운영(4교시, 급식)·Период гибкого учебного графика в конце семестра(4урока, питание)';
test('balanced parentheses are inline groups, not mandatory line breaks',()=>{
 const plans=deskSemanticLabelPlans(title);
 assert.deepEqual(plans[0].groups.map(g=>title.slice(g.start,g.end)),['(4교시,급식)','(4 урока, питание)']);
 assert.deepEqual(plans[0].breaks,[]);
 assert.equal(plans[1].breaks.length,1);
 assert.equal(title[plans[1].breaks[0].at],'·');
 assert.deepEqual(plans[1].groups,plans[0].groups);
});
test('same-language middle dots, ordinary words, unbalanced parentheses and nested groups',()=>{
 for(const text of ['입학·개학','학교 행사','Начало семестра','학교 행사(4교시','A·B'])assert.deepEqual(deskSemanticLabelPlans(text),[]);
 const text='학교 행사(4교시(급식))';const plan=deskSemanticLabelPlans(text)[0];
 assert.deepEqual(plan.groups.map(g=>text.slice(g.start,g.end)),['(4교시(급식))']);assert.deepEqual(plan.breaks,[]);
});
function fixture(text,width=110,lane=0){
 const style={fontSize:'',whiteSpace:'nowrap',lineHeight:''};
 Object.defineProperty(style,'cssText',{get(){return JSON.stringify({...style})},set(s){for(const k of Object.keys(style))delete style[k];Object.assign(style,JSON.parse(s))}});
 let nodes=[{text}];
 const label={dataset:{},style,clientWidth:width,get textContent(){return nodes.map(n=>n.text??n.textContent??'').join('')},get children(){return nodes.filter(n=>n.tag)},replaceChildren(...n){nodes=n},querySelectorAll(tag){return nodes.filter(n=>n.tag===tag)},ownerDocument:{createElement:tag=>({tag,style:{}}),createTextNode:text=>({text})}};
 const size=()=>parseFloat(style.fontSize)||13.6;
 const measure=t=>[...t].reduce((sum,c)=>sum+size()*(/\p{Script=Hangul}/u.test(c)?0.95:0.54),0);
 // Deterministic browser-like measurement: ordinary word opportunities,
 // atomic inline-blocks, WBR and explicit BR. Oversized units overflow
 // unless emergency character wrapping is enabled.
 const layout=()=>{
  const wrapped=style.whiteSpace==='normal',emergency=style.overflowWrap==='anywhere';let result=[''],lineWidth=0,maxWidth=0,word='';
  const newline=()=>{maxWidth=Math.max(maxWidth,lineWidth);result.push('');lineWidth=0;};
  const put=t=>{if(!t)return;const w=measure(t);if(wrapped&&lineWidth>0&&lineWidth+w>width)newline();if(wrapped&&emergency&&w>width){for(const c of t){if(lineWidth+measure(c)>width&&lineWidth)newline();result[result.length-1]+=c;lineWidth+=measure(c);}}else{result[result.length-1]+=t;lineWidth+=w;}};
  const flush=()=>{put(word);word='';};
  for(const n of nodes){
   if(n.style?.display==='none')continue;
   if(n.tag==='br'){flush();newline();continue;}
   if(n.tag==='wbr'){if(wrapped)flush();continue;}
   const t=n.text??n.textContent??'';
   if(n.style?.display==='inline-block'){flush();put(t);continue;}
   if(wrapped){for(const c of t){word+=c;if(/\s/u.test(c))flush();}}else word+=t;
  }
  flush();maxWidth=Math.max(maxWidth,lineWidth);return {lines:result,width:maxWidth};
 };
 Object.defineProperties(label,{scrollWidth:{get(){return Math.ceil(layout().width)}},scrollHeight:{get(){return layout().lines.length*(parseFloat(style.lineHeight)||size())}}});
 const bar={style:{top:'70px',height:'18px'},dataset:{deskLane:String(lane),deskStart:'2',deskEnd:'2'},querySelector:()=>label,ownerDocument:{defaultView:{getComputedStyle:()=>({fontSize:'13.6px'})}},get offsetHeight(){return parseFloat(this.style.height)}};
 return {bar,label,visual:()=>layout().lines.map(x=>x.trim()).join('\n'),groups:()=>nodes.filter(n=>n.style?.display==='inline-block').map(n=>n.textContent)};
}
const fit=(items,height=100,lineLimit=4)=>fitDeskAdaptiveLabels(items.map(x=>x.bar),0,height,1.5,1.6,13.6,{minPt:5.3,lineLimit});
test('July 12–15 wide range stays two lines with parenthetical text inline',()=>{
 const a=fixture(july,490);
 for(let i=0;i<2;i++){
  assert.equal(fit([a]),true);assert.equal(a.bar.dataset.deskLabelFit,'complete');
  assert.equal(a.bar.dataset.deskLabelLines,'2');assert.equal(a.label.textContent,july);
  assert.deepEqual(a.groups(),['(4교시, 급식)','(4урока, питание)']);
  assert.ok(a.visual().split('\n').every(line=>!line.startsWith('(')));
  assert.ok(a.label.children.filter(n=>n.tag==='br').length<=1);
 }
});
test('narrow bilingual cell preserves intact groups with no mandatory parenthesis breaks',()=>{
 const a=fixture(title,140);
 assert.equal(fit([a]),true);assert.equal(a.bar.dataset.deskLabelFit,'complete');
 assert.ok(Number(a.bar.dataset.deskLabelLines||1)<=4);assert.equal(a.label.textContent,title);
 assert.deepEqual(a.groups(),['(4교시,급식)','(4 урока, питание)']);
 assert.ok(a.label.children.filter(n=>n.tag==='br').length<=1);
});
test('short titles stay one line; a language break cannot add a line to an otherwise compact layout',()=>{
 const short=fixture('입학식·Начало',200);assert.equal(fit([short]),true);assert.equal(short.visual(),'입학식·Начало');
 const a=fixture('학교 행사·День школы',160);assert.equal(fit([a]),true);assert.equal(a.bar.dataset.deskLabelLines,undefined);assert.equal(a.label.children.filter(n=>n.tag==='br').length,0);
});
test('oversized parentheses use existing word/character fallback rather than clip or truncate unnecessarily',()=>{
 const text='행사(длинное описание мероприятия на русском языке)';
 const a=fixture(text,100);
 assert.equal(fit([a]),true);assert.equal(a.bar.dataset.deskLabelFit,'complete');assert.equal(a.label.textContent,text);
 assert.equal(a.groups().length,0);assert.ok(Number(a.bar.dataset.deskLabelLines||1)<=4);
});
test('semantic preference never sacrifices a neighboring complete event or crosses bounds',()=>{
 const a=fixture(title,140),b=fixture('학교 행사',140,1);
 assert.equal(fit([a,b],48),true);
 assert.equal(a.bar.dataset.deskLabelFit,'complete');assert.equal(b.bar.dataset.deskLabelFit,'complete');
 assert.ok(parseFloat(b.bar.style.top)>=0);
 assert.ok(parseFloat(b.bar.style.top)+parseFloat(b.bar.style.height)+1.5<=parseFloat(a.bar.style.top)+1e-7);
 assert.equal(a.label.textContent,title);
});

test('bilingual separator cannot turn a two-line ordinary word layout into three lines',()=>{
 const a=fixture('학교 행사 일정 안내·День школы',120);
 assert.equal(fit([a]),true);assert.equal(a.bar.dataset.deskLabelFit,'complete');
 assert.equal(a.bar.dataset.deskLabelLines,'2');assert.equal(a.label.children.filter(n=>n.tag==='br').length,0);
});
test('existing fixed-height multiline recovery also keeps parentheses intact within its budget',()=>{
 const a=fixture(july,490);
 assert.equal(fitDeskBarLabel(a.bar,1.6,13.6,8.5),false);
 assert.equal(fitDeskMultilineLabel(a.bar,1.6,80,13.6,{lineLimit:4}),true);
 assert.equal(a.bar.dataset.deskLabelLines,'2');assert.equal(a.label.textContent,july);
 assert.deepEqual(a.groups(),['(4교시, 급식)','(4урока, питание)']);
});
