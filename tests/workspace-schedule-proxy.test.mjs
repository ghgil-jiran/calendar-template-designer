import test from 'node:test';
import assert from 'node:assert/strict';
import {forwardWorkspaceSchedule,scheduleTarget} from '../server/workspace-schedule-proxy.js';
const origin='https://calendar-customer-workspace-test-gil-gighyun-s-projects.vercel.app';
const env={VERCEL_ENV:'preview',WORKSPACE_SCHEDULE_PREVIEW_ORIGIN:origin};
const form=new FormData();
form.set('year','2027');form.set('startMonth','1');form.set('monthCount','14');
form.set('file',new File(['2028-02-29 : 윤일 일정'],'schedule.txt'));
const request=new Request('https://localhost',{method:'POST',body:form});
const body=Buffer.from(await request.arrayBuffer());
const contentType=request.headers.get('content-type');
const input={body,contentType,oidcToken:'test-token'};
const payload={engineVersion:'0.1.8',events:[{id:'a',startDate:'2028-02-29',endDate:'2028-02-29',title:'윤일 일정'}],warnings:[]};
test('Preview forwards exact multipart bytes and preserves 14-month contract',async()=>{
 const result=await forwardWorkspaceSchedule(input,env,async(url,init)=>{
  assert.equal(url,origin+'/api/workspace/schedule');assert.equal(init.headers['x-vercel-trusted-oidc-idp-token'],'test-token');
  assert.equal(init.redirect,'manual');assert.deepEqual(init.body,body);
  const received=await new Response(init.body,{headers:{'content-type':init.headers['content-type']}}).formData();
  assert.equal(received.get('monthCount'),'14');assert.equal(received.get('year'),'2027');assert.equal(received.get('startMonth'),'1');assert.equal(await received.get('file').text(),'2028-02-29 : 윤일 일정');
  return Response.json(payload);
 });
 assert.deepEqual(result,{status:200,payload});
});
test('Production uses only canonical UE API; no Preview credentials sent',async()=>{
 const result=await forwardWorkspaceSchedule(input,{...env,VERCEL_ENV:'production'},async(url,init)=>{
  assert.equal(url,'https://calendar-customer-workspace.vercel.app/api/workspace/schedule');
  assert.equal(init.headers['x-vercel-trusted-oidc-idp-token'],undefined);return Response.json(payload);
 });assert.equal(result.status,200);
});
test('Preview rejects invalid origins and missing credentials, never falls back to operating UE',async()=>{
 for(const bad of ['','http://example.org','https://evil.example','https://calendar-customer-workspace.vercel.app','https://calendar-customer-workspace-test-gil-gighyun-s-projects.vercel.app/path']){
  assert.equal((await forwardWorkspaceSchedule(input,{...env,WORKSPACE_SCHEDULE_PREVIEW_ORIGIN:bad},()=>assert.fail('unexpected request'))).status,503);
 }
 assert.equal((await forwardWorkspaceSchedule({...input,oidcToken:''},env,()=>assert.fail('unexpected request'))).status,503);
});
test('reject mismatched engine, protection redirects, non-JSON, and preserve upstream errors',async()=>{
 for(const res of [Response.json({...payload,engineVersion:'0.1.7'}),new Response('',{status:302}),new Response('<html>',{status:200})]){
  assert.equal((await forwardWorkspaceSchedule(input,env,async()=>res)).status,502);
 }
 assert.deepEqual(await forwardWorkspaceSchedule(input,env,async()=>Response.json({error:'파일 오류. 기존 일정은 유지됩니다.'},{status:400})),{status:400,payload:{error:'파일 오류. 기존 일정은 유지됩니다.'}});
});

test('compatible later schedule engine patches do not require a TE release',async()=>{
 const result=await forwardWorkspaceSchedule(input,env,async()=>Response.json({...payload,engineVersion:'0.1.9'}));assert.equal(result.status,200);
});
