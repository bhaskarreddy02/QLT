export interface AdamConfig {
  readonly lr: number;
  readonly beta1?: number;
  readonly beta2?: number;
  readonly eps?: number;
}

export interface AdamState {
  readonly m: Float64Array;
  readonly v: Float64Array;
  t: number;
}

export function createAdamState(paramCount: number): AdamState {
  return {
    m: new Float64Array(paramCount),
    v: new Float64Array(paramCount),
    t: 0,
  };
}

/**
 * Performs one in-place Adam parameter update step and returns the updated parameters.
 */
export function stepAdam(
  params: Float64Array,
  grads: Float64Array,
  state: AdamState,
  config: AdamConfig
): Float64Array {
  const beta1 = config.beta1 ?? 0.9;
  const beta2 = config.beta2 ?? 0.999;
  const eps = config.eps ?? 1e-8;
  const lr = config.lr;

  state.t += 1;
  const b1Corr = 1 - Math.pow(beta1, state.t);
  const b2Corr = 1 - Math.pow(beta2, state.t);

  const next = new Float64Array(params.length);
  for (let i = 0; i < params.length; i++) {
    const g = grads[i]!;
    state.m[i] = beta1 * state.m[i]! + (1 - beta1) * g;
    state.v[i] = beta2 * state.v[i]! + (1 - beta2) * g * g;
    const mHat = state.m[i]! / b1Corr;
    const vHat = state.v[i]! / b2Corr;
    next[i] = params[i]! - (lr * mHat) / (Math.sqrt(vHat) + eps);
  }
  return next;
}
