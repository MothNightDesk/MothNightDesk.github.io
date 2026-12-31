// Apsides — Deterministic Velocity-Verlet N-Body Orbital Physics Engine
// Shared by the browser app and the Node.js level verifier.

export const WORLD_W = 1000;
export const WORLD_H = 640;
export const G_CONST = 18000;
export const SOFTENING_SQ = 16; // 4^2
export const DT = 0.016;
export const SUBSTEPS = 4;
export const MAX_STEPS = 720; // ~11.5 seconds of simulated flight
export const MIN_SPEED = 90;
export const MAX_SPEED = 420;

export function computeAccel(x, y, bodies) {
  let ax = 0;
  let ay = 0;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const dx = b.x - x;
    const dy = b.y - y;
    const r2 = dx * dx + dy * dy + SOFTENING_SQ;
    const invR = 1 / Math.sqrt(r2);
    const invR3 = invR * invR * invR;
    const f = G_CONST * b.mass * invR3;
    ax += dx * f;
    ay += dy * f;
  }
  return { ax, ay };
}

export function stepProbe(state, bodies, dt = DT, substeps = SUBSTEPS) {
  const h = dt / substeps;
  let { x, y, vx, vy } = state;
  let { ax, ay } = computeAccel(x, y, bodies);

  for (let s = 0; s < substeps; s++) {
    const nx = x + vx * h + 0.5 * ax * h * h;
    const ny = y + vy * h + 0.5 * ay * h * h;
    const nextA = computeAccel(nx, ny, bodies);
    vx += 0.5 * (ax + nextA.ax) * h;
    vy += 0.5 * (ay + nextA.ay) * h;
    x = nx;
    y = ny;
    ax = nextA.ax;
    ay = nextA.ay;
  }

  state.x = x;
  state.y = y;
  state.vx = vx;
  state.vy = vy;
  return state;
}

export function simulateShot(level, angleDeg, speed, maxSteps = MAX_STEPS) {
  const rad = (angleDeg * Math.PI) / 180;
  const state = {
    x: level.launcher.x,
    y: level.launcher.y,
    vx: Math.cos(rad) * speed,
    vy: Math.sin(rad) * speed,
  };

  const rings = (level.rings || []).map((r) => ({ ...r, hit: false }));
  const trail = [{ x: state.x, y: state.y, spd: speed }];
  let minBodyDist = Infinity;
  let periapsis = null;
  let outcome = 'timeout';
  let steps = 0;

  for (let step = 1; step <= maxSteps; step++) {
    steps = step;
    stepProbe(state, level.bodies);
    const spd = Math.hypot(state.vx, state.vy);
    trail.push({ x: state.x, y: state.y, spd });

    // Check collisions with bodies
    for (let i = 0; i < level.bodies.length; i++) {
      const b = level.bodies[i];
      const d = Math.hypot(state.x - b.x, state.y - b.y);
      const surfDist = d - b.r;
      if (surfDist < minBodyDist) {
        minBodyDist = surfDist;
        periapsis = { x: state.x, y: state.y, dist: surfDist, bodyIndex: i };
      }
      if (d <= b.r + 3.5) {
        outcome = 'impact';
        return { outcome, steps, trail, ringsHit: rings.filter((r) => r.hit).length, totalRings: rings.length, periapsis };
      }
    }

    // Check starlight rings
    for (let i = 0; i < rings.length; i++) {
      if (!rings[i].hit) {
        const d = Math.hypot(state.x - rings[i].x, state.y - rings[i].y);
        if (d <= (rings[i].r || 24) + 4) {
          rings[i].hit = true;
        }
      }
    }

    // Check observatory dock
    const dockDist = Math.hypot(state.x - level.target.x, state.y - level.target.y);
    if (dockDist <= (level.target.r || 26)) {
      const allHit = rings.every((r) => r.hit);
      if (allHit) {
        outcome = 'docked';
        return { outcome, steps, trail, ringsHit: rings.length, totalRings: rings.length, periapsis };
      }
    }

    // Out of extended chart bounds
    if (state.x < -140 || state.x > WORLD_W + 140 || state.y < -140 || state.y > WORLD_H + 140) {
      outcome = 'escaped';
      return { outcome, steps, trail, ringsHit: rings.filter((r) => r.hit).length, totalRings: rings.length, periapsis };
    }
  }

  return { outcome, steps, trail, ringsHit: rings.filter((r) => r.hit).length, totalRings: rings.length, periapsis };
}

export function predictTrajectory(level, angleDeg, speed, previewSteps = 185) {
  const rad = (angleDeg * Math.PI) / 180;
  const state = {
    x: level.launcher.x,
    y: level.launcher.y,
    vx: Math.cos(rad) * speed,
    vy: Math.sin(rad) * speed,
  };
  const points = [{ x: state.x, y: state.y }];
  let minSurf = Infinity;
  let periapsis = null;

  for (let step = 1; step <= previewSteps; step++) {
    stepProbe(state, level.bodies);
    if (step % 2 === 0) points.push({ x: state.x, y: state.y });

    let hit = false;
    for (let i = 0; i < level.bodies.length; i++) {
      const b = level.bodies[i];
      const d = Math.hypot(state.x - b.x, state.y - b.y);
      const surf = d - b.r;
      if (surf < minSurf) {
        minSurf = surf;
        periapsis = { x: state.x, y: state.y };
      }
      if (d <= b.r + 3.5) {
        hit = true;
        break;
      }
    }
    if (hit) break;
    if (state.x < -120 || state.x > WORLD_W + 120 || state.y < -120 || state.y > WORLD_H + 120) break;
  }
  return { points, periapsis };
}

export function gravityPotential(x, y, bodies) {
  let phi = 0;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const d = Math.hypot(x - b.x, y - b.y) + 8;
    phi -= (b.mass * 100) / d;
  }
  return phi;
}
