/**
 * Boot-time and runtime settings applied to the document root.
 *
 * The HTML overlay toggles its own `.hl-ui` classes. The scene reads these root classes so
 * the canvas honours the same preferences: reduced motion turns off snow and camera shake,
 * colourblind mode is available to any canvas code that needs it.
 */

import type { Settings } from '../../game/types';

/** Apply the persisted settings to `<html>` as class names. */
export function applyDocumentSettings(settings: Settings): void {
  const root = document.documentElement;
  root.classList.toggle('reduced-motion', settings.reducedMotion);
  root.classList.toggle('colourblind', settings.colourblind);
}

/** True when the document root carries the reduced-motion class. */
export function readReducedMotion(): boolean {
  return document.documentElement.classList.contains('reduced-motion');
}

/** True when the document root carries the colourblind class. */
export function readColourblind(): boolean {
  return document.documentElement.classList.contains('colourblind');
}
