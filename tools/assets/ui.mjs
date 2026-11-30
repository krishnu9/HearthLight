/**
 * Projectiles, impact effects and UI icons.
 *
 * Projectiles are 12 x 12 with a transparent centre where the shape allows it. Effects are
 * 64 x 64 with room to scale, fade and squash at runtime. Icons are 32 x 32, readable at
 * 24 px, flat two-tone with the 2 px ink edge.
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

function lanternBolt() {
  const parts = [];
  parts.push(glow(6, 6, 3.5, PALETTE.lanternGold, 1));
  parts.push(poly([[6, 0.8], [10.4, 6], [6, 11.2], [1.6, 6]], PALETTE.lanternGold, outline(1.2)));
  parts.push(poly([[6, 3], [8.4, 6], [6, 9], [3.6, 6]], PALETTE.snow));
  return parts.join('');
}

function ciderGlob() {
  const parts = [];
  parts.push(glow(6, 6, 3.5, PALETTE.hearthAmber, 1));
  parts.push(poly([[2.4, 8.2], [4.2, 11.6], [6, 8.6]], TINT.ember, outline(0.9)));
  parts.push(circle(6, 6, 4.1, TINT.ember, outline(1.2)));
  parts.push(circle(4.7, 4.7, 1.5, PALETTE.lanternGold, 'fill-opacity="0.95"'));
  return parts.join('');
}

function bellRing() {
  const parts = [];
  parts.push(glow(6, 6, 3.5, PALETTE.frostCyan, 1.1));
  parts.push(circle(6, 6, 3.5, 'none', `stroke="${PALETTE.frostCyan}" stroke-width="2.4"`));
  parts.push(circle(6, 6, 4.7, 'none', `stroke="${TINT.outline}" stroke-width="0.8" stroke-opacity="0.7"`));
  parts.push(line(6, 0.6, 6, 2.6, PALETTE.snow, 0.8));
  parts.push(line(6, 9.4, 6, 11.4, PALETTE.snow, 0.8));
  parts.push(circle(6, 6, 0.9, PALETTE.snow));
  return parts.join('');
}

function spearDart() {
  const parts = [];
  parts.push(glow(6, 6, 3.5, TINT.silver, 1));
  parts.push(poly([[0.8, 6], [4, 4], [4, 8]], TINT.silverDark, outline(0.8)));
  parts.push(poly([[2.6, 6], [8.4, 3.4], [11.4, 6], [8.4, 8.6]], TINT.silver, outline(1.1)));
  parts.push(line(3.4, 6, 9.4, 6, PALETTE.snow, 0.8));
  return parts.join('');
}

function starPoints(cx, cy, outer, inner, count) {
  const points = [];
  for (let i = 0; i < count * 2; i += 1) {
    const radius = i % 2 === 0 ? (i % 4 === 0 ? outer : outer * 0.62) : inner;
    const angle = ((i * 180) / count - 90) * (Math.PI / 180);
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return points;
}

function hitFx() {
  const parts = [];
  parts.push(glow(32, 32, 18, PALETTE.lanternGold, 1));
  parts.push(poly(starPoints(32, 32, 27, 6.5, 8), PALETTE.lanternGold, 'fill-opacity="0.95"'));
  parts.push(poly(starPoints(32, 32, 16, 4.5, 8), TINT.ember, 'fill-opacity="0.9"'));
  parts.push(circle(32, 32, 6, PALETTE.snow));
  parts.push(circle(32, 32, 3, '#ffffff'));
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * 45) * (Math.PI / 180);
    const r = i % 2 === 0 ? 24 : 19;
    parts.push(circle(32 + Math.cos(angle) * r, 32 + Math.sin(angle) * r, 1.2, PALETTE.snow, 'fill-opacity="0.85"'));
  }
  return parts.join('');
}

function explosionFx() {
  const parts = [];
  parts.push(circle(32, 32, 17, 'none', `stroke="${PALETTE.hearthAmber}" stroke-width="5" stroke-opacity="0.9"`));
  parts.push(circle(32, 32, 23, 'none', `stroke="${PALETTE.bloodEmber}" stroke-width="2.4" stroke-opacity="0.65"`));
  parts.push(glow(32, 32, 14, TINT.ember, 1));
  parts.push(circle(32, 32, 10, TINT.ember, 'fill-opacity="0.85"'));
  parts.push(circle(32, 32, 5, PALETTE.snow));
  for (let i = 0; i < 8; i += 1) {
    const angle = ((i * 45 + 22) * Math.PI) / 180;
    const inner = 18;
    const outer = i % 2 === 0 ? 30 : 26;
    const spread = 0.1;
    parts.push(
      poly(
        [
          [32 + Math.cos(angle) * inner, 32 + Math.sin(angle) * inner],
          [32 + Math.cos(angle - spread) * outer, 32 + Math.sin(angle - spread) * outer],
          [32 + Math.cos(angle + spread) * outer, 32 + Math.sin(angle + spread) * outer],
        ],
        i % 2 === 0 ? PALETTE.bloodEmber : PALETTE.lanternGold,
        'fill-opacity="0.85"',
      ),
    );
  }
  parts.push(circle(20, 18, 7, TINT.smoke, 'fill-opacity="0.35"'));
  parts.push(circle(45, 20, 6, TINT.smoke, 'fill-opacity="0.3"'));
  parts.push(circle(44, 44, 7, TINT.smoke, 'fill-opacity="0.28"'));
  return parts.join('');
}

function slowFx() {
  const parts = [];
  parts.push(glow(32, 32, 17, PALETTE.frostCyan, 1));
  parts.push(circle(32, 32, 22, 'none', `stroke="${PALETTE.frostCyan}" stroke-width="2" stroke-opacity="0.7"`));
  for (let i = 0; i < 6; i += 1) {
    const angle = ((i * 60) * Math.PI) / 180;
    const x1 = 32 + Math.cos(angle) * 20;
    const y1 = 32 + Math.sin(angle) * 20;
    parts.push(line(32, 32, x1, y1, PALETTE.frostCyan, 2.4, 'stroke-opacity="0.95"'));
    const bx = 32 + Math.cos(angle) * 12;
    const by = 32 + Math.sin(angle) * 12;
    parts.push(line(bx, by, bx + Math.cos(angle + 0.6) * 5, by + Math.sin(angle + 0.6) * 5, PALETTE.snowShade, 1.4));
    parts.push(line(bx, by, bx + Math.cos(angle - 0.6) * 5, by + Math.sin(angle - 0.6) * 5, PALETTE.snowShade, 1.4));
    parts.push(circle(x1, y1, 1.8, PALETTE.snow, 'fill-opacity="0.9"'));
  }
  parts.push(circle(32, 32, 4.5, TINT.ice, 'fill-opacity="0.9"'));
  return parts.join('');
}

function leakFx() {
  const parts = [];
  parts.push(glow(32, 36, 16, PALETTE.bloodEmber, 0.75));
  parts.push(circle(32, 38, 15, TINT.smoke, 'fill-opacity="0.55"'));
  parts.push(circle(23, 32, 10, TINT.smoke, 'fill-opacity="0.5"'));
  parts.push(circle(41, 30, 9, TINT.smoke, 'fill-opacity="0.45"'));
  parts.push(circle(38, 45, 10, TINT.smoke, 'fill-opacity="0.4"'));
  // A window pane going dark.
  parts.push(rrect(34, 12, 17, 21, 1.5, TINT.ironDark, outline(1.4)));
  parts.push(rect(36, 14, 13, 17, PALETTE.windowDark));
  parts.push(line(42.5, 14, 42.5, 31, TINT.outline, 1.1));
  parts.push(line(36, 22.5, 49, 22.5, TINT.outline, 1.1));
  parts.push(strokePath('M36,20 L39,24 L37.5,28', PALETTE.bloodEmber, 1.2, 'stroke-opacity="0.9"'));
  for (let i = 0; i < 7; i += 1) {
    const angle = ((i * 51 + 10) * Math.PI) / 180;
    const r = 18 + (i % 3) * 5;
    parts.push(circle(32 + Math.cos(angle) * r, 38 + Math.sin(angle) * r * 0.7, 1.3, i % 2 === 0 ? PALETTE.bloodEmber : TINT.ember, 'fill-opacity="0.85"'));
  }
  return parts.join('');
}

function pauseIcon() {
  return (
    rrect(8.5, 6.5, 5.4, 19, 1.6, PALETTE.snow, outline(1.8)) +
    rrect(18.1, 6.5, 5.4, 19, 1.6, PALETTE.snow, outline(1.8))
  );
}

function playIcon() {
  return poly([[10, 5.5], [26.5, 16], [10, 26.5]], PALETTE.lanternGold, outline(2));
}

function speedIcon() {
  return (
    strokePath('M6,7 L15,16 L6,25', TINT.outline, 4.6) +
    strokePath('M15,7 L24,16 L15,25', TINT.outline, 4.6) +
    strokePath('M6,7 L15,16 L6,25', PALETTE.frostCyan, 2.6) +
    strokePath('M15,7 L24,16 L15,25', PALETTE.frostCyan, 2.6)
  );
}

function goldIcon() {
  return (
    glow(16, 16, 11, PALETTE.lanternGold, 0.8) +
    circle(16, 16, 11, TINT.brass, outline(2)) +
    circle(16, 16, 8.4, PALETTE.lanternGold) +
    poly(starPoints(16, 16, 6.4, 2.2, 4), TINT.ember) +
    circle(12.5, 12, 1.4, PALETTE.snow, 'fill-opacity="0.8"')
  );
}

function windowIcon() {
  return (
    glow(16, 16, 12, PALETTE.hearthAmber, 0.55) +
    rrect(5.5, 4.5, 21, 23, 2, TINT.woodDark, outline(2)) +
    rect(8.5, 7.5, 15, 17, PALETTE.lanternGold) +
    rect(10, 9, 12, 14, PALETTE.hearthAmber, 'fill-opacity="0.8"') +
    line(16, 7.5, 16, 24.5, TINT.outline, 1.8) +
    line(8.5, 16, 23.5, 16, TINT.outline, 1.8) +
    rect(5.5, 26.5, 21, 2.4, PALETTE.snow, 'fill-opacity="0.85"')
  );
}

function targetIcon() {
  return (
    circle(16, 16, 11, 'none', `stroke="${TINT.outline}" stroke-width="3.6"`) +
    circle(16, 16, 11, 'none', `stroke="${PALETTE.ironGrey}" stroke-width="2"`) +
    line(16, 1.5, 16, 6, PALETTE.snow, 2) +
    line(16, 26, 16, 30.5, PALETTE.snow, 2) +
    line(1.5, 16, 6, 16, PALETTE.snow, 2) +
    line(26, 16, 30.5, 16, PALETTE.snow, 2) +
    circle(16, 16, 4.6, PALETTE.lanternGold, outline(1.4)) +
    circle(16, 16, 1.4, TINT.ember)
  );
}

function sellIcon() {
  return (
    glow(13, 13, 9, PALETTE.lanternGold, 0.6) +
    circle(13, 13, 9, TINT.brass, outline(2)) +
    circle(13, 13, 6.6, PALETTE.lanternGold) +
    line(20, 6, 20, 19, TINT.outline, 3.4) +
    line(20, 6, 20, 19, PALETTE.bloodEmber, 2) +
    poly([[20, 27], [15.5, 20], [18.2, 20], [18.2, 16], [21.8, 16], [21.8, 20], [24.5, 20]], PALETTE.bloodEmber, outline(1.4)) +
    line(13, 13, 24, 13, PALETTE.snow, 1.2, 'stroke-opacity="0.7"')
  );
}

function upgradeIcon() {
  return (
    poly(
      [
        [16, 4],
        [26, 15],
        [19.5, 15],
        [19.5, 27],
        [12.5, 27],
        [12.5, 15],
        [6, 15],
      ],
      PALETTE.lanternGold,
      outline(2),
    ) +
    line(16, 8, 16, 23, TINT.ember, 1.4, 'stroke-opacity="0.7"') +
    rect(8, 28.5, 16, 2.4, PALETTE.snow, 'fill-opacity="0.7"')
  );
}

/** Projectiles, effects and icons in one stable list. */
export function ornamentSpecs() {
  const specs = [];
  const add = (key, width, height, body) =>
    specs.push({ key, width, height, anchor: 'centre', body });

  add('proj.lantern', 12, 12, lanternBolt());
  add('proj.cider', 12, 12, ciderGlob());
  add('proj.bell', 12, 12, bellRing());
  add('proj.spear', 12, 12, spearDart());

  add('fx.hit', 64, 64, hitFx());
  add('fx.explosion', 64, 64, explosionFx());
  add('fx.slow', 64, 64, slowFx());
  add('fx.leak', 64, 64, leakFx());

  add('ui.pause', 32, 32, pauseIcon());
  add('ui.play', 32, 32, playIcon());
  add('ui.speed', 32, 32, speedIcon());
  add('ui.gold', 32, 32, goldIcon());
  add('ui.window', 32, 32, windowIcon());
  add('ui.target', 32, 32, targetIcon());
  add('ui.sell', 32, 32, sellIcon());
  add('ui.upgrade', 32, 32, upgradeIcon());
  return specs;
}
