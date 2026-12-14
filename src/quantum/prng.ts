/**
 * Deterministic seeded pseudorandom number generator (Mulberry32).
 * All experiments, datasets, measurements, and initializations must use this
 * so results are 100% reproducible given the same seed.
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Samples a standard normal N(0, 1) variate using the Box-Muller transform.
 */
export function sampleNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

/**
 * Samples uniformly in [min, max).
 */
export function sampleUniform(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

/**
 * Returns a shuffled copy of an array using Fisher-Yates with the provided RNG.
 */
export function shuffled<T>(rng: () => number, items: readonly T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}
