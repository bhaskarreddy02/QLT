import { useState } from 'react';
import { Atom } from 'lucide-react';
import { SimulationLimitationsPanel } from './components/SimulationLimitationsPanel';
import { Chapter1Problem } from './pages/Chapter1Problem';
import { Chapter2Kernels } from './pages/Chapter2Kernels';
import { Chapter3VQC } from './pages/Chapter3VQC';
import { Chapter4Plateaus } from './pages/Chapter4Plateaus';
import { CircuitExplorer } from './pages/CircuitExplorer';
import { ModelLeaderboard } from './pages/ModelLeaderboard';

type TabId = 1 | 2 | 3 | 4 | 'explorer' | 'leaderboard';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 1, label: '1. The Problem' },
  { id: 2, label: '2. Quantum Kernels' },
  { id: 3, label: '3. Variational Circuits' },
  { id: 4, label: '4. Barren Plateaus' },
  { id: 'explorer', label: 'Circuit Explorer' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(1);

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

          <nav aria-label="Chapters and tools" className="flex flex-wrap gap-1.5">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={String(tab.id)}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <SimulationLimitationsPanel />

        {activeTab === 1 && (
          <Chapter1Problem onNext={() => setActiveTab(2)} />
        )}
        {activeTab === 2 && (
          <Chapter2Kernels onNext={() => setActiveTab(3)} />
        )}
        {activeTab === 3 && (
          <Chapter3VQC onNext={() => setActiveTab(4)} />
        )}
        {activeTab === 4 && <Chapter4Plateaus />}
        {activeTab === 'explorer' && <CircuitExplorer />}
        {activeTab === 'leaderboard' && <ModelLeaderboard />}
      </main>

      <footer className="border-t border-slate-800/80 mt-10 py-4 px-4 sm:px-6 text-xs text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#fb7185] inline-block" />
              Class −1 (Coral)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2dd4bf] inline-block" />
              Class +1 (Teal)
            </span>
          </div>
          <span>
            100% browser-computed · Seeded PRNG · Zero pre-baked results
          </span>
        </div>
      </footer>
    </div>
  );
}
