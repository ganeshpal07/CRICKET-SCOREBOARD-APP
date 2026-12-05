import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Smartphone, Download, X } from 'lucide-react';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'banner') {
      return (
        <div className="p-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 border border-emerald-500/40 text-white rounded-2xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold">Install Cricket Scorer App</div>
              <div className="text-xs text-emerald-100">
                Full-screen scoreboard & reliable offline scoring
              </div>
            </div>
          </div>
          <button
            id="pwa-banner-install-btn"
            type="button"
            onClick={install}
            className="w-full sm:w-auto px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Install App</span>
          </button>
        </div>
      );
    }

    return (
      <button
        id="pwa-header-install-btn"
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
        title="Install Cricket Scorer App"
      >
        <Smartphone className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    if (variant === 'banner') {
      return (
        <>
          <div className="p-4 bg-white dark:bg-[#0E1B24] border border-emerald-200 dark:border-emerald-950 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Install on iPhone / iPad
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Add to Home Screen for full-screen scoring access
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl cursor-pointer"
            >
              How to Install
            </button>
          </div>

          {showIOSGuide && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E1B24] p-5 shadow-2xl border border-emerald-200 dark:border-emerald-900 text-slate-900 dark:text-white space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Install on iPhone / iPad
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside bg-emerald-50/70 dark:bg-[#071117] p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900">
                  <li>
                    Tap the <strong>Share</strong> button at the bottom of Safari.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong>Add</strong> at top right to complete.
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Got it
                </button>
              </div>
            </div>
          )}
        </>
      );
    }

    return null;
  }

  return null;
};
