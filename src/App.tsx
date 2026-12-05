import React, { Suspense, lazy } from 'react';
import { MatchProvider, useMatch } from './context/MatchContext';
import { Header } from './components/common/Header';
import { AuthScreen } from './components/auth/AuthScreen';
import { HomeScreen } from './components/home/HomeScreen';
import { BottomNav } from './components/common/BottomNav';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AlertCircle, X } from 'lucide-react';

const CreateMatchScreen = lazy(() =>
  import('./components/create-match/CreateMatchScreen').then((m) => ({
    default: m.CreateMatchScreen,
  }))
);
const TossScreen = lazy(() =>
  import('./components/toss/TossScreen').then((m) => ({ default: m.TossScreen }))
);
const InningsSetupScreen = lazy(() =>
  import('./components/innings-setup/InningsSetupScreen').then((m) => ({
    default: m.InningsSetupScreen,
  }))
);
const LiveScoringScreen = lazy(() =>
  import('./components/scoring/LiveScoringScreen').then((m) => ({
    default: m.LiveScoringScreen,
  }))
);
const ScorecardScreen = lazy(() =>
  import('./components/scorecard/ScorecardScreen').then((m) => ({
    default: m.ScorecardScreen,
  }))
);
const MatchHistoryScreen = lazy(() =>
  import('./components/history/MatchHistoryScreen').then((m) => ({
    default: m.MatchHistoryScreen,
  }))
);
const UserProfileScreen = lazy(() =>
  import('./components/profile/UserProfileScreen').then((m) => ({
    default: m.UserProfileScreen,
  }))
);
const SettingsScreen = lazy(() =>
  import('./components/settings/SettingsScreen').then((m) => ({
    default: m.SettingsScreen,
  }))
);

const ViewFallback: React.FC = () => (
  <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-4">
    <div className="h-24 rounded-2xl bg-white dark:bg-[#0E1B24] border border-emerald-200/70 dark:border-emerald-950/80 shadow-xs" />
    <div className="h-48 rounded-2xl bg-white dark:bg-[#0E1B24] border border-emerald-200/70 dark:border-emerald-950/80 shadow-xs" />
  </div>
);

const AppContent: React.FC = () => {
  const { currentView, error, clearError, isLoading, currentUser } = useMatch();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#ECFDF5] dark:bg-[#071117] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-9 h-9 border-3 border-emerald-600 dark:border-amber-400 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold tracking-widest uppercase text-emerald-800 dark:text-emerald-300">
          Preparing Match Desk
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-[#EEF7F3] dark:bg-[#071117] text-slate-900 dark:text-slate-100 flex flex-col antialiased">
      <Header />

      {error && (
        <div
          id="global-error-toast"
          className="bg-rose-600 text-white px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm font-medium shadow-sm sticky top-14 z-30"
        >
          <div className="flex items-center gap-2 max-w-6xl mx-auto flex-1">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={clearError}
            aria-label="Dismiss error"
            className="p-1 hover:bg-black/20 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col pb-20 sm:pb-8">
        <Suspense fallback={<ViewFallback />}>
          {currentView === 'home' && <HomeScreen />}
          {currentView === 'create' && <CreateMatchScreen />}
          {currentView === 'toss' && <TossScreen />}
          {currentView === 'innings_setup' && <InningsSetupScreen />}
          {currentView === 'scoring' && <LiveScoringScreen />}
          {currentView === 'scorecard' && <ScorecardScreen />}
          {currentView === 'history' && <MatchHistoryScreen />}
          {currentView === 'profile' && <UserProfileScreen />}
          {currentView === 'settings' && <SettingsScreen />}
        </Suspense>
      </main>

      <BottomNav />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MatchProvider>
        <AppContent />
      </MatchProvider>
    </ErrorBoundary>
  );
}
