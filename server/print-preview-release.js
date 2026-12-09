// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.0.3',
  worker: 8,
  branch: 'preview/print-photo-compression-v8-20261208',
  printApi: 'https://school-calendar-editor-service-7358hsabm-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-08-cmyk-photo-adaptive-v8',
  workerCommit: '899b5f7566e7398ffe4e579614b5ed7ea9275f5e',
  scope: '[TempleEditor]',
  summary: '인쇄 면 전환 시 편집 배율 제거',
});

export const releaseTitle = `TE ${release.editor} · W ${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === release.branch;
