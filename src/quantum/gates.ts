import { type Complex, cAdd, cConj, cMul, complex } from './complex';

/**
 * 2x2 unitary gate matrix in row-major order: [m00, m01, m10, m11].
 */
export type GateMatrix2x2 = readonly [Complex, Complex, Complex, Complex];

const INV_SQRT2 = Math.SQRT1_2;

/**
 * Identity gate: I = [[1, 0], [0, 1]].
 */
export const GATE_I: GateMatrix2x2 = [
  complex(1, 0),
  complex(0, 0),
  complex(0, 0),
  complex(1, 0),
];

/**
 * Hadamard gate: H = (1/sqrt(2)) * [[1, 1], [1, -1]].
 * Maps |0> -> (|0> + |1>)/sqrt(2) and |1> -> (|0> - |1>)/sqrt(2).
 */
export const GATE_H: GateMatrix2x2 = [
  complex(INV_SQRT2, 0),
  complex(INV_SQRT2, 0),
  complex(INV_SQRT2, 0),
  complex(-INV_SQRT2, 0),
];

/**
 * Pauli-X (bit-flip) gate: X = [[0, 1], [1, 0]].
 * Maps |0> -> |1> and |1> -> |0>.
 */
export const GATE_X: GateMatrix2x2 = [
  complex(0, 0),
  complex(1, 0),
  complex(1, 0),
  complex(0, 0),
];

/**
 * Pauli-Y gate: Y = [[0, -i], [i, 0]].
 * Maps |0> -> i|1> and |1> -> -i|0>.
 */
export const GATE_Y: GateMatrix2x2 = [
  complex(0, 0),
  complex(0, -1),
  complex(0, 1),
  complex(0, 0),
];

/**
 * Pauli-Z (phase-flip) gate: Z = [[1, 0], [0, -1]].
 * Maps |0> -> |0> and |1> -> -|1>.
 */
export const GATE_Z: GateMatrix2x2 = [
  complex(1, 0),
  complex(0, 0),
  complex(0, 0),
  complex(-1, 0),
];

/**
 * X-axis rotation: RX(theta) = exp(-i * theta / 2 * X)
 * = [[cos(theta/2), -i*sin(theta/2)], [-i*sin(theta/2), cos(theta/2)]].
 */
export function gateRX(theta: number): GateMatrix2x2 {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);
  return [complex(c, 0), complex(0, -s), complex(0, -s), complex(c, 0)];
}

/**
 * Y-axis rotation: RY(theta) = exp(-i * theta / 2 * Y)
 * = [[cos(theta/2), -sin(theta/2)], [sin(theta/2), cos(theta/2)]].
 */
export function gateRY(theta: number): GateMatrix2x2 {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);
  return [complex(c, 0), complex(-s, 0), complex(s, 0), complex(c, 0)];
}

/**
 * Z-axis rotation: RZ(theta) = exp(-i * theta / 2 * Z)
 * = [[e^(-i*theta/2), 0], [0, e^(i*theta/2)]].
 */
export function gateRZ(theta: number): GateMatrix2x2 {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);
  return [complex(c, -s), complex(0, 0), complex(0, 0), complex(c, s)];
}

/**
 * Conjugate transpose (dagger) of a 2x2 matrix.
 */
export function dagger2x2(u: GateMatrix2x2): GateMatrix2x2 {
  return [cConj(u[0]), cConj(u[2]), cConj(u[1]), cConj(u[3])];
}

/**
 * Multiplies two 2x2 matrices A * B.
 */
export function matMul2x2(a: GateMatrix2x2, b: GateMatrix2x2): GateMatrix2x2 {
  return [
    cAdd(cMul(a[0], b[0]), cMul(a[1], b[2])),
    cAdd(cMul(a[0], b[1]), cMul(a[1], b[3])),
    cAdd(cMul(a[2], b[0]), cMul(a[3], b[2])),
    cAdd(cMul(a[2], b[1]), cMul(a[3], b[3])),
  ];
}

/**
 * Checks whether a 2x2 matrix U satisfies U† U = I within tolerance.
 */
export function isUnitary2x2(u: GateMatrix2x2, tol = 1e-10): boolean {
  const prod = matMul2x2(dagger2x2(u), u);
  return (
    Math.abs(prod[0].re - 1) <= tol &&
    Math.abs(prod[0].im) <= tol &&
    Math.abs(prod[1].re) <= tol &&
    Math.abs(prod[1].im) <= tol &&
    Math.abs(prod[2].re) <= tol &&
    Math.abs(prod[2].im) <= tol &&
    Math.abs(prod[3].re - 1) <= tol &&
    Math.abs(prod[3].im) <= tol
  );
}
