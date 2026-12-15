import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../apps/designer-studio/wall-calendar-editor.js', import.meta.url), 'utf8');
const begin = source.indexOf(' const originalPointer=');
const end = source.indexOf('\n function displaySettings', begin);
assert.ok(begin >= 0 && end > begin);
const wrapper = source.slice(begin, end);

function installPointerWrapper() {
  const calls = [];
  const ctx = {
    selectedPage: () => ({id: 'page'}),
    confirmDiscardInspectorChanges: () => true,
    inspectorDirty: true, selection: null,
    startElementPointer(...args) { calls.push(args); return 'handled'; }
  };
  runInNewContext(wrapper, ctx);
  return {ctx, calls};
}

test('TE resize overlay passes actual artwork box and controls through the wall editor wrapper', () => {
  for (const type of ['text', 'image', 'image-frame', 'shape']) {
    const {ctx, calls} = installPointerWrapper();
    const box = {dataset: {elementId: type, scope: 'page'}};
    const controls = {dataset: {}};
    const event = {button: 0, target: {dataset: {handle: 'se'}}, currentTarget: controls};
    assert.equal(ctx.startElementPointer(event, box, controls), 'handled');
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], event);
    assert.equal(calls[0][1], box);
    assert.equal(calls[0][2], controls);
  }
});

test('TE direct poster grid selection still resolves the selected month', () => {
  const {ctx, calls} = installPointerWrapper();
  const box = {dataset: {elementId: 'poster', scope: 'page'}, querySelector: () => ({})};
  const event = {button: 0, currentTarget: box, target: {dataset: {}, closest: () => ({dataset: {posterMonth: '2027-03'}})}};
  assert.equal(ctx.startElementPointer(event), 'handled');
  assert.equal(calls[0][1], box);
  assert.equal(ctx.selection.month, '2027-03');
  assert.equal(ctx.selection.itemId, 'poster');
  assert.equal(ctx.inspectorDirty, false);
});
