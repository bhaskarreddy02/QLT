import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import {
  type DatasetName,
  type ModelEvaluation,
  computeAccuracy,
  computeConfusionMatrix,
  createAdamState,
  createDatasetSplit,
  trainSVM,
} from '../ml';
import {
  computeQuantumCrossKernelMatrix,
  computeQuantumGramMatrix,
  encodeFeatureMap,
} from '../quantum/kernel';
import { initVqcParams, predictVqcBatch } from '../quantum/vqc';
import type {
  VqcWorkerRequest,
  VqcWorkerResponse,
} from '../workers/vqc.worker';

export function ModelLeaderboard() {
  const [dataset, setDataset] = useState<DatasetName>('circles');
  const [noise, setNoise] = useState(0.1);
  const [seed, setSeed] = useState(42);
  const [vqcEval, setVqcEval] = useState<ModelEvaluation | null>(null);
  const [isTrainingVqc, setIsTrainingVqc] = useState(false);
  const [vqcStepsDone, setVqcStepsDone] = useState(0);

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  const split = useMemo(
    () =>
      createDatasetSplit({
        name: dataset,
        nSamples: 100,
        noise,
        seed,
        trainRatio: 0.75,
      }),
    [dataset, noise, seed]
  );

  const baselineEvals = useMemo(() => {
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);
    const testY = split.test.map((p) => p.y);

    const lin = trainSVM(trainX, trainY, {
      kernel: { type: 'linear' },
      C: 2.0,
      seed,
    });
    const linEval: ModelEvaluation = {
      modelName: 'Linear SVM (Classical)',
      configSummary: `linear, C=2.0, SVs=${lin.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, lin.predict(trainX)),
      testAccuracy: computeAccuracy(testY, lin.predict(testX)),
      trainConfusion: computeConfusionMatrix(trainY, lin.predict(trainX)),
      testConfusion: computeConfusionMatrix(testY, lin.predict(testX)),
      trainTimeMs: lin.trainTimeMs,
    };

    const rbf = trainSVM(trainX, trainY, {
      kernel: { type: 'rbf', gamma: 1.2 },
      C: 2.0,
      seed,
    });
    const rbfEval: ModelEvaluation = {
      modelName: 'RBF SVM (Classical)',
      configSummary: `rbf, γ=1.2, C=2.0, SVs=${rbf.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, rbf.predict(trainX)),
      testAccuracy: computeAccuracy(testY, rbf.predict(testX)),
      trainConfusion: computeConfusionMatrix(trainY, rbf.predict(trainX)),
      testConfusion: computeConfusionMatrix(testY, rbf.predict(testX)),
      trainTimeMs: rbf.trainTimeMs,
    };

    const tQ0 = performance.now();
    const fmap = { type: 'zz_feature_map' as const, reps: 2 };
    const states = trainX.map((x) => encodeFeatureMap(x, fmap));
    const gram = computeQuantumGramMatrix(trainX, fmap);
    const qSvm = trainSVM(trainX, trainY, {
      kernel: { type: 'precomputed' },
      C: 2.0,
      seed,
      precomputedGram: gram,
    });
    const kTest = computeQuantumCrossKernelMatrix(testX, states, fmap);
    const qTrainPred = qSvm.predictFromKernel(gram);
    const qTestPred = qSvm.predictFromKernel(kTest);
    const qTime = performance.now() - tQ0;

    const qEval: ModelEvaluation = {
      modelName: 'Quantum Kernel SVM',
      configSummary: `ZZFeatureMap(reps=2), C=2.0, SVs=${qSvm.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, qTrainPred),
      testAccuracy: computeAccuracy(testY, qTestPred),
      trainConfusion: computeConfusionMatrix(trainY, qTrainPred),
      testConfusion: computeConfusionMatrix(testY, qTestPred),
      trainTimeMs: qTime,
    };

    return [linEval, rbfEval, qEval];
  }, [split, seed]);

  useEffect(() => {
    const worker = new Worker(
      new URL('../workers/vqc.worker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    let accTime = 0;
    let latestParams: number[] = [];

    worker.onmessage = (event: MessageEvent<VqcWorkerResponse>) => {
      const msg = event.data;
      if (msg.runId !== runIdRef.current) return;

      if (msg.type === 'step_result') {
        latestParams = msg.params;
        accTime += msg.stepTimeMs;
        setVqcStepsDone((s) => s + 1);
      } else if (msg.type === 'train_done') {
        setIsTrainingVqc(false);
        const trainX = split.train.map((p) => p.x);
        const trainY = split.train.map((p) => p.y);
        const testX = split.test.map((p) => p.x);
        const testY = split.test.map((p) => p.y);
        const cfg = { depth: 2, reupload: true };
        const trPred = predictVqcBatch(trainX, latestParams, cfg);
        const tePred = predictVqcBatch(testX, latestParams, cfg);
        setVqcEval({
          modelName: 'Variational Quantum Classifier',
          configSummary: 'L=2, re-upload=true, Adam(lr=0.1, 35 steps)',
          trainAccuracy: computeAccuracy(trainY, trPred),
          testAccuracy: computeAccuracy(testY, tePred),
          trainConfusion: computeConfusionMatrix(trainY, trPred),
          testConfusion: computeConfusionMatrix(testY, tePred),
          trainTimeMs: accTime,
          paramCount: latestParams.length,
        });
      } else if (msg.type === 'error') {
        setIsTrainingVqc(false);
      }
    };

    return () => {
      runIdRef.current += 1;
      worker.terminate();
      workerRef.current = null;
    };
  }, [split]);

  const trainVqcForLeaderboard = () => {
    if (!workerRef.current) return;
    runIdRef.current += 1;
    setVqcStepsDone(0);
    setVqcEval(null);
    setIsTrainingVqc(true);
    const init = Array.from(initVqcParams(2, seed));
    const adam = createAdamState(init.length);
    const req: VqcWorkerRequest = {
      type: 'train',
      runId: runIdRef.current,
      dataset: split.train,
      params: init,
      adamM: Array.from(adam.m),
      adamV: Array.from(adam.v),
      adamT: 0,
      config: { depth: 2, reupload: true },
      lr: 0.1,
      maxSteps: 35,
    };
    workerRef.current.postMessage(req);
  };

  const rows = useMemo(() => {
    const all = vqcEval ? [...baselineEvals, vqcEval] : baselineEvals;
    return [...all].sort((a, b) => b.testAccuracy - a.testAccuracy);
  }, [baselineEvals, vqcEval]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Fair Benchmark · Classical vs. Quantum Leaderboard
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">
              Identical dataset, split, and train-only scaling across all 4 models
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={trainVqcForLeaderboard}
              disabled={isTrainingVqc}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-4 py-2 text-xs transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {isTrainingVqc
                ? `Training VQC (${vqcStepsDone}/35)...`
                : 'Train VQC & Compare'}
            </button>
            <button
              type="button"
              onClick={() => {
                runIdRef.current += 1;
                setIsTrainingVqc(false);
                setDataset('circles');
                setNoise(0.1);
                setSeed(42);
                setVqcEval(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2 border-t border-slate-100">
          <label className="space-y-1">
            <span className="text-slate-600 font-medium block">Dataset</span>
            <select
              value={dataset}
              onChange={(e) => {
                setDataset(e.target.value as DatasetName);
                setVqcEval(null);
              }}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              <option value="circles">Circles</option>
              <option value="xor">XOR</option>
              <option value="moons">Moons</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium flex justify-between">
              <span>Noise</span>
              <span className="font-mono text-blue-700">{noise.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.35}
              step={0.01}
              value={noise}
              onChange={(e) => {
                setNoise(Number(e.target.value));
                setVqcEval(null);
              }}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium block">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => {
                setSeed(Number(e.target.value) || 0);
                setVqcEval(null);
              }}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-mono text-slate-900"
            />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2 pr-3">Rank</th>
              <th className="py-2 pr-3">Model</th>
              <th className="py-2 pr-3">Configuration</th>
              <th className="py-2 pr-3">Train Acc</th>
              <th className="py-2 pr-3">Test Acc</th>
              <th className="py-2 pr-3">Test CM (TN/FP/FN/TP)</th>
              <th className="py-2">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, i) => (
              <tr key={r.modelName}>
                <td className="py-2.5 pr-3 font-mono text-slate-500">#{i + 1}</td>
                <td className="py-2.5 pr-3 font-semibold text-slate-900">
                  {r.modelName}
                </td>
                <td className="py-2.5 pr-3 font-mono text-slate-500">
                  {r.configSummary}
                </td>
                <td className="py-2.5 pr-3 font-mono text-slate-700">
                  {(r.trainAccuracy * 100).toFixed(1)}%
                </td>
                <td className="py-2.5 pr-3 font-mono font-semibold text-blue-700">
                  {(r.testAccuracy * 100).toFixed(1)}%
                </td>
                <td className="py-2.5 pr-3 font-mono text-slate-600">
                  {r.testConfusion.tn}/{r.testConfusion.fp}/{r.testConfusion.fn}/
                  {r.testConfusion.tp}
                </td>
                <td className="py-2.5 font-mono text-slate-500">
                  {r.trainTimeMs.toFixed(1)} ms
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!vqcEval && (
          <p className="text-xs text-slate-500 mt-3">
            Click <strong>Train VQC &amp; Compare</strong> to run the Variational
            Quantum Classifier in a Web Worker and include it in the ranking.
          </p>
        )}
      </div>
    </div>
  );
}
