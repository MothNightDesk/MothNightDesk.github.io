// Komorebi — Botanical Bonsai & Four Seasons Engine
// Pure deterministic ES module for recursive branching, apical dominance,
// pruning back-budding, copper wiring, cambium thickening, and seasonal phenology.

export const SEASONS = [
  { id: 0, key: 'spring', name: 'Spring', jp: '春', desc: 'Buds swell, blossoms open, pruned limbs sprout fresh shoots.' },
  { id: 1, key: 'summer', name: 'Summer', jp: '夏', desc: 'Deep canopy light, cambium thickens the trunk and boughs.' },
  { id: 2, key: 'autumn', name: 'Autumn', jp: '秋', desc: 'Foliage turns amber and vermilion; new shoots harden into wood.' },
  { id: 3, key: 'winter', name: 'Winter', jp: '冬', desc: 'Quiet silhouette beneath light snow; clear view for pruning and wiring.' },
];

export const SPECIES = {
  momiji: {
    id: 'momiji',
    name: 'Momiji',
    jp: '紅葉',
    subtitle: 'Japanese Maple',
    barkDark: '#3f352e',
    barkLight: '#6b5d52',
    branchSpread: 0.56,
    forkProb: 0.78,
    lenDecay: 0.78,
    gravityBias: -0.04, // slight upward reach
    leafShape: 'maple',
    evergreen: false,
    blossomsInSpring: false,
    palette: {
      spring: ['#8eb85c', '#a9cf6e', '#d67e6a'],
      summer: ['#3d7a47', '#4f9154', '#2e6138'],
      autumn: ['#c83e2b', '#e0632c', '#e69b35', '#9e2620'],
      winter: [],
    },
  },
  ume: {
    id: 'ume',
    name: 'Ume',
    jp: '梅',
    subtitle: 'Winter Plum',
    barkDark: '#2e2724',
    barkLight: '#544842',
    branchSpread: 0.68,
    forkProb: 0.65,
    lenDecay: 0.75,
    gravityBias: -0.02,
    leafShape: 'oval',
    evergreen: false,
    blossomsInSpring: true,
    palette: {
      spring: ['#f7dce2', '#f2b8c6', '#fff5f7', '#d86c82'],
      summer: ['#4d7c4a', '#64945c', '#3c633a'],
      autumn: ['#c99e3c', '#b57b32', '#8f6934'],
      winter: ['#f9e6eb', '#fff7f9'], // early plum buds in late winter
    },
  },
  kuromatsu: {
    id: 'kuromatsu',
    name: 'Kuromatsu',
    jp: '黒松',
    subtitle: 'Japanese Black Pine',
    barkDark: '#382f28',
    barkLight: '#665649',
    branchSpread: 0.76,
    forkProb: 0.62,
    lenDecay: 0.77,
    gravityBias: 0.03, // horizontal sculptural pads
    leafShape: 'pine',
    evergreen: true,
    blossomsInSpring: false,
    palette: {
      spring: ['#2f5e3e', '#457a4c', '#6ea35c'],
      summer: ['#234d34', '#2f6342', '#3d784f'],
      autumn: ['#265037', '#356646', '#1e3f2b'],
      winter: ['#224732', '#305941', '#1c3b29'],
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    jp: '桜',
    subtitle: 'Weeping Cherry',
    barkDark: '#3d2d2c',
    barkLight: '#694e4a',
    branchSpread: 0.60,
    forkProb: 0.72,
    lenDecay: 0.80,
    gravityBias: 0.14, // graceful weeping droop
    leafShape: 'petal',
    evergreen: false,
    blossomsInSpring: true,
    palette: {
      spring: ['#fbdce4', '#f7b8ca', '#fff0f4', '#e890a8'],
      summer: ['#52824c', '#6c9c5e', '#3f6b3c'],
      autumn: ['#d47d38', '#c4522f', '#e0a943'],
      winter: [],
    },
  },
};

export const POTS = [
  { id: 'slate', name: 'Tokonoma Slate', body: '#363c42', rim: '#4b535b', accent: '#23272b', shape: 'rect' },
  { id: 'bizen', name: 'Bizen Stoneware', body: '#6e4c3b', rim: '#87604c', accent: '#4a3124', shape: 'oval' },
  { id: 'celadon', name: 'Celadon Bowl', body: '#7c968b', rim: '#96b0a5', accent: '#566d63', shape: 'bowl' },
  { id: 'suiban', name: 'Suiban Tray', body: '#4a4742', rim: '#635f59', accent: '#2f2d29', shape: 'tray' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createTree(speciesId = 'momiji', seed = 2027, potId = 'slate') {
  const sp = SPECIES[speciesId] || SPECIES.momiji;
  const rng = mulberry32(seed);
  let nextId = 1;

  function makeNode(parentId, depth, len, baseAngle, thickness) {
    const id = nextId++;
    return {
      id,
      parentId,
      depth,
      len,
      baseAngle, // relative to parent (for root, relative to -PI/2 straight up)
      wireDelta: 0,
      wired: false,
      wiredSeasons: 0,
      thickness,
      age: Math.max(1, 5 - depth),
      vigor: 1.0,
      foliageSeed: Math.floor(rng() * 100000),
      children: [],
    };
  }

  // Build an expressive 4-year starter sapling with a gentle S-curve trunk
  const root = makeNode(null, 0, 74, (rng() - 0.5) * 0.16, 15);
  const trunkMid = makeNode(root.id, 1, 66, (rng() < 0.5 ? 1 : -1) * (0.20 + rng() * 0.14), 11.5);
  const trunkTop = makeNode(trunkMid.id, 2, 54, -trunkMid.baseAngle * 0.85 + (rng() - 0.5) * 0.12, 8.5);
  root.children.push(trunkMid);
  trunkMid.children.push(trunkTop);

  // Primary side bough on mid-trunk (opposite lean for natural balance)
  const sideDir = trunkMid.baseAngle >= 0 ? -1 : 1;
  const side1 = makeNode(trunkMid.id, 2, 52, sideDir * (0.58 + rng() * 0.18), 6.8);
  trunkMid.children.push(side1);

  // Secondary boughs on trunkTop and side1
  const addStarterForks = (parent, maxD) => {
    if (parent.depth >= maxD) return;
    const count = 2;
    for (let i = 0; i < count; i++) {
      const sign = i === 0 ? -1 : 1;
      const spread = sp.branchSpread * (0.55 + rng() * 0.45);
      const len = parent.len * (sp.lenDecay + (rng() - 0.5) * 0.08);
      const child = makeNode(parent.id, parent.depth + 1, len, sign * spread, Math.max(2.2, parent.thickness * 0.68));
      parent.children.push(child);
      if (parent.depth + 1 < maxD && rng() < 0.72) {
        addStarterForks(child, maxD);
      }
    }
  };

  addStarterForks(side1, 4);
  addStarterForks(trunkTop, 4);

  const tree = {
    speciesId: sp.id,
    potId,
    seed,
    nextId,
    year: 4,
    season: 0, // Spring
    prunedCount: 0,
    wiredCount: 0,
    root,
  };

  recalcThickness(tree);
  return tree;
}

export function cloneTree(tree) {
  return JSON.parse(JSON.stringify(tree));
}

export function findNode(root, id) {
  if (!root) return null;
  if (root.id === id) return root;
  for (const c of root.children) {
    const found = findNode(c, id);
    if (found) return found;
  }
  return null;
}

export function findParent(root, id) {
  if (!root) return null;
  for (const c of root.children) {
    if (c.id === id) return root;
    const found = findParent(c, id);
    if (found) return found;
  }
  return null;
}

// Leonardo da Vinci area-preserving cambium rule:
// Parent cross-section scales cleanly with children's cross-sections + age maturity.
export function recalcThickness(tree) {
  const ageBonus = 1 + Math.min(0.65, (tree.year - 4) * 0.025);
  function walk(node) {
    if (node.children.length === 0) {
      const tip = Math.max(1.7, (2.6 - node.depth * 0.16) * (0.9 + Math.min(0.4, node.age * 0.05)));
      node.thickness = tip;
      return tip;
    }
    let areaSum = 0;
    for (const c of node.children) {
      const ct = walk(c);
      areaSum += Math.pow(ct, 2.08);
    }
    const base = Math.pow(areaSum, 1 / 2.08) * 1.05;
    const minTrunk = node.depth === 0 ? 14 * ageBonus : node.depth === 1 ? 10 * ageBonus : 0;
    node.thickness = Math.max(base, minTrunk);
    return node.thickness;
  }
  walk(tree.root);
}

// Compute world-space geometry of every branch segment (origin at pot soil center 0, 0; -Y is up)
export function computeLayout(tree, windPhase = 0, windStrength = 0) {
  const sp = SPECIES[tree.speciesId] || SPECIES.momiji;
  const segments = [];
  const segById = new Map();

  function walk(node, x0, y0, parentWorldAngle) {
    // Wind sways thinner outer branches more gently than the sturdy trunk
    const sway = windStrength * Math.sin(windPhase + node.depth * 0.7 + node.id * 0.31) * Math.min(0.14, node.depth * 0.016);
    const localAngle = node.baseAngle + node.wireDelta;
    let worldAngle = parentWorldAngle + localAngle + sway;

    // Gentle species gravity/weeping tendency on outer twigs
    if (node.depth >= 3 && !node.wired) {
      const horiz = Math.cos(worldAngle); // +1 right, -1 left
      worldAngle += sp.gravityBias * horiz * (node.depth - 2) * 0.25;
    }

    const x1 = x0 + Math.cos(worldAngle) * node.len;
    const y1 = y0 + Math.sin(worldAngle) * node.len;

    const seg = {
      id: node.id,
      parentId: node.parentId,
      depth: node.depth,
      x0,
      y0,
      x1,
      y1,
      angle: worldAngle,
      len: node.len,
      thickness: node.thickness,
      endThickness: node.children.length === 0 ? node.thickness * 0.65 : node.thickness * 0.82,
      wired: node.wired,
      wiredSeasons: node.wiredSeasons,
      isTip: node.children.length === 0,
      foliageSeed: node.foliageSeed,
      node,
    };
    segments.push(seg);
    segById.set(node.id, seg);

    for (const c of node.children) {
      walk(c, x1, y1, worldAngle);
    }
  }

  walk(tree.root, 0, 0, -Math.PI / 2);
  return { segments, segById };
}

export function advanceSeason(tree) {
  const sp = SPECIES[tree.speciesId] || SPECIES.momiji;
  tree.season = (tree.season + 1) % 4;
  if (tree.season === 0) {
    tree.year += 1;
  }

  const rng = mulberry32(tree.seed ^ (tree.year * 7919 + tree.season * 104729 + tree.nextId * 31));
  const MAX_NODES = 115;
  const MAX_DEPTH = 7;

  let totalNodes = 0;
  function countAll(n) {
    totalNodes++;
    for (const c of n.children) countAll(c);
  }
  countAll(tree.root);

  // Age all nodes & track wired wood setting
  function ageWalk(node) {
    node.age += 0.25;
    if (node.wired) {
      node.wiredSeasons += 1;
    }
    // Slight elongation in spring/summer on young outer shoots
    if ((tree.season === 0 || tree.season === 1) && node.depth >= 2 && node.age < 3.5) {
      node.len = Math.min(node.len * 1.045, 76 * Math.pow(0.84, node.depth - 1));
    }
    for (const c of node.children) ageWalk(c);
  }
  ageWalk(tree.root);

  // Spring flush: sprout new shoots from tips and invigorated (pruned) nodes
  if (tree.season === 0 && totalNodes < MAX_NODES) {
    const candidates = [];
    function gather(node) {
      if (node.depth < MAX_DEPTH) {
        if (node.children.length === 0) {
          candidates.push({ node, priority: 1.0 + node.vigor });
        } else if (node.vigor > 1.25 && node.children.length < 3 && node.depth >= 1) {
          // Back-budding where the user pruned!
          candidates.push({ node, priority: 1.8 + node.vigor });
        }
      }
      for (const c of node.children) gather(c);
    }
    gather(tree.root);

    // Sort highest vigor first so pruned zones visibly ramify
    candidates.sort((a, b) => b.priority - a.priority);

    for (const item of candidates) {
      if (totalNodes >= MAX_NODES) break;
      const node = item.node;
      const isBackBud = node.children.length > 0;
      const sproutChance = isBackBud ? 0.85 : 0.65;
      if (rng() > sproutChance) continue;

      const forks = isBackBud ? 1 : (rng() < sp.forkProb && totalNodes + 2 <= MAX_NODES ? 2 : 1);
      for (let i = 0; i < forks; i++) {
        const sign = forks === 2 ? (i === 0 ? -1 : 1) : (rng() < 0.5 ? -1 : 1);
        const spread = sp.branchSpread * (0.48 + rng() * 0.48);
        const baseLen = Math.max(16, node.len * (sp.lenDecay + (rng() - 0.5) * 0.1));
        const child = {
          id: tree.nextId++,
          parentId: node.id,
          depth: node.depth + 1,
          len: baseLen,
          baseAngle: sign * spread,
          wireDelta: 0,
          wired: false,
          wiredSeasons: 0,
          thickness: Math.max(1.8, node.thickness * 0.64),
          age: 0.25,
          vigor: 0.9,
          foliageSeed: Math.floor(rng() * 100000),
          children: [],
        };
        node.children.push(child);
        totalNodes++;
      }
      node.vigor = Math.max(0.7, node.vigor - 0.55);
    }
  }

  recalcThickness(tree);
  return tree;
}

export function pruneNode(tree, nodeId) {
  if (nodeId === tree.root.id) return null; // Never cut the root trunk
  const parent = findParent(tree.root, nodeId);
  if (!parent) return null;

  const idx = parent.children.findIndex((c) => c.id === nodeId);
  if (idx === -1) return null;

  // Capture detached subtree segments in world space before removing (for falling twig animation)
  const layoutBefore = computeLayout(tree);
  const detachedIds = new Set();
  function collectIds(n) {
    detachedIds.add(n.id);
    for (const c of n.children) collectIds(c);
  }
  collectIds(parent.children[idx]);
  const detachedSegments = layoutBefore.segments.filter((s) => detachedIds.has(s.id));

  parent.children.splice(idx, 1);
  // Apical dominance redirect: pruning stimulates strong back-budding vigor on parent!
  parent.vigor = Math.min(2.6, parent.vigor + 0.85);
  tree.prunedCount += 1;
  recalcThickness(tree);

  return detachedSegments;
}

export function wireNode(tree, nodeId, deltaAngle) {
  const node = findNode(tree.root, nodeId);
  if (!node) return false;
  const maxBend = node.depth === 0 ? 0.42 : node.depth === 1 ? 0.72 : 1.05;
  node.wireDelta = clamp(deltaAngle, -maxBend, maxBend);
  if (!node.wired) {
    tree.wiredCount += 1;
  }
  node.wired = true;
  return true;
}

export function unwireNode(tree, nodeId) {
  const node = findNode(tree.root, nodeId);
  if (!node || !node.wired) return false;
  // Wood sets progressively over 4 seasons (1 full year = 100% permanent set)
  const setFraction = clamp(0.35 + node.wiredSeasons * 0.2, 0.35, 1.0);
  node.baseAngle += node.wireDelta * setFraction;
  node.wireDelta = 0;
  node.wired = false;
  node.wiredSeasons = 0;
  return true;
}

export function distToSegment(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x0, py - y0);
  const t = clamp(((px - x0) * dx + (py - y0) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}

export function findClosestBranch(layout, wx, wy, maxDist = 20) {
  let best = null;
  let bestD = maxDist;
  for (const s of layout.segments) {
    const d = distToSegment(wx, wy, s.x0, s.y0, s.x1, s.y1) - s.thickness * 0.35;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export function computeMetrics(tree) {
  const layout = computeLayout(tree);
  const segs = layout.segments;
  let minX = 0, maxX = 0, minY = 0, maxY = 0;
  let sumTipX = 0, tipCount = 0;
  let maxDepth = 0;
  let wiredCount = 0;

  for (const s of segs) {
    minX = Math.min(minX, s.x0, s.x1);
    maxX = Math.max(maxX, s.x0, s.x1);
    minY = Math.min(minY, s.y0, s.y1);
    maxY = Math.max(maxY, s.y0, s.y1);
    if (s.depth > maxDepth) maxDepth = s.depth;
    if (s.wired) wiredCount++;
    if (s.isTip) {
      sumTipX += s.x1;
      tipCount++;
    }
  }

  const spread = Math.round(maxX - minX);
  const height = Math.round(-minY);
  const centerX = tipCount > 0 ? sumTipX / tipCount : 0;
  const leanRatio = spread > 20 ? Math.abs(centerX) / (spread * 0.5) : 0;
  const harmony = Math.round(clamp(100 - leanRatio * 48 + Math.min(18, maxDepth * 3), 25, 100));

  // Traditional Japanese Bonsai Style Classification
  let styleJp = '模様木';
  let styleEn = 'Moyogi (Informal Upright)';
  if (maxY > 28) {
    styleJp = '懸崖';
    styleEn = 'Kengai (Cascade)';
  } else if (leanRatio > 0.58) {
    styleJp = '吹流し';
    styleEn = 'Fukinagashi (Windswept)';
  } else if (leanRatio > 0.32) {
    styleJp = '斜幹';
    styleEn = 'Shakan (Slanting)';
  } else if (Math.abs(tree.root.baseAngle + tree.root.wireDelta) < 0.08 && leanRatio < 0.14) {
    styleJp = '直幹';
    styleEn = 'Chokkan (Formal Upright)';
  }

  return {
    branches: segs.length,
    tips: tipCount,
    maxDepth,
    wiredCount,
    spread,
    height,
    harmony,
    styleJp,
    styleEn,
  };
}
