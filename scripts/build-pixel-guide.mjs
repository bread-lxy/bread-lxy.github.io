import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Export the generated four-column, two-row sheet to exact integer-sized cells.
// sharp handles PNG decoding, nearest-neighbour resampling, and palette encoding.
const source = new URL('../docs/assets/pixel-guide-source.png', import.meta.url);
const destination = new URL('../public/character/pixel-guide/', import.meta.url);
await mkdir(destination, { recursive: true });
const { width, height } = await sharp(fileURLToPath(source)).metadata();
const frames = [];
for (let index = 0; index < 8; index++) {
  const column = index % 4;
  const row = Math.floor(index / 4);
  const left = Math.round(column * width / 4);
  const top = Math.round(row * height / 2);
  const frame = await sharp(fileURLToPath(source))
    .extract({ left, top, width: Math.round((column + 1) * width / 4) - left, height: Math.round((row + 1) * height / 2) - top })
    .resize(32, 40, { fit: 'fill', kernel: 'nearest' })
    .png().toBuffer();
  frames.push({ input: frame, left: column * 32, top: row * 40 });
}
const { data, info } = await sharp({ create: { width: 128, height: 80, channels: 4, background: '#00000000' } })
  .composite(frames).raw().toBuffer({ resolveWithObject: true });
// Pixel sprites use fully opaque or fully transparent cells, avoiding alpha fringes.
for (let index = 0; index < data.length; index += 4) {
  if (data[index + 3] < 128) data.fill(0, index, index + 4);
  else data[index + 3] = 255;
}
await sharp(data, { raw: info }).png({ palette: true, colours: 32, dither: 0 })
  .toFile(fileURLToPath(new URL('sprite.png', destination)));
console.log('Exported 8 frames at 32 × 40 pixels.');
