import {isPrintReleasePreview,release} from './print-preview-release.js';

const PRODUCTION_REVIEW_ENDPOINT='https://school-calendar-editor-service.vercel.app/api/template-packages/review';
const PRINT_PREFLIGHT_MODES=['print-preflight-version','ensure-print-output-variant','ensure-print-preflight','print-preflight-status','print-preflight-download','print-preflight-history','record-trim-content-parity-review','record-template-image-review','record-ai-image-print-quality-review','record-template-image-print-quality-review'];
const ALLOWED_MODES=new Set(['next-version','asset-chunk','chunk','finalize','activate-review','withdraw','retire-packages','inspect-review-catalog','sync-review-catalog',...PRINT_PREFLIGHT_MODES]);

function endpoint(mode){
  const configured=process.env.USER_SERVICE_REVIEW_API_URL?.trim();
  const previewReview=release.printApi.replace('/api/template-print-preflight','/api/template-packages/review');
  const review=configured||(isPrintReleasePreview()?previewReview:PRODUCTION_REVIEW_ENDPOINT);
  if(PRINT_PREFLIGHT_MODES.includes(mode))return process.env.USER_SERVICE_PRINT_PREFLIGHT_API_URL?.trim()||review.replace('/api/template-packages/review','/api/template-print-preflight');
  return review;
}

export async function forwardReviewPackage({authorization,body,fetcher=fetch}){
  if(!authorization?.match(/^Bearer\s+\S+/i))throw Object.assign(new Error('AUTH_REQUIRED'),{statusCode:401,code:'AUTH_REQUIRED'});
  if(!body||!ALLOWED_MODES.has(body.mode))throw Object.assign(new Error('INVALID_REVIEW_MODE'),{statusCode:400,code:'INVALID_REVIEW_MODE'});
  const url=endpoint(body.mode);
  const verifyRelease=isPrintReleasePreview()&&['print-preflight-version','ensure-print-preflight','ensure-print-output-variant'].includes(body.mode);
  if(verifyRelease&&url!==release.printApi)throw printReleaseMismatch('인쇄 API 주소');
  if(verifyRelease&&body.mode!=='print-preflight-version'){
    await forwardReviewPackage({authorization,body:{mode:'print-preflight-version'},fetcher});
  }
  const timeoutMs=body.mode==='finalize'?240000:60000;
  let response;try{response=await fetcher(url,{
    method:'POST',
    headers:{Authorization:authorization,'Content-Type':'application/json'},
    body:JSON.stringify(body),
    signal:AbortSignal.timeout(timeoutMs)
  })}catch(error){if(error?.name==='TimeoutError'||error?.code===23)throw Object.assign(new Error(`사용자 서비스의 ${body.mode} 처리가 ${Math.round(timeoutMs/1000)}초 안에 끝나지 않았습니다.`),{statusCode:504,code:'USER_SERVICE_REVIEW_TIMEOUT'});throw error}
  const result=await response.json().catch(()=>({error:'invalid_user_service_response',message:`사용자 서비스가 JSON이 아닌 ${response.status} 응답을 반환했습니다.`}));
  if(!response.ok)throw Object.assign(new Error(result.message||result.error||'사용자 서비스 검토 패키지 전송에 실패했습니다.'),{statusCode:response.status,code:result.error||'USER_SERVICE_REVIEW_FAILED',detail:result});
  if(verifyRelease&&body.mode==='print-preflight-version'&&result.pipelineVersion!==release.pipelineVersion){
    throw printReleaseMismatch(`Worker 버전 (기대 ${release.pipelineVersion}, 실제 ${result.pipelineVersion||'미확인'})`);
  }
  return result;
}

function printReleaseMismatch(field){
  return Object.assign(new Error(`배포 기록과 실제 연결이 다릅니다 · ${field}`),{statusCode:409,code:'PRINT_RELEASE_MISMATCH'});
}
