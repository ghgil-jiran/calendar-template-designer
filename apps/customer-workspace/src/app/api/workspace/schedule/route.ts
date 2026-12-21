import {NextResponse} from 'next/server';
import {extractScheduleForm} from '@/server/shared-schedule-extraction';
export const runtime='nodejs';
export const maxDuration=145;
export async function POST(request:Request){
 if(Number(request.headers.get('content-length')||0)>3*1024*1024+65536)return NextResponse.json({error:'파일은 3MB 이하로 선택해 주세요.'},{status:413});
 try{
  const result=await extractScheduleForm(await request.formData());
  return NextResponse.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'일정 파일을 읽지 못했습니다.'},{status:400});}
}
