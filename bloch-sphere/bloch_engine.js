// Feynman-Bloch Single-Qubit Quantum Sphere & Rabi Oscillations — 1946 / 1981
// Exact 2-spinor complex state, SU(2) unitary gates (X, Y, Z, H, S, T) & Rabi evolution

export const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
export const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const cConj = (a) => ({ re: a.re, im: -a.im });
export const cAbs2 = (a) => a.re * a.re + a.im * a.im;

export function stateFromAngles(theta, phi) {
  return {
    a: { re: Math.cos(theta / 2), im: 0 },
    b: { re: Math.sin(theta / 2) * Math.cos(phi), im: Math.sin(theta / 2) * Math.sin(phi) },
  };
}

export function normalizeState(st) {
  const n = Math.sqrt(cAbs2(st.a) + cAbs2(st.b)) || 1;
  return {
    a: { re: st.a.re / n, im: st.a.im / n },
    b: { re: st.b.re / n, im: st.b.im / n },
  };
}

export function blochVector(st) {
  // <sigma_x> = 2 Re(a* b), <sigma_y> = 2 Im(a* b), <sigma_z> = |a|^2 - |b|^2
  const prod = cMul(cConj(st.a), st.b);
  const x = 2 * prod.re;
  const y = 2 * prod.im;
  const z = cAbs2(st.a) - cAbs2(st.b);
  const p0 = cAbs2(st.a);
  const p1 = cAbs2(st.b);
  const theta = Math.acos(Math.max(-1, Math.min(1, z)));
  const phi = ((Math.atan2(y, x) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return { x, y, z, p0, p1, theta, phi, norm: Math.hypot(x, y, z) };
}

const INV_SQRT2 = 1 / Math.SQRT2;
const C0 = { re: 0, im: 0 };
const C1 = { re: 1, im: 0 };
const CM1 = { re: -1, im: 0 };
const CI = { re: 0, im: 1 };
const CMI = { re: 0, im: -1 };

export const GATES = {
  X: [[C0, C1], [C1, C0]],
  Y: [[C0, CMI], [CI, C0]],
  Z: [[C1, C0], [C0, CM1]],
  H: [
    [{ re: INV_SQRT2, im: 0 }, { re: INV_SQRT2, im: 0 }],
    [{ re: INV_SQRT2, im: 0 }, { re: -INV_SQRT2, im: 0 }],
  ],
  S: [[C1, C0], [C0, CI]],
  T: [[C1, C0], [C0, { re: INV_SQRT2, im: INV_SQRT2 }]],
};

export function applyMatrix(st, M) {
  return normalizeState({
    a: cAdd(cMul(M[0][0], st.a), cMul(M[0][1], st.b)),
    b: cAdd(cMul(M[1][0], st.a), cMul(M[1][1], st.b)),
  });
}

export function applyGate(st, gateName) {
  const M = GATES[gateName];
  if (!M) throw new Error(`Unknown gate: ${gateName}`);
  return applyMatrix(st, M);
}

/**
 * Exact unitary Rabi oscillation propagator under H = (hbar/2)*(Delta*sigma_z + Omega*sigma_x):
 *   U(t) = cos(Omega_R*t/2) I - i * sin(Omega_R*t/2) * (Delta*sigma_z + Omega*sigma_x) / Omega_R
 */
export function rabiPropagator(omega, delta, t) {
  const omegaR = Math.hypot(omega, delta);
  if (omegaR < 1e-12) return [[C1, C0], [C0, C1]];
  const c = Math.cos((omegaR * t) / 2);
  const s = Math.sin((omegaR * t) / 2);
  const nz = delta / omegaR;
  const nx = omega / omegaR;
  return [
    [{ re: c, im: -s * nz }, { re: 0, im: -s * nx }],
    [{ re: 0, im: -s * nx }, { re: c, im: s * nz }],
  ];
}

export function evolveRabi(st0, omega, delta, t) {
  return applyMatrix(st0, rabiPropagator(omega, delta, t));
}

export function analyticRabiP1(omega, delta, t) {
  const omegaR2 = omega * omega + delta * delta;
  if (omegaR2 < 1e-12) return 0;
  const s = Math.sin((Math.sqrt(omegaR2) * t) / 2);
  return ((omega * omega) / omegaR2) * s * s;
}
