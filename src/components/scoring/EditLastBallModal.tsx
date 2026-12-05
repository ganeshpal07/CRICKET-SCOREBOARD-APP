import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Delivery, DeliveryInput, ExtraType } from '../../types/cricket';

interface EditLastBallModalProps {
  isOpen: boolean;
  onClose: () => void;
  lastDelivery: Delivery | null;
  onSaveCorrection: (newInput: DeliveryInput) => void;
}

export const EditLastBallModal: React.FC<EditLastBallModalProps> = ({
  isOpen,
  onClose,
  lastDelivery,
  onSaveCorrection,
}) => {
  if (!lastDelivery) return null;

  const [runs, setRuns] = useState<number>(lastDelivery.runsScored);
  const [extraType, setExtraType] = useState<ExtraType>(lastDelivery.extraType);
  const [extraRuns, setExtraRuns] = useState<number>(lastDelivery.extraRuns);

  const handleSave = () => {
    const correctedInput: DeliveryInput = {
      runsScored: extraType === 'WIDE' || extraType === 'BYE' || extraType === 'LEG_BYE' ? 0 : runs,
      extraType,
      extraRuns: extraType ? (extraType === 'NO_BALL' ? 1 : extraRuns || 1) : 0,
      wicket: lastDelivery.wicket,
    };

    onSaveCorrection(correctedInput);
    onClose();
  };

  const getRunButtonStyle = (r: number, isActive: boolean) => {
    if (!isActive) {
      return 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300';
    }
    if (r === 4) return 'bg-sky-600 text-white shadow-xs';
    if (r === 6) return 'bg-amber-500 text-slate-950 shadow-xs';
    if (r === 0) return 'bg-slate-700 text-white shadow-xs';
    return 'bg-emerald-600 text-white shadow-xs';
  };

  return (
    <Modal
      id="edit-last-ball-modal"
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Last Delivery"
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="p-3 bg-emerald-50/50 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 rounded-xl text-xs space-y-1">
          <div className="font-semibold text-slate-700 dark:text-slate-300">
            Last Recorded Event
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            Ball {lastDelivery.displayOver}: {lastDelivery.commentary}
          </div>
        </div>

        {extraType !== 'WIDE' && extraType !== 'BYE' && extraType !== 'LEG_BYE' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Correct Bat Runs
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {[0, 1, 2, 3, 4, 6].map((r) => (
                <button
                  key={r}
                  type="button"
                  id={`edit-run-btn-${r}`}
                  onClick={() => setRuns(r)}
                  className={`min-h-[44px] py-2 rounded-xl font-bold font-mono text-sm cursor-pointer transition-colors ${getRunButtonStyle(
                    r,
                    runs === r
                  )}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Delivery Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setExtraType(null);
                setExtraRuns(0);
              }}
              className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                extraType === null
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => {
                setExtraType('WIDE');
                setExtraRuns(1);
              }}
              className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                extraType === 'WIDE'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300'
              }`}
            >
              Wide
            </button>
            <button
              type="button"
              onClick={() => {
                setExtraType('NO_BALL');
                setExtraRuns(1);
              }}
              className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                extraType === 'NO_BALL'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300'
              }`}
            >
              No Ball
            </button>
          </div>
        </div>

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
            id="save-corrected-ball-btn"
            onClick={handleSave}
            className="flex-1 min-h-[44px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs sm:text-sm cursor-pointer transition-colors"
          >
            Save Correction
          </button>
        </div>
      </div>
    </Modal>
  );
};
