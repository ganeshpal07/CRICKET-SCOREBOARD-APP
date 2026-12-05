import React, { useState } from 'react';
import { useMatch, isUserAuthorizedToManageMatch } from '../../context/MatchContext';
import {
  calculateCurrentRunRate,
  calculateRequiredRunRate,
  formatOvers,
} from '../../engine/scoringEngine';
import { DeliveryInput, Player } from '../../types/cricket';
import {
  RotateCcw,
  RotateCw,
  Edit3,
  FileSpreadsheet,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Shield,
  UserPlus,
  Zap,
  Swords,
  Crown,
  ArrowLeftRight,
  Trash2,
  Radio,
} from 'lucide-react';
import { WicketModal } from './WicketModal';
import { ExtraModal } from './ExtraModal';
import { BowlerSelectModal } from './BowlerSelectModal';
import { EditLastBallModal } from './EditLastBallModal';
import { Modal } from '../common/Modal';
import { TeamCrest, CricketTrophyGraphic } from '../common/CricketLogo';

export const LiveScoringScreen: React.FC = () => {
  const {
    activeMatch,
    recordDelivery,
    swapStrikeManually,
    setNewBowler,
    startSecondInnings,
    undoDelivery,
    redoDelivery,
    editLastDelivery,
    startSuperOver,
    transferScorerPermission,
    reclaimScorerPermission,
    setCustomManOfTheMatch,
    setView,
    setSelectedScorecardMatch,
    deleteMatch,
    canScore,
    canManage,
    currentUser,
    activeScorerName,
    allUsers,
  } = useMatch();

  const [showWicketModal, setShowWicketModal] = useState(false);
  const [isWideWicket, setIsWideWicket] = useState(false);
  const [isNoBallWicket, setIsNoBallWicket] = useState(false);
  const [showExtraModal, setShowExtraModal] = useState(false);
  const [extraInitialType, setExtraInitialType] = useState<
    'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE'
  >('WIDE');
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [showEditLastBallModal, setShowEditLastBallModal] = useState(false);
  const [showCommentary, setShowCommentary] = useState(false);
  const [showTransferScorerModal, setShowTransferScorerModal] = useState(false);
  const [showMotmOverrideModal, setShowMotmOverrideModal] = useState(false);
  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [swipeFeedback, setSwipeFeedback] = useState(false);

  const handleSwipeBatsman = async () => {
    if (!canScore) return;
    try {
      await swapStrikeManually();
      setSwipeFeedback(true);
      setTimeout(() => setSwipeFeedback(false), 1000);
    } catch (err) {
      console.error('Failed to swipe batsman:', err);
    }
  };

  if (!activeMatch) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500 dark:text-slate-400">No active match found.</p>
        <button
          onClick={() => setView('home')}
          className="mt-4 min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold cursor-pointer"
        >
          Go to Home
        </button>
      </div>
    );
  }

  const inningsIndex = activeMatch.currentInningsIndex;
  const currentInnings = activeMatch.innings[inningsIndex];

  if (!currentInnings) {
    return null;
  }

  const isTeamABatting = activeMatch.teams.teamA.id === currentInnings.battingTeamId;
  const battingTeam = isTeamABatting ? activeMatch.teams.teamA : activeMatch.teams.teamB;
  const bowlingTeam = isTeamABatting ? activeMatch.teams.teamB : activeMatch.teams.teamA;

  const strikerId = currentInnings.currentStrikerId;
  const nonStrikerId = currentInnings.currentNonStrikerId;
  const bowlerId = currentInnings.currentBowlerId;

  const striker = strikerId ? currentInnings.batsmenStats[strikerId] : null;
  const nonStriker = nonStrikerId ? currentInnings.batsmenStats[nonStrikerId] : null;
  const bowler = bowlerId ? currentInnings.bowlerStats[bowlerId] : null;

  const crr = calculateCurrentRunRate(currentInnings.totalRuns, currentInnings.legalBalls);

  const totalOvers = activeMatch.config.overs;
  const maxLegalBalls = totalOvers * 6;
  const ballsRemaining = Math.max(0, maxLegalBalls - currentInnings.legalBalls);
  const target = currentInnings.target;
  const runsNeeded = target !== undefined ? Math.max(0, target - currentInnings.totalRuns) : 0;
  const rrr =
    target !== undefined ? calculateRequiredRunRate(runsNeeded, ballsRemaining) : 0;

  const isOverCompleteNeedsBowler =
    !currentInnings.isCompleted &&
    currentInnings.legalBalls > 0 &&
    currentInnings.legalBalls % 6 === 0 &&
    currentInnings.currentBowlerId === null;

  const currentOverDeliveries = currentInnings.deliveries.filter((d) => {
    const currentOverIdx = Math.floor(
      (currentInnings.legalBalls -
        (currentInnings.legalBalls % 6 === 0 && currentInnings.legalBalls > 0 ? 1 : 0)) /
        6
    );
    return d.overIndex === currentOverIdx;
  });

  const lastDelivery =
    currentInnings.deliveries.length > 0
      ? currentInnings.deliveries[currentInnings.deliveries.length - 1]
      : null;

  const handleScoreRun = async (runs: number) => {
    const input: DeliveryInput = {
      runsScored: runs,
      extraType: null,
      extraRuns: 0,
    };
    await recordDelivery(input);
  };

  const openExtraModal = (type: 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE') => {
    setExtraInitialType(type);
    setShowExtraModal(true);
  };

  // -------------------------------------------------------------
  // VIEW: INNINGS BREAK
  // -------------------------------------------------------------
  if (activeMatch.status === 'INNINGS_BREAK') {
    const firstInnings = activeMatch.innings[0];
    const secondBattingTeam =
      firstInnings.battingTeamId === activeMatch.teams.teamA.id
        ? activeMatch.teams.teamB
        : activeMatch.teams.teamA;

    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Innings Break · {firstInnings.completionReason || 'Overs completed'}
          </div>
          <h1 className="font-scoreboard text-3xl sm:text-4xl font-extrabold uppercase text-slate-900 dark:text-slate-100">
            1st Innings Completed
          </h1>
        </div>

        <div className="bg-gradient-to-br from-[#062C24] via-[#091F28] to-[#0D1623] text-white p-6 rounded-2xl border border-emerald-600/40 shadow-lg text-center space-y-4">
          <div className="flex items-center justify-center gap-2.5">
            <TeamCrest
              name={firstInnings.battingTeamName}
              side={firstInnings.battingTeamId === activeMatch.teams.teamA.id ? 'teamA' : 'teamB'}
              size="sm"
            />
            <span className="text-sm font-bold text-emerald-200">
              {firstInnings.battingTeamName} Total
            </span>
          </div>
          <div className="font-scoreboard text-5xl font-extrabold text-white">
            {firstInnings.totalRuns}/{firstInnings.wickets}
          </div>
          <div className="text-xs font-mono tabular-nums text-sky-300">
            {formatOvers(firstInnings.legalBalls)} overs · CRR{' '}
            {calculateCurrentRunRate(firstInnings.totalRuns, firstInnings.legalBalls)}
          </div>

          <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-emerald-200/80">Target for {secondBattingTeam.name}</div>
              <div className="font-scoreboard text-3xl font-extrabold text-amber-400">
                {firstInnings.totalRuns + 1}
              </div>
            </div>
            <div>
              <div className="text-xs text-emerald-200/80">Required Run Rate</div>
              <div className="font-scoreboard text-3xl font-extrabold text-sky-300">
                {calculateRequiredRunRate(firstInnings.totalRuns + 1, activeMatch.config.overs * 6)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setView('scorecard')}
            className="flex-1 min-h-[48px] py-3 bg-white dark:bg-[#0E1B24] border border-emerald-200 dark:border-emerald-950 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-800 dark:text-slate-200 font-bold rounded-xl flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>View Scorecard</span>
          </button>
          {canScore && (
            <button
              id="start-second-innings-btn"
              onClick={startSecondInnings}
              className="flex-1 min-h-[48px] py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm cursor-pointer shadow-md"
            >
              <span>Start 2nd Innings</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW: MATCH COMPLETED / RESULT
  // -------------------------------------------------------------
  if (activeMatch.status === 'COMPLETED' && activeMatch.result) {
    const result = activeMatch.result;
    const isTie = result.isTie;
    const motm = activeMatch.manOfTheMatch;
    const allPlayers: Player[] = [
      ...activeMatch.teams.teamA.players,
      ...activeMatch.teams.teamB.players,
    ];

    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <CricketTrophyGraphic size="lg" />
          </div>
          <div className="text-xs font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            {isTie ? 'Match Tied' : 'Official Result'}
          </div>
          <h1 className="font-scoreboard text-3xl sm:text-4xl font-extrabold uppercase text-slate-900 dark:text-slate-100 [text-wrap:balance]">
            {result.summary}
          </h1>
        </div>

        {isTie && (
          <div className="p-5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-base">
              <Swords className="w-5 h-5" />
              <span>Scores Level — Super Over Decider</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Both teams finished level. Play a 1-over Super Over eliminator to decide the winner.
            </p>
            {canScore && (
              <button
                type="button"
                id="start-super-over-btn"
                onClick={startSuperOver}
                className="w-full min-h-[48px] py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-sm cursor-pointer transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Start Super Over</span>
              </button>
            )}
          </div>
        )}

        {motm && (
          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-amber-300/70 dark:border-amber-800/60 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Crown className="w-4 h-4" />
                <span>Player of the Match</span>
              </span>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setShowMotmOverrideModal(true)}
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Change Player
                </button>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {motm.playerName}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {motm.teamName}
                </span>
              </div>
              <div className="text-xs font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                {motm.points} Impact pts
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 bg-amber-50/60 dark:bg-[#071117] p-3 rounded-xl border border-amber-200/70 dark:border-amber-900/50">
              {motm.reason}
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 space-y-3 shadow-xs">
          {(activeMatch.innings || []).map((inn, idx) => {
            if (!inn) return null;
            const side = inn.battingTeamId === activeMatch.teams.teamA.id ? 'teamA' : 'teamB';
            return (
              <div
                key={idx}
                className="flex justify-between items-center p-3 rounded-xl bg-emerald-50/50 dark:bg-[#071117] border border-emerald-100 dark:border-emerald-950"
              >
                <div className="flex items-center gap-2.5">
                  <TeamCrest name={inn.battingTeamName || `Innings ${idx + 1}`} side={side} size="sm" />
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {inn.battingTeamName || `Innings ${idx + 1}`}{' '}
                      {inn.isSuperOver ? '(Super Over)' : ''}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {formatOvers(inn.legalBalls || 0)} overs
                    </div>
                  </div>
                </div>
                <div className="font-scoreboard text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  {inn.totalRuns || 0}/{inn.wickets || 0}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => {
              setSelectedScorecardMatch(activeMatch);
              setView('scorecard');
            }}
            className="flex-1 min-h-[48px] py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm cursor-pointer shadow-md"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Full Scorecard</span>
          </button>
          <button
            onClick={() => setView('home')}
            className="flex-1 min-h-[48px] py-3 bg-white dark:bg-[#0E1B24] border border-emerald-200 dark:border-emerald-950 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-800 dark:text-slate-200 font-bold rounded-xl flex items-center justify-center text-sm cursor-pointer"
          >
            Home Menu
          </button>
        </div>

        <Modal
          isOpen={showMotmOverrideModal}
          onClose={() => setShowMotmOverrideModal(false)}
          title="Select Player of the Match"
          maxWidth="sm"
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Designate any player from either side as Player of the Match:
            </p>
            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {allPlayers.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={async () => {
                    await setCustomManOfTheMatch(player.id);
                    setShowMotmOverrideModal(false);
                  }}
                  className="w-full min-h-[40px] p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-left flex items-center justify-between text-xs font-semibold cursor-pointer"
                >
                  <span className="text-slate-900 dark:text-slate-100">{player.name}</span>
                  {motm?.playerId === player.id && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                      Current
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW: LIVE MATCH SCORING DESK (2-Column Desktop / Mobile-First)
  // -------------------------------------------------------------
  const isHost =
    isUserAuthorizedToManageMatch(activeMatch, currentUser) ||
    !activeMatch.hostUserId ||
    activeMatch.hostUserId === currentUser?.id;
  const isTransferred = activeMatch.hostUserId !== activeMatch.activeScorerUserId;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-10">
      {/* Scorer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#0E1B24] px-4 py-2.5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 text-xs shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="truncate text-slate-600 dark:text-slate-400">
            Scorer: <strong className="text-slate-900 dark:text-slate-100">{activeScorerName}</strong>
            {isHost ? ' · Host' : ''}
            {activeMatch.shareCode ? ` · Code ${activeMatch.shareCode}` : ''}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isHost && isTransferred && (
            <button
              type="button"
              id="reclaim-scoring-control-btn"
              onClick={reclaimScorerPermission}
              className="min-h-[34px] px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg cursor-pointer"
            >
              Take Back Control
            </button>
          )}

          {isHost && (
            <button
              type="button"
              id="transfer-scorer-btn"
              onClick={() => setShowTransferScorerModal(true)}
              className="min-h-[34px] px-3 py-1 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Transfer</span>
            </button>
          )}

          {isHost && (
            <button
              type="button"
              id="scoring-discard-match-btn"
              onClick={() => setShowAbandonModal(true)}
              className="min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
              title="Discard / Delete Match"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Free Hit Alert Banner */}
      {activeMatch.isFreeHitNext && (
        <div
          id="free-hit-banner"
          className="px-4 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md"
        >
          <Zap className="w-4 h-4 fill-current shrink-0" />
          <span>FREE HIT DELIVERY — Batter cannot be out bowled, caught, LBW, or stumped</span>
        </div>
      )}

      {/* Main 2-Column Broadcast Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7/12): Scoreboard Ledger, Batters, Bowler, Current Over, Commentary */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Main Broadcast Scoreboard Banner */}
          <div
            id="live-score-header-panel"
            className="bg-gradient-to-br from-[#052E26] via-[#09202B] to-[#0B1726] text-white rounded-2xl p-5 border border-emerald-600/40 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-emerald-200/80">
              <div className="flex items-center gap-2 min-w-0">
                <TeamCrest
                  name={battingTeam.name}
                  side={isTeamABatting ? 'teamA' : 'teamB'}
                  size="sm"
                />
                <div className="truncate">
                  <span className="font-bold text-white text-sm">{battingTeam.name}</span>
                  <span className="text-amber-300 font-semibold"> · Innings {inningsIndex + 1}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-slate-400">vs {bowlingTeam.name}</span>
                <TeamCrest
                  name={bowlingTeam.name}
                  side={isTeamABatting ? 'teamB' : 'teamA'}
                  size="xs"
                />
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <span
                  id="live-score-display"
                  className="font-scoreboard text-5xl sm:text-6xl font-extrabold tracking-tight text-white leading-none"
                >
                  {currentInnings.totalRuns}/{currentInnings.wickets}
                </span>
                <span className="text-xs text-emerald-200/75 tabular-nums">
                  All out: {activeMatch.config.playersPerTeam - 1} wkts
                </span>
              </div>

              <div className="text-right">
                <div className="font-scoreboard text-2xl sm:text-3xl font-extrabold text-sky-300">
                  {formatOvers(currentInnings.legalBalls)}
                  <span className="text-sm font-mono text-emerald-200/75 font-normal ml-1">
                    / {totalOvers} ov
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 text-xs font-mono tabular-nums">
              <div>
                <span className="font-sans text-emerald-200/75 block text-[11px]">CRR</span>
                <span className="font-bold text-white text-sm">{crr}</span>
              </div>

              {target !== undefined ? (
                <>
                  <div>
                    <span className="font-sans text-emerald-200/75 block text-[11px]">Target</span>
                    <span className="font-bold text-amber-300 text-sm">{target}</span>
                  </div>
                  <div>
                    <span className="font-sans text-emerald-200/75 block text-[11px]">Need</span>
                    <span className="font-bold text-sky-300 text-sm">
                      {runsNeeded} ({ballsRemaining}b)
                    </span>
                  </div>
                  <div>
                    <span className="font-sans text-emerald-200/75 block text-[11px]">RRR</span>
                    <span className="font-bold text-amber-300 text-sm">{rrr}</span>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <span className="font-sans text-emerald-200/75 block text-[11px]">Balls</span>
                    <span className="font-bold text-white text-sm">
                      {currentInnings.legalBalls}/{maxLegalBalls}
                    </span>
                  </div>
                  <div>
                    <span className="font-sans text-emerald-200/75 block text-[11px]">Extras</span>
                    <span className="font-bold text-amber-300 text-sm">
                      {currentInnings.extras.total}
                    </span>
                  </div>
                  <div>
                    <span className="font-sans text-emerald-200/75 block text-[11px]">Projected</span>
                    <span className="font-bold text-sky-300 text-sm">
                      {Math.round(crr * totalOvers)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 2. Batters Card */}
          <div
            id="batsmen-live-card"
            className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Batters at Crease
              </span>
              {canScore && (
                <button
                  id="swipe-batsman-btn"
                  type="button"
                  onClick={handleSwipeBatsman}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer select-none whitespace-nowrap shadow-xs ${
                    swipeFeedback
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                  title="Rotate strike between Striker and Non-Striker"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{swipeFeedback ? 'Strike Swapped' : 'Swap Strike'}</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {/* Striker */}
              <div
                id="striker-stat-row"
                className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-500/40"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="text-amber-500 font-extrabold">*</span>
                    <span className="truncate">{striker?.name || 'Striker'}</span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      · On Strike
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {striker?.fours || 0}x4 · {striker?.sixes || 0}x6 · SR {striker?.strikeRate || '0.00'}
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  <span className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
                    {striker?.runs || 0}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                    ({striker?.balls || 0})
                  </span>
                </div>
              </div>

              {/* Non-Striker */}
              <div
                id="non-striker-stat-row"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-[#071117] border border-slate-200 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {nonStriker?.name || 'Non-Striker'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {nonStriker?.fours || 0}x4 · {nonStriker?.sixes || 0}x6 · SR {nonStriker?.strikeRate || '0.00'}
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                    {nonStriker?.runs || 0}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                    ({nonStriker?.balls || 0})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Bowler & Current Over */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              id="bowler-live-card"
              className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 border border-sky-200/80 dark:border-sky-950/80 shadow-xs flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">Bowling</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 truncate">
                  <span className="truncate">{bowler?.name || 'Select Bowler'}</span>
                  {canScore && (
                    <button
                      id="change-bowler-btn"
                      onClick={() => setShowBowlerModal(true)}
                      className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-bold cursor-pointer shrink-0"
                    >
                      Change
                    </button>
                  )}
                </div>
              </div>

              <div className="text-right font-mono tabular-nums shrink-0">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {bowler?.oversFormatted || '0.0'}-{bowler?.maidens || 0}-
                  {bowler?.runsConceded || 0}-
                  <span className="text-rose-600 dark:text-rose-400">{bowler?.wickets || 0}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Econ {bowler?.economy || '0.00'}
                </div>
              </div>
            </div>

            <div
              id="current-over-tracker"
              className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs flex items-center justify-between gap-2 overflow-hidden"
            >
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
                Over
              </span>

              <div className="flex items-center gap-1.5 flex-1 justify-end overflow-x-auto min-w-0">
                {currentOverDeliveries.length === 0 ? (
                  <span className="text-xs text-slate-400">0 balls</span>
                ) : (
                  currentOverDeliveries.map((d, index) => {
                    let badgeColor =
                      'bg-emerald-600 text-white font-bold';
                    let text = `${d.runsScored}`;

                    if (d.wicket) {
                      badgeColor = 'bg-rose-600 text-white font-extrabold';
                      text = 'W';
                    } else if (d.extraType === 'WIDE') {
                      badgeColor = 'bg-orange-500 text-white font-bold';
                      text = d.extraRuns > 1 ? `Wd+${d.extraRuns - 1}` : 'Wd';
                    } else if (d.extraType === 'NO_BALL') {
                      badgeColor = 'bg-orange-600 text-amber-100 font-bold';
                      text = d.runsScored > 0 ? `Nb+${d.runsScored}` : 'Nb';
                    } else if (d.extraType === 'BYE') {
                      badgeColor = 'bg-teal-600 text-white font-semibold';
                      text = `B${d.extraRuns}`;
                    } else if (d.extraType === 'LEG_BYE') {
                      badgeColor = 'bg-teal-700 text-white font-semibold';
                      text = `Lb${d.extraRuns}`;
                    } else if (d.runsScored === 4) {
                      badgeColor = 'bg-sky-600 text-white font-extrabold';
                      text = '4';
                    } else if (d.runsScored === 6) {
                      badgeColor = 'bg-amber-500 text-slate-950 font-extrabold';
                      text = '6';
                    } else if (d.runsScored === 0) {
                      badgeColor = 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
                      text = '·';
                    }

                    return (
                      <span
                        key={d.id || index}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 shadow-xs ${badgeColor}`}
                      >
                        {text}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* 4. Ball-by-Ball Commentary */}
          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs overflow-hidden">
            <button
              onClick={() => setShowCommentary(!showCommentary)}
              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 cursor-pointer"
            >
              <span>Ball-by-Ball Log ({currentInnings.deliveries.length} deliveries)</span>
              {showCommentary ? (
                <ChevronUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
            </button>

            {showCommentary && (
              <div className="px-4 py-3 border-t border-emerald-100 dark:border-emerald-950 max-h-60 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {currentInnings.deliveries.length === 0 ? (
                  <p className="text-slate-400 text-center py-2">No deliveries recorded yet.</p>
                ) : (
                  [...currentInnings.deliveries].reverse().map((d) => (
                    <div key={d.id} className="flex items-start gap-2.5 py-2">
                      <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 shrink-0 w-9">
                        {d.displayOver}
                      </span>
                      <div className="flex-1 text-slate-700 dark:text-slate-300">
                        {d.commentary}
                      </div>
                      <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 shrink-0">
                        {d.totalRuns}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): Tactile Color-Coded Scoring Keypad */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          {canScore ? (
            <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 sm:p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  Scoring Console
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Tap outcome to record
                </span>
              </div>

              {/* Runs Row: 0, 1, 2, 3, 4, 6 */}
              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2.5">
                {[0, 1, 2, 3, 4, 6].map((runs) => (
                  <button
                    key={runs}
                    id={`score-btn-${runs}`}
                    onClick={() => handleScoreRun(runs)}
                    className={`min-h-[58px] py-3.5 rounded-xl font-scoreboard font-extrabold text-2xl transition-all active:scale-[0.97] cursor-pointer select-none shadow-xs ${
                      runs === 0
                        ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                        : runs === 4
                        ? 'bg-sky-600 hover:bg-sky-500 text-white'
                        : runs === 6
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {runs}
                  </button>
                ))}
              </div>

              {/* Wicket + Extras */}
              <div className="grid grid-cols-5 lg:grid-cols-2 gap-2">
                <button
                  id="score-wicket-btn"
                  onClick={() => {
                    setIsWideWicket(false);
                    setShowWicketModal(true);
                  }}
                  className="lg:col-span-2 min-h-[50px] py-3 px-2 bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white font-extrabold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                >
                  Wicket
                </button>

                <button
                  id="score-wide-btn"
                  onClick={() => openExtraModal('WIDE')}
                  className="min-h-[44px] py-2.5 px-2 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Wide
                </button>

                <button
                  id="score-noball-btn"
                  onClick={() => openExtraModal('NO_BALL')}
                  className="min-h-[44px] py-2.5 px-2 bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-orange-800 dark:text-orange-300 border border-orange-300 dark:border-orange-800 font-bold rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  No Ball
                </button>

                <button
                  id="score-bye-btn"
                  onClick={() => openExtraModal('BYE')}
                  className="min-h-[44px] py-2.5 px-2 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Bye
                </button>

                <button
                  id="score-legbye-btn"
                  onClick={() => openExtraModal('LEG_BYE')}
                  className="min-h-[44px] py-2.5 px-2 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Leg Bye
                </button>
              </div>

              {/* Utilities */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-emerald-100 dark:border-emerald-950 text-xs">
                <button
                  id="scoring-undo-btn"
                  onClick={undoDelivery}
                  disabled={activeMatch.historySnapshots.length === 0}
                  className="min-h-[42px] py-2 px-2 bg-slate-50 dark:bg-[#071117] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 disabled:opacity-35 rounded-xl font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Undo last ball"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>

                <button
                  id="scoring-redo-btn"
                  onClick={redoDelivery}
                  disabled={!activeMatch.redoSnapshots || activeMatch.redoSnapshots.length === 0}
                  className="min-h-[42px] py-2 px-2 bg-slate-50 dark:bg-[#071117] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 disabled:opacity-35 rounded-xl font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Redo undone ball"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Redo</span>
                </button>

                <button
                  id="edit-last-ball-btn"
                  onClick={() => setShowEditLastBallModal(true)}
                  disabled={!lastDelivery}
                  className="min-h-[42px] py-2 px-2 bg-slate-50 dark:bg-[#071117] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 disabled:opacity-35 rounded-xl font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Edit last delivery"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  id="quick-view-scorecard-btn"
                  onClick={() => setView('scorecard')}
                  className="min-h-[42px] py-2 px-2 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 rounded-xl font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Card</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 text-center space-y-3 shadow-xs">
              <div className="flex items-center justify-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-sm">
                <Radio className="w-4 h-4" />
                <span>Spectator View</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Updates automatically as <strong>{activeScorerName}</strong> records deliveries.
              </p>
              <button
                id="spectator-view-scorecard-btn"
                onClick={() => setView('scorecard')}
                className="w-full min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>View Detailed Scorecard</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Wicket Modal */}
      <WicketModal
        isOpen={showWicketModal}
        onClose={() => {
          setShowWicketModal(false);
          setIsWideWicket(false);
          setIsNoBallWicket(false);
        }}
        currentInnings={currentInnings}
        bowlingTeam={bowlingTeam}
        battingTeam={battingTeam}
        maxWickets={activeMatch.config.playersPerTeam - 1}
        isFreeHit={activeMatch.isFreeHitNext || false}
        isNoBall={isNoBallWicket}
        onConfirmWicket={(wicketInfo, newBatsmanId, isNoBallDelivery) => {
          const isNB = isNoBallWicket || Boolean(isNoBallDelivery);
          recordDelivery({
            runsScored: wicketInfo.runsCompletedBeforeOut || 0,
            extraType: isNB ? 'NO_BALL' : isWideWicket ? 'WIDE' : null,
            extraRuns: isNB ? 1 : isWideWicket ? 1 : 0,
            wicket: wicketInfo,
            newBatsmanId,
          });
          setShowWicketModal(false);
          setIsWideWicket(false);
          setIsNoBallWicket(false);
        }}
      />

      {/* Extra Modal */}
      <ExtraModal
        isOpen={showExtraModal}
        onClose={() => setShowExtraModal(false)}
        initialType={extraInitialType}
        onConfirmExtra={(input) => recordDelivery(input)}
        onOpenWideWicket={() => {
          setIsWideWicket(true);
          setIsNoBallWicket(false);
          setShowWicketModal(true);
        }}
        onOpenNoBallWicket={() => {
          setIsNoBallWicket(true);
          setIsWideWicket(false);
          setShowWicketModal(true);
        }}
      />

      {/* Bowler Selection Modal */}
      <BowlerSelectModal
        isOpen={showBowlerModal || isOverCompleteNeedsBowler}
        onClose={() => setShowBowlerModal(false)}
        currentInnings={currentInnings}
        bowlingTeam={bowlingTeam}
        matchConfig={activeMatch.config}
        isOverEndPrompt={isOverCompleteNeedsBowler}
        onSelectBowler={(newBowlerId) => {
          setNewBowler(newBowlerId);
          setShowBowlerModal(false);
        }}
      />

      {/* Edit Last Delivery Modal */}
      <EditLastBallModal
        isOpen={showEditLastBallModal}
        onClose={() => setShowEditLastBallModal(false)}
        lastDelivery={lastDelivery}
        onSaveCorrection={(correctedInput) => editLastDelivery(correctedInput)}
      />

      {/* Host Scorer Transfer Modal */}
      <Modal
        isOpen={showTransferScorerModal}
        onClose={() => setShowTransferScorerModal(false)}
        title="Transfer Scorer Rights"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select a registered scorer to delegate scoring rights. As Host, you can reclaim control anytime:
          </p>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {allUsers
              .filter((u) => u.id !== activeMatch.activeScorerUserId)
              .map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={async () => {
                    await transferScorerPermission(u.id, u.name);
                    setShowTransferScorerModal(false);
                  }}
                  className="w-full min-h-[44px] p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-left flex items-center justify-between text-xs font-semibold cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                      {u.name.charAt(0)}
                    </div>
                    <span className="text-slate-900 dark:text-slate-100">{u.name}</span>
                  </div>
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                    Transfer
                  </span>
                </button>
              ))}
          </div>
        </div>
      </Modal>

      {/* Abandon/Delete In-Progress Match Modal */}
      <Modal
        id="scoring-abandon-match-modal"
        isOpen={showAbandonModal}
        onClose={() => setShowAbandonModal(false)}
        title="Discard Current Match?"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to discard this in-progress match? All recorded deliveries and innings data will be permanently erased.
          </p>

          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={() => setShowAbandonModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-scoring-abandon-btn"
              onClick={async () => {
                setShowAbandonModal(false);
                await deleteMatch(activeMatch.id);
              }}
              className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Yes, Discard Match
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
