import assert from 'node:assert/strict';

function stepRK4(state, dt, delta, gamma, omega) {
  const acc = (x, v, t) => gamma * Math.cos(omega * t) - delta * v + x - x * x * x;
  const { x, v, t } = state;
  const k1x = v, k1v = acc(x, v, t);
  const k2x = v + 0.5 * dt * k1v, k2v = acc(x + 0.5 * dt * k1x, v + 0.5 * dt * k1v, t + 0.5 * dt);
  const k3x = v + 0.5 * dt * k2v, k3v = acc(x + 0.5 * dt * k2x, v + 0.5 * dt * k2v, t + 0.5 * dt);
  const k4x = v + dt * k3v, k4v = acc(x + dt * k3x, v + dt * k3v, t + dt);
  return {
    x: x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    v: v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v),
    t: t + dt
  };
}

const V = x => -0.5 * x * x + 0.25 * x * x * x * x;
const E = (x, v) => 0.5 * v * v + V(x);

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Double-well minima and barrier height
check('Double-well minima at x = +-1 and barrier DeltaV = 0.25', () => {
  assert.ok(Math.abs(V(1) - (-0.25)) < 1e-12);
  assert.ok(Math.abs(V(-1) - (-0.25)) < 1e-12);
  assert.ok(Math.abs((V(0) - V(1)) - 0.25) < 1e-12);
});

// 2. Undamped unforced energy conservation
check('Undamped unforced RK4 conserves energy to < 1e-7 over 20s', () => {
  let s = { x: 1.35, v: 0.4, t: 0 };
  const E0 = E(s.x, s.v);
  for (let i = 0; i < 4000; i++) s = stepRK4(s, 0.005, 0, 0, 1.2);
  assert.ok(Math.abs(E(s.x, s.v) - E0) < 1e-7);
});

// 3. Damped unforced relaxation to well bottom
check('Damped unforced trajectory settles to x = +1 well', () => {
  let s = { x: 0.4, v: 0.1, t: 0 };
  for (let i = 0; i < 6000; i++) s = stepRK4(s, 0.01, 0.3, 0, 1.2);
  assert.ok(Math.abs(s.x - 1.0) < 1e-3 && Math.abs(s.v) < 1e-3);
});

// 4. Small-oscillation frequency around well bottom is sqrt(2)
check('Small-oscillation angular frequency around x=+1 is sqrt(2)', () => {
  let s = { x: 1.005, v: 0, t: 0 };
  const T0 = (2 * Math.PI) / Math.SQRT2;
  const steps = 1000;
  for (let i = 0; i < steps; i++) s = stepRK4(s, T0 / steps, 0, 0, 1.2);
  assert.ok(Math.abs(s.x - 1.005) < 1e-4 && Math.abs(s.v) < 1e-3);
});

// 5. Period-1 regime Poincare section converges to fixed point
check('Period-1 regime (gamma=0.20) Poincare section locks to single point', () => {
  const omega = 1.2, T = (2 * Math.PI) / omega, dt = T / 80;
  let s = { x: 0.8, v: 0, t: 0 };
  for (let c = 0; c < 60; c++) for (let i = 0; i < 80; i++) s = stepRK4(s, dt, 0.3, 0.20, omega);
  const p1 = { ...s };
  for (let i = 0; i < 80; i++) s = stepRK4(s, dt, 0.3, 0.20, omega);
  const dist = Math.hypot(s.x - p1.x, s.v - p1.v);
  assert.ok(dist < 1e-3, `dist=${dist}`);
});

// 6. Chaotic regime exhibits exponential sensitivity to initial conditions
check('Strange attractor (gamma=0.50) exhibits chaotic Lyapunov divergence', () => {
  const omega = 1.2, dt = 0.01;
  let s1 = { x: 0.6, v: 0, t: 0 };
  let s2 = { x: 0.6 + 1e-6, v: 0, t: 0 };
  for (let i = 0; i < 12000; i++) {
    s1 = stepRK4(s1, dt, 0.3, 0.50, omega);
    s2 = stepRK4(s2, dt, 0.3, 0.50, omega);
  }
  const sep = Math.hypot(s1.x - s2.x, s1.v - s2.v);
  assert.ok(sep > 0.05, `sep=${sep}`);
});

// 7. Half-period odd symmetry (-x, -v) at t + pi/omega
check('Half-period odd symmetry: (-x, -v) solves drive shifted by pi/omega', () => {
  const omega = 1.2, dt = 0.005;
  let a = { x: 0.5, v: 0.2, t: 0 };
  let b = { x: -0.5, v: -0.2, t: Math.PI / omega };
  for (let i = 0; i < 800; i++) {
    a = stepRK4(a, dt, 0.3, 0.50, omega);
    b = stepRK4(b, dt, 0.3, 0.50, omega);
  }
  assert.ok(Math.abs(a.x + b.x) < 1e-9 && Math.abs(a.v + b.v) < 1e-9);
});

console.log(`ALL ${passed}/7 DRIVEN-DUFFING CHECKS PASSED`);
