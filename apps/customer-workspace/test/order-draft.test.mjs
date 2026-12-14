import test from 'node:test';
import assert from 'node:assert/strict';
import {orderSpec,previewAmount,previewCart,putPreviewCart,updatePreviewCart} from '../src/lib/projects/order-draft.ts';
const project=(category,width,height,pages)=>({productType:{category,pageSize:{width,height}},book:{pageInstances:Array(pages).fill({})}});
test('only reviewed product configurations show example prices',()=>{
 const desk=orderSpec(project('desk',260,180,28));
 const poster=orderSpec(project('poster',420,297,2));
 assert.equal(previewAmount(desk,101),606000);
 assert.equal(previewAmount(poster,100),140000);
 assert.equal(previewAmount(desk,0),null);
 assert.equal(orderSpec(project('poster',420,594,1)),null);
});
test('preview cart replaces the entry only on an explicit add for that project',()=>{
 const data=new Map();
 globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const spec=orderSpec(project('desk',260,180,28));
 const options={quantity:101,note:''};
 putPreviewCart('project',1,spec,options);
 assert.equal(previewCart()[0].revision,1);
 assert.throws(()=>putPreviewCart('project',2,spec,{...options,quantity:0}));
 assert.equal(previewCart()[0].revision,1);
 putPreviewCart('project',2,spec,options);
 assert.deepEqual(previewCart().map(item=>item.revision),[2]);
 updatePreviewCart('project',{quantity:120,note:'수정'});
 assert.deepEqual(previewCart().map(item=>[item.revision,item.options.quantity]),[[2,120]]);
});
