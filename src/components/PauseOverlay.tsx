import { Camera, Grid, Home, Play, RotateCcw } from 'lucide-react';
import type { ArBackgroundPreference } from '../types/game';

interface PauseOverlayProps {
  preference: ArBackgroundPreference;
  onSelectPreference: (pref: ArBackgroundPreference) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseOverlay({
  preference,
  onSelectPreference,
  onResume,
  onRestart,
  onMainMenu,
}: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-950/65 px-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-xl border border-white/15 bg-slate-950/92 p-6 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-white">Game Paused</h2>
        <p className="mt-1 text-sm text-slate-400">
          Take a breather or switch your AR backdrop mode.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-900 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => onSelectPreference('auto')}
            className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              preference === 'auto'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="h-4 w-4" />
            Live Camera
          </button>
          <button
            type="button"
            onClick={() => onSelectPreference('simulated')}
            className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              preference === 'simulated'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Grid className="h-4 w-4" />
            Simulated Grid
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 font-display text-base font-bold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Run
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-transparent px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors"
          >
            <Home className="h-4 w-4" />
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
