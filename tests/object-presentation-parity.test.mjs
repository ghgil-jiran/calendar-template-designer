import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
await import('../apps/designer-studio/shared-page-object-model.js');
await import('../apps/designer-studio/template-print-preflight.js');
await import('../apps/designer-studio/render-parity-preflight.js');
await import('../apps/designer-studio/inspector-graphic.js');
const model=globalThis.ACDLPageObjectModel;
const read=name=>fs.readFileSync(new URL('../apps/designer-studio/'+name,import.meta.url),'utf8');
function functionText(file,name){const content=read(file),start=content.indexOf('function '+name+'(');assert.ok(start>=0);return content.slice(start,content.indexOf('\n}',start)+2);}
test('monthly linked logo fitting and photo adjustments propagate to 12 counterparts without replacing source, binding or print origin',()=>{
 const source={id:'m0.logo',type:'image-frame',style:{strokeWidth:3},image:{fit:'contain',scale:1.4,offsetX:5,offsetY:-3,brightness:140,contrast:65,saturation:0,flipX:true,flipY:false,binding:'school.profile.logo',src:'source'},printSource:{id:'source-print'}};
 const others=Array.from({length:11},(_,i)=>({id:'m'+(i+1)+'.logo',type:'image-frame',image:{fit:'cover',scale:1,src:'photo-'+i,assetId:'asset-'+i,previewSrc:'preview-'+i,binding:'school.profile.logo',focalPoint:{x:.25,y:.75}},printSource:{id:'print-'+i}}));
 const context={window:{ACDLPageObjectModel:model},sourceElement:()=>source,selectedPage:()=>({role:'monthly-front'}),inspectorDirty:false,matchingMonthlyObjectsFor:()=>[source,...others],snapshot(){},markDirty(){},render(){},showEditorToast(){},monthlyMasterLabel:()=>'',structuredClone};
 vm.runInNewContext(functionText('features/object-editing.js','applySelectedMonthlySettings')+"\napplySelectedMonthlySettings('style')",context);
 others.forEach((other,i)=>{for(const key of ['fit','scale','offsetX','offsetY','brightness','contrast','saturation','flipX','flipY'])assert.equal(other.image[key],source.image[key]);assert.equal(other.image.src,'photo-'+i);assert.equal(other.image.assetId,'asset-'+i);assert.equal(other.image.previewSrc,'preview-'+i);assert.equal(other.image.binding,'school.profile.logo');assert.deepEqual(other.image.focalPoint,{x:.25,y:.75});assert.equal(other.printSource.id,'print-'+i);});
 const reopened=JSON.parse(JSON.stringify(others));assert.equal(reopened[10].image.scale,1.4);
});
test('semantic and free image fit reset preserves data and does not touch non-image objects',()=>{
 for(const type of ['image','semantic-object']){const target={type,image:{src:'other',binding:'school.profile.logo',scale:2,offsetX:9,offsetY:9,fit:'cover',brightness:130}};model.copyImagePresentation({type,image:{fit:'contain',scale:1,offsetX:0,offsetY:0}},target);assert.deepEqual(target.image,{src:'other',binding:'school.profile.logo',fit:'contain',scale:1,offsetX:0,offsetY:0});model.copyImagePresentation({type},target);assert.deepEqual(target.image,{src:'other',binding:'school.profile.logo'});}
 const target={type:'text',image:{scale:5}};model.copyImagePresentation({type:'text',image:{scale:1}},target);assert.equal(target.image.scale,5);
});
test('source photo and vector filters have explicit print preservation only for active settings',()=>{
 const core=read('features/studio-runtime-core.js');assert.match(core,/view\.shadow\?' data-print-preserve-filter="vector-shadow"'/);assert.match(core,/\[im\.brightness,im\.contrast,im\.saturation\]\.some\(v=>v!=null&&Number\(v\)!==100\)/);assert.match(core,/img\.dataset\.printPreserveFilter="photo-adjustment"/);
 const source=read('features/preview-pdf-review-export.js'),code=source.match(/function normalizePrintCompositing\(root\)\{[\s\S]*?\n \}/)[0];
 const nodes=[['brightness(1.4) contrast(.65) saturate(0)',true],['drop-shadow(3px 2px 5px black)',true],['brightness(1) contrast(1) saturate(1)',false],['blur(2px)',false]].map(([filter,preserve])=>({filter,hasAttribute:()=>preserve,dataset:{},style:{setProperty(k,v){this[k]=v}}}));
 vm.runInNewContext(code+'\nnormalizePrintCompositing(root)',{root:{querySelectorAll:()=>nodes},getComputedStyle:n=>({filter:n.filter,backdropFilter:'none',mixBlendMode:'normal'})});
 assert.deepEqual(nodes.map(n=>n.style.filter||n.filter),['brightness(1.4) contrast(.65) saturate(0)','drop-shadow(3px 2px 5px black)','none','none']);
});
test('reference text effects remain equivalent at editor width and scale proportionally in print',()=>{
 const desk={category:'desk',pageSize:{width:260,height:180}},style={fontReferenceWidthPx:850};
 const width=model.textEffectLengthCss(4,style,desk);assert.ok(width.endsWith('cqw'));assert.ok(Math.abs(parseFloat(width)*850/100-4)<1e-9);assert.ok(Math.abs(parseFloat(width)*(260*96/25.4)/100-4*(260*96/25.4)/850)<1e-9);assert.equal(model.textEffectLengthCss(4,{},desk),'4px');
});
test('vector shadow offset is saved and legacy defaults remain compatible',()=>{
 const item={type:'vector',assetId:'book',colors:{}};globalThis.ACDLInspectorGraphic.apply(item,'style',{shadow:'true',shadowX:'4',shadowY:'-3',shadowBlur:'7'});assert.equal(item.shadowX,4);assert.equal(item.shadowY,-3);assert.equal(item.shadowBlur,7);
});
test('year title rule accepted only for valid annual calendar data, and dotted shape supported',()=>{
 const rule={mode:'accent',color:'#123456',width:.5,accentColor:'#abcdef',accentWidth:.9,accentLength:25,offset:1};
 const annual={id:'year',type:'year-calendar',style:{monthTitleRule:rule}};const shape={id:'shape',type:'shape',style:{dash:'dotted'}};
 const p={template:{id:'fixture',version:'1',masterElements:{}},productType:{pageSize:{width:260,height:180,unit:'mm'}},settings:{},book:{pageInstances:[{id:'cover',role:'cover'}],elementsByPage:{cover:[annual,shape]}}};
 const errors=()=>globalThis.ACDLTemplatePrintPreflight.analyze(p).issues.filter(i=>i.code==='STYLE_NOT_CATALOGED');
 assert.equal(errors().length,0);annual.style.monthTitleRule={...rule,width:99};assert.equal(errors().length,1);annual.type='text';annual.style.monthTitleRule=rule;assert.equal(errors().length,1);
});
test('style mismatch is detected even when page geometry is identical',()=>{
 const page=filter=>({role:'monthly-front',width:850,height:600,objects:[{id:'logo',type:'image',geometry:{},paint:{image:{filter}}}]});
 assert.equal(globalThis.ACDLRenderParityPreflight.comparePage(page('saturate(0)'),page('saturate(0)')).length,0);
 assert.ok(globalThis.ACDLRenderParityPreflight.comparePage(page('saturate(0)'),page('none')).some(i=>i.code==='RGB_OBJECT_STYLE_MISMATCH'));
});
