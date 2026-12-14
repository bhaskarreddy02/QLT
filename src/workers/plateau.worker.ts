import { createRng } from '../quantum/prng';
import {
  type PlateauCostType,
  computeFirstLayerGradient,
  sampleMcCleanCircuit,
  unbiasedVariance,
} from '../quantum/plateau';

export interface PlateauWorkerRequest {
  type: 'run_sweep';
  runId: number;
  minQubits: number;
  maxQubits: number;
  depth: number;
  numInits: number;
  costType: PlateauCostType;
  seed: number;
}

export type PlateauWorkerResponse =
  | {
      type: 'qubit_result';
      runId: number;
      numQubits: number;
      meanGrad: number;
      variance: number;
      completedQubits: number;
      totalQubits: number;
    }
  | {
      type: 'sweep_done';
      runId: number;
      elapsedMs: number;
    }
  | {
      type: 'error';
      runId: number;
      message: string;
    };

let activeRunId = 0;

self.onmessage = (event: MessageEvent<PlateauWorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== 'run_sweep') return;

  activeRunId = msg.runId;
  const t0 = performance.now();
  const totalQubits = msg.maxQubits - msg.minQubits + 1;
  let currentQubit = msg.minQubits;

  const processNextQubit = () => {
    try {
      if (activeRunId !== msg.runId || currentQubit > msg.maxQubits) {
        if (activeRunId === msg.runId) {
          self.postMessage({
            type: 'sweep_done',
            runId: msg.runId,
            elapsedMs: performance.now() - t0,
          } satisfies PlateauWorkerResponse);
        }
        return;
      }

      const n = currentQubit;
      const rng = createRng(msg.seed + n * 1009);
      const grads: number[] = new Array<number>(msg.numInits);

      for (let i = 0; i < msg.numInits; i++) {
        if (activeRunId !== msg.runId) return;
        const sample = sampleMcCleanCircuit(n, msg.depth, rng);
        grads[i] = computeFirstLayerGradient(sample, msg.costType);
      }

      const stats = unbiasedVariance(grads);
      self.postMessage({
        type: 'qubit_result',
        runId: msg.runId,
        numQubits: n,
        meanGrad: stats.mean,
        variance: stats.variance,
        completedQubits: n - msg.minQubits + 1,
        totalQubits,
      } satisfies PlateauWorkerResponse);

      currentQubit++;
      setTimeout(processNextQubit, 0);
    } catch (err) {
      self.postMessage({
        type: 'error',
        runId: msg.runId,
        message: err instanceof Error ? err.message : String(err),
      } satisfies PlateauWorkerResponse);
    }
  };

  processNextQubit();
};
