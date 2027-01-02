import assert from 'node:assert/strict';

function fresnelCS(s) {
  const sign = s < 0 ? -1 : 1;
  const a = Math.abs(s);
  const steps = Math.max(400, Math.ceil(a * 200)) * 2;
  const h = a / steps;
  let cSum = 1, sSum = 0;
  for (let i = 1; i <= steps; i++) {
    const t = i * h;
    const w = (i === steps) ? 1 : (i % 2 === 0 ? 2 : 4);
    const arg = 0.5 * Math.PI * t * t;
    cSum += w * Math.cos(arg);
    sSum += w * Math.sin(arg);
  }
  return { C: sign * (h / 3) * cSum, S: sign * (h / 3) * sSum };
}

function knifeI(u) {
  const { C, S } = fresnelCS(u);
  return 0.5 * ((C + 0.5) ** 2 + (S + 0.5) ** 2);
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Odd symmetry C(-s) = -C(s), S(-s) = -S(s), origin (0,0)
check('Origin (0,0) and exact odd symmetry C(-s)=-C(s), S(-s)=-S(s)', () => {
  const z = fresnelCS(0);
  assert.strictEqual(z.C, 0); assert.strictEqual(z.S, 0);
  const p = fresnelCS(1.37), m = fresnelCS(-1.37);
  assert.ok(Math.abs(p.C + m.C) < 1e-12 && Math.abs(p.S + m.S) < 1e-12);
});

// 2. Unit-speed parameterization |r'(s)| = sqrt(C'(s)^2 + S'(s)^2) = 1
check('Unit-speed arc-length parameterization |r\'(s)| = 1', () => {
  const h = 1e-4, s = 1.4;
  const a = fresnelCS(s + h), b = fresnelCS(s - h);
  const cp = (a.C - b.C) / (2 * h), sp = (a.S - b.S) / (2 * h);
  assert.ok(Math.abs(Math.hypot(cp, sp) - 1) < 1e-6);
});

// 3. Linear curvature kappa(s) = C'S'' - S'C'' = pi * s
check('Clothoid linear curvature kappa(s) = pi * s', () => {
  const h = 1e-4, s = 1.1;
  const p = fresnelCS(s + h), m = fresnelCS(s - h), z = fresnelCS(s);
  const cp = (p.C - m.C) / (2 * h), sp = (p.S - m.S) / (2 * h);
  const cpp = (p.C - 2 * z.C + m.C) / (h * h), spp = (p.S - 2 * z.S + m.S) / (h * h);
  const kappa = cp * spp - sp * cpp;
  assert.ok(Math.abs(kappa - Math.PI * s) < 1e-4, `kappa=${kappa}`);
});

// 4. Asymptotic eyes converge to (+0.5, +0.5)
check('Asymptotic Cornu eye converges to (+0.5, +0.5)', () => {
  const f = fresnelCS(25.0);
  assert.ok(Math.abs(f.C - 0.5) < 0.015 && Math.abs(f.S - 0.5) < 0.015);
});

// 5. Geometric shadow edge u = 0 has exact intensity I(0) = 1/4 = 0.25
check('Knife-edge diffraction at geometric shadow boundary u=0 gives exact I(0) = 0.25', () => {
  assert.ok(Math.abs(knifeI(0) - 0.25) < 1e-12);
});

// 6. First bright diffraction fringe at u ~ 1.217 peaks at ~1.370 * I_0
check('First bright fringe at u = 1.217 reaches 1.370 * I_0', () => {
  const peak = knifeI(1.217);
  assert.ok(Math.abs(peak - 1.370) < 0.005, `peak=${peak}`);
});

// 7. Deep shadow decays monotonically toward 0; deep illuminated approaches 1
check('Deep shadow I(-4) < 0.01 and deep illuminated I(+10) ~ 1', () => {
  assert.ok(knifeI(-4.0) < 0.01);
  assert.ok(Math.abs(knifeI(10.0) - 1.0) < 0.05);
});

console.log(`ALL ${passed}/7 EULER-SPIRAL CHECKS PASSED`);
