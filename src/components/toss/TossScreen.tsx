import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { TossResult } from '../../types/cricket';
import { Coins, ArrowRight, RotateCcw, ShieldAlert, Trash2, ArrowLeft } from 'lucide-react';
import { Modal } from '../common/Modal';
import { TeamCrest } from '../common/CricketLogo';

export const TossScreen: React.FC = () => {
  const { activeMatch, recordToss, setView, canScore, activeScorerName, deleteMatch } = useMatch();

  const [tossMode, setTossMode] = useState<'coin' | 'manual'>('coin');
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  const [teamACall, setTeamACall] = useState<'HEADS' | 'TAILS'>('HEADS');
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipResult, setFlipResult] = useState<'HEADS' | 'TAILS' | null>(null);
  const [tossWinnerId, setTossWinnerId] = useState<string | null>(null);
  const [decision, setDecision] = useState<'BAT' | 'BOWL' | null>(null);

  const [manualBattingTeamId, setManualBattingTeamId] = useState<string>('');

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

  const teamA = activeMatch.teams.teamA;
  const teamB = activeMatch.teams.teamB;
  const teamBCall = teamACall === 'HEADS' ? 'TAILS' : 'HEADS';

  const handleFlipCoin = () => {
    if (!canScore || isFlipping) return;
    setIsFlipping(true);
    setFlipResult(null);
    setTossWinnerId(null);
    setDecision(null);

    setTimeout(() => {
      const outcome: 'HEADS' | 'TAILS' = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
      setFlipResult(outcome);
      const winnerId = outcome === teamACall ? teamA.id : teamB.id;
      setTossWinnerId(winnerId);
      setIsFlipping(false);
    }, 900);
  };

  const handleConfirmToss = async () => {
    if (!canScore) return;

    if (tossMode === 'coin') {
      if (!tossWinnerId || !decision) return;
      const winner = tossWinnerId === teamA.id ? teamA : teamB;
      const loser = tossWinnerId === teamA.id ? teamB : teamA;

      const battingFirst = decision === 'BAT' ? winner : loser;
      const bowlingFirst = decision === 'BAT' ? loser : winner;

      const tossResult: TossResult = {
        wonByTeamId: winner.id,
        wonByTeamName: winner.name,
        decision,
        battingFirstTeamId: battingFirst.id,
        bowlingFirstTeamId: bowlingFirst.id,
      };

      await recordToss(tossResult);
    } else {
      if (!manualBattingTeamId) return;
      const battingFirst = manualBattingTeamId === teamA.id ? teamA : teamB;
      const bowlingFirst = manualBattingTeamId === teamA.id ? teamB : teamA;

      const tossResult: TossResult = {
        wonByTeamId: battingFirst.id,
        wonByTeamName: battingFirst.name,
        decision: 'BAT',
        battingFirstTeamId: battingFirst.id,
        bowlingFirstTeamId: bowlingFirst.id,
      };

      await recordToss(tossResult);
    }
  };

  const winnerTeam = tossWinnerId ? (tossWinnerId === teamA.id ? teamA : teamB) : null;

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Top action bar */}
      <div className="flex items-center justify-between border-b border-emerald-200/80 dark:border-emerald-950/80 pb-3">
        <button
          type="button"
          onClick={() => setView('home')}
          className="min-h-[40px] flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          id="toss-discard-match-btn"
          onClick={() => setShowDiscardModal(true)}
          className="min-h-[40px] px-3 py-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold border border-rose-200 dark:border-rose-900/60"
          title="Discard / Delete Match"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Discard Match</span>
        </button>
      </div>

      <div className="text-center space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          Pre-Match Formalities · {activeMatch.config.overs} Overs
        </div>
        <h1 className="font-scoreboard text-3xl sm:text-4xl font-extrabold uppercase text-slate-900 dark:text-slate-100 [text-wrap:balance]">
          The Match Toss
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Decide which team bats first and which bowls first.
        </p>
      </div>

      {!canScore && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs rounded-2xl space-y-2.5">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              View-Only: Waiting for scorer <strong>{activeScorerName}</strong> to record the toss.
            </span>
          </div>
          <div className="flex gap-2 justify-end pt-1">
            <button
              type="button"
              onClick={() => setView('scorecard')}
              className="min-h-[36px] px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg cursor-pointer"
            >
              Watch Scoreboard
            </button>
            <button
              type="button"
              onClick={() => setView('home')}
              className="min-h-[36px] px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg cursor-pointer"
            >
              Home
            </button>
          </div>
        </div>
      )}

      {/* Segmented Mode Toggle */}
      <div className="grid grid-cols-2 p-1.5 bg-white dark:bg-[#0E1B24] border border-emerald-200/80 dark:border-emerald-950 rounded-2xl shadow-xs">
        <button
          type="button"
          onClick={() => setTossMode('coin')}
          className={`min-h-[40px] py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
            tossMode === 'coin'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-slate-200'
          }`}
        >
          Coin Toss
        </button>
        <button
          type="button"
          onClick={() => setTossMode('manual')}
          className={`min-h-[40px] py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
            tossMode === 'manual'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-slate-200'
          }`}
        >
          Skip & Choose Manually
        </button>
      </div>

      {/* Fixture Header with Team Crests */}
      <div className="bg-gradient-to-br from-[#062C24] via-[#091F28] to-[#0D1623] text-white p-5 rounded-2xl border border-emerald-600/40 shadow-md flex items-center justify-between gap-4">
        <div className="flex flex-col items-center text-center flex-1 min-w-0 gap-1.5">
          <TeamCrest name={teamA.name} side="teamA" size="md" />
          <div className="font-bold text-white text-base truncate w-full">
            {teamA.name}
          </div>
          <div className="text-xs text-emerald-200/80 tabular-nums">
            {teamA.players.length} Players
          </div>
        </div>

        <span className="font-scoreboard text-xl font-extrabold text-amber-400 shrink-0">VS</span>

        <div className="flex flex-col items-center text-center flex-1 min-w-0 gap-1.5">
          <TeamCrest name={teamB.name} side="teamB" size="md" />
          <div className="font-bold text-white text-base truncate w-full">
            {teamB.name}
          </div>
          <div className="text-xs text-sky-200/80 tabular-nums">
            {teamB.players.length} Players
          </div>
        </div>
      </div>

      {/* MODE 1: COIN TOSS */}
      {tossMode === 'coin' && (
        <div className="bg-white dark:bg-[#0E1B24] p-6 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-6 text-center">
          {!flipResult && !isFlipping && (
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                {teamA.name} calls:
              </span>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => setTeamACall('HEADS')}
                  className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    teamACall === 'HEADS'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Heads
                </button>
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => setTeamACall('TAILS')}
                  className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    teamACall === 'TAILS'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Tails
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {teamA.name}: <strong>{teamACall}</strong> · {teamB.name}: <strong>{teamBCall}</strong>
              </p>
            </div>
          )}

          {/* Championship Brass Coin */}
          <div className="py-3 flex flex-col items-center justify-center">
            <div
              className={`w-28 h-28 rounded-full border-4 border-amber-300 bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 text-amber-950 flex flex-col items-center justify-center font-extrabold shadow-lg select-none transition-transform duration-300 ${
                isFlipping ? 'scale-95 rotate-180 opacity-85' : ''
              }`}
            >
              <Coins className="w-7 h-7 mb-1 opacity-85" />
              <span className="text-xs font-extrabold tracking-wider uppercase">
                {isFlipping ? 'Flipping' : flipResult || teamACall}
              </span>
            </div>

            {canScore && !flipResult && (
              <button
                type="button"
                disabled={isFlipping}
                onClick={handleFlipCoin}
                className="mt-6 min-h-[44px] px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors shadow-md"
              >
                {isFlipping ? 'Flipping Coin...' : 'Flip Coin'}
              </button>
            )}
          </div>

          {flipResult && winnerTeam && (
            <div className="space-y-4 pt-4 border-t border-emerald-100 dark:border-emerald-950">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Coin Result · {flipResult}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {winnerTeam.name} won the toss
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose whether {winnerTeam.name} will bat or bowl first:
                </p>
              </div>

              {canScore && (
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setDecision('BAT')}
                    className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      decision === 'BAT'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                    }`}
                  >
                    Bat First
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('BOWL')}
                    className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      decision === 'BOWL'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-sky-950/30'
                    }`}
                  >
                    Bowl First
                  </button>
                </div>
              )}

              {decision && (
                <div className="p-3 bg-emerald-50 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs text-emerald-900 dark:text-emerald-200 font-medium">
                  <strong>{winnerTeam.name}</strong> won the toss and elected to{' '}
                  <strong>{decision.toLowerCase()}</strong> first.
                </div>
              )}

              {canScore && (
                <button
                  type="button"
                  onClick={() => {
                    setFlipResult(null);
                    setTossWinnerId(null);
                    setDecision(null);
                  }}
                  className="text-xs text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-center gap-1 mx-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-flip coin</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: MANUAL DECISION */}
      {tossMode === 'manual' && (
        <div className="bg-white dark:bg-[#0E1B24] p-6 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-5 text-center">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Select Batting Team
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Skip the coin toss and choose which side opens the batting:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!canScore}
              onClick={() => setManualBattingTeamId(teamA.id)}
              className={`min-h-[78px] p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                manualBattingTeamId === teamA.id
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300'
              }`}
            >
              <TeamCrest name={teamA.name} side="teamA" size="sm" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                  Batting First
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                  {teamA.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Bowling: {teamB.name}
                </span>
              </div>
            </button>

            <button
              type="button"
              disabled={!canScore}
              onClick={() => setManualBattingTeamId(teamB.id)}
              className={`min-h-[78px] p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                manualBattingTeamId === teamB.id
                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/40'
                  : 'border-slate-200 dark:border-slate-800 hover:border-sky-300'
              }`}
            >
              <TeamCrest name={teamB.name} side="teamB" size="sm" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-sky-700 dark:text-sky-400 block mb-0.5">
                  Batting First
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                  {teamB.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                  Bowling: {teamA.name}
                </span>
              </div>
            </button>
          </div>
        </div>
      )}

      {canScore && (
        <button
          type="button"
          disabled={tossMode === 'coin' ? !tossWinnerId || !decision : !manualBattingTeamId}
          onClick={handleConfirmToss}
          className="w-full min-h-[48px] py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md"
        >
          <span>Confirm & Select Opening Players</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}

      {/* Discard Confirmation Modal */}
      <Modal
        id="toss-discard-modal"
        isOpen={showDiscardModal}
        onClose={() => setShowDiscardModal(false)}
        title="Discard Match Created by Mistake?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently delete this match ({activeMatch.teams.teamA.name} vs{' '}
            {activeMatch.teams.teamB.name})? All match data will be completely deleted from storage.
          </p>
          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={() => setShowDiscardModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="confirm-toss-discard-btn"
              onClick={async () => {
                setShowDiscardModal(false);
                await deleteMatch(activeMatch.id);
              }}
              className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Yes, Discard & Delete Match
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
