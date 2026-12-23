#!/bin/sh
set -eu
npm ci --prefix apps/customer-workspace
npm run style:check
npm run test:asset-care
npm run test:holiday-policy
node --test tests/workspace-schedule-proxy.test.mjs tests/template-remote-persistence.test.mjs tests/template-save-performance.test.mjs tests/template-project-loader.test.mjs tests/te-deferred-assets.test.mjs
node scripts/build-vercel-static.mjs
