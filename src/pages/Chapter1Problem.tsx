import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  type ModelEvaluation,
  computeAccuracy,
  computeConfusionMatrix,
  createDatasetSplit,
  trainSVM,
} from '../ml';
import { DecisionBoundaryPlot } from '../components/DecisionBoundaryPlot';
import { MetricsCard } from '../components/MetricsCard';

interface Chapter1ProblemProps {
  onNext: () => void;
}

const DEFAULT_SEED = 42;
const DEFAULT_NOISE = 0.1;

export function Chapter1Problem({ onNext }: Chapter1ProblemProps) {
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [noise, setNoise] = useState(DEFAULT_NOISE);

  const split = useMemo(
    () =>
      createDatasetSplit({
        name: 'circles',
        nSamples: 160,
        noise,
        seed,
        trainRatio: 0.75,
      }),
    [noise, seed]
  );

  const { linearModel, linearEval } = useMemo(() => {
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);
    const testY = split.test.map((p) => p.y);

    const model = trainSVM(trainX, trainY, {
      kernel: { type: 'linear' },
      C: 2.0,
      seed,
    });
    const trainPred = model.predict(trainX);
    const testPred = model.predict(testX);

    const evaluation: ModelEvaluation = {
      modelName: 'Linear SVM (SMO)',
      configSummary: `kernel=linear, C=2.0, SVs=${model.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, trainPred),
      testAccuracy: computeAccuracy(testY, testPred),
      trainConfusion: computeConfusionMatrix(trainY, trainPred),
      testConfusion: computeConfusionMatrix(testY, testPred),
      trainTimeMs: model.trainTimeMs,
    };

    return { linearModel: model, linearEval: evaluation };
  }, [split, seed]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-sky-400">
              Chapter 1 · The Problem
            </span>
            <h2 className="text-xl font-semibold text-slate-100 mt-1">
              Why a straight line fails on curved data
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setSeed(DEFAULT_SEED);
              setNoise(DEFAULT_NOISE);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
          A Linear Support Vector Machine looks for a single straight line to
          separate two classes. On concentric circles, no straight line can
          separate the inner ring (coral) from the outer ring (teal), so its
          test accuracy hovers near random guessing. To solve this, machine
          learning maps the 2D inputs into a richer feature space where a flat
          boundary becomes curved back in 2D—next, we will see how a quantum
          circuit can act as that feature map.
        </p>

        <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
          <label className="flex items-center gap-3">
            <span className="text-xs text-slate-400">Noise</span>
            <input
              type="range"
              min={0}
              max={0.3}
              step={0.01}
              value={noise}
              onChange={(e) => setNoise(Number(e.target.value))}
              className="w-32 accent-cyan-400"
            />
            <span className="font-mono text-xs text-cyan-300 w-10">
              {noise.toFixed(2)}
            </span>
          </label>

          <label className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="w-20 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs font-mono text-slate-100"
            />
          </label>

          <span className="text-xs font-mono text-slate-400">
            Train-only scaling: μ=[{split.scaling.mean[0].toFixed(2)},{' '}
            {split.scaling.mean[1].toFixed(2)}], σ=[
            {split.scaling.std[0].toFixed(2)}, {split.scaling.std[1].toFixed(2)}]
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          <DecisionBoundaryPlot
            title="Linear SVM on Concentric Circles"
            train={split.train}
            test={split.test}
            scoreGrid={(pts) => linearModel.decisionFunction(pts)}
            className="w-full h-96"
          />
        </div>

        <div className="space-y-4">
          <MetricsCard evaluation={linearEval} accent="blue" />

          <button
            type="button"
            onClick={onNext}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-5 py-3 text-sm transition-colors cursor-pointer"
          >
            <span>Next: Feature Maps &amp; Quantum Kernels</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
