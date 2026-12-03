import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArBackgroundPreference, CameraStatus } from '../types/game';

interface UseCameraStreamResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  statusMessage: string;
  preference: ArBackgroundPreference;
  setPreference: (pref: ArBackgroundPreference) => void;
  retryCamera: () => void;
}

/**
 * Manages live camera feed via getUserMedia with automatic fallback to
 * Simulated AR Grid mode when camera access is unavailable, denied, or blocked.
 */
export function useCameraStream(
  initialPreference: ArBackgroundPreference = 'auto'
): UseCameraStreamResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [preference, setPreference] = useState<ArBackgroundPreference>(initialPreference);
  const [status, setStatus] = useState<CameraStatus>(
    initialPreference === 'simulated' ? 'simulated' : 'initializing'
  );
  const [statusMessage, setStatusMessage] = useState<string>(
    initialPreference === 'simulated'
      ? 'Simulated AR Grid active'
      : 'Requesting camera access...'
  );
  const [attemptCounter, setAttemptCounter] = useState(0);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (preference === 'simulated') {
      stopStream();
      setStatus('simulated');
      setStatusMessage('Simulated AR Grid active');
      return () => {
        cancelled = true;
      };
    }

    async function initCamera() {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        if (!cancelled) {
          setStatus('unavailable');
          setStatusMessage('Simulated AR Grid active · Camera API unavailable here');
        }
        return;
      }

      setStatus('initializing');
      setStatusMessage('Connecting to camera...');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        stopStream();
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch {
            // Autoplay with muted/playsInline usually resolves; ignore transient play race
          }
        }

        setStatus('active');
        setStatusMessage('Live AR camera active');
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
          setStatus('denied');
          setStatusMessage('Simulated AR Grid active · Camera permission blocked or denied');
        } else {
          setStatus('unavailable');
          setStatusMessage('Simulated AR Grid active · No camera device detected');
        }
      }
    }

    void initCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [preference, attemptCounter, stopStream]);

  const retryCamera = useCallback(() => {
    setPreference('auto');
    setAttemptCounter((c) => c + 1);
  }, []);

  return {
    videoRef,
    status,
    statusMessage,
    preference,
    setPreference,
    retryCamera,
  };
}
