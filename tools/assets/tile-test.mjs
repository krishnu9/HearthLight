/**
 * Tile seam check: composes `terrain.snow` and `terrain.path` at 3x3, at 1x and 3x, over
 * the night background. Writes `docs/screenshots/art-tiling.png`.
 *
 * Run: node tools/assets/tile-test.mjs
 */

import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'docs', 'screenshots', 'art-tiling.png');

async function repeat(path, scale) {
  const size = 32 * 3 * scale;
  const tile = await sharp(path)
    .resize(32 * scale, 32 * scale, { kernel: 'nearest' })
    .png()
    .toBuffer();
  const composites = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      composites.push({ input: tile, left: col * 32 * scale, top: row * 32 * scale });
    }
  }
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 13, g: 17, b: 32, alpha: 1 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer();
}

async function main() {
  await mkdir(dirname(OUT), { recursive: true });
  const snow1 = await repeat(join(ROOT, 'assets', 'terrain.snow.png'), 1);
  const path1 = await repeat(join(ROOT, 'assets', 'terrain.path.png'), 1);
  const snow3 = await repeat(join(ROOT, 'assets', 'terrain.snow.png'), 3);
  const path3 = await repeat(join(ROOT, 'assets', 'terrain.path.png'), 3);

  const width = 1000;
  const height = 420;
  await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 13, g: 17, b: 32, alpha: 1 },
    },
  })
    .composite([
      { input: snow1, left: 40, top: 60 },
      { input: path1, left: 180, top: 60 },
      { input: snow3, left: 340, top: 60 },
      { input: path3, left: 680, top: 60 },
    ])
    .png()
    .toFile(OUT);

  console.log(`Wrote ${OUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
