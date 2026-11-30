// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FIXTURE_TOWERS,
  makePreview,
  makeSnapshot,
  makeTowerSnapshot,
} from '../../src/ui/fixtures';
import { callsOf, key, mount, must, tick, unmount } from './helpers';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  unmount();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('overlay rendering', () => {
  it('renders four build cards with portrait, cost and hotkey', () => {
    const { root } = mount();
    const cards = root.querySelectorAll<HTMLElement>('.hl-card');
    expect(cards).toHaveLength(4);

    const first = cards[0];
    expect(first?.textContent).toContain('Lantern Post');
    expect(first?.textContent).toContain('60');
    expect(first?.querySelector('.hl-kbd')?.textContent).toBe('1');
    expect(first?.querySelector('.hl-card__role')?.textContent).toContain('single-target');

    const last = cards[3];
    expect(last?.querySelector('.hl-kbd')?.textContent).toBe('4');
    expect(last?.querySelector('img')?.getAttribute('src')).toContain('portrait.aldous.png');
    expect(cards[0]?.querySelector('img')?.getAttribute('src')).toContain('portrait.wren.png');
  });

  it('renders 20 window marks and darkens the leaked windows', () => {
    const { root } = mount({ snapshot: { windows: 17 } });
    expect(root.querySelectorAll('.hl-window')).toHaveLength(20);
    expect(root.querySelectorAll('.hl-window.is-dark')).toHaveLength(3);
    expect(root.querySelectorAll('.hl-window.is-lit')).toHaveLength(17);
    expect(root.querySelector('.hl-windows__text')?.textContent).toBe('Windows lit 17/20');
    expect(root.querySelector('.hl-windows')?.getAttribute('aria-label')).toBe(
      'Windows lit: 17 of 20',
    );
    expect(root.querySelector('.hl-wave-counter__value')?.textContent).toBe('Wave 3 / 20');
  });

  it('marks unaffordable cards disabled, explains why, and does not arm them', () => {
    const { controller, root, toast } = mount({ snapshot: { gold: 10 } });
    const card = must<HTMLButtonElement>(root, '.hl-card');
    expect(card.getAttribute('aria-disabled')).toBe('true');
    expect(card.classList.contains('is-disabled')).toBe(true);
    expect(card.querySelector('.hl-card__reason')?.textContent).toContain(
      'Needs 60 gold; you have 10.',
    );

    card.click();
    expect(callsOf(controller, 'selectTowerType')).toHaveLength(0);
    expect(toast.textContent).toContain('Needs 60 gold');
    expect(toast.dataset.visible).toBe('true');
    expect(toast.dataset.tone).toBe('warn');
  });

  it('arms a tower card and reflects the pressed state', () => {
    const { controller, root } = mount();
    const card = must<HTMLButtonElement>(root, '.hl-card[data-type="lantern"]');
    card.click();

    expect(controller.calls[0]).toEqual({ name: 'selectTowerType', args: ['lantern'] });
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(card.classList.contains('is-armed')).toBe(true);
    expect(root.querySelector('.hl-build__hint')?.textContent).toContain('Placing Lantern Post');

    card.click();
    expect(callsOf(controller, 'selectTowerType')).toEqual([['lantern'], [null]]);
  });

  it('renders the tower panel and calls upgrade, targeting and sell', () => {
    const tower = makeTowerSnapshot({
      tier: 2,
      damage: 20,
      fireRate: 1.8,
      range: 128,
      upgradeCost: 90,
      canUpgrade: true,
      sellValue: 56,
      kills: 14,
    });
    const { controller, root } = mount({
      snapshot: { towers: [tower] },
      ui: { selectedTowerId: tower.id },
    });

    const panel = must<HTMLElement>(root, '.hl-tower');
    expect(panel.hidden).toBe(false);
    expect(panel.textContent).toContain('Lantern Post');
    expect(panel.textContent).toContain('Tier II');
    expect(panel.textContent).toContain('Kept by Wren');
    expect(panel.textContent).toContain('“I will set the lantern where the road turns.”');

    const statValues = panel.querySelectorAll('.hl-stat dd');
    expect(statValues[0]?.textContent).toBe('20');
    expect(statValues[1]?.textContent).toBe('36');
    expect(statValues[2]?.textContent).toBe('128 px');
    expect(statValues[3]?.textContent).toBe('14');

    const targeting = must<HTMLSelectElement>(panel, 'select');
    targeting.value = 'strongest';
    targeting.dispatchEvent(new Event('change'));
    expect(callsOf(controller, 'setTargeting')).toEqual([[tower.id, 'strongest']]);

    must<HTMLButtonElement>(panel, '[data-action="upgrade"]').click();
    expect(callsOf(controller, 'upgrade')).toEqual([[tower.id]]);

    must<HTMLButtonElement>(panel, '[data-action="sell"]').click();
    expect(callsOf(controller, 'sell')).toEqual([[tower.id]]);
  });

  it('shows a refused action reason in the toast and clears it after 2.5 s', () => {
    const tower = makeTowerSnapshot();
    const { root, toast } = mount({
      snapshot: { towers: [tower] },
      ui: { selectedTowerId: tower.id },
      failures: { upgrade: 'Not enough gold for that upgrade.' },
    });

    must<HTMLButtonElement>(root, '[data-action="upgrade"]').click();
    expect(toast.textContent).toBe('Not enough gold for that upgrade.');
    expect(toast.dataset.visible).toBe('true');
    expect(toast.dataset.tone).toBe('warn');

    vi.advanceTimersByTime(2600);
    expect(toast.dataset.visible).toBe('false');
  });

  it('shows snapshot messages and keeper voice lines without stealing focus', () => {
    const tower = makeTowerSnapshot();
    const { controller, root, toast } = mount({ snapshot: { towers: [tower] } });
    const previous = document.activeElement;
    controller.patch({ message: { text: 'Wave cleared.', tone: 'good' } });
    tick();
    expect(toast.textContent).toBe('Wave cleared.');
    expect(toast.dataset.tone).toBe('good');
    expect(document.activeElement).toBe(previous);

    controller.patch({ towers: [...controller.snapshot().towers, makeTowerSnapshot({ id: 'tower-9', cell: { c: 9, r: 9 } })] });
    tick();
    expect(toast.textContent).toContain('Wren');
    expect(root.querySelector('.hl-tower__title')).not.toBeNull();
  });

  it('shows the next-wave preview, flying chip and new-enemy callout', () => {
    const { root } = mount({
      snapshot: {
        waveIndex: 2,
        preview: makePreview(3, {
          groups: [
            { enemy: 'banshee', name: 'Banshee', count: 3, flying: true },
            { enemy: 'goblin', name: 'Goblin', count: 12, flying: false },
          ],
          tag: 'Flying swarm',
        }),
      },
    });
    const wave = must<HTMLElement>(root, '.hl-wave');
    expect(wave.textContent).toContain('Next: wave 3');
    expect(wave.textContent).toContain('Flying swarm');
    expect(wave.textContent).toContain('Banshee ×3');
    expect(wave.textContent).toContain('Goblin ×12');
    expect(wave.querySelectorAll('.hl-icon--fly')).toHaveLength(1);
    expect(wave.querySelector('.hl-preview__new')?.textContent).toBe(
      'New this wave: Banshee, Goblin.',
    );
  });

  it('shows the boss badge and the boss chip icon', () => {
    const { root } = mount({
      snapshot: {
        waveIndex: 20,
        preview: makePreview(20, {
          groups: [
            { enemy: 'horned-hunter', name: 'The Horned Hunter', count: 1, flying: false },
            { enemy: 'banshee', name: 'Banshee', count: 6, flying: true },
          ],
          tag: 'The Hunt',
          boss: true,
        }),
      },
    });
    expect(root.querySelector('.hl-boss-badge')?.hasAttribute('hidden')).toBe(false);
    expect(root.querySelector('.hl-icon--boss')).not.toBeNull();
    expect(root.querySelector('.hl-wave')?.textContent).toContain('The Horned Hunter ×1');
  });

  it('switches between start wave and wave progress with the phase', () => {
    const { controller, root } = mount({ snapshot: { gold: 220 } });
    const start = must<HTMLButtonElement>(root, '[data-action="start-wave"]');
    expect(must<HTMLElement>(root, '.hl-wave__buttons').hidden).toBe(false);
    start.click();
    expect(callsOf(controller, 'startWave')).toHaveLength(1);

    expect(controller.snapshot().phase).toBe('wave');
    expect(must<HTMLElement>(root, '.hl-wave__buttons').hidden).toBe(true);
    expect(root.querySelector('.hl-wave__status')?.textContent).toContain('Wave 3 of 20');

    const early = root.querySelector('[data-action="call-early"]');
    expect(early).not.toBeNull();
  });

  it('never injects snapshot strings as markup', () => {
    const evil = '<img src=x onerror="window.__pwned=1"><b>owned</b>';
    const tower = makeTowerSnapshot({ id: 'mystery', typeId: 'mystery', name: evil });
    const { root, toast } = mount({
      snapshot: {
        towers: [tower],
        message: { text: evil, tone: 'info' },
        preview: makePreview(4, {
          groups: [{ enemy: 'banshee', name: evil, count: 2, flying: true }],
          tag: evil,
        }),
      },
      ui: { selectedTowerId: tower.id },
    });

    expect(toast.textContent).toBe(evil);
    expect(toast.querySelector('img')).toBeNull();
    expect(toast.querySelector('b')).toBeNull();
    expect(root.querySelector('.hl-tower__title')?.textContent).toContain(evil);
    expect(root.querySelector('.hl-tower__title b')).toBeNull();
    expect(root.querySelector('.hl-preview__groups')?.querySelector('img')).toBeNull();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it('opens the tower panel from the integration selection event and closes it locally', () => {
    const tower = makeTowerSnapshot();
    const { root } = mount({ snapshot: { towers: [tower] } });
    const panel = must<HTMLElement>(root, '.hl-tower');
    expect(panel.hidden).toBe(true);

    root.dispatchEvent(
      new CustomEvent('hearthlight:select-tower', { detail: { towerId: tower.id } }),
    );
    expect(panel.hidden).toBe(false);

    must<HTMLButtonElement>(panel, '[data-action="close-tower"]').click();
    expect(panel.hidden).toBe(true);
    tick();
    expect(panel.hidden).toBe(true);
  });

  it('adopts a selectedTowerId published by the host', () => {
    const tower = makeTowerSnapshot();
    const { controller, root } = mount({ snapshot: { towers: [tower] } });
    const panel = must<HTMLElement>(root, '.hl-tower');
    expect(panel.hidden).toBe(true);

    controller.setUi({ selectedTowerId: tower.id });
    tick();
    expect(panel.hidden).toBe(false);
  });

  it('reflows to the compact layout with tabs at 375 px', () => {
    Object.defineProperty(window, 'innerWidth', { value: 375, configurable: true });
    try {
      const { root, shell } = mount();
      expect(shell.dataset.layout).toBe('compact');
      expect(root.querySelectorAll('.hl-tab')).toHaveLength(3);
      expect(root.querySelectorAll('.hl-card')).toHaveLength(4);
      const tabs = root.querySelectorAll<HTMLButtonElement>('.hl-tab');
      tabs[2]?.click();
      expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
      expect(root.querySelector('.hl-wave')?.classList.contains('is-active')).toBe(true);
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    }
  });

  it('hides the HUD in the menu phase', () => {
    const { shell } = mount({ snapshot: makeSnapshot({ phase: 'menu' }) });
    expect(shell.hidden).toBe(true);
  });

  it('exposes the fixture catalog order as hotkeys 1-4', () => {
    expect(FIXTURE_TOWERS.map((tower) => tower.id)).toEqual([
      'lantern',
      'cider',
      'frost',
      'spear',
    ]);
  });

  it('cycles the game speed with the F key', () => {
    const { controller } = mount();
    key('f');
    expect(callsOf(controller, 'setSpeed')).toEqual([[2]]);
    key('f');
    key('f');
    expect(callsOf(controller, 'setSpeed')).toEqual([[2], [3], [1]]);
  });
});
