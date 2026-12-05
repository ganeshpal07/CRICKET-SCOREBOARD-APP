import React, { useState } from 'react';
import { useMatch, isUserAuthorizedToManageMatch } from '../../context/MatchContext';
import {
  calculateCurrentRunRate,
  calculateRequiredRunRate,
  formatOvers,
} from '../../engine/scoringEngine';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Copy,
  Check,
  Radio,
  Clock,
  Trash2,
  Play,
} from 'lucide-react';
import { Innings } from '../../types/cricket';
import { Modal } from '../common/Modal';
import { TeamCrest, CricketTrophyGraphic } from '../common/CricketLogo';

export const ScorecardScreen: React.FC = () => {
  const {
    activeMatch,
    selectedScorecardMatch,
    setSelectedScorecardMatch,
    setView,
    canManage,
    resumeCurrentMatch,
    deleteMatch,
    currentUser,
  } = useMatch();

  const match = selectedScorecardMatch || activeMatch;

  const availableInnings = ((match?.innings || []) as (Innings | null)[]).filter(
    (inn): inn is Innings => Boolean(inn && typeof inn === 'object' && typeof inn.totalRuns === 'number')
  );

  const activeInningsIdx =
    match?.currentInningsIndex !== undefined && availableInnings[match.currentInningsIndex]
      ? match.currentInningsIndex
      : 0;

  const [selectedInningsIndex, setSelectedInningsIndex] = useState<number>(activeInningsIdx);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  if (!match) {
    return (
      <div className="w-full max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <Radio className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          No Scoreboard Selected
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Start a match or enter a spectator match code to view the live broadcast scorecard.
        </p>
        <button
          onClick={() => setView('home')}
          className="min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const isLiveMatch = match.status !== 'COMPLETED';

  const safeIndex =
    selectedInningsIndex >= 0 && selectedInningsIndex < availableInnings.length
      ? selectedInningsIndex
      : 0;

  const innings: Innings | null = availableInnings[safeIndex] || null;

  const teamA = match.teams?.teamA || { id: 'teamA', name: 'Team A', players: [] };
  const teamB = match.teams?.teamB || { id: 'teamB', name: 'Team B', players: [] };

  const battingTeam = innings
    ? teamA.id === innings.battingTeamId
      ? teamA
      : teamB
    : match.toss?.battingFirstTeamId === teamA.id
    ? teamA
    : teamB;

  const bowlingTeam = innings
    ? teamA.id === innings.bowlingTeamId
      ? teamA
      : teamB
    : match.toss?.bowlingFirstTeamId === teamB.id
    ? teamB
    : teamA;

  const isTeamABatting = battingTeam.id === teamA.id;
  const motm = match.manOfTheMatch || match.manOfMatch;

  const currentStriker = innings?.currentStrikerId
    ? innings.batsmenStats?.[innings.currentStrikerId]
    : null;
  const currentNonStriker = innings?.currentNonStrikerId
    ? innings.batsmenStats?.[innings.currentNonStrikerId]
    : null;
  const currentBowler = innings?.currentBowlerId
    ? innings.bowlerStats?.[innings.currentBowlerId]
    : null;

  const targetRuns = innings?.target;
  const runsNeeded = targetRuns ? Math.max(0, targetRuns - (innings?.totalRuns || 0)) : null;
  const totalMatchBalls = (match.config?.overs || 20) * 6;
  const ballsRemaining = innings ? Math.max(0, totalMatchBalls - innings.legalBalls) : 0;
  const requiredRunRate =
    targetRuns && runsNeeded !== null
      ? calculateRequiredRunRate(runsNeeded, ballsRemaining)
      : null;

  const recentDeliveries = (innings?.recentDeliveries || []).slice(-12);

  const didNotBatPlayers =
    battingTeam?.players?.filter((p) => {
      if (!innings || !innings.batsmenStats) return true;
      const stats = innings.batsmenStats[p.id];
      if (!stats) return true;
      return (
        !stats.isOut &&
        stats.balls === 0 &&
        p.id !== innings.currentStrikerId &&
        p.id !== innings.currentNonStrikerId
      );
    }) || [];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          id="scorecard-back-btn"
          onClick={() => {
            if (selectedScorecardMatch) {
              setSelectedScorecardMatch(null);
              setView('history');
            } else {
              setView('home');
            }
          }}
          className="min-h-[40px] flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-3 text-xs">
          <span className={isLiveMatch ? 'font-bold text-rose-600 dark:text-rose-400' : 'font-bold text-emerald-700 dark:text-emerald-400'}>
            {isLiveMatch ? 'Live Match' : 'Completed'}
          </span>
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="text-slate-600 dark:text-slate-400 tabular-nums font-medium">
            {match.config?.overs || 20} Overs
          </span>

          {(isUserAuthorizedToManageMatch(match, currentUser) || isLiveMatch) && (
            <button
              id="scorecard-delete-match-btn"
              onClick={() => setShowDeleteModal(true)}
              className="min-h-[36px] px-2.5 py-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Delete Match"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Host Action Strip */}
      {isLiveMatch && (
        <div className="bg-white dark:bg-[#0E1B24] border border-emerald-200/80 dark:border-emerald-950/80 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Radio className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              Live Scoreboard · Scorer: <strong className="text-slate-900 dark:text-slate-100">{match.hostUserName || 'Host'}</strong>
            </span>
          </div>

          {canManage && (
            <button
              onClick={resumeCurrentMatch}
              className="min-h-[40px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume Scoring</span>
            </button>
          )}
        </div>
      )}

      {/* Match Fixture & Innings Selector Card */}
      <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 sm:p-6 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex items-center -space-x-2 shrink-0 pt-0.5">
              <TeamCrest name={teamA.name} side="teamA" size="md" />
              <TeamCrest name={teamB.name} side="teamB" size="md" />
            </div>
            <div className="space-y-1">
              {(match.config?.matchDate || match.config?.tournamentName) && (
                <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                  {[match.config?.matchDate, match.config?.tournamentName].filter(Boolean).join(' · ')}
                </div>
              )}
              <h1 className="font-scoreboard text-2xl sm:text-3xl font-extrabold uppercase text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                {teamA.name} <span className="text-amber-500 font-bold text-xl">vs</span> {teamB.name}
              </h1>
              {match.toss && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Toss: {match.toss.wonByTeamName} elected to {match.toss.decision?.toLowerCase()} first
                </p>
              )}
            </div>
          </div>

          {match.shareCode && (
            <div className="flex items-center gap-2 bg-emerald-50/80 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 px-3 py-2 rounded-xl text-xs w-fit shrink-0">
              <span className="text-slate-500 dark:text-slate-400">Code</span>
              <span className="font-mono font-extrabold text-emerald-700 dark:text-amber-300">
                {match.shareCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(match.shareCode || '');
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="p-1 text-slate-500 hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-300 rounded cursor-pointer transition-colors"
                title="Copy Match Code"
              >
                {copiedCode ? (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5" /> Copied
                  </span>
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        {match.result && (
          <div className="pt-3 border-t border-emerald-100 dark:border-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2.5 font-bold text-emerald-700 dark:text-emerald-300">
              <CricketTrophyGraphic size="sm" />
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{match.result.summary}</span>
              </div>
            </div>
            {motm && (
              <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 font-bold">
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  MoTM: {motm.playerName} ({motm.teamName})
                  {motm.reason ? ` · ${motm.reason}` : ''}
                </span>
              </div>
            )}
          </div>
        )}

        {availableInnings.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-emerald-100 dark:border-emerald-950">
            {availableInnings.map((inn, idx) => {
              const isTabActive = safeIndex === idx;
              return (
                <button
                  key={idx}
                  id={`scorecard-tab-innings-${idx}`}
                  onClick={() => setSelectedInningsIndex(idx)}
                  className={`flex-1 min-w-[160px] min-h-[44px] py-2.5 px-3.5 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    isTabActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-emerald-50/70 dark:bg-[#071117] text-slate-700 dark:text-slate-300 border border-emerald-200/70 dark:border-emerald-950 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50'
                  }`}
                >
                  <span>
                    {inn.isSuperOver ? 'Super Over: ' : `Innings ${idx + 1}: `}
                    {inn.battingTeamName || (idx === 0 ? teamA.name : teamB.name)}
                  </span>{' '}
                  <span className="font-mono tabular-nums">
                    ({inn.totalRuns}/{inn.wickets})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Case 1: Pre-innings setup */}
      {availableInnings.length === 0 ? (
        <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-8 border border-emerald-200/80 dark:border-emerald-950/80 text-center space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Match Setup In Progress
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Teams are confirmed. Toss and opening players will appear here as soon as play begins.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto text-left pt-2">
            {[teamA, teamB].map((t, idx) => (
              <div key={t.id} className="p-4 bg-emerald-50/50 dark:bg-[#071117] rounded-xl border border-emerald-200/70 dark:border-emerald-950">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TeamCrest name={t.name} side={idx === 0 ? 'teamA' : 'teamB'} size="xs" />
                    <span>{t.name}</span>
                  </div>
                  <span className="text-slate-500 font-normal tabular-nums">
                    {t.players?.length || 0} players
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {(t.players || []).map((p) => p.name).join(', ')}
                </div>
              </div>
            ))}
          </div>

          {canManage && (
            <div className="pt-2">
              <button
                onClick={resumeCurrentMatch}
                className="min-h-[44px] px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Proceed to Match Toss & Scoring
              </button>
            </div>
          )}
        </div>
      ) : !innings ? (
        <div className="p-8 text-center text-slate-500 bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80">
          Innings details currently unavailable.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Broadcast Scoreboard Header Card */}
          <div className="bg-gradient-to-br from-[#052E26] via-[#09202B] to-[#0B1726] text-white rounded-2xl p-5 sm:p-6 border border-emerald-600/40 shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <TeamCrest
                    name={innings.battingTeamName || battingTeam.name}
                    side={isTeamABatting ? 'teamA' : 'teamB'}
                    size="xs"
                  />
                  <span className="text-xs font-bold text-amber-300">
                    {innings.battingTeamName || battingTeam.name} Batting
                    {innings.isSuperOver ? ' · Super Over' : ''}
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-scoreboard text-5xl font-extrabold tracking-tight text-white">
                    {innings.totalRuns}/{innings.wickets}
                  </span>
                  <span className="text-sm sm:text-base font-mono tabular-nums text-sky-300">
                    {formatOvers(innings.legalBalls)} / {match.config?.overs || 20} ov
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-col sm:items-end gap-1.5 text-xs font-mono tabular-nums">
                <div className="text-emerald-200">
                  CRR <strong className="text-white">{calculateCurrentRunRate(innings.totalRuns, innings.legalBalls)}</strong>
                </div>
                {targetRuns && runsNeeded !== null && (
                  <div className="text-amber-300 font-bold">
                    Need {runsNeeded} off {ballsRemaining}b
                    {requiredRunRate !== null ? ` · RRR ${requiredRunRate}` : ''}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Crease Batters */}
              <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-2">
                <div className="text-xs font-bold text-emerald-300">
                  Batters at Crease
                </div>
                <div className="space-y-1.5 text-xs font-mono tabular-nums">
                  {currentStriker ? (
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-semibold text-white">
                        {currentStriker.name} <span className="text-amber-400">*</span>
                      </span>
                      <span className="text-emerald-100">
                        <strong className="text-white text-sm">{currentStriker.runs}</strong> ({currentStriker.balls}b) · {currentStriker.fours}x4 {currentStriker.sixes}x6
                      </span>
                    </div>
                  ) : (
                    <div className="text-slate-400 font-sans">No active striker</div>
                  )}

                  {currentNonStriker && (
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="font-sans text-slate-200">{currentNonStriker.name}</span>
                      <span>
                        <strong className="text-white">{currentNonStriker.runs}</strong> ({currentNonStriker.balls}b)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Bowler + Recent Balls */}
              <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-2.5">
                <div className="text-xs font-bold text-sky-300">
                  Active Bowler
                </div>
                {currentBowler ? (
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="font-sans font-semibold text-white">{currentBowler.name}</span>
                    <span className="text-slate-200">
                      <strong className="text-white">
                        {currentBowler.oversFormatted || formatOvers(currentBowler.legalBalls)}
                      </strong>{' '}
                      ov · {currentBowler.maidens || 0} m · {currentBowler.runsConceded} r ·{' '}
                      <strong className="text-rose-400">{currentBowler.wickets} w</strong>
                    </span>
                  </div>
                ) : (
                  <div className="text-slate-400 text-xs">No active bowler</div>
                )}

                {recentDeliveries.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
                    <span className="text-[11px] text-emerald-200/80 mr-1 shrink-0">Recent</span>
                    {recentDeliveries.map((d, i) => {
                      const isWicket = Boolean(d.wicket);
                      const isExtra = Boolean(d.extraType);
                      const displayRun = d.totalRuns;

                      return (
                        <span
                          key={d.id || i}
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold font-mono shrink-0 ${
                            isWicket
                              ? 'bg-rose-600 text-white'
                              : d.runsScored === 6 || d.isBoundarySix
                              ? 'bg-amber-500 text-slate-950'
                              : d.runsScored === 4 || d.isBoundaryFour
                              ? 'bg-sky-600 text-white'
                              : isExtra
                              ? 'bg-orange-500 text-white'
                              : displayRun === 0
                              ? 'bg-slate-800 text-slate-300'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {isWicket
                            ? 'W'
                            : d.extraType === 'WIDE'
                            ? `${d.extraRuns || 1}wd`
                            : d.extraType === 'NO_BALL'
                            ? `${d.totalRuns || 1}nb`
                            : displayRun}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2-Column Ledger Grid on Desktop: Batting vs Bowling + FOW/Partnerships */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Batting Ledger Table */}
            <div className="lg:col-span-7 bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 bg-emerald-50/80 dark:bg-emerald-950/35 border-b border-emerald-100 dark:border-emerald-950 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TeamCrest
                    name={battingTeam.name}
                    side={isTeamABatting ? 'teamA' : 'teamB'}
                    size="xs"
                  />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {battingTeam.name} · Batting
                  </h2>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  CRR {calculateCurrentRunRate(innings.totalRuns, innings.legalBalls)}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-[11px] bg-slate-50/50 dark:bg-[#09141A]">
                      <th className="py-2.5 px-4">Batter</th>
                      <th className="py-2.5 px-2">Dismissal</th>
                      <th className="py-2.5 px-2 text-right font-mono">R</th>
                      <th className="py-2.5 px-2 text-right font-mono">B</th>
                      <th className="py-2.5 px-2 text-right font-mono">4s</th>
                      <th className="py-2.5 px-2 text-right font-mono">6s</th>
                      <th className="py-2.5 px-4 text-right font-mono">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {(battingTeam.players || []).map((p) => {
                      const stats = innings.batsmenStats?.[p.id];
                      if (!stats) return null;

                      const isOut = stats.isOut;
                      const didBat =
                        stats.balls > 0 ||
                        isOut ||
                        p.id === innings.currentStrikerId ||
                        p.id === innings.currentNonStrikerId;
                      if (!didBat) return null;

                      const dismissal = stats.dismissal?.text || (isOut ? 'out' : 'not out');

                      return (
                        <tr key={p.id} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20">
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {p.name}
                            {p.id === innings.currentStrikerId && (
                              <span className="text-amber-500 font-extrabold ml-1">*</span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-xs text-slate-500 dark:text-slate-400 max-w-[160px] truncate">
                            {dismissal}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                            {stats.runs}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {stats.balls}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-sky-600 dark:text-sky-400 font-semibold">
                            {stats.fours}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400 font-semibold">
                            {stats.sixes}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {stats.strikeRate}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {didNotBatPlayers.length > 0 && (
                <div className="px-4 py-3 bg-slate-50/70 dark:bg-[#09141A] border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">Did not bat: </strong>
                  {didNotBatPlayers.map((p) => p.name).join(', ')}
                </div>
              )}

              <div className="px-4 py-3 bg-slate-50 dark:bg-[#09141A] border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Extras (Wd {innings.extras?.wides || 0}, Nb {innings.extras?.noBalls || 0}, B {innings.extras?.byes || 0}, Lb {innings.extras?.legByes || 0})
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 text-sm">
                  {innings.extras?.total || 0}
                </span>
              </div>

              <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-700 to-teal-700 text-white border-t border-emerald-600 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-amber-300 block">
                    Total
                  </span>
                  <span className="text-xs text-emerald-100 tabular-nums">
                    {formatOvers(innings.legalBalls)} Overs · {innings.wickets} Wickets
                  </span>
                </div>
                <div className="font-scoreboard text-3xl font-extrabold text-white">
                  {innings.totalRuns}/{innings.wickets}
                </div>
              </div>
            </div>

            {/* Right Column: Bowling Table + Fall of Wickets + Partnerships */}
            <div className="lg:col-span-5 space-y-5">
              {/* Bowling Table */}
              <div className="bg-white dark:bg-[#0E1B24] rounded-2xl border border-sky-200/80 dark:border-sky-950/80 shadow-xs overflow-hidden">
                <div className="px-4 py-3 bg-sky-50/80 dark:bg-sky-950/35 border-b border-sky-100 dark:border-sky-950 flex items-center gap-2">
                  <TeamCrest
                    name={bowlingTeam.name}
                    side={isTeamABatting ? 'teamB' : 'teamA'}
                    size="xs"
                  />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {bowlingTeam.name} · Bowling
                  </h2>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-[11px] bg-slate-50/50 dark:bg-[#09141A]">
                        <th className="py-2.5 px-4">Bowler</th>
                        <th className="py-2.5 px-2 text-right font-mono">O</th>
                        <th className="py-2.5 px-2 text-right font-mono">M</th>
                        <th className="py-2.5 px-2 text-right font-mono">R</th>
                        <th className="py-2.5 px-2 text-right font-mono">W</th>
                        <th className="py-2.5 px-4 text-right font-mono">ECON</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {(bowlingTeam.players || []).map((p) => {
                        const stats = innings.bowlerStats?.[p.id];
                        if (!stats || stats.legalBalls === 0) return null;

                        return (
                          <tr key={p.id} className="hover:bg-sky-50/40 dark:hover:bg-sky-950/20">
                            <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {p.name}
                            </td>
                            <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {stats.oversFormatted || formatOvers(stats.legalBalls)}
                            </td>
                            <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {stats.maidens}
                            </td>
                            <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {stats.runsConceded}
                            </td>
                            <td className="py-3 px-2 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                              {stats.wickets}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {stats.economy}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Fall of Wickets */}
              {(innings.fallOfWickets || []).length > 0 && (
                <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 sm:p-5 border border-rose-200/70 dark:border-rose-950/60 shadow-xs space-y-2.5">
                  <h3 className="text-xs font-bold text-rose-700 dark:text-rose-400">
                    Fall of Wickets
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {(innings.fallOfWickets || []).map((fow) => (
                      <div
                        key={fow.wicketNumber}
                        className="px-3 py-2 rounded-xl bg-rose-50/50 dark:bg-[#071117] border border-rose-100 dark:border-rose-950/60 font-mono tabular-nums flex items-center justify-between gap-2"
                      >
                        <span className="font-bold text-rose-600 dark:text-rose-400">
                          {fow.wicketNumber}-{fow.score}
                        </span>
                        <span className="font-sans text-slate-700 dark:text-slate-300 truncate">
                          {fow.batsmanName} ({fow.over})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Partnerships */}
              {(innings.partnerships || []).length > 0 && (
                <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 sm:p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-2.5">
                  <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Partnerships
                  </h3>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {(innings.partnerships || []).map((p) => (
                      <div
                        key={p.partnershipNumber}
                        className="py-2 first:pt-0 last:pb-0 flex justify-between items-center gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {p.partnershipNumber}
                            {p.partnershipNumber === 1
                              ? 'st'
                              : p.partnershipNumber === 2
                              ? 'nd'
                              : p.partnershipNumber === 3
                              ? 'rd'
                              : 'th'}{' '}
                            Wicket
                          </span>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {p.batsman1Name} & {p.batsman2Name}
                          </div>
                        </div>
                        <div className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                          {p.runs} ({p.balls}b)
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {isLiveMatch && canManage && (
            <div className="pt-1">
              <button
                id="scorecard-resume-scoring-btn"
                onClick={resumeCurrentMatch}
                className="w-full min-h-[48px] py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Live Scoring</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        id="scorecard-delete-match-modal"
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Match Scorecard?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently delete the scorecard for{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {teamA.name} vs {teamB.name}
            </strong>
            ? All match data will be permanently removed and player career statistics will be recalculated.
          </p>

          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={() => setShowDeleteModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-scorecard-delete-btn"
              onClick={async () => {
                setShowDeleteModal(false);
                await deleteMatch(match.id);
                setSelectedScorecardMatch(null);
                setView(isLiveMatch ? 'home' : 'history');
              }}
              className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Yes, Delete Match
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
