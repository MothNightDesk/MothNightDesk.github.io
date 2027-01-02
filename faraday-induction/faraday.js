// faraday.js — Exact Faraday-Lenz Electromagnetic Induction Engine (Royal Institution, 1831)
// Models a finite bar magnet (pole-pair solid-angle flux) passing through a distributed copper solenoid,
// exact Faraday EMF E = -N * dPhi/dt, Lenz braking force, circuit current, filament glow,
// and RK4 damped moving-coil galvanometer needle dynamics.

export const CORE_MATERIALS = {
  air:     { id: 'air',     name: 'Air Core',       muEff: 1.0, desc: 'Hollow brass bobbin (μ = 1.0)' },
  iron:    { id: 'iron',    name: 'Soft Iron',      muEff: 2.8, desc: 'Annealed Royal Institution iron rod (μ_eff = 2.8)' },
  ferrite: { id: 'ferrite', name: 'Laminated Core', muEff: 4.2, desc: 'Low-eddy laminated iron core (μ_eff = 4.2)' },
};

export const FARADAY_PRESETS = {
  manual: {
    id: 'manual',
    name: '1831 Plunge',
    subtitle: 'Drag bar magnet or press Space to plunge through the copper helix',
    mode: 'manual',
    turns: 400,
    core: 'air',
    polarity: 1,
    strength: 1.0,
    freq: 0.75,
  },
  dynamo: {
    id: 'dynamo',
    name: 'AC Dynamo',
    subtitle: 'Harmonic reciprocation x(t) = A sin(ωt) generating sinusoidal alternating EMF',
    mode: 'oscillate',
    turns: 500,
    core: 'iron',
    polarity: 1,
    strength: 1.15,
    freq: 0.85,
  },
  reverse: {
    id: 'reverse',
    name: 'Flipped Pole',
    subtitle: 'Inverted S–N magnet demonstrating exact sign reversal of Faraday EMF',
    mode: 'oscillate',
    turns: 400,
    core: 'air',
    polarity: -1,
    strength: 1.0,
    freq: 0.7,
  },
  ironFlash: {
    id: 'ironFlash',
    name: 'Iron-Core Flash',
    subtitle: 'High-turn coil + laminated core producing bright incandescent filament surges',
    mode: 'oscillate',
    turns: 800,
    core: 'ferrite',
    polarity: 1,
    strength: 1.5,
    freq: 1.15,
  },
};

export const COIL_GEOM = {
  radius: 0.028,       // m (coil radius a)
  length: 0.090,       // m (solenoid axial length L_c)
  magnetHalfLen: 0.045,// m (bar magnet pole half-separation d)
  phi0: 1.85e-4,       // Wb (base pole flux scale for 1.0x magnet)
  loadResistance: 12.0,// Ohm (incandescent filament + galvanometer shunt)
  ohmPerTurn: 0.015,   // Ohm/turn of copper wire
  quadPoints: 9,       // Axial quadrature stations across solenoid length
};

/**
 * Single-loop magnetic flux Phi_1(u) and axial gradient dPhi_1/du
 * for a bar magnet centered at offset u = x_magnet - x_loop.
 */
export function singleLoopFlux(u, strength = 1.0, polarity = 1, muEff = 1.0) {
  const a = COIL_GEOM.radius;
  const d = COIL_GEOM.magnetHalfLen;
  const a2 = a * a;
  const uPlus = u + d;
  const uMinus = u - d;
  const rPlus = Math.sqrt(uPlus * uPlus + a2);
  const rMinus = Math.sqrt(uMinus * uMinus + a2);

  const scale = COIL_GEOM.phi0 * strength * polarity * muEff;
  const phi = scale * (uPlus / rPlus - uMinus / rMinus);
  const dPhiDu = scale * a2 * (1 / (rPlus * rPlus * rPlus) - 1 / (rMinus * rMinus * rMinus));
  return { phi, dPhiDu };
}

/**
 * Average single-turn magnetic flux Phi_B(x) and exact spatial derivative dPhi_B/dx
 * integrated across the distributed solenoid length [-L/2, +L/2].
 */
export function computeSolenoidFlux(x, { strength = 1.0, polarity = 1, core = 'air' } = {}) {
  const muEff = (CORE_MATERIALS[core] || CORE_MATERIALS.air).muEff;
  const nq = COIL_GEOM.quadPoints;
  const L = COIL_GEOM.length;
  let sumPhi = 0;
  let sumDPhi = 0;
  for (let i = 0; i < nq; i++) {
    const xLoop = -0.5 * L + ((i + 0.5) / nq) * L;
    const { phi, dPhiDu } = singleLoopFlux(x - xLoop, strength, polarity, muEff);
    sumPhi += phi;
    sumDPhi += dPhiDu;
  }
  return {
    fluxWb: sumPhi / nq,
    dFluxDx: sumDPhi / nq,
    muEff,
  };
}

/**
 * Exact Faraday-Lenz electromagnetic state for magnet at position x (m) moving at velocity v (m/s).
 */
export function computeFaradayState(x, v, params) {
  const { turns = 400, strength = 1.0, polarity = 1, core = 'air' } = params;
  const { fluxWb, dFluxDx, muEff } = computeSolenoidFlux(x, { strength, polarity, core });

  // dPhi/dt = (dPhi/dx) * (dx/dt)
  const dFluxDt = dFluxDx * v;

  // Faraday's Law with Lenz's sign: E = -N * dPhi/dt
  const emfV = (-turns * dFluxDt) || 0;

  // Total loop resistance (copper coil + filament load)
  const rCoil = turns * COIL_GEOM.ohmPerTurn + 4.0;
  const rTotal = rCoil + COIL_GEOM.loadResistance;

  // Induced current (A)
  const currentA = (emfV / rTotal) || 0;

  // Instantaneous power dissipated in filament bulb (W)
  const bulbPowerW = (currentA * currentA * COIL_GEOM.loadResistance) || 0;

  // Lenz's Law opposing magnetic drag force: F = -(N * dPhi/dx)^2 / R_total * v
  const coupling = turns * dFluxDx;
  const lenzForceN = (-((coupling * coupling) / rTotal) * v) || 0;

  return {
    x,
    v,
    fluxWb,
    fluxMwb: fluxWb * 1e3,
    dFluxDx,
    dFluxDt,
    emfV,
    currentA,
    currentMa: currentA * 1e3,
    rTotal,
    bulbPowerW,
    lenzForceN,
    muEff,
  };
}

/**
 * 2nd-order damped moving-coil galvanometer needle (RK4 step).
 * Target deflection is proportional to induced current (clamped softly to +/- 48 deg).
 */
export function stepGalvanometer(galv, currentA, dt) {
  const omega0 = 14.5; // rad/s natural frequency
  const zeta = 0.62;   // slightly underdamped for lively brass-needle feel
  // 0.35 A -> ~42 deg deflection
  const targetDeg = 46 * Math.tanh(currentA / 0.28);

  const deriv = (th, w) => ({
    dth: w,
    dw: omega0 * omega0 * (targetDeg - th) - 2 * zeta * omega0 * w,
  });

  const k1 = deriv(galv.angleDeg, galv.omegaDeg);
  const k2 = deriv(galv.angleDeg + 0.5 * dt * k1.dth, galv.omegaDeg + 0.5 * dt * k1.dw);
  const k3 = deriv(galv.angleDeg + 0.5 * dt * k2.dth, galv.omegaDeg + 0.5 * dt * k2.dw);
  const k4 = deriv(galv.angleDeg + dt * k3.dth, galv.omegaDeg + dt * k3.dw);

  return {
    angleDeg: galv.angleDeg + (dt / 6) * (k1.dth + 2 * k2.dth + 2 * k3.dth + k4.dth),
    omegaDeg: galv.omegaDeg + (dt / 6) * (k1.dw + 2 * k2.dw + 2 * k3.dw + k4.dw),
    targetDeg,
  };
}

/**
 * Compute 2D dipole field vector (Bx, By) for rendering magnetic field lines around the bar magnet.
 */
export function magnetFieldAt(px, py, mx, my, polarity = 1, halfLen = 0.045) {
  const xN = mx + polarity * halfLen;
  const xS = mx - polarity * halfLen;
  const eps2 = 0.00018;

  const dxN = px - xN;
  const dyN = py - my;
  const rN3 = Math.pow(dxN * dxN + dyN * dyN + eps2, 1.5);

  const dxS = px - xS;
  const dyS = py - my;
  const rS3 = Math.pow(dxS * dxS + dyS * dyS + eps2, 1.5);

  return {
    bx: dxN / rN3 - dxS / rS3,
    by: dyN / rN3 - dyS / rS3,
  };
}
