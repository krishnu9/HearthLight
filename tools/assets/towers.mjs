/**
 * Tower family: four posts x three tiers, 48 x 48, anchor bottom-centre.
 *
 * Tier read: each upgrade adds a material (brass, ice, silver) plus a warmer or brighter
 * light. The silhouette grows taller and gains ornament. One, two or three gold tier pips
 * sit on the ground line as a gameplay-readable tier cue.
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

const SIZE = 48;

/** One, two or three small gold studs on the ground line. */
function tierPips(tier) {
  const spacing = 2.4;
  const width = (tier - 1) * spacing;
  let out = '';
  for (let i = 0; i < tier; i += 1) {
    out += circle(24 - width / 2 + i * spacing, 45.6, 0.75, PALETTE.lanternGold, outline(0.5));
  }
  return out;
}

/** A stone plinth with a soft contact shadow. */
function plinth(width) {
  return (
    shadow(24, 46.2, width * 0.72, 2.1, 0.3) +
    rrect(24 - width / 2, 41.8, width, 4.2, 1.4, TINT.stoneDark, outline(1.6))
  );
}

/** Wren's Lantern Post: a tall post with a glowing stained-glass lantern. */
function lanternPost(tier) {
  const top = tier === 1 ? 21 : tier === 2 ? 18 : 15;
  const bodyTop = top - 8;
  const glassW = tier === 3 ? 16 : 14;
  const gx = 24 - glassW / 2;
  const glassTop = bodyTop + 1;
  const glassH = 11;
  const paneW = (glassW - 5) / 2;
  const parts = [];

  parts.push(glow(24, bodyTop + 6, tier === 3 ? 13 : 11, PALETTE.lanternGold, tier === 3 ? 1.25 : 0.9));
  parts.push(plinth(tier === 3 ? 20 : tier === 2 ? 18 : 16));

  // Post, drawn behind the lantern.
  parts.push(rect(22.4, top, 3.2, 41.8 - top, TINT.wood, outline(1.8)));
  parts.push(line(23.2, top + 5, 23.2, 40, PALETTE.snowShade, 0.7, 'stroke-opacity="0.35"'));

  if (tier === 3) {
    // Cross-arm with two small hanging lamps.
    parts.push(rect(15, top + 8, 18, 2.2, TINT.wood, outline(1.4)));
    for (const lx of [16.8, 31.2]) {
      parts.push(glow(lx, top + 13, 3.4, PALETTE.lanternGold, 0.9));
      parts.push(line(lx, top + 10.2, lx, top + 11.4, TINT.outline, 1));
      parts.push(circle(lx, top + 13.4, 2.1, PALETTE.lanternGold, outline(1.1)));
      parts.push(circle(lx, top + 13.4, 0.8, TINT.ember));
    }
  }
  if (tier >= 2) {
    parts.push(rect(21.4, 29.5, 5.2, 2.4, TINT.brass, outline(1)));
  }

  // Lantern glass and leaded frame.
  parts.push(circle(24, glassTop + glassH / 2, 4.2, TINT.ember, 'fill-opacity="0.55"'));
  parts.push(rect(gx + 1.4, glassTop + 1.6, paneW, glassH - 3.2, PALETTE.lanternGold));
  parts.push(rect(gx + glassW - 1.4 - paneW, glassTop + 1.6, paneW, glassH - 3.2, PALETTE.lanternGold));
  parts.push(rect(gx + 2.5, glassTop + 2.4, paneW - 2, 3, PALETTE.snow, 'fill-opacity="0.55"'));
  parts.push(rect(gx + glassW - 2.5 - paneW, glassTop + 2.4, paneW - 2, 3, PALETTE.snow, 'fill-opacity="0.55"'));
  parts.push(rrect(gx, glassTop, glassW, glassH, 1.5, 'none', outline(2)));
  parts.push(line(24, glassTop, 24, glassTop + glassH, TINT.outline, 1.3));

  // Roof, snow cap and finial.
  parts.push(
    poly(
      [
        [gx - 3, glassTop],
        [gx + glassW + 3, glassTop],
        [gx + glassW, bodyTop - 3],
        [gx, bodyTop - 3],
      ],
      TINT.stoneDark,
      outline(1.8),
    ),
  );
  parts.push(
    poly(
      [
        [gx - 1, bodyTop - 3],
        [gx + glassW + 1, bodyTop - 3],
        [gx + glassW - 1.5, bodyTop - 4.6],
        [gx + 1.5, bodyTop - 4.6],
      ],
      PALETTE.snow,
      'fill-opacity="0.9"',
    ),
  );
  parts.push(circle(24, bodyTop - 4.9, 1.3, PALETTE.lanternGold, outline(1)));

  parts.push(tierPips(tier));
  return parts.join('');
}

/** Osric's Cider Barrel: a bulged barrel with a hot amber core and steam. */
function ciderBarrel(tier) {
  const parts = [];
  parts.push(glow(24, 16, tier === 3 ? 14 : 11, PALETTE.hearthAmber, tier === 3 ? 1.2 : 0.9));
  parts.push(shadow(24, 46.2, 13, 2.2, 0.32));

  // Steam, behind the rim.
  parts.push(strokePath('M20,20 C16.5,15 22,12 19.5,7', PALETTE.snow, 1.3, 'stroke-opacity="0.42"'));
  if (tier >= 2) {
    parts.push(strokePath('M27,19.5 C31,14.5 26,11.5 28.5,6.5', PALETTE.snow, 1.2, 'stroke-opacity="0.36"'));
  }

  const body = 'M15.5,23 C12.5,29 12.5,38 15.5,44 L32.5,44 C35.5,38 35.5,29 32.5,23 Z';
  parts.push(pathEl(body, TINT.wood, outline(2)));
  for (const sx of [19, 22.2, 25.4, 28.6]) {
    parts.push(strokePath(`M${sx},24 L${sx + (sx < 24 ? 0.4 : -0.4)},43`, TINT.woodDark, 0.8, 'stroke-opacity="0.6"'));
  }
  parts.push(strokePath('M17.6,25 C15.4,30 15.4,37 17.6,42', TINT.woodLight, 1.5, 'stroke-opacity="0.75"'));

  const hoopColour = tier >= 2 ? TINT.brass : PALETTE.ironGrey;
  const hoopWidth = tier === 3 ? 2.4 : 2.2;
  parts.push(strokePath('M16.5,26 C20,24.8 28,24.8 31.5,26', hoopColour, hoopWidth));
  parts.push(strokePath('M14.2,34 C19,32.8 29,32.8 33.8,34', hoopColour, hoopWidth));
  parts.push(strokePath('M15.2,41.5 C20,40.3 28,40.3 32.8,41.5', hoopColour, hoopWidth));

  // Lid, opening and hot core.
  parts.push(ellipse(24, 23, 8.8, 2.7, tier === 3 ? TINT.copper : TINT.woodDark, outline(1.6)));
  parts.push(ellipse(24, 22.5, 5.4, 1.5, '#2a1712'));
  parts.push(ellipse(24, 22.4, 3.2, 0.9, TINT.ember));
  if (tier >= 2) {
    parts.push(circle(21, 21.8, 1.1, PALETTE.snow, outline(0.6)));
    parts.push(circle(24, 21.4, 1.3, PALETTE.snow, outline(0.6)));
    parts.push(circle(27, 21.9, 1, PALETTE.snow, outline(0.6)));
  }
  if (tier === 3) {
    // Three apples on the copper lid.
    for (const [ax, ay] of [
      [20.5, 20.6],
      [24, 20.2],
      [27.5, 20.7],
    ]) {
      parts.push(circle(ax, ay, 1.35, PALETTE.bloodEmber, outline(0.7)));
    }
  }

  // Tap and a snow cap on the rim.
  parts.push(rrect(32.6, 34.2, 3.8, 2.4, 0.8, TINT.brass, outline(1)));
  parts.push(line(36.2, 35.4, 38.2, 35.4, TINT.brass, 1.5));
  parts.push(strokePath('M15.5,24.2 C18,23 21,22.6 24,22.6', PALETTE.snow, 1, 'stroke-opacity="0.5"'));

  parts.push(tierPips(tier));
  return parts.join('');
}

/** Maren's Frost Bell: a bell in a timber frame, rimed with ice. */
function frostBell(tier) {
  const frameTop = tier === 3 ? 11 : 14;
  const bellTop = frameTop + 3;
  const parts = [];

  parts.push(glow(24, bellTop + 16, tier === 3 ? 13 : 11, PALETTE.frostCyan, tier === 3 ? 1.15 : 0.85));
  parts.push(shadow(24, 46.2, 13, 2.2, 0.3));

  parts.push(rrect(8.5, frameTop, 3, 45 - frameTop, 1, TINT.wood, outline(1.6)));
  parts.push(rrect(36.5, frameTop, 3, 45 - frameTop, 1, TINT.wood, outline(1.6)));
  parts.push(rect(7.5, frameTop - 1.5, 33, 3, TINT.wood, outline(1.6)));

  if (tier === 3) {
    parts.push(
      poly(
        [
          [5.5, frameTop - 1.5],
          [42.5, frameTop - 1.5],
          [38, frameTop - 7],
          [10, frameTop - 7],
        ],
        TINT.stoneDark,
        outline(1.8),
      ),
    );
    parts.push(strokePath(`M9,${frameTop - 7} L39,${frameTop - 7}`, PALETTE.snow, 1.6, 'stroke-opacity="0.9"'));
  }

  // Hanger and bell body.
  parts.push(line(24, frameTop + 1.5, 24, bellTop, TINT.ironDark, 1.4));
  parts.push(circle(24, bellTop - 1, 1.7, 'none', outline(1.3)));
  const bell = `M18,${bellTop} C18,${bellTop + 9} 13,${bellTop + 13} 11.5,${bellTop + 17} L36.5,${bellTop + 17} C35,${bellTop + 13} 30,${bellTop + 9} 30,${bellTop} Z`;
  parts.push(pathEl(bell, '#6f7f96', outline(2)));
  parts.push(pathEl(bell, PALETTE.frostCyan, 'fill-opacity="0.2"'));
  parts.push(rect(11, bellTop + 16, 26, 2.4, TINT.ironDark, outline(1.2)));
  parts.push(strokePath(`M20,${bellTop + 4} C18.5,${bellTop + 9} 16.5,${bellTop + 12} 15.3,${bellTop + 14}`, PALETTE.snow, 1, 'stroke-opacity="0.6"'));
  parts.push(line(24, bellTop + 18, 24, bellTop + 21.5, TINT.ironDark, 1.3));
  parts.push(circle(24, bellTop + 21.5, 2, PALETTE.ironGrey, outline(1.2)));

  if (tier >= 2) {
    parts.push(poly([[14, bellTop + 18], [16.5, bellTop + 18], [15.2, bellTop + 23]], TINT.ice, outline(0.8)));
    parts.push(poly([[22, bellTop + 18], [24.5, bellTop + 18], [23.2, bellTop + 24]], TINT.ice, outline(0.8)));
    parts.push(poly([[30, bellTop + 18], [32.5, bellTop + 18], [31.2, bellTop + 22]], TINT.ice, outline(0.8)));
    parts.push(poly([[9, 45], [12.5, 38], [15, 45]], PALETTE.frostCyan, `fill-opacity="0.45" ${outline(0.9)}`));
    parts.push(poly([[33, 45], [36, 37], [39.5, 45]], PALETTE.frostCyan, `fill-opacity="0.45" ${outline(0.9)}`));
  }
  if (tier === 3) {
    parts.push(ellipse(24, 44.2, 10.5, 2.6, 'none', `stroke="${PALETTE.frostCyan}" stroke-width="1.4" stroke-opacity="0.75"`));
    parts.push(poly([[14.5, 45], [17, 40.5], [19.5, 45]], TINT.ice, outline(0.8)));
    parts.push(poly([[28.5, 45], [31, 40.5], [33.5, 45]], TINT.ice, outline(0.8)));
  }

  parts.push(tierPips(tier));
  return parts.join('');
}

/** Sir Aldous's Silver Spear: a leaned spear with a bold silver leaf blade. */
function silverSpear(tier) {
  const tipY = tier === 3 ? 2 : 4;
  const shoulderY = tier === 3 ? 15 : 16;
  const parts = [];

  parts.push(glow(34, tipY + 4, tier === 3 ? 8.5 : 7, TINT.silver, tier === 3 ? 1.1 : 0.85));
  parts.push(shadow(23, 46.2, 12, 2.2, 0.3));

  // Stone socket at the butt.
  parts.push(ellipse(16.5, 44.4, 7, 2.4, PALETTE.snowShade, 'fill-opacity="0.85"'));
  parts.push(rrect(12, 40.6, 10, 4, 1.4, TINT.stone, outline(1.6)));
  parts.push(circle(14, 42.4, 0.8, PALETTE.lanternGold));
  if (tier === 3) {
    parts.push(circle(18, 42.4, 0.8, PALETTE.lanternGold));
    parts.push(circle(22, 42.4, 0.8, PALETTE.lanternGold));
  }

  // Shaft: ink underlay, wood, a light edge, then silver inlay at tier 3.
  parts.push(line(15, 43, 29, shoulderY, TINT.outline, 3.6));
  parts.push(line(15, 43, 29, shoulderY, TINT.wood, 1.9));
  parts.push(line(16, 41.5, 28.4, shoulderY + 0.6, TINT.woodLight, 0.7, 'stroke-opacity="0.6"'));
  if (tier === 3) {
    parts.push(line(19, 34, 21, 29.5, TINT.silver, 1.2));
    parts.push(line(24, 24, 26, 19.5, TINT.silver, 1.2));
  }

  // Sharp silver leaf blade along the shaft axis.
  parts.push(
    poly(
      [
        [34, tipY],
        [34.6, tipY + 7.4],
        [29, shoulderY],
        [28.4, tipY + 5.2],
      ],
      TINT.silver,
      outline(1.5),
    ),
  );
  parts.push(line(34, tipY + 1.6, 29.4, shoulderY - 1, TINT.silverDark, 0.9));
  parts.push(line(27.2, shoulderY + 1.6, 30.8, shoulderY - 1.6, TINT.brass, 2.2));

  if (tier >= 2) {
    // Ember pennant below the collar.
    parts.push(poly([[29.5, shoulderY + 0.5], [39.5, shoulderY + 3], [29.5, shoulderY + 7.5]], PALETTE.bloodEmber, outline(1.2)));
    parts.push(strokePath('M30,17.5 L37,18.5', TINT.ember, 0.8, 'stroke-opacity="0.8"'));
  }
  if (tier === 3) {
    // Plume at the blade and a round shield at the base.
    parts.push(strokePath('M34,3 C37,0.5 39.5,0.8 42,2', PALETTE.frostCyan, 1, 'stroke-opacity="0.85"'));
    parts.push(strokePath('M34.4,4.6 C38,3.4 41,4 43.5,6', PALETTE.snow, 0.9, 'stroke-opacity="0.7"'));
    parts.push(rrect(29, 33.5, 13, 11, 2.5, TINT.stone, outline(1.8)));
    parts.push(circle(35.5, 39, 3.6, TINT.stoneDark, outline(1)));
    parts.push(line(35.5, 35.8, 35.5, 42.2, TINT.silver, 1.2));
    parts.push(line(32.3, 39, 38.7, 39, TINT.silver, 1.2));
    parts.push(circle(35.5, 39, 1, PALETTE.lanternGold));
  }

  parts.push(tierPips(tier));
  return parts.join('');
}

const DRAW = {
  lantern: lanternPost,
  cider: ciderBarrel,
  frost: frostBell,
  spear: silverSpear,
};

/** Every tower texture, in a stable order. */
export function towerSpecs() {
  const specs = [];
  for (const typeId of ['lantern', 'cider', 'frost', 'spear']) {
    for (let tier = 1; tier <= 3; tier += 1) {
      specs.push({
        key: `tower.${typeId}.t${tier}`,
        width: SIZE,
        height: SIZE,
        anchor: 'bottom-centre',
        body: DRAW[typeId](tier),
      });
    }
  }
  return specs;
}
