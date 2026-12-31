// Horloge — Pure ES-Module Mechanical Clockwork & Escapement Engine
// Pitch-circle meshing, angular velocity graph propagation, odd-cycle jam detection,
// coaxial compound arbors, phase-aligned involute teeth, and chime-pin hammers.

export const MODULE = 7.2; // px per tooth radius factor: pitchRadius = (teeth * MODULE) / 2
export const TOOTH_SIZES = [8, 12, 16, 20, 24, 32];

export const BELL_NOTES = [
  { id: 'C5', label: 'C5', freq: 523.25, color: '#f2c15a' },
  { id: 'D5', label: 'D5', freq: 587.33, color: '#e8a84a' },
  { id: 'E5', label: 'E5', freq: 659.25, color: '#d98f4a' },
  { id: 'G5', label: 'G5', freq: 783.99, color: '#e5b869' },
  { id: 'A5', label: 'A5', freq: 880.00, color: '#f7d37e' },
  { id: 'C6', label: 'C6', freq: 1046.50, color: '#ffe29a' },
  { id: 'D6', label: 'D6', freq: 1174.66, color: '#f2c977' },
  { id: 'E6', label: 'E6', freq: 1318.51, color: '#ffd98a' },
];

export const MATERIALS = {
  brass: { name: 'Gilt Brass', fill: '#d6a44b', rim: '#f5d282', dark: '#7a551c', spoke: '#b88532' },
  steel: { name: 'Blued Steel', fill: '#486c96', rim: '#88b0db', dark: '#1f334d', spoke: '#355378' },
  copper: { name: 'Rose Copper', fill: '#c47555', rim: '#e8a282', dark: '#6b3622', spoke: '#a35b3e' },
  silver: { name: 'Nickel Silver', fill: '#b8c0c8', rim: '#e4ebf2', dark: '#5e6670', spoke: '#929ba6' },
};

export function pitchRadius(teeth) {
  return (teeth * MODULE) / 2;
}

export function outerRadius(teeth) {
  return pitchRadius(teeth) + MODULE * 0.48;
}

export function rootRadius(teeth) {
  return Math.max(8, pitchRadius(teeth) - MODULE * 0.56);
}

export function meshDistance(t1, t2) {
  return pitchRadius(t1) + pitchRadius(t2);
}

export function createGear({
  id,
  x,
  y,
  teeth = 16,
  material = 'brass',
  isMainspring = false,
  isEscapement = false,
  hasHand = false,
  pins = [], // array of normalized angles [0..2π) where brass striker pins sit
  coaxialWith = null,
}) {
  return {
    id,
    x,
    y,
    teeth,
    material,
    isMainspring,
    isEscapement,
    hasHand,
    pins: [...pins],
    coaxialWith,
    angle: 0,
    omega: 0, // rad/sec relative to driver omega=1
    ratio: 0, // signed ratio vs mainspring
    jammed: false,
    powered: false,
    phaseOffset: 0,
  };
}

export function createBell({ id, x, y, gearId, noteId = 'C5', angle = 0 }) {
  return {
    id,
    x,
    y,
    gearId,
    noteId,
    angle, // angle on the target gear where hammer sits
    strikeGlow: 0, // 0..1 visual hammer glow
    hammerLift: 0, // 0..1 animated recoil
  };
}

// Compute exact phase offset so two meshing gears interlock cleanly tooth-into-valley
export function alignedPhase(parent, child) {
  const dx = child.x - parent.x;
  const dy = child.y - parent.y;
  const contactAngle = Math.atan2(dy, dx);
  // Parent tooth phase at contactAngle
  const parentToothPhase = ((contactAngle - parent.phaseOffset) * parent.teeth) / (2 * Math.PI);
  // Child contact is at contactAngle + PI; shift by 0.5 tooth so child tooth enters parent valley
  const desiredChildToothPhase = -parentToothPhase + 0.5;
  return contactAngle + Math.PI - (desiredChildToothPhase * 2 * Math.PI) / child.teeth;
}

// Solve gear-train connectivity, ratios, tooth-mesh phases, and detect odd-cycle jams
export function solveTrain(gears) {
  const n = gears.length;
  for (const g of gears) {
    g.ratio = 0;
    g.powered = false;
    g.jammed = false;
    g.phaseOffset = 0;
  }

  // Build adjacency list: 'mesh' (opposite dir, ratio = -z1/z2) or 'coaxial' (same dir, ratio = 1)
  const adj = Array.from({ length: n }, () => []);
  const tol = 3.2;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = gears[i];
      const b = gears[j];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d < 4 && (a.coaxialWith === b.id || b.coaxialWith === a.id || a.teeth !== b.teeth)) {
        adj[i].push({ to: j, type: 'coaxial' });
        adj[j].push({ to: i, type: 'coaxial' });
      } else {
        const target = meshDistance(a.teeth, b.teeth);
        if (Math.abs(d - target) <= tol) {
          adj[i].push({ to: j, type: 'mesh' });
          adj[j].push({ to: i, type: 'mesh' });
        }
      }
    }
  }

  const driverIdx = gears.findIndex((g) => g.isMainspring);
  if (driverIdx < 0) return { jammed: false, poweredCount: 0, edges: [] };

  const edges = [];
  const queue = [driverIdx];
  gears[driverIdx].powered = true;
  gears[driverIdx].ratio = 1.0;
  gears[driverIdx].phaseOffset = 0;

  let anyJam = false;

  while (queue.length > 0) {
    const u = queue.shift();
    const gu = gears[u];
    for (const edge of adj[u]) {
      const v = edge.to;
      const gv = gears[v];
      const expectedRatio =
        edge.type === 'coaxial' ? gu.ratio : -gu.ratio * (gu.teeth / gv.teeth);

      if (u < v) edges.push({ from: u, to: v, type: edge.type });

      if (!gv.powered) {
        gv.powered = true;
        gv.ratio = expectedRatio;
        gv.phaseOffset =
          edge.type === 'coaxial' ? gu.phaseOffset : alignedPhase(gu, gv);
        queue.push(v);
      } else {
        // Check kinematic compatibility
        if (Math.abs(gv.ratio - expectedRatio) > 1e-3) {
          anyJam = true;
          gu.jammed = true;
          gv.jammed = true;
        }
      }
    }
  }

  if (anyJam) {
    for (const g of gears) {
      if (g.powered) g.jammed = true;
    }
  }

  const poweredCount = gears.filter((g) => g.powered).length;
  return { jammed: anyJam, poweredCount, edges };
}

// Compute best snapping candidate position for placing a new gear near (mx, my)
export function findSnapPosition(gears, mx, my, teeth, bounds) {
  let best = null;
  let bestDist = Infinity;

  for (const g of gears) {
    // Check coaxial snap (if very close to center and different tooth count)
    const dc = Math.hypot(mx - g.x, my - g.y);
    if (dc < 18 && g.teeth !== teeth) {
      // Only allow coaxial if no other gear already shares this center
      const alreadyStacked = gears.some((o) => o.id !== g.id && Math.hypot(o.x - g.x, o.y - g.y) < 4);
      if (!alreadyStacked) {
        return {
          x: g.x,
          y: g.y,
          valid: true,
          snapType: 'coaxial',
          parentId: g.id,
        };
      }
    }

    // Check pitch-circle tangent mesh snap
    const r = meshDistance(g.teeth, teeth);
    const ang = Math.atan2(my - g.y, mx - g.x);
    const sx = g.x + Math.cos(ang) * r;
    const sy = g.y + Math.sin(ang) * r;
    const err = Math.hypot(sx - mx, sy - my);
    if (err < 56 && err < bestDist) {
      bestDist = err;
      best = { x: sx, y: sy, snapType: 'mesh', parentId: g.id };
    }
  }

  const candidate = best || { x: mx, y: my, snapType: 'free', parentId: null };

  // Validate bounds & non-overlap (cannot physically intersect another gear unless meshing cleanly)
  const rad = outerRadius(teeth);
  let valid = true;
  if (bounds) {
    if (
      candidate.x - rad < bounds.x ||
      candidate.x + rad > bounds.x + bounds.w ||
      candidate.y - rad < bounds.y ||
      candidate.y + rad > bounds.y + bounds.h
    ) {
      valid = false;
    }
  }

  if (valid) {
    for (const g of gears) {
      const d = Math.hypot(candidate.x - g.x, candidate.y - g.y);
      const minMesh = meshDistance(g.teeth, teeth);
      if (d < minMesh - 3.2) {
        valid = false;
        break;
      }
    }
  }

  return { ...candidate, valid };
}

// Advance clockwork angles by dt seconds and return list of triggered bell strikes
export function stepClockwork(state, dt) {
  const strikes = [];
  const { gears, bells, running, jammed, bpm, driverAngle } = state;

  // Decay bell glows
  for (const b of bells) {
    b.strikeGlow = Math.max(0, b.strikeGlow - dt * 2.4);
    b.hammerLift = Math.max(0, b.hammerLift - dt * 5.0);
  }

  if (!running || jammed) return strikes;

  // Escapement tick rate: bpm beats/min -> driver advances smoothly with subtle escapement pulse
  const baseSpeed = (bpm / 60) * ((2 * Math.PI) / 24); // 1 full mainspring revolution every 24 beats
  const prevDriver = driverAngle;
  const nextDriver = prevDriver + baseSpeed * dt;
  state.driverAngle = nextDriver;

  // Update each gear's angle & check striker pins passing bells
  for (const g of gears) {
    if (!g.powered) continue;
    const prevAng = g.angle;
    const nextAng = g.phaseOffset + nextDriver * g.ratio;
    g.angle = nextAng;

    if (g.pins.length === 0) continue;
    for (const b of bells) {
      if (b.gearId !== g.id) continue;
      for (const pinOffset of g.pins) {
        const p0 = normalizeAngle(prevAng + pinOffset - b.angle);
        const p1 = normalizeAngle(nextAng + pinOffset - b.angle);
        // Detect zero-crossing in either rotation direction
        const crossedCW = g.ratio > 0 && p0 > Math.PI * 1.5 && p1 < Math.PI * 0.5;
        const crossedCCW = g.ratio < 0 && p0 < Math.PI * 0.5 && p1 > Math.PI * 1.5;
        if (crossedCW || crossedCCW) {
          b.strikeGlow = 1.0;
          b.hammerLift = 1.0;
          strikes.push(b);
        }
      }
    }
  }

  return strikes;
}

export function normalizeAngle(a) {
  const tau = Math.PI * 2;
  return ((a % tau) + tau) % tau;
}

// Helper to place a gear in exact mesh at angle deg from parent
function meshAt(parent, teeth, deg, props = {}) {
  const rad = (deg * Math.PI) / 180;
  const d = meshDistance(parent.teeth, teeth);
  return createGear({
    x: parent.x + Math.cos(rad) * d,
    y: parent.y + Math.sin(rad) * d,
    teeth,
    ...props,
  });
}

function bellAt(gear, id, deg, noteId) {
  const rad = (deg * Math.PI) / 180;
  const r = outerRadius(gear.teeth) + 26;
  return createBell({
    id,
    x: gear.x + Math.cos(rad) * r,
    y: gear.y + Math.sin(rad) * r,
    gearId: gear.id,
    noteId,
    angle: normalizeAngle(rad),
  });
}

export function buildPreset(key, cx = 560, cy = 365) {
  let gears = [];
  let bells = [];
  let bpm = 96;

  if (key === 'regulator') {
    // Calibre I: Cape Kiri Regulator — sweeping compound train with Westminster 3-bell carillon
    const g1 = createGear({
      id: 'g1',
      x: cx - 190,
      y: cy + 25,
      teeth: 24,
      material: 'brass',
      isMainspring: true,
      pins: [0, Math.PI],
    });
    const g2 = meshAt(g1, 16, -24, {
      id: 'g2',
      material: 'steel',
      pins: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
    });
    const g3 = meshAt(g2, 24, 18, {
      id: 'g3',
      material: 'brass',
      hasHand: true,
      pins: [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2],
    });
    const g3b = createGear({
      id: 'g3b',
      x: g3.x,
      y: g3.y,
      teeth: 12,
      material: 'copper',
      coaxialWith: 'g3',
    });
    const g4 = meshAt(g3b, 20, -40, {
      id: 'g4',
      material: 'silver',
      isEscapement: true,
      pins: [0, Math.PI],
    });
    const g5 = meshAt(g3, 12, 82, {
      id: 'g5',
      material: 'copper',
      pins: [0],
    });
    gears = [g1, g2, g3, g3b, g4, g5];
    bells = [
      bellAt(g2, 'b1', -105, 'C5'),
      bellAt(g3, 'b2', -80, 'E5'),
      bellAt(g4, 'b3', 10, 'G5'),
      bellAt(g5, 'b4', 110, 'C6'),
    ];
    bpm = 96;
  } else if (key === 'carillon') {
    // Calibre II: Polyrhythmic Carillon — 3 parallel gear ratios (12, 16, 20) chiming a pentatonic arc
    const g1 = createGear({
      id: 'g1',
      x: cx - 15,
      y: cy + 65,
      teeth: 32,
      material: 'brass',
      isMainspring: true,
      hasHand: true,
      pins: [0, Math.PI],
    });
    const g2 = meshAt(g1, 16, -155, {
      id: 'g2',
      material: 'copper',
      pins: [0, Math.PI],
    });
    const g3 = meshAt(g1, 20, -90, {
      id: 'g3',
      material: 'steel',
      pins: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
    });
    const g4 = meshAt(g1, 12, -25, {
      id: 'g4',
      material: 'silver',
      isEscapement: true,
      pins: [0],
    });
    const g5 = meshAt(g2, 12, -100, {
      id: 'g5',
      material: 'brass',
      pins: [0, Math.PI],
    });
    gears = [g1, g2, g3, g4, g5];
    bells = [
      bellAt(g5, 'b1', -140, 'D5'),
      bellAt(g2, 'b2', 165, 'E5'),
      bellAt(g3, 'b3', -90, 'G5'),
      bellAt(g4, 'b4', -20, 'A5'),
      bellAt(g1, 'b5', 90, 'C5'),
    ];
    bpm = 108;
  } else if (key === 'tourbillon') {
    // Calibre III: Planetary Tourbillon — long high-speed escapement cascade
    const g1 = createGear({
      id: 'g1',
      x: cx - 230,
      y: cy + 30,
      teeth: 32,
      material: 'brass',
      isMainspring: true,
      pins: [0],
    });
    const g2 = meshAt(g1, 12, -18, {
      id: 'g2',
      material: 'steel',
    });
    const g2b = createGear({
      id: 'g2b',
      x: g2.x,
      y: g2.y,
      teeth: 24,
      material: 'brass',
      coaxialWith: 'g2',
      pins: [0, Math.PI],
    });
    const g3 = meshAt(g2b, 16, 22, {
      id: 'g3',
      material: 'copper',
      hasHand: true,
      pins: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
    });
    const g4 = meshAt(g3, 12, -28, {
      id: 'g4',
      material: 'silver',
      isEscapement: true,
      pins: [0],
    });
    gears = [g1, g2, g2b, g3, g4];
    bells = [
      bellAt(g2b, 'b1', -95, 'C5'),
      bellAt(g3, 'b2', 95, 'G5'),
      bellAt(g4, 'b3', -20, 'E6'),
    ];
    bpm = 84;
  } else {
    // Blank Movement Plate — wound Mainspring Barrel ready for freehand watchmaking
    const g1 = createGear({
      id: 'g1',
      x: cx - 160,
      y: cy + 10,
      teeth: 24,
      material: 'brass',
      isMainspring: true,
      hasHand: true,
      pins: [0, Math.PI],
    });
    gears = [g1];
    bells = [];
    bpm = 96;
  }

  const solved = solveTrain(gears);
  return {
    preset: key,
    gears,
    bells,
    bpm,
    running: true,
    driverAngle: 0,
    jammed: solved.jammed,
    poweredCount: solved.poweredCount,
  };
}
