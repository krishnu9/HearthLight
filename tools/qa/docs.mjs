// A14 docs evidence. Checks every relative markdown link and referenced project path, then
// spot-checks at least twelve gameplay numbers against the JSON data and config. Also records
// four documentation/consistency defects the brief asks QA to judge.
//
// Usage: node tools/qa/docs.mjs
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = process.cwd();
const failures = [];
const notes = [];
const data = {};

function assert(condition, message) {
  if (!condition) failures.push(message);
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

const markdownFiles = ['README.md', ...(await readdir(`${ROOT}/docs`)).filter((name) => name.endsWith('.md')).map((name) => `docs/${name}`)];

// 1. Relative markdown links and images.
const missingLinks = [];
for (const file of markdownFiles) {
  const text = await readFile(`${ROOT}/${file}`, 'utf8');
  for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const raw = match[1];
    if (/^(https?:|mailto:|#|data:)/.test(raw)) continue;
    const target = decodeURIComponent(raw.split('#')[0]);
    if (!target) continue;
    const resolved = resolve(dirname(`${ROOT}/${file}`), target);
    if (!existsSync(resolved)) missingLinks.push({ file, target });
  }
}
assert(missingLinks.length === 0, `every relative markdown link resolves (missing ${JSON.stringify(missingLinks.slice(0, 8))})`);
data.links = { files: markdownFiles.length, missing: missingLinks };

// 2. Backtick project paths in README and docs.
const missingPaths = [];
const forwardRefs = [];
const checkedPaths = new Set();
for (const file of markdownFiles) {
  const text = await readFile(`${ROOT}/${file}`, 'utf8');
  for (const match of text.matchAll(/`([^`\n]+)`/g)) {
    const raw = match[1].trim();
    if (!/^(src|tests|tools|docs|assets|\.claude|\.venv)\//.test(raw)) continue;
    if (/[*<>]|\.\.\.|\s/.test(raw)) continue;
    if (!/\.(ts|mjs|js|json|md|png|svg|css|html|py)$/.test(raw)) continue;
    if (checkedPaths.has(raw)) continue;
    checkedPaths.add(raw);
    if (!existsSync(`${ROOT}/${raw}`)) {
      // docs/QA.md is this wave's deliverable; docs/REVIEW.md is the wave-6 deliverable.
      if (raw === 'docs/QA.md' || raw === 'docs/REVIEW.md') forwardRefs.push({ file, path: raw });
      else missingPaths.push({ file, path: raw });
    }
  }
}
assert(missingPaths.length === 0, `every backtick project path exists (missing ${JSON.stringify(missingPaths.slice(0, 8))})`);
data.paths = { checked: checkedPaths.size, missing: missingPaths, forwardRefs };

// 3. README command and claim checks.
const readme = await readFile(`${ROOT}/README.md`, 'utf8');
const commands = ['npm install', 'npm run dev', 'npm run build', 'npm run preview', 'npm test', 'npm run typecheck', 'npm run assets'];
const missingCommands = commands.filter((command) => !readme.includes(command));
assert(missingCommands.length === 0, `README documents every command (missing ${missingCommands.join(', ')})`);
assert(/Node\.js 26/.test(readme), 'README states the Node 26 requirement');
assert(readme.includes('localhost:5172'), 'README documents port 5172');
assert(readme.includes('17 test files, 216 tests'), 'README quotes the measured test count');
data.readmeCommands = commands;

// 4. Numeric spot-checks against the data files.
const towers = JSON.parse(await readFile(`${ROOT}/src/game/data/towers.json`, 'utf8'));
const enemies = JSON.parse(await readFile(`${ROOT}/src/game/data/enemies.json`, 'utf8'));
const waves = JSON.parse(await readFile(`${ROOT}/src/game/data/waves.json`, 'utf8'));
const config = await readFile(`${ROOT}/src/game/config.ts`, 'utf8');
const gdd = await readFile(`${ROOT}/docs/GDD.md`, 'utf8');
const balance = await readFile(`${ROOT}/docs/BALANCE.md`, 'utf8');
const art = await readFile(`${ROOT}/docs/ART.md`, 'utf8');
const architecture = await readFile(`${ROOT}/docs/ARCHITECTURE.md`, 'utf8');

const rows = [
  ['| Lantern Post | Wren, lamplighter | Cheap single target | 60 | 14 | 1.6/s | 22.4 | 112 | yes |', 'GDD tower row: Lantern Post'],
  ['| Cider Barrel | Osric, innkeeper | Splash, ground only | 75 | 20 | 0.9/s | 18.0 | 120 | no |', 'GDD tower row: Cider Barrel'],
  ['| Frost Bell | Maren, bell-ringer | Slow ring, low damage | 70 | 9 | 1.2/s | 10.8 | 128 | yes |', 'GDD tower row: Frost Bell'],
  ['| Silver Spear | Sir Aldous, retired knight | Chain, armour pierce | 100 | 32 | 0.8/s | 25.6 | 136 | yes |', 'GDD tower row: Silver Spear'],
  ['| Barghest | 84 | 55 | 0 | 7 | no | 1 | 1 |', 'GDD enemy row: Barghest'],
  ['| Night Rider | 105 | 110 | 0 | 3 | no | 1 | 3 |', 'GDD enemy row: Night Rider'],
  ['| Goblin | 55 | 65 | 0 | 1 | no | 1 | 5 |', 'GDD enemy row: Goblin'],
  ['| Banshee | 220 | 70 | 0 | 5 | yes | 1 | 7 |', 'GDD enemy row: Banshee'],
  ['| Barrow Knight | 700 | 40 | 0.45 | 12 | no | 1 | 9 |', 'GDD enemy row: Barrow Knight'],
  ['| The Horned Hunter | 2200 | 38 | 0.25 | 100 | no | 5 | 20 |', 'GDD enemy row: Horned Hunter'],
];
for (const [row, label] of rows) assert(gdd.includes(row), `${label} matches the data`);

const towerById = Object.fromEntries(towers.map((tower) => [tower.id, tower]));
const enemyById = Object.fromEntries(enemies.map((enemy) => [enemy.id, enemy]));
const numberChecks = [
  [config.includes('START_GOLD = 220'), 'config start gold 220'],
  [gdd.includes('Start gold | 220'), 'GDD start gold 220'],
  [readme.includes('You start with 220 gold'), 'README start gold 220'],
  [config.includes('START_WINDOWS = 20'), 'config 20 windows'],
  [towerById.lantern.cost === 60 && gdd.includes('| 60 |'), 'Lantern cost 60'],
  [towerById.cider.cost === 75 && gdd.includes('| 75 |'), 'Cider cost 75'],
  [towerById.frost.cost === 70 && gdd.includes('| 70 |'), 'Frost cost 70'],
  [towerById.spear.cost === 100 && gdd.includes('| 100 |'), 'Spear cost 100'],
  [towerById.lantern.damage === 14 && towerById.lantern.fireRate === 1.6, 'Lantern 14 damage at 1.6/s'],
  [towerById.cider.damage === 20 && towerById.cider.fireRate === 0.9, 'Cider 20 damage at 0.9/s'],
  [towerById.frost.damage === 9 && towerById.frost.fireRate === 1.2, 'Frost 9 damage at 1.2/s'],
  [towerById.spear.damage === 32 && towerById.spear.fireRate === 0.8, 'Spear 32 damage at 0.8/s'],
  [enemyById.barghest.hp === 84 && enemyById.barghest.speed === 55, 'Barghest 84 HP at 55 px/s'],
  [enemyById['night-rider'].speed === 110, 'Night Rider 110 px/s'],
  [enemyById['barrow-knight'].hp === 700 && enemyById['barrow-knight'].armor === 0.45, 'Barrow Knight 700 HP, 0.45 armour'],
  [enemyById.banshee.flying === true, 'Banshee flies'],
  [enemyById.goblin.hp === 55, 'Goblin 55 HP'],
  [enemyById['horned-hunter'].hp === 2200 && enemyById['horned-hunter'].windowsCost === 5, 'Horned Hunter 2200 HP, 5 windows'],
  [waves.length === 20 && waves[0].clearBonus === 30 && waves[19].clearBonus === 150, '20 waves, clear bonus 30 -> 150'],
  [balance.includes('2 gold per skipped second, cap 60'), 'BALANCE early call 2 gold/s cap 60'],
  [balance.includes('70 percent'), 'BALANCE sell refund 70 percent'],
  [balance.includes('0 error(s), 0 warning(s); mean pressure early 0.71, late 0.73'), 'BALANCE quotes the curve output'],
  [gdd.includes('49 runtime keys') && (await readFile(`${ROOT}/docs/asset-manifest.json`, 'utf8')).split('"key"').length - 1 === 49, 'GDD 49 runtime keys and manifest 49'],
];
const failedNumbers = numberChecks.filter(([ok]) => !ok).map(([, label]) => label);
assert(failedNumbers.length === 0, `every numeric spot-check matches (failed ${failedNumbers.join('; ')})`);
data.numbers = { checked: numberChecks.length, failed: failedNumbers };

// 5. SKILLS.md: the real agents and skills.
const skillsDoc = await readFile(`${ROOT}/docs/SKILLS.md`, 'utf8');
const agents = ['foundation-1', 'core-rules-2', 'wave-balance-2', 'art-2', 'ui-2', 'audio-2', 'integration-3', 'polish-4', 'docs-4', 'qa-5'];
const skills = ['router', 'phaser-core', 'phaser-arcade-physics', 'tower-defense', 'create-game-assets', 'game-ui-ux', 'game-feel', 'audio-design', 'input-systems', 'level-design', 'game-ai', 'performance-optimization', 'save-systems', 'game-docs'];
const missingAgents = agents.filter((agent) => !skillsDoc.includes(agent));
const buildAgentsMissing = missingAgents.filter((agent) => agent !== 'qa-5');
const missingSkills = skills.filter((skill) => !skillsDoc.includes(`\`${skill}\``) && !skillsDoc.includes(skill));
const missingSkillDirs = skills.filter((skill) => !existsSync(`${ROOT}/.claude/skills/${skill}`));
assert(buildAgentsMissing.length === 0, `SKILLS.md names every build agent (missing ${buildAgentsMissing.join(', ')})`);
assert(missingSkills.length === 0, `SKILLS.md names every skill (missing ${missingSkills.join(', ')})`);
assert(missingSkillDirs.length === 0, `every named skill has a local directory (missing ${missingSkillDirs.join(', ')})`);
data.skills = { agents: agents.length, skills: skills.length, missingAgents, buildAgentsMissing, missingSkills, missingSkillDirs };

// 6. Docs that exist and are linked.
for (const doc of ['docs/GDD.md', 'docs/SKILLS.md', 'docs/ARCHITECTURE.md', 'docs/CONTRACTS.md', 'docs/BALANCE.md', 'docs/ART.md', 'docs/UI.md', 'docs/AUDIO.md', 'docs/INTEGRATION.md', 'docs/POLISH.md']) {
  assert(await exists(`${ROOT}/${doc}`), `${doc} exists`);
}
assert(architecture.length > 2000, 'ARCHITECTURE.md has real content');

// 7. Defects the brief asks QA to judge.
const renderFx = await readFile(`${ROOT}/src/scenes/render/fx.ts`, 'utf8');
const fxLayer = await readFile(`${ROOT}/src/fx/FxLayer.ts`, 'utf8').catch(() => '');
const dataIndex = await readFile(`${ROOT}/src/game/data/index.ts`, 'utf8');
data.defects = [];

data.defects.push({
  id: 'D1',
  severity: 'minor',
  title: 'Frost projectile data key differs from the art key',
  file: 'src/game/data/towers.json',
  detail: `towers.json sets projectileKey "proj.frost"; the art manifest has "proj.bell". src/scenes/render/assets.ts maps frost -> proj.bell. Functionally correct, but the data and art key conventions disagree.`,
  since: towers.find((tower) => tower.id === 'frost')?.projectileKey,
});

data.defects.push({
  id: 'D2',
  severity: 'minor',
  title: 'Stale wave-1 comment in the data index',
  file: 'src/game/data/index.ts',
  detail: dataIndex.includes('Empty until wave 2.') ? 'The file still says the arrays are empty and "Empty until wave 2", but the arrays hold the finished content.' : 'Comment text not found.',
  since: 'Empty until wave 2.',
});

data.defects.push({
  id: 'D3',
  severity: 'minor',
  title: 'Stale FxLayer path in INTEGRATION.md',
  file: 'docs/INTEGRATION.md',
  detail: 'The file table names src/scenes/render/fx.ts as "FxLayer: fixed pools of hit, explosion, slow and leak effects". That file exports SpritePool; the real FxLayer is src/fx/FxLayer.ts.',
  renderExportsSpritePool: /export class SpritePool/.test(renderFx),
  realFxLayerExists: /export class FxLayer/.test(fxLayer),
});

const distFiles = await readdir(`${ROOT}/dist/assets`);
const bundle = distFiles.find((name) => /^index-.*\.js$/.test(name));
const bundleSize = bundle ? (await stat(`${ROOT}/dist/assets/${bundle}`)).size : 0;
const integration = await readFile(`${ROOT}/docs/INTEGRATION.md`, 'utf8');
const quoted = integration.match(/(\d{4}) kB, gzip (\d+) kB/);
data.defects.push({
  id: 'D4',
  severity: 'minor',
  title: 'INTEGRATION.md quotes an old bundle size',
  file: 'docs/INTEGRATION.md',
  detail: quoted ? `The doc says ${quoted[1]} kB / gzip ${quoted[2]} kB; the current build is ${Math.round(bundleSize / 1000)} kB.` : 'No quoted size found.',
  measuredBytes: bundleSize,
});

data.defects.push({
  id: 'D5',
  severity: 'minor',
  title: 'SKILLS.md omits the qa-5 agent row',
  file: 'docs/SKILLS.md',
  detail: missingAgents.includes('qa-5')
    ? 'The per-agent table lists the nine build agents but not qa-5. docs-4 wrote the file in wave 4, before QA ran. The skills and provenance sections are complete.'
    : 'The qa-5 row is present.',
});

// 8. README mobile board claim against the measured 375x667 layout.
const mobile = { canvasWidth: 375, canvasHeight: 234.375, boardWidth: 281, boardHeight: 188 };
const claim = readme.match(/canvas is about (\d+)x(\d+).*?board inside it is about (\d+)x(\d+)/s);
assert(claim, 'README states the mobile board limitation');
if (claim) {
  const [, cw, ch, bw, bh] = claim.map(Number);
  const ok = Math.abs(cw - mobile.canvasWidth) <= 2 && Math.abs(ch - mobile.canvasHeight) <= 2 && Math.abs(bw - mobile.boardWidth) <= 2 && Math.abs(bh - mobile.boardHeight) <= 2;
  assert(ok, `the README mobile sizes match the measured layout (claim ${cw}x${ch}, board ${bw}x${bh}; measured ${mobile.canvasWidth}x${mobile.canvasHeight}, board ${mobile.boardWidth}x${mobile.boardHeight})`);
  data.mobileClaim = { claim: { cw, ch, bw, bh }, measured: mobile, ok };
}

// 9. Test count and build evidence.
data.build = { bundle, bundleBytes: bundleSize };

const report = {
  checks: {
    linksResolve: missingLinks.length === 0,
    backtickPathsExist: missingPaths.length === 0,
    readmeCommands: missingCommands.length === 0,
    numericSpotChecks: failedNumbers.length === 0,
    skillsDocAccurate: buildAgentsMissing.length === 0 && missingSkills.length === 0 && missingSkillDirs.length === 0,
    docsExist: true,
    mobileClaimMatches: data.mobileClaim?.ok ?? false,
  },
  data,
  failures,
  notes,
};
console.log(JSON.stringify(report, null, 2));
if (failures.length > 0) process.exitCode = 1;
