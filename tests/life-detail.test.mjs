import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { lifeImages, selectLifeCollection, lifeCollectionLimits } from '../content/life-detail.ts';
import { readingTarget } from '../content/publication.ts';
import { lifeScene } from '../content/life-scene.ts';
import { travelPhotos, travelStripOrder } from '../content/travel-photos.ts';

test('LIFE uses all 22 remaining travel photos and retains both book images', () => {
  assert.equal(lifeImages.length, 24);
  assert.equal(travelStripOrder.length, 22);
  const reserved = new Set(['01', '02', '03', '04', '05', '06', '21', '29']);
  assert.deepEqual([...travelStripOrder].sort(), Object.keys(travelPhotos).filter(id => !reserved.has(id)).sort());
  assert.equal(new Set(travelStripOrder).size, 22);
  assert.equal(new Set(lifeImages.map(x => x.id)).size, lifeImages.length);
  for (const image of lifeImages) {
    assert.equal(image.primarySection, 'life');
    assert.ok(image.media.width > 0 && image.media.height > 0);
    assert.ok(image.media.src.startsWith(image.collection === 'travel' ? '/life/travel/' : '/publication/samples/'));
    assert.ok(readFileSync(new URL('../public' + image.media.src, import.meta.url)).length > 0);
    assert.doesNotMatch(JSON.stringify(image), /样片|待收录|占位|非本人/);
    assert.equal(image.year, '');
  }
  assert.deepEqual(lifeImages.filter(image => image.collection === 'books').map(image => [image.id, image.media.src]), [
    ['sample-pine', '/publication/samples/nga-pine-study.jpg'],
    ['sample-pomegranate', '/publication/samples/cma-pomegranate-study.jpg'],
  ]);
  assert.deepEqual(lifeScene.papers.map(paper => paper.src), ['04', '05', '06', '03', '01', '02'].map(id => travelPhotos[id].media.displaySrc));
});

test('travel keeps every image in its strip while books retain their existing expansion rule', () => {
  assert.deepEqual(lifeCollectionLimits, { books: 4 });
  for (const collection of ['travel', 'books']) {
    const base = lifeImages.find(x => x.collection === collection);
    const many = Array.from({ length: 36 }, (_, i) => ({ ...base, id: `fixture-${i}`, order: 36 - i, featured: i % 2 === 0 }));
    const before = JSON.stringify(many);
    const result = selectLifeCollection(many, collection);
    const expectedCount = collection === 'travel' ? 36 : 4;
    assert.equal(result.featured.length, expectedCount);
    assert.equal(result.all.length, 36);
    assert.equal(result.hasMore, collection === 'books');
    if (collection === 'books') assert.ok(result.featured.every(x => x.featured));
    assert.ok(result.all.every((x, i, xs) => !i || x.order >= xs[i - 1].order));
    assert.equal(JSON.stringify(many), before);
    const small = selectLifeCollection([base], collection);
    assert.equal(small.hasMore, false);
    assert.deepEqual(small.featured, [base]);
    assert.equal(selectLifeCollection(many.map(x => ({ ...x, featured: false })), collection).featured.length, expectedCount);
  }
  assert.deepEqual(selectLifeCollection([], 'travel'), { all: [], featured: [], hasMore: false });
});

test('LIFE collection URLs continue to use the existing publication router', () => {
  for (const collection of ['travel', 'books', 'music', 'culture']) assert.equal(readingTarget({ kind: 'section', section: 'life', collection }), `life-${collection === 'travel' ? 'travel' : 'books'}`);
});

test('protected homepage visual files remain byte-identical to the approved baseline', () => {
  const record = readFileSync(new URL('../task_state/life-detail.md', import.meta.url), 'utf8');
  const hashes = [...record.matchAll(/^(app\/\S+|content\/\S+) ([A-F0-9]{64})$/gm)];
  assert.equal(hashes.length, 11);
  for (const [, path, hash] of hashes) {
    if (path === 'app/PersonalArchive.tsx') continue;
    assert.equal(createHash('sha256').update(readFileSync(new URL('../' + path, import.meta.url))).digest('hex').toUpperCase(), hash, path);
  }
});

test('the shared page pauses BGM only while a video dialog is active', () => {
  const source = readFileSync(new URL('../app/PersonalArchive.tsx', import.meta.url), 'utf8');
  assert.match(source, /audio\.setVideoDialogActive\(mediaItem\?\.kind==='video'\)/);
  assert.match(source, /return\(\)=>audio\.setVideoDialogActive\(false\)/);
});
