import type { ModelEvaluation } from '../ml/metrics';

interface MetricsCardProps {
  evaluation: ModelEvaluation;
  accent?: 'blue' | 'cyan' | 'violet';
}

export function MetricsCard({ evaluation, accent = 'blue' }: MetricsCardProps) {
  const accentBorder =
    accent === 'violet'
      ? 'border-violet-500/30'
      : accent === 'cyan'
        ? 'border-cyan-500/30'
        : 'border-sky-500/30';

  const accentText =
    accent === 'violet'
      ? 'text-violet-300'
      : accent === 'cyan'
        ? 'text-cyan-300'
        : 'text-sky-300';

  const { testConfusion: cm } = evaluation;

  return (
    <div className={`rounded-xl border ${accentBorder} bg-slate-900/70 p-4 space-y-3`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className={`text-sm font-semibold ${accentText}`}>
            {evaluation.modelName}
          </h3>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            {evaluation.configSummary}
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400">
          {evaluation.trainTimeMs.toFixed(1)} ms
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Train Accuracy</div>
          <div className="text-base font-mono font-semibold text-slate-100">
            {(evaluation.trainAccuracy * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
          <div className="text-[11px] text-slate-400">Test Accuracy</div>
          <div className="text-base font-mono font-semibold text-slate-100">
            {(evaluation.testAccuracy * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
          <span>Test Confusion Matrix</span>
          {evaluation.paramCount !== undefined && (
            <span className="font-mono">Params: {evaluation.paramCount}</span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-xs font-mono text-center">
          <div className="rounded bg-slate-900 px-2 py-1 text-rose-300">
            TN (-1/-1): {cm.tn}
          </div>
          <div className="rounded bg-slate-900 px-2 py-1 text-amber-300">
            FP (-1/+1): {cm.fp}
          </div>
          <div className="rounded bg-slate-900 px-2 py-1 text-amber-300">
            FN (+1/-1): {cm.fn}
          </div>
          <div className="rounded bg-slate-900 px-2 py-1 text-teal-300">
            TP (+1/+1): {cm.tp}
          </div>
        </div>
      </div>
    </div>
  );
}
