/**
 * Enemy family: six 32 x 32 sprites, anchor centre.
 *
 * Silhouette rule: each enemy must be identifiable as a black shape on snow. Bodies are
 * dark indigo with one bright accent (an ember eye, a frost glow, a moss rim). The card
 * family reuses the same markup at 2.1x, so an enemy and its card cannot drift apart.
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
  shadow,
  strokePath,
} from './lib.mjs';

/** Dark hound body. */
function barghest() {
  const body = '#262d46';
  const dark = '#1a2036';
  const parts = [];
  parts.push(shadow(17, 29.8, 10.5, 1.7, 0.3));
  parts.push(
    poly(
      [
        [7, 20],
        [3, 18.5],
        [2.5, 14],
        [5.5, 11.5],
        [6.5, 15],
        [9.5, 17.5],
      ],
      body,
      outline(1.5),
    ),
  );
  parts.push(poly([[9, 22], [8, 29], [10.5, 29], [11.5, 23]], dark, outline(1.3)));
  parts.push(poly([[12, 23], [12, 29], [14.5, 29], [14.5, 23]], body, outline(1.3)));
  parts.push(poly([[19, 23], [19, 29], [21.5, 29], [21.5, 23]], body, outline(1.3)));
  parts.push(poly([[23, 23], [23.5, 29], [26, 29], [25, 23]], dark, outline(1.3)));
  parts.push(
    pathEl(
      'M6.5,18.5 C10,15 18,14.5 24,16.5 L26,19.5 L24,24.5 L9,25.5 L6.5,22 Z',
      body,
      outline(1.6),
    ),
  );
  parts.push(strokePath('M8.5,17.6 C13,15 20,15.2 24,17', PALETTE.snowShade, 1.1, 'stroke-opacity="0.7"'));
  parts.push(poly([[22, 14], [22.8, 10.6], [24.8, 13.8]], body, outline(1.3)));
  parts.push(poly([[24.2, 13.6], [25.6, 10.8], [26.8, 14.2]], body, outline(1.3)));
  parts.push(
    pathEl(
      'M21.5,14.5 L28,16 L30,18.5 L28.5,21.5 L24,22.5 L21,20 Z',
      body,
      outline(1.6),
    ),
  );
  parts.push(poly([[27.5, 19.5], [30.6, 19.2], [30.3, 21]], dark, outline(1.2)));
  parts.push(circle(27.4, 18.2, 1.1, PALETTE.bloodEmber));
  parts.push(circle(27.7, 17.9, 0.35, PALETTE.lanternGold));
  parts.push(line(21.6, 15.4, 22.2, 21.8, PALETTE.ironGrey, 1.3));
  parts.push(circle(22, 19.6, 0.7, PALETTE.lanternGold));
  parts.push(poly([[28.6, 21.2], [29.6, 21.2], [29.1, 22.4]], PALETTE.snow));
  parts.push(line(11, 21, 14, 20.6, PALETTE.snowShade, 0.6, 'stroke-opacity="0.5"'));
  parts.push(line(15.5, 21.2, 18.5, 20.8, PALETTE.snowShade, 0.6, 'stroke-opacity="0.5"'));
  return parts.join('');
}

/** Horse and rider: fast, tall, cold blue. */
function nightRider() {
  const horse = '#2b3552';
  const parts = [];
  parts.push(shadow(16.5, 29.8, 11, 1.7, 0.3));
  // Cape behind the rider.
  parts.push(
    pathEl(
      'M13,8 C8,11 6,17 8,21 L11,20 C9.5,16 11,12 14.5,10 Z',
      '#2d3a58',
      outline(1.4),
    ),
  );
  parts.push(
    poly(
      [
        [6, 20],
        [2.5, 19],
        [2.5, 14.5],
        [6, 16],
        [8, 18.5],
      ],
      horse,
      outline(1.3),
    ),
  );
  parts.push(poly([[8, 22], [7.5, 29], [9.8, 29], [10.5, 23]], horse, outline(1.2)));
  parts.push(poly([[12, 23], [12, 29.5], [14.4, 29.5], [14.4, 23]], horse, outline(1.2)));
  parts.push(poly([[18.5, 23], [18.5, 29.5], [20.8, 29.5], [20.8, 23]], horse, outline(1.2)));
  parts.push(poly([[21.5, 23], [22.5, 29], [24.8, 29], [23.8, 23]], horse, outline(1.2)));
  parts.push(
    pathEl(
      'M5.5,18 C9,15 16,14.5 21,16.5 L24,19 L22.5,24 L8,24.5 L5.5,21 Z',
      horse,
      outline(1.6),
    ),
  );
  parts.push(strokePath('M7.5,17.2 C11,15.2 17,15.2 20.5,16.8', PALETTE.snowShade, 1, 'stroke-opacity="0.55"'));
  // Neck and head.
  parts.push(
    pathEl(
      'M20.5,16.5 L23.5,10.5 L26,9.5 L28.5,11 L28,14 L25.5,15.5 L23.5,18.5 Z',
      horse,
      outline(1.5),
    ),
  );
  parts.push(poly([[24, 10], [24.4, 7.6], [25.8, 9.6]], horse, outline(1.2)));
  parts.push(strokePath('M22.4,15 C23.2,12 24.2,10.6 25.6,10', PALETTE.frostCyan, 1, 'stroke-opacity="0.7"'));
  parts.push(circle(26.8, 12.1, 1, PALETTE.bloodEmber));
  parts.push(poly([[27.6, 13.6], [29, 13.2], [28.8, 14.4]], TINT.smoke));
  // Rider.
  parts.push(
    pathEl('M14,7 L20,7 L21.5,15 L13,15 Z', '#4a3b52', outline(1.4)),
  );
  parts.push(line(14.5, 9, 20.5, 9, PALETTE.frostCyan, 1.2, 'stroke-opacity="0.85"'));
  parts.push(line(20.5, 10, 23, 13, '#4a3b52', 1.6));
  parts.push(circle(17, 5.2, 2.5, TINT.skinCool, outline(1.2)));
  parts.push(
    pathEl('M14.2,6 C14.5,3 19.5,3 19.8,6 L19.4,7.2 C17,5.8 17,5.8 14.6,7.2 Z', '#2f3a58', outline(1)),
  );
  parts.push(circle(17.9, 5.2, 0.55, PALETTE.frostCyan));
  // Raised spear.
  parts.push(line(23.5, 3, 21.8, 17, TINT.outline, 1.8));
  parts.push(line(23.5, 3, 21.8, 17, TINT.silverDark, 0.9));
  parts.push(poly([[23.5, 1.5], [25.2, 4.2], [23.2, 5.4]], TINT.silver, outline(0.9)));
  return parts.join('');
}

/** Barrow Knight: broad armour, kite shield, raised sword. */
function barrowKnight() {
  const iron = '#6f7a90';
  const parts = [];
  parts.push(shadow(16, 29.8, 10.5, 1.8, 0.32));
  // Torn cape behind the left shoulder.
  parts.push(pathEl('M9.5,12 C6,18 6,26 8,29.5 L11.5,27.5 L10.5,22 Z', '#3a2b33', outline(1.1)));
  parts.push(rrect(9.5, 22.5, 5, 6.8, 1.2, TINT.ironDark, outline(1.4)));
  parts.push(rrect(17.5, 22.5, 5, 6.8, 1.2, TINT.ironDark, outline(1.4)));
  parts.push(rrect(9, 28.2, 6, 2.2, 1, TINT.outline));
  parts.push(rrect(17, 28.2, 6, 2.2, 1, TINT.outline));
  parts.push(pathEl('M9.5,11 L23,11 L22,24 L10.5,24 Z', iron, outline(1.6)));
  parts.push(poly([[13.5, 11], [19, 11], [18.4, 22.5], [14.4, 22.5]], PALETTE.bloodEmber, 'fill-opacity="0.72"'));
  parts.push(rect(10, 20.2, 12.5, 1.9, TINT.woodDark));
  parts.push(line(11, 15.5, 22, 15.5, TINT.ironDark, 0.9, 'stroke-opacity="0.7"'));
  parts.push(circle(9.5, 12.5, 3.5, TINT.ironDark, outline(1.4)));
  parts.push(circle(23, 12.5, 3.5, TINT.ironDark, outline(1.4)));
  // Raised sword arm.
  parts.push(line(21.5, 14, 25, 10.5, TINT.ironDark, 2.6));
  parts.push(poly([[25, 10.4], [27, 11], [30.6, 3.4], [29, 2.4]], TINT.silver, outline(1.2)));
  parts.push(line(23.2, 9.4, 28.2, 12, TINT.brass, 1.7));
  parts.push(line(23.8, 10.4, 25.2, 8.4, TINT.woodDark, 1.4));
  // Helm with a crest and a T-visor.
  parts.push(
    pathEl('M12,4.4 C13.2,1.8 18.8,1.8 20,4.4 L21,11.5 L11,11.5 Z', '#848fa6', outline(1.5)),
  );
  parts.push(rect(12.4, 6.8, 7.2, 1.6, TINT.outline));
  parts.push(line(12.6, 7.6, 19.4, 7.6, PALETTE.bloodEmber, 0.7, 'stroke-opacity="0.9"'));
  parts.push(rect(15.4, 8, 1.4, 3.2, TINT.ironDark, outline(0.4)));
  parts.push(poly([[15, 2.4], [16.3, 0.4], [17.7, 2.4]], PALETTE.bloodEmber, outline(0.9)));
  // Kite shield with a snow cross.
  parts.push(
    pathEl(
      'M3,12 L11,12 L11,20 C11,23.8 7.8,26.4 7,26.6 C6.2,26.4 3,23.8 3,20 Z',
      '#3a4358',
      outline(1.6),
    ),
  );
  parts.push(circle(7, 18.4, 2.1, TINT.stoneDark, outline(0.9)));
  parts.push(line(7, 13.4, 7, 22.6, PALETTE.snowShade, 1.1));
  parts.push(line(4.3, 18, 9.7, 18, PALETTE.snowShade, 1.1));
  return parts.join('');
}

/** Banshee: a floating, tattered spirit with a frost halo. */
function banshee() {
  const parts = [];
  parts.push(glow(16, 15, 10, PALETTE.frostCyan, 0.8));
  parts.push(
    pathEl(
      'M10,14 C10,7.5 13,3.5 16,3.5 C19,3.5 22,7.5 22,14 L24,20 L21.5,27.5 L18.5,22 L16,29.5 L13.5,22 L10.5,27 L8,20 Z',
      '#cfe0f5',
      `fill-opacity="0.94" ${outline(1.6)}`,
    ),
  );
  parts.push(
    pathEl(
      'M12,12.5 C12,6.5 14,5 16,5 C18,5 20,6.5 20,12.5 C18,14.5 14,14.5 12,12.5 Z',
      '#2a3350',
      outline(1.1),
    ),
  );
  parts.push(ellipse(16, 10, 2.5, 3, '#dfeaff', outline(1)));
  parts.push(ellipse(15, 9.6, 0.9, 1.2, TINT.smoke));
  parts.push(ellipse(17, 9.6, 0.9, 1.2, TINT.smoke));
  parts.push(ellipse(16, 12, 0.8, 1.2, TINT.smoke));
  parts.push(
    pathEl('M10.5,15.5 C7,16 4.5,18 3.5,20.5 L5.5,21.5 C6.5,19.5 8.5,18.5 11,18 Z', '#dce8f8', `fill-opacity="0.85" ${outline(1.2)}`),
  );
  parts.push(
    pathEl('M21.5,15.5 C25,16 27.5,18 28.5,20.5 L26.5,21.5 C25.5,19.5 23.5,18.5 21,18 Z', '#dce8f8', `fill-opacity="0.85" ${outline(1.2)}`),
  );
  parts.push(strokePath('M11,14 C11,8.5 13,5 15.4,4.2', PALETTE.frostCyan, 1, 'stroke-opacity="0.9"'));
  parts.push(strokePath('M13.5,21 L15,25.5', PALETTE.frostCyan, 0.8, 'stroke-opacity="0.6"'));
  parts.push(strokePath('M18.5,21 L17,25.5', PALETTE.frostCyan, 0.8, 'stroke-opacity="0.6"'));
  return parts.join('');
}

/** Goblin: a small, hunched raider with a dagger. */
function goblin() {
  const moss = '#5b8a4a';
  const parts = [];
  parts.push(shadow(16, 29.5, 8, 1.6, 0.3));
  parts.push(rrect(11, 24, 4, 5.2, 1, moss, outline(1.2)));
  parts.push(rrect(17, 24, 4, 5.2, 1, moss, outline(1.2)));
  parts.push(
    pathEl('M10.5,17 C10.5,13.5 14,12 17,12.5 C20.5,12.5 23,14.5 22.5,18 L22,24 L11,24 Z', moss, outline(1.5)),
  );
  parts.push(poly([[11, 21.5], [22, 21.5], [21, 25], [12, 25]], '#5a4636', outline(1.1)));
  parts.push(circle(16.5, 10, 4.6, moss, outline(1.5)));
  parts.push(poly([[12.5, 9], [7, 8], [11.8, 12]], moss, outline(1.2)));
  parts.push(poly([[20.5, 9], [26, 8], [21.2, 12]], moss, outline(1.2)));
  parts.push(circle(14.8, 9.4, 0.9, PALETTE.lanternGold));
  parts.push(circle(18.2, 9.4, 0.9, PALETTE.lanternGold));
  parts.push(circle(14.8, 9.4, 0.35, TINT.outline));
  parts.push(circle(18.2, 9.4, 0.35, TINT.outline));
  parts.push(pathEl('M12,7 C12.5,3.5 21,3.5 22,7 Z', TINT.ironDark, outline(1.2)));
  parts.push(line(17, 3.2, 17, 5.6, PALETTE.ironGrey, 0.9));
  // Dagger arm.
  parts.push(pathEl('M20.5,16 L24,14.5 L25,16.5 L21.5,18 Z', moss, outline(1.1)));
  parts.push(poly([[24.5, 10.5], [26, 10], [29.5, 13.5], [27.5, 14.5]], TINT.silver, outline(1.1)));
  parts.push(line(23.4, 14.2, 26.4, 13.2, TINT.brass, 1.1));
  parts.push(line(13.2, 23.2, 15, 23.4, PALETTE.snowShade, 0.6, 'stroke-opacity="0.6"'));
  return parts.join('');
}

/** The Horned Hunter: antlered boss with a skull mask and tattered cloak. */
function hornedHunter() {
  const bone = '#cfc7b4';
  const parts = [];
  parts.push(glow(16, 12, 12, PALETTE.bloodEmber, 0.55));
  parts.push(shadow(16, 29.8, 11, 1.8, 0.34));
  const antlers =
    'M15,10 C15,6 13.5,3 11.5,1.5 M15,9.5 C13,7.5 9.5,6.5 6.5,7.5 ' +
    'M17,9.5 C18.5,6.5 21.5,5 24,5.5 M11.5,1.5 C10,0.8 8.8,1.2 8,2.2 ' +
    'M24,5.5 C25.5,4.5 27.5,4.5 29,5.2 M6.5,7.5 C5.5,8.5 5,9.8 5.2,11 ' +
    'M24,5.5 C25,7 25.6,8.4 25.8,10';
  parts.push(strokePath(antlers, TINT.outline, 3.4));
  parts.push(strokePath(antlers, bone, 1.8));
  // Cloak.
  parts.push(
    pathEl(
      'M11,16 C6,20 4.5,26 5.5,29.5 L10,27.5 L12,30 L16,27.5 L20,30 L22,27.5 L26.5,29.5 C27.5,26 26,20 21,16 Z',
      '#4a2233',
      outline(1.6),
    ),
  );
  parts.push(strokePath('M6.4,27.5 L9,28.8 M12.8,26.5 L13.4,29 M18.6,26.5 L19.8,29 M25.6,27.5 L23,28.8', PALETTE.bloodEmber, 0.9, 'stroke-opacity="0.9"'));
  parts.push(ellipse(11.5, 17.5, 3.4, 2.4, '#2c1520', outline(1)));
  parts.push(ellipse(20.5, 17.5, 3.4, 2.4, '#2c1520', outline(1)));
  // Skull mask.
  parts.push(
    pathEl('M11.5,9 L20.5,9 L21.5,15 L18.5,18.5 L13.5,18 L11,14.5 Z', bone, outline(1.5)),
  );
  parts.push(ellipse(14.2, 12, 1.5, 1.8, PALETTE.bloodEmber));
  parts.push(ellipse(17.8, 12, 1.5, 1.8, PALETTE.bloodEmber));
  parts.push(ellipse(14.2, 12, 0.55, 0.8, TINT.outline));
  parts.push(ellipse(17.8, 12, 0.55, 0.8, TINT.outline));
  parts.push(poly([[15.6, 14], [16.4, 14], [16, 15.6]], TINT.smoke));
  parts.push(line(13, 16.8, 19, 17.2, PALETTE.snow, 0.9));
  parts.push(line(13.6, 17.6, 18.4, 18, TINT.ironDark, 0.7));
  // Horn stubs at the skull sides.
  parts.push(poly([[11.2, 9.8], [9.6, 7.8], [12.4, 8.8]], bone, outline(1)));
  parts.push(poly([[20.8, 9.8], [22.4, 7.8], [19.6, 8.8]], bone, outline(1)));
  return parts.join('');
}

/** Stable order used by the manifest, the gallery and the cards. */
export const ENEMY_ORDER = [
  'barghest',
  'night-rider',
  'barrow-knight',
  'banshee',
  'goblin',
  'horned-hunter',
];

export const ENEMY_ART = {
  barghest: { body: barghest(), accent: PALETTE.bloodEmber },
  'night-rider': { body: nightRider(), accent: PALETTE.frostCyan },
  'barrow-knight': { body: barrowKnight(), accent: PALETTE.ironGrey },
  banshee: { body: banshee(), accent: PALETTE.frostCyan },
  goblin: { body: goblin(), accent: PALETTE.mossGreen },
  'horned-hunter': { body: hornedHunter(), accent: PALETTE.bloodEmber },
};

/** Six enemy textures, 32 x 32, anchor centre. */
export function enemySpecs() {
  return ENEMY_ORDER.map((id) => ({
    key: `enemy.${id}`,
    width: 32,
    height: 32,
    anchor: 'centre',
    body: ENEMY_ART[id].body,
  }));
}
