/**
 * Reynolds-Karman Vortex Street Wind Tunnel (Gottingen, 1911)
 * Pure fluid-dynamics module — Reynolds number Re = U*D/nu, Roshko-Williamson Strouhal law
 * St(Re) = 0.198 * (1 - 19.7/Re) for Re >= 47, exact Karman stability ratio
 * h/a = asinh(1)/pi = 0.28055, and superposed Lamb-Oseen vortex-street velocity field.
 */

export const NU_AIR = 1.5e-5; // m^2/s kinematic viscosity of air
export const RE_CRIT = 47.0;  // Critical Hopf onset for vortex shedding
export const KARMAN_RATIO = Math.asinh(1.0) / Math.PI; // 0.28054997...

export const TRIALS = [
  {
    id: 'karman-140',
    name: 'Kármán Street (Re=140)',
    re: 140,
    diameterMm: 10,
    note: 'Classic 1911 Göttingen vortex street: alternating vortices lock into von Kármán’s exact stability ratio h / a = 0.281!'
  },
  {
    id: 'laminar-25',
    name: 'Laminar Wake (Re=25)',
    re: 25,
    diameterMm: 10,
    note: 'Below Re_c = 47, viscosity suppresses oscillation — smoke flows smoothly around the cylinder with zero vortex shedding.'
  },
  {
    id: 'aeolian-320',
    name: 'Aeolian Wire (Re=320)',
    re: 320,
    diameterMm: 4,
    note: 'Wind whistling across a thin 4 mm wire (St ≈ 0.186) excites an audible musical Aeolian tone!'
  },
  {
    id: 'resonance-600',
    name: 'High-Re Shedding (600)',
    re: 600,
    diameterMm: 8,
    note: 'Strong high-Reynolds shedding drives rapid alternating transverse lift cycles on the cylinder.'
  }
];

/**
 * Roshko empirical Strouhal number St(Re) for a circular cylinder.
 */
export function strouhalNumber(re) {
  const R = Number(re);
  if (R < RE_CRIT) return 0.0;
  return 0.198 * (1.0 - 19.7 / R);
}

/**
 * Freestream velocity U (m/s) for given Re and cylinder diameter D (mm).
 */
export function windSpeedMs(re, diameterMm = 10) {
  const D = Math.max(0.001, Number(diameterMm) / 1000.0);
  return (Math.max(1, Number(re)) * NU_AIR) / D;
}

/**
 * Vortex shedding frequency f_s = St * U / D (Hz).
 */
export function sheddingFreqHz(re, diameterMm = 10) {
  const st = strouhalNumber(re);
  if (st <= 0) return 0.0;
  const D = Math.max(0.001, Number(diameterMm) / 1000.0);
  return (st * windSpeedMs(re, diameterMm)) / D;
}

/**
 * Compute dimensionless 2D flow velocity (vx, vy) at (x, y) around cylinder centered at (0, 0)
 * of radius R = 1.0, superposing potential flow + alternating Karman vortex street for Re >= 47.
 */
export function wakeVelocity(x, y, t, re = 140) {
  const r2 = x * x + y * y;
  const R2 = 1.0;
  // Potential flow around unit cylinder (U_inf = 1)
  let vx = 1.0;
  let vy = 0.0;
  if (r2 > 0.04) {
    const r4 = r2 * r2;
    vx = 1.0 - R2 * (x * x - y * y) / r4;
    vy = -2.0 * R2 * x * y / r4;
  }

  if (re < RE_CRIT || x < 0.6) return { vx, vy };

  // Superpose staggered Karman vortex rows behind cylinder (x > 1.2)
  const a = 4.2;                   // longitudinal vortex spacing
  const h = a * KARMAN_RATIO;      // exact Karman transverse row spacing
  const uc = 0.82;                 // vortex convection speed
  const strength = Math.min(1.0, (re - RE_CRIT) / 90.0) * 1.15;
  const core2 = 0.55;

  for (let n = 0; n < 7; n++) {
    const xTop = 1.6 + ((n * a + uc * t) % (7 * a));
    const xBot = 1.6 + (((n + 0.5) * a + uc * t) % (7 * a));

    // Top row: clockwise (-Gamma)
    const dx1 = x - xTop;
    const dy1 = y - h * 0.5;
    const d1 = dx1 * dx1 + dy1 * dy1 + core2;
    const ramp1 = Math.min(1.0, Math.max(0, (xTop - 1.4) / 2.0));
    const g1 = -strength * ramp1;
    vx += -g1 * dy1 / d1;
    vy += g1 * dx1 / d1;

    // Bottom row: counter-clockwise (+Gamma)
    const dx2 = x - xBot;
    const dy2 = y + h * 0.5;
    const d2 = dx2 * dx2 + dy2 * dy2 + core2;
    const ramp2 = Math.min(1.0, Math.max(0, (xBot - 1.4) / 2.0));
    const g2 = +strength * ramp2;
    vx += -g2 * dy2 / d2;
    vy += g2 * dx2 / d2;
  }

  return { vx, vy };
}
