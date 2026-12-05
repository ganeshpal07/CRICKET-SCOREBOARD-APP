import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { ExtraType, DeliveryInput } from '../../types/cricket';
import { Zap } from 'lucide-react';

interface ExtraModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType: 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE';
  onConfirmExtra: (input: DeliveryInput) => void;
  onOpenWideWicket?: () => void;
  onOpenNoBallWicket?: () => void;
}

export const ExtraModal: React.FC<ExtraModalProps> = ({
  isOpen,
  onClose,
  initialType,
  onConfirmExtra,
  onOpenWideWicket,
  onOpenNoBallWicket,
}) => {
  const [extraType, setExtraType] = useState<ExtraType>(initialType);
  const [wideAdditionalRuns, setWideAdditionalRuns] = useState<number>(0);
  const [noBallSubType, setNoBallSubType] = useState<'BAT' | 'BYE' | 'LEG_BYE'>('BAT');
  const [noBallRuns, setNoBallRuns] = useState<number>(0);
  const [byeRuns, setByeRuns] = useState<number>(1);

  const handleConfirm = () => {
    let input: DeliveryInput;

    if (extraType === 'WIDE') {
      input = {
        runsScored: 0,
        extraType: 'WIDE',
        extraRuns: 1 + wideAdditionalRuns,
      };
    } else if (extraType === 'NO_BALL') {
      input = {
        runsScored: noBallSubType === 'BAT' ? noBallRuns : 0,
        extraType: 'NO_BALL',
        extraRuns: 1 + (noBallSubType !== 'BAT' ? noBallRuns : 0),
      };
    } else if (extraType === 'BYE') {
      input = {
        runsScored: 0,
        extraType: 'BYE',
        extraRuns: byeRuns,
      };
    } else {
      input = {
        runsScored: 0,
        extraType: 'LEG_BYE',
        extraRuns: byeRuns,
      };
    }

    onConfirmExtra(input);
    onClose();
  };

  return (
    <Modal
      id="extra-delivery-modal"
      isOpen={isOpen}
      onClose={onClose}
      title="Extras Scoring"
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-1 p-1 bg-emerald-50/70 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 rounded-xl">
          {(
            [
              ['WIDE', 'Wide'],
              ['NO_BALL', 'No Ball'],
              ['BYE', 'Bye'],
              ['LEG_BYE', 'Leg Bye'],
            ] as const
          ).map(([type, label]) => (
            <button
              key={type}
              type="button"
              id={`extra-type-tab-${type.toLowerCase()}`}
              onClick={() => setExtraType(type)}
              className={`min-h-[38px] py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                extraType === type
                  ? 'bg-white dark:bg-[#0E1B24] text-emerald-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* WIDE */}
        {extraType === 'WIDE' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Wide ball concedes 1 penalty run plus any completed runs and does not count as a legal ball.
            </p>

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Wide Runs
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { add: 0, total: 1 },
                { add: 1, total: 2 },
                { add: 2, total: 3 },
                { add: 3, total: 4 },
                { add: 4, total: 5 },
              ].map((opt) => (
                <button
                  key={opt.add}
                  type="button"
                  id={`wide-opt-btn-${opt.add}`}
                  onClick={() => setWideAdditionalRuns(opt.add)}
                  className={`min-h-[52px] p-2 rounded-xl font-semibold text-xs text-center cursor-pointer transition-colors ${
                    wideAdditionalRuns === opt.add
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                      : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                  }`}
                >
                  <div className="text-sm font-bold font-mono tabular-nums">{opt.total}</div>
                  <div className="text-[10px] opacity-80">{opt.add > 0 ? `+${opt.add}` : 'Std'}</div>
                </button>
              ))}
            </div>

            {onOpenWideWicket && (
              <div className="pt-2 border-t border-emerald-100 dark:border-emerald-950/80">
                <button
                  type="button"
                  id="wide-plus-wicket-btn"
                  onClick={() => {
                    onClose();
                    onOpenWideWicket();
                  }}
                  className="w-full min-h-[42px] py-2 px-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 font-semibold text-xs rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Wide + Wicket (Stumped / Run Out)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* NO BALL */}
        {extraType === 'NO_BALL' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No Ball awards 1 penalty run and makes the next legal delivery a Free Hit.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNoBallSubType('BAT')}
                className={`flex-1 min-h-[38px] py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                  noBallSubType === 'BAT'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-600 dark:text-slate-300'
                }`}
              >
                Runs off Bat
              </button>
              <button
                type="button"
                onClick={() => setNoBallSubType('BYE')}
                className={`flex-1 min-h-[38px] py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                  noBallSubType === 'BYE'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-600 dark:text-slate-300'
                }`}
              >
                Bye / Leg Bye
              </button>
            </div>

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {noBallSubType === 'BAT' ? 'Runs scored off bat' : 'Byes ran on No Ball'}
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {(noBallSubType === 'BAT' ? [0, 1, 2, 3, 4, 6] : [0, 1, 2, 3, 4]).map((runs) => (
                <button
                  key={runs}
                  type="button"
                  id={`noball-runs-btn-${runs}`}
                  onClick={() => setNoBallRuns(runs)}
                  className={`min-h-[44px] py-2.5 rounded-xl font-bold font-mono text-sm cursor-pointer transition-colors ${
                    noBallRuns === runs
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {runs}
                </button>
              ))}
            </div>

            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 text-center bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 p-2.5 rounded-xl">
              Total added: <strong className="font-mono">{1 + noBallRuns} runs</strong> (1 NB + {noBallRuns}{' '}
              {noBallSubType === 'BAT' ? 'Bat' : 'Extra'}) · Free Hit next
            </div>

            {onOpenNoBallWicket && (
              <div className="pt-2 border-t border-emerald-100 dark:border-emerald-950/80">
                <button
                  type="button"
                  id="noball-plus-wicket-btn"
                  onClick={() => {
                    onClose();
                    onOpenNoBallWicket();
                  }}
                  className="w-full min-h-[42px] py-2 px-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 font-semibold text-xs rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>No Ball + Wicket (Run Out only)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* BYE / LEG BYE */}
        {(extraType === 'BYE' || extraType === 'LEG_BYE') && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Counts as a legal delivery. Not charged against bowler runs conceded.
            </p>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {extraType === 'BYE' ? 'Byes completed' : 'Leg Byes completed'}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((val) => (
                <button
                  key={val}
                  type="button"
                  id={`bye-runs-btn-${val}`}
                  onClick={() => setByeRuns(val)}
                  className={`min-h-[44px] py-2.5 rounded-xl font-semibold text-xs cursor-pointer transition-colors ${
                    byeRuns === val
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {val} {val === 1 ? 'Run' : 'Runs'}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            id="confirm-extra-delivery-btn"
            onClick={handleConfirm}
            className="flex-1 min-h-[44px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs sm:text-sm cursor-pointer transition-colors"
          >
            Confirm Extra
          </button>
        </div>
      </div>
    </Modal>
  );
};
