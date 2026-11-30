// A8 art evidence. Checks the 49-key manifest against the files on disk, runs the skill
// asset_report.py on every PNG with its exact expected size and --require-alpha, verifies the
// SVGs and contact sheet, and loads the dev gallery in the browser.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/assets.mjs
// (Run `npm run assets` before this to prove regeneration.)
import { spawnSync } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';
const ROOT = process.cwd();
const REPORT = `${ROOT}/.venv/bin/python`;
const SCRIPT = `${ROOT}/.claude/skills/create-game-assets/scripts/asset_report.py`;

const EXPECTED = [
  [/^tower\.[a-z]+\.t[123]$/, 48, 48],
  [/^enemy\.[a-z-]+$/, 32, 32],
  [/^portrait\.[a-z]+$/, 96, 96],
  [/^card\.[a-z-]+$/, 160, 96],
  [/^proj\.[a-z]+$/, 12, 12],
  [/^fx\.[a-z]+$/, 64, 64],
  [/^terrain\.[a-z]+$/, 32, 32],
  [/^village\.square$/, 128, 192],
  [/^ui\.[a-z]+$/, 32, 32],
  [/^backdrop\.snow$/, 1280, 800],
];

function expectedSize(key) {
  for (const [pattern, width, height] of EXPECTED) {
    if (pattern.test(key)) return { width, height, label: `${width}x${height}` };
  }
  return null;
}

const manifest = JSON.parse(await readFile(`${ROOT}/docs/asset-manifest.json`, 'utf8'));
const report = {
  manifestCount: manifest.length,
  uniqueKeys: new Set(manifest.map((entry) => entry.key)).size,
  statuses: [...new Set(manifest.map((entry) => entry.status))],
  licences: [...new Set(manifest.map((entry) => entry.licence))],
  generatedBy: [...new Set(manifest.map((entry) => entry.generatedBy))],
  anchors: [...new Set(manifest.map((entry) => entry.anchor))],
  groups: [],
  missingFiles: [],
  sizeMismatches: [],
  svgCount: 0,
  contactSheet: null,
  gallery: null,
  checks: {},
  errors: [],
};

function assert(condition, message) {
  if (!condition) {
    report.errors.push(message);
    throw new Error(`Assertion failed: ${message}`);
  }
}

// 1. Manifest vs files, dimensions, sources, expected sizes.
const groups = new Map();
for (const entry of manifest) {
  const expected = expectedSize(entry.key);
  assert(expected, `key "${entry.key}" has an expected size rule`);
  groups.set(expected.label, [...(groups.get(expected.label) ?? []), entry]);
  try {
    await stat(`${ROOT}/${entry.file}`);
    await stat(`${ROOT}/${entry.source}`);
  } catch {
    report.missingFiles.push(entry.key);
    continue;
  }
  const meta = await sharp(`${ROOT}/${entry.file}`).metadata();
  if (meta.width !== entry.width || meta.height !== entry.height) {
    report.sizeMismatches.push({ key: entry.key, manifest: `${entry.width}x${entry.height}`, actual: `${meta.width}x${meta.height}` });
  }
  assert(meta.width === expected.width && meta.height === expected.height, `${entry.key} is ${expected.label} (actual ${meta.width}x${meta.height})`);
  assert(meta.hasAlpha, `${entry.key} is RGBA`);
  assert(entry.status === 'checked', `${entry.key} manifest status is checked`);
  assert(entry.licence === 'procedural, this repository, Apache-2.0', `${entry.key} has the recorded licence`);
}
assert(report.missingFiles.length === 0, `every manifest file and SVG source exists (missing ${report.missingFiles.join(', ')})`);
assert(report.sizeMismatches.length === 0, 'manifest dimensions match the PNG files');
assert(report.manifestCount === 49 && report.uniqueKeys === 49, `49 unique manifest keys (got ${report.manifestCount}/${report.uniqueKeys})`);
assert(report.statuses.length === 1 && report.statuses[0] === 'checked', 'every manifest entry is checked');
assert(report.licences.length === 1, 'one licence string is recorded');
assert(report.generatedBy.length === 1 && report.generatedBy[0] === 'tools/assets/generate.mjs', 'one generator is recorded');

// 2. asset_report.py per expected size with --require-alpha.
for (const [label, entries] of [...groups.entries()].sort()) {
  const result = spawnSync(
    REPORT,
    [SCRIPT, '--expect-size', label, '--require-alpha', '--json', ...entries.map((entry) => entry.file)],
    { cwd: ROOT, encoding: 'utf8' },
  );
  let parsed = null;
  try {
    parsed = JSON.parse(result.stdout);
  } catch {
    parsed = null;
  }
  report.groups.push({
    size: label,
    files: entries.length,
    exit: result.status,
    ok: result.status === 0,
    stderr: result.stderr.trim().slice(0, 400),
    sample: Array.isArray(parsed) ? parsed[0] : parsed,
  });
  assert(result.status === 0, `asset_report.py passes the ${label} group (${entries.length} files, exit ${result.status}: ${result.stderr.trim()})`);
}

// 3. No stray runtime PNG or SVG outside the manifest.
const { readdir } = await import('node:fs/promises');
const rootFiles = (await readdir(`${ROOT}/assets`)).filter((name) => name.endsWith('.png'));
const manifestFiles = new Set(manifest.map((entry) => entry.file.split('/').pop()));
const uncovered = rootFiles.filter((name) => !manifestFiles.has(name));
report.rootPngCount = rootFiles.length;
assert(uncovered.length === 0, `every PNG is in the manifest (uncovered ${uncovered.join(', ')})`);
assert(rootFiles.length === 49, `49 PNGs on disk (got ${rootFiles.length})`);
const svgFiles = (await readdir(`${ROOT}/assets/svg`)).filter((name) => name.endsWith('.svg'));
report.svgCount = svgFiles.length;
assert(svgFiles.length === 49, `49 SVG sources on disk (got ${svgFiles.length})`);

// 4. Contact sheet.
const sheet = await sharp(`${ROOT}/docs/art-contact-sheet.png`).metadata();
report.contactSheet = { width: sheet.width, height: sheet.height, format: sheet.format };
assert(sheet.width > 0 && sheet.height > 0, 'the contact sheet exists and decodes');

// 5. Gallery page in the browser.
{
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const consoleErrors = [];
    const failed = [];
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', (error) => consoleErrors.push(String(error)));
    page.on('requestfailed', (request) => failed.push(`${request.url()} ${request.failure()?.errorText ?? ''}`));
    await page.goto(`${URL}tools/assets/gallery.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.game?.scene?.scenes?.length > 0 ?? false, null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1800);
    await mkdir(`${ROOT}/docs/screenshots`, { recursive: true });
    await page.screenshot({ path: `${ROOT}/docs/screenshots/qa-gallery.png` });
    const state = await page.evaluate(() => ({
      booted: Boolean(window.game?.isBooted),
      scenes: window.game?.scene?.scenes?.map((scene) => scene.scene.key) ?? [],
      active: window.game?.scene?.getScenes(true).map((scene) => scene.scene.key) ?? [],
      textures: Object.keys(window.game?.textures?.list ?? {}).length,
      canvas: Boolean(document.querySelector('#game canvas')),
    }));
    report.gallery = { ...state, consoleErrors, failed };
    assert(consoleErrors.length === 0, `the gallery has no console error (${consoleErrors.join(' | ')})`);
    assert(failed.length === 0, `the gallery has no failed request (${failed.join(' | ')})`);
    assert(state.canvas && state.textures > 40, `the gallery loads its textures (${state.textures})`);
    await context.close();
  } finally {
    await browser.close();
  }
}

report.checks.manifest49 = true;
report.checks.statusesChecked = true;
report.checks.assetReportAllGroups = true;
report.checks.expectedSizes = true;
report.checks.alphaChannel = true;
report.checks.svgSources = true;
report.checks.contactSheet = true;
report.checks.galleryLoads = true;
console.log(JSON.stringify(report, null, 2));
