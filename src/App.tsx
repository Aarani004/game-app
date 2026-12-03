import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { EndOverlay } from './components/EndOverlay';
import { GameHUD } from './components/GameHUD';
import { MenuOverlay } from './components/MenuOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseOverlay } from './components/PauseOverlay';
import {
  drawBeams,
  drawEntity,
  drawParticles,
  drawPopups,
  drawReticle,
  drawSimulatedArBackground,
  drawVisorFraming,
  projectEntity,
} from './game/renderer';
import { useCameraStream } from './hooks/useCameraStream';
import { useDeviceTilt } from './hooks/useDeviceTilt';
import {
  GAME_CONFIG,
  type EntityKind,
  type FloatingPopup,
  type GameEntity,
  type GameState,
  type HudSnapshot,
  type Particle,
  type PulseBeam,
  type RunSummary,
} from './types/game';

interface EngineState {
  status: GameState;
  score: number;
  highScore: number;
  timeLeft: number;
  elapsed: number;
  shields: number;
  combo: number;
  maxCombo: number;
  wave: number;
  waveTimer: number;
  waveBannerTimer: number;
  waveBannerText: string | null;
  spawnTimer: number;
  hits: number;
  shots: number;
  hitStopTimer: number;
  shakeTrauma: number;
  damageFlash: number;
  waveFlash: number;
  recoil: number;
  nextId: number;
  entities: GameEntity[];
  particles: Particle[];
  beams: PulseBeam[];
  popups: FloatingPopup[];
  aimX: number;
  aimY: number;
  aimInitialized: boolean;
  camYaw: number;
  camPitch: number;
}

function readStoredHighScore(): number {
  try {
    const raw = localStorage.getItem(GAME_CONFIG.HIGH_SCORE_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredHighScore(score: number): void {
  try {
    localStorage.setItem(GAME_CONFIG.HIGH_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {
    videoRef,
    status: cameraStatus,
    statusMessage,
    preference,
    setPreference,
    retryCamera,
  } = useCameraStream('auto');

  const { tiltRef, tiltSupported, requestTiltPermission, recenterTilt } = useDeviceTilt();

  const [gameState, setGameState] = useState<GameState>('MENU');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const initialHigh = readStoredHighScore();
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    highScore: initialHigh,
    timeLeft: GAME_CONFIG.INITIAL_TIME_SECONDS,
    shields: GAME_CONFIG.MAX_SHIELDS,
    maxShields: GAME_CONFIG.MAX_SHIELDS,
    combo: 0,
    wave: 1,
    waveBannerText: null,
  });

  const keysPressedRef = useRef<Set<string>>(new Set());
  const cameraActiveRef = useRef<boolean>(false);
  cameraActiveRef.current = cameraStatus === 'active';

  const engineRef = useRef<EngineState>({
    status: 'MENU',
    score: 0,
    highScore: initialHigh,
    timeLeft: GAME_CONFIG.INITIAL_TIME_SECONDS,
    elapsed: 0,
    shields: GAME_CONFIG.MAX_SHIELDS,
    combo: 0,
    maxCombo: 0,
    wave: 1,
    waveTimer: 0,
    waveBannerTimer: 0,
    waveBannerText: null,
    spawnTimer: 0.4,
    hits: 0,
    shots: 0,
    hitStopTimer: 0,
    shakeTrauma: 0,
    damageFlash: 0,
    waveFlash: 0,
    recoil: 0,
    nextId: 1,
    entities: [],
    particles: [],
    beams: [],
    popups: [],
    aimX: 0,
    aimY: 0,
    aimInitialized: false,
    camYaw: 0,
    camPitch: 0,
  });

  const syncHudFromEngine = useCallback(() => {
    const e = engineRef.current;
    setHud({
      score: e.score,
      highScore: e.highScore,
      timeLeft: e.timeLeft,
      shields: e.shields,
      maxShields: GAME_CONFIG.MAX_SHIELDS,
      combo: e.combo,
      wave: e.wave,
      waveBannerText: e.waveBannerTimer > 0 ? e.waveBannerText : null,
    });
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count: number, includeRing = true) => {
      const e = engineRef.current;
      if (includeRing) {
        e.particles.push({
          x,
          y,
          vx: 0,
          vy: 0,
          size: 26,
          color,
          alpha: 0.9,
          life: 0.28,
          maxLife: 0.28,
          shape: 'ring',
          rotation: 0,
          spin: 0,
        });
      }
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed = 110 + Math.random() * 240;
        e.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 4 + Math.random() * 6,
          color,
          alpha: 1,
          life: 0.36 + Math.random() * 0.25,
          maxLife: 0.6,
          shape: i % 3 === 0 ? 'spark' : 'shard',
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 12,
        });
      }
    },
    []
  );

  const addPopup = useCallback(
    (x: number, y: number, text: string, color: string, subtext?: string) => {
      const e = engineRef.current;
      e.popups.push({
        id: e.nextId++,
        x,
        y,
        text,
        subtext,
        color,
        life: 0.85,
        maxLife: 0.85,
      });
    },
    []
  );

  const spawnEntity = useCallback((forcedKind?: EntityKind) => {
    const e = engineRef.current;
    const wave = e.wave;

    let kind: EntityKind = forcedKind ?? 'prism';
    if (!forcedKind) {
      const roll = Math.random();
      const mineChance = Math.min(0.22, 0.08 + (wave - 1) * 0.03);
      const droneChance = Math.min(0.26, 0.1 + (wave - 1) * 0.035);
      const aegisChance = e.shields < GAME_CONFIG.MAX_SHIELDS ? 0.09 : 0.04;
      const relicChance = 0.16;

      if (roll < aegisChance) {
        kind = 'aegis';
      } else if (roll < aegisChance + relicChance) {
        kind = 'relic';
      } else if (roll < aegisChance + relicChance + droneChance) {
        kind = 'drone';
      } else if (roll < aegisChance + relicChance + droneChance + mineChance) {
        kind = 'mine';
      } else {
        kind = 'prism';
      }
    }

    const spreadX = 0.92;
    const spreadY = 0.64;
    const x = (Math.random() * 2 - 1) * spreadX;
    const y = (Math.random() * 2 - 1) * spreadY;

    const speedBoost = 1 + (wave - 1) * 0.14;
    let vz = 0.16 * speedBoost;
    let radius = 0.24;
    let vx = (Math.random() - 0.5) * 0.16;
    let vy = (Math.random() - 0.5) * 0.12;
    let maxAge = 12;

    if (kind === 'relic') {
      vz = 0.21 * speedBoost;
      vx = (Math.random() - 0.5) * 0.36;
      vy = (Math.random() - 0.5) * 0.24;
      radius = 0.21;
    } else if (kind === 'drone') {
      vz = 0.19 * speedBoost;
      vx *= 0.5;
      vy *= 0.5;
      radius = 0.25;
    } else if (kind === 'mine') {
      vz = 0.13 * speedBoost;
      radius = 0.23;
      maxAge = 5.5;
    } else if (kind === 'aegis') {
      vz = 0.15 * speedBoost;
      radius = 0.22;
    }

    e.entities.push({
      id: e.nextId++,
      kind,
      x,
      y,
      z: 0.98,
      vx,
      vy,
      vz,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 2.8,
      phase: Math.random() * Math.PI * 2,
      radius,
      age: 0,
      maxAge,
      spawnProgress: 0.05,
    });
  }, []);

  const finishGame = useCallback(
    (reason: 'time_up' | 'shields_depleted') => {
      const e = engineRef.current;
      e.status = 'GAME_OVER';
      const victory = reason === 'time_up';
      const isNewHighScore = e.score > e.highScore;
      if (isNewHighScore) {
        e.highScore = e.score;
        writeStoredHighScore(e.score);
      }

      soundEngine.playEnd(victory);
      syncHudFromEngine();
      setSummary({
        score: e.score,
        highScore: e.highScore,
        isNewHighScore,
        wave: e.wave,
        maxCombo: e.maxCombo,
        hits: e.hits,
        shots: e.shots,
        victory,
        reason,
      });
      setGameState('GAME_OVER');
    },
    [syncHudFromEngine]
  );

  const startNewRun = useCallback(() => {
    soundEngine.unlock();
    void requestTiltPermission();
    recenterTilt();

    const canvas = canvasRef.current;
    const rect = canvas?.getBoundingClientRect();
    const centerX = rect ? rect.width * 0.5 : window.innerWidth * 0.5;
    const centerY = rect ? rect.height * 0.5 : window.innerHeight * 0.5;

    const e = engineRef.current;
    e.status = 'PLAYING';
    e.score = 0;
    e.timeLeft = GAME_CONFIG.INITIAL_TIME_SECONDS;
    e.elapsed = 0;
    e.shields = GAME_CONFIG.MAX_SHIELDS;
    e.combo = 0;
    e.maxCombo = 0;
    e.wave = 1;
    e.waveTimer = 0;
    e.waveBannerTimer = 2.0;
    e.waveBannerText = 'Wave 1 · Stabilize the Rift';
    e.spawnTimer = 0.25;
    e.hits = 0;
    e.shots = 0;
    e.hitStopTimer = 0;
    e.shakeTrauma = 0;
    e.damageFlash = 0;
    e.waveFlash = 0;
    e.recoil = 0;
    e.entities = [];
    e.particles = [];
    e.beams = [];
    e.popups = [];
    e.aimX = centerX;
    e.aimY = centerY;
    e.aimInitialized = true;

    // Seed immediate opening targets so action starts right away
    spawnEntity('prism');
    spawnEntity('prism');
    spawnEntity('relic');

    setSummary(null);
    setGameState('PLAYING');
    syncHudFromEngine();
  }, [recenterTilt, requestTiltPermission, spawnEntity, syncHudFromEngine]);

  const togglePause = useCallback(() => {
    const e = engineRef.current;
    if (e.status === 'PLAYING') {
      e.status = 'PAUSED';
      setGameState('PAUSED');
    } else if (e.status === 'PAUSED') {
      e.status = 'PLAYING';
      setGameState('PLAYING');
    }
  }, []);

  const returnToMenu = useCallback(() => {
    const e = engineRef.current;
    e.status = 'MENU';
    e.entities = [];
    e.beams = [];
    e.popups = [];
    setSummary(null);
    setGameState('MENU');
    syncHudFromEngine();
  }, [syncHudFromEngine]);

  const handleToggleMute = useCallback(() => {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    setMuted(next);
  }, []);

  /**
   * Fires an AR pulse at viewport coordinates (x, y) and evaluates 2.5D hit-testing.
   */
  const fireAt = useCallback(
    (targetX: number, targetY: number) => {
      const e = engineRef.current;
      if (e.status !== 'PLAYING') return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      e.shots += 1;
      e.recoil = 1;

      // Project all active entities and evaluate nearest-first hit candidates
      const candidates = e.entities
        .map((entity) => ({
          entity,
          proj: projectEntity(entity, width, height, e.camYaw, e.camPitch),
        }))
        .map((item) => {
          const dx = targetX - item.proj.x;
          const dy = targetY - item.proj.y;
          const dist = Math.hypot(dx, dy);
          const hitRadius = Math.max(item.proj.radius * 1.38, 28);
          return { ...item, dist, hitRadius };
        })
        .filter((item) => item.dist <= item.hitRadius)
        .sort((a, b) => {
          // Prefer non-mine targets if overlapping within generous tap radius, otherwise frontmost
          if (a.entity.kind !== b.entity.kind) {
            if (a.entity.kind === 'mine' && b.dist < b.proj.radius * 1.1) return 1;
            if (b.entity.kind === 'mine' && a.dist < a.proj.radius * 1.1) return -1;
          }
          return a.entity.z - b.entity.z;
        });

      const emitterX = width * 0.5;
      const emitterY = height + 12;

      if (candidates.length === 0) {
        e.beams.push({
          fromX: emitterX,
          fromY: emitterY,
          toX: targetX,
          toY: targetY,
          color: '#38BDF8',
          life: 0.14,
          maxLife: 0.14,
          hit: false,
        });
        soundEngine.playFire(false);
        return;
      }

      const hitItem = candidates[0];
      const { entity, proj } = hitItem;

      // Remove hit entity
      e.entities = e.entities.filter((item) => item.id !== entity.id);

      if (entity.kind === 'mine') {
        // Penalty: shot a Decoy Mine
        e.combo = 0;
        e.shields = Math.max(0, e.shields - 1);
        e.shakeTrauma = 1.0;
        e.damageFlash = 1.0;
        e.hitStopTimer = GAME_CONFIG.HIT_STOP_DURATION_SEC * 1.2;

        e.beams.push({
          fromX: emitterX,
          fromY: emitterY,
          toX: proj.x,
          toY: proj.y,
          color: '#EF4444',
          life: 0.2,
          maxLife: 0.2,
          hit: true,
        });
        spawnBurst(proj.x, proj.y, '#EF4444', 18);
        addPopup(proj.x, proj.y - 12, 'DECOY HIT', '#FCA5A5', '-1 Shield · Combo Lost');
        soundEngine.playDamage();

        if (e.shields <= 0) {
          finishGame('shields_depleted');
          return;
        }
        syncHudFromEngine();
        return;
      }

      // Valid hit!
      e.hits += 1;
      e.combo += 1;
      if (e.combo > e.maxCombo) {
        e.maxCombo = e.combo;
      }

      const multiplier = Math.min(5, 1 + Math.floor((e.combo - 1) / 3));

      if (entity.kind === 'prism') {
        const pts = 100 * multiplier;
        e.score += pts;
        e.shakeTrauma = Math.max(e.shakeTrauma, 0.22);
        e.beams.push({
          fromX: emitterX,
          fromY: emitterY,
          toX: proj.x,
          toY: proj.y,
          color: '#38BDF8',
          life: 0.16,
          maxLife: 0.16,
          hit: true,
        });
        spawnBurst(proj.x, proj.y, '#38BDF8', 12);
        addPopup(
          proj.x,
          proj.y - 10,
          `+${pts}`,
          '#7DD3FC',
          multiplier > 1 ? `${multiplier}x Multiplier` : undefined
        );
        soundEngine.playFire(true);
        soundEngine.playTargetHit(e.combo, false);
      } else if (entity.kind === 'relic') {
        e.combo += 1;
        if (e.combo > e.maxCombo) e.maxCombo = e.combo;
        const relicMult = Math.min(5, 1 + Math.floor((e.combo - 1) / 3));
        const pts = 250 * relicMult;
        e.score += pts;
        e.shakeTrauma = Math.max(e.shakeTrauma, 0.42);
        e.hitStopTimer = GAME_CONFIG.HIT_STOP_DURATION_SEC;
        e.beams.push({
          fromX: emitterX,
          fromY: emitterY,
          toX: proj.x,
          toY: proj.y,
          color: '#FBBF24',
          life: 0.18,
          maxLife: 0.18,
          hit: true,
        });
        spawnBurst(proj.x, proj.y, '#FBBF24', 18);
        addPopup(proj.x, proj.y - 12, `+${pts}`, '#FDE68A', 'Solar Relic');
        soundEngine.playFire(true);
        soundEngine.playTargetHit(e.combo, true);
      } else if (entity.kind === 'drone') {
        const pts = 150 * multiplier;
        e.score += pts;
        e.shakeTrauma = Math.max(e.shakeTrauma, 0.35);
        e.beams.push({
          fromX: emitterX,
          fromY: emitterY,
          toX: proj.x,
          toY: proj.y,
          color: '#FB923C',
          life: 0.17,
          maxLife: 0.17,
          hit: true,
        });
        spawnBurst(proj.x, proj.y, '#FB923C', 16);
        addPopup(proj.x, proj.y - 10, `+${pts}`, '#FDBA74', 'Drone Intercepted');
        soundEngine.playFire(true);
        soundEngine.playTargetHit(e.combo, false);
      } else if (entity.kind === 'aegis') {
        const pts = 150 * multiplier;
        e.score += pts;
        const gainedShield = e.shields < GAME_CONFIG.MAX_SHIELDS;
        e.shields = Math.min(GAME_CONFIG.MAX_SHIELDS, e.shields + 1);
        e.timeLeft = Math.min(99, e.timeLeft + GAME_CONFIG.AEGIS_TIME_BONUS);
        e.shakeTrauma = Math.max(e.shakeTrauma, 0.3);
        e.beams.push({
          fromX: emitterX,
          fromY: emitterY,
          toX: proj.x,
          toY: proj.y,
          color: '#10B981',
          life: 0.18,
          maxLife: 0.18,
          hit: true,
        });
        spawnBurst(proj.x, proj.y, '#34D399', 16);
        addPopup(
          proj.x,
          proj.y - 12,
          gainedShield ? '+1 SHIELD' : `+${GAME_CONFIG.AEGIS_TIME_BONUS}s TIME`,
          '#6EE7B7',
          `+${pts} pts · +${GAME_CONFIG.AEGIS_TIME_BONUS}s`
        );
        soundEngine.playAegisPickup();
      }

      if (e.score > e.highScore) {
        e.highScore = e.score;
        writeStoredHighScore(e.score);
      }

      syncHudFromEngine();
    },
    [addPopup, finishGame, spawnBurst, syncHudFromEngine]
  );

  // Keyboard controls: WASD / Arrows aim + pan, Space / Enter fires, P / Esc pauses, M mutes
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'm' || ev.key === 'M') {
        handleToggleMute();
        return;
      }
      if (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P') {
        if (engineRef.current.status === 'PLAYING' || engineRef.current.status === 'PAUSED') {
          togglePause();
        }
        return;
      }
      if ((ev.key === ' ' || ev.key === 'Enter') && engineRef.current.status === 'PLAYING') {
        ev.preventDefault();
        fireAt(engineRef.current.aimX, engineRef.current.aimY);
        return;
      }
      keysPressedRef.current.add(ev.key.toLowerCase());
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      keysPressedRef.current.delete(ev.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [fireAt, handleToggleMute, togglePause]);

  // Main 60fps requestAnimationFrame loop with DPR canvas sizing and clean teardown
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccumulator = 0;
    let menuAmbientTimer = 0;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const e = engineRef.current;
      if (!e.aimInitialized) {
        e.aimX = rect.width * 0.5;
        e.aimY = rect.height * 0.5;
        e.aimInitialized = true;
      }
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const e = engineRef.current;

      // Update camera parallax from DeviceOrientation + subtle pointer offset
      const tilt = tiltRef.current;
      const pointerNormX = width > 0 ? (e.aimX / width - 0.5) * 2 : 0;
      const pointerNormY = height > 0 ? (e.aimY / height - 0.5) * 2 : 0;
      const targetYaw = tilt.active ? tilt.yaw * 0.75 + pointerNormX * 0.15 : pointerNormX * 0.22;
      const targetPitch = tilt.active ? tilt.pitch * 0.65 + pointerNormY * 0.15 : pointerNormY * 0.18;

      e.camYaw += (targetYaw - e.camYaw) * Math.min(1, rawDt * 10);
      e.camPitch += (targetPitch - e.camPitch) * Math.min(1, rawDt * 10);

      // Handle keyboard reticle steering during PLAYING
      if (e.status === 'PLAYING') {
        const keys = keysPressedRef.current;
        const speed = Math.min(width, height) * 0.95;
        let dx = 0;
        let dy = 0;
        if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
        if (keys.has('arrowright') || keys.has('d')) dx += 1;
        if (keys.has('arrowup') || keys.has('w')) dy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) dy += 1;
        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          e.aimX = Math.max(20, Math.min(width - 20, e.aimX + (dx / len) * speed * rawDt));
          e.aimY = Math.max(60, Math.min(height - 20, e.aimY + (dy / len) * speed * rawDt));
        }
      }

      // Update game simulation
      if (e.status === 'MENU') {
        e.elapsed += rawDt;
        menuAmbientTimer -= rawDt;
        if (menuAmbientTimer <= 0 && e.entities.length < 4) {
          spawnEntity(Math.random() < 0.25 ? 'relic' : 'prism');
          menuAmbientTimer = 1.6;
        }
        e.entities.forEach((ent) => {
          ent.z -= ent.vz * 0.45 * rawDt;
          ent.rotation += ent.spin * rawDt;
          ent.spawnProgress = Math.min(1, ent.spawnProgress + rawDt * 3);
        });
        e.entities = e.entities.filter((ent) => ent.z > 0.08);
      } else if (e.status === 'PLAYING') {
        // Hit-stop freeze frame for tactile impact feel
        let simDt = rawDt;
        if (e.hitStopTimer > 0) {
          e.hitStopTimer = Math.max(0, e.hitStopTimer - rawDt);
          simDt = rawDt * 0.12;
        }

        e.elapsed += simDt;
        e.timeLeft = Math.max(0, e.timeLeft - rawDt);
        e.waveTimer += rawDt;
        if (e.waveBannerTimer > 0) {
          e.waveBannerTimer = Math.max(0, e.waveBannerTimer - rawDt);
        }

        // Wave progression
        if (e.waveTimer >= GAME_CONFIG.WAVE_DURATION_SECONDS) {
          e.waveTimer = 0;
          e.wave += 1;
          e.timeLeft = Math.min(99, e.timeLeft + GAME_CONFIG.WAVE_CLEAR_TIME_BONUS);
          e.waveBannerText = `Wave ${e.wave} · +${GAME_CONFIG.WAVE_CLEAR_TIME_BONUS}s Bonus`;
          e.waveBannerTimer = 2.4;
          e.waveFlash = 0.85;
          soundEngine.playWaveUp();
          syncHudFromEngine();
        }

        // Time up -> Victory Summary
        if (e.timeLeft <= 0) {
          finishGame('time_up');
        }

        // Spawner escalation
        e.spawnTimer -= simDt;
        if (e.spawnTimer <= 0) {
          spawnEntity();
          // Occasional double-spawn on higher waves
          if (e.wave >= 3 && Math.random() < 0.28) {
            spawnEntity();
          }
          const interval = Math.max(
            GAME_CONFIG.MIN_SPAWN_INTERVAL,
            GAME_CONFIG.BASE_SPAWN_INTERVAL - (e.wave - 1) * GAME_CONFIG.SPAWN_ACCELERATION_PER_WAVE
          );
          e.spawnTimer = interval * (0.8 + Math.random() * 0.4);
        }

        // Update entities in 3D space
        const survivors: GameEntity[] = [];
        for (const ent of e.entities) {
          ent.age += simDt;
          ent.spawnProgress = Math.min(1, ent.spawnProgress + simDt * 5);
          ent.rotation += ent.spin * simDt;

          // Subtle orbital drift + forward depth approach
          ent.x += (ent.vx + Math.sin(e.elapsed * 1.8 + ent.phase) * 0.08) * simDt;
          ent.y += (ent.vy + Math.cos(e.elapsed * 1.5 + ent.phase) * 0.06) * simDt;
          ent.z -= ent.vz * simDt;

          // Keep targets inside reasonable horizontal/vertical bounds
          if (ent.x < -1.25 || ent.x > 1.25) ent.vx *= -1;
          if (ent.y < -0.85 || ent.y > 0.85) ent.vy *= -1;

          // Check near-plane exit or timeout
          if (ent.kind === 'mine' && (ent.age >= ent.maxAge || ent.z <= 0.1)) {
            // Decoy mines pass harmlessly if not shot
            continue;
          }

          if (ent.z <= 0.06) {
            const proj = projectEntity(ent, width, height, e.camYaw, e.camPitch);
            if (ent.kind === 'drone') {
              // Breach Drone hits visor!
              e.shields = Math.max(0, e.shields - 1);
              e.combo = 0;
              e.shakeTrauma = 1.0;
              e.damageFlash = 1.0;
              spawnBurst(proj.x, proj.y, '#F97316', 18);
              addPopup(
                Math.max(70, Math.min(width - 70, proj.x)),
                Math.max(90, Math.min(height - 70, proj.y)),
                'VISOR BREACH',
                '#FB923C',
                '-1 Shield'
              );
              soundEngine.playDamage();
              if (e.shields <= 0) {
                finishGame('shields_depleted');
                break;
              }
              syncHudFromEngine();
            } else if (ent.kind === 'prism' || ent.kind === 'relic') {
              // Missed prism breaks combo
              if (e.combo > 0) {
                e.combo = 0;
                syncHudFromEngine();
              }
            }
            continue;
          }

          survivors.push(ent);
        }
        e.entities = survivors;
      }

      // Decay juice effects (particles, beams, popups, shake, flashes)
      const fxDt = e.status === 'PAUSED' ? 0 : rawDt;
      e.shakeTrauma = Math.max(0, e.shakeTrauma - fxDt * 2.8);
      e.damageFlash = Math.max(0, e.damageFlash - fxDt * 2.4);
      e.waveFlash = Math.max(0, e.waveFlash - fxDt * 1.6);
      e.recoil = Math.max(0, e.recoil - fxDt * 7.5);

      e.beams = e.beams
        .map((b) => ({ ...b, life: b.life - fxDt }))
        .filter((b) => b.life > 0);

      e.particles = e.particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx * fxDt,
          y: p.y + p.vy * fxDt,
          vy: p.vy + (p.shape === 'shard' ? 240 * fxDt : 0),
          rotation: p.rotation + p.spin * fxDt,
          life: p.life - fxDt,
        }))
        .filter((p) => p.life > 0);

      e.popups = e.popups
        .map((p) => ({
          ...p,
          y: p.y - 36 * fxDt,
          life: p.life - fxDt,
        }))
        .filter((p) => p.life > 0);

      // Periodic HUD sync (~10Hz) for smooth countdown timer
      if (e.status === 'PLAYING') {
        hudSyncAccumulator += rawDt;
        if (hudSyncAccumulator >= 0.1) {
          hudSyncAccumulator = 0;
          syncHudFromEngine();
        }
      }

      // --- RENDER PASS ---
      ctx.clearRect(0, 0, width, height);

      // Apply camera shake transform
      const shakeMag = e.shakeTrauma * e.shakeTrauma * 14;
      const shakeX = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;
      const shakeY = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. Background: Simulated AR Room Grid if live camera is not active
      if (!cameraActiveRef.current) {
        drawSimulatedArBackground(ctx, width, height, e.camYaw, e.camPitch, e.elapsed);
      }

      // 2. Subtle optical AR visor framing
      drawVisorFraming(ctx, width, height, e.camYaw, e.camPitch);

      // 3. Depth-sort entities far-to-near (largest z first) and draw
      const projected = e.entities
        .slice()
        .sort((a, b) => b.z - a.z)
        .map((entity) => ({
          entity,
          proj: projectEntity(entity, width, height, e.camYaw, e.camPitch),
        }));

      let hoveredKind: EntityKind | null = null;
      for (const item of projected) {
        const dist = Math.hypot(e.aimX - item.proj.x, e.aimY - item.proj.y);
        const hitR = Math.max(item.proj.radius * 1.38, 28);
        const isHovered = e.status === 'PLAYING' && dist <= hitR;
        if (isHovered) {
          hoveredKind = item.entity.kind;
        }
        drawEntity(ctx, item.entity, item.proj, e.elapsed, isHovered);
      }

      // 4. Beams, Particles, Popups
      drawBeams(ctx, e.beams);
      drawParticles(ctx, e.particles);
      drawPopups(ctx, e.popups);

      // 5. Optical aiming reticle during active play
      if (e.status === 'PLAYING') {
        drawReticle(ctx, e.aimX, e.aimY, hoveredKind, e.recoil);
      }

      ctx.restore();

      // 6. Screen-edge damage / wave flashes
      if (e.damageFlash > 0.01) {
        ctx.save();
        const dmgGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.25,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        dmgGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        dmgGrad.addColorStop(1, `rgba(239, 68, 68, ${e.damageFlash * 0.45})`);
        ctx.fillStyle = dmgGrad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      if (e.waveFlash > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(251, 191, 36, ${e.waveFlash * 0.12})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [addPopup, finishGame, spawnBurst, spawnEntity, syncHudFromEngine, tiltRef]);

  const handlePointerMove = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    engineRef.current.aimX = ev.clientX - rect.left;
    engineRef.current.aimY = ev.clientY - rect.top;
    engineRef.current.aimInitialized = true;
  };

  const handlePointerDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (engineRef.current.status !== 'PLAYING') return;
    soundEngine.unlock();
    const rect = ev.currentTarget.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    engineRef.current.aimX = x;
    engineRef.current.aimY = y;
    engineRef.current.aimInitialized = true;
    fireAt(x, y);
  };

  return (
    <main className="game-surface relative h-dvh w-screen overflow-hidden bg-slate-950">
      {/* Live Camera AR Feed Layer */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
          cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Interactive 2.5D AR Overlay & Simulated Grid Canvas */}
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        className="game-surface absolute inset-0 h-full w-full cursor-crosshair"
      />

      {/* Minimal High-Contrast HUD */}
      <GameHUD
        gameState={gameState}
        hud={hud}
        muted={muted}
        cameraStatus={cameraStatus}
        statusMessage={statusMessage}
        onToggleMute={handleToggleMute}
        onTogglePause={togglePause}
        onRetryCamera={retryCamera}
      />

      {/* State Machine Overlays */}
      {gameState === 'MENU' && (
        <MenuOverlay
          highScore={hud.highScore}
          cameraStatus={cameraStatus}
          preference={preference}
          tiltSupported={tiltSupported}
          onSelectPreference={setPreference}
          onStartGame={startNewRun}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseOverlay
          preference={preference}
          onSelectPreference={setPreference}
          onResume={togglePause}
          onRestart={startNewRun}
          onMainMenu={returnToMenu}
        />
      )}

      {gameState === 'GAME_OVER' && summary && (
        <EndOverlay
          summary={summary}
          onPlayAgain={startNewRun}
          onMainMenu={returnToMenu}
        />
      )}

      <OfflineIndicator />
    </main>
  );
}
