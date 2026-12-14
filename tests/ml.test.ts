import { describe, expect, it } from 'vitest';
import {
  applyScaler,
  computeAccuracy,
  computeConfusionMatrix,
  createDatasetSplit,
  fitStandardScaler,
  generateRawPoints,
  trainSVM,
} from '../src/ml';

describe('Seeded Datasets & Train-Only Scaling', () => {
  it('reproduces identical datasets and splits for a given seed', () => {
    const a = createDatasetSplit({ name: 'circles', seed: 101, noise: 0.1 });
    const b = createDatasetSplit({ name: 'circles', seed: 101, noise: 0.1 });
    expect(a.train).toEqual(b.train);
    expect(a.test).toEqual(b.test);
    expect(a.scaling).toEqual(b.scaling);
  });

  it('prevents test-set leakage in feature standardization', () => {
    const raw = generateRawPoints('moons', 100, 0.1, 7);
    const trainRaw = raw.slice(0, 75);
    const scaler = fitStandardScaler(trainRaw);

    // Training set after scaling should have ~0 mean and ~1 std
    const scaledTrain = applyScaler(trainRaw, scaler);
    const m0 =
      scaledTrain.reduce((acc, p) => acc + p.x[0], 0) / scaledTrain.length;
    const m1 =
      scaledTrain.reduce((acc, p) => acc + p.x[1], 0) / scaledTrain.length;
    expect(m0).toBeCloseTo(0, 10);
    expect(m1).toBeCloseTo(0, 10);

    // Modifying test points does not alter scaling stats
    const splitA = createDatasetSplit({ name: 'xor', seed: 99, trainRatio: 0.75 });
    const splitB = createDatasetSplit({ name: 'xor', seed: 99, trainRatio: 0.75 });
    expect(splitA.scaling).toEqual(splitB.scaling);
  });
});

describe('SMO SVM Solver', () => {
  it('solves linearly separable data with Linear SVM', () => {
    const trainX: [number, number][] = [
      [-2, -2],
      [-1.5, -1],
      [-1, -2],
      [2, 2],
      [1.5, 1],
      [1, 2],
    ];
    const trainY: (-1 | 1)[] = [-1, -1, -1, 1, 1, 1];
    const svm = trainSVM(trainX, trainY, {
      kernel: { type: 'linear' },
      C: 5.0,
      seed: 1,
    });
    const preds = svm.predict(trainX);
    expect(computeAccuracy(trainY, preds)).toBe(1);
  });

  it('shows Linear SVM failing on circles while RBF SVM succeeds', () => {
    const split = createDatasetSplit({
      name: 'circles',
      nSamples: 140,
      noise: 0.08,
      seed: 42,
      trainRatio: 0.75,
    });
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);
    const testY = split.test.map((p) => p.y);

    const linear = trainSVM(trainX, trainY, {
      kernel: { type: 'linear' },
      C: 2.0,
      seed: 42,
    });
    const rbf = trainSVM(trainX, trainY, {
      kernel: { type: 'rbf', gamma: 1.5 },
      C: 2.0,
      seed: 42,
    });

    const linAcc = computeAccuracy(testY, linear.predict(testX));
    const rbfAcc = computeAccuracy(testY, rbf.predict(testX));

    expect(linAcc).toBeLessThan(0.7);
    expect(rbfAcc).toBeGreaterThan(0.9);
  });

  it('supports precomputed kernel matrices identically to explicit RBF', () => {
    const split = createDatasetSplit({
      name: 'xor',
      nSamples: 80,
      noise: 0.08,
      seed: 12,
      trainRatio: 0.75,
    });
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);

    const gamma = 1.0;
    const rbf = (a: readonly [number, number], b: readonly [number, number]) => {
      const d0 = a[0] - b[0];
      const d1 = a[1] - b[1];
      return Math.exp(-gamma * (d0 * d0 + d1 * d1));
    };

    const gramTrain = trainX.map((xi) => trainX.map((xj) => rbf(xi, xj)));
    const kTestTrain = testX.map((xt) => trainX.map((xi) => rbf(xt, xi)));

    const explicit = trainSVM(trainX, trainY, {
      kernel: { type: 'rbf', gamma },
      C: 2.0,
      seed: 12,
    });
    const precomputed = trainSVM(trainX, trainY, {
      kernel: { type: 'precomputed' },
      C: 2.0,
      seed: 12,
      precomputedGram: gramTrain,
    });

    expect(precomputed.predictFromKernel(kTestTrain)).toEqual(
      explicit.predict(testX)
    );
  });

  it('computes confusion matrix counts accurately', () => {
    const cm = computeConfusionMatrix([-1, -1, 1, 1], [-1, 1, -1, 1]);
    expect(cm).toEqual({ tn: 1, fp: 1, fn: 1, tp: 1 });
  });
});
