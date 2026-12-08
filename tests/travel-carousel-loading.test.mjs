import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import ts from 'typescript';

// Test the actual vendor adaptation, extracted with TypeScript's parser so the
// browser-only renderer and CSS imports do not need to execute in Node.
const source = readFileSync(new URL('../app/vendor/react-bits/FlexCarousel.tsx', import.meta.url), 'utf8');
const tree = ts.createSourceFile('FlexCarousel.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function declaration(name) {
  let found;
  function visit(node) {
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) && node.name?.getText(tree) === name) found = node;
    ts.forEachChild(node, visit);
  }
  visit(tree);
  assert.ok(found, `declaration ${name} exists`);
  return ts.isVariableDeclaration(found) ? `const ${found.getText(tree)};` : found.getText(tree);
}
function evaluate(names, context = {}) {
  const sandbox = createContext(context);
  const code = names.map(declaration).join('\n') + '\n' + names.map(name => `globalThis.${name} = ${name};`).join('\n');
  runInContext(ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, sandbox);
  return sandbox;
}
const { textureWindow, wrap } = evaluate(['wrap', 'textureWindow']);
const metrics = (widths = Array(22).fill(300)) => {
  let cursor = 0;
  const centers = widths.map(width => { const center = cursor + width / 2; cursor += width + 18; return center; });
  return { widths, centers, loop: cursor, cardH: 300, gap: 18 };
};

test('22 images retain their full order while first-frame downloads stay near the visible strip', () => {
  const m = metrics();
  const selected = textureWindow(m, m.centers[0], 1440, m.centers[0], 0.65);
  assert.ok(selected.has(0) && selected.has(1) && selected.has(21), 'neighbors wrap at both ends');
  assert.ok(selected.size <= 7, `initial requests: ${selected.size}`);
  assert.equal(selected.has(10), false, 'distant images are not requested');
  assert.equal(m.centers.length, 22, 'loading does not remove items from the carousel');
});

test('a fling preloads its landing image and keeps current visible images available', () => {
  const m = metrics();
  const selected = textureWindow(m, m.centers[0], 1440, m.centers[10], 0.65);
  for (const index of [0, 1, 21, 9, 10, 11]) assert.ok(selected.has(index), String(index));
  assert.ok(selected.size <= 10);
});

test('the initial known-size layout starts at the first image even when the last image is narrower', () => {
  let resnapBlock;
  function visit(node) {
    if (ts.isIfStatement(node) && node.expression.getText(tree) === 'resnap') resnapBlock = node.thenStatement;
    ts.forEachChild(node, visit);
  }
  visit(tree);
  assert.ok(resnapBlock);
  // The actual first and final travel photos are 1084×720 and 1080×1620.
  const m = metrics([1084 / 720 * 392, ...Array(20).fill(360), 1080 / 1620 * 392]);
  const context = evaluate(['wrap', 'nearest', 'snapPoint'], {
    m, goal: 0, pos: 0, vel: 0, resnap: true, windowedLoading: true
  });
  assert.equal(context.nearest(m, 0), 21, 'fixture reproduces the former last-image start');
  runInContext(ts.transpileModule(resnapBlock.getText(tree), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 }
  }).outputText, context);
  assert.equal(context.nearest(m, context.pos), 0);
  assert.equal(context.pos, m.centers[0]);
  assert.equal(context.goal, m.centers[0]);
  assert.equal(context.resnap, false);
});

test('every visible natural-width card remains resident on desktop, tablet and mobile', () => {
  const m = metrics(Array.from({ length: 22 }, (_, index) => [220, 410, 320, 580][index % 4]));
  for (const viewport of [390, 1024, 1440]) {
    for (let position = -m.loop; position < m.loop * 2; position += 123) {
      const requested = textureWindow(m, position, viewport, position + 280, 0.65);
      const retained = textureWindow(m, position, viewport, position + 280, 1);
      for (let index = 0; index < m.centers.length; index++) {
        const distance = Math.abs(wrap(m.centers[index] - position, m.loop)) - m.widths[index] / 2;
        if (distance <= viewport / 2 + 40) assert.ok(requested.has(index), `${viewport}px visible index ${index}`);
      }
      for (const index of requested) assert.ok(retained.has(index), 'retention margin prevents boundary reloads');
      assert.ok(retained.size < m.centers.length, 'offscreen textures can be released');
    }
  }
});

function slotHarness(item = { src: '/travel.webp', width: 1500, height: 1000 }) {
  const images = [], textures = [], deleted = [], errors = [];
  class Image {
    naturalWidth = 749;
    naturalHeight = 500;
    constructor() { images.push(this); }
    removeAttribute(name) { if (name === 'src') this.src = ''; }
  }
  class Texture {
    constructor(_gl, options) { Object.assign(this, options); this.texture = {}; this.store = { image: options.image }; textures.push(this); }
    update() {}
  }
  const context = evaluate(['createSlot'], {
    Image, Texture, alive: true, slots: [], anisotropy: 0, dirty: false,
    gl: { LINEAR: 1, LINEAR_MIPMAP_LINEAR: 2, deleteTexture(texture) { deleted.push(texture); } },
    document: { createElement() { return { getContext() { return null; } }; } },
    callbacksRef: { current: { onError(error) { errors.push(error); } } },
    start() {}
  });
  const slot = context.createSlot(item, 0);
  context.slots = [slot];
  return { slot, context, images, textures, deleted, errors };
}

test('known dimensions reserve the natural aspect without allocating an image or GPU texture', () => {
  const h = slotHarness();
  assert.equal(h.images.length, 0);
  assert.equal(h.textures.length, 0);
  assert.equal(h.slot.aspect, 1.5);
  h.slot.load();
  h.slot.load();
  assert.equal(h.images.length, 1, 'one request per pending slot');
  h.images[0].onload();
  assert.equal(h.slot.loaded, true);
  assert.equal(h.slot.aspect, 1.5, 'scaled-image rounding does not move the layout');
  assert.equal(h.textures.length, 1);
});

test('offscreen release removes GPU and decoded-image references and supports reload', () => {
  const h = slotHarness();
  h.slot.load();
  h.images[0].onload();
  h.slot.release();
  assert.equal(h.deleted.length, 1);
  assert.equal(h.slot.texture, null);
  assert.equal(h.textures[0].image, undefined);
  assert.equal(h.textures[0].store.image, null);
  assert.equal(h.slot.loaded, false);
  assert.equal(h.slot.ready, 0);
  h.slot.load();
  h.images[1].onload();
  assert.equal(h.slot.loaded, true);
  assert.equal(h.textures.length, 2);
});

test('canceled requests cannot create textures or report a stale loading error', () => {
  const h = slotHarness();
  h.slot.load();
  const onload = h.images[0].onload, onerror = h.images[0].onerror;
  h.slot.release();
  assert.equal(h.images[0].src, '');
  assert.equal(h.images[0].onload, null);
  onload();
  onerror();
  assert.equal(h.textures.length, 0);
  assert.equal(h.errors.length, 0);
});

test('unknown dimensions keep the previous natural-image measurement behavior', () => {
  const h = slotHarness({ src: '/old-caller.webp' });
  assert.equal(h.slot.aspect, 0.8);
  h.slot.load();
  h.images[0].onload();
  assert.equal(h.slot.aspect, 749 / 500);
});

test('an actual image error reaches the existing fallback exactly once', () => {
  const h = slotHarness();
  h.slot.load();
  h.images[0].onerror();
  h.slot.load();
  assert.equal(h.slot.failed, true);
  assert.equal(h.errors.length, 1);
  assert.equal(h.images.length, 1);
});
