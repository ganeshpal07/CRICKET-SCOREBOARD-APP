import React, { useState } from 'react';
import { Modal } from './Modal';
import { useMatch } from '../../context/MatchContext';
import { Copy, Check, Shield } from 'lucide-react';
import { TeamCrest } from './CricketLogo';

interface ShareMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareMatchModal: React.FC<ShareMatchModalProps> = ({ isOpen, onClose }) => {
  const { activeMatch } = useMatch();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!activeMatch) return null;

  const shareCode = activeMatch.shareCode || activeMatch.id.substring(0, 6).toUpperCase();
  const shareLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?match=${shareCode}`
      : '';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(shareCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <Modal
      id="share-match-modal"
      isOpen={isOpen}
      onClose={onClose}
      title="Share Live Match"
      maxWidth="md"
    >
      <div className="space-y-5">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3">
            <TeamCrest name={activeMatch.teams.teamA.name} side="teamA" size="sm" />
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-500">VS</span>
            <TeamCrest name={activeMatch.teams.teamB.name} side="teamB" size="sm" />
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-white">
            {activeMatch.teams.teamA.name} vs {activeMatch.teams.teamB.name}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Share this code with spectators or teammates to follow the live scorecard
          </p>
        </div>

        <div className="bg-emerald-50/80 dark:bg-[#071117] p-5 rounded-xl border border-emerald-200 dark:border-emerald-900/70 text-center space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            Match Join Code
          </div>
          <div className="text-3xl font-extrabold font-mono tracking-widest text-emerald-700 dark:text-amber-300">
            {shareCode}
          </div>
          <div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-4 py-1.5 bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-emerald-100/60 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Code Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Direct Link
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareLink}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-[#071117] border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 font-mono truncate select-all"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-3 bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-900/50 rounded-lg text-xs text-slate-600 dark:text-slate-300 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-sky-900 dark:text-sky-300">
            <Shield className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Spectator Access</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Anyone joining with this code views the match live in read-only mode. Scoring remains locked to the match host.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
