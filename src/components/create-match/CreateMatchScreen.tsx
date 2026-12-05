import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { MatchConfig, Player, Team } from '../../types/cricket';
import { generateId } from '../../engine/scoringEngine';
import {
  Users,
  Calendar,
  Trophy,
  ArrowRight,
  Plus,
  Trash2,
  Edit2,
  Check,
  Crown,
  UserCheck,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { TeamCrest } from '../common/CricketLogo';

export const CreateMatchScreen: React.FC = () => {
  const { createNewMatch, setView, allUsers, currentUser } = useMatch();

  const [step, setStep] = useState<'config' | 'players'>('config');

  const [teamAName, setTeamAName] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [oversFormat, setOversFormat] = useState<number>(20);
  const [customOvers, setCustomOvers] = useState<string>('15');
  const [playersFormat, setPlayersFormat] = useState<number>(11);
  const [customPlayers, setCustomPlayers] = useState<string>('11');

  const [matchDate, setMatchDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [tournamentName, setTournamentName] = useState<string>('');

  const [teamAPlayers, setTeamAPlayers] = useState<Player[]>([]);
  const [teamBPlayers, setTeamBPlayers] = useState<Player[]>([]);

  const [captainAId, setCaptainAId] = useState<string>('');
  const [captainBId, setCaptainBId] = useState<string>('');

  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const [newPlayerNameA, setNewPlayerNameA] = useState('');
  const [newPlayerNameB, setNewPlayerNameB] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);

  const targetPlayersCount =
    playersFormat === -1
      ? Math.max(2, Math.min(30, parseInt(customPlayers, 10) || 11))
      : playersFormat;

  const handleConfigSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!teamAName.trim() || !teamBName.trim()) {
      setValidationError('Please enter names for both teams.');
      return;
    }
    if (teamAName.trim().toLowerCase() === teamBName.trim().toLowerCase()) {
      setValidationError('Team names must be distinct.');
      return;
    }

    const finalOvers = oversFormat === -1 ? parseInt(customOvers, 10) : oversFormat;
    if (isNaN(finalOvers) || finalOvers < 1 || finalOvers > 50) {
      setValidationError('Overs must be between 1 and 50.');
      return;
    }

    const finalPlayers =
      playersFormat === -1 ? parseInt(customPlayers, 10) : playersFormat;
    if (isNaN(finalPlayers) || finalPlayers < 2 || finalPlayers > 30) {
      setValidationError('Players per team must be between 2 and 30.');
      return;
    }

    if (currentUser && teamAPlayers.length === 0) {
      const selfPlayer: Player = {
        id: generateId(),
        name: currentUser.name,
        linkedUserId: currentUser.id,
      };
      setTeamAPlayers([selfPlayer]);
      setCaptainAId(selfPlayer.id);
    }

    setStep('players');
  };

  const handleAddPlayer = (team: 'A' | 'B', name: string, explicitLinkedUserId?: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;

    let linkedUserId = explicitLinkedUserId;
    if (!linkedUserId) {
      const matched = allUsers.find(
        (u) => u.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (matched) {
        linkedUserId = matched.id;
      }
    }

    const newPlayer: Player = {
      id: generateId(),
      name: cleanName,
      linkedUserId,
    };

    if (team === 'A') {
      if (teamAPlayers.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
        setValidationError(`Player "${cleanName}" already exists in ${teamAName || 'Team A'}.`);
        return;
      }
      const updated = [...teamAPlayers, newPlayer];
      setTeamAPlayers(updated);
      setNewPlayerNameA('');
      if (!captainAId) setCaptainAId(newPlayer.id);
    } else {
      if (teamBPlayers.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
        setValidationError(`Player "${cleanName}" already exists in ${teamBName || 'Team B'}.`);
        return;
      }
      const updated = [...teamBPlayers, newPlayer];
      setTeamBPlayers(updated);
      setNewPlayerNameB('');
      if (!captainBId) setCaptainBId(newPlayer.id);
    }
    setValidationError(null);
  };

  const autoFillSquad = (team: 'A' | 'B') => {
    const currentList = team === 'A' ? teamAPlayers : teamBPlayers;
    const teamLabel = team === 'A' ? teamAName.trim() || 'Team A' : teamBName.trim() || 'Team B';
    const needed = targetPlayersCount - currentList.length;
    if (needed <= 0) return;

    const newPlayers: Player[] = [];
    for (let i = 1; i <= needed; i++) {
      const pNum = currentList.length + i;
      newPlayers.push({
        id: generateId(),
        name: `Player ${pNum} (${teamLabel.slice(0, 3)})`,
      });
    }

    if (team === 'A') {
      const updated = [...teamAPlayers, ...newPlayers];
      setTeamAPlayers(updated);
      if (!captainAId && updated.length > 0) setCaptainAId(updated[0].id);
    } else {
      const updated = [...teamBPlayers, ...newPlayers];
      setTeamBPlayers(updated);
      if (!captainBId && updated.length > 0) setCaptainBId(updated[0].id);
    }
    setValidationError(null);
  };

  const removePlayer = (team: 'A' | 'B', id: string) => {
    if (team === 'A') {
      setTeamAPlayers(teamAPlayers.filter((p) => p.id !== id));
      if (captainAId === id) setCaptainAId('');
    } else {
      setTeamBPlayers(teamBPlayers.filter((p) => p.id !== id));
      if (captainBId === id) setCaptainBId('');
    }
  };

  const saveEditedPlayer = (team: 'A' | 'B', id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    const matchedUser = allUsers.find(
      (u) => u.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    const linked = matchedUser ? matchedUser.id : undefined;

    if (team === 'A') {
      setTeamAPlayers(
        teamAPlayers.map((p) =>
          p.id === id ? { ...p, name: trimmed, linkedUserId: linked !== undefined ? linked : p.linkedUserId } : p
        )
      );
    } else {
      setTeamBPlayers(
        teamBPlayers.map((p) =>
          p.id === id ? { ...p, name: trimmed, linkedUserId: linked !== undefined ? linked : p.linkedUserId } : p
        )
      );
    }
    setEditingPlayerId(null);
    setEditingName('');
  };

  const handleStartMatch = async () => {
    setValidationError(null);

    if (teamAPlayers.length < 2) {
      setValidationError(`${teamAName} must have at least 2 players.`);
      return;
    }
    if (teamBPlayers.length < 2) {
      setValidationError(`${teamBName} must have at least 2 players.`);
      return;
    }
    if (teamAPlayers.length !== teamBPlayers.length) {
      setValidationError(
        `Both teams must have an equal number of players (${teamAName} has ${teamAPlayers.length}, ${teamBName} has ${teamBPlayers.length}). Please adjust players or click "Auto-fill".`
      );
      return;
    }

    if (!captainAId || !teamAPlayers.some((p) => p.id === captainAId)) {
      setValidationError(`Please select a Captain for ${teamAName}.`);
      return;
    }
    if (!captainBId || !teamBPlayers.some((p) => p.id === captainBId)) {
      setValidationError(`Please select a Captain for ${teamBName}.`);
      return;
    }

    const resolvePlayers = (players: Player[]) =>
      players.map((p) => {
        let linked = p.linkedUserId;
        if (!linked) {
          const matched = allUsers.find(
            (u) => u.name.trim().toLowerCase() === p.name.trim().toLowerCase()
          );
          if (matched) linked = matched.id;
        }
        return { ...p, linkedUserId: linked };
      });

    const finalPlayersA = resolvePlayers(teamAPlayers);
    const finalPlayersB = resolvePlayers(teamBPlayers);

    const finalOvers =
      oversFormat === -1
        ? Math.max(1, Math.min(50, parseInt(customOvers, 10) || 20))
        : oversFormat;

    const config: MatchConfig = {
      overs: finalOvers,
      playersPerTeam: teamAPlayers.length,
      matchDate: matchDate || undefined,
      tournamentName: tournamentName.trim() || undefined,
    };

    const teamA: Team = {
      id: generateId(),
      name: teamAName.trim(),
      players: finalPlayersA,
      captainPlayerId: captainAId,
    };

    const teamB: Team = {
      id: generateId(),
      name: teamBName.trim(),
      players: finalPlayersB,
      captainPlayerId: captainBId,
    };

    await createNewMatch(teamA, teamB, config);
  };

  const renderTeamRoster = (teamSide: 'A' | 'B') => {
    const isA = teamSide === 'A';
    const teamName = isA ? teamAName : teamBName;
    const players = isA ? teamAPlayers : teamBPlayers;
    const captainId = isA ? captainAId : captainBId;
    const setCaptainId = isA ? setCaptainAId : setCaptainBId;
    const newPlayerName = isA ? newPlayerNameA : newPlayerNameB;
    const setNewPlayerName = isA ? setNewPlayerNameA : setNewPlayerNameB;

    return (
      <div
        className={`bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border shadow-xs space-y-4 ${
          isA
            ? 'border-emerald-200/80 dark:border-emerald-950/80'
            : 'border-sky-200/80 dark:border-sky-950/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-2">
          <div className="flex items-center gap-2.5">
            <TeamCrest
              name={teamName || (isA ? 'Team A' : 'Team B')}
              side={isA ? 'teamA' : 'teamB'}
              size="sm"
            />
            <div>
              <div
                className={`text-xs font-bold ${
                  isA ? 'text-emerald-700 dark:text-emerald-400' : 'text-sky-700 dark:text-sky-400'
                }`}
              >
                Team {teamSide} · {players.length} / {targetPlayersCount} players
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{teamName}</h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {players.length < targetPlayersCount && (
              <button
                type="button"
                onClick={() => autoFillSquad(teamSide)}
                className={`min-h-[36px] text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                  isA
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50'
                }`}
              >
                Auto-fill to {targetPlayersCount}
              </button>
            )}
            {currentUser &&
              !teamAPlayers.some((p) => p.linkedUserId === currentUser.id) &&
              !teamBPlayers.some((p) => p.linkedUserId === currentUser.id) && (
                <button
                  type="button"
                  onClick={() => handleAddPlayer(teamSide, currentUser.name, currentUser.id)}
                  className="min-h-[36px] text-xs font-bold px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg cursor-pointer transition-colors flex items-center gap-1 whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Add Me ({currentUser.name})</span>
                </button>
              )}
          </div>
        </div>

        {/* Registered Users Quick Add */}
        {allUsers.length > 0 && (
          <div className="p-3 rounded-xl bg-emerald-50/40 dark:bg-[#071117] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Registered Players</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                {allUsers.length}/40 registered
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
              {allUsers
                .filter((u) => !players.some((p) => p.linkedUserId === u.id))
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleAddPlayer(teamSide, u.name, u.id)}
                    className="min-h-[34px] px-2.5 py-1 bg-white dark:bg-[#0E1B24] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium hover:border-emerald-500 cursor-pointer flex items-center gap-1.5 transition-colors"
                    title={`${u.name}${u.role ? ` · ${u.role.replace('_', ' ')}` : ''}`}
                  >
                    <Plus className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-semibold">{u.name}</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Manual Player Input */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Enter player name..."
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddPlayer(teamSide, newPlayerName);
              }
            }}
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#071117] text-slate-900 dark:text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="button"
            onClick={() => handleAddPlayer(teamSide, newPlayerName)}
            className={`min-h-[44px] px-4 py-2 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
              isA ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-sky-600 hover:bg-sky-500'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {/* Squad List */}
        {players.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
            No players added yet. Select registered profiles above or enter names to build {teamName}.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-64 overflow-y-auto pr-1">
            {players.map((p, idx) => (
              <div
                key={p.id}
                className="py-2 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-xs font-mono tabular-nums text-slate-400 w-5 shrink-0">
                    {idx + 1}.
                  </span>
                  {editingPlayerId === p.id ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEditedPlayer(teamSide, p.id);
                      }}
                      className="px-2 py-1 rounded border border-emerald-600 bg-white dark:bg-[#071117] text-slate-900 dark:text-slate-100 text-xs font-semibold"
                      autoFocus
                    />
                  ) : (
                    <div className="min-w-0 truncate">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {p.name}
                      </span>
                      {(p.linkedUserId || captainId === p.id) && (
                        <span className="ml-2 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                          {[
                            captainId === p.id ? 'Captain' : null,
                            p.linkedUserId ? 'Linked' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {editingPlayerId === p.id ? (
                    <button
                      type="button"
                      onClick={() => saveEditedPlayer(teamSide, p.id)}
                      className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlayerId(p.id);
                        setEditingName(p.name);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded cursor-pointer"
                      title="Edit name"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setCaptainId(p.id)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                      captainId === p.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-100 dark:hover:bg-amber-950/40'
                    }`}
                    title="Make Captain"
                  >
                    <Crown className="w-3 h-3" />
                    <span>{captainId === p.id ? 'C' : 'Set C'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => removePlayer(teamSide, p.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded cursor-pointer"
                    title="Delete player"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-emerald-200/80 dark:border-emerald-950/80 pb-4">
        <div className="flex items-center gap-3">
          {step === 'players' && (
            <button
              onClick={() => setStep('config')}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0E1B24] border border-emerald-200 dark:border-emerald-950 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
              title="Back to Match Config"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="font-scoreboard text-3xl font-extrabold uppercase text-slate-900 dark:text-slate-100 tracking-tight">
              Create Match
            </h1>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              {step === 'config' ? 'Step 1 of 2 · Match & Team Setup' : 'Step 2 of 2 · Squad Lineups & Captains'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setView('home')}
          className="min-h-[40px] px-3 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {validationError && (
        <div
          id="create-match-error-alert"
          className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm rounded-xl flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* STEP 1: CONFIG */}
      {step === 'config' && (
        <form onSubmit={handleConfigSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Teams & Schedule */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Participating Teams</span>
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                      Team A Name
                    </label>
                    <div className="flex items-center gap-3">
                      <TeamCrest name={teamAName || 'TA'} side="teamA" size="sm" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Thunder Warriors"
                        value={teamAName}
                        onChange={(e) => setTeamAName(e.target.value)}
                        className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-emerald-50/30 dark:bg-[#071117] text-slate-900 dark:text-slate-100 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1.5">
                      Team B Name
                    </label>
                    <div className="flex items-center gap-3">
                      <TeamCrest name={teamBName || 'TB'} side="teamB" size="sm" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Royal Strikers"
                        value={teamBName}
                        onChange={(e) => setTeamBName(e.target.value)}
                        className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-sky-50/30 dark:bg-[#071117] text-slate-900 dark:text-slate-100 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Optional Fixture Details</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Match Date
                    </label>
                    <input
                      type="date"
                      value={matchDate}
                      onChange={(e) => setMatchDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#071117] text-slate-900 dark:text-slate-100 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Tournament / Series
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Weekend Cup 2026"
                      value={tournamentName}
                      onChange={(e) => setTournamentName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#071117] text-slate-900 dark:text-slate-100 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Format & Squad Rules */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-5 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Overs & Squad Rules</span>
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Overs Per Innings
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[5, 10, 20, -1].map((ov) => (
                      <button
                        key={ov}
                        type="button"
                        onClick={() => setOversFormat(ov)}
                        className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          oversFormat === ov
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                        }`}
                      >
                        {ov === -1 ? 'Custom' : `${ov} Overs`}
                      </button>
                    ))}
                  </div>

                  {oversFormat === -1 && (
                    <div className="mt-3">
                      <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        Custom Overs (1–50)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={customOvers}
                        onChange={(e) => setCustomOvers(e.target.value)}
                        className="w-32 min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#071117] text-slate-900 dark:text-slate-100 text-sm font-bold font-mono tabular-nums"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Players Per Team
                    </label>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {targetPlayersCount} players · {targetPlayersCount - 1} wickets all out
                    </span>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {[2, 4, 6, 8, 11, 15, -1].map((pCount) => (
                      <button
                        key={pCount}
                        type="button"
                        onClick={() => {
                          setPlayersFormat(pCount);
                          if (pCount !== -1) {
                            setCustomPlayers(String(pCount));
                          }
                        }}
                        className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer text-center ${
                          (pCount === -1 && playersFormat === -1) ||
                          (pCount !== -1 && playersFormat === pCount)
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                        }`}
                      >
                        {pCount === -1 ? 'Custom' : `${pCount}P`}
                      </button>
                    ))}
                  </div>

                  {playersFormat === -1 && (
                    <div className="mt-3 p-3 bg-emerald-50/50 dark:bg-[#071117] rounded-xl border border-emerald-200/70 dark:border-emerald-950 flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCustomPlayers(String(Math.max(2, targetPlayersCount - 1)))}
                          className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white font-bold flex items-center justify-center hover:bg-slate-300 cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="2"
                          max="30"
                          value={customPlayers}
                          onChange={(e) => setCustomPlayers(e.target.value)}
                          className="w-20 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0E1B24] text-slate-900 dark:text-white text-sm font-bold text-center font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => setCustomPlayers(String(Math.min(30, targetPlayersCount + 1)))}
                          className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white font-bold flex items-center justify-center hover:bg-slate-300 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex-1">
                        {targetPlayersCount - 1} wickets required to bowl out an innings.
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md"
              >
                <span>Proceed to Squad Lineups</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      )}

      {/* STEP 2: PLAYERS & CAPTAINS */}
      {step === 'players' && (
        <div className="space-y-6">
          {/* Squad Size Control Bar */}
          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-4 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  Squad Size: {targetPlayersCount} Players per Team
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {targetPlayersCount - 1} wickets required for All Out
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.max(2, targetPlayersCount - 1);
                    setPlayersFormat(-1);
                    setCustomPlayers(String(next));
                  }}
                  disabled={targetPlayersCount <= 2}
                  className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg font-bold disabled:opacity-30 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min="2"
                  max="30"
                  value={targetPlayersCount}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) {
                      setPlayersFormat(-1);
                      setCustomPlayers(String(Math.max(2, Math.min(30, val))));
                    }
                  }}
                  className="w-12 text-center text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white bg-transparent outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(30, targetPlayersCount + 1);
                    setPlayersFormat(-1);
                    setCustomPlayers(String(next));
                  }}
                  disabled={targetPlayersCount >= 30}
                  className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg font-bold disabled:opacity-30 cursor-pointer"
                >
                  +
                </button>
              </div>

              <div className="flex items-center gap-1">
                {[2, 4, 6, 8, 11, 15].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setPlayersFormat(num);
                      setCustomPlayers(String(num));
                    }}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      targetPlayersCount === num
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {renderTeamRoster('A')}
            {renderTeamRoster('B')}
          </div>

          <button
            type="button"
            onClick={handleStartMatch}
            className="w-full min-h-[48px] py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md"
          >
            <span>Confirm Teams & Proceed to Toss</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
