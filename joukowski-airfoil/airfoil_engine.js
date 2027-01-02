/**
 * Joukowski Airfoil Potential Flow & Kutta-Joukowski Lift Engine
 * Exact conformal map z = zeta + c^2 / zeta (c = 1.0)
 * Circle centered at zeta0 = (mux, muy) passing through trailing edge zeta = +c
 * Exact Kutta condition: Gamma = 4 * pi * U * R * sin(alpha + beta)
 */

export const C_PARAM = 1.0;

export const PRESETS = {
  glider: {
    name: 'Cambered Glider',
    subtitle: 'Asymmetric cambered wing (α = 6°, μx = −0.10, μy = +0.12) generating strong suction lift',
    alphaDeg: 6.0,
    mux: -0.10,
    muy: 0.12
  },
  symmetric: {
    name: 'Symmetric Strut',
    subtitle: 'Zero-camber teardrop airfoil (α = 8°, μx = −0.12, μy = 0.00)',
    alphaDeg: 8.0,
    mux: -0.12,
    muy: 0.00
  },
  thin: {
    name: 'Thin Plate Limit',
    subtitle: 'Near-flat Joukowski airfoil approaching classical thin-airfoil C_L = 2π sin α',
    alphaDeg: 9.0,
    mux: -0.025,
    muy: 0.00
  },
  zerolift: {
    name: 'Zero-Lift Angle',
    subtitle: 'Cambered wing pitched to α₀ = −β ≈ −6.23° where circulation Γ = 0 and lift vanishes',
    alphaDeg: -6.2258,
    mux: -0.10,
    muy: 0.12
  }
};

// Complex arithmetic helpers: { re, im }
export const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const cDiv = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
};
export const cAbs = (a) => Math.hypot(a.re, a.im);

export function joukowskiMap(zeta, c = C_PARAM) {
  const c2OverZ = cDiv({ re: c * c, im: 0 }, zeta);
  return cAdd(zeta, c2OverZ);
}

export function joukowskiDeriv(zeta, c = C_PARAM) {
  const z2 = cMul(zeta, zeta);
  const ratio = cDiv({ re: c * c, im: 0 }, z2);
  return { re: 1 - ratio.re, im: -ratio.im };
}

export function computeAirfoilGeometry(mux, muy, alphaDeg, U = 1.0, c = C_PARAM) {
  const alpha = (alphaDeg * Math.PI) / 180;
  const R = Math.hypot(c - mux, muy);
  const beta = Math.atan2(muy, c - mux);
  const gamma = 4 * Math.PI * U * R * Math.sin(alpha + beta);
  const teAngle = -beta; // angle on circle corresponding to zeta = +c
  const frontStagAngle = Math.PI + 2 * alpha + beta;

  // Sample airfoil surface in z-plane
  const N = 240;
  const surface = [];
  let xMin = Infinity, xMax = -Infinity;
  for (let i = 0; i <= N; i++) {
    // Avoid exact TE singularity at i=0 and i=N for velocity; keep exact TE point at ends
    const theta = teAngle + (i / N) * 2 * Math.PI;
    const zeta = { re: mux + R * Math.cos(theta), im: muy + R * Math.sin(theta) };
    const z = joukowskiMap(zeta, c);
    xMin = Math.min(xMin, z.re);
    xMax = Math.max(xMax, z.re);
    surface.push({ theta, zeta, z });
  }
  const chord = xMax - xMin;

  // Compute surface velocity & Cp at each point
  for (let i = 0; i <= N; i++) {
    const pt = surface[i];
    const isTE = i === 0 || i === N;
    if (isTE) {
      // Kutta condition: finite velocity at TE (limit via L'Hopital or neighbor)
      pt.speed = 0;
      pt.cp = 1.0;
    } else {
      const dW = dWdZeta(pt.zeta, { mux, muy, R, alpha, gamma, U });
      const dz = joukowskiDeriv(pt.zeta, c);
      const vel = cDiv(dW, dz);
      const speed = cAbs(vel);
      pt.speed = speed;
      pt.cp = 1 - (speed * speed) / (U * U);
    }
    pt.xc = (pt.z.re - xMin) / Math.max(1e-9, chord);
    pt.isUpper = i > 0 && i < N / 2;
  }
  // Smooth TE Cp from immediate neighbors for plotting
  surface[0].cp = 0.5 * (surface[1].cp + surface[N - 1].cp);
  surface[N].cp = surface[0].cp;

  // Lift coefficient via Kutta-Joukowski theorem: L = rho * U * Gamma => CL = 2*Gamma / (U * chord)
  const clKutta = (2 * gamma) / (U * chord);

  // Direct surface pressure integration for verification against Kutta-Joukowski
  // Normal points outward; surface traced CCW => tangent (dx, dy), outward normal (dy, -dx)
  let fx = 0, fy = 0;
  for (let i = 0; i < N; i++) {
    const p1 = surface[i];
    const p2 = surface[i + 1];
    const dx = p2.z.re - p1.z.re;
    const dy = p2.z.im - p1.z.im;
    const cpMid = 0.5 * (p1.cp + p2.cp);
    // Force on body from pressure: F = -oint p n ds => dF = -cp * (dy, -dx)
    fx += -cpMid * dy;
    fy += cpMid * dx;
  }
  // Lift is force perpendicular to freestream (cos alpha, sin alpha) -> (-sin alpha, cos alpha)
  const clPressure = (-fx * Math.sin(alpha) + fy * Math.cos(alpha)) / chord;

  return {
    mux, muy, alpha, alphaDeg, U, c, R, beta, gamma,
    chord, xMin, xMax, clKutta, clPressure,
    teAngle, frontStagAngle,
    surface
  };
}

/**
 * Exact complex velocity in zeta-plane: dW/dzeta = U*(e^{-ia} - R^2*e^{ia}/(zeta-zeta0)^2) + i*Gamma/(2pi*(zeta-zeta0))
 */
export function dWdZeta(zeta, { mux, muy, R, alpha, gamma, U = 1.0 }) {
  const zt = { re: zeta.re - mux, im: zeta.im - muy };
  const zt2 = cMul(zt, zt);
  const eMinus = { re: Math.cos(alpha), im: -Math.sin(alpha) };
  const ePlus = { re: Math.cos(alpha), im: Math.sin(alpha) };
  const term2 = cDiv({ re: R * R * ePlus.re, im: R * R * ePlus.im }, zt2);
  const circ = cDiv({ re: 0, im: gamma / (2 * Math.PI) }, zt);
  return {
    re: U * (eMinus.re - term2.re) + circ.re,
    im: U * (eMinus.im - term2.im) + circ.im
  };
}

/**
 * Evaluate physical velocity (u, v) in z-plane at a given zeta-plane point.
 */
export function velocityAtZeta(zeta, geom) {
  const dW = dWdZeta(zeta, geom);
  const dz = joukowskiDeriv(zeta, geom.c);
  const w = cDiv(dW, dz);
  // Complex velocity w = u - i*v
  return { u: w.re, v: -w.im, speed: cAbs(w) };
}

/**
 * Trace exact streamlines in the zeta-plane via RK4 and map each point to z-plane via Joukowski map.
 * Because the cylinder is an exact streamline in zeta-plane, mapped streamlines never pierce the airfoil!
 */
export function generateStreamlines(geom, {
  count = 19,
  ySpan = 2.6,
  xStart = -4.0,
  stepSize = 0.055,
  maxSteps = 210
} = {}) {
  const lines = [];
  const cosA = Math.cos(geom.alpha);
  const sinA = Math.sin(geom.alpha);

  const unitVelZeta = (zr, zi) => {
    const dW = dWdZeta({ re: zr, im: zi }, geom);
    // Physical velocity in zeta-plane is (dW.re, -dW.im)
    const u = dW.re;
    const v = -dW.im;
    const mag = Math.hypot(u, v);
    if (mag < 1e-5) return null;
    return { ux: u / mag, uy: v / mag, speed: mag };
  };

  for (let k = 0; k < count; k++) {
    const s = -ySpan + (k / (count - 1)) * (2 * ySpan);
    // Start upstream rotated with freestream angle alpha
    const sx = xStart * cosA - s * sinA + geom.mux;
    const sy = xStart * sinA + s * cosA + geom.muy;

    const pts = [];
    let xr = sx, xi = sy;
    for (let step = 0; step < maxSteps; step++) {
      // Guard cylinder radius
      const dr = xr - geom.mux;
      const di = xi - geom.muy;
      const dist = Math.hypot(dr, di);
      if (dist < geom.R * 1.005) {
        const push = (geom.R * 1.008) / Math.max(1e-6, dist);
        xr = geom.mux + dr * push;
        xi = geom.muy + di * push;
      }

      const z = joukowskiMap({ re: xr, im: xi }, geom.c);
      const vPhys = velocityAtZeta({ re: xr, im: xi }, geom);
      pts.push({ x: z.re, y: z.im, speed: vPhys.speed });

      if (z.re > 4.8 || Math.abs(z.im) > 4.2) break;

      const k1 = unitVelZeta(xr, xi);
      if (!k1) break;
      const k2 = unitVelZeta(xr + 0.5 * stepSize * k1.ux, xi + 0.5 * stepSize * k1.uy);
      if (!k2) break;
      const k3 = unitVelZeta(xr + 0.5 * stepSize * k2.ux, xi + 0.5 * stepSize * k2.uy);
      if (!k3) break;
      const k4 = unitVelZeta(xr + stepSize * k3.ux, xi + stepSize * k3.uy);
      if (!k4) break;

      xr += (stepSize / 6) * (k1.ux + 2 * k2.ux + 2 * k3.ux + k4.ux);
      xi += (stepSize / 6) * (k1.uy + 2 * k2.uy + 2 * k3.uy + k4.uy);
    }
    lines.push(pts);
  }
  return lines;
}
