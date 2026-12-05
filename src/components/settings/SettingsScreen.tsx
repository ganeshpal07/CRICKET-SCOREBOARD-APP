import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import {
  Sun,
  Moon,
  Database,
  ShieldCheck,
  ArrowLeft,
  Trash2,
} from 'lucide-react';
import { Modal } from '../common/Modal';

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    updateTheme,
    completedMatches,
    activeMatch,
    eraseAllAppData,
    setView,
  } = useMatch();

  const [showClearDataModal, setShowClearDataModal] = useState(false);

  const handleClearAll = async () => {
    try {
      await eraseAllAppData();
    } catch (_) {}
    window.location.href = '/';
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-emerald-200/80 dark:border-emerald-950/80 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Theme preferences, scoring rules, and local storage controls
          </p>
        </div>

        <button
          onClick={() => setView('home')}
          className="min-h-[40px] flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Appearance + Storage */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Appearance
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                id="theme-light-btn"
                onClick={() => updateTheme('light')}
                className={`min-h-[68px] p-4 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${
                  settings.theme === 'light'
                    ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/25 text-slate-900 dark:text-white'
                    : 'border-emerald-100 dark:border-emerald-950/80 text-slate-600 dark:text-slate-400 hover:bg-emerald-50/40 dark:hover:bg-[#071117]'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
                  <Sun className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Daylight Turf
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Crisp outdoor contrast
                  </div>
                </div>
              </button>

              <button
                id="theme-dark-btn"
                onClick={() => updateTheme('dark')}
                className={`min-h-[68px] p-4 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/25 text-slate-900 dark:text-white'
                    : 'border-emerald-100 dark:border-emerald-950/80 text-slate-600 dark:text-slate-400 hover:bg-emerald-50/40 dark:hover:bg-[#071117]'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#071117] text-emerald-400 border border-emerald-900 flex items-center justify-center shrink-0">
                  <Moon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Floodlight Night
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Stadium broadcast mode
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Storage & Offline Persistence</span>
            </h2>

            <div className="divide-y divide-emerald-100 dark:divide-emerald-950/80 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between items-center py-2.5">
                <span>Active match in progress</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeMatch ? 'Yes (Auto-saved)' : 'None'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span>Completed matches stored</span>
                <span className="font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {completedMatches.length} / 50
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span>Sync engine</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Local-First + Cloud Sync
                </span>
              </div>
            </div>

            <button
              id="clear-all-data-trigger-btn"
              onClick={() => setShowClearDataModal(true)}
              className="w-full min-h-[44px] py-2.5 px-4 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset / Clear All Storage</span>
            </button>
          </div>
        </div>

        {/* Right Column: Scoring Engine Rules */}
        <div className="lg:col-span-6 bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Scoring Engine Rules</span>
          </h2>

          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <div className="p-3.5 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-100 dark:border-emerald-950/80 rounded-xl space-y-1">
              <span className="font-bold text-emerald-700 dark:text-emerald-300 block">
                Strike Rotation
              </span>
              <p>
                Odd runs (1, 3, 5) swap strike between batters; even runs (0, 2, 4, 6) keep the striker on strike. Batters change ends after every 6 legal deliveries.
              </p>
            </div>

            <div className="p-3.5 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-100 dark:border-emerald-950/80 rounded-xl space-y-1">
              <span className="font-bold text-sky-700 dark:text-sky-300 block">
                Extras & Bowler Economy
              </span>
              <p>
                Wides and No Balls do not increment legal ball count. Byes and Leg Byes count as legal deliveries and balls faced, without adding to the bowler's runs conceded.
              </p>
            </div>

            <div className="p-3.5 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-100 dark:border-emerald-950/80 rounded-xl space-y-1">
              <span className="font-bold text-amber-700 dark:text-amber-300 block">
                Maidens & Wickets
              </span>
              <p>
                An over with 0 runs conceded by the bowler earns a Maiden. Run Outs count toward team wickets but are not credited to the bowler's wicket column.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      <Modal
        id="clear-data-modal"
        isOpen={showClearDataModal}
        onClose={() => setShowClearDataModal(false)}
        title="Reset All Application Data?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This will permanently remove all active matches, completed match scorecards, and local settings. Are you sure?
          </p>
          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={() => setShowClearDataModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-clear-all-data-btn"
              onClick={handleClearAll}
              className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
            >
              Yes, Clear Everything
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
