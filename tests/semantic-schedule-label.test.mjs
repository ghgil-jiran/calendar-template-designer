import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/shared-screen-schedule.js';
const {deskSemanticLabelPlans,fitDeskAdaptiveLabels}=globalThis.ACDLSharedSchedule;
const title='개학식/입학식(4교시,급식)·Начало семестра(4 урока, питание)';
function lines(text,plan){
 let cursor=0;const parts=[];
 for(const {at,skip} of plan.breaks){parts.push(text.slice(cursor,at));cursor=at+skip;}
 return [...parts,text.slice(cursor)];
}
test('bilingual titles and balanced parentheses produce four semantic lines without editing source',()=>{
 const plans=deskSemanticLabelPlans(title);
 assert.deepEqual(lines(title,plans[0]),['개학식/입학식','(4교시,급식)','Начало семестра','(4 урока, питание)']);
 assert.deepEqual(lines(title,plans[1]),['개학식/입학식(4교시,급식)','Начало семестра(4 урока, питание)']);
 assert.equal(title[plans[0].breaks.find(b=>b.skip).at],'·');
});
test('same-language middle dots, normal words and incomplete parentheses are not treated as bilingual splits',()=>{
 for(const text of ['입학·개학','학교 행사','Начало семестра','학교 행사(4교시','A·B'])assert.deepEqual(deskSemanticLabelPlans(text),[]);
 assert.deepEqual(lines('학교 행사(4교시(급식))',deskSemanticLabelPlans('학교 행사(4교시(급식))')[0]),['학교 행사','(4교시(급식))']);
});
function fixture(text,width=110,lane=0){
 const style={fontSize:'',whiteSpace:'nowrap',lineHeight:''};
 Object.defineProperty(style,'cssText',{get(){return JSON.stringify({...style})},set(s){for(const k of Object.keys(style))delete style[k];Object.assign(style,JSON.parse(s))}});
 let nodes=[{text}];
 const label={dataset:{},style,clientWidth:width,get textContent(){return nodes.map(n=>n.text??n.textContent??'').join('')},get children(){return nodes.filter(n=>n.tag)},replaceChildren(...n){nodes=n},querySelectorAll(tag){return nodes.filter(n=>n.tag===tag)},ownerDocument:{createElement:tag=>({tag,style:{}}),createTextNode:text=>({text})}};
 const visual=()=>nodes.map(n=>n.tag==='br'?'\n':n.style?.display==='none'?'':n.tag==='wbr'?'':n.text??n.textContent??'').join('');
 const size=()=>parseFloat(style.fontSize)||13.6;
 const widths=()=>visual().split('\n').map(t=>[...t].reduce((sum,c)=>sum+size()*(/\p{Script=Hangul}/u.test(c)?0.95:0.54),0));
 const wrapped=()=>style.whiteSpace==='normal';
 Object.defineProperties(label,{scrollWidth:{get(){return Math.ceil(wrapped()?Math.min(width,Math.max(...widths())):Math.max(...widths()))}},scrollHeight:{get(){return widths().reduce((sum,w)=>sum+Math.max(1,wrapped()?Math.ceil(w/width):1),0)*(parseFloat(style.lineHeight)||size())}}});
 const bar={style:{top:'70px',height:'18px'},dataset:{deskLane:String(lane),deskStart:'2',deskEnd:'2'},querySelector:()=>label,ownerDocument:{defaultView:{getComputedStyle:()=>({fontSize:'13.6px'})}},get offsetHeight(){return parseFloat(this.style.height)}};
 return {bar,label,visual};
}
const fit=(items,height=100,lineLimit=4)=>fitDeskAdaptiveLabels(items.map(x=>x.bar),0,height,1.5,1.6,13.6,{minPt:5.3,lineLimit});
test('actual fitting selects four meaningful lines when they fit, preserves source and refits idempotently',()=>{
 const a=fixture(title,140);
 for(let i=0;i<2;i++){
  assert.equal(fit([a]),true);assert.equal(a.bar.dataset.deskLabelFit,'complete');
  assert.equal(a.bar.dataset.deskLabelLines,'4');assert.equal(a.visual(),lines(title,deskSemanticLabelPlans(title)[0]).join('\n'));
  assert.equal(a.label.textContent,title);assert.equal(a.label.children.filter(n=>n.tag==='br').length,3);
 }
});
test('short titles stay one line and narrower line budgets use complete fallback',()=>{
 const short=fixture('입학식·Начало',200);assert.equal(fit([short]),true);assert.equal(short.visual(),'입학식·Начало');
 const a=fixture(title,140);assert.equal(fit([a],100,3),true);assert.equal(a.bar.dataset.deskLabelFit,'complete');assert.ok(Number(a.bar.dataset.deskLabelLines||1)<=3);assert.equal(a.label.textContent,title);
});
test('semantic preference never sacrifices a neighboring complete event or crosses its bounds',()=>{
 const a=fixture(title,140),b=fixture('학교 행사',140,1);
 assert.equal(fit([a,b],48),true);
 assert.equal(a.bar.dataset.deskLabelFit,'complete');assert.equal(b.bar.dataset.deskLabelFit,'complete');
 assert.ok(parseFloat(b.bar.style.top)>=0);
 assert.ok(parseFloat(b.bar.style.top)+parseFloat(b.bar.style.height)+1.5<=parseFloat(a.bar.style.top)+1e-7);
 assert.equal(a.label.textContent,title);
});
