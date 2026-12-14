import { useState } from 'react';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';

export function SimulationLimitationsPanel() {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      aria-label="Simulation limitations"
      className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-slate-700"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="font-semibold text-amber-900">
            Simulation Limitations
          </span>
          <span className="hidden sm:inline text-slate-600">
            Ideal noiseless statevector math in your browser (1 to 10 qubits); no
            hardware noise or quantum advantage claimed.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-amber-300/80 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100/70 transition-colors cursor-pointer"
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide' : 'Details'}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 grid sm:grid-cols-3 gap-3 border-t border-amber-200/80 pt-3 text-slate-700 leading-relaxed">
          <li className="rounded-lg bg-white/80 p-2.5 border border-amber-100">
            <strong className="text-slate-900 block mb-0.5">
              Ideal Statevector Math
            </strong>
            Amplitudes are computed exactly in{' '}
            <code className="text-blue-700 font-semibold">Float64Array</code>{' '}
            without gate errors, readout noise, or decoherence.
          </li>
          <li className="rounded-lg bg-white/80 p-2.5 border border-amber-100">
            <strong className="text-slate-900 block mb-0.5">
              Classical Cost &amp; Scale
            </strong>
            Simulating <em>n</em> qubits requires storing 2<sup>n</sup> complex
            amplitudes. At 2–10 qubits this runs in your browser and does not
            establish quantum advantage.
          </li>
          <li className="rounded-lg bg-white/80 p-2.5 border border-amber-100">
            <strong className="text-slate-900 block mb-0.5">
              Fair Classical Baselines
            </strong>
            All classical and quantum models share identical seeded train/test
            splits and training-only standardization.
          </li>
        </ul>
      )}
    </aside>
  );
}
