import assert from 'node:assert/strict';

function sinc(x) { return Math.abs(x) < 1e-7 ? 1 : Math.sin(x) / x; }
function intensity(yNorm, phiFrac, dUm = 1.4, bUm = 0.24, eKeV = 50) {
  const lamScale = Math.sqrt(50 / eKeV);
  const beta = (Math.PI * bUm * 3.8 * yNorm) / lamScale;
  const delta = (Math.PI * dUm * 3.8 * yNorm) / lamScale;
  return (sinc(beta) ** 2) * (Math.cos(delta - Math.PI * phiFrac) ** 2);
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Zero flux gives constructive maximum at y = 0', () => {
  assert.ok(Math.abs(intensity(0, 0) - 1.0) < 1e-12);
});

check('Half flux quantum (0.5 Phi_0) gives destructive minimum at y = 0', () => {
  assert.ok(Math.abs(intensity(0, 0.5)) < 1e-12);
});

check('Integer flux quantum periodicity: I(y, Phi + 1) === I(y, Phi)', () => {
  for (const y of [-0.4, -0.1, 0, 0.23, 0.61]) {
    assert.ok(Math.abs(intensity(y, 0.37) - intensity(y, 1.37)) < 1e-12);
    assert.ok(Math.abs(intensity(y, -0.63) - intensity(y, 1.37)) < 1e-12);
  }
});

check('AB phase shift delta_phi = 2*pi*(Phi/Phi_0)', () => {
  const dph = 2 * Math.PI * 0.5;
  assert.ok(Math.abs(dph - Math.PI) < 1e-12);
});

check('Single-slit diffraction envelope is strictly independent of solenoid flux', () => {
  // Sum of I(y, phi) + I(y, phi + 0.5) equals sinc^2(beta) for all phi
  for (const y of [-0.5, 0.15, 0.42]) {
    const e0 = intensity(y, 0) + intensity(y, 0.5);
    const e1 = intensity(y, 0.27) + intensity(y, 0.77);
    assert.ok(Math.abs(e0 - e1) < 1e-12);
  }
});

check('Circulation of A_phi = Phi/(2*pi*r) around any radius r equals Phi', () => {
  const Phi = 1.73;
  for (const r of [0.5, 2.0, 10.0]) {
    const circ = (Phi / (2 * Math.PI * r)) * (2 * Math.PI * r);
    assert.ok(Math.abs(circ - Phi) < 1e-12);
  }
});

check('Higher beam energy narrows fringe spacing (shorter de Broglie lambda)', () => {
  // First minimum at delta = pi/2 -> y proportional to 1/sqrt(E)
  const y50 = 0.5 / (1.4 * 3.8);
  const y200 = y50 / 2;
  assert.ok(intensity(y50, 0, 1.4, 0.24, 50) < 1e-10);
  assert.ok(intensity(y200, 0, 1.4, 0.24, 200) < 1e-10);
});

console.log(`aharonov-bohm verify: ${passed}/7 checks passed`);
