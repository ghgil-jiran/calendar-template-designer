// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.0.0',
  worker: 8,
  branch: 'preview/print-photo-compression-v8-20261208',
  printApi: 'https://school-calendar-editor-service-7358hsabm-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-08-cmyk-photo-adaptive-v8',
  workerCommit: '16d3286d13b46209b8874b88f0add4de24ba74b8',
  scope: '[TempleEditor]',
  summary: '배포 버전 조합 표시 및 인쇄 연결 확인',
});

export const releaseTitle = `TE ${release.editor} · W ${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === release.branch;
