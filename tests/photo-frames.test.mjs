import test from 'node:test';
import assert from 'node:assert/strict';
import '../apps/designer-studio/photo-frame-model.js';
import {installPhotoFrames,PHOTO_FRAME_INSTALL_ID} from '../server/graphic-photo-frames.js';
import {validateGraphicSvg} from '../server/graphic-library.js';
const m=globalThis.ACDLPhotoFrameModel;
test('authored openings scale proportionally and outlines share the same path',()=>{assert.equal(m.catalog.length,23);assert.equal(new Set(m.catalog.map(f=>f.id)).size,23);for(const f of m.catalog){assert.match(m.clip(f.id),/^polygon\(/);assert.ok(!m.clip(f.id).includes('NaN'));assert.ok(m.outline(f.id,'#123456',0).includes('stroke-width="0"'));assert.ok(m.outline(f.id,'#123456',3).includes(f.path));assert.ok(f.path.endsWith('Z'));}assert.equal(m.clip('unknown'),m.clip('rect'));});
test('frame assets install once, resume interrupted registration and preserve edits/deletions',async()=>{const records=[],deps={records,validateSvg:validateGraphicSvg,storeAsset:async()=>({id:'original'}),createRecord:async r=>{records.push(r);return r}};let calls=0;await assert.rejects(installPhotoFrames({...deps,storeAsset:async()=>{if(++calls===4)throw Error('interrupted');return {id:'original'}}}));assert.equal(records.length,3);records[0].name='edited';records[0].status='archived';await installPhotoFrames(deps);assert.equal(records.length,m.catalog.length+1);assert.equal(records[0].name,'edited');assert.equal(records[0].status,'archived');assert.ok(records.some(r=>r.id===PHOTO_FRAME_INSTALL_ID));assert.equal(records.filter(r=>r.subjectId==='frames').length,m.catalog.length);records.splice(0,1);assert.deepEqual(await installPhotoFrames(deps),[]);});

test('soft edges use the authored opening and physical frame dimensions', () => {
  assert.equal(m.edgeMask('rect', 0, 100, 50), '');
  assert.equal(m.edgeMask('rect', 6, 0, 50), '');
  assert.equal(m.softEdgeSize(-1), 0);
  assert.equal(m.softEdgeSize(100), 80);
  assert.equal(m.softEdgeSize(100, 50), 50);
  assert.notEqual(m.edgeMask('rect', 50, 100, 100), m.edgeMask('rect', 80, 100, 100));
  const mask = decodeURIComponent(m.edgeMask('hexagon', 6, 100, 50));
  assert.ok(mask.includes(m.get('hexagon').path));
  assert.match(mask, /stdDeviation="0.706 1.411"/);
});

test('school-building frames let the page show through the image mask', () => {
  const style = {background: true, backgroundColor: '#ffffff'};
  assert.equal(m.background(style, {image: {binding: 'school.profile.building'}}), 'transparent');
  assert.equal(m.background(style, {role: 'school-building'}), 'transparent');
  assert.equal(m.background(style, {binding: 'school.profile.building'}), 'transparent');
  assert.equal(m.background(style, {image: {binding: 'school.profile.logo'}}), '#ffffff');
});

test('wide geometric opening keeps the original roof and follows all authored guide vertices', () => {
  const old = m.get('asymmetric-roof');
  assert.equal(old.path, "M35.38802 0.00000 L23.74248 5.11555 L0.00000 15.54507 L0.00000 24.96556 L0.00000 44.46572 L0.00000 71.01585 L0.00000 75.61000 L0.00000 81.91645 L0.00000 86.39247 L4.68662 88.59717 L8.71507 90.49205 L13.60972 88.31850 L38.44173 100.00000 L51.84781 100.00000 L100.00000 100.00000 L100.00000 73.05163 L100.00000 37.45312 L100.00000 30.39453 L99.31336 30.07152 L46.26278 5.11555 L45.53704 4.77410 L35.38802 0.00000 Z");
  const id = 'asymmetric-geometric-wide';
  const expected = 'polygon(0.000% 25.641%,48.837% 0.000%,72.674% 10.723%,100.000% 30.536%,100.000% 87.879%,75.581% 100.000%,1.938% 75.758%,1.938% 43.124%,8.721% 34.965%)';
  assert.equal(m.clip(id), expected);
  assert.notEqual(m.clip(id), m.clip(old.id));
  assert.ok(m.outline(id, '#ffffff', 0).includes(m.get(id).path));
  assert.ok(decodeURIComponent(m.edgeMask(id, 2, 130, 100)).includes(m.get(id).path));
  assert.equal(m.background({background:true}, {image:{binding:'school.profile.building'}}), 'transparent');
  const stored = JSON.parse(JSON.stringify({type:'image-frame',frameType:id,image:{binding:'school.profile.building',fit:'cover',scale:1,offsetX:0,offsetY:0}}));
  assert.equal(m.clip(stored.frameType), expected);
});
