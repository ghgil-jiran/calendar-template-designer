import { createHash } from 'node:crypto';
import { assertInternalAccess, listThemeProfiles, createThemeProfile, readJson, sendError, sendJson } from '../server/template-persistence.js';

const pageRoles = ['cover','inside-front','month-front','month-back','inside-back','back-cover'];
const roles = ['cover','layout','style','copy'];
const inside = ['annual','scheduler','photo','family-timeline'];
const reservedNames = ['아이·육아·성장','가족·우리집','커플·웨딩·기념일','반려동물','감성풍경·사계절여행',
  '홈카페·디저트·식물','심플·모던오피스','귀여운 캐릭터·응원행운','학교·학급·유치원','디자인 달력','스페셜 테마 달력'];
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');

const invalid = () => Object.assign(new Error('Invalid theme profile'),{statusCode:400,code:'INVALID_THEME_PROFILE',
  details:{message:'테마 이름, 중복 없는 핵심 키워드 5개·확장 키워드 20개 이상, 지면별 목적과 역할별 지침을 확인해 주세요.'}});
const string = (value,max) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw invalid();
  return value.trim();
};
const option = (value, choices) => {
  if (!choices.includes(value)) throw invalid();
  return value;
};
function keywords(value,min) {
  if (!Array.isArray(value) || value.length > 60) throw invalid();
  const unique = new Map();
  for (const raw of value) {
    const keyword = string(raw,40);
    const key = normalize(keyword);
    if (key.length < 2) throw invalid();
    unique.set(key,keyword);
  }
  if (unique.size < min) throw invalid();
  return [...unique.values()];
}

export function validateRegistration(body) {
  const {profile,registrationId,sourceId} = body ?? {};
  const label = string(profile?.label,60);
  const name = normalize(label);
  if (name.length < 2 || reservedNames.some(value=>normalize(value)===name) ||
      typeof registrationId !== 'string' || !/^[a-f\d-]{20,60}$/i.test(registrationId)) throw invalid();
  const coreKeywords = keywords(profile.coreKeywords,5);
  const coreKeys = new Set(coreKeywords.map(normalize));
  const expandedKeywords = keywords(profile.expandedKeywords,20).filter(keyword=>!coreKeys.has(normalize(keyword)));
  if (expandedKeywords.length < 20) throw invalid();
  const fields = (keys,source) => Object.fromEntries(keys.map(key=>[key,string(source?.[key],240)]));
  const options = profile.defaults;
  return {
    id:'custom-'+createHash('sha256').update(name).digest('hex').slice(0,32), label, version:1, status:'active',
    group:'expansion', description:string(profile.description,600), coreKeywords, expandedKeywords,
    pageIntents:fields(pageRoles,profile.pageIntents), roleGuidance:fields(roles,profile.roleGuidance),
    requiredSubjects:keywords(profile.requiredSubjects ?? [],0),
    defaults:{
      coverType:option(options?.coverType,['center','split','full','graphic','multi','illustration','type','numeric']),
      front:option(options?.front,['1','2','3','4','5']),
      back:option(options?.back,Array.from({length:12},(_,i)=>String(i+1))),
      insideFront:option(options?.insideFront,inside),insideBack:option(options?.insideBack,inside),
      palette:option(options?.palette,['soft','warm','neutral','bright'])
    },
    registrationId, sourceId:string(sourceId,200), createdAt:new Date().toISOString()
  };
}

export default async function handler(request,response) {
  try {
    await assertInternalAccess(request);
    if (request.method === 'GET') return sendJson(response,200,{profiles:await listThemeProfiles()});
    if (request.method === 'POST') {
      const profile = validateRegistration(await readJson(request));
      return sendJson(response,201,{profile:await createThemeProfile(profile)});
    }
    response.setHeader('Allow','GET, POST');
    return sendJson(response,405,{error:'METHOD_NOT_ALLOWED'});
  } catch (error) {
    return sendError(response,error);
  }
}
