// Exhibit No. 74 — Cavendish Torsion Balance (Clapham Common, 1798)
// Exact Newtonian gravitational torque, torsion fiber harmonic dynamics,
// 2*theta optical light-lever deflection, and Earth mass & density determination.

export const G_TRUE = 6.67430e-11;     // m^3 kg^-1 s^-2
export const R_EARTH = 6.371e6;        // m
export const G_SURFACE = 9.80665;      // m/s^2
export const M_EARTH_TRUE = (G_SURFACE * R_EARTH * R_EARTH) / G_TRUE; // ~5.972e24 kg
export const RHO_EARTH_TRUE = (3 * G_SURFACE) / (4 * Math.PI * G_TRUE * R_EARTH) / 1000; // g/cm^3 (~5.514)

export const CAVENDISH_GEOMETRY = {
  L: 0.914,         // half-length of 6-foot torsion arm (m)
  mSmall: 0.73,     // small lead sphere mass (kg)
  scaleDist: 3.0    // distance from central mirror to graduated ivory wall scale (m)
};

export const CAVENDISH_PRESETS = [
  {
    id: 'clapham1798',
    name: 'Clapham 1798',
    subtitle: 'Cavendish’s 158 kg Lead Spheres',
    M: 158.0,
    r: 0.225,
    kappa: 2.60e-5,
    mode: 1,
    desc: 'Henry Cavendish’s real 1798 parameters: 158 kg (348 lb) lead spheres at 22.5 cm pulling 0.73 kg balls on a 1.83 m beam.'
  },
  {
    id: 'closeSep',
    name: 'Close Separation',
    subtitle: '1/r² Inverse-Square Surge',
    M: 158.0,
    r: 0.175,
    kappa: 2.60e-5,
    mode: 1,
    desc: 'Bringing the large spheres from 22.5 cm to 17.5 cm boosts gravitational torque by +65% via Newton’s 1/r² law.'
  },
  {
    id: 'stiffWire',
    name: 'Stiff Silver Wire',
    subtitle: 'Invariant G Check (2× κ)',
    M: 158.0,
    r: 0.225,
    kappa: 5.20e-5,
    mode: 1,
    desc: 'Doubling wire stiffness κ halves the equilibrium twist θ_eq and speeds up period T₀ by √2 — yet measured G stays identical!'
  },
  {
    id: 'neutral',
    name: 'Neutral Zero',
    subtitle: 'Perpendicular Null Position',
    M: 158.0,
    r: 0.225,
    kappa: 2.60e-5,
    mode: 0,
    desc: 'With the large spheres parked perpendicular to the beam, net gravitational torque vanishes and the light-spot returns to 0.'
  }
];

/**
 * Compute exact moment of inertia, free torsion period T0, gravitational torque,
 * equilibrium angle thetaEq (rad), optical wall deflection (mm), and recovered G, M_earth, rho_earth.
 */
export function computeCavendishProperties({ M, r, kappa, mode = 1 }) {
  const { L, mSmall, scaleDist } = CAVENDISH_GEOMETRY;
  const I = 2 * mSmall * L * L; // kg*m^2 (beam mass negligible compared to lead balls)
  const omega0 = Math.sqrt(kappa / I);
  const T0 = (2 * Math.PI) / omega0; // free torsion period (s)

  // Primary gravitational torque on both small spheres: tau = 2 * G * M * m * L / r^2
  const tauMag = (2 * G_TRUE * M * mSmall * L) / (r * r);
  const tauNet = mode * tauMag;

  // Equilibrium twist angle thetaEq = tauNet / kappa (rad)
  const thetaEq = tauNet / kappa;
  const thetaEqMrad = thetaEq * 1000;

  // Optical light-lever deflection on wall scale D meters away: dx = 2 * D * theta (Law of Reflection)
  const spotMm = 2 * scaleDist * thetaEq * 1000; // mm

  // Recover G from equilibrium twist & period: kappa = 4*pi^2*I / T0^2
  // G_meas = (kappa * |thetaEq| * r^2) / (2 * M * mSmall * L)
  const G_meas = mode !== 0
    ? ((4 * Math.PI * Math.PI * I / (T0 * T0)) * Math.abs(thetaEq) * r * r) / (2 * M * mSmall * L)
    : G_TRUE;
  const M_earth = (G_SURFACE * R_EARTH * R_EARTH) / G_meas;
  const rho_earth = (3 * G_SURFACE) / (4 * Math.PI * G_meas * R_EARTH) / 1000; // g/cm^3

  return {
    I,
    omega0,
    T0,
    tauMag,
    tauNet,
    thetaEq,
    thetaEqMrad,
    spotMm,
    G_meas,
    M_earth,
    rho_earth
  };
}

/**
 * Create live simulation state for Cavendish Torsion Balance.
 */
export function createCavendishState(presetId = 'clapham1798') {
  const p = CAVENDISH_PRESETS.find(x => x.id === presetId) || CAVENDISH_PRESETS[0];
  return {
    presetId: p.id,
    M: p.M,
    r: p.r,
    kappa: p.kappa,
    mode: p.mode,       // +1 (Pos A), 0 (Neutral), -1 (Pos B)
    turntableAnim: p.mode, // smooth visual turntable angle (-1..+1)
    theta: 0.0,         // current beam twist (rad)
    omega: 0.0,         // rad/s
    simTime: 0.0,       // simulated real seconds (runs at 25x time-lapse in UI)
    zeta: 0.14,         // light air damping inside mahogany shed
    history: [{ t: 0, theta: 0 }]
  };
}

/**
 * Advance torsion pendulum by dtSimulated seconds via RK4.
 */
export function stepCavendish(state, dtSim) {
  const props = computeCavendishProperties(state);
  const w0 = props.omega0;
  const w0sq = w0 * w0;
  const damp = 2 * state.zeta * w0;
  const target = props.thetaEq;

  const accel = (th, om) => -w0sq * (th - target) - damp * om;

  const k1t = state.omega;
  const k1w = accel(state.theta, state.omega);
  const k2t = state.omega + 0.5 * dtSim * k1w;
  const k2w = accel(state.theta + 0.5 * dtSim * k1t, state.omega + 0.5 * dtSim * k1w);
  const k3t = state.omega + 0.5 * dtSim * k2w;
  const k3w = accel(state.theta + 0.5 * dtSim * k2t, state.omega + 0.5 * dtSim * k2w);
  const k4t = state.omega + dtSim * k3w;
  const k4w = accel(state.theta + dtSim * k3t, state.omega + dtSim * k3w);

  state.theta += (dtSim / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
  state.omega += (dtSim / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
  state.simTime += dtSim;

  const last = state.history[state.history.length - 1];
  if (!last || state.simTime - last.t >= 4.0) {
    state.history.push({ t: state.simTime, theta: state.theta });
    if (state.history.length > 260) state.history.shift();
  }

  return props;
}
