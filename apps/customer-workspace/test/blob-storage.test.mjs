import test from 'node:test';
import assert from 'node:assert/strict';
import {assetDigest,assetKey,uniqueAsset,quotaMessage} from '../src/lib/projects/blob-storage.ts';
test('different URL blobs with identical bytes share one exact asset key',async()=>{
 const one=new Blob([new Uint8Array([1,2,3])],{type:'image/png'}),two=new Blob([new Uint8Array([1,2,3])],{type:'image/png'});
 assert.equal(await assetKey(one),await assetKey(two));
 assert.notEqual(await assetKey(one),await assetKey(new Blob([new Uint8Array([1,2,4])],{type:'image/png'})));
 assert.notEqual(await assetKey(one),await assetKey(new Blob([new Uint8Array([1,2,3])],{type:'image/jpeg'})));
 assert.equal(await assetDigest(one),'039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81');
});
test('same original asset is budgeted exactly once even when referenced many times',()=>{
 const map=new Map();let bytes=0;
 for(let i=0;i<143;i++)assert.equal(uniqueAsset(map,'sha256:image/png',()=>{bytes+=10*1024*1024;return 'asset-id';}),'asset-id');
 assert.equal(bytes,10*1024*1024);assert.equal(map.size,1);
});
test('quota warning distinguishes new asset bytes, allocated capacity and usage',async()=>{
 const message=await quotaMessage(250*1024*1024,{estimate:async()=>({quota:100*1024*1024,usage:2*1024*1024})});
 assert.match(message,/250\.0MB/);assert.match(message,/2\.0MB \/ 할당량 100\.0MB/);assert.match(message,/기존 저장본은 유지/);
 assert.match(await quotaMessage(1,undefined),/브라우저 저장 공간이 부족/);
});
