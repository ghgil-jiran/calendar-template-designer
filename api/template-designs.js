import { assertInternalAccess, readJson, sendError, sendJson, supabaseRequest } from '../server/template-persistence.js';

const table = 'calendar_designer_designs';
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const nonempty = value => typeof value === 'string' && !!value.trim();

function designRow(design) {
  if (!record(design) || !nonempty(design.set_id) || design.set_id.length > 200 ||
      !nonempty(design.title) || !record(design.cover) || !Array.isArray(design.months) ||
      design.months.length > 12 || design.months.some(month =>
        !record(month) || !Number.isInteger(month.month) || month.month < 1 || month.month > 12
      ) || new Set(design.months.map(month => month.month)).size !== design.months.length) {
    throw Object.assign(new Error('Invalid design'), { statusCode: 400, code: 'INVALID_DESIGN' });
  }
  return { set_id: design.set_id, design, updated_at: new Date().toISOString() };
}

async function listDesigns() {
  const designs = [];
  const revisions = Object.create(null);
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const rows = await supabaseRequest(`${table}?select=design,updated_at&order=set_id.asc&limit=${pageSize}&offset=${offset}`);
    designs.push(...rows.map(row => row.design));
    for (const row of rows) revisions[row.design.set_id] = row.updated_at;
    if (rows.length < pageSize) return {designs,revisions};
  }
}

export default async function handler(request, response) {
  try {
    await assertInternalAccess(request);
    if (request.method === 'GET') {
      return sendJson(response, 200, await listDesigns());
    }
    if (request.method === 'PATCH') {
      const {design,revision} = await readJson(request) ?? {};
      const row = designRow(design);
      if (!nonempty(revision) || !Number.isFinite(Date.parse(revision))) {
        return sendJson(response, 400, {error:'INVALID_DESIGN_REVISION'});
      }
      const rows = await supabaseRequest(
        `${table}?set_id=eq.${encodeURIComponent(row.set_id)}&updated_at=eq.${encodeURIComponent(revision)}&select=updated_at`,
        {method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(row)}
      );
      if (!rows.length) return sendJson(response, 409, {error:'DESIGN_CHANGED'});
      return sendJson(response, 200, {revision:rows[0].updated_at});
    }
    if (request.method === 'POST') {
      const body = await readJson(request);
      const row = designRow(body?.design);
      const resolution = body.importExisting === true ? 'ignore-duplicates' : 'merge-duplicates';
      await supabaseRequest(`${table}?on_conflict=set_id`, {
        method: 'POST',
        headers: { Prefer: `resolution=${resolution},return=minimal` },
        body: JSON.stringify(row)
      });
      return sendJson(response, 200, { ok: true });
    }
    if (request.method === 'DELETE') {
      const { setId } = await readJson(request) ?? {};
      if (!nonempty(setId) || setId.length > 200) {
        return sendJson(response, 400, { error: 'INVALID_DESIGN_ID' });
      }
      await supabaseRequest(`${table}?set_id=eq.${encodeURIComponent(setId)}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' }
      });
      return sendJson(response, 200, { ok: true });
    }
    response.setHeader('Allow', 'GET, PATCH, POST, DELETE');
    return sendJson(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  } catch (error) {
    return sendError(response, error);
  }
}
