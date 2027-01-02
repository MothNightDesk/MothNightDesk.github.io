import assert from 'node:assert/strict';

function comptonRatio(x, th) { return 1 / (1 + x * (1 - Math.cos(th))); }
function knDiff(x, th) {
  const P = comptonRatio(x, th);
  const s = Math.sin(th);
  return 0.5 * P * P * (P + 1 / P - s * s);
}
function knTotalRatio(x) {
  if (x < 1e-4) return 1 - 2 * x + 5.2 * x * x;
  const t1 = ((1 + x) / (x ** 3)) * ((2 * x * (1 + x)) / (1 + 2 * x) - Math.log(1 + 2 * x));
  const t2 = Math.log(1 + 2 * x) / (2 * x);
  const t3 = -(1 + 3 * x) / ((1 + 2 * x) ** 2);
  return 0.75 * (t1 + t2 + t3);
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Low-energy limit x -> 0 reduces to Thomson dsigma/dOmega = 0.5*(1 + cos^2 theta)', () => {
  for (const th of [0, Math.PI / 4, Math.PI / 2, Math.PI]) {
    const kn = knDiff(1e-6, th);
    const thom = 0.5 * (1 + Math.cos(th) ** 2);
    assert.ok(Math.abs(kn - thom) < 1e-5);
  }
});

check('Forward scattering theta = 0 is always 1.0 * r_e^2 for all energies', () => {
  for (const x of [0.01, 1.0, 10.0, 100.0]) {
    assert.ok(Math.abs(knDiff(x, 0) - 1.0) < 1e-12);
  }
});

check('At x = 1 (511 keV), 90 deg scattered photon has E_prime = E / 2', () => {
  assert.ok(Math.abs(comptonRatio(1.0, Math.PI / 2) - 0.5) < 1e-12);
});

check('Compton edge at 180 deg gives P = 1 / (1 + 2x)', () => {
  assert.ok(Math.abs(comptonRatio(2.0, Math.PI) - 0.2) < 1e-12);
});

check('Exact numerical angular integral of knDiff matches analytic sigma_KN / sigma_T', () => {
  const x = 1.5;
  const N = 4000, dth = Math.PI / N;
  let integral = 0;
  for (let i = 0; i < N; i++) {
    const th = (i + 0.5) * dth;
    integral += knDiff(x, th) * 2 * Math.PI * Math.sin(th) * dth;
  }
  const sigmaT = (8 * Math.PI) / 3;
  const ratioNum = integral / sigmaT;
  const ratioExact = knTotalRatio(x);
  assert.ok(Math.abs(ratioNum - ratioExact) < 1e-5, `num=${ratioNum} exact=${ratioExact}`);
});

check('Total cross section sigma_KN / sigma_T -> 1 as x -> 0 and decays monotonically', () => {
  assert.ok(Math.abs(knTotalRatio(1e-5) - 1.0) < 1e-4);
  assert.ok(knTotalRatio(0.1) > knTotalRatio(1.0) && knTotalRatio(1.0) > knTotalRatio(10.0));
});

check('Relativistic forward beaming: backscatter/forward ratio drops sharply at high x', () => {
  assert.ok(knDiff(0.01, Math.PI) / knDiff(0.01, 0) > 0.95);
  assert.ok(knDiff(10.0, Math.PI) / knDiff(10.0, 0) < 0.03);
});

console.log(`thomson-scattering verify: ${passed}/7 checks passed`);
