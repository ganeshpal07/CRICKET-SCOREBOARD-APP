import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import {
  History,
  Home,
  Sun,
  Moon,
  FileSpreadsheet,
  Share2,
  User,
  LogOut,
  Settings,
} from 'lucide-react';
import { ShareMatchModal } from './ShareMatchModal';
import { CricketAppLogo } from './CricketLogo';

export const Header: React.FC = () => {
  const {
    currentView,
    setView,
    activeMatch,
    settings,
    updateTheme,
    currentUser,
    logout,
    canManage,
    setSelectedScorecardMatch,
  } = useMatch();

  const [showShareModal, setShowShareModal] = useState(false);

  const isLiveMatch =
    activeMatch &&
    (activeMatch.status === 'INNINGS_1' ||
      activeMatch.status === 'INNINGS_2' ||
      activeMatch.status === 'INNINGS_BREAK' ||
      activeMatch.status === 'INNINGS_1_SETUP' ||
      activeMatch.status === 'INNINGS_2_SETUP' ||
      activeMatch.status === 'TOSS');

  const handleNavigateToLiveMatch = () => {
    if (!activeMatch) return;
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

  return (
    <>
      <header
        id="app-main-header"
        className="sticky top-0 z-40 w-full bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#0F766E] dark:from-[#09181A] dark:via-[#0D2126] dark:to-[#0A1922] text-white border-b border-emerald-700/60 dark:border-emerald-900/70 shadow-md select-none transition-colors duration-150"
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-15 flex items-center justify-between gap-4">
          {/* Left Zone: Cricket Emblem & Brand Lockup */}
          <button
            id="brand-logo-btn"
            type="button"
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0 text-left"
          >
            <CricketAppLogo size="sm" />
            <div className="flex flex-col leading-none">
              <span className="font-scoreboard text-xl font-extrabold tracking-wide uppercase text-white leading-none">
                Cricket Scorer
              </span>
              <span className="text-[10px] font-semibold tracking-widest uppercase text-amber-300 mt-0.5 hidden sm:block">
                Stadium Live Desk
              </span>
            </div>
          </button>

          {/* Center Zone: Colorful Broadcast Navigation */}
          <nav className="hidden md:flex items-center gap-1 h-full">
            <button
              id="nav-tab-home"
              type="button"
              onClick={() => setView('home')}
              className={`h-15 px-3 text-xs font-bold flex items-center gap-1.5 border-b-3 transition-colors cursor-pointer whitespace-nowrap ${
                currentView === 'home'
                  ? 'border-amber-400 text-amber-300 bg-white/10'
                  : 'border-transparent text-emerald-100/90 hover:text-white hover:bg-white/5'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>

            {isLiveMatch && (
              <button
                id="nav-tab-live-match"
                type="button"
                onClick={handleNavigateToLiveMatch}
                className={`h-15 px-3 text-xs font-bold flex items-center gap-1.5 border-b-3 transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'scoring' ||
                  currentView === 'toss' ||
                  currentView === 'innings_setup'
                    ? 'border-rose-400 text-rose-200 bg-rose-500/20'
                    : 'border-transparent text-rose-200 hover:text-white hover:bg-rose-500/15'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                <span>Live Match</span>
              </button>
            )}

            <button
              id="nav-tab-history"
              type="button"
              onClick={() => setView('history')}
              className={`h-15 px-3 text-xs font-bold flex items-center gap-1.5 border-b-3 transition-colors cursor-pointer whitespace-nowrap ${
                currentView === 'history'
                  ? 'border-amber-400 text-amber-300 bg-white/10'
                  : 'border-transparent text-emerald-100/90 hover:text-white hover:bg-white/5'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Matches</span>
            </button>

            <button
              id="nav-tab-profile"
              type="button"
              onClick={() => setView('profile')}
              className={`h-15 px-3 text-xs font-bold flex items-center gap-1.5 border-b-3 transition-colors cursor-pointer whitespace-nowrap ${
                currentView === 'profile'
                  ? 'border-amber-400 text-amber-300 bg-white/10'
                  : 'border-transparent text-emerald-100/90 hover:text-white hover:bg-white/5'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Profile</span>
            </button>

            <button
              id="nav-tab-settings"
              type="button"
              onClick={() => setView('settings')}
              className={`h-15 px-3 text-xs font-bold flex items-center gap-1.5 border-b-3 transition-colors cursor-pointer whitespace-nowrap ${
                currentView === 'settings'
                  ? 'border-amber-400 text-amber-300 bg-white/10'
                  : 'border-transparent text-emerald-100/90 hover:text-white hover:bg-white/5'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          </nav>

          {/* Right Zone: Match Utilities, Theme Toggle, User */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {activeMatch && (
              <button
                id="header-share-match-btn"
                type="button"
                onClick={() => setShowShareModal(true)}
                title="Share live match"
                className="p-2 rounded-lg text-emerald-100 hover:text-amber-300 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}

            {activeMatch && (
              <button
                id="header-scorecard-quick-btn"
                type="button"
                onClick={() => setView('scorecard')}
                title="Full Scorecard"
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentView === 'scorecard'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-emerald-100 hover:text-white hover:bg-white/10'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>
            )}

            <button
              id="theme-toggle-btn"
              type="button"
              onClick={() => updateTheme(settings.theme === 'dark' ? 'light' : 'dark')}
              aria-label={settings.theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              title={settings.theme === 'dark' ? 'Day Mode' : 'Night Mode'}
              className="p-2 rounded-lg text-emerald-100 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-amber-200" />
              )}
            </button>

            {currentUser && (
              <div className="flex items-center gap-1 pl-2 ml-1 border-l border-white/15">
                <button
                  id="header-user-badge-btn"
                  type="button"
                  onClick={() => setView('profile')}
                  className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                  title="Profile"
                >
                  <div className="w-6 h-6 rounded-md bg-amber-400 text-slate-950 flex items-center justify-center text-[11px] font-extrabold shadow-xs">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-bold text-white max-w-[84px] sm:max-w-[120px] truncate">
                    {currentUser.name}
                  </span>
                </button>

                <button
                  id="header-logout-btn"
                  type="button"
                  onClick={logout}
                  title="Switch Account / Sign Out"
                  className="p-1.5 text-emerald-100/80 hover:text-rose-300 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <ShareMatchModal isOpen={showShareModal} onClose={() => setShowShareModal(false)} />
    </>
  );
};
