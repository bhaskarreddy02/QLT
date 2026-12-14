import { createRng, sampleUniform } from './prng';
import {
  type Statevector,
  applyCZ,
  applyRX,
  applyRY,
  applyRZ,
  createStatevector,
  expectationPauliString,
} from './statevector';

export type RotationAxis = 'X' | 'Y' | 'Z';
export type PlateauCostType = 'global' | 'local';

export interface PlateauCircuitSample {
  readonly numQubits: number;
  readonly depth: number;
  /** axes[layer * numQubits + qubit] */
  readonly axes: readonly RotationAxis[];
  /** angles[layer * numQubits + qubit] */
  readonly angles: Float64Array;
}

const AXES: readonly RotationAxis[] = ['X', 'Y', 'Z'];

/**
 * Generates a random McClean et al. (2018) circuit instance:
 * RY(pi/4) on all qubits, followed by `depth` layers of random-axis rotations
 * with uniform random angles in [0, 2*pi) and a CZ ladder.
 */
export function sampleMcCleanCircuit(
  numQubits: number,
  depth: number,
  rng: () => number
): PlateauCircuitSample {
  const total = depth * numQubits;
  const axes: RotationAxis[] = new Array<RotationAxis>(total);
  const angles = new Float64Array(total);
  for (let i = 0; i < total; i++) {
    axes[i] = AXES[Math.floor(rng() * 3)]!;
    angles[i] = sampleUniform(rng, 0, 2 * Math.PI);
  }
  return { numQubits, depth, axes, angles };
}

function applyAxisRotation(
  sv: Statevector,
  qubit: number,
  axis: RotationAxis,
  theta: number
): void {
  if (axis === 'X') applyRX(sv, qubit, theta);
  else if (axis === 'Y') applyRY(sv, qubit, theta);
  else applyRZ(sv, qubit, theta);
}

/**
 * Runs the McClean et al. (2018) ansatz and returns the resulting statevector.
 */
export function evaluateMcCleanState(sample: PlateauCircuitSample): Statevector {
  const { numQubits, depth, axes, angles } = sample;
  const sv = createStatevector(numQubits);

  // Initial RY(pi/4) layer on all qubits
  for (let q = 0; q < numQubits; q++) {
    applyRY(sv, q, Math.PI / 4);
  }

  for (let l = 0; l < depth; l++) {
    const base = l * numQubits;
    for (let q = 0; q < numQubits; q++) {
      applyAxisRotation(sv, q, axes[base + q]!, angles[base + q]!);
    }
    for (let q = 0; q < numQubits - 1; q++) {
      applyCZ(sv, q, q + 1);
    }
  }

  return sv;
}

/**
 * Evaluates either:
 * - global cost (Cerezo et al. 2021): 1 - P(|0...0>)
 * - local cost (Cerezo et al. 2021): 1 - (1/n) * sum_q P(q = |0>)
 */
export function evaluatePlateauCost(
  sv: Statevector,
  costType: PlateauCostType
): number {
  if (costType === 'global') {
    const re0 = sv.data[0]!;
    const im0 = sv.data[1]!;
    const pAllZero = re0 * re0 + im0 * im0;
    return 1 - pAllZero;
  }

  // Local cost: P(q = |0>) = (1 + <Z_q>) / 2
  const n = sv.numQubits;
  let sumZeroProb = 0;
  const paulis: Array<'I' | 'Z'> = new Array<'I' | 'Z'>(n).fill('I');
  for (let q = 0; q < n; q++) {
    paulis[q] = 'Z';
    const zExp = expectationPauliString(sv, paulis);
    sumZeroProb += 0.5 * (1 + zExp);
    paulis[q] = 'I';
  }
  return 1 - sumZeroProb / n;
}

/**
 * Computes the exact parameter-shift gradient dC / d(theta_0)
 * for the first-layer, qubit-0 rotation parameter.
 */
export function computeFirstLayerGradient(
  sample: PlateauCircuitSample,
  costType: PlateauCostType
): number {
  const orig = sample.angles[0]!;
  const shift = Math.PI / 2;

  sample.angles[0] = orig + shift;
  const cPlus = evaluatePlateauCost(evaluateMcCleanState(sample), costType);

  sample.angles[0] = orig - shift;
  const cMinus = evaluatePlateauCost(evaluateMcCleanState(sample), costType);

  sample.angles[0] = orig;
  return 0.5 * (cPlus - cMinus);
}

/**
 * Unbiased sample variance: (1 / (M - 1)) * sum_i (x_i - mean)^2.
 */
export function unbiasedVariance(values: readonly number[]): {
  mean: number;
  variance: number;
} {
  const m = values.length;
  if (m < 2) return { mean: values[0] ?? 0, variance: 0 };
  let sum = 0;
  for (let i = 0; i < m; i++) sum += values[i]!;
  const mean = sum / m;
  let sqDiff = 0;
  for (let i = 0; i < m; i++) {
    const d = values[i]! - mean;
    sqDiff += d * d;
  }
  return { mean, variance: sqDiff / (m - 1) };
}

/**
 * Computes a 2D cost landscape over the first two parameters (theta_0, theta_1)
 * for a fixed random circuit initialization.
 */
export function computePlateau2DLandscape(
  numQubits: number,
  depth: number,
  costType: PlateauCostType,
  seed: number,
  gridN = 21
): { axis: number[]; z: number[][] } {
  const rng = createRng(seed);
  const sample = sampleMcCleanCircuit(numQubits, depth, rng);
  const axis: number[] = [];
  for (let i = 0; i < gridN; i++) {
    axis.push(-Math.PI + (2 * Math.PI * i) / (gridN - 1));
  }
  const z: number[][] = [];
  for (let iy = 0; iy < gridN; iy++) {
    const row: number[] = [];
    sample.angles[1] = axis[iy]!;
    for (let ix = 0; ix < gridN; ix++) {
      sample.angles[0] = axis[ix]!;
      row.push(evaluatePlateauCost(evaluateMcCleanState(sample), costType));
    }
    z.push(row);
  }
  return { axis, z };
}
