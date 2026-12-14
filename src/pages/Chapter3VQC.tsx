import { useEffect, useMemo, useRef, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import {
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  StepForward,
} from 'lucide-react';
import {
  type DatasetName,
  type ModelEvaluation,
  computeAccuracy,
  computeConfusionMatrix,
  createAdamState,
  createDatasetSplit,
} from '../ml';
import {
  type VQCConfig,
  computeVqcMseLoss,
  initVqcParams,
  predictVqcBatch,
  scoreVqcBatch,
} from '../quantum/vqc';
import type {
  VqcWorkerRequest,
  VqcWorkerResponse,
} from '../workers/vqc.worker';
import {
  ChapterTeachingIntro,
  ChapterTeachingOutro,
} from '../components/ChapterTeachingShell';
import { CircuitDiagram } from '../components/CircuitDiagram';
import { VariationalPulseSvg } from '../components/ConceptVisuals';
import { DecisionBoundaryPlot } from '../components/DecisionBoundaryPlot';
import { GlossaryTerm } from '../components/GlossaryTerm';
import { LossSurfacePlot } from '../components/LossSurfacePlot';
import { MetricsCard } from '../components/MetricsCard';
import { PlotlyChart } from '../components/PlotlyChart';
import { WorkflowAnimation } from '../components/WorkflowAnimation';

interface Chapter3VQCProps {
  onNext: () => void;
}

interface RandomStartResult {
  startIndex: number;
  seed: number;
  initialLoss: number;
  finalLoss: number;
}

const DEFAULT_DATASET: DatasetName = 'circles';
const DEFAULT_DEPTH = 2;
const DEFAULT_REUPLOAD = true;
const DEFAULT_LR = 0.08;
const DEFAULT_SEED = 42;

export function Chapter3VQC({ onNext }: Chapter3VQCProps) {
  const [dataset, setDataset] = useState<DatasetName>(DEFAULT_DATASET);
  const [depth, setDepth] = useState(DEFAULT_DEPTH);
  const [reupload, setReupload] = useState(DEFAULT_REUPLOAD);
  const [lr, setLr] = useState(DEFAULT_LR);
  const [seed, setSeed] = useState(DEFAULT_SEED);

  const [params, setParams] = useState<number[]>(() =>
    Array.from(initVqcParams(DEFAULT_DEPTH, DEFAULT_SEED))
  );
  const [lossHistory, setLossHistory] = useState<number[]>([]);
  const [trajectory, setTrajectory] = useState<number[][]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);

  const [isTraining, setIsTraining] = useState(false);
  const [isRunning10Starts, setIsRunning10Starts] = useState(false);
  const [startsProgress, setStartsProgress] = useState(0);
  const [randomStarts, setRandomStarts] = useState<RandomStartResult[]>([]);
  const [workerError, setWorkerError] = useState<string | null>(null);

  const [sliceAxisA, setSliceAxisA] = useState(0);
  const [sliceAxisB, setSliceAxisB] = useState(1);

  const adamRef = useRef(createAdamState(params.length));
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(1);

  const config: VQCConfig = useMemo(
    () => ({ depth, reupload }),
    [depth, reupload]
  );

  const split = useMemo(
    () =>
      createDatasetSplit({
        name: dataset,
        nSamples: 60,
        noise: 0.08,
        seed,
        trainRatio: 0.75,
      }),
    [dataset, seed]
  );

  const resetParameters = (
    nextDepth = depth,
    nextSeed = seed,
    nextReupload = reupload,
    nextDataset = dataset
  ) => {
    runIdRef.current += 1;
    setIsTraining(false);
    setIsRunning10Starts(false);
    setWorkerError(null);

    const fresh = Array.from(initVqcParams(nextDepth, nextSeed));
    adamRef.current = createAdamState(fresh.length);
    setParams(fresh);
    setTrajectory([fresh]);
    setElapsedMs(0);
    setRandomStarts([]);

    const freshSplit = createDatasetSplit({
      name: nextDataset,
      nSamples: 60,
      noise: 0.08,
      seed: nextSeed,
      trainRatio: 0.75,
    });
    const initLoss = computeVqcMseLoss(freshSplit.train, fresh, {
      depth: nextDepth,
      reupload: nextReupload,
    });
    setLossHistory([initLoss]);

    if (sliceAxisA >= fresh.length) setSliceAxisA(0);
    if (sliceAxisB >= fresh.length) setSliceAxisB(Math.min(1, fresh.length - 1));
  };

  useEffect(() => {
    const initLoss = computeVqcMseLoss(split.train, params, config);
    setLossHistory([initLoss]);
    setTrajectory([params]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const worker = new Worker(
      new URL('../workers/vqc.worker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<VqcWorkerResponse>) => {
      const msg = event.data;
      if (msg.runId !== runIdRef.current) return;

      if (msg.type === 'step_result') {
        adamRef.current = {
          m: new Float64Array(msg.adamM),
          v: new Float64Array(msg.adamV),
          t: msg.adamT,
        };
        setParams(msg.params);
        setLossHistory((prev) => [...prev, msg.loss]);
        setTrajectory((prev) => [...prev, msg.params]);
        setElapsedMs((prev) => prev + msg.stepTimeMs);
      } else if (msg.type === 'train_done') {
        setIsTraining(false);
      } else if (msg.type === 'random_starts_progress') {
        setStartsProgress(msg.completed);
        setRandomStarts((prev) => [
          ...prev,
          {
            startIndex: msg.result.startIndex,
            seed: msg.result.seed,
            initialLoss: msg.result.initialLoss,
            finalLoss: msg.result.finalLoss,
          },
        ]);
      } else if (msg.type === 'random_starts_done') {
        setIsRunning10Starts(false);
      } else if (msg.type === 'error') {
        setWorkerError(msg.message);
        setIsTraining(false);
        setIsRunning10Starts(false);
      }
    };

    worker.onerror = (err) => {
      setWorkerError(err.message || 'VQC Worker failed');
      setIsTraining(false);
      setIsRunning10Starts(false);
    };

    return () => {
      runIdRef.current += 1;
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const handleStep = () => {
    if (!workerRef.current || isTraining || isRunning10Starts) return;
    setWorkerError(null);
    const req: VqcWorkerRequest = {
      type: 'step',
      runId: runIdRef.current,
      dataset: split.train,
      params,
      adamM: Array.from(adamRef.current.m),
      adamV: Array.from(adamRef.current.v),
      adamT: adamRef.current.t,
      config,
      lr,
    };
    workerRef.current.postMessage(req);
  };

  const handleToggleTrain = () => {
    if (!workerRef.current || isRunning10Starts) return;
    if (isTraining) {
      runIdRef.current += 1;
      setIsTraining(false);
      return;
    }
    setWorkerError(null);
    setIsTraining(true);
    const req: VqcWorkerRequest = {
      type: 'train',
      runId: runIdRef.current,
      dataset: split.train,
      params,
      adamM: Array.from(adamRef.current.m),
      adamV: Array.from(adamRef.current.v),
      adamT: adamRef.current.t,
      config,
      lr,
      maxSteps: 60,
    };
    workerRef.current.postMessage(req);
  };

  const handle10RandomStarts = () => {
    if (!workerRef.current || isTraining || isRunning10Starts) return;
    setWorkerError(null);
    setRandomStarts([]);
    setStartsProgress(0);
    setIsRunning10Starts(true);
    const req: VqcWorkerRequest = {
      type: 'random_starts',
      runId: runIdRef.current,
      dataset: split.train,
      config,
      lr,
      baseSeed: seed,
      numStarts: 10,
      stepsPerStart: 35,
    };
    workerRef.current.postMessage(req);
  };

  const vqcEval: ModelEvaluation = useMemo(() => {
    const trainX = split.train.map((p) => p.x);
    const trainY = split.train.map((p) => p.y);
    const testX = split.test.map((p) => p.x);
    const testY = split.test.map((p) => p.y);

    const trainPred = predictVqcBatch(trainX, params, config);
    const testPred = predictVqcBatch(testX, params, config);

    return {
      modelName: 'Variational Quantum Classifier',
      configSummary: `L=${depth}, ${reupload ? 're-upload' : 'single-enc'}, lr=${lr}`,
      trainAccuracy: computeAccuracy(trainY, trainPred),
      testAccuracy: computeAccuracy(testY, testPred),
      trainConfusion: computeConfusionMatrix(trainY, trainPred),
      testConfusion: computeConfusionMatrix(testY, testPred),
      trainTimeMs: elapsedMs,
      paramCount: params.length,
    };
  }, [split, params, config, depth, reupload, lr, elapsedMs]);

  const { lossData, lossLayout } = useMemo(() => {
    const traces: Data[] = [
      {
        type: 'scatter',
        mode: 'lines+markers',
        x: lossHistory.map((_, idx) => idx),
        y: lossHistory,
        line: { color: '#2563eb', width: 2.5 },
        marker: { color: '#1d4ed8', size: 5 },
        name: 'Train MSE',
      },
    ];
    const layout: Partial<Layout> = {
      title: {
        text: `Training MSE Loss (Step ${Math.max(0, lossHistory.length - 1)})`,
        font: { color: '#0f172a', size: 13 },
      },
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#f8fafc',
      margin: { l: 46, r: 16, t: 36, b: 36 },
      xaxis: {
        title: { text: 'Adam Step', font: { color: '#475569', size: 10 } },
        tickfont: { color: '#64748b', size: 9 },
        gridcolor: '#e2e8f0',
      },
      yaxis: {
        title: { text: 'MSE Loss', font: { color: '#475569', size: 10 } },
        tickfont: { color: '#64748b', size: 9 },
        gridcolor: '#e2e8f0',
        rangemode: 'tozero',
      },
    };
    return { lossData: traces, lossLayout: layout };
  }, [lossHistory]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Variational Quantum Circuits
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">
              Parameter-shift gradients &amp; Adam optimization
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleToggleTrain}
              disabled={isRunning10Starts}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-4 py-2 text-xs shadow-xs transition-colors cursor-pointer"
            >
              {isTraining ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Train
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStep}
              disabled={isTraining || isRunning10Starts}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <StepForward className="w-3.5 h-3.5" />
              Single Step
            </button>

            <button
              type="button"
              onClick={() => resetParameters()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
          Instead of a fixed kernel, a{' '}
          <GlossaryTerm
            term="Variational Quantum Classifier (VQC)"
            definition="A hybrid quantum-classical model where a quantum circuit's rotation angles θ are tuned by a classical optimizer (Adam) to minimize a loss function."
            href="https://en.wikipedia.org/wiki/Quantum_machine_learning"
          />{' '}
          trains rotation angles <code className="text-blue-700 font-semibold">θ</code>{' '}
          inside a parameterized circuit using the exact{' '}
          <GlossaryTerm
            term="parameter-shift rule"
            definition="A hardware-compatible formula that computes exact derivatives of quantum expectation values by evaluating the circuit at θ ± π/2."
            href="https://pennylane.ai/qml/glossary/parameter_shift/"
          />{' '}
          and Adam. Notice how{' '}
          <GlossaryTerm
            term="data re-uploading"
            definition="Re-encoding the input features before every variational layer, allowing shallow circuits to express higher-frequency decision boundaries."
            href="https://en.wikipedia.org/wiki/Quantum_circuit"
          />{' '}
          lets even a shallow 2-qubit circuit represent curved boundaries, and
          shows how different random initializations can land in different local
          minima.
        </p>

        {workerError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            Worker error: {workerError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm pt-2 border-t border-slate-100">
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 block">Dataset</span>
            <select
              value={dataset}
              onChange={(e) => {
                const next = e.target.value as DatasetName;
                setDataset(next);
                resetParameters(depth, seed, reupload, next);
              }}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              <option value="circles">Circles</option>
              <option value="xor">XOR</option>
              <option value="moons">Moons</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 flex justify-between">
              <span>Circuit Depth (L)</span>
              <span className="font-mono font-semibold text-blue-700">
                {depth} ({depth * 4} params)
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              value={depth}
              onChange={(e) => {
                const next = Number(e.target.value);
                setDepth(next);
                resetParameters(next, seed, reupload, dataset);
              }}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 flex justify-between">
              <span>Learning Rate</span>
              <span className="font-mono font-semibold text-blue-700">
                {lr.toFixed(2)}
              </span>
            </span>
            <input
              type="range"
              min={0.01}
              max={0.25}
              step={0.01}
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 block">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => {
                const next = Number(e.target.value) || 0;
                setSeed(next);
                resetParameters(depth, next, reupload, dataset);
              }}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900 font-mono"
            />
          </label>

          <label className="flex items-center gap-2.5 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={reupload}
              onChange={(e) => {
                const next = e.target.checked;
                setReupload(next);
                resetParameters(depth, seed, next, dataset);
              }}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span className="text-xs text-slate-800 font-medium">
              Data Re-uploading
            </span>
          </label>
        </div>
      </div>

      <ChapterTeachingIntro
        goal="Learn how a parameterized quantum circuit is trained with exact parameter-shift gradients and Adam, and why initialization and data re-uploading matter."
        tryThis="Train on Circles with Data Re-uploading ON vs. OFF, drag the manual sliders to watch the boundary morph, and click 'Try 10 random starts' to see different local minima."
        mathContent={
          <div className="space-y-2">
            <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 font-serif text-sm text-slate-900 space-y-1">
              <div>∂f / ∂θₖ = ½ [f(θₖ + π/2) − f(θₖ − π/2)]</div>
              <div>ℒ(θ) = (1/N) Σᵢ (f(xᵢ; θ) − yᵢ)²</div>
            </div>
            <p>
              For any Pauli rotation gate <em>R(θ) = exp(−i θ P / 2)</em>,
              shifting <em>θₖ</em> by ±π/2 gives the exact derivative of{' '}
              <em>f(x; θ) = ⟨Z₀⟩</em>. By the chain rule,{' '}
              <em>∂ℒ/∂θₖ = (2/N) Σᵢ (f(xᵢ; θ) − yᵢ) · ∂f(xᵢ; θ)/∂θₖ</em>.
            </p>
          </div>
        }
      />

      <CircuitDiagram depth={depth} reupload={reupload} params={params} />

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-3">
          <DecisionBoundaryPlot
            title="Live VQC Decision Boundary"
            train={split.train}
            test={split.test}
            gridResolution={26}
            scoreGrid={(pts) => scoreVqcBatch(pts, params, config)}
            className="w-full h-72"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-3">
          <PlotlyChart
            data={lossData}
            layout={lossLayout}
            className="w-full h-72"
          />
        </div>

        <MetricsCard evaluation={vqcEval} accent="violet" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Manual Parameter Sliders (drag to update boundary live)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextSeed = seed + 1;
                  setSeed(nextSeed);
                  resetParameters(depth, nextSeed, reupload, dataset);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 px-2 py-1 text-[11px] font-medium text-blue-700 transition-colors cursor-pointer"
              >
                New Random θ
              </button>
              <span className="text-[11px] font-mono text-slate-500">
                [-π, π]
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {params.map((val, idx) => {
              const layer = Math.floor(idx / 4) + 1;
              const gateNames = ['RY q₀', 'RZ q₀', 'RY q₁', 'RZ q₁'];
              const gateLabel = gateNames[idx % 4];
              return (
                <label key={idx} className="space-y-1 text-xs">
                  <span className="flex justify-between text-slate-600">
                    <span>
                      θ{idx} (L{layer} {gateLabel})
                    </span>
                    <span className="font-mono font-semibold text-blue-700">
                      {val.toFixed(2)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={-Math.PI}
                    max={Math.PI}
                    step={0.02}
                    value={val}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setParams((prev) => {
                        const copy = prev.slice();
                        copy[idx] = nextVal;
                        return copy;
                      });
                    }}
                    className="w-full"
                  />
                </label>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              2D Loss Surface Slice
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={sliceAxisA}
                onChange={(e) => setSliceAxisA(Number(e.target.value))}
                className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-slate-900 font-mono"
                aria-label="Slice axis A"
              >
                {params.map((_, i) => (
                  <option key={i} value={i}>
                    θ{i}
                  </option>
                ))}
              </select>
              <span className="text-slate-500">vs</span>
              <select
                value={sliceAxisB}
                onChange={(e) => setSliceAxisB(Number(e.target.value))}
                className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-slate-900 font-mono"
                aria-label="Slice axis B"
              >
                {params.map((_, i) => (
                  <option key={i} value={i}>
                    θ{i}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <LossSurfacePlot
            dataset={split.train}
            params={params}
            config={config}
            paramIdxA={sliceAxisA}
            paramIdxB={sliceAxisB}
            trajectory={trajectory}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Sensitivity to Initialization
            </h3>
            <p className="text-xs text-slate-600">
              Runs 10 independent seeded initializations (35 Adam steps each) in
              a Web Worker to compare final MSE losses.
            </p>
          </div>
          <button
            type="button"
            onClick={handle10RandomStarts}
            disabled={isTraining || isRunning10Starts}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            {isRunning10Starts
              ? `Running (${startsProgress}/10)...`
              : 'Try 10 random starts'}
          </button>
        </div>

        {isRunning10Starts && (
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${(startsProgress / 10) * 100}%` }}
            />
          </div>
        )}

        {randomStarts.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-mono">
            {randomStarts.map((r) => (
              <div
                key={r.startIndex}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1"
              >
                <div className="text-slate-500">
                  Run #{r.startIndex + 1} (seed {r.seed})
                </div>
                <div className="text-slate-700">
                  Init: {r.initialLoss.toFixed(3)}
                </div>
                <div className="text-blue-700 font-semibold">
                  Final: {r.finalLoss.toFixed(3)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ChapterTeachingOutro
        whatYouSaw="Data re-uploading dramatically increases expressivity on Circles and XOR, while 'Try 10 random starts' shows that non-convex quantum loss landscapes can trap different initializations at different final losses."
        quiz={{
          prompt:
            'How does the parameter-shift rule compute ∂⟨Z₀⟩/∂θₖ for a Pauli rotation gate?',
          options: [
            'By using an infinitesimal step ε = 10⁻⁷.',
            'By taking ½ [f(θₖ + π/2) − f(θₖ − π/2)], which is exact.',
            'By setting all other parameters to zero.',
          ],
          correctIndex: 1,
          explanation:
            'Because single-qubit Pauli rotations have eigenvalues ±1/2, shifting the angle by ±π/2 yields the exact analytical derivative.',
        }}
      />

      <WorkflowAnimation
        heading="How the Variational Circuit Learns from Data"
        subtitle="The hybrid quantum-classical loop running inside the Web Worker."
        visual={<VariationalPulseSvg />}
        steps={[
          {
            title: 'Encode Data',
            inputTag: 'RY(x₁), RY(x₂)',
            detail:
              'Each training point (x₁, x₂) is encoded into the 2-qubit state once at the start, or before every layer when Data Re-uploading is ON.',
          },
          {
            title: 'Trainable Ansatz',
            inputTag: 'L Layers U(θ)',
            detail:
              'Your Depth slider sets L layers of RY, RZ rotations and CNOT entanglement controlled by 4L parameters θ.',
          },
          {
            title: 'Expectation & Loss',
            inputTag: '⟨Z₀⟩ vs y',
            detail:
              'We measure ⟨Z₀⟩ ∈ [−1, 1] and compute Mean Squared Error against the true ±1 labels.',
          },
          {
            title: 'Shift & Adam Update',
            inputTag: 'θ ± π/2',
            detail:
              'Exact parameter-shift gradients are fed to Adam in a background Web Worker to update θ and trace the 2D loss slice.',
          },
        ]}
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 text-sm shadow-sm transition-colors cursor-pointer"
        >
          <span>Next: Barren Plateaus</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
