/**
 * Development demo for the Hearthlight HTML overlay.
 *
 * Vite serves it at `/src/ui/demo.html`. It is not linked from `index.html` and it is not
 * part of the game build. A fake letterboxed canvas stands in for the Phaser canvas so the
 * overlay is measured against the same 1280x800 box.
 *
 * `?state=build|wave|boss|defeat|victory|empty|broke` selects a fixture.
 */

import {
  BOARD_ORIGIN,
  COLS,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  ROWS,
  TILE,
  cellToWorld,
  worldLanes,
} from '../game/config';
import { MAP } from '../game/data';
import { measureUi } from './demo-measure';
import type { GameSnapshot, TowerSnapshot, UIState } from '../game/types';
import {
  createMockServices,
  makeEnemySnapshot,
  makePreview,
  makeSnapshot,
  makeTowerSnapshot,
} from './fixtures';
import { mountUI } from './index';

type DemoState = 'build' | 'wave' | 'boss' | 'defeat' | 'victory' | 'empty' | 'broke';

const STATES: readonly DemoState[] = [
  'build',
  'wave',
  'boss',
  'defeat',
  'victory',
  'empty',
  'broke',
];

function readState(): DemoState {
  const raw = new URLSearchParams(window.location.search).get('state');
  return STATES.includes(raw as DemoState) ? (raw as DemoState) : 'build';
}

function keepers(): TowerSnapshot[] {
  return [
    makeTowerSnapshot({
      id: 'tower-1',
      typeId: 'lantern',
      name: 'Lantern Post',
      tier: 2,
      cell: { c: 5, r: 5 },
      range: 128,
      damage: 20,
      fireRate: 1.8,
      sellValue: 56,
      upgradeCost: 90,
      canUpgrade: true,
      kills: 14,
      targeting: 'first',
    }),
    makeTowerSnapshot({
      id: 'tower-2',
      typeId: 'cider',
      name: 'Cider Barrel',
      tier: 1,
      cell: { c: 8, r: 9 },
      range: 96,
      damage: 22,
      fireRate: 0.8,
      sellValue: 56,
      upgradeCost: 70,
      canUpgrade: true,
      kills: 9,
      targeting: 'closest',
    }),
    makeTowerSnapshot({
      id: 'tower-3',
      typeId: 'frost',
      name: 'Frost Bell',
      tier: 3,
      cell: { c: 13, r: 3 },
      range: 136,
      damage: 16,
      fireRate: 1.4,
      sellValue: 119,
      upgradeCost: null,
      canUpgrade: false,
      kills: 21,
      targeting: 'first',
    }),
  ];
}

interface DemoScenario {
  snapshot: GameSnapshot;
  ui: Partial<UIState>;
}

function scenario(state: DemoState): DemoScenario {
  const towers = keepers();
  const enemies = [
    makeEnemySnapshot({ id: 'e1', typeId: 'barghest', name: 'Barghest', x: 300, y: 245 }),
    makeEnemySnapshot({
      id: 'e2',
      typeId: 'night-rider',
      name: 'Night Rider',
      x: 520,
      y: 690,
      hp: 30,
      maxHp: 90,
      slowed: true,
    }),
    makeEnemySnapshot({
      id: 'e3',
      typeId: 'banshee',
      name: 'Banshee',
      x: 650,
      y: 300,
      flying: true,
    }),
    makeEnemySnapshot({ id: 'e4', typeId: 'barrow-knight', name: 'Barrow Knight', x: 780, y: 485 }),
    makeEnemySnapshot({ id: 'e5', typeId: 'goblin', name: 'Goblin', x: 840, y: 485, hp: 8, maxHp: 16 }),
    makeEnemySnapshot({ id: 'e6', typeId: 'goblin', name: 'Goblin', x: 890, y: 485, hp: 16, maxHp: 16 }),
    makeEnemySnapshot({ id: 'e7', typeId: 'barghest', name: 'Barghest', x: 200, y: 690, hp: 50, maxHp: 60 }),
  ];

  const stats = { kills: 34, leaks: 2, leakedThisWave: 1 };

  switch (state) {
    case 'wave':
      return {
        snapshot: makeSnapshot({
          phase: 'wave',
          waveIndex: 2,
          gold: 152,
          windows: 18,
          towers,
          enemies: enemies.slice(0, 6),
          stats,
          preview: makePreview(3, {
            groups: [
              { enemy: 'banshee', name: 'Banshee', count: 3, flying: true },
              { enemy: 'goblin', name: 'Goblin', count: 12, flying: false },
            ],
            tag: 'Flying swarm',
          }),
        }),
        ui: { selectedTowerId: 'tower-1' },
      };
    case 'boss':
      return {
        snapshot: makeSnapshot({
          waveIndex: 20,
          gold: 520,
          windows: 16,
          towers,
          stats,
          preview: makePreview(20, {
            groups: [
              { enemy: 'horned-hunter', name: 'The Horned Hunter', count: 1, flying: false },
              { enemy: 'banshee', name: 'Banshee', count: 6, flying: true },
              { enemy: 'night-rider', name: 'Night Rider', count: 5, flying: false },
            ],
            tag: 'The Hunt',
            boss: true,
          }),
        }),
        ui: {},
      };
    case 'defeat':
      return {
        snapshot: makeSnapshot({
          phase: 'defeat',
          waveIndex: 12,
          gold: 30,
          windows: 0,
          towers,
          enemies: [],
          stats: { kills: 120, leaks: 20, leakedThisWave: 3 },
          best: { wave: 12, windows: 1 },
          preview: null,
        }),
        ui: {},
      };
    case 'victory':
      return {
        snapshot: makeSnapshot({
          phase: 'victory',
          waveIndex: 20,
          gold: 260,
          windows: 7,
          towers,
          enemies: [],
          stats: { kills: 410, leaks: 13, leakedThisWave: 0 },
          best: { wave: 20, windows: 7 },
          storyBeat: null,
          preview: null,
        }),
        ui: {},
      };
    case 'empty':
      return {
        snapshot: makeSnapshot({
          waveIndex: 1,
          gold: 220,
          windows: 20,
          towers: [],
          enemies: [],
          preview: makePreview(1, {
            groups: [{ enemy: 'barghest', name: 'Barghest', count: 8, flying: false }],
            tag: 'Hounds',
          }),
        }),
        ui: {},
      };
    case 'broke':
      return {
        snapshot: makeSnapshot({
          waveIndex: 5,
          gold: 25,
          windows: 12,
          towers: [],
          enemies: [],
          stats: { kills: 14, leaks: 8, leakedThisWave: 2 },
          preview: makePreview(5, {
            groups: [
              { enemy: 'night-rider', name: 'Night Rider', count: 5, flying: false },
              { enemy: 'banshee', name: 'Banshee', count: 2, flying: true },
            ],
            tag: 'Riders',
          }),
        }),
        ui: {},
      };
    case 'build':
    default:
      return {
        snapshot: makeSnapshot({
          waveIndex: 2,
          gold: 220,
          windows: 20,
          towers,
          enemies: [],
          stats,
          preview: makePreview(3, {
            groups: [
              { enemy: 'banshee', name: 'Banshee', count: 3, flying: true },
              { enemy: 'goblin', name: 'Goblin', count: 12, flying: false },
            ],
            tag: 'Flying swarm',
          }),
        }),
        ui: {},
      };
  }
}

// ---------------------------------------------------------------------------------------
// Board painter: a stand-in for PlayScene so the screenshots read as a real game.
// ---------------------------------------------------------------------------------------

function paintBoard(canvas: HTMLCanvasElement, snapshot: GameSnapshot): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = GAME_WIDTH;
  const height = GAME_HEIGHT;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PALETTE.nightIndigo;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = PALETTE.nightDeep;
  ctx.fillRect(0, 0, width, BOARD_ORIGIN.y);
  ctx.fillRect(BOARD_ORIGIN.x + COLS * TILE, BOARD_ORIGIN.y, width, height);

  const boardX = BOARD_ORIGIN.x;
  const boardY = BOARD_ORIGIN.y;
  const boardW = COLS * TILE;
  const boardH = ROWS * TILE;
  ctx.fillStyle = '#cadcf5';
  ctx.fillRect(boardX, boardY, boardW, boardH);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c += 1) {
    const x = Math.round(boardX + c * TILE) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, boardY);
    ctx.lineTo(x, boardY + boardH);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r += 1) {
    const y = Math.round(boardY + r * TILE) + 0.5;
    ctx.beginPath();
    ctx.moveTo(boardX, y);
    ctx.lineTo(boardX + boardW, y);
    ctx.stroke();
  }

  // Snow speckles, deterministic.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 260; i += 1) {
    const x = boardX + ((i * 97) % boardW);
    const y = boardY + ((i * 53) % boardH);
    ctx.fillRect(x, y, 2, 2);
  }

  for (const cell of MAP.blocked) {
    const centre = cellToWorld(cell);
    ctx.fillStyle = 'rgba(138, 147, 166, 0.35)';
    ctx.fillRect(centre.x - TILE / 2 + 3, centre.y - TILE / 2 + 3, TILE - 6, TILE - 6);
  }

  for (const lane of worldLanes(MAP)) {
    const accent = lane.id === 'north' ? PALETTE.hearthAmber : PALETTE.frostCyan;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3b4766';
    ctx.lineWidth = 26;
    ctx.beginPath();
    lane.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const villageCells = MAP.village.cells;
  let minC = Infinity;
  let minR = Infinity;
  let maxC = -Infinity;
  let maxR = -Infinity;
  for (const cell of villageCells) {
    minC = Math.min(minC, cell.c);
    minR = Math.min(minR, cell.r);
    maxC = Math.max(maxC, cell.c);
    maxR = Math.max(maxR, cell.r);
  }
  const villageLeft = boardX + minC * TILE;
  const villageTop = boardY + minR * TILE;
  const villageW = (maxC - minC + 1) * TILE;
  const villageH = (maxR - minR + 1) * TILE;
  ctx.fillStyle = PALETTE.mossGreen;
  ctx.fillRect(villageLeft, villageTop, villageW, villageH);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(villageLeft, villageTop, villageW, villageH);

  const windowCols = 5;
  const windowRows = 4;
  const cellW = villageW / windowCols;
  const cellH = villageH / windowRows;
  ctx.fillStyle = PALETTE.hearthAmber;
  for (let index = 0; index < windowCols * windowRows; index += 1) {
    const col = index % windowCols;
    const row = Math.floor(index / windowCols);
    if (index >= snapshot.windows && snapshot.phase !== 'build' && snapshot.phase !== 'wave') {
      ctx.fillStyle = PALETTE.windowDark;
    } else if (index >= snapshot.windows) {
      ctx.fillStyle = PALETTE.windowDark;
    } else {
      ctx.fillStyle = PALETTE.hearthAmber;
    }
    const w = cellW * 0.45;
    const h = cellH * 0.42;
    ctx.fillRect(
      villageLeft + col * cellW + (cellW - w) / 2,
      villageTop + row * cellH + (cellH - h) / 2,
      w,
      h,
    );
  }

  for (const tower of snapshot.towers) {
    const centre = cellToWorld(tower.cell);
    ctx.fillStyle = '#263149';
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.lanternGold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.hearthAmber;
    ctx.fillRect(centre.x - 6, centre.y - 10, 12, 16);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(tower.tier), centre.x, centre.y + 4);
  }

  for (const enemy of snapshot.enemies) {
    ctx.fillStyle = enemy.flying ? PALETTE.frostCyan : PALETTE.bloodEmber;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.flying ? 9 : 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const ratio = enemy.maxHp > 0 ? Math.max(0, enemy.hp / enemy.maxHp) : 0;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.75)';
    ctx.fillRect(enemy.x - 12, enemy.y - 18, 24, 4);
    ctx.fillStyle = PALETTE.snow;
    ctx.fillRect(enemy.x - 12, enemy.y - 18, 24 * ratio, 4);
  }

  ctx.strokeStyle = 'rgba(138, 147, 166, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
}

// ---------------------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------------------

const state = readState();
const scenarioData = scenario(state);
const controller = createMockServices({
  snapshot: scenarioData.snapshot,
  ui: scenarioData.ui,
  failures: {},
  probeAssets: true,
});

const canvas = document.querySelector<HTMLCanvasElement>('#game canvas');
if (canvas) paintBoard(canvas, controller.snapshot());

const root = document.getElementById('ui');
if (!root) throw new Error('demo: #ui is missing');
mountUI(root, controller.services);
measureUi(window, document);

if (new URLSearchParams(window.location.search).get('beat') === '1') {
  controller.patch({ storyBeat: 'Midnight. The Wild Hunt circles the gate.' });
}

// Deep link for the settings screenshot.
if (new URLSearchParams(window.location.search).get('open') === 'settings') {
  window.setTimeout(() => {
    controller.patch({ paused: true });
    window.setTimeout(() => {
      document.querySelector<HTMLElement>('[data-action="settings"]')?.click();
    }, 150);
  }, 120);
}

// ---------------------------------------------------------------------------------------
// Dev control strip
// ---------------------------------------------------------------------------------------

const controls = document.createElement('details');
controls.className = 'demo-controls';
const summary = document.createElement('summary');
summary.textContent = `Demo controls · ${state}`;
controls.append(summary);
const row = document.createElement('div');
row.className = 'demo-controls__row';
controls.append(row);

function control(label: string, onClick: () => void): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  row.append(button);
}

let toastIndex = 0;
const TOASTS: ReadonlyArray<{ text: string; tone: 'info' | 'warn' | 'good' }> = [
  { text: 'A new enemy joins the Hunt.', tone: 'info' },
  { text: 'Not enough gold for that tower.', tone: 'warn' },
  { text: 'Wave cleared. The square holds.', tone: 'good' },
];

control('Select tower', () => {
  if (controller.snapshot().towers.length === 0) {
    controller.patch({ towers: [makeTowerSnapshot()] });
  }
  controller.setUi({ selectedTowerId: controller.snapshot().towers[0]?.id ?? null });
});

control('Toggle placing', () => {
  const placing = controller.services.ui().placingType;
  controller.services.actions.selectTowerType(placing ? null : 'lantern');
});

control('Toast', () => {
  const entry = TOASTS[toastIndex % TOASTS.length];
  toastIndex += 1;
  if (entry) controller.patch({ message: { text: entry.text, tone: entry.tone } });
});

control('Pause', () => {
  controller.services.actions.togglePause();
});

control('Settings', () => {
  if (!controller.snapshot().paused) controller.services.actions.togglePause();
  window.setTimeout(() => {
    document.querySelector<HTMLElement>('[data-action="settings"]')?.click();
  }, 150);
});

if (new URLSearchParams(window.location.search).get('controls') !== '0') {
  document.body.append(controls);
}
