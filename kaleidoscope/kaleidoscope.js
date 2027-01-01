// kaleidoscope.js — Pure dihedral symmetry (D_n) optics & tumbling sea-glass chamber physics
// Exhibit No. 44 — Kaleidoscope (Moth's Night Desk, Cape Kiri)

export const SYMMETRY_ORDERS = [3, 4, 5, 6, 8, 12]; // D_n (2n mirror sectors)

export const COLLECTIONS = [
  {
    id: 'kiri-seaglass',
    name: 'Cape Kiri Sea-Glass',
    subtitle: 'Tumbled cobalt, seafoam, honey amber & brass filigree from the south cove',
    backdrop: '#091018',
    rimGlow: 'rgba(130, 214, 218, 0.18)',
    palette: ['#4dc4c0', '#2b6cb0', '#e6a64c', '#f2e8cf', '#7fd8be', '#d4ae6c', '#1e4e79'],
    shapes: ['gem', 'shard', 'bead', 'ring', 'petal', 'star'],
  },
  {
    id: 'cathedral-glass',
    name: 'Cathedral Stained Glass',
    subtitle: 'Mouth-blown Chartres ruby, cobalt sapphire, emerald & antique gold',
    backdrop: '#0b0812',
    rimGlow: 'rgba(232, 182, 86, 0.2)',
    palette: ['#c82d46', '#2155b8', '#1e8a5c', '#eab642', '#7c38a6', '#f4d98e', '#d95b2b'],
    shapes: ['gem', 'shard', 'star', 'ring', 'gem', 'petal'],
  },
  {
    id: 'amber-moth',
    name: 'Amber & Moth Wing',
    subtitle: 'Warm Baltic amber, celadon moth scales, ivory pearl & copper wire',
    backdrop: '#120c08',
    rimGlow: 'rgba(224, 170, 92, 0.2)',
    palette: ['#d98c2b', '#8ab8a8', '#f0dec0', '#b85a2a', '#e8c468', '#5c8578', '#c89d54'],
    shapes: ['petal', 'bead', 'ring', 'gem', 'shard', 'star'],
  },
  {
    id: 'winter-prism',
    name: 'Winter Frost & Prism',
    subtitle: 'Glacial quartz, silver filigree stars & clear ice prisms at 3:00 AM',
    backdrop: '#08101c',
    rimGlow: 'rgba(176, 224, 255, 0.22)',
    palette: ['#a8dcff', '#e8f5ff', '#4b86c6', '#c5d6ea', '#74b8e8', '#ffffff', '#2d558c'],
    shapes: ['star', 'gem', 'shard', 'ring', 'bead', 'star'],
  },
  {
    id: 'sakura-lacquer',
    name: 'Sakura & Lacquer',
    subtitle: 'Translucent cherry blossom glass, vermilion urushi & beaten gold leaf',
    backdrop: '#14090c',
    rimGlow: 'rgba(244, 168, 186, 0.2)',
    palette: ['#f2a6b8', '#d43d32', '#e8be5a', '#fbe4ea', '#b8293d', '#f5d08a', '#e07a94'],
    shapes: ['petal', 'petal', 'bead', 'star', 'ring', 'gem'],
  },
  {
    id: 'botanical-glass',
    name: 'Pressed Botanicals',
    subtitle: 'Fern fronds, marigold petals, wild violet & translucent quartz beads',
    backdrop: '#09120c',
    rimGlow: 'rgba(154, 212, 134, 0.18)',
    palette: ['#5ea85a', '#e6a82e', '#8858b2', '#b8d97c', '#e8d8a0', '#3d7a48', '#d4743b'],
    shapes: ['petal', 'petal', 'bead', 'gem', 'ring', 'shard'],
  },
];

// Deterministic PRNG (mulberry32) so every collection starts in a gorgeous balanced jewel state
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

// Exact Dihedral Group D_n fundamental wedge folding:
// Maps any point (x, y) into the fundamental mirror sector phi in [0, pi/n]
// Returns { r, phi, sector, reflected } where reflected is true for odd sectors.
export function foldToDihedralWedge(x, y, n) {
  const r = Math.hypot(x, y);
  let theta = Math.atan2(y, x);
  if (theta < 0) theta += Math.PI * 2;
  const wedgeAngle = Math.PI / n;
  const sector = Math.floor(theta / wedgeAngle);
  let local = theta - sector * wedgeAngle;
  const reflected = (sector & 1) === 1;
  if (reflected) {
    local = wedgeAngle - local;
  }
  return { r, phi: local, sector, reflected };
}

// Mirror angle in degrees for a two-mirror Brewster kaleidoscope of order n
export function mirrorAngleDegrees(n) {
  return 180 / n;
}

// Tumbling object-cell chamber simulation in normalized unit circle (radius = 1.0)
export class ObjectChamber {
  constructor(collection, count = 34, seed = 4401) {
    this.collection = collection;
    this.pieces = [];
    this.chamberRadius = 0.94;
    this.barrelAngle = 0; // radians
    this.angularVelocity = 0;
    this.reset(collection, count, seed);
  }

  reset(collection, count = 34, seed = 4401) {
    this.collection = collection;
    const rng = mulberry32(seed);
    this.pieces = [];
    for (let i = 0; i < count; i++) {
      // Distribute nicely inside the circular cell (concentrated slightly toward center-mid)
      const angle = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 0.78;
      const radius = 0.055 + rng() * 0.095;
      const color = collection.palette[Math.floor(rng() * collection.palette.length)];
      const shape = collection.shapes[Math.floor(rng() * collection.shapes.length)];
      this.pieces.push({
        id: i,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        vx: (rng() - 0.5) * 0.12,
        vy: (rng() - 0.5) * 0.12,
        rot: rng() * Math.PI * 2,
        vrot: (rng() - 0.5) * 0.8,
        radius,
        aspect: 0.65 + rng() * 0.7,
        alpha: 0.56 + rng() * 0.34,
        color,
        shape,
      });
    }
  }

  // Gentle tactile shake of the brass kaleidoscope tube
  shake(strength = 1.35) {
    for (const p of this.pieces) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * strength;
      p.vx += Math.cos(a) * spd;
      p.vy += Math.sin(a) * spd;
      p.vrot += (Math.random() - 0.5) * 6.0;
    }
  }

  // Step 2D glass-bead physics inside the rotating circular barrel
  // Returns total collision impulse (for gentle procedural glass-clink WebAudio)
  step(dtSec, gravityStrength = 0.85, dBarrelAngle = 0) {
    const dt = Math.min(0.04, Math.max(0.001, dtSec));
    this.barrelAngle += dBarrelAngle;

    // Gravity in the chamber's local frame rotates opposite to barrelAngle!
    // World "down" is +y -> in chamber frame rotated by barrelAngle:
    const gx = Math.sin(this.barrelAngle) * gravityStrength;
    const gy = Math.cos(this.barrelAngle) * gravityStrength;

    let collisionEnergy = 0;
    const drag = Math.exp(-1.85 * dt);
    const rotDrag = Math.exp(-2.1 * dt);

    for (const p of this.pieces) {
      // Slight tangential tumble kick when rotating barrel quickly
      p.vx += (gx - p.y * dBarrelAngle * 1.4) * dt;
      p.vy += (gy + p.x * dBarrelAngle * 1.4) * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vrot *= rotDrag;
      p.rot += p.vrot * dt;

      // Circular brass chamber wall constraint
      const maxR = this.chamberRadius - p.radius * 0.72;
      const dist = Math.hypot(p.x, p.y);
      if (dist > maxR && dist > 1e-6) {
        const nx = p.x / dist;
        const ny = p.y / dist;
        p.x = nx * maxR;
        p.y = ny * maxR;
        const vn = p.vx * nx + p.vy * ny;
        if (vn > 0) {
          p.vx -= 1.42 * vn * nx;
          p.vy -= 1.42 * vn * ny;
          p.vrot += (p.vx * -ny + p.vy * nx) * 0.45;
          collisionEnergy += vn;
        }
      }
    }

    // Soft glass-on-glass elastic collisions (allowing slight translucent overlap like real depth layers)
    const n = this.pieces.length;
    for (let i = 0; i < n; i++) {
      const a = this.pieces[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.pieces[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.radius + b.radius) * 0.68;
        const d2 = dx * dx + dy * dy;
        if (d2 < minDist * minDist && d2 > 1e-8) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const overlap = (minDist - d) * 0.42;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relN = rvx * nx + rvy * ny;
          if (relN < 0) {
            const imp = -relN * 0.38;
            a.vx -= imp * nx;
            a.vy -= imp * ny;
            b.vx += imp * nx;
            b.vy += imp * ny;
            collisionEnergy += Math.abs(relN) * 0.5;
          }
        }
      }
    }

    return collisionEnergy;
  }
}
