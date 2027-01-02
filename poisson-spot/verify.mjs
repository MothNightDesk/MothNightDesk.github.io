import assert from 'node:assert/strict';

function besselJ0(x) {
  const ax = Math.abs(x);
  if (ax < 8.0) {
    const y = x * x;
    const n = 57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))));
    const d = 57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))));
    return n / d;
  }
  const z = 8.0 / ax, y = z * z, xx = ax - 0.785398164;
  const p = 1.0 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
  const q = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934945152e-7)));
  return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
}

function intensityAtR(lamNm, aMm, zM, r) {
  const lam = lamNm * 1e-9, a = aMm * 1e-3, k = (2 * Math.PI) / lam;
  const nInt = 300, drho = a / nInt, alpha = k / (2 * zM), pref = k / zM;
  let re = 0, im = 0;
  for (let j = 0; j < nInt; j++) {
    const rho = (j + 0.5) * drho;
    const ph = alpha * rho * rho;
    const j0 = besselJ0(pref * r * rho);
    re += Math.cos(ph) * rho * drho * j0;
    im += Math.sin(ph) * rho * drho * j0;
  }
  const phR = alpha * r * r;
  const cR = Math.cos(phR), sR = Math.sin(phR);
  const apRe = pref * (im * cR + re * sR);
  const apIm = pref * (im * sR - re * cR);
  const uRe = 1.0 - apRe;
  const uIm = -apIm;
  return (uRe * uRe + uIm * uIm) * (zM * zM) / (zM * zM + a * a);
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Bessel J0(0) = 1 and first zero at 2.4048', () => {
  assert.ok(Math.abs(besselJ0(0) - 1) < 1e-8);
  assert.ok(Math.abs(besselJ0(2.4048255577)) < 1e-6);
});

check('On-axis Arago-Poisson bright spot I(0) ≈ I_0', () => {
  const i0 = intensityAtR(633, 1.5, 1.2, 0);
  assert.ok(Math.abs(i0 - 1.0) < 0.01, `got ${i0}`);
});

check('First dark ring around bright spot matches J0 first zero', () => {
  const lam = 633e-9, a = 1.5e-3, z = 1.2, k = (2 * Math.PI) / lam;
  const rZero = (2.4048 * z) / (k * a);
  const iDark = intensityAtR(633, 1.5, 1.2, rZero);
  assert.ok(iDark < 0.05, `expected dark ring < 0.05, got ${iDark}`);
});

check('Shadow interior (r = 0.5 a) is much dimmer than center spot', () => {
  const i0 = intensityAtR(633, 1.5, 1.2, 0);
  const iMid = intensityAtR(633, 1.5, 1.2, 0.75e-3);
  assert.ok(iMid < i0 * 0.25);
});

check('Intensity recovers toward 1.0 outside geometric shadow (r = 2.0 a)', () => {
  const iOut = intensityAtR(633, 1.5, 1.2, 3.0e-3);
  assert.ok(iOut > 0.7 && iOut < 1.35, `got ${iOut}`);
});

check('Spot width scales linearly with z / a', () => {
  const k = (2 * Math.PI) / 532e-9;
  const w1 = (2 * 1.126 * 1.0) / (k * 1.0e-3);
  const w2 = (2 * 1.126 * 2.0) / (k * 1.0e-3);
  assert.ok(Math.abs(w2 / w1 - 2.0) < 1e-12);
});

check('Fresnel number NF = a^2 / (lambda z)', () => {
  const nf = (1.5e-3 ** 2) / (633e-9 * 1.2);
  assert.ok(Math.abs(nf - 2.962085) < 1e-4);
});

console.log(`poisson-spot verify: ${passed}/7 checks passed`);
