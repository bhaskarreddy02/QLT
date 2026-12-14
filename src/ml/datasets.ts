import { createRng, sampleNormal, sampleUniform, shuffled } from '../quantum/prng';

export type DatasetName = 'circles' | 'xor' | 'moons';

export type ClassLabel = -1 | 1;

export interface LabeledPoint {
  readonly x: readonly [number, number];
  readonly y: ClassLabel;
}

export interface ScalingStats {
  readonly method: 'standardize';
  readonly mean: readonly [number, number];
  readonly std: readonly [number, number];
}

export interface DatasetSplit {
  readonly name: DatasetName;
  readonly seed: number;
  readonly noise: number;
  readonly trainRatio: number;
  readonly train: readonly LabeledPoint[];
  readonly test: readonly LabeledPoint[];
  readonly scaling: ScalingStats;
}

/**
 * Generates raw (unscaled) 2D binary classification points with deterministic seeded PRNG.
 */
export function generateRawPoints(
  name: DatasetName,
  nSamples: number,
  noise: number,
  seed: number
): LabeledPoint[] {
  if (!Number.isInteger(nSamples) || nSamples < 10) {
    throw new RangeError(`nSamples must be an integer >= 10, got ${nSamples}`);
  }
  const rng = createRng(seed);
  const points: LabeledPoint[] = [];
  const half = Math.floor(nSamples / 2);

  if (name === 'circles') {
    const innerR = 0.45;
    const outerR = 1.0;
    for (let i = 0; i < nSamples; i++) {
      const isOuter = i >= half;
      const rBase = isOuter ? outerR : innerR;
      const angle = sampleUniform(rng, 0, 2 * Math.PI);
      const x0 = rBase * Math.cos(angle) + noise * sampleNormal(rng);
      const x1 = rBase * Math.sin(angle) + noise * sampleNormal(rng);
      points.push({ x: [x0, x1], y: isOuter ? 1 : -1 });
    }
  } else if (name === 'xor') {
    for (let i = 0; i < nSamples; i++) {
      const qx = i % 2 === 0 ? 1 : -1;
      const qy = Math.floor(i / 2) % 2 === 0 ? 1 : -1;
      const x0 = qx * sampleUniform(rng, 0.25, 1.0) + noise * sampleNormal(rng);
      const x1 = qy * sampleUniform(rng, 0.25, 1.0) + noise * sampleNormal(rng);
      const label: ClassLabel = qx * qy > 0 ? 1 : -1;
      points.push({ x: [x0, x1], y: label });
    }
  } else {
    // moons
    for (let i = 0; i < nSamples; i++) {
      const isSecond = i >= half;
      const t = sampleUniform(rng, 0, Math.PI);
      if (!isSecond) {
        const x0 = Math.cos(t) + noise * sampleNormal(rng);
        const x1 = Math.sin(t) + noise * sampleNormal(rng);
        points.push({ x: [x0, x1], y: -1 });
      } else {
        const x0 = 1.0 - Math.cos(t) + noise * sampleNormal(rng);
        const x1 = 0.5 - Math.sin(t) + noise * sampleNormal(rng);
        points.push({ x: [x0, x1], y: 1 });
      }
    }
  }

  return shuffled(rng, points);
}

/**
 * Fits feature standardization (zero mean, unit variance) on TRAINING data only.
 */
export function fitStandardScaler(trainPoints: readonly LabeledPoint[]): ScalingStats {
  const n = trainPoints.length;
  if (n === 0) {
    throw new Error('Cannot fit scaler on empty training set');
  }
  let sum0 = 0;
  let sum1 = 0;
  for (const p of trainPoints) {
    sum0 += p.x[0];
    sum1 += p.x[1];
  }
  const m0 = sum0 / n;
  const m1 = sum1 / n;

  let var0 = 0;
  let var1 = 0;
  for (const p of trainPoints) {
    const d0 = p.x[0] - m0;
    const d1 = p.x[1] - m1;
    var0 += d0 * d0;
    var1 += d1 * d1;
  }
  const s0 = Math.max(1e-8, Math.sqrt(var0 / n));
  const s1 = Math.max(1e-8, Math.sqrt(var1 / n));

  return {
    method: 'standardize',
    mean: [m0, m1],
    std: [s0, s1],
  };
}

/**
 * Applies pre-fitted standardization stats to a point.
 */
export function applyScaler(
  points: readonly LabeledPoint[],
  scaling: ScalingStats
): LabeledPoint[] {
  const [m0, m1] = scaling.mean;
  const [s0, s1] = scaling.std;
  return points.map((p) => ({
    x: [(p.x[0] - m0) / s0, (p.x[1] - m1) / s1],
    y: p.y,
  }));
}

/**
 * Generates a reproducible train/test split with training-only feature standardization.
 * Every model (Linear SVM, RBF SVM, Quantum Kernel SVM, VQC) must use this exact split.
 */
export function createDatasetSplit(options: {
  name: DatasetName;
  nSamples?: number;
  noise?: number;
  seed?: number;
  trainRatio?: number;
}): DatasetSplit {
  const {
    name,
    nSamples = 160,
    noise = 0.12,
    seed = 42,
    trainRatio = 0.75,
  } = options;

  if (trainRatio <= 0.1 || trainRatio >= 0.95) {
    throw new RangeError(`trainRatio must be in (0.1, 0.95), got ${trainRatio}`);
  }

  const raw = generateRawPoints(name, nSamples, noise, seed);
  const splitIdx = Math.max(2, Math.min(raw.length - 2, Math.round(raw.length * trainRatio)));
  const rawTrain = raw.slice(0, splitIdx);
  const rawTest = raw.slice(splitIdx);

  const scaling = fitStandardScaler(rawTrain);
  const train = applyScaler(rawTrain, scaling);
  const test = applyScaler(rawTest, scaling);

  return {
    name,
    seed,
    noise,
    trainRatio,
    train,
    test,
    scaling,
  };
}
