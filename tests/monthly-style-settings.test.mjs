import test from 'node:test';import assert from 'node:assert/strict';
import '../apps/designer-studio/monthly-style-settings-model.js';
const model=globalThis.ACDLMonthlyStyleSettings;
function project(){return {template:{resources:{colorTheme:{primary:'#123456'}},settings:{graphicPackage:{id:'pdf'}}},book:{pageInstances:[{role:'monthly-front',calendarYear:2027,calendarMonth:3,monthKey:'2027-03'},{role:'monthly-front',calendarYear:2027,calendarMonth:4,monthKey:'2027-04'}],monthlyStyleOverrides:[{monthKey:'2027-03',tokens:{primary:'#abc123',plannerBackground:'#ffffff'},objectStyles:{title:{fontWeight:700}}}],elementsByPage:{a:[{graphicSource:{pdfSource:{documentId:'immutable'}}}]}}};}
test('reading existing month styles never mutates the project',()=>{const p=project(),before=structuredClone(p),rows=model.rows(p);assert.equal(rows[0].color,'#abc123');assert.equal(rows[1].color,'');assert.deepEqual(p,before);});
test('editing one month preserves other tokens, explicit object styles, backgrounds and package revision',()=>{const p=project(),before=structuredClone(p),rows=model.rows(p);rows[1].color='#987654';model.apply(p,rows);assert.deepEqual(p.book.monthlyStyleOverrides[0],before.book.monthlyStyleOverrides[0]);assert.equal(p.book.monthlyStyleOverrides[1].tokens.primary,'#987654');assert.deepEqual(p.book.elementsByPage,before.book.elementsByPage);assert.deepEqual(p.template,before.template);const saved=JSON.parse(JSON.stringify(p));assert.equal(model.rows(saved)[1].color,'#987654');});
test('invalid colors fail atomically; blank restores common primary without deleting other tokens',()=>{const p=project(),before=structuredClone(p),rows=model.rows(p);rows[0].color='red';assert.throws(()=>model.apply(p,rows));assert.deepEqual(p,before);rows[0].color='';model.apply(p,rows);assert.equal(p.book.monthlyStyleOverrides[0].tokens.primary,undefined);assert.equal(p.book.monthlyStyleOverrides[0].tokens.plannerBackground,'#ffffff');});
import '../apps/designer-studio/shared-page-object-model.js';
const shared=globalThis.ACDLPageObjectModel;
test('month color link uses calendar year and month for both page faces; source style stays fixed',()=>{
 const p=project();p.book.pageInstances.push({role:'monthly-front',calendarYear:2028,calendarMonth:3,monthKey:'2028-03'});
 const rows=model.rows(p);rows[0].accent='#445566';rows[0].background='#effafa';rows[2].color='#ff0000';model.apply(p,rows);
 const shape={style:{fill:'#aa0000',stroke:'#112233',monthlyColorLinks:{fill:'background',stroke:'accent'}}};
 const text={style:{color:'#000000',monthlyColorLinks:{color:'primary'}}};
 const original=structuredClone(p);
 assert.equal(shared.resolveMonthlyElement(p,{calendarYear:2027,calendarMonth:3,role:'monthly-back'},shape).style.fill,'#effafa');
 assert.equal(shared.resolveMonthlyElement(p,{calendarYear:2027,calendarMonth:3},shape).style.stroke,'#445566');
 assert.equal(shared.resolveMonthlyElement(p,{calendarYear:2028,calendarMonth:3},text).style.color,'#ff0000');
 assert.equal(shared.resolveMonthlyElement(p,{role:'cover-front'},text).style.color,'#000000');
 assert.equal(shared.resolveMonthlyElement(p,{calendarYear:2028,calendarMonth:4},text).style.color,'#123456');
 assert.deepEqual(p,original);assert.equal(shape.style.fill,'#aa0000');
 const reopened=JSON.parse(JSON.stringify(p));assert.equal(shared.resolveMonthlyElement(reopened,{monthKey:'2027-03'},shape).style.fill,'#effafa');
 delete shape.style.monthlyColorLinks;assert.equal(shared.resolveMonthlyElement(p,{monthKey:'2027-03'},shape).style.fill,'#aa0000');
});
test('new theme background leaves original planner background and unlinked objects untouched',()=>{
 const p=project(),rows=model.rows(p);rows[0].background='#123123';model.apply(p,rows);
 assert.equal(p.book.monthlyStyleOverrides[0].tokens.plannerBackground,'#ffffff');
 const item={style:{fill:'#445566',background:false}};assert.strictEqual(shared.resolveMonthlyElement(p,{monthKey:'2027-03'},item),item);
 assert.deepEqual(shared.validMonthlyLinks({color:'primary',fontSize:'accent',fill:'unknown',stroke:'background'}),{color:'primary',stroke:'background'});
});
test('new entry never overwrites an existing different month; multi-field validation is atomic',()=>{
 const p=project();p.book.monthlyStyleOverrides.unshift({monthKey:'2028-05',tokens:{primary:'#112233'}});
 let rows=model.rows(p);assert.equal(rows[0].color,'#abc123');assert.equal(rows[1].color,'');rows[1].accent='#111111';model.apply(p,rows);
 assert.equal(p.book.monthlyStyleOverrides.find(x=>x.monthKey==='2028-05').tokens.primary,'#112233');
 assert.equal(p.book.monthlyStyleOverrides.find(x=>x.monthKey==='2027-04').tokens.accent,'#111111');
 const before=structuredClone(p);rows=model.rows(p);rows[0].background='pink';assert.throws(()=>model.apply(p,rows));assert.deepEqual(p,before);
});
test('page composition picker restores recorded selection and distinguishes explicit custom choice',async()=>{
 const {readFile}=await import('node:fs/promises');const source=await readFile(new URL('../apps/designer-studio/features/template-settings-refresh-runtime.js',import.meta.url),'utf8');
 assert.match(source,/effectiveType=nativeType===null\?recorded:nativeType/);
 assert.match(source,/nativeType=e\.target\.value;renderNativePageSettings/);
 assert.match(source,/nativeType=chosen\.id;renderNativePageSettings/);
});
