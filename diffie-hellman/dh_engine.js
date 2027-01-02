/**
 * Diffie-Hellman Modular Clock & Public-Key Prime Exchange Engine
 * Exact BigInt modular exponentiation, primitive root & multiplicative order analysis,
 * modular power-orbit geometry, and Baby-Step Giant-Step discrete log solver.
 */

export const PRESETS = {
  classic23: {
    name: 'Classic p=23',
    subtitle: 'Textbook 1976 prime p = 23, primitive root g = 5 (full 22-residue orbit)',
    p: 23, g: 5, a: 6, b: 15
  },
  safe47: {
    name: 'Safe Prime p=47',
    subtitle: 'Safe prime 47 = 2·23 + 1 with primitive root g = 5 (46-chord star)',
    p: 47, g: 5, a: 11, b: 29
  },
  star97: {
    name: 'Constellation p=97',
    subtitle: 'Dense 96-residue modular clock with primitive root g = 5',
    p: 97, g: 5, a: 19, b: 53
  },
  subgroup: {
    name: 'Subgroup Trap',
    subtitle: 'Non-primitive g = 4 (mod 23): order drops to 11, halving the keyspace!',
    p: 23, g: 4, a: 6, b: 15
  }
};

export function modPow(base, exp, mod) {
  let b = BigInt(base) % BigInt(mod);
  if (b < 0n) b += BigInt(mod);
  let e = BigInt(exp);
  const m = BigInt(mod);
  let res = 1n;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return Number(res);
}

export function modPowBig(base, exp, mod) {
  let b = BigInt(base) % BigInt(mod);
  if (b < 0n) b += BigInt(mod);
  let e = BigInt(exp);
  const m = BigInt(mod);
  let res = 1n;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return res;
}

export function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export function computePowerOrbit(g, p) {
  const orbit = [1];
  const seen = new Set([1]);
  let cur = g % p;
  while (!seen.has(cur) && orbit.length <= p) {
    orbit.push(cur);
    seen.add(cur);
    cur = (cur * g) % p;
  }
  return orbit;
}

export function multiplicativeOrder(g, p) {
  if (g % p === 0) return 0;
  return computePowerOrbit(g, p).length;
}

export function isPrimitiveRoot(g, p) {
  return isPrime(p) && multiplicativeOrder(g, p) === p - 1;
}

/**
 * Baby-Step Giant-Step discrete logarithm: find x in [0, p-1] with g^x === target (mod p).
 * Returns { x, steps } or { x: null, steps }.
 */
export function discreteLogBSGS(g, target, p) {
  const m = Math.ceil(Math.sqrt(p));
  const table = new Map();
  let cur = 1;
  let steps = 0;
  for (let j = 0; j < m; j++) {
    if (!table.has(cur)) table.set(cur, j);
    cur = (cur * g) % p;
    steps++;
  }
  // Factor = g^(-m) mod p = g^(p - 1 - m) mod p via Fermat's Little Theorem
  const expInv = ((p - 1) - (m % (p - 1))) % (p - 1);
  const factor = modPow(g, expInv, p);
  let gamma = target % p;
  for (let i = 0; i < m; i++) {
    steps++;
    if (table.has(gamma)) {
      const x = i * m + table.get(gamma);
      if (modPow(g, x, p) === target % p) {
        return { x, steps };
      }
    }
    gamma = (gamma * factor) % p;
  }
  return { x: null, steps };
}

export function runExchange(p, g, a, b) {
  const A = modPow(g, a, p);
  const B = modPow(g, b, p);
  const sharedAlice = modPow(B, a, p);
  const sharedBob = modPow(A, b, p);
  const order = multiplicativeOrder(g, p);
  const primitive = isPrimitiveRoot(g, p);
  const eveA = discreteLogBSGS(g, A, p);
  return {
    p, g, a, b,
    A, B,
    sharedAlice,
    sharedBob,
    match: sharedAlice === sharedBob,
    order,
    primitive,
    eveRecoveredA: eveA.x,
    eveSteps: eveA.steps
  };
}
