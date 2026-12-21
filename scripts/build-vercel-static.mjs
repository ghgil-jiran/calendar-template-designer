import {preparePdfJs} from './prepare-pdfjs.mjs';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {calendarBuildVersions} from './calendar-build-versions.mjs';
import {verifyThemeIntegration} from './verify-theme-integration.mjs';
import { execFileSync } from 'node:child_process';
import { scheduleTarget } from '../server/workspace-schedule-proxy.js';
import {verifyPrintApiCompatibility} from './verify-print-api-compatibility.mjs';
import {verifyProductionPrintRelease} from './verify-production-print-release.mjs';
import {isPrintReleasePreview,releaseTitle,release} from '../server/print-preview-release.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.cwd(), 'public');
const versions=process.env.VERCEL_ENV ? await calendarBuildVersions(root) : null;
if(isPrintReleasePreview()){
  const title=process.env.VERCEL_GIT_COMMIT_MESSAGE?.split(/\r?\n/,1)[0];
  const expected=versions?.integration ? versions.label+' — '+release.scope+' '+release.summary : releaseTitle;
  if(title&&title!==expected)throw new Error('배포 제목이 배포 기록과 다릅니다. 기대 제목: '+expected);
}
if(['preview','production'].includes(process.env.VERCEL_ENV)){
  // A Preview branch without its own UE target must not build successfully.
  scheduleTarget(process.env);
  execFileSync(process.execPath, ['--test','tests/workspace-schedule-proxy.test.mjs','tests/print-api-compatibility.test.mjs','tests/object-add-selection.test.mjs'], {cwd:root,stdio:'inherit'});
  console.log('WORKSPACE_SCHEDULE_CONNECTION_CONFIG_OK '+process.env.VERCEL_ENV);
  await verifyPrintApiCompatibility(root);
}
if(process.env.VERCEL_ENV==='production'){
  if(process.env.VERCEL_GIT_COMMIT_REF!==release.branch)throw new Error('TE 운영 빌드는 '+release.branch+' 브랜치에서 실행해야 합니다.');
  await verifyProductionPrintRelease(root);
}
if(process.env.VERCEL_ENV==='production'||isPrintReleasePreview()||(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF?.startsWith('preview/theme-integration-')))await verifyThemeIntegration(root);
await preparePdfJs(root);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const studioSource = resolve(root, 'apps/designer-studio');
const studioOutput = resolve(output, 'apps/designer-studio');
await mkdir(studioOutput, { recursive: true });
for (const entry of await readdir(studioSource, { withFileTypes: true })) {
  if (entry.name === 'public') continue;
  const source = resolve(studioSource, entry.name);
  await cp(source, resolve(output, entry.name), { recursive: entry.isDirectory() });
  await cp(source, resolve(studioOutput, entry.name), { recursive: entry.isDirectory() });
}

if(versions){
  const badge='<small><a href="/calendar-versions.json">'+versions.label+'</a></small>';
  await Promise.all([output,studioOutput].map(async directory=>{
    const index=resolve(directory,'index.html');
    const html=await readFile(index,'utf8');
    await writeFile(index,html.replace('</footer>',badge+'</footer>').replace(
      /(<nav id="workspaceMenubar"[^>]*>)/,'$1'+badge
    ));
  }));
  await writeFile(resolve(output,'calendar-versions.json'),JSON.stringify(versions,null,2)+'\n');
  console.log('CALENDAR_BUILD_VERSIONS '+versions.label);
  console.log('CALENDAR_COMPONENTS '+JSON.stringify(versions.components));
}

// The designer runs inside a sandboxed iframe. Bundle its local modules so
// the preview's deployment authentication only applies to the document load.
const designerFile = 'template-designer.html';
const designerHtml = await readFile(resolve(studioSource, designerFile), 'utf8');
const designerScripts = /<script src="\.\/((?:template-designer\/[\w-]+|calendar-domain-bridge|desk-academic-shadow-renderer|theme-import-preview|shared-screen-memo)\.js)(?:\?[^"]+)?"><\/script>/g;
const rendererCssTag = '<link rel="stylesheet" href="./desk-academic-shadow-renderer.css">';
const scripts = Array.from(designerHtml.matchAll(designerScripts));
if (!scripts.length) throw new Error('Template designer modules are missing');
const previewImagesDirectory = resolve(studioSource, 'template-designer/preview-assets');
async function embedPreviewImages(directory, prefix = []) {
  const entries = await readdir(directory, {withFileTypes:true});
  const images = await Promise.all(entries.map(async entry => {
    const path = resolve(directory, entry.name);
    const segments = [...prefix, entry.name];
    if (entry.isDirectory()) return embedPreviewImages(path, segments);
    const format = /\.webp$/i.test(entry.name) ? 'webp'
      : prefix[0] === 'cover-backgrounds' && /\.png$/i.test(entry.name) ? 'png' : null;
    if (!entry.isFile() || !format) return [];
    const key = segments.map(encodeURIComponent).join('/');
    return [[key, 'data:image/'+format+';base64,' + (await readFile(path)).toString('base64')]];
  }));
  return images.flat();
}
const previewImages = Object.fromEntries(await embedPreviewImages(previewImagesDirectory));
if (!['4x3', '1x1', '3x4'].every(ratio => previewImages[`common-${ratio}.webp`])) {
  throw new Error('Template designer preview fallback images are missing');
}
const yearAssetsDirectory = resolve(studioSource, 'template-designer/year-assets');
const yearImages = Object.fromEntries(await Promise.all(
  (await readdir(yearAssetsDirectory)).filter(name => /^[\w-]+\.webp$/.test(name))
    .map(async name => [name, 'data:image/webp;base64,' + (await readFile(resolve(yearAssetsDirectory, name))).toString('base64')])
));
const embeddedScripts = new Map(await Promise.all(scripts.map(async ([tag, path]) => {
  const source = await readFile(resolve(studioSource, path), 'utf8');
  const imageData = path === 'template-designer/preview-assets.js'
    ? `window.DesignerPreviewImageFiles = ${JSON.stringify(previewImages)};\n`
    : path === 'template-designer/year-assets.js'
      ? `window.DesignerYearImageFiles = ${JSON.stringify(yearImages)};\n` : '';
  return [tag, `<script data-designer-module="${path}">${imageData}${source.replace(/<\/script/gi, '<\\/script')}</script>`];
})));
const embeddedPaths = new Set(scripts.map(([, path]) => path));
for (const path of ['calendar-domain-bridge.js', 'desk-academic-shadow-renderer.js', 'theme-import-preview.js', 'shared-screen-memo.js']) {
  if (!embeddedPaths.has(path)) throw new Error(`Theme import review module was not bundled: ${path}`);
}
if (!designerHtml.includes(rendererCssTag)) throw new Error('Theme import review stylesheet is missing');
const rendererCss = await readFile(resolve(studioSource, 'desk-academic-shadow-renderer.css'), 'utf8');
const bundledDesigner = designerHtml.replace(designerScripts, tag => embeddedScripts.get(tag))
  .replace(rendererCssTag, () => `<style data-designer-module="desk-academic-shadow-renderer.css">${rendererCss}</style>`);
await Promise.all([output, studioOutput].map(directory =>
  writeFile(resolve(directory, designerFile), bundledDesigner)
));

for (const directory of ['design-system', 'templates']) {
  await cp(resolve(root, directory), resolve(output, directory), { recursive: true });
}

console.log('VERCEL_STATIC_OUTPUT_OK');


const {buildTemplateSchedule}=await import('./build-template-schedule.mjs');
await buildTemplateSchedule(studioOutput);

