import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { Match } from '../../types/cricket';
import { formatOvers } from '../../engine/scoringEngine';
import {
  Play,
  PlusCircle,
  History,
  Trash2,
  Radio,
  ArrowRight,
  Search,
  ChevronRight,
  KeyRound,
  Trophy,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { PWAInstallButton } from '../common/PWAInstallButton';
import {
  CricketAppLogo,
  TeamCrest,
  CricketTrophyGraphic,
  stadiumHeroImg,
} from '../common/CricketLogo';

export const HomeScreen: React.FC = () => {
  const {
    activeMatch,
    activeMatches,
    joinMatchByCode,
    openLiveMatch,
    completedMatches,
    currentUser,
    currentUserStats,
    canManage,
    setView,
    resumeCurrentMatch,
    deleteMatch,
    setSelectedScorecardMatch,
  } = useMatch();

  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [matchToDiscard, setMatchToDiscard] = useState<Match | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inputMatchCode, setInputMatchCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const hasUnfinishedMatch =
    activeMatch &&
    (activeMatch.status === 'INNINGS_1' ||
      activeMatch.status === 'INNINGS_2' ||
      activeMatch.status === 'INNINGS_BREAK' ||
      activeMatch.status === 'INNINGS_1_SETUP' ||
      activeMatch.status === 'INNINGS_2_SETUP' ||
      activeMatch.status === 'TOSS' ||
      activeMatch.status === 'PAUSED');

  const currentInnings = activeMatch
    ? activeMatch.innings[activeMatch.currentInningsIndex]
    : null;

  const handleOpenLiveScoreboard = () => {
    if (!currentUser || !currentUser.isVerified) {
      return;
    }
    if (activeMatch) {
      setSelectedScorecardMatch(null);
      setView('scorecard');
    } else if (activeMatches && activeMatches.length > 0) {
      openLiveMatch(activeMatches[0]);
      setSelectedScorecardMatch(null);
      setView('scorecard');
    } else if (completedMatches.length > 0) {
      setSelectedScorecardMatch(completedMatches[0]);
      setView('scorecard');
    } else {
      setShowJoinModal(true);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputMatchCode.trim();
    if (!clean) return;
    setIsJoining(true);
    setJoinError(null);
    const result = await joinMatchByCode(clean);
    setIsJoining(false);
    if (result.success) {
      setShowJoinModal(false);
      setInputMatchCode('');
      setSelectedScorecardMatch(null);
      setView('scorecard');
    } else {
      setJoinError(result.message || 'Match not found. Please verify the code.');
    }
  };

  const handleCreateMatch = () => {
    if (!currentUser || !currentUser.isVerified) {
      return;
    }
    setView('create');
  };

  const stageLabel = activeMatch
    ? activeMatch.status === 'TOSS'
      ? 'Toss'
      : activeMatch.status.includes('SETUP')
      ? 'Opening Players'
      : activeMatch.status === 'INNINGS_BREAK'
      ? 'Innings Break'
      : activeMatch.status === 'PAUSED'
      ? 'Paused'
      : `Innings ${activeMatch.currentInningsIndex + 1}`
    : '';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7/12): Stadium Hero Banner + Active Match Ledger */}
        <div className="lg:col-span-7 space-y-6">
          {/* Dominant Stadium Hero Command Card */}
          <section className="relative overflow-hidden rounded-2xl p-6 sm:p-7 bg-gradient-to-br from-[#054031] via-[#065F46] to-[#0F766E] text-white border border-emerald-500/30 shadow-lg space-y-6">
            {!heroImgFailed && (
              <img
                src={stadiumHeroImg}
                alt="Evening floodlit cricket stadium pitch"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-45"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-br from-[#03251E]/95 via-[#064E3B]/85 to-[#0D3B3E]/78" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <CricketAppLogo size="lg" className="hidden sm:flex" />
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Match Center · {currentUser?.name || 'Scorer'}
                  </div>
                  <h1 className="font-scoreboard text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-white leading-tight [text-wrap:balance]">
                    Cricket Scoring Pavilion
                  </h1>
                  <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl">
                    Start a fixture, record ball-by-ball play, or follow a live stadium scoreboard.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setView('profile')}
                className="flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white/10 backdrop-blur-xs border border-white/20 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
                title="Open Scorer Profile"
              >
                <div className="w-9 h-9 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-extrabold text-sm shadow-xs">
                  {(currentUser?.name || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-white whitespace-nowrap">
                    {currentUser?.name || 'Verified User'}
                  </div>
                  <div className="text-[11px] text-emerald-100 tabular-nums whitespace-nowrap">
                    {currentUserStats?.matchesPlayed || 0} matches · {currentUserStats?.totalRuns || 0} runs
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-300" />
              </button>
            </div>

            {/* Primary Gold CTA + Broadcast Glass Secondary Action */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                id="home-create-match-btn"
                onClick={handleCreateMatch}
                className="min-h-[58px] px-5 py-4 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl font-bold text-sm flex items-center justify-between transition-colors cursor-pointer group shadow-md"
              >
                <div className="flex items-center gap-3">
                  <PlusCircle className="w-5 h-5 shrink-0 text-slate-950" />
                  <div className="text-left">
                    <div className="font-extrabold">New Match</div>
                    <div className="text-xs font-semibold text-slate-800">
                      Configure teams & start
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              <button
                id="home-view-live-scoreboard-btn"
                onClick={handleOpenLiveScoreboard}
                className="min-h-[58px] px-5 py-4 rounded-xl font-semibold text-sm flex items-center justify-between bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/25 text-white transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Radio
                    className={`w-5 h-5 shrink-0 ${
                      hasUnfinishedMatch ? 'text-rose-300' : 'text-amber-300'
                    }`}
                  />
                  <div className="text-left min-w-0">
                    <div className="font-bold truncate">Live Scoreboard</div>
                    <div className="text-xs font-normal text-emerald-100 truncate">
                      {hasUnfinishedMatch
                        ? `${activeMatch?.teams?.teamA?.name || 'Team A'} vs ${activeMatch?.teams?.teamB?.name || 'Team B'}`
                        : 'Open latest broadcast view'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-100 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </div>

            {/* Spectator Match Code Action */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/15 text-xs">
              <span className="text-emerald-100/90 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                <span>Joining an ongoing fixture from another scorer?</span>
              </span>
              <button
                id="join-match-by-code-trigger"
                type="button"
                onClick={() => {
                  setJoinError(null);
                  setShowJoinModal(true);
                }}
                className="font-bold text-amber-300 hover:text-amber-200 hover:underline flex items-center gap-1.5 min-h-[36px] cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Join by Match Code</span>
              </button>
            </div>
          </section>

          {/* Active Match Ledger Card */}
          {hasUnfinishedMatch && (
            <section
              id="continue-match-banner"
              className="bg-gradient-to-br from-[#062C24] via-[#091F28] to-[#0D1623] text-white rounded-2xl p-6 border border-emerald-600/40 shadow-lg space-y-5"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-400">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Active Match · {stageLabel}</span>
                </div>
                <div className="text-xs text-emerald-200/80 tabular-nums">
                  {activeMatch.config?.overs || 20} overs · {activeMatch.config?.playersPerTeam || 11} per side
                  {activeMatch.shareCode ? ` · Code ${activeMatch.shareCode}` : ''}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center -space-x-2 shrink-0">
                    <TeamCrest
                      name={activeMatch?.teams?.teamA?.name || 'Team A'}
                      side="teamA"
                      size="sm"
                    />
                    <TeamCrest
                      name={activeMatch?.teams?.teamB?.name || 'Team B'}
                      side="teamB"
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-lg font-bold text-white truncate">
                      {activeMatch?.teams?.teamA?.name || 'Team A'}{' '}
                      <span className="text-amber-400 font-semibold text-sm">vs</span>{' '}
                      {activeMatch?.teams?.teamB?.name || 'Team B'}
                    </div>
                    <div className="text-xs text-emerald-100/75 truncate">
                      Scorer: {activeMatch.activeScorerUserName || activeMatch.hostUserName || 'Host'}
                    </div>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  {currentInnings &&
                  (activeMatch.status === 'INNINGS_1' || activeMatch.status === 'INNINGS_2') ? (
                    <div>
                      <div className="font-scoreboard text-4xl font-extrabold tracking-tight text-white">
                        {currentInnings.battingTeamName}: {currentInnings.totalRuns}/{currentInnings.wickets}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-sky-300 mt-0.5">
                        {formatOvers(currentInnings.legalBalls)} / {activeMatch.config?.overs || 20} ov
                        {currentInnings.target !== undefined && (
                          <span className="text-amber-300 font-bold">
                            {' '}· Target {currentInnings.target}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm font-semibold text-amber-200">
                      {activeMatch.status === 'INNINGS_BREAK' && activeMatch.innings?.[0]
                        ? `1st Innings: ${activeMatch.innings[0].totalRuns}/${activeMatch.innings[0].wickets}`
                        : 'Awaiting toss & opening lineup'}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {canManage ? (
                  <button
                    id="resume-match-btn"
                    onClick={resumeCurrentMatch}
                    className="flex-1 min-h-[44px] px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer text-sm whitespace-nowrap shadow-sm"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume Scoring</span>
                  </button>
                ) : (
                  <button
                    id="view-live-scorecard-guest-btn"
                    onClick={handleOpenLiveScoreboard}
                    className="flex-1 min-h-[44px] px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer text-sm whitespace-nowrap shadow-sm"
                  >
                    <Radio className="w-4 h-4" />
                    <span>Open Live Scoreboard</span>
                  </button>
                )}

                <button
                  id={canManage ? 'view-active-scorecard-btn' : undefined}
                  onClick={handleOpenLiveScoreboard}
                  className="min-h-[44px] px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold rounded-xl transition-colors cursor-pointer text-sm whitespace-nowrap"
                >
                  Scorecard
                </button>

                <button
                  id={canManage ? 'abandon-match-modal-trigger' : 'abandon-match-guest-trigger'}
                  onClick={() => {
                    setMatchToDiscard(activeMatch);
                    setShowAbandonModal(true);
                  }}
                  className="min-h-[44px] min-w-[44px] px-3 py-2.5 bg-white/10 hover:bg-rose-600/30 text-slate-200 hover:text-rose-200 border border-white/15 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                  title="Discard / Delete Match"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          <PWAInstallButton variant="banner" />
        </div>

        {/* Right Column (5/12): Live Matches Broadcast Feed + Recent Fixtures */}
        <div className="lg:col-span-5 space-y-6">
          {/* Ongoing Live Matches Feed */}
          {activeMatches && activeMatches.length > 0 && (
            <section
              id="active-matches-central-list"
              className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-950/80 pb-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Live Fixtures ({activeMatches.length})
                  </h2>
                </div>
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Shared sync
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeMatches.map((m) => {
                  const inn = m.innings[m.currentInningsIndex] || m.innings[0];
                  const isCurrent = activeMatch && activeMatch.id === m.id;
                  return (
                    <div
                      key={m.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center -space-x-2 shrink-0">
                          <TeamCrest name={m.teams.teamA.name} side="teamA" size="xs" />
                          <TeamCrest name={m.teams.teamB.name} side="teamB" size="xs" />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {m.teams.teamA.name} vs {m.teams.teamB.name}
                          </div>
                          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-mono font-semibold tabular-nums truncate">
                            {inn
                              ? `${inn.battingTeamName} ${inn.totalRuns}/${inn.wickets} (${formatOvers(inn.legalBalls)} ov)`
                              : 'Setup stage'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Host: {m.hostUserName || 'Host'}
                            {m.shareCode ? ` · Code ${m.shareCode}` : ''}
                            {isCurrent ? ' · On this device' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            openLiveMatch(m);
                            setSelectedScorecardMatch(null);
                            setView('scorecard');
                          }}
                          className="min-h-[40px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          Watch
                        </button>
                        <button
                          type="button"
                          id={`discard-match-list-btn-${m.id}`}
                          onClick={() => {
                            setMatchToDiscard(m);
                            setShowAbandonModal(true);
                          }}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer"
                          title="Discard / Delete Match"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recent Completed Match History */}
          <section className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-950/80 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Recent Results
                </h2>
              </div>
              <button
                onClick={() => setView('history')}
                className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                All Results ({completedMatches.length})
              </button>
            </div>

            {completedMatches.length === 0 ? (
              <div className="py-7 flex flex-col items-center text-center gap-3">
                <CricketTrophyGraphic size="md" />
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Championship Ledger Ready
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                    Completed matches and trophy winners will appear here with full scorecards.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {completedMatches.slice(0, 4).map((match) => (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => {
                      setSelectedScorecardMatch(match);
                      setView('scorecard');
                    }}
                    className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex items-center -space-x-2 shrink-0">
                        <TeamCrest name={match?.teams?.teamA?.name || 'Team A'} side="teamA" size="xs" />
                        <TeamCrest name={match?.teams?.teamB?.name || 'Team B'} side="teamB" size="xs" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {match?.teams?.teamA?.name || 'Team A'} vs {match?.teams?.teamB?.name || 'Team B'}
                        </div>
                        <div className="text-xs text-emerald-700 dark:text-amber-300 font-medium truncate mt-0.5 flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-amber-500 shrink-0" />
                          <span className="truncate">
                            {match.result?.summary || 'Completed'} · {match.config?.overs || 20} ov
                          </span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Abandon Confirmation Modal */}
      <Modal
        id="abandon-match-confirmation-modal"
        isOpen={showAbandonModal}
        onClose={() => {
          setShowAbandonModal(false);
          setMatchToDiscard(null);
        }}
        title="Discard / Delete Live Match?"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently discard and delete{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {matchToDiscard?.teams?.teamA?.name || activeMatch?.teams?.teamA?.name || 'Team A'} vs{' '}
              {matchToDiscard?.teams?.teamB?.name || activeMatch?.teams?.teamB?.name || 'Team B'}
            </strong>
            ? All recorded deliveries and innings data will be permanently deleted.
          </p>

          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={() => {
                setShowAbandonModal(false);
                setMatchToDiscard(null);
              }}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-abandon-btn"
              onClick={async () => {
                const targetId = matchToDiscard?.id || activeMatch?.id;
                setShowAbandonModal(false);
                setMatchToDiscard(null);
                if (targetId) {
                  await deleteMatch(targetId);
                }
              }}
              className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Yes, Discard Match
            </button>
          </div>
        </div>
      </Modal>

      {/* Spectator Live Match Code Entry Modal */}
      <Modal
        id="spectator-join-modal"
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        title="Watch Live Scoreboard by Code"
        maxWidth="sm"
      >
        <form onSubmit={handleJoinByCode} className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Enter the 6-character Match Code (e.g.,{' '}
            <code className="font-mono bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded text-emerald-700 dark:text-emerald-300 font-bold">
              CRK-7A4
            </code>
            ) or Match ID to view live updates from another device.
          </p>

          {joinError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300">
              {joinError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Match Code or Match ID
            </label>
            <input
              id="spectator-code-input"
              type="text"
              placeholder="e.g. CRK-7A4"
              value={inputMatchCode}
              onChange={(e) => setInputMatchCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#071117] text-slate-900 dark:text-slate-100 font-mono text-center font-bold tracking-widest text-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              autoFocus
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={() => setShowJoinModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="submit-join-match-btn"
              type="submit"
              disabled={isJoining || !inputMatchCode.trim()}
              className="min-h-[40px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{isJoining ? 'Finding Match...' : 'Watch Live Scoreboard'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
