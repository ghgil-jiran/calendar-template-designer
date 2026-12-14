import test from 'node:test';
import assert from 'node:assert/strict';
import {orderSpec,previewAmount,previewCart,putPreviewCart,updatePreviewCart,referenceQuote,validOrderOptions} from '../src/lib/projects/order-draft.ts';
const project=(category,width,height,pages)=>({productType:{category,pageSize:{width,height}},book:{pageInstances:Array(pages).fill({})}});
test('only reviewed product configurations show example prices',()=>{
 const desk=orderSpec(project('desk',260,180,28));
 const poster=orderSpec(project('poster',420,297,2));
 assert.equal(previewAmount(desk,101),606000);
 assert.equal(previewAmount(poster,100),140000);
 assert.equal(previewAmount(desk,0),null);
 assert.equal(orderSpec(project('poster',420,594,1)).referenceOnly,true);
 assert.equal(referenceQuote(orderSpec(project('poster',420,594,1)),{quantity:100,note:''}),null);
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

test('reference quotes show observed VAT-inclusive totals and leave unverified combinations blank',()=>{
 const desk=orderSpec(project('desk',260,180,28));
 const poster=orderSpec(project('poster',297,420,2));
 const options={quantity:100,note:'',printing:'컬러양면',coating:'무광 (단면)'};
 assert.deepEqual(referenceQuote(poster,options),{productAmount:140000,shipping:4000,total:144000});
 assert.equal(referenceQuote(poster,{...options,printing:'컬러단면'}),null);
 assert.equal(referenceQuote(poster,{...options,coating:'유광 (단면)'}),null);
 assert.equal(validOrderOptions(poster,{...options,printing:'컬러단면'}),true);
 assert.deepEqual(referenceQuote(desk,{quantity:1,note:''}),{productAmount:13800,shipping:4000,total:17800});
 assert.equal(referenceQuote(desk,{quantity:2,note:''}),null);
 assert.deepEqual(referenceQuote(desk,{quantity:101,note:''}),{productAmount:606000,shipping:12000,total:618000});
});
