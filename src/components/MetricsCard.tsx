import type { ModelEvaluation } from '../ml/metrics';

interface MetricsCardProps {
  evaluation: ModelEvaluation;
  accent?: 'blue' | 'cyan' | 'violet';
}

export function MetricsCard({ evaluation, accent = 'blue' }: MetricsCardProps) {
  const accentBorder =
    accent === 'violet'
      ? 'border-indigo-200'
      : accent === 'cyan'
        ? 'border-sky-200'
        : 'border-blue-200';

  const accentBadge =
    accent === 'violet'
      ? 'bg-indigo-50 text-indigo-700'
      : accent === 'cyan'
        ? 'bg-sky-50 text-sky-700'
        : 'bg-blue-50 text-blue-700';

  const { testConfusion: cm } = evaluation;

  return (
    <div
      className={`rounded-xl border ${accentBorder} bg-white shadow-xs p-4 space-y-3`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span
            className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${accentBadge}`}
          >
            {evaluation.modelName}
          </span>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            {evaluation.configSummary}
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500">
          {evaluation.trainTimeMs.toFixed(1)} ms
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
          <div className="text-[11px] text-slate-500">Train Accuracy</div>
          <div className="text-base font-mono font-semibold text-slate-900">
            {(evaluation.trainAccuracy * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-lg bg-blue-50/70 border border-blue-200/80 p-2.5">
          <div className="text-[11px] text-blue-700 font-medium">
            Test Accuracy
          </div>
          <div className="text-base font-mono font-semibold text-blue-900">
            {(evaluation.testAccuracy * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
          <span>Test Confusion Matrix</span>
          {evaluation.paramCount !== undefined && (
            <span className="font-mono">Params: {evaluation.paramCount}</span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-xs font-mono text-center">
          <div className="rounded bg-rose-50 border border-rose-200/70 px-2 py-1 text-rose-800">
            TN (-1/-1): {cm.tn}
          </div>
          <div className="rounded bg-amber-50 border border-amber-200/70 px-2 py-1 text-amber-800">
            FP (-1/+1): {cm.fp}
          </div>
          <div className="rounded bg-amber-50 border border-amber-200/70 px-2 py-1 text-amber-800">
            FN (+1/-1): {cm.fn}
          </div>
          <div className="rounded bg-sky-50 border border-sky-200/70 px-2 py-1 text-sky-800">
            TP (+1/+1): {cm.tp}
          </div>
        </div>
      </div>
    </div>
  );
}
