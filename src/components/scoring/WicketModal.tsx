import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { DismissalInfo, DismissalType, InningsState, Team } from '../../types/cricket';
import { AlertCircle, AlertTriangle, Zap } from 'lucide-react';

interface WicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentInnings: InningsState;
  bowlingTeam: Team;
  battingTeam: Team;
  maxWickets: number;
  isFreeHit?: boolean;
  isNoBall?: boolean;
  onConfirmWicket: (
    wicketInfo: DismissalInfo,
    newBatsmanId?: string,
    isNoBallDelivery?: boolean
  ) => void;
}

export const WicketModal: React.FC<WicketModalProps> = ({
  isOpen,
  onClose,
  currentInnings,
  bowlingTeam,
  battingTeam,
  maxWickets,
  isFreeHit = false,
  isNoBall = false,
  onConfirmWicket,
}) => {
  const strikerId = currentInnings.currentStrikerId || '';
  const nonStrikerId = currentInnings.currentNonStrikerId || '';
  const bowlerId = currentInnings.currentBowlerId || '';

  const striker = currentInnings.batsmenStats[strikerId];
  const nonStriker = currentInnings.batsmenStats[nonStrikerId];
  const bowler = currentInnings.bowlerStats[bowlerId];

  const [isNoBallDelivery, setIsNoBallDelivery] = useState<boolean>(isNoBall);
  const [dismissedId, setDismissedId] = useState<string>(strikerId);
  const [dismissalType, setDismissalType] = useState<DismissalType>(
    isNoBall || isFreeHit ? 'RUN_OUT' : 'CAUGHT'
  );
  const [fielderId, setFielderId] = useState<string>(
    bowlingTeam.players[0]?.id || ''
  );
  const [runsCompletedBeforeOut, setRunsCompletedBeforeOut] = useState<number>(0);
  const [selectedNewBatsmanId, setSelectedNewBatsmanId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const isNB = Boolean(isNoBall);
      setIsNoBallDelivery(isNB);
      if (isNB || isFreeHit) {
        setDismissalType('RUN_OUT');
      } else {
        setDismissalType('CAUGHT');
      }
      setDismissedId(strikerId);
      setRunsCompletedBeforeOut(0);
      setSelectedNewBatsmanId('');
      setError(null);
    }
  }, [isOpen, isNoBall, isFreeHit, strikerId]);

  const availableBatsmen = battingTeam.players.filter((p) => {
    const stat = currentInnings.batsmenStats[p.id];
    const isDismissed = stat?.isOut;
    const isCurrentlyBatting = p.id === strikerId || p.id === nonStrikerId;
    return !isDismissed && !isCurrentlyBatting;
  });

  const isLastWicket = currentInnings.wickets + 1 >= maxWickets;

  const handleConfirm = () => {
    setError(null);

    const dismissedPlayer = dismissedId === strikerId ? striker : nonStriker;
    if (!dismissedPlayer) {
      setError('Please select the dismissed batsman.');
      return;
    }

    if (!isLastWicket && !selectedNewBatsmanId && availableBatsmen.length > 0) {
      setError('Please select the next batsman.');
      return;
    }

    const fielder = bowlingTeam.players.find((p) => p.id === fielderId);

    let text = '';
    if (dismissalType === 'BOWLED') {
      text = `b ${bowler?.name || 'Bowler'}`;
    } else if (dismissalType === 'CAUGHT') {
      text = `c ${fielder?.name || 'Fielder'} b ${bowler?.name || 'Bowler'}`;
    } else if (dismissalType === 'LBW') {
      text = `lbw b ${bowler?.name || 'Bowler'}`;
    } else if (dismissalType === 'RUN_OUT') {
      text = `run out (${fielder?.name || 'Fielder'})`;
    } else if (dismissalType === 'STUMPED') {
      text = `st ${fielder?.name || 'Keeper'} b ${bowler?.name || 'Bowler'}`;
    } else if (dismissalType === 'HIT_WICKET') {
      text = `hit wicket b ${bowler?.name || 'Bowler'}`;
    } else if (dismissalType === 'RETIRED_OUT') {
      text = 'retired out';
    } else if (dismissalType === 'RETIRED_HURT') {
      text = 'retired hurt';
    } else {
      text = 'out';
    }

    const wicketInfo: DismissalInfo = {
      type: dismissalType,
      dismissedPlayerId: dismissedPlayer.playerId,
      dismissedPlayerName: dismissedPlayer.name,
      bowlerId: bowler?.playerId,
      bowlerName: bowler?.name,
      fielderId:
        dismissalType === 'CAUGHT' ||
        dismissalType === 'RUN_OUT' ||
        dismissalType === 'STUMPED'
          ? fielderId
          : undefined,
      fielderName:
        dismissalType === 'CAUGHT' ||
        dismissalType === 'RUN_OUT' ||
        dismissalType === 'STUMPED'
          ? fielder?.name
          : undefined,
      runsCompletedBeforeOut:
        dismissalType === 'RUN_OUT' ? runsCompletedBeforeOut : undefined,
      text,
    };

    onConfirmWicket(
      wicketInfo,
      isLastWicket ? undefined : selectedNewBatsmanId || undefined,
      isNoBallDelivery
    );
    onClose();
  };

  const freeHitForbiddenTypes: DismissalType[] = [
    'BOWLED',
    'CAUGHT',
    'LBW',
    'STUMPED',
    'HIT_WICKET',
  ];

  return (
    <Modal
      id="wicket-modal"
      isOpen={isOpen}
      onClose={onClose}
      title="Wicket / Dismissal"
      maxWidth="md"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
            Dismissed Batter
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              id="wicket-select-striker-btn"
              onClick={() => setDismissedId(strikerId)}
              className={`min-h-[60px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                dismissedId === strikerId
                  ? 'border-rose-600 bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold'
                  : 'border-emerald-200/80 dark:border-emerald-950/80 hover:bg-emerald-50/40 dark:hover:bg-[#071117] text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Striker *</div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{striker?.name}</div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {striker?.runs} ({striker?.balls})
              </div>
            </button>

            <button
              type="button"
              id="wicket-select-non-striker-btn"
              onClick={() => setDismissedId(nonStrikerId)}
              className={`min-h-[60px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                dismissedId === nonStrikerId
                  ? 'border-rose-600 bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold'
                  : 'border-emerald-200/80 dark:border-emerald-950/80 hover:bg-emerald-50/40 dark:hover:bg-[#071117] text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Non-Striker</div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{nonStriker?.name}</div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {nonStriker?.runs} ({nonStriker?.balls})
              </div>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between p-3 bg-emerald-50/40 dark:bg-[#071117] rounded-xl border border-emerald-200/80 dark:border-emerald-950/80 text-xs">
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Delivery Type</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {isNoBallDelivery ? 'No Ball (Run Out only)' : 'Legal delivery'}
            </div>
          </div>
          <button
            type="button"
            id="toggle-noball-wicket-btn"
            onClick={() => {
              const next = !isNoBallDelivery;
              setIsNoBallDelivery(next);
              if (next) setDismissalType('RUN_OUT');
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl font-semibold text-xs cursor-pointer transition-colors flex items-center gap-1.5 ${
              isNoBallDelivery
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {isNoBallDelivery && <Zap className="w-3.5 h-3.5" />}
            <span>{isNoBallDelivery ? 'No Ball' : 'Legal Ball'}</span>
          </button>
        </div>

        {isNoBallDelivery ? (
          <div className="p-3 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900 rounded-xl text-orange-700 dark:text-orange-300 text-xs flex items-center gap-2">
            <Zap className="w-4 h-4 shrink-0" />
            <span>
              <strong>No Ball Wicket:</strong> Under Law 21.19, Run Out is the only dismissal possible on a No Ball.
            </span>
          </div>
        ) : isFreeHit ? (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
            <Zap className="w-4 h-4 shrink-0" />
            <span>
              <strong>Free Hit:</strong> Batter cannot be dismissed Bowled, Caught, LBW, Stumped, or Hit Wicket.
            </span>
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
            Dismissal Method
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {(
              [
                ['RUN_OUT', 'Run Out'],
                ['CAUGHT', 'Caught'],
                ['BOWLED', 'Bowled'],
                ['LBW', 'LBW'],
                ['STUMPED', 'Stumped'],
                ['HIT_WICKET', 'Hit Wkt'],
                ['RETIRED_HURT', 'Ret. Hurt'],
                ['RETIRED_OUT', 'Ret. Out'],
                ['OTHER', 'Other'],
              ] as const
            ).map(([type, label]) => {
              const isForbiddenOnFreeHit = isFreeHit && freeHitForbiddenTypes.includes(type);
              const isForbiddenOnNoBall =
                isNoBallDelivery && type !== 'RUN_OUT' && type !== 'RETIRED_HURT';
              const isForbidden = isForbiddenOnFreeHit || isForbiddenOnNoBall;

              return (
                <button
                  key={type}
                  type="button"
                  id={`dismissal-type-${type.toLowerCase()}-btn`}
                  disabled={isForbidden}
                  onClick={() => setDismissalType(type)}
                  className={`min-h-[42px] py-2 px-2 rounded-xl text-xs font-semibold transition-colors ${
                    isForbidden
                      ? 'opacity-30 line-through cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400'
                      : dismissalType === type
                      ? 'bg-rose-600 text-white shadow-xs cursor-pointer'
                      : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {(dismissalType === 'CAUGHT' ||
          dismissalType === 'RUN_OUT' ||
          dismissalType === 'STUMPED') && (
          <div>
            <label
              htmlFor="wicket-fielder-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {dismissalType === 'CAUGHT'
                ? 'Fielder (Catch)'
                : dismissalType === 'STUMPED'
                ? 'Wicketkeeper'
                : 'Fielder (Run Out)'}
            </label>
            <select
              id="wicket-fielder-select"
              value={fielderId}
              onChange={(e) => setFielderId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100"
            >
              {bowlingTeam.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {dismissalType === 'RUN_OUT' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Runs Completed Before Dismissal
            </label>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRunsCompletedBeforeOut(num)}
                  className={`flex-1 min-h-[40px] py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    runsCompletedBeforeOut === num
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-emerald-50/60 dark:bg-[#071117] border border-emerald-200/70 dark:border-emerald-950/80 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {num} run{num !== 1 ? 's' : ''}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isLastWicket ? (
          <div>
            <label
              htmlFor="select-incoming-batsman"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Next Incoming Batter
            </label>
            {availableBatsmen.length > 0 ? (
              <select
                id="select-incoming-batsman"
                value={selectedNewBatsmanId}
                onChange={(e) => setSelectedNewBatsmanId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-emerald-50/40 dark:bg-[#071117] border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="">-- Select Incoming Batter --</option>
                {availableBatsmen.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs rounded-xl font-medium">
                No more batters available. Innings will end as All Out.
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-xl font-semibold flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Final wicket — innings will conclude as All Out.</span>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            id="confirm-wicket-btn"
            onClick={handleConfirm}
            className="flex-1 min-h-[44px] py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl text-xs sm:text-sm cursor-pointer transition-colors"
          >
            Confirm Out
          </button>
        </div>
      </div>
    </Modal>
  );
};
