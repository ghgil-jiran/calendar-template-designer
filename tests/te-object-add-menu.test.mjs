import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('apps/designer-studio/features/object-add-menu.js');
function harness(native=true){
 const events={},classes=new Set(['hidden']),attributes={},style={},trigger={dataset:{},disabled:false,contains:x=>x===trigger,getClientRects:()=>[{}],getBoundingClientRect:()=>({top:40,bottom:80,left:20}),setAttribute:(k,v)=>attributes[k]=v,focus(){this.focused=true}};
 let topLayer=false,actions=0;
 const menu={style,offsetWidth:300,offsetHeight:45,contains:x=>x===item,classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)},setAttribute(){},removeAttribute(){},matches:()=>topLayer};
 if(native){menu.showPopover=()=>topLayer=true;menu.hidePopover=()=>topLayer=false;}
 const item={closest:()=>item,disabled:false},drawer={classList:{add(){}}},graphics={addEventListener:(name,fn)=>graphics.click=fn};
 const document={body:{append:v=>assert.equal(v,menu)},getElementById:id=>({openObjectDrawerBtn:trigger,teAddPopover:menu,objectDrawer:drawer,teOpenGraphics:graphics,openCommonGraphicsBtn:{click:()=>actions++}}[id]),addEventListener:(name,fn,capture)=>{(events[name]||=[]).push({fn,capture})}};
 const context={document,window:{innerWidth:800,innerHeight:500,addEventListener(){}},queueMicrotask:fn=>fn()};
 runInNewContext(source,context);
 const dispatch=(name,target,extra={})=>{const e={target,preventDefault(){},stopImmediatePropagation(){this.stopped=true},...extra};for(const {fn} of events[name]||[]){fn(e);if(e.stopped)break;}return e};
 return {trigger,menu,item,classes,attributes,style,events,graphics,dispatch,get topLayer(){return topLayer},get actions(){return actions}};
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
 h.dispatch('click',h.item);assert.equal(h.classes.has('hidden'),true);
 h.dispatch('click',h.trigger);h.dispatch('click',{});assert.equal(h.classes.has('hidden'),true);
 h.graphics.click();assert.equal(h.actions,1);
});
test('index loads independent menu script before shared runtime and removed duplicate binding',()=>{
 const index=read('apps/designer-studio/index.html'),v38=read('apps/designer-studio/features/object-editing-workspace-layout-v38.js');
 assert.ok(index.indexOf('features/object-add-menu.js')<index.indexOf('features/studio-runtime-core.js'));
 assert.doesNotMatch(v38,/showAddPopover|positionAddPopover/);
});
