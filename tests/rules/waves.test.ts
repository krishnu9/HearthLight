/**
 * A6: waves, phases and the game clock.
 *
 * Clear bonus with leaks, victory after the last wave, defeat at zero windows, no spawns
 * after defeat, prep auto-start, the early-call bonus, previews, 3x speed and frame-rate
 * independence.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  callWaveEarly,
  getPreview,
  loadSave,
  setSpeed,
  snapshot,
  startWave,
  stepRun,
} from '../../src/game/rules';
import { skipToWave, winWave } from '../../src/game/rules/debug';
import { earlyCallBonus } from '../../src/game/rules/world';
import type { EnemyDef, WaveDef } from '../../src/game/types';
import {
  advance,
  advanceUntil,
  eventsOfType,
  makeEnemy,
  makeRun,
  makeWave,
  singleLaneMap,
} from './fixtures';

beforeEach(() => {
  localStorage.clear();
});

const slowWalker = makeEnemy({ id: 'walker', hp: 10, speed: 10 });
const fastWalker = makeEnemy({ id: 'walker', hp: 10, speed: 2000 });

function wavesOf(count: number, bonus = 10): WaveDef[] {
  const waves: WaveDef[] = [];
  for (let index = 1; index <= count; index += 1) {
    waves.push(
      makeWave(index, [{ enemy: 'walker', count: 1, spacing: 0 }], bonus),
    );
  }
  return waves;
}

describe('A6 wave clear and economy', () => {
  it('awards the clear bonus even when the wave leaked', () => {
    const run = makeRun({
      enemies: [fastWalker],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 30),
        makeWave(2, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
      ],
    });
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'waveClear').length > 0,
      5,
    );
    const clear = eventsOfType(events, 'waveClear')[0];
    expect(clear?.waveIndex).toBe(1);
    expect(clear?.bonus).toBe(30);
    const state = snapshot(run);
    expect(state.gold).toBe(250);
    expect(state.windows).toBe(19);
    expect(state.phase).toBe('build');
    expect(state.waveIndex).toBe(2);
    expect(state.storyBeat).toBeNull();
    const leakIndex = events.findIndex((event) => event.type === 'leak');
    const clearIndex = events.findIndex((event) => event.type === 'waveClear');
    expect(leakIndex).toBeGreaterThanOrEqual(0);
    expect(clearIndex).toBeGreaterThan(leakIndex);
  });

  it('resets leakedThisWave when the next wave starts', () => {
    const run = makeRun({
      enemies: [fastWalker],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
        makeWave(2, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
      ],
    });
    startWave(run);
    advanceUntil(run, (all) => eventsOfType(all, 'waveClear').length > 0, 5);
    expect(snapshot(run).stats.leakedThisWave).toBe(1);
    startWave(run);
    stepRun(run, 1 / 120);
    expect(snapshot(run).stats.leakedThisWave).toBe(0);
  });
});

describe('A6 victory and defeat', () => {
  it('reaches victory after wave 20 and stops the clock', () => {
    const run = makeRun({
      enemies: [slowWalker],
      towers: [],
      waves: wavesOf(20),
    });
    expect(snapshot(run).totalWaves).toBe(20);
    skipToWave(run, 20);
    expect(snapshot(run).waveIndex).toBe(20);
    startWave(run);
    const events = winWave(run);
    const victory = eventsOfType(events, 'victory')[0];
    expect(victory?.waveIndex).toBe(20);
    const state = snapshot(run);
    expect(state.phase).toBe('victory');
    expect(state.best.wave).toBe(20);
    expect(state.best.windows).toBe(20);
    expect(loadSave().best).toEqual({ wave: 20, windows: 20 });
    expect(eventsOfType(events, 'waveClear')[0]?.bonus).toBe(10);
    expect(stepRun(run, 1)).toEqual([]);
  });

  it('enters defeat at zero windows and spawns nothing more', () => {
    const horned = makeEnemy({
      id: 'horned',
      hp: 100,
      speed: 100000,
      windowsCost: 20,
    });
    const run = makeRun({
      enemies: [horned, slowWalker],
      towers: [],
      waves: [
        makeWave(
          1,
          [
            { enemy: 'horned', count: 1, spacing: 0 },
            { enemy: 'walker', count: 3, spacing: 0.1, delay: 0.5 },
          ],
          0,
        ),
        makeWave(2, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
      ],
      map: singleLaneMap,
    });
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'defeat').length > 0,
      2,
    );
    const defeat = eventsOfType(events, 'defeat')[0];
    expect(defeat?.waveIndex).toBe(1);
    const state = snapshot(run);
    expect(state.phase).toBe('defeat');
    expect(state.windows).toBe(0);
    expect(state.stats.leaks).toBe(1);
    expect(state.best.wave).toBe(1);
    expect(state.message?.tone).toBe('warn');
    expect(getPreview(run)).toBeNull();
    expect(eventsOfType(events, 'spawn')).toHaveLength(1);
    advance(run, 1);
    expect(snapshot(run).enemies).toHaveLength(0);
    expect(stepRun(run, 1)).toEqual([]);
  });
});

describe('A6 prep clock and early call', () => {
  it('auto-starts the wave at zero prep with no bonus', () => {
    const run = makeRun({
      enemies: [slowWalker],
      towers: [],
      waves: [makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 0)],
    });
    advance(run, 19.8);
    expect(snapshot(run).phase).toBe('build');
    const events = advance(run, 0.3);
    expect(snapshot(run).phase).toBe('wave');
    expect(snapshot(run).gold).toBe(220);
    expect(eventsOfType(events, 'waveStart')).toHaveLength(1);
  });

  it('startWave awards no bonus', () => {
    const run = makeRun({
      enemies: [slowWalker],
      towers: [],
      waves: wavesOf(2),
    });
    advance(run, 1);
    expect(snapshot(run).gold).toBe(220);
    expect(startWave(run).ok).toBe(true);
    expect(snapshot(run).gold).toBe(220);
    const events = stepRun(run, 1 / 120);
    expect(eventsOfType(events, 'waveStart')).toHaveLength(1);
  });

  it('callWaveEarly pays 2 gold per second left, capped at 60', () => {
    expect(earlyCallBonus(19.5)).toBe(39);
    expect(earlyCallBonus(20)).toBe(40);
    expect(earlyCallBonus(30)).toBe(60);
    expect(earlyCallBonus(40)).toBe(60);
    expect(earlyCallBonus(0.4)).toBe(0);
    expect(earlyCallBonus(0)).toBe(0);

    const run = makeRun({
      enemies: [slowWalker],
      towers: [],
      waves: wavesOf(2),
    });
    advance(run, 0.25);
    expect(callWaveEarly(run).ok).toBe(true);
    expect(snapshot(run).phase).toBe('wave');
    expect(snapshot(run).gold).toBe(259);
    expect(snapshot(run).message?.text).toMatch(/early call/i);
    expect(callWaveEarly(run).ok).toBe(false);
  });

  it('callWaveEarly refuses when no wave data is loaded', () => {
    const run = makeRun({ enemies: [slowWalker], towers: [], waves: [] });
    expect(snapshot(run).totalWaves).toBe(0);
    const refused = callWaveEarly(run);
    expect(refused.ok).toBe(false);
    expect(refused.ok ? '' : refused.reason).toMatch(/no wave/i);
  });
});

describe('A6 preview', () => {
  const boss = makeEnemy({
    id: 'horned-hunter',
    hp: 5000,
    speed: 10,
    windowsCost: 5,
  });

  it('shows the next wave in build and the following wave during a wave', () => {
    const run = makeRun({
      enemies: [slowWalker, boss],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'walker', count: 2, spacing: 0 }], 0, 'Hounds'),
        makeWave(2, [{ enemy: 'horned-hunter', count: 1, spacing: 0 }], 0, 'Boss'),
      ],
    });
    const preview = getPreview(run);
    expect(preview?.index).toBe(1);
    expect(preview?.tag).toBe('Hounds');
    expect(preview?.boss).toBe(false);
    expect(preview?.groups[0]?.name).toBe('walker');
    startWave(run);
    const during = getPreview(run);
    expect(during?.index).toBe(2);
    expect(during?.boss).toBe(true);
    expect(during?.tag).toBe('Boss');
    expect(snapshot(run).preview?.index).toBe(2);
  });

  it('returns null on the last wave and after the run ends', () => {
    const run = makeRun({
      enemies: [slowWalker],
      towers: [],
      waves: wavesOf(2),
    });
    skipToWave(run, 2);
    startWave(run);
    expect(getPreview(run)).toBeNull();
    winWave(run);
    expect(getPreview(run)).toBeNull();
    expect(snapshot(run).phase).toBe('victory');
  });
});

describe('A6 speed and frame rate', () => {
  function spawnRun(): ReturnType<typeof makeRun> {
    return makeRun({
      enemies: [slowWalker],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'walker', count: 10, spacing: 0.5 }], 0),
        makeWave(2, [], 0),
      ],
    });
  }

  it('3x speed spawns the same count as 1x over the same game time', () => {
    const oneX = spawnRun();
    startWave(oneX);
    const eventsOneX = advance(oneX, 2);
    const threeX = spawnRun();
    setSpeed(threeX, 3);
    startWave(threeX);
    const eventsThreeX = advance(threeX, 2 / 3);
    const countOneX = eventsOfType(eventsOneX, 'spawn').length;
    const countThreeX = eventsOfType(eventsThreeX, 'spawn').length;
    expect(countOneX).toBeGreaterThanOrEqual(4);
    expect(countThreeX).toBe(countOneX);
  });

  it('spawns on the game clock, not the frame rate', () => {
    const fastFrames = spawnRun();
    startWave(fastFrames);
    const eventsFast = advance(fastFrames, 2, 1 / 120);
    const slowFrames = spawnRun();
    startWave(slowFrames);
    const eventsSlow = advance(slowFrames, 2, 1 / 30);
    expect(eventsOfType(eventsSlow, 'spawn').length).toBe(
      eventsOfType(eventsFast, 'spawn').length,
    );
    const progressFast = snapshot(fastFrames).enemies.map(
      (enemy) => enemy.progress,
    );
    const progressSlow = snapshot(slowFrames).enemies.map(
      (enemy) => enemy.progress,
    );
    expect(progressSlow).toHaveLength(progressFast.length);
    for (let i = 0; i < progressFast.length; i += 1) {
      expect(progressSlow[i]).toBeCloseTo(progressFast[i] ?? 0, 6);
    }
  });
});

describe('A6 spawner groups', () => {
  it('honours spacing inside a group and delay between groups', () => {
    const defs: EnemyDef[] = [slowWalker];
    const run = makeRun({
      enemies: defs,
      towers: [],
      waves: [
        makeWave(
          1,
          [
            { enemy: 'walker', count: 2, spacing: 1 },
            { enemy: 'walker', count: 1, spacing: 0, delay: 0.5 },
          ],
          0,
        ),
        makeWave(2, [], 0),
      ],
    });
    startWave(run);
    const timeline: number[] = [];
    let elapsed = 0;
    for (let tick = 0; tick < 240; tick += 1) {
      const events = stepRun(run, 1 / 120);
      elapsed += 1 / 120;
      if (eventsOfType(events, 'spawn').length > 0) {
        timeline.push(Math.round(elapsed * 100) / 100);
      }
    }
    expect(timeline).toHaveLength(3);
    expect(timeline[0]).toBeCloseTo(0.01, 1);
    expect(timeline[1]).toBeCloseTo(1, 1);
    expect(timeline[2]).toBeCloseTo(1.5, 1);
  });
});
