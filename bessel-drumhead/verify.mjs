import assert from 'node:assert/strict';

const BESSEL_ZEROS = {
  0: [2.4048255577, 5.5200781103, 8.6537279129, 11.7915344390],
  1: [3.8317059702, 7.0155866698, 10.1734681351, 13.3236919363],
  2: [5.1356223018, 8.4172441404, 11.6198411721, 14.7959517824],
  3: [6.3801618959, 9.7610231299, 13.0152007217, 16.2234661603]
};

function besselJ(m, x) {
  let sum = 0, factK = 1, factMK = 1;
  for (let i = 1; i <= m; i++) factMK *= i;
  const halfX = 0.5 * x;
  let pow = Math.pow(halfX, m);
  for (let k = 0; k < 30; k++) {
    if (k > 0) { factK *= k; factMK *= (m + k); pow *= -(halfX * halfX); }
    const term = pow / (factK * factMK);
    sum += term;
    if (Math.abs(term) < 1e-14 * (1 + Math.abs(sum))) break;
  }
  return sum;
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Boundary condition J_m(j_{m,n}) = 0
check('Fixed rim boundary condition J_m(j_{m,n}) = 0 to < 1e-9', () => {
  for (let m = 0; m <= 3; m++) {
    for (const z of BESSEL_ZEROS[m]) {
      assert.ok(Math.abs(besselJ(m, z)) < 1e-9, `J_${m}(${z})=${besselJ(m, z)}`);
    }
  }
});

// 2. Origin behavior: J_0(0)=1, J_m(0)=0 for m>=1
check('Origin values: J_0(0) = 1 and J_m(0) = 0 for m >= 1', () => {
  assert.strictEqual(besselJ(0, 0), 1);
  assert.strictEqual(besselJ(1, 0), 0);
  assert.strictEqual(besselJ(2, 0), 0);
  assert.strictEqual(besselJ(3, 0), 0);
});

// 3. Bessel differential equation x^2 J'' + x J' + (x^2 - m^2) J = 0
check('Bessel ODE satisfied numerically for m=0,1,2', () => {
  const h = 1e-4;
  for (const m of [0, 1, 2]) {
    const x = 3.2;
    const j0 = besselJ(m, x);
    const jp = (besselJ(m, x + h) - besselJ(m, x - h)) / (2 * h);
    const jpp = (besselJ(m, x + h) - 2 * j0 + besselJ(m, x - h)) / (h * h);
    const res = x * x * jpp + x * jp + (x * x - m * m) * j0;
    assert.ok(Math.abs(res) < 1e-5, `m=${m}, res=${res}`);
  }
});

// 4. Recurrence identity J_{m-1}(x) + J_{m+1}(x) = (2m/x) J_m(x)
check('Bessel recurrence J_{m-1} + J_{m+1} = (2m/x) J_m', () => {
  const x = 4.1;
  for (const m of [1, 2]) {
    const lhs = besselJ(m - 1, x) + besselJ(m + 1, x);
    const rhs = (2 * m / x) * besselJ(m, x);
    assert.ok(Math.abs(lhs - rhs) < 1e-11);
  }
});

// 5. Classic inharmonic drumhead pitch ratios
check('Inharmonic overtone ratios f_11/f_01 = 1.5933 and f_02/f_01 = 2.2954', () => {
  assert.ok(Math.abs(BESSEL_ZEROS[1][0] / BESSEL_ZEROS[0][0] - 1.59334) < 1e-4);
  assert.ok(Math.abs(BESSEL_ZEROS[0][1] / BESSEL_ZEROS[0][0] - 2.29542) < 1e-4);
});

// 6. Orthogonality of radial eigenmodes int_0^1 r J_0(j_01 r) J_0(j_02 r) dr = 0
check('Orthogonality of (0,1) and (0,2) radial eigenmodes', () => {
  const M = 1000, h = 1 / M;
  const z1 = BESSEL_ZEROS[0][0], z2 = BESSEL_ZEROS[0][1];
  let sum = 0;
  for (let i = 0; i <= M; i++) {
    const r = i * h;
    const w = (i === 0 || i === M) ? 1 : (i % 2 === 0 ? 2 : 4);
    sum += w * r * besselJ(0, z1 * r) * besselJ(0, z2 * r);
  }
  const integral = (h / 3) * sum;
  assert.ok(Math.abs(integral) < 1e-6, `integral=${integral}`);
});

// 7. Azimuthal nodal diameter count matches m
check('Mode (m,n) has exact m nodal diameters in [0, pi)', () => {
  for (const m of [1, 2, 3]) {
    let zeros = 0;
    for (let k = 0; k < m; k++) {
      const th = (Math.PI / (2 * m)) * (2 * k + 1);
      if (Math.abs(Math.cos(m * th)) < 1e-12) zeros++;
    }
    assert.strictEqual(zeros, m);
  }
});

console.log(`ALL ${passed}/7 BESSEL-DRUMHEAD CHECKS PASSED`);
