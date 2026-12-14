import { describe, expect, it } from 'vitest';
import {
  type FeatureMapConfig,
  computeQuantumGramMatrix,
  evaluateQuantumKernel,
} from '../src/quantum/kernel';
import { createRng, sampleUniform } from '../src/quantum/prng';

describe('Quantum Feature Maps & Kernels', () => {
  const configs: FeatureMapConfig[] = [
    { type: 'ry_angle', reps: 1 },
    { type: 'zz_feature_map', reps: 1 },
    { type: 'zz_feature_map', reps: 2 },
  ];

  it('satisfies K(x, x) = 1 and symmetry K(x, y) = K(y, x)', () => {
    const rng = createRng(123);
    const pts: [number, number][] = Array.from({ length: 8 }, () => [
      sampleUniform(rng, -2, 2),
      sampleUniform(rng, -2, 2),
    ]);

    for (const cfg of configs) {
      for (const p of pts) {
        expect(evaluateQuantumKernel(p, p, cfg)).toBeCloseTo(1, 12);
      }
      const gram = computeQuantumGramMatrix(pts, cfg);
      for (let i = 0; i < pts.length; i++) {
        expect(gram[i]![i]).toBeCloseTo(1, 12);
        for (let j = 0; j < pts.length; j++) {
          expect(gram[i]![j]).toBeCloseTo(gram[j]![i]!, 12);
        }
      }
    }
  });

  it('matches analytical formula cos^2(dx1/2)*cos^2(dx2/2) for RY angle encoding', () => {
    const rng = createRng(77);
    const cfg: FeatureMapConfig = { type: 'ry_angle', reps: 1 };

    for (let k = 0; k < 10; k++) {
      const a: [number, number] = [
        sampleUniform(rng, -Math.PI, Math.PI),
        sampleUniform(rng, -Math.PI, Math.PI),
      ];
      const b: [number, number] = [
        sampleUniform(rng, -Math.PI, Math.PI),
        sampleUniform(rng, -Math.PI, Math.PI),
      ];
      const dx0 = a[0] - b[0];
      const dx1 = a[1] - b[1];
      const analytical =
        Math.pow(Math.cos(dx0 / 2), 2) * Math.pow(Math.cos(dx1 / 2), 2);
      const simulated = evaluateQuantumKernel(a, b, cfg);
      expect(simulated).toBeCloseTo(analytical, 12);
    }
  });

  it('produces positive semidefinite Gram matrices within numerical tolerance', () => {
    const rng = createRng(55);
    const pts: [number, number][] = Array.from({ length: 12 }, () => [
      sampleUniform(rng, -1.5, 1.5),
      sampleUniform(rng, -1.5, 1.5),
    ]);

    for (const cfg of configs) {
      const K = computeQuantumGramMatrix(pts, cfg);
      // Verify v^T K v >= -1e-10 for 50 random unit vectors
      for (let t = 0; t < 50; t++) {
        const v = pts.map(() => sampleUniform(rng, -1, 1));
        let quad = 0;
        for (let i = 0; i < K.length; i++) {
          for (let j = 0; j < K.length; j++) {
            quad += v[i]! * K[i]![j]! * v[j]!;
          }
        }
        expect(quad).toBeGreaterThanOrEqual(-1e-10);
      }
    }
  });
});
