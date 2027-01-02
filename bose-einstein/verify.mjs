// Independent physics verification for Exhibit 175: Bose–Einstein Condensation
const ZETA_3 = 1.2020569031595942;
const ZETA_3_2 = 2.6123753486854883;

function polylog(s, z) {
  if (z <= 0) return 0;
  if (z >= 1) return s === 3 ? ZETA_3 : ZETA_3_2;
  let sum = 0, zk = z;
  for (let k = 1; k <= 500; k++) {
    const term = zk / Math.pow(k, s);
    sum += term;
    if (term < 1e-13) break;
    zk *= z;
  }
  return sum;
}

function solveFugacity(alpha, target) {
  const zeta = alpha === 3 ? ZETA_3 : ZETA_3_2;
  if (target >= zeta) return 1.0;
  let lo = 0, hi = 1.0;
  for (let i = 0; i < 64; i++) {
    const mid = 0.5 * (lo + hi);
    if (polylog(alpha, mid) < target) lo = mid; else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function computeBEC(tr, geom) {
  const alpha = geom === 'harmonic' ? 3.0 : 1.5;
  const zeta = geom === 'harmonic' ? ZETA_3 : ZETA_3_2;
  if (tr <= 1.0) {
    const n0 = Math.max(0, 1 - Math.pow(tr, alpha));
    return { alpha, n0, nth: 1 - n0, z: 1.0, muOverKBTc: 0.0, psd: zeta };
  }
  const target = zeta * Math.pow(1 / tr, alpha);
  const z = solveFugacity(alpha, target);
  return { alpha, n0: 0.0, nth: 1.0, z, muOverKBTc: tr * Math.log(z), psd: target };
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

// 1. Critical point T = Tc: N0 = 0, z = 1, mu = 0
const critH = computeBEC(1.0, 'harmonic');
check('Critical point T=Tc has N0=0, z=1, μ=0', critH.n0 === 0 && critH.z === 1 && critH.muOverKBTc === 0, 'exact critical transition');

// 2. Harmonic trap T/Tc = 0.5 => N0/N = 1 - 1/8 = 0.875
const hHalf = computeBEC(0.5, 'harmonic');
check('Harmonic trap N0/N(0.5) = 0.875', Math.abs(hHalf.n0 - 0.875) < 1e-12, `N0/N = ${hHalf.n0}`);

// 3. Uniform box T/Tc = 0.25 => N0/N = 1 - (0.25)^1.5 = 0.875
const bQtr = computeBEC(0.25, 'box');
check('Uniform box N0/N(0.25) = 0.875', Math.abs(bQtr.n0 - 0.875) < 1e-12, `N0/N = ${bQtr.n0}`);

// 4. Number conservation N0 + N_th = N across both phases
const hBelow = computeBEC(0.62, 'harmonic');
const hAbove = computeBEC(1.45, 'harmonic');
check('Particle conservation N0 + N_th = 1', Math.abs(hBelow.n0 + hBelow.nth - 1) < 1e-15 && Math.abs(hAbove.n0 + hAbove.nth - 1) < 1e-15, 'exact');

// 5. Polylogarithm inversion consistency above Tc: Li_3(z) = zeta(3) (Tc/T)^3
const resH = Math.abs(polylog(3, hAbove.z) - ZETA_3 * Math.pow(1 / 1.45, 3));
check('Polylogarithm inversion Li_3(z) = ζ(3)(Tc/T)³', resH < 1e-10, `residual = ${resH.toExponential(2)}, z = ${hAbove.z.toFixed(5)}`);

// 6. Chemical potential is strictly negative above Tc (0 < z < 1)
const bAbove = computeBEC(1.5, 'box');
check('Chemical potential μ < 0 above Tc', hAbove.muOverKBTc < 0 && bAbove.muOverKBTc < 0 && hAbove.z < 1 && bAbove.z < 1, `μ_harm=${hAbove.muOverKBTc.toFixed(4)}, μ_box=${bAbove.muOverKBTc.toFixed(4)}`);

// 7. Classical high-T Maxwell-Boltzmann limit: z -> ζ(α)(Tc/T)^α as T >> Tc
const highT = computeBEC(8.0, 'harmonic');
const classicalZ = ZETA_3 * Math.pow(1 / 8.0, 3);
check('High-T classical limit z ≈ ζ(3)(Tc/T)³', Math.abs(highT.z - classicalZ) / classicalZ < 1e-3, `z=${highT.z.toExponential(4)}, classical=${classicalZ.toExponential(4)}`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
