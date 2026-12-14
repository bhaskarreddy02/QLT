import { useMemo, useState } from 'react';
import { ArrowRight, Info, RotateCcw } from 'lucide-react';
import {
  type DatasetName,
  type ModelEvaluation,
  computeAccuracy,
  computeConfusionMatrix,
  createDatasetSplit,
  trainSVM,
} from '../ml';
import {
  type FeatureMapConfig,
  type FeatureMapType,
  computeQuantumCrossKernelMatrix,
  computeQuantumGramMatrix,
  encodeFeatureMap,
} from '../quantum/kernel';
import { DecisionBoundaryPlot } from '../components/DecisionBoundaryPlot';
import {
  ChapterTeachingIntro,
  ChapterTeachingOutro,
} from '../components/ChapterTeachingShell';
import { GlossaryTerm } from '../components/GlossaryTerm';
import { KernelHeatmap } from '../components/KernelHeatmap';
import { MetricsCard } from '../components/MetricsCard';
import { Quantum3DProjection } from '../components/Quantum3DProjection';

interface Chapter2KernelsProps {
  onNext: () => void;
}

const DEFAULT_DATASET: DatasetName = 'circles';
const DEFAULT_NOISE = 0.1;
const DEFAULT_SEED = 42;
const DEFAULT_MAP: FeatureMapType = 'zz_feature_map';
const DEFAULT_REPS = 2;
const DEFAULT_GAMMA = 1.2;
const DEFAULT_C = 2.0;

export function Chapter2Kernels({ onNext }: Chapter2KernelsProps) {
  const [dataset, setDataset] = useState<DatasetName>(DEFAULT_DATASET);
  const [noise, setNoise] = useState(DEFAULT_NOISE);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [featureMapType, setFeatureMapType] = useState<FeatureMapType>(DEFAULT_MAP);
  const [reps, setReps] = useState(DEFAULT_REPS);
  const [rbfGamma, setRbfGamma] = useState(DEFAULT_GAMMA);
  const [svmC, setSvmC] = useState(DEFAULT_C);

  const featureMap: FeatureMapConfig = useMemo(
    () => ({ type: featureMapType, reps }),
    [featureMapType, reps]
  );

  const split = useMemo(
    () =>
      createDatasetSplit({
        name: dataset,
        nSamples: 120,
        noise,
        seed,
        trainRatio: 0.75,
      }),
    [dataset, noise, seed]
  );

  const {
    linearModel,
    rbfModel,
    quantumModel,
    trainStates,
    trainGram,
    linearEval,
    rbfEval,
    quantumEval,
  } = useMemo(() => {
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);
    const testY = split.test.map((p) => p.y);

    // 1. Linear SVM
    const lin = trainSVM(trainX, trainY, {
      kernel: { type: 'linear' },
      C: svmC,
      seed,
    });
    const linTrainPred = lin.predict(trainX);
    const linTestPred = lin.predict(testX);
    const linEval: ModelEvaluation = {
      modelName: 'Linear SVM',
      configSummary: `linear, C=${svmC.toFixed(1)}, SVs=${lin.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, linTrainPred),
      testAccuracy: computeAccuracy(testY, linTestPred),
      trainConfusion: computeConfusionMatrix(trainY, linTrainPred),
      testConfusion: computeConfusionMatrix(testY, linTestPred),
      trainTimeMs: lin.trainTimeMs,
    };

    // 2. RBF SVM
    const rbf = trainSVM(trainX, trainY, {
      kernel: { type: 'rbf', gamma: rbfGamma },
      C: svmC,
      seed,
    });
    const rbfTrainPred = rbf.predict(trainX);
    const rbfTestPred = rbf.predict(testX);
    const rbfEval: ModelEvaluation = {
      modelName: 'RBF SVM',
      configSummary: `rbf, γ=${rbfGamma.toFixed(2)}, C=${svmC.toFixed(1)}, SVs=${rbf.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, rbfTrainPred),
      testAccuracy: computeAccuracy(testY, rbfTestPred),
      trainConfusion: computeConfusionMatrix(trainY, rbfTrainPred),
      testConfusion: computeConfusionMatrix(testY, rbfTestPred),
      trainTimeMs: rbf.trainTimeMs,
    };

    // 3. Quantum Kernel SVM (cache Gram matrix & encoded train states)
    const tQ0 = performance.now();
    const states = trainX.map((x) => encodeFeatureMap(x, featureMap));
    const gram = computeQuantumGramMatrix(trainX, featureMap);
    const qSvm = trainSVM(trainX, trainY, {
      kernel: { type: 'precomputed' },
      C: svmC,
      seed,
      precomputedGram: gram,
    });
    const kTestTrain = computeQuantumCrossKernelMatrix(testX, states, featureMap);
    const qTrainPred = qSvm.predictFromKernel(gram);
    const qTestPred = qSvm.predictFromKernel(kTestTrain);
    const qTotalMs = performance.now() - tQ0;

    const mapLabel =
      featureMap.type === 'ry_angle'
        ? 'RY(x₁), RY(x₂)'
        : `ZZFeatureMap(reps=${featureMap.reps})`;

    const qEval: ModelEvaluation = {
      modelName: 'Quantum Kernel SVM',
      configSummary: `${mapLabel}, C=${svmC.toFixed(1)}, SVs=${qSvm.supportVectors.length}`,
      trainAccuracy: computeAccuracy(trainY, qTrainPred),
      testAccuracy: computeAccuracy(testY, qTestPred),
      trainConfusion: computeConfusionMatrix(trainY, qTrainPred),
      testConfusion: computeConfusionMatrix(testY, qTestPred),
      trainTimeMs: qTotalMs,
    };

    return {
      linearModel: lin,
      rbfModel: rbf,
      quantumModel: qSvm,
      trainStates: states,
      trainGram: gram,
      linearEval: linEval,
      rbfEval: rbfEval,
      quantumEval: qEval,
    };
  }, [split, featureMap, rbfGamma, svmC, seed]);

  return (
    <div className="space-y-6">
      <ChapterTeachingIntro
        goal="See how encoding 2D data into quantum states defines a similarity kernel K(x, x′) that an SVM can use alongside classical RBF."
        tryThis="Compare (a) RY angle encoding vs. (b) ZZFeatureMap on Circles and XOR. Notice that classical RBF often matches or beats the quantum kernel on these 2D tasks!"
        mathContent={
          <div className="space-y-1.5">
            <p>
              The quantum kernel is the fidelity{' '}
              <code>K(x, x′) = |⟨φ(x)|φ(x′)⟩|²</code>.
            </p>
            <p>
              For <strong>(a) RY(x₁), RY(x₂)</strong>, the state is a product
              state, so{' '}
              <code>K(x, x′) = cos²((x₁ − x₁′)/2) · cos²((x₂ − x₂′)/2)</code>.
              For <strong>(b) ZZFeatureMap</strong>, entangling{' '}
              <code>CNOT–RZ(2(π−x₁)(π−x₂))–CNOT</code> blocks introduce
              correlations between features.
            </p>
          </div>
        }
      />

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-violet-400">
              Chapter 2 · Feature Maps &amp; Quantum Kernels
            </span>
            <h2 className="text-xl font-semibold text-slate-100 mt-1">
              Measuring similarity in quantum state space
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setDataset(DEFAULT_DATASET);
              setNoise(DEFAULT_NOISE);
              setSeed(DEFAULT_SEED);
              setFeatureMapType(DEFAULT_MAP);
              setReps(DEFAULT_REPS);
              setRbfGamma(DEFAULT_GAMMA);
              setSvmC(DEFAULT_C);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
          A{' '}
          <GlossaryTerm
            term="quantum feature map"
            definition="A parameterized quantum circuit U(x) that maps classical inputs x into a quantum state |φ(x)⟩."
          />{' '}
          encodes a 2D point <code className="text-cyan-300">x</code> into a
          2-qubit quantum state{' '}
          <code className="text-cyan-300">|φ(x)⟩</code>. The{' '}
          <GlossaryTerm
            term="quantum kernel"
            definition="The squared overlap K(x, x′) = |⟨φ(x)|φ(x′)⟩|² between two encoded quantum states, measuring their similarity in [0, 1]."
          />{' '}
          <code className="text-violet-300">K(x, x′) = |⟨φ(x)|φ(x′)⟩|²</code>{' '}
          measures how much two encoded states overlap, and we feed that kernel
          matrix into the exact same SMO solver as our classical RBF baseline.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 text-sm pt-1">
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
            <span className="text-xs text-slate-400 block">Feature Map</span>
            <select
              value={featureMapType}
              onChange={(e) => setFeatureMapType(e.target.value as FeatureMapType)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-slate-100"
            >
              <option value="ry_angle">(a) RY(x₁), RY(x₂)</option>
              <option value="zz_feature_map">(b) ZZFeatureMap</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 flex justify-between">
              <span>ZZ Reps</span>
              <span className="font-mono text-violet-300">{reps}</span>
            </span>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              disabled={featureMapType !== 'zz_feature_map'}
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="w-full accent-violet-400 disabled:opacity-40"
            />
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
              <span>RBF γ / SVM C</span>
              <span className="font-mono text-sky-300">
                {rbfGamma.toFixed(1)} / {svmC.toFixed(1)}
              </span>
            </span>
            <div className="flex gap-2">
              <input
                type="range"
                min={0.2}
                max={4.0}
                step={0.2}
                value={rbfGamma}
                onChange={(e) => setRbfGamma(Number(e.target.value))}
                className="w-1/2 accent-sky-400"
                aria-label="RBF gamma"
              />
              <input
                type="range"
                min={0.5}
                max={8.0}
                step={0.5}
                value={svmC}
                onChange={(e) => setSvmC(Number(e.target.value))}
                className="w-1/2 accent-sky-400"
                aria-label="SVM C"
              />
            </div>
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
        </div>

        {featureMapType === 'ry_angle' && (
          <div className="flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-200">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>
              <strong>Classical Tractability Note:</strong> Feature map (a){' '}
              <code>RY(x₁) ⊗ RY(x₂)</code> creates an unentangled product state,
              so its kernel simplifies analytically to{' '}
              <code>cos²(Δx₁/2)·cos²(Δx₂/2)</code> and is easy to simulate
              classically.
            </span>
          </div>
        )}
      </div>

      {/* Side-by-side Linear, RBF, and Quantum Kernel boundaries */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-2.5">
            <DecisionBoundaryPlot
              title="Linear SVM"
              train={split.train}
              test={split.test}
              scoreGrid={(pts) => linearModel.decisionFunction(pts)}
              className="w-full h-72"
            />
          </div>
          <MetricsCard evaluation={linearEval} accent="blue" />
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-2.5">
            <DecisionBoundaryPlot
              title="Classical RBF SVM"
              train={split.train}
              test={split.test}
              scoreGrid={(pts) => rbfModel.decisionFunction(pts)}
              className="w-full h-72"
            />
          </div>
          <MetricsCard evaluation={rbfEval} accent="cyan" />
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-2.5">
            <DecisionBoundaryPlot
              title="Quantum Kernel SVM"
              train={split.train}
              test={split.test}
              gridResolution={26}
              scoreGrid={(pts) =>
                quantumModel.decisionFunctionFromKernel(
                  computeQuantumCrossKernelMatrix(pts, trainStates, featureMap)
                )
              }
              className="w-full h-72"
            />
          </div>
          <MetricsCard evaluation={quantumEval} accent="violet" />
        </div>
      </section>

      {/* Kernel Matrix Heatmap + 3D Expectation Projection */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <KernelHeatmap
            gramMatrix={trainGram}
            labels={split.train.map((p) => p.y)}
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <Quantum3DProjection
            points={split.train}
            featureMap={featureMap}
          />
        </div>
      </section>

      <ChapterTeachingOutro
        whatYouSaw="When a kernel separates the classes well, the class-sorted kernel matrix shows bright blocks on the diagonal and dark off-diagonal blocks. Notice that a well-tuned classical RBF SVM also solves these 2D problems accurately—a quantum kernel does not automatically outperform classical kernels."
        quiz={{
          prompt:
            'Why is the (a) RY(x₁), RY(x₂) feature map considered easy to simulate classically?',
          options: [
            'It uses 10 qubits instead of 2.',
            'It creates an unentangled product state whose kernel is simply cos²(Δx₁/2)·cos²(Δx₂/2).',
            'It sets all kernel entries to zero.',
          ],
          correctIndex: 1,
          explanation:
            'Without entangling gates, each qubit evolves independently, so the overlap factors into a product of single-qubit cosines.',
        }}
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-5 py-3 text-sm transition-colors cursor-pointer"
        >
          <span>Next: Train a Variational Circuit</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
