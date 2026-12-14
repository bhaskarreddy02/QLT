import { useState } from 'react';
import { Atom } from 'lucide-react';
import { SimulationLimitationsPanel } from './components/SimulationLimitationsPanel';
import { Chapter1Problem } from './pages/Chapter1Problem';
import { Chapter2Kernels } from './pages/Chapter2Kernels';
import { Chapter3VQC } from './pages/Chapter3VQC';

type ChapterId = 1 | 2 | 3 | 4;

const CHAPTERS: readonly { id: ChapterId; label: string; ready: boolean }[] = [
  { id: 1, label: '1. The Problem', ready: true },
  { id: 2, label: '2. Quantum Kernels', ready: true },
  { id: 3, label: '3. Variational Circuits', ready: true },
  { id: 4, label: '4. Barren Plateaus', ready: false },
];

export default function App() {
  const [activeChapter, setActiveChapter] = useState<ChapterId>(1);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
              <Atom className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-100">
                Quantum Playground
              </h1>
              <p className="text-[11px] text-slate-400">
                Interactive Quantum ML Tutorial
              </p>
            </div>
          </div>

          <nav aria-label="Chapters" className="flex flex-wrap gap-1.5">
            {CHAPTERS.map((ch) => {
              const isActive = activeChapter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChapter(ch.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <SimulationLimitationsPanel />

        {activeChapter === 1 && (
          <Chapter1Problem onNext={() => setActiveChapter(2)} />
        )}

        {activeChapter === 2 && (
          <Chapter2Kernels onNext={() => setActiveChapter(3)} />
        )}

        {activeChapter === 3 && (
          <Chapter3VQC onNext={() => setActiveChapter(4)} />
        )}

        {activeChapter > 3 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              Chapter {activeChapter} will be implemented in the next step.
            </p>
            <button
              type="button"
              onClick={() => setActiveChapter(1)}
              className="text-xs text-cyan-400 hover:underline cursor-pointer"
            >
              Return to Chapter 1
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
