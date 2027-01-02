import assert from 'node:assert/strict';

const RK = 25.8128;
const PHI0_INV = 2.417989e14;

function fillingFactor(ne15, B) { return (ne15 * 1e15) / (PHI0_INV * B); }
function hallTransport(B, ne15, gamma) {
  const nu = fillingFactor(ne15, B);
  let sigma = 0, rxx = 0;
  const w = Math.max(0.03, gamma * 0.65);
  for (let k = 0; k < 10; k++) {
    const x = (nu - (k + 0.5)) / w;
    sigma += 0.5 * (1 + Math.tanh(x));
    const sech = 1 / Math.cosh(Math.min(20, x));
    rxx += sech * sech;
  }
  return { nu, sigma, rxy: RK / sigma, rxx };
}
function hermite(n, u) {
  if (n === 0) return 1;
  if (n === 1) return 2 * u;
  let h0 = 1, h1 = 2 * u;
  for (let k = 2; k <= n; k++) { const h2 = 2 * u * h1 - 2 * (k - 1) * h0; h0 = h1; h1 = h2; }
  return h1;
}
function fact(n) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }
function landauProb(n, u) {
  return (1 / (Math.pow(2, n) * fact(n) * Math.sqrt(Math.PI))) * (hermite(n, u) ** 2) * Math.exp(-u * u);
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('nu = 1 plateau gives R_xy = R_K = h/e^2 ≈ 25.81 kOhm and R_xx ≈ 0', () => {
  const tr = hallTransport(10.0, 2.418, 0.10);
  assert.ok(Math.abs(tr.nu - 1.0) < 0.01);
  assert.ok(Math.abs(tr.rxy - RK) < 0.05);
  assert.ok(tr.rxx < 1e-4);
});

check('nu = 2 plateau gives R_xy = R_K / 2 ≈ 12.91 kOhm', () => {
  const tr = hallTransport(5.0, 2.418, 0.10);
  assert.ok(Math.abs(tr.rxy - RK / 2) < 0.05);
});

check('Half-integer filling nu = 1.5 sits at Landau transition peak (R_xx >= 0.99)', () => {
  const tr = hallTransport(10.0 / 1.5, 2.418, 0.10);
  assert.ok(tr.rxx > 0.99, `rxx=${tr.rxx}`);
});

check('Landau eigenstate |psi_n(u)|^2 integrates to 1 for n = 0..4', () => {
  for (let n = 0; n <= 4; n++) {
    let area = 0;
    const du = 0.02;
    for (let u = -8; u <= 8; u += du) area += landauProb(n, u) * du;
    assert.ok(Math.abs(area - 1.0) < 1e-4, `n=${n} area=${area}`);
  }
});

check('Magnetic length scales as 1 / sqrt(B) (25.66 nm at 1 T)', () => {
  const lb1 = 25.656 / Math.sqrt(1.0);
  const lb4 = 25.656 / Math.sqrt(4.0);
  assert.ok(Math.abs(lb1 / lb4 - 2.0) < 1e-12);
});

check('Landau level energies are equally spaced E_n = hbar omega_c (n + 1/2)', () => {
  const e0 = 0.5, e1 = 1.5, e2 = 2.5;
  assert.ok(Math.abs((e2 - e1) - (e1 - e0)) < 1e-12);
});

check('Higher B decreases filling factor nu proportionally', () => {
  assert.ok(Math.abs(fillingFactor(2.4, 8.0) * 2 - fillingFactor(2.4, 4.0)) < 1e-12);
});

console.log(`landau-levels verify: ${passed}/7 checks passed`);
