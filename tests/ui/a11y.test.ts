// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callsOf, mount, must, tick, unmount } from './helpers';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  unmount();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('overlay accessibility', () => {
  it('gives every icon button an accessible name', () => {
    const { root } = mount({ snapshot: { paused: true } });
    const iconButtons = root.querySelectorAll<HTMLButtonElement>('.hl-icon-btn');
    expect(iconButtons.length).toBeGreaterThan(0);
    for (const button of iconButtons) {
      expect(button.getAttribute('aria-label')).toBeTruthy();
    }
    expect(must<HTMLElement>(root, '[data-action="pause"]').getAttribute('aria-label')).toBe(
      'Resume',
    );
  });

  it('uses real buttons for cards and exposes armed state with aria-pressed', () => {
    const { root } = mount();
    const cards = root.querySelectorAll<HTMLElement>('.hl-card');
    for (const card of cards) {
      expect(card.tagName).toBe('BUTTON');
      expect(card.getAttribute('aria-pressed')).toBe('false');
      expect(card.getAttribute('aria-label')).toBeNull();
      expect(card.querySelector('.hl-kbd')?.textContent).toBeTruthy();
    }
  });

  it('labels the windows group and hides the decorative marks', () => {
    const { root } = mount({ snapshot: { windows: 19 } });
    const group = must<HTMLElement>(root, '.hl-windows');
    expect(group.getAttribute('role')).toBe('img');
    expect(group.getAttribute('aria-label')).toBe('Windows lit: 19 of 20');
    for (const mark of root.querySelectorAll('.hl-window')) {
      expect(mark.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('shows a tooltip for an unaffordable card on focus and hides it on blur', () => {
    const { root } = mount({ snapshot: { gold: 10 } });
    const card = must<HTMLButtonElement>(root, '.hl-card');
    const tooltip = must<HTMLElement>(root, '.hl-tooltip');
    card.focus();
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain('Needs 60 gold; you have 10.');
    card.blur();
    expect(tooltip.hidden).toBe(true);
  });

  it('exposes settings as pressed toggles and applies the accessibility classes', () => {
    const { controller, root, shell } = mount({
      snapshot: { paused: true },
      settings: { reducedMotion: true, colourblind: true },
    });
    expect(shell.classList.contains('reduced-motion')).toBe(true);
    expect(shell.classList.contains('colourblind')).toBe(true);

    must<HTMLButtonElement>(root, '[data-action="settings"]').click();
    const toggles = root.querySelectorAll<HTMLButtonElement>('.hl-toggle');
    expect(toggles).toHaveLength(3);
    for (const toggle of toggles) {
      expect(['true', 'false']).toContain(toggle.getAttribute('aria-pressed'));
    }

    const colourblind = must<HTMLButtonElement>(root, '[data-setting="colourblind"]');
    expect(colourblind.getAttribute('aria-pressed')).toBe('true');
    colourblind.click();
    expect(colourblind.getAttribute('aria-pressed')).toBe('false');
    expect(shell.classList.contains('colourblind')).toBe(false);
    expect(callsOf(controller, 'setSetting')).toContainEqual(['colourblind', false]);

    const reduced = must<HTMLButtonElement>(root, '[data-setting="reducedMotion"]');
    reduced.click();
    expect(reduced.getAttribute('aria-pressed')).toBe('false');
    expect(shell.classList.contains('reduced-motion')).toBe(false);
  });

  it('announces the story beat and lets the player dismiss it without blocking input', () => {
    const { root } = mount({ snapshot: { storyBeat: 'The square is lit.' } });
    const story = must<HTMLElement>(root, '.hl-story');
    expect(story.hidden).toBe(false);
    expect(story.getAttribute('role')).toBe('status');
    expect(story.textContent).toContain('The square is lit.');

    const dismiss = must<HTMLButtonElement>(root, '.hl-story__dismiss');
    expect(dismiss.getAttribute('aria-label')).toBe('Dismiss the story line');
    dismiss.click();
    expect(story.hidden).toBe(true);
  });

  it('keeps the toast as a polite live region', () => {
    const { controller, toast } = mount();
    controller.patch({ message: { text: 'Holding the gate.', tone: 'info' } });
    tick();
    expect(toast.getAttribute('role')).toBe('status');
    expect(toast.getAttribute('aria-live')).toBe('polite');
    expect(toast.textContent).toBe('Holding the gate.');
  });

  it('offers a tab list at compact width with selected state', () => {
    Object.defineProperty(window, 'innerWidth', { value: 375, configurable: true });
    try {
      const { root } = mount();
      const tablist = must<HTMLElement>(root, '.hl-tabs');
      expect(tablist.getAttribute('role')).toBe('tablist');
      const tabs = root.querySelectorAll<HTMLButtonElement>('.hl-tab');
      expect(tabs).toHaveLength(3);
      for (const tab of tabs) {
        expect(tab.getAttribute('role')).toBe('tab');
        expect(tab.getAttribute('aria-controls')).toBeTruthy();
      }
      expect(root.querySelectorAll('.hl-tab[aria-selected="true"]')).toHaveLength(1);
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    }
  });

  it('names the early-call button and the wave controls', () => {
    const { root } = mount();
    expect(must<HTMLElement>(root, '[data-action="start-wave"]').textContent).toBe('Start wave');
    const early = must<HTMLElement>(root, '[data-action="call-early"]');
    expect(early.textContent).toBe('Call early');
    expect(early.dataset.tooltip).toContain('up to 60 gold');
  });
});
