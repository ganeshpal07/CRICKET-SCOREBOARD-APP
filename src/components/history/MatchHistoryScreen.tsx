import React, { useState } from 'react';
import { useMatch, isUserAuthorizedToManageMatch } from '../../context/MatchContext';
import { Match } from '../../types/cricket';
import { formatOvers } from '../../engine/scoringEngine';
import {
  Trash2,
  FileSpreadsheet,
  History,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { TeamCrest, CricketTrophyGraphic } from '../common/CricketLogo';

export const MatchHistoryScreen: React.FC = () => {
  const {
    completedMatches,
    deleteHistoryMatch,
    setSelectedScorecardMatch,
    setView,
    currentUser,
  } = useMatch();

  const [matchToDelete, setMatchToDelete] = useState<Match | null>(null);
  const [filterMode, setFilterMode] = useState<'ALL' | 'MY_MATCHES'>('ALL');

  const handleOpenScorecard = (match: Match) => {
    setSelectedScorecardMatch(match);
    setView('scorecard');
  };

  const filteredMatches = completedMatches.filter((m) => {
    if (filterMode === 'ALL') return true;
    if (!currentUser) return false;
    const cleanUserName = (currentUser.name || '').trim().toLowerCase();
    const inA = m.teams?.teamA?.players?.some(
      (p) => p.linkedUserId === currentUser.id || (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
    );
    const inB = m.teams?.teamB?.players?.some(
      (p) => p.linkedUserId === currentUser.id || (cleanUserName && p.name && p.name.trim().toLowerCase() === cleanUserName)
    );
    const isScorerOrHost = m.hostUserId === currentUser.id || m.activeScorerUserId === currentUser.id;
    return inA || inB || isScorerOrHost;
  });

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-200/80 dark:border-emerald-950/80 pb-4">
        <div>
          <h1 className="font-scoreboard text-3xl font-extrabold uppercase text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <History className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <span>Match Archive</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {completedMatches.length} of 50 saved fixtures
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-white dark:bg-[#0E1B24] border border-emerald-200/80 dark:border-emerald-950 p-1 rounded-xl text-xs font-bold shadow-xs">
            <button
              type="button"
              onClick={() => setFilterMode('ALL')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'ALL'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
              }`}
            >
              All Matches ({completedMatches.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('MY_MATCHES')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === 'MY_MATCHES'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
              }`}
            >
              {currentUser?.name || 'My'} Matches
            </button>
          </div>

          <button
            onClick={() => setView('home')}
            className="min-h-[40px] px-4 py-2 bg-white dark:bg-[#0E1B24] border border-emerald-200 dark:border-emerald-950 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Home
          </button>
        </div>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-12 text-center border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
          <div className="flex justify-center">
            <CricketTrophyGraphic size="lg" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {filterMode === 'MY_MATCHES'
              ? `No Matches Found for ${currentUser?.name || 'Player'}`
              : 'No Completed Matches Yet'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Complete both innings of a fixture to store its full ball-by-ball scorecard and player career records here.
          </p>
          <button
            onClick={() => setView('create')}
            className="mt-2 min-h-[44px] px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold cursor-pointer shadow-sm"
          >
            Create New Match
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMatches.map((match) => {
            const motm = match.manOfTheMatch || match.manOfMatch;

            return (
              <div
                key={match.id}
                id={`match-history-card-${match.id}`}
                className="bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs p-5 flex flex-col justify-between gap-4 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors"
              >
                <div className="space-y-3">
                  {/* Unboxed typographic meta + Team crests */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {new Date(match.updatedAt).toLocaleDateString()} · {match.config.overs} Overs · {match.config.playersPerTeam}P
                    </div>
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      <TeamCrest name={match.teams?.teamA?.name || 'A'} side="teamA" size="xs" />
                      <TeamCrest name={match.teams?.teamB?.name || 'B'} side="teamB" size="xs" />
                    </div>
                  </div>

                  {/* Scores */}
                  <div className="space-y-1.5">
                    {(match.innings || []).map((inn, idx) => {
                      if (!inn) return null;
                      return (
                        <div key={idx} className="flex justify-between items-center text-sm gap-2">
                          <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {inn.battingTeamName || `Innings ${idx + 1}`}
                            {inn.isSuperOver ? ' (SO)' : ''}
                          </span>
                          <div className="text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                            <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                              {inn.totalRuns ?? 0}/{inn.wickets ?? 0}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5">
                              ({formatOvers(inn.legalBalls ?? 0)})
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {motm && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        MoTM: {motm.playerName} ({motm.teamName})
                      </span>
                    </div>
                  )}
                </div>

                {/* Result & Actions */}
                <div className="pt-3 border-t border-emerald-100 dark:border-emerald-950 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 min-w-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{match.result?.summary || 'Completed'}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      id={`view-scorecard-btn-${match.id}`}
                      onClick={() => handleOpenScorecard(match)}
                      className="min-h-[36px] px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Scorecard</span>
                    </button>

                    {isUserAuthorizedToManageMatch(match, currentUser) && (
                      <button
                        id={`delete-match-btn-${match.id}`}
                        onClick={() => setMatchToDelete(match)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer"
                        title="Delete Match (Host Permission)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        id="delete-match-confirm-modal"
        isOpen={!!matchToDelete}
        onClose={() => setMatchToDelete(null)}
        title="Delete Past Match?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently delete the scorecard for{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {matchToDelete?.teams?.teamA?.name || 'Team A'} vs {matchToDelete?.teams?.teamB?.name || 'Team B'}
            </strong>
            ? All scoring data will be permanently deleted and player career statistics will be recalculated.
          </p>

          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={() => setMatchToDelete(null)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-delete-history-match-btn"
              onClick={async () => {
                if (matchToDelete) {
                  const targetId = matchToDelete.id;
                  setMatchToDelete(null);
                  await deleteHistoryMatch(targetId);
                }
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
