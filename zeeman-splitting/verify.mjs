import assert from 'node:assert/strict';

function landeG(L, S, J) {
  if (J === 0) return 0;
  return 1 + (J * (J + 1) + S * (S + 1) - L * (L + 1)) / (2 * J * (J + 1));
}

function mValues(J) {
  const arr = [];
  for (let m = -J; m <= J + 1e-9; m += 1) arr.push(Math.round(m * 2) / 2);
  return arr;
}

function distinctShifts(upper, lower, longitudinal = false) {
  const gu = landeG(upper.L, upper.S, upper.J);
  const gl = landeG(lower.L, lower.S, lower.J);
  const set = new Set();
  for (const mu of mValues(upper.J)) {
    for (const ml of mValues(lower.J)) {
      const dm = Math.round(mu - ml);
      if (Math.abs(dm) > 1) continue;
      if (longitudinal && dm === 0) continue;
      set.add((gu * mu - gl * ml).toFixed(6));
    }
  }
  return [...set].map(Number).sort((a, b) => a - b);
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Exact Lande g-factors for S=0 (g=1), 2S_{1/2} (g=2), 2P_{1/2} (g=2/3), 2P_{3/2} (g=4/3)
check('Exact Lande g_J factors for singlet, 2S_1/2, 2P_1/2, 2P_3/2', () => {
  assert.strictEqual(landeG(1, 0, 1), 1);
  assert.strictEqual(landeG(2, 0, 2), 1);
  assert.strictEqual(landeG(0, 0.5, 0.5), 2);
  assert.ok(Math.abs(landeG(1, 0.5, 0.5) - 2 / 3) < 1e-12);
  assert.ok(Math.abs(landeG(1, 0.5, 1.5) - 4 / 3) < 1e-12);
});

// 2. Normal Zeeman triplet (1P_1 -> 1S_0) has exact shifts {-1, 0, +1}
check('Normal Zeeman 1P_1 -> 1S_0 yields exact Lorentz triplet {-1, 0, +1}', () => {
  const s = distinctShifts({ L: 1, S: 0, J: 1 }, { L: 0, S: 0, J: 0 });
  assert.deepStrictEqual(s, [-1, 0, 1]);
});

// 3. Singlet 1D_2 -> 1P_1 collapses 9 allowed transitions into exact 3 Lorentz lines
check('Singlet 1D_2 -> 1P_1 collapses 9 transitions into exact triplet {-1, 0, +1}', () => {
  const s = distinctShifts({ L: 2, S: 0, J: 2 }, { L: 1, S: 0, J: 1 });
  assert.deepStrictEqual(s, [-1, 0, 1]);
});

// 4. Sodium D1 anomalous quartet {-4/3, -2/3, +2/3, +4/3}
check('Sodium D1 (2P_1/2 -> 2S_1/2) yields exact anomalous quartet +-2/3, +-4/3', () => {
  const s = distinctShifts({ L: 1, S: 0.5, J: 0.5 }, { L: 0, S: 0.5, J: 0.5 });
  const exp = [-4 / 3, -2 / 3, 2 / 3, 4 / 3];
  assert.strictEqual(s.length, 4);
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(s[i] - exp[i]) < 1e-6);
});

// 5. Sodium D2 anomalous sextet {-5/3, -1, -1/3, +1/3, +1, +5/3}
check('Sodium D2 (2P_3/2 -> 2S_1/2) yields exact anomalous sextet +-1/3, +-1, +-5/3', () => {
  const s = distinctShifts({ L: 1, S: 0.5, J: 1.5 }, { L: 0, S: 0.5, J: 0.5 });
  const exp = [-5 / 3, -1, -1 / 3, 1 / 3, 1, 5 / 3];
  assert.strictEqual(s.length, 6);
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(s[i] - exp[i]) < 1e-6);
});

// 6. Longitudinal viewing (parallel to B) suppresses pi (Delta m = 0) lines
check('Longitudinal view (|| B) suppresses pi lines: Normal 3->2, Na D2 6->4', () => {
  const nLong = distinctShifts({ L: 1, S: 0, J: 1 }, { L: 0, S: 0, J: 0 }, true);
  const d2Long = distinctShifts({ L: 1, S: 0.5, J: 1.5 }, { L: 0, S: 0.5, J: 0.5 }, true);
  assert.deepStrictEqual(nLong, [-1, 1]);
  assert.strictEqual(d2Long.length, 4);
});

// 7. Exact spectral symmetry around unshifted line (sum of shifts = 0)
check('Zeeman multiplet is strictly symmetric around zero shift', () => {
  const s = distinctShifts({ L: 1, S: 0.5, J: 1.5 }, { L: 0, S: 0.5, J: 0.5 });
  const sum = s.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum) < 1e-10);
});

console.log(`ALL ${passed}/7 ZEEMAN-SPLITTING CHECKS PASSED`);
