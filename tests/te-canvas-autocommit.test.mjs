import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source=path=>readFileSync(new URL('../apps/designer-studio/'+path,import.meta.url),'utf8');
function setup(category='desk', appMode='designer', mode='template'){
  const pages={
    first:[{id:'text',type:'text',x:10,y:10,width:20,height:15},{id:'image',type:'image',x:30,y:30,width:20,height:10,lockAspect:true}],
    second:[{id:'text',type:'text',x:10,y:10,width:20,height:15}]
  };
  const master=[{id:'common',type:'text',x:8,y:8,width:20,height:10}];
  const events={},undo=[];
  let warned=0,dirty=0,accept=false;
  const ctx={
    appMode,project:{mode,productType:{category,pageSize:category==='desk'?{width:260,height:180}:{width:420,height:594}}},preview:false,
    selectedElementId:null,selectedElementScope:null,inspectorDirty:false,pendingCanvasGeometrySaveId:null,inspectorNotice:{},
    document:{addEventListener:(type,handler)=>events[type]=handler,activeElement:{tagName:'BODY'}},
    pageElements:()=>pages.first,masterElements:()=>master,
    el:()=>({getBoundingClientRect:()=>({left:0,top:0,width:1000,height:1000}),disabled:false}),
    renderFreeElements(){},startElementPointer(){},moveElementPointer(){},endElementPointer(){},resetEditorViewState(){},
    confirmDiscardInspectorChanges(){if(!ctx.inspectorDirty)return true;warned++;return accept},
    snapshot(){undo.push(JSON.stringify(pages))},history:undo,markDirty(){dirty++},
    syncInspectorCanvasGeometry(){},renderInspector(){ctx.inspectorDirty=ctx.pendingCanvasGeometrySaveId!==null&&ctx.pendingCanvasGeometrySaveId===ctx.selectedElementId},
    render(){ctx.renderInspector()},renderObjectRecommendations(){},
    ACDLCanvasInput:{capturePointer:()=>()=>{},keyboardCommand:e=>e.command}
  };
  ctx.window=ctx;vm.createContext(ctx);
  for(const path of ['canvas-geometry.js','canvas-selection.js','canvas-gesture.js','features/object-editing-sprint2-runtime.js'])vm.runInContext(source(path),ctx);
  function select(id,scope='page',handle='move'){
    const box={dataset:{elementId:id,scope},classList:{add(){},contains(){return false}},style:{}};
    ctx.startElementPointer({preventDefault(){},stopPropagation(){},target:{dataset:{handle}},pointerId:1,clientX:0,clientY:0},box);
  }
  function drag(x,y){ctx.moveElementPointer({clientX:x,clientY:y});ctx.endElementPointer({pointerId:1})}
  function nudge(){events.keydown({preventDefault(){},command:{type:'nudge',deltaX:1,deltaY:2}})}
  return {ctx,pages,master,select,drag,nudge,undo,warned:()=>warned,dirty:()=>dirty,allow:()=>accept=true};
}
for(const category of ['desk','poster'])test(category+' move, resize, nudge commit to draft and next object requires no save',()=>{
  const t=setup(category),[text,image]=t.pages.first;
  t.select('text');t.drag(50,20);
  assert.equal(text.x,15);assert.equal(text.y,12);
  assert.equal(t.ctx.inspectorDirty,false);
  t.select('image','page','e');t.drag(40,0);
  assert.equal(image.width,24);assert.equal(image.height,12);
  t.nudge();assert.equal(image.x,31);assert.equal(image.y,32);
  t.select('text');t.drag(0,0);
  assert.equal(t.warned(),0);assert.equal(t.ctx.pendingCanvasGeometrySaveId,null);
  assert.equal(t.pages.second[0].x,10);
  assert.equal(t.undo.length,3);assert.ok(t.dirty()>0);
});
test('existing master scope is retained, without an extra save',()=>{
  const t=setup();t.select('common','master');t.drag(20,0);
  assert.equal(t.master[0].x,10);assert.equal(t.ctx.selectedElementScope,'master');assert.equal(t.ctx.inspectorDirty,false);
});
test('manual inspector drafts still require confirmation before move or nudge',()=>{
  const t=setup();t.select('text');t.drag(0,0);t.ctx.inspectorDirty=true;
  t.select('text');t.drag(40,0);t.nudge();
  assert.equal(t.warned(),2);assert.equal(t.pages.first[0].x,10);
  t.allow();t.select('text');t.drag(40,0);assert.equal(t.pages.first[0].x,14);assert.equal(t.ctx.inspectorDirty,false);
});
test('non-TE editing mode retains its existing behavior',()=>{
  const t=setup('desk','designer','calendar-workspace');
  t.select('text');t.drag(30,0);
  assert.equal(t.ctx.pendingCanvasGeometrySaveId,'text');assert.equal(t.ctx.inspectorDirty,true);
});
