import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const ctx={};runInNewContext(readFileSync(new URL('../apps/designer-studio/shared-page-object-model.js',import.meta.url),'utf8'),ctx);
const m=ctx.ACDLPageObjectModel,plain=x=>JSON.parse(JSON.stringify(x));
test('range styles preserve other ranges and JSON save/reopen',()=>{
 const t='존중하는 어린이',a=m.textRunPatch(t,{},0,2,{fontFamily:'Nanum Pen Script',fontSize:28,color:'#285c43'}),b=m.textRunPatch(t,a,1,3,{fontSize:20});
 assert.equal(b.textRuns.length,3);assert.equal(b.textRuns[0].fontSize,28);assert.equal(b.textRuns[1].fontFamily,'Nanum Pen Script');assert.equal(b.textRuns[2].fontSize,20);
 assert.ok(m.validTextRuns(t,plain(b).textRuns));assert.equal(m.textRunPatch(t,b,0,3,{}).textRuns.length,0);
 assert.equal(m.validTextRuns('😀',[{start:0,end:1,fontSize:20}]),false);
});
test('adjacent fixed texts combine without modifying source or removing gaps elsewhere',()=>{
 const a={id:'a',type:'text',content:'존중',x:10,y:12,width:5,height:5,style:{fontFamily:'Nanum Pen Script',fontSize:28,color:'#285c43'}},b={...a,id:'b',content:'하는 어린이',x:15,width:20,style:{fontFamily:'Noto Sans KR',fontSize:14,color:'#555555'}};
 const c={...b,id:'c',x:50},before=JSON.stringify([a,b,c]),parts=m.adjacentTextParts([a,b,c],a),merged=m.mergeTextParts(parts);
 assert.equal(parts.length,2);assert.equal(merged.id,'a');assert.equal(merged.content,'존중하는 어린이');assert.equal(merged.width,25);assert.equal(merged.style.textRuns[0].end,2);assert.equal(JSON.stringify([a,b,c]),before);
});
test('shared renderer emits exact text in one line container and rejects stale ranges',()=>{
 const doc={createElement(){return {style:{},dataset:{},children:[],append(n){this.children.push(n)}}},createTextNode(text){return {textContent:text}}};
 const node={ownerDocument:doc,replaceChildren(child){this.child=child}},t='꿈을 꾸는 어린이',style={fontReferenceWidthPx:1000,...m.textRunPatch(t,{},0,1,{fontSize:28,color:'#285c43'})};
 assert.ok(m.renderTextRuns(node,t,style));assert.equal(node.child.children.map(x=>x.textContent).join(''),t);assert.equal(node.child.children[0].style.fontSize,'2.8000000000000003cqw');assert.equal(m.renderTextRuns(node,'다른 문구',style),false);
});
test('old and new contact modes preserve order, selection and website inclusion',()=>{
 const school={contacts:[{id:'p',label:'대표전화',phone:'123'},{id:'f',label:'팩스',fax:'456'}],website:'https://example.org'};
 assert.match(m.renderSchoolContacts(school,{contactLayout:'flow'}),/flex-wrap:wrap/);assert.doesNotMatch(m.renderSchoolContacts(school),/example.org/);
 const inline=m.renderSchoolContacts(school,{contactLayout:'inline-website'});assert.match(inline,/flex-wrap:nowrap/);assert.ok(inline.indexOf('123')<inline.indexOf('456'));assert.match(inline,/example.org/);
 assert.doesNotMatch(m.renderSchoolContacts(school,{contactLayout:'inline-website',contactSelection:['p:phone']}),/example.org/);
 assert.match(m.renderSchoolContacts(school,{contactLayout:'stacked-website'}),/line-height:1.6/);
});
test('logo group translation centers bounding box, keeps relative positions and excludes unrelated content',()=>{
 const a={id:'logo',x:40,y:20,width:5,height:5,metadata:{logoGroupId:'g'}},b={...a,id:'name',x:46,width:28},c={...b,id:'english',y:24,width:25},other={...a,id:'other',metadata:{}};
 const original=JSON.stringify([a,b,c,other]),result=m.centeredLogoLayouts([a,b,c,other],'g');assert.equal(result.length,3);assert.equal(result[0].x,33);assert.equal(result[1].x,39);assert.equal(result[2].y,24);assert.equal((result[0].x+result[1].x+result[1].width)/2,50);assert.equal(JSON.stringify([a,b,c,other]),original);assert.equal(m.centeredLogoLayouts([a,{...b,locked:true},c],'g').length,0);
});

test('reference-sized text tracking retains authoring appearance and scales in customer/print',()=>{
 const fitCtx={};runInNewContext(readFileSync(new URL('../apps/designer-studio/editor-canvas-fit.js',import.meta.url),'utf8'),fitCtx);
 const fit=fitCtx.ACDLEditorCanvasFit;
 const values=[7.9,-0.4,0,3.25],near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
 for(const productType of [{category:'desk',pageSize:{width:260,height:180}},{category:'desk',pageSize:{width:180,height:260}},{category:'poster',pageSize:{width:420,height:297}}]){
  const {width,height}=productType.pageSize;
  const author=fit.fixedCanvasViewport({pageWidth:width,pageHeight:height,availableWidth:1200,availableHeight:800,physicalSize:productType.category==='poster'}).designWidth;
  const print=width*96/25.4;
  for(const spacing of values)for(const align of ['left','center','right','justify','distributed']){
   const style={fontReferenceWidthPx:982.6771653543308,fontSize:22.5,letterSpacing:spacing,textAlign:align},before=JSON.stringify(style);
   const css=m.textLetterSpacingCss(style,productType),basis=['justify','distributed'].includes(align)?style.fontReferenceWidthPx:author;
   assert.match(css,/cqw$/);near(parseFloat(css)*author/100,spacing*author/basis);
   near(parseFloat(css)*print/100,spacing*print/basis);assert.equal(JSON.stringify(style),before);
  }
 }
});
test('tracking keeps explicit em and unscaled legacy styles, and handles invalid values',()=>{
 const p={category:'desk',pageSize:{width:260,height:180}};
 assert.equal(m.textLetterSpacingCss({letterSpacing:5},p),'5px');
 assert.equal(m.textLetterSpacingCss({fontReferenceWidthPx:0,letterSpacing:-2},p),'-2px');
 assert.equal(m.textLetterSpacingCss({fontReferenceWidthPx:980,letterSpacingEm:-0.02,letterSpacing:5},p),'-0.02em');
 assert.equal(m.textLetterSpacingCss({fontReferenceWidthPx:980,letterSpacing:'bad'},p),'0cqw');
 assert.equal(m.textLetterSpacingCss({fontReferenceWidthPx:980,letterSpacing:5},{}),'5px');
});
test('TE and generated UE use the common tracking function without alignment-specific replacement',()=>{
 const src=readFileSync(new URL('../apps/designer-studio/features/object-editing.js',import.meta.url),'utf8');
 const fn=src.slice(src.indexOf('function applyTextElementStyles('),src.indexOf('function startElementPointer('));
 assert.match(fn,/node\.style\.letterSpacing=window\.ACDLPageObjectModel\.textLetterSpacingCss\(style,project\.productType\)/);
 assert.equal((fn.match(/node\.style\.letterSpacing=/g)||[]).length,1);
});
