#!/bin/sh
set -eu
npm ci --prefix apps/customer-workspace
npm run style:check
npm run test:asset-care
npm run test:holiday-policy
node --test tests/workspace-schedule-proxy.test.mjs tests/template-remote-persistence.test.mjs tests/template-save-performance.test.mjs tests/template-project-loader.test.mjs tests/te-deferred-assets.test.mjs tests/template-persistence-api.test.mjs tests/template-library-stale-remote.test.mjs tests/template-print-preflight.test.mjs tests/te-save-load-preflight-regression.test.mjs tests/te-large-project-recovery.test.mjs
node --test tests/te-object-add-menu.test.mjs tests/period-schedule-display.test.mjs tests/saturday-start-schedule-label.test.mjs tests/semantic-schedule-label.test.mjs tests/local-holiday-display.test.mjs tests/te-schedule-long-label.test.mjs tests/te-schedule-category-rendering.test.mjs
node --test tests/shared-nanum-pen-font.test.mjs tests/school-contact-layout.test.mjs tests/inline-text-school-identity.test.mjs
node --test tests/te-native-page-composition.test.mjs tests/monthly-style-settings.test.mjs
node --test tests/graphic-library-registration.test.mjs tests/graphic-library-optimization.test.mjs tests/graphic-package-batch-upload.test.mjs tests/graphic-pdf-package.test.mjs tests/graphic-library.test.mjs
node scripts/build-vercel-static.mjs

