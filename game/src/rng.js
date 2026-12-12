// rng.js — a small seeded random number generator (mulberry32) and the helpers built on it.
// The same seed always gives the same map, the same draws and the same enemy choices, which is what
// makes a run reproducible and a screenshot scene repeatable.

/** Returns a function that yields floats in [0, 1) from `seed`. */
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] inclusive. */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of a non-empty array. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** A fresh shuffled copy of `items` (Fisher-Yates). */
export function shuffled(random, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/** `count` distinct elements of `items`, or all of them when there are fewer. */
export function sample(random, items, count) {
  return shuffled(random, items).slice(0, Math.min(count, items.length));
}

/** True with probability `chance`. */
export function chance(random, probability) {
  return random() < probability;
}
