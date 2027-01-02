import assert from 'node:assert/strict';

function rk4LV(s, dt, a, b, d, g) {
  const fx = (x, y) => a * x - b * x * y;
  const fy = (x, y) => d * x * y - g * y;
  const k1x = fx(s.x, s.y), k1y = fy(s.x, s.y);
  const k2x = fx(s.x + 0.5 * dt * k1x, s.y + 0.5 * dt * k1y), k2y = fy(s.x + 0.5 * dt * k1x, s.y + 0.5 * dt * k1y);
  const k3x = fx(s.x + 0.5 * dt * k2x, s.y + 0.5 * dt * k2y), k3y = fy(s.x + 0.5 * dt * k2x, s.y + 0.5 * dt * k2y);
  const k4x = fx(s.x + dt * k3x, s.y + dt * k3y), k4y = fy(s.x + dt * k3x, s.y + dt * k3y);
  return {
    x: s.x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y: s.y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y)
  };
}

const V = (x, y, a, b, d, g) => d * x - g * Math.log(x) + b * y - a * Math.log(y);

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

const a = 1.1, b = 0.4, d = 0.15, g = 0.45;
const xStar = g / d, yStar = a / b;

// 1. Coexistence fixed point (x*, y*) = (gamma/delta, alpha/beta)
check('Coexistence equilibrium (x*, y*) = (gamma/delta, alpha/beta) is exact fixed point', () => {
  assert.ok(Math.abs(a * xStar - b * xStar * yStar) < 1e-12);
  assert.ok(Math.abs(d * xStar * yStar - g * yStar) < 1e-12);
});

// 2. First integral V(x,y) conserved to < 1e-8 over 30s RK4
check('First integral V(x,y) conserved to < 1e-8 over 30s RK4', () => {
  let s = { x: 5.5, y: 1.8 };
  const v0 = V(s.x, s.y, a, b, d, g);
  for (let i = 0; i < 6000; i++) s = rk4LV(s, 0.005, a, b, d, g);
  assert.ok(Math.abs(V(s.x, s.y, a, b, d, g) - v0) < 1e-8);
});

// 3. Global minimum of V(x,y) occurs at (x*, y*)
check('Lyapunov invariant V(x,y) is minimized at coexistence center (x*, y*)', () => {
  const vEq = V(xStar, yStar, a, b, d, g);
  for (const [dx, dy] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
    assert.ok(V(xStar + dx, yStar + dy, a, b, d, g) > vEq);
  }
});

// 4. Small-oscillation period matches exact linearized period 2*pi/sqrt(alpha*gamma)
check('Small-amplitude orbit period matches 2*pi/sqrt(alpha*gamma)', () => {
  const T0 = (2 * Math.PI) / Math.sqrt(a * g);
  let s = { x: xStar * 1.01, y: yStar };
  const steps = 2000;
  for (let i = 0; i < steps; i++) s = rk4LV(s, T0 / steps, a, b, d, g);
  assert.ok(Math.hypot(s.x - xStar * 1.01, s.y - yStar) < 1e-3);
});

// 5. Volterra time-average theorem: <x> = x*, <y> = y* over one full cycle
check('Volterra time-average theorem: cycle averages equal (x*, y*)', () => {
  let s = { x: xStar * 1.8, y: yStar };
  const dt = 0.005;
  let sumX = 0, sumY = 0, count = 0;
  let prevY = s.y, started = false;
  for (let i = 0; i < 8000; i++) {
    const next = rk4LV(s, dt, a, b, d, g);
    if (prevY < yStar && next.y >= yStar && next.x > xStar) {
      if (!started) { started = true; sumX = 0; sumY = 0; count = 0; }
      else break;
    }
    if (started) { sumX += next.x; sumY += next.y; count++; }
    prevY = next.y; s = next;
  }
  assert.ok(Math.abs(sumX / count - xStar) < 0.02);
  assert.ok(Math.abs(sumY / count - yStar) < 0.02);
});

// 6. Positive quadrant invariance (populations never turn negative)
check('Positive quadrant invariance preserved across steep boom-bust orbit', () => {
  let s = { x: 10.0, y: 0.4 };
  for (let i = 0; i < 4000; i++) {
    s = rk4LV(s, 0.005, a, b, d, g);
    assert.ok(s.x > 0 && s.y > 0);
  }
});

// 7. Zero-predator axis yields pure exponential prey growth x(t) = x0 exp(alpha*t)
check('Zero-predator limit yields exact exponential prey growth x0*exp(alpha*t)', () => {
  let s = { x: 1.0, y: 0.0 };
  for (let i = 0; i < 400; i++) s = rk4LV(s, 0.005, a, b, d, g);
  assert.ok(Math.abs(s.x - Math.exp(a * 2.0)) < 1e-7);
});

console.log(`ALL ${passed}/7 LOTKA-VOLTERRA CHECKS PASSED`);
