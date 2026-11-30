// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeSnapshot } from '../../src/ui/fixtures';
import { callsOf, key, mount, must, tick, unmount } from './helpers';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  unmount();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('modal stack and focus management', () => {
  it('opens the pause dialog when paused and focuses its first control', () => {
    const { root } = mount({ snapshot: { paused: true } });
    const dialog = must<HTMLElement>(root, '.hl-modal[data-modal="pause"]');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Paused');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('resumes with Escape and closes the dialog', () => {
    const { controller, root } = mount({ snapshot: { paused: true } });
    key('Escape');
    expect(callsOf(controller, 'togglePause')).toHaveLength(1);
    expect(root.querySelector('.hl-modal')).toBeNull();
    expect(must<HTMLElement>(root, '.hl-modal-layer').hidden).toBe(true);
  });

  it('opens settings on top of pause and Escape pops only settings', () => {
    const { controller, root } = mount({ snapshot: { paused: true } });
    must<HTMLButtonElement>(root, '[data-action="settings"]').click();

    expect(root.querySelectorAll('.hl-modal')).toHaveLength(1);
    const settings = must<HTMLElement>(root, '.hl-modal[data-modal="settings"]');
    expect(settings.getAttribute('aria-label')).toBe('Settings');
    expect(callsOf(controller, 'togglePause')).toHaveLength(0);

    key('Escape');
    expect(callsOf(controller, 'togglePause')).toHaveLength(0);
    expect(root.querySelectorAll('.hl-modal')).toHaveLength(1);
    const pause = must<HTMLElement>(root, '.hl-modal[data-modal="pause"]');
    expect(pause).not.toBeNull();
    expect(document.activeElement?.getAttribute('data-action')).toBe('settings');

    key('Escape');
    expect(callsOf(controller, 'togglePause')).toHaveLength(1);
    expect(root.querySelector('.hl-modal')).toBeNull();
  });

  it('traps Tab inside the dialog', () => {
    const { root } = mount({ snapshot: { paused: true } });
    const dialog = must<HTMLElement>(root, '.hl-modal');
    const focusables = dialog.querySelectorAll<HTMLElement>('button, input, select');
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) throw new Error('modal has no focusable controls');

    last.focus();
    key('Tab');
    expect(document.activeElement).toBe(first);

    first.focus();
    key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('restores focus to the control that opened the modal', () => {
    const { controller, root } = mount();
    const pause = must<HTMLButtonElement>(root, '[data-action="pause"]');
    pause.focus();
    expect(document.activeElement).toBe(pause);

    controller.patch({ paused: true });
    tick();
    expect(root.querySelector('.hl-modal')).not.toBeNull();
    expect(document.activeElement).not.toBe(pause);
    expect(root.querySelector('.hl-modal')?.contains(document.activeElement)).toBe(true);

    key('Escape');
    expect(document.activeElement).toBe(pause);
  });

  it('shows defeat with the best run, and restart starts a new run', () => {
    const { controller, root } = mount({
      snapshot: makeSnapshot({
        phase: 'defeat',
        waveIndex: 12,
        windows: 0,
        best: { wave: 12, windows: 1 },
      }),
    });
    const dialog = must<HTMLElement>(root, '.hl-modal[data-modal="defeat"]');
    expect(dialog.textContent).toContain('Defeat');
    expect(dialog.textContent).toContain('Best run: wave 12, 1 windows lit.');

    must<HTMLButtonElement>(dialog, '[data-action="restart"]').click();
    expect(callsOf(controller, 'restart')).toHaveLength(1);
    expect(controller.snapshot().phase).toBe('build');
    expect(root.querySelector('.hl-modal')).toBeNull();
  });

  it('shows victory as dawn with restart and menu', () => {
    const { controller, root } = mount({
      snapshot: makeSnapshot({
        phase: 'victory',
        waveIndex: 20,
        windows: 7,
        best: { wave: 20, windows: 7 },
      }),
    });
    const dialog = must<HTMLElement>(root, '.hl-modal[data-modal="victory"]');
    expect(dialog.textContent).toContain('Dawn');
    expect(dialog.textContent).toContain('Best run: wave 20, 7 windows lit.');
    expect(dialog.querySelector('[data-action="menu"]')).not.toBeNull();

    must<HTMLButtonElement>(dialog, '[data-action="menu"]').click();
    expect(callsOf(controller, 'toMenu')).toHaveLength(1);
  });

  it('does not dismiss the end-of-run dialogs with Escape', () => {
    const { controller, root } = mount({
      snapshot: makeSnapshot({ phase: 'defeat', windows: 0 }),
    });
    key('Escape');
    expect(root.querySelector('.hl-modal[data-modal="defeat"]')).not.toBeNull();
    expect(controller.calls).toHaveLength(0);
  });

  it('settings sliders map 0..100 to 0..1 settings values', () => {
    const { controller, root } = mount({
      snapshot: { paused: true },
      settings: { masterVolume: 1 },
    });
    must<HTMLButtonElement>(root, '[data-action="settings"]').click();
    const slider = must<HTMLInputElement>(root, '.hl-modal input[type="range"]');
    expect(slider.value).toBe('100');
    slider.value = '35';
    slider.dispatchEvent(new Event('input'));
    expect(callsOf(controller, 'setSetting')).toEqual([['masterVolume', 0.35]]);
    expect(controller.settings.masterVolume).toBeCloseTo(0.35);
  });
});
