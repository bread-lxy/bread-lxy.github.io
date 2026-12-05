import test from 'node:test';
import assert from 'node:assert/strict';
import { items } from '../content/site.ts';
import { layoutStudioTvRecords } from '../app/studio-tv-layout.ts';

const currentVideos = items.filter(item => item.primarySection === 'studio' && item.kind === 'video');
const originalVideos = currentVideos.slice(0, 2);
const additional = (id, studioTvSlot) => ({ ...currentVideos[0], id, slug: id, studioTvSlot });

test('all five films occupy the authored TV screens', () => {
  const [first] = layoutStudioTvRecords(currentVideos);
  assert.equal(first.length, 9);
  assert.equal(first[0]?.id, 'studio-video-drama');
  assert.equal(first[1]?.id, 'studio-video-alavox');
  assert.equal(first[3]?.id, 'studio-video-03');
  assert.equal(first[2]?.id, 'studio-video-04');
  assert.equal(first[7]?.id, 'studio-video-05');
  assert.equal(first.filter(Boolean).length, 5);
});

test('three new films occupy the requested upper, upper-left, and lower-right screens', () => {
  const [first] = layoutStudioTvRecords([
    ...originalVideos,
    additional('lower-right', 7),
    additional('upper-left', 2),
    additional('upper', 3),
  ]);
  assert.equal(first[3]?.id, 'upper');
  assert.equal(first[2]?.id, 'upper-left');
  assert.equal(first[7]?.id, 'lower-right');
  assert.equal(first.filter(Boolean).length, 5);
  assert.deepEqual([4, 5, 6, 8].map(slot => first[slot]), [undefined, undefined, undefined, undefined]);
});

test('unassigned films fill free screens before a second cluster is created', () => {
  const assigned = [...originalVideos, additional('upper', 3), additional('upper-left', 2), additional('lower-right', 7)];
  const extras = Array.from({ length: 5 }, (_, index) => additional(`extra-${index}`, undefined));
  const [first, second] = layoutStudioTvRecords([...assigned, ...extras]);
  assert.deepEqual([4, 5, 6, 8].map(slot => first[slot]?.id), ['extra-0', 'extra-1', 'extra-2', 'extra-3']);
  assert.equal(second[0]?.id, 'extra-4');
  assert.equal(second.filter(Boolean).length, 1);
});

test('duplicate or malformed positions never discard a film', () => {
  const [first] = layoutStudioTvRecords([
    additional('first', 2),
    additional('duplicate', 2),
    additional('invalid', 11),
    additional('fractional', 3.5),
  ]);
  assert.equal(first[2]?.id, 'first');
  assert.deepEqual([0, 1, 3].map(slot => first[slot]?.id), ['duplicate', 'invalid', 'fractional']);
});
