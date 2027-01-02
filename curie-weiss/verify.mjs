import assert from 'node:assert/strict';

function solveM(T, h, initM) {
  let m = initM;
  for (let i = 0; i < 4000; i++) {
    const mNext = Math.tanh((m + h) / T);
    if (Math.abs(mNext - m) < 1e-13) return mNext;
    m = 0.65 * mNext + 0.35 * m;
  }
  return m;
}

function coerciveField(T) {
  if (T >= 1) return 0;
  const mc = Math.sqrt(1 - T);
  return mc - T * Math.atanh(mc);
}

function freeEnergy(m, T, h) {
  const arg = (m + h) / T;
  const a = Math.abs(arg);
  return 0.5 * m * m - T * (a + Math.log(1 + Math.exp(-2 * a)));
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Paramagnetic phase T > 1 has zero spontaneous magnetization
check('Paramagnetic phase (T > T_c): zero spontaneous magnetization m_0 = 0', () => {
  assert.ok(Math.abs(solveM(1.2, 0, 0.5)) < 1e-9);
  assert.ok(Math.abs(solveM(1.8, 0, -0.9)) < 1e-9);
});

// 2. Ferromagnetic phase T < 1 breaks Z2 symmetry with +-m_0
check('Ferromagnetic phase (T < T_c): symmetric spontaneous roots +-m_0', () => {
  const mPlus = solveM(0.7, 0, 0.9);
  const mMinus = solveM(0.7, 0, -0.9);
  assert.ok(mPlus > 0.8 && Math.abs(mPlus + mMinus) < 1e-11);
});

// 3. Mean-field critical exponent beta = 1/2: m_0(T) ~ sqrt(3(1-T)) near T_c^-
check('Critical exponent beta = 1/2: m_0(T) / sqrt(3(1-T)) -> 1 near T_c^-', () => {
  const T = 0.998;
  const m0 = solveM(T, 0, 0.2);
  const asym = Math.sqrt(3 * (1 - T));
  assert.ok(Math.abs(m0 / asym - 1) < 0.01, `ratio=${m0 / asym}`);
});

// 4. Curie-Weiss law chi = dm/dh|_{h=0} = 1 / (T - 1) for T > 1
check('Curie-Weiss susceptibility chi = 1/(T - T_c) for T > T_c', () => {
  const dh = 1e-5;
  for (const T of [1.15, 1.5, 2.2]) {
    const chiNum = (solveM(T, dh, 0) - solveM(T, -dh, 0)) / (2 * dh);
    const chiExact = 1 / (T - 1);
    assert.ok(Math.abs(chiNum - chiExact) / chiExact < 1e-5);
  }
});

// 5. Critical isotherm m(h) ~ (3h)^{1/3} at T = T_c (delta = 3)
check('Critical isotherm at T = T_c follows m ~ (3h)^(1/3) (delta = 3)', () => {
  const h = 1e-4;
  const m = solveM(1.0, h, 0.1);
  const asym = Math.cbrt(3 * h);
  assert.ok(Math.abs(m / asym - 1) < 0.01, `m=${m}, asym=${asym}`);
});

// 6. Landau free energy stationarity df/dm = 0 at equilibrium root
check('Landau free energy stationary df/dm = 0 and stable d2f/dm2 > 0 at equilibrium', () => {
  const T = 0.72, h = 0.05, eps = 1e-4;
  const m = solveM(T, h, 0.9);
  const df = (freeEnergy(m + eps, T, h) - freeEnergy(m - eps, T, h)) / (2 * eps);
  const d2f = (freeEnergy(m + eps, T, h) - 2 * freeEnergy(m, T, h) + freeEnergy(m - eps, T, h)) / (eps * eps);
  assert.ok(Math.abs(df) < 1e-7 && d2f > 0);
});

// 7. Coercive spinodal field h_c(T) vanishes at T_c and grows as T drops
check('Coercive spinodal field h_c(T) > 0 for T < T_c and triggers branch flip', () => {
  const T = 0.72;
  const hc = coerciveField(T);
  assert.ok(hc > 0.10 && hc < 0.11, `hc=${hc}`);
  // Just inside -hc, upper branch still holds positive m; just past -hc, flips negative
  const mHold = solveM(T, -hc * 0.92, 0.9);
  const mFlip = solveM(T, -hc * 1.08, 0.9);
  assert.ok(mHold > 0 && mFlip < 0);
});

console.log(`ALL ${passed}/7 CURIE-WEISS CHECKS PASSED`);
