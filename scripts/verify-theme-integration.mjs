import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const cases = [
  ['tests/theme-page-month-binding.test.mjs', 'paper background panel updates on every page role without changing independently editable ornament or scheduler paint'],
  ['tests/theme-page-month-binding.test.mjs', 'normal and scheduler year formats share the real TE entry point and no workspace override'],
  ['tests/theme-page-month-binding.test.mjs', 'TC page artwork is resolved on open, while solid page paint survives save and runtime conversion'],
  ['tests/theme-page-month-binding.test.mjs', 'weekly and annual scheduler import retain native labels, editable checklist and period bindings'],
  ['tests/theme-page-month-binding.test.mjs', 'TE resolves connected annual headings and retains source text when refreshing bound assets'],
  ['tests/theme-page-month-binding.test.mjs', 'TC measured memo colors become editable standard paint and survive serialization'],
  ['tests/theme-page-month-binding.test.mjs', 'page background edits win while unedited TC gradient is preserved'],
  ['tests/theme-page-month-binding.test.mjs', 'annual lined scheduler uses independent recording and card border colors'],
  ['tests/theme-page-month-binding.test.mjs', 'imported rectangle fill updates independently of page color'],
  ['tests/theme-page-month-binding.test.mjs', 'every transferred monthly heading retains its appearance and becomes page relative'],
  ['tests/theme-page-month-binding.test.mjs', 'Korean compound headings retain the imported frame and follow the page month'],
  ['tests/theme-page-month-binding.test.mjs', 'month formats, legacy bindings, missing data and explicitly fixed text'],
  ['tests/theme-page-month-binding.test.mjs', 'imported monthly titles are common peers within each side, including previously imported drafts'],
  ['tests/theme-page-month-binding.test.mjs', 'memo heading typography is editable and shared without replacing monthly titles or geometry'],
  ['tests/theme-photo-rights.test.mjs', 'legacy theme photo rights repair preserves artwork, explicit restrictions and geometry'],
  ['tests/theme-photo-rights.test.mjs', 'TC photo replacement survives normalization and is exposed by UE without adding other page rights'],
  ['tests/theme-photo-rights.test.mjs', 'an author can explicitly grant an ambiguous legacy frame photo rights without changing its design'],
  ['tests/template-designer-engines.test.mjs', 'TC pet and other preset photos retain UE replacement permissions through actual draft handoff'],
  ['tests/tc-te-image-library.test.mjs', 'TE library separates registered school images and sample photos and survives serialization'],
  ['tests/tc-te-image-library.test.mjs', 'TE image drop preserves frame layout, bindings and original source while resetting print approval'],
  ['tests/tc-te-image-library.test.mjs', 'TE school image drop updates matching connected objects without replacing unrelated photos'],
  ['tests/tc-te-image-library.test.mjs', 'TC and TE wait for both initial catalogs and never reload a selected preset when assets arrive'],
  ['tests/tc-te-image-library.test.mjs', 'TE sidebar uses two tabs and delegates photo drop to existing frame replacement'],
  ['tests/tc-te-image-library.test.mjs', 'TE registered photos retain original even before placement and reopen portable legacy assets'],

  ['tests/template-designer-engines.test.mjs', 'all 18 scheduler styles preserve source coverage across annual faces and twelve monthly backs'],
  ['tests/template-designer-engines.test.mjs', 'scheduler catalog resolves all 18 layouts with page-specific live elements and stable export'],
  ['tests/template-designer-engines.test.mjs', 'interior pilot styles reopen consistently and reach editable drafts'],
  ['tests/template-designer-engines.test.mjs', 'cover background refreshes automatic interiors while preserving manual selections'],
  ['tests/template-designer-engines.test.mjs', 'all bundled presets apply interior defaults when reopened with existing layouts'],
  ['tests/template-designer-engines.test.mjs', 'front memo carries the measured card and four rules into review and draft'],
  ['tests/template-designer-engines.test.mjs', 'theme handoff retains cover artwork, scheduler cards, timeline badges and page backgrounds'],
  ['tests/template-designer-engines.test.mjs', 'family theme preserves transferred grid, band, schedule lines and cover typography in the draft'],
  ['tests/calendar-type-platform-ui.test.mjs', 'theme review stays in template settings and editing becomes available after confirmation'],
  ['tests/template-designer-engines.test.mjs', 'family theme cover reverse becomes editable objects in a standard 28-face desk draft'],
  ['tests/template-designer-engines.test.mjs', 'all revised annual scheduler designs round-trip into editable desk drafts'],
];

export async function verifyThemeIntegration(root) {
  for (const [path, name] of cases) {
    const source = await readFile(resolve(root, path), 'utf8');
    if (!source.includes(`test('${name}'`)) {
      throw new Error(`테마 시안 가져오기 회귀 테스트가 배포에 포함되지 않았습니다: ${name}`);
    }
  }
  const entry = await readFile(resolve(root, 'apps/designer-studio/features/ai-design-runtime.js'), 'utf8');
  if (!entry.includes('createThemeDeskDraft(') || !entry.includes('isThemeTemplateSetup()')) {
    throw new Error('새 탁상형 템플릿의 테마 시안 가져오기 경로가 없습니다.');
  }
  const names = cases.map(([,name]) => name).join('|');
  const files = [...new Set(cases.map(([path]) => path))];
  execFileSync(process.execPath, ['--test', '--test-name-pattern', names, ...files], { cwd: root, stdio: 'inherit' });
  execFileSync(process.execPath, ['--experimental-strip-types', '--test', 'apps/customer-workspace/test/month-back-runtime.test.mjs'], { cwd: root, stdio: 'inherit' });
  console.log('THEME_INTEGRATION_OK');
}

