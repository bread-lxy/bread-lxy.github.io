import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { selectStudioVideos, studioFilmSamples } from '../content/studio-media.ts';
import { items } from '../content/site.ts';

test('studio video selection keeps the current demonstrations until real work exists', () => {
  assert.equal(selectStudioVideos([]), studioFilmSamples);
  assert.equal(selectStudioVideos([{ ...studioFilmSamples[0], primarySection: 'life' }]), studioFilmSamples);
});

test('studio video selection uses every real work in authored order', () => {
  const first = { ...studioFilmSamples[0], id: 'studio-video-01', slug: 'studio-video-01' };
  const second = { ...studioFilmSamples[1], id: 'studio-video-02', slug: 'studio-video-02' };
  const selected = selectStudioVideos([first, { ...first, primarySection: 'projects' }, second]);
  assert.deepEqual(selected.map(item => item.id), ['studio-video-01', 'studio-video-02']);
});

test('published VIDEO screens use all five supplied films in the chosen order', () => {
  const selected = selectStudioVideos(items);
  assert.deepEqual(selected.map(item => item.id), ['studio-video-drama', 'studio-video-alavox', 'studio-video-03', 'studio-video-04', 'studio-video-05']);
  assert.ok(selected.every(item => !item.id.startsWith('sample-')));
  assert.match(selected[0].title, /阿拉斯托的Drama/);
  assert.match(selected[1].title, /快点理理我嘛/);
  assert.deepEqual(selected.map(item => item.studioTvSlot), [0, 1, 3, 2, 7]);
});

test('video files have separate lightweight posters, preview and mobile versions', async () => {
  const selected = selectStudioVideos(items);
  assert.ok(selected[0].media?.previewSrc?.endsWith('.mp4'));
  assert.ok(selected.slice(1).every(item => item.media?.previewSrc === undefined));
  for (const item of selected) {
    for (const [field, maximum] of [['src', 30_000_000], ['mobileSrc', 10_000_000], ['poster', 300_000]]) {
      const url = item.media?.[field];
      assert.ok(url?.startsWith('/publication/videos/'), `${item.id} ${field}`);
      const bytes = (await stat(new URL(`../public${url}`, import.meta.url))).size;
      assert.ok(bytes > 1_000 && bytes < maximum, `${item.id} ${field}: ${bytes}`);
    }
  }
  const preview = selected[0].media?.previewSrc;
  const previewBytes = (await stat(new URL(`../public${preview}`, import.meta.url))).size;
  assert.ok(previewBytes > 1_000 && previewBytes < 500_000, `preview: ${previewBytes}`);
});
