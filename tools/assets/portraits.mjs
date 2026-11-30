/**
 * Keeper portraits: four 96 x 96 stained-glass medallions, anchor centre.
 *
 * Each portrait is a leaded roundel: a dark iron rim, six glass wedges in the keeper's
 * accent, and a bust clipped inside. No text. Names come from the UI overlay.
 */

import {
  PALETTE,
  TINT,
  circle,
  ellipse,
  glow,
  line,
  outline,
  pathEl,
  poly,
  rect,
  rrect,
  strokePath,
} from './lib.mjs';

function polar(cx, cy, r, degrees) {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

/** One stained-glass wedge from the centre to radius r. */
function wedge(cx, cy, r, a0, a1, fill, opacity) {
  const [x0, y0] = polar(cx, cy, 6, a0);
  const [xm, ym] = polar(cx, cy, r, (a0 + a1) / 2);
  const [x1, y1] = polar(cx, cy, r, a1);
  return poly(
    [
      [x0, y0],
      [xm, ym],
      [x1, y1],
    ],
    fill,
    `fill-opacity="${opacity}"`,
  );
}

/** The shared roundel: rim, glass, lead lines and a clipped bust. */
function medallion(accent, bust) {
  const parts = [];
  parts.push(circle(48, 48, 46, PALETTE.nightIndigo, outline(2)));
  parts.push(circle(48, 48, 43, TINT.stoneDark));
  for (let i = 0; i < 6; i += 1) {
    const a0 = i * 60;
    const a1 = a0 + 60;
    const fill = i % 2 === 0 ? accent : i % 3 === 0 ? PALETTE.ironGrey : PALETTE.snow;
    parts.push(wedge(48, 48, 42, a0, a1, fill, i % 2 === 0 ? 0.13 : 0.06));
  }
  for (let i = 0; i < 6; i += 1) {
    const [x0, y0] = polar(48, 48, 7, i * 60);
    const [x1, y1] = polar(48, 48, 41, i * 60);
    parts.push(line(x0, y0, x1, y1, TINT.outline, 1.1, 'stroke-opacity="0.8"'));
  }
  parts.push(circle(48, 48, 28, 'none', `stroke="${TINT.outline}" stroke-width="0.9" stroke-opacity="0.5"`));
  parts.push(
    `<defs><clipPath id="medallion"><circle cx="48" cy="48" r="41"/></clipPath></defs>` +
      `<g clip-path="url(#medallion)">${bust}</g>`,
  );
  parts.push(circle(48, 48, 41, 'none', `stroke="${PALETTE.ironGrey}" stroke-width="2.2"`));
  parts.push(circle(48, 48, 45.6, 'none', `stroke="${TINT.outline}" stroke-width="1"`));
  for (let i = 0; i < 8; i += 1) {
    const [sx, sy] = polar(48, 48, 44.2, i * 45 + 22.5);
    parts.push(circle(sx, sy, 1.5, PALETTE.ironGrey, outline(0.7)));
    parts.push(circle(sx, sy, 0.5, PALETTE.snowShade));
  }
  return parts.join('');
}

/** Wren, the lamplighter: deep hood and a lantern held low. */
function wren() {
  const parts = [];
  parts.push(glow(73, 63, 10, PALETTE.hearthAmber, 1));
  parts.push(
    pathEl('M20,92 C20,70 32,62 48,62 C64,62 76,70 76,92 Z', '#2b3350', outline(1.6)),
  );
  parts.push(
    pathEl(
      'M29,64 C29,38 37,28 48,28 C59,28 67,38 67,64 C60,58 36,58 29,64 Z',
      '#39435f',
      outline(1.6),
    ),
  );
  parts.push(
    pathEl(
      'M35,62 C35,42 40,34 48,34 C56,34 61,42 61,62 C56,57 40,57 35,62 Z',
      PALETTE.nightDeep,
      outline(1.2),
    ),
  );
  parts.push(ellipse(48, 48, 10, 12, TINT.skinWarm, outline(1.2)));
  parts.push(pathEl('M48,36 C56,38 58,46 56,56 C54,60 50,61 48,61 Z', TINT.smoke, 'fill-opacity="0.12"'));
  parts.push(ellipse(44, 47, 1.3, 1.6, TINT.outline));
  parts.push(ellipse(52, 47, 1.3, 1.6, TINT.outline));
  parts.push(circle(44.4, 46.5, 0.4, PALETTE.snow));
  parts.push(circle(52.4, 46.5, 0.4, PALETTE.snow));
  parts.push(strokePath('M40.5,43.5 C43,41.8 46,42 48,43', '#6d5b4b', 1.1));
  parts.push(strokePath('M48,43 C50,42 53,41.8 55.5,43.5', '#6d5b4b', 1.1));
  parts.push(strokePath('M48,48 L47.3,52 L49.4,52.6', '#b08a6c', 1));
  parts.push(strokePath('M45,56 C47,57.4 50,57.4 52,55.8', '#8c5c50', 1.1));
  parts.push(strokePath('M31,60 C34,52 38,44 43,40', PALETTE.snow, 1.2, 'stroke-opacity="0.5"'));
  // Arm and lantern.
  parts.push(strokePath('M70,80 C70,74 71,70 73,68', '#2b3350', 5));
  parts.push(circle(72.5, 66.5, 2.8, TINT.skinWarm, outline(1)));
  parts.push(line(73, 60, 73, 64, TINT.outline, 1.4));
  parts.push(rrect(68, 60, 10, 11, 1.5, PALETTE.lanternGold, outline(1.6)));
  parts.push(rect(70, 62, 6, 7, TINT.ember));
  parts.push(line(73, 60, 73, 71, TINT.outline, 1.1));
  parts.push(poly([[66, 60], [80, 60], [78, 56], [68, 56]], TINT.stoneDark, outline(1.2)));
  parts.push(circle(73, 54.8, 1.2, PALETTE.lanternGold, outline(0.8)));
  return medallion(PALETTE.hearthAmber, parts.join(''));
}

/** Osric, the innkeeper: broad coat, apron, tankard. */
function osric() {
  const parts = [];
  parts.push(glow(76, 64, 9, PALETTE.hearthAmber, 0.9));
  parts.push(
    pathEl('M14,92 C14,70 28,62 48,62 C68,62 82,70 82,92 Z', '#4a3b3f', outline(1.6)),
  );
  parts.push(
    pathEl('M34,92 L34,75 C34,71 62,71 62,75 L62,92 Z', PALETTE.snowShade, outline(1.3)),
  );
  parts.push(line(38, 66, 40, 73, TINT.brass, 1.4));
  parts.push(line(58, 66, 56, 73, TINT.brass, 1.4));
  parts.push(circle(35, 49, 2.6, TINT.skinWarm, outline(1)));
  parts.push(circle(61, 49, 2.6, TINT.skinWarm, outline(1)));
  parts.push(ellipse(48, 46, 12, 13, TINT.skinWarm, outline(1.3)));
  parts.push(pathEl('M35,40 C35,26 61,26 61,40 C55,34 41,34 35,40 Z', '#6b4a36', outline(1.2)));
  parts.push(
    pathEl(
      'M35,50 C35,68 42,74 48,74 C54,74 61,68 61,50 C57,60 39,60 35,50 Z',
      '#7a5a44',
      outline(1.2),
    ),
  );
  parts.push(strokePath('M40,58 C44,64 52,64 56,58', '#5e4232', 1));
  parts.push(ellipse(44, 45, 1.3, 1.6, TINT.outline));
  parts.push(ellipse(52, 45, 1.3, 1.6, TINT.outline));
  parts.push(strokePath('M40,41 C43,39 46,39.5 48,40.6', '#4d3526', 1.2));
  parts.push(strokePath('M48,40.6 C50,39.5 53,39 56,41', '#4d3526', 1.2));
  parts.push(strokePath('M48,46 L47.2,51 L49.6,51.6', '#b08a6c', 1));
  parts.push(strokePath('M44,55 C46.5,56.6 50,56.6 52.5,54.8', '#5e4232', 1.1));
  // Tankard.
  parts.push(strokePath('M72,80 C72,74 73,70 75,68', '#4a3b3f', 5));
  parts.push(circle(74, 67, 2.8, TINT.skinWarm, outline(1)));
  parts.push(rrect(70, 57, 12, 14, 1.6, TINT.brass, outline(1.5)));
  parts.push(strokePath('M82,61 C86,61 86,68 81,68', TINT.brassDark, 2.2));
  parts.push(rect(71.4, 63, 9.2, 2, TINT.woodDark));
  parts.push(circle(73, 57, 2, PALETTE.snow, outline(0.7)));
  parts.push(circle(76, 56, 2.4, PALETTE.snow, outline(0.7)));
  parts.push(circle(79, 57, 2, PALETTE.snow, outline(0.7)));
  return medallion(PALETTE.hearthAmber, parts.join(''));
}

/** Maren, the bell-ringer: moss shawl and a handbell wreathed in frost. */
function maren() {
  const parts = [];
  parts.push(glow(74, 60, 10, PALETTE.frostCyan, 1));
  parts.push(
    pathEl('M16,92 C16,68 30,60 48,60 C66,60 80,68 80,92 Z', '#446a44', outline(1.6)),
  );
  for (let i = 0; i < 7; i += 1) {
    const x = 22 + i * 8.7;
    parts.push(poly([[x, 90], [x + 4, 90], [x + 2, 94]], '#446a44', outline(0.8)));
  }
  parts.push(
    pathEl('M28,66 C34,58 62,58 68,66 C60,74 36,74 28,66 Z', '#5c8250', outline(1.2)),
  );
  parts.push(circle(35, 48, 2.4, TINT.skinCool, outline(1)));
  parts.push(circle(61, 48, 2.4, TINT.skinCool, outline(1)));
  parts.push(ellipse(48, 46, 11, 12, TINT.skinCool, outline(1.3)));
  parts.push(
    pathEl(
      'M35,41 C34,27 62,27 61,41 C58,34 38,34 35,41 Z',
      '#c9cfdc',
      outline(1.2),
    ),
  );
  parts.push(ellipse(33.5, 44, 2.6, 5, '#c9cfdc', outline(1)));
  parts.push(ellipse(62.5, 44, 2.6, 5, '#c9cfdc', outline(1)));
  parts.push(ellipse(44, 45, 1.3, 1.6, TINT.outline));
  parts.push(ellipse(52, 45, 1.3, 1.6, TINT.outline));
  parts.push(strokePath('M40,41 C43,39 46,39.5 48,40.6', '#8a8f9c', 1.1));
  parts.push(strokePath('M48,40.6 C50,39.5 53,39 56,41', '#8a8f9c', 1.1));
  parts.push(strokePath('M48,46 L47.3,51 L49.5,51.5', '#b4937a', 1));
  parts.push(strokePath('M44,55 C46.5,56.4 50,56.4 52,54.8', '#8c5c50', 1.1));
  parts.push(line(30, 60, 34, 68, PALETTE.snowShade, 1.2, 'stroke-opacity="0.6"'));
  // Handbell: a flared bell with a visible clapper, tilted in her grip.
  parts.push(strokePath('M69,82 C69,74 71,66 74,60', '#446a44', 5));
  parts.push(
    `<g transform="rotate(-12 72 64)">` +
      rrect(70, 50.5, 4, 7, 1.2, TINT.brass, outline(1)) +
      pathEl('M63,58 C63,66 60,69 59,74 L85,74 C84,69 81,66 81,58 Z', TINT.brass, outline(1.5)) +
      rect(58.5, 72.6, 27, 2.2, TINT.brassDark, outline(0.8)) +
      line(59.5, 74.2, 84.5, 74.2, PALETTE.frostCyan, 0.9, 'stroke-opacity="0.85"') +
      strokePath('M65,60 C64.5,65 63.5,68 62.5,71', PALETTE.snow, 1, 'stroke-opacity="0.55"') +
      `</g>`,
  );
  parts.push(line(72, 75, 72, 79, TINT.brassDark, 1.4));
  parts.push(circle(72, 80.4, 2, TINT.brassDark, outline(0.8)));
  parts.push(circle(77, 54, 3, TINT.skinCool, outline(1)));
  parts.push(circle(80.5, 62, 1.1, PALETTE.frostCyan, 'fill-opacity="0.9"'));
  parts.push(circle(62, 84, 1, PALETTE.frostCyan, 'fill-opacity="0.8"'));
  return medallion(PALETTE.frostCyan, parts.join(''));
}

/** Sir Aldous, retired knight: dented helm, plume, spear. */
function aldous() {
  const parts = [];
  parts.push(line(17, 94, 83, 23, TINT.outline, 4));
  parts.push(line(17, 94, 83, 23, TINT.silverDark, 2));
  parts.push(poly([[83, 23], [80, 30], [86, 31], [88, 25]], TINT.silver, outline(1)));
  parts.push(
    pathEl('M14,92 C14,68 28,60 48,60 C68,60 82,68 82,92 Z', '#57617a', outline(1.6)),
  );
  parts.push(circle(20, 73, 7, TINT.ironDark, outline(1.3)));
  parts.push(circle(76, 73, 7, TINT.ironDark, outline(1.3)));
  parts.push(pathEl('M38,92 L38,73 L58,73 L58,92 Z', PALETTE.bloodEmber, 'fill-opacity="0.8"'));
  parts.push(line(38, 80, 58, 80, TINT.brass, 1.4));
  parts.push(
    pathEl('M38,56 C38,67 44,71 48,71 C52,71 58,67 58,56 Z', '#b9bcc4', outline(1.2)),
  );
  parts.push(
    pathEl('M33,32 C33,18 63,18 63,32 L64,56 L32,56 Z', '#7f8aa0', outline(1.6)),
  );
  parts.push(rect(34.5, 39.5, 27, 3, TINT.outline));
  parts.push(rect(46.5, 33, 3, 15, TINT.ironDark));
  parts.push(strokePath('M34.4,24 L38,27 L41,24.6', TINT.ironDark, 1.4));
  parts.push(strokePath('M35,35 C38,33 41,33 43,34', PALETTE.snow, 1.1, 'stroke-opacity="0.55"'));
  // Plume.
  parts.push(
    pathEl(
      'M46,22 C44,10 56,3 69,7 C61,8 52,13 50,23 Z',
      PALETTE.bloodEmber,
      outline(1.2),
    ),
  );
  parts.push(strokePath('M48,21 C52,14 58,10 64,8.5', TINT.ember, 1, 'stroke-opacity="0.8"'));
  parts.push(circle(48, 20, 2, TINT.brass, outline(1)));
  parts.push(strokePath('M36,30 C42,28 54,28 60,30', PALETTE.snow, 1.2, 'stroke-opacity="0.4"'));
  return medallion(TINT.silver, parts.join(''));
}

const DRAW = { wren, osric, maren, aldous };

/** Four keeper portraits, 96 x 96, anchor centre. */
export function portraitSpecs() {
  return ['wren', 'osric', 'maren', 'aldous'].map((id) => ({
    key: `portrait.${id}`,
    width: 96,
    height: 96,
    anchor: 'centre',
    body: DRAW[id](),
  }));
}
