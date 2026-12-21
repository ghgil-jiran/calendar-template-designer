import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../apps/designer-studio/canvas-selection.js';

const read=path=>readFileSync(new URL('../apps/designer-studio/'+path,import.meta.url),'utf8');
const core=read('features/studio-runtime-core.js'), editing=read('features/object-editing.js'), layout=read('features/object-editing-workspace-layout-v38.js');
const markup=read('index.html'), css=read('designer-studio-overrides.css');
function slice(source,start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a);return source.slice(a,b);}
const selectCode=slice(core,'function selectInsertedObject(','function createSchoolTextObject(');
const graphicCode=slice(core,'function createGraphicElement(','function renderGraphicsLibraries(');
const textCode=slice(editing,'function addElement(','function resolveElementImageSource(');
const graphics=['shapes','frames','vectors'];
const classes=(...initial)=>{const set=new Set(initial);return {contains:k=>set.has(k),add:k=>set.add(k),remove:k=>set.delete(k),toggle(k,v){if(v)set.add(k);else set.delete(k);}}};

test('graphic picker is no longer unconditionally hidden and each category has its own section',()=>{
 assert.doesNotMatch(css,/#objectDrawer\s*\{\s*display\s*:\s*none\s*!important/);
 assert.match(css,/#objectDrawer:not\(\.te-graphic-picker\)/);
 for(const kind of graphics)assert.match(markup,new RegExp('data-open-library="'+kind+'"[\\s\\S]*data-graphic-kind="'+kind+'"'));
 const sections=[...graphics.map(kind=>({dataset:{graphicKind:kind},classList:classes()})),{dataset:{},classList:classes()}];
 const drawer={classList:classes('hidden'),querySelector:()=>heading},heading={textContent:''},input={value:'old query',dispatchEvent(){this.sent=true;}};
 const sidebar={classList:classes('library-filter-hidden')},body={querySelectorAll:()=>sections};
 const context=vm.createContext({window:{},drawer,body,host:{querySelectorAll:()=>[sidebar]},$:()=>input,Event:class{},showAddPopover(open){context.popover=open;},switchObjectLibrary(tab){assert.equal(tab,'graphics');drawer.classList.remove('hidden');}});
 vm.runInContext(slice(layout,' const legacySwitch=',' const priorNavigator='),context);
 for(const kind of graphics){input.value='old';context.window.switchObjectLibrary(kind);assert.equal(context.popover,false);assert.equal(drawer.classList.contains('hidden'),false);assert.equal(drawer.classList.contains('te-graphic-picker'),true);assert.deepEqual(sections.filter(s=>!s.classList.contains('library-filter-hidden')).map(s=>s.dataset.graphicKind),[kind]);assert.equal(input.value,'');assert.equal(input.sent,true);}
 assert.equal(sidebar.classList.contains('library-filter-hidden'),false);
});

for(const category of ['desk','poster'])for(const selected of ['none','single','multiple','calendar'])test(`${category}: ${selected} -> new object exclusively selected; previous objects unchanged`,()=>{
 const page=[{id:'old1',type:'text',x:10},{id:'old2',type:'image-frame',x:50}],orig=structuredClone(page),selection=globalThis.ACDLCanvasSelection.createSelectionStore(id=>page.find(o=>o.id===id)),drawer={classList:classes()},scope={value:'page'},history=[];
 if(selected==='single')selection.selectOnly('old1','page');
 if(selected==='multiple')selection.replace([{id:'old1',scope:'page'},{id:'old2',scope:'page'}]);
 const context=vm.createContext({project:{productType:{category,pageSize:{width:260,height:180}}},selectedElementId:selected==='single'?'old1':selected==='multiple'?'old2':null,selectedElementScope:'page',selectedDate:'old-date',calendarEditing:selected==='calendar',monthTitleEditing:selected==='calendar',inspectorActiveTab:'style',inspectorDirty:false,pendingImageElementId:null,pendingImageElementScope:null,
  confirmDiscardInspectorChanges:()=>true,resetInspectorEditState(){context.inspectorDirty=false;context.pendingImageElementId=null;},el:id=>id==='elementScope'?scope:id==='objectDrawer'?drawer:{click(){}},pageElements:()=>page,masterElements:()=>[],snapshot:()=>history.push(structuredClone(page)),findSemanticPlacement:x=>x,maxZ:()=>2,render(){selection.sync({id:context.selectedElementId,scope:context.selectedElementScope});},showEditorToast(){}});
 vm.runInContext(selectCode+graphicCode+textCode,context);
 for(const [kind,id] of [['shape','rounded'],['image-frame','rounded'],['vector','test'],['text',null],['image',null]]){
  const n=page.length;
  if(id)context.createGraphicElement(kind,id);else context.addElement(kind);
  assert.equal(page.length,n+1);const added=page.at(-1);assert.equal(added.type,kind);assert.equal(context.selectedElementId,added.id);assert.equal(context.selectedElementScope,'page');assert.deepEqual(selection.views().map(v=>v.id),[added.id]);assert.equal(context.calendarEditing,false);assert.equal(context.monthTitleEditing,false);assert.equal(context.inspectorActiveTab,'content');assert.deepEqual(page.slice(0,2),orig);assert.equal(history.at(-1).length,n);
 }
 const n=page.length;context.confirmDiscardInspectorChanges=()=>false;assert.equal(context.createGraphicElement('shape','rounded'),false);assert.equal(page.length,n);
});
