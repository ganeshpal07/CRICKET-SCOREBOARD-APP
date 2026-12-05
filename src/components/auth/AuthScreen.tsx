import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import {
  Shield,
  UserPlus,
  LogIn,
  AlertCircle,
  ArrowRight,
  User,
  Trash2,
  Sun,
  Moon,
  AlertTriangle,
  Crosshair,
  Award,
  Layers,
  Target,
} from 'lucide-react';
import { UserProfile } from '../../types/cricket';
import { Modal } from '../common/Modal';
import { CricketAppLogo, stadiumHeroImg } from '../common/CricketLogo';

export const AuthScreen: React.FC = () => {
  const {
    allUsers,
    createNewUser,
    loginUser,
    switchUser,
    deleteUserProfileById,
    settings,
    updateTheme,
  } = useMatch();

  const validExistingUsers = allUsers.filter(
    (u) => u.id !== 'usr_default_scorer' && u.name?.trim().toLowerCase() !== 'scorer'
  );

  const [activeTab, setActiveTab] = useState<'REGISTER' | 'LOGIN'>(() => {
    return allUsers.length > 0 ? 'LOGIN' : 'REGISTER';
  });
  const hasUserChangedTabRef = React.useRef(false);

  React.useEffect(() => {
    if (!hasUserChangedTabRef.current) {
      setActiveTab(validExistingUsers.length > 0 ? 'LOGIN' : 'REGISTER');
    }
  }, [validExistingUsers.length]);

  const [username, setUsername] = useState('');
  const [battingStyle, setBattingStyle] = useState<'RIGHT_HAND' | 'LEFT_HAND'>('RIGHT_HAND');
  const [bowlingStyle, setBowlingStyle] = useState<
    | 'RIGHT_ARM_FAST'
    | 'RIGHT_ARM_MEDIUM'
    | 'RIGHT_ARM_SPIN'
    | 'LEFT_ARM_FAST'
    | 'LEFT_ARM_SPIN'
    | 'NONE'
  >('RIGHT_ARM_MEDIUM');
  const [role, setRole] = useState<'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKET_KEEPER'>(
    'ALL_ROUNDER'
  );

  const [loginInput, setLoginInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userToDelete, setUserToDelete] = useState<{ id: string; name: string } | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const clean = username.trim();
    if (!clean) {
      setErrorMessage('Username cannot be empty. Please enter your username.');
      return;
    }

    if (clean.length < 2) {
      setErrorMessage('Username must be at least 2 characters long.');
      return;
    }

    const isDuplicate = validExistingUsers.some(
      (u) => u.name.trim().toLowerCase() === clean.toLowerCase()
    );

    if (isDuplicate) {
      setErrorMessage('Username already exists. Please write a different username.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createNewUser(clean, {
        battingStyle,
        bowlingStyle,
        role,
        isVerified: true,
      });

      if (!res.success) {
        setErrorMessage(
          res.error || 'Username already exists. Please write a different username.'
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create verified user account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const clean = loginInput.trim();
    if (!clean) {
      setErrorMessage('Please enter your verified username.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await loginUser(clean);
      if (!res.success) {
        setErrorMessage(
          res.error ||
            'No verified account found with this username. Please write a registered username or create a new account.'
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickSelectUser = async (user: UserProfile) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await switchUser(user);
    } catch (_) {
      setErrorMessage('Failed to sign in to selected account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF7F3] dark:bg-[#071117] text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-150">
      {/* Top Bar */}
      <header className="w-full border-b border-emerald-700/50 dark:border-emerald-950 bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#0F766E] dark:from-[#09181A] dark:via-[#0D2126] dark:to-[#0A1922] text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CricketAppLogo size="sm" />
            <div className="flex flex-col leading-none">
              <span className="font-scoreboard text-xl font-extrabold uppercase tracking-wide text-white">
                Cricket Scorer
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-300 mt-0.5">
                Stadium Live Desk
              </span>
            </div>
          </div>

          <button
            id="auth-theme-toggle-btn"
            type="button"
            onClick={() => updateTheme(settings.theme === 'dark' ? 'light' : 'dark')}
            className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer"
          >
            {settings.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-300" />
                <span>Day Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-amber-200" />
                <span>Night Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Split Grid */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 lg:py-10 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Stadium Floodlight Showcase */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#0F766E] text-white p-6 sm:p-7 shadow-xl border border-emerald-500/30 flex-1 flex flex-col justify-between min-h-[260px]">
            {!heroImgFailed && (
              <img
                src={stadiumHeroImg}
                alt="Cricket stadium floodlights over striped emerald pitch"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#03251E]/95 via-[#064E3B]/80 to-[#042F2E]/75" />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <CricketAppLogo size="lg" />
              <div className="text-right">
                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  Match Broadcast
                </div>
                <div className="text-xs font-medium text-emerald-100 tabular-nums">
                  {allUsers.length} / 40 verified scorers
                </div>
              </div>
            </div>

            <div className="relative z-10 space-y-2.5 mt-8">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Live Scoring · Full Scorecard · Career Stats
              </div>
              <h1 className="font-scoreboard text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-[1.0] [text-wrap:balance]">
                Official Ball-by-Ball Match Desk
              </h1>
              <p className="text-sm text-emerald-50/90 leading-relaxed max-w-md">
                Sign in or register your cricket profile to host matches, flip the toss, and broadcast live ball-by-ball scorecards across every device.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 p-5 space-y-3.5 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Instant Match Recovery
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Every delivery saves immediately locally and syncs safely to cloud storage.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Complete MCC Rules Engine
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Free hits, wides, no-balls, byes, super overs, and strike rotation automated.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Player Career Statistics
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Track runs, strike rates, wickets, boundaries, and Player of the Match honors.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Account Access Panel */}
        <div className="lg:col-span-7 space-y-4 flex flex-col justify-center">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border border-emerald-200 dark:border-emerald-950 rounded-2xl bg-white dark:bg-[#0E1B24] p-1.5 shadow-xs">
            <button
              id="tab-register-btn"
              type="button"
              onClick={() => {
                hasUserChangedTabRef.current = true;
                setActiveTab('REGISTER');
                setErrorMessage(null);
              }}
              className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'REGISTER'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Account</span>
            </button>

            <button
              id="tab-login-btn"
              type="button"
              onClick={() => {
                hasUserChangedTabRef.current = true;
                setActiveTab('LOGIN');
                setErrorMessage(null);
              }}
              className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'LOGIN'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>
                Sign In{validExistingUsers.length > 0 ? ` (${validExistingUsers.length})` : ''}
              </span>
            </button>
          </div>

          {errorMessage && (
            <div
              id="auth-error-banner"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/80 text-rose-800 dark:text-rose-200 flex items-start gap-3"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm font-medium flex-1">
                <span>{errorMessage}</span>
                {errorMessage.includes('Username already exists') && (
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        hasUserChangedTabRef.current = true;
                        setActiveTab('LOGIN');
                        setLoginInput(username.trim());
                        setErrorMessage(null);
                      }}
                      className="text-xs font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer"
                    >
                      Sign In as "{username.trim()}" instead
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-[#0E1B24] rounded-2xl border border-emerald-200/80 dark:border-emerald-950/80 p-5 sm:p-7 shadow-sm">
            {activeTab === 'REGISTER' ? (
              <form onSubmit={handleRegister} className="space-y-5">
                {allUsers.length >= 40 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Account Limit Reached (40 / 40)</div>
                      <p className="mt-0.5">
                        Sign in to an existing account or remove an unused profile.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="input-username"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Username <span className="text-rose-600 dark:text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600 dark:text-emerald-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="input-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="e.g. Virat_Scorer"
                      className="w-full pl-10 pr-4 py-3 bg-emerald-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Player Role
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { key: 'ALL_ROUNDER', label: 'All-Rounder', Icon: Layers },
                      { key: 'BATSMAN', label: 'Batsman', Icon: Award },
                      { key: 'BOWLER', label: 'Bowler', Icon: Crosshair },
                      { key: 'WICKET_KEEPER', label: 'Keeper-Bat', Icon: Shield },
                    ].map(({ key, label, Icon }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRole(key as any)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          role === key
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                            : 'bg-slate-50 dark:bg-[#071117] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="select-batting-style"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Batting Style
                    </label>
                    <select
                      id="select-batting-style"
                      value={battingStyle}
                      onChange={(e) => setBattingStyle(e.target.value as any)}
                      className="w-full px-3 py-2.5 bg-emerald-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="RIGHT_HAND">Right-Hand Bat</option>
                      <option value="LEFT_HAND">Left-Hand Bat</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="select-bowling-style"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Bowling Style
                    </label>
                    <select
                      id="select-bowling-style"
                      value={bowlingStyle}
                      onChange={(e) => setBowlingStyle(e.target.value as any)}
                      className="w-full px-3 py-2.5 bg-emerald-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="RIGHT_ARM_MEDIUM">Right-Arm Medium</option>
                      <option value="RIGHT_ARM_FAST">Right-Arm Fast</option>
                      <option value="RIGHT_ARM_SPIN">Right-Arm Spin</option>
                      <option value="LEFT_ARM_FAST">Left-Arm Fast</option>
                      <option value="LEFT_ARM_SPIN">Left-Arm Spin</option>
                      <option value="NONE">None (Pure Batsman)</option>
                    </select>
                  </div>
                </div>

                <button
                  id="submit-create-account-btn"
                  type="submit"
                  disabled={isSubmitting || allUsers.length >= 40}
                  className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-900/15 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Create Account & Enter</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                {validExistingUsers.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      <span>Saved Accounts ({validExistingUsers.length})</span>
                    </div>

                    <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-emerald-200/70 dark:border-emerald-950 rounded-xl max-h-64 overflow-y-auto">
                      {validExistingUsers.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between px-3.5 py-2.5 bg-emerald-50/30 dark:bg-[#071117]/60 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/30 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs">
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 truncate">
                              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {u.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {u.battingStyle === 'LEFT_HAND' ? 'Left-Hand Bat' : 'Right-Hand Bat'} ·{' '}
                                {u.bowlingStyle?.replace(/_/g, ' ') || 'Right-Arm'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              id={`delete-account-btn-${u.id}`}
                              type="button"
                              onClick={() => setUserToDelete({ id: u.id, name: u.name })}
                              title="Delete profile"
                              className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <button
                              id={`quick-login-${u.id}`}
                              type="button"
                              onClick={() => handleQuickSelectUser(u)}
                              disabled={isSubmitting}
                              className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                            >
                              <span>Sign In</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                      <span className="flex-shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Or enter username
                      </span>
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-3 text-slate-500 text-xs">
                    No saved profiles on this device yet.
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Registered Username
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600 dark:text-emerald-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        id="login-username-input"
                        type="text"
                        required
                        value={loginInput}
                        onChange={(e) => {
                          setLoginInput(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        placeholder="Enter username"
                        className="w-full pl-10 pr-4 py-3 bg-emerald-50/40 dark:bg-[#071117] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>

                  <button
                    id="submit-login-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-900/15 cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>

      <div className="h-4" />

      <Modal
        id="auth-delete-profile-modal"
        isOpen={Boolean(userToDelete)}
        onClose={() => setUserToDelete(null)}
        title="Delete Profile"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Permanently delete "{userToDelete?.name}"?</p>
              <p className="mt-1">This profile will be removed from all connected devices.</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserToDelete(null)}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="confirm-auth-delete-btn"
              onClick={async () => {
                if (!userToDelete) return;
                const targetId = userToDelete.id;
                setUserToDelete(null);
                await deleteUserProfileById(targetId);
              }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              Delete Profile
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
