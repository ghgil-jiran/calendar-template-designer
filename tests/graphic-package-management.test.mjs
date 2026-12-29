import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/graphic-package-model.js';
const model=globalThis.ACDLGraphicPackageModel;
const pkg=(id,extra={})=>({id,name:id,size:'desk-standard',pages:{},...extra});
test('PDF only packages show registered original instead of empty claim',()=>{
 const p=pkg('a',{pdfDocuments:[{id:'doc',kind:'background',sha256:'abc'},{id:'ref',kind:'reference'}]});
 assert.equal(model.count(p),0);assert.equal(model.pdfCount(p),1);
 assert.match(model.summary(p),/1개 배경 PDF/);
 assert.match(model.representative(p,()=>null).label,/PDF 원본 등록됨/);
 assert.equal(model.representative(pkg('empty'),()=>null).label,'등록된 배경 없음');
});
test('candidate matching ignores whitespace and case but does not match empty packages by content',()=>{
 const list=[pkg('a',{name:'샘플 D'}),pkg('b',{name:' 샘플  d '}),pkg('c',{name:'샘플 D',size:'poster-a3'}),pkg('d')];
 const groups=model.duplicateGroups(list,()=>null);
 assert.deepEqual(groups.get('a').map(x=>x.id),['b']);assert.equal(groups.get('c').length,0);assert.equal(groups.get('d').length,0);
});
test('immutable source matching preserves different page assignments and sizes',()=>{
 const f=id=>({originalAssetId:id==='a1'||id==='b1'?'same':id});
 const a=pkg('first',{pages:{cover:{graphicId:'a1'}}}),b=pkg('second',{pages:{cover:{graphicId:'b1'}}}),c=pkg('third',{pages:{'month-front':{graphicId:'b1'}}});
 const groups=model.duplicateGroups([a,b,c],f);
 assert.deepEqual(groups.get('first').map(x=>x.id),['second']);assert.equal(groups.get('third').length,0);
});
