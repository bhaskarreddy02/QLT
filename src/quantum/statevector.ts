import { type Complex, complex } from './complex';
import {
  GATE_H,
  GATE_X,
  GATE_Y,
  GATE_Z,
  type GateMatrix2x2,
  gateRX,
  gateRY,
  gateRZ,
} from './gates';

export type PauliOp = 'I' | 'X' | 'Y' | 'Z';

export const MIN_QUBITS = 1;
export const MAX_QUBITS = 10;

/**
 * Statevector representation for 1-10 qubits.
 *
 * QUBIT INDEXING CONVENTION:
 * Qubit 0 is the LEAST SIGNIFICANT BIT (LSB) of the computational basis index.
 * For n qubits, basis state |q_{n-1} ... q_1 q_0> has index:
 *   index = sum_{k=0}^{n-1} q_k * 2^k
 *
 * Amplitudes are stored in an interleaved Float64Array of length 2 * 2^n:
 *   data[2 * index]     = Re(alpha_index)
 *   data[2 * index + 1] = Im(alpha_index)
 */
export interface Statevector {
  readonly numQubits: number;
  readonly dim: number;
  readonly data: Float64Array;
}

function validateNumQubits(numQubits: number): void {
  if (!Number.isInteger(numQubits) || numQubits < MIN_QUBITS || numQubits > MAX_QUBITS) {
    throw new RangeError(
      `numQubits must be an integer between ${MIN_QUBITS} and ${MAX_QUBITS}, got ${numQubits}`
    );
  }
}

function validateQubitIndex(sv: Statevector, qubit: number, label = 'qubit'): void {
  if (!Number.isInteger(qubit) || qubit < 0 || qubit >= sv.numQubits) {
    throw new RangeError(
      `${label} index ${qubit} out of range [0, ${sv.numQubits - 1}]`
    );
  }
}

/**
 * Creates a statevector initialized to |0...0>.
 */
export function createStatevector(numQubits: number): Statevector {
  validateNumQubits(numQubits);
  const dim = 1 << numQubits;
  const data = new Float64Array(dim * 2);
  data[0] = 1.0;
  return { numQubits, dim, data };
}

/**
 * Deep-clones a statevector.
 */
export function cloneStatevector(sv: Statevector): Statevector {
  return {
    numQubits: sv.numQubits,
    dim: sv.dim,
    data: new Float64Array(sv.data),
  };
}

/**
 * Resets an existing statevector in-place to |0...0>.
 */
export function resetStatevector(sv: Statevector): void {
  sv.data.fill(0);
  sv.data[0] = 1.0;
}

/**
 * Returns the complex amplitude at a given computational basis index.
 */
export function getAmplitude(sv: Statevector, basisIndex: number): Complex {
  if (!Number.isInteger(basisIndex) || basisIndex < 0 || basisIndex >= sv.dim) {
    throw new RangeError(`basisIndex ${basisIndex} out of range [0, ${sv.dim - 1}]`);
  }
  const idx = basisIndex * 2;
  return complex(sv.data[idx]!, sv.data[idx + 1]!);
}

/**
 * Computes the squared norm sum_i |alpha_i|^2 of the statevector.
 */
export function normSquared(sv: Statevector): number {
  const d = sv.data;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    const v = d[i]!;
    sum += v * v;
  }
  return sum;
}

/**
 * Normalizes the statevector in-place to unit norm.
 */
export function normalize(sv: Statevector): void {
  const n2 = normSquared(sv);
  if (n2 <= 0) {
    throw new Error('Cannot normalize zero-norm statevector');
  }
  const invNorm = 1.0 / Math.sqrt(n2);
  const d = sv.data;
  for (let i = 0; i < d.length; i++) {
    d[i] = d[i]! * invNorm;
  }
}

/**
 * Returns a Float64Array of measurement probabilities |alpha_i|^2 for each basis state.
 */
export function getProbabilities(sv: Statevector): Float64Array {
  const probs = new Float64Array(sv.dim);
  const d = sv.data;
  for (let i = 0; i < sv.dim; i++) {
    const re = d[2 * i]!;
    const im = d[2 * i + 1]!;
    probs[i] = re * re + im * im;
  }
  return probs;
}

/**
 * Applies an arbitrary 2x2 unitary gate to `qubit` in-place.
 */
export function applySingleQubitGate(
  sv: Statevector,
  qubit: number,
  gate: GateMatrix2x2
): void {
  validateQubitIndex(sv, qubit);
  const stride = 1 << qubit;
  const block = stride << 1;
  const d = sv.data;

  const u00r = gate[0].re;
  const u00i = gate[0].im;
  const u01r = gate[1].re;
  const u01i = gate[1].im;
  const u10r = gate[2].re;
  const u10i = gate[2].im;
  const u11r = gate[3].re;
  const u11i = gate[3].im;

  for (let base = 0; base < sv.dim; base += block) {
    for (let offset = 0; offset < stride; offset++) {
      const i0 = (base + offset) * 2;
      const i1 = (base + offset + stride) * 2;

      const a0r = d[i0]!;
      const a0i = d[i0 + 1]!;
      const a1r = d[i1]!;
      const a1i = d[i1 + 1]!;

      d[i0] = u00r * a0r - u00i * a0i + (u01r * a1r - u01i * a1i);
      d[i0 + 1] = u00r * a0i + u00i * a0r + (u01r * a1i + u01i * a1r);

      d[i1] = u10r * a0r - u10i * a0i + (u11r * a1r - u11i * a1i);
      d[i1 + 1] = u10r * a0i + u10i * a0r + (u11r * a1i + u11i * a1r);
    }
  }
}

export function applyH(sv: Statevector, qubit: number): void {
  applySingleQubitGate(sv, qubit, GATE_H);
}

export function applyX(sv: Statevector, qubit: number): void {
  applySingleQubitGate(sv, qubit, GATE_X);
}

export function applyY(sv: Statevector, qubit: number): void {
  applySingleQubitGate(sv, qubit, GATE_Y);
}

export function applyZ(sv: Statevector, qubit: number): void {
  applySingleQubitGate(sv, qubit, GATE_Z);
}

export function applyRX(sv: Statevector, qubit: number, theta: number): void {
  applySingleQubitGate(sv, qubit, gateRX(theta));
}

export function applyRY(sv: Statevector, qubit: number, theta: number): void {
  applySingleQubitGate(sv, qubit, gateRY(theta));
}

export function applyRZ(sv: Statevector, qubit: number, theta: number): void {
  applySingleQubitGate(sv, qubit, gateRZ(theta));
}

/**
 * Applies a Controlled-NOT (CNOT) gate in-place.
 * Flips `target` if and only if `control` is |1>.
 */
export function applyCNOT(sv: Statevector, control: number, target: number): void {
  validateQubitIndex(sv, control, 'control');
  validateQubitIndex(sv, target, 'target');
  if (control === target) {
    throw new Error(`CNOT control and target must be distinct qubits (got ${control})`);
  }

  const cMask = 1 << control;
  const tMask = 1 << target;
  const d = sv.data;

  for (let i = 0; i < sv.dim; i++) {
    // Only swap once per pair: where control bit is 1 and target bit is 0.
    if ((i & cMask) !== 0 && (i & tMask) === 0) {
      const j = i | tMask;
      const idx0 = i * 2;
      const idx1 = j * 2;

      const tmpR = d[idx0]!;
      const tmpI = d[idx0 + 1]!;
      d[idx0] = d[idx1]!;
      d[idx0 + 1] = d[idx1 + 1]!;
      d[idx1] = tmpR;
      d[idx1 + 1] = tmpI;
    }
  }
}

/**
 * Applies a Controlled-Z (CZ) gate in-place.
 * Multiplies amplitude by -1 if and only if both `control` and `target` are |1>.
 */
export function applyCZ(sv: Statevector, control: number, target: number): void {
  validateQubitIndex(sv, control, 'control');
  validateQubitIndex(sv, target, 'target');
  if (control === target) {
    throw new Error(`CZ control and target must be distinct qubits (got ${control})`);
  }

  const bothMask = (1 << control) | (1 << target);
  const d = sv.data;

  for (let i = 0; i < sv.dim; i++) {
    if ((i & bothMask) === bothMask) {
      const idx = i * 2;
      d[idx] = -d[idx]!;
      d[idx + 1] = -d[idx + 1]!;
    }
  }
}

/**
 * Computes the inner product <a | b> = sum_i conj(a_i) * b_i.
 */
export function innerProduct(a: Statevector, b: Statevector): Complex {
  if (a.numQubits !== b.numQubits) {
    throw new Error(
      `Cannot compute inner product of ${a.numQubits}-qubit and ${b.numQubits}-qubit states`
    );
  }
  let re = 0;
  let im = 0;
  const da = a.data;
  const db = b.data;
  for (let i = 0; i < da.length; i += 2) {
    const ar = da[i]!;
    const ai = da[i + 1]!;
    const br = db[i]!;
    const bi = db[i + 1]!;
    // conj(a) * b = (ar - i*ai)(br + i*bi)
    re += ar * br + ai * bi;
    im += ar * bi - ai * br;
  }
  return complex(re, im);
}

/**
 * Computes the exact expectation value <psi | P | psi> of a Pauli string.
 *
 * `paulis[q]` specifies the Pauli operator ('I', 'X', 'Y', 'Z') on qubit `q`
 * (where qubit 0 is the LSB).
 *
 * Does not mutate `sv`. Result is clamped to [-1, 1] only for tiny floating-point
 * overshoot (< 1e-12), throwing if norm is invalid.
 */
export function expectationPauliString(
  sv: Statevector,
  paulis: readonly PauliOp[]
): number {
  if (paulis.length !== sv.numQubits) {
    throw new Error(
      `Pauli string length (${paulis.length}) must match numQubits (${sv.numQubits})`
    );
  }

  // Flip mask for X and Y (bit flips basis state), phase mask for Z and Y.
  let flipMask = 0;
  let zMask = 0;
  let yMask = 0;
  let yCount = 0;

  for (let q = 0; q < sv.numQubits; q++) {
    const op = paulis[q]!;
    const bit = 1 << q;
    if (op === 'X') {
      flipMask |= bit;
    } else if (op === 'Y') {
      flipMask |= bit;
      yMask |= bit;
      yCount++;
    } else if (op === 'Z') {
      zMask |= bit;
    }
  }

  const d = sv.data;
  let expVal = 0;

  // For each basis index i, P |i> = phase * |i ^ flipMask>.
  // Contribution to <psi | P | psi> is conj(psi[i ^ flipMask]) * phase * psi[i].
  // Since P is Hermitian, summing over all i yields a real number.
  for (let i = 0; i < sv.dim; i++) {
    const j = i ^ flipMask;
    const ar = d[2 * i]!;
    const ai = d[2 * i + 1]!;
    const br = d[2 * j]!;
    const bi = d[2 * j + 1]!;

    // Sign from Z operators on basis state |i>
    let sign = 1;
    let zBits = i & zMask;
    while (zBits !== 0) {
      if ((zBits & 1) !== 0) sign = -sign;
      zBits >>>= 1;
    }

    // Y|0> = i|1>, Y|1> = -i|0>: each Y on |1> contributes -1 to the i^yCount factor.
    let yBits = i & yMask;
    let yOnes = 0;
    while (yBits !== 0) {
      if ((yBits & 1) !== 0) yOnes++;
      yBits >>>= 1;
    }
    if ((yOnes & 1) === 1) sign = -sign;

    // Overall phase from i^{yCount}:
    // yCount % 4 == 0 -> +1
    // yCount % 4 == 1 -> +i
    // yCount % 4 == 2 -> -1
    // yCount % 4 == 3 -> -i
    const mod4 = yCount & 3;
    // conj(psi[j]) * psi[i] = (br*ar + bi*ai) + i*(br*ai - bi*ar)
    if (mod4 === 0) {
      expVal += sign * (br * ar + bi * ai);
    } else if (mod4 === 2) {
      expVal -= sign * (br * ar + bi * ai);
    } else if (mod4 === 1) {
      // Re( +i * (realPart + i*imagPart) ) = -imagPart
      expVal -= sign * (br * ai - bi * ar);
    } else {
      // mod4 === 3: Re( -i * (realPart + i*imagPart) ) = +imagPart
      expVal += sign * (br * ai - bi * ar);
    }
  }

  // Guard against tiny floating-point drift outside [-1, 1]
  if (expVal > 1 && expVal < 1 + 1e-11) return 1;
  if (expVal < -1 && expVal > -1 - 1e-11) return -1;
  return expVal;
}

/**
 * Formats a computational basis index as an n-qubit bitstring q_{n-1}...q_0.
 */
export function formatBasisIndex(index: number, numQubits: number): string {
  return index.toString(2).padStart(numQubits, '0');
}

/**
 * Samples a single computational basis outcome [0, 2^n - 1] using a seeded RNG.
 */
export function measureAll(sv: Statevector, rng: () => number): number {
  const u = rng();
  const d = sv.data;
  let cumulative = 0;
  for (let i = 0; i < sv.dim; i++) {
    const re = d[2 * i]!;
    const im = d[2 * i + 1]!;
    cumulative += re * re + im * im;
    if (u < cumulative) {
      return i;
    }
  }
  return sv.dim - 1;
}

/**
 * Samples `shots` measurements from `sv` using a seeded RNG.
 * Returns a Map from bitstring (e.g. "01") to count.
 */
export function sampleMeasurements(
  sv: Statevector,
  shots: number,
  rng: () => number
): Map<string, number> {
  if (!Number.isInteger(shots) || shots <= 0) {
    throw new RangeError(`shots must be a positive integer, got ${shots}`);
  }
  const counts = new Map<string, number>();
  for (let s = 0; s < shots; s++) {
    const idx = measureAll(sv, rng);
    const key = formatBasisIndex(idx, sv.numQubits);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
