/**
 * Core game state machine, entity models, and tuning constants for Prism Rift AR.
 */

export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type CameraStatus =
  | 'initializing'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'simulated';

export type ArBackgroundPreference = 'auto' | 'simulated';

/**
 * Distinct AR target & hazard archetypes:
 * - prism: Standard teal crystal target (+100 pts, builds combo)
 * - relic: Fast golden bonus diamond (+250 pts, +2 combo)
 * - aegis: Rare emerald shield/time pickup (+1 Shield, +5s Timer)
 * - drone: Incoming orange breach unit — blast before z reaches 0 or lose 1 Shield
 * - mine: Coral spiked decoy hazard — DO NOT SHOOT (blasting it costs 1 Shield & resets combo)
 */
export type EntityKind = 'prism' | 'relic' | 'aegis' | 'drone' | 'mine';

export interface GameEntity {
  id: number;
  kind: EntityKind;
  /** World space X (-1.3 to 1.3 around center) */
  x: number;
  /** World space Y (-0.9 to 0.9 around center) */
  y: number;
  /** Depth: 1.0 (far rift) -> 0.05 (near visor plane) */
  z: number;
  /** Base velocity in world space */
  vx: number;
  vy: number;
  vz: number;
  /** Current rotation angle & spin rate (radians) */
  rotation: number;
  spin: number;
  /** Phase offset for subtle hover/orbit motion */
  phase: number;
  /** Base world radius before perspective scaling */
  radius: number;
  /** Remaining age/TTL for mines that auto-clear safely */
  age: number;
  maxAge: number;
  /** Hit-flash countdown when damaged or spawning */
  spawnProgress: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'shard' | 'ring' | 'spark';
  rotation: number;
  spin: number;
}

export interface PulseBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  life: number;
  maxLife: number;
  hit: boolean;
}

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RunSummary {
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  wave: number;
  maxCombo: number;
  hits: number;
  shots: number;
  victory: boolean;
  reason: 'time_up' | 'shields_depleted';
}

export interface HudSnapshot {
  score: number;
  highScore: number;
  timeLeft: number;
  shields: number;
  maxShields: number;
  combo: number;
  wave: number;
  waveBannerText: string | null;
}

/**
 * Central gameplay tuning configuration.
 * Modify these constants to adjust match length, difficulty scaling, or wave pace.
 */
export const GAME_CONFIG = {
  INITIAL_TIME_SECONDS: 60,
  MAX_SHIELDS: 3,
  WAVE_DURATION_SECONDS: 18,
  WAVE_CLEAR_TIME_BONUS: 6,
  AEGIS_TIME_BONUS: 5,
  BASE_SPAWN_INTERVAL: 1.05,
  MIN_SPAWN_INTERVAL: 0.34,
  SPAWN_ACCELERATION_PER_WAVE: 0.09,
  HIT_STOP_DURATION_SEC: 0.036,
  HIGH_SCORE_STORAGE_KEY: 'prism_rift_ar_high_score_v1',
  MUTE_STORAGE_KEY: 'prism_rift_ar_muted_v1',
} as const;
