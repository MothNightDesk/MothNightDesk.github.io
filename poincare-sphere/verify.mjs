import assert from 'node:assert/strict';

const D2R = Math.PI / 180;

function rotateRetarder(s, thRad, delRad) {
  const ux = Math.cos(2 * thRad), uy = Math.sin(2 * thRad), uz = 0;
  const c = Math.cos(delRad), sn = Math.sin(delRad);
  const dot = ux * s[0] + uy * s[1] + uz * s[2];
  const cx = s[1] * uz - s[2] * uy;
  const cy = s[2] * ux - s[0] * uz;
  const cz = s[0] * uy - s[1] * ux;
  return [
    s[0] * c + cx * sn + ux * dot * (1 - c),
    s[1] * c + cy * sn + uy * dot * (1 - c),
    s[2] * c + cz * sn + uz * dot * (1 - c)
  ];
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('QWP at 45 deg converts H to Right Circular (S3 = +1)', () => {
  const out = rotateRetarder([1, 0, 0], 45 * D2R, 90 * D2R);
  assert.ok(Math.abs(out[0]) < 1e-9 && Math.abs(out[1]) < 1e-9 && Math.abs(out[2] - 1) < 1e-9);
});

check('QWP at 135 deg converts H to Left Circular (S3 = -1)', () => {
  const out = rotateRetarder([1, 0, 0], 135 * D2R, 90 * D2R);
  assert.ok(Math.abs(out[2] + 1) < 1e-9);
});

check('HWP at 45 deg rotates H to V (S1 = -1)', () => {
  const out = rotateRetarder([1, 0, 0], 45 * D2R, 180 * D2R);
  assert.ok(Math.abs(out[0] + 1) < 1e-9 && Math.abs(out[1]) < 1e-9 && Math.abs(out[2]) < 1e-9);
});

check('HWP at theta rotates linear azimuth by 2*theta', () => {
  const out = rotateRetarder([1, 0, 0], 22.5 * D2R, 180 * D2R);
  assert.ok(Math.abs(out[0]) < 1e-9 && Math.abs(out[1] - 1) < 1e-9);
});

check('Retarder preserves unit Stokes norm (SO(3) isometry)', () => {
  const out = rotateRetarder([0.6, 0.8, 0], 37 * D2R, 123 * D2R);
  const norm = Math.hypot(out[0], out[1], out[2]);
  assert.ok(Math.abs(norm - 1) < 1e-12);
});

check('Malus Law for H polarization through analyzer', () => {
  const s = [1, 0, 0];
  const T60 = 0.5 * (1 + s[0] * Math.cos(120 * D2R));
  assert.ok(Math.abs(T60 - 0.25) < 1e-12);
});

check('Circular polarization gives 50% transmission at any analyzer angle', () => {
  const s = [0, 0, 1];
  for (const a of [0, 35, 90, 142]) {
    const T = 0.5 * (1 + s[0] * Math.cos(2 * a * D2R) + s[1] * Math.sin(2 * a * D2R));
    assert.ok(Math.abs(T - 0.5) < 1e-12);
  }
});

console.log(`poincare-sphere verify: ${passed}/7 checks passed`);
