// Independent physics verification for Exhibit 171: Hydrogen Stark Effect
const A0 = 5.29177210903e-11;
const E_CHG = 1.602176634e-19;
const EPS0 = 8.8541878128e-12;

function linearStarkShiftEv(n, k, F_Vm) {
  return 1.5 * n * k * A0 * F_Vm;
}

function quadratic1sShiftEv(F_Vm) {
  const alpha_SI = 4.5 * 4 * Math.PI * EPS0 * Math.pow(A0, 3);
  return -0.5 * alpha_SI * F_Vm * F_Vm / E_CHG;
}

// Numerical 3D cylindrical integral for <psi|z|psi> and <psi|psi>
function integrateParabolic(k) {
  const nr = 140, nz = 280;
  const rMax = 28, zMax = 28;
  const dr = rMax / nr, dz = (2 * zMax) / nz;
  let norm = 0, zExp = 0;
  const norm2s = 1 / (4 * Math.sqrt(2 * Math.PI));
  for (let ir = 0; ir < nr; ir++) {
    const rho = (ir + 0.5) * dr;
    const w = 2 * Math.PI * rho * dr * dz;
    for (let iz = 0; iz < nz; iz++) {
      const z = -zMax + (iz + 0.5) * dz;
      const r = Math.hypot(rho, z);
      const e = Math.exp(-r / 2);
      const p2s = norm2s * (2 - r) * e;
      const p2p0 = norm2s * z * e;
      const p2p1 = norm2s * (rho / Math.SQRT2) * e;
      const psi = k === 1 ? (p2s - p2p0) / Math.SQRT2 : k === -1 ? (p2s + p2p0) / Math.SQRT2 : p2p1;
      const prob = psi * psi * w;
      norm += prob;
      zExp += z * prob;
    }
  }
  return { norm, zExp };
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

// 1. Zero-field degeneracy
check('Zero-field degeneracy', linearStarkShiftEv(2, 1, 0) === 0 && quadratic1sShiftEv(0) === 0, 'ΔE(F=0) = 0');

// 2. n=2 linear splitting proportionality ΔE = 3 e a0 F
const F1 = 1e7; // 100 kV/cm = 1e7 V/m
const dE2 = linearStarkShiftEv(2, 1, F1);
const exact2 = 3 * A0 * F1;
check('n=2 linear Stark ΔE = ±3ea0F', Math.abs(dE2 - exact2) < 1e-18 && Math.abs(dE2 * 1e3 - 1.58753) < 1e-4, `${(dE2 * 1e3).toFixed(5)} meV`);

// 3. Symmetry of n=2 and n=3 manifolds
check('Antisymmetry ΔE(+k) = -ΔE(-k)', Math.abs(linearStarkShiftEv(3, 2, F1) + linearStarkShiftEv(3, -2, F1)) < 1e-18, 'n=3 k=±2 symmetric');

// 4. n=3 outer splitting is 3x n=2 splitting (9/3 = 3)
const ratio32 = linearStarkShiftEv(3, 2, F1) / linearStarkShiftEv(2, 1, F1);
check('n=3 / n=2 outer splitting ratio = 3', Math.abs(ratio32 - 3.0) < 1e-12, `ratio = ${ratio32}`);

// 5. Quadratic 1s scaling ΔE(2F) = 4 ΔE(F) and negative sign
const q1 = quadratic1sShiftEv(F1);
const q2 = quadratic1sShiftEv(2 * F1);
check('1s quadratic Stark scales as -F^2', q1 < 0 && Math.abs(q2 / q1 - 4.0) < 1e-12, `ratio = ${(q2 / q1).toFixed(6)}, ΔE1s = ${(q1 * 1e9).toFixed(4)} neV`);

// 6. Numerical normalization & dipole expectation <z> = +3 a0 for k=+1
const mPlus = integrateParabolic(1);
check('Parabolic |1,0,0> norm=1 & <z>=+3 a0', Math.abs(mPlus.norm - 1.0) < 0.01 && Math.abs(mPlus.zExp - 3.0) < 0.03, `norm=${mPlus.norm.toFixed(4)}, <z>=${mPlus.zExp.toFixed(4)} a0`);

// 7. Numerical dipole expectation <z> = 0 for m=±1 and -3 a0 for k=-1
const mZero = integrateParabolic(0);
const mMinus = integrateParabolic(-1);
check('Parabolic k=0 (<z>=0) & k=-1 (<z>=-3 a0)', Math.abs(mZero.zExp) < 1e-6 && Math.abs(mMinus.zExp + 3.0) < 0.03, `<z>(0)=${mZero.zExp.toFixed(6)}, <z>(-1)=${mMinus.zExp.toFixed(4)} a0`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
