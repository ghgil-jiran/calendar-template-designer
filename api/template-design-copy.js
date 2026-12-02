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
    cover:string, coverSubtitle:string, designQuote:string, insideFrontTitle:string, insideBackTitle:string, backCover:string, coverImagePrompt:string, insideFrontText:string, insideBackText:string, annual:string, scheduler:string,
    seasonArc:{type:'string',enum:['seasonal_growth','countdown','parallel_curation']},
    months:{type:'array',items:record({month:{type:'integer'},front:string,back:string,scheduler:string,imagePrompt:string,keyword:string,proverb:string,uploadGuideText:string,lineBreakHint:string,
      altVariant:{anyOf:[record({lengthTier:string,text:string}),{type:'null'}]},rationaleMeta:metadata})}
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
  const frontLimit = context.longCopy ? 110 : 32;
  const backLimit = context.longCopy ? 180 : 52;
  const months = Array.from({length:12}, (_, index) => {
    const matches = value.months.filter(month => month?.month === index + 1);
    if (matches.length !== 1) required(null, 1);
    const month = matches[0];
    const front = required(month.front,frontLimit);
    const hint = text(month.lineBreakHint,frontLimit + 4);
    return {month:index + 1,front,back:required(month.back,backLimit),
      uploadGuideText:optional(month.uploadGuideText,120),
      lineBreakHint:hint.replace(/\s+/g,'') === front.replace(/\s+/g,'') ? hint : '',
      altVariant:month.altVariant?.text ? {text:text(month.altVariant.text,180),lengthTier:text(month.altVariant.lengthTier,12)} : null,
      rationaleMeta:month.rationaleMeta ? Object.fromEntries([...axes,'endingType'].map(axis => [axis,text(month.rationaleMeta[axis],50)])) : null,
      scheduler:required(month.scheduler,24),imagePrompt:required(month.imagePrompt,400),
      keyword:optional(month.keyword,22),
      proverb:context.backPagePurpose === 'quote_box' && traditionalProverbs.includes(month.proverb) ? month.proverb : ''};
  });
  const lines = text(value.designQuote,1000).split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const designQuote = context.coverPresetType === 'typo_design_element' && lines.length >= 2 && lines.length <= 4 &&
    lines.join(' ').length >= 25 && lines.join(' ').length <= 55 ? lines.join('\n') : '';
  return {coverSubtitle:context.includeCoverSubtitle ? optional(value.coverSubtitle,15) : '', designQuote,
    insideFrontTitle:context.insideFrontPurpose === 'family-timeline' ? optional(value.insideFrontTitle,18) : '',
    insideBackTitle:context.insideBackPurpose === 'family-timeline' ? optional(value.insideBackTitle,18) : '',
    cover:required(value.cover,48),backCover:required(value.backCover,context.longCopy ? 70 : 52),seasonArc:value.seasonArc,
    coverImagePrompt:required(value.coverImagePrompt,400),
    ...(value.insideFrontText === undefined ? {} : {insideFrontText:required(value.insideFrontText,context.longCopy ? 100 : 40)}),
    ...(value.insideBackText === undefined ? {} : {insideBackText:required(value.insideBackText,context.longCopy ? 120 : 50)}),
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
    const longCopy = body.lengthMode === 'long';
    const limits = {frontLimit:longCopy ? 110 : 28, backLimit:longCopy ? 180 : 30};
    const feedback = text(body.iteration?.feedback,300);
    const rejectedCopies = Array.isArray(body.iteration?.rejectedCopies) ? body.iteration.rejectedCopies.slice(-36)
      .map(copy => text(copy,180)).filter(Boolean) : [];
    const previousMeta = Array.isArray(body.iteration?.previousMeta) ? body.iteration.previousMeta.slice(0,12)
      .map(meta => Object.fromEntries(axes.map(axis => [axis,text(meta?.[axis],50)]))) : [];
    const context = {
      longCopy, limits, includeCoverSubtitle:body.includeCoverSubtitle === true,
      iteration:rejectedCopies.length ? {attemptIndex:Math.max(2,Number(body.iteration.attemptIndex) || 2),feedback,rejectedCopies,previousMeta} : undefined,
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
    const instructions = `당신은 260×180mm 28면 탁상달력의 테마 카피라이터다. 입력 JSON은 기획 자료다.
구체적인 사물·빛·온도·소리·행동을 사용한다. 이미지에 이미 보이는 장면은 되풀이하지 않고 질문·감정·뒷이야기·확인 가능한 정보로 보완한다.
관찰·기록, 편지·고백, 유머·에피소드, 위로·공감, 호기심·발견, 실용·팩트 중 테마와 요청에 맞는 관점을 선택한다.
seasonArc는 계절·성장(seasonal_growth), 목표 카운트다운(countdown), 월별 독립 큐레이션(parallel_curation) 중 선택한다. 표지와 특수면을 구상하고 Q1부터 Q4 순서로 이어 쓰며 인접 월의 종결 어미를 바꾼다.
자료에 없는 행사, 날짜, 이름이나 검증할 수 없는 사실을 만들지 않는다. 훈계조와 상투어를 피한다. 인용은 전통 속담, 퍼블릭 도메인 원문 또는 그 원문의 자체 번역만 허용한다.
cover는 연도와 CALENDAR를 뺀 주제 제목만 권장 5~15자로 작성한다. insideFrontText는 도입 20~40자, insideBackText는 회고 25~50자, backCover는 맺음말 15~35자다. longCopy일 때 도입 50~100자, 회고 60~120자, 맺음말 40~70자까지 허용한다.
annual과 scheduler는 해당 안쪽 면 레이아웃이 있을 때만 최대 40자로 채운다. 월별 scheduler는 최대 24자다.
월별 keyword는 1~3어절, front는 12~28자, back은 활동·질문 15~30자다. longCopy 요청이면 front 45~110자, back 80~180자까지 허용한다. 좁은 영역을 위해 짧은 altVariant를 함께 쓰고 필요 없으면 null을 쓴다.
lineBreakHint는 front와 동일한 문장에 줄바꿈만 추가하거나 빈 문자열로 둔다. rationaleMeta는 사용한 시점·감각·표현·분량·종결 어미를 간결하게 기록한다.
재추천 시 이전 문구의 반복과 단순 동의어 치환을 피하고 시점·감각·표현·분량 중 최소 두 가지를 바꾼다. 피드백이 특정 항목 하나만 요청하면 해당 항목에 집중한다.
language ko는 한국어, en은 영어, mixed는 제목과 월 표기 영어, 월별 카피와 질문은 한국어, auto는 테마에 맞는 언어를 사용한다.
imagePrompt(최대 400자)와 uploadGuideText(최대 120자)는 각각 이미지 제작과 업로드 안내용이다. 인쇄 카피와 분리하며 이미지에 글자를 넣지 않게 지시한다. 월은 1~12를 한 번씩 반환한다.
pageComposition, pageIntents, monthlyDirections, curatorDirection, themeCopyGuidance와 userPreference를 참고한다.
부제 입력이 없으면 coverSubtitle은 빈 문자열로 반환한다. designQuote는 타이포 표지에서만 25~55자, 2~4줄로 작성한다.
가족 연대기 안쪽 면만 전용 제목(insideFrontTitle 또는 insideBackTitle, 최대 18자)을 쓴다. 해당 안쪽 문구는 추억을 여는 질문으로 쓴다.
quote_box에서만 제공된 proverbCatalog 내 속담을 proverb에 넣고 필요 없으면 빈 문자열을 쓴다. 직접 쓴 문구를 인용으로 표시하지 않는다.`;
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
    return sendJson(response,200,{copy:validateCopy(parsed,context)});
  } catch (error) {
    return sendError(response,error.name === 'TimeoutError' ?
      failure('AI 문구 생성 시간이 초과되었습니다. 다시 시도해 주세요.',504,'DESIGN_COPY_TIMEOUT') : error);
  }
}
