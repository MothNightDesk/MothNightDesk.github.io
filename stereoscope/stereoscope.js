// Charles Wheatstone's Mirror Stereoscope (Royal Society, London, 1838)
// Exact binocular perspective projection, twin 45° mirror ray geometry & 3D solids

export function rotatePoint3D(p, rx, ry, rz = 0) {
  let [x, y, z] = p;
  // Rotate around Y
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  x = x1; z = z1;
  // Rotate around X
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y2 = y * cx - z * sx;
  const z2 = y * sx + z * cx;
  y = y2; z = z2;
  // Rotate around Z
  if (rz !== 0) {
    const cz = Math.cos(rz), sz = Math.sin(rz);
    const x3 = x * cz - y * sz;
    const y3 = x * sz + y * cz;
    x = x3; y = y3;
  }
  return [x, y, z];
}

// Project 3D point (in mm) to Left & Right retinal planes with exact binocular parallax
// eye: -1 for Left, +1 for Right
export function projectEye(p, eye, ipdMm = 64, viewDistMm = 460, mirrorDeg = 45.0) {
  const eyeX = eye * (ipdMm * 0.5);
  const dz = Math.max(40, viewDistMm - p[2]); // camera at z = +viewDistMm looking toward origin
  const scale = viewDistMm / dz;
  // Law of Reflection: rotating mirror by delta rotates reflected ray by 2*delta
  const mirrorShift = Math.tan(((mirrorDeg - 45.0) * 2 * Math.PI) / 180) * viewDistMm * 0.35 * eye;
  const sx = (p[0] - eyeX) * scale + eyeX + mirrorShift;
  const sy = p[1] * scale;
  return { x: sx, y: sy, depth: p[2], scale };
}

export function vergenceDeg(ipdMm = 64, viewDistMm = 460) {
  return (2 * Math.atan((ipdMm * 0.5) / Math.max(40, viewDistMm)) * 180) / Math.PI;
}

export function binocularDisparity(p, ipdMm = 64, viewDistMm = 460, mirrorDeg = 45.0) {
  const pL = projectEye(p, -1, ipdMm, viewDistMm, mirrorDeg);
  const pR = projectEye(p, +1, ipdMm, viewDistMm, mirrorDeg);
  return pL.x - pR.x; // positive for points in front of screen (z > 0), negative behind (z < 0)
}

// 3D Wireframe Model Builders (coordinates in mm, centered at origin, radius ~85 mm)
function buildCubePyramid() {
  // Wheatstone 1838 classic cube with inner floating truncated pyramid
  const s = 68;
  const v = [
    [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
    [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
    // inner truncated pyramid
    [-34, -34, -22], [34, -34, -22], [34, 34, -22], [-34, 34, -22],
    [-18, -18, 42], [18, -18, 42], [18, 18, 42], [-18, 18, 42]
  ];
  const e = [
    [0,1],[1,2],[2,3],[3,0], [4,5],[5,6],[6,7],[7,4], [0,4],[1,5],[2,6],[3,7],
    [8,9],[9,10],[10,11],[11,8], [12,13],[13,14],[14,15],[15,12], [8,12],[9,13],[10,14],[11,15]
  ];
  return { vertices: v, edges: e };
}

function buildIcosahedron() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const sc = 48;
  const raw = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ];
  const v = raw.map(([x, y, z]) => [x * sc, y * sc, z * sc]);
  const e = [];
  for (let i = 0; i < v.length; i++) {
    for (let j = i + 1; j < v.length; j++) {
      const d = Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]);
      if (Math.abs(d - 2 * sc) < 2.0) e.push([i, j]);
    }
  }
  return { vertices: v, edges: e };
}

function buildLighthouse() {
  const v = [];
  const e = [];
  const segs = 8;
  const rings = [
    { y: 78, r: 46 },  // base
    { y: -12, r: 28 }, // gallery bottom
    { y: -22, r: 34 }, // gallery rim
    { y: -56, r: 22 }, // lantern top
    { y: -82, r: 0 }   // finial peak
  ];
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      v.push([Math.cos(a) * rings[r].r, rings[r].y, Math.sin(a) * rings[r].r]);
    }
  }
  const peakIdx = v.length;
  v.push([0, rings[4].y, 0]);

  for (let r = 0; r < 4; r++) {
    const off = r * segs;
    for (let i = 0; i < segs; i++) {
      e.push([off + i, off + ((i + 1) % segs)]);
      if (r < 3) e.push([off + i, off + segs + i]);
      else e.push([off + i, peakIdx]);
    }
  }
  return { vertices: v, edges: e };
}

function buildSaturn() {
  const v = [];
  const e = [];
  // Planet latitude/longitude sphere (radius 38)
  const R = 38;
  const lats = [-0.55, 0, 0.55];
  const segs = 14;
  for (const lat of lats) {
    const base = v.length;
    const yr = Math.sin(lat) * R;
    const rr = Math.cos(lat) * R;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      v.push([Math.cos(a) * rr, yr, Math.sin(a) * rr]);
      e.push([base + i, base + ((i + 1) % segs)]);
    }
  }
  // Meridian arcs
  for (let i = 0; i < segs; i += 2) {
    e.push([i, segs + i]);
    e.push([segs + i, segs * 2 + i]);
  }
  // Inner & outer concentric rings
  for (const rRing of [58, 86]) {
    const base = v.length;
    const rSegs = 24;
    for (let i = 0; i < rSegs; i++) {
      const a = (i / rSegs) * Math.PI * 2;
      v.push([Math.cos(a) * rRing, 0, Math.sin(a) * rRing]);
      e.push([base + i, base + ((i + 1) % rSegs)]);
    }
  }
  return { vertices: v, edges: e };
}

function buildHelix() {
  const v = [];
  const e = [];
  const steps = 18;
  const r = 46;
  for (let i = 0; i < steps; i++) {
    const u = i / (steps - 1);
    const y = (u - 0.5) * 156;
    const a = u * Math.PI * 3.0;
    v.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    v.push([Math.cos(a + Math.PI) * r, y, Math.sin(a + Math.PI) * r]);
    if (i > 0) {
      e.push([(i - 1) * 2, i * 2]);
      e.push([(i - 1) * 2 + 1, i * 2 + 1]);
    }
    if (i % 2 === 0) e.push([i * 2, i * 2 + 1]);
  }
  return { vertices: v, edges: e };
}

function buildNestedOcta() {
  const s = 64;
  const v = [
    [-s,-s,-s],[s,-s,-s],[s,s,-s],[-s,s,-s],
    [-s,-s,s],[s,-s,s],[s,s,s],[-s,s,s],
    [0,-78,0],[0,78,0],[78,0,0],[-78,0,0],[0,0,78],[0,0,-78]
  ];
  const e = [
    [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],
    [8,10],[8,11],[8,12],[8,13],[9,10],[9,11],[9,12],[9,13],
    [10,12],[12,11],[11,13],[13,10]
  ];
  return { vertices: v, edges: e };
}

export const MODELS = {
  cube: {
    id: 'cube',
    name: 'Wheatstone Cube (1838)',
    note: 'Royal Society Plate XI — nested frustum & cube binocular depth proof.',
    mesh: buildCubePyramid()
  },
  icosa: {
    id: 'icosa',
    name: 'Platonic Icosahedron',
    note: '12 golden-ratio vertices & 30 edges demonstrating crisp stereo parallax.',
    mesh: buildIcosahedron()
  },
  lighthouse: {
    id: 'lighthouse',
    name: 'Cape Kiri Lighthouse',
    note: 'Octagonal coastal beacon tower & lantern gallery in 3D stereo.',
    mesh: buildLighthouse()
  },
  saturn: {
    id: 'saturn',
    name: 'Saturn & Rings',
    note: 'Planetary meridian sphere encircled by concentric 3D ring planes.',
    mesh: buildSaturn()
  },
  helix: {
    id: 'helix',
    name: 'Double Helix',
    note: 'Counter-wound twin spirals with dramatic near-vs-far depth crossing.',
    mesh: buildHelix()
  },
  octa_nested: {
    id: 'octa_nested',
    name: 'Octahedron in Cube',
    note: 'Dual polyhedra testing foreground-background fusion.',
    mesh: buildNestedOcta()
  }
};

export class Stereoscope {
  constructor(modelId = 'cube') {
    this.modelId = modelId;
    this.model = MODELS[modelId] || MODELS.cube;
    this.ipdMm = 64;
    this.viewDistMm = 460;
    this.mirrorDeg = 45.0; // exact Wheatstone 45° mirror fusion
    this.rotX = 0.34;
    this.rotY = 0.55;
    this.autoSpin = true;
    this.viewMode = 'bench'; // 'bench' | 'anaglyph' | 'parallel' | 'crosseye'
  }

  loadModel(id) {
    this.model = MODELS[id] || MODELS.cube;
    this.modelId = this.model.id;
  }

  step(dt) {
    if (this.autoSpin) {
      this.rotY += dt * 0.55;
    }
  }

  projectAll() {
    const { vertices, edges } = this.model.mesh;
    const leftPts = new Array(vertices.length);
    const rightPts = new Array(vertices.length);
    let minD = Infinity, maxD = -Infinity;

    for (let i = 0; i < vertices.length; i++) {
      const rp = rotatePoint3D(vertices[i], this.rotX, this.rotY);
      const pL = projectEye(rp, -1, this.ipdMm, this.viewDistMm, this.mirrorDeg);
      const pR = projectEye(rp, +1, this.ipdMm, this.viewDistMm, this.mirrorDeg);
      leftPts[i] = pL;
      rightPts[i] = pR;
      const disp = pL.x - pR.x;
      if (disp < minD) minD = disp;
      if (disp > maxD) maxD = disp;
    }

    return {
      leftPts,
      rightPts,
      edges,
      disparitySpan: maxD - minD,
      vergence: vergenceDeg(this.ipdMm, this.viewDistMm),
      fusionErrorDeg: Math.abs(this.mirrorDeg - 45.0) * 2
    };
  }
}
