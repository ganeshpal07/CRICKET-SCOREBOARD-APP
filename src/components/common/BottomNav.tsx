import React from 'react';
import { useMatch } from '../../context/MatchContext';
import { Home, Activity, FileSpreadsheet, History, User } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const {
    currentView,
    setView,
    activeMatch,
    canManage,
    setSelectedScorecardMatch,
  } = useMatch();

  const isLiveMatch =
    activeMatch &&
    (activeMatch.status === 'INNINGS_1' ||
      activeMatch.status === 'INNINGS_2' ||
      activeMatch.status === 'INNINGS_BREAK' ||
      activeMatch.status === 'INNINGS_1_SETUP' ||
      activeMatch.status === 'INNINGS_2_SETUP' ||
      activeMatch.status === 'TOSS');

  const handleLiveNav = () => {
    if (!activeMatch) {
      setView('home');
      return;
    }
    if (canManage) {
      if (activeMatch.status === 'TOSS') setView('toss');
      else if (
        activeMatch.status === 'INNINGS_1_SETUP' ||
        activeMatch.status === 'INNINGS_2_SETUP'
      ) {
        setView('innings_setup');
      } else {
        setView('scoring');
      }
    } else {
      setSelectedScorecardMatch(null);
      setView('scorecard');
    }
  };

  const isScoringView =
    currentView === 'scoring' ||
    currentView === 'toss' ||
    currentView === 'innings_setup';

  return (
    <nav
      id="mobile-bottom-navigation"
      aria-label="Mobile Navigation"
      style={{
        paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom, 0.45rem))',
      }}
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0D1A22]/95 backdrop-blur-md border-t border-emerald-200/80 dark:border-emerald-950/80 px-1 pt-1 transition-colors shadow-[0_-4px_20px_rgba(6,78,59,0.08)]"
    >
      <div className="grid grid-cols-5 items-center max-w-md mx-auto">
        <button
          id="mobile-nav-home"
          type="button"
          onClick={() => setView('home')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors cursor-pointer select-none ${
            currentView === 'home'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] leading-tight mt-0.5">Home</span>
        </button>

        <button
          id="mobile-nav-live"
          type="button"
          onClick={handleLiveNav}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors cursor-pointer select-none relative ${
            isScoringView
              ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 font-bold'
              : isLiveMatch
              ? 'text-rose-600 dark:text-rose-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <Activity className="w-5 h-5" />
            {isLiveMatch && (
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-400" />
            )}
          </div>
          <span className="text-[10px] leading-tight mt-0.5">
            {isLiveMatch ? 'Live' : 'Match'}
          </span>
        </button>

        <button
          id="mobile-nav-scorecard"
          type="button"
          onClick={() => {
            setSelectedScorecardMatch(null);
            setView('scorecard');
          }}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors cursor-pointer select-none ${
            currentView === 'scorecard'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
          }`}
        >
          <FileSpreadsheet className="w-5 h-5" />
          <span className="text-[10px] leading-tight mt-0.5">Scorecard</span>
        </button>

        <button
          id="mobile-nav-history"
          type="button"
          onClick={() => setView('history')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors cursor-pointer select-none ${
            currentView === 'history'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
          }`}
        >
          <History className="w-5 h-5" />
          <span className="text-[10px] leading-tight mt-0.5">Matches</span>
        </button>

        <button
          id="mobile-nav-profile"
          type="button"
          onClick={() => setView('profile')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors cursor-pointer select-none ${
            currentView === 'profile'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] leading-tight mt-0.5">Profile</span>
        </button>
      </div>
    </nav>
  );
};
