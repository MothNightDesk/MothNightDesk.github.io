// Voronoi Tessellation & Delaunay Dual Triangulation Engine
// Georgy Voronoy (1908) & Boris Delaunay (1934)

/**
 * Exact circumcircle of triangle (a, b, c).
 * Returns { cx, cy, r2, r, area2 } or null if collinear.
 */
export function circumcircle(a, b, c) {
  const ax = a.x, ay = a.y;
  const bx = b.x, by = b.y;
  const cx = c.x, cy = c.y;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-14) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  const dx = ux - ax;
  const dy = uy - ay;
  const r2 = dx * dx + dy * dy;
  const area2 = Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));
  return { cx: ux, cy: uy, r2, r: Math.sqrt(r2), area2 };
}

/**
 * Bowyer–Watson exact Delaunay triangulation of sites [{x, y}, ...].
 * Returns { triangles: [{i, j, k, cc}], edges: [[i, j], ...] }
 */
export function delaunayTriangulate(sites) {
  const n = sites.length;
  if (n < 3) return { triangles: [], edges: n === 2 ? [[0, 1]] : [] };

  // Super-triangle containing [0, 1]^2 with huge margin
  const pts = sites.map((s) => ({ x: s.x, y: s.y }));
  const s0 = n, s1 = n + 1, s2 = n + 2;
  pts.push({ x: -10, y: -10 }, { x: 20, y: -10 }, { x: 0.5, y: 20 });

  let tris = [{ i: s0, j: s1, k: s2, cc: circumcircle(pts[s0], pts[s1], pts[s2]) }];

  for (let pIdx = 0; pIdx < n; pIdx++) {
    const p = pts[pIdx];
    const bad = [];
    const good = [];
    for (const t of tris) {
      if (!t.cc) continue;
      const dx = p.x - t.cc.cx;
      const dy = p.y - t.cc.cy;
      if (dx * dx + dy * dy < t.cc.r2 - 1e-12) {
        bad.push(t);
      } else {
        good.push(t);
      }
    }

    // Find boundary polygon of the polygonal hole
    const edgeCount = new Map();
    const addEdge = (u, v) => {
      const a = Math.min(u, v), b = Math.max(u, v);
      const key = `${a}_${b}`;
      const cur = edgeCount.get(key);
      if (cur) cur.count++;
      else edgeCount.set(key, { u, v, count: 1 });
    };
    for (const t of bad) {
      addEdge(t.i, t.j);
      addEdge(t.j, t.k);
      addEdge(t.k, t.i);
    }

    tris = good;
    for (const e of edgeCount.values()) {
      if (e.count === 1) {
        // Ensure CCW orientation
        let i = e.u, j = e.v, k = pIdx;
        const cross = (pts[j].x - pts[i].x) * (pts[k].y - pts[i].y) - (pts[j].y - pts[i].y) * (pts[k].x - pts[i].x);
        if (cross < 0) { const tmp = i; i = j; j = tmp; }
        const cc = circumcircle(pts[i], pts[j], pts[k]);
        if (cc) tris.push({ i, j, k, cc });
      }
    }
  }

  // Remove any triangle connected to super-triangle vertices
  const finalTris = tris.filter((t) => t.i < n && t.j < n && t.k < n);

  // Deduplicate undirected Delaunay edges
  const edgeSet = new Map();
  for (const t of finalTris) {
    for (const [u, v] of [[t.i, t.j], [t.j, t.k], [t.k, t.i]]) {
      const a = Math.min(u, v), b = Math.max(u, v);
      edgeSet.set(`${a}_${b}`, [a, b]);
    }
  }

  return {
    triangles: finalTris,
    edges: Array.from(edgeSet.values()),
  };
}

/**
 * Clip a convex polygon against half-plane (p - m) · n <= 0.
 */
function clipPolygonHalfPlane(poly, mx, my, nx, ny) {
  if (poly.length === 0) return [];
  const out = [];
  const evalDist = (pt) => (pt.x - mx) * nx + (pt.y - my) * ny;
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const next = poly[(i + 1) % poly.length];
    const dCur = evalDist(cur);
    const dNext = evalDist(next);
    const inCur = dCur <= 1e-12;
    const inNext = dNext <= 1e-12;
    if (inCur && inNext) {
      out.push(next);
    } else if (inCur && !inNext) {
      const t = dCur / (dCur - dNext);
      out.push({ x: cur.x + t * (next.x - cur.x), y: cur.y + t * (next.y - cur.y) });
    } else if (!inCur && inNext) {
      const t = dCur / (dCur - dNext);
      out.push({ x: cur.x + t * (next.x - cur.x), y: cur.y + t * (next.y - cur.y) });
      out.push(next);
    }
  }
  return out;
}

/**
 * Exact area and centroid of a convex polygon.
 */
export function polygonMetrics(poly) {
  const n = poly.length;
  if (n < 3) return { area: 0, cx: 0.5, cy: 0.5 };
  let area2 = 0, cx = 0, cy = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const cross = a.x * b.y - b.x * a.y;
    area2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  const area = Math.abs(area2) * 0.5;
  if (area < 1e-14) return { area: 0, cx: poly[0].x, cy: poly[0].y };
  return { area, cx: cx / (3 * area2), cy: cy / (3 * area2) };
}

/**
 * Compute exact clipped Voronoi polygons for all sites inside [0, 1] x [0, 1].
 */
export function computeVoronoiCells(sites) {
  const box = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  return sites.map((s, i) => {
    let poly = box;
    for (let j = 0; j < sites.length; j++) {
      if (i === j) continue;
      const o = sites[j];
      const mx = 0.5 * (s.x + o.x);
      const my = 0.5 * (s.y + o.y);
      const nx = o.x - s.x; // points toward o; keep <= 0 (closer to s)
      const ny = o.y - s.y;
      poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
      if (poly.length < 3) break;
    }
    const m = polygonMetrics(poly);
    return { siteIndex: i, poly, area: m.area, cx: m.cx, cy: m.cy };
  });
}

/**
 * Point-in-convex-polygon test (for verification).
 */
export function pointInPolygon(pt, poly) {
  if (poly.length < 3) return false;
  let pos = 0, neg = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const cross = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x);
    if (cross > 1e-11) pos++;
    else if (cross < -1e-11) neg++;
    if (pos > 0 && neg > 0) return false;
  }
  return true;
}

/**
 * One step of Lloyd's relaxation: move each site to its Voronoi cell centroid.
 */
export function lloydRelax(sites) {
  const cells = computeVoronoiCells(sites);
  return cells.map((c, i) => ({
    x: Math.max(0.02, Math.min(0.98, c.area > 1e-10 ? c.cx : sites[i].x)),
    y: Math.max(0.02, Math.min(0.98, c.area > 1e-10 ? c.cy : sites[i].y)),
  }));
}

export function createSitePreset(name) {
  if (name === 'sunflower') {
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    const N = 24;
    for (let i = 0; i < N; i++) {
      const r = 0.42 * Math.sqrt((i + 0.6) / N);
      const a = i * golden;
      pts.push({ x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) });
    }
    return pts;
  }
  if (name === 'clusters') {
    return [
      { x: 0.18, y: 0.24 }, { x: 0.25, y: 0.19 }, { x: 0.29, y: 0.31 },
      { x: 0.16, y: 0.38 }, { x: 0.24, y: 0.44 }, { x: 0.34, y: 0.23 },
      { x: 0.33, y: 0.41 }, { x: 0.13, y: 0.68 }, { x: 0.48, y: 0.16 },
      { x: 0.52, y: 0.84 }, { x: 0.72, y: 0.58 }, { x: 0.79, y: 0.65 },
      { x: 0.84, y: 0.74 }, { x: 0.68, y: 0.73 }, { x: 0.76, y: 0.82 },
      { x: 0.87, y: 0.56 }, { x: 0.64, y: 0.62 }, { x: 0.86, y: 0.22 },
    ];
  }
  if (name === 'random') {
    // Deterministic seeded LCG scatter
    let seed = 19081934;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    return Array.from({ length: 22 }, () => ({
      x: 0.08 + rand() * 0.84,
      y: 0.08 + rand() * 0.84,
    }));
  }
  // Default: Cape Kiri Beacons (18 coastal & strait stations)
  return [
    { x: 0.14, y: 0.20 }, { x: 0.31, y: 0.14 }, { x: 0.53, y: 0.17 },
    { x: 0.74, y: 0.15 }, { x: 0.88, y: 0.28 }, { x: 0.19, y: 0.44 },
    { x: 0.39, y: 0.36 }, { x: 0.58, y: 0.42 }, { x: 0.78, y: 0.45 },
    { x: 0.12, y: 0.71 }, { x: 0.29, y: 0.62 }, { x: 0.48, y: 0.60 },
    { x: 0.66, y: 0.67 }, { x: 0.86, y: 0.69 }, { x: 0.22, y: 0.86 },
    { x: 0.44, y: 0.84 }, { x: 0.64, y: 0.88 }, { x: 0.82, y: 0.86 },
  ];
}
