import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../apps/designer-studio/shared-screen-schedule.js';
const {fitDeskBarLabel,fitDeskMultilineLabel,finalizeDeskBarLabel,fitDeskSingleColumnLabels}=globalThis.ACDLSharedSchedule;
const read=path=>readFileSync(new URL('../apps/designer-studio/'+path,import.meta.url),'utf8');
// A deterministic measurement fixture. Browser fitting uses real scrollWidth
// and scrollHeight, not character counts; here widths simulate measured glyphs.
function fixture({length=30,width=100,base=13.6,height=18.5}={}){
 const style={fontSize:'',whiteSpace:'nowrap',lineHeight:'',overflow:'hidden'};
 Object.defineProperty(style,'cssText',{get(){return JSON.stringify(Object.fromEntries(Object.entries(this).filter(([k])=>k!=='cssText')))},set(s){for(const k of Object.keys(this))if(k!=='cssText')delete this[k];Object.assign(this,JSON.parse(s))}});
 const font=()=>parseFloat(style.fontSize)||base,raw=()=>length*font()*.57;
 const label={textContent:'가'.repeat(length),style,clientWidth:width,
  get scrollWidth(){return style.whiteSpace==='normal'?Math.min(width,Math.ceil(raw())):Math.ceil(raw())},
  get scrollHeight(){return Math.ceil(Math.max(1,Math.ceil(raw()/width))*(parseFloat(style.lineHeight)||font()))}};
 const bar={style:{top:'70px',height:height+'px'},dataset:{},querySelector:()=>label,ownerDocument:{defaultView:{getComputedStyle:()=>({fontSize:base+'px'})}},get offsetHeight(){return Math.round(parseFloat(this.style.height))}};
 return {bar,label};
}
test('fits a short label without altering base or bar geometry',()=>{const {bar,label}=fixture({length:5});fitDeskBarLabel(bar,1.6);assert.equal(fitDeskMultilineLabel(bar,1.6,60),false);assert.equal(label.style.fontSize,'');assert.equal(bar.style.height,'18.5px');});
test('a label fitting at 6.7pt still remains one line',()=>{const {bar,label}=fixture({length:16,width:100});fitDeskBarLabel(bar,1.6);assert.ok(label.scrollWidth<=label.clientWidth);assert.equal(fitDeskMultilineLabel(bar,1.6,60),false);assert.equal(bar.style.height,'18.5px');});
test('overflow after minimum font wraps only the affected bar at largest two-line fit',()=>{const {bar,label}=fixture({length:24,width:100});fitDeskBarLabel(bar,1.6);assert.ok(label.scrollWidth>label.clientWidth);assert.equal(fitDeskMultilineLabel(bar,1.6,60),true);assert.equal(bar.dataset.deskLabelLines,'2');assert.equal(label.style.fontSize,'13.6px');assert.ok(label.scrollHeight<=2*parseFloat(label.style.lineHeight));assert.equal(parseFloat(bar.style.top)+parseFloat(bar.style.height),88.5);});
test('insufficient space preserves existing font and ellipsis, no date or neighbour overlap',()=>{const {bar,label}=fixture({length:24});fitDeskBarLabel(bar,1.6);const prior=label.style.cssText;assert.equal(fitDeskMultilineLabel(bar,1.6,18.5),false);assert.equal(label.style.cssText,prior);assert.equal(label.style.textOverflow,'clip');assert.equal(finalizeDeskBarLabel(bar),true);assert.equal(label.style.textOverflow,'ellipsis');assert.equal(bar.style.height,'18.5px');assert.equal(bar.style.top,'70px');});
test('three or more lines are tried before ellipsis',()=>{const {bar,label}=fixture({length:60,width:70});fitDeskBarLabel(bar,1.6);assert.equal(label.style.textOverflow,'clip');assert.equal(fitDeskMultilineLabel(bar,1.6,80),true);assert.ok(Number(bar.dataset.deskLabelLines)>=3);assert.equal(label.style.textOverflow,'clip');assert.equal(finalizeDeskBarLabel(bar),false);});
test('extreme overflow is marked only after every complete layout has failed',()=>{const {bar,label}=fixture({length:300,width:70});const full=label.textContent;assert.equal(fitDeskBarLabel(bar,1.6),false);assert.equal(label.style.textOverflow,'clip');assert.equal(fitDeskMultilineLabel(bar,1.6,80),false);assert.equal(label.style.textOverflow,'clip');assert.equal(finalizeDeskBarLabel(bar),true);assert.equal(label.style.textOverflow,'ellipsis');assert.equal(bar.dataset.deskLabelOverflow,'true');assert.equal(label.textContent,full);});
test('two-line fitting restarts at 8.5 then reduces in 0.1pt increments',()=>{const {bar,label}=fixture({length:30,width:100});fitDeskBarLabel(bar,1.6);assert.equal(fitDeskMultilineLabel(bar,1.6,60),true);assert.equal(bar.dataset.deskLabelLines,'2');assert.ok(Math.abs(parseFloat(label.style.fontSize)/1.6-7.3)<1e-8);});
test('base below 5.9 is not increased or reduced',()=>{const {bar,label}=fixture({length:80,base:8});assert.equal(fitDeskBarLabel(bar,1.6),false);assert.equal(parseFloat(label.style.fontSize)||8,8);});
test('single-cell fragments can wrap and split-date/multi-column geometry stays protected',()=>{const core=read('features/studio-runtime-core.js'),s=read('shared-screen-schedule.js');assert.match(core,/data-desk-single-day=/);assert.match(s,/matches.length!==1/);assert.match(s,/start\(bar\)!==end\(bar\)/);assert.match(s,/bottomEdge-upper-reserved/);});
function rowBar({lane=0,start=3,end=start,length=24,top=70,height=18.5,width=100,base=13.6,pxPerPt=1.6}={}){
 const item=fixture({length,width,height,base});
 Object.assign(item.bar.style,{top:top+'px'});
 Object.assign(item.bar.dataset,{deskLane:String(lane),deskStart:String(start),deskEnd:String(end),deskSingleDay:'false'});
 fitDeskBarLabel(item.bar,pxPerPt,base);return item;
}
test('November two bars: bottom long bar wraps, upper same-date bar moves, other dates stay fixed',()=>{
 const long=rowBar(),short=rowBar({lane:1,length:5,top:50}),neighbor=rowBar({lane:1,start:4,length:5,top:50});
 fitDeskSingleColumnLabels([short.bar,neighbor.bar,long.bar],[{column:3,top:10},{column:4,top:10}],1.5,1.6,13.6);
 assert.equal(long.bar.dataset.deskLabelLines,'2');
 assert.equal(parseFloat(long.bar.style.top)+parseFloat(long.bar.style.height),88.5);
 assert.ok(parseFloat(short.bar.style.top)+parseFloat(short.bar.style.height)+1.5<=parseFloat(long.bar.style.top));
 assert.equal(short.bar.style.height,'18.5px');
 assert.equal(neighbor.bar.style.top,'50px');
});
test('range above is a fixed barrier; limited space does not change any positions',()=>{
 const long=rowBar(),fixed=rowBar({lane:1,start:2,end:4,length:5,top:50});
 fitDeskSingleColumnLabels([fixed.bar,long.bar],[{column:3,top:5}],1.5,1.6,13.6);
 assert.equal(long.bar.dataset.deskLabelLines,undefined);
 assert.equal(long.bar.style.top,'70px');assert.equal(fixed.bar.style.top,'50px');
});
test('split cells and a multi-column target remain unchanged',()=>{
 const single=rowBar(),range=rowBar({start:4,end:5});
 fitDeskSingleColumnLabels([single.bar,range.bar],[{column:3,top:5},{column:3,top:40},{column:4,top:5}],1.5,1.6,13.6);
 assert.equal(single.bar.dataset.deskLabelLines,undefined);assert.equal(range.bar.dataset.deskLabelLines,undefined);
});

test('holiday choice uses one schedule save and compact left-aligned control; color input disabled for holiday',()=>{const refresh=read('features/template-settings-refresh-runtime.js'),css=read('designer-studio-overrides.css'),cats=read('features/template-settings-library.js');assert.match(refresh,/class="schedule-holiday-option"><input[^>]+><span>/);assert.doesNotMatch(refresh,/saveHolidayDisplayPolicy/);assert.match(refresh,/async save\(next,extraction\)[\s\S]*?calendarData.koreanHolidayLabelsOnly=true[\s\S]*?persistCurrentTemplateSettings\('일정 등록'\)/);assert.match(css,/label.schedule-holiday-option\{display:flex;flex-direction:row;align-items:center;justify-content:flex-start/);assert.match(cats,/input.disabled=select.value==="holiday"/);});
test('Nov 20 example: 7pt is too wide, 6.9pt fits, stops before 6.8 and leaves master unchanged',()=>{
 const {bar,label}=fixture({base:13.6});
 label.textContent='모코스 페스티벌(4교시,미급식)';
 Object.defineProperty(label,'scrollWidth',{get(){return Math.ceil((parseFloat(label.style.fontSize)||13.6)*100/(6.95*1.6));}});
 assert.equal(fitDeskBarLabel(bar,1.6,13.6),true);
 assert.ok(Math.abs(parseFloat(label.style.fontSize)/1.6-6.9)<1e-8);
 assert.equal(label.style.textOverflow,'clip');
 assert.equal(fitDeskMultilineLabel(bar,1.6,60,13.6),false);
 assert.equal(bar.style.height,'18.5px');
});
test('fractional glyph overflow is not missed when rounded widths are equal',()=>{
 const {bar,label}=fixture({base:11.2});
 Object.defineProperty(label,'scrollWidth',{get(){return 100;}});
 label.getBoundingClientRect=()=>({width:100.1});
 label.ownerDocument={createRange:()=>({selectNodeContents(){},getBoundingClientRect:()=>({width:(parseFloat(label.style.fontSize)||11.2)>11.1?100.2:99.8})})};
 assert.equal(fitDeskBarLabel(bar,1.6,11.2),true);
 assert.ok(Math.abs(parseFloat(label.style.fontSize)/1.6-6.9)<1e-8);
});
test('physical print target uses its own point scale rather than cloned editor font',()=>{
 const {bar,label}=fixture({base:20,length:5});
 assert.equal(fitDeskBarLabel(bar,1.3,11.05),true);
 assert.equal(parseFloat(label.style.fontSize),11.05);
});
test('screen refits on layout and font readiness from pristine schedule layer',()=>{
 const editor=read('features/object-editing.js');
 assert.match(editor,/source=fittedLayer\?\.cloneNode\(true\)/);
 assert.match(editor,/fittedLayer\.replaceWith\(fresh\)/);
 assert.match(editor,/document\.fonts\.ready\.then\(\(\)=>requestAnimationFrame\(refit\)\)/);
});

test('November priority puts the long category in upper lane; it wraps without moving lower or other days',()=>{
 const short=rowBar({lane:0,length:5}),long=rowBar({lane:1,length:24,top:50}),neighbor=rowBar({lane:1,start:4,length:5,top:50});
 fitDeskSingleColumnLabels([long.bar,neighbor.bar,short.bar],[{column:3,top:5},{column:4,top:5}],1.5,1.6,13.6);
 assert.equal(long.bar.dataset.deskLabelLines,'2');
 assert.equal(parseFloat(long.bar.style.top)+parseFloat(long.bar.style.height),68.5);
 assert.equal(short.bar.style.top,'70px');assert.equal(short.bar.style.height,'18.5px');
 assert.equal(neighbor.bar.style.top,'50px');
});

test('November 24: one-line fit at 5.9pt is preferred to two lines without changing other bars',()=>{
 const {bar,label}=fixture({base:13.6});
 label.textContent='2학년 과정평가형 산업기사(~11.30)';
 const neighbor=fixture({length:5});
 Object.defineProperty(label,'scrollWidth',{get(){return Math.ceil((parseFloat(label.style.fontSize)||13.6)*100/(5.95*1.6));}});
 assert.equal(fitDeskBarLabel(bar,1.6,13.6),true);
 assert.ok(Math.abs(parseFloat(label.style.fontSize)/1.6-5.9)<1e-8);
 assert.equal(fitDeskMultilineLabel(bar,1.6,60,13.6),false);
 assert.equal(bar.style.height,'18.5px');
 assert.equal(neighbor.label.style.fontSize,'');
 assert.equal(neighbor.bar.style.height,'18.5px');
});
test('one-line fitting never goes below 5.9pt when base is larger',()=>{
 const {bar,label}=fixture({length:100});
 assert.equal(fitDeskBarLabel(bar,1.6,13.6),false);
 assert.ok(Math.abs(parseFloat(label.style.fontSize)/1.6-5.9)<1e-8);
});

import '../apps/designer-studio/render-parity-preflight.js';
test('quality audit explicitly warns for a final truncated label on either surface',()=>{const page={width:100,height:100,role:'monthly-front',objects:[]};const overflow={title:'긴 일정',text:'긴 일정'};const issues=globalThis.ACDLRenderParityPreflight.comparePage(page,{...page,scheduleLabelOverflows:[overflow]});assert.equal(issues.length,1);assert.equal(issues[0].severity,'warning');assert.equal(issues[0].code,'DESK_SCHEDULE_LABEL_TRUNCATED');assert.match(issues[0].message,/긴 일정/);assert.deepEqual(globalThis.ACDLRenderParityPreflight.comparePage(page,page),[]);});


const {deskAdaptiveOptions,fitDeskAdaptiveLabels,packDeskAdaptiveBars}=globalThis.ACDLSharedSchedule;
test('legacy defaults recover automatically; explicit opt-out and text mode are preserved',()=>{
 assert.deepEqual(deskAdaptiveOptions({}),{minPt:5.3,lineLimit:4});
 assert.equal(deskAdaptiveOptions({autoBarHeight:false}),null);
 assert.equal(deskAdaptiveOptions({autoBarHeight:true,displayMode:'text'}),null);
 assert.deepEqual(deskAdaptiveOptions({autoBarHeight:true}),{minPt:5.3,lineLimit:4});
 assert.deepEqual(deskAdaptiveOptions({autoBarHeight:true,labelMinPt:3,labelMaxLines:99}),{minPt:5.3,lineLimit:4});
 const {bar,label}=fixture({length:25,width:130});
 Object.defineProperty(label,'scrollWidth',{get(){return Math.ceil((parseFloat(label.style.fontSize)||13.6)*130/(5.65*1.6));}});
 assert.equal(fitDeskBarLabel(bar,1.6,13.6),false);
 assert.equal(fitDeskBarLabel(bar,1.6,13.6,5.5),true);
 assert.equal(parseFloat(label.style.fontSize),5.6*1.6);
});
test('July range and crowded single-day labels expand without overlapping or crossing week bounds',()=>{
 const a=rowBar({lane:0,start:4,end:5,length:32}),b=rowBar({lane:1,start:4,end:5,length:32});
 const c=rowBar({lane:2,start:5,end:5,length:24});
 const unrelated=rowBar({lane:0,start:1,length:5});
 fitDeskAdaptiveLabels([a.bar,b.bar,c.bar,unrelated.bar],0,100,1.5,1.6,13.6,{minPt:5.5,lineLimit:3});
 for(const x of [a,b,c]){assert.equal(x.bar.dataset.deskLabelFit,'complete');assert.ok(Number(x.bar.dataset.deskLabelLines)>=2);}
 for(const [lower,upper] of [[a,b],[b,c]])assert.ok(parseFloat(upper.bar.style.top)+parseFloat(upper.bar.style.height)+1.5<=parseFloat(lower.bar.style.top)+1e-7);
 assert.ok(parseFloat(c.bar.style.top)>=0);assert.equal(unrelated.bar.style.height,'18.5px');
 assert.equal(parseFloat(unrelated.bar.style.top)+parseFloat(unrelated.bar.style.height),100);
});
test('maximum line setting prevents expansion beyond selected count; final ellipsis is explicit',()=>{
 const single=rowBar({start:4,end:5,length:60});
 fitDeskAdaptiveLabels([single.bar],0,100,1.5,1.6,13.6,{minPt:5.5,lineLimit:1});
 assert.equal(single.bar.dataset.deskLabelFit,'truncated');
 assert.equal(single.bar.style.height,'18.5px');
 const more=rowBar({start:4,end:5,length:60});
 fitDeskAdaptiveLabels([more.bar],0,100,1.5,1.6,13.6,{minPt:5.5,lineLimit:4});
 assert.equal(more.bar.dataset.deskLabelFit,'complete');assert.ok(Number(more.bar.dataset.deskLabelLines)<=4);
});
test('packing rejects overfull overlapping lanes without affecting other dates',()=>{
 const a=rowBar({start:2,end:4}),b=rowBar({lane:1,start:4,end:5});
 assert.equal(packDeskAdaptiveBars([a.bar,b.bar],0,30,1.5,new Map([[a.bar,18],[b.bar,18]])),null);
 b.bar.dataset.deskStart='5';
 assert.ok(packDeskAdaptiveBars([a.bar,b.bar],0,30,1.5,new Map([[a.bar,18],[b.bar,18]])));
});

test('July 16 three overlapping events share 52.5px with compact line spacing before ellipsis',()=>{
 const pxPerPt=1.15,base=8.5*pxPerPt,opts={height:16.5,base,pxPerPt};
 const items=[
  rowBar({...opts,lane:0,start:1,end:5,length:80,width:530}),
  rowBar({...opts,lane:1,start:5,length:39,width:106}),
  rowBar({...opts,lane:2,start:5,length:51,width:106})
 ];
 fitDeskAdaptiveLabels(items.map(x=>x.bar),0,52.5,1.5,pxPerPt,base,{minPt:5.5,lineLimit:3});
 for(const [i,{bar,label}] of items.entries()){
  assert.equal(bar.dataset.deskLabelFit,'complete');
  assert.equal(label.style.textOverflow,'clip');
  assert.ok(parseFloat(label.style.fontSize)/pxPerPt>=5.5-1e-7);
  assert.ok(Number(bar.dataset.deskLabelLines||1)<=3);
  assert.ok(parseFloat(bar.style.top)>=-1e-7);
  if(i>0)assert.ok(parseFloat(bar.style.top)+parseFloat(bar.style.height)+1.5<=parseFloat(items[i-1].bar.style.top)+1e-7);
 }
 assert.ok(parseFloat(items[0].bar.style.height)<16.5);
});
test('impossible long label does not prevent other overlapping full labels',()=>{
 const a=rowBar({lane:0,length:5}),b=rowBar({lane:1,length:24}),c=rowBar({lane:2,length:500});
 fitDeskAdaptiveLabels([a.bar,b.bar,c.bar],0,60,1.5,1.6,13.6,{minPt:5.5,lineLimit:3});
 assert.equal(a.bar.dataset.deskLabelFit,'complete');
 assert.equal(b.bar.dataset.deskLabelFit,'complete');
 assert.equal(c.bar.dataset.deskLabelFit,'truncated');
});

test('joint fit uses each segment date budget, not the tallest unrelated date header',()=>{
 const range=rowBar({start:4,end:5,length:60,width:190});
 const second=rowBar({lane:1,start:4,end:5,length:70,width:190});
 const neighbor=rowBar({start:1,length:5});
 const bounds=new Map([[range.bar,{top:0,bottom:69,dates:['1','2']}],[second.bar,{top:0,bottom:69,dates:['1','2']}],[neighbor.bar,{top:49,bottom:69,dates:['unrelated']}]]);
 assert.equal(fitDeskAdaptiveLabels([range.bar,second.bar,neighbor.bar],49,69,1.5,1.6,13.6,{minPt:5.3,lineLimit:4},bounds),true);
 for(const {bar} of [range,second,neighbor])assert.equal(bar.dataset.deskLabelFit,'complete');
 assert.ok(parseFloat(second.bar.style.top)<49);
 assert.ok(parseFloat(neighbor.bar.style.top)>=49);
});
test('three crowded labels at 5.3pt fit a two-plus-two-plus-one-line allocation',()=>{
 const pxPerPt=1.15,base=8.5*pxPerPt,opts={height:20,base,pxPerPt};
 const items=[rowBar({...opts,lane:0,start:1,end:5,length:78,width:530}),rowBar({...opts,lane:1,start:5,length:49,width:97}),rowBar({...opts,lane:2,start:5,length:54,width:97})];
 assert.equal(fitDeskAdaptiveLabels(items.map(x=>x.bar),0,45,1.5,pxPerPt,base,{minPt:5.3,lineLimit:4}),true);
 assert.deepEqual(items.map(x=>Number(x.bar.dataset.deskLabelLines||1)),[1,2,2]);
 for(const {bar,label} of items){assert.equal(bar.dataset.deskLabelFit,'complete');assert.ok(parseFloat(label.style.fontSize)>=5.3*pxPerPt-1e-8);}
 assert.ok(items.every(x=>parseFloat(x.bar.style.height)<20));
});
test('a larger two-line fit wins over a tiny one-line fit when space permits; four lines precede ellipsis',()=>{
 const a=rowBar({length:20,width:100});
 Object.defineProperty(a.label,'scrollWidth',{get(){return a.label.style.whiteSpace==='normal'?100:Math.ceil(parseFloat(a.label.style.fontSize)*100/(5.35*1.6));}});
 assert.equal(fitDeskAdaptiveLabels([a.bar],0,100,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(a.bar.dataset.deskLabelLines,'2');
 assert.equal(parseFloat(a.label.style.fontSize),13.6);
 const b=rowBar({length:70,width:100});
 assert.equal(fitDeskAdaptiveLabels([b.bar],0,100,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(b.bar.dataset.deskLabelFit,'complete');
 assert.equal(b.bar.dataset.deskLabelLines,'4');
});
test('split date blocks in same column are independent if dates do not overlap',()=>{
 const a=rowBar({start:2,length:5}),b=rowBar({lane:1,start:2,length:5});
 const bounds=new Map([[a.bar,{top:0,bottom:20,dates:['1']}],[b.bar,{top:20,bottom:40,dates:['8']}]]);
 assert.ok(packDeskAdaptiveBars([a.bar,b.bar],0,40,1.5,new Map([[a.bar,18],[b.bar,18]]),bounds));
});
test('when compact fitting cannot place all bars, report actual conflicting bar',()=>{
 const a=rowBar({start:2,length:5}),b=rowBar({lane:1,start:2,length:5}),c=rowBar({lane:3,start:6,length:5});
 const bounds=new Map([[a.bar,{top:0,bottom:17}],[b.bar,{top:0,bottom:17}],[c.bar,{top:0,bottom:17}]]);let blocked;
 assert.equal(fitDeskAdaptiveLabels([a.bar,b.bar,c.bar],0,17,1.5,1.6,13.6,{minPt:5.3,lineLimit:4},bounds,bar=>{blocked=bar}),false);
 assert.equal(blocked,b.bar);
});
test('geometry fitter measures adaptive labels before legacy fixed lane removal',()=>{
 const s=read('shared-screen-schedule.js'),branch=s.slice(s.indexOf('if(adaptive&&(style.autoBarHeight===true||legacyTooCrowded||legacyNeedsWrap())){'),s.indexOf('const lanes=Math.max(0,...rowBars'));
 assert.match(branch,/fitDeskAdaptiveLabels\(visible/);
 assert.match(branch,/dates\.map\(a=>a\.top\)/);
 assert.match(branch,/continue;/);
 assert.doesNotMatch(branch,/laneHeight|lane>=limit/);
});
test('after every full fit fails, final ellipsis uses the remaining lines and keeps the original title',()=>{
 const a=rowBar({length:400,width:80}),full=a.label.textContent;
 assert.equal(fitDeskAdaptiveLabels([a.bar],0,60,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(a.bar.dataset.deskLabelFit,'truncated');
 assert.equal(a.bar.dataset.deskLabelLines,'4');
 assert.equal(a.label.style.webkitLineClamp,'4');
 assert.equal(a.label.textContent,full);
});

test('cell optimizer uses extra lines to keep two long labels at the original font size',()=>{
 const items=[rowBar({lane:0,length:17,width:100,base:13.6}),rowBar({lane:1,length:19,width:100,base:13.6})];
 assert.equal(fitDeskAdaptiveLabels(items.map(x=>x.bar),0,75,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 for(const {bar,label} of items){assert.equal(bar.dataset.deskLabelFit,'complete');assert.equal(parseFloat(label.style.fontSize),13.6);assert.equal(bar.dataset.deskLabelLines,'2');}
});

test('three equally long labels share the font and decorative padding instead of favoring first lane',()=>{
 const items=[0,1,2].map(lane=>rowBar({lane,length:24,width:100,base:13.6}));
 const options={minPt:5.3,lineLimit:4};
 assert.equal(fitDeskAdaptiveLabels(items.map(x=>x.bar),0,67,1.5,1.6,13.6,options),true);
 const sizes=items.map(x=>Math.round(parseFloat(x.label.style.fontSize)/1.6*10)/10);
 for(const {bar} of items)assert.equal(bar.dataset.deskLabelFit,'complete');
 assert.ok(Math.min(...sizes)>5.3);
 assert.ok(Math.max(...sizes)-Math.min(...sizes)<=.4);
 const reversed=[0,1,2].map(lane=>rowBar({lane,length:24,width:100,base:13.6}));
 fitDeskAdaptiveLabels(reversed.map(x=>x.bar).reverse(),0,67,1.5,1.6,13.6,options);
 assert.deepEqual(reversed.map(x=>parseFloat(x.label.style.fontSize)),items.map(x=>parseFloat(x.label.style.fontSize)));
});

test('when full coverage is impossible, allocate a second visible line before enlarging complete neighbors',()=>{
 const items=[rowBar({lane:0,length:25,width:100}),rowBar({lane:1,length:25,width:100}),rowBar({lane:2,length:110,width:100})];
 assert.equal(fitDeskAdaptiveLabels(items.map(x=>x.bar),0,64,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(items[0].bar.dataset.deskLabelFit,'complete');
 assert.equal(items[1].bar.dataset.deskLabelFit,'complete');
 assert.equal(items[2].bar.dataset.deskLabelFit,'truncated');
 assert.ok(Number(items[2].bar.dataset.deskLabelLines)>=2);
});

test('long connected date chain maintains complete text and independent column geometry',()=>{
 const items=Array.from({length:7},(_,i)=>rowBar({lane:i%2,start:i,end:Math.min(6,i+1),length:30,width:200,base:13.6}));
 const lone=rowBar({lane:0,start:8,length:5,base:13.6});
 assert.equal(fitDeskAdaptiveLabels([...items.map(x=>x.bar),lone.bar],0,53,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 for(const {bar,label} of items){assert.equal(bar.dataset.deskLabelFit,'complete');assert.ok(parseFloat(label.style.fontSize)/1.6>=5.3-1e-8);}
 assert.equal(parseFloat(lone.label.style.fontSize),13.6);
 assert.equal(lone.bar.style.height,'18.5px');
});

function legacyDeskGeometry(items,style={}){
 const layer={offsetHeight:100,offsetWidth:700,dataset:{hiddenSchedule:'{}'},getBoundingClientRect:()=>({left:0,top:0,width:700,height:100}),querySelectorAll:()=>items.map(x=>x.bar).filter(x=>x.parentNode===layer)};
 const doc={defaultView:{getComputedStyle:node=>node===layer?{width:'700px',height:'100px'}:{borderBottomWidth:'1px',fontSize:'13.6px'}}};
 layer.ownerDocument=doc;
 const cells=Array.from({length:7},(_,i)=>{
   const area={left:i*100,top:0,width:100,height:100,bottom:100};
   const heading={getBoundingClientRect:()=>({bottom:22})};
   const block={dataset:{date:'2027-07-0'+(i+1)},children:[heading],getBoundingClientRect:()=>area,querySelector:()=>heading,querySelectorAll:()=>[]};
   return {getBoundingClientRect:()=>area,querySelectorAll:()=>[block]};
 });
 for(const {bar} of items){bar.dataset.deskRow='0';bar.parentNode=layer;bar.remove=()=>{bar.parentNode=null};}
 const page={clientWidth:1000,querySelector:()=>layer,querySelectorAll:()=>cells};
 const settings={fontSizePt:8.5,barHeight:20,displayMode:'bar',...style};
 const before=JSON.stringify(settings);
 globalThis.ACDLSharedSchedule.fitDeskCalendar(page,settings,[],13.6,'Arial',1000*25.4/72/1.6);
 assert.equal(JSON.stringify(settings),before,'must not migrate or save settings while rendering');
}
test('existing template with no adaptive setting recovers two overlapping multi-day labels before ellipsis',()=>{
 const items=[rowBar({lane:0,start:4,end:5,length:55,width:190}),rowBar({lane:1,start:4,end:5,length:65,width:190})];
 legacyDeskGeometry(items);
 for(const {bar,label} of items){assert.equal(bar.dataset.deskLabelFit,'complete');assert.ok(Number(bar.dataset.deskLabelLines)>=2);assert.ok(parseFloat(label.style.fontSize)>=5.3*1.6-1e-7);}
 assert.ok(parseFloat(items[1].bar.style.top)+parseFloat(items[1].bar.style.height)+1.5<=parseFloat(items[0].bar.style.top)+1e-6);
});
test('explicit opt-out remains fixed and short legacy schedule retains normal geometry',()=>{
 const items=[rowBar({lane:0,start:4,end:5,length:55,width:190}),rowBar({lane:1,start:4,end:5,length:65,width:190})];
 legacyDeskGeometry(items,{autoBarHeight:false});
 for(const {bar} of items)assert.equal(bar.dataset.deskLabelFit,'truncated');
 const short=[rowBar({length:5})],fixed=[rowBar({length:5})];
 legacyDeskGeometry(short);legacyDeskGeometry(fixed,{autoBarHeight:false});
 assert.deepEqual(short[0].bar.style,fixed[0].bar.style);
 assert.equal(short[0].bar.dataset.deskLabelFit,'complete');
});

// Word-aware measurement fixture: simulate browser keep-all / emergency
// wrapping of complete words. No stored titles are rewritten.
function wordFixture({title,width=100,base=13.6,lane=0,start=4,end=start,height=18.5}){
 const v=rowBar({length:title.length,width,base,lane,start,end,height});
 const label=v.label;label.textContent=title;
 const measured=()=>{
  const font=parseFloat(label.style.fontSize)||base,space=font*.32;
  const measure=t=>Array.from(t).reduce((sum,c)=>sum+font*(/\p{Script=Hangul}/u.test(c)?1:/\s/u.test(c)?.32:.57),0);
  if(label.style.whiteSpace!=='normal')return {lines:1,width:measure(title)};
  let row=0,lines=1,max=0;
  const add=(n,gap=0)=>{if(row&&row+gap+n>width){max=Math.max(max,row);row=0;lines++;}row+=row?gap+n:n;};
  for(const word of title.split(/\s+/)){
   const n=measure(word);
   if(label.style.overflowWrap==='anywhere'&&n>width){
    if(row){max=Math.max(max,row);row=0;lines++;}
    for(const c of Array.from(word))add(measure(c));
   }else add(n,space);
  }
  return {width:Math.max(max,row),lines};
 };
 Object.defineProperty(label,'scrollWidth',{get(){return Math.ceil(measured().width)}});
 Object.defineProperty(label,'scrollHeight',{get(){return Math.ceil(measured().lines*(parseFloat(label.style.lineHeight)||base))}});
 return v;
}
test('Russian word fits at a smaller font: prefer intact word over a larger emergency split',()=>{
 const title='Окончание дополнительных занятий',v=wordFixture({title,width:105});
 assert.equal(fitDeskAdaptiveLabels([v.bar],0,85,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(v.bar.dataset.deskLabelFit,'complete');
 assert.equal(v.bar.dataset.deskLabelWrap,'word');
 assert.equal(v.label.style.wordBreak,'keep-all');
 assert.equal(v.label.style.overflowWrap,'normal');
 assert.ok(parseFloat(v.label.style.fontSize)<13.6);
 assert.equal(v.label.textContent,title);
});
test('Korean eojeol and English/Russian words are retained in an overlapping group when possible',()=>{
 const a=wordFixture({title:'조기졸업식 церемония вручения дипломов',width:105,lane:0});
 const b=wordFixture({title:'여름방학식 Начало каникул',width:105,lane:1});
 assert.equal(fitDeskAdaptiveLabels([a.bar,b.bar],0,90,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 for(const v of [a,b]){assert.equal(v.bar.dataset.deskLabelFit,'complete');assert.equal(v.bar.dataset.deskLabelWrap,'word');assert.ok(parseFloat(v.label.style.fontSize)>=5.3*1.6-1e-8);}
 assert.ok(parseFloat(b.bar.style.top)+parseFloat(b.bar.style.height)+1.5<=parseFloat(a.bar.style.top)+1e-8);
});
test('Only an unavoidable oversized word uses emergency wrap; another complete label stays natural',()=>{
 const a=wordFixture({title:'Сверхдлинноесловобезпробелов',width:57,lane:0});
 const b=wordFixture({title:'학교 행사',width:57,lane:1});
 assert.equal(fitDeskAdaptiveLabels([a.bar,b.bar],0,100,1.5,1.6,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(a.bar.dataset.deskLabelFit,'complete');assert.equal(a.bar.dataset.deskLabelWrap,'emergency');
 assert.equal(b.bar.dataset.deskLabelFit,'complete');assert.notEqual(b.bar.dataset.deskLabelWrap,'emergency');
 assert.equal(a.label.textContent,'Сверхдлинноесловобезпробелов');
});
test('Fixed-height fallback also searches word-safe layouts before emergency wraps',()=>{
 const v=wordFixture({title:'Окончание дополнительных занятий',width:105});
 assert.equal(fitDeskBarLabel(v.bar,1.6,13.6,5.3),false);
 assert.equal(fitDeskMultilineLabel(v.bar,1.6,80,13.6,{minPt:5.3,lineLimit:4}),true);
 assert.equal(v.bar.dataset.deskLabelWrap,'word');
});
test('Bilingual separator gets a DOM-only break opportunity, preserving the exact label and idempotence',()=>{
 const title='학교 행사·Церемония',v=wordFixture({title,width:100});
 const label=v.label;
 label.children=[];
 label.ownerDocument={createElement:tag=>({tag}),createTextNode:text=>({text})};
 label.replaceChildren=(...nodes)=>{label.children=nodes.filter(n=>n.tag);assert.equal(nodes.filter(n=>!n.tag).map(n=>n.text).join(''),title);};
 fitDeskBarLabel(v.bar,1.6,13.6,5.3);
 fitDeskBarLabel(v.bar,1.6,13.6,5.3);
 assert.equal(label.children.length,1);assert.equal(label.children[0].tag,'wbr');assert.equal(label.textContent,title);
});

// At a compact line-height the actual Korean/Cyrillic glyph rectangles may
// extend beyond the CSS line box. Simulate fractional DOM rectangles at each
// zoom, including the bilingual break opportunity and post-pack height change.
function rectFixture({title,width,base,lane,start,end,zoom=1,extraInk=2,lateInk=0}){
 const item=wordFixture({title:title.replace('·','· '),width,base,lane,start,end,height:16.5});
 const {bar,label}=item;
 label.textContent=title;
 const rect=(left,top,w,h)=>({left,top,width:w,height:h,right:left+w,bottom:top+h});
 const outer=()=>rect(0,parseFloat(bar.style.top)*zoom,width*zoom,parseFloat(bar.style.height)*zoom);
 bar.getBoundingClientRect=outer;
 const lh=()=>parseFloat(label.style.lineHeight)||base;
 const count=()=>Math.max(1,Math.round(label.scrollHeight/lh()));
 const box=()=>{const b=outer(),h=count()*lh()*zoom;return rect(0,(b.top+b.bottom-h)/2,width*zoom,h);};
 const ink=()=>{const b=box(),h=(lh()+extraInk+(parseFloat(bar.style.top)!==70?lateInk:0))*zoom;
  return Array.from({length:count()},(_,i)=>rect(0,b.top+i*lh()*zoom+(lh()*zoom-h)/2,Math.min(width,label.scrollWidth)*zoom,h));};
 label.getBoundingClientRect=box;
 label.ownerDocument={createRange:()=>({selectNodeContents(){},getClientRects:ink,getBoundingClientRect(){const rs=ink();return rect(0,rs[0].top,label.scrollWidth*zoom,rs.at(-1).bottom-rs[0].top);}})};
 return item;
}
test('July 16 full Korean/Russian labels: actual ink fits all three bars, date spacing and order at four zooms',()=>{
 for(const zoom of [.75,1,1.4,2]){
  const pxPerPt=1.15,base=8.5*pxPerPt,opts={base,zoom};
  const items=[
   rectFixture({...opts,title:'단축수업(4교시,급식)·Период гибкого учебного графика в конце семестра(4урока, питание)',width:530,lane:0,start:1,end:5}),
   rectFixture({...opts,title:'여름방학식(4교시, 급식)·Начало каникул',width:106,lane:1,start:5,end:5,lateInk:1.5}),
   rectFixture({...opts,title:'조기졸업식(초등)·церемония вручения дипломов',width:106,lane:2,start:5,end:5,lateInk:1.5})
  ];
  const titles=items.map(x=>x.label.textContent);
  assert.equal(fitDeskAdaptiveLabels(items.map(x=>x.bar),24,83,1.5,pxPerPt,base,{minPt:5.3,lineLimit:4}),true);
  for(const [i,{bar,label}] of items.entries()){
   assert.equal(bar.dataset.deskLabelFit,'complete',label.textContent);
   assert.equal(label.textContent,titles[i]);
   assert.ok(parseFloat(label.style.fontSize)>=5.3*pxPerPt-1e-8);
   assert.ok(Number(bar.dataset.deskLabelLines||1)<=4);
   const b=bar.getBoundingClientRect(),t=label.ownerDocument.createRange().getBoundingClientRect();
   assert.ok(t.top>=b.top+.9*zoom&&t.bottom<=b.bottom-.9*zoom,JSON.stringify({zoom,i,b,t}));
   assert.equal(label.style.overflow,'visible');
   assert.ok(b.top>=24*zoom-1e-6&&b.bottom<=83*zoom+1e-6);
   if(i)assert.ok(b.bottom+1.5*zoom<=items[i-1].bar.getBoundingClientRect().top+1e-6);
  }
 }
});
test('width-only one-line candidate is rejected when DOM reports two lines',()=>{
 const item=rectFixture({title:'학교·Церемония',width:90,base:9.775,lane:0,start:5,end:5});
 Object.defineProperty(item.label,'scrollWidth',{get(){return 80}});
 Object.defineProperty(item.label,'scrollHeight',{get(){return 2*(parseFloat(item.label.style.lineHeight)||9.775)}});
 assert.equal(fitDeskAdaptiveLabels([item.bar],0,45,1.5,1.15,9.775,{minPt:5.3,lineLimit:4}),true);
 assert.equal(item.bar.dataset.deskLabelFit,'complete');
 assert.equal(item.bar.dataset.deskLabelLines,'2');
 assert.ok(parseFloat(item.bar.style.height)>=2*parseFloat(item.label.style.lineHeight)+2);
});


test('top-rule calendar cells, mini backgrounds and schedule overlay share a continuous vertical grid without changing column gutters',()=>{
 const css=read('shared-screen-calendar-presentation.css');
 assert.match(css,/column-gap:var\(--calendar-grid-column-gap,var\(--calendar-grid-gap\)\)!important;row-gap:var\(--calendar-grid-row-gap,var\(--calendar-grid-gap\)\)!important/);
 assert.match(css,/\.calendar-grid-geometry\.calendar-grid-geometry\.grid-top-rules\s*\{--calendar-grid-row-gap:0px\}/);
 assert.equal((css.match(/--calendar-grid-row-gap:0px/g)||[]).length,1);
 assert.match(css,/--calendar-grid-gap: 6px/);
 assert.match(css,/\.calendar-grid-geometry\.calendar-grid-geometry\.grid-boxed[^\n]+\{gap:0!important\}/);
 assert.match(css,/\.calendar>\.cell\.mini-host,.*\.shared-month-day-cell:has\(\.cell-mini-calendar\)\{background:var\(--calendar-mini-background\)!important\}/);
 assert.match(css,/\.cell-mini-calendar\{background:transparent\}/);
 assert.match(read('shared-screen-schedule.js'),/const bottomInset=2;/);
});
