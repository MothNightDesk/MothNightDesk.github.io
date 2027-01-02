import assert from 'node:assert/strict';

function dPhiDx(x, mu) {
  const dx1 = x + mu, dx2 = x - (1 - mu);
  return ((1 - mu) * Math.sign(dx1)) / (dx1 * dx1) + (mu * Math.sign(dx2)) / (dx2 * dx2) - x;
}
function bisectRoot(a, b, mu) {
  let lo = a, hi = b, flo = dPhiDx(lo, mu);
  for (let i = 0; i < 70; i++) {
    const mid = 0.5 * (lo + hi);
    const fm = dPhiDx(mid, mu);
    if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
  }
  return 0.5 * (lo + hi);
}
function eggleton(q) {
  const q13 = Math.cbrt(q), q23 = q13 * q13;
  return (0.49 * q23) / (0.6 * q23 + Math.log(1 + q13));
}
function rochePhi(x, y, mu) {
  return -(1 - mu) / Math.hypot(x + mu, y) - mu / Math.hypot(x - (1 - mu), y) - 0.5 * (x * x + y * y);
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Equal mass binary (q = 1, mu = 0.5) has L1 strictly at center of mass x = 0', () => {
  const L1 = bisectRoot(-0.499, 0.499, 0.5);
  assert.ok(Math.abs(L1) < 1e-10, `L1=${L1}`);
});

check('Equal mass binary has symmetric L2 = -L3', () => {
  const L2 = bisectRoot(0.501, 2.0, 0.5);
  const L3 = bisectRoot(-2.0, -0.501, 0.5);
  assert.ok(Math.abs(L2 + L3) < 1e-9);
  assert.ok(Math.abs(L2 - 1.198406) < 1e-4);
});

check('L1 lies strictly between M1 (-mu) and M2 (1-mu) for any q', () => {
  for (const q of [0.1, 0.35, 1.0, 2.5]) {
    const mu = q / (1 + q);
    const L1 = bisectRoot(-mu + 1e-4, 1 - mu - 1e-4, mu);
    assert.ok(L1 > -mu && L1 < 1 - mu);
    assert.ok(Math.abs(dPhiDx(L1, mu)) < 1e-8);
  }
});

check('Eggleton R_L(q=1) ≈ 0.3789 a', () => {
  assert.ok(Math.abs(eggleton(1.0) - 0.3789) < 5e-4);
});

check('Eggleton R_L(q) increases monotonically with q', () => {
  assert.ok(eggleton(0.1) < eggleton(0.5) && eggleton(0.5) < eggleton(1.0) && eggleton(1.0) < eggleton(3.0));
});

check('Triangular Lagrange points L4 and L5 have identical potential -1.5 + 0.5*mu*(1-mu)', () => {
  const mu = 0.25;
  const p4 = rochePhi(0.5 - mu, Math.sqrt(3) / 2, mu);
  const p5 = rochePhi(0.5 - mu, -Math.sqrt(3) / 2, mu);
  const exact = -1.5 + 0.5 * mu * (1 - mu);
  assert.ok(Math.abs(p4 - p5) < 1e-12);
  assert.ok(Math.abs(p4 - exact) < 1e-12);
});

check('L1 potential is deeper (more negative) than L2 potential', () => {
  const mu = 0.3;
  const L1 = bisectRoot(-mu + 1e-4, 1 - mu - 1e-4, mu);
  const L2 = bisectRoot(1 - mu + 1e-4, 2.5, mu);
  assert.ok(rochePhi(L1, 0, mu) < rochePhi(L2, 0, mu));
});

console.log(`roche-lobe verify: ${passed}/7 checks passed`);
