import assert from 'node:assert/strict';

function exactP(r) {
  if (r <= 1) return (2 * r) / Math.PI;
  const u = 1 / r;
  return (2 / Math.PI) * (r * (1 - Math.sqrt(1 - u * u)) + Math.acos(u));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Short-needle exact law
check('Short-needle exact law P(L/d) = 2L/(pi*d)', () => {
  assert.ok(Math.abs(exactP(1.0) - 2 / Math.PI) < 1e-12);
  assert.ok(Math.abs(exactP(0.5) - 1 / Math.PI) < 1e-12);
});

// 2. Continuity at L = d and long-needle exact value at L = 2d
check('Continuity at L=d and exact long-needle value at L=2d', () => {
  const pLeft = exactP(1.0);
  const pRight = exactP(1.0 + 1e-9);
  assert.ok(Math.abs(pRight - pLeft) < 1e-6);
  const expected2 = (2 / Math.PI) * (2 * (1 - Math.sqrt(0.75)) + Math.PI / 3);
  assert.ok(Math.abs(exactP(2.0) - expected2) < 1e-12);
});

// 3. Monotonicity and asymptotic limit P -> 1
check('Monotonicity and P(L/d -> inf) -> 1', () => {
  let prev = 0;
  for (const r of [0.2, 0.5, 0.9, 1.0, 1.2, 2.0, 5.0, 50.0]) {
    const p = exactP(r);
    assert.ok(p > prev && p < 1);
    prev = p;
  }
  assert.ok(exactP(1000) > 0.999);
});

// 4. Deterministic Monte Carlo pi convergence (short needle L/d = 0.8)
check('Short-needle Monte Carlo converges to pi within 0.03', () => {
  const rng = mulberry32(1777);
  const r = 0.8, N = 50000;
  let c = 0;
  for (let i = 0; i < N; i++) {
    const y = rng() * 0.5;
    const th = rng() * Math.PI;
    if (y <= 0.5 * r * Math.sin(th)) c++;
  }
  const piHat = (2 * r * N) / c;
  assert.ok(Math.abs(piHat - Math.PI) < 0.03, `piHat=${piHat}`);
});

// 5. Long-needle Monte Carlo matches analytic formula
check('Long-needle Monte Carlo (L/d = 1.6) matches exact P within 0.01', () => {
  const rng = mulberry32(2027);
  const r = 1.6, N = 40000;
  let c = 0;
  for (let i = 0; i < N; i++) {
    const y = rng() * 0.5;
    const th = rng() * Math.PI;
    if (y <= 0.5 * r * Math.sin(th)) c++;
  }
  assert.ok(Math.abs(c / N - exactP(r)) < 0.01);
});

// 6. Asymptotic estimator variance minimized at L = d among short needles
check('Short-needle estimator variance minimized at L = d', () => {
  const varFactor = r => (1 - exactP(r)) / exactP(r);
  assert.ok(varFactor(1.0) < varFactor(0.75));
  assert.ok(varFactor(0.75) < varFactor(0.4));
});

// 7. Crossing predicate symmetry under theta -> pi - theta
check('Crossing predicate symmetric under theta -> pi - theta', () => {
  const r = 0.85;
  for (const th of [0.1, 0.4, 0.9, 1.3]) {
    const s1 = 0.5 * r * Math.sin(th);
    const s2 = 0.5 * r * Math.sin(Math.PI - th);
    assert.ok(Math.abs(s1 - s2) < 1e-12);
  }
});

console.log(`ALL ${passed}/7 BUFFON-NEEDLE CHECKS PASSED`);
