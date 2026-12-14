import { useMemo, useState } from 'react';
import {
  applyCNOT,
  applyH,
  createRng,
  createStatevector,
  expectationPauliString,
  formatBasisIndex,
  getAmplitude,
  getProbabilities,
  normSquared,
  sampleMeasurements,
} from './quantum';

export default function App() {
  const [seed, setSeed] = useState(42);
  const [shots, setShots] = useState(1000);

  const bellReport = useMemo(() => {
    const sv = createStatevector(2);
    applyH(sv, 0);
    applyCNOT(sv, 0, 1);

    const probs = getProbabilities(sv);
    const rng = createRng(seed);
    const counts = sampleMeasurements(sv, shots, rng);

    return {
      norm: normSquared(sv),
      amplitudes: Array.from({ length: sv.dim }, (_, i) => ({
        basis: formatBasisIndex(i, sv.numQubits),
        amp: getAmplitude(sv, i),
        prob: probs[i]!,
      })),
      zz: expectationPauliString(sv, ['Z', 'Z']),
      xx: expectationPauliString(sv, ['X', 'X']),
      z0: expectationPauliString(sv, ['Z', 'I']),
      counts: Array.from(counts.entries()).sort(([a], [b]) => a.localeCompare(b)),
    };
  }, [seed, shots]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="border-b border-slate-800 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
            Quantum Playground · Step 1 Verification
          </div>
          <h1 className="text-2xl font-semibold mt-1">
            Statevector Simulator (1–10 Qubits)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Float64Array statevector with LSB qubit-0 indexing, unitary gates,
            Pauli-string expectation values, and seeded measurement sampling.
          </p>
        </header>

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-medium text-violet-300">
              Live Bell State Check: |Φ⁺⟩ = (|00⟩ + |11⟩) / √2
            </h2>
            <div className="flex items-center gap-4 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-slate-400">Seed:</span>
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value) || 0)}
                  className="w-20 rounded bg-slate-800 border border-slate-700 px-2 py-1 text-slate-100"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="text-slate-400">Shots:</span>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={shots}
                  onChange={(e) =>
                    setShots(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-24 rounded bg-slate-800 border border-slate-700 px-2 py-1 text-slate-100"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-slate-400 text-xs">Norm²</div>
              <div className="font-mono text-cyan-300 mt-1">
                {bellReport.norm.toFixed(6)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-slate-400 text-xs">⟨Z₀Z₁⟩</div>
              <div className="font-mono text-cyan-300 mt-1">
                {bellReport.zz.toFixed(4)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-slate-400 text-xs">⟨X₀X₁⟩</div>
              <div className="font-mono text-cyan-300 mt-1">
                {bellReport.xx.toFixed(4)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-slate-400 text-xs">⟨Z₀⟩</div>
              <div className="font-mono text-cyan-300 mt-1">
                {bellReport.z0.toFixed(4)}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-xs text-slate-400 mb-2">
                Statevector Amplitudes
              </div>
              <div className="space-y-1 font-mono text-xs">
                {bellReport.amplitudes.map((row) => (
                  <div key={row.basis} className="flex justify-between">
                    <span>|{row.basis}⟩</span>
                    <span className="text-slate-300">
                      {row.amp.re.toFixed(4)} {row.amp.im >= 0 ? '+' : '-'}{' '}
                      {Math.abs(row.amp.im).toFixed(4)}i (p={row.prob.toFixed(3)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-xs text-slate-400 mb-2">
                Seeded Measurement Counts ({shots} shots)
              </div>
              <div className="space-y-1 font-mono text-xs">
                {bellReport.counts.map(([bits, count]) => (
                  <div key={bits} className="flex justify-between">
                    <span>|{bits}⟩</span>
                    <span className="text-teal-300">
                      {count} ({((count / shots) * 100).toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
