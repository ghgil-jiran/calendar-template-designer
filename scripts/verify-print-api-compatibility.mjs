import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { forwardReviewPackage } from '../server/user-service-review-publisher.js';
import { release } from '../server/print-preview-release.js';

// Previously deployed editors may still save or reopen these reports.
const historicalVersions = [
  'template-image-print-quality.v2@0.1.0',
  'template-image-print-quality.v3@0.1.0',
  'template-image-print-quality.v3@0.1.1',
];

export async function requiredImageReviewVersions(root) {
  const source = await readFile(resolve(root, 'apps/designer-studio/template-image-inspection.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  const current = sandbox.ACDLTemplateImageInspection?.VERSION;
  if (typeof current !== 'string' || !/^template-image-print-quality\.v\d+@\d+\.\d+\.\d+$/.test(current))
    throw new Error('PRINT_API_INCOMPATIBLE: cannot determine actual editor image review version');
  return [...new Set([...historicalVersions, current])];
}

// Exercise the real publisher's URL selection, without sending an authenticated
// request or duplicating its environment/branch routing rules.
export async function configuredPrintApi() {
  let endpoint;
  await forwardReviewPackage({
    authorization: 'Bearer build-check-placeholder',
    body: { mode: 'print-preflight-version' },
    fetcher: async url => {
      endpoint = url;
      return { ok: true, json: async () => ({ pipelineVersion: release.pipelineVersion }) };
    },
  });
  if (!endpoint) throw new Error('PRINT_API_INCOMPATIBLE: print API URL not resolved');
  return endpoint;
}

export async function verifyPrintApiCompatibility(root, {
  fetcher = fetch, endpointResolver = configuredPrintApi,
  environment = process.env.VERCEL_ENV,
} = {}) {
  const required = await requiredImageReviewVersions(root);
  const url = new URL(await endpointResolver());
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      url.pathname !== '/api/template-print-preflight')
    throw new Error('PRINT_API_INCOMPATIBLE: invalid print API version endpoint');
  let response, metadata;
  try {
    response = await fetcher(url.href, {
      method: 'GET', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    metadata = await response.json();
  } catch (error) {
    throw new Error('PRINT_API_INCOMPATIBLE: cannot verify ' + url.origin + ': ' + error.message);
  }
  const productionRequired = environment === 'production' ||
    url.hostname === 'school-calendar-editor-service.vercel.app';
  if (!metadata || !['production','preview'].includes(metadata.deployment) ||
      (productionRequired && metadata.deployment !== 'production'))
    throw new Error('PRINT_API_INCOMPATIBLE: incorrect API deployment environment');
  if (metadata.pipelineVersion !== release.pipelineVersion)
    throw new Error('PRINT_API_INCOMPATIBLE: Worker expected ' + release.pipelineVersion +
      ', actual ' + (metadata.pipelineVersion || 'unknown'));
  const supported = metadata.imageReviewCriteriaVersions;
  if (!Array.isArray(supported) || supported.some(value => typeof value !== 'string'))
    throw new Error('PRINT_API_INCOMPATIBLE: API did not advertise image review versions');
  const missing = required.filter(version => !supported.includes(version));
  if (missing.length)
    throw new Error('PRINT_API_INCOMPATIBLE: API missing ' + missing.join(', ') +
      '; deploy compatible print API first');
  console.log('PRINT_API_COMPATIBILITY_OK ' + url.origin + ' ' + metadata.pipelineVersion + ' ' + required.join(', '));
  return { required, supported };
}
