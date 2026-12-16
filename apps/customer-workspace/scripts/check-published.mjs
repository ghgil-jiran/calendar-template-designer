import {createPublishedReader} from '../src/server/published-reader.ts';
import {prepareSnapshot,backupFile,restoreBackup,hydrateSnapshot} from '../src/lib/projects/store.ts';
// Run inside the deployment: credentials stay in server environment, never in logs/artifacts.
const mode=process.env.CUSTOMER_CATALOG_MODE?.trim();
if(mode&&!['review','published'].includes(mode)){console.error('[published-check] invalid catalog mode');process.exit(1);}
if(mode!=='published'){console.log('[published-check] skipped: review mode');process.exit(0);}
try{
 const reader=createPublishedReader({url:process.env.SUPABASE_URL||'',key:process.env.SUPABASE_SERVICE_ROLE_KEY||''});
 const diagnosticUrl=new URL((process.env.SUPABASE_URL||'').trim().replace(/\/$/,'')+'/rest/v1/template_projects');diagnosticUrl.search=new URLSearchParams({select:'id,name,state,latest_version_number',name:'ilike.*샘플*A*',limit:'10'}).toString();
 const diagnostic=await fetch(diagnosticUrl,{headers:{apikey:(process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim(),Authorization:'Bearer '+(process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim()},signal:AbortSignal.timeout(15000)});if(diagnostic.ok)console.log('[published-check] sample-a-status '+JSON.stringify(await diagnostic.json()));
 const catalog=await reader.publishedCatalog();
 console.log('[published-check] '+JSON.stringify({stage:'catalog',mode:catalog.mode,publishedCount:catalog.templates.length}));
 if(!catalog.templates.length){console.log('[published-check] connected; no published templates available');process.exit(0);}
 console.log('[published-check] stored-previews '+JSON.stringify(catalog.templates.map(t=>({templateId:t.id,version:t.version,cover:Boolean(t.coverUrl),representativeImages:t.representativePages.filter(n=>t.pages[n-1]?.imageUrl).length}))));
 const template=catalog.templates[0],source=(await reader.publishedSource(template.id,template.version)).project,before=JSON.stringify(source);
 // Personal/enterprise templates may have no school-name binding (or no text fields at all).
 // Verify a field the published template actually exposes, plus event and backup integrity.
 const field=template.fields.find(f=>f.key==='name')||template.fields.find(f=>f.key==='slogan')||template.fields[0];
 const binding=field?(field.binding||`school.${field.key}`):'school.name';
 const readBinding=project=>binding.split('.').reduce((value,key)=>value?.[key],project.book);
 const testValue=field?(field.key==='name'?'연결 검사 학교':'연결 검사'):readBinding(source);
 const values=Object.fromEntries(template.fields.map(f=>[f.key,f.key===field?.key?testValue:'']));
 const snapshot=await prepareSnapshot({name:'서버 연결 검사',template,source,school:{values,hidden:[]},events:[{id:'connection-check',title:'연결 검사 일정',startDate:`${source.settings.year}-03-02`,endDate:`${source.settings.year}-03-02`}],photos:[],assignments:{},step:'school'});
 if(JSON.stringify(source)!==before)throw Error('원본 변경 감지');
 const restored=hydrateSnapshot(await restoreBackup(new File([await backupFile(snapshot)],'connection.calendar-backup')));
 try{if(readBinding(restored.appliedProject)!==testValue)throw Error('연결 필드 반영본 복원 실패: '+binding);if(!restored.appliedProject.book.events.some(e=>e.id==='connection-check'))throw Error('일정 반영본 복원 실패');}
 finally{restored.urls.forEach(URL.revokeObjectURL)}
 console.log('[published-check] '+JSON.stringify({stage:'source-assets-materials-backup',status:'passed',templateId:template.id,version:template.version,pageCount:template.pageCount,imageCount:snapshot.files.length,imageBytes:snapshot.record.byteSize}));
}catch(error){console.error('[published-check] connection verification failed: '+(error instanceof Error?error.message:'unknown'));process.exit(1);}
