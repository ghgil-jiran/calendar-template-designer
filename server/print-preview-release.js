// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.0.4',
  worker: 8,
  branch: 'preview/print-photo-compression-v8-20261208',
  printApi: 'https://school-calendar-editor-service-7358hsabm-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-08-cmyk-photo-adaptive-v8',
  workerCommit: '90258078034b6ccc0c353d73ef940c4a87b9b33a',
  scope: '[TempleEditor]',
  summary: '인쇄 검사 화면 및 Worker 명령 개선',
});

export const releaseTitle = `TE ${release.editor} · W ${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === release.branch;
