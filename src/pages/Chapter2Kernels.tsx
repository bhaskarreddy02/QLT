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
import {
  ChapterTeachingIntro,
  ChapterTeachingOutro,
} from '../components/ChapterTeachingShell';
import {
  FeatureMapCircuitSvg,
  KernelOverlapSvg,
} from '../components/ConceptVisuals';
import { DecisionBoundaryPlot } from '../components/DecisionBoundaryPlot';
import { GlossaryTerm } from '../components/GlossaryTerm';
import { KernelHeatmap } from '../components/KernelHeatmap';
import { MetricsCard } from '../components/MetricsCard';
import { Quantum3DProjection } from '../components/Quantum3DProjection';
import { WorkflowAnimation } from '../components/WorkflowAnimation';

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
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Feature Maps &amp; Quantum Kernels
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
          A{' '}
          <GlossaryTerm
            term="quantum feature map"
            definition="A parameterized quantum circuit U(x) that maps classical inputs x into a quantum state |φ(x)⟩."
            href="https://en.wikipedia.org/wiki/Quantum_machine_learning"
          />{' '}
          encodes a 2D point <code className="text-blue-700 font-semibold">x</code>{' '}
          into a 2-qubit quantum state{' '}
          <code className="text-blue-700 font-semibold">|φ(x)⟩</code>. The{' '}
          <GlossaryTerm
            term="quantum kernel"
            definition="The squared overlap K(x, x′) = |⟨φ(x)|φ(x′)⟩|² between two encoded quantum states, measuring their similarity in [0, 1]."
            href="https://en.wikipedia.org/wiki/Kernel_method"
          />{' '}
          <code className="text-indigo-700 font-semibold">
            K(x, x′) = |⟨φ(x)|φ(x′)⟩|²
          </code>{' '}
          measures how much two encoded states overlap, and we feed that kernel
          matrix into the exact same SMO solver as our classical RBF baseline.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 text-sm pt-2 border-t border-slate-100">
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 block">Dataset</span>
            <select
              value={dataset}
              onChange={(e) => setDataset(e.target.value as DatasetName)}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              <option value="circles">Circles</option>
              <option value="xor">XOR</option>
              <option value="moons">Moons</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 block">
              Feature Map
            </span>
            <select
              value={featureMapType}
              onChange={(e) => setFeatureMapType(e.target.value as FeatureMapType)}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              <option value="ry_angle">(a) RY(x₁), RY(x₂)</option>
              <option value="zz_feature_map">(b) ZZFeatureMap</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 flex justify-between">
              <span>ZZ Reps</span>
              <span className="font-mono font-semibold text-blue-700">{reps}</span>
            </span>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              disabled={featureMapType !== 'zz_feature_map'}
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="w-full disabled:opacity-40"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 flex justify-between">
              <span>Noise</span>
              <span className="font-mono font-semibold text-blue-700">
                {noise.toFixed(2)}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={0.35}
              step={0.01}
              value={noise}
              onChange={(e) => setNoise(Number(e.target.value))}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 flex justify-between">
              <span>RBF γ / SVM C</span>
              <span className="font-mono font-semibold text-blue-700">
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
                className="w-1/2"
                aria-label="RBF gamma"
              />
              <input
                type="range"
                min={0.5}
                max={8.0}
                step={0.5}
                value={svmC}
                onChange={(e) => setSvmC(Number(e.target.value))}
                className="w-1/2"
                aria-label="SVM C"
              />
            </div>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 block">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900 font-mono"
            />
          </label>
        </div>

        {featureMapType === 'ry_angle' && (
          <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              <strong>Classical Tractability Note:</strong> Feature map (a){' '}
              <code>RY(x₁) ⊗ RY(x₂)</code> creates an unentangled product state,
              so its kernel simplifies analytically to{' '}
              <code>cos²(Δx₁/2)·cos²(Δx₂/2)</code> and is easy to simulate
              classically.
            </span>
          </div>
        )}

        <FeatureMapCircuitSvg config={featureMap} />
      </div>

      <ChapterTeachingIntro
        goal="See how encoding 2D data into quantum states defines a similarity kernel K(x, x′) that an SVM can use alongside classical RBF."
        tryThis="Compare (a) RY angle encoding vs. (b) ZZFeatureMap on Circles and XOR. Notice that classical RBF often matches or beats the quantum kernel on these 2D tasks!"
        mathContent={
          <div className="space-y-2">
            <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 font-serif text-sm text-slate-900">
              K(x, x′) = |⟨φ(x) | φ(x′)⟩|²
            </div>
            <p>
              For <strong>(a) RY(x₁), RY(x₂)</strong>, the state is an
              unentangled product state, so the kernel simplifies analytically to{' '}
              <em>K(x, x′) = cos²((x₁ − x₁′)/2) · cos²((x₂ − x₂′)/2)</em>. For{' '}
              <strong>(b) ZZFeatureMap</strong>, entangling{' '}
              <code>CNOT–RZ(2(π−x₁)(π−x₂))–CNOT</code> blocks introduce
              feature correlations.
            </p>
          </div>
        }
      />

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-3">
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
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-3">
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
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-3">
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

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
          <KernelHeatmap
            gramMatrix={trainGram}
            labels={split.train.map((p) => p.y)}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
          <Quantum3DProjection
            points={split.train}
            featureMap={featureMap}
          />
        </div>
      </section>

      <ChapterTeachingOutro
        whatYouSaw="When a kernel separates the classes well, the class-sorted kernel matrix shows strong blue blocks on the diagonal and pale off-diagonal blocks. Notice that a well-tuned classical RBF SVM also solves these 2D problems accurately, so a quantum kernel does not automatically outperform classical kernels."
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

      <WorkflowAnimation
        heading="How Quantum Kernels Turn Inputs into Curved Boundaries"
        subtitle="From 2D coordinates to quantum state overlaps and an SMO classifier."
        visual={<KernelOverlapSvg />}
        steps={[
          {
            title: '2D Scaled Inputs',
            inputTag: 'x, x′ ∈ ℝ²',
            detail:
              'Every training and test point uses the exact same dataset, seed, and train-only standardization as the classical baselines.',
          },
          {
            title: 'Quantum Feature Map',
            inputTag: '|φ(x)⟩',
            detail:
              'Gates (RY angle encoding or ZZFeatureMap with your chosen Reps) map each 2D point into a 2-qubit statevector.',
          },
          {
            title: 'State Overlap Kernel',
            inputTag: '|⟨φ(x)|φ(x′)⟩|²',
            detail:
              'Computing the squared inner product between all pairs builds the N×N Gram matrix shown in the heatmap.',
          },
          {
            title: 'SMO Decision Boundary',
            inputTag: 'Precomputed SVM',
            detail:
              'The same SMO solver uses that quantum Gram matrix to draw a curved boundary back in 2D and score test points.',
          },
        ]}
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 text-sm shadow-sm transition-colors cursor-pointer"
        >
          <span>Next: Train a Variational Circuit</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
