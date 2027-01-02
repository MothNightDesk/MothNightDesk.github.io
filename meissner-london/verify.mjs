import assert from 'node:assert/strict';

const KAPPA_C = Math.SQRT1_2;

function computeState(t, b, k, l0) {
  if (t >= 1.0) return { phase: 'Normal', type: k > KAPPA_C ? 2 : 1, bc: 0, bc1: 0, bc2: 0, lam: Infinity, ns: 0 };
  const ns = Math.max(0, 1 - Math.pow(t, 4));
  const bc = Math.max(0, 1 - t * t);
  const lam = l0 / Math.sqrt(ns);
  const isType2 = k > KAPPA_C;
  if (!isType2) {
    return b < bc
      ? { phase: 'Meissner', type: 1, bc, bc1: bc, bc2: bc, lam, ns }
      : { phase: 'Normal', type: 1, bc, bc1: bc, bc2: bc, lam: Infinity, ns: 0 };
  }
  const bc2 = Math.SQRT2 * k * bc;
  const bc1 = bc * (Math.log(k) + 0.5) / (Math.SQRT2 * k);
  if (b < bc1) return { phase: 'Meissner', type: 2, bc, bc1, bc2, lam, ns };
  if (b < bc2) return { phase: 'Mixed (Vortex)', type: 2, bc, bc1, bc2, lam, ns };
  return { phase: 'Normal', type: 2, bc, bc1, bc2, lam: Infinity, ns: 0 };
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Type I Meissner below Bc(T)', () => {
  const s = computeState(0.5, 0.5, 0.4, 40);
  assert.equal(s.phase, 'Meissner');
  assert.ok(Math.abs(s.bc - 0.75) < 1e-9);
});

check('Type I Normal above Bc(T)', () => {
  const s = computeState(0.5, 0.8, 0.4, 40);
  assert.equal(s.phase, 'Normal');
});

check('London penetration depth at T=0.5', () => {
  const s = computeState(0.5, 0.2, 0.4, 40);
  const expected = 40 / Math.sqrt(1 - 0.0625);
  assert.ok(Math.abs(s.lam - expected) < 1e-9);
});

check('London depth diverges as T -> Tc-', () => {
  const s1 = computeState(0.95, 0.01, 0.4, 40);
  const s2 = computeState(0.99, 0.001, 0.4, 40);
  assert.ok(s2.lam > s1.lam * 2);
});

check('Type II exhibits Meissner, Mixed, and Normal phases', () => {
  const sM = computeState(0.4, 0.1, 2.5, 100);
  const sV = computeState(0.4, 1.5, 2.5, 100);
  const sN = computeState(0.4, 3.5, 2.5, 100);
  assert.equal(sM.phase, 'Meissner');
  assert.equal(sV.phase, 'Mixed (Vortex)');
  assert.equal(sN.phase, 'Normal');
  assert.ok(sV.bc1 < sV.bc && sV.bc < sV.bc2);
});

check('Ginzburg-Landau boundary kappa = 1/sqrt(2)', () => {
  assert.equal(computeState(0.3, 0.2, 0.70, 50).type, 1);
  assert.equal(computeState(0.3, 0.2, 0.71, 50).type, 2);
});

check('Normal state above Tc', () => {
  const s = computeState(1.05, 0.01, 2.0, 50);
  assert.equal(s.phase, 'Normal');
  assert.equal(s.ns, 0);
});

console.log(`meissner-london verify: ${passed}/7 checks passed`);
