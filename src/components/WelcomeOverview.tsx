import { X } from 'lucide-react';

interface WelcomeOverviewProps {
  onDismiss: () => void;
  onNavigate: (tab: 1 | 2 | 3 | 4) => void;
}

export function WelcomeOverview({
  onDismiss,
  onNavigate,
}: WelcomeOverviewProps) {
  return (
    <section
      aria-label="Project overview and quantum ML basics"
      className="rounded-2xl border border-blue-200 bg-white shadow-xs p-6 space-y-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
            Start Here · Quantum ML in Plain English
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            What is Quantum Machine Learning, and what are we going to do?
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            If you know basic machine learning (like fitting a line or training
            weights with gradient descent) and <strong>zero quantum physics</strong>,
            you are in the right place. Every chart and number below is computed
            live in your browser—no fake results, and no hype.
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

      {/* The Basics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
          <div className="font-bold text-blue-800">1. Qubits &amp; States</div>
          <p className="text-slate-600 leading-relaxed">
            A classical bit is 0 or 1. A <strong>qubit</strong> can be in a
            weighted blend of <code>|0⟩</code> and <code>|1⟩</code> called
            superposition, giving <em>n</em> qubits a 2<sup>n</sup>-dimensional
            state space.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
          <div className="font-bold text-blue-800">2. Gates = Rotations</div>
          <p className="text-slate-600 leading-relaxed">
            A <strong>quantum gate</strong> rotates qubit states (like{' '}
            <code>RY(θ)</code>) or entangles two qubits (like{' '}
            <code>CNOT</code>). In QML, we plug either <em>data</em> or{' '}
            <em>trainable weights</em> into those rotation angles.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
          <div className="font-bold text-blue-800">3. Measurement = Output</div>
          <p className="text-slate-600 leading-relaxed">
            At the end of a circuit we measure an average value like{' '}
            <code>⟨Z₀⟩ ∈ [−1, +1]</code>—just like a model’s raw score before
            taking <code>sign()</code> for binary classification.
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
