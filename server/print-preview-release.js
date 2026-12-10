// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.1.2',
  worker: 8,
  branch: 'release/te-1.1',
  integrationPreview: 'preview/theme-integration-r1',
  printApi: 'https://school-calendar-editor-service-7358hsabm-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-08-cmyk-photo-adaptive-v8',
  workerCommit: '90258078034b6ccc0c353d73ef940c4a87b9b33a',
  scope: '[TempleEditor][Theme Creator]',
  summary: '인쇄와 탁상형 시안 가져오기 통합',
});

export const releaseTitle = `TE${release.editor} · W${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && [release.branch,release.integrationPreview].includes(env.VERCEL_GIT_COMMIT_REF);
