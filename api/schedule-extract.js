import { assertInternalAccess, sendError } from '../server/template-persistence.js';

export const config = { api: { bodyParser: false } };

const MAX_FILE_BYTES = 10 * 1024 * 1024 + 1024 * 1024;

function userServiceOrigin(workspace = false) {
  // The legacy preview service and the current customer workspace have different routes.
  if (workspace) return 'https://calendar-customer-workspace.vercel.app';
  const origin = process.env.VERCEL_ENV === 'preview'
    ? (process.env.USER_SERVICE_PREVIEW_ORIGIN || 'https://school-calendar-editor-servic-git-8cf1b7-gil-gighyun-s-projects.vercel.app')
    : process.env.USER_SERVICE_ORIGIN;
  const value = origin?.trim().replace(/\/$/, '');
  if (!value || !/^https:\/\//i.test(value)) {
    throw Object.assign(new Error('Missing USER_SERVICE_ORIGIN'), {
      statusCode: 503,
      code: 'SCHEDULE_API_NOT_CONFIGURED'
    });
  }
  return value;
}

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_FILE_BYTES) {
      throw Object.assign(new Error('Schedule file too large'), {
        statusCode: 413,
        code: 'FILE_TOO_LARGE'
      });
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(request, response) {
  try {
    await assertInternalAccess(request);
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      response.status(405).json({ error: { code: 'bad_request', message: 'POST 요청만 지원합니다.' } });
      return;
    }

    const contentType = String(request.headers['content-type'] || '');
    if (!contentType.includes('multipart/form-data')) {
      response.status(400).json({ error: { code: 'bad_request', message: '일정 파일을 multipart/form-data로 전송해야 합니다.' } });
      return;
    }

    const workspace = new URL(request.url, 'https://localhost').searchParams.get('format') === 'workspace';
    const route = workspace ? '/api/workspace/schedule' : '/api/ai/schedule-extract';
    const upstream = await fetch(`${userServiceOrigin(workspace)}${route}`, {
      method: 'POST',
      headers: { 'content-type': contentType },
      body: await readBody(request),
      signal: workspace ? AbortSignal.timeout(145_000) : AbortSignal.timeout(58_000)
    });
    const body = await upstream.text();
    response.statusCode = upstream.status;
    response.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.end(body);
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      response.status(504).json({ error: { code: 'timeout', message: '공통 일정 추출 API 응답 시간이 초과됐습니다.' } });
      return;
    }
    sendError(response, error);
  }
}
