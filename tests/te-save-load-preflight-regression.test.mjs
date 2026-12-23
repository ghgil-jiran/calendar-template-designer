import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const library=read('apps/designer-studio/template-library-runtime.js');
const settings=read('apps/designer-studio/features/template-settings-library.js');
const core=read('apps/designer-studio/features/studio-runtime-core.js');
const section=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)+start.length));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
test('editor becomes interactive only after baseline and overlay finish together',()=>{
 const open=section(settings,'async function openDesignerProjectFromRecord','function closeTemplateLibrary');
 assert.ok(open.indexOf('await rememberRemoteSaveBaseline')<open.indexOf('el("templateLibraryModal").classList.add("hidden")'));
 assert.match(library,/const complete=\(\)=>\{clearTimeout\(timer\);update\(\{phase:'complete',completed:1,total:1\}\);overlay.classList.add\('hidden'\)\}/);
});
test('a slow old signature cannot replace the new project save baseline',async()=>{
 const work=deferred(),old={template:{remoteId:'old',remoteVersionNumber:1}},current={template:{remoteId:'new',remoteVersionNumber:2}};
 const ctx={project:old,projectTransitionId:1,isCurrentProjectTransition:n=>ctx.projectTransitionId===n,remoteSaveBaseline:{id:'new'},window:{ACDLTemplateSavePerformance:{signature:()=>work.promise}}};
 vm.createContext(ctx);vm.runInContext(section(core,'async function rememberRemoteSaveBaseline','async function unchangedRemoteSave')+';globalThis.remember=rememberRemoteSaveBaseline',ctx);
 const operation=ctx.remember(old);ctx.project=current;ctx.projectTransitionId=2;work.resolve('old-signature');await operation;assert.equal(ctx.remoteSaveBaseline.id,'new');
});
test('version history rereads after the card changes and does not restore older cached rows',async()=>{
 let revision=3,requests=0;const shown=new Set(['hidden']);const panel={isConnected:true,innerHTML:'',classList:{contains:x=>shown.has(x),toggle:(x,on)=>on?shown.add(x):shown.delete(x)},querySelectorAll:()=>[]};
 const button={dataset:{libraryHistory:'qa'},setAttribute(){}};
 const ctx={document:{querySelector:()=>panel},CSS:{escape:s=>s},records:()=>[{id:'qa',version:revision}],window:{ACDLTemplateRemotePersistence:{versions:async()=>{requests++;return {versions:[{id:'v'+revision,versionNumber:revision}]}}}},versionHistoryCache:new Map(),historyMarkup:(id,versions,current)=>JSON.stringify({versions,current}),escape:String};
 vm.createContext(ctx);vm.runInContext(section(library,' async function toggleVersionHistory',' function releaseThumbnailObjectUrls')+';globalThis.toggle=toggleVersionHistory',ctx);
 await ctx.toggle(button);assert.equal(JSON.parse(panel.innerHTML).current,3);await ctx.toggle(button);revision=4;await ctx.toggle(button);assert.equal(JSON.parse(panel.innerHTML).current,4);assert.equal(requests,2);
});
test('hidden/replaced history panel ignores late results',async()=>{
 const work=deferred();let hidden=true;const panel={isConnected:true,innerHTML:'',classList:{contains:()=>hidden,toggle:(x,on)=>{hidden=on}},querySelectorAll:()=>[]};
 const button={dataset:{libraryHistory:'qa'},setAttribute(){}};
 const ctx={document:{querySelector:()=>panel},CSS:{escape:s=>s},records:()=>[{id:'qa',version:3}],window:{ACDLTemplateRemotePersistence:{versions:()=>work.promise}},versionHistoryCache:new Map(),historyMarkup:()=> 'stale',escape:String};
 vm.createContext(ctx);vm.runInContext(section(library,' async function toggleVersionHistory',' function releaseThumbnailObjectUrls')+';globalThis.toggle=toggleVersionHistory',ctx);
 const op=ctx.toggle(button);panel.isConnected=false;work.resolve({versions:[{versionNumber:3}]});await op;assert.notEqual(panel.innerHTML,'stale');assert.equal(ctx.versionHistoryCache.size,0);
});
function quickContext({candidate,loadError,history}={}){
 const nodes=new Map();const el=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',classList:{contains:()=>false,add(){},remove(){}}});return nodes.get(id)};
 const record={name:'qa',version:5,remoteId:'qa'},renders=[],modes=[];
 const ctx={el,performance,console,preflightRecord:record,preflightProject:null,preflightRuntimeDocument:null,preflightReport:null,preflightActiveGate:null,preflightIdentity:null,preflightHistory:[],preflightArtifact:null,project:null,window:{ACDLRuntimeBridge:{resolve:()=>({pages:[]})}},projectForRecord:async(r,options)=>{modes.push(options);if(loadError)throw loadError;return candidate||{template:{remoteVersionNumber:5},book:{pageInstances:[{}]}}},printInspectionPackage:()=>null,loadPreflightHistory:()=>history||Promise.resolve(),renderPreflightHistory(){},renderCurrentPreflight:m=>renders.push(m),setPreflightBusy(){},setPreflightButtonLabel(){},escape:String};
 vm.createContext(ctx);vm.runInContext(section(library,'let quickPreflightPending=null','async function runRenderPreflight')+';globalThis.quick=runQuickPreflight',ctx);
 return {ctx,renders,modes,el};
}
test('print readiness does not wait for PDF history or download original binaries',async()=>{
 const history=deferred(),q=quickContext({history:history.promise});
 assert.equal(await q.ctx.quick(),true);assert.equal(q.modes[0].assetMode,'editor');assert.equal(q.modes[0].strictRemote,true);assert.match(q.renders[0],/완료/);history.resolve();
});
test('failed or stale print preparation cannot be rendered as a completed stage',async()=>{
 for(const options of [{loadError:new Error('asset unavailable')},{candidate:{template:{remoteVersionNumber:4}}},{candidate:{template:{remoteVersionNumber:5,assetRecovery:{status:'pending'}}}}]){
  const q=quickContext(options);assert.equal(await q.ctx.quick(),false);assert.equal(q.renders.length,0);assert.match(q.el('templatePreflightStatus').innerHTML,/검사 중단/);assert.equal(q.ctx.preflightProject,null);
 }
 assert.match(library,/if\(!\(await runQuickPreflight\(\)\)\|\|preflightRecord!==record\)return/);
 assert.match(library,/projectForRecord\(record,\{assetMode:'full',strictRemote:true,reuseProject:preflightProject\}\)/);
});
