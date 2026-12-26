// Deployment record for the print Preview. Application versions are tracked independently.
export const release = Object.freeze({
  editor: '1.1.72',
  worker: 9,
  branch: 'release/te-1.1',
  integrationPreview: 'preview/large-project-save-recovery-1226',
  printApi: 'https://school-calendar-editor-service-opwhyluoy-gil-gighyun-s-projects.vercel.app/api/template-print-preflight',
  pipelineVersion: '2026-12-23-print-object-cleanup-v9',
  workerCommit: 'e96231b0fb4ef41db4d1dd5905cd87740e0b1f77',
  scope: '[TE]',
  summary: '대용량 저장·불러오기 및 복구 안정화',
});

export const releaseTitle = `TE${release.editor} · W${release.worker} — ${release.scope} ${release.summary}`;
export const isPrintReleasePreview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && [release.branch,release.integrationPreview].includes(env.VERCEL_GIT_COMMIT_REF);
