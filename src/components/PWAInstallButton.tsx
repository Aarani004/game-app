import { Download, Maximize2, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const enterFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore if blocked by sandboxed iframe policy
    }
    setShowGuide(false);
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap"
      >
        <Download className="h-4 w-4 text-sky-400" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap"
      >
        <Smartphone className="h-4 w-4 text-sky-400" />
        {isIOS ? 'Install on iOS' : 'App Mode & Install'}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-slate-950 p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">
              {isIOS ? 'Install on iPhone or iPad' : 'Run & Install as App'}
            </h3>
            {isIOS ? (
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <div className="mt-2 space-y-2.5 text-sm leading-relaxed text-slate-300">
                <p>
                  Open the app directly in Chrome or Edge on Android or desktop and choose{' '}
                  <strong>Install App</strong> from the browser menu for offline home-screen launch.
                </p>
                <p className="text-xs text-slate-400">
                  To compile the Android <span className="font-mono text-slate-200">.apk</span>, run{' '}
                  <span className="font-mono text-slate-200">npm run android:apk</span> locally with JDK 21 + Android SDK, or run the GitHub Actions workflow at{' '}
                  <span className="font-mono text-slate-200">.github/workflows/build-apk.yml</span>.
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2">
              {!isIOS && typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && (
                <button
                  type="button"
                  onClick={() => void enterFullscreen()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
                >
                  <Maximize2 className="h-4 w-4" />
                  Launch Fullscreen Mode
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
