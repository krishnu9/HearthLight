// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTowerSnapshot } from '../../src/ui/fixtures';
import { callsOf, key, mount, must, unmount } from './helpers';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  unmount();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('overlay keyboard map', () => {
  it('arms tower types with 1-4 and ignores auto-repeat', () => {
    const { controller, root } = mount();
    key('1');
    expect(callsOf(controller, 'selectTowerType')).toEqual([['lantern']]);
    expect(must<HTMLElement>(root, '.hl-card[data-type="lantern"]').getAttribute('aria-pressed')).toBe(
      'true',
    );

    key('1', { repeat: true });
    expect(callsOf(controller, 'selectTowerType')).toHaveLength(1);

    key('4');
    expect(callsOf(controller, 'selectTowerType')).toEqual([['lantern'], ['spear']]);
  });

  it('supports a keyboard-only placement path with arrows and Enter', () => {
    const { controller, root } = mount();
    key('1');

    const cursor = must<HTMLElement>(root, '.hl-cell-cursor');
    expect(cursor.hidden).toBe(false);
    expect(cursor.dataset.cell).toBe('0,0');
    expect(cursor.classList.contains('is-invalid')).toBe(false);

    key('ArrowRight');
    key('ArrowDown');
    expect(cursor.dataset.cell).toBe('1,1');

    key('Enter');
    expect(callsOf(controller, 'placeAtCell')).toEqual([[{ c: 1, r: 1 }]]);
  });

  it('upgrades, cycles targeting and sells the selected tower', () => {
    const tower = makeTowerSnapshot();
    const { controller } = mount({
      snapshot: { towers: [tower] },
      ui: { selectedTowerId: tower.id },
    });

    key('u');
    expect(callsOf(controller, 'upgrade')).toEqual([[tower.id]]);

    key('t');
    key('t');
    expect(callsOf(controller, 'setTargeting')).toEqual([
      [tower.id, 'last'],
      [tower.id, 'closest'],
    ]);

    key('s');
    expect(callsOf(controller, 'sell')).toEqual([[tower.id]]);
  });

  it('starts a wave with Space during the build phase only', () => {
    const { controller } = mount();
    key(' ');
    expect(callsOf(controller, 'callWaveEarly')).toHaveLength(1);
    expect(callsOf(controller, 'startWave')).toHaveLength(0);

    key(' ');
    expect(callsOf(controller, 'callWaveEarly')).toHaveLength(1);
  });

  it('cancels placement with Escape before it pauses', () => {
    const { controller } = mount();
    key('1');
    key('Escape');
    expect(callsOf(controller, 'selectTowerType')).toEqual([['lantern'], [null]]);
    expect(callsOf(controller, 'togglePause')).toHaveLength(0);

    key('Escape');
    expect(callsOf(controller, 'togglePause')).toHaveLength(1);
  });

  it('ignores shortcuts while an input has focus', () => {
    const { controller } = mount();
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'f', bubbles: true, cancelable: true }),
    );
    expect(callsOf(controller, 'setSpeed')).toHaveLength(0);

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(callsOf(controller, 'togglePause')).toHaveLength(0);
  });

  it('ignores shortcuts with a modifier and while a modal is open', () => {
    const { controller } = mount({ snapshot: { paused: true } });
    key('f', { metaKey: true });
    key('u');
    key('1');
    expect(callsOf(controller, 'setSpeed')).toHaveLength(0);
    expect(callsOf(controller, 'upgrade')).toHaveLength(0);
    expect(callsOf(controller, 'selectTowerType')).toHaveLength(0);
  });

  it('asks the scene to cycle the selected tower with [ and ]', () => {
    const { root } = mount();
    const directions: number[] = [];
    root.addEventListener('hearthlight:cycle-tower', (event) => {
      directions.push((event as CustomEvent<{ direction: number }>).detail.direction);
    });

    key(']');
    key('[');
    expect(directions).toEqual([1, -1]);

    key(']', { repeat: true });
    key('[', { metaKey: true });
    expect(directions).toEqual([1, -1]);
  });

  it('ignores the cycle keys inside a modal or a text field', () => {
    const paused = mount({ snapshot: { paused: true } });
    const modalDirections: number[] = [];
    paused.root.addEventListener('hearthlight:cycle-tower', (event) => {
      modalDirections.push((event as CustomEvent<{ direction: number }>).detail.direction);
    });
    key(']');
    key('[');
    expect(modalDirections).toHaveLength(0);
    paused.controller.patch({ paused: false });
    paused.controller.setUi({ selectedTowerId: null });
    unmount();

    const { root } = mount();
    const directions: number[] = [];
    root.addEventListener('hearthlight:cycle-tower', (event) => {
      directions.push((event as CustomEvent<{ direction: number }>).detail.direction);
    });
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: ']', bubbles: true, cancelable: true }),
    );
    expect(directions).toHaveLength(0);
  });

  it('does not fire twice for one press', () => {
    const { controller } = mount();
    key('f');
    key('f', { repeat: true });
    expect(callsOf(controller, 'setSpeed')).toEqual([[2]]);
  });

  it('does not treat Space on a focused button as a wave shortcut', () => {
    const { controller, root } = mount();
    const pause = must<HTMLButtonElement>(root, '[data-action="pause"]');
    pause.focus();
    pause.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(callsOf(controller, 'callWaveEarly')).toHaveLength(0);
    expect(callsOf(controller, 'startWave')).toHaveLength(0);
  });

  it('rounds speed back to 1x after 3x', () => {
    const { controller } = mount();
    key('f');
    key('f');
    key('f');
    key('f');
    expect(callsOf(controller, 'setSpeed')).toEqual([[2], [3], [1], [2]]);
  });
});
