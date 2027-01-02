import assert from 'node:assert/strict';

function rk4Vdp(s, dt, mu) {
  const f = (x, v) => mu * (1 - x * x) * v - x;
  const k1x = s.v, k1v = f(s.x, s.v);
  const k2x = s.v + 0.5 * dt * k1v, k2v = f(s.x + 0.5 * dt * k1x, s.v + 0.5 * dt * k1v);
  const k3x = s.v + 0.5 * dt * k2v, k3v = f(s.x + 0.5 * dt * k2x, s.v + 0.5 * dt * k2v);
  const k4x = s.v + dt * k3v, k4v = f(s.x + dt * k3x, s.v + dt * k3v);
  return {
    x: s.x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    v: s.v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v)
  };
}

function measureCycle(mu, x0 = 2.0, dt = 0.005) {
  let s = { x: x0, v: 0 };
  for (let i = 0; i < 12000; i++) s = rk4Vdp(s, dt, mu);
  let prevX = s.x, t = 0, tStart = -1;
  let maxX = 0, netPower = 0;
  for (let i = 0; i < 16000; i++) {
    const next = rk4Vdp(s, dt, mu);
    t += dt;
    if (prevX < 0 && next.x >= 0) {
      if (tStart < 0) { tStart = t; maxX = 0; netPower = 0; }
      else return { period: t - tStart, amp: maxX, netPower };
    } else if (tStart >= 0) {
      if (Math.abs(next.x) > maxX) maxX = Math.abs(next.x);
      netPower += mu * (1 - next.x * next.x) * next.v * next.v * dt;
    }
    prevX = next.x;
    s = next;
  }
  throw new Error('Cycle not closed');
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Origin is unstable for mu > 0
check('Origin (0,0) is unstable repeller for mu > 0', () => {
  let s = { x: 0.01, v: 0 };
  for (let i = 0; i < 2000; i++) s = rk4Vdp(s, 0.005, 1.5);
  assert.ok(Math.hypot(s.x, s.v) > 0.5);
});

// 2. Harmonic limit mu -> 0: A -> 2, T -> 2*pi
check('Harmonic limit (mu=0.05): amplitude -> 2 and period -> 2*pi', () => {
  const c = measureCycle(0.05, 1.9, 0.005);
  assert.ok(Math.abs(c.amp - 2.0) < 0.02, `amp=${c.amp}`);
  assert.ok(Math.abs(c.period - 2 * Math.PI) < 0.02, `T=${c.period}`);
});

// 3. Global limit cycle attraction from inside and outside
check('Inner (x0=0.15) and outer (x0=3.5) trajectories lock to identical limit cycle', () => {
  const cIn = measureCycle(1.5, 0.15, 0.005);
  const cOut = measureCycle(1.5, 3.5, 0.005);
  assert.ok(Math.abs(cIn.amp - cOut.amp) < 1e-3);
  assert.ok(Math.abs(cIn.period - cOut.period) < 0.02);
});

// 4. Period increases monotonically with mu and matches relaxation growth
check('Period grows monotonically with mu and tracks (3 - 2*ln2)*mu at large mu', () => {
  const c1 = measureCycle(1.0, 2.0, 0.005);
  const c3 = measureCycle(3.0, 2.0, 0.004);
  const c6 = measureCycle(6.0, 2.0, 0.002);
  assert.ok(c1.period < c3.period && c3.period < c6.period);
  const asym6 = (3 - 2 * Math.LN2) * 6.0;
  assert.ok(c6.period > asym6 && c6.period < asym6 * 1.45, `T6=${c6.period}, asym=${asym6}`);
});

// 5. Net energy balance over one complete limit cycle is ~0
check('Net damping power integral over one limit cycle vanishes', () => {
  const c = measureCycle(1.5, 2.0, 0.004);
  assert.ok(Math.abs(c.netPower) < 0.05, `netPower=${c.netPower}`);
});

// 6. Exact odd symmetry (-x, -v)
check('Exact odd symmetry: (-x(t), -v(t)) is an exact solution', () => {
  let a = { x: 0.7, v: 0.4 }, b = { x: -0.7, v: -0.4 };
  for (let i = 0; i < 1000; i++) {
    a = rk4Vdp(a, 0.005, 2.0);
    b = rk4Vdp(b, 0.005, 2.0);
  }
  assert.ok(Math.abs(a.x + b.x) < 1e-10 && Math.abs(a.v + b.v) < 1e-10);
});

// 7. Sign of energy injection/dissipation matches |x| < 1 vs |x| > 1
check('Instantaneous power P > 0 for |x| < 1 and P < 0 for |x| > 1', () => {
  const P = (x, v, mu) => mu * (1 - x * x) * v * v;
  assert.ok(P(0.5, 1.2, 2.0) > 0);
  assert.ok(P(1.5, 1.2, 2.0) < 0);
  assert.strictEqual(P(1.0, 1.2, 2.0), 0);
});

console.log(`ALL ${passed}/7 VAN-DER-POL CHECKS PASSED`);
