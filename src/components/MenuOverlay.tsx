import { Capacitor } from '@capacitor/core';
import { Camera, FileDown, Grid, Play } from 'lucide-react';
import { useState } from 'react';
import type { ArBackgroundPreference, CameraStatus } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface MenuOverlayProps {
  highScore: number;
  cameraStatus: CameraStatus;
  preference: ArBackgroundPreference;
  tiltSupported: boolean;
  onSelectPreference: (pref: ArBackgroundPreference) => void;
  onStartGame: () => void;
}

export function MenuOverlay({
  highScore,
  cameraStatus,
  preference,
  tiltSupported,
  onSelectPreference,
  onStartGame,
}: MenuOverlayProps) {
  const [downloadingHtml, setDownloadingHtml] = useState(false);

  const isStandaloneHtml =
    (typeof __STANDALONE_HTML__ !== 'undefined' && __STANDALONE_HTML__) ||
    (typeof window !== 'undefined' && window.location.protocol === 'file:');

  const isNativeApp =
    typeof window !== 'undefined' && Capacitor.isNativePlatform();

  const handleDownloadHtml = async () => {
    if (downloadingHtml) return;
    setDownloadingHtml(true);
    try {
      const response = await fetch('/prism-rift-ar.html');
      if (!response.ok) throw new Error('Download unavailable');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'prism-rift-ar.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      const fallback = document.createElement('a');
      fallback.href = '/prism-rift-ar.html';
      fallback.download = 'prism-rift-ar.html';
      document.body.appendChild(fallback);
      fallback.click();
      fallback.remove();
    } finally {
      setDownloadingHtml(false);
    }
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-950/55 px-4 pt-16 pb-6 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-xl border border-white/15 bg-slate-950/90 p-6 shadow-2xl sm:p-8">
        <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
            Prism Rift AR
          </h1>
          {highScore > 0 && (
            <div className="text-right shrink-0">
              <span className="block text-xs text-slate-400">Best Score</span>
              <span className="font-mono-tabular text-lg font-bold text-amber-400">
                {highScore.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Shatter incoming spatial crystals, intercept Breach Drones before they reach your visor, and avoid firing at spiked Decoy Mines.
        </p>

        {/* Clean visual target legend */}
        <div className="mt-5 grid grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-slate-900/70 p-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-500/20 font-bold text-sky-300 border border-sky-400/30">
              ◆
            </span>
            <div>
              <div className="font-semibold text-white">Sky & Solar</div>
              <div className="text-xs text-slate-400">Tap or blast (+100/250)</div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-slate-900/70 p-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/20 font-bold text-emerald-300 border border-emerald-400/30">
              +
            </span>
            <div>
              <div className="font-semibold text-white">Aegis Orb</div>
              <div className="text-xs text-slate-400">+1 Shield & +5s Time</div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-slate-900/70 p-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-orange-500/20 font-bold text-orange-300 border border-orange-400/30">
              ◎
            </span>
            <div>
              <div className="font-semibold text-white">Breach Drone</div>
              <div className="text-xs text-slate-400">Blast before ring closes</div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-slate-900/70 p-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-red-500/20 font-bold text-red-300 border border-red-400/30">
              ×
            </span>
            <div>
              <div className="font-semibold text-white">Decoy Mine</div>
              <div className="text-xs text-slate-400">Do not shoot (-1 Shield)</div>
            </div>
          </div>
        </div>

        {/* Camera / Simulated AR Mode selector */}
        <div className="mt-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>AR Backdrop</span>
            <span>
              {cameraStatus === 'active'
                ? 'Live Camera Ready'
                : 'Simulated Grid Ready'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-900 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => onSelectPreference('auto')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                preference === 'auto'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="h-4 w-4" />
              Live Camera
            </button>
            <button
              type="button"
              onClick={() => onSelectPreference('simulated')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                preference === 'simulated'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Grid className="h-4 w-4" />
              Simulated Grid
            </button>
          </div>
        </div>

        {/* Controls hint */}
        <p className="mt-4 text-xs text-slate-400">
          Controls: Tap or click targets directly{tiltSupported ? ' · Tilt device to look around' : ''} · Mouse or Arrow/WASD + Space on desktop.
        </p>

        {/* Primary CTA & Downloads / App Install */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStartGame}
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 font-display text-base font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            Start Game
          </button>

          {!isStandaloneHtml && !isNativeApp && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handleDownloadHtml()}
                disabled={downloadingHtml}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <FileDown className="h-4 w-4 text-amber-400" />
                {downloadingHtml ? 'Preparing...' : 'Download HTML'}
              </button>
              <PWAInstallButton />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
