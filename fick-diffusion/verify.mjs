// Independent physics verification for Exhibit 174: Fick's Laws & Gaussian Diffusion
function erf(x) {
  const sgn = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sgn * y;
}
function erfc(x) { return 1 - erf(x); }
function concImpulse(x, t, D) { return Math.exp(-(x * x) / (4 * D * t)) / Math.sqrt(4 * Math.PI * D * t); }
function fluxImpulse(x, t, D) { return (x / (2 * t)) * concImpulse(x, t, D); }
function concStep(x, t, D) { return 0.5 * erfc(x / Math.sqrt(4 * D * t)); }

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const D = 1.2, t = 2.0;

// 1. Mass conservation: integral_{-inf}^{inf} C(x,t) dx = 1
const L = 25, N = 4000, dx = (2 * L) / N;
let mass = 0, varNum = 0;
for (let i = 0; i < N; i++) {
  const x = -L + (i + 0.5) * dx;
  const c = concImpulse(x, t, D);
  mass += c * dx;
  varNum += x * x * c * dx;
}
check('Mass conservation ∫C(x,t)dx = 1', Math.abs(mass - 1.0) < 1e-6, `mass = ${mass.toFixed(8)}`);

// 2. Einstein variance identity <x^2> = 2 D t
check('Einstein variance <x²> = 2Dt', Math.abs(varNum - 2 * D * t) < 1e-5, `varNum = ${varNum.toFixed(6)}, 2Dt = ${(2 * D * t).toFixed(6)}`);

// 3. Fick's 2nd Law PDE residual: ∂C/∂t = D ∂²C/∂x²
const x0 = 1.7, h = 1e-4, dt = 1e-5;
const dCdt = (concImpulse(x0, t + dt, D) - concImpulse(x0, t - dt, D)) / (2 * dt);
const d2Cdx2 = (concImpulse(x0 + h, t, D) - 2 * concImpulse(x0, t, D) + concImpulse(x0 - h, t, D)) / (h * h);
check("Fick's 2nd Law PDE ∂C/∂t = D ∂²C/∂x²", Math.abs(dCdt - D * d2Cdx2) < 1e-6, `dC/dt=${dCdt.toFixed(7)}, D d²C/dx²=${(D * d2Cdx2).toFixed(7)}`);

// 4. Fick's 1st Law flux identity: J(x,t) = -D ∂C/∂x
const dCdx = (concImpulse(x0 + h, t, D) - concImpulse(x0 - h, t, D)) / (2 * h);
const Jnum = -D * dCdx;
const Jana = fluxImpulse(x0, t, D);
check("Fick's 1st Law J = -D ∂C/∂x", Math.abs(Jnum - Jana) < 1e-7, `J_num=${Jnum.toFixed(7)}, J_ana=${Jana.toFixed(7)}`);

// 5. Peak decay scaling C(0, 4t) = 0.5 C(0, t)
const ratioPeak = concImpulse(0, 4 * t, D) / concImpulse(0, t, D);
check('Peak amplitude t^(-1/2) decay', Math.abs(ratioPeak - 0.5) < 1e-12, `C(0,4t)/C(0,t) = ${ratioPeak.toFixed(8)}`);

// 6. Step-interface symmetry C(0,t) = 0.5 and C(x) + C(-x) = 1
check('Step interface C(0,t)=0.5 & C(x)+C(-x)=1', Math.abs(concStep(0, t, D) - 0.5) < 1e-7 && Math.abs(concStep(2.3, t, D) + concStep(-2.3, t, D) - 1.0) < 1e-7, `C(0)=${concStep(0, t, D).toFixed(6)}`);

// 7. Step interface satisfies Fick's 2nd Law PDE
const s_dCdt = (concStep(x0, t + dt, D) - concStep(x0, t - dt, D)) / (2 * dt);
const s_d2 = (concStep(x0 + h, t, D) - 2 * concStep(x0, t, D) + concStep(x0 - h, t, D)) / (h * h);
check('Step erfc satisfies ∂C/∂t = D ∂²C/∂x²', Math.abs(s_dCdt - D * s_d2) < 1e-5, `dC/dt=${s_dCdt.toFixed(6)}, D d²C/dx²=${(D * s_d2).toFixed(6)}`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
