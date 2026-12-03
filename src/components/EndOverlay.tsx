import { Home, RotateCcw, Trophy } from 'lucide-react';
import type { RunSummary } from '../types/game';

interface EndOverlayProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export function EndOverlay({ summary, onPlayAgain, onMainMenu }: EndOverlayProps) {
  const accuracy =
    summary.shots > 0 ? Math.round((summary.hits / summary.shots) * 100) : 0;

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-white/15 bg-slate-950/92 p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-400">
              {summary.victory ? 'Run Complete' : 'Visor Breached'}
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
              {summary.victory ? 'Rift Stabilized' : 'Shields Depleted'}
            </h2>
          </div>
          {summary.isNewHighScore && (
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300">
              <Trophy className="h-4 w-4" />
              New Best
            </div>
          )}
        </div>

        <div className="mt-6 rounded-lg border border-white/10 bg-slate-900/75 p-4 text-center">
          <span className="text-xs text-slate-400">Final Score</span>
          <div className="font-mono-tabular mt-1 text-4xl font-extrabold text-amber-400">
            {summary.score.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            High Score:{' '}
            <span className="font-mono-tabular font-semibold text-slate-200">
              {summary.highScore.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-lg border border-white/10 bg-slate-900/50 p-3">
            <div className="text-[11px] text-slate-400">Wave</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-bold text-white">
              {summary.wave}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-900/50 p-3">
            <div className="text-[11px] text-slate-400">Max Combo</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-bold text-sky-300">
              {summary.maxCombo}x
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-900/50 p-3">
            <div className="text-[11px] text-slate-400">Accuracy</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-bold text-emerald-300">
              {accuracy}%
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 font-display text-base font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}
