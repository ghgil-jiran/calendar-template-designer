import test from 'node:test';
import assert from 'node:assert/strict';
import {omitUnusedMonthlyPhotos} from '../src/server/published-image-selection.ts';
test('only unreferenced monthly photo uploads are omitted from fresh customer source',()=>{
 const asset=(id,origin='editor-monthly-photo')=>({id,src:'acdl-asset://'+id,origin});
 const source={template:{resources:{assets:[asset('used'),asset('hidden'),asset('by-id'),asset('unused'),asset('background','editor-page-background')]},masterElements:{m:[{src:'acdl-asset://hidden',visible:false}]}},book:{elementsByPage:{p:[{src:'acdl-asset://used'},{assetRef:{id:'by-id'}}]}}};
 const before=JSON.stringify(source);
 const result=omitUnusedMonthlyPhotos(source);
 assert.deepEqual(result.template.resources.assets.map(a=>a.id),['used','hidden','by-id','background']);
 assert.equal(JSON.stringify(source),before);
 assert.deepEqual(result.book,source.book);
 assert.deepEqual(result.template.masterElements,source.template.masterElements);
});
test('indirect references from other assets are protected and missing metadata is retained',()=>{
 const candidate={id:'ref',origin:'editor-monthly-photo',src:'acdl-asset://ref'};
 const source={template:{resources:{assets:[candidate,{id:'missing',origin:'editor-monthly-photo'},{id:'background',origin:'editor',src:candidate.src}]}}};
 assert.equal(omitUnusedMonthlyPhotos(source),source);
});
