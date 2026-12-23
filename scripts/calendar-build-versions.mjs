import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { release as print } from '../server/print-preview-release.js';

const studio = 'apps/designer-studio/';
const theme = [
  studio+'template-designer/', studio+'template-designer.html',
  studio+'theme-import-preview.js'
];
const shared = [
  'shared-', 'calendar-', 'runtime-', 'page-composition-', 'project-',
  'persistence-', 'editor-session.js', 'graphic-', 'desk-academic-', 'photo-frame-', 'dataset-',
  'wall-calendar-', 'template-year-', 'image-quality-', 'native-print-',
  'monthly-front-', 'ai-design/divider-composition-runtime.js',
  'features/calendar-rendering.js', 'features/object-editing.js',
  'features/template-settings-library.js', 'features/ai-design-runtime.js',
  'features/preview-pdf.js', 'features/studio-runtime-core.js',
  'features/template-settings-workspace-runtime.js', 'designer-studio-',
  'assets/fonts/', 'assets/sample-school/'
].map(path=>studio+path);
const scopes = {
  TE: path=>(path.startsWith(studio) && !theme.some(prefix=>path.startsWith(prefix))) ||
    /^(api\/|server\/|templates\/|design-system\/)/.test(path) && path!=='server/print-preview-release.js',
  RT: path=>shared.some(prefix=>path.startsWith(prefix)) ||
    path.startsWith('design-system/') || path==='apps/customer-workspace/scripts/build-shared-runtime.mjs',
  UE: path=>path.startsWith('apps/customer-workspace/'),
  TC: path=>theme.some(prefix=>path.startsWith(prefix)),
};
const order = ['TE','W','RT','UE','TC'];
const sha = /^[a-f0-9]{40}$/;
const version = /^\d+\.\d+(?:\.\d+)?$/;

function git(root,args) {
  return execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']}).trimEnd();
}

function sourceEntries(root,commit) {
  return git(root,['ls-tree','-r','-z',commit]).split('\0').filter(Boolean);
}

function fingerprintFor(entries,include) {
  const sources=entries.filter(entry=>include(entry.slice(entry.indexOf('\t')+1)));
  return sources.length ? createHash('sha256').update(sources.join('\0')).digest('hex') : null;
}

export async function calendarBuildVersions(root,env=process.env) {
  const production=env.VERCEL_ENV==='production';
  const commit=git(root,['rev-parse','HEAD']);
  if(env.VERCEL_GIT_COMMIT_SHA && env.VERCEL_GIT_COMMIT_SHA!==commit)
    throw new Error('Vercel 배포 커밋과 체크아웃 커밋이 다릅니다.');
  const manifest=JSON.parse(git(root,['show',commit+':calendar-release.json']));
  const changed=new Set(git(root,['diff','--name-only','--no-renames','-z',commit]).split('\0').filter(Boolean));
  const entries=(await Promise.all(sourceEntries(root,commit).map(async entry=>{
    const path=entry.slice(entry.indexOf('\t')+1);
    if(!changed.has(path)||!Object.values(scopes).some(include=>include(path)))return entry;
    try{
      const bytes=await readFile(resolve(root,path));
      const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
      return entry.replace(/^(\d+ blob )\w+/, (_,prefix)=>prefix+blob);
    }catch(error){
      if(error.code==='ENOENT')return null;
      throw error;
    }
  }))).filter(Boolean);
  const components={};
  for(const [key,include] of Object.entries(scopes)){
    const fingerprint=fingerprintFor(entries,include);
    if(!fingerprint)throw new Error(key+' 구성요소의 소스가 없습니다.');
    const pin=manifest.components?.[key];
    const matched=pin?.fingerprint===fingerprint && version.test(pin.version||'') && sha.test(pin.commit||'');
    components[key]={fingerprint,version:matched?pin.version:null,commit:matched?pin.commit:null};
  }
  if(!Number.isSafeInteger(print.worker)||print.worker<1||!sha.test(print.workerCommit))
    throw new Error('인쇄 Worker 버전 또는 커밋이 올바르지 않습니다.');
  components.W={version:String(print.worker),commit:print.workerCommit,pipelineVersion:print.pipelineVersion};
  const target=manifest.integration;
  if(production || target){
    if(!target || !/^\d+\.\d+\.\d+$/.test(target.version||'') ||
      !Array.isArray(target.requiredCommits) || !target.requiredCommits.length)
      throw new Error('운영 릴리스 R 버전과 필수 통합 커밋을 지정하세요.');
    if(!production && (!Number.isInteger(target.candidate)||target.candidate<1))
      throw new Error('통합 Preview의 후보 번호를 지정하세요.');
    for(const key of order){
      const expected=target.components?.[key],actual=components[key];
      if(!expected || !sha.test(expected.commit||'') || actual.version!==String(expected.version) ||
        actual.commit!==expected.commit || (key!=='W' && actual.fingerprint!==expected.fingerprint))
        throw new Error(key+' 버전·커밋·소스 지문이 통합 대상과 다릅니다.');
    }
    const required=[...new Set([...target.requiredCommits,...order.filter(key=>key!=='W').map(key=>components[key].commit)])];
    if(required.some(value=>!sha.test(value||'')))throw new Error('필수 커밋은 전체 SHA여야 합니다.');
    if(git(root,['rev-parse','--is-shallow-repository'])==='true'){
      const remotes=git(root,['remote']).split('\n');
      const remote=remotes.includes('origin') ? 'origin' : 'https://github.com/ghgil-jiran/calendar-template-designer.git';
      git(root,['fetch','--unshallow','--no-tags',remote,commit]);
    }
    for(const requiredCommit of required){
      try{git(root,['merge-base','--is-ancestor',requiredCommit,commit]);}
      catch{throw new Error('통합 빌드 이력에 필수 커밋이 없습니다: '+requiredCommit);}
    }
    for(const [key,include] of Object.entries(scopes)){
      const component=components[key];
      if(fingerprintFor(sourceEntries(root,component.commit),include)!==component.fingerprint)
        throw new Error(key+' 소스가 기록된 구성요소 커밋과 일치하지 않습니다.');
    }
  }
  const labels=order.map(key=>components[key].version?key+components[key].version:key+'@'+components[key].fingerprint.slice(0,8));
  const integration=target?'R'+target.version+(production?'':'-rc.'+target.candidate):null;
  const label=(integration?integration+' | ':'')+labels.join(' · ');
  return {label,integration,commit,components};
}
