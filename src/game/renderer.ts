import type { FloatingPopup, GameEntity, Particle, PulseBeam } from '../types/game';

export interface ProjectedPoint {
  x: number;
  y: number;
  radius: number;
  scale: number;
}

/**
 * Projects a 3D world-space entity onto 2D viewport coordinates using
 * perspective division and camera look-around offsets (from gyro tilt or keyboard/pointer pan).
 */
export function projectEntity(
  entity: GameEntity,
  width: number,
  height: number,
  camYaw: number,
  camPitch: number
): ProjectedPoint {
  const minDim = Math.min(width, height);
  // Perspective factor: closer objects (smaller z) expand smoothly
  const depthFactor = 1 / (0.34 + entity.z * 1.55);

  const relX = entity.x - camYaw * 0.65;
  const relY = entity.y - camPitch * 0.55;

  const screenX = width * 0.5 + relX * minDim * 0.44 * depthFactor;
  const screenY = height * 0.5 + relY * minDim * 0.44 * depthFactor;
  const screenRadius = entity.radius * minDim * 0.14 * depthFactor * entity.spawnProgress;

  return {
    x: screenX,
    y: screenY,
    radius: Math.max(4, screenRadius),
    scale: depthFactor,
  };
}

/**
 * Draws a responsive 3D perspective architectural AR grid when camera access
 * is denied, unavailable, or manually toggled to Simulated AR mode.
 */
export function drawSimulatedArBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camYaw: number,
  camPitch: number,
  timeSec: number
): void {
  // Deep slate architectural backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#050912');
  bg.addColorStop(0.48, '#0b1424');
  bg.addColorStop(1, '#070d18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const vx = width * 0.5 - camYaw * width * 0.22;
  const vy = height * 0.46 - camPitch * height * 0.18;

  // Subtle radial horizon glow
  const glow = ctx.createRadialGradient(vx, vy, 10, vx, vy, Math.max(width, height) * 0.6);
  glow.addColorStop(0, 'rgba(14, 165, 233, 0.14)');
  glow.addColorStop(0.5, 'rgba(15, 23, 42, 0.05)');
  glow.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.lineWidth = 1;

  // Perspective floor and ceiling radial grid lines
  const numCols = 14;
  for (let i = -numCols; i <= numCols; i++) {
    const spread = i / numCols;
    const floorEndX = vx + spread * width * 1.45;
    const ceilEndX = vx + spread * width * 1.25;

    ctx.strokeStyle = i === 0 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(56, 189, 248, 0.09)';
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.lineTo(floorEndX, height + 20);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.lineTo(ceilEndX, -20);
    ctx.stroke();
  }

  // Animated scrolling depth rings along the floor plane
  const ringCount = 9;
  const scrollOffset = (timeSec * 0.35) % 1;
  for (let i = 0; i < ringCount; i++) {
    const t = (i + scrollOffset) / ringCount;
    // Quadratic spacing creates natural 3D foreshortening
    const easeT = t * t;
    const floorY = vy + easeT * (height - vy + 20);
    const ceilY = vy - easeT * (vy + 20);

    ctx.strokeStyle = `rgba(56, 189, 248, ${0.05 + easeT * 0.16})`;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    ctx.strokeStyle = `rgba(148, 163, 184, ${0.03 + easeT * 0.07})`;
    ctx.beginPath();
    ctx.moveTo(0, ceilY);
    ctx.lineTo(width, ceilY);
    ctx.stroke();
  }

  // Spatial anchor calibration markers in the room
  const anchors = [
    { ax: -0.55, ay: -0.3 },
    { ax: 0.55, ay: -0.3 },
    { ax: -0.65, ay: 0.35 },
    { ax: 0.65, ay: 0.35 },
  ];
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  anchors.forEach(({ ax, ay }) => {
    const px = vx + ax * Math.min(width, height) * 0.55;
    const py = vy + ay * Math.min(width, height) * 0.48;
    const s = 7;
    ctx.beginPath();
    ctx.moveTo(px - s, py);
    ctx.lineTo(px + s, py);
    ctx.moveTo(px, py - s);
    ctx.lineTo(px, py + s);
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Draws subtle AR visor corner brackets and horizon reference lines over live or simulated feed.
 */
export function drawVisorFraming(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camYaw: number,
  camPitch: number
): void {
  ctx.save();
  const pad = Math.max(18, Math.min(width, height) * 0.035);
  const len = 22;

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 1.5;

  // Top-left, Top-right, Bottom-left, Bottom-right optical brackets
  const corners = [
    [pad, pad, 1, 1],
    [width - pad, pad, -1, 1],
    [pad, height - pad, 1, -1],
    [width - pad, height - pad, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * len);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * len, cy);
    ctx.stroke();
  });

  // Subtle center horizon reference tick reflecting tilt
  const horizonY = height * 0.5 - camPitch * 28;
  const horizonX = width * 0.5 - camYaw * 28;
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(horizonX - 42, horizonY);
  ctx.lineTo(horizonX - 24, horizonY);
  ctx.moveTo(horizonX + 24, horizonY);
  ctx.lineTo(horizonX + 42, horizonY);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders a 2.5D faceted AR game entity with dark contrast backing so it
 * remains crisp over any real-world camera lighting.
 */
export function drawEntity(
  ctx: CanvasRenderingContext2D,
  entity: GameEntity,
  proj: ProjectedPoint,
  timeSec: number,
  isHovered: boolean
): void {
  const { x, y, radius } = proj;
  ctx.save();
  ctx.translate(x, y);

  // Dark optical contrast shadow/halo behind entity
  const halo = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.45);
  halo.addColorStop(0, 'rgba(2, 6, 23, 0.65)');
  halo.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Lock-on bracket highlight when reticle hovers within hit radius
  if (isHovered) {
    ctx.save();
    ctx.strokeStyle = entity.kind === 'mine' ? '#EF4444' : '#FBBF24';
    ctx.lineWidth = 2;
    const b = radius * 1.25;
    const arm = Math.max(6, radius * 0.35);
    [
      [-b, -b, 1, 1],
      [b, -b, -1, 1],
      [-b, b, 1, -1],
      [b, b, -1, -1],
    ].forEach(([bx, by, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(bx, by + sy * arm);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + sx * arm, by);
      ctx.stroke();
    });
    ctx.restore();
  }

  switch (entity.kind) {
    case 'prism': {
      // Orbiting telemetry ring
      ctx.save();
      ctx.rotate(-entity.rotation * 0.6);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([radius * 0.55, radius * 0.35]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Faceted Sky Prism octagon
      ctx.rotate(entity.rotation);
      const sides = 6;
      const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(0.45, '#0EA5E9');
      grad.addColorStop(1, '#0369A1');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner facet diamond
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.55);
      ctx.lineTo(radius * 0.42, 0);
      ctx.lineTo(0, radius * 0.55);
      ctx.lineTo(-radius * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'relic': {
      // High-value Solar Relic diamond with golden aura
      ctx.save();
      ctx.rotate(entity.rotation * 1.2);
      const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      grad.addColorStop(0, '#FEF3C7');
      grad.addColorStop(0.5, '#F59E0B');
      grad.addColorStop(1, '#B45309');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? radius * 1.08 : radius * 0.52;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bright core
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'aegis': {
      // Emerald Shield + Time Orb
      const pulse = 1 + Math.sin(timeSec * 6 + entity.phase) * 0.06;
      ctx.scale(pulse, pulse);

      const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.1, 0, 0, radius);
      grad.addColorStop(0, '#D1FAE5');
      grad.addColorStop(0.55, '#10B981');
      grad.addColorStop(1, '#047857');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Explicit '+' glyph for accessibility
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2.5, radius * 0.18);
      ctx.lineCap = 'round';
      const arm = radius * 0.42;
      ctx.beginPath();
      ctx.moveTo(-arm, 0);
      ctx.lineTo(arm, 0);
      ctx.moveTo(0, -arm);
      ctx.lineTo(0, arm);
      ctx.stroke();
      break;
    }

    case 'drone': {
      // Incoming Breach Drone — shrinking urgency ring shows proximity to visor breach
      const urgency = Math.max(0, Math.min(1, 1 - (entity.z - 0.06) / 0.94));
      const ringRadius = radius * (1.85 - urgency * 0.72);
      ctx.strokeStyle = urgency > 0.65 ? '#EF4444' : '#FB923C';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(entity.rotation);
      const grad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
      grad.addColorStop(0, '#FFEDD5');
      grad.addColorStop(0.5, '#F97316');
      grad.addColorStop(1, '#9A3412');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i % 2 === 0 ? radius * 1.05 : radius * 0.75;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner target lens
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mine': {
      // Coral Spiked Decoy Mine — DO NOT SHOOT
      ctx.save();
      ctx.rotate(entity.rotation * 0.5);
      const grad = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius);
      grad.addColorStop(0, '#FCA5A5');
      grad.addColorStop(0.55, '#EF4444');
      grad.addColorStop(1, '#7F1D1D');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#FECACA';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const spikes = 16;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const r = i % 2 === 0 ? radius * 1.12 : radius * 0.68;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Clear white 'X' warning symbol (non-hue-only hazard affordance)
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2.5, radius * 0.17);
      ctx.lineCap = 'round';
      const s = radius * 0.34;
      ctx.beginPath();
      ctx.moveTo(-s, -s);
      ctx.lineTo(s, s);
      ctx.moveTo(s, -s);
      ctx.lineTo(-s, s);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws the interactive AR optical reticle at the player's pointer/keyboard aim coordinates.
 */
export function drawReticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hoveredKind: GameEntity['kind'] | null,
  recoil: number
): void {
  ctx.save();
  ctx.translate(x, y);

  const baseR = 20 + recoil * 10;
  let color = 'rgba(248, 250, 252, 0.88)';
  if (hoveredKind === 'mine') {
    color = '#EF4444';
  } else if (hoveredKind !== null) {
    color = '#FBBF24';
  }

  // Dark contrast outline for visibility on bright camera backgrounds
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, baseR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, baseR, 0, Math.PI * 2);
  ctx.stroke();

  // Four precision crosshairs
  const inner = 7;
  const outer = baseR + 7;
  ctx.beginPath();
  ctx.moveTo(-outer, 0);
  ctx.lineTo(-inner, 0);
  ctx.moveTo(inner, 0);
  ctx.lineTo(outer, 0);
  ctx.moveTo(0, -outer);
  ctx.lineTo(0, -inner);
  ctx.moveTo(0, inner);
  ctx.lineTo(0, outer);
  ctx.stroke();

  // Center pin dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawBeams(ctx: CanvasRenderingContext2D, beams: PulseBeam[]): void {
  beams.forEach((b) => {
    const t = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.lineCap = 'round';

    // Outer beam glow
    ctx.strokeStyle = b.color;
    ctx.lineWidth = (b.hit ? 7 : 4) * t;
    ctx.beginPath();
    ctx.moveTo(b.fromX, b.fromY);
    ctx.lineTo(b.toX, b.toY);
    ctx.stroke();

    // Crisp white core
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = (b.hit ? 2.5 : 1.4) * t;
    ctx.beginPath();
    ctx.moveTo(b.fromX, b.fromY);
    ctx.lineTo(b.toX, b.toY);
    ctx.stroke();

    // Impact ring at destination
    const ringR = (1 - t) * (b.hit ? 38 : 20) + 6;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2 * t;
    ctx.beginPath();
    ctx.arc(b.toX, b.toY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  });
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  particles.forEach((p) => {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = t * p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5 * t;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (1.8 - t), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'shard') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.65, p.size * 0.6);
      ctx.lineTo(-p.size * 0.65, p.size * 0.4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function drawPopups(ctx: CanvasRenderingContext2D, popups: FloatingPopup[]): void {
  popups.forEach((p) => {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);

    if (p.subtext) {
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.strokeText(p.subtext, p.x, p.y + 18);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(p.subtext, p.x, p.y + 18);
    }
    ctx.restore();
  });
}
