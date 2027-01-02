import assert from 'node:assert/strict';

function kerrRadii(a) {
  const rp = 1 + Math.sqrt(Math.max(0, 1 - a * a));
  const rm = 1 - Math.sqrt(Math.max(0, 1 - a * a));
  const rPhPro = 2 * (1 + Math.cos((2 / 3) * Math.acos(-a)));
  const rPhRet = 2 * (1 + Math.cos((2 / 3) * Math.acos(a)));
  const z1 = 1 + Math.cbrt(Math.max(0, 1 - a * a)) * (Math.cbrt(1 + a) + Math.cbrt(Math.max(0, 1 - a)));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const disc = Math.sqrt(Math.max(0, (3 - z1) * (3 + z1 + 2 * z2)));
  const rIscoPro = 3 + z2 - disc;
  const rIscoRet = 3 + z2 + disc;
  const energy = (r, sgn) => {
    const sr = Math.sqrt(r);
    return (r * r - 2 * r + sgn * a * sr) / (r * Math.sqrt(Math.max(1e-9, r * r - 3 * r + 2 * sgn * a * sr)));
  };
  return { rp, rm, rPhPro, rPhRet, rIscoPro, rIscoRet, effPro: 1 - energy(rIscoPro, 1), omegaH: a / (2 * rp) };
}
function zamoOmega(r, a) { return (2 * a) / (r * r * r + a * a * r + 2 * a * a); }

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Schwarzschild limit (a* = 0): r_+ = 2M, r_ph = 3M, r_ISCO = 6M, eff = 5.72%', () => {
  const k = kerrRadii(0);
  assert.ok(Math.abs(k.rp - 2.0) < 1e-12);
  assert.ok(Math.abs(k.rPhPro - 3.0) < 1e-12);
  assert.ok(Math.abs(k.rPhRet - 3.0) < 1e-12);
  assert.ok(Math.abs(k.rIscoPro - 6.0) < 1e-12);
  assert.ok(Math.abs(k.rIscoRet - 6.0) < 1e-12);
  assert.ok(Math.abs(k.effPro - (1 - Math.sqrt(8 / 9))) < 1e-9);
});

check('Extremal Kerr limit (a* -> 1): r_+ = 1M, r_phPro = 1M, r_phRet = 4M, r_ISCOPro = 1M, r_ISCORet = 9M', () => {
  const k = kerrRadii(1.0);
  assert.ok(Math.abs(k.rp - 1.0) < 1e-12);
  assert.ok(Math.abs(k.rm - 1.0) < 1e-12);
  assert.ok(Math.abs(k.rPhPro - 1.0) < 1e-12);
  assert.ok(Math.abs(k.rPhRet - 4.0) < 1e-12);
  assert.ok(Math.abs(k.rIscoPro - 1.0) < 1e-12);
  assert.ok(Math.abs(k.rIscoRet - 9.0) < 1e-12);
});

check('Thorne limit (a* = 0.998) radiative efficiency exceeds 30%', () => {
  const k = kerrRadii(0.998);
  assert.ok(k.effPro > 0.30 && k.effPro < 0.43, `eff=${k.effPro}`);
});

check('Frame-dragging omega(r) at horizon r_+ equals exact horizon angular velocity Omega_H = a / (2 r_+)', () => {
  for (const a of [0.2, 0.7, 0.95]) {
    const k = kerrRadii(a);
    const omAtH = zamoOmega(k.rp, a);
    assert.ok(Math.abs(omAtH - k.omegaH) < 1e-12, `omAtH=${omAtH} omegaH=${k.omegaH}`);
  }
});

check('Ergosphere touches horizon at poles (theta=0) and equals 2M at equator (theta=pi/2)', () => {
  const a = 0.9;
  const rPole = 1 + Math.sqrt(1 - a * a * Math.cos(0) ** 2);
  const rEq = 1 + Math.sqrt(1 - a * a * Math.cos(Math.PI / 2) ** 2);
  assert.ok(Math.abs(rPole - kerrRadii(a).rp) < 1e-12);
  assert.ok(Math.abs(rEq - 2.0) < 1e-12);
});

check('Horizon product r_+ * r_- = a^2', () => {
  for (const a of [0.3, 0.6, 0.95]) {
    const k = kerrRadii(a);
    assert.ok(Math.abs(k.rp * k.rm - a * a) < 1e-12);
  }
});

check('Prograde ISCO strictly shrinks while retrograde ISCO expands with spin a*', () => {
  const k1 = kerrRadii(0.2), k2 = kerrRadii(0.8);
  assert.ok(k2.rIscoPro < k1.rIscoPro && k2.rIscoRet > k1.rIscoRet);
});

console.log(`kerr-black-hole verify: ${passed}/7 checks passed`);
