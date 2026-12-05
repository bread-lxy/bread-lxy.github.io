import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';
import test from 'node:test';
import {homeScenes} from '../content/home-scenes.ts';
import {items} from '../content/site.ts';
import {selectStudioVideos} from '../content/studio-media.ts';

test('Studio lobby shows two VIDEO stills and three small illustration files without loading a movie', async () => {
  const records = selectStudioVideos(items).slice(0, 2);
  assert.equal(records.length, 2);
  const posters = records.map(item => item.media?.poster);
  assert.equal(new Set(posters).size, 2);
  for (const poster of posters) {
    assert.ok(poster?.startsWith('/'), poster);
    assert.ok((await stat(new URL(`../public${poster}`, import.meta.url))).size > 1000, poster);
  }
  const artworks = items.filter(item => item.primarySection === 'studio' && item.kind === 'image');
  assert.ok(artworks.length >= 3);
  const thumbnails = artworks.slice(0, 3).map(item => item.media?.displaySrc);
  assert.equal(new Set(thumbnails).size, 3);
  for (const thumbnail of thumbnails) {
    assert.ok(thumbnail?.startsWith('/publication/artwork/'), thumbnail);
    const bytes = (await stat(new URL(`../public${thumbnail}`, import.meta.url))).size;
    assert.ok(bytes > 1000 && bytes < 100_000, `${thumbnail}: ${bytes} bytes`);
  }
  const wall = await readFile(new URL('../app/StudioLobbyWall.tsx', import.meta.url), 'utf8');
  assert.match(wall, /selectStudioVideos\(items\)/);
  assert.match(wall, /videos\[0\]/);
  assert.match(wall, /videos\[1\]/);
  assert.match(wall, /artworks\[slot\.artworkIndex\]/);
  assert.match(wall, /displaySrc/);
  assert.match(wall, /displaySrcSet/);
  assert.doesNotMatch(wall, /<video\b|autoPlay|autoplay/);
});

test('Studio lobby keeps the approved near-black palette and decorates only the Studio scene', async () => {
  assert.equal(homeScenes.studio.palette.ink.toLowerCase(), '#08090e');
  assert.equal(homeScenes.studio.palette.paper.toLowerCase(), '#e9e7ea');
  assert.equal(homeScenes.studio.palette.accent.toLowerCase(), '#b4bdd4');
  assert.equal(homeScenes.life.composition, 'paper-memories');
  const scene = await readFile(new URL('../app/AlbumScene.tsx', import.meta.url), 'utf8');
  assert.match(scene, /world==='studio'&&<StudioLobbyWall/);
  assert.doesNotMatch(scene, /studio-posters|poster-one|poster-two|poster-three/);
});
