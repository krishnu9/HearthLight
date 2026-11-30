/**
 * Enemy cards: six 160 x 96 framed illustrations, anchor centre.
 *
 * Frame and illustration only, no text. The enemy markup is reused at 2.1x so a card and
 * its 32 px sprite stay identical. The UI renders the enemy name in HTML.
 */

import {
  PALETTE,
  TINT,
  circle,
  ellipse,
  glow,
  g,
  line,
  outline,
  pathEl,
  poly,
  rect,
  rrect,
} from './lib.mjs';
import { ENEMY_ART, ENEMY_ORDER } from './enemies.mjs';

function cardBody(id) {
  const { body, accent } = ENEMY_ART[id];
  const parts = [];

  parts.push(rrect(2, 2, 156, 92, 10, PALETTE.nightDeep, outline(2.5)));
  parts.push(rrect(6, 6, 148, 84, 8, '#151c31', `stroke="${PALETTE.ironGrey}" stroke-width="2"`));

  const shards = [];
  shards.push(poly([[20, 90], [20, 36], [52, 10], [64, 90]], accent, 'fill-opacity="0.16"'));
  shards.push(poly([[64, 90], [76, 10], [104, 18], [96, 90]], PALETTE.snow, 'fill-opacity="0.05"'));
  shards.push(poly([[96, 90], [112, 20], [140, 44], [140, 90]], accent, 'fill-opacity="0.1"'));
  shards.push(line(52, 10, 64, 90, TINT.outline, 1, 'stroke-opacity="0.55"'));
  shards.push(line(76, 10, 96, 90, TINT.outline, 1, 'stroke-opacity="0.45"'));
  shards.push(line(112, 20, 104, 7, TINT.outline, 1, 'stroke-opacity="0.45"'));
  parts.push(
    '<defs><clipPath id="cardInner"><rect x="6" y="6" width="148" height="84" rx="8"/></clipPath></defs>' +
      `<g clip-path="url(#cardInner)">${shards.join('')}</g>`,
  );

  parts.push(
    pathEl(
      'M26,86 L26,46 C26,26 48,16 80,16 C112,16 134,26 134,46 L134,86 Z',
      'none',
      `stroke="${PALETTE.ironGrey}" stroke-width="1.6" stroke-opacity="0.9"`,
    ),
  );
  parts.push(glow(80, 54, 26, accent, 0.85));
  parts.push(ellipse(80, 82, 30, 4, TINT.outline, 'fill-opacity="0.4"'));
  parts.push(g('translate(46.4,14) scale(2.1)', body));

  // Top gem and corner studs.
  parts.push(poly([[80, 7], [84, 11], [80, 15], [76, 11]], accent, outline(1)));
  for (const [cx, cy] of [
    [12, 12],
    [148, 12],
    [12, 84],
    [148, 84],
  ]) {
    parts.push(circle(cx, cy, 2.4, PALETTE.ironGrey, outline(0.8)));
    parts.push(circle(cx, cy, 0.8, PALETTE.snowShade));
  }
  parts.push(rect(24, 88, 112, 1.6, PALETTE.ironGrey, 'fill-opacity="0.5"'));
  return parts.join('');
}

/** Six 160 x 96 enemy cards, anchor centre. */
export function cardSpecs() {
  return ENEMY_ORDER.map((id) => ({
    key: `card.${id}`,
    width: 160,
    height: 96,
    anchor: 'centre',
    body: cardBody(id),
  }));
}
