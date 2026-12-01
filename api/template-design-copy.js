import { assertInternalAccess, readJson, sendError, sendJson } from '../server/template-persistence.js';
import { readOpenAIKey } from '../server/ai-secret-store.js';

const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const failure = (message, statusCode, code) => Object.assign(new Error(message), {statusCode, code, details:{message}});
const formats = ['auto','ko','en','mixed'];

const string = {type:'string'};
const record = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const copyFormat = {
  type:'json_schema', name:'calendar_page_copy', strict:true,
  schema:record({
    cover:string, coverSubtitle:string, designQuote:string, insideFrontTitle:string, insideBackTitle:string, backCover:string, coverImagePrompt:string, insideFrontText:string, insideBackText:string, annual:string, scheduler:string,
    months:{type:'array',items:record({month:{type:'integer'},front:string,back:string,scheduler:string,imagePrompt:string,keyword:string,proverb:string})}
  })
};

const traditionalProverbs = ['가는 말이 고와야 오는 말이 곱다','티끌 모아 태산','시작이 반이다','백지장도 맞들면 낫다'];

export function validateCopy(value, context = {}) {
  const required = (input, limit) => {
    const result = text(input, limit + 1);
    if (!result || result.length > limit || /[\r\n]/.test(result)) {
      throw failure('AI가 일부 문구를 올바르게 생성하지 못했습니다. 다시 시도해 주세요.', 502, 'DESIGN_COPY_INVALID');
    }
    return result;
  };
  if (!Array.isArray(value?.months) || value.months.length !== 12) required(null, 1);
  const optional = (value,limit) => typeof value === 'string' && value.trim() ? required(value,limit) : '';
  const months = Array.from({length:12}, (_, index) => {
    const matches = value.months.filter(month => month?.month === index + 1);
    if (matches.length !== 1) required(null, 1);
    const month = matches[0];
    return {month:index + 1,front:required(month.front,32),back:required(month.back,52),
      scheduler:required(month.scheduler,24),imagePrompt:required(month.imagePrompt,400),
      keyword:optional(month.keyword,22),
      proverb:context.backPagePurpose === 'quote_box' && traditionalProverbs.includes(month.proverb) ? month.proverb : ''};
  });
  const lines = text(value.designQuote,1000).split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const designQuote = context.coverPresetType === 'typo_design_element' && lines.length >= 2 && lines.length <= 4 &&
    lines.join(' ').length >= 25 && lines.join(' ').length <= 55 ? lines.join('\n') : '';
  return {coverSubtitle:optional(value.coverSubtitle,30), designQuote,
    insideFrontTitle:context.insideFrontPurpose === 'family-timeline' ? optional(value.insideFrontTitle,18) : '',
    insideBackTitle:context.insideBackPurpose === 'family-timeline' ? optional(value.insideBackTitle,18) : '',
    cover:required(value.cover,48),backCover:required(value.backCover,52),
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
      theme, description:text(body.description,600), userPreference:text(body.userPreference,300),
      coverPresetType:body.coverPresetType === 'typo_design_element' ? 'typo_design_element' : 'standard_textbox',
      backPagePurpose:['activity_checklist','quote_box'].includes(body.backPagePurpose) ? body.backPagePurpose : 'free_memo',
      targetPages:[
        {pageIndex:1,pageRole:'cover'}, {pageIndex:2,pageRole:'inside-front',purpose:insidePurpose(body.insideFront)},
        ...Array.from({length:12},(_,i)=>[
          {pageIndex:i*2+3,pageRole:'month-front',month:i+1},{pageIndex:i*2+4,pageRole:'month-back',month:i+1}
        ]).flat(), {pageIndex:27,pageRole:'inside-back',purpose:insidePurpose(body.insideBack)}, {pageIndex:28,pageRole:'back-cover'}
      ],
      language:formats.includes(body.language) ? body.language : 'auto',
      insideFrontPurpose:insidePurpose(body.insideFront),
      insideBackPurpose:insidePurpose(body.insideBack),
      monthlyDirections:directions,
      curatorDirection:text(body.curatorDirection,400),
      themeCopyGuidance:text(body.themeCopyGuidance,200),
      pageIntents:Object.fromEntries(['cover','inside-front','month-front','month-back','inside-back','back-cover']
        .map(role=>[role,text(body.pageIntents?.[role],150)])),
      pageComposition:Array.isArray(body.pageComposition) ? body.pageComposition.slice(0,28).filter(page=>page && Number.isInteger(page.pageIndex) && page.pageIndex>=1 && page.pageIndex<=28)
        .map(page=>({
          pageIndex:page.pageIndex,arrangement:text(page.arrangement,32),textRole:text(page.textRole,32),
          ...(page.contractVersion==='layout-handoff.v1' ? {
            layoutVersion:text(page.producerVersion,16),
            layoutAsset:text(page.asset?.id,80), intent:text(page.intent,180),
            elements:Array.isArray(page.elements) ? page.elements.slice(0,24).map(element=>text(element?.role,32)).filter(Boolean) : [],
            ...(Number.isInteger(page.capacity?.entriesPerMonth) && page.capacity.entriesPerMonth>=1 && page.capacity.entriesPerMonth<=31
              ? {scheduleEntriesPerMonth:page.capacity.entriesPerMonth} : {})
          } : {})
        })) : []
    };
    if (context.backPagePurpose === 'quote_box') context.proverbCatalog = traditionalProverbs;
    const key = await readOpenAIKey();
    if (!key) throw failure('템플릿 에디터의 AI 연결 설정에서 OpenAI 키를 등록해 주세요.',503,'DESIGN_COPY_NOT_CONFIGURED');
    const instructions = `탁상달력 28면 전체의 테마 카피를 한 줄씩 준비한다. 현재 페이지에 글자 자리가 없어도 나중에 구성을 바꿀 수 있도록 모든 면의 문구를 제공한다.
cover는 한 해를 아우르는 기억하기 쉬운 제목이다. 별도 연도 표기가 있으므로 표지 제목에 연도를 관습적으로 반복하지 않는다. 다가올 해를 이미 지나간 해처럼 묘사하지 않는다.
insideFrontText는 첫 안쪽 면에서 독자를 맞이하거나 기록을 시작하도록 돕고, insideBackText는 마지막 안쪽 면에서 주제와 해당 면의 목적을 연결한다. 두 면의 구성이 같아도 문구의 관점은 다르게 쓴다.
안쪽 면의 용도는 연력(한 해를 한눈에), 스케줄러(계획이나 기록), 사진(장면에 어울리는 한 줄), 가족 연대기(기억이나 기록을 여는 문구) 중 하나다.
curatorDirection, themeCopyGuidance, pageIntents, pageComposition을 참고해 제목·캡션·메모에 맞게 문구를 작성한다. 스케줄러 안내 문구는 기록 슬롯에 맞추고 요청에 없는 일정을 만들지 않는다. 추천 소재는 확정된 사진이나 사실처럼 말하지 않는다.
월별 소재는 테마를 우선하고 monthlyDirections는 보조 자료로 참고한다. 같은 달의 두 면은 소재를 공유한다. 앞면은 월력에서 짧게 읽히는 소제목, 뒷면은 같은 소재를 확장하는 캡션·활동 제안·기록 질문 중 적합한 하나로 쓴다.
backCover는 표지의 주제를 짧게 마무리한다. scheduler는 월별 계획 카드에 쓰이는 짧은 보조 문구다. annual과 최상위 scheduler는 해당 유형에서 재사용할 보조 제목으로 제공하고 필요 없으면 빈 문자열로 둔다.
language ko는 한국어, en은 영어, auto는 테마에 어울리는 언어 하나를 일관되게 사용한다. 입력에 없는 행사 날짜, 확정 사실, 인명은 만들지 않는다.
이미지 제작 지시는 카피와 분리해 장면·구도·색·빛을 구체적으로 쓰고 이미지에 글자를 넣지 않도록 한다.
JSON만 반환한다. 최대 글자 수는 공백 포함 cover 48, backCover 52, insideFrontText·insideBackText·annual·scheduler 각 40, coverImagePrompt 400이다.
months는 1~12월 각각 하나씩 총 12개다. 각 월의 front 최대 32, back 최대 52, scheduler 최대 24, imagePrompt 최대 400이다. 기본 문구와 이미지 제작 지시는 한 줄이다.`;
    const editorialRules = `사용자 추가 요청을 주제와 기본 원칙 안에서 우선 반영한다. 훈계, 의무 표현, 공허한 비유를 피한다.
1~3월 시작, 4~6월 발견, 7~9월 환기, 10~12월 매듭의 흐름을 테마에 맞춰 사용한다. 인접한 달의 소재와 종결어미를 반복하지 않는다. 반려동물은 보호자의 관찰, 아이는 성장의 기록, 가족은 생활 속 장면, 취미는 부담 없는 실천 제안에 초점을 둔다.
mixed는 표지 제목만 영문으로 쓰고 부제·내지·월별 카피는 국문으로 쓴다. 월명 헤더는 시스템에서 설정한다.
국문 권장 목표는 표지 제목 5~12자, 부제 15자 이내, 연력 12~24자, 스케줄러 8~18자, 월 앞 10~22자, 월 뒤 활동 12~25자다. 권장 목표와 검증 최대치는 다르다.
coverSubtitle은 선택적 부제(최대 30자)다. designQuote는 타이포그래피 표지에서만 25~55자, 2~4줄로 쓴다. 일반 표지나 필요 없는 항목은 빈 문자열로 둔다.
가족 연대기에는 insideFrontTitle 또는 insideBackTitle(권장 10자, 최대 18자)을 마련하고 해당 Text는 기억을 여는 질문으로 쓴다.
월마다 keyword는 1~3어절(최대 22자), back은 용도에 맞게 메모 질문 또는 활동 제안으로 쓴다. quote_box일 때만 proverbCatalog의 문구를 정확히 골라 proverb에 넣고, 알맞은 것이 없으면 빈 문자열을 반환한다. 직접 만든 문구를 인용으로 표시하지 않는다.
designQuote만 줄바꿈을 허용하며, 여러 문장의 장문 본문은 생성하지 않는다.`;
    const upstream = await fetch('https://api.openai.com/v1/responses',{
      method:'POST', headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
      body:JSON.stringify({model:process.env.OPENAI_DESIGN_COPY_MODEL?.trim() || 'gpt-4.1-mini',
        input:'아래 테마 자료의 달력 문구를 JSON으로 생성하세요.\n' + JSON.stringify(context),
        instructions:instructions+"\n"+editorialRules,text:{format:copyFormat},max_output_tokens:7500,store:false}),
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
    return sendJson(response,200,{copy:validateCopy(parsed,context)});
  } catch (error) {
    return sendError(response,error.name === 'TimeoutError' ?
      failure('AI 문구 생성 시간이 초과되었습니다. 다시 시도해 주세요.',504,'DESIGN_COPY_TIMEOUT') : error);
  }
}
