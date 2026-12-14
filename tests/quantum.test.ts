import { describe, expect, it } from 'vitest';
import {
  GATE_H,
  GATE_I,
  GATE_X,
  GATE_Y,
  GATE_Z,
  applyCNOT,
  applyCZ,
  applyH,
  applyRX,
  applyRY,
  applyRZ,
  applyX,
  applyY,
  applyZ,
  cApproxEq,
  complex,
  createRng,
  createStatevector,
  expectationPauliString,
  gateRX,
  gateRY,
  gateRZ,
  getAmplitude,
  getProbabilities,
  innerProduct,
  isUnitary2x2,
  normSquared,
  sampleMeasurements,
} from '../src/quantum';

const TOL = 1e-10;

describe('Quantum Gates & Unitarity', () => {
  it('verifies U†U = I for all fixed and parameterized single-qubit gates', () => {
    expect(isUnitary2x2(GATE_I, TOL)).toBe(true);
    expect(isUnitary2x2(GATE_H, TOL)).toBe(true);
    expect(isUnitary2x2(GATE_X, TOL)).toBe(true);
    expect(isUnitary2x2(GATE_Y, TOL)).toBe(true);
    expect(isUnitary2x2(GATE_Z, TOL)).toBe(true);

    const angles = [0, 0.37, Math.PI / 4, Math.PI / 2, Math.PI, -1.23, 5.1];
    for (const theta of angles) {
      expect(isUnitary2x2(gateRX(theta), TOL)).toBe(true);
      expect(isUnitary2x2(gateRY(theta), TOL)).toBe(true);
      expect(isUnitary2x2(gateRZ(theta), TOL)).toBe(true);
    }
  });
});

describe('Statevector Simulator Core', () => {
  it('validates qubit count bounds (1-10) and preserves norm across operations', () => {
    expect(() => createStatevector(0)).toThrow();
    expect(() => createStatevector(11)).toThrow();

    const sv = createStatevector(10);
    expect(sv.dim).toBe(1024);
    expect(normSquared(sv)).toBeCloseTo(1, 12);

    applyH(sv, 0);
    applyRY(sv, 5, 1.234);
    applyCNOT(sv, 0, 9);
    applyCZ(sv, 5, 9);
    applyRX(sv, 9, -0.75);
    expect(normSquared(sv)).toBeCloseTo(1, 12);
  });

  it('verifies LSB qubit-0 indexing and tensor product structure', () => {
    // 2 qubits: |q1 q0> -> index = 2*q1 + q0
    const sv0 = createStatevector(2);
    applyX(sv0, 0); // |01> -> index 1
    expect(cApproxEq(getAmplitude(sv0, 1), complex(1, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(sv0, 2), complex(0, 0), TOL)).toBe(true);

    const sv1 = createStatevector(2);
    applyX(sv1, 1); // |10> -> index 2
    expect(cApproxEq(getAmplitude(sv1, 2), complex(1, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(sv1, 1), complex(0, 0), TOL)).toBe(true);

    // Tensor product: (H|0>) tensor (X|0>) = (|0>+|1>)/sqrt(2) on q1, |1> on q0
    // => (|01> + |11>)/sqrt(2), indices 1 and 3
    const svTensor = createStatevector(2);
    applyX(svTensor, 0);
    applyH(svTensor, 1);
    expect(cApproxEq(getAmplitude(svTensor, 0), complex(0, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(svTensor, 1), complex(Math.SQRT1_2, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(svTensor, 2), complex(0, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(svTensor, 3), complex(Math.SQRT1_2, 0), TOL)).toBe(true);
  });

  it('produces exact Bell state amplitudes and entanglement correlations', () => {
    const sv = createStatevector(2);
    applyH(sv, 0);
    applyCNOT(sv, 0, 1);

    // |Phi+> = (|00> + |11>)/sqrt(2)
    expect(cApproxEq(getAmplitude(sv, 0), complex(Math.SQRT1_2, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(sv, 1), complex(0, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(sv, 2), complex(0, 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(sv, 3), complex(Math.SQRT1_2, 0), TOL)).toBe(true);

    // Entanglement signature: maximally mixed marginals, perfect ZZ & XX, -1 YY
    expect(expectationPauliString(sv, ['Z', 'I'])).toBeCloseTo(0, 12);
    expect(expectationPauliString(sv, ['I', 'Z'])).toBeCloseTo(0, 12);
    expect(expectationPauliString(sv, ['Z', 'Z'])).toBeCloseTo(1, 12);
    expect(expectationPauliString(sv, ['X', 'X'])).toBeCloseTo(1, 12);
    expect(expectationPauliString(sv, ['Y', 'Y'])).toBeCloseTo(-1, 12);
  });

  it('matches analytical single-qubit rotations RX, RY, RZ', () => {
    const theta = 1.15;

    // RX(theta)|0> = cos(theta/2)|0> - i*sin(theta/2)|1>
    const svX = createStatevector(1);
    applyRX(svX, 0, theta);
    expect(cApproxEq(getAmplitude(svX, 0), complex(Math.cos(theta / 2), 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(svX, 1), complex(0, -Math.sin(theta / 2)), TOL)).toBe(true);
    expect(expectationPauliString(svX, ['Z'])).toBeCloseTo(Math.cos(theta), 12);
    expect(expectationPauliString(svX, ['Y'])).toBeCloseTo(-Math.sin(theta), 12);

    // RY(theta)|0> = cos(theta/2)|0> + sin(theta/2)|1>
    const svY = createStatevector(1);
    applyRY(svY, 0, theta);
    expect(cApproxEq(getAmplitude(svY, 0), complex(Math.cos(theta / 2), 0), TOL)).toBe(true);
    expect(cApproxEq(getAmplitude(svY, 1), complex(Math.sin(theta / 2), 0), TOL)).toBe(true);
    expect(expectationPauliString(svY, ['Z'])).toBeCloseTo(Math.cos(theta), 12);
    expect(expectationPauliString(svY, ['X'])).toBeCloseTo(Math.sin(theta), 12);

    // RZ(theta)|+> = (e^(-i*theta/2)|0> + e^(i*theta/2)|1>)/sqrt(2)
    const svZ = createStatevector(1);
    applyH(svZ, 0);
    applyRZ(svZ, 0, theta);
    expect(expectationPauliString(svZ, ['X'])).toBeCloseTo(Math.cos(theta), 12);
    expect(expectationPauliString(svZ, ['Y'])).toBeCloseTo(Math.sin(theta), 12);
  });

  it('verifies inverse gates return to initial state', () => {
    const sv = createStatevector(3);
    applyH(sv, 0);
    applyRY(sv, 1, 0.8);
    applyCNOT(sv, 0, 2);
    applyCZ(sv, 1, 2);

    // Apply inverses in reverse order
    applyCZ(sv, 1, 2);
    applyCNOT(sv, 0, 2);
    applyRY(sv, 1, -0.8);
    applyH(sv, 0);

    expect(cApproxEq(getAmplitude(sv, 0), complex(1, 0), TOL)).toBe(true);
    for (let i = 1; i < sv.dim; i++) {
      expect(cApproxEq(getAmplitude(sv, i), complex(0, 0), TOL)).toBe(true);
    }

    // Also check X, Y, Z self-inverses and RX/RZ inverses
    const sv1 = createStatevector(1);
    applyX(sv1, 0);
    applyX(sv1, 0);
    applyY(sv1, 0);
    applyY(sv1, 0);
    applyZ(sv1, 0);
    applyZ(sv1, 0);
    applyRX(sv1, 0, 1.7);
    applyRX(sv1, 0, -1.7);
    applyRZ(sv1, 0, -2.3);
    applyRZ(sv1, 0, 2.3);
    expect(cApproxEq(getAmplitude(sv1, 0), complex(1, 0), TOL)).toBe(true);
  });

  it('verifies global phase equivalence for observables and overlap', () => {
    const a = createStatevector(1);
    applyH(a, 0);

    const b = createStatevector(1);
    applyH(b, 0);
    // Multiply by global phase e^{i * 0.9}: RZ(phi) on |0> then X RZ(phi) X...
    // Simpler: apply Y followed by X followed by Z = i * I
    applyZ(b, 0);
    applyX(b, 0);
    applyY(b, 0); // Z X Y |psi> = i |psi>

    const overlap = innerProduct(a, b);
    const fidelity = overlap.re * overlap.re + overlap.im * overlap.im;
    expect(fidelity).toBeCloseTo(1, 12);
    expect(expectationPauliString(a, ['X'])).toBeCloseTo(
      expectationPauliString(b, ['X']),
      12
    );
  });

  it('verifies measurement probabilities sum to 1 and seeded sampling is reproducible', () => {
    const sv = createStatevector(2);
    applyRY(sv, 0, Math.PI / 3); // P(1) = sin^2(pi/6) = 0.25
    applyH(sv, 1);

    const probs = getProbabilities(sv);
    const totalProb = probs.reduce((acc, p) => acc + p, 0);
    expect(totalProb).toBeCloseTo(1, 12);

    const c1 = sampleMeasurements(sv, 2000, createRng(12345));
    const c2 = sampleMeasurements(sv, 2000, createRng(12345));
    expect(Array.from(c1.entries())).toEqual(Array.from(c2.entries()));

    // Check empirical probability of q0=1 ("01" or "11") is near 0.25
    const q0OneCount = (c1.get('01') ?? 0) + (c1.get('11') ?? 0);
    expect(q0OneCount / 2000).toBeCloseTo(0.25, 1);
  });

  it('bounds expectation values within [-1, 1] for arbitrary multi-qubit states', () => {
    const sv = createStatevector(3);
    applyRY(sv, 0, 0.9);
    applyRX(sv, 1, 1.4);
    applyH(sv, 2);
    applyCNOT(sv, 0, 1);
    applyCZ(sv, 1, 2);

    const strings: Array<Array<'I' | 'X' | 'Y' | 'Z'>> = [
      ['I', 'I', 'I'],
      ['X', 'Y', 'Z'],
      ['Y', 'Y', 'Y'],
      ['Z', 'I', 'X'],
      ['Y', 'Z', 'I'],
    ];
    for (const s of strings) {
      const val = expectationPauliString(sv, s);
      expect(val).toBeGreaterThanOrEqual(-1 - TOL);
      expect(val).toBeLessThanOrEqual(1 + TOL);
    }
    expect(expectationPauliString(sv, ['I', 'I', 'I'])).toBeCloseTo(1, 12);
  });
});
