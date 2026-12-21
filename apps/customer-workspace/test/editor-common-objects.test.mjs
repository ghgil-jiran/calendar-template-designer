import test from 'node:test';
import assert from 'node:assert/strict';
import {canvasKeyboardCommand,createEditorSession,applyEditor} from '../src/lib/editor/session.ts';
const photo=(id,extra={})=>({id,type:'image-frame',role:'monthly-image',x:10,y:15,width:30,height:20,image:{src:'template:'+id,fit:'contain',scale:1.2,offsetX:4,offsetY:2},permissions:{replaceImage:true,imageFit:true},...extra});
const logo=id=>({id,type:'semantic-object',role:'school-logo',binding:'school.profile.logo',x:70,y:5,width:15,height:8,showTitle:false,showCaption:false,sampleContent:{image:'logo'}});
function project(poster=false){return {format:'acdl-project',settings:{year:2027,startMonth:3},productType:{category:poster?'poster':'desk',pageSize:{width:poster?420:260,height:poster?594:180}},template:{masters:{calendar:{}},masterElements:{}},book:{school:{name:'학교',profile:{logo:{image:'logo'}}},pageInstances:[{id:'a',role:poster?'poster-annual':'monthly-front',masterId:'m',calendarYear:2027,calendarMonth:3},{id:'b',role:poster?'poster-annual':'monthly-front',masterId:'n',calendarYear:2027,calendarMonth:4},{id:'cover',role:'cover-front',masterId:'c'}],elementsByPage:{a:[photo('a-photo'),logo('a-logo'),{id:'slogan',type:'text',binding:'school.slogan',x:10,y:2,width:30,height:5,style:{fontSize:14}},{id:'year',type:'text',binding:'calendar.year',x:30,y:3,width:10,height:5},{id:'background',type:'image',role:'graphic-package-background',src:'bg',x:0,y:0,width:100,height:100,permissions:{replaceImage:true}}],b:[photo('b-photo',{x:25,image:{src:'other',fit:'cover',scale:1.8,offsetX:-12,offsetY:3}}),logo('b-logo')],cover:[photo('cover-photo')]}}};}
const assets=[{id:'new',url:'blob:new'}];
const selectPhoto=s=>{s.setPage('a');const t=s.targets('a').find(t=>t.elementId==='a-photo');s.select(t);return t;};
const item=(s,page,id)=>s.getDocument().book.elementsByPage[page].find(e=>e.id===id);

test('monthly front photo supports moving/resizing and layout sharing leaves recipient image fit intact',()=>{
 const p=project(),s=createEditorSession({project:p,assets}),before=structuredClone(p);selectPhoto(s);assert.equal(s.selection().rights.resize,true);assert.equal(s.counterparts().length,1);
 s.editPhoto({layout:{x:20,y:18,width:40,height:25}},{layoutAll:true});assert.equal(item(s,'b','b-photo').x,20);assert.equal(item(s,'b','b-photo').image.scale,1.8);assert.equal(item(s,'cover','cover-photo').x,10);assert.deepEqual(p,before);
 s.undo();assert.equal(item(s,'a','a-photo').x,10);assert.equal(item(s,'b','b-photo').x,25);s.redo();assert.equal(item(s,'b','b-photo').width,40);
});
test('image sharing uses one undo step and preserves other frames, crop and logo',()=>{
 const p=project(),s=createEditorSession({project:p,assets});selectPhoto(s);s.editPhoto({photoId:'new'},{imageAll:true});assert.equal(item(s,'a','a-photo').image.src,'blob:new');assert.equal(item(s,'b','b-photo').image.src,'blob:new');assert.equal(item(s,'b','b-photo').image.scale,1.8);assert.equal(item(s,'b','b-photo').image.offsetX,-12);assert.equal(item(s,'b','b-photo').x,25);assert.equal(item(s,'b','b-logo').bindingEnabled,undefined);
 s.undo();assert.equal(item(s,'a','a-photo').image.src,'template:a-photo');assert.equal(item(s,'b','b-photo').image.src,'other');s.redo();const reopened=applyEditor(p,JSON.parse(JSON.stringify(s.getState())),[{id:'new',url:'blob:reopened'}]);assert.equal(reopened.book.elementsByPage.b[0].image.src,'blob:reopened');
});
test('default template image can be copied without saving a temporary URL in editor state',()=>{
 const p=project(),s=createEditorSession({project:p,assets});selectPhoto(s);s.applyAcrossPages({image:true});assert.equal(item(s,'b','b-photo').image.src,'template:a-photo');assert.ok(!JSON.stringify(s.getState()).includes('template:'));const source=structuredClone(p);source.book.elementsByPage.a[0].image.src='restored:template';assert.equal(applyEditor(source,s.getState(),assets).book.elementsByPage.b[0].image.src,'restored:template');
});
test('poster and duplex-style pages use the same text styling and matching image actions',()=>{
 const p=project(true);p.book.pageInstances=p.book.pageInstances.slice(0,2);const s=createEditorSession({project:p,assets});const text=s.targets('a').find(t=>t.elementId==='slogan');assert.equal(text.rights.content,true);s.select(text);s.editPhoto({textStyle:{fontStyle:'italic',textDecoration:'underline',fontWeight:700}});assert.equal(item(s,'a','slogan').style.fontStyle,'italic');assert.equal(applyEditor(p,JSON.parse(JSON.stringify(s.getState())),assets).book.elementsByPage.a[2].style.textDecoration,'underline');
 const l=s.targets('a').find(t=>t.role==='school-logo');assert.equal(l.rights.imageFit,true);s.select(l);s.editPhoto({fit:{fit:'contain',scale:1.3,offsetX:5,offsetY:-2}});assert.equal(item(s,'a','a-logo').image.scale,1.3);s.applyAcrossPages({layout:true});assert.equal(item(s,'b','b-logo').x,70);
});
test('ambiguous or missing counterparts are skipped instead of changing unrelated photos',()=>{
 const p=project();p.book.elementsByPage.b.push(photo('extra'));const s=createEditorSession({project:p,assets});selectPhoto(s);assert.equal(s.counterparts().length,0);s.editPhoto({photoId:'new'},{imageAll:true});assert.equal(item(s,'b','b-photo').image.src,'other');assert.equal(item(s,'b','extra').image.src,'template:extra');
 p.book.elementsByPage.a[0].metadata={correspondenceKey:'main'};p.book.elementsByPage.b[0].metadata={correspondenceKey:'main'};const explicit=createEditorSession({project:p,assets});selectPhoto(explicit);assert.equal(explicit.counterparts().length,1);
});
test('backgrounds, linked year content and locked recipients remain protected',()=>{
 const p=project(true);p.book.elementsByPage.b[0].locked=true;const s=createEditorSession({project:p,assets});const background=s.targets('a').find(t=>t.elementId==='background');assert.ok(!Object.values(background.rights).some(Boolean));s.select(background);assert.throws(()=>s.editPhoto({textStyle:{fontStyle:'italic'}}),/허용/);const year=s.targets('a').find(t=>t.elementId==='year');s.select(year);assert.equal(year.rights.textStyle,true);assert.throws(()=>s.editPhoto({text:'2030'}),/허용/);
 selectPhoto(s);assert.equal(s.counterparts().length,0);s.editPhoto({photoId:'new'},{imageAll:true});assert.equal(item(s,'b','b-photo').image.src,'other');assert.throws(()=>s.editPhoto({textStyle:{fontStyle:'oblique'}}),/스타일/);
});
test('reset with image sharing is atomic and keeps geometry',()=>{
 const s=createEditorSession({project:project(),assets});selectPhoto(s);s.editPhoto({photoId:'new',layout:{x:15,y:15,width:30,height:20}},{imageAll:true});s.resetPhoto({imageAll:true});assert.equal(item(s,'a','a-photo').image.src,'template:a-photo');assert.equal(item(s,'b','b-photo').image.src,'template:a-photo');assert.equal(item(s,'a','a-photo').x,15);s.undo();assert.equal(item(s,'a','a-photo').image.src,'blob:new');assert.equal(item(s,'b','b-photo').image.src,'blob:new');
});
test('copied photos cannot read locked source objects and failed edits leave history unchanged',()=>{
 const p=project(),s=createEditorSession({project:p,assets});selectPhoto(s);s.applyAcrossPages({image:true});const saved=s.getState();p.book.elementsByPage.a[0].locked=true;assert.throws(()=>applyEditor(p,saved,assets),/공통 적용할 이미지/);const clean=createEditorSession({project:project(),assets});selectPhoto(clean);assert.throws(()=>clean.editPhoto({photoId:'missing'},{imageAll:true}),/원본/);assert.equal(clean.canUndo(),false);
});

test('copied bound text retains binding, formatting and survives reopening, deletion and undo',()=>{
 const p=project(true),s=createEditorSession({project:p,assets});s.select(s.targets('a').find(t=>t.elementId==='slogan'));
 s.editPhoto({textStyle:{textAlign:'justify',fontSize:23}});s.setPage('b');s.select(s.targets('a').find(t=>t.elementId==='slogan'));const copy=s.duplicate();
 assert.equal(copy.pageId,'b');s.editPhoto({layout:{x:20,y:10,width:30,height:5}});
 const reopened=applyEditor(p,JSON.parse(JSON.stringify(s.getState())),assets),copied=reopened.book.elementsByPage.b.find(e=>e.id===copy.elementId);
 assert.equal(copied.binding,'school.slogan');assert.equal(copied.style.textAlign,'justify');assert.equal(copied.style.fontSize,23);assert.equal(copied.x,20);
 s.remove();assert.equal(item(s,'b',copy.elementId).visible,false);s.undo();assert.notEqual(item(s,'b',copy.elementId).visible,false);
 s.select(s.targets('b').find(t=>t.elementId===copy.elementId));const again=s.duplicate();assert.ok(item(s,'b',again.elementId));
});
test('copying replaced photos preserves durable photo IDs and protected objects cannot be duplicated',()=>{
 const p=project(),s=createEditorSession({project:p,assets});selectPhoto(s);s.editPhoto({photoId:'new'});const copy=s.duplicate();
 assert.equal(applyEditor(p,s.getState(),[{id:'new',url:'restored:new'}]).book.elementsByPage.a.find(e=>e.id===copy.elementId).image.src,'restored:new');
 s.select(s.targets('a').find(t=>t.elementId==='year'));assert.throws(()=>s.duplicate(),/복사할 수 없는/);
});


test('authored font and weight survive customer saves, and an explicit font change reopens correctly',()=>{
 const p=project(true),original=p.book.elementsByPage.a.find(item=>item.id==='slogan');
 original.style={fontFamily:'KoPub Batang',fontWeight:700,fontSize:14};
 const s=createEditorSession({project:p,assets});
 s.select(s.targets('a').find(target=>target.elementId==='slogan'));
 s.editPhoto({textStyle:{color:'#123456'}});
 const reopen=()=>createEditorSession({project:p,state:JSON.parse(JSON.stringify(s.getState())),assets});
 assert.deepEqual(item(reopen(),'a','slogan').style,{...original.style,color:'#123456'});
 s.editPhoto({textStyle:{fontFamily:'Jua'}});
 assert.equal(item(reopen(),'a','slogan').style.fontFamily,'Jua');
 assert.equal(original.style.fontFamily,'KoPub Batang');
});

test('monthly front movement saves corresponding text positions without changing recipient size or content',()=>{
 const p=project(),recipient={id:'april-slogan',type:'text',binding:'school.slogan',x:20,y:7,width:34,height:6,content:'4월'};
 p.book.elementsByPage.b.push(recipient);
 p.book.elementsByPage.cover.push({...recipient,id:'cover-slogan'});
 const session=createEditorSession({project:p,assets});
 session.select(session.targets('a').find(target=>target.elementId==='slogan'));
 session.editPhoto({layout:{x:12,y:4,width:30,height:5}},{monthlyPosition:true});
 const reopened=applyEditor(p,JSON.parse(JSON.stringify(session.getState())),assets);
 assert.deepEqual(reopened.book.elementsByPage.b.find(item=>item.id===recipient.id),{...recipient,x:12,y:4});
 assert.equal(reopened.book.elementsByPage.cover.find(item=>item.id==='cover-slogan').x,20);
 session.undo();
 assert.equal(item(session,'a','slogan').x,10);
 assert.equal(item(session,'b',recipient.id).x,20);
});

test('expanded text styles survive save and reopen, and background visibility keeps the chosen color',()=>{
 const p=project(),session=createEditorSession({project:p,assets});
 session.select(session.targets('a').find(target=>target.elementId==='slogan'));
 const style={fontWeight:600,verticalAlign:'middle',letterSpacing:1.5,lineHeight:1.4,opacity:.6,background:true,backgroundColor:'#abcdef',strokeWidth:1,strokeColor:'#112233',shadow:true,shadowX:-2,shadowY:3,shadowBlur:1,shadowColor:'#222222'};
 session.editPhoto({textStyle:style});
 session.editPhoto({textStyle:{background:false}});
 const reopened=applyEditor(p,JSON.parse(JSON.stringify(session.getState())),assets);
 assert.deepEqual(reopened.book.elementsByPage.a.find(item=>item.id==='slogan').style,{fontSize:14,...style,background:false});
 assert.throws(()=>session.editPhoto({textStyle:{opacity:1.1}}),/스타일/);
});


test('customer movement uses the designer arrow step and excludes text-entry controls',()=>{
 const size={width:260,height:180};
 assert.deepEqual(canvasKeyboardCommand({key:'ArrowLeft'},'BUTTON',true,size),{type:'nudge',deltaX:-.2,deltaY:0});
 const shifted=canvasKeyboardCommand({key:'ArrowDown',shiftKey:true},'DIV',true,size);
 assert.equal(shifted.deltaY,1);
 assert.equal(canvasKeyboardCommand({key:'ArrowLeft'},'TEXTAREA',true,size),null);
 assert.equal(canvasKeyboardCommand({key:'ArrowLeft'},'DIV',false,size),null);
});

test('frame styling persists with the authored photo frame and remains after resetting photo fit',()=>{
 const p=project(),session=createEditorSession({project:p,assets});
 selectPhoto(session);
 const frameStyle={frameType:'heart',background:false,stroke:'#123456',strokeWidth:2,softEdgePt:4,shadow:true,shadowBlur:3,shadowColor:'transparent'};
 session.editPhoto({frameStyle,fit:{fit:'contain',scale:1.4,offsetX:5,offsetY:2}});
 assert.equal(item(session,'a','a-photo').image.scale,1.4);
 session.resetPhoto();
 const frame=applyEditor(p,JSON.parse(JSON.stringify(session.getState())),assets).book.elementsByPage.a[0];
 const {frameType,...style}=frameStyle;
 assert.equal(frame.frameType,frameType);
 assert.deepEqual(frame.style,style);
 assert.deepEqual(frame.image,p.book.elementsByPage.a[0].image);
 assert.throws(()=>session.editPhoto({frameStyle:{softEdgePt:100}}),/프레임 스타일/);
 session.select(session.targets('a').find(target=>target.elementId==='slogan'));
 assert.throws(()=>session.editPhoto({frameStyle:{frameType:'rect'}}),/변경할 수 없어요/);
});

test('photos in added frames and independent shape paints survive save and reopen',()=>{
 const p=project(),assets=[{id:'photo',url:'production-asset://photo'}];
 const session=createEditorSession({project:p,assets});
 session.setPage('cover');
 const frame=session.addObject('frame','rounded');
 assert.equal(frame.rights.replaceImage,true);
 session.editPhoto({photoId:'photo'});
 const shape=session.addObject('shape','rect');
 session.editPhoto({shapeStyle:{fill:'#aabbcc66',stroke:'#224466b3',strokeWidth:2}});
 session.editPhoto({shapeStyle:{dash:'none'}});
 const line=session.addObject('shape','line-dotted');
 session.editPhoto({shapeStyle:{stroke:'#33557780',lineWidthMm:.35}});
 assert.throws(()=>session.editPhoto({shapeStyle:{fill:'#334455'}}),/적용할 수 없는/);
 const page=applyEditor(p,JSON.parse(JSON.stringify(session.getState())),assets).book.elementsByPage.cover;
 const filled=page.find(item=>item.id===frame.elementId);
 assert.equal(filled.frameType,'rounded');
 assert.equal(filled.image.src,'production-asset://photo');
 assert.deepEqual(page.find(item=>item.id===shape.elementId).style,{
  fill:'#aabbcc66',stroke:'#224466b3',strokeWidth:2,dash:'none',borderRadius:0
 });
 const savedLine=page.find(item=>item.id===line.elementId);
 assert.equal(savedLine.style.dash,'dotted');
 assert.equal(savedLine.style.stroke,'#33557780');
 assert.equal(savedLine.style.lineWidthMm,.35);
});


for(const poster of [false,true])test(`${poster?'poster':'desk'}: page addition is independent of selection and selects only the new object`,()=>{
 const p=project(poster),before=structuredClone(p),s=createEditorSession({project:p,assets});
 const kinds=[['text'],['image','new'],['shape','rect'],['frame','rounded'],['illustration',{id:'3e595811-7a28-49cc-9b47-a28d720c999e',name:'그림',revision:1,image:{version:'a'.repeat(64),width:100,height:100,mimeType:'image/png'}}]];
 for(const [kind,value] of kinds){
  s.select(null);assert.equal(s.canAddObject(kind),true);
  s.select(s.targets('a').find(t=>t.elementId==='a-photo'));assert.equal(s.canAddObject(kind),true);
  const added=s.addObject(kind,value);assert.equal(s.selection().elementId,added.elementId);assert.equal(added.pageId,'a');
  assert.deepEqual(item(s,'a','a-photo').image,before.book.elementsByPage.a[0].image);
  const reopened=applyEditor(p,JSON.parse(JSON.stringify(s.getState())),assets);
  assert.ok(reopened.book.elementsByPage.a.some(e=>e.id===added.elementId));
  assert.ok(!reopened.book.elementsByPage.b.some(e=>e.id===added.elementId));
  s.undo();assert.ok(!item(s,'a',added.elementId));s.redo();assert.ok(item(s,'a',added.elementId));
 }
 assert.deepEqual(p,before);
 const restricted=structuredClone(p);restricted.book.pageInstances[0].userEditing={restrictions:{additions:{image:false,shape:false,text:false}}};
 const blocked=createEditorSession({project:restricted,assets});blocked.select(blocked.targets('a').find(t=>t.elementId==='a-photo'));
 for(const [kind,value] of kinds){assert.equal(blocked.canAddObject(kind),false);assert.throws(()=>blocked.addObject(kind,value),/추가할 수 없어요/);}
});
