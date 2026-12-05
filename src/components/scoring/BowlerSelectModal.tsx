import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { InningsState, MatchConfig, Team } from '../../types/cricket';
import { isBowlerEligible } from '../../engine/scoringEngine';
import { AlertCircle, UserCheck } from 'lucide-react';

interface BowlerSelectModalProps {
  isOpen: boolean;
  onClose?: () => void;
  currentInnings: InningsState;
  bowlingTeam: Team;
  matchConfig: MatchConfig;
  onSelectBowler: (bowlerId: string) => void;
  isOverEndPrompt?: boolean;
}

export const BowlerSelectModal: React.FC<BowlerSelectModalProps> = ({
  isOpen,
  onClose,
  currentInnings,
  bowlingTeam,
  matchConfig,
  onSelectBowler,
  isOverEndPrompt = true,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = () => {
    if (!selectedId) {
      setError('Please select a bowler.');
      return;
    }

    const check = isBowlerEligible(selectedId, currentInnings, bowlingTeam, matchConfig);
    if (!check.eligible) {
      setError(check.reason || 'This bowler is not eligible to bowl this over.');
      return;
    }

    onSelectBowler(selectedId);
    if (onClose) onClose();
  };

  return (
    <Modal
      id="bowler-select-modal"
      isOpen={isOpen}
      onClose={isOverEndPrompt ? undefined : onClose}
      preventCloseOnBackdrop={isOverEndPrompt}
      title={isOverEndPrompt ? 'Over Complete — Select Next Bowler' : 'Change Bowler'}
      maxWidth="md"
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isOverEndPrompt
            ? '6 legal deliveries completed. Select the bowler for the upcoming over:'
            : 'Select a replacement bowler from the fielding team:'}
        </p>

        {error && (
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {bowlingTeam.players.map((player) => {
            const stats = currentInnings.bowlerStats[player.id];
            const check = isBowlerEligible(player.id, currentInnings, bowlingTeam, matchConfig);
            const isEligible = check.eligible;
            const isSelected = selectedId === player.id;
            const isPreviousBowler = currentInnings.previousBowlerId === player.id;

            return (
              <button
                key={player.id}
                type="button"
                id={`bowler-option-${player.id}`}
                disabled={!isEligible}
                onClick={() => {
                  setSelectedId(player.id);
                  setError(null);
                }}
                className={`w-full min-h-[52px] p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                  !isEligible
                    ? 'opacity-45 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071117] cursor-not-allowed'
                    : isSelected
                    ? 'border-sky-600 dark:border-sky-500 bg-sky-50/70 dark:bg-sky-950/30 font-semibold cursor-pointer'
                    : 'border-emerald-200/80 dark:border-emerald-950/80 hover:border-sky-400 dark:hover:border-sky-700 cursor-pointer'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {player.name}
                    {isPreviousBowler && (
                      <span className="ml-2 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        · Just bowled
                      </span>
                    )}
                  </div>
                  {!isEligible && (
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                      {check.reason}
                    </div>
                  )}
                </div>

                <div className="text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                  <div>
                    {stats?.oversFormatted || '0.0'} O · {stats?.maidens || 0} M
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {stats?.runsConceded || 0} R ·{' '}
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      {stats?.wickets || 0} W
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 pt-2">
          {!isOverEndPrompt && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            id="confirm-bowler-select-btn"
            onClick={handleConfirm}
            className="flex-1 min-h-[44px] py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            <span>Confirm Bowler</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
