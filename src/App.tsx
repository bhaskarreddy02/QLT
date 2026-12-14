import { useMemo, useState } from 'react';
import {
  type DatasetName,
  type ModelEvaluation,
  computeAccuracy,
  computeConfusionMatrix,
  createDatasetSplit,
  trainSVM,
} from './ml';
import { DecisionBoundaryPlot } from './components/DecisionBoundaryPlot';
import { MetricsCard } from './components/MetricsCard';

export default function App() {
  const [dataset, setDataset] = useState<DatasetName>('circles');
  const [noise, setNoise] = useState(0.12);
  const [seed, setSeed] = useState(42);
  const [trainRatio, setTrainRatio] = useState(0.75);
  const [rbfGamma, setRbfGamma] = useState(1.2);
  const [svmC, setSvmC] = useState(2.0);

  const split = useMemo(
    () =>
      createDatasetSplit({
        name: dataset,
        nSamples: 160,
        noise,
        seed,
        trainRatio,
      }),
    [dataset, noise, seed, trainRatio]
  );

  const { linearModel, rbfModel, linearEval, rbfEval } = useMemo(() => {
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);
    const testY = split.test.map((p) => p.y);

    const lin = trainSVM(trainX, trainY, {
      kernel: { type: 'linear' },
      C: svmC,
      seed,
    });
    const linTrainPred = lin.predict(trainX);
    const linTestPred = lin.predict(testX);
    const linEval: ModelEvaluation = {
      modelName: 'Linear SVM (SMO)',
      configSummary: `kernel=linear, C=${svmC.toFixed(1)}, SVs=${lin.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, linTrainPred),
      testAccuracy: computeAccuracy(testY, linTestPred),
      trainConfusion: computeConfusionMatrix(trainY, linTrainPred),
      testConfusion: computeConfusionMatrix(testY, linTestPred),
      trainTimeMs: lin.trainTimeMs,
    };

    const rbf = trainSVM(trainX, trainY, {
      kernel: { type: 'rbf', gamma: rbfGamma },
      C: svmC,
      seed,
    });
    const rbfTrainPred = rbf.predict(trainX);
    const rbfTestPred = rbf.predict(testX);
    const rbfEval: ModelEvaluation = {
      modelName: 'RBF SVM (SMO)',
      configSummary: `kernel=rbf, γ=${rbfGamma.toFixed(2)}, C=${svmC.toFixed(1)}, SVs=${rbf.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, rbfTrainPred),
      testAccuracy: computeAccuracy(testY, rbfTestPred),
      trainConfusion: computeConfusionMatrix(trainY, rbfTrainPred),
      testConfusion: computeConfusionMatrix(testY, rbfTestPred),
      trainTimeMs: rbf.trainTimeMs,
    };

    return { linearModel: lin, rbfModel: rbf, linearEval: linEval, rbfEval: rbfEval };
  }, [split, svmC, rbfGamma, seed]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="border-b border-slate-800 pb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
              Quantum Playground · Step 2: Data &amp; Classical Baselines
            </div>
            <h1 className="text-2xl font-semibold mt-1">
              Seeded Datasets &amp; SMO Support Vector Machines
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Train-only standardization (μ, σ fitted on {split.train.length} train
              points, applied to {split.test.length} test points). Shared split across
              all models.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
            Scaling: μ=[{split.scaling.mean[0].toFixed(2)},{' '}
            {split.scaling.mean[1].toFixed(2)}], σ=[{split.scaling.std[0].toFixed(2)},{' '}
            {split.scaling.std[1].toFixed(2)}]
          </div>
        </header>

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 text-sm">
          <label className="space-y-1">
            <span className="text-xs text-slate-400 block">Dataset</span>
            <select
              value={dataset}
              onChange={(e) => setDataset(e.target.value as DatasetName)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-slate-100"
            >
              <option value="circles">Circles</option>
              <option value="xor">XOR</option>
              <option value="moons">Moons</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 flex justify-between">
              <span>Noise</span>
              <span className="font-mono text-cyan-300">{noise.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.35}
              step={0.01}
              value={noise}
              onChange={(e) => setNoise(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 flex justify-between">
              <span>Train Split</span>
              <span className="font-mono text-cyan-300">
                {Math.round(trainRatio * 100)}%
              </span>
            </span>
            <input
              type="range"
              min={0.5}
              max={0.9}
              step={0.05}
              value={trainRatio}
              onChange={(e) => setTrainRatio(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 flex justify-between">
              <span>RBF γ</span>
              <span className="font-mono text-sky-300">{rbfGamma.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0.1}
              max={5.0}
              step={0.1}
              value={rbfGamma}
              onChange={(e) => setRbfGamma(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 flex justify-between">
              <span>SVM C</span>
              <span className="font-mono text-sky-300">{svmC.toFixed(1)}</span>
            </span>
            <input
              type="range"
              min={0.2}
              max={10.0}
              step={0.2}
              value={svmC}
              onChange={(e) => setSvmC(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 block">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-slate-100 font-mono"
            />
          </label>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <DecisionBoundaryPlot
                title="Linear SVM Decision Boundary"
                train={split.train}
                test={split.test}
                scoreGrid={(pts) => linearModel.decisionFunction(pts)}
              />
            </div>
            <MetricsCard evaluation={linearEval} accent="blue" />
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <DecisionBoundaryPlot
                title="RBF SVM Decision Boundary"
                train={split.train}
                test={split.test}
                scoreGrid={(pts) => rbfModel.decisionFunction(pts)}
              />
            </div>
            <MetricsCard evaluation={rbfEval} accent="cyan" />
          </div>
        </section>
      </div>
    </div>
  );
}
