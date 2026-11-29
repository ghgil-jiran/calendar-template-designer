import { assertInternalAccess, readJson, sendError, sendJson } from '../server/template-persistence.js';
import { readOpenAIKey } from '../server/ai-secret-store.js';

const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const failure = (message, statusCode, code) => Object.assign(new Error(message), {statusCode, code, details:{message}});
const formats = ['auto','ko','en'];

const string = {type:'string'};
const record = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const copyFormat = {
  type:'json_schema', name:'calendar_page_copy', strict:true,
  schema:record({
    cover:string, backCover:string, coverImagePrompt:string, insideFrontText:string, insideBackText:string, annual:string, scheduler:string,
    months:{type:'array',items:record({month:{type:'integer'},front:string,back:string,scheduler:string,imagePrompt:string})}
  })
};

export function validateCopy(value) {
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
    return {month:index + 1,front:required(month.front,32),back:required(month.back,52),
      scheduler:required(month.scheduler,24),imagePrompt:required(month.imagePrompt,400)};
  });
  return {cover:required(value.cover,48),backCover:required(value.backCover,52),
    coverImagePrompt:required(value.coverImagePrompt,400),
    ...(value.insideFrontText === undefined ? {} : {insideFrontText:required(value.insideFrontText,40)}),
    ...(value.insideBackText === undefined ? {} : {insideBackText:required(value.insideBackText,40)}),
    annual:text(value.annual,40),
    scheduler:text(value.scheduler,40),months};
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
    const insidePurpose = value => ['annual','scheduler','photo','family-timeline'].includes(value) ? value : 'annual';
    const directions = Array.isArray(body.monthlyDirections) && body.monthlyDirections.length === 12
      ? body.monthlyDirections.map(direction => text(direction,80)) : undefined;
    const context = {
      theme, description:text(body.description,600),
      language:formats.includes(body.language) ? body.language : 'auto',
      insideFrontPurpose:insidePurpose(body.insideFront),
      insideBackPurpose:insidePurpose(body.insideBack),
      monthlyDirections:directions
    };
    const key = await readOpenAIKey();
    if (!key) throw failure('템플릿 에디터의 AI 연결 설정에서 OpenAI 키를 등록해 주세요.',503,'DESIGN_COPY_NOT_CONFIGURED');
    const instructions = `탁상달력 28면 전체의 테마 카피를 한 줄씩 준비한다. 현재 페이지에 글자 자리가 없어도 나중에 구성을 바꿀 수 있도록 모든 면의 문구를 제공한다.
cover는 한 해를 아우르는 기억하기 쉬운 제목이다. 별도 연도 표기가 있으므로 표지 제목에 연도를 관습적으로 반복하지 않는다. 다가올 해를 이미 지나간 해처럼 묘사하지 않는다.
insideFrontText는 첫 안쪽 면에서 독자를 맞이하거나 기록을 시작하도록 돕고, insideBackText는 마지막 안쪽 면에서 주제와 해당 면의 목적을 연결한다. 두 면의 구성이 같아도 문구의 관점은 다르게 쓴다.
안쪽 면의 용도는 연력(한 해를 한눈에), 스케줄러(계획이나 기록), 사진(장면에 어울리는 한 줄), 가족 연대기(기억이나 기록을 여는 문구) 중 하나다.
월별 소재는 테마를 우선하고 monthlyDirections는 보조 자료로 참고한다. 같은 달의 두 면은 소재를 공유한다. 앞면은 월력에서 짧게 읽히는 소제목, 뒷면은 같은 소재를 확장하는 캡션·활동 제안·기록 질문 중 적합한 하나로 쓴다.
backCover는 표지의 주제를 짧게 마무리한다. scheduler는 월별 계획 카드에 쓰이는 짧은 보조 문구다. annual과 최상위 scheduler는 해당 유형에서 재사용할 보조 제목으로 제공하고 필요 없으면 빈 문자열로 둔다.
language ko는 한국어, en은 영어, auto는 테마에 어울리는 언어 하나를 일관되게 사용한다. 입력에 없는 행사 날짜, 확정 사실, 인명은 만들지 않는다.
이미지 제작 지시는 카피와 분리해 장면·구도·색·빛을 구체적으로 쓰고 이미지에 글자를 넣지 않도록 한다.
JSON만 반환한다. 최대 글자 수는 공백 포함 cover 48, backCover 52, insideFrontText·insideBackText·annual·scheduler 각 40, coverImagePrompt 400이다.
months는 1~12월 각각 하나씩 총 12개다. 각 월의 front 최대 32, back 최대 52, scheduler 최대 24, imagePrompt 최대 400이다. 모든 값은 한 줄이다.`;
    const upstream = await fetch('https://api.openai.com/v1/responses',{
      method:'POST', headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
      body:JSON.stringify({model:process.env.OPENAI_DESIGN_COPY_MODEL?.trim() || 'gpt-4.1-mini',
        input:'아래 테마 자료의 달력 문구를 JSON으로 생성하세요.\n' + JSON.stringify(context),
        instructions,text:{format:copyFormat},max_output_tokens:5600,store:false}),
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
    return sendJson(response,200,{copy:validateCopy(parsed)});
  } catch (error) {
    return sendError(response,error.name === 'TimeoutError' ?
      failure('AI 문구 생성 시간이 초과되었습니다. 다시 시도해 주세요.',504,'DESIGN_COPY_TIMEOUT') : error);
  }
}
