import { Pause, Play, RefreshCw, Shield, Volume2, VolumeX } from 'lucide-react';
import type { CameraStatus, GameState, HudSnapshot } from '../types/game';

interface GameHUDProps {
  gameState: GameState;
  hud: HudSnapshot;
  muted: boolean;
  cameraStatus: CameraStatus;
  statusMessage: string;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRetryCamera: () => void;
}

export function GameHUD({
  gameState,
  hud,
  muted,
  cameraStatus,
  statusMessage,
  onToggleMute,
  onTogglePause,
  onRetryCamera,
}: GameHUDProps) {
  const showFallbackBanner =
    cameraStatus === 'denied' ||
    cameraStatus === 'unavailable' ||
    cameraStatus === 'simulated';

  const totalSeconds = Math.max(0, Math.ceil(hud.timeLeft));
  const formattedTime = `${Math.floor(totalSeconds / 60)}:${String(
    totalSeconds % 60
  ).padStart(2, '0')}`;

  const isLowTime = hud.timeLeft <= 10 && gameState === 'PLAYING';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center">
      {/* Compact top HUD bar */}
      <header className="pointer-events-auto flex w-full items-center justify-between gap-2 bg-slate-950/75 px-3 py-2 backdrop-blur-md border-b border-white/12 sm:px-5 sm:py-2.5">
        {/* Left: Score & Best */}
        <div className="flex items-baseline gap-3 min-w-0">
          <div className="flex flex-col">
            <span className="text-[11px] font-medium text-slate-400 leading-none">
              Score
            </span>
            <span className="font-mono-tabular text-lg font-bold text-white leading-tight sm:text-2xl">
              {hud.score.toLocaleString()}
            </span>
          </div>
          <div className="hidden sm:flex flex-col border-l border-white/12 pl-3">
            <span className="text-[11px] font-medium text-slate-400 leading-none">
              Best
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-slate-300 leading-tight">
              {hud.highScore.toLocaleString()}
            </span>
          </div>
          {hud.combo >= 2 && gameState === 'PLAYING' && (
            <div className="ml-1 border-l border-white/15 pl-3">
              <span className="font-mono-tabular text-sm font-bold text-amber-400 whitespace-nowrap">
                {hud.combo}x Combo
              </span>
            </div>
          )}
        </div>

        {/* Center: Wave & Countdown Timer */}
        {gameState !== 'MENU' ? (
          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <span className="text-xs font-semibold text-sky-300 whitespace-nowrap sm:text-sm">
              Wave {hud.wave}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              /
            </span>
            <span
              className={`font-mono-tabular text-base font-bold whitespace-nowrap sm:text-xl ${
                isLowTime ? 'text-red-400' : 'text-white'
              }`}
            >
              {formattedTime}
            </span>
          </div>
        ) : (
          <div className="text-sm font-semibold text-slate-200 whitespace-nowrap">
            Prism Rift AR
          </div>
        )}

        {/* Right: Shields + Mute + Pause */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {gameState !== 'MENU' && (
            <div
              className="flex items-center gap-1 pr-1 sm:pr-2"
              aria-label={`Shields: ${hud.shields} of ${hud.maxShields}`}
            >
              {Array.from({ length: hud.maxShields }).map((_, idx) => {
                const active = idx < hud.shields;
                return (
                  <Shield
                    key={idx}
                    className={`h-4 w-4 sm:h-5 sm:w-5 transition-opacity duration-150 ${
                      active ? 'fill-emerald-400 text-emerald-300' : 'text-slate-600 opacity-45'
                    }`}
                  />
                );
              })}
              <span className="sr-only sm:not-sr-only font-mono-tabular text-xs font-semibold text-slate-300 ml-1">
                {hud.shields}/{hud.maxShields}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-900/80 text-slate-100 hover:bg-slate-800 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {muted ? <VolumeX className="h-5 w-5 text-slate-400" /> : <Volume2 className="h-5 w-5" />}
          </button>

          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-900/80 text-slate-100 hover:bg-slate-800 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {gameState === 'PAUSED' ? (
                <Play className="h-5 w-5 text-amber-400" />
              ) : (
                <Pause className="h-5 w-5" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* Non-blocking status banner when Simulated AR fallback is active */}
      {showFallbackBanner && (
        <div className="pointer-events-auto mt-2 flex items-center gap-3 rounded-lg border border-white/12 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-300 backdrop-blur-md shadow-sm max-w-[92vw]">
          <span className="truncate">{statusMessage}</span>
          {cameraStatus !== 'simulated' && (
            <button
              type="button"
              onClick={onRetryCamera}
              className="inline-flex items-center gap-1 font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Camera
            </button>
          )}
        </div>
      )}

      {/* Brief non-blocking Wave transition callout */}
      {hud.waveBannerText && gameState === 'PLAYING' && (
        <div className="mt-4 rounded-lg border border-amber-400/35 bg-slate-950/85 px-5 py-2 backdrop-blur-md">
          <p className="font-display text-lg font-bold tracking-wide text-amber-300 sm:text-xl">
            {hud.waveBannerText}
          </p>
        </div>
      )}
    </div>
  );
}
