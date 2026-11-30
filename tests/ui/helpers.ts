/**
 * Shared test harness for the HTML overlay.
 *
 * The overlay is measured against a fake 1280x800 canvas so the desktop layout path is the
 * same one the game uses. Timers are faked by each test file so the 100 ms render poll and the
 * 2.5 s toast can be advanced deterministically.
 */

import { vi } from 'vitest';
import { mountUI } from '../../src/ui';
import { createMockServices } from '../../src/ui/fixtures';
import type { MockController, MockOptions } from '../../src/ui/fixtures';

let cleanup: (() => void) | null = null;

export interface Mounted {
  controller: MockController;
  root: HTMLElement;
  shell: HTMLElement;
  toast: HTMLElement;
}

/** Build the DOM, mount the overlay and return the handles a test needs. */
export function mount(options: MockOptions = {}): Mounted {
  document.body.innerHTML = `
    <div id="game"><canvas id="board" width="1280" height="800"></canvas></div>
    <div id="ui"></div>
    <div id="toast" role="status"></div>
  `;
  const root = document.getElementById('ui');
  const toast = document.getElementById('toast');
  if (!root || !toast) throw new Error('test harness: #ui or #toast missing');
  const controller = createMockServices(options);
  cleanup = mountUI(root, controller.services);
  const shell = root.querySelector<HTMLElement>('.hl-ui');
  if (!shell) throw new Error('test harness: overlay shell missing');
  return { controller, root, shell, toast };
}

/** Remove the overlay and its listeners. */
export function unmount(): void {
  cleanup?.();
  cleanup = null;
}

/** Dispatch a keydown on the document, as a browser does for a focused page. */
export function key(k: string, init: KeyboardEventInit = {}): void {
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
}

/** Advance the fake clock so the render poll runs. */
export function tick(ms = 110): void {
  vi.advanceTimersByTime(ms);
}

/** Query helper that fails loudly instead of returning null. */
export function must<T extends Element>(parent: ParentNode, selector: string): T {
  const node = parent.querySelector<T>(selector);
  if (!node) throw new Error(`missing element: ${selector}`);
  return node;
}

/** Count calls of one action. */
export function callsOf(controller: MockController, name: string): unknown[][] {
  return controller.calls.filter((call) => call.name === name).map((call) => call.args);
}
