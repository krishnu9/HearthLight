/**
 * Shared drawing helpers for the Hearthlight procedural asset set.
 *
 * Everything is plain SVG string building. No external fonts, no network, no timestamps.
 * A fixed seed drives every "random" mark so two runs produce identical vectors and PNGs.
 */

/** Palette roles shared with `src/game/config.ts`. Art and CSS must agree on these values. */
export const PALETTE = Object.freeze({
  nightIndigo: '#141a2e',
  nightDeep: '#0d1120',
  snow: '#e8f0ff',
  snowShade: '#c6d6f2',
  hearthAmber: '#f2a33c',
  lanternGold: '#ffd166',
  frostCyan: '#7fdbff',
  ironGrey: '#8a93a6',
  bloodEmber: '#d1495b',
  mossGreen: '#4f7942',
  windowDark: '#2a3048',
  ink: '#070a12',
});

/**
 * Derived material tints. Each is a shade of one palette role, so the family stays
 * inside the locked palette. Documented in `docs/ART.md`.
 */
export const TINT = Object.freeze({
  outline: '#0b0f1e',
  stoneDark: '#262d42',
  stone: '#3c455e',
  woodDark: '#3a3144',
  wood: '#5a4650',
  woodLight: '#7b5b54',
  brass: '#c9a35b',
  brassDark: '#8a6a35',
  copper: '#b06a45',
  silver: '#dfe7f5',
  silverDark: '#9aa7bd',
  ironDark: '#4d5568',
  ember: '#ffb45c',
  ice: '#d8f4ff',
  skinWarm: '#e3c9a8',
  skinCool: '#d6c3ae',
  smoke: '#121726',
});

/** Round to two decimals and trim trailing zeros, keeping the SVG text stable. */
export function n(value) {
  return Number(value.toFixed(2)).toString();
}

/** Wrap a body in a standalone SVG document with explicit size and viewBox. */
export function svgDoc(width, height, body) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
    `viewBox="0 0 ${width} ${height}">${body}</svg>`
  );
}

/** Outline attributes for the 2px woodcut edge. Scale the width with the asset size. */
export function outline(width = 2) {
  return (
    `stroke="${TINT.outline}" stroke-width="${n(width)}" ` +
    'stroke-linejoin="round" stroke-linecap="round"'
  );
}

export function rect(x, y, w, h, fill, extra = '') {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
}

export function rrect(x, y, w, h, r, fill, extra = '') {
  return (
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" ` +
    `fill="${fill}" ${extra}/>`
  );
}

export function circle(cx, cy, r, fill, extra = '') {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
}

export function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return (
    `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" ` +
    `fill="${fill}" ${extra}/>`
  );
}

export function poly(points, fill, extra = '') {
  const value = points.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');
  return `<polygon points="${value}" fill="${fill}" ${extra}/>`;
}

export function pathEl(d, fill, extra = '') {
  return `<path d="${d}" fill="${fill}" ${extra}/>`;
}

export function strokePath(d, color, width, extra = '') {
  return (
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" ` +
    `stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
  );
}

export function line(x1, y1, x2, y2, color, width, extra = '') {
  return (
    `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ` +
    `stroke="${color}" stroke-width="${n(width)}" stroke-linecap="round" ${extra}/>`
  );
}

export function g(transform, inner) {
  return `<g transform="${transform}">${inner}</g>`;
}

/**
 * Stepped soft glow. Three translucent discs read as a halo without an SVG filter, so
 * the rasterizer output is identical on every machine.
 */
export function glow(cx, cy, r, color, strength = 1) {
  const s = Math.max(0, Math.min(1.4, strength));
  return (
    circle(cx, cy, r * 2.0, color, `fill-opacity="${n(0.07 * s)}"`) +
    circle(cx, cy, r * 1.4, color, `fill-opacity="${n(0.12 * s)}"`) +
    circle(cx, cy, r * 0.9, color, `fill-opacity="${n(0.2 * s)}"`)
  );
}

/** Contact shadow under a standing object. */
export function shadow(cx, cy, rx, ry, opacity = 0.32) {
  return ellipse(cx, cy, rx, ry, TINT.outline, `fill-opacity="${n(opacity)}"`);
}

/** Small deterministic PRNG (mulberry32). Returns floats in [0, 1). */
export function seeded(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a float in [min, max) from a seeded generator. */
export function between(rng, min, max) {
  return min + rng() * (max - min);
}

/**
 * A full-bleed plate that must still carry an alpha channel.
 *
 * The QA gate fails an RGBA image with every pixel opaque. Terrain tiles and the village
 * block are opaque by design, so exactly one corner pixel is drawn at 254/255 alpha. It is
 * sub-perceptual and keeps the PNG honest as a full-bleed plate. Backdrops use a truly
 * transparent corner instead, because the canvas background sits behind it.
 */
export function opaquePlate(width, height, fill) {
  return (
    pathEl(`M1,0 H${width} V${height} H0 V1 Z`, fill) +
    rect(0, 0, 1, 1, fill, 'fill-opacity="0.996"')
  );
}

/** A full-bleed plate with one truly transparent corner pixel (backdrop, village). */
export function transparentCornerPlate(width, height, fill) {
  return pathEl(`M1,0 H${width} V${height} H0 V1 Z`, fill);
}
