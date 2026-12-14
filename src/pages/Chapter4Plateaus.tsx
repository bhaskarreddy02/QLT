import { useEffect, useMemo, useRef, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { Play, RotateCcw, Square } from 'lucide-react';
import {
  type PlateauCostType,
  computePlateau2DLandscape,
} from '../quantum/plateau';
import type {
  PlateauWorkerRequest,
  PlateauWorkerResponse,
} from '../workers/plateau.worker';
import {
  ChapterTeachingIntro,
  ChapterTeachingOutro,
} from '../components/ChapterTeachingShell';
import { GlossaryTerm } from '../components/GlossaryTerm';
import { PlotlyChart } from '../components/PlotlyChart';

interface QubitVariancePoint {
  numQubits: number;
  meanGrad: number;
  variance: number;
}

const DEFAULT_DEPTH = 4;
const DEFAULT_COST: PlateauCostType = 'global';
const DEFAULT_SEED = 42;
const NUM_INITS = 200;
const MIN_QUBITS = 2;
const MAX_QUBITS = 10;

export function Chapter4Plateaus() {
  const [depth, setDepth] = useState(DEFAULT_DEPTH);
  const [costType, setCostType] = useState<PlateauCostType>(DEFAULT_COST);
  const [seed, setSeed] = useState(DEFAULT_SEED);

  const [results, setResults] = useState<QubitVariancePoint[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    const worker = new Worker(
      new URL('../workers/plateau.worker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<PlateauWorkerResponse>) => {
      const msg = event.data;
      if (msg.runId !== runIdRef.current) return;

      if (msg.type === 'qubit_result') {
        setProgress(msg.completedQubits / msg.totalQubits);
        setResults((prev) => [
          ...prev,
          {
            numQubits: msg.numQubits,
            meanGrad: msg.meanGrad,
            variance: msg.variance,
          },
        ]);
      } else if (msg.type === 'sweep_done') {
        setIsRunning(false);
        setElapsedMs(msg.elapsedMs);
      } else if (msg.type === 'error') {
        setWorkerError(msg.message);
        setIsRunning(false);
      }
    };

    worker.onerror = (err) => {
      setWorkerError(err.message || 'Barren plateau worker failed');
      setIsRunning(false);
    };

    return () => {
      runIdRef.current += 1;
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const startSweep = () => {
    if (!workerRef.current) return;
    runIdRef.current += 1;
    setResults([]);
    setProgress(0);
    setElapsedMs(null);
    setWorkerError(null);
    setIsRunning(true);

    const req: PlateauWorkerRequest = {
      type: 'run_sweep',
      runId: runIdRef.current,
      minQubits: MIN_QUBITS,
      maxQubits: MAX_QUBITS,
      depth,
      numInits: NUM_INITS,
      costType,
      seed,
    };
    workerRef.current.postMessage(req);
  };

  const cancelSweep = () => {
    runIdRef.current += 1;
    setIsRunning(false);
  };

  const resetAll = () => {
    cancelSweep();
    setDepth(DEFAULT_DEPTH);
    setCostType(DEFAULT_COST);
    setSeed(DEFAULT_SEED);
    setResults([]);
    setProgress(0);
    setElapsedMs(null);
    setWorkerError(null);
  };

  // Side-by-side 2D landscapes at few (n=2) vs many (n=8) qubits with IDENTICAL color scale
  const { landscapeFew, landscapeMany } = useMemo(() => {
    const few = computePlateau2DLandscape(2, depth, costType, seed, 21);
    const many = computePlateau2DLandscape(8, depth, costType, seed, 21);
    return { landscapeFew: few, landscapeMany: many };
  }, [depth, costType, seed]);

  const { varianceData, varianceLayout } = useMemo(() => {
    const traces: Data[] = [
      {
        type: 'scatter',
        mode: 'lines+markers',
        x: results.map((r) => r.numQubits),
        y: results.map((r) => Math.max(1e-16, r.variance)),
        line: {
          color: costType === 'global' ? '#fb7185' : '#2dd4bf',
          width: 2.5,
        },
        marker: {
          color: costType === 'global' ? '#fda4af' : '#5eead4',
          size: 7,
        },
        name:
          costType === 'global'
            ? 'Global Cost Var(∂θ₀ C)'
            : 'Local Cost Var(∂θ₀ C)',
      },
    ];

    const layout: Partial<Layout> = {
      title: {
        text: `Gradient Variance over ${NUM_INITS} Random Initializations (Log Scale)`,
        font: { color: '#e2e8f0', size: 13 },
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#090d16',
      margin: { l: 56, r: 20, t: 40, b: 44 },
      xaxis: {
        title: { text: 'Number of Qubits (n)', font: { color: '#94a3b8', size: 11 } },
        tickfont: { color: '#94a3b8', size: 10 },
        dtick: 1,
        range: [1.7, 10.3],
        gridcolor: '#1e293b',
      },
      yaxis: {
        type: 'log',
        title: {
          text: 'Sample Variance Var[∂C/∂θ₀]',
          font: { color: '#94a3b8', size: 11 },
        },
        tickfont: { color: '#94a3b8', size: 10 },
        gridcolor: '#1e293b',
      },
    };

    return { varianceData: traces, varianceLayout: layout };
  }, [results, costType]);

  const makeLandscapePlot = (
    title: string,
    landscape: { axis: number[]; z: number[][] }
  ) => {
    const data: Data[] = [
      {
        type: 'heatmap',
        x: landscape.axis,
        y: landscape.axis,
        z: landscape.z,
        zmin: 0,
        zmax: 1,
        colorscale: 'Viridis',
        colorbar: {
          title: { text: 'Cost', font: { color: '#cbd5e1', size: 10 } },
          tickfont: { color: '#94a3b8', size: 9 },
          thickness: 12,
        },
        hovertemplate: 'θ₀=%{x:.2f}, θ₁=%{y:.2f}<br>Cost=%{z:.4f}<extra></extra>',
      },
    ];
    const layout: Partial<Layout> = {
      title: { text: title, font: { color: '#e2e8f0', size: 13 } },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#090d16',
      margin: { l: 44, r: 20, t: 36, b: 40 },
      xaxis: {
        title: { text: 'θ₀ (rad)', font: { color: '#94a3b8', size: 10 } },
        tickfont: { color: '#94a3b8', size: 9 },
      },
      yaxis: {
        title: { text: 'θ₁ (rad)', font: { color: '#94a3b8', size: 10 } },
        tickfont: { color: '#94a3b8', size: 9 },
      },
    };
    return { data, layout };
  };

  const fewPlot = useMemo(
    () => makeLandscapePlot(`2 Qubits (Depth L=${depth}, Scale [0, 1])`, landscapeFew),
    [landscapeFew, depth]
  );
  const manyPlot = useMemo(
    () => makeLandscapePlot(`8 Qubits (Depth L=${depth}, Scale [0, 1])`, landscapeMany),
    [landscapeMany, depth]
  );

  return (
    <div className="space-y-6">
      <ChapterTeachingIntro
        goal="Observe how gradient variance across random initializations scales with qubit count, depth, and global vs. local cost functions."
        tryThis="Run the 200-init sweep with Global cost at depth L=4, then switch to Local cost with the same seed and depth and compare the log-scale variance curve."
        mathContent={
          <div className="space-y-1.5">
            <p>
              <strong>Global cost:</strong>{' '}
              <code>C_G = 1 − |⟨0…0|ψ⟩|²</code>. For deep random circuits
              approximating 2-designs, McClean et al. (2018) proved{' '}
              <code>Var[∂C_G/∂θ₀]</code> decays exponentially in qubit count{' '}
              <code>n</code>.
            </p>
            <p>
              <strong>Local cost (Cerezo et al. 2021):</strong>{' '}
              <code>C_L = 1 − (1/n) Σ_q P(q = |0⟩)</code>, which avoids
              exponentially vanishing gradients at shallow depths{' '}
              <code>L = O(log n)</code>.
            </p>
          </div>
        }
      />

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-rose-400">
              Chapter 4 · Barren Plateaus
            </span>
            <h2 className="text-xl font-semibold text-slate-100 mt-1">
              When gradients vanish across random initializations
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isRunning ? (
              <button
                type="button"
                onClick={startSweep}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-4 py-1.5 text-xs transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Run {NUM_INITS}-Init Sweep (2–10 Qubits)
              </button>
            ) : (
              <button
                type="button"
                onClick={cancelSweep}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-semibold px-4 py-1.5 text-xs transition-colors cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
          Following <strong>McClean et al. (2018)</strong>, we initialize{' '}
          <code>RY(π/4)</code> on every qubit followed by <em>L</em> layers of
          random-axis rotations and a <code>CZ</code> ladder, and measure the{' '}
          <GlossaryTerm
            term="unbiased sample variance"
            definition="The sample variance computed with denominator M − 1 over M = 200 independent random circuit initializations."
          />{' '}
          of a first-layer gradient over {NUM_INITS} random initializations. A{' '}
          <GlossaryTerm
            term="barren plateau"
            definition="A statistical phenomenon where the variance of cost-function gradients across random initializations shrinks rapidly with qubit count and depth, making random starts hard to train."
          />{' '}
          is a <strong>statistical property over initializations</strong>—not a
          single flat picture—where the typical gradient shrinks as system size
          and depth grow, especially for a global cost vs. a local cost (
          <strong>Cerezo et al. 2021</strong>).
        </p>

        {workerError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            Worker error: {workerError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm pt-1">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 block">
              Cost Function (Cerezo et al. 2021)
            </span>
            <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-1 gap-1">
              <button
                type="button"
                onClick={() => setCostType('global')}
                className={`flex-1 rounded-md py-1 text-xs font-medium transition-colors cursor-pointer ${
                  costType === 'global'
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Global: 1 − P(|0…0⟩)
              </button>
              <button
                type="button"
                onClick={() => setCostType('local')}
                className={`flex-1 rounded-md py-1 text-xs font-medium transition-colors cursor-pointer ${
                  costType === 'local'
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Local: Mean 1 − P(qᵢ=0)
              </button>
            </div>
          </div>

          <label className="space-y-1">
            <span className="text-xs text-slate-400 flex justify-between">
              <span>Circuit Depth (L)</span>
              <span className="font-mono text-violet-300">{depth}</span>
            </span>
            <input
              type="range"
              min={1}
              max={8}
              step={1}
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              className="w-full accent-violet-400"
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
        </div>

        {(isRunning || results.length > 0) && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-400 font-mono">
              <span>
                {isRunning
                  ? `Computing qubit ${MIN_QUBITS + results.length} of ${MAX_QUBITS} (${NUM_INITS} initializations each)...`
                  : `Completed ${results.length} qubit counts (${NUM_INITS} inits each)`}
              </span>
              <span>
                {Math.round(progress * 100)}%
                {elapsedMs !== null ? ` · ${(elapsedMs / 1000).toFixed(2)}s` : ''}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-200"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Variance Plot + Exact Results Table */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          {results.length === 0 ? (
            <div className="h-80 flex flex-col items-center justify-center text-center text-sm text-slate-400 space-y-2">
              <p>
                Click <strong>Run {NUM_INITS}-Init Sweep</strong> above to
                compute exact gradient variances across 2–10 qubits.
              </p>
              <p className="text-xs text-slate-500">
                Runs in a background Web Worker so the UI remains responsive.
              </p>
            </div>
          ) : (
            <PlotlyChart
              data={varianceData}
              layout={varianceLayout}
              className="w-full h-80"
            />
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Observed Sample Variance
          </h3>
          <p className="text-xs text-slate-400">
            Config: {costType} cost, depth L={depth}, {NUM_INITS} inits, seed=
            {seed}. Actual computed values:
          </p>
          <div className="max-h-64 overflow-y-auto text-xs font-mono">
            <table className="w-full text-left">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-1.5">n</th>
                  <th className="py-1.5">Mean ∂C</th>
                  <th className="py-1.5">Var(∂C)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {results.map((r) => (
                  <tr key={r.numQubits}>
                    <td className="py-1.5 text-slate-200">{r.numQubits}</td>
                    <td className="py-1.5 text-slate-300">
                      {r.meanGrad.toExponential(2)}
                    </td>
                    <td className="py-1.5 text-cyan-300">
                      {r.variance.toExponential(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2D Landscapes at few vs many qubits with SAME color scale */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">
            2D Cost Landscape Comparison (Identical Color Scale [0, 1])
          </h3>
          <span className="text-xs text-slate-400">
            Same seed ({seed}), same depth (L={depth}), same {costType} cost
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <PlotlyChart
              data={fewPlot.data}
              layout={fewPlot.layout}
              className="w-full h-72"
            />
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <PlotlyChart
              data={manyPlot.data}
              layout={manyPlot.layout}
              className="w-full h-72"
            />
          </div>
        </div>
      </section>

      <ChapterTeachingOutro
        whatYouSaw="As qubit count increases, the global cost's gradient variance drops steeply on the log-scale plot, and the 8-qubit landscape looks noticeably flatter on the [0, 1] scale than the 2-qubit landscape. Local costs preserve larger gradient variance at shallow depths, though deep circuits still flatten."
        quiz={{
          prompt: 'What does a barren plateau mean for training a variational circuit?',
          options: [
            'Every single point in parameter space has exact gradient zero.',
            'Across random initializations, the variance of gradients shrinks rapidly with qubit count, so most random starts sit on nearly flat regions.',
            'The circuit has too few parameters to run.',
          ],
          correctIndex: 1,
          explanation:
            'A barren plateau is a statistical concentration property over random initializations: the mean gradient is zero and its variance decays with system size.',
        }}
      />
    </div>
  );
}
