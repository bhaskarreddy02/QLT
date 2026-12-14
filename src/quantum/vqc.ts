import type { ClassLabel, LabeledPoint } from '../ml/datasets';
import { createRng, sampleUniform } from './prng';
import {
  applyCNOT,
  applyRY,
  applyRZ,
  createStatevector,
  expectationPauliString,
} from './statevector';

export interface VQCConfig {
  /** Number of variational layers (1..6). */
  readonly depth: number;
  /** If true, re-encode x = [x0, x1] before every layer. */
  readonly reupload: boolean;
}

export const PARAMS_PER_LAYER = 4; // [RY(q0), RZ(q0), RY(q1), RZ(q1)]

export function getVqcParamCount(depth: number): number {
  return Math.max(1, Math.min(6, Math.round(depth))) * PARAMS_PER_LAYER;
}

export function initVqcParams(depth: number, seed: number): Float64Array {
  const count = getVqcParamCount(depth);
  const rng = createRng(seed);
  const params = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    params[i] = sampleUniform(rng, -Math.PI, Math.PI);
  }
  return params;
}

/**
 * Evaluates the 2-qubit variational quantum classifier output f(x; theta) = <Z0>.
 *
 * Circuit structure:
 * - Initial encoding: RY(x0) on q0, RY(x1) on q1 (unless reupload=true, in which
 *   case encoding is applied at the start of every layer).
 * - For each layer l in 0..depth-1:
 *   RY(theta[4l + 0]) on q0, RZ(theta[4l + 1]) on q0,
 *   RY(theta[4l + 2]) on q1, RZ(theta[4l + 3]) on q1,
 *   CNOT(0, 1).
 */
export function evaluateVqcSingle(
  x: readonly [number, number],
  params: ArrayLike<number>,
  config: VQCConfig
): number {
  const depth = Math.max(1, Math.min(6, Math.round(config.depth)));
  const sv = createStatevector(2);

  if (!config.reupload) {
    applyRY(sv, 0, x[0]);
    applyRY(sv, 1, x[1]);
  }

  for (let l = 0; l < depth; l++) {
    if (config.reupload) {
      applyRY(sv, 0, x[0]);
      applyRY(sv, 1, x[1]);
    }
    const base = l * PARAMS_PER_LAYER;
    applyRY(sv, 0, params[base]!);
    applyRZ(sv, 0, params[base + 1]!);
    applyRY(sv, 1, params[base + 2]!);
    applyRZ(sv, 1, params[base + 3]!);
    applyCNOT(sv, 0, 1);
  }

  return expectationPauliString(sv, ['Z', 'I']);
}

export function predictVqcBatch(
  points: readonly (readonly [number, number])[],
  params: ArrayLike<number>,
  config: VQCConfig
): ClassLabel[] {
  return points.map((x) => (evaluateVqcSingle(x, params, config) >= 0 ? 1 : -1));
}

export function scoreVqcBatch(
  points: readonly (readonly [number, number])[],
  params: ArrayLike<number>,
  config: VQCConfig
): number[] {
  return points.map((x) => evaluateVqcSingle(x, params, config));
}

/**
 * Computes Mean Squared Error loss: (1/N) * sum_i (<Z0>_i - y_i)^2.
 */
export function computeVqcMseLoss(
  dataset: readonly LabeledPoint[],
  params: ArrayLike<number>,
  config: VQCConfig
): number {
  if (dataset.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < dataset.length; i++) {
    const p = dataset[i]!;
    const pred = evaluateVqcSingle(p.x, params, config);
    const diff = pred - p.y;
    total += diff * diff;
  }
  return total / dataset.length;
}

/**
 * Computes exact MSE gradients via the parameter-shift rule:
 *   df/dtheta_k = 0.5 * (f(theta_k + pi/2) - f(theta_k - pi/2))
 *   dL/dtheta_k = (2/N) * sum_i (f(x_i) - y_i) * df(x_i)/dtheta_k
 */
export function computeVqcParameterShiftGradients(
  dataset: readonly LabeledPoint[],
  params: Float64Array,
  config: VQCConfig
): { loss: number; grads: Float64Array } {
  const n = dataset.length;
  const pCount = params.length;
  const grads = new Float64Array(pCount);
  if (n === 0) return { loss: 0, grads };

  const shift = Math.PI / 2;
  const basePreds = new Float64Array(n);
  let lossSum = 0;
  for (let i = 0; i < n; i++) {
    const p = dataset[i]!;
    const pred = evaluateVqcSingle(p.x, params, config);
    basePreds[i] = pred;
    const diff = pred - p.y;
    lossSum += diff * diff;
  }

  const shifted = new Float64Array(params);
  for (let k = 0; k < pCount; k++) {
    const orig = params[k]!;
    let gradSum = 0;

    for (let i = 0; i < n; i++) {
      const p = dataset[i]!;
      shifted[k] = orig + shift;
      const fPlus = evaluateVqcSingle(p.x, shifted, config);
      shifted[k] = orig - shift;
      const fMinus = evaluateVqcSingle(p.x, shifted, config);
      const df = 0.5 * (fPlus - fMinus);
      gradSum += (basePreds[i]! - p.y) * df;
    }

    shifted[k] = orig;
    grads[k] = (2.0 / n) * gradSum;
  }

  return { loss: lossSum / n, grads };
}

/**
 * Central finite-difference gradient helper (used in tests to verify parameter-shift).
 */
export function computeVqcFiniteDiffGradients(
  dataset: readonly LabeledPoint[],
  params: Float64Array,
  config: VQCConfig,
  eps = 1e-6
): Float64Array {
  const grads = new Float64Array(params.length);
  const work = new Float64Array(params);
  for (let k = 0; k < params.length; k++) {
    const orig = params[k]!;
    work[k] = orig + eps;
    const lPlus = computeVqcMseLoss(dataset, work, config);
    work[k] = orig - eps;
    const lMinus = computeVqcMseLoss(dataset, work, config);
    work[k] = orig;
    grads[k] = (lPlus - lMinus) / (2 * eps);
  }
  return grads;
}
