// Hagen-Poiseuille Laminar Pipe & Capillary Viscometer — Paris, 1840
// Exact Newtonian viscous flow, parabolic v(r), wall shear tau_w, R^4 scaling & Reynolds number

export const FLUIDS = {
  water: {
    id: 'water',
    name: 'Water (20 °C)',
    mu: 1.002e-3,   // Pa·s
    rho: 998.2,     // kg/m^3
    color: '#5ce1e6',
    glow: 'rgba(92, 225, 230, 0.25)',
    note: 'Low viscosity; transitions to turbulence easily in wide tubes.',
  },
  blood: {
    id: 'blood',
    name: 'Blood (37 °C)',
    mu: 3.50e-3,    // Pa·s (high-shear Newtonian approximation)
    rho: 1060.0,    // kg/m^3
    color: '#f26d7d',
    glow: 'rgba(242, 109, 125, 0.26)',
    note: 'Poiseuille (1840) discovered the R⁴ law studying microvascular blood flow.',
  },
  oil: {
    id: 'oil',
    name: 'Olive Oil (20 °C)',
    mu: 8.40e-2,    // Pa·s
    rho: 918.0,     // kg/m^3
    color: '#f5c35c',
    glow: 'rgba(245, 195, 92, 0.25)',
    note: '84× more viscous than water; cleanly laminar across capillary pressures.',
  },
  glycerol: {
    id: 'glycerol',
    name: 'Glycerol (20 °C)',
    mu: 1.412,      // Pa·s
    rho: 1261.0,    // kg/m^3
    color: '#a896ff',
    glow: 'rgba(168, 150, 255, 0.26)',
    note: '1400× water viscosity; ultra-low Reynolds Stokes/creeping laminar flow.',
  },
};

/**
 * Compute exact Hagen-Poiseuille quantities.
 * @param {object} p
 * @param {number} p.radiusMm  Pipe inner radius R in mm
 * @param {number} p.lengthCm  Pipe length L in cm
 * @param {number} p.deltaPKPa Pressure drop ΔP in kPa
 * @param {number} p.mu        Dynamic viscosity in Pa·s
 * @param {number} p.rho       Fluid density in kg/m^3
 */
export function computePoiseuille({ radiusMm, lengthCm, deltaPKPa, mu, rho }) {
  const R = radiusMm * 1e-3;     // m
  const L = lengthCm * 1e-2;     // m
  const dP = deltaPKPa * 1e3;    // Pa

  // Q = pi * dP * R^4 / (8 * mu * L)
  const Q_m3s = (Math.PI * dP * Math.pow(R, 4)) / (8 * mu * L);
  const Q_mLmin = Q_m3s * 1e6 * 60;

  // v_max = dP * R^2 / (4 * mu * L)
  const vMax = (dP * R * R) / (4 * mu * L);
  const vAvg = 0.5 * vMax;

  // Wall shear stress tau_w = dP * R / (2 * L)
  const tauWall = (dP * R) / (2 * L);

  // Hydraulic resistance R_hyd = 8 * mu * L / (pi * R^4)  [Pa·s / m^3]
  const resistance = (8 * mu * L) / (Math.PI * Math.pow(R, 4));

  // Reynolds number Re = rho * v_avg * (2R) / mu
  const reynolds = (rho * vAvg * 2 * R) / mu;

  let regime = 'Laminar';
  if (reynolds >= 4000) regime = 'Turbulent';
  else if (reynolds >= 2300) regime = 'Transitional';

  return {
    R,
    L,
    dP,
    Q_m3s,
    Q_mLmin,
    vMax,
    vAvg,
    tauWall,
    resistance,
    reynolds,
    regime,
  };
}

/**
 * Exact parabolic radial velocity profile v(r) for |r| <= R
 */
export function velocityAtRadius(r, R, vMax) {
  const ratio = r / R;
  if (Math.abs(ratio) >= 1) return 0;
  return vMax * (1 - ratio * ratio);
}

/**
 * Exact linear radial shear stress profile tau(r) = tau_w * |r| / R
 */
export function shearAtRadius(r, R, tauWall) {
  return tauWall * Math.min(1, Math.abs(r) / R);
}

/**
 * Numerical integration of Q = integral_0^R 2*pi*r * v(r) dr via Simpson's rule
 */
export function integrateFlowRate(R, vMax, steps = 200) {
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = R / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const r = i * h;
    const f = 2 * Math.PI * r * velocityAtRadius(r, R, vMax);
    const w = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += w * f;
  }
  return (h / 3) * sum;
}
