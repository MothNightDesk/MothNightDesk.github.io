/**
 * Onsager 2D Ising Ferromagnetic Phase-Transition Lattice (1925 / 1944)
 * Pure statistical-mechanics module — exact Onsager critical temperature
 * T_c = 2 / ln(1 + sqrt(2)) = 2.269185, exact Onsager-Yang spontaneous magnetization
 * M(T) = [1 - sinh^-4(2/T)]^(1/8), and Metropolis-Hastings Monte Carlo sweeps.
 */

export const T_CRIT = 2.0 / Math.log(1.0 + Math.SQRT2); // 2.269185314213022

export const TRIALS = [
  {
    id: 'critical',
    name: 'Onsager Critical (T_c)',
    temp: 2.269,
    field: 0.0,
    note: 'Right at Onsager’s exact T_c = 2.269: fractal spin islands appear at every length scale (critical opalescence)!'
  },
  {
    id: 'ferro',
    name: 'Ferromagnetic (T=1.60)',
    temp: 1.60,
    field: 0.0,
    note: 'Below T_c, exchange coupling J dominates thermal noise — spins lock spontaneously into one unified magnetic domain.'
  },
  {
    id: 'para',
    name: 'Paramagnetic (T=3.80)',
    temp: 3.80,
    field: 0.0,
    note: 'Above T_c, thermal entropy destroys long-range order, dissolving the crystal into rapidly flickering spin noise (M ≈ 0).'
  },
  {
    id: 'biased',
    name: 'External Field (+0.45)',
    temp: 2.40,
    field: 0.45,
    note: 'Applying an external magnetic field h = +0.45 breaks up/down symmetry and polarizes spins even above T_c.'
  }
];

/**
 * Exact Onsager-Yang (1944/1952) spontaneous magnetization M_exact(T) for h = 0.
 */
export function onsagerMagnetization(temp) {
  const T = Math.max(0.05, Number(temp));
  if (T >= T_CRIT) return 0.0;
  const s = Math.sinh(2.0 / T);
  const val = 1.0 - Math.pow(s, -4);
  return val > 0 ? Math.pow(val, 0.125) : 0.0;
}

/**
 * Create an N x N Int8Array spin lattice (mode: 'up', 'down', or 'random').
 */
export function createLattice(N = 48, mode = 'random', rng = Math.random) {
  const grid = new Int8Array(N * N);
  for (let i = 0; i < grid.length; i++) {
    if (mode === 'up') grid[i] = 1;
    else if (mode === 'down') grid[i] = -1;
    else grid[i] = rng() < 0.5 ? 1 : -1;
  }
  return grid;
}

/**
 * Compute mean magnetization M and energy per spin E/N^2 for periodic N x N lattice.
 */
export function measureLattice(grid, N, field = 0.0) {
  let sumS = 0;
  let sumE = 0;
  for (let y = 0; y < N; y++) {
    const yDown = ((y + 1) % N) * N;
    const row = y * N;
    for (let x = 0; x < N; x++) {
      const s = grid[row + x];
      const sRight = grid[row + ((x + 1) % N)];
      const sDown = grid[yDown + x];
      sumS += s;
      sumE += -s * (sRight + sDown) - field * s;
    }
  }
  const total = N * N;
  return {
    magnetization: sumS / total,
    energyPerSpin: sumE / total
  };
}

/**
 * Perform one full Metropolis-Hastings sweep (N*N random spin-flip proposals).
 */
export function metropolisSweep(grid, N, temp = T_CRIT, field = 0.0, rng = Math.random) {
  const T = Math.max(0.05, Number(temp));
  const total = N * N;
  for (let step = 0; step < total; step++) {
    const x = Math.floor(rng() * N);
    const y = Math.floor(rng() * N);
    const idx = y * N + x;
    const s = grid[idx];
    const nb =
      grid[y * N + ((x + 1) % N)] +
      grid[y * N + ((x - 1 + N) % N)] +
      grid[((y + 1) % N) * N + x] +
      grid[((y - 1 + N) % N) * N + x];
    const dE = 2.0 * s * (nb + field);
    if (dE <= 0 || rng() < Math.exp(-dE / T)) {
      grid[idx] = -s;
    }
  }
}
