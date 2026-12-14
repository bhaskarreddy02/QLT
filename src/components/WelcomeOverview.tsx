import { useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  applyCNOT,
  applyH,
  applyRY,
  createRng,
  createStatevector,
  expectationPauliString,
  getProbabilities,
  measureAll,
} from '../quantum';

interface WelcomeOverviewProps {
  onDismiss: () => void;
  onNavigate: (tab: 1 | 2 | 3 | 4) => void;
}

export function WelcomeOverview({
  onDismiss,
  onNavigate,
}: WelcomeOverviewProps) {
  // Interactive Card 1: Qubit superposition angle
  const [qubitTheta, setQubitTheta] = useState<number>(Math.PI / 2);

  // Interactive Card 2: Entanglement toggle
  const [entangled, setEntangled] = useState<boolean>(true);

  // Interactive Card 3: Output expectation & single-shot sampler
  const [outTheta, setOutTheta] = useState<number>(1.0);
  const [shotCount, setShotCount] = useState<number>(0);
  const [lastShot, setLastShot] = useState<0 | 1 | null>(null);

  const qubitProbs = useMemo(() => {
    const sv = createStatevector(1);
    applyRY(sv, 0, qubitTheta);
    const p = getProbabilities(sv);
    return { p0: p[0]!, p1: p[1]! };
  }, [qubitTheta]);

  const entangleState = useMemo(() => {
    const sv = createStatevector(2);
    applyH(sv, 0);
    if (entangled) {
      applyCNOT(sv, 0, 1);
    }
    return {
      zz: expectationPauliString(sv, ['Z', 'Z']),
    };
  }, [entangled]);

  const outputExp = useMemo(() => {
    const sv = createStatevector(1);
    applyRY(sv, 0, outTheta);
    return expectationPauliString(sv, ['Z']);
  }, [outTheta]);

  const sampleOneShot = () => {
    const sv = createStatevector(1);
    applyRY(sv, 0, outTheta);
    const nextCount = shotCount + 1;
    setShotCount(nextCount);
    const bit = measureAll(sv, createRng(42 + nextCount * 17)) as 0 | 1;
    setLastShot(bit);
  };

  // Needle angle for Card 1 SVG
  const needleX = 40 + 22 * Math.sin(qubitTheta);
  const needleY = 40 - 22 * Math.cos(qubitTheta);

  return (
    <section
      aria-label="Project overview and quantum ML basics"
      className="rounded-2xl border border-blue-200 bg-white shadow-xs p-6 space-y-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
            Start Here · Interactive Quantum ML Basics
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            What is Quantum Machine Learning, and what are we going to do?
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            If you know basic machine learning (fitting a line, kernels, or
            gradient descent) and <strong>zero quantum physics</strong>, play
            with the three live mini-widgets below to feel how qubits, gates,
            and measurements work before jumping in.
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 p-1.5 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          aria-label="Hide introduction"
          title="Hide introduction"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive Basics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Card 1: Interactive Qubit State */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-blue-800">
              1. Qubits &amp; Superposition
            </span>
            <span className="font-mono text-[11px] text-blue-700 font-semibold">
              θ={qubitTheta.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 80 80"
              className="w-16 h-16 shrink-0 rounded-lg bg-white border border-slate-200"
              aria-label="Qubit state circle"
            >
              <circle
                cx="40"
                cy="40"
                r="24"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="1.5"
              />
              <text
                x="40"
                y="12"
                textAnchor="middle"
                fill="#0284c7"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="700"
              >
                |0⟩
              </text>
              <text
                x="40"
                y="75"
                textAnchor="middle"
                fill="#e11d48"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="700"
              >
                |1⟩
              </text>
              <line
                x1="40"
                y1="40"
                x2={needleX}
                y2={needleY}
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx={needleX} cy={needleY} r="3.5" fill="#2563eb" />
            </svg>

            <div className="flex-1 space-y-1.5">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-sky-700">
                  P(|0⟩): {(qubitProbs.p0 * 100).toFixed(0)}%
                </span>
                <span className="text-rose-600">
                  P(|1⟩): {(qubitProbs.p1 * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.PI}
                step={0.05}
                value={qubitTheta}
                onChange={(e) => setQubitTheta(Number(e.target.value))}
                className="w-full"
                aria-label="Qubit rotation angle"
              />
              <div className="flex gap-1">
                {[
                  ['|0⟩', 0],
                  ['|+⟩', Math.PI / 2],
                  ['|1⟩', Math.PI],
                ].map(([lbl, val]) => (
                  <button
                    key={String(lbl)}
                    type="button"
                    onClick={() => setQubitTheta(Number(val))}
                    className="flex-1 rounded bg-white border border-slate-200 hover:border-blue-300 py-0.5 text-[10px] font-mono text-slate-700 cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="text-slate-600 leading-relaxed">
            Drag to rotate a qubit between <code>|0⟩</code> and <code>|1⟩</code>.
            Unlike a classical bit, it holds a blend of both!
          </p>
        </div>

        {/* Card 2: Interactive Gates & Entanglement */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-blue-800">
              2. Gates = Rotations &amp; Links
            </span>
            <button
              type="button"
              onClick={() => setEntangled((v) => !v)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                entangled
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {entangled ? 'CNOT ON' : 'CNOT OFF'}
            </button>
          </div>

          <svg
            viewBox="0 0 210 64"
            className="w-full h-16 rounded-lg bg-white border border-slate-200"
            aria-label="Interactive 2-qubit gate animation"
          >
            <line x1="16" y1="20" x2="194" y2="20" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="16" y1="44" x2="194" y2="44" stroke="#94a3b8" strokeWidth="1.5" />
            <circle r="3" fill="#2563eb">
              <animate attributeName="cx" from="20" to="190" dur="2.2s" repeatCount="indefinite" />
              <animate attributeName="cy" values="20;20" dur="2.2s" repeatCount="indefinite" />
            </circle>
            <rect x="44" y="10" width="28" height="20" rx="4" fill="#2563eb" />
            <text x="58" y="24" textAnchor="middle" fill="#fff" fontSize="9.5" fontFamily="monospace">
              H
            </text>

            {entangled && (
              <g>
                <line x1="110" y1="20" x2="110" y2="50" stroke="#0f172a" strokeWidth="1.6" />
                <circle cx="110" cy="20" r="4" fill="#0f172a" />
                <circle cx="110" cy="44" r="7" fill="#fff" stroke="#0f172a" strokeWidth="1.6" />
                <line x1="106" y1="44" x2="114" y2="44" stroke="#0f172a" strokeWidth="1.6" />
                <line x1="110" y1="40" x2="110" y2="48" stroke="#0f172a" strokeWidth="1.6" />
              </g>
            )}

            <text
              x="162"
              y="35"
              textAnchor="middle"
              fill={entangled ? '#1d4ed8' : '#64748b'}
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              ⟨Z₀Z₁⟩={entangleState.zz.toFixed(1)}
            </text>
          </svg>

          <p className="text-slate-600 leading-relaxed">
            Toggle <strong>CNOT</strong> to link two qubits. In QML, rotation
            angles act like <em>input features</em> or <em>trainable weights</em>.
          </p>
        </div>

        {/* Card 3: Interactive Measurement & Classification */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-blue-800">
              3. Measurement = Score
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-mono font-bold ${
                outputExp >= 0
                  ? 'bg-sky-100 text-sky-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              Class {outputExp >= 0 ? '+1' : '−1'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="relative h-3 rounded-full bg-gradient-to-r from-rose-200 via-slate-100 to-sky-200 border border-slate-200">
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow transition-all duration-150"
                style={{ left: `calc(${((outputExp + 1) / 2) * 100}% - 7px)` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <input
                type="range"
                min={0}
                max={Math.PI}
                step={0.05}
                value={outTheta}
                onChange={(e) => setOutTheta(Number(e.target.value))}
                className="flex-1"
                aria-label="Circuit output angle"
              />
              <button
                type="button"
                onClick={sampleOneShot}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 text-[10px] font-semibold cursor-pointer shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                Sample Shot
              </button>
            </div>

            <div className="flex justify-between font-mono text-[11px] text-slate-600">
              <span>⟨Z₀⟩ = {outputExp.toFixed(2)}</span>
              <span>
                {lastShot !== null ? `Last shot: |${lastShot}⟩` : 'Click to sample'}
              </span>
            </div>
          </div>

          <p className="text-slate-600 leading-relaxed">
            Average measurement <code>⟨Z₀⟩ ∈ [−1, +1]</code> gives a continuous
            score; taking <code>sign()</code> predicts class −1 or +1.
          </p>
        </div>
      </div>

      {/* What We Are Going To Do */}
      <div className="border-t border-slate-100 pt-4 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          What we are going to do together
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {[
            {
              tab: 1 as const,
              title: 'The Problem',
              desc: 'See a straight-line Linear SVM fail on concentric circles.',
            },
            {
              tab: 2 as const,
              title: 'Quantum Kernels',
              desc: 'Encode 2D points into quantum states and compare fairly against RBF SVM.',
            },
            {
              tab: 3 as const,
              title: 'Variational Circuits',
              desc: 'Train gate angles live with parameter-shift gradients and Adam.',
            },
            {
              tab: 4 as const,
              title: 'Barren Plateaus',
              desc: 'Test why random circuits lose gradients as qubit count grows.',
            },
          ].map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="text-left rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-50 hover:border-blue-300 p-3 transition-colors cursor-pointer"
            >
              <div className="font-bold text-blue-900">{item.title} →</div>
              <div className="text-slate-600 mt-0.5 leading-relaxed">
                {item.desc}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
