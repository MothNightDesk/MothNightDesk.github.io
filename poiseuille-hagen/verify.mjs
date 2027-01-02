// Independent physics verification for Exhibit 172: Hagen–Poiseuille Pipe Flow
const RHO = 1000;

function computeFlow(R, dPL, mu) {
  const vmax = (dPL * R * R) / (4 * mu);
  const vmean = 0.5 * vmax;
  const Q = (Math.PI * Math.pow(R, 4) * dPL) / (8 * mu);
  const tauW = (dPL * R) / 2;
  const Re = (RHO * vmean * 2 * R) / mu;
  const fDarcy = 64 / Re;
  return { vmax, vmean, Q, tauW, Re, fDarcy };
}

function vProfile(r, R, dPL, mu) {
  return (dPL / (4 * mu)) * (R * R - r * r);
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const R = 0.006, dPL = 450, mu = 0.01;
const fl = computeFlow(R, dPL, mu);

// 1. No-slip boundary condition v(R) = 0
check('No-slip wall boundary v(R)=0', Math.abs(vProfile(R, R, dPL, mu)) < 1e-15, `v(R) = ${vProfile(R, R, dPL, mu)}`);

// 2. Centerline maximum v(0) = vmax
check('Centerline maximum v(0)=vmax', Math.abs(vProfile(0, R, dPL, mu) - fl.vmax) < 1e-15, `v(0) = ${fl.vmax.toFixed(6)} m/s`);

// 3. Numerical integration of Q = integral_0^R 2 pi r v(r) dr matches analytic pi R^4 dPL / (8 mu)
const N = 2000, dr = R / N;
let Qnum = 0;
for (let i = 0; i < N; i++) {
  const r = (i + 0.5) * dr;
  Qnum += 2 * Math.PI * r * vProfile(r, R, dPL, mu) * dr;
}
check('Integrated flux matches Poiseuille Q', Math.abs(Qnum - fl.Q) / fl.Q < 1e-6, `relErr = ${(Math.abs(Qnum - fl.Q) / fl.Q).toExponential(2)}`);

// 4. Mean velocity exact identity v_mean = Q / (pi R^2) = vmax / 2
const vMeanFromQ = fl.Q / (Math.PI * R * R);
check('Mean velocity v_mean = vmax / 2', Math.abs(vMeanFromQ - 0.5 * fl.vmax) < 1e-12, `v_mean = ${vMeanFromQ.toFixed(6)} m/s`);

// 5. Quartic R^4 scaling: doubling R multiplies Q by exactly 16
const fl2 = computeFlow(2 * R, dPL, mu);
check('Quartic scaling Q(2R) = 16 Q(R)', Math.abs(fl2.Q / fl.Q - 16.0) < 1e-12, `ratio = ${(fl2.Q / fl.Q).toFixed(6)}`);

// 6. Wall force balance: 2 pi R L tau_w = pi R^2 dP  => tau_w = R dPL / 2
const wallShearFromGrad = -mu * ((vProfile(R, R, dPL, mu) - vProfile(R - 1e-7, R, dPL, mu)) / 1e-7);
check('Wall shear force balance τ_w = -μ dv/dr|_R', Math.abs(wallShearFromGrad - fl.tauW) / fl.tauW < 1e-4, `τ_w = ${fl.tauW.toFixed(4)} Pa, -μ dv/dr = ${wallShearFromGrad.toFixed(4)} Pa`);

// 7. Darcy-Weisbach identity: dPL = f * (rho v_mean^2 / 2) / D
const dPL_darcy = fl.fDarcy * (0.5 * RHO * fl.vmean * fl.vmean) / (2 * R);
check('Darcy-Weisbach f = 64/Re identity', Math.abs(dPL_darcy - dPL) / dPL < 1e-12, `dPL_darcy = ${dPL_darcy.toFixed(4)} Pa/m`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
