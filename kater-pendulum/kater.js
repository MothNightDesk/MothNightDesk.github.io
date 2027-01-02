// Exhibit No. 71 — Kater's Reversible Pendulum (London, 1817)
// Exact rigid-body compound pendulum physics, dual knife-edge inversion,
// Bessel's reversible formula, and local gravity measurement.

export const GRAVITY_STATIONS = [
  {
    id: 'london',
    name: 'London 1817',
    subtitle: 'Portland Place · Capt. Henry Kater',
    g: 9.8119,
    lat: '51°31′ N',
    elev: '30 m',
    desc: 'Kater’s original 1817 Royal Society determination in London.'
  },
  {
    id: 'capekiri',
    name: 'Cape Kiri',
    subtitle: 'Observatory Pier · Station CK-01',
    g: 9.7984,
    lat: '36°12′ N',
    elev: '42 m',
    desc: 'Cape Kiri basalt headland pier above the winter strait.'
  },
  {
    id: 'quito',
    name: 'Quito Equator',
    subtitle: 'Andean High Station · Low g',
    g: 9.7728,
    lat: '0°13′ S',
    elev: '2,850 m',
    desc: 'Equatorial centrifugal reduction plus 2.85 km altitude.'
  },
  {
    id: 'svalbard',
    name: 'Svalbard Arctic',
    subtitle: 'Polar Geodetic Pier · High g',
    g: 9.8306,
    lat: '78°55′ N',
    elev: '15 m',
    desc: 'Polar oblateness & minimal Earth rotation yield higher g.'
  },
  {
    id: 'lunar',
    name: 'Lunar Mare',
    subtitle: 'Hypothetical Selenodetic Pier',
    g: 1.6220,
    lat: '0°40′ N',
    elev: '0 m',
    desc: 'One-sixth Earth gravity — slow, stately 4.9-second swings.'
  }
];

export const KATER_GEOMETRY = {
  // Distance between agate knife-edges O1 (upper) and O2 (lower) in meters
  L: 0.9936,
  // Bar extends past O1 and O2 (classic 1817 Royal Society brass bar)
  barYTop: -0.20,
  barYBot: 1.2200,
  barMass: 0.70,        // kg brass bar
  // Heavy fixed brass bob below O2 (provides exterior moment for Huygens reciprocity)
  bobY: 1.155,          // m from O1
  bobMass: 1.38,        // kg
  bobRadius: 0.048,     // m
  // Sliding coarse brass weight between O1 and O2
  coarseMass: 0.78,     // kg
  coarseRadius: 0.030,  // m
  coarseMinY: 0.08,     // m from O1
  coarseMaxY: 0.84,     // m from O1
  // Fine micrometer brass slider between O1 and O2
  fineMass: 0.16,       // kg
  fineRadius: 0.016,    // m
  fineMinY: 0.14,       // m from O1
  fineMaxY: 0.82        // m from O1
};

/**
 * Compute exact rigid-body mass, center of mass, moments of inertia about O1 and O2,
 * compound pendulum periods T1 & T2, Bessel's g estimate, and simple-period g estimate.
 * @param {number} coarseY - position of coarse weight from O1 (m)
 * @param {number} fineY - position of fine weight from O1 (m)
 * @param {number} gTrue - true local gravitational acceleration (m/s^2)
 */
export function computeKaterProperties(coarseY, fineY, gTrue = 9.8119) {
  const G = KATER_GEOMETRY;
  const L = G.L;

  // Bar mass & COM & inertia about its own COM
  const barLen = G.barYBot - G.barYTop;
  const barCom = 0.5 * (G.barYTop + G.barYBot);
  const barIcom = (1 / 12) * G.barMass * barLen * barLen;

  // Point/disk inertia about own COM (thin cylinder approx 0.5 m r^2)
  const bobIcom = 0.5 * G.bobMass * G.bobRadius * G.bobRadius;
  const coarseIcom = 0.5 * G.coarseMass * G.coarseRadius * G.coarseRadius;
  const fineIcom = 0.5 * G.fineMass * G.fineRadius * G.fineRadius;

  const M = G.barMass + G.bobMass + G.coarseMass + G.fineMass;

  // Center of mass yCom measured from O1 (positive toward O2)
  const yCom = (
    G.barMass * barCom +
    G.bobMass * G.bobY +
    G.coarseMass * coarseY +
    G.fineMass * fineY
  ) / M;

  const h1 = yCom;         // distance from O1 to COM
  const h2 = L - yCom;     // distance from O2 to COM

  // Parallel-axis theorem about O1 (y = 0)
  const I1 =
    barIcom + G.barMass * (barCom * barCom) +
    bobIcom + G.bobMass * (G.bobY * G.bobY) +
    coarseIcom + G.coarseMass * (coarseY * coarseY) +
    fineIcom + G.fineMass * (fineY * fineY);

  // Parallel-axis theorem about O2 (y = L)
  const I2 =
    barIcom + G.barMass * ((barCom - L) * (barCom - L)) +
    bobIcom + G.bobMass * ((G.bobY - L) * (G.bobY - L)) +
    coarseIcom + G.coarseMass * ((coarseY - L) * (coarseY - L)) +
    fineIcom + G.fineMass * ((fineY - L) * (fineY - L));

  // Equivalent simple pendulum lengths l_eq = I / (M * h)
  const leq1 = I1 / (M * Math.abs(h1));
  const leq2 = I2 / (M * Math.abs(h2));

  // Small-angle periods (full period T = 2*pi*sqrt(l_eq / g))
  const T1 = 2 * Math.PI * Math.sqrt(leq1 / gTrue);
  const T2 = 2 * Math.PI * Math.sqrt(leq2 / gTrue);
  const deltaT = T1 - T2; // seconds

  // Mean period & naive g = 4*pi^2*L / T_avg^2
  const Tavg = 0.5 * (T1 + T2);
  const gNaive = (4 * Math.PI * Math.PI * L) / (Tavg * Tavg);

  // Bessel's reversible formula (exact even when T1 != T2 as long as h1 != h2)
  const hDiff = h1 - h2;
  let gBessel = gNaive;
  if (Math.abs(hDiff) > 1e-4) {
    const rhs = 0.5 * (T1 * T1 + T2 * T2) + 0.5 * (T1 * T1 - T2 * T2) * ((h1 + h2) / hDiff);
    gBessel = (4 * Math.PI * Math.PI * L) / rhs;
  }

  // Is tuned? (|T1 - T2| < 0.0005 s = 0.5 ms)
  const tuned = Math.abs(deltaT) < 0.0005;

  return {
    M,
    L,
    yCom,
    h1,
    h2,
    I1,
    I2,
    leq1,
    leq2,
    T1,
    T2,
    deltaT,
    Tavg,
    gNaive,
    gBessel,
    tuned
  };
}

/**
 * Find the exact coarseY (given fineY) where T1 === T2 (synchronous knife-edges).
 * Uses bisection on coarseY in [coarseMinY, coarseMaxY].
 */
export function findBalancedCoarseY(fineY = 0.50, gTrue = 9.8119) {
  let lo = KATER_GEOMETRY.coarseMinY;
  let hi = KATER_GEOMETRY.coarseMaxY;
  let fLo = computeKaterProperties(lo, fineY, gTrue).deltaT;
  let fHi = computeKaterProperties(hi, fineY, gTrue).deltaT;
  if (fLo * fHi > 0) {
    // Scan for sign change
    for (let i = 0; i < 100; i++) {
      const a = lo + (hi - lo) * (i / 100);
      const b = lo + (hi - lo) * ((i + 1) / 100);
      const fa = computeKaterProperties(a, fineY, gTrue).deltaT;
      const fb = computeKaterProperties(b, fineY, gTrue).deltaT;
      if (fa * fb <= 0) {
        lo = a; hi = b; fLo = fa; fHi = fb;
        break;
      }
    }
  }
  for (let iter = 0; iter < 50; iter++) {
    const mid = 0.5 * (lo + hi);
    const fMid = computeKaterProperties(mid, fineY, gTrue).deltaT;
    if (fLo * fMid <= 0) {
      hi = mid; fHi = fMid;
    } else {
      lo = mid; fLo = fMid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Create a live simulation state for Kater's Reversible Pendulum.
 */
export function createKaterState(stationId = 'london') {
  const station = GRAVITY_STATIONS.find(s => s.id === stationId) || GRAVITY_STATIONS[0];
  const balancedY = findBalancedCoarseY(0.50, station.g);
  return {
    stationId: station.id,
    gTrue: station.g,
    // Start slightly detuned so user can observe T1 != T2 and tune to coincidence!
    coarseY: Math.min(KATER_GEOMETRY.coarseMaxY, Math.max(KATER_GEOMETRY.coarseMinY, balancedY - 0.11)),
    fineY: 0.50,
    position: 'A',        // 'A' = suspended from O1 (heavy bob down), 'B' = inverted on O2 (heavy bob up)
    theta: 0.065,         // rad (~3.7 deg small-angle arc)
    omega: 0.0,           // rad/s
    regTheta: 0.055,      // master regulator clock pendulum (T_reg = 2.0000 s)
    regOmega: 0.0,
    elapsed: 0,
    swingCount: 0,
    lastSign: 1,
    measuredT1: null,
    measuredT2: null,
    coincidenceFlash: 0,
    damping: 0.0018,      // subtle air drag (almost lossless agate knife-edge)
    driveMaintain: true   // gentle escapement-like amplitude sustain for long observation
  };
}

/**
 * Advance Kater pendulum & master regulator clock by dt seconds using RK4.
 */
export function stepKater(state, dt) {
  const props = computeKaterProperties(state.coarseY, state.fineY, state.gTrue);
  const leq = state.position === 'A' ? props.leq1 : props.leq2;
  const gOverL = state.gTrue / leq;

  // Nonlinear pendulum ODE with gentle damping & optional amplitude sustain
  const accel = (th, om) => {
    let a = -gOverL * Math.sin(th) - state.damping * om;
    if (state.driveMaintain) {
      // Keep steady ~0.065 rad observation arc without perturbing frequency
      const energy = 0.5 * om * om + gOverL * (1 - Math.cos(th));
      const targetE = gOverL * (1 - Math.cos(0.065));
      a += 0.18 * (targetE - energy) * om;
    }
    return a;
  };

  // RK4 integration
  const k1t = state.omega;
  const k1w = accel(state.theta, state.omega);
  const k2t = state.omega + 0.5 * dt * k1w;
  const k2w = accel(state.theta + 0.5 * dt * k1t, state.omega + 0.5 * dt * k1w);
  const k3t = state.omega + 0.5 * dt * k2w;
  const k3w = accel(state.theta + 0.5 * dt * k2t, state.omega + 0.5 * dt * k2w);
  const k4t = state.omega + dt * k3w;
  const k4w = accel(state.theta + dt * k3t, state.omega + dt * k3w);

  const prevTheta = state.theta;
  state.theta += (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
  state.omega += (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);

  // Master regulator clock (exact 2.0000 s seconds-pendulum)
  const wReg = Math.PI; // 2*pi / 2.0
  state.elapsed += dt;
  const prevReg = state.regTheta;
  state.regTheta = 0.055 * Math.cos(wReg * state.elapsed);
  state.regOmega = -0.055 * wReg * Math.sin(wReg * state.elapsed);

  // Zero-crossing detection (positive-going)
  let crossedZero = false;
  if (prevTheta <= 0 && state.theta > 0) {
    crossedZero = true;
    state.swingCount += 1;
    // Update measured period for current position
    const Tnow = state.position === 'A' ? props.T1 : props.T2;
    if (state.position === 'A') state.measuredT1 = Tnow;
    else state.measuredT2 = Tnow;
  }

  // Coincidence check: both pendulums passing center in same direction
  if (crossedZero && Math.abs(state.regTheta) < 0.008 && state.regOmega > 0) {
    state.coincidenceFlash = 1.0;
  } else {
    state.coincidenceFlash = Math.max(0, state.coincidenceFlash - dt * 2.2);
  }

  return { props, crossedZero };
}
