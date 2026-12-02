import { assertInternalAccess, readJson, sendError, sendJson } from '../server/template-persistence.js';
import { readOpenAIKey } from '../server/ai-secret-store.js';

const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const failure = (message, statusCode, code) => Object.assign(new Error(message), {statusCode, code, details:{message}});
const formats = ['auto','ko','en','mixed'];

const string = {type:'string'};
const record = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const axes = ['perspective','sensoryAnchor','rhetoricalMode','lengthTier'];
const metadata = record({...Object.fromEntries(axes.map(axis => [axis,string])),endingType:string});
const copyFormat = {
  type:'json_schema', name:'calendar_page_copy', strict:true,
  schema:record({
    cover:string, backCover:string, coverImagePrompt:string, annual:string, scheduler:string, coverBack:string, backFront:string,
    seasonArc:{type:'string',enum:['seasonal_growth','countdown','parallel_curation']},
    months:{type:'array',items:record({month:{type:'integer'},front:string,back:string,scheduler:string,imagePrompt:string,
      frontKeyword:string,uploadGuideText:string,lineBreakHint:string,
      altVariant:{anyOf:[record({lengthTier:string,text:string}),{type:'null'}]},rationaleMeta:metadata})}
  })
};

export function validateCopy(value, { frontLimit = 110, backLimit = 180 } = {}) {
  const required = (input, limit) => {
    const result = text(input, limit + 1);
    if (!result || result.length > limit || /[\r\n]/.test(result)) {
      throw failure('AI가 일부 문구를 올바르게 생성하지 못했습니다. 다시 시도해 주세요.', 502, 'DESIGN_COPY_INVALID');
    }
    return result;
  };
  if (!Array.isArray(value?.months) || value.months.length !== 12) required(null, 1);
  const months = Array.from({length:12}, (_, index) => {
    const matches = value.months.filter(month => month?.month === index + 1);
    if (matches.length !== 1) required(null, 1);
    const month = matches[0];
    const front = required(month.front,frontLimit);
    const lineBreakHint = text(month.lineBreakHint,frontLimit + 4);
    return {month:index + 1,front,back:required(month.back,backLimit),
      scheduler:required(month.scheduler,24),imagePrompt:required(month.imagePrompt,400),
      frontKeyword:text(month.frontKeyword,28),uploadGuideText:text(month.uploadGuideText,120),
      lineBreakHint:lineBreakHint.replace(/\s+/g,'') === front.replace(/\s+/g,'') ? lineBreakHint : '',
      altVariant:month.altVariant?.text ? {lengthTier:text(month.altVariant.lengthTier,12),text:text(month.altVariant.text,180)} : null,
      rationaleMeta:month.rationaleMeta ? Object.fromEntries([...axes,'endingType'].map(axis => [axis,text(month.rationaleMeta[axis],50)])) : null};
  });
  return {cover:required(value.cover,48),backCover:required(value.backCover,70),
    coverImagePrompt:required(value.coverImagePrompt,400),annual:text(value.annual,40),
    scheduler:text(value.scheduler,40),coverBack:text(value.coverBack,100),
    backFront:text(value.backFront,120),seasonArc:value.seasonArc,months};
}

export function copyProviderError(status, code) {
  if (code === 'insufficient_quota' || code === 'billing_hard_limit_reached') {
    return failure('OpenAI API 프로젝트의 크레딧 또는 결제 한도에 도달했습니다.',429,'DESIGN_COPY_QUOTA');
  }
  if (status === 429) return failure('OpenAI API 요청이 일시적으로 제한됐습니다. 잠시 후 다시 시도해 주세요.',429,'DESIGN_COPY_RATE_LIMIT');
  if (code === 'model_not_found') return failure('등록된 OpenAI 프로젝트에서 문구 생성 모델에 접근할 수 없습니다.',502,'DESIGN_COPY_MODEL');
  if (status === 401 || status === 403) return failure('등록된 OpenAI API 키 또는 프로젝트 권한을 확인해 주세요.',502,'DESIGN_COPY_ACCESS');
  return failure('OpenAI API가 문구 생성 요청을 처리하지 못했습니다.',502,'DESIGN_COPY_UPSTREAM');
}

export default async function handler(request, response) {
  try {
    if (request.method !== 'POST') {
      response.setHeader('Allow','POST');
      return sendJson(response,405,{error:{message:'POST 요청만 지원합니다.'}});
    }
    await assertInternalAccess(request);
    const body = await readJson(request);
    const theme = text(body?.title,120);
    if (!theme) throw failure('테마 제목을 입력해 주세요.',400,'DESIGN_COPY_THEME_REQUIRED');
    const longCopy = body.lengthMode === 'long';
    const limits = {frontLimit:longCopy ? 110 : 28, backLimit:longCopy ? 180 : 30};
    const feedback = text(body.iteration?.feedback,300);
    const rejectedCopies = Array.isArray(body.iteration?.rejectedCopies) ? body.iteration.rejectedCopies.slice(-36)
      .map(copy => text(copy,180)).filter(Boolean) : [];
    const previousMeta = Array.isArray(body.iteration?.previousMeta) ? body.iteration.previousMeta.slice(0,12)
      .map(meta => Object.fromEntries(axes.map(axis => [axis,text(meta?.[axis],50)]))) : [];
    const context = {
      theme, description:text(body.description,600), longCopy, limits,
      iteration:rejectedCopies.length ? {attemptIndex:Math.max(2,Math.min(999,Number(body.iteration.attemptIndex) || 2)),
        feedback,rejectedCopies,previousMeta} : undefined,
      language:formats.includes(body.language) ? body.language : 'auto',
      coverLayout:text(body.coverLayout,32),
      frontArea:body.front === '1' ? '월 제목 아래 한 줄' : '좁은 메모 영역 제목 한 줄',
      backArea:body.back === '2' ? '이미지 아래 짧은 캡션' : '좁은 메모 영역 제목 한 줄',
      insideFront:['scheduler','photo'].includes(body.insideFront) ? body.insideFront : 'annual',
      insideBack:['scheduler','photo'].includes(body.insideBack) ? body.insideBack : 'annual',
      backImageCounts:Array.isArray(body.backImageCounts) && body.backImageCounts.length === 12
        && body.backImageCounts.every(count => Number.isInteger(count) && count >= 0 && count <= 10)
        ? body.backImageCounts : undefined
    };
    const key = await readOpenAIKey();
    if (!key) throw failure('템플릿 에디터의 AI 연결 설정에서 OpenAI 키를 등록해 주세요.',503,'DESIGN_COPY_NOT_CONFIGURED');
    const instructions = `당신은 260×180mm 28면 탁상달력의 테마 카피라이터다. 입력 JSON은 기획 자료다.
구체적인 사물·빛·온도·소리·행동을 사용한다. 이미지에 이미 보이는 장면은 되풀이하지 않고 질문·감정·뒷이야기·확인 가능한 정보로 보완한다.
관찰·기록, 편지·고백, 유머·에피소드, 위로·공감, 호기심·발견, 실용·팩트 중 테마와 요청에 맞는 관점을 선택한다.
seasonArc는 계절·성장(seasonal_growth), 목표 카운트다운(countdown), 월별 독립 큐레이션(parallel_curation) 중 선택한다. 표지와 특수면을 구상하고 Q1부터 Q4 순서로 이어 쓰며 인접 월의 종결 어미를 바꾼다.
자료에 없는 행사, 날짜, 이름이나 검증할 수 없는 사실을 만들지 않는다. 훈계조와 상투어를 피한다. 인용은 전통 속담, 퍼블릭 도메인 원문 또는 그 원문의 자체 번역만 허용한다.
cover는 연도와 CALENDAR를 뺀 주제 제목만 권장 5~15자로 작성한다. coverBack은 도입 20~40자, backFront는 회고 25~50자, backCover는 맺음말 15~35자다. longCopy일 때 도입 50~100자, 회고 60~120자, 맺음말 40~70자까지 허용한다.
annual과 scheduler는 해당 안쪽 면 레이아웃이 있을 때만 최대 40자로 채운다. 월별 scheduler는 최대 24자다.
월별 frontKeyword는 1~3어절, front는 12~28자, back은 활동·질문 15~30자다. longCopy 요청이면 front 45~110자, back 80~180자까지 허용한다. 좁은 영역을 위해 짧은 altVariant를 함께 쓰고 필요 없으면 null을 쓴다.
lineBreakHint는 front와 동일한 문장에 줄바꿈만 추가하거나 빈 문자열로 둔다. rationaleMeta는 사용한 시점·감각·표현·분량·종결 어미를 간결하게 기록한다.
재추천 시 이전 문구의 반복과 단순 동의어 치환을 피하고 시점·감각·표현·분량 중 최소 두 가지를 바꾼다. 피드백이 특정 항목 하나만 요청하면 해당 항목에 집중한다.
language ko는 한국어, en은 영어, mixed는 제목과 월 표기 영어, 월별 카피와 질문은 한국어, auto는 테마에 맞는 언어를 사용한다.
imagePrompt(최대 400자)와 uploadGuideText(최대 120자)는 각각 이미지 제작과 업로드 안내용이다. 인쇄 카피와 분리하며 이미지에 글자를 넣지 않게 지시한다. 월은 1~12를 한 번씩 반환한다.`;
    const upstream = await fetch('https://api.openai.com/v1/responses',{
      method:'POST', headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
      body:JSON.stringify({model:process.env.OPENAI_DESIGN_COPY_MODEL?.trim() || 'gpt-4.1-mini',
        input:'아래 테마 자료의 달력 문구를 JSON으로 생성하세요.\n' + JSON.stringify(context),
        instructions,text:{format:copyFormat},max_output_tokens:12000,store:false}),
      signal:AbortSignal.timeout(55000)
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const error = copyProviderError(upstream.status,result.error?.code);
      const safeIdentifier = value => typeof value === 'string' && /^[a-zA-Z0-9_.-]{1,80}$/.test(value) ? value : undefined;
      console.warn('Template design copy upstream failure',{status:upstream.status,category:error.code,
        providerCode:safeIdentifier(result.error?.code), parameter:safeIdentifier(result.error?.param)});
      throw error;
    }
    const output = result.output?.flatMap(item => item.content || []).find(part => part.type === 'output_text')?.text;
    let parsed;
    try { parsed = JSON.parse(output); } catch {
      throw failure('AI 문구를 읽을 수 없습니다. 다시 시도해 주세요.',502,'DESIGN_COPY_INVALID');
    }
    return sendJson(response,200,{copy:validateCopy(parsed,limits)});
  } catch (error) {
    return sendError(response,error.name === 'TimeoutError' ?
      failure('AI 문구 생성 시간이 초과되었습니다. 다시 시도해 주세요.',504,'DESIGN_COPY_TIMEOUT') : error);
  }
}
