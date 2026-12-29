/* Canonical editable parts: used before authoring, persistence and Runtime compilation. */
(function(root){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)), labels={'school-motto':'교훈','school-tree':'교목','school-flower':'교화','school-song':'교가'};
 const text=(base,id,role,content,binding,frame,size)=>({id,type:'text',role,content,binding:binding||null,fallbackToSample:true,...frame,zIndex:Number(base.zIndex||0)+1,visible:base.visible!==false,style:{fontFamily:base.style?.fontFamily||'',fontSize:size,color:base.style?.color||'#17202e',textAlign:base.style?.textAlign||'center',lineHeight:1.25},permissions:copy(base.permissions||{}),metadata:{editablePart:true,parentObjectId:base.id}});
 function monthText(element,year){
  const start=Number(element.planStartMonth||1),offset=Number(element.planMonthOffset||0),zero=start-1+offset,month=zero%12+1,target=Number(year)+Math.floor(zero/12),transition=target!==Number(year);
  return element.planMonthLabelStyle==='number-ko'?(transition?target+' ':'')+month+'월':month+' '+['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][month-1]+(transition?' · '+target:'');
 }
 function coverYearText(element,year){
  const value=String(year??element.content??'');
  return element.format==='year-ko'?value+'년':element.format==='academic-year'?value+'학년도':element.format==='year-range'?value+'–'+(Number(value)+1):value;
 }
 function splitCoverYear(elements,project,composition){
  for(const source of [...elements]){
   if(source.type!=='text'||source.role!=='year'||source.binding!=='calendar.year'||source.bindingEnabled===false||source.metadata?.coverYearPart)continue;
   const format=source.yearFormat||composition?.yearFormat;
   if(format!=='number-calendar')continue;
   const two=(source.yearLines||composition?.yearLines)==='two',x=Number(source.x||0),y=Number(source.y||0),w=Number(source.width||40),h=Number(source.height||16),style=copy(source.style||{});
   const label={...copy(source),id:source.id+'.calendar-label',role:'cover-calendar-label',binding:null,content:'CALENDAR',format:null,yearFormat:'number',yearLines:'one',style,metadata:{...source.metadata,editablePart:true,parentObjectId:source.id,coverYearPart:'label'}};
   source.metadata={...source.metadata,editablePart:true,coverYearPart:'year'};source.content=String(project.settings?.year||source.content||'').replace(/\s*CALENDAR\s*/g,'').trim();source.yearFormat='number';source.yearLines='one';
   if(two){source.height=h*.58;Object.assign(label,{x,y:y+h*.62,width:w,height:h*.38});}
   else {source.width=w*.4;Object.assign(label,{x:x+w*.43,y,width:w*.57,height:h});}
   elements.splice(elements.indexOf(source)+1,0,label);
  }
  return elements;
 }
 // Settings replace the registered sample; connected semantic objects keep their authored frame/text.
 function updateBoundSchoolImage(project,role,image,assetId){
  const key={'school-logo':'logo','school-building':'building','school-tree':'tree','school-flower':'flower','school-song':'song'}[role];
  if(!key)return 0;
  const binding='school.profile.'+key,arrays=[...Object.values(project?.book?.elementsByPage||{}),...Object.values(project?.template?.masterElements||{})];let count=0;
  for(const elements of arrays)for(const item of Array.isArray(elements)?elements:[]){
   if(item.type!=='semantic-object'||item.role!==role||item.bindingEnabled===false||item.binding!==binding)continue;
   item.sampleContent={...(item.sampleContent||{}),image:image||''};
   delete item.sampleContent.assetId;if(assetId)item.sampleContent.assetId=assetId;
   count++;
  }
  return count;
 }
 // Authoring metadata and both renderers use the same school profile fields.
 function updateSchoolSymbolMetadata(project,role,{name,description}){
  if(role!=='school-tree'&&role!=='school-flower')return false;
  const key=role.slice(7),school=project.book.school||={},profile=school.profile||={},symbol=profile[key]||={};
  Object.assign(symbol,{name,description});
  const binding='school.profile.'+key;
  const arrays=[...Object.values(project.book.elementsByPage||{}),...Object.values(project.template.masterElements||{})];
  for(const elements of arrays){
   if(!Array.isArray(elements))continue;
   connectSymbolText(elements,key);
   for(const item of elements){
    if(item.bindingEnabled===false)continue;
    if(item.type==='text'&&item.binding===binding+'.name')item.content=name;
    if(item.type==='text'&&item.binding===binding+'.description')item.content=description;
    if(item.type==='semantic-object'&&item.binding===binding)item.sampleContent={...item.sampleContent,name,description};
   }
  }
  return true;
 }
 function schoolText(element,school){
  if(element?.bindingEnabled===false)return undefined;
  if(element?.binding==='school.name'&&element?.format==='school-song-title')return String(school?.name||'').trim()?String(school.name).trim()+' 교가':'교가';
  const path=element?.binding;
  const contact=/^school\.contacts\.(academic|admin)\.phone$/.exec(path||'');
  if(contact){
   const label=contact[1]==='academic'?'교무실':'행정실';
   return schoolContactItems(school).find(item=>item.kind==='phone'&&item.label.includes(label))?.value||'';
  }
  if(!/^school\.profile\.(tree|flower)\.(name|description)$/.test(path||''))return undefined;
  return path.split('.').slice(1).reduce((value,key)=>value?.[key],school);
 }
 function connectSymbolText(elements,onlySymbol){
  for(const e of elements){
   if(e.type!=='text'||e.metadata?.schoolSymbolBindingVersion||e.bindingEnabled===false)continue;
   let key,part;
   const generated=/^school-(tree|flower|song)-(title|description)$/.exec(e.role||'');
   const standard=/^symbols\.(tree|flower|song)\.(name|title|desc)$/.exec(e.id||'');
   if(generated){key=generated[1];part=generated[2];}
   else if(standard){key=standard[1];part=standard[2]==='desc'?'description':'title';}
   else {
    const suffix=/^(.*)\.(title|name|description)$/.exec(e.id||'');
    const parent=suffix&&elements.find(item=>item.id===suffix[1]&&(/^school-(tree|flower|song)$/.test(item.role||'')||/^school\.profile\.(tree|flower|song)$/.test(item.image?.binding||item.binding||'')));
    if(!parent)continue;
    key=/^school-(tree|flower|song)$/.test(parent.role||'')?parent.role.slice(7):(parent.image?.binding||parent.binding).split('.').at(-1);part=suffix[2]==='description'?'description':'title';
    // A category heading and a separately bound name are two distinct authored parts.
    if(key!=='song'&&suffix[2]==='title'&&elements.some(item=>item.type==='text'&&item.id===suffix[1]+'.name'))continue;
   }
   if(onlySymbol&&key!==onlySymbol)continue;
   const binding=key==='song'&&part==='title'?'school.name':`school.profile.${key}.${part==='title'?'name':'description'}`;
   if(e.binding&&e.binding!==binding)continue;
   e.binding=binding;e.bindingEnabled=true;
   if(key==='song'&&part==='title')e.format='school-song-title';
   e.metadata={...e.metadata,schoolSymbolBindingVersion:1};
  }
 }
 // Upgrade existing Sample A objects in place; authored frames and image originals survive.
 function normalizeWallSampleA(project){
  if(project?.productType?.category!=='poster'||project.template?.metadata?.posterSample!=='wall-sample-a.v1'||project.productionCorrection)return project;
  const arrays=[...Object.values(project.template.masterElements||{}),...Object.values(project.book?.elementsByPage||{})];
  for(const elements of arrays)for(const item of Array.isArray(elements)?elements:[]){
   if(item.metadata?.wallSampleAEditingVersion===1)continue;
   if(item.type==='text'){
    // Fixed authored text boxes must not be replaced by the legacy percentage estimator.
    item.autoSize='none';item.metadata={...item.metadata,wallSampleAEditingVersion:1};
   }else if(['semantic-object','image-frame','image'].includes(item.type)&&(item.role==='school-logo'||item.id==='wall-a.logo'||item.binding==='school.profile.logo'||item.image?.binding==='school.profile.logo')){
    const asset=(project.template.resources?.sampleAssets||[]).find(a=>a.id===(item.sampleAssetId||item.sampleContent?.assetId));
    const src=item.image?.src||item.src||item.sampleContent?.image||asset?.image||project.book?.school?.profile?.logo?.image||'';
    const fit=item.image?.fit||item.fit||'contain';
    item.type='image-frame';item.role='school-logo';item.label='교표';item.frameType||='rect';item.fit=fit;
    item.image={...item.image,src,binding:'school.profile.logo',fit,scale:item.image?.scale??1,offsetX:item.image?.offsetX??0,offsetY:item.image?.offsetY??0};
    delete item.binding;delete item.bindingEnabled;
    item.style={...item.style,background:item.style?.background??false,strokeWidth:item.style?.strokeWidth??0};
    item.metadata={...item.metadata,wallSampleAEditingVersion:1};
   }
  }
  return project;
 }
 function normalizeProject(project){
  if(!project?.book||!project?.template||project.productionCorrection)return project;
  normalizeWallSampleA(project);
  const pages=project.book.pageInstances||[],symbolPage=p=>[p?.role,p?.contentPurpose,p?.semanticPageRole,p?.packageRole].some(v=>v==='school-symbols');
  const arrays=[...Object.entries(project.template.masterElements||{}).map(([id,arr])=>({arr,symbols:pages.some(p=>p.masterId===id&&symbolPage(p)),cover:pages.some(p=>p.masterId===id&&p.role==='cover-front')})),...Object.entries(project.book.elementsByPage||{}).map(([id,arr])=>({arr,symbols:symbolPage(pages.find(p=>p.id===id)),cover:pages.some(p=>p.id===id&&p.role==='cover-front')}))];
  for(const {arr,symbols,cover} of arrays){
   if(cover)splitCoverYear(arr,project,project.template.settings?.aiDesignSpec?.pageSettings?.roleCompositions?.cover);
   const next=[];
   for(const source of arr){
    if(symbols&&source.type==='semantic-object'&&labels[source.role]&&!source.metadata?.editablePartsVersion){
     const e=copy(source),x=Number(e.x||0),y=Number(e.y||0),w=Number(e.width||30),h=Number(e.height||30),key=e.role.replace('school-',''),data=e.sampleContent||project.book.school?.profile?.[key]||{};
     const titleH=Math.min(7,h*.18),descriptionH=Math.min(12,h*.26),title=labels[e.role];
     next.push(text(e,e.id+'.title',e.role+'-title',title,null,{x,y,width:w,height:titleH},Number(e.style?.titleSize||18)));
     if(e.role==='school-motto'){
      next.push(text(e,e.id,e.role,data.description||'',`school.profile.${key}.description`,{x,y:y+titleH,width:w,height:Math.max(3,h-titleH)},Number(e.style?.descriptionSize||11)));
     }else{
      e.metadata={...e.metadata,editablePartsVersion:1};e.showTitle=false;e.showCaption=false;e.layoutPreset='image-only';e.y=y+titleH;e.height=Math.max(3,h-titleH-(key==='song'?0:descriptionH));next.push(e);
      if(key!=='song')next.push(text(e,e.id+'.description',e.role+'-description',data.description||'',`school.profile.${key}.description`,{x,y:y+h-descriptionH,width:w,height:descriptionH},Number(e.style?.descriptionSize||11)));
     }
    }else if(source.type==='memo'&&source.memoLayout==='yearly-grid'&&!source.style?.structuredPlanner&&!source.metadata?.editablePartsVersion){
     const e=source,x=Number(e.x||0),y=Number(e.y||0),w=Number(e.width||90),h=Number(e.height||80),columns=Math.max(2,Math.min(6,Number(e.yearlyColumns||4))),rows=Math.ceil(12/columns),header=Math.min(8,h*.12),gap=1,cellW=(w-gap*(columns-1))/columns,cellH=(h-header-gap*(rows-1))/rows;
     next.push(text(e,e.id+'.title','yearly-plan-title',e.title||'Yearly Plan',null,{x,y,width:w,height:header},Number(e.style?.titleSize||12)));
     for(let index=0;index<12;index++){
      let col=index%columns,row=Math.floor(index/columns);
      if(e.yearlyLayoutType==='yearly-vertical-groups'){col=Math.floor(index/3);row=index%3;}
      const actualCols=e.yearlyLayoutType==='yearly-vertical-groups'?4:columns,actualRows=e.yearlyLayoutType==='yearly-vertical-groups'?3:rows,cw=(w-gap*(actualCols-1))/actualCols,ch=(h-header-gap*(actualRows-1))/actualRows,cx=x+col*(cw+gap),cy=y+header+row*(ch+gap),labelH=Math.min(5,ch*.24);
      const label=text(e,e.id+'.month.'+index,'yearly-plan-month','', 'calendar.year',{x:cx,y:cy,width:cw,height:labelH},Number(e.style?.monthTitleSize||10));Object.assign(label,{format:'plan-month',planStartMonth:e.startMonth||project.settings?.startMonth||1,planMonthOffset:index,planMonthLabelStyle:e.monthLabelStyle||'number-en'});label.content=monthText(label,project.settings?.year||2027);next.push(label);
      const card=e.yearlyLayoutType==='yearly-month-cards';
      if(card)next.push({id:e.id+'.cell.'+index,type:'shape',shapeType:'rect',x:cx,y:cy,width:cw,height:ch,zIndex:Number(e.zIndex||0),style:{fill:'#ffffff',stroke:e.style?.lineColor||'#d7dce5',strokeWidth:1,borderRadius:8},permissions:copy(e.permissions||{}),metadata:{editablePartsVersion:1,parentObjectId:e.id}});
      next.push({...copy(e),style:{...e.style,background:'transparent',borderWidth:0},id:e.id+'.lines.'+index,role:'yearly-plan-lines',memoLayout:'lines',title:'',hideTitle:true,x:cx,y:cy+labelH,width:cw,height:Math.max(2,ch-labelH),lineCount:e.linesPerMonth??4,metadata:{editablePartsVersion:1,parentObjectId:e.id}});
     }
    }else next.push(source);
   }
   if(symbols)connectSymbolText(next);
   arr.splice(0,arr.length,...next);
  }
  return project;
 }
 // A designer's saved page color takes priority over an imported visual background.
 function resolvePageBackground(page,fallback='#ffffff'){
  const o=page?.overrides||{};if(['color','image'].includes(o.pageBackground?.mode)&&/^#[0-9a-f]{6}$/i.test(o.pageBackground.color||''))return o.pageBackground.color;const explicit=/^#[0-9a-f]{6}$/i.test(o.pageBackgroundColor||'')?o.pageBackgroundColor:null;
  const theme=o.themeBackgroundCss,validTheme=typeof theme==='string'&&theme.length<2048&&/^[a-z0-9 ,.()%#/+-]+$/i.test(theme)&&!/url\s*\(/i.test(theme);
  return explicit&&o.pageBackgroundEdited===true?explicit:validTheme?theme:explicit||fallback;
 }
 // A color picker and a solid Runtime fill use the same normalized color.
 function solidPageBackgroundColor(value,fallback=null){
  if(/^#[0-9a-f]{6}$/i.test(value||''))return value.toLowerCase();
  const rgb=typeof value==='string'&&value.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/i);
  if(rgb&&rgb.slice(1).every(c=>Number(c)<=255))return '#'+rgb.slice(1).map(c=>Number(c).toString(16).padStart(2,'0')).join('');
  return fallback;
 }
 // Standard writing-line paint is shared by authoring, customer runtime and print.
 function memoLinePaint(element, fallback='#d7dce5'){
  const s=element?.style||{},color=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:d;
  const n=(v,d,min,max)=>v==null||!Number.isFinite(Number(v))?d:Math.max(min,Math.min(max,Number(v)));
  const lineColor=color(s.lineColor,fallback),lineOpacity=n(s.lineOpacity,100,0,100),lineWidth=n(s.lineWidth,1,0,8);
  const lineStyle=['solid','dashed','dotted','none'].includes(s.lineStyle)?s.lineStyle:'solid';
  const backgroundColor=color(s.backgroundColor,'#ffffff'),backgroundOpacity=n(s.backgroundOpacity,100,0,100);
  const rgba=(hex,opacity)=>opacity===100?hex:'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+opacity/100+')';
  const legacyColor=/^#[0-9a-f]{3,8}$/i.test(s.lineColor||'')&&!/^#[0-9a-f]{6}$/i.test(s.lineColor)?s.lineColor:null;
  return {lineColor,lineOpacity,lineWidth,lineStyle,backgroundColor,backgroundOpacity,background:s.background===true,
   ruleCss:'border-bottom:'+(lineStyle==='none'?0:lineWidth)+'px '+(lineStyle==='none'?'solid':lineStyle)+' '+(legacyColor||rgba(lineColor,lineOpacity))+';background:transparent;height:0',
   backgroundCss:s.background===true?rgba(backgroundColor,backgroundOpacity):'transparent'};
 }
 function renderPlanLines(element){
  const paint=memoLinePaint(element),count=Math.max(0,Math.min(20,Math.round(Number(element.lineCount??4)||0)));
  return '<div class="widget-memo editable-plan-lines" style="border:0;border-radius:0;background:'+paint.backgroundCss+';padding:4px;height:100%;box-sizing:border-box"><div style="position:relative;height:100%">'+Array.from({length:count},(_,i)=>'<span data-print-rule="'+(i+1)+'" style="position:absolute;left:0;right:0;top:'+((i+1)/count*100)+'%;'+paint.ruleCss+'"></span>').join('')+'</div></div>';
 }
 
 // Stable contact slot keys survive value/label edits and row movement. Legacy
 // rows derive keys without mutating stored projects until an explicit edit.
 function schoolContactRows(input){
  const school=input&&typeof input==='object'&&!Array.isArray(input)?input:{},source=Array.isArray(input)?input:Array.isArray(school.contacts)?school.contacts:[];
  const clean=v=>v==null?'':String(v).trim(),used=new Set();
  const rows=source.map((row,index)=>{
   if(!row||typeof row!=='object')return null;
   let id=clean(row.id)||'legacy-contact-'+index;
   if(used.has(id)){id='legacy-contact-'+index;while(used.has(id))id+='-';}
   used.add(id);return {...row,id};
  }).filter(Boolean);
  // Retain legacy scalar fallback when a row list exists but has no value of
  // that kind. Explicit selection never bypasses these stable fallback keys.
  const isFax=r=>/팩스|fax/i.test(clean(r.label));
  const addFallback=(id,label,field,value)=>{while(used.has(id))id+='-';used.add(id);rows.push({id,label,[field]:value});};
  if(!rows.some(r=>!isFax(r)&&clean(r.phone||r.value))&&clean(school.phone))addFallback('legacy-phone','교무실','phone',school.phone);
  if(!rows.some(r=>clean(r.fax)||isFax(r)&&clean(r.phone||r.value))&&clean(school.fax))addFallback('legacy-fax','팩스','fax',school.fax);
  return rows;
 }
 // Partial styles use UTF-16 selection offsets, matching native textarea selection.
 // The original text is retained as an anchor, so data changes never style the wrong characters.
 const contactLayouts=['flow','inline','inline-website','stacked-website'];
 const contactLayout=value=>contactLayouts.includes(value)?value:'flow';
 function validTextRuns(source,runs){
  if(typeof source!=='string'||source.length>2000||!Array.isArray(runs)||runs.length>200)return false;
  let end=0;
  return runs.every(r=>{
   if(!r||typeof r!=='object'||Object.keys(r).some(k=>!['start','end','fontFamily','fontSize','fontWeight','color'].includes(k))||!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<end||r.start>=r.end||r.end>source.length)return false;
   // Do not split surrogate pairs.
   const boundary=i=>!(i>0&&i<source.length&&/[\uD800-\uDBFF]/.test(source[i-1])&&/[\uDC00-\uDFFF]/.test(source[i]));
   if(!boundary(r.start)||!boundary(r.end))return false;
   end=r.end;
   return (r.fontFamily===undefined||typeof r.fontFamily==='string'&&r.fontFamily.length<=100&&!/[;{}<>\n]/.test(r.fontFamily))&&(r.fontSize===undefined||Number.isFinite(r.fontSize)&&r.fontSize>=1&&r.fontSize<=240)&&(r.fontWeight===undefined||Number.isFinite(r.fontWeight)&&r.fontWeight>=100&&r.fontWeight<=900)&&(r.color===undefined||/^#[0-9a-f]{6}$/i.test(r.color));
  });
 }
 function textRunPatch(text,style,start,end,patch){
  text=String(text??'');
  const previous=style?.textRunSource===text&&validTextRuns(text,style.textRuns)?style.textRuns:[];
  if(!validTextRuns(text,[{start,end,...patch}]))throw Error('글자 범위와 스타일을 확인해 주세요.');
  const cuts=[...new Set([start,end,...previous.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b),runs=[];
  for(let i=0;i<cuts.length-1;i++){
   const a=cuts[i],b=cuts[i+1],old=previous.find(r=>r.start<=a&&r.end>=b);
   let props=old?Object.fromEntries(Object.entries(old).filter(([k])=>k!=='start'&&k!=='end')):{};
   if(a>=start&&b<=end)props=Object.keys(patch).length?{...props,...patch}:{};
   if(!Object.keys(props).length)continue;
   const last=runs.at(-1),same=last&&['fontFamily','fontSize','fontWeight','color'].every(k=>last[k]===props[k]);
   if(same&&last.end===a)last.end=b;else runs.push({start:a,end:b,...props});
  }
  if(!validTextRuns(text,runs))throw Error('부분 글꼴 범위가 너무 많습니다.');
  return {textRunSource:text,textRuns:runs};
 }
 function renderTextRuns(node,text,style={}){
  if(style.textRunSource!==text||!style.textRuns?.length||!validTextRuns(text,style.textRuns))return false;
  const doc=node.ownerDocument,line=doc.createElement('span');
  line.style.display='block';line.style.width='100%';line.style.minWidth='0';line.style.whiteSpace='inherit';line.dataset.textRunLine='true';
  let offset=0;
  for(const run of style.textRuns){
   if(run.start>offset)line.append(doc.createTextNode(text.slice(offset,run.start)));
   const span=doc.createElement('span');span.textContent=text.slice(run.start,run.end);
   if(run.fontFamily)span.style.fontFamily=run.fontFamily;
   if(run.fontSize!==undefined)span.style.fontSize=Number(style.fontReferenceWidthPx)>0?(run.fontSize/Number(style.fontReferenceWidthPx)*100)+'cqw':run.fontSize+'px';
   if(run.fontWeight!==undefined)span.style.fontWeight=String(run.fontWeight);
   if(run.color)span.style.color=run.color;
   line.append(span);offset=run.end;
  }
  if(offset<text.length)line.append(doc.createTextNode(text.slice(offset)));
  node.replaceChildren(line);return true;
 }
 function adjacentTextParts(items,item){
  const eligible=e=>e&&e.type==='text'&&!e.binding&&e.visible!==false&&!e.hidden&&!e.locked&&!e.rotation&&typeof e.content==='string'&&!e.content.includes('\n')&&!e.style?.background&&!e.style?.textRuns?.length;
  if(!eligible(item))return [];
  const parts=[item],remaining=items.filter(e=>e!==item&&eligible(e)&&Math.abs(e.y-item.y)<.1&&Math.abs(e.height-item.height)<.1&&e.style?.fontReferenceWidthPx===item.style?.fontReferenceWidthPx).sort((a,b)=>a.x-b.x);
  for(const e of remaining){const last=parts.at(-1);if(Math.abs(e.x-last.x-last.width)<=.15)parts.push(e);}
  return parts.length>1?parts:[];
 }
 function mergeTextParts(parts){
  if(parts.length<2)return null;
  const first=parts[0],last=parts.at(-1),text=parts.map(e=>e.content).join(''),style={...last.style},runs=[];
  let offset=0;
  for(const p of parts){const run={start:offset,end:offset+p.content.length};for(const k of ['fontFamily','fontSize','fontWeight','color'])if(p.style?.[k]!==undefined&&p.style[k]!==style[k])run[k]=p.style[k];if(Object.keys(run).length>2)runs.push(run);offset=run.end;}
  if(!validTextRuns(text,runs))return null;
  return {...first,content:text,width:last.x+last.width-first.x,style:{...style,textRunSource:text,textRuns:runs}};
 }
 function centeredLogoLayouts(items,groupId){
  const group=items.filter(e=>e.metadata?.logoGroupId===groupId&&e.visible!==false&&!e.hidden);
  if(!groupId||group.length<2||group.some(e=>e.locked||e.permissions?.move===false||![e.x,e.y,e.width,e.height].every(Number.isFinite)))return [];
  const left=Math.min(...group.map(e=>e.x)),right=Math.max(...group.map(e=>e.x+e.width)),dx=50-(left+right)/2;
  return group.map(e=>({id:e.id,x:e.x+dx,y:e.y,width:e.width,height:e.height}));
 }
 function schoolContactItems(input,options={}){
  const school=input&&typeof input==='object'&&!Array.isArray(input)?input:{},rows=schoolContactRows(input),items=[];
  const clean=v=>v==null?'':String(v).trim(),isFax=label=>/팩스|fax/i.test(label);
  const add=(row,label,value,kind)=>{if(value)items.push({id:row.id+':'+kind,rowId:row.id,label,value,kind});};
  rows.forEach(row=>{
   const label=clean(row.label)||({academic:'교무실',admin:'행정실',fax:'팩스'}[row.type])||'연락처',phone=clean(row.phone||row.value),fax=clean(row.fax),email=clean(row.email);
   if(isFax(label))add(row,label,fax||phone,'fax');
   else {add(row,label,phone,'phone');add(row,label,fax,'fax');}
   if(email&&email!==phone)add(row,phone||fax?label+' 전자우편':label,email,'email');
  });
  const faxCount=items.filter(i=>i.kind==='fax').length;
  for(const item of items)if(item.kind==='fax'&&!isFax(item.label))item.label=faxCount>1?item.label+' 팩스':'팩스';
  // The authored two-row layout includes the standalone website field. Make it
  // selectable as well, without adding it a second time if a row already has it.
  if(['stacked-website','inline-website'].includes(options.contactLayout)&&clean(school.website)&&!items.some(i=>i.value===clean(school.website)))items.push({id:'school-website:website',rowId:null,label:'홈페이지',value:clean(school.website),kind:'website'});
  return Array.isArray(options.contactSelection)?items.filter(i=>options.contactSelection.includes(i.id)):items;
 }
 function schoolContactsText(input,options={}){return schoolContactItems(input,options).map(item=>item.label+' '+item.value).join(' · ');}
 function renderSchoolContacts(input,options={}){
  const items=schoolContactItems(input,options);if(!items.length)return '';
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pair=(i,stacked=false)=>'<span class="school-contact-item" style="display:inline-block;white-space:nowrap">'+(stacked&&i.kind==='website'?'<strong style="font-weight:700">'+escape(i.value)+'</strong>':'<strong style="font-weight:700">'+escape(stacked&&i.kind==='fax'?'FAX':i.label)+'</strong>&nbsp;'+escape(i.value))+'</span>';
  if(options.contactLayout==='inline'||options.contactLayout==='inline-website'){
   return '<div class="school-contact-list" style="display:flex;flex-wrap:nowrap;justify-content:inherit;column-gap:.8em;width:100%;min-width:0;white-space:nowrap">'+items.map(i=>pair(i,options.contactLayout==='inline-website')).join('')+'</div>';
  }
  if(options.contactLayout==='stacked-website'){
   const split=items.findIndex(i=>i.kind==='fax'||i.kind==='website'),at=split<0?items.length:split;
   return '<div class="school-contact-list" style="width:100%;text-align:center;line-height:1.6">'+[items.slice(0,at),items.slice(at)].filter(row=>row.length).map(row=>'<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:.8em">'+row.map(i=>pair(i,true)).join('')+'</div>').join('')+'</div>';
  }
  return '<div class="school-contact-list" style="display:flex;flex-wrap:wrap;justify-content:inherit;align-content:flex-start;column-gap:.8em;row-gap:0;width:100%;min-width:0;white-space:normal">'+items.map(i=>pair(i)).join('')+'</div>';
 }
 const monthlyColorKeys=new Set(['color','fill','stroke','backgroundColor','strokeColor','numberColor','yearColor','englishColor','textColor','titleColor','lineColor','accentColor','secondaryColor']);
 const monthlyColorTokens=new Set(['primary','accent','background']);
 const validMonthlyColor=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
 function monthKey(page){return page?.monthKey||(page?.calendarYear&&page?.calendarMonth?String(page.calendarYear)+'-'+String(page.calendarMonth).padStart(2,'0'):null);}
 function monthEntry(project,page){const key=monthKey(page);if(!key)return null;const entries=project?.book?.monthlyStyleOverrides||[];const exact=entries.find(e=>e.monthKey===key);if(exact)return exact;const i=(project?.book?.pageInstances||[]).filter(p=>p.role==='monthly-front').findIndex(p=>monthKey(p)===key);return i>=0&&!entries[i]?.monthKey?entries[i]||null:null;}
 function monthlyColor(project,page,token){if(!monthKey(page)||!monthlyColorTokens.has(token))return null;const t=monthEntry(project,page)?.tokens||{},common=project?.template?.resources?.colorTheme||{};const candidates=token==='background'?[t.background,t.plannerBackground,common.background,'#ffffff']:token==='accent'?[t.accent,common.accent,t.primary,common.primary,'#315e9e']:[t.primary,common.primary,'#315e9e'];return candidates.find(validMonthlyColor)||null;}
 function validMonthlyLinks(links){return Object.fromEntries(Object.entries(links||{}).filter(([key,token])=>monthlyColorKeys.has(key)&&monthlyColorTokens.has(token)));}
 function resolveMonthlyStyle(project,page,style){if(!style?.monthlyColorLinks||!monthKey(page))return style;const result={...style};for(const [key,token] of Object.entries(validMonthlyLinks(style.monthlyColorLinks))){const color=monthlyColor(project,page,token);if(color)result[key]=color;}return result;}
 function resolveMonthlyElement(project,page,element){const style=resolveMonthlyStyle(project,page,element.style);return style===element.style?element:{...element,style};}
 // Saved ordinary-alignment spacing is in legacy authoring canvas pixels, not
 // fontReferenceWidthPx pixels. Keep the editor appearance and scale it with
 // the same page container as the reference-sized text in UE and print.
 function textLetterSpacingCss(style={},productType={}){
  if(Number.isFinite(style.letterSpacingEm))return style.letterSpacingEm+'em';
  const raw=Number(style.letterSpacing||0),spacing=Number.isFinite(raw)?raw:0;
  const ref=Number(style.fontReferenceWidthPx);
  if(!Number.isFinite(ref)||ref<=0)return spacing+'px';
  if(style.textAlign==='justify'||style.textAlign==='distributed')return spacing/ref*100+'cqw';
  const width=Number(productType?.pageSize?.width),height=Number(productType?.pageSize?.height);
  if(!(Number.isFinite(width)&&width>0&&Number.isFinite(height)&&height>0))return spacing+'px';
  // Same fixed authoring viewport as editor-canvas-fit.js. Posters use physical CSS pixels.
  const authorWidth=productType.category==='poster'?width*96/25.4:width>=height?850:720;
  return spacing/authorWidth*100+'cqw';
 }
 // Image fitting is presentation, not photo identity or print provenance.
 const imagePresentationKeys=['fit','scale','offsetX','offsetY','brightness','contrast','saturation','flipX','flipY'];
 function copyImagePresentation(source,target){
  if(!source||!target||!['image','image-frame','semantic-object'].includes(source.type)||source.type!==target.type)return;
  const from=source.image||{},to={...target.image};
  for(const key of imagePresentationKeys){
   if(Object.hasOwn(from,key))to[key]=structuredClone(from[key]);
   else delete to[key];
  }
  if(Object.keys(to).length||target.image)target.image=to;
 }
 // The existing editor uses fixed authoring viewport pixels for effect inputs.
 // Keep unreferenced legacy text unchanged; scale reference-sized text with the page.
 function textEffectLengthCss(value,style={},productType={}){
  const n=Number(value),size=Number.isFinite(n)?n:0;
  const ref=Number(style.fontReferenceWidthPx),w=Number(productType?.pageSize?.width),h=Number(productType?.pageSize?.height);
  if(!(ref>0&&w>0&&h>0&&Number.isFinite(ref)&&Number.isFinite(w)&&Number.isFinite(h)))return size+'px';
  const authorWidth=productType.category==='poster'?w*96/25.4:w>=h?850:720;
  return size/authorWidth*100+'cqw';
 }
 root.ACDLPageObjectModel=Object.freeze({copyImagePresentation,textEffectLengthCss,textLetterSpacingCss,monthKey,monthEntry,monthlyColor,validMonthlyLinks,resolveMonthlyStyle,resolveMonthlyElement,version:'1.1.0',normalizeProject,normalizeWallSampleA,updateBoundSchoolImage,updateSchoolSymbolMetadata,schoolText,connectSymbolText,splitCoverYear,coverYearText,monthText,resolvePageBackground,solidPageBackgroundColor,memoLinePaint,renderPlanLines,schoolContactRows,schoolContactItems,schoolContactsText,renderSchoolContacts,contactLayouts,contactLayout,validTextRuns,textRunPatch,renderTextRuns,centeredLogoLayouts,adjacentTextParts,mergeTextParts});
})(globalThis);

