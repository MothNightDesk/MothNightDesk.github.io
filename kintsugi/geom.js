// Kintsugi — Exact Voronoi Ceramic Fracture & Seam Geometry Engine
// Shared by browser craft studio and Node.js geometry verifier.

export const STAGE_W = 960;
export const STAGE_H = 620;
export const CENTER_X = 480;
export const CENTER_Y = 310;

export const VESSELS = [
  {
    id: 'celadon',
    name: 'Celadon Chawan',
    kanji: '青磁茶碗',
    era: 'Kiln Study I · Pale Jade Glaze',
    note: 'A wide-rimmed winter tea bowl with pale jade celadon glaze and iron-oxide lip.',
    glazeBase: '#95b2a0',
    glazeLight: '#c8dfd0',
    glazeDark: '#4f6e5c',
    clayColor: '#b99c7a',
    speckleColor: 'rgba(54, 72, 60, 0.22)',
    crackleColor: 'rgba(255, 252, 240, 0.16)',
    rimColor: '#6d5742',
    shape: 'bowl',
    rx: 205,
    ry: 185,
  },
  {
    id: 'tenmoku',
    name: 'Tenmoku Oil-Spot',
    kanji: '天目茶碗',
    era: 'Kiln Study II · Obsidian & Amber',
    note: 'Iron-rich midnight glaze flecked with iridescent amber-rust oil spots.',
    glazeBase: '#272429',
    glazeLight: '#58483c',
    glazeDark: '#121015',
    clayColor: '#9b7b5c',
    speckleColor: 'rgba(218, 152, 74, 0.34)',
    crackleColor: 'rgba(205, 165, 110, 0.12)',
    rimColor: '#8a5a36',
    shape: 'round',
    rx: 196,
    ry: 196,
  },
  {
    id: 'shino',
    name: 'Shino Ivory Vase',
    kanji: '志野花入',
    era: 'Kiln Study III · Feldspar Crackle',
    note: 'Thick milky-white feldspar glaze with warm toasted-clay blushes along the shoulder.',
    glazeBase: '#ebe3d3',
    glazeLight: '#fbf8f0',
    glazeDark: '#c4b196',
    clayColor: '#c28d64',
    speckleColor: 'rgba(182, 108, 66, 0.22)',
    crackleColor: 'rgba(128, 96, 68, 0.22)',
    rimColor: '#b67d54',
    shape: 'vase',
    rx: 158,
    ry: 215,
  },
  {
    id: 'sometsuke',
    name: 'Sometsuke Wave Plate',
    kanji: '染付波皿',
    era: 'Kiln Study IV · Cobalt Porcelain',
    note: 'Crisp porcelain dish brushed with indigo coastal wave motifs.',
    glazeBase: '#e8edf2',
    glazeLight: '#ffffff',
    glazeDark: '#a5bacf',
    clayColor: '#d8d2c7',
    speckleColor: 'rgba(42, 76, 124, 0.24)',
    crackleColor: 'rgba(46, 82, 130, 0.16)',
    rimColor: '#2d5282',
    shape: 'plate',
    rx: 214,
    ry: 214,
  },
  {
    id: 'bizen',
    name: 'Bizen Stoneware Jar',
    kanji: '備前壺',
    era: 'Kiln Study V · Wood-Fired Clay',
    note: 'Unglazed reddish-brown stoneware kissed by pine-ash embers in a climbing kiln.',
    glazeBase: '#8f523a',
    glazeLight: '#c47e5a',
    glazeDark: '#4f291c',
    clayColor: '#a8674a',
    speckleColor: 'rgba(232, 198, 138, 0.25)',
    crackleColor: 'rgba(45, 22, 14, 0.22)',
    rimColor: '#5c3120',
    shape: 'jar',
    rx: 176,
    ry: 205,
  },
];

export const METALS = {
  gold: {
    id: 'gold',
    name: '24k Gold (Kinpun)',
    kanji: '金',
    base: '#d49e2a',
    bright: '#fbe694',
    deep: '#8e6112',
    sparkle: '#fff8d4',
  },
  silver: {
    id: 'silver',
    name: 'Silver (Gintsugi)',
    kanji: '銀',
    base: '#b8c2cc',
    bright: '#f0f5fa',
    deep: '#6b7682',
    sparkle: '#ffffff',
  },
  urushi: {
    id: 'urushi',
    name: 'Vermilion Urushi',
    kanji: '朱',
    base: '#b83224',
    bright: '#eb6552',
    deep: '#6b1810',
    sparkle: '#ffd3c4',
  },
};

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

/**
 * Generate a clean convex/star-convex polygon representing the vessel silhouette centered at (0,0).
 */
export function buildVesselPolygon(vessel, segments = 48) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (Math.PI * 2 * i) / segments;
    let x = Math.cos(a) * vessel.rx;
    let y = Math.sin(a) * vessel.ry;

    if (vessel.shape === 'bowl') {
      // Gently wider upper rim, slightly tapered foot
      const normY = Math.sin(a);
      const scaleX = normY < 0 ? 1.04 : 1.0 - normY * 0.14;
      x *= scaleX;
    } else if (vessel.shape === 'vase') {
      // Soft shoulder & graceful neck-to-foot taper (still convex-friendly)
      const normY = Math.sin(a);
      const bulge = 1.0 - 0.18 * (normY * normY) - 0.08 * normY;
      x *= bulge;
    } else if (vessel.shape === 'jar') {
      const normY = Math.sin(a);
      const bulge = 1.0 - 0.14 * (normY * normY) + 0.05 * Math.cos(normY * Math.PI);
      x *= bulge;
    }
    pts.push({ x, y });
  }
  return pts;
}

/**
 * Sutherland-Hodgman clip polygon against half-plane: dot(p - mid, normal) <= 0
 * where normal points from seedA to seedB (keeps points closer to seedA).
 */
function clipPolygonHalfPlane(poly, mx, my, nx, ny) {
  if (poly.length === 0) return [];
  const out = [];
  const evalD = (p) => (p.x - mx) * nx + (p.y - my) * ny;

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = evalD(a);
    const db = evalD(b);
    const inA = da <= 1e-6;
    const inB = db <= 1e-6;

    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    } else if (!inA && inB) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      out.push(b);
    }
  }
  return out;
}

export function polygonArea(poly) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

export function polygonCentroid(poly) {
  let cx = 0;
  let cy = 0;
  let area2 = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const f = a.x * b.y - b.x * a.y;
    cx += (a.x + b.x) * f;
    cy += (a.y + b.y) * f;
    area2 += f;
  }
  if (Math.abs(area2) < 1e-6) return { x: 0, y: 0 };
  return { x: cx / (3 * area2), y: cy / (3 * area2) };
}

/**
 * Fracture a vessel silhouette into `shardCount` exact Voronoi shards + shared internal seam segments.
 * Coordinates are in vessel-local space centered at (0,0).
 */
export function fractureVessel(vessel, shardCount = 6, seed = 2027, impactPoint = { x: 0, y: 0 }) {
  const rng = mulberry32(seed);
  const hull = buildVesselPolygon(vessel, 48);

  // Place well-spaced radial seeds around impact point so shards look like authentic ceramic fracture
  const seeds = [];
  const innerCount = Math.max(1, Math.floor(shardCount / 3));
  const outerCount = shardCount - innerCount;

  for (let i = 0; i < innerCount; i++) {
    const ang = (Math.PI * 2 * i) / innerCount + rng() * 0.8;
    const rad = (0.12 + rng() * 0.20) * Math.min(vessel.rx, vessel.ry);
    seeds.push({
      x: impactPoint.x * 0.45 + Math.cos(ang) * rad,
      y: impactPoint.y * 0.45 + Math.sin(ang) * rad,
    });
  }
  for (let i = 0; i < outerCount; i++) {
    const ang = (Math.PI * 2 * i) / outerCount + (rng() - 0.5) * 0.42;
    const radX = (0.48 + rng() * 0.28) * vessel.rx;
    const radY = (0.48 + rng() * 0.28) * vessel.ry;
    seeds.push({
      x: Math.cos(ang) * radX,
      y: Math.sin(ang) * radY,
    });
  }

  // Exact Voronoi cells clipped to vessel hull
  const shards = [];
  for (let i = 0; i < seeds.length; i++) {
    let poly = hull.slice();
    const si = seeds[i];
    for (let j = 0; j < seeds.length; j++) {
      if (i === j) continue;
      const sj = seeds[j];
      const mx = (si.x + sj.x) * 0.5;
      const my = (si.y + sj.y) * 0.5;
      const nx = sj.x - si.x;
      const ny = sj.y - si.y;
      poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
    }
    const area = polygonArea(poly);
    if (poly.length >= 3 && area > 350) {
      const c = polygonCentroid(poly);
      shards.push({
        id: shards.length,
        poly, // vessel-local vertices
        centroid: c,
        area,
        // Scatter target & runtime transform (dx, dy from home, angle in rad)
        dx: 0,
        dy: 0,
        angle: 0,
        snapped: false,
      });
    }
  }

  // Extract internal shared seam segments between pairs of shards
  const seams = [];
  const nearPt = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 2.2;

  for (let i = 0; i < shards.length; i++) {
    const pi = shards[i].poly;
    for (let j = i + 1; j < shards.length; j++) {
      const pj = shards[j].poly;
      // Find vertices of pi that also lie on pj
      for (let ei = 0; ei < pi.length; ei++) {
        const a1 = pi[ei];
        const a2 = pi[(ei + 1) % pi.length];
        for (let ej = 0; ej < pj.length; ej++) {
          const b1 = pj[ej];
          const b2 = pj[(ej + 1) % pj.length];
          if ((nearPt(a1, b2) && nearPt(a2, b1)) || (nearPt(a1, b1) && nearPt(a2, b2))) {
            const len = Math.hypot(a2.x - a1.x, a2.y - a1.y);
            if (len > 8) {
              // Subdivide seam into brushable micro-nodes every ~12px
              const steps = Math.max(2, Math.round(len / 12));
              const nodes = [];
              for (let k = 0; k <= steps; k++) {
                const t = k / steps;
                // Tiny organic fracture micro-wobble (deterministic)
                const wob = k === 0 || k === steps ? 0 : Math.sin(k * 2.7 + i * 3 + j) * 1.4;
                const nx = -(a2.y - a1.y) / len;
                const ny = (a2.x - a1.x) / len;
                nodes.push({
                  x: a1.x + (a2.x - a1.x) * t + nx * wob,
                  y: a1.y + (a2.y - a1.y) * t + ny * wob,
                  urushi: 0, // 0..1
                  metal: 0,  // 0..1
                });
              }
              seams.push({
                a: i,
                b: j,
                x1: a1.x,
                y1: a1.y,
                x2: a2.x,
                y2: a2.y,
                len,
                nodes,
              });
            }
          }
        }
      }
    }
  }

  // Assign pleasant scatter positions around the workbench so shards don't overlap wildly
  shards.forEach((sh, idx) => {
    const outAng = Math.atan2(sh.centroid.y, sh.centroid.x) + (rng() - 0.5) * 0.35;
    const dist = 105 + rng() * 55;
    sh.scatterDx = Math.cos(outAng) * dist;
    sh.scatterDy = Math.sin(outAng) * dist * 0.68;
    sh.scatterAngle = (rng() - 0.5) * 0.85;
  });

  return { hull, shards, seams, totalArea: polygonArea(hull) };
}
