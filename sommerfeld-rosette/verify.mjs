import assert from 'node:assert/strict';

const gamma = k => Math.sqrt(1 - k * k);
const uOrbit = (phi, k, e, p = 1) => (1 + e * Math.cos(gamma(k) * phi)) / p;
const rOrbit = (phi, k, e, p = 1) => p / (1 + e * Math.cos(gamma(k) * phi));
const deltaPhi = k => 2 * Math.PI * (1 / gamma(k) - 1);
const vEff = (r, k) => Math.sqrt(1 + 1 / (r * r)) - k / r - 1;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Newtonian limit kappa = 0
check('Newtonian limit (kappa=0): gamma=1, zero precession, closed 2*pi orbit', () => {
  assert.strictEqual(gamma(0), 1);
  assert.strictEqual(deltaPhi(0), 0);
  assert.ok(Math.abs(rOrbit(0, 0, 0.5) - rOrbit(2 * Math.PI, 0, 0.5)) < 1e-12);
});

// 2. Relativistic Binet ODE u'' + (1 - k^2) u = (1 - k^2)/p
check('Exact orbit satisfies relativistic Binet ODE u\'\' + (1-k^2)u = (1-k^2)/p', () => {
  const k = 0.55, e = 0.58, p = 1.2, h = 1e-4;
  for (const phi of [0.3, 1.4, 2.7, 4.1]) {
    const u0 = uOrbit(phi, k, e, p);
    const upp = (uOrbit(phi + h, k, e, p) - 2 * u0 + uOrbit(phi - h, k, e, p)) / (h * h);
    const lhs = upp + (1 - k * k) * u0;
    const rhs = (1 - k * k) / p;
    assert.ok(Math.abs(lhs - rhs) < 1e-6, `lhs=${lhs}, rhs=${rhs}`);
  }
});

// 3. Weak-field precession limit DeltaPhi / (pi * k^2) -> 1
check('Weak-field perihelion advance matches pi * kappa^2', () => {
  const k = 0.01;
  const ratio = deltaPhi(k) / (Math.PI * k * k);
  assert.ok(Math.abs(ratio - 1.0) < 1e-4, `ratio=${ratio}`);
});

// 4. Exact circular-orbit minimum of V_eff at r0 = sqrt(1-k^2)/k with energy sqrt(1-k^2)-1
check('Effective potential minimum at r0 = sqrt(1-k^2)/k equals sqrt(1-k^2) - 1', () => {
  const k = 0.6, h = 1e-4;
  const r0 = gamma(k) / k;
  const dV = (vEff(r0 + h, k) - vEff(r0 - h, k)) / (2 * h);
  assert.ok(Math.abs(dV) < 1e-7);
  assert.ok(Math.abs(vEff(r0, k) - (gamma(k) - 1)) < 1e-12);
});

// 5. Monotonicity and divergence of precession as kappa -> 1
check('Precession increases monotonically and diverges as kappa -> 1', () => {
  let prev = 0;
  for (const k of [0.1, 0.3, 0.5, 0.7, 0.85, 0.95]) {
    const dp = deltaPhi(k);
    assert.ok(dp > prev);
    prev = dp;
  }
  assert.ok(deltaPhi(0.99) > 35);
});

// 6. Rational 4-petal closed rosette when gamma = 3/4 (k = sqrt(7)/4)
check('Closed 4-petal resonance at gamma = 3/4 closes after 4 revolutions', () => {
  const k = Math.sqrt(7) / 4;
  assert.ok(Math.abs(gamma(k) - 0.75) < 1e-12);
  assert.ok(Math.abs(rOrbit(0, k, 0.6) - rOrbit(8 * Math.PI, k, 0.6)) < 1e-12);
});

// 7. Apsidal bounds preserved for all kappa < 1
check('Apsidal radii r_min = p/(1+e) and r_max = p/(1-e) preserved across kappa', () => {
  const e = 0.55, p = 1.0;
  for (const k of [0.0, 0.35, 0.7]) {
    const g = gamma(k);
    assert.ok(Math.abs(rOrbit(0, k, e, p) - p / (1 + e)) < 1e-12);
    assert.ok(Math.abs(rOrbit(Math.PI / g, k, e, p) - p / (1 - e)) < 1e-12);
  }
});

console.log(`ALL ${passed}/7 SOMMERFELD-ROSETTE CHECKS PASSED`);
