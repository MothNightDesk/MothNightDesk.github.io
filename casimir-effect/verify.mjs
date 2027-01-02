// Independent physics verification for Exhibit 179: Casimir Quantum Vacuum Force
const HBAR = 1.054571817e-34;
const C_LIGHT = 2.99792458e8;

function casimir(a_m, A_m2) {
  const coeff = Math.PI * Math.PI * HBAR * C_LIGHT;
  return {
    P: -coeff / (240 * Math.pow(a_m, 4)),
    E_per_A: -coeff / (720 * Math.pow(a_m, 3)),
    F: (-coeff / (240 * Math.pow(a_m, 4))) * A_m2
  };
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const a = 100e-9; // 100 nm
const A = 1e-4;   // 1 cm^2
const m = casimir(a, A);

// 1. Attractive sign (P < 0, E < 0)
check('Casimir force & vacuum energy are attractive (< 0)', m.P < 0 && m.E_per_A < 0, `P=${m.P.toFixed(3)} Pa`);

// 2. Benchmark value at a = 100 nm: |P| ≈ 13.00 Pa
check('Benchmark |P_C(100 nm)| ≈ 13.00 Pa', Math.abs(Math.abs(m.P) - 13.001) < 0.02, `|P| = ${Math.abs(m.P).toFixed(4)} Pa`);

// 3. Exact -d(E/A)/da = P_C(a) thermodynamic force-energy identity
const h = 1e-12;
const dEda = (casimir(a + h, A).E_per_A - casimir(a - h, A).E_per_A) / (2 * h);
check('Force-energy derivative P = -d(E/A)/da', Math.abs(-dEda - m.P) / Math.abs(m.P) < 1e-6, `-dE/da=${(-dEda).toFixed(4)} Pa, P=${m.P.toFixed(4)} Pa`);

// 4. Inverse quartic scaling P(a/2) = 16 P(a)
const mHalf = casimir(a / 2, A);
check('Inverse quartic scaling P(a/2) = 16 P(a)', Math.abs(mHalf.P / m.P - 16.0) < 1e-12, `ratio = ${(mHalf.P / m.P).toFixed(6)}`);

// 5. Energy inverse cubic scaling E(a/2) = 8 E(a)
check('Energy inverse cubic scaling E(a/2) = 8 E(a)', Math.abs(mHalf.E_per_A / m.E_per_A - 8.0) < 1e-12, `ratio = ${(mHalf.E_per_A / m.E_per_A).toFixed(6)}`);

// 6. Linear scaling with plate area F(2A) = 2 F(A)
const m2A = casimir(a, 2 * A);
check('Force scales linearly with area F(2A) = 2F(A)', Math.abs(m2A.F / m.F - 2.0) < 1e-12, `ratio = ${(m2A.F / m.F).toFixed(6)}`);

// 7. Zeta-function constant check: pi^2 / 240 = pi^2 * |zeta(-3)| / 2
const zetaMinus3 = 1 / 120;
const ratioZeta = (Math.PI * Math.PI / 240) / (Math.PI * Math.PI * zetaMinus3 / 2);
check('Riemann zeta(-3) = 1/120 regularization coefficient', Math.abs(ratioZeta - 1.0) < 1e-15, `ratio = ${ratioZeta}`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
