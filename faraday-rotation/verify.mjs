// Independent physics verification for Exhibit 177: Faraday Magneto-Optical Rotation
const LAMBDA = 632.8e-9;

function computeFaraday(V, B, d_m) {
  const betaRad = V * B * d_m;
  const betaDeg = betaRad * 180 / Math.PI;
  const dn = (betaRad * LAMBDA) / (Math.PI * d_m);
  const backTrans = Math.pow(Math.cos(2 * betaRad), 2);
  return { betaRad, betaDeg, roundTripDeg: 2 * betaDeg, dn, backTrans };
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const V = 134.0; // TGG rad/(T*m)
const d = 0.02;  // 2 cm

// 1. Zero field gives zero rotation & 100% return transmission
const m0 = computeFaraday(V, 0, d);
check('Zero field B=0 => β=0 & T_back=1', m0.betaRad === 0 && m0.backTrans === 1, 'exact');

// 2. Bilinear Verdet scaling β(2B, d) = 2 β(B, d)
const m1 = computeFaraday(V, 1.0, d);
const m2 = computeFaraday(V, 2.0, d);
check('Verdet linearity β(2B) = 2β(B)', Math.abs(m2.betaRad - 2 * m1.betaRad) < 1e-15, `β(1T)=${m1.betaDeg.toFixed(2)}°`);

// 3. Field reversal flips sign of rotation β(-B) = -β(B)
const mNeg = computeFaraday(V, -1.0, d);
check('Magnetic field reversal β(-B) = -β(B)', Math.abs(mNeg.betaRad + m1.betaRad) < 1e-15, `β(-1T)=${mNeg.betaDeg.toFixed(2)}°`);

// 4. Circular birefringence relation β = (pi d / lambda) (n_L - n_R)
const betaFromDn = (Math.PI * d / LAMBDA) * m1.dn;
check('Circular birefringence identity β = (πd/λ)Δn', Math.abs(betaFromDn - m1.betaRad) < 1e-15, `Δn=${m1.dn.toExponential(4)}`);

// 5. Non-reciprocal 45-degree optical isolator condition: round trip 2β = 90°, T_back = 0
const B45 = (Math.PI / 4) / (V * d);
const mIso = computeFaraday(V, B45, d);
check('45° Faraday isolator blocks return beam (2β=90°, T=0)', Math.abs(mIso.betaDeg - 45) < 1e-12 && mIso.backTrans < 1e-30, `B45=${B45.toFixed(4)} T, T_back=${mIso.backTrans.toExponential(2)}`);

// 6. Circular eigenmode superposition: (RCP + LCP)/2 at angle beta produces exact linear polarization along beta
const beta = 0.73;
const t = 1.1;
const rx = 0.5 * Math.sin(t + beta), ry = -0.5 * Math.cos(t + beta);
const lx = 0.5 * Math.sin(-t + beta), ly = -0.5 * Math.cos(-t + beta);
const ex = rx + lx, ey = ry + ly;
const cross = ex * (-Math.cos(beta)) - ey * Math.sin(beta);
check('RCP + LCP superposition stays linearly polarized along β', Math.abs(cross) < 1e-15, `orthogonality residual = ${cross.toExponential(2)}`);

// 7. Half-wave field (β = 90°) gives 2β = 180° -> T_back = 1 (full return)
const m90 = computeFaraday(V, 2 * B45, d);
check('90° twist gives 180° round trip & T_back = 1', Math.abs(m90.roundTripDeg - 180) < 1e-12 && Math.abs(m90.backTrans - 1) < 1e-15, `T_back=${m90.backTrans}`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
