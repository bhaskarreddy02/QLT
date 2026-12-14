import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { SimulationLimitationsPanel } from './components/SimulationLimitationsPanel';
import { WelcomeOverview } from './components/WelcomeOverview';
import { Chapter1Problem } from './pages/Chapter1Problem';
import { Chapter2Kernels } from './pages/Chapter2Kernels';
import { Chapter3VQC } from './pages/Chapter3VQC';
import { Chapter4Plateaus } from './pages/Chapter4Plateaus';
import { CircuitExplorer } from './pages/CircuitExplorer';
import { ModelLeaderboard } from './pages/ModelLeaderboard';

type TabId = 1 | 2 | 3 | 4 | 'explorer' | 'leaderboard';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 1, label: 'The Problem' },
  { id: 2, label: 'Quantum Kernels' },
  { id: 3, label: 'Variational Circuits' },
  { id: 4, label: 'Barren Plateaus' },
  { id: 'explorer', label: 'Circuit Explorer' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(1);
  const [showWelcome, setShowWelcome] = useState(true);

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    setShowWelcome(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Quantum Playground photon logo"
              className="w-9 h-9 rounded-full object-cover border border-blue-200 shadow-xs"
            />
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                Quantum Playground
              </h1>
              <p className="text-[11px] text-slate-500">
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
                  onClick={() => selectTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-blue-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            {!showWelcome && (
              <button
                type="button"
                onClick={() => setShowWelcome(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Basics
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {showWelcome && (
          <WelcomeOverview
            onDismiss={() => setShowWelcome(false)}
            onNavigate={(tab) => selectTab(tab)}
          />
        )}
        <SimulationLimitationsPanel />

        {activeTab === 1 && (
          <Chapter1Problem onNext={() => selectTab(2)} />
        )}
        {activeTab === 2 && (
          <Chapter2Kernels onNext={() => selectTab(3)} />
        )}
        {activeTab === 3 && (
          <Chapter3VQC onNext={() => selectTab(4)} />
        )}
        {activeTab === 4 && <Chapter4Plateaus />}
        {activeTab === 'explorer' && <CircuitExplorer />}
        {activeTab === 'leaderboard' && <ModelLeaderboard />}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10 py-6 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Team FernandoIsFasterThanYou logo"
              className="w-10 h-10 rounded-full object-cover border border-blue-200 shadow-xs shrink-0"
            />
            <div>
              <div className="font-bold text-slate-900">
                Team: FernandoIsFasterThanYou
              </div>
              <div className="text-slate-600">
                24BPS1094 · Bhaskar Reddy &nbsp;|&nbsp; 24BAI1644 · Prabodh Chandra
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#e11d48] inline-block" />
              Class −1 (Coral)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0284c7] inline-block" />
              Class +1 (Ocean Blue)
            </span>
            <span className="text-slate-400">
              100% browser-computed · Seeded PRNG
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
