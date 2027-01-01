// Aqueduc — Limestone Aqueduct & Garden Fountain Routing Engine (Pure ES Module)
// Bitmask ports: N=1, E=2, S=4, W=8

export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;

export const DIRS = [
  { bit: N, opp: S, dx: 0, dy: -1 },
  { bit: E, opp: W, dx: 1, dy: 0 },
  { bit: S, opp: N, dx: 0, dy: 1 },
  { bit: W, opp: E, dx: -1, dy: 0 }
];

// Base port masks at rotation = 0 (rotates 90 deg CW per step)
export const BASE_PORTS = {
  empty: 0,
  tree: 0,
  source: E,          // Springhead pouring out one side (rotated to face channel)
  fountain: W,        // Garden basin receiving water from one side
  straight: N | S,    // Vertical trough
  elbow: N | E,       // 90-degree curved bend
  tee: N | E | W,     // 3-way splitter basin
  cross: N | E | S | W // 4-way central junction
};

export function rotateMask(mask, steps) {
  const s = ((steps % 4) + 4) % 4;
  let m = mask;
  for (let i = 0; i < s; i++) {
    let next = 0;
    if (m & N) next |= E;
    if (m & E) next |= S;
    if (m & S) next |= W;
    if (m & W) next |= N;
    m = next;
  }
  return m;
}

export function tilePorts(tile) {
  if (!tile || tile.type === 'empty' || tile.type === 'tree') return 0;
  return rotateMask(BASE_PORTS[tile.type] || 0, tile.rot || 0);
}

// Compute connected water flow via BFS from all source tiles.
// Returns { wet: Map<"x,y", dist>, filledFountains, totalFountains, leaks, isSolved, isPerfect }
export function simulateFlow(width, height, tiles) {
  const grid = (x, y) => (x >= 0 && x < width && y >= 0 && y < height) ? tiles[y * width + x] : null;
  const wet = new Map();
  const queue = [];

  let totalFountains = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = grid(x, y);
      if (t.type === 'fountain') totalFountains++;
      if (t.type === 'source') {
        const key = `${x},${y}`;
        wet.set(key, 0);
        queue.push({ x, y, dist: 0 });
      }
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift();
    const curTile = grid(cur.x, cur.y);
    const ports = tilePorts(curTile);
    for (const d of DIRS) {
      if (!(ports & d.bit)) continue;
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      const nTile = grid(nx, ny);
      if (!nTile) continue;
      const nPorts = tilePorts(nTile);
      if (!(nPorts & d.opp)) continue;
      const nKey = `${nx},${ny}`;
      if (!wet.has(nKey)) {
        wet.set(nKey, cur.dist + 1);
        queue.push({ x: nx, y: ny, dist: cur.dist + 1 });
      }
    }
  }

  let filledFountains = 0;
  let leaks = 0;
  let maxDist = 0;

  for (const [key, dist] of wet.entries()) {
    if (dist > maxDist) maxDist = dist;
    const [xs, ys] = key.split(',').map(Number);
    const t = grid(xs, ys);
    if (t.type === 'fountain') filledFountains++;
    const ports = tilePorts(t);
    for (const d of DIRS) {
      if (!(ports & d.bit)) continue;
      const nTile = grid(xs + d.dx, ys + d.dy);
      if (!nTile || !(tilePorts(nTile) & d.opp)) {
        leaks++;
      }
    }
  }

  const isSolved = totalFountains > 0 && filledFountains === totalFountains && leaks === 0;
  return { wet, filledFountains, totalFountains, leaks, maxDist, isSolved };
}

// Helper to build a solved grid from an ASCII/token blueprint, then deterministically scramble rotatable tiles.
// Token format:
//   '.' = empty limestone paver
//   'T' = cypress/olive tree
//   'S0'..'S3' = source (rot 0=E, 1=S, 2=W, 3=N)
//   'F0'..'F3' = fountain (rot 0=W, 1=N, 2=E, 3=S)
//   'I0'..'I1' = straight (0=N|S, 1=E|W)
//   'L0'..'L3' = elbow (0=N|E, 1=E|S, 2=S|W, 3=W|N)
//   'Y0'..'Y3' = tee (0=N|E|W, 1=N|E|S, 2=E|S|W, 3=N|S|W)
//   'X0'       = cross (all 4)
function parseBlueprint(rows) {
  const height = rows.length;
  const width = rows[0].trim().split(/\s+/).length;
  const solvedTiles = [];

  for (let y = 0; y < height; y++) {
    const tokens = rows[y].trim().split(/\s+/);
    for (let x = 0; x < width; x++) {
      const tok = tokens[x];
      if (tok === '.') {
        solvedTiles.push({ x, y, type: 'empty', rot: 0, fixed: true });
      } else if (tok === 'T') {
        solvedTiles.push({ x, y, type: 'tree', rot: 0, fixed: true });
      } else {
        const ch = tok[0];
        const rot = Number(tok[1] || 0);
        const typeMap = { S: 'source', F: 'fountain', I: 'straight', L: 'elbow', Y: 'tee', X: 'cross' };
        const type = typeMap[ch];
        if (!type) throw new Error(`Invalid blueprint token: ${tok}`);
        const fixed = (type === 'source' || type === 'fountain' || type === 'cross');
        solvedTiles.push({ x, y, type, rot, fixed });
      }
    }
  }
  return { width, height, solvedTiles };
}

export const LEVELS = [
  {
    id: 1,
    name: 'I. Olive Courtyard',
    subtitle: 'Guide the springhead around the ancient olive tree',
    seed: 101,
    blueprint: [
      '.  .  .  .  .  .  .',
      '.  S0 I1 L2 .  .  .',
      '.  .  T  I0 .  .  .',
      '.  .  .  L0 I1 F0 .',
      '.  .  .  .  .  .  .'
    ]
  },
  {
    id: 2,
    name: 'II. Twin Cisterns',
    subtitle: 'Split the limestone trough to feed two basins',
    seed: 202,
    blueprint: [
      '.  .  .  .  .  .  .',
      '.  .  .  L1 I1 F0 .',
      '.  S0 I1 Y3 T  .  .',
      '.  .  .  L0 I1 F0 .',
      '.  .  .  .  .  .  .'
    ]
  },
  {
    id: 3,
    name: 'III. Cypress Walk',
    subtitle: 'Thread the mountain channel past three cypresses',
    seed: 303,
    blueprint: [
      '.  L1 I1 I1 L2 .  .',
      '.  I0 T  T  I0 .  .',
      'S0 L3 .  .  L0 I1 F0',
      '.  .  .  T  .  .  .',
      '.  .  .  .  .  .  .'
    ]
  },
  {
    id: 4,
    name: 'IV. Roman Sluice',
    subtitle: 'Feed both the upper pergola and lower basin cleanly',
    seed: 404,
    blueprint: [
      '.  .  L1 I1 I1 F0 .',
      '.  S0 Y3 T  .  .  .',
      '.  .  I0 .  .  .  .',
      '.  .  L0 I1 L2 .  .',
      '.  .  .  T  L0 F0 .'
    ]
  },
  {
    id: 5,
    name: 'V. Cloister Well',
    subtitle: 'A symmetrical cloister channel around the central tree',
    seed: 505,
    blueprint: [
      '.  .  L1 I1 L2 .  .',
      '.  .  I0 T  I0 .  .',
      'S0 I1 Y3 .  Y1 I1 F0',
      '.  .  L0 I1 L3 .  .',
      '.  .  .  .  .  .  .'
    ]
  },
  {
    id: 6,
    name: 'VI. Terrace Split',
    subtitle: 'Three garden fountains watered from one high spring',
    seed: 606,
    blueprint: [
      '.  .  .  S1 .  .  .',
      '.  L1 I1 X0 I1 L2 .',
      '.  I0 T  I0 T  I0 .',
      '.  F1 .  F1 .  F1 .',
      '.  .  .  .  .  .  .'
    ]
  },
  {
    id: 7,
    name: 'VII. Sunken Garden',
    subtitle: 'Wind through the lower terrace and double back',
    seed: 707,
    blueprint: [
      '.  S0 I1 I1 L2 .  .',
      '.  T  .  T  I0 .  .',
      '.  L1 I1 I1 L3 .  .',
      '.  I0 T  .  .  .  .',
      '.  L0 I1 I1 I1 F0 .'
    ]
  },
  {
    id: 8,
    name: 'VIII. Three Fountains',
    subtitle: 'Balance the central cross-basin across three wings',
    seed: 808,
    blueprint: [
      '.  .  .  F3 .  .  .',
      '.  T  .  I0 .  T  .',
      'S0 I1 I1 X0 I1 I1 F0',
      '.  T  .  I0 .  T  .',
      '.  .  .  F1 .  .  .'
    ]
  },
  {
    id: 9,
    name: 'IX. The Grand Basin',
    subtitle: 'Two parallel aqueducts converging before the cistern',
    seed: 909,
    blueprint: [
      '.  L1 I1 I1 L2 .  .',
      'S0 Y3 T  .  Y1 I1 F0',
      '.  I0 .  T  I0 .  .',
      '.  L0 I1 Y2 L3 .  .',
      '.  .  .  F1 .  .  .'
    ]
  },
  {
    id: 10,
    name: 'X. Imperial Aqueduct',
    subtitle: 'Four-wing stone waterworks feeding three royal fountains',
    seed: 1010,
    blueprint: [
      '.  L1 I1 Y2 I1 F0 .',
      '.  I0 T  I0 T  .  .',
      'S0 Y3 .  Y1 I1 L2 .',
      '.  I0 T  I0 .  I0 .',
      '.  L0 I1 L3 .  F1 .'
    ]
  }
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildLevel(levelIndex, scrambled = true) {
  const def = LEVELS[levelIndex] || LEVELS[0];
  const { width, height, solvedTiles } = parseBlueprint(def.blueprint);
  const tiles = solvedTiles.map(t => ({ ...t }));

  if (scrambled) {
    const rand = mulberry32(def.seed);
    for (const t of tiles) {
      if (t.fixed) continue;
      if (t.type === 'straight') {
        // Flip 90 deg with 65% probability
        if (rand() < 0.65) t.rot = (t.rot + 1) % 4;
      } else {
        // Rotate by 1, 2, or 3 quarter-turns
        const delta = 1 + Math.floor(rand() * 3);
        t.rot = (t.rot + delta) % 4;
      }
    }
    // Guarantee scrambled state is not accidentally solved
    if (simulateFlow(width, height, tiles).isSolved) {
      const first = tiles.find(t => !t.fixed);
      if (first) first.rot = (first.rot + 1) % 4;
    }
  }

  return {
    def,
    width,
    height,
    tiles,
    solvedTiles
  };
}

// Find one rotatable tile whose current rotation differs from the solved blueprint
export function findHintTile(tiles, solvedTiles) {
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    const s = solvedTiles[i];
    if (t.fixed) continue;
    if (tilePorts(t) !== tilePorts(s)) {
      return { x: t.x, y: t.y, targetRot: s.rot };
    }
  }
  return null;
}
