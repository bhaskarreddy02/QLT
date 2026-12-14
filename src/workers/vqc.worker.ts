import { createAdamState, stepAdam } from '../ml/adam';
import type { LabeledPoint } from '../ml/datasets';
import {
  type VQCConfig,
  computeVqcMseLoss,
  computeVqcParameterShiftGradients,
  initVqcParams,
} from '../quantum/vqc';

export type VqcWorkerRequest =
  | {
      type: 'step';
      runId: number;
      dataset: readonly LabeledPoint[];
      params: number[];
      adamM: number[];
      adamV: number[];
      adamT: number;
      config: VQCConfig;
      lr: number;
    }
  | {
      type: 'train';
      runId: number;
      dataset: readonly LabeledPoint[];
      params: number[];
      adamM: number[];
      adamV: number[];
      adamT: number;
      config: VQCConfig;
      lr: number;
      maxSteps: number;
    }
  | {
      type: 'random_starts';
      runId: number;
      dataset: readonly LabeledPoint[];
      config: VQCConfig;
      lr: number;
      baseSeed: number;
      numStarts: number;
      stepsPerStart: number;
    };

export type VqcWorkerResponse =
  | {
      type: 'step_result';
      runId: number;
      params: number[];
      adamM: number[];
      adamV: number[];
      adamT: number;
      loss: number;
      stepTimeMs: number;
    }
  | {
      type: 'train_done';
      runId: number;
    }
  | {
      type: 'random_starts_progress';
      runId: number;
      completed: number;
      total: number;
      result: {
        startIndex: number;
        seed: number;
        initialLoss: number;
        finalLoss: number;
        params: number[];
      };
    }
  | {
      type: 'random_starts_done';
      runId: number;
    }
  | {
      type: 'error';
      runId: number;
      message: string;
    };

let activeRunId = 0;

self.onmessage = (event: MessageEvent<VqcWorkerRequest>) => {
  const msg = event.data;
  activeRunId = msg.runId;

  try {
    if (msg.type === 'step') {
      const t0 = performance.now();
      const params = new Float64Array(msg.params);
      const adam = {
        m: new Float64Array(msg.adamM),
        v: new Float64Array(msg.adamV),
        t: msg.adamT,
      };
      const { loss, grads } = computeVqcParameterShiftGradients(
        msg.dataset,
        params,
        msg.config
      );
      const nextParams = stepAdam(params, grads, adam, { lr: msg.lr });
      const nextLoss = computeVqcMseLoss(msg.dataset, nextParams, msg.config);

      const response: VqcWorkerResponse = {
        type: 'step_result',
        runId: msg.runId,
        params: Array.from(nextParams),
        adamM: Array.from(adam.m),
        adamV: Array.from(adam.v),
        adamT: adam.t,
        loss: Number.isFinite(nextLoss) ? nextLoss : loss,
        stepTimeMs: performance.now() - t0,
      };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'train') {
      let params: Float64Array = new Float64Array(msg.params);
      const adam = {
        m: new Float64Array(msg.adamM),
        v: new Float64Array(msg.adamV),
        t: msg.adamT,
      };

      const runLoop = (remaining: number) => {
        if (activeRunId !== msg.runId || remaining <= 0) {
          self.postMessage({
            type: 'train_done',
            runId: msg.runId,
          } satisfies VqcWorkerResponse);
          return;
        }

        const t0 = performance.now();
        const { grads } = computeVqcParameterShiftGradients(
          msg.dataset,
          params,
          msg.config
        );
        params = stepAdam(params, grads, adam, { lr: msg.lr });
        const nextLoss = computeVqcMseLoss(msg.dataset, params, msg.config);

        self.postMessage({
          type: 'step_result',
          runId: msg.runId,
          params: Array.from(params),
          adamM: Array.from(adam.m),
          adamV: Array.from(adam.v),
          adamT: adam.t,
          loss: nextLoss,
          stepTimeMs: performance.now() - t0,
        } satisfies VqcWorkerResponse);

        // Yield to event loop so pause/cancel messages can be processed immediately
        setTimeout(() => runLoop(remaining - 1), 0);
      };

      runLoop(msg.maxSteps);
      return;
    }

    if (msg.type === 'random_starts') {
      let i = 0;
      const runNextStart = () => {
        if (activeRunId !== msg.runId || i >= msg.numStarts) {
          self.postMessage({
            type: 'random_starts_done',
            runId: msg.runId,
          } satisfies VqcWorkerResponse);
          return;
        }

        const startSeed = msg.baseSeed + i * 101;
        let params: Float64Array = initVqcParams(msg.config.depth, startSeed);
        const adam = createAdamState(params.length);
        const initialLoss = computeVqcMseLoss(msg.dataset, params, msg.config);

        for (let s = 0; s < msg.stepsPerStart; s++) {
          if (activeRunId !== msg.runId) break;
          const { grads } = computeVqcParameterShiftGradients(
            msg.dataset,
            params,
            msg.config
          );
          params = stepAdam(params, grads, adam, { lr: msg.lr });
        }
        const finalLoss = computeVqcMseLoss(msg.dataset, params, msg.config);

        self.postMessage({
          type: 'random_starts_progress',
          runId: msg.runId,
          completed: i + 1,
          total: msg.numStarts,
          result: {
            startIndex: i,
            seed: startSeed,
            initialLoss,
            finalLoss,
            params: Array.from(params),
          },
        } satisfies VqcWorkerResponse);

        i++;
        setTimeout(runNextStart, 0);
      };

      runNextStart();
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      runId: msg.runId,
      message: err instanceof Error ? err.message : String(err),
    } satisfies VqcWorkerResponse);
  }
};
