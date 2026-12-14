import { cAbs2 } from './complex';
import {
  type Statevector,
  applyCNOT,
  applyH,
  applyRY,
  applyRZ,
  createStatevector,
  expectationPauliString,
  innerProduct,
} from './statevector';

export type FeatureMapType = 'ry_angle' | 'zz_feature_map';

export interface FeatureMapConfig {
  readonly type: FeatureMapType;
  /** Number of repetitions (used by zz_feature_map, 1..4). */
  readonly reps: number;
}

export type ExpectationObservable = 'Z0' | 'Z1' | 'X0' | 'X1' | 'Z0Z1' | 'X0X1';

export const OBSERVABLE_LABELS: Record<ExpectationObservable, string> = {
  Z0: '⟨Z₀⟩',
  Z1: '⟨Z₁⟩',
  X0: '⟨X₀⟩',
  X1: '⟨X₁⟩',
  Z0Z1: '⟨Z₀Z₁⟩',
  X0X1: '⟨X₀X₁⟩',
};

/**
 * Encodes a 2D input x = [x0, x1] into a 2-qubit quantum state |phi(x)>.
 *
 * - ry_angle: RY(x0) on q0, RY(x1) on q1 (product state; classically tractable).
 * - zz_feature_map: Havlicek et al. (2019) 2-qubit ZZFeatureMap repeated `reps` times:
 *   H(0), H(1), RZ(2*x0)(0), RZ(2*x1)(1), CNOT(0,1), RZ(2*(pi-x0)*(pi-x1))(1), CNOT(0,1).
 */
export function encodeFeatureMap(
  x: readonly [number, number],
  config: FeatureMapConfig
): Statevector {
  const sv = createStatevector(2);
  const x0 = x[0];
  const x1 = x[1];

  if (config.type === 'ry_angle') {
    applyRY(sv, 0, x0);
    applyRY(sv, 1, x1);
    return sv;
  }

  const reps = Math.max(1, Math.min(6, Math.round(config.reps)));
  const phi01 = 2 * (Math.PI - x0) * (Math.PI - x1);

  for (let r = 0; r < reps; r++) {
    applyH(sv, 0);
    applyH(sv, 1);
    applyRZ(sv, 0, 2 * x0);
    applyRZ(sv, 1, 2 * x1);
    applyCNOT(sv, 0, 1);
    applyRZ(sv, 1, phi01);
    applyCNOT(sv, 0, 1);
  }

  return sv;
}

/**
 * Evaluates the quantum kernel K(a, b) = |<phi(a) | phi(b)>|^2.
 */
export function evaluateQuantumKernel(
  a: readonly [number, number],
  b: readonly [number, number],
  config: FeatureMapConfig
): number {
  const svA = encodeFeatureMap(a, config);
  const svB = encodeFeatureMap(b, config);
  const overlap = innerProduct(svA, svB);
  return Math.min(1, Math.max(0, cAbs2(overlap)));
}

/**
 * Computes the symmetric Gram matrix K[i][j] = |<phi(x_i) | phi(x_j)>|^2
 * for a single list of points.
 */
export function computeQuantumGramMatrix(
  points: readonly (readonly [number, number])[],
  config: FeatureMapConfig
): number[][] {
  const states = points.map((p) => encodeFeatureMap(p, config));
  const n = states.length;
  const K: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  for (let i = 0; i < n; i++) {
    K[i]![i] = 1.0;
    for (let j = i + 1; j < n; j++) {
      const val = Math.min(1, Math.max(0, cAbs2(innerProduct(states[i]!, states[j]!))));
      K[i]![j] = val;
      K[j]![i] = val;
    }
  }
  return K;
}

/**
 * Computes the cross-kernel matrix K[i][j] = |<phi(query_i) | phi(train_j)>|^2.
 */
export function computeQuantumCrossKernelMatrix(
  queryPoints: readonly (readonly [number, number])[],
  trainStates: readonly Statevector[],
  config: FeatureMapConfig
): number[][] {
  const queryStates = queryPoints.map((p) => encodeFeatureMap(p, config));
  return queryStates.map((qs) =>
    trainStates.map((ts) => Math.min(1, Math.max(0, cAbs2(innerProduct(qs, ts)))))
  );
}

/**
 * Computes all 6 selectable 2-qubit Pauli expectation values for a statevector.
 */
export function computeStateObservables(
  sv: Statevector
): Record<ExpectationObservable, number> {
  return {
    Z0: expectationPauliString(sv, ['Z', 'I']),
    Z1: expectationPauliString(sv, ['I', 'Z']),
    X0: expectationPauliString(sv, ['X', 'I']),
    X1: expectationPauliString(sv, ['I', 'X']),
    Z0Z1: expectationPauliString(sv, ['Z', 'Z']),
    X0X1: expectationPauliString(sv, ['X', 'X']),
  };
}
