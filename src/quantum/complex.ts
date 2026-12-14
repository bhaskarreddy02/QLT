export interface Complex {
  readonly re: number;
  readonly im: number;
}

export function complex(re: number, im = 0): Complex {
  return { re, im };
}

export function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function cConj(a: Complex): Complex {
  return { re: a.re, im: -a.im };
}

export function cAbs2(a: Complex): number {
  return a.re * a.re + a.im * a.im;
}

export function cAbs(a: Complex): number {
  return Math.hypot(a.re, a.im);
}

/**
 * Returns e^(i * theta) = cos(theta) + i * sin(theta).
 */
export function cExpI(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) };
}

export function cApproxEq(a: Complex, b: Complex, tol = 1e-10): boolean {
  return Math.abs(a.re - b.re) <= tol && Math.abs(a.im - b.im) <= tol;
}
