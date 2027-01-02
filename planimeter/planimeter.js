/**
 * planimeter.js — Exhibit No. 64: Amsler Polar Planimeter (1854)
 * Pure ES-module mechanical Green's Theorem integrator:
 *  - Exact 2-bar inverse kinematics for Pole Anchor (Px,Py), Elbow Joint (Ex,Ey), Tracer Stylus (Tx,Ty)
 *  - Incremental wheel roll ds = (dW · n_hat) along the tracer arm normal
 *  - Exact Green's Theorem identity: Area = L2 * integral(ds) = 0.5 * integral(x dy - y dx)
 *  - Shoelace exact area oracle for live accuracy comparison
 *  - 5 curated cartographic & botanical closed contours + freehand custom contour support
 */

export const PX_PER_CM = 28.0; // drafting table scale: 28 px = 1.00 cm

export const SHAPES = {
  capeKiri: {
    id: 'capeKiri',
    name: 'Cape Kiri Isle',
    subtitle: 'Coastal chart contour',
    description: 'Topographic 1:10,000 headland contour of Cape Kiri Strait, traced clockwise to integrate total island acreage.',
  },
  ginkgo: {
    id: 'ginkgo',
    name: 'Ginkgo Leaf',
    subtitle: 'Botanical herbarium',
    description: 'Bilobed Ginkgo biloba leaf specimen from the Cape Kiri conservatory, demonstrating curved boundary integration.',
  },
  proof: {
    id: 'proof',
    name: '24 cm² Proof',
    subtitle: '6.0 × 4.0 cm standard',
    description: 'Precision 6.0 × 4.0 cm brass calibration rectangle verifying the Amsler vernier wheel against exact 24.00 cm².',
  },
  harbor: {
    id: 'harbor',
    name: 'Lantern Cove',
    subtitle: 'Concave tidal basin',
    description: 'Deeply indented concave harbor cove showing how backward wheel roll subtracts re-entrant bays automatically.',
  },
  circle: {
    id: 'circle',
    name: '3.0 cm Circle',
    subtitle: 'πr² = 28.27 cm² test',
    description: 'Classic Amsler factory check-rule circle of radius 3.00 cm (exact area 9π = 28.274 cm²).',
  },
};

/**
 * Exact Shoelace signed area of a closed polygon in cm² (positive for CW in canvas Y-down coords).
 */
export function shoelaceAreaCm2(pts) {
  if (!pts || pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5 / (PX_PER_CM * PX_PER_CM);
}

/**
 * Generate curated closed contour polygons centered at (cx, cy) in canvas coordinates (Y down, clockwise).
 */
export function buildShapePoints(id, cx = 0, cy = 0, n = 180) {
  const pts = [];
  if (id === 'proof') {
    // 6.0 x 4.0 cm rectangle = 24.00 cm²
    const hw = 3.0 * PX_PER_CM;
    const hh = 2.0 * PX_PER_CM;
    const corners = [
      { x: cx - hw, y: cy - hh },
      { x: cx + hw, y: cy - hh },
      { x: cx + hw, y: cy + hh },
      { x: cx - hw, y: cy + hh },
    ];
    const segN = Math.max(12, Math.floor(n / 4));
    for (let s = 0; s < 4; s++) {
      const a = corners[s];
      const b = corners[(s + 1) % 4];
      for (let i = 0; i < segN; i++) {
        const t = i / segN;
        pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    return pts;
  }

  if (id === 'circle') {
    const r = 3.0 * PX_PER_CM;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
  }

  if (id === 'capeKiri') {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = PX_PER_CM * (
        3.15 +
        0.65 * Math.cos(a - 0.4) +
        0.48 * Math.sin(2 * a + 0.3) +
        0.34 * Math.cos(3 * a - 0.9) -
        0.22 * Math.sin(5 * a)
      );
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.84 });
    }
    return pts;
  }

  if (id === 'ginkgo') {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      // Fan-shaped bilobed ginkgo silhouette
      const notch = Math.exp(-Math.pow((t - Math.PI * 1.5) * 4.5, 2)) * 0.95;
      const r = PX_PER_CM * (
        2.55 +
        1.05 * Math.sin(t - Math.PI) * -1 +
        0.42 * Math.cos(2 * t) -
        notch
      );
      const rad = Math.max(0.55 * PX_PER_CM, r);
      pts.push({ x: cx + Math.cos(t) * rad * 1.15, y: cy + Math.sin(t) * rad * 0.88 + 18 });
    }
    return pts;
  }

  // harbor: deeply concave tidal cove
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const cove = Math.exp(-Math.pow((a - 0.5) * 2.4, 2)) * 1.85;
    const r = PX_PER_CM * (3.35 + 0.55 * Math.cos(2 * a) + 0.32 * Math.sin(3 * a) - cove);
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.92 });
  }
  return pts;
}

/**
 * Solve 2-bar inverse kinematics for elbow joint E given pole P, tracer T, and arm lengths L1, L2.
 * Uses the consistent "elbow-up / left-hand" branch (bendSign = -1 or +1).
 */
export function solveElbow(pole, tracer, L1, L2, bendSign = -1) {
  const dx = tracer.x - pole.x;
  const dy = tracer.y - pole.y;
  const d = Math.hypot(dx, dy);
  const minD = Math.abs(L1 - L2) + 2;
  const maxD = L1 + L2 - 2;
  const clampedD = Math.max(minD, Math.min(maxD, d || 1));

  const cosA = (L1 * L1 + clampedD * clampedD - L2 * L2) / (2 * L1 * clampedD);
  const clampedCos = Math.max(-1, Math.min(1, cosA));
  const a = Math.acos(clampedCos);
  const baseAngle = Math.atan2(dy, dx);
  const elbowAngle = baseAngle + bendSign * a;

  return {
    x: pole.x + Math.cos(elbowAngle) * L1,
    y: pole.y + Math.sin(elbowAngle) * L1,
    reachable: d >= minD && d <= maxD,
  };
}

export class AmslerPlanimeter {
  constructor(opts = {}) {
    this.L1 = opts.L1 ?? 235; // Pole arm length (px)
    this.L2 = opts.L2 ?? 245; // Tracer arm length (px)
    this.wheelOffset = opts.wheelOffset ?? 68; // Distance of measuring wheel from elbow along tracer arm (px)
    this.wheelRadius = opts.wheelRadius ?? 11.5; // Wheel radius (px) -> 1 rev = 2*pi*r*L2
    this.bendSign = opts.bendSign ?? -1;

    this.pole = opts.pole ?? { x: -245, y: 155 };
    this.tracer = { x: 0, y: 0 };
    this.elbow = solveElbow(this.pole, this.tracer, this.L1, this.L2, this.bendSign);

    // Accumulated wheel rim travel (px) -> Area_px2 = L2 * wheelRollPx
    this.wheelRollPx = 0;
    this.lastWheelPos = this._wheelPosition(this.elbow, this.tracer);
    this.lastArmAngle = Math.atan2(this.tracer.y - this.elbow.y, this.tracer.x - this.elbow.x);

    // Active contour & auto-trace playback
    this.shapeId = opts.shapeId ?? 'capeKiri';
    this.contour = buildShapePoints(this.shapeId, 0, 0, 200);
    this.traceProgress = 0; // 0..contour.length
    this.tracedPath = [];
    this.autoTracing = true;
    this.traceSpeed = 52; // vertices per second
    this.exactAreaCm2 = shoelaceAreaCm2(this.contour);

    this.resetToContourStart();
  }

  _wheelPosition(elbow, tracer) {
    const ux = (tracer.x - elbow.x) / this.L2;
    const uy = (tracer.y - elbow.y) / this.L2;
    return {
      x: elbow.x + ux * this.wheelOffset,
      y: elbow.y + uy * this.wheelOffset,
      ux,
      uy,
    };
  }

  selectShape(id) {
    if (!SHAPES[id]) return;
    this.shapeId = id;
    this.contour = buildShapePoints(id, 0, 0, 200);
    this.exactAreaCm2 = shoelaceAreaCm2(this.contour);
    this.resetToContourStart();
    this.autoTracing = true;
  }

  setCustomContour(pts) {
    if (!pts || pts.length < 4) return;
    this.shapeId = 'custom';
    this.contour = pts.slice();
    this.exactAreaCm2 = shoelaceAreaCm2(this.contour);
    this.resetToContourStart();
    this.autoTracing = true;
  }

  resetToContourStart() {
    this.wheelRollPx = 0;
    this.traceProgress = 0;
    this.tracedPath = [];
    const start = this.contour[0] || { x: 0, y: 0 };
    this.tracer = { x: start.x, y: start.y };
    this.elbow = solveElbow(this.pole, this.tracer, this.L1, this.L2, this.bendSign);
    this.lastWheelPos = this._wheelPosition(this.elbow, this.tracer);
    this.lastArmAngle = Math.atan2(this.tracer.y - this.elbow.y, this.tracer.x - this.elbow.x);
    this.tracedPath.push({ x: start.x, y: start.y });
  }

  zeroVernier() {
    this.wheelRollPx = 0;
  }

  /**
   * Move tracer stylus to (nx, ny) and integrate exact wheel roll increment ds via midpoint normal.
   */
  moveTracerTo(nx, ny, recordPath = true) {
    const prevT = this.tracer;
    const dist = Math.hypot(nx - prevT.x, ny - prevT.y);
    // Subdivide long jumps into small increments (< 3 px) for high Green's Theorem accuracy
    const subSteps = Math.max(1, Math.ceil(dist / 2.5));

    for (let s = 1; s <= subSteps; s++) {
      const f = s / subSteps;
      const tx = prevT.x + (nx - prevT.x) * f;
      const ty = prevT.y + (ny - prevT.y) * f;
      const nextElbow = solveElbow(this.pole, { x: tx, y: ty }, this.L1, this.L2, this.bendSign);
      const nextWheel = this._wheelPosition(nextElbow, { x: tx, y: ty });
      const nextAngle = Math.atan2(ty - nextElbow.y, tx - nextElbow.x);

      // Midpoint arm unit vector for trapezoidal Green's Theorem integration
      const midUx = 0.5 * (this.lastWheelPos.ux + nextWheel.ux);
      const midUy = 0.5 * (this.lastWheelPos.uy + nextWheel.uy);
      const normLen = Math.hypot(midUx, midUy) || 1;
      // Normal perpendicular to tracer arm: n = (-uy, ux)
      const nxHat = -midUy / normLen;
      const nyHat = midUx / normLen;

      const dwx = nextWheel.x - this.lastWheelPos.x;
      const dwy = nextWheel.y - this.lastWheelPos.y;
      const ds = dwx * nxHat + dwy * nyHat;
      this.wheelRollPx += ds;

      this.elbow = nextElbow;
      this.lastWheelPos = nextWheel;
      this.lastArmAngle = nextAngle;
    }

    this.tracer = { x: nx, y: ny };
    if (recordPath) {
      this.tracedPath.push({ x: nx, y: ny });
      if (this.tracedPath.length > 600) this.tracedPath.shift();
    }
  }

  /**
   * Trace the entire closed contour synchronously (used in tests or instant measurement).
   */
  traceFullContour() {
    this.resetToContourStart();
    for (let i = 1; i <= this.contour.length; i++) {
      const p = this.contour[i % this.contour.length];
      this.moveTracerTo(p.x, p.y, true);
    }
    this.traceProgress = this.contour.length;
    this.autoTracing = false;
    return this.measuredAreaCm2;
  }

  get measuredAreaCm2() {
    // Green's Theorem: Area_px2 = L2 * wheelRollPx
    return (this.L2 * this.wheelRollPx) / (PX_PER_CM * PX_PER_CM);
  }

  get wheelRevolutions() {
    return this.wheelRollPx / (2 * Math.PI * this.wheelRadius);
  }

  get wheelAngleRad() {
    return this.wheelRollPx / this.wheelRadius;
  }

  step(dt) {
    if (!this.autoTracing || this.contour.length < 3) return;
    const clampedDt = Math.max(0, Math.min(0.05, dt));
    const prevIdx = Math.floor(this.traceProgress);
    this.traceProgress += this.traceSpeed * clampedDt;

    if (this.traceProgress >= this.contour.length) {
      // Complete final segment cleanly back to start point
      for (let i = prevIdx + 1; i <= this.contour.length; i++) {
        const p = this.contour[i % this.contour.length];
        this.moveTracerTo(p.x, p.y, true);
      }
      this.traceProgress = this.contour.length;
      this.autoTracing = false;
      return;
    }

    const curIdx = Math.floor(this.traceProgress);
    for (let i = prevIdx + 1; i <= curIdx; i++) {
      const p = this.contour[i % this.contour.length];
      this.moveTracerTo(p.x, p.y, true);
    }
    const frac = this.traceProgress - curIdx;
    const a = this.contour[curIdx % this.contour.length];
    const b = this.contour[(curIdx + 1) % this.contour.length];
    this.moveTracerTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac, true);
  }
}
