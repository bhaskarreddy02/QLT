import type { ClassLabel } from './datasets';
import { createRng } from '../quantum/prng';

export type Point2D = readonly [number, number];

export type SVMKernelConfig =
  | { readonly type: 'linear' }
  | { readonly type: 'rbf'; readonly gamma: number }
  | { readonly type: 'precomputed' };

export interface SVMTrainOptions {
  readonly kernel: SVMKernelConfig;
  readonly C?: number;
  readonly tol?: number;
  readonly maxPasses?: number;
  readonly maxIterations?: number;
  readonly seed?: number;
  /** Required when kernel.type === 'precomputed': N_train x N_train Gram matrix. */
  readonly precomputedGram?: readonly (readonly number[])[];
}

export interface TrainedSVM {
  readonly kernel: SVMKernelConfig;
  readonly C: number;
  readonly b: number;
  readonly supportIndices: readonly number[];
  readonly supportVectors: readonly Point2D[];
  readonly supportLabels: readonly ClassLabel[];
  readonly supportAlphas: readonly number[];
  readonly totalAlphas: readonly number[];
  readonly trainTimeMs: number;
  readonly passes: number;
  decisionFunction: (points: readonly Point2D[]) => number[];
  predict: (points: readonly Point2D[]) => ClassLabel[];
  /** For precomputed kernels: K_query_train has shape [nQuery][nTrain]. */
  decisionFunctionFromKernel: (kQueryTrain: readonly (readonly number[])[]) => number[];
  predictFromKernel: (kQueryTrain: readonly (readonly number[])[]) => ClassLabel[];
}

function evalKernel(a: Point2D, b: Point2D, kernel: SVMKernelConfig): number {
  if (kernel.type === 'linear') {
    return a[0] * b[0] + a[1] * b[1];
  }
  if (kernel.type === 'rbf') {
    const d0 = a[0] - b[0];
    const d1 = a[1] - b[1];
    return Math.exp(-kernel.gamma * (d0 * d0 + d1 * d1));
  }
  throw new Error('Cannot evaluate pointwise kernel for precomputed kernel type');
}

/**
 * Sequential Minimal Optimization (SMO) binary SVM solver (Platt 1998).
 * Supports Linear, RBF, and Precomputed Gram matrices.
 */
export function trainSVM(
  trainX: readonly Point2D[],
  trainY: readonly ClassLabel[],
  options: SVMTrainOptions
): TrainedSVM {
  const t0 = performance.now();
  const n = trainX.length;
  if (n === 0 || n !== trainY.length) {
    throw new Error(`Invalid training data dimensions: X=${n}, y=${trainY.length}`);
  }

  const C = options.C ?? 1.0;
  if (C <= 0) {
    throw new RangeError(`Regularization C must be > 0, got ${C}`);
  }
  const tol = options.tol ?? 1e-4;
  const maxPasses = options.maxPasses ?? 20;
  const maxIterations = options.maxIterations ?? 4000;
  const rng = createRng(options.seed ?? 42);

  // Build or validate Gram matrix K[i][j]
  const K: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  if (options.kernel.type === 'precomputed') {
    const gram = options.precomputedGram;
    if (!gram || gram.length !== n) {
      throw new Error('precomputedGram must be an N x N matrix matching trainX');
    }
    for (let i = 0; i < n; i++) {
      const row = gram[i]!;
      if (row.length !== n) {
        throw new Error(`precomputedGram row ${i} has length ${row.length}, expected ${n}`);
      }
      for (let j = 0; j < n; j++) {
        K[i]![j] = row[j]!;
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const val = evalKernel(trainX[i]!, trainX[j]!, options.kernel);
        K[i]![j] = val;
        K[j]![i] = val;
      }
    }
  }

  const alphas = new Float64Array(n);
  let b = 0;

  // Cache f_i = sum_j alpha_j y_j K(x_j, x_i) + b
  const fCache = new Float64Array(n);

  let passes = 0;
  let totalIters = 0;

  while (passes < maxPasses && totalIters < maxIterations) {
    let numChangedAlphas = 0;
    totalIters++;

    for (let i = 0; i < n; i++) {
      const yi = trainY[i]!;
      const Ei = fCache[i]! - yi;
      const ai = alphas[i]!;

      if ((yi * Ei < -tol && ai < C) || (yi * Ei > tol && ai > 0)) {
        // Select j != i using maximum |Ei - Ej| heuristic, fallback to seeded random
        let j = -1;
        let maxStep = 0;
        for (let k = 0; k < n; k++) {
          if (k === i) continue;
          const step = Math.abs(Ei - (fCache[k]! - trainY[k]!));
          if (step > maxStep) {
            maxStep = step;
            j = k;
          }
        }
        if (j === -1 || maxStep < 1e-12) {
          j = Math.floor(rng() * (n - 1));
          if (j >= i) j++;
        }

        const yj = trainY[j]!;
        const aj = alphas[j]!;
        const Ej = fCache[j]! - yj;

        const alphaIOld = ai;
        const alphaJOld = aj;

        let L: number;
        let H: number;
        if (yi !== yj) {
          L = Math.max(0, aj - ai);
          H = Math.min(C, C + aj - ai);
        } else {
          L = Math.max(0, ai + aj - C);
          H = Math.min(C, ai + aj);
        }
        if (Math.abs(L - H) < 1e-12) continue;

        const eta = 2 * K[i]![j]! - K[i]![i]! - K[j]![j]!;
        if (eta >= -1e-12) continue;

        let alphaJNew = alphaJOld - (yj * (Ei - Ej)) / eta;
        if (alphaJNew > H) alphaJNew = H;
        else if (alphaJNew < L) alphaJNew = L;

        if (Math.abs(alphaJNew - alphaJOld) < 1e-6) continue;

        const alphaINew = alphaIOld + yi * yj * (alphaJOld - alphaJNew);

        const b1 =
          b -
          Ei -
          yi * (alphaINew - alphaIOld) * K[i]![i]! -
          yj * (alphaJNew - alphaJOld) * K[i]![j]!;
        const b2 =
          b -
          Ej -
          yi * (alphaINew - alphaIOld) * K[i]![j]! -
          yj * (alphaJNew - alphaJOld) * K[j]![j]!;

        let bNew: number;
        if (alphaINew > 0 && alphaINew < C) {
          bNew = b1;
        } else if (alphaJNew > 0 && alphaJNew < C) {
          bNew = b2;
        } else {
          bNew = 0.5 * (b1 + b2);
        }

        const dAi = yi * (alphaINew - alphaIOld);
        const dAj = yj * (alphaJNew - alphaJOld);
        const dB = bNew - b;

        for (let k = 0; k < n; k++) {
          fCache[k] = fCache[k]! + dAi * K[i]![k]! + dAj * K[j]![k]! + dB;
        }

        alphas[i] = alphaINew;
        alphas[j] = alphaJNew;
        b = bNew;
        numChangedAlphas++;
      }
    }

    if (numChangedAlphas === 0) {
      passes++;
    } else {
      passes = 0;
    }
  }

  const supportIndices: number[] = [];
  const supportVectors: Point2D[] = [];
  const supportLabels: ClassLabel[] = [];
  const supportAlphas: number[] = [];

  for (let i = 0; i < n; i++) {
    if (alphas[i]! > 1e-7) {
      supportIndices.push(i);
      supportVectors.push(trainX[i]!);
      supportLabels.push(trainY[i]!);
      supportAlphas.push(alphas[i]!);
    }
  }

  const totalAlphas = Array.from(alphas);
  const trainTimeMs = performance.now() - t0;

  const decisionFunction = (points: readonly Point2D[]): number[] => {
    if (options.kernel.type === 'precomputed') {
      throw new Error(
        'Use decisionFunctionFromKernel(K_query_train) for precomputed kernels'
      );
    }
    return points.map((pt) => {
      let score = b;
      for (let s = 0; s < supportVectors.length; s++) {
        score +=
          supportAlphas[s]! *
          supportLabels[s]! *
          evalKernel(supportVectors[s]!, pt, options.kernel);
      }
      return score;
    });
  };

  const predict = (points: readonly Point2D[]): ClassLabel[] =>
    decisionFunction(points).map((s) => (s >= 0 ? 1 : -1));

  const decisionFunctionFromKernel = (
    kQueryTrain: readonly (readonly number[])[]
  ): number[] => {
    return kQueryTrain.map((row) => {
      if (row.length !== n) {
        throw new Error(`Kernel row length ${row.length} does not match train size ${n}`);
      }
      let score = b;
      for (let s = 0; s < supportIndices.length; s++) {
        const idx = supportIndices[s]!;
        score += supportAlphas[s]! * supportLabels[s]! * row[idx]!;
      }
      return score;
    });
  };

  const predictFromKernel = (
    kQueryTrain: readonly (readonly number[])[]
  ): ClassLabel[] => decisionFunctionFromKernel(kQueryTrain).map((s) => (s >= 0 ? 1 : -1));

  return {
    kernel: options.kernel,
    C,
    b,
    supportIndices,
    supportVectors,
    supportLabels,
    supportAlphas,
    totalAlphas,
    trainTimeMs,
    passes: totalIters,
    decisionFunction,
    predict,
    decisionFunctionFromKernel,
    predictFromKernel,
  };
}
