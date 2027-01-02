// Exhibit No. 73 — Atwood's Machine (Trinity College, Cambridge, 1784)
// Exact two-phase diluted-gravity kinematics with slotted overweight rider,
// adjustable brass catch-ring, impact stage, and spoked pulley rotational inertia.

export const G_STD = 9.81; // m/s^2
export const TOWER_HEIGHT = 2.00; // meters

export const ATWOOD_PRESETS = [
  {
    id: 'cambridge1784',
    name: 'Cambridge 1784',
    subtitle: 'Classic 2-Phase Rider Trial',
    m1: 0.200,
    m2: 0.200,
    rider: 0.020,
    pulleyMass: 0.040,
    ringY: 0.70,
    stageY: 1.75,
    desc: 'Equal 200 g brass weights plus a 20 g slotted rider dilute gravity ~22×, then glide at constant velocity past the catch-ring.'
  },
  {
    id: 'slow50',
    name: '1:50 Slow Dilution',
    subtitle: 'Ultra-Gentle Acceleration',
    m1: 0.250,
    m2: 0.250,
    rider: 0.010,
    pulleyMass: 0.020,
    ringY: 0.80,
    stageY: 1.80,
    desc: 'A tiny 10 g rider over 500 g total mass slows free-fall 52-fold so every centimeter can be timed by ear.'
  },
  {
    id: 'pulleyInertia',
    name: 'Heavy Pulley Test',
    subtitle: 'Rotational Inertia I = ½ m_p R²',
    m1: 0.150,
    m2: 0.150,
    rider: 0.030,
    pulleyMass: 0.160,
    ringY: 0.75,
    stageY: 1.75,
    desc: 'A massive 160 g brass wheel adds ½ m_p = 80 g of effective rotational inertia, visibly reducing acceleration and creating T₁ ≠ T₂.'
  },
  {
    id: 'unbalanced',
    name: 'Unbalanced Drop',
    subtitle: 'Direct m₁ > m₂ (No Rider)',
    m1: 0.240,
    m2: 0.180,
    rider: 0.000,
    pulleyMass: 0.040,
    ringY: 0.75,
    stageY: 1.75,
    desc: 'Without a catchable rider, m₁ > m₂ accelerates continuously all the way to the brass impact stage.'
  }
];

/**
 * Compute exact Phase 1 (rider on) and Phase 2 (rider caught) accelerations,
 * silk cord tensions T1 & T2, predicted ring velocity, and transit times.
 */
export function computeAtwoodDynamics({ m1, m2, rider, pulleyMass, ringY, stageY, g = G_STD }) {
  const ipEff = 0.5 * pulleyMass; // solid disk pulley I/R^2 = 0.5 * m_p
  const m1Total = m1 + rider;

  // Phase 1: rider riding on m1
  const mEff1 = m1Total + m2 + ipEff;
  const a1 = ((m1Total - m2) * g) / mEff1;
  const T1_p1 = m1Total * (g - a1);
  const T2_p1 = m2 * (g + a1);

  // Phase 2: rider caught by ring (m1 alone)
  const mEff2 = m1 + m2 + ipEff;
  const a2 = ((m1 - m2) * g) / mEff2;
  const T1_p2 = m1 * (g - a2);
  const T2_p2 = m2 * (g + a2);

  // Analytical time & velocity at ringY (starting from y=0, v=0)
  const tRing = a1 > 1e-6 ? Math.sqrt((2 * ringY) / a1) : Infinity;
  const vRing = a1 > 1e-6 ? a1 * tRing : 0;

  // Analytical time from ringY to stageY
  const dist2 = Math.max(0, stageY - ringY);
  let dtPhase2 = Infinity;
  if (Math.abs(a2) < 1e-9) {
    dtPhase2 = vRing > 1e-6 ? dist2 / vRing : Infinity;
  } else if (vRing * vRing + 2 * a2 * dist2 >= 0) {
    dtPhase2 = (-vRing + Math.sqrt(vRing * vRing + 2 * a2 * dist2)) / a2;
  }
  const tStage = tRing + dtPhase2;

  return {
    a1,
    a2,
    T1_p1,
    T2_p1,
    T1_p2,
    T2_p2,
    tRing,
    vRing,
    dtPhase2,
    tStage,
    dilution: a1 > 1e-6 ? g / a1 : Infinity
  };
}

/**
 * Create live simulation state for Atwood's Machine.
 */
export function createAtwoodState(presetId = 'cambridge1784') {
  const p = ATWOOD_PRESETS.find(x => x.id === presetId) || ATWOOD_PRESETS[0];
  return {
    presetId: p.id,
    m1: p.m1,
    m2: p.m2,
    rider: p.rider,
    pulleyMass: p.pulleyMass,
    ringY: p.ringY,
    stageY: p.stageY,
    y: 0.0,            // m1 descent from top zero-mark (m)
    v: 0.0,            // m/s downward
    t: 0.0,            // elapsed drop time (s)
    running: false,
    riderCaught: false,
    hitStage: false,
    pulleyAngle: 0.0,  // rad
    caughtAtT: null,
    stageAtT: null,
    history: [{ t: 0, y: 0, v: 0 }]
  };
}

/**
 * Reset drop to y=0 while keeping current masses & ring/stage positions.
 */
export function resetAtwoodDrop(state) {
  state.y = 0.0;
  state.v = 0.0;
  state.t = 0.0;
  state.running = false;
  state.riderCaught = false;
  state.hitStage = false;
  state.caughtAtT = null;
  state.stageAtT = null;
  state.history = [{ t: 0, y: 0, v: 0 }];
}

/**
 * Advance Atwood's Machine by dt seconds with exact event handling at ringY & stageY.
 */
export function stepAtwood(state, dt) {
  const dyn = computeAtwoodDynamics(state);
  let event = null;
  if (!state.running || state.hitStage) return { dyn, event };

  const activeA = state.riderCaught ? dyn.a2 : dyn.a1;
  const nextY = state.y + state.v * dt + 0.5 * activeA * dt * dt;
  const nextV = state.v + activeA * dt;

  // Check if crossing catch-ring during this step
  if (!state.riderCaught && state.rider > 0 && state.y < state.ringY && nextY >= state.ringY) {
    // Interpolate exact crossing fraction
    const frac = (state.ringY - state.y) / Math.max(1e-9, nextY - state.y);
    const dt1 = dt * frac;
    state.t += dt1;
    state.v += activeA * dt1;
    state.y = state.ringY;
    state.riderCaught = true;
    state.caughtAtT = state.t;
    event = 'ring';

    // Advance remaining dt2 in Phase 2
    const dt2 = dt - dt1;
    state.y += state.v * dt2 + 0.5 * dyn.a2 * dt2 * dt2;
    state.v += dyn.a2 * dt2;
    state.t += dt2;
  } else {
    state.y = Math.max(0, nextY);
    state.v = nextV;
    state.t += dt;
  }

  // Check impact stage
  if (state.y >= state.stageY) {
    state.y = state.stageY;
    state.v = 0;
    state.hitStage = true;
    state.running = false;
    state.stageAtT = state.t;
    event = 'stage';
  }

  // Pulley rotation (radius R = 0.08 m)
  state.pulleyAngle = state.y / 0.08;

  // Record history for live v(t) & y(t) strip
  const last = state.history[state.history.length - 1];
  if (!last || state.t - last.t >= 0.025 || event) {
    state.history.push({ t: state.t, y: state.y, v: state.v });
    if (state.history.length > 400) state.history.shift();
  }

  return { dyn, event };
}
