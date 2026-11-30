/**
 * The overlay's documented text pairs must reach WCAG AA (4.5:1).
 * `docs/UI.md` quotes these numbers.
 */

import { describe, expect, it } from 'vitest';
import {
  TEXT_CONTRAST_PAIRS,
  contrastRatio,
  relativeLuminance,
} from '../../src/ui/tokens';

describe('overlay text contrast', () => {
  it.each(TEXT_CONTRAST_PAIRS.map((pair) => [pair.name, pair] as const))(
    '%s reaches 4.5:1',
    (_name, pair) => {
      expect(contrastRatio(pair.foreground, pair.background)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('computes the known extremes correctly', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
    expect(contrastRatio('#ffb3bd', '#1a2238')).toBeCloseTo(9.35, 1);
  });
});
