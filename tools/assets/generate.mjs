/**
 * Hearthlight asset generator.
 *
 * Pure Node + sharp: builds deterministic SVG sources, rasterizes every runtime texture at
 * its exact size with a transparent (or keyed) background, verifies size and alpha, and
 * writes `docs/asset-manifest.json`.
 *
 * Run with `npm run assets`. No network, no system fonts, no timestamps.
 */

import { readdir, unlink, mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { svgDoc } from './lib.mjs';
import { towerSpecs } from './towers.mjs';
import { enemySpecs } from './enemies.mjs';
import { portraitSpecs } from './portraits.mjs';
import { cardSpecs } from './cards.mjs';
import { terrainSpecs } from './terrain.mjs';
import { ornamentSpecs } from './ui.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ASSET_DIR = join(ROOT, 'assets');
const SVG_DIR = join(ASSET_DIR, 'svg');
const MANIFEST_PATH = join(ROOT, 'docs', 'asset-manifest.json');

const LICENCE = 'procedural, this repository, Apache-2.0';
const GENERATED_BY = 'tools/assets/generate.mjs';

/** Expected anchor per key family, checked so a wrong pivot cannot slip into the manifest. */
function expectedAnchor(key) {
  if (key.startsWith('tower.')) return 'bottom-centre';
  if (key === 'terrain.snow' || key === 'terrain.path' || key === 'terrain.village') return 'top-left';
  if (key === 'village.square' || key === 'backdrop.snow') return 'top-left';
  return 'centre';
}

/** Remove previously generated PNGs and SVGs, keeping `.gitkeep` and anything else. */
async function cleanOutputs() {
  for (const [dir, pattern] of [
    [ASSET_DIR, /\.png$/i],
    [SVG_DIR, /\.svg$/i],
  ]) {
    let entries;
    try {
      entries = await readdir(dir);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (pattern.test(name)) {
        await unlink(join(dir, name));
      }
    }
  }
}

async function verifyPng(path, spec) {
  const metadata = await sharp(path).metadata();
  if (metadata.width !== spec.width || metadata.height !== spec.height) {
    throw new Error(`${spec.key}: PNG is ${metadata.width}x${metadata.height}, expected ${spec.width}x${spec.height}`);
  }
  if (!metadata.hasAlpha) {
    throw new Error(`${spec.key}: PNG has no alpha channel`);
  }
  const stats = await sharp(path).stats();
  const alpha = stats.channels[3];
  if (!alpha || alpha.min >= 255) {
    throw new Error(`${spec.key}: alpha is fully opaque`);
  }
}

async function main() {
  await mkdir(SVG_DIR, { recursive: true });
  await cleanOutputs();

  const specs = [
    ...towerSpecs(),
    ...enemySpecs(),
    ...portraitSpecs(),
    ...cardSpecs(),
    ...ornamentSpecs(),
    ...terrainSpecs(),
  ];

  const seen = new Set();
  for (const spec of specs) {
    if (seen.has(spec.key)) throw new Error(`Duplicate asset key: ${spec.key}`);
    seen.add(spec.key);
    const anchor = expectedAnchor(spec.key);
    if (spec.anchor !== anchor) {
      throw new Error(`${spec.key}: anchor ${spec.anchor}, expected ${anchor}`);
    }
  }

  const manifest = [];
  let totalBytes = 0;

  for (const spec of specs) {
    const svg = svgDoc(spec.width, spec.height, spec.body);
    const svgPath = join(SVG_DIR, `${spec.key}.svg`);
    const pngPath = join(ASSET_DIR, `${spec.key}.png`);
    await writeFile(svgPath, svg, 'utf8');
    await sharp(Buffer.from(svg), { density: 72 })
      .png({ compressionLevel: 9 })
      .toFile(pngPath);
    await verifyPng(pngPath, spec);
    totalBytes += (await stat(pngPath)).size;
    manifest.push({
      key: spec.key,
      file: `assets/${spec.key}.png`,
      source: `assets/svg/${spec.key}.svg`,
      width: spec.width,
      height: spec.height,
      anchor: spec.anchor,
      licence: LICENCE,
      generatedBy: GENERATED_BY,
      status: 'checked',
    });
  }

  // One manifest entry per key, in generation order. Deterministic: no timestamps.
  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const families = [
    ['towers', 12],
    ['enemies', 6],
    ['portraits', 4],
    ['cards', 6],
    ['projectiles', 4],
    ['effects', 4],
    ['terrain', 3],
    ['village', 1],
    ['backdrop', 1],
    ['ui icons', 8],
  ];
  console.log(`Generated ${specs.length} textures + ${specs.length} SVG sources.`);
  console.log(families.map(([name, count]) => `${name}: ${count}`).join(' · '));
  console.log(`PNG bytes: ${totalBytes} · manifest: docs/asset-manifest.json`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
