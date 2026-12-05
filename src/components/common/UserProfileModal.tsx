import React, { useState } from 'react';
import { Modal } from './Modal';
import { useMatch } from '../../context/MatchContext';
import { User, Shield, Key, Copy, Check, Plus, Users, UserCheck, Trash2, AlertTriangle } from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    currentUser,
    allUsers,
    switchUser,
    createNewUser,
    updateCurrentUserName,
    deleteUserProfileById,
    deleteCurrentProfile,
    activeMatch,
    userRole,
    canScore,
    canManage,
    addScorer,
    removeScorer,
  } = useMatch();

  const [nameInput, setNameInput] = useState(currentUser?.name || 'Scorer');
  const [newUserNameInput, setNewUserNameInput] = useState('');
  const [newScorerIdInput, setNewScorerIdInput] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [modalUserError, setModalUserError] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<{ id: string; name: string } | null>(null);

  React.useEffect(() => {
    if (currentUser?.name) {
      setNameInput(currentUser.name);
    }
  }, [currentUser?.name]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) {
      updateCurrentUserName(nameInput.trim());
    }
  };

  const handleCreateAndSwitchUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newUserNameInput.trim();
    if (!clean) return;
    setModalUserError(null);
    const res = await createNewUser(clean);
    if (!res.success) {
      setModalUserError(res.error || 'Username already exists. Please write a different username.');
      return;
    }
    setNewUserNameInput('');
    setModalUserError(null);
    setIsAddingUser(false);
  };

  const copyToClipboard = (text: string, type: 'id' | 'code') => {
    navigator.clipboard.writeText(text);
    if (type === 'id') {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } else {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleAddScorer = (e: React.FormEvent) => {
    e.preventDefault();
    if (newScorerIdInput.trim()) {
      addScorer(newScorerIdInput.trim());
      setNewScorerIdInput('');
    }
  };

  return (
    <>
      <Modal
        id="user-profile-modal"
        isOpen={isOpen}
        onClose={onClose}
        title="User Profile & Match Roles"
        maxWidth="md"
      >
        <div className="space-y-6">
        {/* Current User Identity */}
        <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-lg shadow-sm">
                {(currentUser?.name || 'S').charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{currentUser?.name || 'Scorer'}</span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                    {userRole}
                  </span>
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                  <span>ID: {(currentUser?.id || '').substring(0, 12)}...</span>
                  <button
                    onClick={() => copyToClipboard(currentUser?.id || '', 'id')}
                    className="hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title="Copy full User ID"
                  >
                    {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Edit Name */}
          <form onSubmit={handleSaveName} className="flex gap-2 pt-1">
            <input
              type="text"
              id="user-profile-name-input"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your Display Name"
              className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              id="save-profile-name-btn"
              disabled={nameInput === (currentUser?.name || '') || !nameInput.trim()}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Update
            </button>
          </form>
        </div>

        {/* Active Match Role Details */}
        {activeMatch && (
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                Active Match Permissions
              </h3>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                Code: {activeMatch.shareCode || activeMatch.id.substring(0, 6).toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Can Score Balls</span>
                <span className={`font-bold ${canScore ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {canScore ? '✓ Allowed (Host / Scorer)' : '✗ Spectator Only'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Can Manage Match</span>
                <span className={`font-bold ${canManage ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {canManage ? '✓ Host Admin' : '✗ Non-Host'}
                </span>
              </div>
            </div>

            {/* If Host, allow assigning additional scorers */}
            {canManage && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Assign Additional Scorer by User ID:
                </label>
                <form onSubmit={handleAddScorer} className="flex gap-2">
                  <input
                    type="text"
                    value={newScorerIdInput}
                    onChange={(e) => setNewScorerIdInput(e.target.value)}
                    placeholder="Paste collaborator's User ID..."
                    className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={!newScorerIdInput.trim()}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold disabled:opacity-40"
                  >
                    Add Scorer
                  </button>
                </form>

                {activeMatch.scorerUserIds && activeMatch.scorerUserIds.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-400">Current Scorers:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMatch.scorerUserIds.map((sid) => (
                        <span
                          key={sid}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 rounded-md text-[11px]"
                        >
                          <span>{sid.substring(0, 10)}...</span>
                          <button
                            onClick={() => removeScorer(sid)}
                            className="text-rose-500 hover:text-rose-700 font-bold ml-1"
                            title="Remove scorer role"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Switch / Test Different User Profiles */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Switch Profile / Test Multi-User
            </h3>
            <button
              onClick={() => {
                setModalUserError(null);
                setIsAddingUser(!isAddingUser);
              }}
              className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>New Profile</span>
            </button>
          </div>

          {modalUserError && (
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-500 font-semibold">
              {modalUserError}
            </div>
          )}

          {isAddingUser && (
            <form onSubmit={handleCreateAndSwitchUser} className="flex gap-2 p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
              <input
                type="text"
                value={newUserNameInput}
                onChange={(e) => setNewUserNameInput(e.target.value)}
                placeholder="e.g. Scorer 2 or Spectator Bob"
                className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <button
                type="submit"
                disabled={!newUserNameInput.trim()}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold disabled:opacity-40"
              >
                Create & Switch
              </button>
            </form>
          )}

          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {allUsers.map((u) => {
              const isCurrent = currentUser && u.id === currentUser.id;
              return (
                <div
                  key={u.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition-colors ${
                    isCurrent
                      ? 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-[10px]">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {u.name}
                      </span>
                      {isCurrent && (
                        <span className="ml-1.5 text-[10px] text-emerald-600 font-bold">
                          (Current)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isCurrent && (
                      <button
                        onClick={() => switchUser(u.id, u.name)}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-300 rounded-lg font-semibold transition-colors cursor-pointer"
                      >
                        Switch
                      </button>
                    )}
                    <button
                      onClick={() => setUserToDelete({ id: u.id, name: u.name })}
                      title="Delete profile created by mistake"
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Current profile quick deletion option */}
        {currentUser && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500">Created profile by mistake?</span>
            <button
              type="button"
              id="modal-delete-current-profile-btn"
              onClick={() => setUserToDelete({ id: currentUser.id, name: currentUser.name })}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete this Profile</span>
            </button>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>

    {/* Delete Confirmation Modal */}
    <Modal
      id="modal-confirm-delete-user"
      isOpen={Boolean(userToDelete)}
      onClose={() => setUserToDelete(null)}
      title="Delete User Profile"
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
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
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            id="modal-confirm-delete-btn"
            onClick={async () => {
              if (!userToDelete) return;
              const targetId = userToDelete.id;
              setUserToDelete(null);
              if (currentUser && targetId === currentUser.id) {
                await deleteCurrentProfile();
                onClose();
              } else {
                await deleteUserProfileById(targetId);
              }
            }}
            className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 cursor-pointer"
          >
            Yes, Delete
          </button>
        </div>
      </div>
    </Modal>
  </>
);
};
