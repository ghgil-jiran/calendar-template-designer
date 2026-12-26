import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=(p)=>readFileSync(new URL('../'+p,import.meta.url));
const studio='apps/designer-studio/';
test('Nanum Pen Script is shared, self-hosted and licensed',()=>{
  const ctx={};
  runInNewContext(read(studio+'shared-screen-font-catalog.js').toString(),ctx);
  assert.ok(ctx.ACDLFontCatalog.choices().includes('Nanum Pen Script'));
  assert.ok(ctx.ACDLFontCatalog.choices('SampleC Slogan').includes('SampleC Slogan'));
  const css=read(studio+'shared-screen-fonts.css').toString();
  assert.match(css,/font-family:'Nanum Pen Script';src:url\('\.\/assets\/fonts\/nanum-pen\/NanumPenScript-Regular\.ttf'\) format\('truetype'\)/);
  const path=studio+'assets/fonts/nanum-pen/';
  const font=read(path+'NanumPenScript-Regular.ttf');
  assert.equal(createHash('sha1').update(font).digest('hex'),'e99544f1718d51d5c4baa1ad7a1e5d291f61f475');
  assert.match(read(path+'OFL.txt').toString(),/SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(read('apps/customer-workspace/scripts/build-shared-runtime.mjs').toString(),/cp\(resolve\(studio,'assets\/fonts\/nanum-pen'\),resolve\(out,'assets\/fonts\/nanum-pen'\),\{recursive:true\}\)/);
  assert.match(read('apps/customer-workspace/src/lib/editor/font-catalog.ts').toString(),/shared-screen-font-catalog\.js/);
  assert.match(read(studio+'features/preview-pdf-review-export.js').toString(),/await document\.fonts\.ready/);
});
