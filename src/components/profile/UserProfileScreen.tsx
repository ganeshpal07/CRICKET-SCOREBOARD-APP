import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import {
  Award,
  Zap,
  Target,
  Plus,
  Check,
  Edit2,
  Users,
  Activity,
  Calendar,
  LogOut,
  AlertCircle,
  Trash2,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Crosshair,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { TeamCrest } from '../common/CricketLogo';

export const UserProfileScreen: React.FC = () => {
  const {
    currentUser,
    currentUserStats,
    allUsers,
    switchUser,
    createNewUser,
    logout,
    updateCurrentUserProfile,
    deleteCurrentProfile,
    deleteUserProfileById,
    clearCurrentUserStats,
    eraseAllAppData,
    completedMatches,
    setSelectedScorecardMatch,
    setView,
  } = useMatch();

  const [isEditing, setIsEditing] = useState(false);
  const [showNewUserModal, setShowNewUserModal] = useState(false);
  const [newUserError, setNewUserError] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<{ id: string; name: string } | null>(null);
  const [showEraseAllModal, setShowEraseAllModal] = useState(false);
  const [showClearStatsModal, setShowClearStatsModal] = useState(false);
  const [isClearingStats, setIsClearingStats] = useState(false);
  const [clearStatsFeedback, setClearStatsFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [name, setName] = useState(currentUser?.name || 'Scorer');
  const [battingStyle, setBattingStyle] = useState(currentUser?.battingStyle || 'RIGHT_HAND');
  const [bowlingStyle, setBowlingStyle] = useState(
    currentUser?.bowlingStyle || 'RIGHT_ARM_MEDIUM'
  );
  const [avatar, setAvatar] = useState(currentUser?.avatar || '');

  React.useEffect(() => {
    if (!isEditing && currentUser) {
      setName(currentUser.name || 'Scorer');
      setBattingStyle(currentUser.battingStyle || 'RIGHT_HAND');
      setBowlingStyle(currentUser.bowlingStyle || 'RIGHT_ARM_MEDIUM');
      setAvatar(currentUser.avatar || '');
    }
  }, [currentUser, isEditing]);

  const [newUserName, setNewUserName] = useState('');
  const [newBattingStyle, setNewBattingStyle] = useState<'RIGHT_HAND' | 'LEFT_HAND'>(
    'RIGHT_HAND'
  );
  const [newBowlingStyle, setNewBowlingStyle] = useState<
    | 'RIGHT_ARM_FAST'
    | 'RIGHT_ARM_MEDIUM'
    | 'RIGHT_ARM_SPIN'
    | 'LEFT_ARM_FAST'
    | 'LEFT_ARM_SPIN'
    | 'NONE'
  >('RIGHT_ARM_MEDIUM');

  if (!currentUser) {
    return (
      <div className="w-full max-w-md mx-auto my-12 p-8 text-center bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs">
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Please log in to view profile details.
        </p>
        <button
          onClick={() => setView('home')}
          className="min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await updateCurrentUserProfile({
      name: name.trim(),
      battingStyle,
      bowlingStyle,
      avatar: avatar.trim() || undefined,
    });
    setIsEditing(false);
  };

  const handleCreateNewUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newUserName.trim();
    if (!clean) return;
    setNewUserError(null);
    const res = await createNewUser(clean, {
      battingStyle: newBattingStyle,
      bowlingStyle: newBowlingStyle,
    });
    if (!res.success) {
      setNewUserError(
        res.error || 'Username already exists. Please write a different username.'
      );
      return;
    }
    setNewUserName('');
    setNewUserError(null);
    setShowNewUserModal(false);
  };

  const stats = currentUserStats;

  const currentUserId = currentUser?.id || '';
  const currentUserName = (currentUser?.name || '').trim().toLowerCase();

  const userMatches = completedMatches.filter((m) => {
    if (!m) return false;
    const inA = m.teams?.teamA?.players?.some(
      (p) =>
        p.linkedUserId === currentUserId ||
        (currentUserName && p.name?.trim().toLowerCase() === currentUserName)
    );
    const inB = m.teams?.teamB?.players?.some(
      (p) =>
        p.linkedUserId === currentUserId ||
        (currentUserName && p.name?.trim().toLowerCase() === currentUserName)
    );
    const wasHost = m.hostUserId === currentUserId;
    return inA || inB || wasHost;
  });

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-[#0E1B24] rounded-2xl p-6 border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 ring-2 ring-amber-400/70 shadow-md shadow-emerald-950/25 text-white flex items-center justify-center font-scoreboard font-bold text-3xl shrink-0">
            {(currentUser?.name || 'S').charAt(0).toUpperCase()}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {currentUser?.name || 'Scorer'}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setName(currentUser?.name || 'Scorer');
                  setBattingStyle(currentUser?.battingStyle || 'RIGHT_HAND');
                  setBowlingStyle(currentUser?.bowlingStyle || 'RIGHT_ARM_MEDIUM');
                  setIsEditing(!isEditing);
                }}
                className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg cursor-pointer transition-colors"
                title="Edit Profile Details"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {currentUser.battingStyle === 'LEFT_HAND' ? 'Left-Hand Bat' : 'Right-Hand Bat'} ·{' '}
              {currentUser.bowlingStyle?.replace(/_/g, ' ') || 'Right Arm Medium'} · Verified Account
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full lg:w-auto">
          <select
            value={currentUser.id}
            onChange={(e) => switchUser(e.target.value)}
            className="flex-1 lg:w-48 min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            {allUsers.map((u) => (
              <option key={u.id} value={u.id}>
                Switch: {u.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setNewUserError(null);
              setShowNewUserModal(true);
            }}
            className="min-h-[40px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add User</span>
          </button>

          <button
            type="button"
            id="delete-current-profile-top-btn"
            onClick={() => setUserToDelete({ id: currentUser.id, name: currentUser.name })}
            title="Delete this profile created by mistake"
            className="min-h-[40px] px-3.5 py-2 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Profile</span>
          </button>

          <button
            type="button"
            onClick={logout}
            title="Log Out of this account"
            className="min-h-[40px] px-3.5 py-2 bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* Edit Profile Form */}
      {isEditing && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 space-y-4 shadow-xs"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Edit Profile Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Player / User Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Batting Style
              </label>
              <select
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value as any)}
                className="w-full min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="RIGHT_HAND">Right-Hand Bat</option>
                <option value="LEFT_HAND">Left-Hand Bat</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Bowling Style
              </label>
              <select
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value as any)}
                className="w-full min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="RIGHT_ARM_FAST">Right Arm Fast</option>
                <option value="RIGHT_ARM_MEDIUM">Right Arm Medium</option>
                <option value="RIGHT_ARM_SPIN">Right Arm Spin</option>
                <option value="LEFT_ARM_FAST">Left Arm Fast</option>
                <option value="LEFT_ARM_SPIN">Left Arm Spin</option>
                <option value="NONE">Non-Bowler</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      )}

      {/* Career Stats Section Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Career Statistics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aggregated batting, bowling, and fielding totals across completed fixtures
          </p>
        </div>

        <button
          type="button"
          id="clear-user-stats-top-btn"
          onClick={() => {
            setClearStatsFeedback(null);
            setShowClearStatsModal(true);
          }}
          className="min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#0E1B24] hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-700 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 border border-emerald-200/80 dark:border-emerald-950/80 hover:border-rose-300 dark:hover:border-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Clear My Stats</span>
        </button>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#0E1B24] p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold mb-1">
            <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Matches Played</span>
          </div>
          <div className="font-scoreboard text-4xl font-bold text-emerald-700 dark:text-emerald-300">
            {stats?.matchesPlayed || 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {stats?.matchesWon || 0} won · {stats?.matchesLost || 0} lost
          </div>
        </div>

        <div className="bg-white dark:bg-[#0E1B24] p-4 rounded-2xl border border-sky-200/80 dark:border-sky-900/70 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold mb-1">
            <Zap className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Career Runs</span>
          </div>
          <div className="font-scoreboard text-4xl font-bold text-sky-700 dark:text-sky-300">
            {stats?.totalRuns || 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            HS {stats?.highestScore || 0} · Avg {stats?.battingAverage || '0.00'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0E1B24] p-4 rounded-2xl border border-rose-200/80 dark:border-rose-900/70 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold mb-1">
            <Target className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Career Wickets</span>
          </div>
          <div className="font-scoreboard text-4xl font-bold text-rose-600 dark:text-rose-400">
            {stats?.totalWickets || 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            Best {stats?.bestBowlingFigures || '-'} · Econ {stats?.economyRate || '0.00'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0E1B24] p-4 rounded-2xl border border-amber-200/80 dark:border-amber-900/70 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold mb-1">
            <Award className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>Player of Match</span>
          </div>
          <div className="font-scoreboard text-4xl font-bold text-amber-600 dark:text-amber-400">
            {stats?.manOfTheMatchCount || 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Match awards
          </div>
        </div>
      </div>

      {/* Batting vs Bowling Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-950/80 pb-3">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Batting Record</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-semibold">
              {stats?.inningsBatted || 0} Innings
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Strike Rate', value: stats?.strikeRate || '0.00', cls: 'text-slate-900 dark:text-white' },
              { label: 'Fifties', value: stats?.fifties || 0, cls: 'text-emerald-700 dark:text-emerald-300' },
              { label: 'Hundreds', value: stats?.hundreds || 0, cls: 'text-emerald-700 dark:text-emerald-300' },
              { label: 'Fours', value: stats?.fours || 0, cls: 'text-sky-600 dark:text-sky-400' },
              { label: 'Sixes', value: stats?.sixes || 0, cls: 'text-amber-600 dark:text-amber-400' },
              { label: 'Balls Faced', value: stats?.ballsFaced || 0, cls: 'text-slate-900 dark:text-white' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 bg-emerald-50/40 dark:bg-[#071117] rounded-xl border border-emerald-100 dark:border-emerald-950/80"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {item.label}
                </span>
                <span className={`text-lg font-bold font-mono tabular-nums ${item.cls}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-950/80 pb-3">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Bowling & Fielding Record</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
              {stats?.oversBowled || '0.0'} Overs
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Economy', value: stats?.economyRate || '0.00', cls: 'text-slate-900 dark:text-white' },
              { label: 'Maidens', value: stats?.maidens || 0, cls: 'text-sky-600 dark:text-sky-400' },
              { label: '5-Wkt Hauls', value: stats?.fiveWicketsHaul || 0, cls: 'text-rose-600 dark:text-rose-400' },
              { label: 'Catches', value: stats?.catches || 0, cls: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Run Outs', value: stats?.runOuts || 0, cls: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Stumpings', value: stats?.stumpings || 0, cls: 'text-emerald-600 dark:text-emerald-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 bg-emerald-50/40 dark:bg-[#071117] rounded-xl border border-emerald-100 dark:border-emerald-950/80"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {item.label}
                </span>
                <span className={`text-lg font-bold font-mono tabular-nums ${item.cls}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Grid: Player Match History & Verified Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Matches Featuring Current User */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-3">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2 border-b border-emerald-100 dark:border-emerald-950/80 pb-3">
            <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              Matches for {currentUser?.name || 'Player'} ({userMatches.length})
            </span>
          </h2>

          {userMatches.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No completed matches linked to this profile yet.
            </p>
          ) : (
            <div className="divide-y divide-emerald-100 dark:divide-emerald-950/80 max-h-64 overflow-y-auto pr-1">
              {userMatches.slice(0, 10).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedScorecardMatch(m);
                    setView('scorecard');
                  }}
                  className="w-full py-2.5 text-left flex items-center justify-between gap-2.5 hover:bg-emerald-50/50 dark:hover:bg-[#071117] px-1.5 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex -space-x-1.5 shrink-0">
                      <TeamCrest name={m?.teams?.teamA?.name || 'Team A'} side="teamA" size="xs" />
                      <TeamCrest name={m?.teams?.teamB?.name || 'Team B'} side="teamB" size="xs" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {m?.teams?.teamA?.name || 'Team A'} vs {m?.teams?.teamB?.name || 'Team B'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {m.result?.summary || 'Completed'}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                    Scorecard
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Account & Profile Management */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0E1B24] p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Verified Accounts ({allUsers.length} / 40)</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Up to 40 verified profiles can be stored. Delete unwanted profiles anytime.
              </p>
            </div>

            <span
              className={`text-xs font-semibold tabular-nums ${
                allUsers.length >= 40
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {allUsers.length >= 40 ? 'Limit Reached (40/40)' : `${40 - allUsers.length} slots remaining`}
            </span>
          </div>

          {/* Capacity Bar */}
          <div className="w-full bg-emerald-100 dark:bg-emerald-950/60 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                allUsers.length >= 40 ? 'bg-rose-600' : 'bg-emerald-600 dark:bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, (allUsers.length / 40) * 100)}%` }}
            />
          </div>

          {/* Registered Profiles List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
            {allUsers.map((u) => {
              const isCurrent = u.id === currentUser.id;
              return (
                <div
                  key={u.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/25'
                      : 'border-emerald-100 dark:border-emerald-950/80 bg-emerald-50/30 dark:bg-[#071117]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
                      }`}
                    >
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 truncate">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {u.name}
                        {isCurrent && (
                          <span className="ml-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            · Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                        {u.id.substring(0, 8)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => switchUser(u.id)}
                        className="min-h-[30px] px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 rounded-lg text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 transition-colors cursor-pointer"
                      >
                        Switch
                      </button>
                    )}
                    <button
                      type="button"
                      id={`delete-user-${u.id}-btn`}
                      onClick={() => setUserToDelete({ id: u.id, name: u.name })}
                      title="Delete profile"
                      className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Maintenance Actions */}
          <div className="pt-3 border-t border-emerald-100 dark:border-emerald-950/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Clear Personal Career Stats · {currentUser?.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Reset batting, bowling and fielding totals to 0 while keeping scorecards intact.
              </div>
            </div>
            <button
              type="button"
              id="clear-stats-danger-btn"
              onClick={() => {
                setClearStatsFeedback(null);
                setShowClearStatsModal(true);
              }}
              className="min-h-[38px] px-3.5 py-2 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Career Stats</span>
            </button>
          </div>

          <div className="pt-3 border-t border-emerald-100 dark:border-emerald-950/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Fresh Start / Data Reset
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Erase all match histories, custom profiles, and start fresh.
              </div>
            </div>
            <button
              type="button"
              id="erase-all-data-open-btn"
              onClick={() => setShowEraseAllModal(true)}
              className="min-h-[38px] px-3.5 py-2 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Erase All App Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Profile Confirmation Modal */}
      <Modal
        id="confirm-delete-profile-modal"
        isOpen={Boolean(userToDelete)}
        onClose={() => setUserToDelete(null)}
        title="Delete User Profile"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Delete profile created by mistake?</p>
              <p className="mt-1">
                Are you sure you want to permanently delete profile <strong>"{userToDelete?.name}"</strong>?
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserToDelete(null)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="confirm-delete-profile-btn"
              onClick={async () => {
                if (!userToDelete) return;
                const targetId = userToDelete.id;
                setUserToDelete(null);
                if (currentUser && targetId === currentUser.id) {
                  await deleteCurrentProfile();
                } else {
                  await deleteUserProfileById(targetId);
                }
              }}
              className="min-h-[40px] px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              Yes, Delete Profile
            </button>
          </div>
        </div>
      </Modal>

      {/* Erase All App Data Modal */}
      <Modal
        id="confirm-erase-all-data-modal"
        isOpen={showEraseAllModal}
        onClose={() => setShowEraseAllModal(false)}
        title="Erase All App Data"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Erase all user data & start fresh?</p>
              <p className="mt-1">
                This will wipe all accounts, matches, teams, and tournament records. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowEraseAllModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="confirm-erase-all-btn"
              onClick={async () => {
                setShowEraseAllModal(false);
                await eraseAllAppData();
              }}
              className="min-h-[40px] px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              Erase Everything & Reset
            </button>
          </div>
        </div>
      </Modal>

      {/* Clear Career Stats Modal */}
      <Modal
        id="confirm-clear-stats-modal"
        isOpen={showClearStatsModal}
        onClose={() => !isClearingStats && setShowClearStatsModal(false)}
        title="Clear Career Statistics"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-200 text-xs flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sm">Clear stats for {currentUser?.name}?</p>
              <p className="leading-relaxed">
                Resets career runs, wickets, high score, strike rate, catches, and player-of-the-match awards to zero.
              </p>
              <p className="text-[11px] opacity-85">
                Previous match scorecards remain preserved in Match History.
              </p>
            </div>
          </div>

          {clearStatsFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                clearStatsFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              }`}
            >
              {clearStatsFeedback.type === 'success' ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{clearStatsFeedback.message}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isClearingStats}
              onClick={() => {
                setShowClearStatsModal(false);
                setClearStatsFeedback(null);
              }}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              id="confirm-clear-stats-btn"
              disabled={isClearingStats}
              onClick={async () => {
                setIsClearingStats(true);
                setClearStatsFeedback(null);
                const res = await clearCurrentUserStats();
                setIsClearingStats(false);
                if (res.success) {
                  setClearStatsFeedback({
                    type: 'success',
                    message: 'Career stats cleared successfully.',
                  });
                  setTimeout(() => {
                    setShowClearStatsModal(false);
                    setClearStatsFeedback(null);
                  }, 1000);
                } else {
                  setClearStatsFeedback({
                    type: 'error',
                    message: res.error || 'Failed to clear stats.',
                  });
                }
              }}
              className="min-h-[40px] px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              {isClearingStats ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Clearing...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Yes, Clear Stats</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Add User Profile Modal */}
      <Modal
        isOpen={showNewUserModal}
        onClose={() => setShowNewUserModal(false)}
        title="Create New User Profile"
        maxWidth="sm"
      >
        <form onSubmit={handleCreateNewUser} className="space-y-4">
          {newUserError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{newUserError}</span>
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Each user profile has isolated career stats, match history, and preferences:
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Alex Kumar"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Batting Style
            </label>
            <select
              value={newBattingStyle}
              onChange={(e) => setNewBattingStyle(e.target.value as any)}
              className="w-full min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
            >
              <option value="RIGHT_HAND">Right-Hand Bat</option>
              <option value="LEFT_HAND">Left-Hand Bat</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Bowling Style
            </label>
            <select
              value={newBowlingStyle}
              onChange={(e) => setNewBowlingStyle(e.target.value as any)}
              className="w-full min-h-[40px] px-3 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
            >
              <option value="RIGHT_ARM_FAST">Right Arm Fast</option>
              <option value="RIGHT_ARM_MEDIUM">Right Arm Medium</option>
              <option value="RIGHT_ARM_SPIN">Right Arm Spin</option>
              <option value="LEFT_ARM_FAST">Left Arm Fast</option>
              <option value="LEFT_ARM_SPIN">Left Arm Spin</option>
              <option value="NONE">Non-Bowler</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNewUserModal(false)}
              className="min-h-[40px] px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              Create & Switch Profile
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
