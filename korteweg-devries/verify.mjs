// Independent physics verification for Exhibit 180: Korteweg–de Vries Two-Soliton Collision
function kdvTwoSoliton(x, t, k1, k2) {
  const th1 = 2 * k1 * (x - 4 * k1 * k1 * t);
  const th2 = 2 * k2 * (x - 4 * k2 * k2 * t);
  const r = (k1 - k2) / (k1 + k2);
  const lnA = Math.log(r * r);
  const e0 = 0, e1 = th1, e2 = th2, e3 = th1 + th2 + lnA;
  const m = Math.max(e0, e1, e2, e3);
  const w0 = Math.exp(e0 - m), w1 = Math.exp(e1 - m), w2 = Math.exp(e2 - m), w3 = Math.exp(e3 - m);
  const a1 = 2 * k1, a2 = 2 * k2, a3 = a1 + a2;
  const F = w0 + w1 + w2 + w3;
  const Fx = a1 * w1 + a2 * w2 + a3 * w3;
  const Fxx = a1 * a1 * w1 + a2 * a2 * w2 + a3 * a3 * w3;
  return 2 * (F * Fxx - Fx * Fx) / (F * F);
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const k1 = 1.15, k2 = 0.65;

// 1. Exact KdV PDE residual u_t + 6 u u_x + u_xxx = 0 during collision (t = 0.15, x = 0.4)
const x0 = 0.4, t0 = 0.15, hx = 1e-3, ht = 1e-5;
const u = kdvTwoSoliton(x0, t0, k1, k2);
const ut = (kdvTwoSoliton(x0, t0 + ht, k1, k2) - kdvTwoSoliton(x0, t0 - ht, k1, k2)) / (2 * ht);
const ux = (kdvTwoSoliton(x0 + hx, t0, k1, k2) - kdvTwoSoliton(x0 - hx, t0, k1, k2)) / (2 * hx);
const uxxx = (kdvTwoSoliton(x0 + 2 * hx, t0, k1, k2) - 2 * kdvTwoSoliton(x0 + hx, t0, k1, k2) + 2 * kdvTwoSoliton(x0 - hx, t0, k1, k2) - kdvTwoSoliton(x0 - 2 * hx, t0, k1, k2)) / (2 * hx * hx * hx);
const pdeRes = Math.abs(ut + 6 * u * ux + uxxx);
check('KdV PDE residual u_t + 6uu_x + u_xxx = 0', pdeRes < 1e-4, `residual = ${pdeRes.toExponential(2)}`);

// 2. Mass invariant I1 = int u dx = 4(k1 + k2) before, during, and after collision
function integrateInvariants(tVal) {
  const L = 32, N = 3200, dx = (2 * L) / N;
  let I1 = 0, I2 = 0;
  for (let i = 0; i < N; i++) {
    const x = -L + (i + 0.5) * dx;
    const val = kdvTwoSoliton(x, tVal, k1, k2);
    I1 += val * dx;
    I2 += val * val * dx;
  }
  return { I1, I2 };
}
const exactI1 = 4 * (k1 + k2);
const exactI2 = (16 / 3) * (Math.pow(k1, 3) + Math.pow(k2, 3));
const pre = integrateInvariants(-2.5);
const mid = integrateInvariants(0.0);
const post = integrateInvariants(2.5);

check('Mass invariant I1 conserved at t = -2.5, 0, +2.5',
  Math.abs(pre.I1 - exactI1) < 1e-4 && Math.abs(mid.I1 - exactI1) < 1e-4 && Math.abs(post.I1 - exactI1) < 1e-4,
  `I1 = ${mid.I1.toFixed(5)} (exact ${exactI1.toFixed(5)})`);

// 3. Momentum invariant I2 = int u^2 dx = (16/3)(k1^3 + k2^3) conserved
check('Momentum invariant I2 conserved at t = -2.5, 0, +2.5',
  Math.abs(pre.I2 - exactI2) < 1e-4 && Math.abs(mid.I2 - exactI2) < 1e-4 && Math.abs(post.I2 - exactI2) < 1e-4,
  `I2 = ${mid.I2.toFixed(5)} (exact ${exactI2.toFixed(5)})`);

// 4. Positive definiteness u(x,t) >= 0 everywhere
let minU = Infinity;
for (let x = -15; x <= 15; x += 0.1) minU = Math.min(minU, kdvTwoSoliton(x, 0, k1, k2));
check('Two-soliton profile strictly non-negative u >= 0', minU >= 0, `min u = ${minU.toExponential(2)}`);

// 5. Asymptotic post-collision fast soliton amplitude = 2 k1^2 & exact forward phase shift Δx1
const tPost = 4.0;
const dx1 = Math.log((k1 + k2) / (k1 - k2)) / k1;
const xFastPre = 4 * k1 * k1 * (-tPost);
const xFastPost = 4 * k1 * k1 * tPost + dx1; // shifted forward by +dx1 relative to pre-collision center!
// Wait: in Hirota form F = 1 + e^th1 + e^th2 + A12 e^(th1+th2):
// As t -> -inf near fast soliton (th1 ~ 0): x ~ 4 k1^2 t << 4 k2^2 t, so th2 << 0 -> e^th2 -> 0 -> peak at th1 = 0 (x = 4 k1^2 t)
// As t -> +inf near fast soliton (th1 ~ 0): x ~ 4 k1^2 t >> 4 k2^2 t, so th2 >> 0 -> F ~ e^th2 (1 + A12 e^th1) -> peak at th1 + ln(A12) = 0 => 2 k1 (x - 4 k1^2 t) = -ln(A12) = +2 ln((k1+k2)/(k1-k2)) => x = 4 k1^2 t + (1/k1) ln((k1+k2)/(k1-k2)) = 4 k1^2 t + dx1!
const uFastPost = kdvTwoSoliton(xFastPost, tPost, k1, k2);
const uFastPre = kdvTwoSoliton(xFastPre, -tPost, k1, k2);
check('Fast soliton preserves amplitude 2k1² & shifts +Δx1',
  Math.abs(uFastPost - 2 * k1 * k1) < 1e-4 && Math.abs(uFastPre - 2 * k1 * k1) < 1e-4,
  `u_post=${uFastPost.toFixed(5)}, 2k1²=${(2 * k1 * k1).toFixed(5)}, Δx1=+${dx1.toFixed(4)}`);

// 6. Asymptotic post-collision slow soliton amplitude = 2 k2^2 & exact backward phase shift Δx2
const dx2 = -Math.log((k1 + k2) / (k1 - k2)) / k2;
// As t -> -inf near slow soliton (th2 ~ 0): x ~ 4 k2^2 t >> 4 k1^2 t => th1 >> 0 => peak at th2 + ln(A12) = 0 => x = 4 k2^2 t + (1/k2) ln((k1+k2)/(k1-k2)) = 4 k2^2 t - dx2
// As t -> +inf near slow soliton (th2 ~ 0): x ~ 4 k2^2 t << 4 k1^2 t => th1 << 0 => peak at th2 = 0 => x = 4 k2^2 t (shifted by +dx2 < 0 relative to pre-collision!)
const xSlowPre = 4 * k2 * k2 * (-tPost) - dx2;
const xSlowPost = 4 * k2 * k2 * tPost;
const uSlowPre = kdvTwoSoliton(xSlowPre, -tPost, k1, k2);
const uSlowPost = kdvTwoSoliton(xSlowPost, tPost, k1, k2);
check('Slow soliton preserves amplitude 2k2² & shifts Δx2 < 0',
  Math.abs(uSlowPost - 2 * k2 * k2) < 1e-4 && Math.abs(uSlowPre - 2 * k2 * k2) < 1e-4,
  `u_post=${uSlowPost.toFixed(5)}, 2k2²=${(2 * k2 * k2).toFixed(5)}, Δx2=${dx2.toFixed(4)}`);

// 7. Center-of-mass phase-shift balance: k1 * Δx1 + k2 * Δx2 = 0
check('Phase-shift conservation k1·Δx1 + k2·Δx2 = 0', Math.abs(k1 * dx1 + k2 * dx2) < 1e-15, `sum = ${(k1 * dx1 + k2 * dx2).toExponential(2)}`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
