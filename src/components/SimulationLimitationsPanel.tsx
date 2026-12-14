import { useState } from 'react';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';

export function SimulationLimitationsPanel() {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      aria-label="Simulation limitations"
      className="rounded-xl border border-amber-500/25 bg-slate-900/75 px-4 py-3 text-xs text-slate-300"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-semibold text-amber-200">
            Simulation Limitations
          </span>
          <span className="hidden sm:inline text-slate-400">
            — Ideal noiseless statevector simulation in your browser (1–10 qubits);
            no hardware noise or quantum advantage claimed.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide details' : 'Details'}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 grid sm:grid-cols-3 gap-3 border-t border-slate-800 pt-3 text-slate-300 leading-relaxed">
          <li>
            <strong className="text-slate-100 block mb-0.5">
              Ideal Statevector Math
            </strong>
            Amplitudes are computed exactly in{' '}
            <code className="text-cyan-300">Float64Array</code> without gate
            errors, readout noise, or decoherence present on real quantum
            processors.
          </li>
          <li>
            <strong className="text-slate-100 block mb-0.5">
              Classical Cost &amp; Scale
            </strong>
            Simulating <em>n</em> qubits requires storing 2<sup>n</sup> complex
            amplitudes. At 2–10 qubits this runs in your browser, so it does not
            establish classical hardness or quantum advantage.
          </li>
          <li>
            <strong className="text-slate-100 block mb-0.5">
              Fair Classical Baselines
            </strong>
            All classical and quantum models use identical seeded train/test
            splits and training-only feature standardization. Classical models
            can and often do match or beat quantum models here.
          </li>
        </ul>
      )}
    </aside>
  );
}
