/**
 * Double-Pendulum Hamiltonian Chaos & Phase-Space Bench (1736 / 1992)
 * Pure analytical-mechanics module — exact Euler-Lagrange ODEs integrated via RK4,
 * exact kinetic & potential energy conservation E = T + V, and twin-pendulum chaos.
 */

export const G_ACCEL = 9.81; // m/s^2

export const TRIALS = [
  {
    id: 'chaos',
    name: 'High-Energy Chaos',
    th1Deg: 135,
    th2Deg: 160,
    m1: 1.0,
    m2: 1.0,
    note: 'Two identical double pendulums released 0.06° apart swing in unison for a few seconds — then diverge into total chaos!'
  },
  {
    id: 'in-phase',
    name: 'Small-Angle Sync',
    th1Deg: 12,
    th2Deg: 12,
    m1: 1.0,
    m2: 1.0,
    note: 'At low energy, the double pendulum behaves like coupled linear harmonic oscillators — twin pendulums stay locked together.'
  },
  {
    id: 'anti-phase',
    name: 'Anti-Phase Beat',
    th1Deg: 15,
    th2Deg: -22,
    m1: 1.0,
    m2: 1.0,
    note: 'Out-of-phase release excites the higher-frequency normal mode with crisp periodic energy exchange between both bobs.'
  },
  {
    id: 'apex',
    name: 'Inverted Apex (175°)',
    th1Deg: 175,
    th2Deg: 175,
    m1: 1.0,
    m2: 1.2,
    note: 'Balanced 5° from straight up: maximum potential energy unleashes explosive wild tumbling while conserving E = T + V.'
  }
];

/**
 * Exact derivatives [dth1, dth2, dw1, dw2] from Euler-Lagrange equations.
 */
export function deriv(state, m1 = 1.0, m2 = 1.0, L1 = 1.0, L2 = 1.0, g = G_ACCEL) {
  const [th1, th2, w1, w2] = state;
  const delta = th1 - th2;
  const sinD = Math.sin(delta);
  const cosD = Math.cos(delta);
  const denom = 2.0 * m1 + m2 - m2 * Math.cos(2.0 * delta);

  const a1 = (
    -g * (2.0 * m1 + m2) * Math.sin(th1) -
    m2 * g * Math.sin(th1 - 2.0 * th2) -
    2.0 * sinD * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * cosD)
  ) / (L1 * denom);

  const a2 = (
    2.0 * sinD * (
      w1 * w1 * L1 * (m1 + m2) +
      g * (m1 + m2) * Math.cos(th1) +
      w2 * w2 * L2 * m2 * cosD
    )
  ) / (L2 * denom);

  return [w1, w2, a1, a2];
}

/**
 * Exact RK4 step for state [th1, th2, w1, w2].
 */
export function rk4Step(state, dt = 0.004, m1 = 1.0, m2 = 1.0, L1 = 1.0, L2 = 1.0) {
  const k1 = deriv(state, m1, m2, L1, L2);
  const s2 = state.map((v, i) => v + 0.5 * dt * k1[i]);
  const k2 = deriv(s2, m1, m2, L1, L2);
  const s3 = state.map((v, i) => v + 0.5 * dt * k2[i]);
  const k3 = deriv(s3, m1, m2, L1, L2);
  const s4 = state.map((v, i) => v + dt * k3[i]);
  const k4 = deriv(s4, m1, m2, L1, L2);
  return state.map((v, i) => v + (dt / 6.0) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/**
 * Exact kinetic energy T, potential energy V, and total Hamiltonian E = T + V.
 */
export function energies(state, m1 = 1.0, m2 = 1.0, L1 = 1.0, L2 = 1.0, g = G_ACCEL) {
  const [th1, th2, w1, w2] = state;
  const T =
    0.5 * (m1 + m2) * L1 * L1 * w1 * w1 +
    0.5 * m2 * L2 * L2 * w2 * w2 +
    m2 * L1 * L2 * w1 * w2 * Math.cos(th1 - th2);
  const V = -(m1 + m2) * g * L1 * Math.cos(th1) - m2 * g * L2 * Math.cos(th2);
  return { T, V, E: T + V };
}

/**
 * Cartesian positions of bob 1 and bob 2 (pivot at origin, +y downward).
 */
export function bobPositions(state, L1 = 1.0, L2 = 1.0) {
  const [th1, th2] = state;
  const x1 = L1 * Math.sin(th1);
  const y1 = L1 * Math.cos(th1);
  const x2 = x1 + L2 * Math.sin(th2);
  const y2 = y1 + L2 * Math.cos(th2);
  return { x1, y1, x2, y2 };
}
