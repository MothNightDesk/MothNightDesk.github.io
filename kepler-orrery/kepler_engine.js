// Kepler-Newton Orbital Mechanics & Vis-Viva Planetary Orrery — Prague, 1609 / Cambridge, 1687
// Units: AU, Julian years (yr), GM = 4 * pi^2 AU^3 / yr^2

export const GM = 4 * Math.PI * Math.PI;
export const AU_YR_TO_KMS = 4.740470463533348; // 1 AU/yr in km/s

export const PRESETS = {
  comet: { id: 'comet', name: 'Showcase Orbit', a: 1.80, e: 0.65, color: '#5ce1e6', note: 'High eccentricity reveals dramatic perihelion speed-up & equal-area wedges.' },
  mercury: { id: 'mercury', name: 'Mercury', a: 0.3871, e: 0.2056, color: '#f5c35c', note: 'Fastest planet (T = 0.241 yr), most eccentric major planet.' },
  mars: { id: 'mars', name: 'Mars (1609)', a: 1.5237, e: 0.0934, color: '#f26d7d', note: 'Tycho Brahe’s Mars data led Kepler to abandon circles for ellipses.' },
  halley: { id: 'halley', name: "Halley's Comet", a: 17.834, e: 0.9671, color: '#4ef2a8', note: 'Perihelion 0.586 AU vs aphelion 35.08 AU — period 75.3 years!' },
};

export function orbitalElements(a, e) {
  const b = a * Math.sqrt(Math.max(1e-9, 1 - e * e));
  const c = a * e;
  const rp = a * (1 - e);
  const ra = a * (1 + e);
  const period = Math.pow(a, 1.5); // years (since GM = 4*pi^2)
  const vp = Math.sqrt(GM * (2 / rp - 1 / a));
  const va = Math.sqrt(GM * (2 / ra - 1 / a));
  const h = rp * vp; // specific angular momentum AU^2 / yr
  const energy = -GM / (2 * a); // specific orbital energy AU^2 / yr^2
  const areaTotal = Math.PI * a * b;
  const arealVel = 0.5 * h;
  return { a, e, b, c, rp, ra, period, vp, va, h, energy, areaTotal, arealVel };
}

/**
 * Solve Kepler's Equation M = E - e*sin(E) for eccentric anomaly E via Newton-Raphson.
 */
export function solveKepler(M, e) {
  const mNorm = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let E = e > 0.8 ? Math.PI : mNorm;
  for (let i = 0; i < 40; i++) {
    const f = E - e * Math.sin(E) - mNorm;
    const fp = 1 - e * Math.cos(E);
    const dE = f / fp;
    E -= dE;
    if (Math.abs(dE) < 1e-13) break;
  }
  return E;
}

/**
 * Exact analytical position (x, y) in focus-centered coordinates (Sun at origin (0,0)).
 * Perihelion lies at (+rp, 0), Aphelion at (-ra, 0).
 */
export function positionAtMeanAnomaly(a, e, M) {
  const E = solveKepler(M, e);
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const r = Math.hypot(x, y);
  const v = Math.sqrt(Math.max(0, GM * (2 / r - 1 / a)));
  return { x, y, r, v, E };
}

/**
 * Compute polygon area of a wedge from Sun (0,0) sweeping M from M0 to M1 (Kepler 2nd Law).
 */
export function computeWedgeArea(a, e, M0, M1, steps = 80) {
  let area = 0;
  let prev = positionAtMeanAnomaly(a, e, M0);
  for (let i = 1; i <= steps; i++) {
    const M = M0 + ((M1 - M0) * i) / steps;
    const cur = positionAtMeanAnomaly(a, e, M);
    // Signed triangle area 0.5 * (x1*y2 - x2*y1)
    area += 0.5 * (prev.x * cur.y - cur.x * prev.y);
    prev = cur;
  }
  return Math.abs(area);
}

/**
 * Symplectic Velocity-Verlet integrator for 2-body Newtonian gravity:
 *   d2r/dt2 = -GM * r / |r|^3
 */
export function initVerletState(a, e) {
  const el = orbitalElements(a, e);
  return {
    x: el.rp,
    y: 0,
    vx: 0,
    vy: el.vp,
    t: 0,
  };
}

export function stepVerlet(st, dt) {
  const r2 = st.x * st.x + st.y * st.y;
  const r3 = r2 * Math.sqrt(r2);
  const ax0 = (-GM * st.x) / r3;
  const ay0 = (-GM * st.y) / r3;

  const nx = st.x + st.vx * dt + 0.5 * ax0 * dt * dt;
  const ny = st.y + st.vy * dt + 0.5 * ay0 * dt * dt;

  const nr2 = nx * nx + ny * ny;
  const nr3 = nr2 * Math.sqrt(nr2);
  const ax1 = (-GM * nx) / nr3;
  const ay1 = (-GM * ny) / nr3;

  const nvx = st.vx + 0.5 * (ax0 + ax1) * dt;
  const nvy = st.vy + 0.5 * (ay0 + ay1) * dt;

  st.x = nx;
  st.y = ny;
  st.vx = nvx;
  st.vy = nvy;
  st.t += dt;
  return st;
}

export function stateDiagnostics(st) {
  const r = Math.hypot(st.x, st.y);
  const v = Math.hypot(st.vx, st.vy);
  const h = st.x * st.vy - st.y * st.vx;
  const energy = 0.5 * v * v - GM / r;
  return { r, v, h, energy };
}
