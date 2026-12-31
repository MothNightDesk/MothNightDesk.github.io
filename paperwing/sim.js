// Paperwing — Deterministic 2D Thin-Airfoil Aerodynamics & Thermal Engine
// Shared by browser runtime, trajectory preview, and Node.js course verifier.

export const WORLD_W = 1000;
export const WORLD_H = 620;
export const DT = 1 / 60;
export const SUBSTEPS = 4;
export const GRAVITY = 215; // px/s^2 (scaled for graceful paper-glider tempo)

export const FOLDS = {
  dart: {
    id: 'dart',
    name: 'Dart',
    kanji: '矢',
    desc: 'Fast, low-drag, pierces headwinds',
    mass: 1.02,
    wingArea: 0.78,
    liftScale: 0.0082,
    dragBase: 0.00115,
    inducedDrag: 0.0052,
    stability: 6.2,
    pitchDamp: 4.8,
    pitchRate: 2.3,
    baseTrimAlpha: 0.08,
    maxSpeed: 540,
    color: '#fdf9f0',
    accent: '#c93b2b',
  },
  swallow: {
    id: 'swallow',
    name: 'Swallow',
    kanji: '燕',
    desc: 'Balanced glide & agile thermal turns',
    mass: 0.94,
    wingArea: 1.02,
    liftScale: 0.0108,
    dragBase: 0.00145,
    inducedDrag: 0.0048,
    stability: 6.6,
    pitchDamp: 5.2,
    pitchRate: 2.8,
    baseTrimAlpha: 0.11,
    maxSpeed: 470,
    color: '#fcf6e8',
    accent: '#2e5b78',
  },
  crane: {
    id: 'crane',
    name: 'Crane',
    kanji: '鶴',
    desc: 'Wide wings, floats effortlessly on thermals',
    mass: 0.85,
    wingArea: 1.28,
    liftScale: 0.0138,
    dragBase: 0.00195,
    inducedDrag: 0.0044,
    stability: 7.0,
    pitchDamp: 5.6,
    pitchRate: 2.5,
    baseTrimAlpha: 0.14,
    maxSpeed: 410,
    color: '#fbf3e0',
    accent: '#b87a24',
  },
};

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Sample local wind velocity (wx, wy) in px/s at (x, y).
 * Screen coords: +x right, +y down (so rising thermal has negative wy).
 */
export function sampleWind(x, y, course) {
  let wx = course.windX || 0;
  let wy = course.windY || 0;

  const thermals = course.thermals || [];
  for (let i = 0; i < thermals.length; i++) {
    const t = thermals[i];
    if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
      // Smooth horizontal bell curve & gentle vertical feathering at top/bottom
      const u = (x - t.x) / t.w;
      const v = (y - t.y) / t.h;
      const hx = Math.sin(Math.PI * u);
      const hy = Math.min(1, Math.min(v * 5, (1 - v) * 5));
      const w = hx * hy;
      wx += (t.vx || 0) * w;
      wy += (t.vy || 0) * w;
    }
  }
  return { wx, wy };
}

/**
 * Create initial glider state from launch parameters.
 * angleDeg: -50 (up) to +35 (down), where 0 is straight right.
 * power: 0.35 to 1.0
 * trim: -1.0 (nose down) to +1.0 (nose up)
 */
export function createGliderState(course, { foldId = 'swallow', angleDeg = -12, power = 0.72, trim = 0.0 }) {
  const fold = FOLDS[foldId] || FOLDS.swallow;
  const rad = (angleDeg * Math.PI) / 180;
  const speed = 175 + power * 235;
  return {
    x: course.launch.x,
    y: course.launch.y,
    vx: Math.cos(rad) * speed,
    vy: Math.sin(rad) * speed,
    pitch: rad,
    omega: 0,
    foldId: fold.id,
    trim: clamp(trim, -1, 1),
    time: 0,
    status: 'flying', // 'flying' | 'landed' | 'crashed' | 'oob'
    stallFactor: 0,
    airspeed: speed,
    alpha: 0,
    collectedRings: [],
    landingSpeed: 0,
    reason: '',
  };
}

function pointInRect(x, y, r, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

/**
 * Advance glider by one frame (DT) using SUBSTEPS.
 * pitchInput: -1 (nose down) to +1 (pull up), 0 for hands-free trim flight.
 */
export function stepGlider(state, course, pitchInput = 0) {
  if (state.status !== 'flying') return state;

  const fold = FOLDS[state.foldId] || FOLDS.swallow;
  const h = DT / SUBSTEPS;

  for (let s = 0; s < SUBSTEPS; s++) {
    const prevX = state.x;
    const prevY = state.y;

    const { wx, wy } = sampleWind(state.x, state.y, course);
    const rvx = state.vx - wx;
    const rvy = state.vy - wy;
    const speedSq = rvx * rvx + rvy * rvy;
    const speed = Math.sqrt(speedSq) || 0.001;

    // Flight path angle relative to air
    const gamma = Math.atan2(rvy, rvx);
    // Angle of attack: positive when nose is pitched UP above relative velocity
    const alpha = wrapAngle(gamma - state.pitch);

    // Smooth thin-airfoil lift curve with realistic stall beyond ~20 deg (0.35 rad)
    const absA = Math.abs(alpha);
    const stallStart = 0.34;
    let cl;
    let stall = 0;
    if (absA <= stallStart) {
      cl = Math.sin(2.2 * alpha);
    } else {
      const over = Math.min(1, (absA - stallStart) / 0.55);
      stall = over;
      const peak = Math.sin(2.2 * stallStart) * Math.sign(alpha);
      const postStall = 0.55 * Math.sin(2 * alpha);
      cl = peak * (1 - over) + postStall * over;
    }

    // Lift & Drag forces (scaled by mass)
    const liftAcc = (fold.liftScale * speedSq * cl) / fold.mass;
    const cd = fold.dragBase + fold.inducedDrag * (alpha * alpha) + stall * 0.0065;
    const dragAcc = (cd * speedSq) / fold.mass;

    // Lift direction: perpendicular to relative air velocity (upward when moving right)
    const liftNx = Math.sin(gamma);
    const liftNy = -Math.cos(gamma);

    // Drag direction: opposite relative air velocity
    const dragNx = -rvx / speed;
    const dragNy = -rvy / speed;

    // Subtle upward thermal buoyancy for paper's lightness
    const ax = liftAcc * liftNx + dragAcc * dragNx;
    const ay = GRAVITY + liftAcc * liftNy + dragAcc * dragNy;

    // Pitch dynamics: glider weathervanes toward desired equilibrium AoA (trim + active input)
    const targetAlpha = fold.baseTrimAlpha + state.trim * 0.16 + clamp(pitchInput, -1, 1) * 0.22;
    const desiredPitch = wrapAngle(gamma - targetAlpha);
    const pitchErr = wrapAngle(desiredPitch - state.pitch);
    const aeroAuthority = clamp(speed / 170, 0.25, 1.8);
    const alphaTorque = pitchErr * fold.stability * aeroAuthority - state.omega * fold.pitchDamp;

    state.omega += alphaTorque * h;
    state.pitch = wrapAngle(state.pitch + state.omega * h);

    // Soft pitch limits so paper glider doesn't spin wildly
    if (state.pitch < -1.18) {
      state.pitch = -1.18;
      if (state.omega < 0) state.omega *= 0.2;
    } else if (state.pitch > 1.18) {
      state.pitch = 1.18;
      if (state.omega > 0) state.omega *= 0.2;
    }

    state.vx += ax * h;
    state.vy += ay * h;

    // Gentle speed cap to prevent numerical blowup
    const vMag = Math.hypot(state.vx, state.vy);
    if (vMag > fold.maxSpeed) {
      const k = fold.maxSpeed / vMag;
      state.vx *= k;
      state.vy *= k;
    }

    state.x += state.vx * h;
    state.y += state.vy * h;
    state.time += h;
    state.airspeed = speed;
    state.alpha = alpha;
    state.stallFactor = stall;

    // Check vermilion paper rings
    const rings = course.rings || [];
    for (let i = 0; i < rings.length; i++) {
      if (state.collectedRings.includes(i)) continue;
      const ring = rings[i];
      const d = Math.hypot(state.x - ring.x, state.y - ring.y);
      if (d <= ring.r + 9) {
        state.collectedRings.push(i);
      }
    }

    // Check tatami landing pad
    const pad = course.pad;
    if (pad) {
      const withinX = state.x >= pad.x - 4 && state.x <= pad.x + pad.w + 4;
      const crossedTop = prevY <= pad.y + 4 && state.y >= pad.y - 5 && state.y <= pad.y + 18;
      if (withinX && crossedTop && state.vy >= -25) {
        state.y = pad.y - 4;
        state.landingSpeed = Math.hypot(state.vx, state.vy);
        state.status = 'landed';
        state.reason = 'Soft landing on the tatami mat';
        return state;
      }
    }

    // Check obstacles
    const obstacles = course.obstacles || [];
    const noseX = state.x + Math.cos(state.pitch) * 11;
    const noseY = state.y + Math.sin(state.pitch) * 11;
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      if (pointInRect(state.x, state.y, ob, 4) || pointInRect(noseX, noseY, ob, 2)) {
        state.status = 'crashed';
        state.reason = ob.label ? `Clipped the ${ob.label}` : 'Clipped an obstacle';
        return state;
      }
    }

    // Check ground & world bounds
    const groundY = course.groundY ?? WORLD_H - 36;
    if (state.y >= groundY) {
      state.y = groundY;
      state.status = 'crashed';
      state.reason = 'Settled in the courtyard';
      return state;
    }
    if (state.x < -30 || state.x > WORLD_W + 30 || state.y < -120) {
      state.status = 'oob';
      state.reason = 'Drifted beyond the courtyard';
      return state;
    }
    if (state.time > 26) {
      state.status = 'oob';
      state.reason = 'Breeze faded out';
      return state;
    }
  }

  return state;
}

/**
 * Simulate a full hands-free flight (or preview arc) deterministically.
 */
export function simulateFlight(course, params, maxFrames = 1400, sampleEvery = 2) {
  const state = createGliderState(course, params);
  const trail = [{ x: state.x, y: state.y, pitch: state.pitch, stall: 0 }];
  for (let f = 0; f < maxFrames; f++) {
    stepGlider(state, course, 0);
    if (f % sampleEvery === 0 || state.status !== 'flying') {
      trail.push({ x: state.x, y: state.y, pitch: state.pitch, stall: state.stallFactor });
    }
    if (state.status !== 'flying') break;
  }
  return { state, trail };
}
