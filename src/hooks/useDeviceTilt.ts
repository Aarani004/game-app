import { useCallback, useEffect, useRef, useState } from 'react';

export interface TiltState {
  /** Normalized horizontal camera pan (-1 to 1) */
  yaw: number;
  /** Normalized vertical camera pan (-1 to 1) */
  pitch: number;
  /** Whether real device orientation events have fired */
  active: boolean;
}

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

/**
 * Tracks optional DeviceOrientationEvent tilt parallax on supported mobile/tablet browsers.
 * Safe for desktop browsers (stays neutral at 0,0) and handles iOS 13+ permission prompts.
 */
export function useDeviceTilt() {
  const tiltRef = useRef<TiltState>({ yaw: 0, pitch: 0, active: false });
  const baselineRef = useRef<{ beta: number; gamma: number } | null>(null);
  const [tiltSupported, setTiltSupported] = useState(false);
  const [tiltPermissionGranted, setTiltPermissionGranted] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const supported = 'DeviceOrientationEvent' in window;
    setTiltSupported(supported);

    const ctor = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationEventWithPermission
      | undefined;

    // Non-iOS browsers do not require requestPermission
    if (supported && (!ctor || typeof ctor.requestPermission !== 'function')) {
      setTiltPermissionGranted(true);
    }
  }, []);

  useEffect(() => {
    if (!tiltSupported || !tiltPermissionGranted) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;

      // Capture initial resting phone angle as neutral center
      if (!baselineRef.current) {
        baselineRef.current = { beta: event.beta, gamma: event.gamma };
      }

      const deltaGamma = event.gamma - baselineRef.current.gamma;
      const deltaBeta = event.beta - baselineRef.current.beta;

      // Map +/- 28 degrees of tilt to [-1, 1]
      const targetYaw = Math.max(-1, Math.min(1, deltaGamma / 28));
      const targetPitch = Math.max(-1, Math.min(1, deltaBeta / 28));

      // Low-pass smoothing to eliminate sensor jitter
      tiltRef.current.yaw += (targetYaw - tiltRef.current.yaw) * 0.16;
      tiltRef.current.pitch += (targetPitch - tiltRef.current.pitch) * 0.16;
      tiltRef.current.active = true;
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [tiltSupported, tiltPermissionGranted]);

  const requestTiltPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }
    const ctor = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationEventWithPermission
      | undefined;

    if (ctor && typeof ctor.requestPermission === 'function') {
      try {
        const result = await ctor.requestPermission();
        if (result === 'granted') {
          baselineRef.current = null;
          setTiltPermissionGranted(true);
        }
      } catch {
        // Ignore if user dismissed or blocked
      }
    } else {
      baselineRef.current = null;
      setTiltPermissionGranted(true);
    }
  }, []);

  const recenterTilt = useCallback(() => {
    baselineRef.current = null;
    tiltRef.current.yaw = 0;
    tiltRef.current.pitch = 0;
  }, []);

  return {
    tiltRef,
    tiltSupported,
    tiltPermissionGranted,
    requestTiltPermission,
    recenterTilt,
  };
}
