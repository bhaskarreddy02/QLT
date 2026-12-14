import type { ClassLabel } from './datasets';

export interface ConfusionMatrix {
  readonly tp: number; // true +1, pred +1
  readonly tn: number; // true -1, pred -1
  readonly fp: number; // true -1, pred +1
  readonly fn: number; // true +1, pred -1
}

export interface ModelEvaluation {
  readonly modelName: string;
  readonly configSummary: string;
  readonly trainAccuracy: number;
  readonly testAccuracy: number;
  readonly trainConfusion: ConfusionMatrix;
  readonly testConfusion: ConfusionMatrix;
  readonly trainTimeMs: number;
  readonly paramCount?: number;
}

export function computeConfusionMatrix(
  yTrue: readonly ClassLabel[],
  yPred: readonly ClassLabel[]
): ConfusionMatrix {
  if (yTrue.length !== yPred.length) {
    throw new Error(`Length mismatch: yTrue(${yTrue.length}) vs yPred(${yPred.length})`);
  }
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const yt = yTrue[i]!;
    const yp = yPred[i]!;
    if (yt === 1 && yp === 1) tp++;
    else if (yt === -1 && yp === -1) tn++;
    else if (yt === -1 && yp === 1) fp++;
    else fn++;
  }
  return { tp, tn, fp, fn };
}

export function computeAccuracy(
  yTrue: readonly ClassLabel[],
  yPred: readonly ClassLabel[]
): number {
  if (yTrue.length === 0) return 0;
  let correct = 0;
  for (let i = 0; i < yTrue.length; i++) {
    if (yTrue[i] === yPred[i]) correct++;
  }
  return correct / yTrue.length;
}
