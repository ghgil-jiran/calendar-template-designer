// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.1.71',
  worker: 9,
  branch: 'release/te-1.1',
  integrationPreview: 'preview/te-save-load-v71-20261223',
  printApi: 'https://school-calendar-editor-service-opwhyluoy-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-23-print-object-cleanup-v9',
  workerCommit: 'e96231b0fb4ef41db4d1dd5905cd87740e0b1f77',
  scope: '[TE]',
  summary: '편집 자산 지연 로딩 및 저장·이력 경량화',
});

export const releaseTitle = `TE${release.editor} · W${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && [release.branch,release.integrationPreview].includes(env.VERCEL_GIT_COMMIT_REF);
