import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('apps/designer-studio/features/object-add-menu.js');
function harness(native=true){
 const events={},classes=new Set(['hidden']),attributes={},style={},trigger={dataset:{},disabled:false,contains:x=>x===trigger,getClientRects:()=>[{}],getBoundingClientRect:()=>({top:40,bottom:80,left:20}),setAttribute:(k,v)=>attributes[k]=v,focus(){this.focused=true}};
 let topLayer=false,actions=0,insertions=[];const timers=[];
 const menu={style,offsetWidth:300,offsetHeight:45,contains:x=>x===item,classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)},setAttribute(){},removeAttribute(){},matches:()=>topLayer};
 if(native){menu.showPopover=()=>topLayer=true;menu.hidePopover=()=>topLayer=false;}
 const item={closest:()=>item,disabled:false},drawer={classList:{add(){}}},graphics={addEventListener:(name,fn)=>graphics.click=fn};
 const document={body:{append:v=>assert.equal(v,menu)},getElementById:id=>({openObjectDrawerBtn:trigger,teAddPopover:menu,objectDrawer:drawer,teOpenGraphics:graphics,openCommonGraphicsBtn:{click:()=>actions++}}[id]),addEventListener:(name,fn,capture)=>{(events[name]||=[]).push({fn,capture})}};
 const context={document,window:{innerWidth:800,innerHeight:500,addEventListener(){},createGraphicElement:(...args)=>insertions.push(args)},setTimeout:fn=>timers.push(fn)};
 runInNewContext(source,context);
 const dispatch=(name,target,extra={})=>{const e={target,preventDefault(){},stopImmediatePropagation(){this.stopped=true},...extra};for(const {fn} of events[name]||[]){fn(e);if(e.stopped)break;}return e};
 return {insertions,flush:()=>{for(const fn of timers.splice(0))fn();},trigger,menu,item,classes,attributes,style,events,graphics,dispatch,get topLayer(){return topLayer},get actions(){return actions}};
}
test('toolbar menu initializes before editor runtimes and legacy listeners cannot steal click',()=>{
 const h=harness();assert.equal(h.trigger.dataset.addMenuReady,'true');
 h.events.click.push({fn:()=>assert.fail('legacy handler ran')});
 h.dispatch('click',h.trigger);assert.equal(h.attributes['aria-expanded'],'true');assert.equal(h.topLayer,true);assert.equal(h.classes.has('hidden'),false);assert.equal(h.style.top,'85px');
 h.dispatch('scroll',{});assert.equal(h.topLayer,true);
 h.dispatch('keydown',h.trigger,{key:'Escape'});assert.equal(h.topLayer,false);assert.equal(h.trigger.focused,true);
});
test('fallback and item/external clicks close normally, graphics click retained',()=>{
 const h=harness(false);h.dispatch('click',h.trigger);assert.equal(h.classes.has('hidden'),false);
 h.dispatch('click',h.item);assert.equal(h.classes.has('hidden'),false);h.flush();assert.equal(h.classes.has('hidden'),true);
 h.dispatch('click',h.trigger);h.dispatch('click',{});assert.equal(h.classes.has('hidden'),true);
 h.graphics.click();assert.equal(h.actions,1);
});
test('index loads independent menu script before shared runtime and removed duplicate binding',()=>{
 const index=read('apps/designer-studio/index.html'),v38=read('apps/designer-studio/features/object-editing-workspace-layout-v38.js');
 assert.ok(index.indexOf('features/object-add-menu.js')<index.indexOf('features/studio-runtime-core.js'));
 assert.doesNotMatch(v38,/showAddPopover|positionAddPopover/);
});

test('delegates all dynamically rendered graphic cards exactly once including nested thumbnail targets',()=>{
 const h=harness();
 for(const [key,kind,id] of [['frameAdd','image-frame','circle'],['shapeAdd','shape','rect'],['vectorAdd','vector','leaf']]){
  const card={dataset:{[key]:id},disabled:false},nested={closest:selector=>selector.includes('#objectDrawer')?card:null};
  const e=h.dispatch('click',nested);assert.equal(e.stopped,true);
  const result=h.insertions.at(-1);assert.equal(result[0],kind);assert.equal(result[1],id);assert.equal(result[2].scope,'page');
 }
 assert.equal(h.insertions.length,3);
});
test('graphic creation inserts into the latest page array after normalization, selects it and records one undo',()=>{
 const core=read('apps/designer-studio/features/studio-runtime-core.js');
 const source=core.slice(core.indexOf('function createGraphicElement('),core.indexOf('function renderGraphicsLibraries('));
 let page=[],master=[],history=[],renderCount=0,closed=0;
 const context={project:{productType:{pageSize:{height:180,width:260}}},preview:false,selectedPage:()=>({id:'p'}),confirmDiscardInspectorChanges:()=>true,
  el:id=>id==='elementScope'?{value:'master'}:{classList:{add:()=>closed++}},masterElements:()=>master,pageElements:()=>{page=[...page];return page;},
  maxZ:()=>{page=[...page];return 5;},findSemanticPlacement:base=>base,snapshot:()=>{history.push(JSON.stringify(page));page=[...page];},
  resetInspectorEditState(){},calendarEditing:true,monthTitleEditing:true,selectedElementId:null,selectedElementScope:null,render:()=>{renderCount++;},showEditorToast(){}};
 context.window=context;
 runInNewContext(read("apps/designer-studio/editor-session.js"),context);
 runInNewContext(source,context);
 for(const [kind,id] of [['image-frame','circle'],['shape','rect'],['vector','leaf']]){
  const item=context.createGraphicElement(kind,id,{scope:'page'});
  assert.equal(page.at(-1).id,item.id);assert.equal(context.selectedElementId,item.id);assert.equal(context.selectedElementScope,'page');assert.equal(item.type,kind);
  if(kind==='image-frame'){assert.equal(item.frameType,'circle');assert.equal(item.image.src,'');}
 }
 assert.equal(master.length,0);assert.equal(page.length,3);assert.equal(history.length,3);assert.equal(renderCount,3);assert.equal(closed,3);
 assert.equal(context.calendarEditing,false);assert.equal(context.monthTitleEditing,false);
 assert.equal(new Set(page.map(p=>p.id)).size,3);
 context.confirmDiscardInspectorChanges=()=>false;assert.equal(context.createGraphicElement('image-frame','rect'),null);assert.equal(page.length,3);assert.equal(history.length,3);
});

test('graphics drawer is hidden only when closed, and every menu type has its own graphics section',()=>{
 const css=read('apps/designer-studio/designer-studio-overrides.css'),html=read('apps/designer-studio/index.html'),layout=read('apps/designer-studio/features/object-editing-workspace-layout-v38.js');
 assert.doesNotMatch(css,/#objectDrawer\s*\{[^}]*display\s*:\s*none\s*!important/);
 assert.match(css,/#objectDrawer\.hidden\s*\{[^}]*display\s*:\s*none\s*!important/);
 for(const kind of ['shapes','frames','vectors']){
  assert.ok(html.includes('data-open-library="'+kind+'"'));assert.ok(html.includes('data-graphics-kind="'+kind+'"'));
 }
 assert.match(layout,/section\.dataset\.graphicsKind!==kind/);
});



test('TE and UE share the compact picker render contract and preset creation',()=>{
 const context={};runInNewContext(read('apps/designer-studio/photo-frame-model.js'),context);
 runInNewContext(read('apps/designer-studio/editor-session.js'),context);
 const model=context.ACDLEditorSession,shape=model.objectOptions('shape'),frames=model.objectOptions('frame',{author:true});
 assert.equal(shape.length,20);assert.equal(frames.length,23);assert.ok(frames.some(item=>item[0]==='asymmetric-geometric-wide'||item.id==='asymmetric-geometric-wide'));assert.equal(model.objectOptions('frame').length,4);
 const pageSize={width:260,height:180};
 const frame=model.createPresetElement('frame','circle',pageSize,{author:true});
 assert.equal(frame.type,'image-frame');assert.ok(Math.abs(frame.width*260-frame.height*180)<1e-8);assert.equal(frame.frameType,'circle');
 for(const [id,dash] of [['line','solid'],['line-dashed','dashed'],['line-dotted','dotted'],['line-bold','solid']]){
  const elem=model.createPresetElement('shape',id,pageSize);assert.equal(elem.shapeType,'line');assert.equal(elem.style.dash,dash);
 }
 assert.throws(()=>model.createPresetElement('frame','heart',pageSize));
 assert.equal(model.createPresetElement('frame','heart',pageSize,{author:true}).frameType,'heart');
 assert.equal(model.createPresetElement('frame','asymmetric-geometric-wide',pageSize,{author:true}).frameType,'asymmetric-geometric-wide');
 const doc={createElement(tag){return {tag,children:[],classList:{add(){}},setAttribute(){},append(...nodes){for(const n of nodes){this.children.push(n);if(typeof n==='object')n.parentNode=this;}},replaceChildren(...nodes){this.children=[];this.append(...nodes);},addEventListener(k,v){this[k]=v;},remove(){this.parentNode.children=this.parentNode.children.filter(n=>n!==this);}}},createTextNode(s){return s;}};
 const host=doc.createElement('div');host.ownerDocument=doc;let picks=[],closes=0;
 let dispose=model.mountObjectPicker(host,{kind:'shape',options:shape,onPick:id=>picks.push(id),onClose:()=>closes++});
 const section=host.children[0],grid=section.children[1];assert.equal(section.className,'editor-object-picker');assert.equal(grid.children.length,20);grid.children[0].click();assert.deepEqual(picks,['rect']);section.children[0].children[1].click();assert.equal(closes,1);dispose();assert.equal(host.children.length,0);
 const ue=read('apps/customer-workspace/src/features/editor/photo-editor.tsx'),te=read('apps/designer-studio/features/object-add-menu.js'),css=read('apps/customer-workspace/src/app/globals.css');
 assert.match(ue,/model\.mountObjectPicker/);assert.match(te,/ACDLEditorSession\.mountObjectPicker/);assert.match(css,/shared-object-picker\.css/);
});
