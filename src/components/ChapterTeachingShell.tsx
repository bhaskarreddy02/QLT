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
        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3.5 flex items-start gap-2.5">
          <BookOpen className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-cyan-200 uppercase tracking-wider block mb-0.5">
              Learning Objective
            </span>
            <span className="text-slate-300">{goal}</span>
          </div>
        </div>

        <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3.5 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-violet-200 uppercase tracking-wider block mb-0.5">
              Try This
            </span>
            <span className="text-slate-300">{tryThis}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50">
        <button
          type="button"
          onClick={() => setShowMath((v) => !v)}
          aria-expanded={showMath}
          className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-slate-100 cursor-pointer"
        >
          <span>{mathTitle}</span>
          {showMath ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>
        {showMath && (
          <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-300 leading-relaxed space-y-2">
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
      <div className="rounded-xl border border-teal-500/25 bg-teal-500/5 p-4 flex items-start gap-3">
        <Lightbulb className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <span className="font-semibold text-teal-200 uppercase tracking-wider block">
            What You Just Saw
          </span>
          <p className="text-slate-300">{whatYouSaw}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 uppercase tracking-wider">
          <HelpCircle className="w-4 h-4 text-cyan-400" />
          <span>Knowledge Check</span>
        </div>
        <p className="text-xs text-slate-200 font-medium">{quiz.prompt}</p>
        <div className="space-y-1.5">
          {quiz.options.map((opt, idx) => {
            const isChosen = selected === idx;
            const isCorrect = idx === quiz.correctIndex;
            let cls =
              'border-slate-700 bg-slate-950/70 text-slate-300 hover:bg-slate-800';
            if (selected !== null) {
              if (isCorrect) {
                cls = 'border-teal-500/50 bg-teal-500/15 text-teal-200';
              } else if (isChosen) {
                cls = 'border-rose-500/50 bg-rose-500/15 text-rose-200';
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
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                )}
                {selected !== null && isChosen && !isCorrect && (
                  <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
        {selected !== null && (
          <p className="text-xs text-slate-300 bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 leading-relaxed">
            {quiz.explanation}
          </p>
        )}
      </div>
    </div>
  );
}
