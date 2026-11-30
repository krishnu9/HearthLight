/**
 * Terrain, the village block and the backdrop.
 *
 * Terrain tiles are 32 x 32 and must repeat at 3x3 with no visible seam. Every patterned
 * element is aligned to the tile grid or clipped by it, so neighbouring copies join.
 *
 * The village block is 128 x 192 (4 x 6 cells) and carries exactly 20 window panes on a
 * 4 x 6 grid. The runtime can darken a pane by drawing over the documented rectangle.
 */

import {
  PALETTE,
  TINT,
  between,
  circle,
  ellipse,
  glow,
  line,
  outline,
  pathEl,
  poly,
  rect,
  rrect,
  seeded,
  strokePath,
} from './lib.mjs';

/**
 * Clip a full-bleed plate so exactly one corner pixel is not painted. `key` fills that
 * pixel with 254/255 alpha for opaque tiles (the QA gate wants an alpha channel), or
 * leaves it fully transparent for the backdrop and village (the canvas shows there).
 */
function plate(width, height, fill, inner, key = 'alpha254') {
  const clip =
    `<defs><clipPath id="plateClip">` +
    `<path d="M1,0 H${width} V${height} H0 V1 H1 Z"/></clipPath></defs>`;
  const body =
    clip +
    `<g clip-path="url(#plateClip)">` +
    rect(0, 0, width, height, fill) +
    inner +
    '</g>';
  if (key === 'none') {
    return body;
  }
  return body + rect(0, 0, 1, 1, fill, 'fill-opacity="0.996"');
}

function snowTile() {
  const drift1 =
    'M0,7 C5,5 11,9 16,7 C21,5 27,9 32,7 L32,13 C27,15 21,11 16,13 C11,15 5,11 0,13 Z';
  const drift2 =
    'M0,21 C6,19 10,23 16,21 C22,19 26,23 32,21 L32,26 C26,28 22,24 16,26 C10,28 6,24 0,26 Z';
  const inner =
    pathEl(drift1, '#cfe0f5', 'fill-opacity="0.55"') +
    pathEl(drift2, '#cfe0f5', 'fill-opacity="0.38"') +
    ellipse(9, 16.5, 4, 1.6, '#c6d6f2', 'fill-opacity="0.35"') +
    ellipse(24, 28, 5, 1.3, '#c6d6f2', 'fill-opacity="0.3"') +
    circle(7, 9, 0.9, PALETTE.snow, 'fill-opacity="0.85"') +
    circle(21, 13, 1.1, PALETTE.snow, 'fill-opacity="0.8"') +
    circle(12, 25, 0.9, PALETTE.snow, 'fill-opacity="0.7"') +
    circle(27, 22, 0.8, PALETTE.snow, 'fill-opacity="0.75"') +
    circle(4.5, 19.5, 0.6, '#b9c8e6', 'fill-opacity="0.5"') +
    circle(18.5, 4.5, 0.6, '#b9c8e6', 'fill-opacity="0.45"');
  return plate(32, 32, '#dce8fb', inner);
}

function cobbleTile(palette, mossy) {
  const rows = [0.6, 8.6, 16.6, 24.6];
  let inner = '';
  for (let row = 0; row < 4; row += 1) {
    const offset = row % 2 === 0 ? 0 : -8;
    const count = row % 2 === 0 ? 2 : 3;
    for (let i = 0; i < count; i += 1) {
      const x = offset + i * 16 + 0.5;
      const colour = palette[(row * 2 + i) % palette.length];
      inner += rrect(
        x,
        rows[row] + 0.5,
        15,
        7,
        1.4,
        colour,
        `stroke="${TINT.outline}" stroke-width="0.5" stroke-opacity="0.45"`,
      );
    }
  }
  inner +=
    circle(6, 12, 0.8, PALETTE.snow, 'fill-opacity="0.45"') +
    circle(17, 6, 0.7, PALETTE.snow, 'fill-opacity="0.4"') +
    circle(25, 19, 0.9, PALETTE.snow, 'fill-opacity="0.42"') +
    circle(11, 27, 0.7, PALETTE.snow, 'fill-opacity="0.4"') +
    circle(29, 29, 0.6, PALETTE.snow, 'fill-opacity="0.35"');
  if (mossy) {
    inner +=
      pathEl('M2,10 C4,9 6,10 6.5,12 C5,12.5 3,12 2,10 Z', PALETTE.mossGreen, 'fill-opacity="0.45"') +
      pathEl('M22,24 C25,23 27,24 27.5,26 C25,27 23,26 22,24 Z', PALETTE.mossGreen, 'fill-opacity="0.4"') +
      circle(9, 21, 1, PALETTE.hearthAmber, 'fill-opacity="0.4"') +
      circle(20, 14, 0.8, PALETTE.hearthAmber, 'fill-opacity="0.35"');
  }
  return inner;
}

function pathTile() {
  const inner = cobbleTile(['#414c68', '#4a5674', '#3d4864'], false);
  return plate(32, 32, '#2c344c', inner);
}

function villageTile() {
  const inner = cobbleTile(['#474d60', '#4f566b', '#414a5d'], true);
  return plate(32, 32, '#3a3f4f', inner);
}

/**
 * The 20 lit panes in the village block. Coordinates are local to the 128 x 192 sprite.
 * Rows 0..4, columns 0..3; row 5 is the gate band. The runtime overlays `windowDark` on a
 * pane rectangle to darken that window.
 */
export const WINDOW_PANES = [];
for (let row = 0; row < 5; row += 1) {
  for (let col = 0; col < 4; col += 1) {
    WINDOW_PANES.push({
      index: WINDOW_PANES.length,
      col,
      row,
      x: 8 + col * 32,
      y: 7 + row * 32,
      width: 16,
      height: 18,
      cx: 16 + col * 32,
      cy: 16 + row * 32,
    });
  }
}

function villageSquare() {
  const parts = [];
  // Wall: irregular stone blocks, subtle.
  const rng = seeded(0x56696c);
  for (let row = 0; row < 12; row += 1) {
    let x = row % 2 === 0 ? 0 : -6;
    while (x < 128) {
      const w = between(rng, 10, 20);
      parts.push(
        rrect(
          x + 0.6,
          row * 16 + 0.6,
          w - 1.2,
          14.8,
          1,
          row % 3 === 0 ? '#282f45' : '#252c41',
          `stroke="${TINT.outline}" stroke-width="0.5" stroke-opacity="0.35"`,
        ),
      );
      x += w;
    }
  }

  // Snowy eave.
  parts.push(rect(0, 0, 128, 4.5, PALETTE.mossGreen));
  parts.push(rect(0, 0, 128, 1.8, PALETTE.snow, 'fill-opacity="0.85"'));
  for (let x = 2; x < 128; x += 8) {
    parts.push(line(x, 2.4, x + 3, 4.3, TINT.stoneDark, 1, 'stroke-opacity="0.6"'));
  }

  // Timber frame.
  for (const x of [0.5, 30.5, 62.5, 94.5, 125.5]) {
    parts.push(rect(x, 0, 2.6, 192, TINT.woodDark, outline(1)));
    parts.push(rect(x + 0.3, 0, 0.7, 192, TINT.woodLight, 'fill-opacity="0.35"'));
  }
  for (const y of [30.5, 62.5, 94.5, 126.5, 158.5]) {
    parts.push(rect(0, y, 128, 2.4, TINT.woodDark, outline(1)));
  }

  // Twenty warm windows.
  for (const pane of WINDOW_PANES) {
    parts.push(glow(pane.cx, pane.cy, 11, PALETTE.hearthAmber, 0.14));
    parts.push(rrect(pane.x - 2, pane.y - 2, 20, 22, 1.5, TINT.woodDark, outline(1.3)));
    parts.push(rect(pane.x, pane.y, 16, 18, PALETTE.lanternGold));
    parts.push(rect(pane.x + 2, pane.y + 2, 12, 14, PALETTE.hearthAmber, 'fill-opacity="0.75"'));
    parts.push(rect(pane.x + 3, pane.y + 3, 3.5, 4.5, PALETTE.snow, 'fill-opacity="0.65"'));
    parts.push(line(pane.x + 8, pane.y, pane.x + 8, pane.y + 18, TINT.outline, 1.2));
    parts.push(line(pane.x, pane.y + 9, pane.x + 16, pane.y + 9, TINT.outline, 1.2));
    parts.push(rect(pane.x - 2, pane.y + 20, 20, 1.6, PALETTE.snow, 'fill-opacity="0.85"'));
  }

  // Gate band in row 5: arched gate, portcullis, lanterns, barrels.
  parts.push(
    pathEl(
      'M40,192 L40,178 C40,166 50,159 64,159 C78,159 88,166 88,178 L88,192 Z',
      PALETTE.nightDeep,
      outline(2.2),
    ),
  );
  for (const gx of [46, 54, 62, 70, 78, 86]) {
    parts.push(line(gx, 163, gx, 192, PALETTE.ironGrey, 1.4, 'stroke-opacity="0.8"'));
  }
  parts.push(line(41, 172, 87, 172, PALETTE.ironGrey, 1.4, 'stroke-opacity="0.8"'));
  parts.push(line(41, 183, 87, 183, PALETTE.ironGrey, 1.4, 'stroke-opacity="0.8"'));
  parts.push(strokePath('M42,166 C50,161 78,161 86,166', PALETTE.snowShade, 1.4, 'stroke-opacity="0.6"'));
  parts.push(rect(55, 155, 18, 10, PALETTE.mossGreen, outline(1.2)));
  parts.push(poly([[60, 157], [64, 162], [68, 157]], PALETTE.lanternGold, 'fill-opacity="0.9"'));

  for (const [tx, ty] of [
    [33, 170],
    [95, 170],
  ]) {
    parts.push(glow(tx, ty, 6, PALETTE.hearthAmber, 0.8));
    parts.push(rect(tx - 1.5, ty - 1, 3, 4, PALETTE.lanternGold, outline(0.6)));
  }

  for (const bx of [6, 108]) {
    parts.push(rrect(bx, 171, 13, 15, 1.5, TINT.wood, outline(1.2)));
    parts.push(line(bx + 1, 175, bx + 12, 175, PALETTE.ironGrey, 1.4));
    parts.push(line(bx + 1, 182, bx + 12, 182, PALETTE.ironGrey, 1.4));
    parts.push(circle(bx + 6.5, 168, 3.2, PALETTE.snow, outline(0.7)));
  }

  // Snow drift along the base and outer frame.
  parts.push(pathEl('M0,187 C14,184 26,190 40,188 C56,186 70,190 86,188 C102,186 116,190 128,187 L128,192 L0,192 Z', PALETTE.snow, 'fill-opacity="0.55"'));
  parts.push(rect(1, 1, 126, 190, 'none', `stroke="${TINT.outline}" stroke-width="2"`));

  return plate(128, 192, '#232a40', parts.join(''), 'none');
}

/** One snow-laden pine for the backdrop. */
function pine(x, base, height, fill) {
  const w = height * 0.52;
  let out = '';
  for (let i = 0; i < 3; i += 1) {
    const top = base - height + (height * i) / 3.4;
    const tierH = height / 2.2;
    const tierW = w * (0.55 + i * 0.22);
    out += poly(
      [
        [x, top],
        [x - tierW / 2, top + tierH],
        [x + tierW / 2, top + tierH],
      ],
      fill,
    );
  }
  out += poly(
    [
      [x, base - height],
      [x - w * 0.13, base - height + height * 0.2],
      [x + w * 0.13, base - height + height * 0.2],
    ],
    PALETTE.snow,
    'fill-opacity="0.45"',
  );
  out += rect(x - 1, base, 2, 5, fill);
  return out;
}

function backdrop() {
  const rng = seeded(0x48454152);
  const parts = [];
  parts.push(rect(0, 0, 1280, 230, '#111729', 'fill-opacity="0.75"'));
  parts.push(rect(0, 230, 1280, 220, '#101529', 'fill-opacity="0.55"'));

  // Moon and its halo.
  parts.push(glow(1046, 136, 70, PALETTE.snowShade, 1.15));
  parts.push(circle(1046, 136, 38, PALETTE.snowShade, 'fill-opacity="0.95"'));
  parts.push(circle(1046, 136, 33, '#f2f6ff'));
  parts.push(circle(1032, 126, 7, '#dbe6f8', 'fill-opacity="0.7"'));
  parts.push(circle(1056, 148, 5, '#dbe6f8', 'fill-opacity="0.55"'));
  parts.push(circle(1041, 149, 3.4, '#dbe6f8', 'fill-opacity="0.45"'));

  // Stars: the top bar and the right side only, to keep the board area calm.
  for (let i = 0; i < 76; i += 1) {
    const top = i < 42;
    const x = top ? between(rng, 4, 1276) : between(rng, 968, 1274);
    const y = top ? between(rng, 4, 76) : between(rng, 86, 560);
    const r = between(rng, 0.5, 1.4);
    const opacity = between(rng, 0.18, 0.75);
    parts.push(circle(x, y, r, PALETTE.snow, `fill-opacity="${opacity.toFixed(2)}"`));
  }

  // Hills.
  parts.push(
    pathEl(
      'M0,662 C120,620 220,648 340,632 C470,614 540,650 660,638 C800,624 880,654 1000,640 C1120,626 1200,650 1280,636 L1280,800 L0,800 Z',
      '#1a2238',
    ),
  );
  parts.push(
    strokePath(
      'M0,662 C120,620 220,648 340,632 C470,614 540,650 660,638 C800,624 880,654 1000,640 C1120,626 1200,650 1280,636',
      PALETTE.snow,
      2,
      'stroke-opacity="0.16"',
    ),
  );
  parts.push(
    pathEl(
      'M0,714 C140,680 250,700 380,692 C520,684 620,714 760,704 C900,694 1020,716 1140,700 C1200,692 1240,700 1280,696 L1280,800 L0,800 Z',
      '#202a45',
    ),
  );
  parts.push(
    strokePath(
      'M0,714 C140,680 250,700 380,692 C520,684 620,714 760,704 C900,694 1020,716 1140,700 C1200,692 1240,700 1280,696',
      PALETTE.snow,
      1.6,
      'stroke-opacity="0.13"',
    ),
  );

  // Pines: bottom edge, top corners and the right side.
  const bottomX = [18, 64, 118, 176, 236, 300, 372, 448, 528, 612, 700, 786, 860, 930, 1000, 1068, 1140, 1214, 1268];
  bottomX.forEach((x, index) => {
    const base = 764 + ((index * 37) % 34);
    const height = 46 + ((index * 23) % 62);
    parts.push(pine(x, base, height, index % 2 === 0 ? '#182238' : '#1c2840'));
  });
  for (const [x, base, height] of [
    [34, 62, 74],
    [88, 54, 92],
    [150, 70, 58],
    [1168, 60, 82],
    [1226, 72, 64],
    [1264, 56, 96],
  ]) {
    parts.push(pine(x, base, height, '#162034'));
  }
  for (let i = 0; i < 10; i += 1) {
    const x = 1000 + i * 28;
    const base = 420 + ((i * 53) % 260);
    parts.push(pine(x, base, 40 + ((i * 31) % 50), '#1a2540'));
  }

  // Emberwick lights on the bottom right, small and warm.
  for (let i = 0; i < 7; i += 1) {
    const x = 902 + i * 22;
    const y = 750 + ((i * 13) % 22);
    parts.push(glow(x, y, 4, PALETTE.hearthAmber, 0.7));
    parts.push(rect(x - 1.4, y - 1.8, 2.8, 3.6, PALETTE.lanternGold));
    parts.push(poly([[x - 5, y + 6], [x, y - 1], [x + 5, y + 6]], '#121a2e'));
  }

  // Falling snow.
  for (let i = 0; i < 96; i += 1) {
    const x = between(rng, 2, 1278);
    const y = between(rng, 2, 798);
    const r = between(rng, 0.5, 2);
    const opacity = between(rng, 0.12, 0.55);
    parts.push(circle(x, y, r, PALETTE.snow, `fill-opacity="${opacity.toFixed(2)}"`));
  }

  return plate(1280, 800, PALETTE.nightIndigo, parts.join(''), 'none');
}

/** Terrain tiles, the village block and the backdrop. */
export function terrainSpecs() {
  const spec = (key, width, height, anchor, body) => ({ key, width, height, anchor, body });
  return [
    spec('terrain.snow', 32, 32, 'top-left', snowTile()),
    spec('terrain.path', 32, 32, 'top-left', pathTile()),
    spec('terrain.village', 32, 32, 'top-left', villageTile()),
    spec('village.square', 128, 192, 'top-left', villageSquare()),
    spec('backdrop.snow', 1280, 800, 'top-left', backdrop()),
  ];
}
