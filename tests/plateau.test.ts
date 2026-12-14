import { describe, expect, it } from 'vitest';
import {
  computeFirstLayerGradient,
  evaluateMcCleanState,
  evaluatePlateauCost,
  sampleMcCleanCircuit,
  unbiasedVariance,
} from '../src/quantum/plateau';
import { createRng } from '../src/quantum/prng';

describe('Barren Plateaus (McClean 2018 & Cerezo 2021)', () => {
  it('computes unbiased sample variance accurately', () => {
    const { mean, variance } = unbiasedVariance([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(mean).toBeCloseTo(5, 12);
    // sum of squared deviations = 9+1+1+1+0+0+4+16 = 32; 32 / 7 = 4.57142857
    expect(variance).toBeCloseTo(32 / 7, 10);
  });

  it('bounds global and local costs in [0, 1] and matches finite-diff gradient', () => {
    for (const costType of ['global', 'local'] as const) {
      const rng = createRng(42);
      const sample = sampleMcCleanCircuit(4, 3, rng);
      const sv = evaluateMcCleanState(sample);
      const cost = evaluatePlateauCost(sv, costType);

      expect(cost).toBeGreaterThanOrEqual(0);
      expect(cost).toBeLessThanOrEqual(1);

      const psGrad = computeFirstLayerGradient(sample, costType);

      const eps = 1e-6;
      const orig = sample.angles[0]!;
      sample.angles[0] = orig + eps;
      const cPlus = evaluatePlateauCost(evaluateMcCleanState(sample), costType);
      sample.angles[0] = orig - eps;
      const cMinus = evaluatePlateauCost(evaluateMcCleanState(sample), costType);
      sample.angles[0] = orig;
      const fdGrad = (cPlus - cMinus) / (2 * eps);

      expect(psGrad).toBeCloseTo(fdGrad, 6);
    }
  });
});
