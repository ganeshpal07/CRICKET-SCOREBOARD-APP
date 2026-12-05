import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { Play, AlertCircle, Trash2, ArrowLeft, Eye } from 'lucide-react';
import { Modal } from '../common/Modal';
import { TeamCrest } from '../common/CricketLogo';

export const InningsSetupScreen: React.FC = () => {
  const { activeMatch, startInningsWithPlayers, setView, canScore, deleteMatch } = useMatch();
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  if (!activeMatch) {
    return null;
  }

  const inningsIndex = activeMatch.currentInningsIndex;
  const currentInnings = activeMatch.innings[inningsIndex];

  if (!currentInnings) {
    return null;
  }

  const isTeamABatting = activeMatch.teams.teamA.id === currentInnings.battingTeamId;
  const battingTeam = isTeamABatting ? activeMatch.teams.teamA : activeMatch.teams.teamB;
  const bowlingTeam = isTeamABatting ? activeMatch.teams.teamB : activeMatch.teams.teamA;

  const [strikerId, setStrikerId] = useState<string>(
    currentInnings.currentStrikerId || ''
  );
  const [nonStrikerId, setNonStrikerId] = useState<string>(
    currentInnings.currentNonStrikerId || ''
  );
  const [bowlerId, setBowlerId] = useState<string>(
    currentInnings.currentBowlerId || ''
  );

  const [validationError, setValidationError] = useState<string | null>(null);

  const handleStartInnings = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!canScore) {
      setValidationError('You are viewing as a spectator. Only a scorer or host can start innings.');
      return;
    }

    if (!strikerId || !nonStrikerId) {
      setValidationError('Please select both a Striker and a Non-Striker.');
      return;
    }

    if (strikerId === nonStrikerId) {
      setValidationError('Striker and Non-striker cannot be the same batsman.');
      return;
    }

    if (!bowlerId) {
      setValidationError('Please select an opening bowler.');
      return;
    }

    const isStrikerInBatting = battingTeam.players.some((p) => p.id === strikerId);
    const isNonStrikerInBatting = battingTeam.players.some((p) => p.id === nonStrikerId);
    const isBowlerInBowling = bowlingTeam.players.some((p) => p.id === bowlerId);

    if (!isStrikerInBatting || !isNonStrikerInBatting) {
      setValidationError('Batsmen must belong to the batting team.');
      return;
    }

    if (!isBowlerInBowling) {
      setValidationError('Bowler must belong to the bowling team.');
      return;
    }

    await startInningsWithPlayers(strikerId, nonStrikerId, bowlerId);
  };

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
          id="innings-setup-discard-btn"
          onClick={() => setShowDiscardModal(true)}
          className="min-h-[40px] px-3 py-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold border border-rose-200 dark:border-rose-900/60"
          title="Discard / Delete Match"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Discard Match</span>
        </button>
      </div>

      <div className="text-center space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          {inningsIndex === 0 ? '1st Innings Lineup' : '2nd Innings Lineup'} · {activeMatch.config.overs} Overs
        </div>
        <h1 className="font-scoreboard text-3xl sm:text-4xl font-extrabold uppercase text-slate-900 dark:text-slate-100 [text-wrap:balance]">
          Select Opening Players
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Choose two opening batters for {battingTeam.name} and the opening bowler for {bowlingTeam.name}.
        </p>
      </div>

      {validationError && (
        <div
          id="innings-setup-error"
          className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm rounded-xl flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      <form onSubmit={handleStartInnings} className="space-y-5">
        {/* Batting Team Opening Pair */}
        <div className="bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-emerald-100 dark:border-emerald-950">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2.5">
              <TeamCrest
                name={battingTeam.name}
                side={isTeamABatting ? 'teamA' : 'teamB'}
                size="xs"
              />
              <span>{battingTeam.name} · Batting</span>
            </h2>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Opening Pair</span>
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="select-striker"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Striker (Facing)
              </label>
              <select
                id="select-striker"
                value={strikerId}
                onChange={(e) => setStrikerId(e.target.value)}
                disabled={!canScore}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-emerald-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-50"
              >
                <option value="">-- Choose Opening Striker --</option>
                {battingTeam.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.id === nonStrikerId ? '(Selected as Non-Striker)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-non-striker"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Non-Striker (Runner End)
              </label>
              <select
                id="select-non-striker"
                value={nonStrikerId}
                onChange={(e) => setNonStrikerId(e.target.value)}
                disabled={!canScore}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-emerald-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-50"
              >
                <option value="">-- Choose Opening Non-Striker --</option>
                {battingTeam.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.id === strikerId ? '(Selected as Striker)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Bowling Team Opening Bowler */}
        <div className="bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-sky-200/80 dark:border-sky-950/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-sky-100 dark:border-sky-950">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2.5">
              <TeamCrest
                name={bowlingTeam.name}
                side={isTeamABatting ? 'teamB' : 'teamA'}
                size="xs"
              />
              <span>{bowlingTeam.name} · Bowling</span>
            </h2>
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">Over 1</span>
          </div>

          <div>
            <label
              htmlFor="select-opening-bowler"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Opening Bowler
            </label>
            <select
              id="select-opening-bowler"
              value={bowlerId}
              onChange={(e) => setBowlerId(e.target.value)}
              disabled={!canScore}
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-sky-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600 disabled:opacity-50"
            >
              <option value="">-- Choose Opening Bowler --</option>
              {bowlingTeam.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {canScore ? (
          <div className="space-y-3">
            <button
              type="submit"
              id="start-scoring-btn"
              className="w-full min-h-[48px] py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition-colors cursor-pointer shadow-md"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Scoring Match</span>
            </button>
            <button
              type="button"
              onClick={() => setView('scorecard')}
              className="w-full min-h-[44px] py-2.5 bg-white dark:bg-[#0E1B24] border border-emerald-200 dark:border-emerald-950 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-xs hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
            >
              View Full Scorecard
            </button>
          </div>
        ) : (
          <div className="p-5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl text-center space-y-3">
            <p className="text-amber-900 dark:text-amber-200 text-sm font-medium flex items-center justify-center gap-2">
              <Eye className="w-4 h-4 shrink-0" />
              <span>Spectator Mode: Waiting for the match scorer to select opening players.</span>
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setView('scorecard')}
                className="min-h-[40px] px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Watch Scoreboard
              </button>
              <button
                type="button"
                onClick={() => setView('home')}
                className="min-h-[40px] px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Discard Confirmation Modal */}
      <Modal
        id="innings-setup-discard-modal"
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
              id="confirm-innings-setup-discard-btn"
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
