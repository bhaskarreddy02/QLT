import { type ReactNode, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface ChapterIntroProps {
  goal: string;
  tryThis: string;
  mathTitle?: string;
  mathContent: ReactNode;
}

export function ChapterTeachingIntro({
  goal,
  tryThis,
  mathTitle = 'Show the maths',
  mathContent,
}: ChapterIntroProps) {
  const [showMath, setShowMath] = useState(false);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex items-start gap-2.5">
          <BookOpen className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-blue-900 uppercase tracking-wider block mb-0.5">
              Learning Objective
            </span>
            <span className="text-slate-700">{goal}</span>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-amber-900 uppercase tracking-wider block mb-0.5">
              Try This
            </span>
            <span className="text-slate-700">{tryThis}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setShowMath((v) => !v)}
          aria-expanded={showMath}
          className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50/50 rounded-xl transition-colors cursor-pointer"
        >
          <span>{mathTitle}</span>
          {showMath ? (
            <ChevronUp className="w-4 h-4 text-blue-600" />
          ) : (
            <ChevronDown className="w-4 h-4 text-blue-600" />
          )}
        </button>
        {showMath && (
          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-700 leading-relaxed space-y-2 bg-slate-50/60 rounded-b-xl">
            {mathContent}
          </div>
        )}
      </div>
    </div>
  );
}

export interface QuizQuestion {
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly explanation: string;
}

interface ChapterOutroProps {
  whatYouSaw: string;
  quiz: QuizQuestion;
}

export function ChapterTeachingOutro({ whatYouSaw, quiz }: ChapterOutroProps) {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs flex items-start gap-3 border-l-4 border-l-blue-600">
        <Lightbulb className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1.5">
          <span className="font-semibold text-blue-900 uppercase tracking-wider block">
            What You Just Saw
          </span>
          <p className="text-slate-700 text-sm leading-relaxed">{whatYouSaw}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 uppercase tracking-wider">
          <HelpCircle className="w-4 h-4 text-blue-600" />
          <span>Knowledge Check</span>
        </div>
        <p className="text-xs text-slate-800 font-medium">{quiz.prompt}</p>
        <div className="space-y-1.5">
          {quiz.options.map((opt, idx) => {
            const isChosen = selected === idx;
            const isCorrect = idx === quiz.correctIndex;
            let cls =
              'border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:border-blue-200';
            if (selected !== null) {
              if (isCorrect) {
                cls = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium';
              } else if (isChosen) {
                cls = 'border-rose-300 bg-rose-50 text-rose-900';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelected(idx)}
                className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${cls}`}
              >
                <span>{opt}</span>
                {selected !== null && isCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                {selected !== null && isChosen && !isCorrect && (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
        {selected !== null && (
          <p className="text-xs text-slate-700 bg-blue-50/60 border border-blue-100 rounded-lg p-3 leading-relaxed">
            {quiz.explanation}
          </p>
        )}
      </div>
    </div>
  );
}
