import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { Eraser, RotateCcw, Sparkles } from 'lucide-react';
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
type ToolType = GateType | 'ERASE';

interface PlacedGate {
  id: number;
  col: number;
  gate: GateType;
  target: number;
  control?: number;
  angle?: number;
}

const PALETTE_GATES: readonly GateType[] = [
  'H',
  'X',
  'Y',
  'Z',
  'RX',
  'RY',
  'RZ',
  'CNOT',
  'CZ',
];
const ROT_GATES: readonly GateType[] = ['RX', 'RY', 'RZ'];

export function CircuitExplorer() {
  const [numQubits, setNumQubits] = useState<number>(2);
  const [gates, setGates] = useState<PlacedGate[]>([
    { id: 1, col: 0, gate: 'H', target: 0 },
    { id: 2, col: 1, gate: 'CNOT', control: 0, target: 1 },
  ]);
  const [nextId, setNextId] = useState(3);
  const [activeTool, setActiveTool] = useState<ToolType>('H');
  const [defaultAngle, setDefaultAngle] = useState<number>(Math.PI / 2);
  const [selectedGateId, setSelectedGateId] = useState<number | null>(null);
  const [pendingControl, setPendingControl] = useState<{
    col: number;
    qubit: number;
  } | null>(null);

  const [shots, setShots] = useState<number>(500);
  const [seed, setSeed] = useState<number>(42);

  const numCols = useMemo(() => {
    const maxCol = gates.reduce((m, g) => Math.max(m, g.col), -1);
    return Math.max(8, maxCol + 2);
  }, [gates]);

  const handleChangeQubits = (n: number) => {
    setNumQubits(n);
    setPendingControl(null);
    setSelectedGateId(null);
    if (n < 2 && (activeTool === 'CNOT' || activeTool === 'CZ')) {
      setActiveTool('H');
    }
    setGates((prev) =>
      prev.filter(
        (g) =>
          g.target < n &&
          (g.control === undefined || (g.control < n && g.control !== g.target))
      )
    );
  };

  const findGateAt = (col: number, qubit: number): PlacedGate | undefined =>
    gates.find(
      (g) => g.col === col && (g.target === qubit || g.control === qubit)
    );

  const handleCellClick = (col: number, qubit: number) => {
    const existing = findGateAt(col, qubit);

    // Erase mode or clicking an existing gate
    if (activeTool === 'ERASE') {
      if (existing) {
        setGates((prev) => prev.filter((g) => g.id !== existing.id));
        if (selectedGateId === existing.id) setSelectedGateId(null);
      }
      setPendingControl(null);
      return;
    }

    if (existing) {
      // If clicking a rotation gate, select it for angle editing; otherwise remove on click if same gate
      if (ROT_GATES.includes(existing.gate)) {
        setSelectedGateId(existing.id);
      } else {
        setGates((prev) => prev.filter((g) => g.id !== existing.id));
      }
      setPendingControl(null);
      return;
    }

    // Two-qubit gate placement (step 1: control, step 2: target)
    if (activeTool === 'CNOT' || activeTool === 'CZ') {
      if (numQubits < 2) return;
      if (!pendingControl || pendingControl.col !== col) {
        setPendingControl({ col, qubit });
        return;
      }
      if (pendingControl.qubit === qubit) {
        setPendingControl(null);
        return;
      }
      // Also ensure no gate occupies the span between control and target in this column
      const newGate: PlacedGate = {
        id: nextId,
        col,
        gate: activeTool,
        control: pendingControl.qubit,
        target: qubit,
      };
      setNextId((v) => v + 1);
      setGates((prev) => [...prev, newGate]);
      setPendingControl(null);
      setSelectedGateId(null);
      return;
    }

    // Single-qubit gate placement
    setPendingControl(null);
    const newGate: PlacedGate = {
      id: nextId,
      col,
      gate: activeTool,
      target: qubit,
      ...(ROT_GATES.includes(activeTool) ? { angle: defaultAngle } : {}),
    };
    setNextId((v) => v + 1);
    setGates((prev) => [...prev, newGate]);
    if (ROT_GATES.includes(activeTool)) {
      setSelectedGateId(newGate.id);
    } else {
      setSelectedGateId(null);
    }
  };

  const loadBellPreset = () => {
    setNumQubits(2);
    setPendingControl(null);
    setSelectedGateId(null);
    setGates([
      { id: nextId, col: 0, gate: 'H', target: 0 },
      { id: nextId + 1, col: 1, gate: 'CNOT', control: 0, target: 1 },
    ]);
    setNextId((v) => v + 2);
  };

  const loadGhzPreset = () => {
    setNumQubits(3);
    setPendingControl(null);
    setSelectedGateId(null);
    setGates([
      { id: nextId, col: 0, gate: 'H', target: 0 },
      { id: nextId + 1, col: 1, gate: 'CNOT', control: 0, target: 1 },
      { id: nextId + 2, col: 2, gate: 'CNOT', control: 1, target: 2 },
    ]);
    setNextId((v) => v + 3);
  };

  const sortedGates = useMemo(
    () => [...gates].sort((a, b) => a.col - b.col || a.id - b.id),
    [gates]
  );

  const selectedRotGate = useMemo(
    () => gates.find((g) => g.id === selectedGateId && ROT_GATES.includes(g.gate)),
    [gates, selectedGateId]
  );

  const sim = useMemo(() => {
    const sv = createStatevector(numQubits);
    for (const g of sortedGates) {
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

    return { norm: normSquared(sv), rows, zExps };
  }, [numQubits, sortedGates, shots, seed]);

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

  // SVG schematic layout geometry
  const labelW = 62;
  const colW = 68;
  const rowH = 56;
  const padTop = 26;
  const meterW = 48;
  const svgW = labelW + numCols * colW + meterW + 16;
  const svgH = padTop + numQubits * rowH + 10;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Interactive Schematic · Quantum Circuit Explorer
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">
              Click any wire slot to place gates, just like a schematic editor
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadBellPreset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Bell State
            </button>
            <button
              type="button"
              onClick={loadGhzPreset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-800 transition-colors cursor-pointer"
            >
              GHZ (3-Qubit)
            </button>
            <button
              type="button"
              onClick={() => {
                setGates([]);
                setPendingControl(null);
                setSelectedGateId(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Component Toolbar Palette */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1.5">
              Palette:
            </span>
            {PALETTE_GATES.map((g) => {
              const disabled = numQubits < 2 && (g === 'CNOT' || g === 'CZ');
              const isSelected = activeTool === g;
              return (
                <button
                  key={g}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setActiveTool(g);
                    setPendingControl(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all cursor-pointer disabled:opacity-35 ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  {g}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setActiveTool('ERASE');
                setPendingControl(null);
              }}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                activeTool === 'ERASE'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                  : 'bg-slate-50 text-rose-700 border-slate-200 hover:bg-rose-50'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              Erase
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs">
            <span className="text-slate-600 font-medium">Wires:</span>
            <select
              value={numQubits}
              onChange={(e) => handleChangeQubits(Number(e.target.value))}
              className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-900 font-medium"
            >
              <option value={1}>1 Qubit</option>
              <option value={2}>2 Qubits</option>
              <option value={3}>3 Qubits</option>
            </select>
          </label>
        </div>

        {/* Angle Editor Bar (for new rotation gates or selected placed rotation gate) */}
        {(ROT_GATES.includes(activeTool as GateType) || selectedRotGate) && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
            <span className="font-semibold text-blue-900">
              {selectedRotGate
                ? `Editing ${selectedRotGate.gate} on q${selectedRotGate.target} (col ${selectedRotGate.col + 1}):`
                : `Default angle θ for new ${activeTool} gates:`}
            </span>
            <div className="flex items-center gap-3 flex-1 max-w-sm">
              <input
                type="range"
                min={-Math.PI}
                max={Math.PI}
                step={0.05}
                value={
                  selectedRotGate
                    ? (selectedRotGate.angle ?? 0)
                    : defaultAngle
                }
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (selectedRotGate) {
                    setGates((prev) =>
                      prev.map((g) =>
                        g.id === selectedRotGate.id ? { ...g, angle: val } : g
                      )
                    );
                  } else {
                    setDefaultAngle(val);
                  }
                }}
                className="w-full"
              />
              <span className="font-mono font-semibold text-blue-800 w-16 text-right">
                {(selectedRotGate
                  ? (selectedRotGate.angle ?? 0)
                  : defaultAngle
                ).toFixed(2)}{' '}
                rad
              </span>
            </div>
          </div>
        )}

        {pendingControl && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 font-medium">
            Control set on <strong>q{pendingControl.qubit}</strong> (column{' '}
            {pendingControl.col + 1}). Click another qubit wire in the same
            column to place the <strong>{activeTool}</strong> target!
          </div>
        )}

        {/* Interactive Click-to-Place SVG Schematic */}
        <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-3 overflow-x-auto">
          <svg
            width={svgW}
            height={svgH}
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="block select-none"
            role="img"
            aria-label="Interactive quantum circuit schematic"
          >
            {/* Subtle column guides */}
            {Array.from({ length: numCols }, (_, c) => (
              <text
                key={`col-lbl-${c}`}
                x={labelW + c * colW + colW / 2}
                y={14}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize={9}
                fontFamily="monospace"
              >
                t{c + 1}
              </text>
            ))}

            {/* Qubit wires & labels */}
            {Array.from({ length: numQubits }, (_, q) => {
              const y = padTop + q * rowH + rowH / 2;
              return (
                <g key={`wire-${q}`}>
                  <text
                    x={10}
                    y={y + 4}
                    fill="#1e293b"
                    fontSize={12}
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    q{q} |0⟩
                  </text>
                  <line
                    x1={labelW}
                    y1={y}
                    x2={svgW - meterW - 10}
                    y2={y}
                    stroke="#94a3b8"
                    strokeWidth={1.8}
                  />
                  {/* Animated signal pulse */}
                  <circle r="3" fill="#2563eb" opacity={0.75}>
                    <animate
                      attributeName="cx"
                      from={labelW}
                      to={svgW - meterW - 14}
                      dur="3.2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="cy"
                      values={`${y};${y}`}
                      dur="3.2s"
                      repeatCount="indefinite"
                    />
                  </circle>

                  {/* End measurement badge */}
                  <g transform={`translate(${svgW - meterW - 4}, ${y - 13})`}>
                    <rect
                      width={38}
                      height={26}
                      rx={6}
                      fill="#0284c7"
                    />
                    <text
                      x={19}
                      y={17}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={10}
                      fontWeight="600"
                      fontFamily="monospace"
                    >
                      M
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Two-qubit vertical connectors */}
            {sortedGates.map((g) => {
              if (g.control === undefined) return null;
              const cx = labelW + g.col * colW + colW / 2;
              const yCtrl = padTop + g.control * rowH + rowH / 2;
              const yTgt = padTop + g.target * rowH + rowH / 2;
              return (
                <line
                  key={`conn-${g.id}`}
                  x1={cx}
                  y1={yCtrl}
                  x2={cx}
                  y2={yTgt}
                  stroke="#0f172a"
                  strokeWidth={2}
                />
              );
            })}

            {/* Interactive grid cells & placed gates */}
            {Array.from({ length: numCols }, (_, c) =>
              Array.from({ length: numQubits }, (__, q) => {
                const cx = labelW + c * colW + colW / 2;
                const cy = padTop + q * rowH + rowH / 2;
                const gateHere = findGateAt(c, q);
                const isPendingCtrl =
                  pendingControl?.col === c && pendingControl.qubit === q;

                return (
                  <g
                    key={`cell-${c}-${q}`}
                    onClick={() => handleCellClick(c, q)}
                    className="cursor-pointer group"
                  >
                    {/* Invisible generous click target */}
                    <rect
                      x={cx - colW / 2 + 4}
                      y={cy - rowH / 2 + 4}
                      width={colW - 8}
                      height={rowH - 8}
                      rx={8}
                      fill="transparent"
                      className="group-hover:fill-blue-100/50 transition-colors"
                    />

                    {/* Pending control indicator */}
                    {isPendingCtrl && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10}
                        fill="#f59e0b"
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    )}

                    {/* Empty slot subtle node on hover */}
                    {!gateHere && !isPendingCtrl && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={4}
                        fill="#2563eb"
                        opacity={0}
                        className="group-hover:opacity-60 transition-opacity"
                      />
                    )}

                    {/* Render gate if this cell is its control or target */}
                    {gateHere && gateHere.control === q && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={6.5}
                        fill="#0f172a"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    )}

                    {gateHere &&
                      gateHere.target === q &&
                      gateHere.gate === 'CNOT' && (
                        <g>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={12}
                            fill="#ffffff"
                            stroke="#0f172a"
                            strokeWidth={2}
                          />
                          <line
                            x1={cx - 7}
                            y1={cy}
                            x2={cx + 7}
                            y2={cy}
                            stroke="#0f172a"
                            strokeWidth={2}
                          />
                          <line
                            x1={cx}
                            y1={cy - 7}
                            x2={cx}
                            y2={cy + 7}
                            stroke="#0f172a"
                            strokeWidth={2}
                          />
                        </g>
                      )}

                    {gateHere &&
                      gateHere.target === q &&
                      gateHere.gate === 'CZ' && (
                        <g>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={11}
                            fill="#1e40af"
                            stroke="#ffffff"
                            strokeWidth={1.5}
                          />
                          <text
                            x={cx}
                            y={cy + 3.5}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize={10}
                            fontWeight="700"
                            fontFamily="monospace"
                          >
                            Z
                          </text>
                        </g>
                      )}

                    {gateHere &&
                      gateHere.target === q &&
                      gateHere.gate !== 'CNOT' &&
                      gateHere.gate !== 'CZ' && (
                        <g>
                          <rect
                            x={cx - 22}
                            y={cy - 16}
                            width={44}
                            height={32}
                            rx={7}
                            fill={
                              selectedGateId === gateHere.id
                                ? '#1e40af'
                                : ROT_GATES.includes(gateHere.gate)
                                  ? '#0284c7'
                                  : '#2563eb'
                            }
                            stroke={
                              selectedGateId === gateHere.id
                                ? '#f59e0b'
                                : '#ffffff'
                            }
                            strokeWidth={selectedGateId === gateHere.id ? 2 : 1}
                          />
                          <text
                            x={cx}
                            y={
                              ROT_GATES.includes(gateHere.gate)
                                ? cy - 2
                                : cy + 4
                            }
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize={10.5}
                            fontWeight="700"
                            fontFamily="monospace"
                          >
                            {gateHere.gate}
                          </text>
                          {ROT_GATES.includes(gateHere.gate) && (
                            <text
                              x={cx}
                              y={cy + 10}
                              textAnchor="middle"
                              fill="#e0f2fe"
                              fontSize={8.5}
                              fontFamily="monospace"
                            >
                              {(gateHere.angle ?? 0).toFixed(2)}
                            </text>
                          )}
                        </g>
                      )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Tip: Click any empty wire slot to place <strong>{activeTool}</strong>.
            Click a placed rotation gate to edit its angle, or click any gate with{' '}
            <strong>Erase</strong> to remove it.
          </span>
          <span className="font-mono text-slate-700">
            Norm² = <strong className="text-blue-700">{sim.norm.toFixed(6)}</strong>{' '}
            ·{' '}
            {sim.zExps.map((z, q) => (
              <span key={q} className="mr-2">
                ⟨Z{q}⟩={z.toFixed(3)}
              </span>
            ))}
          </span>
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
