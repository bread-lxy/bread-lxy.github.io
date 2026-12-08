import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { travelPhotos, travelStripOrder } from '../content/travel-photos.ts';

const report = JSON.parse(await readFile(new URL('../docs/research/travel-photos.json', import.meta.url), 'utf8'));
const budgets = {
  small: { edge: 640, bytes: 120000 },
  mobile: { edge: 768, bytes: 180000 },
  desktop: { edge: 1280, bytes: 350000 },
  full: { edge: 2560, bytes: 1000000 },
};
const variants = report.records.flatMap(record => Object.entries(record.variants).map(([name, asset]) => ({ record, name, asset })));

test('travel photo configuration selects the matching small, mobile, desktop and full assets', () => {
  assert.equal(report.records.length, 30);
  assert.equal(new Set(report.records.map(record => record.id)).size, 30);
  assert.equal(variants.length, 110);
  assert.deepEqual(Object.keys(travelPhotos).sort(), report.records.map(record => record.id).sort());
  assert.deepEqual([...travelStripOrder], report.stripOrder);
  assert.deepEqual(report.homepageIds, ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(report.wallIds, ['02', '21', '29']);
  const animated = new Set([...report.wallIds, ...travelStripOrder]);
  for (const record of report.records) {
    const { media } = travelPhotos[record.id];
    const { small, mobile, desktop, full } = record.variants;
    assert.deepEqual(Object.keys(record.variants).sort(), (animated.has(record.id) ? ['small', 'mobile', 'desktop', 'full'] : ['small', 'full']).sort(), record.id);
    assert.equal(media.src, full.src, `${record.id}: viewer uses full image`);
    assert.equal(media.displaySrc, small.src, `${record.id}: page uses small image`);
    assert.equal(media.mobileSrc, (mobile || small).src, `${record.id}: mobile source`);
    assert.equal(media.textureSrc, (desktop || small).src, `${record.id}: desktop source`);
    assert.equal(media.width, full.width, record.id);
    assert.equal(media.height, full.height, record.id);
    assert.ok(media.alt.trim().length > 0, record.id);
    for (const variant of Object.values(record.variants)) {
      // Resizing may round one pixel; the original full-image proportions remain.
      assert.ok(Math.abs(variant.width * full.height - variant.height * full.width) <= full.width + full.height, `${record.id}: proportions preserved`);
    }
    if (mobile) {
      const edge = variant => Math.max(variant.width, variant.height);
      assert.ok(edge(small) <= edge(mobile) && edge(mobile) <= edge(desktop) && edge(desktop) <= edge(full), `${record.id}: resolution order`);
    }
  }
});

test('the public travel directory contains only the 110 declared WebP derivatives', async () => {
  const directory = new URL('../public/life/travel/', import.meta.url);
  const entries = await readdir(directory, { withFileTypes: true });
  assert.ok(entries.every(entry => entry.isFile() && entry.name.endsWith('.webp')));
  const declared = variants.map(({ record, name, asset }) => {
    assert.equal(asset.src, `/life/travel/travel-${record.id}-${name}.webp`);
    return `travel-${record.id}-${name}.webp`;
  });
  assert.equal(new Set(declared).size, 110);
  assert.deepEqual(entries.map(entry => entry.name).sort(), declared.sort());
  for (const record of report.records) assert.ok(!entries.some(entry => entry.name === record.source), `${record.id}: original is not public`);
});

test('every travel asset matches its dimensions and hash, respects its byte budget, and has no private metadata', async () => {
  for (const { record, name, asset } of variants) {
    const label = `${record.id}/${name}`;
    const data = await readFile(new URL('../public' + asset.src, import.meta.url));
    const metadata = await sharp(data).metadata();
    const budget = budgets[name];
    assert.ok(budget, label);
    assert.equal(metadata.format, 'webp', label);
    assert.equal(metadata.space, 'srgb', label);
    assert.equal(metadata.width, asset.width, label);
    assert.equal(metadata.height, asset.height, label);
    assert.ok(metadata.width > 0 && metadata.height > 0, label);
    assert.ok(Math.max(metadata.width, metadata.height) <= budget.edge, `${label}: pixel budget`);
    assert.ok(Math.max(metadata.width, metadata.height) <= Math.max(record.sourceWidth, record.sourceHeight), `${label}: no enlargement`);
    assert.equal(data.length, asset.bytes, label);
    assert.ok(data.length <= budget.bytes, `${label}: byte budget`);
    assert.equal(createHash('sha256').update(data).digest('hex'), asset.sha256, label);
    for (const field of ['exif', 'xmp', 'iptc', 'icc', 'orientation']) assert.equal(metadata[field], undefined, `${label}: ${field} removed`);
  }
});
