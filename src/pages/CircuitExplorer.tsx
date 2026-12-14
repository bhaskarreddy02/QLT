import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
  applyCNOT,
  applyCZ,
  applyH,
  applyRX,
  applyRY,
  applyRZ,
  applyX,
  applyY,
  applyZ,
  createRng,
  createStatevector,
  expectationPauliString,
  formatBasisIndex,
  getAmplitude,
  getProbabilities,
  normSquared,
  sampleMeasurements,
} from '../quantum';
import { PlotlyChart } from '../components/PlotlyChart';

type GateType = 'H' | 'X' | 'Y' | 'Z' | 'RX' | 'RY' | 'RZ' | 'CNOT' | 'CZ';

interface GateInstruction {
  id: number;
  gate: GateType;
  target: number;
  control?: number;
  angle?: number;
}

const SINGLE_FIXED: readonly GateType[] = ['H', 'X', 'Y', 'Z'];
const SINGLE_ROT: readonly GateType[] = ['RX', 'RY', 'RZ'];

export function CircuitExplorer() {
  const [numQubits, setNumQubits] = useState<number>(2);
  const [gates, setGates] = useState<GateInstruction[]>([
    { id: 1, gate: 'H', target: 0 },
    { id: 2, gate: 'CNOT', control: 0, target: 1 },
  ]);
  const [nextId, setNextId] = useState(3);
  const [selectedGate, setSelectedGate] = useState<GateType>('H');
  const [targetQubit, setTargetQubit] = useState<number>(0);
  const [controlQubit, setControlQubit] = useState<number>(0);
  const [angle, setAngle] = useState<number>(Math.PI / 2);
  const [shots, setShots] = useState<number>(500);
  const [seed, setSeed] = useState<number>(42);

  const handleChangeQubits = (n: number) => {
    setNumQubits(n);
    setTargetQubit((t) => Math.min(t, n - 1));
    setControlQubit((c) => Math.min(c, n - 1));
    setGates((prev) =>
      prev.filter(
        (g) =>
          g.target < n && (g.control === undefined || (g.control < n && g.control !== g.target))
      )
    );
  };

  const addGate = () => {
    const isTwoQubit = selectedGate === 'CNOT' || selectedGate === 'CZ';
    if (isTwoQubit && numQubits < 2) return;
    const effectiveTarget =
      isTwoQubit && controlQubit === targetQubit
        ? (controlQubit + 1) % numQubits
        : targetQubit;

    const inst: GateInstruction = {
      id: nextId,
      gate: selectedGate,
      target: effectiveTarget,
      ...(isTwoQubit ? { control: controlQubit } : {}),
      ...(SINGLE_ROT.includes(selectedGate) ? { angle } : {}),
    };
    setNextId((v) => v + 1);
    setGates((prev) => [...prev, inst]);
  };

  const loadBellPreset = () => {
    setNumQubits(2);
    setTargetQubit(0);
    setControlQubit(0);
    setGates([
      { id: nextId, gate: 'H', target: 0 },
      { id: nextId + 1, gate: 'CNOT', control: 0, target: 1 },
    ]);
    setNextId((v) => v + 2);
  };

  const sim = useMemo(() => {
    const sv = createStatevector(numQubits);
    for (const g of gates) {
      if (g.gate === 'H') applyH(sv, g.target);
      else if (g.gate === 'X') applyX(sv, g.target);
      else if (g.gate === 'Y') applyY(sv, g.target);
      else if (g.gate === 'Z') applyZ(sv, g.target);
      else if (g.gate === 'RX') applyRX(sv, g.target, g.angle ?? 0);
      else if (g.gate === 'RY') applyRY(sv, g.target, g.angle ?? 0);
      else if (g.gate === 'RZ') applyRZ(sv, g.target, g.angle ?? 0);
      else if (g.gate === 'CNOT' && g.control !== undefined) {
        applyCNOT(sv, g.control, g.target);
      } else if (g.gate === 'CZ' && g.control !== undefined) {
        applyCZ(sv, g.control, g.target);
      }
    }

    const probs = getProbabilities(sv);
    const counts = sampleMeasurements(sv, shots, createRng(seed));
    const rows = Array.from({ length: sv.dim }, (_, idx) => {
      const basis = formatBasisIndex(idx, numQubits);
      const amp = getAmplitude(sv, idx);
      return {
        basis,
        amp,
        prob: probs[idx]!,
        measured: counts.get(basis) ?? 0,
      };
    });

    const zExps = Array.from({ length: numQubits }, (_, q) => {
      const paulis = Array.from({ length: numQubits }, (__, j) =>
        j === q ? 'Z' : 'I'
      );
      return expectationPauliString(sv, paulis);
    });

    return {
      norm: normSquared(sv),
      rows,
      zExps,
    };
  }, [numQubits, gates, shots, seed]);

  const { probData, probLayout } = useMemo(() => {
    const traces: Data[] = [
      {
        type: 'bar',
        name: 'Exact Born Prob',
        x: sim.rows.map((r) => `|${r.basis}⟩`),
        y: sim.rows.map((r) => r.prob),
        marker: { color: '#2563eb' },
      },
      {
        type: 'bar',
        name: `Sampled (${shots} shots)`,
        x: sim.rows.map((r) => `|${r.basis}⟩`),
        y: sim.rows.map((r) => r.measured / shots),
        marker: { color: '#0284c7' },
      },
    ];
    const layout: Partial<Layout> = {
      title: {
        text: 'Measurement Probabilities (Exact vs. Seeded Shots)',
        font: { color: '#0f172a', size: 13 },
      },
      barmode: 'group',
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#f8fafc',
      margin: { l: 44, r: 16, t: 38, b: 40 },
      xaxis: { tickfont: { color: '#334155', size: 10 } },
      yaxis: {
        title: { text: 'Probability', font: { color: '#475569', size: 10 } },
        range: [0, 1.05],
        tickfont: { color: '#64748b', size: 10 },
        gridcolor: '#e2e8f0',
      },
      legend: {
        orientation: 'h',
        y: -0.22,
        x: 0.5,
        xanchor: 'center',
        font: { color: '#334155', size: 10 },
      },
    };
    return { probData: traces, probLayout: layout };
  }, [sim, shots]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Interactive Sandbox · Quantum Circuit Explorer
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">
              Build circuits &amp; inspect amplitudes, entanglement, and shots
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadBellPreset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Bell State Preset
            </button>
            <button
              type="button"
              onClick={() => setGates([])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Gates
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end pt-2 border-t border-slate-100">
          <label className="space-y-1">
            <span className="text-slate-600 font-medium block">Qubits (1–3)</span>
            <select
              value={numQubits}
              onChange={(e) => handleChangeQubits(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              <option value={1}>1 Qubit</option>
              <option value={2}>2 Qubits</option>
              <option value={3}>3 Qubits</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium block">Gate</span>
            <select
              value={selectedGate}
              onChange={(e) => setSelectedGate(e.target.value as GateType)}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              {[...SINGLE_FIXED, ...SINGLE_ROT, ...(numQubits >= 2 ? ['CNOT', 'CZ'] : [])].map(
                (g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                )
              )}
            </select>
          </label>

          {(selectedGate === 'CNOT' || selectedGate === 'CZ') && (
            <label className="space-y-1">
              <span className="text-slate-600 font-medium block">
                Control Qubit
              </span>
              <select
                value={controlQubit}
                onChange={(e) => setControlQubit(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
              >
                {Array.from({ length: numQubits }, (_, q) => (
                  <option key={q} value={q}>
                    q{q}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="space-y-1">
            <span className="text-slate-600 font-medium block">Target Qubit</span>
            <select
              value={targetQubit}
              onChange={(e) => setTargetQubit(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900"
            >
              {Array.from({ length: numQubits }, (_, q) => (
                <option key={q} value={q}>
                  q{q}
                </option>
              ))}
            </select>
          </label>

          {SINGLE_ROT.includes(selectedGate) && (
            <label className="space-y-1">
              <span className="text-slate-600 font-medium flex justify-between">
                <span>Angle θ</span>
                <span className="font-mono text-blue-700">{angle.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={-Math.PI}
                max={Math.PI}
                step={0.05}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full"
              />
            </label>
          )}

          <button
            type="button"
            onClick={addGate}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3 py-2 text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Gate
          </button>
        </div>

        <div className="space-y-2 pt-2">
          <div className="text-xs text-slate-500">
            Circuit Sequence ({gates.length} gates) · Norm² ={' '}
            <span className="font-mono font-semibold text-blue-700">
              {sim.norm.toFixed(6)}
            </span>{' '}
            ·{' '}
            {sim.zExps.map((z, q) => (
              <span key={q} className="font-mono mr-2 text-slate-700">
                ⟨Z{q}⟩={z.toFixed(3)}
              </span>
            ))}
          </div>

          {gates.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500">
              Empty circuit (state is |{'0'.repeat(numQubits)}⟩). Add a gate above
              or load the Bell State Preset.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {gates.map((g) => (
                <div
                  key={g.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-mono"
                >
                  <span className="text-blue-800 font-semibold">{g.gate}</span>
                  <span className="text-slate-700">
                    {g.control !== undefined ? `q${g.control}→q${g.target}` : `q${g.target}`}
                  </span>
                  {g.angle !== undefined && (
                    <input
                      type="number"
                      step={0.1}
                      value={Number(g.angle.toFixed(2))}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setGates((prev) =>
                          prev.map((item) =>
                            item.id === g.id ? { ...item, angle: val } : item
                          )
                        );
                      }}
                      className="w-14 rounded bg-white border border-slate-200 px-1 py-0.5 text-[11px] text-blue-800"
                      aria-label={`Angle for ${g.gate}`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setGates((prev) => prev.filter((item) => item.id !== g.id))
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label={`Remove ${g.gate}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">
              Statevector Amplitudes
            </span>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5">
                <span className="text-slate-500">Shots:</span>
                <input
                  type="number"
                  min={10}
                  max={20000}
                  value={shots}
                  onChange={(e) =>
                    setShots(Math.max(10, Number(e.target.value) || 100))
                  }
                  className="w-20 rounded bg-slate-50 border border-slate-200 px-2 py-0.5 font-mono text-slate-900"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-slate-500">Seed:</span>
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value) || 0)}
                  className="w-16 rounded bg-slate-50 border border-slate-200 px-2 py-0.5 font-mono text-slate-900"
                />
              </label>
            </div>
          </div>

          <div className="overflow-x-auto text-xs font-mono">
            <table className="w-full text-left">
              <thead className="text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-1.5">Basis</th>
                  <th className="py-1.5">Amplitude (a + bi)</th>
                  <th className="py-1.5">Prob |a|²</th>
                  <th className="py-1.5">Counts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sim.rows.map((r) => (
                  <tr key={r.basis}>
                    <td className="py-1.5 text-blue-700 font-semibold">
                      |{r.basis}⟩
                    </td>
                    <td className="py-1.5 text-slate-800">
                      {r.amp.re.toFixed(4)} {r.amp.im >= 0 ? '+' : '-'}{' '}
                      {Math.abs(r.amp.im).toFixed(4)}i
                    </td>
                    <td className="py-1.5 text-slate-600">{r.prob.toFixed(4)}</td>
                    <td className="py-1.5 text-sky-700 font-semibold">
                      {r.measured}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
          <PlotlyChart
            data={probData}
            layout={probLayout}
            className="w-full h-80"
          />
        </div>
      </div>
    </div>
  );
}
