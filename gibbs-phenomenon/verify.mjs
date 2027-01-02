import assert from 'node:assert/strict';

function squareFourier(x, N) {
  let s = 0;
  for (let k = 0; k < N; k++) {
    const m = 2 * k + 1;
    s += Math.sin(m * x) / m;
  }
  return (4 / Math.PI) * s;
}

function squareFejer(x, N) {
  let s = 0;
  for (let k = 0; k < N; k++) {
    const m = 2 * k + 1;
    s += (1 - m / (2 * N)) * Math.sin(m * x) / m;
  }
  return (4 / Math.PI) * s;
}

function sawtoothFourier(x, N) {
  let s = 0;
  for (let k = 1; k <= N; k++) s += Math.sin(k * x) / k;
  return (2 / Math.PI) * s;
}

function siPi() {
  // Composite Simpson's rule for int_0^pi sin(t)/t dt
  const M = 2000;
  const h = Math.PI / M;
  let sum = 1 + 0; // f(0)=1, f(pi)=0
  for (let i = 1; i < M; i++) {
    const t = i * h;
    sum += (i % 2 === 0 ? 2 : 4) * (Math.sin(t) / t);
  }
  return (h / 3) * sum;
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

const G = (2 / Math.PI) * siPi();

// 1. Wilbraham-Gibbs constant
check('Wilbraham-Gibbs constant (2/pi)*Si(pi) = 1.178979744', () => {
  assert.ok(Math.abs(G - 1.1789797444721673) < 1e-8);
});

// 2. Peak at x = pi/(2N) converges to G
check('Square wave peak S_N(pi/2N) converges to Wilbraham-Gibbs constant', () => {
  const p50 = squareFourier(Math.PI / 100, 50);
  const p400 = squareFourier(Math.PI / 800, 400);
  assert.ok(Math.abs(p50 - G) < 1e-3);
  assert.ok(Math.abs(p400 - G) < 1e-4);
});

// 3. Persistent 8.949% jump overshoot
check('Overshoot fraction of jump height persists at 8.949%', () => {
  const frac = (squareFourier(Math.PI / 600, 300) - 1) / 2;
  assert.ok(Math.abs(frac - 0.08948987) < 1e-4);
});

// 4. Fejer Cesaro sum eliminates overshoot completely
check('Fejer Cesaro sum has zero overshoot (|sigma_N(x)| <= 1)', () => {
  for (let i = 0; i <= 500; i++) {
    const x = (i / 500) * Math.PI;
    assert.ok(squareFejer(x, 60) <= 1.000001);
  }
});

// 5. Parseval energy identity
check('Parseval energy approaches 1 monotonically with N', () => {
  const energy = N => {
    let s = 0;
    for (let k = 0; k < N; k++) s += 1 / ((2 * k + 1) ** 2);
    return (8 / (Math.PI ** 2)) * s;
  };
  assert.ok(energy(10) < energy(50));
  assert.ok(energy(200) > 0.997 && energy(200) < 1.0);
});

// 6. Sawtooth exhibits identical 8.95% jump overshoot
check('Sawtooth wave exhibits identical 8.95% Gibbs overshoot', () => {
  const N = 300;
  const x = Math.PI / (N + 1);
  const val = sawtoothFourier(x, N);
  const target = 1 - x / Math.PI;
  const frac = (val - target) / 2;
  assert.ok(Math.abs(frac - 0.08948987) < 1.5e-3, `frac=${frac}`);
});

// 7. Odd symmetry & Dirichlet midpoint value
check('Odd symmetry S_N(-x) = -S_N(x) and S_N(0) = 0', () => {
  assert.strictEqual(squareFourier(0, 25), 0);
  for (const x of [0.17, 0.85, 2.1]) {
    assert.ok(Math.abs(squareFourier(-x, 25) + squareFourier(x, 25)) < 1e-12);
  }
});

console.log(`ALL ${passed}/7 GIBBS-PHENOMENON CHECKS PASSED`);
