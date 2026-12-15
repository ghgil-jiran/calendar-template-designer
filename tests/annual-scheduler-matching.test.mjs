import {test} from 'node:test';
import assert from 'node:assert/strict';
await import('../apps/designer-studio/project-document.js');
const {matchLinedAnnual}=globalThis.ACDLProjectDocument;
function fixture(){
 const editorObjects=[];
 for(let m=1;m<=12;m++){
  const x=3+(m-1)%4*23,y=12+Math.floor((m-1)/4)*27;
  const add=(role,bounds,extra={})=>editorObjects.push({slotId:'p2.'+role+'.'+m+(extra.entry?'.'+extra.entry:''),role,month:m,bounds,...extra});
  add('scheduler-frame',{x,y,width:22,height:26});
  add('scheduler-heading',{x:x+1,y:y+1,width:20,height:4},{text:m+'월',textStyle:{sizeCqw:2}});
  add('scheduler-card',{x:x+1,y:y+6,width:20,height:4},{text:'월별 설명 '+m,textStyle:{sizeCqw:1.3}});
  for(let entry=1;entry<=3;entry++)add('schedule-entry',{x:x+1,y:y+10+entry*4,width:20,height:3},{entry});
 }
 return {arrangement:'scheduler',composition:{columns:4},editorObjects};
}
test('regular annual scheduler maps to one standard editable lined layout',()=>{
 const result=matchLinedAnnual(fixture(),3);
 assert.equal(result.columns,4);assert.equal(result.startMonth,3);
 assert.equal(result.style.scheduleRowsPerMonth,3);
 assert.equal(result.style.scheduleMonthNotes[12],'월별 설명 12');
 assert.equal(result.sourceIds.length,72);
 assert.equal(result.style.titleSize,20);
});
test('irregular or incomplete source preserves legacy objects instead of forced mapping',()=>{
 const source=fixture();source.editorObjects.find(o=>o.role==='schedule-entry'&&o.month===7).bounds.x=3;
 assert.equal(matchLinedAnnual(source,3),null);
 const incomplete=fixture();incomplete.editorObjects.pop();assert.equal(matchLinedAnnual(incomplete,3),null);
});

test('TC regular scheduler imports as one event list and reports each source slot as reviewed',async()=>{
 await import('../apps/designer-studio/calendar-domain-bridge.js');
 const doc=globalThis.ACDLProjectDocument,source=fixture();
 const months=Array.from({length:12},(_,i)=>(i+2)%12+1);
 const pages=[{pageRole:'cover'},{pageRole:'inside-front',...source},...months.flatMap(month=>[{pageRole:'month-front',month},{pageRole:'month-back',month}]),{pageRole:'inside-back'},{pageRole:'back-cover'}].map((page,i)=>({pageIndex:i+1,slots:[],editorObjects:[],...page}));
 const spec={schemaVersion:'designer-slots.v1',canvas:{year:2027,startMonth:3},pages};
 const draft=doc.createThemeDeskDraft({year:2027,start_month:3,title:'표준 테스트',design_spec:spec},{sizePresetId:'desk-standard'},{sizePresets:{desk:[{id:'desk-standard',width:260,height:180}]},buildMonths:globalThis.ACDLCalendarDomain.buildTwelveMonths},{},{allowMissingOriginals:true});
 const target=draft.book.pageInstances.find(p=>p.role==='cover-back');
 const objects=draft.book.elementsByPage[target.id];
 assert.equal(objects.length,1);
 assert.equal(objects[0].type,'event-list');assert.equal(objects[0].scheduleLayoutType,'schedule-lined-grid');
 assert.equal(objects[0].style.scheduleMonthNotes[3],'월별 설명 3');assert.equal(objects[0].startMonth,3);
 const audit=doc.describeThemeImportMatches(draft,spec).find(p=>p.pageIndex===2);
 assert.equal(audit.schedulerMatch.status,'review');
 assert.equal(audit.rules[source.editorObjects[0].slotId].status,'review');
});
