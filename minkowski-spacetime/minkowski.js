/**
 * Minkowski Spacetime Light-Cone & Twin-Paradox Observatory (Gottingen, 1908)
 * Pure Special Relativity module — exact Lorentz boosts (x', ct'), Lorentz factor gamma,
 * invariant spacetime interval s^2 = (ct)^2 - x^2, velocity addition, and Twin Paradox proper time.
 */

export const TRIALS = [
  {
    id: 'twin-08c',
    name: 'Twin Paradox (0.80 c)',
    beta: 0.80,
    earthYears: 10.0,
    note: 'At v = 0.80 c (γ = 5/3), the traveling twin ages only 6.0 years during a 10.0-year Earth round trip — exact geometric proper time!'
  },
  {
    id: 'ultra-095c',
    name: 'Ultra-Relativistic (0.95 c)',
    beta: 0.95,
    earthYears: 10.0,
    note: 'At v = 0.95 c (γ = 3.20), the primed (x′, ct′) axes scissor tightly toward the 45° light cone; traveler ages just 3.12 years!'
  },
  {
    id: 'moderate-05c',
    name: 'Moderate Boost (0.50 c)',
    beta: 0.50,
    earthYears: 10.0,
    note: 'At v = 0.50 c (γ = 1.155), lines of simultaneity tilt by arctan(0.5) = 26.6° and traveler ages 8.66 years.'
  },
  {
    id: 'rest-0c',
    name: 'Rest Frame (0.00 c)',
    beta: 0.00,
    earthYears: 10.0,
    note: 'At v = 0, both twins remain on the vertical ct-axis: orthogonal grids coincide and τ = T = 10.0 years.'
  }
];

/**
 * Lorentz factor gamma = 1 / sqrt(1 - beta^2).
 */
export function lorentzGamma(beta) {
  const b = Math.max(-0.999, Math.min(0.999, Number(beta)));
  return 1.0 / Math.sqrt(1.0 - b * b);
}

/**
 * Exact Lorentz boost from rest frame (x, ct) to frame moving at velocity beta = v/c.
 */
export function lorentzBoost(x, ct, beta) {
  const g = lorentzGamma(beta);
  return {
    xPrime: g * (x - beta * ct),
    ctPrime: g * (ct - beta * x)
  };
}

/**
 * Invariant spacetime interval s^2 = (ct)^2 - x^2 (positive = timelike, 0 = lightlike, negative = spacelike).
 */
export function spacetimeIntervalSq(x, ct) {
  return ct * ct - x * x;
}

/**
 * Relativistic velocity addition u_total = (u + v) / (1 + u*v) in units of c.
 */
export function relativisticAdd(u, v) {
  return (u + v) / (1.0 + u * v);
}

/**
 * Twin Paradox round-trip: Earth twin waits T years; traveling twin flies out at +beta
 * to x_turn = beta * T/2 and returns at -beta. Returns exact proper time tau = T / gamma
 * and simultaneity jump Delta_t_Earth = beta^2 * T at turnaround!
 */
export function twinParadox(beta, earthYears = 10.0) {
  const b = Math.abs(Math.min(0.995, Number(beta)));
  const g = lorentzGamma(b);
  const T = Math.max(1.0, Number(earthYears));
  const tau = T / g;
  const distLightYears = b * (T * 0.5);
  const simultaneityJump = b * b * T; // Earth clock jump across turnaround hyperplane
  return {
    beta: b,
    gamma: g,
    earthYears: T,
    travelerYears: tau,
    ageDiffYears: T - tau,
    distLightYears,
    simultaneityJump
  };
}
