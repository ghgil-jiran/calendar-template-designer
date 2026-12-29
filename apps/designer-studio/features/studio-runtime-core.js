const SAMPLE_EVENTS=[
{id:"e1",title:"삼일절",startDate:"2027-03-01",endDate:"2027-03-01",category:"holiday",source:"template"},
{id:"e2",title:"개학식",startDate:"2027-03-03",endDate:"2027-03-03",category:"school",source:"user"},
{id:"e3",title:"입학식",startDate:"2027-03-03",endDate:"2027-03-03",category:"school",source:"user"},
{id:"e4",title:"학부모상담기간",startDate:"2027-03-09",endDate:"2027-03-13",category:"school",source:"user",priority:80},
{id:"e4b",title:"교육과정 집중 운영기간",startDate:"2027-03-01",endDate:"2027-03-10",category:"education",source:"user",priority:90},
{id:"e4c",title:"신입생 적응교육",startDate:"2027-03-02",endDate:"2027-03-05",category:"student",source:"user",priority:70},
{id:"e4d",title:"학교폭력 예방교육 주간",startDate:"2027-03-07",endDate:"2027-03-14",category:"safety",source:"user",priority:60},
{id:"e4e",title:"봄방학",startDate:"2027-03-29",endDate:"2027-04-04",category:"vacation",source:"user",priority:85},
{id:"e5",title:"어린이날",startDate:"2027-05-05",endDate:"2027-05-05",category:"holiday",source:"template"},
{id:"e6",title:"스포츠 페스티벌",startDate:"2027-05-08",endDate:"2027-05-08",category:"school",source:"user"},
{id:"e7",title:"글·그림 한마당",startDate:"2027-05-08",endDate:"2027-05-08",category:"school",source:"user"},
{id:"e8",title:"학생자치회의",startDate:"2027-05-08",endDate:"2027-05-08",category:"school",source:"user"},
{id:"e9",title:"동아리 작품 전시",startDate:"2027-05-08",endDate:"2027-05-08",category:"school",source:"user"}];
const BUILTIN_SAMPLE_ASSETS=[];
function svgAsset(label,bg,fg,symbol){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="${bg}"/><circle cx="300" cy="160" r="92" fill="white" opacity=".72"/><text x="300" y="195" text-anchor="middle" font-size="92" fill="${fg}">${symbol}</text><text x="300" y="315" text-anchor="middle" font-family="sans-serif" font-size="38" font-weight="700" fill="${fg}">${label}</text></svg>`;return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
function userSampleAssets(){try{return JSON.parse(localStorage.getItem("acdl.sampleAssets")||"[]")}catch{return[]}}
function saveUserSampleAssets(items){try{localStorage.setItem("acdl.sampleAssets",JSON.stringify(items));return true}catch(err){console.warn("공용 샘플 자산 저장 실패",err);return false}}
function projectSampleAssets(){return project?.template?.resources?.sampleAssets||[]}
function ensureAssetResources(){if(!project)return;project.template||={};project.template.resources||={};project.template.resources.sampleAssetLibraryVersion=2;project.template.resources.sampleAssets||=[]}
function ensureTemplateResources(){
 project.template.resources ||= {};const r=project.template.resources;
 r.sampleAssets ||= [];
 r.colorTheme ||= {primary:"#315e9e",secondary:"#667085",accent:"#4777bd",holiday:"#d92d20",weekend:"#175cd3",background:"#ffffff",line:"#d7dce5"};
 r.fontTheme ||= {title:"Arial",body:"Arial",calendar:"Arial",event:"Arial",fallback:'"Noto Sans KR", sans-serif'};
 r.eventCategories ||= [{id:"holiday",name:"공휴일",color:"#d92d20",priority:100},{id:"school",name:"학교 행사",color:"#4777bd",priority:70}];
 r.exportSettings ||= {format:"pdf",dpi:300,bleed:3,cropMarks:true,colorMode:"cmyk",pageRange:"all",imageQuality:"high",guides:false};
}
function applyThemeTokens(){if(!project)return;ensureTemplateResources();const page=el("page");if(!page)return;const c=project.template.resources.colorTheme,f=project.template.resources.fontTheme,e=project.template.resources.exportSettings,ps=project.productType?.pageSize||{width:260,height:180},bleed=Math.max(0,Number(e.bleed||0)),editorGuides=!preview&&project.mode!=="calendar-workspace",bleedX=bleed/Number(ps.width||260)*100,bleedY=bleed/Number(ps.height||180)*100;Object.entries({primary:c.primary,secondary:c.secondary,accent:c.accent,holiday:c.holiday,weekend:c.weekend,background:c.background,line:c.line}).forEach(([k,v])=>page.style.setProperty(`--tpl-${k}`,v));page.style.setProperty("--tpl-title-font",`${f.title}, ${f.fallback}`);page.style.setProperty("--tpl-body-font",`${f.body}, ${f.fallback}`);page.style.setProperty("--tpl-calendar-font",`${f.calendar}, ${f.fallback}`);page.style.setProperty("--tpl-event-font",`${f.event}, ${f.fallback}`);page.style.setProperty("--export-bleed-mm",bleed);page.style.setProperty("--export-bleed-x-pct",`${bleedX}%`);page.style.setProperty("--export-bleed-y-pct",`${bleedY}%`);page.style.setProperty("--export-safe-x-pct",`${bleedX+2}%`);page.style.setProperty("--export-safe-y-pct",`${bleedY+2}%`);page.classList.toggle("editor-bleed-visible",editorGuides&&bleed>0);page.classList.toggle("export-guides-visible",preview&&e.guides===true);page.classList.toggle("export-crop-marks",editorGuides&&e.cropMarks===true);if(typeof appMode==="undefined"||appMode!=="user")window.ACDLCanvasProductionGuides?.render(page,project,{guides:editorGuides})}
function eventCategoryFor(ev){ensureTemplateResources();return project.template.resources.eventCategories.find(c=>c.id===ev.category)||null}
function eventPriority(ev){const category=window.ACDLCalendarDomain.scheduleCategoryPresentation(ev,project.template.resources.eventCategories);return category.priority??window.ACDLCalendarDomain.schedulePriority(ev)}
function eventColor(ev){const category=window.ACDLCalendarDomain.scheduleCategoryPresentation(ev,project.template.resources.eventCategories);if(category.color)return category.color;if(typeof ev?.color==='string'&&ev.color.trim())return ev.color.trim();const c=project.template.resources.colorTheme;return ev.category==="holiday"?c.holiday:c.accent}
function escapeAttr(value){return String(value??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")}


function allSampleAssets(){const merged=[...BUILTIN_SAMPLE_ASSETS,...projectSampleAssets(),...userSampleAssets()],seen=new Set();return merged.filter(a=>a&&a.id&&!seen.has(a.id)&&(seen.add(a.id),true))}
function preferredAssetForRole(role){const profileKey=semanticProfileKey(role),profile=project?.book?.school?.profile?.[profileKey];if(profile?.assetId){const hit=allSampleAssets().find(a=>a.id===profile.assetId);if(hit)return hit}return projectSampleAssets().find(a=>a.role===role)||allSampleAssets().find(a=>a.role===role)||null}
function compressImageFile(file,maxSide=1600,quality=.86){return new Promise((resolve,reject)=>{if(!file.type.startsWith("image/")){reject(new Error("이미지 파일만 등록할 수 있습니다."));return}const reader=new FileReader();reader.onerror=()=>reject(new Error("이미지 파일을 읽지 못했습니다."));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error("지원하지 않는 이미지 형식입니다."));img.onload=()=>{const scale=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);const type=file.type==="image/png"?"image/png":"image/jpeg";resolve(canvas.toDataURL(type,type==="image/jpeg"?quality:undefined))};img.src=reader.result};reader.readAsDataURL(file)})}
let activeExplorer="pages",activeResourcePage="basic";
let project=null,selectedPageId=null,selectedDate=null,selectedElementId=null,selectedElementScope=null,pendingImageElementId=null,pendingImageElementScope=null,pendingSemanticRole=null,semanticImageDraft=null,semanticImageDraftElementId=null,calendarEditing=false,editMode="template",preview=false,previewType=null,history=[],inspectorActiveTab="content",future=[],savedHash="",elementDrag=null,calendarDrag=null,inspectorDirty=false,inspectorNotice={type:"ready",message:"설정을 변경하면 저장 버튼이 활성화됩니다."},currentWorkflowLabel="새 템플릿 만들기";
const el=id=>document.getElementById(id);
function setEditorContext(label){currentWorkflowLabel=label||currentWorkflowLabel;const node=el("currentWorkflowMenu");if(node)node.textContent=currentWorkflowLabel}
for(let m=1;m<=12;m++)el("setupMonth").innerHTML+=`<option value="${m}" ${m===3?"selected":""}>${m}월</option>`;
for(let n=0;n<=5;n++){el("setupFrontInserts").innerHTML+=`<option value="${n}" ${n===1?"selected":""}>${n}장</option>`;el("setupRearInserts").innerHTML+=`<option value="${n}">${n}장</option>`}
const SIZE_PRESETS={
 desk:[
  {id:"desk-compact",label:"Compact — 210 × 150 mm",width:210,height:150,note:"공간 효율을 중시한 소형 규격"},
  {id:"desk-standard",label:"Standard — 260 × 180 mm",width:260,height:180,note:"학교용 탁상 달력에 권장하는 기본 규격",recommended:true},
  {id:"desk-large",label:"Large — 297 × 210 mm",width:297,height:210,note:"사진과 일정을 크게 보여주는 대형 규격"}
 ],
 wall:[
  {id:"wall-a4",label:"A4 — 210 × 297 mm",width:210,height:297,note:"교실과 개인 공간용 소형 규격"},
  {id:"wall-b4",label:"B4 — 257 × 364 mm",width:257,height:364,note:"가독성과 공간의 균형이 좋은 중형 규격"},
  {id:"wall-a3",label:"A3 — 297 × 420 mm",width:297,height:420,note:"학교 벽걸이 달력에 권장하는 규격",recommended:true}
 ],
 poster:[
  {id:"poster-a3",label:"A3 — 297 × 420 mm",width:297,height:420,note:"교실 게시용 연간 벽보형",recommended:true},
  {id:"poster-a2",label:"A2 — 420 × 594 mm",width:420,height:594,note:"복도·교무실 게시용 대형 벽보형"}
 ]
};
function renderSizeOptions(){const list=SIZE_PRESETS[el("setupType").value];el("setupSize").innerHTML=list.map(x=>`<option value="${x.id}" ${x.recommended?"selected":""}>${x.label}${x.recommended?" · 추천":""}</option>`).join("");updateSizeNote()}
function updateSizeNote(){const p=[...SIZE_PRESETS.desk,...SIZE_PRESETS.wall,...SIZE_PRESETS.poster].find(x=>x.id===el("setupSize").value);el("setupSizeNote").textContent=p?p.note:""}
const SETUP_TYPE_NOTES={desk:"탁상형은 앞·뒷면을 갖는 양면 Sheet 구조입니다. 간지와 월력 뒷면 설정을 사용할 수 있습니다.",wall:"벽걸이형은 앞면 중심의 단면 페이지 구조입니다. 월력 구성과 앞 간지를 설정합니다.",poster:"벽보형은 연간 월력 한 면으로 생성됩니다. 앞·뒤 간지와 셀 미니 월력은 사용하지 않으며, 5×7 또는 6×7 월력 구성을 선택할 수 있습니다."};
function updateSetupFields(){const type=el("setupType").value;document.querySelectorAll(".setup-field[data-types]").forEach(node=>node.classList.toggle("hidden-by-type",!node.dataset.types.split(/\s+/).includes(type)));const nativeOption=el('setupTemplate')?.querySelector('[value="native-desk-academic-full"]');if(nativeOption){nativeOption.disabled=type!=='desk';if(nativeOption.selected&&nativeOption.disabled)el('setupTemplate').value='school-basic'}el("setupTypeNote").textContent=SETUP_TYPE_NOTES[type]||"";renderSizeOptions()}
el("setupType").addEventListener("change",updateSetupFields);el("setupSize").addEventListener("change",updateSizeNote);updateSetupFields();

function monthSequence(year,startMonth){
 return window.ACDLCalendarDomain.buildTwelveMonths(year,startMonth)
}
function makeProject(opts){
 const dependencies={sizePresets:SIZE_PRESETS,buildMonths:monthSequence};
 return opts.template==='native-desk-academic-full'?window.ACDLNativePrintFullTemplate.create(opts,dependencies):window.ACDLProjectDocument.createProject(opts,dependencies)
}
const __historyCodec=window.ACDLPersistenceHistory.createHistoryCodec(),__historyBinaryPool=__historyCodec.binaryPool;
function __compactHistoryValue(value){return __historyCodec.compact(value)}
function __restoreHistoryValue(value){return __historyCodec.restore(value)}
function __historyString(value){return __historyCodec.stringify(value)}
function __historyParse(text){return __historyCodec.parse(text)}
function snapshot(){history.push(__historyString(project));if(history.length>12)history.shift();future=[];markDirty()}
function markDirty(){el("undoBtn").disabled=!history.length;el("redoBtn").disabled=!future.length}
function stable(){savedHash=window.ACDLPersistenceProject.hash(project)}
function hasUnsavedEditorChanges(){
 if(!project)return false;
 return inspectorDirty||(!savedHash?history.length>0:savedHash!==window.ACDLPersistenceProject.hash(project));
}
function selectedPage(){return project.book.pageInstances.find(p=>p.id===selectedPageId)}
function isInsertPage(p){return p.role.includes("front-insert")||p.role.includes("rear-insert")}
function pageDesignType(p){
 if(isInsertPage(p))return {key:"template",label:"자유 템플릿 면"};
 if(p.role==="monthly-front"||p.role==="monthly-back")return {key:"fixed",label:"구조 정의 면"};
 if(p.role==="poster-annual")return {key:"template",label:"자유 벽보 템플릿"};
 if(p.role.includes("cover"))return {key:"fixed",label:"구조 정의 면"};
 return {key:"template",label:"템플릿 면"}
}
function roleLabel(p){const map={"cover-front":"표지","cover-back":"표지 안쪽면","front-insert-front":"앞 간지 앞면","front-insert-back":"앞 간지 뒷면","rear-insert-front":"뒤 간지 앞면","rear-insert-back":"뒤 간지 뒷면","monthly-front":"월력 앞면","monthly-back":"월력 뒷면","back-cover-front":"뒷표지 안쪽면","back-cover-back":"뒷표지","poster-annual":"연간 벽보"},semantic={"yearly-calendar":"표지 안쪽면 · 연력","cover-continuation":"표지 디자인 연장","school-symbols":"학교 상징","back-cover-information":"뒷표지 안쪽면 · 학교 정보","back-cover-continuation":"뒷표지 안쪽면 · 표지 디자인 연장"};const idx=p.insertIndex?` ${p.insertIndex}`:"";return p.calendarMonth?`${p.calendarYear}.${String(p.calendarMonth).padStart(2,"0")} · ${map[p.role]}`:`${semantic[p.semanticPageRole]||map[p.role]||p.role}${idx}`}
function renderNavigator(){
 const nav=el("navigator");nav.innerHTML="";const isDesk=project.productType.category==="desk";
 const size=project.productType.pageSize;const calendarScheme=`${project.settings.calendarRows||6}×7 · ${project.settings.weekStart==="monday"?"월요일":"일요일"} 시작`;
 el("currentTemplateTitle").textContent=project.template?.metadata?.name||`${project.settings.year} 달력 템플릿`;
 if(isDesk){project.book.sheets.forEach(sh=>{const box=document.createElement("div");box.className="sheet";box.innerHTML=`<div class="sheet-head">Sheet ${sh.sheetNumber} · ${sh.calendar?`${sh.calendar.year}.${String(sh.calendar.month).padStart(2,"0")}`:sh.role}</div>`;sh.surfaces.forEach(p=>box.appendChild(pageButton(p)));nav.appendChild(box)})}
 else project.book.pageInstances.forEach(p=>nav.appendChild(pageButton(p)));
}
function pageNavigationKind(p){if(/^back-cover/.test(p.role))return"back-cover";if(/^cover/.test(p.role))return"cover";if(/^monthly/.test(p.role)||p.role==="poster-annual")return"month";return"insert"}
let scheduledPageRenderFrame=0;
function pageButton(p){const b=document.createElement("button"),parity=Number(p.number)%2?"odd":"even",kind=pageNavigationKind(p);b.className=`page-btn page-${parity} page-kind-${kind} ${p.id===selectedPageId?"active":""}`;b.dataset.pageId=p.id;b.dataset.pageParity=parity;b.dataset.pageKind=kind;b.innerHTML=`<span><strong>${p.number}면</strong><small>${roleLabel(p)}</small></span>`;b.addEventListener("click",()=>{if(p.id===selectedPageId||!confirmDiscardInspectorChanges())return;inspectorDirty=false;inspectorNotice={type:"ready",message:"설정을 변경하면 저장 버튼이 활성화됩니다."};selectedPageId=p.id;selectedDate=null;selectedElementId=null;selectedElementScope=null;semanticImageDraft=null;semanticImageDraftElementId=null;calendarEditing=false;monthTitleEditing=false;document.querySelectorAll('.page-btn.active').forEach(node=>node.classList.remove('active'));b.classList.add('active');if(scheduledPageRenderFrame)cancelAnimationFrame(scheduledPageRenderFrame);scheduledPageRenderFrame=requestAnimationFrame(()=>{scheduledPageRenderFrame=0;if(selectedPageId!==p.id)return;renderPage();applyThemeTokens();renderInspector();renderObjectRecommendations();window.updateRoleIndicator?.()})});return b}
function groupedEvents(){return window.ACDLDatasetDomain.groupEventsByDate(project.book.events)}


function openEventDialog(existing=null){
 const title=prompt("일정명",existing?.title||"");if(!title)return;
 const start=prompt("시작일 (YYYY-MM-DD)",existing?.startDate||selectedDate);if(!start)return;
 const end=prompt("종료일 (YYYY-MM-DD)",existing?.endDate||start);if(!end)return;
 change(()=>{
  if(existing){existing.title=title;existing.startDate=start;existing.endDate=end}
  else project.book.events.push({id:"event."+Date.now(),title,startDate:start,endDate:end,category:"school",source:"user",priority:50})
 });
 showEditorToast(start===end?"단일 일정을 저장했습니다.":"구간 일정을 저장했습니다. 월력에 자동 막대로 표시됩니다.")
}

/* v20 Template Package Runtime */
function utf8Bytes(text){return new TextEncoder().encode(text)}
function concatBytes(parts){const n=parts.reduce((s,p)=>s+p.length,0),out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function le16(n){return new Uint8Array([n&255,(n>>>8)&255])}function le32(n){return new Uint8Array([n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255])}
function zipDate(){const d=new Date(),time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();return {time,date}}
function createStoredZip(entries){const locals=[],centrals=[];let offset=0;const dt=zipDate();for(const e of entries){const name=utf8Bytes(e.name),data=e.data instanceof Uint8Array?e.data:utf8Bytes(e.data),crc=crc32(data);const local=concatBytes([le32(0x04034b50),le16(20),le16(0x800),le16(0),le16(dt.time),le16(dt.date),le32(crc),le32(data.length),le32(data.length),le16(name.length),le16(0),name,data]);locals.push(local);const central=concatBytes([le32(0x02014b50),le16(20),le16(20),le16(0x800),le16(0),le16(dt.time),le16(dt.date),le32(crc),le32(data.length),le32(data.length),le16(name.length),le16(0),le16(0),le16(0),le16(0),le32(0),le32(offset),name]);centrals.push(central);offset+=local.length}const centralOffset=offset,central=concatBytes(centrals),end=concatBytes([le32(0x06054b50),le16(0),le16(0),le16(entries.length),le16(entries.length),le32(central.length),le32(centralOffset),le16(0)]);return concatBytes([...locals,central,end])}
function parseStoredZip(bytes){const out={};let o=0;while(o+30<=bytes.length&&new DataView(bytes.buffer,bytes.byteOffset+o,4).getUint32(0,true)===0x04034b50){const v=new DataView(bytes.buffer,bytes.byteOffset+o,30),method=v.getUint16(8,true),size=v.getUint32(18,true),nameLen=v.getUint16(26,true),extraLen=v.getUint16(28,true);if(method!==0)throw new Error('압축 방식이 지원되지 않습니다.');const name=new TextDecoder().decode(bytes.slice(o+30,o+30+nameLen)),start=o+30+nameLen+extraLen;out[name]=bytes.slice(start,start+size);o=start+size}return out}
function dataUrlBytes(url){const [head,b64]=url.split(','),mime=(head.match(/^data:([^;]+)/)||[])[1]||'application/octet-stream',bin=atob(b64),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return {mime,bytes}}
function mimeExt(m){return m.includes('png')?'png':m.includes('svg')?'svg':m.includes('webp')?'webp':m.includes('gif')?'gif':'jpg'}
function externalizeAssets(value,assets,path='root'){if(Array.isArray(value))return value.map((v,i)=>externalizeAssets(v,assets,path+'-'+i));if(value&&typeof value==='object'){const o={};for(const [k,v] of Object.entries(value))o[k]=externalizeAssets(v,assets,path+'-'+k);return o}if(typeof value==='string'&&value.startsWith('data:image/')){const x=dataUrlBytes(value),id='img-'+String(assets.length+1).padStart(4,'0'),name=`assets/images/${id}.${mimeExt(x.mime)}`;assets.push({id,name,mime:x.mime,data:x.bytes});return `asset://${id}`}return value}
function hydrateAssetRefs(value,map){if(Array.isArray(value))return value.map(v=>hydrateAssetRefs(v,map));if(value&&typeof value==='object'){for(const k of Object.keys(value))value[k]=hydrateAssetRefs(value[k],map);return value}if(typeof value==='string'&&value.startsWith('asset://'))return map[value.slice(8)]||value;return value}
function themeCss(){const r=project.template.resources||{},c=r.colorTheme||{},f=r.fontTheme||{};return `:root{
 --acdl-primary:${c.primary||'#315e9e'};
 --acdl-secondary:${c.secondary||'#667085'};
 --acdl-accent:${c.accent||'#4777bd'};
 --acdl-holiday:${c.holiday||'#d92d20'};
 --acdl-weekend:${c.weekend||'#175cd3'};
 --acdl-background:${c.background||'#fff'};
 --acdl-line:${c.line||'#d7dce5'};
 --acdl-font-title:${f.title||'Arial'};
 --acdl-font-body:${f.body||'Arial'};
 --acdl-font-calendar:${f.calendar||'Arial'};
 --acdl-font-event:${f.event||'Arial'};
 --acdl-font-fallback:${f.fallback||'sans-serif'};
}
`}
function packageReadme(){return `# ACDL Template Package

이 패키지는 사용자용 Calendar Workspace에서 사용하는 배포 템플릿입니다.

- manifest.json: 패키지 식별 정보
- template/template.json: 템플릿 구조와 Binding
- assets/images/: 이미지 파일
- styles/theme.css: 색상·폰트 CSS 토큰
- contracts/data-bindings.json: 사용자 데이터 Binding 계약

이미지는 template.json 안에 Base64로 중복 저장되지 않으며 asset:// 식별자로 참조됩니다.
`}
function bindingContract(){return {version:'1.1',school:{name:'string',englishName:'string',slogan:'string',address:'string',phone:'string',fax:'string',website:'string',profile:{logo:'asset',building:'asset',flower:'asset',tree:'asset',motto:'text',song:'text'}},calendar:{year:'number',startMonth:'number',events:'array',dataOptions:{includeHolidays:'boolean',includeSolarTerms:'boolean',includeLunar:'boolean'}}}}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportTemplatePackage(){normalizeElementData();ensureTemplateResources();const assets=[],portable=externalizeAssets(project,assets);portable.version='2.18.0';portable.packageMode='published-template';const meta=project.template.metadata||{},safe=(meta.name||project.book.id||'calendar-template').replace(/[\/:*?"<>|]+/g,'-');const manifest={format:'acdl-template-package',packageVersion:'1.0.0',schemaVersion:'2.18.0',id:project.template.id,name:meta.name||safe,version:meta.version||'1.0.0',productType:project.productType,entry:'template/template.json',style:'styles/theme.css',assetCount:assets.length,createdAt:new Date().toISOString()};const entries=[{name:'manifest.json',data:JSON.stringify(manifest,null,2)},{name:'template/template.json',data:JSON.stringify(portable,null,2)},{name:'styles/theme.css',data:themeCss()},{name:'contracts/data-bindings.json',data:JSON.stringify(bindingContract(),null,2)},{name:'README.md',data:packageReadme()}];for(const a of assets)entries.push({name:a.name,data:a.data});const zip=createStoredZip(entries);downloadBlob(new Blob([zip],{type:'application/zip'}),safe+'.acdlpkg');stable();showEditorToast(`사용자용 템플릿 패키지를 저장했습니다. 이미지 ${assets.length}개를 별도 파일로 분리했습니다.`)}
async function importTemplatePackage(file){const entries=parseStoredZip(new Uint8Array(await file.arrayBuffer()));if(!entries['manifest.json']||!entries['template/template.json'])throw new Error('올바른 ACDL 패키지가 아닙니다.');const manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));if(manifest.format!=='acdl-template-package')throw new Error('지원하지 않는 패키지입니다.');const p=JSON.parse(new TextDecoder().decode(entries['template/template.json'])),map={};for(const [name,data] of Object.entries(entries)){if(!name.startsWith('assets/images/'))continue;const id=(name.match(/(img-\d+)/)||[])[1];if(!id)continue;const ext=name.split('.').pop().toLowerCase(),mime=ext==='png'?'image/png':ext==='svg'?'image/svg+xml':ext==='webp'?'image/webp':ext==='gif'?'image/gif':'image/jpeg';let binary='';for(let i=0;i<data.length;i+=0x8000)binary+=String.fromCharCode(...data.slice(i,i+0x8000));map[id]=`data:${mime};base64,${btoa(binary)}`}return hydrateAssetRefs(p,map)}

function change(fn){snapshot();fn();render()}
function changeElement(fn){snapshot();const target=ensureCurrentPageEditTarget();if(!target.item){history.pop();return}fn(target.item);if(target.created)showEditorToast("현재 페이지만 수정했습니다. 같은 Master의 다른 페이지는 유지됩니다.");render()}
function validate(){
 const issues=[],category=project.productType.category;
 if(category==="poster"){
  if(project.book.pageInstances.length!==1)issues.push("벽보형은 1페이지여야 합니다.");
  return issues;
 }
 const inserts=Number(project.settings.frontInsertCount||0)+Number(project.settings.rearInsertCount||0);
 const months=category==="desk"?Number(project.settings.monthCount??12):12;
 const placement=project.template?.settings?.pageStructurePolicy?.firstMonthBackPlacement;
 const units=months+2+inserts-(category==="desk"&&placement&&placement!=="separate"?1:0);
 const expected=category==="desk"?units*2:units;
 if(category==="desk"&&project.book.sheets.length!==units)issues.push(`탁상형 Sheet는 ${units}장이어야 합니다.`);
 if(project.book.pageInstances.length!==expected)issues.push(`페이지 수는 ${expected}개여야 합니다.`);
 return issues;
}
function render(){if(selectedPage()?.role!=="monthly-front")monthTitleEditing=false;normalizeElementData();ensureTemplateResources();renderNavigator();renderPage();applyThemeTokens();renderInspector();renderResourceAssetManager();
 const rp=selectedPage();el("editCalendarBtn").classList.toggle("hidden",rp.role!=="monthly-front");el("editCalendarBtn").classList.toggle("active",calendarEditing&&rp.role==="monthly-front");el("editCalendarBtn").textContent=calendarEditing?"월력 격자 선택 해제":"월력 격자 선택";
 let titleButton=el("editMonthTitleBtn");if(!titleButton){titleButton=document.createElement("button");titleButton.id="editMonthTitleBtn";titleButton.className="icon-tool calendar-edit-button";titleButton.textContent="월 표시 선택";titleButton.addEventListener("click",()=>{if(monthTitleEditing){if(!confirmDiscardInspectorChanges())return;monthTitleEditing=false;render()}else selectMonthlyPart("title")});el("editCalendarBtn").after(titleButton)}titleButton.classList.toggle("hidden",rp.role!=="monthly-front");titleButton.classList.toggle("active",monthTitleEditing&&rp.role==="monthly-front");titleButton.textContent=monthTitleEditing?"월 표시 선택 해제":"월 표시 선택";
 document.querySelectorAll(".back-widget").forEach(b=>{const allow=rp.role==="monthly-back"||rp.role==="poster-annual";b.classList.toggle("hidden",!allow)});
 if(rp.role!=="monthly-front")calendarEditing=false;editMode="template";el("duplicateElementBtn").disabled=!sourceElement();el("deleteElementBtn").disabled=!sourceElement();el("templateMode").classList.add("active");el("modeHelp").textContent="샘플 콘텐츠, 실제 학교 데이터 Binding, 위치와 스타일을 한 화면에서 설계합니다.";renderObjectRecommendations();el("undoBtn").disabled=!history.length;el("redoBtn").disabled=!future.length}
function resetEditorViewState(){resetInspectorEditState();monthTitleEditing=false;exitPreviewMode();selectedElementId=null;selectedElementScope=null;calendarEditing=false;el("objectDrawer")?.classList.add("hidden");}
function clearNewTemplateBase(){window.ACDLNewTemplateBaseProject=null;window.ACDLNewTemplateBaseRecord=null;el("setupType").disabled=false}
let newTemplateSetupInProgress=false;
function createFromSetup(beforeRender){beginProjectTransition({clearProject:true});const opts={type:el("setupType").value,year:Number(el("setupYear").value),startMonth:Number(el("setupMonth").value),template:el("setupTemplate").value,frontInsertCount:Number(el("setupFrontInserts").value),rearInsertCount:Number(el("setupRearInserts").value),calendarRows:Number(el("setupCalendarRows").value),weekStart:el("setupWeekStart").value,showAdjacentMiniCalendars:el("setupAdjacentMiniCalendars").checked,posterColumns:Number(el("setupPosterColumns").value||4),sizePresetId:el("setupSize").value};const base=window.ACDLNewTemplateBaseProject?structuredClone(window.ACDLNewTemplateBaseProject):null;project=base||makeProject(opts);if(base){rebuildProjectFromBasicSettings({year:opts.year,startMonth:opts.startMonth,frontInsertCount:opts.frontInsertCount,rearInsertCount:opts.rearInsertCount,calendarRows:opts.calendarRows,weekStart:opts.weekStart,showAdjacentMiniCalendars:opts.showAdjacentMiniCalendars,calendarData:project.settings?.calendarData});project.template.derivedFromTemplateId=window.ACDLNewTemplateBaseRecord?.id||null}project.template.id=null;delete project.template.remoteId;delete project.template.remoteStableKey;delete project.template.remoteVersionNumber;project.template.librarySource="local";project.template.metadata={...(project.template.metadata||{}),name:base?`${window.ACDLNewTemplateBaseRecord?.name||"표준 템플릿"} 기반 새 템플릿`:"새 템플릿",description:"",edition:opts.year,state:"draft",isStandard:false};project.template.preset=project.template.preset||opts.template;clearNewTemplateBase();selectedPageId=project.book.pageInstances[0].id;selectedElementId=null;selectedElementScope=null;history=[];future=[];newTemplateSetupInProgress=true;if(typeof beforeRender==="function")beforeRender();el("setup").classList.add("hidden");setEditorContext("새 템플릿 만들기");render();openResourceModal("basic")}
el("createBtn").addEventListener("click",createFromSetup);el("newBtn").addEventListener("click",()=>{resetEditorViewState();el("setup").classList.remove("hidden")});
el("templateMode").addEventListener("click",()=>showEditorToast("현재 템플릿 설계 모드입니다."));
function restoreHistoryProject(text){
 try{const candidate=__historyParse(text),pages=candidate?.book?.pageInstances;if(!Array.isArray(pages)||!pages.length||pages.some(page=>!page||typeof page.id!=="string"||!page.id))throw new Error("invalid_history_pages");return candidate}
 catch(error){showEditorToast("이전 편집 기록을 복원하지 못했습니다. 현재 작업은 유지됩니다.");return null}
}
function restoreEditorProject(restored){
 window.ACDLSprint2Editor?.cancelInteraction?.();
 resetInspectorEditState();
 project=restored;
 if(!project.book.pageInstances.some(page=>page.id===selectedPageId))selectedPageId=project.book.pageInstances[0].id;
 const page=selectedPage(),items=selectedElementScope==="master"?project.template?.masterElements?.[page.masterId]:project.book.elementsByPage?.[page.id];
 if(!items?.some(item=>item?.id===selectedElementId)){selectedElementId=null;selectedElementScope=null;}
 markDirty();render();window.__acdlUpdateMemoryMonitor?.();
}
el("undoBtn").addEventListener("click",()=>{if(!history.length)return;const restored=restoreHistoryProject(history.pop());if(!restored){markDirty();return}future.push(__historyString(project));restoreEditorProject(restored)});
el("redoBtn").addEventListener("click",()=>{if(!future.length)return;const restored=restoreHistoryProject(future.pop());if(!restored){markDirty();return}history.push(__historyString(project));restoreEditorProject(restored)});
el("publishBtn")?.addEventListener("click",exportTemplatePackage);
async function downloadEditorRecovery(){
 const source=project;if(!source?.book)throw Error('편집 중인 프로젝트가 없습니다.');
 const name=(source.book.id||'calendar')+'.acdlrecovery';
 // A chunked Blob avoids the string-size ceiling, even without File System Access.
 const snapshot=await (window.ACDLTemplateRemotePersistence?.prepareRecoveryData?.(source)??window.ACDLPersistenceProject.copyData(source));
 const chunks=[];await window.ACDLPersistenceProject.writeRecoveryFile(snapshot,{write:async chunk=>chunks.push(chunk)});const url=URL.createObjectURL(new Blob(chunks,{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),600000);
 showEditorToast('편집 내용 복구 파일 다운로드 · 서버에 저장하지 않았습니다.');
}
el("saveBtn").addEventListener("click",()=>{try{const blob=new Blob([JSON.stringify(project,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=project.book.id+".acdl.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),600000)}catch(error){downloadEditorRecovery().catch(e=>alert('복구 파일 저장 실패: '+e.message))}});
function loadClick(){resetEditorViewState();setEditorContext(appMode==="user"?"기존 달력 열기":"기존 템플릿 열기");el("fileInput").click()}el("loadBtn").addEventListener("click",loadClick);
if(el("fileInput"))el("fileInput").accept=[el("fileInput").accept,'.acdlrecovery','.acdl-recovery'].filter(Boolean).join(',');
// File and library loading share the same progress contract. Keep the previous
// editor data alive until the new document and its assets have been validated.
el("fileInput").addEventListener("change",async e=>{
 const f=e.target.files[0];if(!f)return;
 const loader=window.ACDLTemplateProjectLoader,progress=loader.beginOpenProgress('file',f.name),onProgress=detail=>progress.update(detail);
 const transitionId=beginProjectTransition(),previous={project,selectedPageId,selectedElementId,selectedElementScope,history,future,savedHash,remoteSaveBaseline};
 try{
  await new Promise(resolve=>setTimeout(resolve,0));
  let p;const isRecovery=/\.acdl-?recovery$/i.test(f.name);
  onProgress({phase:'file-read',completed:0,total:f.size});
  if(f.name.toLowerCase().endsWith(".acdlpkg"))p=await importTemplatePackage(f);
  else if(isRecovery)p=await window.ACDLPersistenceProject.readRecoveryFile(f,{onProgress});
  else{
   const reader=f.stream().getReader(),decoder=new TextDecoder();let bytes=0,last=0;const parts=[];
   try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;parts.push(decoder.decode(value,{stream:true}));if(bytes-last>=Math.max(1048576,f.size/100)){last=bytes;onProgress({phase:'file-read',completed:bytes,total:f.size})}}parts.push(decoder.decode());p=JSON.parse(parts.join(''));}finally{reader.releaseLock()}
  }
  onProgress({phase:'file-read',completed:f.size,total:f.size});
  if(!isCurrentProjectTransition(transitionId)){progress.complete();return}
  if(p.format!=="acdl-project"||!p.book||!p.settings)throw Error("올바른 ACDL 템플릿이 아닙니다.");
  const remote=window.ACDLTemplateRemotePersistence;
  if(isRecovery&&p.template?.remoteId&&remote?.isRemote?.()){
   const latest=await remote.metadata(p.template.remoteId);
   if(Number(latest?.template?.latestVersionNumber)!==Number(p.template.remoteVersionNumber))throw Error('복구 기준 버전과 서버 최신 버전이 다릅니다. 기존 이력을 보호하기 위해 열기를 중단했습니다.');
  }
  if(isRecovery&&remote?.prepareRecoveryData)p=await remote.prepareRecoveryData(p,{owned:true,onProgress});
  p=await loader.prepare(p,{owned:true,hydrate:remote?.isRemote?.()?(data,opts)=>remote.hydrateProjectData(data,{...opts,mode:'editor'}):null,migrate:window.ACDLProjectDocument?.migrateProject,assertIntegrity:remote?.assertAIDesignIntegrity,onProgress,reuseProject:previous.project});
  if(!isCurrentProjectTransition(transitionId)){progress.complete();return}
  if(isRecovery)p=window.ACDLPersistenceProject.createRecoveryDraft(p,{owned:true});
  onProgress({phase:'render',completed:0,total:1});await new Promise(resolve=>setTimeout(resolve,0));
  if(!isCurrentProjectTransition(transitionId)){progress.complete();return}
  project=p;remoteSaveBaseline=null;normalizeElementData();selectedPageId=p.book.pageInstances[0].id;selectedElementId=null;selectedElementScope=null;history=[];future=[];
  inspectorNotice={type:"info",message:f.name.toLowerCase().endsWith(".acdlpkg")?"배포 패키지를 불러왔습니다. 분리된 이미지 자산도 복원했습니다.":isRecovery?"복구 파일을 원본과 분리된 새 초안으로 열었습니다. 템플릿 저장을 실행하세요.":"프로젝트 원본을 불러왔습니다."};
  if(isRecovery){savedHash="";history.push(__historyString(project));}else stable();
  el("setup").classList.add("hidden");render();
  if(appMode==="designer"){el("entryScreen")?.classList.add("hidden");el("designerHome")?.classList.add("hidden");el("templateLibraryModal")?.classList.add("hidden");}
  updateRoleIndicator();onProgress({phase:'render',completed:1,total:1});progress.complete();showEditorToast(isRecovery?'복구 검증용 초안 열기 완료':'템플릿 불러오기 완료');
 }catch(err){
  if(isCurrentProjectTransition(transitionId)){project=previous.project;selectedPageId=previous.selectedPageId;selectedElementId=previous.selectedElementId;selectedElementScope=previous.selectedElementScope;history=previous.history;future=previous.future;savedHash=previous.savedHash;remoteSaveBaseline=previous.remoteSaveBaseline;progress.fail(err);console.error('템플릿 파일 불러오기 실패',err);if(project)try{render()}catch(renderError){console.warn('이전 화면 복원 실패',renderError)}}
  else progress.complete();
 }finally{e.target.value=""}
});



el("openObjectDrawerBtn").addEventListener("click",()=>{el("objectDrawer").classList.remove("hidden");renderObjectRecommendations();renderRegisteredAssetLibrary()});
el("closeObjectDrawerBtn").addEventListener("click",()=>el("objectDrawer").classList.add("hidden"));
function schoolTextSample(binding){const labels={"school.name":"학교명","school.englishName":"영문 학교명","school.slogan":"학교 슬로건","school.address":"학교 주소","school.website":"학교 홈페이지","school.contacts":"교무실 02-0000-0000\n행정실 02-0000-0001 · 팩스 02-0000-0002","school.profile.motto.description":"바르게 배우고 함께 성장하자","school.profile.song.description":"우리 학교 교가 · 작사·작곡 정보"};return schoolBindingValue(binding)||labels[binding]||"학교 정보"}
function estimateSchoolTextBox(binding,text,fontSize){const value=String(text||"");const longForm=["school.address","school.contacts","school.profile.song.description"].includes(binding);const lines=value.split(/\n/);if(longForm){const width=binding==="school.contacts"?54:62;const charsPerLine=Math.max(12,Math.floor(width*1.45));const wrapped=lines.reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/charsPerLine)),0);return {width,height:Math.max(8,Math.min(28,4+wrapped*(fontSize>=18?4.2:3.2))),autoSize:"height"}}const longest=Math.max(1,...lines.map(x=>x.length));return {width:Math.max(14,Math.min(82,6+longest*(fontSize>=18?1.85:1.18))),height:fontSize>=18?9:7,autoSize:"width"}}
function createSchoolTextObject(binding){const scope=el("elementScope").value,arr=scope==="master"?masterElements():pageElements(),content=schoolTextSample(binding),fontSize=binding==="school.name"?22:12,auto=estimateSchoolTextBox(binding,content,fontSize);const base={x:12,y:72,width:auto.width,height:auto.height};const placed=findSemanticPlacement(base,arr);const item={id:`text.school.${Date.now()}`,type:"text",role:"school-info",binding,content,x:placed.x,y:placed.y,width:placed.width,height:placed.height,autoSize:auto.autoSize,zIndex:maxZ(scope)+1,style:{fontSize,textAlign:"left",background:false,color:"#17202e"}};snapshot();arr.push(item);selectedElementId=item.id;selectedElementScope=scope;el("objectDrawer").classList.add("hidden");render();showEditorToast("학교 정보 텍스트 개체를 추가했습니다.")}
document.querySelectorAll("[data-school-text-add]").forEach(b=>b.addEventListener("click",()=>createSchoolTextObject(b.dataset.schoolTextAdd)));
document.querySelectorAll("[data-semantic-add]").forEach(b=>b.addEventListener("click",()=>createSemanticObject(b.dataset.semanticAdd,{asset:preferredAssetForRole(b.dataset.semanticAdd)})));
document.querySelectorAll("[data-basic-add]").forEach(b=>b.addEventListener("click",()=>{el("objectDrawer").classList.add("hidden");addElement(b.dataset.basicAdd)}));
document.querySelectorAll("[data-widget-add]").forEach(b=>b.addEventListener("click",()=>{el("objectDrawer").classList.add("hidden");addBackWidget(b.dataset.widgetAdd)}));
el("semanticImageInput").addEventListener("change",e=>{
 const file=e.target.files[0];if(!file||!pendingSemanticRole)return;
 const reader=new FileReader();reader.onload=()=>{
  const i=sourceElement();if(!i||i.type!=="semantic-object")return;
  semanticImageDraft=reader.result;semanticImageDraftElementId=i.id;pendingSemanticRole=null;
  inspectorNotice={type:"dirty",message:"샘플 이미지가 선택되었습니다. 샘플 콘텐츠 저장 버튼을 눌러 반영하세요."};renderInspector();showEditorToast("샘플 이미지를 선택했습니다. 샘플 콘텐츠 저장 버튼을 눌러 확정하세요.")
 };reader.readAsDataURL(file);e.target.value=""
});


document.querySelectorAll("[data-resource-page]").forEach(b=>b.addEventListener("click",()=>switchResourcePage(b.dataset.resourcePage)));
el("templateSettingsBtn").addEventListener("click",()=>openResourceModal("basic"));el("closeResourceModalBtn").addEventListener("click",closeResourceModal);el("resourceModal").addEventListener("click",e=>{if(e.target===el("resourceModal"))closeResourceModal()});
el("newTemplateSettingsBackBtn").addEventListener("click",returnToNewTemplateProductSetup);
el("newTemplateSettingsPrevBtn").addEventListener("click",()=>{const pages=newTemplateSettingsPages(),index=pages.indexOf(activeResourcePage);switchResourcePage(pages[Math.max(0,index-1)])});
el("newTemplateSettingsNextBtn").addEventListener("click",()=>{const pages=newTemplateSettingsPages(),index=pages.indexOf(activeResourcePage);switchResourcePage(pages[Math.min(pages.length-1,index+1)])});
el("newTemplateEnterEditorBtn").addEventListener("click",startTemplateEditorAfterGeneration);
el("templateEditorBuildRetryBtn").addEventListener("click",startTemplateEditorAfterGeneration);
el("templateEditorBuildCloseBtn").addEventListener("click",hideTemplateEditorBuildModal);
el('uploadResourceThumbnailBtn').addEventListener('click',()=>el('resourceThumbnailInput').click());
el('resourceThumbnailInput').addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{snapshot();project.template.thumbnail={kind:'upload',source:'custom-upload',dataUrl:reader.result,fileName:file.name,updatedAt:new Date().toISOString(),aspectRatio:'4:3',fit:'contain'};markDirty();renderResourceThumbnailPreview();showEditorToast('템플릿 대표 이미지를 등록했습니다. 기본 설정 저장을 눌러 확정하세요.')};reader.readAsDataURL(file);e.target.value=''});
el('removeResourceThumbnailBtn').addEventListener('click',()=>{if(!project?.template?.thumbnail)return;snapshot();delete project.template.thumbnail;markDirty();renderResourceThumbnailPreview();showEditorToast('대표 이미지를 삭제했습니다. 표지 또는 전체 페이지가 자동 표시됩니다.')});
// Display settings must preserve authored surfaces, including single-sided divider layouts.
// Only an explicit change to year, month range or insert counts may rebuild the book.
el("saveBasicResourceBtn").addEventListener("click",event=>{snapshot();normalizeElementData();const metadata={...project.template.metadata,name:el("resourceTemplateName").value.trim()||"이름 없는 템플릿",description:el("resourceTemplateDescription").value.trim(),audience:el("resourceTemplateAudience").value,author:el("resourceTemplateAuthor").value.trim(),version:el("resourceTemplateVersion").value.trim()||"1.0.0",language:el("resourceTemplateLanguage").value},next={year:Number(el('resourceCalendarYear').value),startMonth:Number(el('resourceStartMonth').value),frontInsertCount:Number(el('resourceFrontInserts').value),rearInsertCount:Number(el('resourceRearInserts').value),calendarRows:Number(el('resourceCalendarRows').value),calendarRowsMode:Number(el('resourceCalendarRows').value)===Number(project.settings.calendarRows||6)?(project.settings.calendarRowsMode||'fixed'):'fixed',weekStart:el('resourceWeekStart').value,showAdjacentMiniCalendars:el('resourceAdjacentMini').checked,calendarData:{...(project.settings.calendarData||{}),includeHolidays:el('resourceIncludeHolidays').checked,includeAnniversaries:el('resourceIncludeAnniversaries').checked,includeSolarTerms:el('resourceIncludeSolarTerms').checked,includeLunar:el('resourceIncludeLunar').checked}},structureChanged=['year','startMonth','frontInsertCount','rearInsertCount'].some(key=>Number(project.settings[key]||0)!==Number(next[key]||0));const retimeTheme=project.template.themeSource&&project.productType.category==="desk"&&
  ['year','frontInsertCount','rearInsertCount'].every(key=>Number(project.settings[key]||0)===next[key])&&
  (Number(project.settings.startMonth)!==next.startMonth||project.book.pageInstances.find(page=>page.role==="monthly-front")?.calendarMonth!==next.startMonth);
 if(retimeTheme){
  event.templatePeriodChanged=true;
  const previous={template:project.template,settings:{...project.settings},book:{pageInstances:project.book.pageInstances.map(page=>({...page}))}};
  window.ACDLTemplateYearSynchronizer.synchronize(project,{year:next.year,startMonth:next.startMonth});
  window.ACDLProjectDocument.syncImportedThemePeriod(previous,project);
  const pagesById=new Map(project.book.pageInstances.map(page=>[page.id,page]));
  for(const sheet of project.book.sheets??[]){
   sheet.surfaces=sheet.surfaces.map(page=>pagesById.get(page.id)??page);
   const monthly=sheet.surfaces.find(page=>page.role==="monthly-front"||page.role==="monthly-back");
   if(monthly)sheet.calendar={...sheet.calendar,year:monthly.calendarYear,month:monthly.calendarMonth};
  }
  selectedDate=null;
  Object.assign(project.settings,next);
 }else if(structureChanged)rebuildProjectFromBasicSettings(next);else Object.assign(project.settings,next);project.settings.calendarRowsMode=next.calendarRowsMode;project.template.metadata=metadata;project.template.userEditing={...(project.template.userEditing||{}),preset:el('resourceUserEditingPreset').value};project.template.publishing={...(project.template.publishing||{}),schemaVersion:"template-publishing.v1",dataRequirements:collectInputContractRequirements()};window.ACDLPageStructurePolicy?.apply?.(project,{fromForm:true});window.ACDLScheduleApiClient?.ensureCalendarReferences?.(project,{force:true}).catch(error=>showEditorToast?.(error.message));markDirty();render();populateResourceBasicForm();showEditorToast(retimeTheme?`시작월을 ${next.startMonth}월로 적용했습니다. 라이브러리에 반영하려면 템플릿 저장을 눌러 주세요.`:structureChanged?"템플릿 기본 설정과 페이지 구성을 저장했습니다.":"템플릿 기본 설정을 저장했습니다.")});
el("saveSchoolInfoBtn").addEventListener("click",event=>{const contacts=resourceContactsForSave();if(!contacts){event.stopImmediatePropagation();return;}snapshot();ensureSchoolProfile();const school=project.book.school;school.name=el("resourceSchoolName").value.trim()||"샘플 학교";school.englishName=el("resourceSchoolEnglishName").value.trim();school.slogan=el("resourceSchoolSlogan").value.trim();school.address=el("resourceSchoolAddress").value.trim();school.phone=el("resourceSchoolPhone").value.trim();school.fax=el("resourceSchoolFax").value.trim();if(contacts.changed){school.contacts=contacts.values;applyContactScalarAliases(school,contacts.values);}school.website=el("resourceSchoolWebsite").value.trim();school.profile.motto.description=el("resourceSchoolMotto").value.trim();school.profile.song.description=el("resourceSchoolSong").value.trim();if(!school.profile.building.name)school.profile.building.name=school.name;project.book.pageInstances.filter(p=>p.role==="cover-front"||p.role==="poster-annual").forEach(p=>(project.book.elementsByPage[p.id]||[]).forEach(item=>{if(item.role==="school-name"&&!item.binding)item.content=school.name;if(item.role==="slogan"&&!item.binding)item.content=school.slogan}));window.applyAllBoundAssets?.(project);markDirty();render();populateSchoolResourceForm();showEditorToast("샘플 학교 정보와 에셋 설정을 저장했습니다.")});

el("saveColorThemeBtn").addEventListener("click",()=>{snapshot();ensureTemplateResources();const c=project.template.resources.colorTheme;[["Primary","primary"],["Secondary","secondary"],["Accent","accent"],["Holiday","holiday"],["Weekend","weekend"],["Background","background"],["Line","line"]].forEach(([id,k])=>c[k]=el(`themeColor${id}Text`).value);window.ACDLNativePrintAuthoring?.saveCmykColorInputs(project,document.querySelector('[data-resource-content="colors"]'));markDirty();render();populateColorThemeForm();showEditorToast("화면 색상과 인쇄 CMYK 토큰을 저장했습니다.")});
el("resetColorThemeBtn").addEventListener("click",()=>{const d={Primary:"#315e9e",Secondary:"#667085",Accent:"#4777bd",Holiday:"#d92d20",Weekend:"#175cd3",Background:"#ffffff",Line:"#d7dce5"};Object.entries(d).forEach(([id,v])=>{el(`themeColor${id}`).value=v;el(`themeColor${id}Text`).value=v});showEditorToast("기본 색상을 불러왔습니다. 저장하면 적용됩니다.")});
el("saveFontThemeBtn").addEventListener("click",()=>{snapshot();ensureTemplateResources();project.template.resources.fontTheme={title:el("themeFontTitle").value,body:el("themeFontBody").value,calendar:el("themeFontCalendar").value,event:el("themeFontEvent").value,fallback:el("themeFontFallback").value};markDirty();render();populateFontThemeForm();showEditorToast("폰트 테마를 저장했습니다.")});
el("resetFontThemeBtn").addEventListener("click",()=>{["Title","Body","Calendar","Event"].forEach(id=>el(`themeFont${id}`).value="Arial");el("themeFontFallback").value='"Noto Sans KR", sans-serif';updateFontPreview();showEditorToast("기본 폰트를 불러왔습니다. 저장하면 적용됩니다.")});
["themeFontTitle","themeFontBody","themeFontCalendar","themeFontEvent","themeFontFallback"].forEach(id=>el(id).addEventListener("input",updateFontPreview));
el("saveMasterSettingsBtn").addEventListener("click",()=>{snapshot();const m=project.template.masters;m.calendar.monthTitleSize=Number(el("masterSettingMonthTitle").value);applyCoverTitleSize(Number(el("masterSettingCoverTitle").value));m.calendar.eventMaxVisiblePerDay=Number(el("masterSettingMaxEvents").value);m.calendar.showAdjacentMonths=el("masterSettingAdjacent").value==='true';m.calendar.rangeEventStyle.enabled=el("masterSettingRange").value==='true';markDirty();render();populateMasterManager();showEditorToast("Master 기본값을 저장했습니다.")});
function syncNewCategoryDateControls(){const disabled=el("newCategoryDisplay").value==="holiday";const mode=el("newCategoryDateMode");mode.disabled=disabled;el("newCategoryDateColor").hidden=disabled||mode.value!=="custom"}
el("newCategoryDateMode")?.addEventListener("change",syncNewCategoryDateControls);
el("newCategoryDisplay")?.addEventListener("change",()=>{const input=el("newCategoryColor");input.disabled=el("newCategoryDisplay").value==="holiday";input.title=input.disabled?"기존 공휴일 색상 사용":"";syncNewCategoryDateControls()});
el("addEventCategoryBtn").addEventListener("click",()=>{ensureTemplateResources();const name=el("newCategoryName").value.trim();if(!name)return alert("분류명을 입력하세요.");syncEventCategoryForm();project.template.resources.eventCategories.push({id:`category.${Date.now()}`,name,color:el("newCategoryColor").value,priority:Number(el("newCategoryPriority").value),...(el("newCategoryDisplay")?.value==="holiday"?{calendarDisplay:"holiday"}:el("newCategoryDateMode").value==="default"?{}:{dateColor:el("newCategoryDateMode").value==="red"?"#d92d20":el("newCategoryDateColor").value})});el("newCategoryName").value="";populateEventCategories()});
el("saveEventCategoriesBtn").addEventListener("click",()=>{snapshot();syncEventCategoryForm();markDirty();render();showEditorToast("일정 분류를 저장했습니다.")});
["imageRecommendedDpi","imageOrderMinimumDpi","imageUpscaleTargetDpi","exportFormat","exportDpi","exportBleed","exportCropMarks","exportColorMode","exportPageRange","exportImageQuality","exportGuides"].forEach(id=>el(id).addEventListener("input",updateExportSummary));
el("saveExportSettingsBtn").addEventListener("click",()=>{let imageQualityPolicy;try{imageQualityPolicy=collectImageQualityPolicy()}catch(error){showEditorToast(error.message);return}snapshot();ensureTemplateResources();const definition=project?.template?.calendarTypeSnapshot?.definition||{},finished=definition.finishedSize||project?.productType?.pageSize||{},production=definition.productionSize||{},bleed=Math.max(0,(Number(production.width||finished.width)-Number(finished.width||0))/2)||3;project.template.resources.exportSettings={format:"pdf",dpi:300,imageQualityPolicy,bleed,cropMarks:true,colorMode:"cmyk",pageRange:el("exportPageRange").value,imageQuality:el("exportImageQuality").value,guides:el("exportGuides").value==='true',profileId:"desk-calendar-print.v1",pdfStandard:"PDF/X-4",outputIntent:"Japan Color 2011 Coated",blackPolicy:"K100"};markDirty();render();populateExportSettings();showEditorToast("출력 설정과 이미지 DPI 기준을 저장했습니다. 새 배포 버전부터 사용자 검사에 적용됩니다.")});


el("registerResourceAssetBtn").addEventListener("click",()=>el("resourceAssetInput").click());
el("resetResourceAssetsBtn").addEventListener("click",()=>{if(confirm("현재 템플릿에 직접 등록한 학교 이미지 자산을 모두 초기화할까요?")){snapshot();ensureAssetResources();project.template.resources.sampleAssets=[];Object.values(project.book.school.profile||{}).forEach(v=>{if(v&&v.assetId?.startsWith("asset.project.")){v.assetId=null;v.image=""}});markDirty();renderResourceAssetManager();renderRegisteredAssetLibrary();showEditorToast("현재 템플릿의 등록 자산을 초기화했습니다.")}});
function registerEditorSchoolImage({role,name,image,fileName,mimeType,enteredName=name,description}){
 ensureAssetResources();ensureSchoolProfile();const id=`asset.project.${role}.${Date.now()}.${Math.random().toString(36).slice(2,7)}`,asset={id,name,role,binding:defaultBindingForRole(role),kind:semanticRoleLabel(role),image,fileName,mimeType};
 project.template.resources.sampleAssets=role==="school-custom-image"?projectSampleAssets():projectSampleAssets().filter(a=>a.role!==role);project.template.resources.sampleAssets.push(asset);
 const key=semanticProfileKey(role);if(key){const profile=project.book.school.profile[key]||={};profile.image=image;profile.assetId=id;
  if(key==='tree'||key==='flower'){const metadata={name:enteredName||name,description:description??''};Object.assign(asset,metadata);window.ACDLPageObjectModel.updateSchoolSymbolMetadata(project,role,metadata);}
  else profile.name=enteredName||name;
  window.ACDLPageObjectModel.updateBoundSchoolImage(project,role,image,id);
 }else{project.book.school.customAssets||=[];project.book.school.customAssets.push({id,name,image,binding:asset.binding});}
 return asset;
}
el("resourceAssetInput").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;const role=el("resourceAssetRole").value,enteredName=el("resourceAssetName").value.trim(),name=enteredName||file.name,description=e.target.dataset.symbolDescription;delete e.target.dataset.symbolDescription;try{const image=await (["school-song","school-logo"].includes(role)?v21FileToDataURL(file):compressImageFile(file));snapshot();registerEditorSchoolImage({role,name,image,fileName:file.name,mimeType:file.type,enteredName,description});el("resourceAssetName").value="";markDirty();renderResourceAssetManager();renderRegisteredAssetLibrary();render();showEditorToast(`${semanticRoleLabel(role)} 이미지를 등록했습니다. 개체 추가에서 바로 사용할 수 있습니다.`);e.target.dispatchEvent(new Event("sample-asset-registered"))}catch(err){alert(err.message||"이미지 등록에 실패했습니다.")}});

el("editCalendarBtn").addEventListener("click",()=>{
 if(calendarEditing){if(!confirmDiscardInspectorChanges())return;calendarEditing=false;monthTitleEditing=false;render()}else selectMonthlyPart("grid");
 showEditorToast(calendarEditing?"월력 Master를 선택했습니다. 이동하거나 크기를 조절하세요.":"월력 선택을 해제했습니다.")
});
el("addMiniCalendarBtn").addEventListener("click",()=>addBackWidget("mini-calendar"));
el("addYearCalendarBtn").addEventListener("click",()=>addBackWidget("year-calendar"));
el("addMemoBtn").addEventListener("click",()=>addBackWidget("memo"));
el("addScheduleBtn").addEventListener("click",()=>addBackWidget("monthly-schedule"));

el("addTextBtn").addEventListener("click",()=>addElement("text"));
el("addImageBtn").addEventListener("click",()=>addElement("image"));
el("duplicateElementBtn").addEventListener("click",duplicateSelected);
el("deleteElementBtn").addEventListener("click",deleteSelected);
el("elementImageInput").addEventListener("change",e=>{
 const file=e.target.files[0];if(!file)return;
 const targetId=pendingImageElementId||selectedElementId;
 const targetScope=pendingImageElementScope||selectedElementScope;
 const reader=new FileReader();
 reader.onload=()=>{
  const arr=targetScope==="master"?masterElements():pageElements();
  const item=arr.find(x=>x.id===targetId);
  if(item&&item.type==="image"){snapshot();item.src=reader.result;item.alt=file.name;selectedElementId=item.id;selectedElementScope=targetScope;render()}
  pendingImageElementId=null;pendingImageElementScope=null
 };
 reader.readAsDataURL(file);e.target.value=""
});



// v21 role entry and user calendar creation flow
function v21Escape(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]))}
function v21FileToDataURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(reader.error||new Error("이미지를 읽지 못했습니다."));reader.readAsDataURL(file)})}
let appMode="designer", userWizardStep=1, selectedUserTemplate={template:"",type:"",libraryId:null};
let projectTransitionId=0;
function beginProjectTransition({clearProject=false}={}){
 projectTransitionId+=1;
 if(clearProject){project=null;selectedPageId=null;history=[];future=[];savedHash="";const page=el("page");page?.classList.remove("editor-bleed-visible","export-crop-marks","export-guides-visible");page?.style.removeProperty("--export-bleed-x-pct");page?.style.removeProperty("--export-bleed-y-pct");page?.style.removeProperty("--export-safe-x-pct");page?.style.removeProperty("--export-safe-y-pct");}
 resetEditorViewState();
 return projectTransitionId;
}
function isCurrentProjectTransition(id){return id===projectTransitionId}
window.ACDLProjectNavigation={begin:beginProjectTransition,current:()=>projectTransitionId,isCurrent:isCurrentProjectTransition};
const wizardStateApi=window.ACDLDesignerStudioWizard;
const userImages={building:"",logo:"",flower:"",tree:""};
function showEntry(){clearNewTemplateBase();beginProjectTransition({clearProject:true});el("entryScreen").classList.remove("hidden");el("setup").classList.add("hidden");el("userSetup").classList.add("hidden")}
function enterDesigner(){openDesignerStudio({mode:"designer",source:"entry"});}
function enterUser(){openDesignerStudio({mode:"user",source:"entry"});}
el("enterDesignerFlow")?.addEventListener("click",()=>openDesignerStudio({mode:"designer",source:"entry"}));el("enterUserFlow")?.addEventListener("click",()=>openDesignerStudio({mode:"user",source:"entry"}));el("designerBackBtn").addEventListener("click",showEntry);el("userCancelBtn").addEventListener("click",showEntry);
for(let m=1;m<=12;m++)el("userStartMonth").innerHTML+=`<option value="${m}" ${m===3?"selected":""}>${m}월</option>`;
for(let n=0;n<=5;n++){el("userFrontInserts").innerHTML+=`<option value="${n}" ${n===1?"selected":""}>${n}장</option>`;el("userRearInserts").innerHTML+=`<option value="${n}">${n}장</option>`}
function renderUserSizeOptions(){const list=SIZE_PRESETS[selectedUserTemplate.type]||SIZE_PRESETS.desk;el("userSize").innerHTML=list.map(x=>`<option value="${x.id}" ${x.recommended?"selected":""}>${x.label}${x.recommended?" · 추천":""}</option>`).join("");el("userRearInsertField").classList.toggle("hidden",selectedUserTemplate.type!=="desk")}
document.querySelectorAll("[data-user-template]").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll("[data-user-template]").forEach(x=>x.classList.remove("selected"));btn.classList.add("selected");selectedUserTemplate={template:btn.dataset.userTemplate,type:btn.dataset.userType};renderUserSizeOptions();updateWizardActions();if(wizardStateApi?.persistWizardState)wizardStateApi.persistWizardState({selectedType:selectedCalendarType||selectedUserTemplate.type,template:selectedUserTemplate.template,step:userWizardStep});}));
function setUserWizardStep(step){
 userWizardStep=Math.max(1,Math.min(5,step));
 document.querySelectorAll("[data-user-step]").forEach(x=>x.classList.toggle("active",Number(x.dataset.userStep)===userWizardStep));
 document.querySelectorAll(".wizard-step-dot").forEach((x,i)=>x.classList.toggle("active",i<userWizardStep));
 el("userPrevBtn").classList.toggle("hidden",userWizardStep===1);
 el("userNextBtn").classList.toggle("hidden",userWizardStep===5);
 el("userCreateBtn").classList.toggle("hidden",userWizardStep!==5);
 updateWizardActions();
 if(userWizardStep===5)renderUserSummary();
 const wizardState=wizardStateApi?.persistWizardState?.({selectedType:selectedCalendarType||selectedUserTemplate.type,template:selectedUserTemplate.template,step:userWizardStep});
 if(wizardState)selectedUserTemplate={...selectedUserTemplate,template:wizardState.template||selectedUserTemplate.template};
}
el("userNextBtn").addEventListener("click",()=>{setUserWizardStep(userWizardStep+1);});el("userPrevBtn").addEventListener("click",()=>{setUserWizardStep(userWizardStep-1);});
function renderUserSummary(){const tpl=document.querySelector("[data-user-template].selected strong")?.textContent||"템플릿";el("userWizardSummary").innerHTML=`<div class="summary-card"><h3>달력 구성</h3><div class="summary-row"><span>템플릿</span><strong>${v21Escape(tpl)}</strong></div><div class="summary-row"><span>연도·시작월</span><strong>${el("userYear").value}년 · ${el("userStartMonth").value}월</strong></div><div class="summary-row"><span>월력</span><strong>${el("userCalendarRows").value}×7 · ${el("userWeekStart").value==="monday"?"월요일":"일요일"} 시작</strong></div></div><div class="summary-card"><h3>학교 정보</h3><div class="summary-row"><span>학교명</span><strong>${v21Escape(el("userSchoolName").value||"미입력")}</strong></div><div class="summary-row"><span>학교 전경</span><strong>${userImages.building?"등록":"미등록"}</strong></div><div class="summary-row"><span>교표·교화</span><strong>${userImages.logo?"교표 등록":"교표 미등록"} · ${userImages.flower?"교화 등록":"교화 미등록"}</strong></div></div>`}
function bindUserImage(kind){const cap=kind[0].toUpperCase()+kind.slice(1),input=el(`user${cap}Input`),preview=el(`user${cap}Preview`);document.querySelector(`[data-user-upload="${kind}"]`).addEventListener("click",()=>input.click());input.addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;userImages[kind]=await v21FileToDataURL(f);preview.innerHTML=`<img src="${userImages[kind]}" alt="">`})}
["building","logo","flower","tree"].forEach(bindUserImage);
function applyUserSchoolData(){normalizeElementData();ensureSchoolProfile();const school=project.book.school;school.name=el("userSchoolName").value.trim()||"학교명 미입력";school.englishName=el("userSchoolEnglishName").value.trim();school.slogan=el("userSchoolSlogan").value.trim();school.address=el("userSchoolAddress").value.trim();school.phone=el("userSchoolPhone").value.trim();school.fax=el("userSchoolFax").value.trim();school.website=el("userSchoolWebsite").value.trim();school.profile.motto.description=el("userSchoolMotto").value.trim();school.profile.song.description=el("userSchoolSong").value.trim();if(!school.profile.building.name)school.profile.building.name=school.name;school.profile.building.image=userImages.building;school.profile.logo.image=userImages.logo;school.profile.flower.image=userImages.flower;school.profile.tree.image=userImages.tree;project.settings.calendarData={...(project.settings.calendarData||{}),includeHolidays:el("userIncludeHolidays").checked,includeSolarTerms:el("userIncludeSolarTerms").checked,includeLunar:el("userIncludeLunar").checked,lunarDisplayRule:"1,5,10,15,20,25"};project.book.scheduleImport=window.userScheduleImport||null;window.ACDLScheduleApiClient?.ensureCalendarReferences?.(project).catch(error=>showEditorToast?.(error.message));if(window.userScheduleImport?.events?.length)project.book.events=[...(project.book.events||[]).filter(e=>e.source!=="user-import"),...window.userScheduleImport.events];project.book.pageInstances.filter(p=>p.role==="cover-front").forEach(p=>(project.book.elementsByPage[p.id]||[]).forEach(item=>{if(item.role==="school-name")item.binding="school.name";if(item.role==="slogan")item.content=school.slogan;if(item.role==="school-image"&&userImages.building)item.src=userImages.building}))}
function createUserCalendar(){resetEditorViewState();const opts={type:selectedUserTemplate.type,year:Number(el("userYear").value),startMonth:Number(el("userStartMonth").value),template:selectedUserTemplate.template,frontInsertCount:Number(el("userFrontInserts").value),rearInsertCount:Number(el("userRearInserts").value),calendarRows:Number(el("userCalendarRows").value),weekStart:el("userWeekStart").value,showAdjacentMiniCalendars:el("userAdjacentMini").checked,posterColumns:4,sizePresetId:el("userSize").value};project=makeProject(opts);project.mode="calendar-workspace";applyUserSchoolData();selectedPageId=project.book.pageInstances[0].id;selectedElementId=null;selectedElementScope=null;history=[];future=[];el("userSetup").classList.add("hidden");el("setup").classList.add("hidden");el("appBrand").childNodes[0].nodeValue="ACDL 사용자 달력 에디터 ";el("currentTemplateTitle").textContent=`${project.book.school.name} ${project.settings.year} 달력`;el("newBtn").textContent="새 달력";el("saveBtn").textContent="달력 저장";el("templateMode").textContent="달력 편집";el("modeHelp").textContent="학교 정보와 월별 콘텐츠를 입력하고, 템플릿이 허용한 영역을 편집합니다.";setEditorContext("새 달력 만들기");stable();render();updateRoleIndicator();showEditorToast("학교 정보가 적용된 새 달력을 만들었습니다.")}
el("userCreateBtn").addEventListener("click",createUserCalendar);
// The New button follows the current workspace role.
el("newBtn").addEventListener("click",()=>{if(appMode==="user"){openDesignerStudio({mode:"user",source:"entry"});}else{openDesignerStudio({mode:"designer",source:"entry"});}});

// v22: role indicator, streamlined page preview, type-first wizard and template library
const originalEnterDesigner=enterDesigner;enterDesigner=function(){originalEnterDesigner();updateRoleIndicator()};
const originalEnterUser=enterUser;enterUser=function(){originalEnterUser();updateRoleIndicator()};
const originalCreateUserCalendar=createUserCalendar;createUserCalendar=function(){originalCreateUserCalendar();updateRoleIndicator()};
let selectedCalendarType="";
function updateWizardActions(){
 const hasSelectedTemplate=!!selectedUserTemplate.template&&selectedUserTemplate.type===selectedCalendarType;
 const canContinue=userWizardStep===1?!!selectedCalendarType:userWizardStep===2?hasSelectedTemplate:true;
 el("userNextBtn").disabled=!canContinue;
 el("userCreateBtn").disabled=userWizardStep===5&&!hasSelectedTemplate;
}
function applyCalendarType(type){
 selectedCalendarType=type;
 document.querySelectorAll("[data-calendar-type]").forEach(x=>{const selected=x.dataset.calendarType===type;x.classList.toggle("selected",selected);x.setAttribute("aria-pressed",String(selected))});
 document.querySelectorAll("[data-user-template]").forEach(x=>x.classList.toggle("hidden-by-type",x.dataset.userType!==type));
 document.querySelectorAll("[data-user-template]").forEach(x=>x.classList.remove("selected"));
 selectedUserTemplate={template:"",type,libraryId:null};
 el("selectedTypeLabel").textContent={desk:"탁상형",wall:"벽걸이형",poster:"연간 벽보형",postcard:"엽서형"}[type]||type;
 renderUserSizeOptions();
 updateWizardActions();
 if(wizardStateApi?.persistWizardState)wizardStateApi.persistWizardState({selectedType:type,template:selectedUserTemplate.template,step:userWizardStep});
}
document.querySelectorAll("[data-calendar-type]").forEach(btn=>btn.addEventListener("click",()=>applyCalendarType(btn.dataset.calendarType)));
setUserWizardStep=function(step){
 userWizardStep=Math.max(1,Math.min(5,step));
 document.querySelectorAll("[data-user-step]").forEach(x=>x.classList.toggle("active",Number(x.dataset.userStep)===userWizardStep));
 document.querySelectorAll(".wizard-step-dot").forEach((x,i)=>x.classList.toggle("active",i<userWizardStep));
 el("userPrevBtn").classList.toggle("hidden",userWizardStep===1);
 el("userNextBtn").classList.toggle("hidden",userWizardStep===5);
 el("userCreateBtn").classList.toggle("hidden",userWizardStep!==5);
 updateWizardActions();
 if(userWizardStep===5)renderUserSummary();
 if(wizardStateApi?.persistWizardState)wizardStateApi.persistWizardState({selectedType:selectedCalendarType||selectedUserTemplate.type,template:selectedUserTemplate.template,step:userWizardStep});
};
window.el=el;
window.SIZE_PRESETS=SIZE_PRESETS;
window.makeProject=makeProject;
window.render=render;
function representativeBlobDataUrl(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('대표 이미지 자산을 읽지 못했습니다.'));reader.readAsDataURL(blob)})}
async function representativeInlineUrl(value){if(!value||value.startsWith('data:')||value.startsWith('#'))return value;try{const response=await fetch(value);if(!response.ok)throw new Error(String(response.status));return await representativeBlobDataUrl(await response.blob())}catch(error){throw Object.assign(new Error('첫 페이지 이미지 자산을 읽지 못해 대표 이미지를 저장할 수 없습니다.'),{code:'THUMBNAIL_SOURCE_IMAGE_FAILED',cause:error})}}
async function representativeSvgPng(svg,width,height){
 const image=new Image(),url=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
 await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('표지 렌더링 이미지를 만들지 못했습니다.'));image.src=url});
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)throw new Error('대표 이미지 캔버스를 만들지 못했습니다.');context.drawImage(image,0,0,width,height);const pixels=context.getImageData(0,0,width,height).data;let visible=0;for(let index=3;index<pixels.length;index+=4)if(pixels[index]>16)visible++;if(visible<width*height*.05)throw Object.assign(new Error('첫 페이지가 비어 있는 이미지로 생성되어 저장을 중단했습니다.'),{code:'THUMBNAIL_RENDER_EMPTY'});return canvas.toDataURL('image/png')
}
async function representativeCoverSvg(sourceProject=project,pageIndex=0){
 if(!sourceProject?.book?.pageInstances?.length)throw new Error('대표 이미지로 사용할 페이지가 없습니다.');
 const previous={project,pageId:selectedPageId,elementId:selectedElementId,elementScope:selectedElementScope,calendarEditing},cover=sourceProject.book.pageInstances[pageIndex];
  if(!cover)throw new Error(`미리보기 페이지 ${pageIndex+1}을 찾지 못했습니다.`);
 try{
  project=sourceProject;
  selectedPageId=cover.id;selectedElementId=null;selectedElementScope=null;calendarEditing=false;renderPage();applyThemeTokens();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await document.fonts?.ready;
  const source=el('page');if(!source)throw new Error('표지 렌더링 결과를 찾지 못했습니다.');
  await Promise.all([...source.querySelectorAll('img')].map(async image=>{if(!image.complete||!image.naturalWidth)await image.decode();if(!image.naturalWidth)throw Object.assign(new Error('첫 페이지에 표시할 이미지가 완전히 로드되지 않았습니다.'),{code:'THUMBNAIL_SOURCE_IMAGE_FAILED'})}));
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const clone=source.cloneNode(true);clone.removeAttribute('id');
  const sourceNodes=[source,...source.querySelectorAll('*')],cloneNodes=[clone,...clone.querySelectorAll('*')];
  for(let index=0;index<Math.min(sourceNodes.length,cloneNodes.length);index++){
   const sourceNode=sourceNodes[index],cloneNode=cloneNodes[index],computed=getComputedStyle(sourceNode);cloneNode.setAttribute('style',[...computed].map(name=>`${name}:${computed.getPropertyValue(name)};`).join(''));
   if(sourceNode instanceof HTMLImageElement){const url=sourceNode.currentSrc||sourceNode.src;cloneNode.setAttribute('src',await representativeInlineUrl(url))}
   const background=computed.backgroundImage,match=background&&background!=='none'?background.match(/^url\(["']?(.*?)["']?\)$/):null;if(match){const data=await representativeInlineUrl(match[1]);cloneNode.style.backgroundImage=`url(${JSON.stringify(data)})`}
  }
  clone.querySelectorAll('.editor-only,.non-output,.s2-selection-toolbar,.s2-key-hint').forEach(node=>node.remove());clone.querySelectorAll('.selected').forEach(node=>node.classList.remove('selected'));
  const designSize=window.ACDLEditorPageFit?.designSize?.(),width=Math.max(1,Math.round(Number(designSize?.width)||source.offsetWidth||850)),height=Math.max(1,Math.round(Number(designSize?.height)||source.offsetHeight||588));clone.style.transform='none';clone.style.width=`${width}px`;clone.style.height=`${height}px`;clone.style.maxWidth='none';clone.style.maxHeight='none';clone.setAttribute('xmlns','http://www.w3.org/1999/xhtml');
  const markup=new XMLSerializer().serializeToString(clone),svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
  return representativeSvgPng(svg,width,height);
 }finally{project=previous.project;selectedPageId=previous.pageId;selectedElementId=previous.elementId;selectedElementScope=previous.elementScope;calendarEditing=previous.calendarEditing;if(project?.book?.pageInstances?.length)renderPage()}
}
async function refreshRepresentativeThumbnail(sourceProject,{fileName=''}={}){
 const page=sourceProject?.book?.pageInstances?.[0];
 if(!page)throw new Error('대표 이미지로 사용할 첫 페이지가 없습니다.');
 const dataUrl=await representativeCoverSvg(sourceProject),updatedAt=new Date().toISOString();
 sourceProject.template||={};
 sourceProject.template.thumbnail={kind:'upload',source:'first-page',dataUrl,fileName:fileName||`${sourceProject.template.id||'template'}-${Date.now()}-page-1.png`,updatedAt,pageId:page.id||null,pageRole:page.role||null,fit:'contain'};
 return sourceProject.template.thumbnail
}
async function refreshSavedPagePreviews(sourceProject,options={}){
 return window.ACDLTemplateSavePerformance.refresh(sourceProject,{...options,capture:representativeCoverSvg,onProgress:({index,generated,total})=>window.ACDLTemplateSaveProgress?.({phase:'publishing',stage:'preview',detail:`변경 페이지 미리보기 ${index+1}면 · ${generated+1}/${total}`})});
}
let remoteSaveBaseline=null;
async function rememberRemoteSaveBaseline(source){
 const id=source?.template?.remoteId,version=Number(source?.template?.remoteVersionNumber),transitionId=projectTransitionId;
 const baseline=id&&version>0?{id,version,signature:await window.ACDLTemplateSavePerformance.signature(source)}:null;
 if(project===source&&isCurrentProjectTransition(transitionId))remoteSaveBaseline=baseline;
}
async function unchangedRemoteSave(source){
 const baseline=remoteSaveBaseline,remote=window.ACDLTemplateRemotePersistence;
 if(!baseline||!remote?.isRemote?.()||baseline.id!==source.template?.remoteId||baseline.version!==Number(source.template.remoteVersionNumber))return false;
 if(source.template?.metadata?.state==='published'&&Number(source.template?.publishing?.lastReviewPackage?.sourceEditorRevision)!==baseline.version)return false;
 if(await window.ACDLTemplateSavePerformance.signature(source)!==baseline.signature)return false;
 const latest=(await remote.metadata(baseline.id)).template;
 if(Number(latest?.latestVersionNumber)!==baseline.version)throw Object.assign(Error('다른 곳에서 템플릿을 저장했습니다. 최신 버전을 다시 열어 주세요.'),{code:'VERSION_CONFLICT'});
 return true;
}
window.ACDLRepresentativePreview=Object.freeze({capture:representativeCoverSvg,capturePage:representativeCoverSvg,refresh:refreshRepresentativeThumbnail,refreshPages:refreshSavedPagePreviews});
window.renderPage=renderPage;
window.renderFreeElements=renderFreeElements;
window.renderNavigator=renderNavigator;
window.renderSizeOptions=renderSizeOptions;
window.graphicMarkup=graphicMarkup;
window.resolveTextContent=resolveTextContent;
window.setUserWizardStep=setUserWizardStep;
Object.defineProperty(window,'project',{get:()=>project,set:value=>{project=value},configurable:true});
Object.defineProperty(window,'selectedCalendarType',{get:()=>selectedCalendarType,set:value=>{selectedCalendarType=value},configurable:true});
Object.defineProperty(window,'selectedUserTemplate',{get:()=>selectedUserTemplate,set:value=>{selectedUserTemplate=value},configurable:true});
Object.defineProperty(window,'userWizardStep',{get:()=>userWizardStep,set:value=>{userWizardStep=value},configurable:true});
el("libraryBtn")?.addEventListener("click",()=>{if(appMode!=="designer")return;el("templateLibraryModal").classList.remove("hidden");renderTemplateLibrary();refreshRemoteTemplateLibrary()});el("closeTemplateLibraryBtn")?.addEventListener("click",closeTemplateLibrary);el("newLibraryTemplateBtn")?.addEventListener("click",()=>{clearNewTemplateBase();openDesignerStudio({mode:"designer",source:"library"})});
// Designer save now opens metadata/state dialog; user save keeps original file save behavior.
el("saveBtn").addEventListener("click",e=>{if(appMode!=="designer")return;e.stopImmediatePropagation();if(el("templatePaperCatalog"))el("templatePaperCatalog").hidden=true;normalizeElementData();const m=project?.template?.metadata||{},dialog=el("templateSaveDialog"),scope=window.ACDLTemplateLibrarySettings?.scopeOf?.({state:m.state||"draft",libraryScope:project?.template?.libraryScope,source:project?.template?.librarySource})||"custom";dialog.dataset.mode="content";delete dialog.dataset.recordId;el("deleteTemplatePermanentlyBtn")?.classList.add("hidden");el("templateSaveDialogTitle").textContent=project?.template?.id?"현재 템플릿 저장":"새 템플릿 저장";el("templateSaveDialogHelp").textContent=project?.template?.id?"현재 템플릿의 새 버전으로 저장합니다.":"새 템플릿을 라이브러리에 초안으로 등록합니다.";el("saveTemplateName").value=m.name||"학교 기본형";el("saveTemplateDescription").value=m.description||"";el("saveTemplateEdition").value=project?.settings?.year||2027;window.ACDLTemplateLibrarySettings?.configureStateOptions?.(scope,m.state||"draft");el("saveTemplateStandard").checked=m.isStandard===true;dialog.classList.remove("hidden")},true);
el("cancelTemplateSaveBtn")?.addEventListener("click",()=>{const dialog=el("templateSaveDialog");dialog.classList.add("hidden");if(!window.ACDLReturnToLibraryOnSaveCancel)return;window.ACDLReturnToLibraryOnSaveCancel=false;beginProjectTransition({clearProject:true});el("templateLibraryModal").classList.remove("hidden");renderTemplateLibrary();refreshRemoteTemplateLibrary()});
function persistTextReferenceWidths(document, referenceWidth){
  if(!Number.isFinite(referenceWidth)||referenceWidth<=0)return;
  const pageElements=Object.values(document.book?.elementsByPage||{});
  const masterElements=Object.values(document.template?.masterElements||{});
  for(const elements of [...pageElements,...masterElements]){
    if(!Array.isArray(elements))continue;
    for(const element of elements){
      if(element?.type!=="text")continue;
      const style=element.style??={};
      const savedWidth=Number(style.fontReferenceWidthPx);
      if(!Number.isFinite(savedWidth)||savedWidth<=0)style.fontReferenceWidthPx=referenceWidth;
    }
  }
}
el("confirmTemplateSaveBtn")?.addEventListener("click",async ()=>{
 const saveDialog=el("templateSaveDialog");if(!project&&saveDialog.dataset.mode!=="settings")return;
 const feedback=el("templateSaveFeedback");feedback.className="save-feedback hidden";feedback.textContent="";
 const saveStarted=performance.now(),previousSaveState=project?.template?.metadata?.state;let projectBeforeSave=null;
 try{
  projectBeforeSave=project?window.ACDLPersistenceProject.clone(project):null;
  const dialog=el("templateSaveDialog");
  if(dialog.dataset.mode==="settings"){await window.ACDLTemplateLibrarySettings.save(dialog.dataset.recordId,{name:el("saveTemplateName").value.trim(),description:el("saveTemplateDescription").value.trim(),edition:Number(el("saveTemplateEdition").value),state:el("saveTemplateState").value,isStandard:el("saveTemplateStandard").checked});dialog.classList.add("hidden");window.ACDLTemplateSaveJob?.complete('템플릿 설정과 사용자 서비스 목록 동기화가 완료되었습니다.');return}
  normalizeElementData();ensureV22Metadata();
  persistTextReferenceWidths(project,window.ACDLEditorPageFit?.designSize?.()?.width);
  let name=el("saveTemplateName").value.trim()||"이름 없는 템플릿";const description=el("saveTemplateDescription").value.trim(),edition=Number(el("saveTemplateEdition").value)||2027,state=el("saveTemplateState").value,isStandard=el("saveTemplateStandard").checked;
  window.ACDLNativePrintPackageCompiler?.assertLifecycleReady?.(project,state);
  const id=project.template.id||("tpl-"+Date.now()),stableKey=project.template.remoteStableKey||id;project.template.id=id;
  Object.assign(project.template.metadata,{name,description,edition,state,isStandard});project.template.libraryScope=state==="ready"||state==="published"?"base":state==="draft"?"custom":project.template.libraryScope||"custom";if(Number(project.settings.year)!==edition)window.ACDLTemplateYearSynchronizer.synchronize(project,{year:edition,startMonth:project.settings.startMonth||3});
  if(await unchangedRemoteSave(project)){
   saveDialog.classList.add('hidden');window.ACDLTemplateSaveJob?.complete('변경된 내용이 없습니다. 기존 저장 버전을 유지했습니다.');showEditorToast('변경된 내용이 없습니다.');console.info('[template-performance] save-skip',{durationMs:Math.round(performance.now()-saveStarted)});return;
  }
  if(state!=='published'){window.ACDLTemplateSaveProgress?.({phase:'publishing',stage:'prepare',detail:'변경된 대표 페이지를 확인하고 있습니다.'});await refreshSavedPagePreviews(project,{fileName:`${stableKey}-${Date.now()}-page-1.png`});}
  let publicationResult=null;const projectCopy=window.ACDLPersistenceProject.clone(project);if(state==='published'){projectCopy.template.thumbnail={...projectCopy.template.thumbnail,source:'first-page'};publicationResult=await window.ACDLTemplatePublishing.publish({record:{id,stableKey,packageVersion:project.template?.package?.version},projectData:projectCopy,name,productType:project.productType?.category||project.settings?.type||'desk'});name=publicationResult.name||name;projectCopy.template.metadata.name=name;project.template.metadata.name=name;project.template.publishing=window.ACDLPersistenceProject.clone(projectCopy.template.publishing);project.template.thumbnail=window.ACDLPersistenceProject.clone(projectCopy.template.thumbnail);project.template.savedPagePreviews=projectCopy.template.savedPagePreviews;}else if(previousSaveState==='published')await window.ACDLTemplatePublishing.withdraw(projectCopy);window.ACDLTemplateSaveProgress?.({phase:'save-record',stage:'library',detail:'편집 원본과 라이브러리 관리 정보를 저장하고 있습니다.'});if(!window.ACDLTemplateRemotePersistence?.isRemote?.())await saveTemplateProjectData(id,projectCopy);let savedId=id,remoteSaved=false,remoteError=null,remoteVersion=Number(project.template.remoteVersionNumber)||0;
  const remote=window.ACDLTemplateRemotePersistence;
  if(remote?.isRemote?.())try{const result=await remote.save({templateId:project.template.remoteId||null,stableKey,name,description,edition,state,isStandard,productType:project.productType?.category||project.settings?.type||"desk",templateKey:project.template?.preset||project.settings?.template||"school-basic",saveKind:state==="published"?"publish":"manual",saveNote:`${name} 저장`,schemaVersion:"2.0",projectData:projectCopy},{onProgress:window.ACDLTemplateSaveProgress,verifyThumbnail:true});savedId=result.template.id;remoteVersion=result.version.versionNumber;remoteSaved=true;const persistedThumbnail=result.version?.projectData?.template?.thumbnail;if(!persistedThumbnail?.dataUrl||state==='published'&&persistedThumbnail.packagePreview?.sha256!==publicationResult?.representativePreview?.sha256)throw Object.assign(new Error('서버에 저장된 대표 이미지가 생성한 이미지와 일치하지 않습니다.'),{code:'REPRESENTATIVE_PREVIEW_MISMATCH'});projectCopy.template.thumbnail=window.ACDLPersistenceProject.clone(persistedThumbnail);project.template.thumbnail=window.ACDLPersistenceProject.clone(persistedThumbnail);project=await remote.hydrateProjectData(result.version.projectData,{mode:'editor',reuseProject:projectCopy,uploadedSources:result.uploadedSources});project.template.id=savedId;project.template.remoteId=savedId;project.template.remoteStableKey=result.template.stableKey;project.template.remoteVersionNumber=remoteVersion;try{await saveTemplateProjectData(savedId,{...result.version.projectData,template:{...result.version.projectData.template,remoteVersionNumber:remoteVersion}},{remoteVersionId:result.version.id})}catch(cacheError){console.warn('서버 저장 완료 · 브라우저 사본 저장 실패',cacheError);showEditorToast('서버에는 저장했습니다. 브라우저 사본을 보관하지 못해 다시 열 때 서버에서 불러옵니다.')}if(state==="published"){window.ACDLTemplateSaveProgress?.({phase:'publishing',stage:'cleanup',detail:'사용자 서비스의 활성 템플릿 목록을 동기화하고 있습니다.'});await window.ACDLTemplatePublishing.synchronizeCatalog()}}catch(error){remoteError=error;console.warn("원격 템플릿 저장 실패",error);throw error}
  project.template.librarySource="local";
  const list=v22Library(),record={id:savedId,remoteId:remoteSaved?savedId:undefined,stableKey,name,description,edition,state,isStandard,libraryScope:project.template.libraryScope,type:project.productType?.category||project.settings?.type||"desk",template:project.template?.preset||project.settings?.template||"school-basic",packageVersion:project.template?.publishing?.lastReviewPackage?.version||project.template?.package?.version,lastReviewPackage:project.template?.publishing?.lastReviewPackage,packageBase:project.template?.package?.base,derivedFromPackage:project.template?.derivedFromPackage||undefined,source:"local",thumbnail:project.template.thumbnail,version:remoteVersion||1,updatedAt:new Date().toISOString(),storage:remoteSaved?"supabase":"indexeddb"};
  const filtered=list.filter(x=>x.id!==id&&x.id!==savedId&&(!stableKey||x.stableKey!==stableKey));filtered.unshift(record);list.splice(0,list.length,...filtered);
  v22SaveLibrary(list);
  renderUserTemplateChoices();
  const verified=v22Library().find(x=>x.id===savedId);if(!verified)throw new Error("저장 후 라이브러리에서 템플릿을 확인하지 못했습니다.");
  window.ACDLReturnToLibraryOnSaveCancel=false;el("templateSaveDialog").classList.add("hidden");
  pendingCanvasGeometrySaveId=null;
  render();
  stable();if(remoteSaved)await rememberRemoteSaveBaseline(project);console.info('[template-performance] save',{durationMs:Math.round(performance.now()-saveStarted),state});
  if(isStandard||state==="published"||state==="archived"){el("templateLibraryModal").classList.remove("hidden");renderTemplateLibrary("all")}
  if(publicationResult)window.ACDLTemplatePublishing.completePublication?.(publicationResult.templateId,publicationResult.version);window.ACDLTemplateSaveJob?.complete(`${name} · ${remoteSaved?`편집 이력 v${remoteVersion}`:'브라우저 저장'} 저장이 완료되었습니다.`);showEditorToast(`${name} ${edition} Edition ${remoteSaved?`원격 저장 완료 · v${remoteVersion}`:"브라우저 저장 완료"}`);
 }catch(err){
  if(projectBeforeSave)project=projectBeforeSave;else if(project?.template?.metadata&&previousSaveState!==undefined)project.template.metadata.state=previousSaveState;
  feedback.className="save-feedback error";feedback.textContent=err?.code==="PUBLISH_CANCELLED"?"게시를 취소했습니다.":String(err?.code||"").startsWith("THUMBNAIL_")&&err?.code!=="THUMBNAIL_SOURCE_IMAGE_FAILED"&&err?.code!=="THUMBNAIL_RENDER_EMPTY"?`버전 저장 후 대표 이미지 검증 실패: ${err.message} 라이브러리의 최신 버전을 확인해 주세요.`:`저장 실패${err?.stage?` (${err.stage})`:""}: ${err?.message||"브라우저 데이터베이스 저장 오류"}`;const recover=document.createElement('button');recover.type='button';recover.textContent='편집 내용 복구 파일 저장';recover.className='btn';recover.addEventListener('click',()=>downloadEditorRecovery().catch(error=>alert('복구 파일 저장 실패: '+error.message)));feedback.append(document.createTextNode(' '),recover);window.ACDLTemplateSaveJob?.fail(err,()=>el("confirmTemplateSaveBtn")?.click());
 }
});
// Current edition/state metadata defaultsults
const v22OldRender=render;render=function(){ensureV22Metadata();v22OldRender();updateRoleIndicator()};
el("enterDesignerFlow")?.addEventListener("click",()=>setTimeout(updateRoleIndicator,0));
el("enterUserFlow")?.addEventListener("click",()=>setTimeout(updateRoleIndicator,0));
el("userCreateBtn")?.addEventListener("click",()=>setTimeout(updateRoleIndicator,0));

window.userScheduleImport=null;
function parseScheduleText(text,year){
 const events=[];let idx=0;
 const lines=String(text||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const fmt=(m,d)=>`${year}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
 for(const line of lines){
  let m=line.match(/^(\d{1,2})[\/.](\d{1,2})\s*[-~～]\s*(\d{1,2})[\/.](\d{1,2})\s*[,\t ]+(.+)$/);
  if(m){events.push({id:`import-${Date.now()}-${idx++}`,title:m[5].trim(),startDate:fmt(m[1],m[2]),endDate:fmt(m[3],m[4]),category:"school",source:"user-import",priority:70});continue}
  m=line.match(/^(\d{1,2})[\/.](\d{1,2})\s*[,\t ]+(.+)$/);
  if(m)events.push({id:`import-${Date.now()}-${idx++}`,title:m[3].trim(),startDate:fmt(m[1],m[2]),endDate:fmt(m[1],m[2]),category:"school",source:"user-import",priority:70})
 }
 return events;
}
async function registerScheduleFile(file,target){
 const isText=/\.(csv|txt)$/i.test(file.name);let events=[];
 if(isText){events=parseScheduleText(await file.text(),Number(el(target==="user"?"userYear":"resourceCalendarYear")?.value)||2027)}
 const payload={fileName:file.name,fileType:file.type||file.name.split('.').pop(),size:file.size,registeredAt:new Date().toISOString(),events,status:isText?"parsed":"registered-for-conversion"};
 if(target==="user"){window.userScheduleImport=payload;el("userScheduleFileName").textContent=file.name;el("userScheduleFileStatus").textContent=isText?`${events.length}개 일정을 인식했습니다. 단일·구간 일정으로 변환됩니다.`:"파일 등록 완료 · 워드/엑셀 변환 모듈 연동 대상";const pv=el("userSchedulePreview");pv.classList.remove("hidden");pv.innerHTML=events.length?`인식 예시: ${events.slice(0,5).map(e=>`${e.startDate}${e.endDate!==e.startDate?` ~ ${e.endDate}`:""} · ${v21Escape(e.title)}`).join("<br>")}${events.length>5?`<br>외 ${events.length-5}개`:""}`:"파일 원본은 등록되었으며, 실제 서비스의 워드·엑셀 일정 변환 API와 연결됩니다."}
 else{project.book.scheduleImport=payload;if(events.length)project.book.events=[...(project.book.events||[]).filter(e=>e.source!=="user-import"),...events];el("resourceScheduleFileName").textContent=file.name;el("resourceScheduleFileStatus").textContent=isText?`${events.length}개 샘플 일정을 변환했습니다.`:"샘플 파일 등록 완료 · 변환 연동 대상";const pv=el("resourceSchedulePreview");pv.classList.remove("hidden");pv.innerHTML=events.length?`${events.slice(0,6).map(e=>`${e.startDate}${e.endDate!==e.startDate?` ~ ${e.endDate}`:""} · ${v21Escape(e.title)}`).join("<br>")}`:"템플릿에는 calendar.events 데이터 슬롯과 파일 메타데이터가 저장됩니다.";markDirty();render()}
}
el("userScheduleUploadBtn")?.addEventListener("click",()=>el("userScheduleInput").click());
el("userScheduleInput")?.addEventListener("change",async e=>{const f=e.target.files[0];if(f)await registerScheduleFile(f,"user")});
el("resourceScheduleUploadBtn")?.addEventListener("click",()=>el("resourceScheduleInput").click());
el("resourceScheduleInput")?.addEventListener("change",async e=>{const f=e.target.files[0];if(f)await registerScheduleFile(f,"resource")});

function openDesignerStudio(options){
 const mode=options?.mode||'designer';
 const source=options?.source||'entry';
 beginProjectTransition({clearProject:true});
 appMode=mode;
 document.body.classList.toggle('user-mode', mode==='user');
 el('entryScreen').classList.add('hidden');
 el('setup').classList.add('hidden');
 el('userSetup').classList.add('hidden');
 el('designerHome').classList.add('hidden');
 el('templateLibraryModal').classList.add('hidden');
 const isUser=mode==='user';
 el('appBrand').childNodes[0].nodeValue=isUser?'ACDL 사용자 달력 에디터 ':'우리학교인쇄 CALENDAR EDITOR ';
 setEditorContext(isUser?'새 달력 만들기':'새 템플릿 만들기');
 el('newBtn').textContent=isUser?'새 달력':'새 템플릿';
 el('saveBtn').textContent=isUser?'달력 저장':'템플릿 저장';
 el('templateMode').textContent=isUser?'달력 편집':'템플릿 설계';
 el('modeHelp').textContent=isUser?'학교 정보와 월별 콘텐츠를 입력하고, 템플릿이 허용한 영역을 편집합니다.':'샘플 콘텐츠, 데이터 연결, 위치와 스타일을 한 화면에서 설계합니다.';
 if(isUser){
  selectedCalendarType='';
  selectedUserTemplate={template:'',type:'',libraryId:null};
  document.querySelectorAll('[data-calendar-type]').forEach(card=>{card.classList.remove('selected');card.setAttribute('aria-pressed','false')});
  document.querySelectorAll('[data-user-template]').forEach(card=>card.classList.remove('selected'));
  el('userSetup').classList.remove('hidden');
  if(typeof setUserWizardStep==='function')setUserWizardStep(1);
  renderUserSizeOptions();
  window.scrollTo?.(0,0);
  const label=el('selectedTypeLabel');if(label)label.textContent={desk:'탁상형',wall:'벽걸이형',poster:'연간 벽보형',postcard:'엽서형'}[selectedCalendarType]||selectedCalendarType;
  showEditorToast('새 달력 생성 흐름을 다시 시작합니다.');
  updateRoleIndicator();
  return;
 }
 if(options?.templateId){
  const record=window.TemplateLibraryRepository?.get?.(options.templateId) || null;
  if(record)openDesignerProjectFromRecord(record).catch(()=>{});
  return;
 }
 if(options?.projectId){
  const stored=window.TemplateLibraryRepository?.loadProject?.(options.projectId);
  if(stored)Promise.resolve(stored).then(data=>{if(data){project=structuredClone(data);selectedPageId=project.book?.pageInstances?.[0]?.id||null;selectedElementId=null;selectedElementScope=null;history=[];future=[];stable();render();updateRoleIndicator();}});
  return;
 }
 if(options?.source==='setup'){el('setup').classList.remove('hidden');return;}
 if(source==='designer-home' || source==='library'){el('setup').classList.remove('hidden');return;}
 if(source==='entry'){el('designerHome').classList.remove('hidden');return;}
 stable();render();updateRoleIndicator();
}
function startDesignerWorkspace(){openDesignerStudio({mode:'designer',source:'entry'});}
function startUserWorkspace(){openDesignerStudio({mode:'user',source:'entry'});}
enterDesigner=function(){openDesignerStudio({mode:'designer',source:'entry'});}
if(el('enterDesignerFlow'))el('enterDesignerFlow').onclick=enterDesigner;
el('designerHomeNew')?.addEventListener('click',()=>openDesignerStudio({mode:'designer',source:'designer-home'}));
el('designerHomeLibrary')?.addEventListener('click',()=>{el('entryScreen').classList.add('hidden');el('designerHome').classList.add('hidden');el('templateLibraryModal').classList.remove('hidden');renderTemplateLibrary('all');refreshRemoteTemplateLibrary()});
el('designerHomeOpen')?.addEventListener('click',()=>{setEditorContext('기존 템플릿 열기');el('fileInput').click()});
el('designerHomeBackBtn')?.addEventListener('click',()=>showEntry());
const oldShowEntry=showEntry;showEntry=function(){el('designerHome')?.classList.add('hidden');oldShowEntry()};

// Header template dropdown
el("templateMenuBtn")?.addEventListener("click",e=>{e.stopPropagation();el("templateMenuDropdown").classList.toggle("hidden")});
document.addEventListener("click",()=>el("templateMenuDropdown")?.classList.add("hidden"));
el("templateMenuDropdown")?.addEventListener("click",e=>e.stopPropagation());
el("newBtn")?.addEventListener("click",()=>{if(appMode==="designer"){el("designerHome")?.classList.add("hidden");el("setup").classList.remove("hidden")}el("templateMenuDropdown")?.classList.add("hidden")},true);

// Resource form compatibility for newly added fields and schedule metadata
const oldPopulateSchoolResourceForm=populateSchoolResourceForm;populateSchoolResourceForm=function(){oldPopulateSchoolResourceForm();const school=project?.book?.school||{};if(el("resourceSchoolFax"))el("resourceSchoolFax").value=school.fax||"";if(el("resourceSchoolSong"))el("resourceSchoolSong").value=school.profile?.song?.description||"";const imp=project?.book?.scheduleImport,preview=el("resourceSchedulePreview"),input=el("resourceScheduleInput");const fileName=el("resourceScheduleFileName"),fileStatus=el("resourceScheduleFileStatus");if(imp){if(fileName)fileName.textContent=imp.fileName||"샘플 일정 파일";if(fileStatus)fileStatus.textContent=imp.events?.length?`${imp.events.length}개 샘플 일정 저장됨`:"변환 연동 대상 파일 등록됨"}else{if(fileName)fileName.textContent="샘플 일정 파일 없음";if(fileStatus)fileStatus.textContent="XLSX·CSV·TXT 등록 가능";if(preview){preview.classList.add("hidden");preview.innerHTML=""}if(input)input.value=""}}

const v23OldRenderUserSummary=renderUserSummary;renderUserSummary=function(){
 const tpl=document.querySelector("[data-user-template].selected strong")?.textContent||"템플릿", opts=[];
 if(el("userIncludeHolidays")?.checked)opts.push("국경일·기념일·휴일");if(el("userIncludeSolarTerms")?.checked)opts.push("24절기");if(el("userIncludeLunar")?.checked)opts.push("음력");
 el("userWizardSummary").innerHTML=`<div class="summary-card"><h3>달력 구성</h3><div class="summary-row"><span>템플릿</span><strong>${v21Escape(tpl)}</strong></div><div class="summary-row"><span>연도·시작월</span><strong>${el("userYear").value}년 · ${el("userStartMonth").value}월</strong></div><div class="summary-row"><span>월력</span><strong>${el("userCalendarRows").value}×7 · ${el("userWeekStart").value==="monday"?"월요일":"일요일"} 시작</strong></div><div class="summary-row"><span>공공 달력 정보</span><strong>${opts.join(" · ")||"미포함"}</strong></div><div class="summary-row"><span>학교 일정</span><strong>${window.userScheduleImport?.fileName?v21Escape(window.userScheduleImport.fileName):"미등록"}</strong></div></div><div class="summary-card"><h3>학교 정보</h3><div class="summary-row"><span>학교명</span><strong>${v21Escape(el("userSchoolName").value||"미입력")}</strong></div><div class="summary-row"><span>교훈·교가</span><strong>${el("userSchoolMotto").value?"교훈 등록":"교훈 미등록"} · ${el("userSchoolSong").value?"교가 등록":"교가 미등록"}</strong></div><div class="summary-row"><span>학교 이미지</span><strong>${[userImages.building,userImages.logo,userImages.flower,userImages.tree].filter(Boolean).length}/4 등록</strong></div><div class="summary-row"><span>연락처</span><strong>${el("userSchoolPhone").value||"전화 미입력"}${el("userSchoolFax").value?" · 팩스 등록":""}</strong></div></div>`
};


// v24 contacts and binding-slot model
function contactRowHtml(c={}){const id=c.id||"contact-"+crypto.randomUUID();return `<div class="contact-row" data-contact-row data-contact-id="${v21Escape(id)}"><label>제목<input class="contact-label" value="${v21Escape(c.label||"")}" placeholder="비우면 연락처"></label><label>전화번호<input class="contact-phone" value="${v21Escape(c.phone||c.value||"")}" placeholder="02-0000-0000"></label><label>팩스<input class="contact-fax" value="${v21Escape(c.fax||"")}" placeholder="02-0000-0000"></label><div class="contact-row-actions"><button type="button" class="move-contact" data-move="-1" aria-label="연락처 위로 이동" title="위로 이동">↑</button><button type="button" class="move-contact" data-move="1" aria-label="연락처 아래로 이동" title="아래로 이동">↓</button><button type="button" class="remove-contact">삭제</button></div></div>`}
function bindContactEditor(container){if(!container)return;const rows=[...container.querySelectorAll("[data-contact-row]")];rows.forEach((row,index)=>{row.querySelector(".remove-contact").onclick=()=>{if(rows.length>1){row.remove();bindContactEditor(container)}};row.querySelectorAll(".move-contact").forEach(b=>{const direction=Number(b.dataset.move);b.disabled=!rows[index+direction];b.onclick=()=>{const other=rows[index+direction];if(!other)return;if(direction<0)container.insertBefore(row,other);else container.insertBefore(other,row);bindContactEditor(container);};});});}
function applyContactScalarAliases(school,contacts){const phones=contacts.filter(c=>c.phone&&!/팩스|fax|전자우편|이메일|email|홈페이지|website/i.test(c.label)).map(c=>c.phone),fax=contacts.map(c=>c.fax||(/팩스|fax/i.test(c.label)?c.phone:"")).filter(Boolean);school.phone=phones.includes(school.phone)?school.phone:phones[0]||"";school.fax=fax.includes(school.fax)?school.fax:fax[0]||"";}
function readContacts(container){return [...container.querySelectorAll("[data-contact-row]")].map(r=>{const original=r.contactSource||{};const next={...original,id:r.dataset.contactId,label:r.querySelector(".contact-label").value.trim()||"연락처",phone:r.querySelector(".contact-phone").value.trim(),fax:r.querySelector(".contact-fax").value.trim()};delete next.value;return next;}).filter(c=>c.phone||c.fax||c.email||c.label!=="연락처")}
function fillContactEditor(container,contacts){const rows=window.ACDLPageObjectModel.schoolContactRows(contacts?.length?contacts:[{label:"교무실"},{label:"행정실"}]);container.innerHTML=rows.map(contactRowHtml).join("");[...container.querySelectorAll("[data-contact-row]")].forEach((r,i)=>r.contactSource=rows[i]);bindContactEditor(container)}
el("addUserContactBtn")?.addEventListener("click",()=>{el("userContactEditor").insertAdjacentHTML("beforeend",contactRowHtml({}));bindContactEditor(el("userContactEditor"))});bindContactEditor(el("userContactEditor"));
el("addResourceContactBtn")?.addEventListener("click",()=>{el("resourceContactEditor").insertAdjacentHTML("beforeend",contactRowHtml({}));bindContactEditor(el("resourceContactEditor"))});
let resourceContactsProject=null,resourceContactsInitial=null;
function resourceContactsForSave(){
 const container=el("resourceContactEditor");
 if(!project||resourceContactsProject!==project||!container||!container.querySelectorAll("[data-contact-row]").length){showEditorToast("연락처 설정을 다시 열어 주세요. 기존 연락처는 유지됩니다.");return null;}
 const values=readContacts(container);
 return {values,changed:JSON.stringify(values)!==resourceContactsInitial};
}
const v24OldPopulate=populateSchoolResourceForm;populateSchoolResourceForm=function(){
 resourceContactsProject=null;resourceContactsInitial=null;v24OldPopulate();ensureSchoolProfile();
 const school=project.book.school,container=el("resourceContactEditor");if(!container)return;
 const contacts=window.ACDLPageObjectModel.schoolContactRows(school);
 fillContactEditor(container,contacts);resourceContactsInitial=JSON.stringify(readContacts(container));resourceContactsProject=project;
};
const v24OldApplyUser=applyUserSchoolData;applyUserSchoolData=function(){v24OldApplyUser();const contacts=readContacts(el("userContactEditor"));project.book.school.contacts=contacts;applyContactScalarAliases(project.book.school,contacts)};

const v24OldUserSummary=renderUserSummary;renderUserSummary=function(){v24OldUserSummary();const contacts=readContacts(el("userContactEditor"));const row=[...el("userWizardSummary").querySelectorAll(".summary-row")].find(r=>r.querySelector("span")?.textContent==="연락처");if(row)row.querySelector("strong").textContent=contacts.length?contacts.map(c=>`${c.label} ${c.phone||c.fax||"미입력"}`).join(" · "):"미입력"};
function ensureContactBindings(){if(!project)return;project.book.school.contacts ||= [];project.template.dataSlots ||= {};project.template.dataSlots.school={name:"school.name",englishName:"school.englishName",address:"school.address",website:"school.website",contacts:"school.contacts[]",motto:"school.profile.motto",song:"school.profile.song",building:"school.profile.building",logo:"school.profile.logo",flower:"school.profile.flower",tree:"school.profile.tree",events:"calendar.events"}}
const v24Render=typeof window.render==='function'?window.render:render; if(typeof v24Render==='function')render=function(){ensureContactBindings();v24Render()};
fillContactEditor(el("userContactEditor"),[{label:"교무실"},{label:"행정실"}]);



// v26 designer-to-user template integration and complete school asset binding
(function(){
  // Extend user-side school image inputs with school song artwork and custom assets.
  const imageSection=document.querySelector('#userSetup .school-profile-section:nth-of-type(2)');
  if(imageSection && !document.getElementById('userSongImageInput')){
    const extra=document.createElement('div');
    extra.className='v26-extra-assets';
    extra.innerHTML=`<div class="profile-upload-grid profile-upload-grid-4" style="margin-top:10px">
      <div class="profile-upload"><strong>교가 악보·이미지</strong><div id="userSongImagePreview" class="profile-upload-preview">이미지 미등록</div><button type="button" id="userSongImageBtn">이미지 선택</button><input id="userSongImageInput" class="hidden" type="file" accept="image/*"></div>
      <div class="profile-upload" style="grid-column:span 3"><strong>사용자 지정 이미지</strong><div id="userCustomAssetPreview" class="schedule-preview">등록된 이미지가 없습니다.</div><button type="button" id="userCustomAssetBtn">이미지 추가</button><input id="userCustomAssetInput" class="hidden" type="file" accept="image/*" multiple></div>
    </div>`;
    imageSection.appendChild(extra);
    userImages.song ||= '';
    userImages.customAssets ||= [];
    const preview=(id,src,label)=>{const n=el(id);if(!n)return;n.innerHTML=src?`<img src="${src}" alt="${label}">`:'이미지 미등록'};
    el('userSongImageBtn').onclick=()=>el('userSongImageInput').click();
    el('userSongImageInput').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{userImages.song=await v21FileToDataURL(f);preview('userSongImagePreview',userImages.song,'교가 이미지')}catch(err){alert(err.message||'이미지를 읽지 못했습니다.')}};
    el('userCustomAssetBtn').onclick=()=>el('userCustomAssetInput').click();
    el('userCustomAssetInput').onchange=async e=>{const files=[...e.target.files];e.target.value='';for(const f of files){try{userImages.customAssets.push({id:`user-custom-${Date.now()}-${Math.random().toString(36).slice(2)}`,name:f.name,image:await compressImageFile(f)})}catch(_){}}renderUserCustomAssets()};
    window.renderUserCustomAssets=function(){const n=el('userCustomAssetPreview');if(!n)return;n.innerHTML=userImages.customAssets.length?userImages.customAssets.map((a,i)=>`<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><img src="${a.image}" alt="${v21Escape(a.name)}" style="width:42px;height:32px;object-fit:cover;border-radius:5px"><span style="flex:1">${v21Escape(a.name)}</span><button type="button" data-remove-user-custom="${i}">삭제</button></div>`).join(''):'등록된 이미지가 없습니다.';n.querySelectorAll('[data-remove-user-custom]').forEach(b=>b.onclick=()=>{userImages.customAssets.splice(Number(b.dataset.removeUserCustom),1);renderUserCustomAssets()})};
  }

  function deepClone(v){return typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v))}
  function syncTemplateCalendarDates(prj,year,startMonth){
    if(window.ACDLTemplateYearSynchronizer){window.ACDLTemplateYearSynchronizer.synchronize(prj,{year,startMonth});return}
    const pages=prj.book?.pageInstances||[], fronts=pages.filter(page=>page.role==='monthly-front'), backs=pages.filter(page=>page.role==='monthly-back');
    fronts.forEach((page,index)=>{const d=new Date(year,startMonth-1+index,1);page.calendarYear=d.getFullYear();page.calendarMonth=d.getMonth()+1;page.monthKey=`${page.calendarYear}-${String(page.calendarMonth).padStart(2,'0')}`;page.pairId=`month-pair.${page.monthKey}`});
    backs.forEach((page,index)=>{const front=fronts[index];if(front){page.calendarYear=front.calendarYear;page.calendarMonth=front.calendarMonth;page.monthKey=front.monthKey;page.pairId=front.pairId}});
    pages.filter(page=>page.role==='poster-annual').forEach(page=>{page.calendarYear=year;page.calendarMonth=1});
  }
  function roleImage(role,school,item){
    const map={'school-image':'building','school-building':'building','school-logo':'logo','school-flower':'flower','school-tree':'tree','school-song':'song'};
    if(role==='school-custom-image'){
      const arr=school.customAssets||[];const idx=Number(item?.customAssetIndex||0);return arr[idx]?.image||arr[0]?.image||'';
    }
    const key=map[role];return key?school.profile?.[key]?.image||'':'';
  }
  function applyAllBoundAssets(prj){
    const school=prj.book?.school||{};
    const all=[];
    Object.values(prj.book?.elementsByPage||{}).forEach(a=>Array.isArray(a)&&all.push(...a));
    Object.values(prj.template?.masterElements||{}).forEach(a=>Array.isArray(a)&&all.push(...a));
    all.forEach(item=>{
      const img=roleImage(item.role,school,item);if(img && (item.type==='image'||item.role==='school-image'))item.src=img;
      if(item.binding==='school.name')item.content=school.name||item.content;
      if(item.binding==='school.englishName')item.content=school.englishName||item.content;
      if(item.binding==='school.slogan')item.content=school.slogan||item.content;
      if(item.binding==='school.address')item.content=school.address||item.content;
      if(item.binding==='school.website')item.content=school.website||item.content;
      if(item.binding==='school.contacts'&&!Array.isArray(item.contactSelection))item.content=window.ACDLPageObjectModel.schoolContactsText(school,item)||item.content;
      if(item.binding==='calendar.year'&&item.format!=='year-scheduler-title'&&item.bindingEnabled!==false){
        const year=String(prj.settings?.year||item.content||'');
        item.content=item.yearFormat==='number-calendar'
          ? `${year}${item.yearLines==='two'?'\n':' '}CALENDAR`
          : year;
      }
      if(item.binding==='school.profile.motto.description')item.content=school.profile?.motto?.description||item.content;
      if(item.binding==='school.profile.song.description')item.content=school.profile?.song?.description||item.content;
    });
  }
  window.applyAllBoundAssets=applyAllBoundAssets;

  // Bound semantic objects show the current project's registered school data in both workspaces.
  const oldSemanticData=semanticData;
  semanticData=function(item){
    if(!project?.book?.school||item.bindingEnabled===false)return oldSemanticData(item);
    const authoring=project?.mode!=='calendar-workspace'&&!project?.productionCorrection,sample=authoring?oldSemanticData(item):null;
    const resolve=data=>authoring?{...sample,image:sample?.image||data?.image||''}:data;
    ensureSchoolProfile();const school=project.book.school;
    const map={'school-logo':'logo','school-building':'building','school-flower':'flower','school-tree':'tree','school-motto':'motto','school-song':'song'};
    if(item.role==='school-custom-image'){
      const a=(school.customAssets||[])[Number(item.customAssetIndex||0)]||(school.customAssets||[])[0];
      return a?resolve({name:a.name||'사용자 지정 이미지',description:a.description||'',image:a.image||''}):oldSemanticData(item);
    }
    const key=map[item.role],d=key?school.profile?.[key]:null;
    if(!d)return oldSemanticData(item);
    return resolve({name:d.name||semanticRoleLabel(item.role),description:d.description||'',image:d.image||''});
  };

  const oldApply=applyUserSchoolData;
  applyUserSchoolData=function(){
    oldApply();ensureSchoolProfile();
    project.book.school.profile.song.image=userImages.song||project.book.school.profile.song.image||'';
    project.book.school.customAssets=deepClone(userImages.customAssets||[]);
    applyAllBoundAssets(project);
  };

  async function createCalendarFromSelectedTemplate(){
    resetEditorViewState();
    const opts={type:selectedUserTemplate.type,year:Number(el('userYear').value),startMonth:Number(el('userStartMonth').value),template:selectedUserTemplate.template,frontInsertCount:Number(el('userFrontInserts').value),rearInsertCount:Number(el('userRearInserts').value),calendarRows:Number(el('userCalendarRows').value),weekStart:el('userWeekStart').value,showAdjacentMiniCalendars:el('userAdjacentMini').checked,posterColumns:4,sizePresetId:el('userSize').value};
    let stored=null;
    if(selectedUserTemplate.libraryId){try{stored=await loadTemplateProjectData(selectedUserTemplate.libraryId)}catch(err){console.warn('Template load failed',err)}}
    project=stored?deepClone(stored):makeProject(opts);
    project.mode='calendar-workspace';
    project.settings ||= {};Object.assign(project.settings,{year:opts.year,startMonth:opts.startMonth,calendarRows:opts.calendarRows,weekStart:opts.weekStart,showAdjacentMiniCalendars:opts.showAdjacentMiniCalendars,sizePresetId:opts.sizePresetId,type:opts.type});
    project.template ||= {};project.template.sourceTemplateId=selectedUserTemplate.libraryId||null;project.template.sourceTemplateName=document.querySelector('[data-user-template].selected strong')?.textContent||project.template.metadata?.name||'템플릿';
    syncTemplateCalendarDates(project,opts.year,opts.startMonth);
    applyUserSchoolData();
    selectedPageId=project.book.pageInstances?.[0]?.id||null;selectedElementId=null;selectedElementScope=null;history=[];future=[];
    el('userSetup').classList.add('hidden');el('appBrand').childNodes[0].nodeValue='ACDL 사용자 달력 에디터 ';el('currentTemplateTitle').textContent=`${project.book.school.name} ${project.settings.year} 달력`;el('newBtn').textContent='새 달력';el('saveBtn').textContent='달력 저장';el('templateMode').textContent='달력 편집';el('modeHelp').textContent='학교 정보와 월별 콘텐츠를 입력하고, 템플릿이 허용한 영역을 편집합니다.';
    stable();render();updateRoleIndicator();showEditorToast(stored?'선택한 라이브러리 템플릿과 학교 정보를 적용했습니다.':'기본 템플릿으로 달력을 만들었습니다.');
  }
  const createButton=el('userCreateBtn');
  createButton?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();createCalendarFromSelectedTemplate().catch(err=>{console.error(err);alert(`달력 생성 실패: ${err.message||err}`)})},true);

  // Refresh the user template list immediately after a successful designer save.
  const saveButton=el('confirmTemplateSaveBtn');
  saveButton?.addEventListener('click',()=>setTimeout(()=>{try{renderUserTemplateChoices()}catch(_){}},350));

  // Re-rendering never chooses a template on the user's behalf.
  const oldRenderChoices=renderUserTemplateChoices;
  renderUserTemplateChoices=function(){
    oldRenderChoices();
    const visible=[...document.querySelectorAll('#userTemplateChoiceGrid [data-user-template]')].filter(x=>!x.classList.contains('hidden-by-type'));
    const current=visible.find(x=>x.classList.contains('selected'));
    if(current){selectedUserTemplate={template:current.dataset.userTemplate,type:current.dataset.userType,libraryId:current.dataset.userLibraryId};renderUserSizeOptions()}
    else selectedUserTemplate={template:'',type:selectedCalendarType,libraryId:null};
    updateWizardActions();
  };
  renderUserTemplateChoices();
})();


// v27 Academic Schedule Parser: Korean month/day text, year rollover and 12-month calendar window.
(function(){
  function pad2(n){return String(Number(n)).padStart(2,'0')}
  function iso(y,m,d){return `${Number(y)}-${pad2(m)}-${pad2(d)}`}
  function validDate(y,m,d){const x=new Date(Number(y),Number(m)-1,Number(d));return x.getFullYear()===Number(y)&&x.getMonth()===Number(m)-1&&x.getDate()===Number(d)}
  function calendarWindow(baseYear,startMonth){
    const start=new Date(Number(baseYear),Number(startMonth)-1,1);
    const end=new Date(Number(baseYear),Number(startMonth)-1+12,0);
    return {start:iso(start.getFullYear(),start.getMonth()+1,start.getDate()),end:iso(end.getFullYear(),end.getMonth()+1,end.getDate())};
  }
  function gradeInfo(raw){
    const map={'①':1,'②':2,'③':3};const grades=[];
    String(raw).replace(/[①②③]/g,ch=>{if(!grades.includes(map[ch]))grades.push(map[ch]);return ''});
    return {grades,title:String(raw).replace(/[①②③]/g,'').replace(/^[-•·]\s*/,'').trim()};
  }
  function cleanTitle(raw){
    let title=String(raw||'').trim(),memo='';
    const m=title.match(/\((\d{1,2})\s*[\/.]\s*(\d{1,2})\s*[~～-]\s*(?:(\d{1,2})\s*[\/.]\s*)?(\d{1,2})\)/);
    if(m){memo=m[0].slice(1,-1);title=title.replace(m[0],'').trim()}
    const g=gradeInfo(title);return {title:g.title,memo,grades:g.grades};
  }
  function splitTitles(raw){
    const value=String(raw||'').trim();if(!value)return [];
    // Commas and explicit numbered list markers are treated as separate same-day events.
    const commaParts=value.split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean);
    return commaParts.flatMap(part=>/^[①②③]/.test(part)?part.split(/(?=[①②③])/).map(x=>x.trim()).filter(Boolean):[part]);
  }
  window.getAcademicCalendarWindow=calendarWindow;
  window.parseAcademicScheduleText=function(text,baseYear,startMonth){
    const source=String(text||'').replace(/\u00a0/g,' ').replace(/[：]/g,':');
    const lines=source.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const windowRange=calendarWindow(baseYear,startMonth);
    const allEvents=[],warnings=[];let currentYear=Number(baseYear),currentMonth=null,previousMonth=null,lastDateSpec=null,idx=0;
    const pushEvent=(rawTitle,spec,lineNo)=>{
      for(const piece of splitTitles(rawTitle)){
        const c=cleanTitle(piece);if(!c.title)continue;
        const sy=spec.startYear,sm=spec.startMonth,sd=spec.startDay,ey=spec.endYear,em=spec.endMonth,ed=spec.endDay;
        if(!validDate(sy,sm,sd)||!validDate(ey,em,ed)){warnings.push(`${lineNo}행 날짜를 확인하세요: ${piece}`);continue}
        let startDate=iso(sy,sm,sd),endDate=iso(ey,em,ed);if(endDate<startDate){warnings.push(`${lineNo}행 종료일이 시작일보다 빠릅니다: ${piece}`);continue}
        allEvents.push({id:`import-${Date.now()}-${idx++}`,title:c.title,startDate,endDate,category:'school',source:'user-import',priority:70,range:startDate!==endDate,grades:c.grades,memo:c.memo,originalText:piece});
      }
    };
    lines.forEach((line,i)=>{
      const lineNo=i+1;
      // Explicit month header: "2028년 1월"
      let m=line.match(/^(\d{4})\s*년\s*(\d{1,2})\s*월(?:\s*일정)?\s*$/);
      if(m){currentYear=Number(m[1]);currentMonth=Number(m[2]);previousMonth=currentMonth;lastDateSpec=null;return}
      // Explicit year header, excluding period descriptions such as "2027년 3월부터..."
      m=line.match(/^#+?\s*(\d{4})\s*년(?:\s*일정)?\s*#*$/);
      if(m){currentYear=Number(m[1]);currentMonth=null;previousMonth=null;lastDateSpec=null;return}
      // Bare month header. When month order wraps (12 -> 1), advance year.
      m=line.match(/^(\d{1,2})\s*월\s*$/);
      if(m){const month=Number(m[1]);if(previousMonth!==null&&month<previousMonth)currentYear+=1;currentMonth=month;previousMonth=month;lastDateSpec=null;return}
      // Ignore title/period comment lines beginning with #.
      if(/^#/.test(line))return;
      if(!currentMonth){warnings.push(`${lineNo}행은 월 제목 뒤에 배치해야 합니다: ${line}`);return}
      // 9일-13일 / 18일- 21일 / 28(금) / 2월 27일-3월 3일 forms.
      m=line.match(/^(?:(\d{1,2})\s*월\s*)?(\d{1,2})(?:\s*일)?(?:\s*\([^)]*\))?\s*(?:[-~～]\s*(?:(\d{1,2})\s*월\s*)?(\d{1,2})(?:\s*일)?)?\s*:\s*(.*)$/);
      if(m){
        const sm=Number(m[1]||currentMonth),sd=Number(m[2]),em=Number(m[3]||sm),ed=Number(m[4]||sd);
        let sy=currentYear,ey=currentYear;if(sm<currentMonth-6)sy+=1;if(em<sm)ey=sy+1;else ey=sy;
        lastDateSpec={startYear:sy,startMonth:sm,startDay:sd,endYear:ey,endMonth:em,endDay:ed};
        if(m[5].trim())pushEvent(m[5],lastDateSpec,lineNo);return;
      }
      // Indented/continued lines become additional events on the previous date or range.
      if(lastDateSpec){pushEvent(line,lastDateSpec,lineNo);return}
      warnings.push(`${lineNo}행을 인식하지 못했습니다: ${line}`);
    });
    const included=allEvents.filter(e=>e.endDate>=windowRange.start&&e.startDate<=windowRange.end);
    const excluded=allEvents.filter(e=>e.endDate<windowRange.start||e.startDate>windowRange.end);
    return {events:included,allEvents,excluded,warnings,window:windowRange,stats:{recognized:allEvents.length,included:included.length,excluded:excluded.length}};
  };
  parseScheduleText=function(text,year,startMonth){return window.parseAcademicScheduleText(text,Number(year)||2027,Number(startMonth)||Number(el('userStartMonth')?.value)||1).events};

  function parserPreview(result){
    const s=result.stats,w=result.window;
    return `<strong>달력 적용 기간: ${w.start} ~ ${w.end}</strong><br>인식 ${s.recognized}개 · 달력 반영 ${s.included}개 · 기간 밖 제외 ${s.excluded}개`+
      (result.events.length?`<br><br>${result.events.slice(0,8).map(e=>`${e.startDate}${e.endDate!==e.startDate?` ~ ${e.endDate}`:''} · ${v21Escape(e.title)}`).join('<br>')}${result.events.length>8?`<br>외 ${result.events.length-8}개`:''}`:'')+
      (result.warnings.length?`<br><br><span style="color:#b54708">확인 필요 ${result.warnings.length}건</span>`:'');
  }
  registerScheduleFile=async function(file,target){
    const isSupported=/\.(xlsx|csv|txt)$/i.test(file.name);let events=[],result=null,rawText='',sourceInfo=null;
    const year=Number(el(target==='user'?'userYear':'resourceCalendarYear')?.value)||2027;
    const startMonth=Number(el(target==='user'?'userStartMonth':'resourceStartMonth')?.value)||1;
    if(isSupported){
      sourceInfo=await window.ACDLScheduleFileParser.extractText(file,year);
      rawText=sourceInfo.text;
      result=window.parseAcademicScheduleText(rawText,year,startMonth);
      events=result.events;
    }
    const payload={fileName:file.name,fileType:file.type||file.name.split('.').pop(),size:file.size,registeredAt:new Date().toISOString(),events,rawText,sourceInfo,parseResult:result,status:isSupported?'parsed':'unsupported'};
    if(target==='user'){
      window.userScheduleImport=payload;el('userScheduleFileName').textContent=file.name;el('userScheduleFileStatus').textContent=isSupported?`${events.length}개 일정을 달력 기간에 반영합니다.`:'지원하지 않는 파일 형식입니다.';const pv=el('userSchedulePreview');pv.classList.remove('hidden');pv.innerHTML=result?parserPreview(result):'파일 원본은 등록되었으며, 실제 서비스의 워드·엑셀 일정 변환 API와 연결됩니다.';
    }else{
      project.book.scheduleImport=payload;
      if(events.length){
        project.book.events=[...(project.book.events||[]).filter(e=>e.source!=='user-import'),...events];
        project.template.masters.calendar.rangeEventStyle ||= {enabled:true,contractId:'user-service-v1.1',contractRevision:'1.0.0',labelMode:'every',labelPosition:'inside',barHeight:14,laneGap:1,maxLanes:window.ACDLCalendarDomain.SCHEDULE_MAX_LANES,continuationStyle:'arrow',overflowStyle:'count'};
        project.template.masters.calendar.rangeEventStyle.enabled=true;
      }
      el('resourceScheduleFileName').textContent=file.name;el('resourceScheduleFileStatus').textContent=isSupported?`${events.length}개 샘플 일정을 달력 기간에 반영합니다.`:'지원하지 않는 파일 형식입니다.';const pv=el('resourceSchedulePreview');pv.classList.remove('hidden');pv.innerHTML=result?parserPreview(result):'템플릿에는 calendar.events 데이터 슬롯과 파일 메타데이터가 저장됩니다.';markDirty();render();
    }
  };

  // Direct text paste is useful for schedules copied from Word, HWP or email.
  const card=document.querySelector('#userScheduleInput')?.closest('.school-profile-section');
  if(card&&!el('userScheduleText')){
    const box=document.createElement('div');box.style.marginTop='12px';box.innerHTML=`<label style="display:block;font-size:10px;font-weight:700;margin-bottom:6px">텍스트 일정 붙여넣기</label><textarea id="userScheduleText" rows="9" placeholder="예:&#10;3월&#10;3일 : 개학식, 입학식&#10;9일-13일 : 학부모상담기간&#10;&#10;2028년 1월&#10;1일 : 신정" style="width:100%;box-sizing:border-box;border:1px solid #d7dce5;border-radius:8px;padding:10px;font:10px/1.55 sans-serif;resize:vertical"></textarea><div style="display:flex;justify-content:flex-end;margin-top:7px"><button id="parseUserScheduleTextBtn" type="button" style="height:30px;border:1px solid #d7dce5;border-radius:7px;background:#fff;padding:0 12px;font-size:9px">텍스트 일정 분석</button></div>`;card.appendChild(box);
    el('parseUserScheduleTextBtn').onclick=()=>{const rawText=el('userScheduleText').value;const result=window.parseAcademicScheduleText(rawText,Number(el('userYear').value),Number(el('userStartMonth').value));window.userScheduleImport={fileName:'붙여넣은 텍스트 일정',fileType:'text/plain',size:new Blob([rawText]).size,registeredAt:new Date().toISOString(),events:result.events,rawText,parseResult:result,status:'parsed'};el('userScheduleFileName').textContent='붙여넣은 텍스트 일정';el('userScheduleFileStatus').textContent=`${result.events.length}개 일정을 달력 기간에 반영합니다.`;el('userSchedulePreview').classList.remove('hidden');el('userSchedulePreview').innerHTML=parserPreview(result)};
  }

  // Reparse against the final year/start-month selection before calendar creation.
  const previousApplyUserSchoolData=applyUserSchoolData;
  applyUserSchoolData=function(){
    const imp=window.userScheduleImport;
    if(imp?.rawText){const result=window.parseAcademicScheduleText(imp.rawText,Number(el('userYear').value),Number(el('userStartMonth').value));imp.events=result.events;imp.parseResult=result}
    previousApplyUserSchoolData();
    if(project?.book){const win=calendarWindow(Number(project.settings?.year||el('userYear').value),Number(project.settings?.startMonth||el('userStartMonth').value));project.book.calendarWindow=win;project.book.events=(project.book.events||[]).filter(e=>e.source!=='user-import').concat(imp?.events||[])}
  };
})();


// v28: reliable library handoff, reusable template background assets, and month-clipped range lanes.
(function(){
  function clone(v){return typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v))}
  function ensureBackgroundResources(){
    if(!project)return [];
    project.template ||= {}; project.template.resources ||= {}; project.template.resources.backgroundAssets ||= [];
    return project.template.resources.backgroundAssets;
  }
  function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function projectStats(prj){
    const pages=prj?.book?.pageInstances||[], pageElements=Object.values(prj?.book?.elementsByPage||{}).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0), masterElements=Object.values(prj?.template?.masterElements||{}).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0);
    return {pages:pages.length,pageElements,masterElements,backgrounds:prj?.template?.resources?.backgroundAssets?.length||0};
  }

  // Keep the library id whenever calendar type filtering chooses a card.
  applyCalendarType=function(type){
    selectedCalendarType=type;
    document.querySelectorAll('[data-calendar-type]').forEach(x=>{const selected=x.dataset.calendarType===type;x.classList.toggle('selected',selected);x.setAttribute('aria-pressed',String(selected))});
    const cards=[...document.querySelectorAll('#userTemplateChoiceGrid [data-user-template]')];
    cards.forEach(x=>x.classList.toggle('hidden-by-type',x.dataset.userType!==type));
    cards.forEach(x=>x.classList.remove('selected'));
    selectedUserTemplate={template:'',type,libraryId:null};
    el('selectedTypeLabel').textContent={desk:'탁상형',wall:'벽걸이형',poster:'연간 벽보형'}[type]||type;
    renderUserSizeOptions();
    updateWizardActions();
  };

  function syncDates(prj,year,startMonth){
    const pages=prj.book?.pageInstances||[], fronts=pages.filter(page=>page.role==='monthly-front'), backs=pages.filter(page=>page.role==='monthly-back');
    fronts.forEach((page,index)=>{const d=new Date(year,startMonth-1+index,1);page.calendarYear=d.getFullYear();page.calendarMonth=d.getMonth()+1;page.monthKey=`${page.calendarYear}-${String(page.calendarMonth).padStart(2,'0')}`;page.pairId=`month-pair.${page.monthKey}`});
    backs.forEach((page,index)=>{const front=fronts[index];if(front){page.calendarYear=front.calendarYear;page.calendarMonth=front.calendarMonth;page.monthKey=front.monthKey;page.pairId=front.pairId}});
    pages.filter(page=>page.role==='poster-annual').forEach(page=>{page.calendarYear=year;page.calendarMonth=1});
  }

  async function createCalendarV28(){
    resetEditorViewState();
    const opts={type:selectedUserTemplate.type,year:Number(el('userYear').value),startMonth:Number(el('userStartMonth').value),template:selectedUserTemplate.template,calendarRows:Number(el('userCalendarRows').value),weekStart:el('userWeekStart').value,showAdjacentMiniCalendars:el('userAdjacentMini').checked,sizePresetId:el('userSize').value};
    let stored=null;
    if(selectedUserTemplate.libraryId){
      stored=await loadTemplateProjectData(selectedUserTemplate.libraryId);
      if(!stored)throw new Error('선택한 라이브러리 템플릿의 전체 편집 데이터를 찾지 못했습니다. 기본 템플릿으로 대체하지 않습니다.');
      const before=projectStats(stored);
      if(!before.pages)throw new Error('저장된 템플릿에 페이지 데이터가 없습니다. 디자이너 라이브러리에서 다시 저장해 주세요.');
      project=clone(stored);
      project.template ||= {}; project.template.loadAudit={loadedAt:new Date().toISOString(),sourceTemplateId:selectedUserTemplate.libraryId,sourceStats:before};
    }else project=makeProject({...opts,frontInsertCount:Number(el('userFrontInserts').value),rearInsertCount:Number(el('userRearInserts').value),posterColumns:4});
    project.mode='calendar-workspace'; project.settings ||= {};
    Object.assign(project.settings,{year:opts.year,startMonth:opts.startMonth,calendarRows:opts.calendarRows,weekStart:opts.weekStart,showAdjacentMiniCalendars:opts.showAdjacentMiniCalendars,sizePresetId:opts.sizePresetId,type:opts.type});
    project.template ||= {}; project.template.sourceTemplateId=selectedUserTemplate.libraryId||null;
    syncDates(project,opts.year,opts.startMonth);
    applyUserSchoolData();
    const after=projectStats(project), before=project.template.loadAudit?.sourceStats;
    if(before&&(after.pages!==before.pages||after.pageElements!==before.pageElements||after.masterElements!==before.masterElements))throw new Error(`템플릿 복제 검증 실패: 페이지 ${before.pages}→${after.pages}, 페이지 개체 ${before.pageElements}→${after.pageElements}, Master 개체 ${before.masterElements}→${after.masterElements}`);
    selectedPageId=project.book.pageInstances[0]?.id||null;selectedElementId=null;selectedElementScope=null;history=[];future=[];
    el('userSetup').classList.add('hidden');el('appBrand').childNodes[0].nodeValue='ACDL 사용자 달력 에디터 ';el('currentTemplateTitle').textContent=`${project.book.school.name} ${project.settings.year} 달력`;el('newBtn').textContent='새 달력';el('saveBtn').textContent='달력 저장';el('templateMode').textContent='달력 편집';el('modeHelp').textContent='학교 정보와 월별 콘텐츠를 입력하고, 템플릿이 허용한 영역을 편집합니다.';
    stable();render();updateRoleIndicator();showEditorToast(selectedUserTemplate.libraryId?`라이브러리 템플릿 전체를 적용했습니다. 페이지 ${after.pages}, 개체 ${after.pageElements+after.masterElements}개`:'기본 템플릿으로 달력을 만들었습니다.');
  }
  el('userCreateBtn')?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();createCalendarV28().catch(err=>{console.error(err);alert(`달력 생성 실패: ${err.message||err}`)})},true);

  function addBackgroundObject(asset,scope){
    const arr=scope==='master'?masterElements():pageElements();
    const item={id:`template.background.${Date.now()}.${Math.random().toString(36).slice(2)}`,type:'image',role:'template-background',backgroundAssetId:asset.id,src:asset.image,alt:asset.name,x:0,y:0,width:100,height:100,zIndex:0,fit:'cover',opacity:1};
    snapshot();arr.push(item);selectedElementId=item.id;selectedElementScope=scope;markDirty();render();showEditorToast(`${asset.name}을 ${scope==='master'?'Master':'현재 페이지'} 배경 개체로 추가했습니다. 크기 조절점과 Inspector를 사용할 수 있습니다.`)
  }
  function renderBackgroundManager(){
    const grid=el('backgroundAssetManagerGrid');if(!grid||!project)return;const assets=ensureBackgroundResources();
    grid.innerHTML=assets.length?assets.map(a=>`<article class="background-asset-card"><img src="${a.image}" alt="${esc(a.name)}"><div class="body"><strong>${esc(a.name)}</strong><small>${esc(a.usage||'표지·간지·월력 뒷면 등')}</small><div class="background-asset-actions"><button class="primary" data-add-bg="${a.id}">개체로 추가</button><button data-del-bg="${a.id}">삭제</button></div></div></article>`).join(''):'<div class="resource-empty">등록된 배경 이미지가 없습니다.</div>';
    grid.querySelectorAll('[data-add-bg]').forEach(b=>b.onclick=()=>{const a=assets.find(x=>x.id===b.dataset.addBg);if(a){addBackgroundObject(a,el('elementScope').value);closeResourceModal()}});
    grid.querySelectorAll('[data-del-bg]').forEach(b=>b.onclick=()=>{if(!confirm('이 배경 이미지를 삭제할까요? 이미 배치한 개체는 유지됩니다.'))return;snapshot();project.template.resources.backgroundAssets=assets.filter(x=>x.id!==b.dataset.delBg);markDirty();renderBackgroundManager();renderBackgroundDrawer()});
  }
  function renderBackgroundDrawer(){
    const section=el('templateBackgroundSection'),grid=el('templateBackgroundGrid');if(!section||!grid||!project)return;const assets=ensureBackgroundResources();section.classList.toggle('hidden',!assets.length);
    grid.innerHTML=assets.map(a=>`<button type="button" class="registered-asset-card" data-drawer-bg="${a.id}"><img src="${a.image}" alt="${esc(a.name)}"><strong>${esc(a.name)}</strong><span>템플릿 배경 이미지</span></button>`).join('');
    grid.querySelectorAll('[data-drawer-bg]').forEach(b=>b.onclick=()=>{const a=assets.find(x=>x.id===b.dataset.drawerBg);if(a){addBackgroundObject(a,el('elementScope').value);el('objectDrawer').classList.add('hidden')}})
  }
  const schoolPage=document.querySelector('[data-resource-content="school"]');
  if(schoolPage&&!el('backgroundAssetManagerGrid')){
    const scheduleCard=schoolPage.querySelector('.settings-card:last-of-type');
    const card=document.createElement('div');card.className='settings-card';card.innerHTML=`<h4>템플릿 배경 이미지</h4><p class="resource-description">표지 안쪽면, 월력 뒷면, 간지 등에 사용할 완성된 배경 이미지를 여러 개 등록합니다. 등록 후 현재 페이지 또는 선택한 Master에 추가하고 화면에서 위치와 크기를 조절할 수 있습니다.</p><div class="settings-grid"><label>배경 이름<input id="backgroundAssetName" placeholder="예: 3월 월력 뒷면 패턴"></label><label>추천 용도<input id="backgroundAssetUsage" placeholder="예: 월력 뒷면 / 표지 안쪽면"></label></div><div class="resource-actions"><button id="registerBackgroundAssetBtn" class="save" type="button">배경 이미지 등록</button></div><input id="backgroundAssetInput" class="hidden" type="file" accept="image/*" multiple><div id="backgroundAssetManagerGrid" class="background-asset-grid"></div>`;
    schoolPage.insertBefore(card,scheduleCard);
    el('registerBackgroundAssetBtn').onclick=()=>el('backgroundAssetInput').click();
    el('backgroundAssetInput').onchange=async e=>{const files=[...e.target.files];e.target.value='';for(const file of files){const image=await compressImageFile(file);ensureBackgroundResources().push({id:`background.${Date.now()}.${Math.random().toString(36).slice(2)}`,name:el('backgroundAssetName').value.trim()||file.name,usage:el('backgroundAssetUsage').value.trim(),image,fileName:file.name,mimeType:file.type})}markDirty();renderBackgroundManager();renderBackgroundDrawer();showEditorToast(`${files.length}개의 배경 이미지를 등록했습니다.`)};
  }
  const registered=el('registeredAssetSection');
  if(registered&&!el('templateBackgroundSection')){const sec=document.createElement('section');sec.id='templateBackgroundSection';sec.className='object-section template-background-section hidden';sec.dataset.librarySection='basic';sec.innerHTML='<h3>템플릿 배경 이미지</h3><p class="resource-description">현재 페이지 또는 선택한 Master에 배경 개체로 추가합니다.</p><div id="templateBackgroundGrid" class="registered-asset-grid"></div>';registered.after(sec)}
  const calendarSection=el('calendarObjectSection'),backgroundSection=el('templateBackgroundSection');
  if(calendarSection){(backgroundSection||registered)?.after(calendarSection)}
  const oldOpen=el('openObjectDrawerBtn')?.onclick;
  el('openObjectDrawerBtn')?.addEventListener('click',()=>setTimeout(renderBackgroundDrawer,0));
  const oldSwitch=switchResourcePage;switchResourcePage=function(page){oldSwitch(page);if(page==='school')renderBackgroundManager()};
  const oldRenderV28=typeof window.render==='function'?window.render:render; if(typeof oldRenderV28==='function')render=function(){oldRenderV28();renderBackgroundDrawer()};
  renderBackgroundManager();renderBackgroundDrawer();

  // Range segments are clipped to the visible calendar month, never to adjacent-month cells.
  buildRangeSegments=function(grid){
    const p=selectedPage(),year=Number(p?.calendarYear),month=Number(p?.calendarMonth),rows=Math.ceil(grid.length/7),byDate=new Map(grid.map((d,i)=>[d.date,i])),segments=[];
    const monthStart=new Date(year,month-1,1),monthEnd=new Date(year,month,0);
    rangeEventsForGrid(grid).forEach(ev=>{
      const originalStart=dateFromISO(ev.startDate),originalEnd=dateFromISO(ev.endDate||ev.startDate),visibleStart=new Date(Math.max(originalStart,monthStart)),visibleEnd=new Date(Math.min(originalEnd,monthEnd));
      if(visibleStart>visibleEnd)return;
      for(let week=0;week<rows;week++){
        const weekStart=dateFromISO(grid[week*7].date),weekEnd=dateFromISO(grid[Math.min(week*7+6,grid.length-1)].date),segmentStart=new Date(Math.max(visibleStart,weekStart)),segmentEnd=new Date(Math.min(visibleEnd,weekEnd));
        if(segmentStart>segmentEnd)continue;const si=byDate.get(isoDate(segmentStart)),ei=byDate.get(isoDate(segmentEnd));if(si===undefined||ei===undefined)continue;
        segments.push({event:ev,week,startColumn:si%7,endColumn:ei%7,continuesBefore:originalStart<segmentStart,continuesAfter:originalEnd>segmentEnd,isFirstVisible:isoDate(segmentStart)===ev.startDate||isoDate(segmentStart)===isoDate(visibleStart),segmentStart:isoDate(segmentStart),duration:(originalEnd-originalStart)/86400000+1})
      }
    });return segments
  };
  assignRangeLanes=function(grid){
    const p=selectedPage(),weekStart=project.settings.weekStart==="monday"?"monday":"sunday",rows=Math.max(1,Math.ceil(grid.length/7));
    const vacationEnabled=project.template.masters.calendar.rangeEventStyle?.showVacationBackground===true;
    const displayEvents=window.ACDLCalendarDomain.assignCalendarScheduleColors((project.book.events||[]).filter(event=>!isPublicReferenceEvent(event)&&!(vacationEnabled&&window.ACDLSharedSchedule.isVacationRange(event))),project.template.resources.eventCategories);
    const isDesk=project.productType?.category==='desk';
    const rawLayout=window.ACDLCalendarDomain.buildCalendarScheduleLanes(
      Number(p?.calendarYear),
      Number(p?.calendarMonth),
      displayEvents,
      weekStart,
      rows,
      isDesk ? Infinity : undefined,
      {isHoliday:date=>window.ACDLSharedMiniCalendar.projectCalendarHolidayItems(project,date).some(item=>item.isHoliday!==false)}
    );
    let layout={...rawLayout,...window.ACDLSharedSchedule.monthSchedule(rawLayout,project.template.masters.calendar.rangeEventStyle,isDesk ? Infinity : project.template.masters.calendar.eventMaxVisiblePerDay)};
    if(!isDesk&&!project.template.masters.calendar.rangeEventStyle?.deskDateSchedule&&Number(project.template.masters.calendar.rangeEventStyle?.fontSizePt)>0){
      const region=calendarRegion(),vertical=calendarVerticalLayout(),presentation=vertical.preset?.presentation||project.template.masters.calendar.design||{},chrome=calendarChromeLayout(presentation,vertical,region),height=(el('page')?.clientHeight||700)*region.height/100,stage=Math.max(1,height-height*vertical.title/100);
      layout=window.ACDLSharedSchedule.fitPhysicalLanes(layout,project.template.masters.calendar.rangeEventStyle,grid,(stage-stage*chrome.weekdayStage/100)/rows,el('page')?.clientWidth||850,project.productType.pageSize.width);
    }
    const eventsById=new Map(displayEvents.map(event=>[event.id,event]));
    return {
      segments:layout.segments.map(segment=>({
        ...segment,
        event:eventsById.get(segment.eventId),
        week:segment.row,
        startColumn:segment.startCol,
        endColumn:segment.startCol+segment.span-1
      })).filter(segment=>segment.event),
      hiddenByDate:layout.hiddenByDate,
      maxLanes:layout.maxLanes
    }
  };
  renderRangeEventLayer=function(grid,rows){
    const savedStyle=project.template.masters.calendar.rangeEventStyle;
    const style=savedStyle&&project.productType?.category==='desk'?{...savedStyle,deskDateSchedule:true}:savedStyle;
    if(!style || style.enabled===false)return '';
    if(style.deskDateSchedule&&style.displayMode==='text')return '<div class="range-event-layer"></div>';
    const layout=assignRangeLanes(grid),rowHeight=100/rows,gap=Number(style.laneGap??1);
    const pageHeight=el("page")?.clientHeight||700,region=calendarRegion(),vertical=calendarVerticalLayout(),design=project.template.masters.calendar.design||{},presentation=vertical.preset?.presentation||design,chrome=calendarChromeLayout(presentation,vertical,region);
    const regionHeight=Math.max(1,pageHeight*(region.height/100));
    const titleHeight=regionHeight*vertical.title/100,stageHeight=Math.max(1,regionHeight-titleHeight);
    const weekdayHeight=stageHeight*chrome.weekdayStage/100;
    const cellHeight=Math.max(1,(stageHeight-weekdayHeight)/rows),reservedTop=32;
    const physicalFont=Number(style.fontSizePt)>0?window.ACDLSharedSchedule.physicalFontPx(style,el("page")?.clientWidth||850,project.productType.pageSize.width):0;
    const presetMode=['bar','text','line'].includes(style.displayMode),requestedHeight=Number(style.barHeight||14);
    const fittedHeight=Math.max(1,Math.floor((cellHeight-reservedTop-Math.max(0,layout.maxLanes-1)*gap)/Math.max(1,layout.maxLanes)));
    const barHeight=Math.min(physicalFont?Math.max(requestedHeight,Math.ceil(physicalFont*1.5)+4):requestedHeight,fittedHeight),activeGridStyle=calendarVerticalLayout().preset?.presentation?.gridStyle||project.template.masters.calendar.design?.gridStyle,detachedCards=activeGridStyle==='detached-cards';let html=style.deskDateSchedule?`<div class="range-event-layer" data-hidden-schedule="${escapeAttr(JSON.stringify(layout.hiddenByDate))}">`:'<div class="range-event-layer">';
    layout.segments.forEach(seg=>{
      const left=seg.startColumn/7*100,width=(seg.endColumn-seg.startColumn+1)/7*100,classes=['range-event-bar',detachedCards?'detached-cell-range':'',style.labelPosition==='above'?'range-label-above':''].filter(Boolean).join(' '),color=eventColor(seg.event),bottomPx=3+(seg.lane+1)*(barHeight+gap)-gap,typography=physicalFont?{fontPx:physicalFont,maxLines:1}:window.ACDLCalendarDomain.calendarScheduleTypography(seg.title,seg.span),span=Math.max(1,seg.span||seg.endColumn-seg.startColumn+1),stops=Array.from({length:span},(_,i)=>`${color} ${i/span*100}% calc(${(i+1)/span*100}% - 3px),transparent calc(${(i+1)/span*100}% - 3px) ${(i+1)/span*100}%`).join(','),background=detachedCards&&span>1?`linear-gradient(90deg,${stops})`:color;
      const title=seg.label??seg.title,label=title&&style.bullet?'• '+title:title;
      const simple=window.ACDLSharedSchedule.displaySegment(style,{label,color,height:barHeight,fontPx:typography.fontPx,maxLines:typography.maxLines});
      const periodAlign=seg.periodDisplay?.labelAlign,alignCss=periodAlign==='center'?'text-align:center;justify-content:center;align-items:center;':periodAlign==='left'?'text-align:left;justify-content:flex-start;':periodAlign==='right'?'text-align:right;justify-content:flex-end;':'';
      const deskPosition=style.deskDateSchedule?` ${seg.visibleDates?`data-desk-visible-dates="${seg.visibleDates.join(',')}" `:''}data-desk-row="${seg.week}" data-desk-lane="${seg.lane}" data-desk-start="${seg.startColumn}" data-desk-end="${seg.endColumn}" data-desk-single-day="${seg.event.startDate===(seg.event.endDate||seg.event.startDate)?'true':'false'}"`:"";
      html+=`<div class="${classes}"${deskPosition} title="${escapeAttr(seg.event.title)} · ${seg.event.startDate} ~ ${seg.event.endDate}" style="left:calc(${left}% + 2px);width:calc(${width}% - 4px);top:calc(${(seg.week+1)*rowHeight}% - ${bottomPx}px);height:${barHeight}px;background:${simple!==null?'transparent':background};${simple!==null?'padding:0;box-shadow:none;border:0;border-radius:0;opacity:1;text-align:left;':style.labelPosition==='above'&&!style.deskDateSchedule?'overflow:visible;':''}${presetMode||physicalFont?`font-family:${escapeAttr(project.template.resources?.fontTheme?.calendar||project.template.resources?.fontTheme?.body||'Arial')};font-weight:400;`:""}font-size:${typography.fontPx}px;${style.deskDateSchedule&&(!style.displayMode||style.displayMode==='bar')?'-webkit-line-clamp:unset;text-overflow:clip;':`-webkit-line-clamp:${typography.maxLines};`}${alignCss}">${simple!==null?simple:`<span${style.deskDateSchedule&&(!style.displayMode||style.displayMode==='bar')?' style="text-overflow:clip;white-space:nowrap"':style.labelPosition==='above'&&!style.deskDateSchedule?` style="position:absolute;bottom:100%;left:0;color:${color}"`:""}>${escapeAttr(label)}</span>`}</div>`

    });
    return html+'</div>'
  };
})();



/* ================= v29 GRAPHICS LIBRARY ================= */
const SHAPE_LIBRARY=[
 {id:"line",name:"직선"},{id:"rect",name:"사각형"},{id:"rounded",name:"둥근 사각형"},{id:"circle",name:"원"},{id:"ellipse",name:"타원"},{id:"triangle",name:"삼각형"},{id:"diamond",name:"마름모"},{id:"pentagon",name:"오각형"},{id:"hexagon",name:"육각형"},{id:"octagon",name:"팔각형"},{id:"star",name:"별"},{id:"heart",name:"하트"},{id:"cross",name:"십자"},{id:"speech",name:"말풍선"},{id:"ribbon",name:"리본"},{id:"cloud",name:"구름"},{id:"arch",name:"아치"}
];
const FRAME_LIBRARY=window.ACDLPhotoFrameModel.catalog;
const VECTOR_LIBRARY=[
 {id:"school-building",name:"학교 건물",category:"school",icon:"🏫"},{id:"book-open",name:"펼친 책",category:"school",icon:"📖"},{id:"pencil",name:"연필",category:"school",icon:"✎"},{id:"ruler",name:"자",category:"school",icon:"📏"},{id:"globe",name:"지구본",category:"school",icon:"🌐"},{id:"board",name:"칠판",category:"school",icon:"▰"},{id:"graduation-cap",name:"졸업모",category:"school",icon:"🎓"},{id:"school-bell",name:"학교 종",category:"school",icon:"🔔"},{id:"backpack",name:"책가방",category:"school",icon:"🎒"},{id:"school-bus",name:"스쿨버스",category:"school",icon:"🚌"},{id:"microscope",name:"현미경",category:"school",icon:"🔬"},{id:"flask",name:"플라스크",category:"school",icon:"⚗"},
 {id:"cherry-blossom",name:"벚꽃",category:"season",icon:"✿"},{id:"sprout",name:"새싹",category:"season",icon:"🌱"},{id:"leaf",name:"나뭇잎",category:"season",icon:"🍃"},{id:"sun",name:"여름 해",category:"season",icon:"☀"},{id:"cloud",name:"구름",category:"season",icon:"☁"},{id:"rain",name:"빗방울",category:"season",icon:"💧"},{id:"maple",name:"단풍",category:"season",icon:"🍁"},{id:"snow",name:"눈송이",category:"season",icon:"❄"},
 {id:"entrance",name:"입학식",category:"event",icon:"🎒"},{id:"graduation",name:"졸업식",category:"event",icon:"🎓"},{id:"sports",name:"운동회",category:"event",icon:"🏃"},{id:"festival",name:"학교 축제",category:"event",icon:"🎉"},{id:"field-trip",name:"체험학습",category:"event",icon:"🚌"},{id:"exam",name:"시험",category:"event",icon:"📝"},{id:"vacation",name:"방학",category:"event",icon:"🏖"},{id:"counsel",name:"상담",category:"event",icon:"💬"},
 {id:"laurel",name:"월계수",category:"decoration",icon:"❧"},{id:"badge",name:"배지",category:"decoration",icon:"⬟"},{id:"corner",name:"코너 장식",category:"decoration",icon:"⌜"},{id:"wave",name:"물결 장식",category:"decoration",icon:"〰"}
];
const VECTOR_CATEGORY_LABELS={all:"전체",school:"학교·교육",season:"계절·자연",event:"학교 행사",decoration:"장식"};
window.ACDLTEObjectPickerOptions=kind=>kind==='illustration'?VECTOR_LIBRARY.map(item=>({id:item.id,label:item.name,glyph:item.icon})):window.ACDLEditorSession.objectOptions(kind,{author:true});
function shapePath(id){
 if(["capsule","cut-corners","diagonal-rounded","top-rounded","bottom-arch","droplet","leaf","organic","ticket","wave","petal"].includes(id))return window.ACDLPhotoFrameModel.get(id).path;
 const paths={triangle:"M50 4 L96 94 H4 Z",diamond:"M50 3 L97 50 L50 97 L3 50 Z",pentagon:"M50 3 L97 38 L79 94 H21 L3 38 Z",hexagon:"M25 4 H75 L98 50 L75 96 H25 L2 50 Z",octagon:"M30 3 H70 L97 30 V70 L70 97 H30 L3 70 V30 Z",star:"M50 2 L61 36 L97 36 L68 57 L79 94 L50 72 L21 94 L32 57 L3 36 L39 36 Z",heart:"M50 92 C15 68 0 48 5 25 C10 2 38 0 50 20 C62 0 90 2 95 25 C100 48 85 68 50 92 Z",cross:"M35 4 H65 V35 H96 V65 H65 V96 H35 V65 H4 V35 H35 Z",speech:"M7 8 H93 V72 H55 L35 94 L39 72 H7 Z",ribbon:"M5 18 H95 L82 50 L95 82 H5 L18 50 Z",cloud:"M20 78 C1 75 0 50 18 45 C13 20 43 10 57 28 C78 15 96 32 91 52 C106 66 91 83 72 78 Z",arch:"M7 96 V48 C7 18 28 3 50 3 C72 3 93 18 93 48 V96 Z"};return paths[id]||"";
}
function shapeSVG(id,fill="#4777bd",stroke="#172033",strokeWidth=1.5,dash="solid",physical){
 const open=`<svg viewBox="0 0 100 100" preserveAspectRatio="none">`;
 const dashAttr=dash==="dashed"?' stroke-dasharray="6 4"':'';
 const savedRadius=physical?.borderRadius;
 const hasPhysicalRadius=Number(physical?.radiusMm)>0;
 const radius=savedRadius!=null&&Number.isFinite(Number(savedRadius))?Math.max(0,Math.min(50,Number(savedRadius))):null;
 const width=Number(physical?.widthMm)||60,height=Number(physical?.heightMm)||40;
 if(id==="line"){
  const requested=Number(physical?.lineWidthMm);
  const color=dash==="none"||stroke==="transparent"?"none":/^#[0-9a-f]{3,8}$/i.test(stroke)?stroke:"#172033";
  if(physical&&physical.lineWidthMm==null){
   const legacyDash=dash==="dotted"?' stroke-dasharray="1 4" stroke-linecap="round"':dashAttr;
   return `${open}<line x1="0" y1="50" x2="100" y2="50" stroke="${color}" stroke-width="${strokeWidth}"${legacyDash} vector-effect="non-scaling-stroke"/></svg>`;
  }
  const thickness=physical?Math.max(.01,Math.min(20,requested||.2)):strokeWidth;
  const svgWidth=physical?width:100,svgHeight=physical?height:100,center=svgHeight/2;
  const pattern=dash==="dashed"?` stroke-dasharray="${thickness*4} ${thickness*3}"`:dash==="dotted"?` stroke-dasharray="${thickness} ${thickness*3}" stroke-linecap="round"`:"";
  return `<svg viewBox="0 0 ${svgWidth} ${svgHeight}" preserveAspectRatio="none" overflow="visible" aria-hidden="true"><line x1="0" y1="${center}" x2="${svgWidth}" y2="${center}" stroke="${color}" stroke-width="${thickness}"${pattern}/></svg>`;
 }
 let geometry;
 if(id==="rect"||id==="rounded"&&!hasPhysicalRadius&&radius!==null){
  const inset=id==="rounded"?1:0,size=100-inset*2;
  geometry=`<rect x="${inset}" y="${inset}" width="${size}" height="${size}" rx="${radius??0}"`;
 }else if(id==="rounded"){
  const corner=Math.min(hasPhysicalRadius?Number(physical.radiusMm):3,width/2,height/2);
  geometry=`<rect x="0" y="0" width="100" height="100" rx="${corner/width*100}" ry="${corner/height*100}"`;
 }else if(id==="circle"){
  geometry='<circle cx="50" cy="50" r="49"';
 }else if(id==="ellipse"){
  geometry='<ellipse cx="50" cy="50" rx="49" ry="49"';
 }else{
  geometry=`<path d="${shapePath(id)}" stroke-linejoin="round"`;
 }
 const outline=`stroke="${dash==="none"?"none":stroke}" stroke-width="${strokeWidth}"${dashAttr} vector-effect="non-scaling-stroke"`;
 const edge=physical?.fillSoftEdgePt ? window.ACDLPhotoFrameModel.softEdgeSize(physical.fillSoftEdgePt,50) : 0;
 if(!edge)return `${open}${geometry} fill="${fill}" ${outline}/></svg>`;
 const deviationMm=Math.min(edge*25.4/72/2,Math.min(width,height)/4);
 const blurX=(deviationMm/width*100).toFixed(4),blurY=(deviationMm/height*100).toFixed(4);
 const filterId=`shape-fill-edge-${blurX.replace(".","-")}-${blurY.replace(".","-")}`;
 return `${open}<defs><filter id="${filterId}" filterUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${blurX} ${blurY}"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>${geometry} fill="${fill}" data-print-preserve-filter="shape-fill-feather" filter="url(#${filterId})"/>${geometry} fill="none" ${outline}/></svg>`;
}
function vectorSVG(asset,colors={primary:"#4777bd",secondary:"#f4b740"}){
 const glyph=asset.icon||"✦";return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="${asset.name}"><circle cx="50" cy="50" r="44" fill="${colors.secondary}" opacity=".22"/><path d="M50 5 L58 35 L90 35 L64 54 L74 86 L50 67 L26 86 L36 54 L10 35 L42 35 Z" fill="${colors.primary}" opacity=".12"/><text x="50" y="61" text-anchor="middle" font-size="44" font-family="Arial, sans-serif" fill="${colors.primary}">${glyph}</text></svg>`
}
function ensureGraphicsResources(){ensureTemplateResources();const r=project.template.resources;r.graphicsLibrary ||= {version:1,vectorAssetIds:VECTOR_LIBRARY.map(x=>x.id),customVectors:[]}}
function createGraphicElement(kind,id,options={}){
 if(!project||preview||!selectedPage()||!confirmDiscardInspectorChanges())return null;
 if(!["shape","vector","image-frame"].includes(kind)||typeof id!=="string"||!id)throw new Error("지원하지 않는 개체 유형입니다.");
 const scope=options.scope==="page"?"page":el("elementScope").value==="master"?"master":"page";
 const elements=()=>scope==="master"?masterElements():pageElements();
 const preset=kind==='vector'?null:window.ACDLEditorSession.createPresetElement(kind==='shape'?'shape':'frame',id,project.productType.pageSize,{author:true});
 const line=kind==='shape'&&preset.shapeType==='line';
 const size=preset?{x:preset.x,y:preset.y,width:preset.width,height:line?.2/project.productType.pageSize.height*100:preset.height}:{x:18,y:20,width:18,height:18};
 const zIndex=maxZ(scope)+1,placed=findSemanticPlacement(size,elements());
 const uid=globalThis.crypto?.randomUUID?.()||Date.now()+"."+Math.random().toString(36).slice(2);
 const item={...preset,id:`element.${kind}.${uid}`,type:kind,x:placed.x,y:placed.y,width:placed.width,height:placed.height,zIndex,rotation:0,opacity:1,required:false,permissions:{move:true,resize:true,rotate:true,color:true,replaceImage:true,delete:true,duplicate:true,layer:true,content:true}};
 if(kind==="shape"&&line)item.style={...item.style,lineWidthMm:id==='line-bold'?.5:.2};
 if(kind==="vector")Object.assign(item,{assetId:id,colors:{primary:"#4777bd",secondary:"#f4b740"},flipX:false,flipY:false});
 if(kind==="image-frame")Object.assign(item,{image:{...item.image,src:"",flipX:false,flipY:false,binding:""},style:{stroke:"#ffffff",strokeWidth:3,background:"#eef2f7"}});
 snapshot();
 // Resolve the current collection after normalization and snapshot, rather than
 // retaining a potentially replaced array across maxZ() or other model helpers.
 elements().push(item);
 resetInspectorEditState();calendarEditing=false;monthTitleEditing=false;
 selectedElementId=item.id;selectedElementScope=scope;
 render();
 if(!elements().some(element=>element.id===item.id))throw new Error("개체가 현재 페이지에 저장되지 않았습니다.");
 el("objectDrawer").classList.add("hidden");
 showEditorToast(`${kind==="shape"?"도형":kind==="vector"?"벡터":"사진 프레임"}을 추가했습니다.`);
 return item;
}
function renderGraphicsLibraries(){
 const sg=el("shapeLibraryGrid"),fg=el("frameLibraryGrid"),vg=el("vectorLibraryGrid"),cr=el("vectorCategoryRow");if(!sg)return;
 sg.innerHTML=SHAPE_LIBRARY.map(a=>`<button class="object-card library-thumb-card" data-shape-add="${a.id}" data-search="${a.name}">${shapeSVG(a.id,"#d9e7f7","#4777bd",2)}<span class="vector-name">${a.name}</span><span class="vector-kind">${a.id==="line"?"선":"도형"}</span></button>`).join("");
 fg.innerHTML=FRAME_LIBRARY.map(a=>`<button class="object-card library-thumb-card" data-frame-add="${a.id}" data-search="${a.name}"><div class="frame-shell frame-${a.id}" style="width:46px;height:46px;margin:0 auto 5px"><div class="frame-placeholder">사진</div><span class="frame-outline"></span></div><span class="vector-name">${a.name}</span><span class="vector-kind">이미지 마스크</span></button>`).join("");
 cr.innerHTML=Object.entries(VECTOR_CATEGORY_LABELS).map(([id,n])=>`<button class="${id==="all"?"active":""}" data-vector-category="${id}">${n}</button>`).join("");
 renderVectorCards("all");
 sg.querySelectorAll("[data-shape-add]").forEach(b=>b.onclick=()=>createGraphicElement("shape",b.dataset.shapeAdd));fg.querySelectorAll("[data-frame-add]").forEach(b=>b.onclick=()=>createGraphicElement("image-frame",b.dataset.frameAdd));cr.querySelectorAll("[data-vector-category]").forEach(b=>b.onclick=()=>{cr.querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b));renderVectorCards(b.dataset.vectorCategory)});
}
function renderVectorCards(category="all"){
 const vg=el("vectorLibraryGrid");if(!vg)return;const q=(el("objectLibrarySearch")?.value||"").trim().toLowerCase();const list=VECTOR_LIBRARY.filter(a=>(category==="all"||a.category===category)&&(!q||`${a.name} ${a.id}`.toLowerCase().includes(q)));vg.innerHTML=list.map(a=>`<button class="object-card library-thumb-card" data-vector-add="${a.id}" data-search="${a.name} ${a.id}">${vectorSVG(a)}<span class="vector-name">${a.name}</span><span class="vector-kind">${VECTOR_CATEGORY_LABELS[a.category]}</span></button>`).join("");vg.querySelectorAll("[data-vector-add]").forEach(b=>b.onclick=()=>createGraphicElement("vector",b.dataset.vectorAdd));
}
function switchObjectLibrary(tab="all"){
 document.querySelectorAll("[data-library-tab]").forEach(b=>b.classList.toggle("active",b.dataset.libraryTab===tab));document.querySelectorAll("[data-library-section]").forEach(sec=>sec.classList.toggle("library-filter-hidden",tab!=="all"&&sec.dataset.librarySection!==tab&&(tab!=="basic"||sec.dataset.librarySection!=="basic")));el("objectDrawer").classList.remove("hidden");
}
function softEdgeFields(value){
 return `<label>부드러운 가장자리 크기 (pt)<input id="photoSoftEdgePt" type="number" min="0" max="80" step=".5" value="${window.ACDLPhotoFrameModel.softEdgeSize(value)}"></label><p class="hint">0pt는 효과 없음입니다.</p>`;
}
function photoEdgeMask(view, frameType, size){
 const pageSize=project.productType.pageSize;
 return window.ACDLPhotoFrameModel.edgeMask(frameType,size,view.width*pageSize.width/100,view.height*pageSize.height/100);
}
function graphicMarkup(view){
 const shadow=(style={})=>style.shadow?`drop-shadow(${style.shadowX||0}px ${style.shadowY||0}px ${style.shadowBlur||0}px ${style.shadowColor||"#000"})`:"none";
 if(view.type==="shape")return `<div class="free-shape"${view.style?.shadow ? ' data-print-preserve-filter="shape-shadow"' : ''} style="opacity:${view.opacity??1};transform:rotate(${view.shapeType==="line"?0:view.rotation||0}deg);filter:${shadow(view.style)}">${shapeSVG(view.shapeType,view.style?.fill||"#4777bd",view.style?.stroke||"#172033",view.style?.strokeWidth??1.5,view.style?.dash,{lineWidthMm:view.style?.lineWidthMm,borderRadius:view.style?.borderRadius,radiusMm:Number(view.style?.cornerRadiusMm),fillSoftEdgePt:view.style?.fillSoftEdgePt,widthMm:view.width/100*project.productType.pageSize.width,heightMm:view.height/100*project.productType.pageSize.height})}</div>`;
 if(view.type==="vector"){const a=VECTOR_LIBRARY.find(x=>x.id===view.assetId)||{name:view.assetId,icon:"✦"};return `<div class="free-vector"${view.shadow?' data-print-preserve-filter="vector-shadow"':''} style="opacity:${view.opacity??1};transform:rotate(${view.rotation||0}deg) scale(${view.flipX?-1:1},${view.flipY?-1:1});filter:${view.shadow?`drop-shadow(${view.shadowX??0}px ${view.shadowY??2}px ${view.shadowBlur||0}px ${view.shadowColor||"#000"})`:"none"}">${window.ACDLSharedVector.renderVectorSvg(view.assetId,view.colors)||vectorSVG(a,view.colors)}</div>`}
 if(view.type==="image-frame"){const rawImage=view.image||{},im=window.ACDLTemplateRemotePersistence?.isDeferredSource(rawImage.src)&&rawImage.previewSrc?{...rawImage,src:rawImage.previewSrc}:rawImage,strokeWidth=view.style?.strokeWidth??(view.role==="school-logo"||im.binding==="school.profile.logo"||view.binding==="school.profile.logo"?0:3),cls=`frame-shell frame-${view.frameType||"rect"} ${im.src?"":"empty-frame"}`,transform=`translate(${im.offsetX||0}%,${im.offsetY||0}%) scale(${im.scale||1}) scaleX(${im.flipX?-1:1}) scaleY(${im.flipY?-1:1})`,filter=`brightness(${im.brightness??100}%) contrast(${im.contrast??100}%) saturate(${im.saturation??100}%)`,mask=im.src?photoEdgeMask(view,view.frameType,view.style?.softEdgePt):"";return `<div style="width:100%;height:100%;border-radius:${['rounded','soft-rounded'].includes(view.frameType)?'6%':'0'};box-shadow:${view.style?.shadow?`${Number(view.style.shadowX||0)}px ${Number(view.style.shadowY||0)}px ${Number(view.style.shadowBlur||0)}px ${view.style.shadowColor||'#00000035'}`:'none'}"><div class="${cls}" style="clip-path:${window.ACDLPhotoFrameModel.clip(view.frameType)};border-radius:0;background:${window.ACDLPhotoFrameModel.background(view.style,view)};--frame-border:${view.style?.stroke||"#fff"};--frame-border-width:${strokeWidth}px;opacity:${view.opacity??1};transform:rotate(${view.rotation||0}deg);filter:none">${im.src?`${mask?`<div style="position:absolute;inset:0;mask-image:${mask};mask-size:100% 100%;mask-repeat:no-repeat">`:""}<img src="${im.src}" decoding="async" loading="eager"${[im.brightness,im.contrast,im.saturation].some(v=>v!=null&&Number(v)!==100)?' data-print-preserve-filter="photo-adjustment"':''} style="object-fit:${im.fit||"cover"};object-position:${(im.focalPoint?.x??.5)*100}% ${(im.focalPoint?.y??.5)*100}%;transform:${transform};filter:${filter}">${mask?"</div>":""}`:`<div class="frame-placeholder non-output editor-only">이미지를 선택하세요</div>`}${Number(strokeWidth)>0?window.ACDLPhotoFrameModel.outline(view.frameType,view.style?.stroke,strokeWidth):""}</div></div>`}
 return "";
}
const v28RenderFreeElements=renderFreeElements;
function reconcileArtworkLayer(pageNode,next){
 const previous=pageNode.querySelector(':scope > .'+next.className);
 if(!previous){
  if(next.childElementCount)pageNode.appendChild(next);
  return;
 }
 const key=node=>JSON.stringify([node.dataset.scope,node.dataset.elementId]);
 const byId=new Map(Array.from(previous.children,node=>[key(node),node]));
 let cursor=previous.firstElementChild;
 for(const candidate of Array.from(next.children)){
  const id=key(candidate),old=byId.get(id),markup=candidate.innerHTML;
  // Color and fit passes may decorate the live markup. Compare the authoring output.
  const retain=old&&(old.acdlArtworkMarkup??old.innerHTML)===markup;
  const node=retain?old:candidate;
  if(retain){
   for(const attribute of candidate.attributes)old.setAttribute(attribute.name,attribute.value);
  }
  node.acdlArtworkMarkup=markup;
  if(node!==cursor)previous.insertBefore(node,cursor);
  cursor=node.nextElementSibling;
  if(retain)byId.delete(id);
 }
 for(const node of byId.values())node.remove();
}
renderFreeElements=function(pageNode,reuseSurface=false){
 let backgroundLayer=document.createElement("div");backgroundLayer.className="ai-background-layer";let layer=document.createElement("div");layer.className="free-layer";
 allVisibleElements().forEach(rawView=>{
  const view=window.ACDLPageObjectModel.resolveMonthlyElement(project,selectedPage(),rawView);
  const box=document.createElement("div");box.className=`free-element ${view._scope==="master"?"master-element":""} ${view.id===selectedElementId&&view._scope===selectedElementScope?"active":""}`;box.dataset.fullBleedBackground=String(["graphic-package-background","graphic-library-background","ai-design-background","background-decoration"].includes(view.role)&&Number(view.x)===0&&Number(view.y)===0&&Number(view.width)>=100&&Number(view.height)>=100);box.dataset.elementId=view.id;box.dataset.scope=view._scope;box.dataset.elementType=view.type;box.dataset.elementRole=view.role||"";box.dataset.containerStyle=view.style?.containerStyle||"none";box.dataset.sectionDivider=view.style?.sectionDivider||"none";box.style.left=view.x+"%";box.style.top=view.y+"%";box.style.width=view.width+"%";box.style.height=view.height+"%";box.style.zIndex=view.zIndex||1;if(window.ACDLSharedScreenComposition.replacementBackground(view))box.style.pointerEvents="none";if(!["shape","vector","image-frame"].includes(view.type))box.style.transform=`rotate(${view.rotation||0}deg)`;
  if(view.type==="shape"){
   box.dataset.shapeType=view.shapeType||"rect";
   if(view.shapeType==="line")box.style.transform=`rotate(${view.rotation||0}deg)`;
   if(!preview&&!["ai-design-background","graphic-library-background","graphic-package-background"].includes(view.role))box.classList.add("graphic-hit-area");
  }
  if(view.style?.exactFrame){box.style.minWidth="0";box.style.minHeight="0";box.style.borderWidth="0";}
  if(["shape","vector","image-frame"].includes(view.type))box.innerHTML=graphicMarkup(view);
  else if(["mini-calendar","mini-calendar-prev","mini-calendar-next","year-calendar","memo","monthly-schedule","event-list","month-date-strip","monthly-quote"].includes(view.type))box.innerHTML=renderWidgetContent(view,selectedPage());
  else if(view.type==="semantic-object"){box.innerHTML=renderSemanticObject(view);const badge=document.createElement("span");badge.className=`semantic-role-badge non-output editor-only ${view.bindingEnabled===false?"binding-off":""}`;badge.textContent=`${semanticRoleLabel(view.role)} · ${view.bindingEnabled===false?"고정":"연결"}`;box.appendChild(badge)}
  else if(view.type==="text"){const t=document.createElement("div");t.className="free-text";t.textContent=resolveTextContent(view,selectedPage());applyTextElementStyles(t,view);box.appendChild(t)}
  else if(resolveElementImageSource(view)){const img=document.createElement("img"),s=view.imageStyle||{};img.className="free-image";img.decoding="async";img.loading="eager";img.src=resolveElementImageSource(view);img.alt=view.alt||"사용자 이미지";img.style.objectFit=view.fit||"cover";if(window.ACDLSharedScreenComposition.replacementBackground(view))img.style.objectPosition=(100*(view.focalPoint?.x??.5))+"% "+(100*(view.focalPoint?.y??.5))+"%";img.style.opacity=view.opacity??1;img.style.filter=`brightness(${s.brightness??100}%) contrast(${s.contrast??100}%) saturate(${s.saturation??100}%)`;if([s.brightness,s.contrast,s.saturation].some(v=>v!=null&&Number(v)!==100))img.dataset.printPreserveFilter="photo-adjustment";img.style.transform=`scaleX(${s.flipX?-1:1}) scaleY(${s.flipY?-1:1})`;const mask=photoEdgeMask(view,"rect",s.softEdgePt);if(view.image?.fit){const flip=img.style.transform;img.style.cssText+=userImageFitStyle(view);img.style.transform+=" "+flip;}if(mask||view.image?.fit){const media=document.createElement("div");Object.assign(media.style,{width:"100%",height:"100%",overflow:"hidden",maskImage:mask||"none",maskSize:"100% 100%",maskRepeat:"no-repeat"});media.appendChild(img);box.appendChild(media)}else box.appendChild(img)}else if(!window.ACDLSharedScreenComposition.isImportedPageBackground(view)){const empty=document.createElement("div");empty.className="free-image empty";empty.textContent="이미지를 선택하세요";box.appendChild(empty)}
  if(view.id===selectedElementId&&view._scope===selectedElementScope&&!preview){const lab=document.createElement("span");lab.className="elem-label";lab.textContent=view._scope==="master"?"MASTER":"PAGE";box.appendChild(lab);(view.type==="shape"&&view.shapeType==="line"?["e"]:["e","s","se"]).forEach(pos=>{const h=document.createElement("span");h.className="elem-handle "+pos;h.dataset.handle=pos;box.appendChild(h)})}
  if(!["ai-design-background","graphic-library-background","graphic-package-background"].includes(view.role))box.addEventListener("pointerdown",startElementPointer);if(view.type==="image-frame")box.addEventListener("dblclick",e=>{e.stopPropagation();pendingImageElementId=view.id;pendingImageElementScope=view._scope;el("frameImageInput").value="";el("frameImageInput").click()});if(view.role==="graphic-package-background")backgroundLayer.appendChild(box);else (view.role==="ai-design-background"?backgroundLayer:layer).appendChild(box);if(view.role==="graphic-library-background")backgroundLayer.appendChild(box)
  box.acdlArtworkMarkup=box.innerHTML;
 });
 if(reuseSurface){
  reconcileArtworkLayer(pageNode,backgroundLayer);
  reconcileArtworkLayer(pageNode,layer);
 }else{
  if(backgroundLayer.childElementCount)pageNode.appendChild(backgroundLayer);
  pageNode.appendChild(layer);
 }

};
function permissionHTML(item){
 const policy=window.ACDLUserEditingPolicy,preset=policy?.preset(project);
 if(preset&&preset!=='individual'){
  const rights=policy.effectivePermissions(project,selectedPage(),item),labels={move:'이동',resize:'크기 조절',replaceImage:'사진 교체',imageFit:'프레임 안 사진 맞춤'},allowed=Object.entries(labels).filter(([key])=>rights[key]).map(([,label])=>label);
  return `<div class="section element-inspector"><div class="inspector-group"><div class="inspector-group-title">일괄 적용 · ${preset==='basic'?'기본형':'최소형'}</div><p class="permission-help">이 개체: ${allowed.length?allowed.join(' · '):'편집 잠금'}</p><p>템플릿 설정 → 기본 설정에서 적용 방식을 변경합니다. 기존 개별 권한은 보존되며 개별 설정으로 전환하면 다시 사용됩니다.</p></div></div>`;
 }
 const p=item.permissions||{},binding=item.binding||item.image?.binding||"";
 const dataBound=Boolean(item.bindingEnabled!==false&&binding);
 const isPhoto=["image","image-frame"].includes(item.type)&&!/^school\.profile\./.test(binding);
 const userReplaceable=item.userReplaceable===true||item.replaceable===true||item.mediaPurpose==="user-replaceable-photo"||item.replacementPolicy==="replace-source-preserve-frame"||/^monthlyImages\./.test(binding)||["assets.coverPhoto","assets.endPhoto"].includes(binding);
 const monthlyRole=selectedPage()?.role,monthlyScope=["monthly-front","monthly-back"].includes(monthlyRole)&&matchingMonthlyObjectsFor(item).length>1;
 return `<div class="section element-inspector"><div class="inspector-group"><div class="inspector-group-title"><span>사용자 편집 설정</span><small class="designer-permission-badge">템플릿 에디터에서 설정</small></div>
 <p class="permission-help">템플릿 배치는 유지됩니다. 학교 자료 연결은 사용자 서비스의 입력 화면에서 관리합니다.</p>
 ${dataBound?`<div class="permission-data-status">학교·달력 데이터에 연결된 개체입니다.</div>`:""}
 ${isPhoto?`<label class="permission-compact-option"><input type="checkbox" id="allowUserImageFit" ${item.userReplaceable===false||p.replaceImage===false?"":userReplaceable?"checked":""}><span><strong>이미지 교체·맞춤 허용</strong><small>사용자 이미지를 바꾸고 프레임 안쪽을 조정합니다.</small></span></label>`:""}
 <label class="permission-compact-option"><input type="checkbox" id="graphicRequired" ${item.required===true?"checked":""}><span><strong>필수 개체</strong><small>템플릿에서 삭제할 수 없도록 표시합니다.</small></span></label>
 ${monthlyScope?`<label class="permission-compact-option"><input type="checkbox" id="applyMonthlyPermissions" ${item.shadowOfMasterElementId?"":"checked"}><span><strong>같은 월력 ${monthlyRole==="monthly-front"?"앞면":"뒷면"} 전체 적용</strong><small>같은 역할의 개체에 권한을 함께 저장합니다. 이 월만 적용하려면 해제하세요.</small></span></label>`:""}
 <button id="applyGraphicPermissions" class="action">설정 저장</button></div></div>`
}
function graphicShadowFields(style={}){return `<div class="grid2"><label>그림자<select id="graphicShadow"><option value="false" ${!style.shadow?"selected":""}>없음</option><option value="true" ${style.shadow?"selected":""}>표시</option></select></label><label>그림자 흐림<input id="graphicShadowBlur" type="number" min="0" max="50" value="${style.shadowBlur||0}"></label><label>가로 이동<input id="graphicShadowX" type="number" min="-50" max="50" value="${style.shadowX||0}"></label><label>세로 이동<input id="graphicShadowY" type="number" min="-50" max="50" value="${style.shadowY||0}"></label></div><label class="vector-color-swatch"><input id="graphicShadowColor" type="color" value="${style.shadowColor||"#000000"}"><span>그림자 색</span></label>`}
const v28ElementInspectorPanels=elementInspectorPanels;
elementInspectorPanels=function(){
 const item=sourceElement();if(!item||!["shape","vector","image-frame"].includes(item.type))return v28ElementInspectorPanels();const isLine=item.type==="shape"&&item.shapeType==="line";const head=`<div class="section element-inspector"><span class="layer-chip">${selectedElementScope==="master"?"선택한 공통 개체 · 연결된 페이지 적용":"선택한 개체 · 이 페이지에만 적용"} · ${isLine?"선":item.type==="shape"?"도형":item.type==="vector"?"벡터 일러스트":"사진 프레임"}</span>`;let content="",design="",data="";
 if(item.type==="shape"){content=head+`<div class="inspector-group"><div class="inspector-group-title"><span>도형</span><small>${item.shapeType}</small></div><label>도형 유형<select id="graphicShapeType">${SHAPE_LIBRARY.map(a=>`<option value="${a.id}" ${a.id===item.shapeType?"selected":""}>${a.name}</option>`).join("")}</select></label><div id="graphicCornerPercentField" ${item.shapeType==="rounded"?"":"hidden"}><label>둥근 모서리 비율 (%)<input id="graphicCornerPercent" type="number" min="0.1" max="100" step="any" value="${Math.max(.1,Number(window.ACDLInspectorGraphic.shapeCornerPercent(item,project.productType.pageSize).toFixed(4)))}"><small>100%는 짧은 변 길이의 절반까지 둥글게 처리합니다.</small></label></div><button id="applyGraphicShapeForm" class="action">도형 형태 저장</button></div></div>`;design=head+`<div class="inspector-group"><div class="inspector-group-title"><span>채우기와 선</span></div><div class="text-effect-group"><strong>채우기</strong><label class="vector-color-swatch"><input id="graphicFill" type="color" value="${item.style?.fill||"#4777bd"}"><span>채우기 색</span></label><label>채우기 가장자리 흐림 (pt)<input id="graphicFillSoftEdgePt" type="number" min="0" max="50" step=".5" value="${window.ACDLPhotoFrameModel.softEdgeSize(item.style?.fillSoftEdgePt)}"><small>채우기 색이 가장자리에서 부드럽게 흐려집니다. 0이면 효과 없음.</small></label><label>도형 전체 불투명도 (%)<input id="graphicShapeOpacityPercent" type="number" min="0" max="100" step="any" value="${Number(((item.opacity??1)*100).toFixed(6))}"></label></div><div class="text-effect-group"><strong>테두리</strong><label class="vector-color-swatch"><input id="graphicStroke" type="color" value="${item.style?.stroke||"#172033"}"><span>테두리 색</span></label><div class="grid2"><label>테두리 두께<input id="graphicStrokeWidth" type="number" min="0" max="20" step=".5" value="${item.style?.strokeWidth??1.5}"></label><label>선 종류<select id="graphicDash"><option value="solid" ${!["dashed","dotted"].includes(item.style?.dash)?"selected":""}>실선</option><option value="dashed" ${item.style?.dash==="dashed"?"selected":""}>파선</option><option value="dotted" ${item.style?.dash==="dotted"?"selected":""}>점선</option></select></label></div></div><div class="text-effect-group"><strong>그림자</strong>${graphicShadowFields(item.style)}</div><button id="applyGraphicStyle" class="action">도형 스타일 저장</button></div></div>`}
 if(item.type==="vector"&&item.assetId==="graphic-library-vector"){const vector=window.ACDLGraphicVectorObject.normalize(item.colors.graphicVectorObject);content=head+`<div class="inspector-group"><div class="inspector-group-title"><span>공통 라이브러리 일러스트</span></div><p>${escapeAttr(item.graphicSource?.name||"저장된 벡터 일러스트")}</p><div class="hint">템플릿에 저장한 벡터 원본을 사용합니다. 다른 일러스트는 그래픽 라이브러리에서 추가해주세요.</div></div></div>`;design=head+`<div class="inspector-group"><div class="inspector-group-title"><span>일러스트 색상</span></div>${vector.colors.map((color,index)=>`<label class="vector-color-swatch"><input data-graphic-vector-color="${index}" type="color" value="${color}"><span>색상 ${index+1}</span></label>`).join("")}<div class="grid2"><label>좌우 반전<select id="graphicFlipX"><option value="false" ${!item.flipX?"selected":""}>아니오</option><option value="true" ${item.flipX?"selected":""}>예</option></select></label><label>상하 반전<select id="graphicFlipY"><option value="false" ${!item.flipY?"selected":""}>아니오</option><option value="true" ${item.flipY?"selected":""}>예</option></select></label></div><button id="applyGraphicStyle" class="action">일러스트 스타일 저장</button></div></div>`}
 if(item.type==="vector"&&item.assetId!=="graphic-library-vector"){const asset=VECTOR_LIBRARY.find(a=>a.id===item.assetId);content=head+`<div class="inspector-group"><div class="inspector-group-title"><span>벡터 자산</span><small>${asset?.category||""}</small></div><label>벡터 선택<select id="graphicVectorAsset">${VECTOR_LIBRARY.map(a=>`<option value="${a.id}" ${a.id===item.assetId?"selected":""}>${a.name}</option>`).join("")}</select></label><div class="hint">검수된 벡터 자산을 자유롭게 늘리고 색상·회전·반전을 변경합니다.</div></div></div>`;design=head+`<div class="inspector-group"><div class="inspector-group-title"><span>색상과 효과</span></div><label class="vector-color-swatch"><input id="graphicPrimary" type="color" value="${item.colors?.primary||"#4777bd"}"><span>주 색상</span></label><label class="vector-color-swatch"><input id="graphicSecondary" type="color" value="${item.colors?.secondary||"#f4b740"}"><span>보조 색상</span></label><div class="grid2"><label>좌우 반전<select id="graphicFlipX"><option value="false" ${!item.flipX?"selected":""}>아니오</option><option value="true" ${item.flipX?"selected":""}>예</option></select></label><label>상하 반전<select id="graphicFlipY"><option value="false" ${!item.flipY?"selected":""}>아니오</option><option value="true" ${item.flipY?"selected":""}>예</option></select></label></div>${graphicShadowFields({shadow:item.shadow,shadowColor:item.shadowColor,shadowBlur:item.shadowBlur,shadowX:item.shadowX??0,shadowY:item.shadowY??2})}<button id="applyGraphicStyle" class="action">벡터 스타일 저장</button></div></div>`}
 if(item.type==="image-frame"){content=head+`<div class="inspector-group"><div class="inspector-group-title"><span>프레임 이미지</span><small>더블클릭으로도 선택할 수 있습니다</small></div><button id="replaceFrameImageBtn" class="action secondary">${item.image?.src?"이미지 교체":"이미지 선택"}</button><label>이미지 데이터 연결<select id="frameBinding"><option value="" ${!item.image?.binding?"selected":""}>고정 이미지</option><option value="school.profile.building" ${item.image?.binding==="school.profile.building"?"selected":""}>학교 전경</option><option value="school.profile.logo" ${item.image?.binding==="school.profile.logo"?"selected":""}>교표</option><option value="school.profile.flower" ${item.image?.binding==="school.profile.flower"?"selected":""}>교화</option><option value="school.profile.tree" ${item.image?.binding==="school.profile.tree"?"selected":""}>교목</option></select></label><label>맞춤<select id="frameFit"><option value="cover" ${item.image?.fit!=="contain"?"selected":""}>프레임 채우기</option><option value="contain" ${item.image?.fit==="contain"?"selected":""}>이미지 전체 보기</option></select></label><div class="grid2"><label>확대<input id="frameScale" type="number" min=".2" max="5" step=".05" value="${item.image?.scale||1}"></label><label>X 이동 %<input id="frameOffsetX" type="number" min="-100" max="100" value="${item.image?.offsetX||0}"></label><label>Y 이동 %<input id="frameOffsetY" type="number" min="-100" max="100" value="${item.image?.offsetY||0}"></label><label>밝기 %<input id="frameBrightness" type="number" min="0" max="300" value="${item.image?.brightness??100}"></label><label>대비 %<input id="frameContrast" type="number" min="0" max="300" value="${item.image?.contrast??100}"></label><label>채도 %<input id="frameSaturation" type="number" min="0" max="300" value="${item.image?.saturation??100}"></label><label>좌우 반전<select id="frameFlipX"><option value="false" ${!item.image?.flipX?"selected":""}>아니오</option><option value="true" ${item.image?.flipX?"selected":""}>예</option></select></label><label>상하 반전<select id="frameFlipY"><option value="false" ${!item.image?.flipY?"selected":""}>아니오</option><option value="true" ${item.image?.flipY?"selected":""}>예</option></select></label></div><button id="applyFrameImage" class="action">프레임 이미지 저장</button></div></div>`;design=head+`<div class="inspector-group"><div class="inspector-group-title"><span>프레임 스타일</span></div><label>프레임 형태<select id="graphicFrameType">${FRAME_LIBRARY.map(a=>`<option value="${a.id}" ${a.id===item.frameType?"selected":""}>${a.name}</option>`).join("")}</select></label><label class="vector-color-swatch"><input id="graphicBackground" ${window.ACDLPhotoFrameModel.isSchoolBuilding(item)?"disabled":""} type="color" value="${typeof item.style?.background==='string'&&item.style.background!=='transparent'?item.style.background:'#eef2f7'}"><span>배경 색</span></label><label class="frame-transparent-check"><input id="graphicTransparent" type="checkbox" ${window.ACDLPhotoFrameModel.isSchoolBuilding(item)?'checked disabled':item.style?.background===false||item.style?.background==='transparent'?'checked':''}>배경 없음 · 투명</label><label class="vector-color-swatch"><input id="graphicStroke" type="color" value="${item.style?.stroke||"#ffffff"}"><span>테두리 색</span></label><label>테두리 두께<input id="graphicStrokeWidth" type="number" min="0" max="20" value="${item.style?.strokeWidth??(item.type==="image-frame"&&(item.role==="school-logo"||item.image?.binding==="school.profile.logo"||item.binding==="school.profile.logo")?0:3)}"></label>${softEdgeFields(item.style?.softEdgePt)}${graphicShadowFields(item.style)}<button id="applyGraphicStyle" class="action">프레임 스타일 저장</button></div></div>`;data=head+`<div class="inspector-group"><div class="inspector-group-title"><span>이미지 슬롯</span><small>semantic binding</small></div><div class="binding-path">${item.image?.binding||"고정 이미지 — 사용자 데이터와 연결되지 않음"}</div><div class="hint">디자이너가 데이터 연결과 이미지 교체 권한을 지정하면 사용자 Workspace에서는 허용된 항목만 편집하게 됩니다.</div></div></div>`}
 if(isLine)design=head+`<div class="inspector-group"><div class="inspector-group-title"><span>선 스타일</span></div><label class="vector-color-swatch"><input id="graphicStroke" type="color" value="${item.style?.stroke||"#172033"}"><span>선 색상</span></label><div class="grid2"><label>선 굵기 (mm)<input id="graphicLineWidthMm" type="number" min=".01" max="20" step=".01" value="${item.style?.lineWidthMm??.2}"></label><label>선 종류<select id="graphicDash"><option value="solid" ${!["dashed","dotted"].includes(item.style?.dash)?"selected":""}>실선</option><option value="dashed" ${item.style?.dash==="dashed"?"selected":""}>파선</option><option value="dotted" ${item.style?.dash==="dotted"?"selected":""}>점선</option></select></label></div><button id="applyGraphicStyle" class="action">선 스타일 저장</button></div></div>`;
 const layout=head+`<div class="inspector-group"><div class="inspector-group-title"><span>${isLine?"선 배치":"크기와 위치"}</span></div><div class="grid2"><label>X<input id="elemX" type="number" step=".1" value="${item.x}"></label><label>Y<input id="elemY" type="number" step=".1" value="${item.y}"></label><label>${isLine?"길이 (페이지 폭 %)":"폭"}<input id="elemW" type="number" step="any" value="${item.width}"></label>${isLine?`<input id="elemH" type="hidden" value="${item.height}">`:`<label>높이<input id="elemH" type="number" step="any" value="${item.height}"></label>`}</div><div class="grid2"><label>회전<input id="graphicRotation" type="number" min="-360" max="360" value="${item.rotation||0}"></label> ${item.type==="shape"?"":`<label>투명도<input id="graphicOpacity" type="number" min="0" max="1" step=".05" value="${item.opacity??1}"></label>`}</div><button id="applyGraphicLayout" class="action">배치 정보 저장</button></div></div>`;
 return {content,design,layout,data:data||`<div class="inspector-tab-empty">이 개체는 별도 데이터 연결이 없습니다.</div>`,permission:project.mode==="calendar-workspace"?`<div class="inspector-tab-empty">편집 권한은 템플릿 디자이너가 설정합니다.</div>`:permissionHTML(item)}
};
const v28InspectorTabsHTML=inspectorTabsHTML;
inspectorTabsHTML=function(){return `<div class="inspector-tabs" role="tablist"><button type="button" class="inspector-tab ${inspectorActiveTab==="content"?"active":""}" data-tab="content">콘텐츠</button><button type="button" class="inspector-tab ${inspectorActiveTab==="design"?"active":""}" data-tab="design">스타일</button><button type="button" class="inspector-tab ${inspectorActiveTab==="layout"?"active":""}" data-tab="layout">배치</button><button type="button" class="inspector-tab ${inspectorActiveTab==="data"?"active":""}" data-tab="data">데이터</button><button type="button" class="inspector-tab ${inspectorActiveTab==="permission"?"active":""}" data-tab="permission">권한</button></div>`};
const v28RenderInspector=renderInspector;
renderInspector=function(){v28RenderInspector();const ins=el("inspector"),panels=elementInspectorPanels();if(!sourceElement()||!["shape","vector","image-frame"].includes(sourceElement().type))return;["data","permission"].forEach(tab=>{let panel=ins.querySelector(`[data-panel="${tab}"]`);if(!panel){panel=document.createElement("div");panel.className=`inspector-tab-panel ${inspectorActiveTab===tab?"active":""}`;panel.dataset.panel=tab;ins.appendChild(panel)}panel.innerHTML=panels[tab]||""});ins.querySelectorAll(".inspector-tab").forEach(button=>button.addEventListener("click",()=>{inspectorActiveTab=button.dataset.tab;ins.querySelectorAll(".inspector-tab").forEach(n=>n.classList.toggle("active",n.dataset.tab===inspectorActiveTab));ins.querySelectorAll(".inspector-tab-panel").forEach(n=>n.classList.toggle("active",n.dataset.panel===inspectorActiveTab))}))};
function printImageApprovalMarkup(item){if(project.template?.nativePrintAuthoring?.enabled!==true)return"";const source=item.printSource;if(!source)return `<div class="hint">인쇄 원본 미등록 · 화면 미리보기만 사용됩니다.</div>`;if(!source.eligible)return `<div class="hint">인쇄 사용 불가 · 4채널 CMYK JPEG 원본이 필요합니다.</div>`;const minimum=Number(project.template.nativePrintAuthoring.contract?.minimumImageDpi||300),placement=window.ACDLNativePrintAuthoring.inspectPrintImagePlacement(item,project.productType.pageSize,minimum),size=`${source.width}×${source.height}px`,dpi=`유효 ${placement.effectiveDpi}DPI / 최소 ${minimum}DPI`;if(placement.status!=='passed')return `<div class="hint">CMYK JPEG 기술 검사 통과 · ${size}</div><div class="hint">인쇄 승격 차단 · ${dpi}. 프레임 크기나 확대 배율을 조정하세요.</div>${source.approved&&project.mode!=='calendar-workspace'?`<button id="revokePrintImageApproval" class="action secondary" type="button">인쇄 승인 해제</button>`:''}`;if(source.approved)return `<div class="hint">인쇄 승인됨 · ${size} · ${dpi} · ${source.outputConditionIdentifier}</div>${project.mode==='calendar-workspace'?'':`<button id="revokePrintImageApproval" class="action secondary" type="button">인쇄 승인 해제</button>`}`;if(project.mode==='calendar-workspace')return `<div class="hint">CMYK JPEG 기술 검사 통과 · ${size} · ${dpi} · 관리자 출력조건 승인 대기</div>`;return `<div class="hint">CMYK JPEG 기술 검사 통과 · ${size} · ${dpi}</div><div class="hint">이 원본이 ${source.proposedOutputConditionIdentifier} 기준으로 제작되었음을 확인한 경우에만 승인하세요.</div><button id="approvePrintImageOutputCondition" class="action secondary" type="button">출력조건 확인 및 인쇄 승인</button>`}
let nativePrintReadinessExpanded=false;
const nativePrintReadinessLabels={PRINT_INTENT_MISSING:'인쇄 의미 미지정',RUNTIME_EXPANSION_REQUIRED:'Runtime 기본 개체 확장 필요',OBJECT_TYPE_UNSUPPORTED:'지원하지 않는 개체',PRINT_STRUCTURE_UNSUPPORTED:'인쇄 구조 미지원',PRINT_CMYK_COLOR_UNRESOLVED:'CMYK 색상 미지정',PRINT_FONT_ASSET_MISSING:'인쇄 폰트 누락',PRINT_FONT_PACKAGE_PENDING:'폰트 Package 승격 대기',PRINT_IMAGE_ORIGINAL_MISSING:'인쇄 이미지 원본 없음',PRINT_IMAGE_NOT_CMYK_JPEG:'CMYK JPEG 원본 필요',PRINT_IMAGE_DPI_BELOW_MINIMUM:'이미지 유효 DPI 부족',PRINT_IMAGE_OUTPUT_CONDITION_UNAPPROVED:'이미지 출력조건 승인 필요',PRINT_IMAGE_PACKAGE_PENDING:'이미지 Package 승격 대기',PRINT_IMAGE_ASSET_UNAPPROVED:'이미지 Package 자산 미승인'};
function renderNativePrintReadinessPanel(){const host=el('nativePrintReadinessPanel');if(!host)return;if(project?.template?.nativePrintAuthoring?.enabled!==true){host.className='native-print-readiness hidden';host.innerHTML='';return}const report=window.ACDLNativePrintPackageCompiler.inspectProjectReadiness(project),state=report.status,label=state==='ready'?'인쇄 승격 준비 완료':state==='pending'?'Package 승격 대기':'인쇄 승격 차단',items=report.items.filter(item=>item.status!=='ready');host.className=`native-print-readiness ${state}`;host.innerHTML=`<button id="toggleNativePrintReadiness" type="button" aria-expanded="${nativePrintReadinessExpanded}"><span>${label}</span><span>${nativePrintReadinessExpanded?'접기':'상세'}</span></button><div class="summary"><span>전체 ${report.counts.objects}</span><span>준비 ${report.counts.ready}</span><span>대기 ${report.counts.pending}</span><span>차단 ${report.counts.blocked}</span></div>${nativePrintReadinessExpanded?`<div class="issues">${items.length?items.slice(0,20).map(item=>`<button type="button" class="${item.status}" data-native-print-object="${v21Escape(item.objectId)}" data-native-print-scope="${item.scope}" data-native-print-container="${v21Escape(item.containerId)}"><span>${v21Escape(item.role||item.objectType||item.objectId)}</span><b>${item.status==='pending'?'대기':'차단'}</b><small>${v21Escape(nativePrintReadinessLabels[item.code]||item.code)}${item.effectiveDpi!==undefined?` · ${item.effectiveDpi}DPI`:''}</small></button>`).join(''):`<small>모든 개체가 준비되었습니다.</small>`}${items.length>20?`<small>외 ${items.length-20}개 항목</small>`:''}</div>`:''}`}
const nativePrintImageRenderInspector=renderInspector;
renderInspector=function(){const result=nativePrintImageRenderInspector.apply(this,arguments),item=sourceElement();renderNativePrintReadinessPanel();if(item?.type==='image-frame'){const button=el('replaceFrameImageBtn');button?.insertAdjacentHTML('afterend',printImageApprovalMarkup(item))}return result};
function applyGraphicInspector(action){snapshot();const target=ensureCurrentPageEditTarget(),item=target.item;if(!item){history.pop();return}const values=action==="shape-form"?{shapeType:el("graphicShapeType").value,cornerPercent:el("graphicCornerPercent").value,pageSize:project.productType.pageSize}:action==="style"?{fill:el("graphicFill")?.value,shapeOpacityPercent:el("graphicShapeOpacityPercent")?.value,fillSoftEdgePt:el("graphicFillSoftEdgePt")?.value,stroke:el("graphicStroke")?.value,strokeWidth:el("graphicStrokeWidth")?.value,lineWidthMm:el("graphicLineWidthMm")?.value,dash:el("graphicDash")?.value,background:el("graphicTransparent")?.checked?false:el("graphicBackground")?.value,shadow:el("graphicShadow")?.value,shadowColor:el("graphicShadowColor")?.value,shadowBlur:el("graphicShadowBlur")?.value,shadowX:el("graphicShadowX")?.value,shadowY:el("graphicShadowY")?.value,assetId:el("graphicVectorAsset")?.value,primary:el("graphicPrimary")?.value,vectorColors:[...document.querySelectorAll("[data-graphic-vector-color]")].map(n=>n.value),secondary:el("graphicSecondary")?.value,flipX:el("graphicFlipX")?.value,flipY:el("graphicFlipY")?.value,frameType:el("graphicFrameType")?.value,softEdgePt:el("photoSoftEdgePt")?.value}:action==="layout"?{x:el("elemX").value,y:el("elemY").value,width:el("elemW").value,height:el("elemH").value,rotation:el("graphicRotation").value,opacity:el("graphicOpacity")?.value,pageSize:project.productType?.pageSize}:action==="frame"?{binding:el("frameBinding").value,fit:el("frameFit").value,scale:el("frameScale").value,offsetX:el("frameOffsetX").value,offsetY:el("frameOffsetY").value,flipX:el("frameFlipX")?.value,flipY:el("frameFlipY")?.value,brightness:el("frameBrightness")?.value,contrast:el("frameContrast")?.value,saturation:el("frameSaturation")?.value}:{permissions:Object.fromEntries([...document.querySelectorAll("[data-permission]")].map(n=>[n.dataset.permission,n.checked]))};window.ACDLInspectorGraphic.apply(item,action,values);if(action==="style")window.ACDLMonthlyColorUI?.save(item.style);markDirty();render();showEditorToast(target.created?"현재 페이지의 그래픽 개체만 저장했습니다.":"그래픽 개체 설정을 저장했습니다.")}
document.addEventListener("input",e=>{
 if(e.target.id==="graphicShapeType")el("graphicCornerPercentField").hidden=e.target.value!=="rounded";
});
document.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;if(t.id==="applyGraphicShapeForm")applyGraphicInspector("shape-form");if(t.id==="applyGraphicStyle")applyGraphicInspector("style");if(t.id==="applyGraphicLayout")applyGraphicInspector("layout");if(t.id==="applyFrameImage")applyGraphicInspector("frame");if(t.id==="applyGraphicPermissions")applyGraphicInspector("permission");if(t.id==="replaceFrameImageBtn"){pendingImageElementId=selectedElementId;pendingImageElementScope=selectedElementScope;el("frameImageInput").value="";el("frameImageInput").click()}});
document.addEventListener("click",e=>{const action=e.target.closest('button')?.id;if(!['approvePrintImageOutputCondition','revokePrintImageApproval'].includes(action)||project.mode==='calendar-workspace')return;const item=sourceElement(),source=item?.printSource;if(!source?.eligible)return;const minimum=Number(project.template.nativePrintAuthoring.contract?.minimumImageDpi||300),placement=window.ACDLNativePrintAuthoring.inspectPrintImagePlacement(item,project.productType.pageSize,minimum);if(action==='approvePrintImageOutputCondition'&&placement.status!=='passed'){showEditorToast(`유효 해상도 ${placement.effectiveDpi}DPI로 인쇄 승격할 수 없습니다.`);return}snapshot();if(action==='approvePrintImageOutputCondition'){window.ACDLNativePrintAuthoring.approvePrintImageSource(source,project.template.nativePrintAuthoring.contract.outputIntent,placement);showEditorToast('CMYK 인쇄 원본·출력조건·유효 DPI를 승인했습니다.')}else{window.ACDLNativePrintAuthoring.revokePrintImageSource(source);showEditorToast('인쇄 원본 승인을 해제했습니다.')}markDirty();render()});
document.addEventListener('click',e=>{const toggle=e.target.closest('#toggleNativePrintReadiness');if(toggle){nativePrintReadinessExpanded=!nativePrintReadinessExpanded;renderNativePrintReadinessPanel();return}const target=e.target.closest('[data-native-print-object]');if(!target)return;const scope=target.dataset.nativePrintScope,containerId=target.dataset.nativePrintContainer;if(scope==='page')selectedPageId=containerId;else{const page=project.book.pageInstances.find(item=>item.masterId===containerId);if(page)selectedPageId=page.id}selectedElementId=target.dataset.nativePrintObject;selectedElementScope=scope;render()});
el("frameImageInput").addEventListener("change",async e=>{const file=e.target.files?.[0],targetId=pendingImageElementId||selectedElementId,targetScope=pendingImageElementScope||selectedElementScope;e.target.value="";if(!file||!targetId)return;const arr=targetScope==="master"?masterElements():pageElements(),item=arr.find(x=>x.id===targetId);if(item?.type!=="image-frame"){pendingImageElementId=null;pendingImageElementScope=null;return}try{showEditorToast("이미지를 최적화하고 있습니다…");const stored=await window.ACDLAssetStore.storeImage(file,{previewMax:900,previewQuality:.78}),inspection=project.template?.nativePrintAuthoring?.enabled===true?await window.ACDLNativePrintAuthoring.inspectPrintImageFile(file,project.template.nativePrintAuthoring.contract?.outputIntent):null;snapshot();item.image||={};item.image.assetId=stored.assetId;item.image.src=stored.original;item.image.previewSrc=stored.preview;item.image.originalName=file.name;item.image.originalBytes=file.size;item.image.fit||="cover";item.image.scale||=1;item.image.offsetX??=0;item.image.offsetY??=0;if(inspection)item.printSource={assetId:stored.assetId,...inspection};else delete item.printSource;selectedElementId=item.id;selectedElementScope=targetScope;markDirty();render();showEditorToast(inspection?.eligible?`CMYK JPEG 원본을 분리 저장했습니다. 출력조건 승인이 필요합니다. ${inspection.width}×${inspection.height}px`:`고품질 원본과 화면 미리보기를 보관했습니다. 템플릿을 저장하면 원본도 원격에 저장합니다.`)}catch(err){showEditorToast(err?.message||"이미지를 읽지 못했습니다.")}finally{pendingImageElementId=null;pendingImageElementScope=null;window.__acdlUpdateMemoryMonitor?.()}});
function alignSelected(action){const item=sourceElement();if(!item)return;snapshot();if(action==="align-left")item.x=0;if(action==="align-center")item.x=(100-item.width)/2;if(action==="align-right")item.x=100-item.width;if(action==="align-top")item.y=0;if(action==="align-middle")item.y=(100-item.height)/2;if(action==="align-bottom")item.y=100-item.height;if(action==="front")item.zIndex=maxZ(selectedElementScope)+1;if(action==="back")item.zIndex=0;markDirty();render()}
document.querySelectorAll(".menu-root>button").forEach(b=>b.onclick=e=>{e.stopPropagation();const root=b.parentElement;document.querySelectorAll(".menu-root").forEach(x=>x.classList.toggle("open",x===root&&!root.classList.contains("open")))});document.addEventListener("click",()=>document.querySelectorAll(".menu-root").forEach(x=>x.classList.remove("open")));
document.querySelectorAll("[data-open-library]").forEach(b=>b.onclick=e=>{e.stopPropagation();switchObjectLibrary(b.dataset.openLibrary);document.querySelectorAll(".menu-root").forEach(x=>x.classList.remove("open"))});document.querySelectorAll('[data-menu-action]:not([data-menu-action^="preview-"])').forEach(b=>b.onclick=e=>{const a=b.dataset.menuAction;if(a==="undo")undo();else if(a==="redo")redo();else if(a==="duplicate")duplicateSelected();else if(a==="delete")deleteSelected();else if(a==="toggle-guides"){ensureTemplateResources();project.template.resources.exportSettings.guides=!project.template.resources.exportSettings.guides;render()}else alignSelected(a)});
document.querySelectorAll("[data-library-tab]").forEach(b=>b.onclick=()=>switchObjectLibrary(b.dataset.libraryTab));el("objectLibrarySearch")?.addEventListener("input",()=>{const q=el("objectLibrarySearch").value.trim().toLowerCase();document.querySelectorAll("[data-search]").forEach(n=>n.style.display=!q||n.dataset.search.toLowerCase().includes(q)?"":"none");const active=el("vectorCategoryRow")?.querySelector("button.active")?.dataset.vectorCategory||"all";renderVectorCards(active)});
el("exportVectorManifestBtn")?.addEventListener("click",()=>{const blob=new Blob([JSON.stringify({version:1,categories:VECTOR_CATEGORY_LABELS,assets:VECTOR_LIBRARY},null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="acdl-vector-library.json";a.click();URL.revokeObjectURL(a.href)});
const v28SwitchResourcePage=switchResourcePage;switchResourcePage=function(page){v28SwitchResourcePage(page);if(page==="graphics")ensureGraphicsResources()};
renderGraphicsLibraries();


// v33: task-oriented Calendar Workspace menus, review and preview quality controls
let activeWorkflow='review';
function workflowCompletion(){if(!project)return {done:0,total:5};const school=project.book.school||{},profile=school.profile||{};const checks=[school.name&&school.name!=='학교명 미입력',profile.logo?.image,profile.building?.image,(project.book.events||[]).length>0,project.book.pageInstances?.length>0];return {done:checks.filter(Boolean).length,total:checks.length}}
function updateWorkflowProgress(){const n=el('workflowProgress');if(!n||!project)return;const c=workflowCompletion();n.textContent=`기본 입력 ${c.done}/${c.total} 완료 · 일정 ${(project.book.events||[]).length}건`}
function workflowSchoolHtml(){const s=project.book.school||{};return `<div class="workflow-form"><label>학교명<input id="wfSchoolName" value="${v21Escape(s.name||'')}"></label><label>영문 학교명<input id="wfSchoolEnglish" value="${v21Escape(s.englishName||'')}"></label><label class="full">슬로건<input id="wfSchoolSlogan" value="${v21Escape(s.slogan||'')}"></label><label class="full">주소<input id="wfSchoolAddress" value="${v21Escape(s.address||'')}"></label><label>전화<input id="wfSchoolPhone" value="${v21Escape(s.phone||'')}"></label><label>팩스<input id="wfSchoolFax" value="${v21Escape(s.fax||'')}"></label><label class="full">홈페이지<input id="wfSchoolWebsite" value="${v21Escape(s.website||'')}"></label></div><div class="workflow-card" style="margin-top:12px"><h3>이미지 연결 현황</h3>${[['교표',s.profile?.logo?.image],['학교 전경',s.profile?.building?.image],['교화',s.profile?.flower?.image],['교목',s.profile?.tree?.image]].map(([k,v])=>`<div class="workflow-stat"><span>${k}</span><b class="workflow-status ${v?'ok':'warn'}">${v?'연결됨':'미입력'}</b></div>`).join('')}</div>`}
function workflowScheduleHtml(){const events=project.book.events||[];return `<div class="workflow-grid"><div class="workflow-card"><h3>학사일정 현황</h3><div class="workflow-stat"><span>전체 일정</span><b>${events.length}건</b></div><div class="workflow-stat"><span>기간 일정</span><b>${events.filter(e=>e.endDate&&e.endDate!==e.startDate).length}건</b></div><div class="workflow-stat"><span>날짜 오류</span><b class="workflow-status ${events.some(e=>e.endDate<e.startDate)?'error':'ok'}">${events.filter(e=>e.endDate<e.startDate).length}건</b></div></div><div class="workflow-card"><h3>최근 일정</h3>${events.slice().sort((a,b)=>(a.startDate||'').localeCompare(b.startDate||'')).slice(0,8).map(e=>`<div class="workflow-stat"><span>${e.startDate}${e.endDate&&e.endDate!==e.startDate?' ~ '+e.endDate:''}</span><b>${v21Escape(e.title||'')}</b></div>`).join('')||'<p>등록된 일정이 없습니다.</p>'}</div></div><p style="font-size:10px;color:var(--muted);margin-top:14px">일정의 직접 추가·수정은 월력 날짜를 선택한 뒤 Inspector에서 진행할 수 있습니다.</p>`}
function workflowMonthlyHtml(){const pages=(project.book.pageInstances||[]).filter(p=>p.role==='monthly-front');return `<div class="monthly-content-grid">${pages.map(p=>{const prefix=`${p.calendarYear}-${String(p.calendarMonth).padStart(2,'0')}`,count=(project.book.events||[]).filter(e=>(e.startDate||'').startsWith(prefix)||(e.endDate||'').startsWith(prefix)).length;return `<div class="monthly-content-row"><b>${p.calendarMonth}월</b><span>일정 ${count}건</span><span>${(project.book.elementsByPage?.[p.id]||[]).filter(i=>i.type==='image'||i.type==='image-frame').length}개 이미지 영역</span><button data-jump-page="${p.id}">페이지 열기</button></div>`}).join('')}</div>`}
function workflowReviewHtml(){const rows=(project.book.pageInstances||[]).map(p=>({p,issues:pageQualityIssues(p)}));const errors=rows.filter(r=>r.issues.length);return `<div class="workflow-grid"><div class="workflow-card"><h3>제작 상태</h3><div class="workflow-stat"><span>전체 페이지</span><b>${rows.length}</b></div><div class="workflow-stat"><span>확인 필요 페이지</span><b class="workflow-status ${errors.length?'warn':'ok'}">${errors.length}</b></div><div class="workflow-stat"><span>학사일정</span><b>${(project.book.events||[]).length}건</b></div></div><div class="workflow-card"><h3>출력 전 기본 점검</h3><div class="workflow-stat"><span>학교명</span><b class="workflow-status ${project.book.school?.name?'ok':'error'}">${project.book.school?.name?'완료':'미입력'}</b></div><div class="workflow-stat"><span>교표</span><b class="workflow-status ${project.book.school?.profile?.logo?.image?'ok':'warn'}">${project.book.school?.profile?.logo?.image?'완료':'확인 필요'}</b></div><div class="workflow-stat"><span>학교 전경</span><b class="workflow-status ${project.book.school?.profile?.building?.image?'ok':'warn'}">${project.book.school?.profile?.building?.image?'완료':'확인 필요'}</b></div></div><div class="workflow-card full"><h3>페이지별 확인 항목</h3><div class="workflow-page-list">${rows.map(({p,issues})=>`<div class="workflow-page-row"><span>${roleLabel(p)}</span><b class="workflow-status ${issues.length?'warn':'ok'}">${issues.length?issues.join(' · '):'정상'}</b><button data-jump-page="${p.id}">이동</button></div>`).join('')}</div></div></div>`}
function openWorkflow(kind){if(!project)return;activeWorkflow=kind;const map={school:['학교 정보','학교 기본 정보와 연결 상태를 확인하고 수정합니다.'],schedule:['학사일정','등록된 일정과 기간 일정을 검토합니다.'],monthly:['월별 콘텐츠','월별 일정과 콘텐츠 영역을 빠르게 탐색합니다.'],review:['최종 검토','페이지별 누락 데이터와 혼잡 가능성을 확인합니다.']};const [t,d]=map[kind]||map.review;el('workflowTitle').textContent=t;el('workflowDesc').textContent=d;el('workflowBody').innerHTML=kind==='school'?workflowSchoolHtml():kind==='schedule'?workflowScheduleHtml():kind==='monthly'?workflowMonthlyHtml():workflowReviewHtml();el('workflowSaveBtn').style.display=kind==='school'?'':'none';el('workflowModal').classList.remove('hidden');el('workflowBody').querySelectorAll('[data-jump-page]').forEach(b=>b.onclick=()=>{selectedPageId=b.dataset.jumpPage;selectedElementId=null;selectedElementScope=null;el('workflowModal').classList.add('hidden');render()})}
function saveWorkflow(){if(activeWorkflow==='school'){snapshot();ensureSchoolProfile();const s=project.book.school;s.name=el('wfSchoolName').value.trim()||'학교명 미입력';s.englishName=el('wfSchoolEnglish').value.trim();s.slogan=el('wfSchoolSlogan').value.trim();s.address=el('wfSchoolAddress').value.trim();s.phone=el('wfSchoolPhone').value.trim();s.fax=el('wfSchoolFax').value.trim();s.website=el('wfSchoolWebsite').value.trim();recalculateBoundAutoSizes?.();markDirty();render();updateWorkflowProgress();showEditorToast('학교 정보를 저장하고 연결 개체에 적용했습니다.')}el('workflowModal').classList.add('hidden')}
document.querySelectorAll('[data-workflow]').forEach(b=>b.onclick=()=>{const k=b.dataset.workflow;if(k==='preview')openFullPreview();else openWorkflow(k)});el('closeWorkflowBtn').onclick=el('workflowCancelBtn').onclick=()=>el('workflowModal').classList.add('hidden');el('workflowSaveBtn').onclick=saveWorkflow;el('closePreviewFocusBtn').onclick=()=>el('previewFocusModal').classList.add('hidden');
el('previewCardSize').onchange=()=>{el('fullPreviewGrid').style.setProperty('--preview-card-min',el('previewCardSize').value+'px');requestAnimationFrame(()=>document.querySelectorAll('.full-preview-card').forEach(c=>fitFullPreviewPage(c.querySelector('.preview-only-page'),c.querySelector('.full-preview-stage'),Number(el('previewZoom').value))))};el('previewZoom').onchange=()=>document.querySelectorAll('.full-preview-card').forEach(c=>fitFullPreviewPage(c.querySelector('.preview-only-page'),c.querySelector('.full-preview-stage'),Number(el('previewZoom').value)));
const v33OldRender=typeof window.render==='function'?window.render:render; if(typeof v33OldRender==='function')render=function(){v33OldRender();if(project?.mode==='calendar-workspace'){document.querySelector('#editorMenubar .menu-root:nth-child(2)')?.classList.add('hidden');const align=document.querySelector('#editorMenubar .menu-root:nth-child(3)>button');if(align)align.textContent='배치'}};


// v33.2: resilient full preview and recovery after preview/render errors.
(function(){
  function hardResetPreviewState(){
    preview=false;previewType=null;
    document.body.classList.remove('preview-only');
    el('fullPreviewOverlay')?.classList.add('hidden');
    el('previewFocusModal')?.classList.add('hidden');
    const btn=el('previewBtn');if(btn){btn.textContent='현재 페이지 미리보기';btn.classList.remove('active')}
  }
  function previewErrorCard(pageInfo,err){
    const card=document.createElement('section');card.className='full-preview-card preview-error-card';
    card.innerHTML=`<div class="full-preview-card-title"><span>${roleLabel(pageInfo)}</span><small>이 페이지 미리보기 오류</small></div><div class="full-preview-error"><b>페이지를 표시하지 못했습니다.</b><span>${v21Escape(err?.message||String(err)||'알 수 없는 오류')}</span></div>`;
    return card;
  }
  window.openFullPreview=openFullPreview=function(){
    if(!project?.book?.pageInstances?.length){showEditorToast('미리보기할 페이지가 없습니다.');return}
    hardResetPreviewState();
    const state={pageId:selectedPageId,elementId:selectedElementId,scope:selectedElementScope,calendarEditing};
    const grid=el('fullPreviewGrid');
    grid.innerHTML='';
    grid.style.setProperty('--preview-card-min',(el('previewCardSize')?.value||410)+'px');
    selectedElementId=null;selectedElementScope=null;calendarEditing=false;
    let failed=0;
    try{
      for(const pageInfo of project.book.pageInstances){
        try{
          selectedPageId=pageInfo.id;
          if(!selectedPage())throw new Error('페이지 데이터를 찾을 수 없습니다.');
          renderPage();applyThemeTokens();
          const live=el('page');if(!live)throw new Error('페이지 렌더러가 결과를 만들지 못했습니다.');
          const computed=getComputedStyle(live),rect=live.getBoundingClientRect();
          const naturalWidth=Math.max(1,live.offsetWidth,parseFloat(computed.width)||0,Math.round(rect.width)||0);
          const naturalHeight=Math.max(1,live.offsetHeight,parseFloat(computed.height)||0,Math.round(rect.height)||0);
          if(naturalWidth<=1||naturalHeight<=1)throw new Error('페이지 크기를 계산할 수 없습니다.');
          const source=live.cloneNode(true);source.removeAttribute('id');source.classList.add('preview-only-page');
          source.dataset.previewWidth=String(naturalWidth);source.dataset.previewHeight=String(naturalHeight);
          source.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
          source.querySelectorAll('.editor-only,.non-output,.resize-handle,.elem-handle,.elem-label,.semantic-role-badge,.binding-status-badge,.workspace-binding-badge').forEach(n=>n.remove());
          source.querySelectorAll('.selected,.element-selected,.workspace-locked,.binding-missing').forEach(n=>n.classList.remove('selected','element-selected','workspace-locked','binding-missing'));
          let issues=[];try{issues=pageQualityIssues(pageInfo)}catch(_){issues=[]}
          const card=document.createElement('section');card.className='full-preview-card';
          const title=document.createElement('div');title.className='full-preview-card-title';
          title.innerHTML=`<span>${roleLabel(pageInfo)}</span><small>${issues.length?`⚠ ${issues.join(' · ')}`:(pageInfo.calendarYear&&pageInfo.calendarMonth?`${pageInfo.calendarYear}.${String(pageInfo.calendarMonth).padStart(2,'0')}`:pageInfo.id)}</small><button type="button">원본 보기</button>`;
          const stage=document.createElement('div');stage.className='full-preview-stage';stage.appendChild(source);card.append(title,stage);grid.appendChild(card);
          title.querySelector('button').onclick=()=>openPreviewFocus(card);stage.ondblclick=()=>openPreviewFocus(card);
        }catch(pageErr){failed++;console.error('Full preview page failed',pageInfo?.id,pageErr);grid.appendChild(previewErrorCard(pageInfo,pageErr))}
      }
    }finally{
      selectedPageId=project.book.pageInstances.some(p=>p.id===state.pageId)?state.pageId:project.book.pageInstances[0]?.id||null;
      selectedElementId=state.elementId;selectedElementScope=state.scope;calendarEditing=state.calendarEditing;
      hardResetPreviewState();
      try{render()}catch(renderErr){console.error('Editor recovery render failed',renderErr);selectedElementId=null;selectedElementScope=null;selectedPageId=project.book.pageInstances[0]?.id||null;try{render()}catch(_){}}
    }
    preview=true;previewType='template';
    el('fullPreviewSummary').textContent=`${project.book.pageInstances.length}개 페이지 · ${failed?failed+'개 페이지 오류 · ':''}실제 페이지 렌더링 미리보기 · ${project.template?.metadata?.name||project.book.id}`;
    el('fullPreviewOverlay').classList.remove('hidden');
    requestAnimationFrame(()=>requestAnimationFrame(()=>grid.querySelectorAll('.full-preview-card:not(.preview-error-card)').forEach(card=>fitFullPreviewPage(card.querySelector('.preview-only-page'),card.querySelector('.full-preview-stage'),Number(el('previewZoom')?.value||100)))));
  };
  const originalOpenDesignerProjectFromRecord=openDesignerProjectFromRecord;
  openDesignerProjectFromRecord=async function(t){
    hardResetPreviewState();
    el('fullPreviewGrid')&&(el('fullPreviewGrid').innerHTML='');
    try{return await originalOpenDesignerProjectFromRecord(t)}catch(err){
      console.error('Template switch failed',err);hardResetPreviewState();
      selectedElementId=null;selectedElementScope=null;
      if(project?.book?.pageInstances?.length){selectedPageId=project.book.pageInstances[0].id;try{render()}catch(_){}}
      alert(`템플릿을 열지 못했습니다: ${err?.message||err}`);
    }
  };
  window.el=el;
  window.SIZE_PRESETS=SIZE_PRESETS;
  window.makeProject=makeProject;
  window.render=render;
  window.renderPage=renderPage;
  window.renderFreeElements=renderFreeElements;
  window.renderNavigator=renderNavigator;
  window.renderSizeOptions=renderSizeOptions;
  window.graphicMarkup=graphicMarkup;
  window.resolveTextContent=resolveTextContent;
  window.setUserWizardStep=setUserWizardStep;
  Object.defineProperty(window,'project',{get:()=>project,set:value=>{project=value},configurable:true});
  Object.defineProperty(window,'selectedCalendarType',{get:()=>selectedCalendarType,set:value=>{selectedCalendarType=value},configurable:true});
  Object.defineProperty(window,'selectedUserTemplate',{get:()=>selectedUserTemplate,set:value=>{selectedUserTemplate=value},configurable:true});
  Object.defineProperty(window,'userWizardStep',{get:()=>userWizardStep,set:value=>{userWizardStep=value},configurable:true});
  window.addEventListener('error',()=>{if(previewType==='template')hardResetPreviewState()});
  window.addEventListener('unhandledrejection',()=>{if(previewType==='template')hardResetPreviewState()});
})();


