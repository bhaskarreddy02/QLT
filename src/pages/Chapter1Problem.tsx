import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  type DatasetName,
  type ModelEvaluation,
  computeAccuracy,
  computeConfusionMatrix,
  createDatasetSplit,
  trainSVM,
} from '../ml';
import {
  ChapterTeachingIntro,
  ChapterTeachingOutro,
} from '../components/ChapterTeachingShell';
import { BoundaryConceptSvg } from '../components/ConceptVisuals';
import { DecisionBoundaryPlot } from '../components/DecisionBoundaryPlot';
import { GlossaryTerm } from '../components/GlossaryTerm';
import { MetricsCard } from '../components/MetricsCard';
import { WorkflowAnimation } from '../components/WorkflowAnimation';

interface Chapter1ProblemProps {
  onNext: () => void;
}

const DEFAULT_SEED = 42;
const DEFAULT_NOISE = 0.1;

export function Chapter1Problem({ onNext }: Chapter1ProblemProps) {
  const [dataset, setDataset] = useState<DatasetName>('circles');
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [noise, setNoise] = useState(DEFAULT_NOISE);

  const split = useMemo(
    () =>
      createDatasetSplit({
        name: dataset,
        nSamples: 160,
        noise,
        seed,
        trainRatio: 0.75,
      }),
    [dataset, noise, seed]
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
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              The Problem
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">
              Why a straight line fails on curved data
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setDataset('circles');
              setSeed(DEFAULT_SEED);
              setNoise(DEFAULT_NOISE);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          A{' '}
          <GlossaryTerm
            term="Linear SVM"
            definition="A Support Vector Machine that finds the widest-margin straight hyperplane separating two classes in the input space."
            href="https://en.wikipedia.org/wiki/Support_vector_machine"
          />{' '}
          looks for a single straight line to separate two classes. On
          concentric circles, no straight line can separate the inner ring
          (coral) from the outer ring (ocean blue), so its test accuracy hovers
          near random guessing. To solve this, machine learning maps the 2D
          inputs into a{' '}
          <GlossaryTerm
            term="feature space"
            definition="A transformed coordinate space where curved patterns in the original 2D inputs become linearly separable."
            href="https://en.wikipedia.org/wiki/Feature_(machine_learning)"
          />{' '}
          where a flat boundary becomes curved back in 2D. Next, we will see how
          a quantum circuit can act as that feature map.
        </p>

        <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-slate-100 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Shape</span>
            <select
              value={dataset}
              onChange={(e) => setDataset(e.target.value as DatasetName)}
              className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-900"
            >
              <option value="circles">Circles</option>
              <option value="xor">XOR</option>
            </select>
          </label>

          <label className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-600">Noise</span>
            <input
              type="range"
              min={0}
              max={0.3}
              step={0.01}
              value={noise}
              onChange={(e) => setNoise(Number(e.target.value))}
              className="w-32"
            />
            <span className="font-mono text-xs font-semibold text-blue-700 w-10">
              {noise.toFixed(2)}
            </span>
          </label>

          <label className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="w-20 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-mono text-slate-900"
            />
          </label>

          <span className="text-xs font-mono text-slate-500">
            Train-only scaling: μ=[{split.scaling.mean[0].toFixed(2)},{' '}
            {split.scaling.mean[1].toFixed(2)}], σ=[
            {split.scaling.std[0].toFixed(2)}, {split.scaling.std[1].toFixed(2)}]
          </span>
        </div>
      </div>

      <ChapterTeachingIntro
        goal="Understand why linear classifiers fail on non-linearly separable data like concentric circles."
        tryThis="Slide Noise from 0.00 to 0.30 and change the Seed to watch how the straight decision boundary can never enclose the inner ring."
        mathContent={
          <div className="space-y-2">
            <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 font-serif text-sm text-slate-900">
              ŷ(x) = sign(w₁x₁ + w₂x₂ + b)
            </div>
            <p>
              The decision boundary <em>w₁x₁ + w₂x₂ + b = 0</em> is always a
              straight line in 2D, whereas separating concentric circles
              requires a non-linear boundary such as{' '}
              <em>x₁² + x₂² = r²</em>.
            </p>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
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
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3.5 text-sm shadow-sm transition-colors cursor-pointer"
          >
            <span>Next: Feature Maps &amp; Quantum Kernels</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <ChapterTeachingOutro
        whatYouSaw="No matter how you tune noise or seed, a straight line splits both circles roughly in half, yielding ~50% test accuracy."
        quiz={{
          prompt:
            'Why does a Linear SVM fail on concentric circles even with zero noise?',
          options: [
            'The SMO optimizer did not run enough iterations.',
            'No straight line in 2D can separate an inner circle from a surrounding outer ring.',
            'Standardizing features removes the class labels.',
          ],
          correctIndex: 1,
          explanation:
            'Concentric circles are not linearly separable in 2D; a straight hyperplane must cut through the outer ring to reach the inner ring.',
        }}
      />

      <WorkflowAnimation
        heading="How the Linear SVM Processes Your Inputs"
        subtitle="Watch how 2D coordinates flow from the dataset into a straight decision boundary."
        visual={<BoundaryConceptSvg />}
        steps={[
          {
            title: 'Sample 2D Points',
            inputTag: '(x₁, x₂), y',
            detail:
              'Your Seed and Noise sliders generate 160 concentric circle points and split them into 75% train and 25% test sets.',
          },
          {
            title: 'Train-Only Scaling',
            inputTag: '(x − μ) / σ',
            detail:
              'Mean μ and std σ are computed strictly on the training points and applied to both splits without test leakage.',
          },
          {
            title: 'Linear Dot Product',
            inputTag: 'w · x + b',
            detail:
              'The SMO solver optimizes support-vector weights to form a single straight hyperplane w₁x₁ + w₂x₂ + b = 0.',
          },
          {
            title: 'Class Prediction',
            inputTag: 'sign(score)',
            detail:
              'Points on one side are predicted +1 (ocean blue) and the other −1 (coral), which cuts across both rings.',
          },
        ]}
      />
    </div>
  );
}
