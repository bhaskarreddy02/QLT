import { describe, expect, it } from 'vitest';
import { createAdamState, createDatasetSplit, stepAdam } from '../src/ml';
import {
  type VQCConfig,
  computeVqcFiniteDiffGradients,
  computeVqcMseLoss,
  computeVqcParameterShiftGradients,
  initVqcParams,
} from '../src/quantum/vqc';

describe('Variational Quantum Classifier (VQC)', () => {
  it('matches finite-difference gradients with parameter-shift rule (standard & reupload)', () => {
    const split = createDatasetSplit({
      name: 'xor',
      nSamples: 20,
      noise: 0.05,
      seed: 17,
      trainRatio: 0.7,
    });

    const configs: VQCConfig[] = [
      { depth: 2, reupload: false },
      { depth: 2, reupload: true },
    ];

    for (const cfg of configs) {
      const params = initVqcParams(cfg.depth, 99);
      const { loss, grads } = computeVqcParameterShiftGradients(
        split.train,
        params,
        cfg
      );
      const fd = computeVqcFiniteDiffGradients(split.train, params, cfg, 1e-6);

      expect(loss).toBeCloseTo(computeVqcMseLoss(split.train, params, cfg), 12);
      expect(grads.length).toBe(fd.length);

      for (let i = 0; i < grads.length; i++) {
        expect(grads[i]!).toBeCloseTo(fd[i]!, 6);
      }
    }
  });

  it('decreases MSE loss under Adam optimization', () => {
    const split = createDatasetSplit({
      name: 'circles',
      nSamples: 40,
      noise: 0.05,
      seed: 42,
      trainRatio: 0.75,
    });
    const cfg: VQCConfig = { depth: 3, reupload: true };
    let params = initVqcParams(cfg.depth, 11);
    const adam = createAdamState(params.length);

    const initialLoss = computeVqcMseLoss(split.train, params, cfg);
    let currentLoss = initialLoss;

    for (let step = 0; step < 25; step++) {
      const { loss, grads } = computeVqcParameterShiftGradients(
        split.train,
        params,
        cfg
      );
      currentLoss = loss;
      params = stepAdam(params, grads, adam, { lr: 0.12 });
    }

    const finalLoss = computeVqcMseLoss(split.train, params, cfg);
    expect(finalLoss).toBeLessThan(initialLoss);
    expect(finalLoss).toBeLessThan(currentLoss + 0.05);
  });
});
