/**
 * Shannon Entropy & Huffman Prefix-Code Telegraph Bench (Bell Labs, 1948)
 * Pure information-theory module — exact Shannon entropy H(X) = -sum p_i log2 p_i,
 * optimal Huffman binary prefix tree, Kraft sum, and Binary Symmetric Channel capacity.
 */

export const SYMBOLS = ['E', 'T', 'A', 'O', 'N', 'Z'];

export const TRIALS = [
  {
    id: 'english',
    name: 'English Telegraph',
    weights: [36, 24, 16, 12, 8, 4],
    pe: 0.05,
    note: 'Bell Labs 1948: skewed English letter frequencies compress from 3.00 fixed bits down to 2.32 bits/symbol via Huffman coding!'
  },
  {
    id: 'dyadic',
    name: 'Dyadic Exact (100%)',
    weights: [16, 8, 4, 2, 1, 1],
    pe: 0.02,
    note: 'When probabilities are exact powers of 1/2, Huffman coding achieves Shannon’s theoretical limit L = H(X) = 1.9375 bits (100% efficiency)!'
  },
  {
    id: 'uniform',
    name: 'Max Entropy (Uniform)',
    weights: [10, 10, 10, 10, 10, 10],
    pe: 0.11,
    note: 'Equal probabilities maximize uncertainty at H = log₂(6) = 2.585 bits/symbol — no lossless code can compress below this floor.'
  },
  {
    id: 'beacon',
    name: 'Skewed Beacon',
    weights: [82, 6, 4, 3, 3, 2],
    pe: 0.20,
    note: 'When one symbol dominates (82%), entropy drops to 1.04 bits and Huffman assigns a single 1-bit codeword ("0") to E.'
  }
];

/**
 * Normalize positive weights into probabilities summing to 1.
 */
export function normalizeProbs(weights) {
  const clean = weights.map((w) => Math.max(0, Number(w)));
  const sum = clean.reduce((a, b) => a + b, 0);
  if (sum <= 0) return clean.map(() => 1.0 / clean.length);
  return clean.map((w) => w / sum);
}

/**
 * Exact Shannon entropy H(X) = -sum p_i log2(p_i) in bits.
 */
export function shannonEntropy(probs) {
  let H = 0;
  for (const p of probs) {
    if (p > 1e-15) H -= p * Math.log2(p);
  }
  return H;
}

/**
 * Build optimal binary Huffman prefix tree and return tree root, code map, avg length L, and Kraft sum.
 */
export function buildHuffmanTree(probs, labels = SYMBOLS) {
  const nodes = probs.map((p, i) => ({
    id: `leaf-${i}`,
    symbol: labels[i],
    prob: p,
    left: null,
    right: null
  }));

  const pool = [...nodes];
  let uid = 0;
  while (pool.length > 1) {
    pool.sort((a, b) => a.prob - b.prob || (a.symbol || '').localeCompare(b.symbol || ''));
    const left = pool.shift();
    const right = pool.shift();
    pool.push({
      id: `int-${uid++}`,
      symbol: null,
      prob: left.prob + right.prob,
      left,
      right
    });
  }

  const root = pool[0];
  const codes = {};
  const walk = (node, prefix) => {
    if (!node) return;
    if (node.symbol !== null) {
      codes[node.symbol] = prefix.length > 0 ? prefix : '0';
      return;
    }
    walk(node.left, prefix + '0');
    walk(node.right, prefix + '1');
  };
  walk(root, '');

  let avgLength = 0;
  let kraftSum = 0;
  for (let i = 0; i < labels.length; i++) {
    const len = codes[labels[i]].length;
    avgLength += probs[i] * len;
    kraftSum += Math.pow(2, -len);
  }
  const H = shannonEntropy(probs);
  const efficiency = avgLength > 0 ? Math.min(1.0, H / avgLength) : 1.0;

  return { root, codes, H, avgLength, kraftSum, efficiency };
}

/**
 * Binary Symmetric Channel capacity C_BSC(p_e) = 1 - H_2(p_e) in bits per channel use.
 */
export function bscCapacity(pe) {
  const p = Math.max(0, Math.min(1, Number(pe)));
  if (p <= 1e-12 || p >= 1 - 1e-12) return 1.0;
  const h2 = -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
  return Math.max(0, 1.0 - h2);
}
