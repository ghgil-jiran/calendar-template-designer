import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { release } from '../server/print-preview-release.js';

// R1.0.17: clone-only change verified by te-school-image-maintenance.test.mjs; print/export and publishing hashes unchanged.
const verifiedFiles = [
  {
    "path": "apps/designer-studio/features/preview-pdf-review-export.js",
    "sha": "04e3831b717849972d67f7341a75263657825100"
  },
  {
    "path": "apps/designer-studio/template-library-runtime.js",
    "sha": "597f99347ea10d83caf698f040251a000937a9f7"
  },
  {
    "path": "apps/designer-studio/template-publishing-runtime.js",
    "sha": "4ce47fe01bd6d4443c17c936a96607af64ffc4c5"
  }
];
const productionReviewApi = 'https://school-calendar-editor-service.vercel.app/api/template-packages/review';

export async function verifyProductionPrintRelease(root, env = process.env, fetcher = fetch) {
  for (const {path, sha} of verifiedFiles) {
    const bytes = await readFile(resolve(root, path));
    const hash = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    if (hash !== sha) throw new Error('검증된 인쇄 코드가 변경되었습니다. 인쇄 회귀 검증과 기준 갱신이 필요합니다: ' + path);
  }
  const origin = env.USER_SERVICE_REVIEW_API_URL?.trim() || productionReviewApi;
  const url = env.USER_SERVICE_PRINT_PREFLIGHT_API_URL?.trim() || origin.replace('/api/template-packages/review','/api/template-print-preflight');
  const response = await fetcher(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('운영 인쇄 API 버전을 확인할 수 없습니다. HTTP ' + response.status);
  const { deployment, pipelineVersion } = await response.json();
  if (deployment !== 'production' || pipelineVersion !== release.pipelineVersion) {
    throw new Error('운영 인쇄 API·Worker 버전 불일치. 기대: production / ' + release.pipelineVersion + ', 실제: ' + deployment + ' / ' + pipelineVersion);
  }
  console.log('PRINT_PRODUCTION_RELEASE_OK ' + pipelineVersion);
}
