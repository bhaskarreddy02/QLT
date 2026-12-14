import { type ReactNode, useEffect, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';

export interface WorkflowStep {
  readonly title: string;
  readonly inputTag: string;
  readonly detail: string;
}

interface WorkflowAnimationProps {
  heading: string;
  subtitle: string;
  steps: readonly [WorkflowStep, WorkflowStep, WorkflowStep, WorkflowStep];
  visual?: ReactNode;
}

/**
 * Interactive step-by-step animated pipeline showing how inputs enter,
 * how the model processes them, and what output is produced.
 */
export function WorkflowAnimation({
  heading,
  subtitle,
  steps,
  visual,
}: WorkflowAnimationProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [isPlaying, steps.length]);

  const current = steps[activeStep]!;

  return (
    <section
      aria-label={heading}
      className="rounded-2xl border border-blue-200 bg-white shadow-xs p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            How It Works · Input to Output
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-0.5">{heading}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors cursor-pointer"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              Pause Animation
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              Play Animation
            </>
          )}
        </button>
      </div>

      {/* Animated 4-node pipeline */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
        {steps.map((step, idx) => {
          const isActive = idx === activeStep;
          const isPast = idx < activeStep;
          return (
            <div key={step.title} className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStep(idx);
                }}
                className={`w-full h-full text-left rounded-xl border p-3.5 transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'border-blue-600 bg-blue-600 text-white shadow-md scale-[1.02]'
                    : isPast
                      ? 'border-blue-200 bg-blue-50/70 text-slate-800 hover:border-blue-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {idx + 1}. {step.inputTag}
                  </span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
                  )}
                </div>
                <div
                  className={`text-xs font-bold ${
                    isActive ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {step.title}
                </div>
              </button>

              {idx < steps.length - 1 && (
                <ArrowRight
                  className={`hidden md:block w-4 h-4 shrink-0 transition-transform duration-300 ${
                    idx === activeStep
                      ? 'text-blue-600 translate-x-0.5 scale-110'
                      : 'text-slate-300'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Live step explanation banner + minimalist visual */}
      <div className="flex flex-col md:flex-row items-center gap-4">
        <div className="flex-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-700 leading-relaxed">
            <span className="font-semibold text-blue-800 mr-1.5">
              Step {activeStep + 1} ({current.title}):
            </span>
            {current.detail}
          </div>
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === activeStep ? 'w-6 bg-blue-600' : 'w-2 bg-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        {visual && <div className="shrink-0">{visual}</div>}
      </div>
    </section>
  );
}
