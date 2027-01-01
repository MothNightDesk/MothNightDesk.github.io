// Marquetry — Geometric Wood-Veneer & Parquetry Engine
// Pure ES module (no DOM dependencies) for deterministic tessellation,
// symmetry mapping, hit-testing, and undo/redo state.

export const WOODS = [
  {
    id: 'maple',
    name: 'Curly Maple',
    short: 'Maple',
    origin: 'Hokkaido',
    base: [236, 214, 174],
    grain: [204, 172, 126],
    figure: 'curly',
    sheen: 0.34,
    density: 0.68,
    noteFreq: 523.25, // C5
  },
  {
    id: 'satinwood',
    name: 'Ceylon Satinwood',
    short: 'Satin',
    origin: 'Kandy',
    base: [222, 178, 98],
    grain: [182, 134, 58],
    figure: 'ribbon',
    sheen: 0.42,
    density: 0.78,
    noteFreq: 587.33, // D5
  },
  {
    id: 'cherry',
    name: 'Warm Cherry',
    short: 'Cherry',
    origin: 'Kyoto',
    base: [182, 108, 66],
    grain: [138, 72, 38],
    figure: 'cathedral',
    sheen: 0.28,
    density: 0.62,
    noteFreq: 440.0, // A4
  },
  {
    id: 'padauk',
    name: 'African Padauk',
    short: 'Padauk',
    origin: 'Gabon',
    base: [164, 62, 42],
    grain: [112, 34, 22],
    figure: 'straight',
    sheen: 0.24,
    density: 0.74,
    noteFreq: 493.88, // B4
  },
  {
    id: 'walnut',
    name: 'Black Walnut',
    short: 'Walnut',
    origin: 'Loire',
    base: [104, 70, 48],
    grain: [68, 42, 26],
    figure: 'cathedral',
    sheen: 0.22,
    density: 0.64,
    noteFreq: 329.63, // E4
  },
  {
    id: 'bogoak',
    name: 'Smoked Bog Oak',
    short: 'Bog Oak',
    origin: 'Fens',
    base: [78, 76, 66],
    grain: [48, 46, 38],
    figure: 'straight',
    sheen: 0.18,
    density: 0.85,
    noteFreq: 293.66, // D4
  },
  {
    id: 'ebony',
    name: 'Macassar Ebony',
    short: 'Ebony',
    origin: 'Sulawesi',
    base: [42, 37, 35],
    grain: [74, 58, 48],
    figure: 'stripe',
    sheen: 0.30,
    density: 0.96,
    noteFreq: 261.63, // C4
  },
  {
    id: 'holly',
    name: 'English Holly',
    short: 'Holly',
    origin: 'Sussex',
    base: [246, 240, 224],
    grain: [228, 218, 196],
    figure: 'fine',
    sheen: 0.20,
    density: 0.72,
    noteFreq: 659.25, // E5
  },
];

export const WOOD_MAP = Object.fromEntries(WOODS.map(w => [w.id, w]));

function polyCentroid(pts) {
  let sx = 0, sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return [sx / pts.length, sy / pts.length];
}

export function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) * 0.5;
}

export function pointInPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function makeFacet(id, pts, group, ring, defaultWood, defaultGrain) {
  const [cx, cy] = polyCentroid(pts);
  return {
    id,
    pts,
    cx,
    cy,
    group,
    ring,
    defaultWood,
    defaultGrain: ((defaultGrain % 180) + 180) % 180,
  };
}

// 1. Tumbling Blocks (Isometric 3D Cubes in a hexagonal medallion)
function buildTumblingBlocks() {
  const facets = [];
  const R = 0.21; // hex radius
  const dx = Math.sqrt(3) * R;
  const dy = 1.5 * R;
  let id = 0;

  // Axial hex coordinates q, r within radius 2
  const hexRadius = 2;
  for (let q = -hexRadius; q <= hexRadius; q++) {
    for (let r = -hexRadius; r <= hexRadius; r++) {
      const s = -q - r;
      const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
      if (dist > hexRadius) continue;

      const cx = dx * (q + r / 2);
      const cy = dy * r;

      // 6 outer vertices of pointy-top hex (angles -90, -30, 30, 90, 150, 210 deg)
      const v = [];
      for (let k = 0; k < 6; k++) {
        const ang = (-90 + k * 60) * Math.PI / 180;
        v.push([cx + R * Math.cos(ang), cy + R * Math.sin(ang)]);
      }

      // 3 rhombuses per cube:
      // Top diamond: center, v[5], v[0], v[1]
      // Right-bottom diamond: center, v[1], v[2], v[3]
      // Left-bottom diamond: center, v[3], v[4], v[5]
      const topPts = [[cx, cy], v[5], v[0], v[1]];
      const rightPts = [[cx, cy], v[1], v[2], v[3]];
      const leftPts = [[cx, cy], v[3], v[4], v[5]];

      facets.push(makeFacet(id++, topPts, 'top', dist, dist === 0 ? 'holly' : 'maple', 0));
      facets.push(makeFacet(id++, rightPts, 'right', dist, dist === 0 ? 'satinwood' : 'cherry', 60));
      facets.push(makeFacet(id++, leftPts, 'left', dist, dist === 0 ? 'walnut' : 'walnut', 120));
    }
  }
  return {
    id: 'tumbling',
    name: 'Tumbling Blocks',
    subtitle: 'Isometric Cube Parquetry',
    symmetryFold: 6,
    frameShape: 'hex',
    facets,
  };
}

// 2. Hakone Yosegi-zaiku (6-fold Star & Geometric Rosette)
function buildYosegi() {
  const facets = [];
  let id = 0;
  const N = 6;
  const r0 = 0.0;
  const r1 = 0.28;
  const r2 = 0.54;
  const r3 = 0.78;
  const r4 = 0.94;

  const pt = (r, deg) => {
    const a = (deg - 90) * Math.PI / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  for (let i = 0; i < N; i++) {
    const a0 = i * 60;
    const aMid = a0 + 30;
    const a1 = a0 + 60;

    // Inner star point (split into 2 triangles for light/shadow grain contrast!)
    const pCenter = [0, 0];
    const pTip1 = pt(r2, a0);
    const pValleyL = pt(r1, a0 - 30);
    const pValleyR = pt(r1, aMid);

    facets.push(makeFacet(id++, [pCenter, pValleyL, pTip1], 'star-l', 0, 'satinwood', a0 + 15));
    facets.push(makeFacet(id++, [pCenter, pTip1, pValleyR], 'star-r', 0, 'cherry', a0 - 15));

    // Mid diamond between star points
    const pTipNext = pt(r2, a1);
    const pOuterValley = pt(r3, aMid);
    facets.push(makeFacet(id++, [pValleyR, pTip1, pOuterValley], 'kite-l', 1, 'maple', aMid + 30));
    facets.push(makeFacet(id++, [pValleyR, pOuterValley, pTipNext], 'kite-r', 1, 'holly', aMid - 30));

    // Outer crown kite at star tip
    const pCrown = pt(r4, a0);
    const pOuterValleyL = pt(r3, a0 - 30);
    facets.push(makeFacet(id++, [pTip1, pOuterValleyL, pCrown], 'crown-l', 2, 'padauk', a0 + 45));
    facets.push(makeFacet(id++, [pTip1, pCrown, pOuterValley], 'crown-r', 2, 'walnut', a0 - 45));

    // Outer border trapezoid between crowns
    const pCrownNext = pt(r4, a1);
    facets.push(makeFacet(id++, [pOuterValley, pCrown, pCrownNext], 'border', 3, 'ebony', aMid));
  }

  return {
    id: 'yosegi',
    name: 'Hakone Star',
    subtitle: 'Yosegi-zaiku 6-Fold Rosette',
    symmetryFold: 6,
    frameShape: 'circle',
    facets,
  };
}

// 3. Compass Rose (Sunburst Medallion, 8-fold split points)
function buildCompass() {
  const facets = [];
  let id = 0;
  const N = 8;
  const rInner = 0.20;
  const rMain = 0.88;
  const rSub = 0.62;
  const rRingIn = 0.66;
  const rRingOut = 0.86;

  const pt = (r, deg) => {
    const a = (deg - 90) * Math.PI / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  for (let i = 0; i < N; i++) {
    const isCardinal = i % 2 === 0;
    const a0 = i * 45;
    const aL = a0 - 22.5;
    const aR = a0 + 22.5;
    const tipR = isCardinal ? rMain : rSub;

    const pC = [0, 0];
    const pL = pt(rInner, aL);
    const pR = pt(rInner, aR);
    const pTip = pt(tipR, a0);

    facets.push(makeFacet(
      id++,
      [pC, pL, pTip],
      isCardinal ? 'cardinal-l' : 'inter-l',
      0,
      isCardinal ? 'holly' : 'maple',
      a0
    ));
    facets.push(makeFacet(
      id++,
      [pC, pTip, pR],
      isCardinal ? 'cardinal-r' : 'inter-r',
      0,
      isCardinal ? 'ebony' : 'walnut',
      a0 + 90
    ));

    // Background sector wedge between points (inner band)
    const aNext = (i + 1) * 45;
    const tipNextR = ((i + 1) % 2 === 0) ? rMain : rSub;
    const pTipNext = pt(tipNextR, aNext);
    const pMidIn = pt(rRingIn, aR);
    const pMidOut = pt(rRingOut, aR);

    facets.push(makeFacet(
      id++,
      [pR, pt(Math.min(tipR, rRingIn), a0 + 6), pMidIn, pt(Math.min(tipNextR, rRingIn), aNext - 6)],
      'field',
      1,
      'cherry',
      aR + 90
    ));

    // Outer bezel ring segments (two per 45 deg sector)
    const pOutA = pt(rRingOut, a0 + 8);
    const pInA = pt(rRingIn, a0 + 8);
    const pOutB = pt(rRingOut, aNext - 8);
    const pInB = pt(rRingIn, aNext - 8);
    facets.push(makeFacet(id++, [pInA, pOutA, pMidOut, pMidIn], 'bezel-a', 2, 'satinwood', a0 + 15));
    facets.push(makeFacet(id++, [pMidIn, pMidOut, pOutB, pInB], 'bezel-b', 2, 'bogoak', aNext - 15));
  }

  return {
    id: 'compass',
    name: 'Compass Rose',
    subtitle: 'Sunburst Marquetry Medallion',
    symmetryFold: 8,
    frameShape: 'circle',
    facets,
  };
}

// 4. Chevron Parquet (French Point de Hongrie in a square panel)
function buildChevron() {
  const facets = [];
  let id = 0;
  const cols = 6; // 6 vertical columns (3 chevron pairs)
  const rows = 8; // 8 stacked planks per column
  const xMin = -0.84, xMax = 0.84;
  const yMin = -0.84, yMax = 0.84;
  const colW = (xMax - xMin) / cols;
  const rowH = (yMax - yMin) / rows;
  const slant = rowH * 0.62;

  for (let c = 0; c < cols; c++) {
    const x0 = xMin + c * colW;
    const x1 = x0 + colW;
    const up = c % 2 === 0;
    for (let r = 0; r < rows; r++) {
      const y0 = yMin + r * rowH;
      const y1 = y0 + rowH;
      const dy0 = up ? 0 : slant;
      const dy1 = up ? slant : 0;
      const pts = [
        [x0, Math.max(yMin, y0 - dy0 * 0.5)],
        [x1, Math.max(yMin, y0 - dy1 * 0.5)],
        [x1, Math.min(yMax, y1 - dy1 * 0.5)],
        [x0, Math.min(yMax, y1 - dy0 * 0.5)],
      ];
      // Clamp cleanly so chevron peaks sit nicely inside square
      const ptsClean = [
        [x0, y0 + (up ? slant * 0.45 : -slant * 0.45)],
        [x1, y0 + (up ? -slant * 0.45 : slant * 0.45)],
        [x1, y1 + (up ? -slant * 0.45 : slant * 0.45)],
        [x0, y1 + (up ? slant * 0.45 : -slant * 0.45)],
      ];
      // Shift vertically to stay centered
      const band = (r % 2 === 0) ? (up ? 'chev-a' : 'chev-b') : (up ? 'chev-c' : 'chev-d');
      const wood = up
        ? (r % 2 === 0 ? 'maple' : 'satinwood')
        : (r % 2 === 0 ? 'cherry' : 'walnut');
      const grain = up ? 145 : 35;
      facets.push(makeFacet(id++, ptsClean, band, Math.floor(Math.abs(c - 2.5)), wood, grain));
    }
  }

  return {
    id: 'chevron',
    name: 'Point de Hongrie',
    subtitle: 'French Chevron Parquet Panel',
    symmetryFold: 2,
    frameShape: 'square',
    facets,
  };
}

export const PATTERNS = {
  tumbling: buildTumblingBlocks(),
  yosegi: buildYosegi(),
  compass: buildCompass(),
  chevron: buildChevron(),
};

export const PATTERN_LIST = Object.values(PATTERNS);

// Curated Master Panels
export const PRESETS = [
  {
    id: 'versailles-cube',
    name: 'Versailles Cube',
    patternId: 'tumbling',
    shellac: true,
    purfling: true,
    apply(pattern) {
      return pattern.facets.map(f => {
        if (f.ring === 0) {
          return {
            wood: f.group === 'top' ? 'holly' : (f.group === 'right' ? 'satinwood' : 'padauk'),
            grain: f.defaultGrain,
          };
        }
        if (f.ring === 1) {
          return {
            wood: f.group === 'top' ? 'maple' : (f.group === 'right' ? 'cherry' : 'walnut'),
            grain: f.defaultGrain,
          };
        }
        return {
          wood: f.group === 'top' ? 'satinwood' : (f.group === 'right' ? 'walnut' : 'ebony'),
          grain: f.defaultGrain,
        };
      });
    },
  },
  {
    id: 'hakone-box',
    name: 'Hakone Box Lid',
    patternId: 'yosegi',
    shellac: true,
    purfling: true,
    apply(pattern) {
      const map = {
        'star-l': 'holly',
        'star-r': 'satinwood',
        'kite-l': 'maple',
        'kite-r': 'cherry',
        'crown-l': 'padauk',
        'crown-r': 'walnut',
        'border': 'ebony',
      };
      return pattern.facets.map(f => ({
        wood: map[f.group] || f.defaultWood,
        grain: f.defaultGrain,
      }));
    },
  },
  {
    id: 'mariners-compass',
    name: "Mariner's Rose",
    patternId: 'compass',
    shellac: true,
    purfling: true,
    apply(pattern) {
      const map = {
        'cardinal-l': 'holly',
        'cardinal-r': 'ebony',
        'inter-l': 'satinwood',
        'inter-r': 'padauk',
        'field': 'walnut',
        'bezel-a': 'maple',
        'bezel-b': 'bogoak',
      };
      return pattern.facets.map(f => ({
        wood: map[f.group] || f.defaultWood,
        grain: f.defaultGrain,
      }));
    },
  },
  {
    id: 'autumn-parquet',
    name: 'Autumn Parquet',
    patternId: 'chevron',
    shellac: true,
    purfling: true,
    apply(pattern) {
      return pattern.facets.map((f, idx) => {
        const col = Math.floor(idx / 8);
        const row = idx % 8;
        const centerBand = row === 3 || row === 4;
        if (centerBand) {
          return {
            wood: col % 2 === 0 ? 'holly' : 'padauk',
            grain: f.defaultGrain,
          };
        }
        return {
          wood: col % 2 === 0
            ? (row % 2 === 0 ? 'maple' : 'satinwood')
            : (row % 2 === 0 ? 'cherry' : 'walnut'),
          grain: f.defaultGrain,
        };
      });
    },
  },
];

export class MarquetryState {
  constructor(presetId = 'versailles-cube') {
    this.patternId = 'tumbling';
    this.pattern = PATTERNS.tumbling;
    this.cells = []; // [{ wood, grain }]
    this.selectedWood = 'satinwood';
    this.tool = 'inlay'; // 'inlay' | 'grain' | 'eyedrop'
    this.symmetry = 'radial'; // 'none' | 'mirror' | 'radial'
    this.shellac = true;
    this.purfling = true;
    this.lampAngle = -0.65; // radians
    this.undoStack = [];
    this.redoStack = [];
    this.loadPreset(presetId, false);
  }

  _snapshot() {
    return this.cells.map(c => ({ wood: c.wood, grain: c.grain }));
  }

  _pushUndo() {
    this.undoStack.push(this._snapshot());
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  loadPattern(patternId, pushHistory = true) {
    const pat = PATTERNS[patternId];
    if (!pat) return false;
    if (pushHistory && this.cells.length) this._pushUndo();
    this.patternId = patternId;
    this.pattern = pat;
    this.cells = pat.facets.map(f => ({
      wood: f.defaultWood,
      grain: f.defaultGrain,
    }));
    return true;
  }

  loadPreset(presetId, pushHistory = true) {
    const preset = PRESETS.find(p => p.id === presetId);
    if (!preset) return false;
    if (pushHistory && this.cells.length) this._pushUndo();
    this.patternId = preset.patternId;
    this.pattern = PATTERNS[preset.patternId];
    this.shellac = preset.shellac;
    this.purfling = preset.purfling;
    this.cells = preset.apply(this.pattern);
    return true;
  }

  hitTest(nx, ny) {
    const facets = this.pattern.facets;
    for (let i = 0; i < facets.length; i++) {
      if (pointInPoly(nx, ny, facets[i].pts)) return i;
    }
    return -1;
  }

  getSymmetryIndices(index) {
    if (index < 0 || index >= this.pattern.facets.length) return [];
    if (this.symmetry === 'none') return [index];

    const f = this.pattern.facets[index];
    const results = new Set([index]);

    if (this.symmetry === 'mirror') {
      // Mirror across X=0 and Y=0
      const targets = [
        [-f.cx, f.cy],
        [f.cx, -f.cy],
        [-f.cx, -f.cy],
      ];
      for (const [tx, ty] of targets) {
        const hit = this._nearestFacet(tx, ty, 0.08);
        if (hit !== -1) results.add(hit);
      }
      return [...results];
    }

    if (this.symmetry === 'radial') {
      const fold = this.pattern.symmetryFold || 6;
      for (let k = 1; k < fold; k++) {
        const ang = (k * 2 * Math.PI) / fold;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const rx = f.cx * ca - f.cy * sa;
        const ry = f.cx * sa + f.cy * ca;
        const hit = this._nearestFacet(rx, ry, 0.08);
        if (hit !== -1) results.add(hit);
      }
      return [...results];
    }

    return [...results];
  }

  _nearestFacet(tx, ty, maxDist) {
    let best = -1;
    let bestD2 = maxDist * maxDist;
    const facets = this.pattern.facets;
    for (let i = 0; i < facets.length; i++) {
      const dx = facets[i].cx - tx;
      const dy = facets[i].cy - ty;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = i;
      }
    }
    return best;
  }

  inlayFacet(index, woodId = this.selectedWood, recordUndo = true) {
    if (!WOOD_MAP[woodId]) return [];
    const indices = this.getSymmetryIndices(index);
    if (!indices.length) return [];
    const changed = indices.some(i => this.cells[i].wood !== woodId);
    if (!changed) return [];
    if (recordUndo) this._pushUndo();
    for (const i of indices) {
      this.cells[i].wood = woodId;
    }
    return indices;
  }

  rotateGrain(index, deltaDeg = 30, recordUndo = true) {
    const indices = this.getSymmetryIndices(index);
    if (!indices.length) return [];
    if (recordUndo) this._pushUndo();
    for (const i of indices) {
      this.cells[i].grain = ((this.cells[i].grain + deltaDeg) % 180 + 180) % 180;
    }
    return indices;
  }

  fillGroup(index, woodId = this.selectedWood) {
    if (index < 0 || index >= this.pattern.facets.length || !WOOD_MAP[woodId]) return [];
    const grp = this.pattern.facets[index].group;
    const indices = [];
    for (let i = 0; i < this.pattern.facets.length; i++) {
      if (this.pattern.facets[i].group === grp) indices.push(i);
    }
    if (!indices.length) return [];
    this._pushUndo();
    for (const i of indices) this.cells[i].wood = woodId;
    return indices;
  }

  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push(this._snapshot());
    this.cells = this.undoStack.pop();
    return true;
  }

  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push(this._snapshot());
    this.cells = this.redoStack.pop();
    return true;
  }

  getSpeciesCounts() {
    const counts = {};
    for (const c of this.cells) {
      counts[c.wood] = (counts[c.wood] || 0) + 1;
    }
    return counts;
  }
}
