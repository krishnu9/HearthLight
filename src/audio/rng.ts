/**
 * A tiny deterministic RNG for per-play variation. One seed per audio system, advanced
 * once per `play()` call. It is not used for musical timing, so it causes no drift.
 */

/** xorshift32 returning 0..1. A zero seed is replaced with 1. */
export function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}
