// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.0.10',
  worker: 8,
  branch: 'preview/desk-schedule-fractional-gap',
  printApi: 'https://school-calendar-editor-service-7358hsabm-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-08-cmyk-photo-adaptive-v8',
  workerCommit: '90258078034b6ccc0c353d73ef940c4a87b9b33a',
  scope: '[TempleEditor]',
  summary: '일정 막대와 격자선 간격 정렬',
});

export const releaseTitle = `TE ${release.editor} · W ${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === release.branch;
