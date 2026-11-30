/**
 * Overlay surface tokens and the WCAG contrast evidence for them.
 *
 * The UI palette grows out of `PALETTE` in `src/game/config.ts`. The canvas and the HTML
 * overlay share those values. The extra surface tokens below give the overlay readable
 * panels on top of the canvas. `docs/UI.md` records the measured ratios.
 */

import { PALETTE } from '../game/config';

/** Surface colours used only by the HTML overlay. */
export const UI_TOKENS = {
  /** Sidebar and panel surface. */
  panel: '#1a2238',
  /** Build-card surface. */
  card: '#202a42',
  /** Toast surface. */
  toast: '#121a2c',
  /** Danger text on a dark surface; `PALETTE.bloodEmber` is only 3.62:1 on `panel`. */
  emberText: '#ffb3bd',
  /** Danger surface for badges. */
  emberDeep: '#7c2030',
  /** Muted surface for the modal backdrop. */
  backdrop: 'rgba(7, 10, 18, 0.72)',
} as const;

/** One documented text/background pair. Both values are hex colours. */
export interface ContrastPair {
  name: string;
  foreground: string;
  background: string;
}

/**
 * Text pairs that carry gameplay information. Every pair must reach 4.5:1.
 * Decorative borders and non-text shapes are not listed.
 */
export const TEXT_CONTRAST_PAIRS: readonly ContrastPair[] = [
  { name: 'Primary text on panel', foreground: PALETTE.snow, background: UI_TOKENS.panel },
  { name: 'Primary text on card', foreground: PALETTE.snow, background: UI_TOKENS.card },
  { name: 'Secondary text on panel', foreground: PALETTE.snowShade, background: UI_TOKENS.panel },
  { name: 'Secondary text on card', foreground: PALETTE.snowShade, background: UI_TOKENS.card },
  { name: 'Gold value on panel', foreground: PALETTE.hearthAmber, background: UI_TOKENS.panel },
  { name: 'Gold value on card', foreground: PALETTE.hearthAmber, background: UI_TOKENS.card },
  { name: 'Danger text on panel', foreground: UI_TOKENS.emberText, background: UI_TOKENS.panel },
  { name: 'Danger text on card', foreground: UI_TOKENS.emberText, background: UI_TOKENS.card },
  { name: 'Frost accent on panel', foreground: PALETTE.frostCyan, background: UI_TOKENS.panel },
  { name: 'Focus ring on panel', foreground: PALETTE.lanternGold, background: UI_TOKENS.panel },
  { name: 'Ink on amber button', foreground: PALETTE.ink, background: PALETTE.hearthAmber },
  { name: 'Ink on lantern button', foreground: PALETTE.ink, background: PALETTE.lanternGold },
  { name: 'Primary text on toast', foreground: PALETTE.snow, background: UI_TOKENS.toast },
  { name: 'Primary text on danger badge', foreground: PALETTE.snow, background: UI_TOKENS.emberDeep },
  { name: 'Ink on snow text surface', foreground: PALETTE.ink, background: PALETTE.snow },
];

/** Channel luminance per WCAG 2.x. */
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance of a `#rrggbb` colour. */
export function relativeLuminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 0xff;
  const g = (value >> 8) & 0xff;
  const b = value & 0xff;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two `#rrggbb` colours, rounded to 2 decimals. */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return Math.round(ratio * 100) / 100;
}
