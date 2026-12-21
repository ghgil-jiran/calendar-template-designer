// TE is only a transport for the canonical UE schedule-analysis API.
const PRODUCTION_ORIGIN='https://calendar-customer-workspace.vercel.app';
const PREVIEW_HOST=/^calendar-customer-workspace-[a-z0-9-]+-gil-gighyun-s-projects\.vercel\.app$/;
// Maintain compatibility with independently released 0.1.x engine patches.
const supportedEngine=version=>typeof version==='string'&&/^0\.1\.\d+$/.test(version)&&Number(version.split('.')[2])>=8;
const MAX_MULTIPART=3*1024*1024+65536;
function fail(status,message){return {status,payload:{error:message+' 기존 일정은 유지됩니다.'}};}
export function scheduleTarget(env=process.env){
 if(env.VERCEL_ENV==='production')return PRODUCTION_ORIGIN+'/api/workspace/schedule';
 const configured=env.WORKSPACE_SCHEDULE_PREVIEW_ORIGIN;
 if(!configured)throw Error('UE Preview의 일정 분석 서버 연결 정보가 없습니다.');
 const url=new URL(configured);
 if(url.protocol!=='https:'||!PREVIEW_HOST.test(url.hostname)||url.port||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('UE Preview의 일정 분석 서버 주소를 확인해 주세요.');
 return url.origin+'/api/workspace/schedule';
}
export async function forwardWorkspaceSchedule({body,contentType,oidcToken},env=process.env,fetcher=fetch){
 if(body.byteLength>MAX_MULTIPART)return fail(413,'일정 파일은 3MB 이하로 선택해 주세요.');
 let target;
 try{target=scheduleTarget(env);}catch(error){return fail(503,error.message);}
 const headers={'content-type':contentType};
 if(env.VERCEL_ENV!=='production'){
  if(typeof oidcToken!=='string'||!oidcToken)return fail(503,'UE Preview 서버 인증을 확인해 주세요.');
  headers['x-vercel-trusted-oidc-idp-token']=oidcToken;
 }
 try{
  const upstream=await fetcher(target,{method:'POST',headers,body,redirect:'manual',signal:AbortSignal.timeout(145000)});
  if(upstream.status===401||upstream.status===403||upstream.status>=300&&upstream.status<400)return fail(502,'UE 일정 분석 서버 접근 권한을 확인해 주세요.');
  if(!upstream.headers.get('content-type')?.includes('application/json'))return fail(502,'UE 일정 분석 서버 응답을 확인하지 못했습니다.');
  const payload=await upstream.json();
  if(!upstream.ok)return typeof payload?.error==='string'?{status:upstream.status,payload}:fail(502,'UE 일정 분석에 실패했습니다.');
  if(!supportedEngine(payload?.engineVersion)||!Array.isArray(payload.events)||!Array.isArray(payload.warnings))return fail(502,'UE 일정 분석 모듈 버전 또는 결과 형식이 일치하지 않습니다.');
  return {status:200,payload};
 }catch(error){
  return fail(error?.name==='TimeoutError'?504:502,error?.name==='TimeoutError'?'공통 일정 분석 시간이 초과됐습니다.':'UE 일정 분석 서버에 연결하지 못했습니다.');
 }
}
