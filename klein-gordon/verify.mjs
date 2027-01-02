import assert from 'node:assert/strict';

const omega = (k, m) => Math.sqrt(k * k + m * m);
const vg = (k, m) => k / omega(k, m);
const vp = (k, m) => omega(k, m) / k;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Exact dispersion invariant v_p * v_g = c^2 = 1
check('Relativistic dispersion invariant v_p * v_g = c^2 = 1', () => {
  for (const [k, m] of [[0.5, 1.5], [2.0, 1.6], [3.5, 0.8]]) {
    assert.ok(Math.abs(vp(k, m) * vg(k, m) - 1.0) < 1e-12);
  }
});

// 2. Causality: v_g < c and v_p > c for all m > 0, k > 0
check('Causality holds: v_g < c and v_p > c for all m > 0', () => {
  for (const [k, m] of [[0.2, 2.0], [1.5, 1.5], [5.0, 0.4]]) {
    assert.ok(vg(k, m) < 1.0 && vp(k, m) > 1.0);
  }
});

// 3. Massless photon limit m = 0: non-dispersive v_g = v_p = c = 1
check('Massless limit m = 0 gives non-dispersive v_g = v_p = c = 1', () => {
  assert.strictEqual(vg(2.5, 0), 1);
  assert.strictEqual(vp(2.5, 0), 1);
});

// 4. Numerical derivative d(omega)/dk matches exact group velocity k/omega
check('Numerical d(omega)/dk matches analytic group velocity v_g = k/omega', () => {
  const k = 2.0, m = 1.6, h = 1e-4;
  const dOm = (omega(k + h, m) - omega(k - h, m)) / (2 * h);
  assert.ok(Math.abs(dOm - vg(k, m)) < 1e-8);
});

// 5. Group velocity dispersion d^2(omega)/dk^2 = m^2 / omega^3
check('Group dispersion d2(omega)/dk2 = m^2 / omega^3', () => {
  const k = 2.0, m = 1.6, h = 1e-4;
  const d2 = (omega(k + h, m) - 2 * omega(k, m) + omega(k - h, m)) / (h * h);
  const exact = (m * m) / (omega(k, m) ** 3);
  assert.ok(Math.abs(d2 - exact) < 1e-6, `d2=${d2}, exact=${exact}`);
});

// 6. Plane wave exp(i(kx - wt)) satisfies exact Klein-Gordon PDE (d_t^2 - d_x^2 + m^2) psi = 0
check('Plane wave satisfies Klein-Gordon PDE (d_t^2 - d_x^2 + m^2) psi = 0', () => {
  const k = 2.1, m = 1.4, w = omega(k, m);
  const psi = (x, t) => Math.cos(k * x - w * t);
  const h = 1e-4, x = 1.2, t = 0.7;
  const dtt = (psi(x, t + h) - 2 * psi(x, t) + psi(x, t - h)) / (h * h);
  const dxx = (psi(x + h, t) - 2 * psi(x, t) + psi(x - h, t)) / (h * h);
  const res = dtt - dxx + m * m * psi(x, t);
  assert.ok(Math.abs(res) < 1e-4, `res=${res}`);
});

// 7. Lorentz boost invariance of mass shell omega^2 - k^2 = m^2
check('Lorentz invariance of mass shell omega\'^2 - k\'^2 = m^2', () => {
  const k = 2.0, m = 1.6, w = omega(k, m);
  const beta = 0.6, gam = 1 / Math.sqrt(1 - beta * beta);
  const wP = gam * (w - beta * k);
  const kP = gam * (k - beta * w);
  assert.ok(Math.abs(wP * wP - kP * kP - m * m) < 1e-12);
});

console.log(`ALL ${passed}/7 KLEIN-GORDON CHECKS PASSED`);
