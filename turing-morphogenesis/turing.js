/**
 * Turing Reaction-Diffusion Morphogenesis Bench (Manchester, 1952)
 * Pure PDE module — Gray-Scott reaction-diffusion system:
 *   du/dt = Du * lap(u) - u*v^2 + F*(1 - u)
 *   dv/dt = Dv * lap(v) + u*v^2 - (F + k)*v
 * demonstrating Alan Turing's 1952 diffusion-driven morphogenesis (spots, stripes, labyrinths).
 */

export const DU = 0.16;
export const DV = 0.08;

export const TRIALS = [
  {
    id: 'coral',
    name: 'Coral Labyrinths',
    F: 0.0545,
    k: 0.0620,
    note: 'Turing labyrinth regime (F = 0.0545, k = 0.0620): self-branching ridges grow outward like brain coral and angelfish patterns.'
  },
  {
    id: 'mitosis',
    name: 'Leopard Mitosis',
    F: 0.0367,
    k: 0.0649,
    note: 'Spot-splitting regime (F = 0.0367, k = 0.0649): activator droplets grow, pinch at the waist, and divide like living cells!'
  },
  {
    id: 'stripes',
    name: 'Zebra Stripes',
    F: 0.0420,
    k: 0.0600,
    note: 'Balanced feed/kill ratio (F = 0.0420, k = 0.0600) locks morphogens into parallel banded stripes of fixed Turing wavelength.'
  },
  {
    id: 'pulses',
    name: 'Soliton Waves',
    F: 0.0250,
    k: 0.0600,
    note: 'Low feed rate (F = 0.0250) produces traveling excitable waves and oscillating chemical pulses across the petri dish.'
  }
];

/**
 * Create periodic N x N morphogen concentration fields U (substrate = 1) and V (activator = 0).
 */
export function createFields(N = 72) {
  const U = new Float32Array(N * N);
  const V = new Float32Array(N * N);
  U.fill(1.0);
  V.fill(0.0);
  return { N, U, V, nextU: new Float32Array(N * N), nextV: new Float32Array(N * N) };
}

/**
 * Seed a small activator droplet at (cx, cy) with radius r.
 */
export function seedDroplet(state, cx, cy, r = 3) {
  const { N, U, V } = state;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) {
        const x = (Math.floor(cx) + dx + N) % N;
        const y = (Math.floor(cy) + dy + N) % N;
        const idx = y * N + x;
        U[idx] = 0.50;
        V[idx] = 0.25;
      }
    }
  }
}

/**
 * Advance Gray-Scott PDE by one explicit 9-point isotropic stencil time step (dt = 1.0).
 */
export function stepReactionDiffusion(state, F = 0.0545, k = 0.0620, dt = 1.0) {
  const { N, U, V, nextU, nextV } = state;
  for (let y = 0; y < N; y++) {
    const ym = ((y - 1 + N) % N) * N;
    const y0 = y * N;
    const yp = ((y + 1) % N) * N;
    for (let x = 0; x < N; x++) {
      const xm = (x - 1 + N) % N;
      const xp = (x + 1) % N;
      const idx = y0 + x;
      const u = U[idx];
      const v = V[idx];

      // 9-point isotropic Laplacian
      const lapU =
        0.20 * (U[y0 + xm] + U[y0 + xp] + U[ym + x] + U[yp + x]) +
        0.05 * (U[ym + xm] + U[ym + xp] + U[yp + xm] + U[yp + xp]) - u;
      const lapV =
        0.20 * (V[y0 + xm] + V[y0 + xp] + V[ym + x] + V[yp + x]) +
        0.05 * (V[ym + xm] + V[ym + xp] + V[yp + xm] + V[yp + xp]) - v;

      const uvv = u * v * v;
      let nu = u + (DU * lapU - uvv + F * (1.0 - u)) * dt;
      let nv = v + (DV * lapV + uvv - (F + k) * v) * dt;
      if (nu < 0) nu = 0; else if (nu > 1) nu = 1;
      if (nv < 0) nv = 0; else if (nv > 1) nv = 1;
      nextU[idx] = nu;
      nextV[idx] = nv;
    }
  }
  U.set(nextU);
  V.set(nextV);
}

/**
 * Compute mean concentrations and spatial contrast (std dev of V) to verify Turing pattern emergence.
 */
export function measureFields(state) {
  const { U, V } = state;
  let sumU = 0, sumV = 0, maxV = 0;
  for (let i = 0; i < U.length; i++) {
    sumU += U[i];
    sumV += V[i];
    if (V[i] > maxV) maxV = V[i];
  }
  const n = U.length;
  const meanU = sumU / n;
  const meanV = sumV / n;
  let varV = 0;
  for (let i = 0; i < n; i++) {
    const dv = V[i] - meanV;
    varV += dv * dv;
  }
  return { meanU, meanV, maxV, contrastV: Math.sqrt(varV / n) };
}
