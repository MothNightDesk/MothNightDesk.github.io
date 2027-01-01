// Suminagashi — Analytical 2D Incompressible Fluid-Advection Marbling Engine
// Moth's Night Desk · Exhibit No. 40

export const PALETTES = [
  {
    id: 'sumi-pine',
    name: 'Sumi & Pine',
    paper: '#f4efe4',
    bathBg: [244, 239, 228],
    colors: [
      { name: 'Sumi Ink', hex: '#1c2026', rgb: [28, 32, 38] },
      { name: 'Ai Indigo', hex: '#2e4a62', rgb: [46, 74, 98] },
      { name: 'Pine Ash', hex: '#5f7367', rgb: [95, 115, 103] },
      { name: 'Washi Mist', hex: '#e7decb', rgb: [231, 222, 203] },
      { name: 'Vermilion Seal', hex: '#b84233', rgb: [184, 66, 51] }
    ]
  },
  {
    id: 'cape-kiri',
    name: 'Cape Kiri',
    paper: '#f1ede3',
    bathBg: [241, 237, 227],
    colors: [
      { name: 'Midnight Tide', hex: '#182b3a', rgb: [24, 43, 58] },
      { name: 'Sea Glass', hex: '#3e7c7d', rgb: [62, 124, 125] },
      { name: 'Harbour Fog', hex: '#9fb4b2', rgb: [159, 180, 178] },
      { name: 'Lantern Brass', hex: '#c7923e', rgb: [199, 146, 62] },
      { name: 'Warm Cream', hex: '#efe8d8', rgb: [239, 232, 216] }
    ]
  },
  {
    id: 'ebru-tulip',
    name: 'Ebru Tulip',
    paper: '#f6f0e2',
    bathBg: [246, 240, 226],
    colors: [
      { name: 'Lapis Lazuli', hex: '#1f3b6e', rgb: [31, 59, 110] },
      { name: 'Madder Rose', hex: '#a8333a', rgb: [168, 51, 58] },
      { name: 'Ochre Gold', hex: '#d19a3a', rgb: [209, 154, 58] },
      { name: 'Sage Leaf', hex: '#4b6e56', rgb: [75, 110, 86] },
      { name: 'Ivory Bath', hex: '#f2e8d2', rgb: [242, 232, 210] }
    ]
  },
  {
    id: 'peacock-stone',
    name: 'Peacock Stone',
    paper: '#efeae0',
    bathBg: [239, 234, 224],
    colors: [
      { name: 'Deep Prussian', hex: '#15283d', rgb: [21, 40, 61] },
      { name: 'Verdigris', hex: '#2a7b76', rgb: [42, 123, 118] },
      { name: 'Antique Gold', hex: '#c9a048', rgb: [201, 160, 72] },
      { name: 'Damson Plum', hex: '#5b334f', rgb: [91, 51, 79] },
      { name: 'Pearl Shell', hex: '#e5ddd0', rgb: [229, 221, 208] }
    ]
  },
  {
    id: 'sakura-ash',
    name: 'Sakura Ash',
    paper: '#f7f1e9',
    bathBg: [247, 241, 233],
    colors: [
      { name: 'Charcoal Bark', hex: '#2c2627', rgb: [44, 38, 39] },
      { name: 'Sakura Petal', hex: '#c97b84', rgb: [201, 123, 132] },
      { name: 'Smoked Cedar', hex: '#7a5448', rgb: [122, 84, 72] },
      { name: 'Soft Alabaster', hex: '#efe5dc', rgb: [239, 229, 220] },
      { name: 'Copper Leaf', hex: '#b87644', rgb: [184, 118, 68] }
    ]
  }
];

export function getPalette(id) {
  return PALETTES.find(p => p.id === id) || PALETTES[0];
}

// Normalized bath coordinates:
// x in [-aspect/2, +aspect/2], y in [-0.5, +0.5]
// Default aspect = 1.55 (landscape marbling tray)
export const BATH_ASPECT = 1.55;

/**
 * Forward map of a single marbling operation on point (x, y).
 * Used for verification and analytical checks.
 */
export function forwardOp(x, y, op) {
  if (op.type === 'drop') {
    const dx = x - op.x;
    const dy = y - op.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1e-12) return { x: op.x + op.r, y: op.y };
    const s = Math.sqrt(1 + (op.r * op.r) / d2);
    return { x: op.x + dx * s, y: op.y + dy * s };
  }
  if (op.type === 'tine') {
    // Exact incompressible infinite-line tine drag along unit vector (ux, uy)
    const dx = x - op.x;
    const dy = y - op.y;
    const perp = Math.abs(-op.uy * dx + op.ux * dy);
    const shift = op.alpha * Math.exp(-perp / op.lambda);
    return { x: x + op.ux * shift, y: y + op.uy * shift };
  }
  if (op.type === 'comb') {
    // Multi-tine parallel brass comb
    // axis === 'x' means dragging horizontally (tines spaced along y)
    // axis === 'y' means dragging vertically (tines spaced along x)
    if (op.axis === 'x') {
      const k = Math.round((y - op.offset) / op.spacing);
      const d = Math.abs(y - (op.offset + k * op.spacing));
      const shift = op.alpha * Math.exp(-d / op.lambda);
      return { x: x + shift, y };
    } else {
      const k = Math.round((x - op.offset) / op.spacing);
      const d = Math.abs(x - (op.offset + k * op.spacing));
      const shift = op.alpha * Math.exp(-d / op.lambda);
      return { x, y: y + shift };
    }
  }
  if (op.type === 'vortex') {
    const dx = x - op.x;
    const dy = y - op.y;
    const r = Math.hypot(dx, dy);
    const ang = op.angle * Math.exp(-r / op.radius);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return { x: op.x + dx * c - dy * s, y: op.y + dx * s + dy * c };
  }
  if (op.type === 'wave') {
    if (op.axis === 'x') {
      return { x: x + op.amp * Math.sin(op.freq * y + op.phase), y };
    } else {
      return { x, y: y + op.amp * Math.sin(op.freq * x + op.phase) };
    }
  }
  return { x, y };
}

/**
 * Exact inverse map of a single marbling operation.
 * For 'drop', returns { hit: true, colorIdx } if the point landed inside the drop.
 */
export function inverseOp(x, y, op) {
  if (op.type === 'drop') {
    const dx = x - op.x;
    const dy = y - op.y;
    const d2 = dx * dx + dy * dy;
    const r2 = op.r * op.r;
    if (d2 <= r2) {
      return { hit: true, colorIdx: op.colorIdx, rgb: op.rgb || null };
    }
    const s = Math.sqrt(1 - r2 / d2);
    return { hit: false, x: op.x + dx * s, y: op.y + dy * s };
  }
  if (op.type === 'tine') {
    const dx = x - op.x;
    const dy = y - op.y;
    const perp = Math.abs(-op.uy * dx + op.ux * dy);
    const shift = op.alpha * Math.exp(-perp / op.lambda);
    return { hit: false, x: x - op.ux * shift, y: y - op.uy * shift };
  }
  if (op.type === 'comb') {
    if (op.axis === 'x') {
      const k = Math.round((y - op.offset) / op.spacing);
      const d = Math.abs(y - (op.offset + k * op.spacing));
      const shift = op.alpha * Math.exp(-d / op.lambda);
      return { hit: false, x: x - shift, y };
    } else {
      const k = Math.round((x - op.offset) / op.spacing);
      const d = Math.abs(x - (op.offset + k * op.spacing));
      const shift = op.alpha * Math.exp(-d / op.lambda);
      return { hit: false, x, y: y - shift };
    }
  }
  if (op.type === 'vortex') {
    const dx = x - op.x;
    const dy = y - op.y;
    const r = Math.hypot(dx, dy);
    const ang = -op.angle * Math.exp(-r / op.radius);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return { hit: false, x: op.x + dx * c - dy * s, y: op.y + dx * s + dy * c };
  }
  if (op.type === 'wave') {
    if (op.axis === 'x') {
      return { hit: false, x: x - op.amp * Math.sin(op.freq * y + op.phase), y };
    } else {
      return { hit: false, x, y: y - op.amp * Math.sin(op.freq * x + op.phase) };
    }
  }
  return { hit: false, x, y };
}

/**
 * Evaluate the pigment color at normalized bath coordinate (x, y)
 * by walking ops[] in reverse with exact analytical inverses.
 */
export function sampleBath(x, y, ops, palette) {
  let px = x;
  let py = y;
  for (let i = ops.length - 1; i >= 0; i--) {
    const op = ops[i];
    const t = op.type;
    if (t === 'drop') {
      const dx = px - op.x;
      const dy = py - op.y;
      const d2 = dx * dx + dy * dy;
      const r2 = op.r * op.r;
      if (d2 <= r2) {
        if (op.rgb) return op.rgb;
        const c = palette.colors[op.colorIdx % palette.colors.length];
        return c.rgb;
      }
      const s = Math.sqrt(1 - r2 / d2);
      px = op.x + dx * s;
      py = op.y + dy * s;
    } else if (t === 'tine') {
      const dx = px - op.x;
      const dy = py - op.y;
      const perp = Math.abs(-op.uy * dx + op.ux * dy);
      const shift = op.alpha * Math.exp(-perp / op.lambda);
      px -= op.ux * shift;
      py -= op.uy * shift;
    } else if (t === 'comb') {
      if (op.axis === 'x') {
        const k = Math.round((py - op.offset) / op.spacing);
        const d = Math.abs(py - (op.offset + k * op.spacing));
        px -= op.alpha * Math.exp(-d / op.lambda);
      } else {
        const k = Math.round((px - op.offset) / op.spacing);
        const d = Math.abs(px - (op.offset + k * op.spacing));
        py -= op.alpha * Math.exp(-d / op.lambda);
      }
    } else if (t === 'vortex') {
      const dx = px - op.x;
      const dy = py - op.y;
      const r = Math.hypot(dx, dy);
      const ang = -op.angle * Math.exp(-r / op.radius);
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      px = op.x + dx * c - dy * s;
      py = op.y + dx * s + dy * c;
    } else if (t === 'wave') {
      if (op.axis === 'x') {
        px -= op.amp * Math.sin(op.freq * py + op.phase);
      } else {
        py -= op.amp * Math.sin(op.freq * px + op.phase);
      }
    }
  }
  return palette.bathBg;
}

/**
 * Render ops[] into an RGBA Uint8ClampedArray of size width x height.
 * Includes optional subtle kozo washi paper fiber texture when paperGrain > 0.
 */
export function renderBathBuffer(data, width, height, ops, palette, options = {}) {
  const aspect = options.aspect || BATH_ASPECT;
  const paperGrain = options.paperGrain ?? 0.0;
  const bg = palette.bathBg;
  const colors = palette.colors.map(c => c.rgb);
  const nOps = ops.length;

  // Pre-pack op arrays for hot inner loop performance
  const types = new Uint8Array(nOps); // 0=drop, 1=tine, 2=combX, 3=combY, 4=vortex, 5=waveX, 6=waveY
  const p0 = new Float64Array(nOps);
  const p1 = new Float64Array(nOps);
  const p2 = new Float64Array(nOps);
  const p3 = new Float64Array(nOps);
  const p4 = new Float64Array(nOps);
  const opR = new Uint8Array(nOps);
  const opG = new Uint8Array(nOps);
  const opB = new Uint8Array(nOps);

  for (let i = 0; i < nOps; i++) {
    const op = ops[i];
    if (op.type === 'drop') {
      types[i] = 0;
      p0[i] = op.x;
      p1[i] = op.y;
      p2[i] = op.r * op.r;
      const rgb = op.rgb || colors[op.colorIdx % colors.length];
      opR[i] = rgb[0];
      opG[i] = rgb[1];
      opB[i] = rgb[2];
    } else if (op.type === 'tine') {
      types[i] = 1;
      p0[i] = op.x;
      p1[i] = op.y;
      p2[i] = op.ux;
      p3[i] = op.uy;
      p4[i] = op.alpha;
      // Store invLambda in opR? No, use a separate array
    } else if (op.type === 'comb') {
      types[i] = op.axis === 'x' ? 2 : 3;
      p0[i] = op.offset;
      p1[i] = op.spacing;
      p2[i] = op.alpha;
      p3[i] = 1 / op.lambda;
    } else if (op.type === 'vortex') {
      types[i] = 4;
      p0[i] = op.x;
      p1[i] = op.y;
      p2[i] = -op.angle;
      p3[i] = 1 / op.radius;
    } else if (op.type === 'wave') {
      types[i] = op.axis === 'x' ? 5 : 6;
      p0[i] = op.amp;
      p1[i] = op.freq;
      p2[i] = op.phase;
    }
  }
  const p5 = new Float64Array(nOps);
  for (let i = 0; i < nOps; i++) {
    if (ops[i].type === 'tine') p5[i] = 1 / ops[i].lambda;
  }

  const invW = aspect / width;
  const invH = 1.0 / height;
  const halfA = aspect * 0.5;

  let idx = 0;
  for (let j = 0; j < height; j++) {
    const baseY = (j + 0.5) * invH - 0.5;
    for (let i = 0; i < width; i++) {
      let px = (i + 0.5) * invW - halfA;
      let py = baseY;
      let r = bg[0], g = bg[1], b = bg[2];

      for (let k = nOps - 1; k >= 0; k--) {
        const t = types[k];
        if (t === 0) {
          const dx = px - p0[k];
          const dy = py - p1[k];
          const d2 = dx * dx + dy * dy;
          const r2 = p2[k];
          if (d2 <= r2) {
            r = opR[k];
            g = opG[k];
            b = opB[k];
            break;
          }
          const s = Math.sqrt(1 - r2 / d2);
          px = p0[k] + dx * s;
          py = p1[k] + dy * s;
        } else if (t === 1) {
          const dx = px - p0[k];
          const dy = py - p1[k];
          const ux = p2[k];
          const uy = p3[k];
          const perp = Math.abs(-uy * dx + ux * dy);
          const shift = p4[k] * Math.exp(-perp * p5[k]);
          px -= ux * shift;
          py -= uy * shift;
        } else if (t === 2) {
          const spacing = p1[k];
          const off = p0[k];
          const m = Math.round((py - off) / spacing);
          const d = Math.abs(py - (off + m * spacing));
          px -= p2[k] * Math.exp(-d * p3[k]);
        } else if (t === 3) {
          const spacing = p1[k];
          const off = p0[k];
          const m = Math.round((px - off) / spacing);
          const d = Math.abs(px - (off + m * spacing));
          py -= p2[k] * Math.exp(-d * p3[k]);
        } else if (t === 4) {
          const dx = px - p0[k];
          const dy = py - p1[k];
          const rad = Math.hypot(dx, dy);
          const ang = p2[k] * Math.exp(-rad * p3[k]);
          const cs = Math.cos(ang);
          const sn = Math.sin(ang);
          px = p0[k] + dx * cs - dy * sn;
          py = p1[k] + dx * sn + dy * cs;
        } else if (t === 5) {
          px -= p0[k] * Math.sin(p1[k] * py + p2[k]);
        } else if (t === 6) {
          py -= p0[k] * Math.sin(p1[k] * px + p2[k]);
        }
      }

      if (paperGrain > 0) {
        // Deterministic handmade kozo paper fiber grain
        const h1 = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
        const n1 = (h1 - Math.floor(h1)) - 0.5;
        const fiber = Math.sin(i * 0.19 + Math.sin(j * 0.08) * 2.5) * 0.5;
        const delta = (n1 * 14 + fiber * 5) * paperGrain;
        r = Math.max(0, Math.min(255, r + delta));
        g = Math.max(0, Math.min(255, g + delta * 0.96));
        b = Math.max(0, Math.min(255, b + delta * 0.88));
      }

      data[idx++] = r;
      data[idx++] = g;
      data[idx++] = b;
      data[idx++] = 255;
    }
  }
}

/**
 * Helper to create a concentric suminagashi ring stack at (x, y)
 */
export function makeConcentricRings(x, y, count, baseR, colorIndices) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      type: 'drop',
      x,
      y,
      r: baseR * (0.92 + 0.14 * ((i % 3) === 0 ? 1 : 0.7)),
      colorIdx: colorIndices[i % colorIndices.length]
    });
  }
  return out;
}

export const PRESETS = [
  {
    id: 'kiri-tide',
    name: 'Kiri Tide',
    paletteId: 'cape-kiri',
    caption: 'Concentric tidal rings swept by a gentle harbour breeze & twin eddies',
    build() {
      const ops = [];
      // Three concentric clusters across the tray
      ops.push(...makeConcentricRings(-0.34, -0.06, 12, 0.072, [0, 4, 1, 2, 3, 4]));
      ops.push(...makeConcentricRings(0.28, 0.08, 12, 0.074, [1, 4, 0, 3, 2, 4]));
      ops.push(...makeConcentricRings(0.02, -0.18, 9, 0.058, [0, 2, 4, 3]));
      ops.push(...makeConcentricRings(-0.08, 0.24, 8, 0.055, [3, 0, 4, 1]));
      // Gentle breath ripples
      ops.push({ type: 'wave', axis: 'x', amp: 0.065, freq: 9.2, phase: 0.4 });
      ops.push({ type: 'wave', axis: 'y', amp: 0.038, freq: 6.4, phase: 1.1 });
      // Fine brass comb pass
      ops.push({ type: 'comb', axis: 'x', spacing: 0.135, offset: 0.02, alpha: 0.14, lambda: 0.045 });
      // Twin counter-rotating vortices
      ops.push({ type: 'vortex', x: -0.22, y: 0.02, angle: 1.85, radius: 0.21 });
      ops.push({ type: 'vortex', x: 0.26, y: -0.04, angle: -1.65, radius: 0.22 });
      return ops;
    }
  },
  {
    id: 'classic-suminagashi',
    name: 'Classic Suminagashi',
    paletteId: 'sumi-pine',
    caption: 'Alternating sumi & pine-ash tree rings stirred only by a soft breath',
    build() {
      const ops = [];
      ops.push(...makeConcentricRings(-0.26, 0.02, 16, 0.068, [0, 3, 1, 3, 2, 3]));
      ops.push(...makeConcentricRings(0.26, -0.02, 16, 0.068, [0, 3, 2, 3, 1, 3]));
      ops.push(...makeConcentricRings(0.0, 0.0, 10, 0.052, [4, 3, 0, 3, 1, 3]));
      // Soft air-current ripples (fukigashi)
      ops.push({ type: 'wave', axis: 'x', amp: 0.052, freq: 11.5, phase: 0.2 });
      ops.push({ type: 'wave', axis: 'y', amp: 0.042, freq: 8.5, phase: 2.0 });
      ops.push({ type: 'tine', x: 0, y: 0, ux: 0.94, uy: 0.34, alpha: 0.13, lambda: 0.08 });
      return ops;
    }
  },
  {
    id: 'nonpareil-comb',
    name: 'Nonpareil Comb',
    paletteId: 'ebru-tulip',
    caption: 'Layered Ottoman pigments raked through alternating fine brass combs',
    build() {
      const ops = [];
      const cols = [-0.52, -0.26, 0.0, 0.26, 0.52];
      const rows = [-0.26, 0.0, 0.26];
      let c = 0;
      for (const rx of cols) {
        for (const ry of rows) {
          ops.push({ type: 'drop', x: rx, y: ry, r: 0.095, colorIdx: c % 5 });
          ops.push({ type: 'drop', x: rx + 0.03, y: ry - 0.02, r: 0.062, colorIdx: (c + 2) % 5 });
          c++;
        }
      }
      // Gelgit (back-and-forth) vertical & horizontal combs
      ops.push({ type: 'comb', axis: 'y', spacing: 0.14, offset: 0.0, alpha: 0.22, lambda: 0.05 });
      ops.push({ type: 'comb', axis: 'y', spacing: 0.14, offset: 0.07, alpha: -0.22, lambda: 0.05 });
      ops.push({ type: 'comb', axis: 'x', spacing: 0.072, offset: 0.0, alpha: 0.19, lambda: 0.026 });
      ops.push({ type: 'comb', axis: 'x', spacing: 0.072, offset: 0.036, alpha: -0.15, lambda: 0.024 });
      return ops;
    }
  },
  {
    id: 'peacock-bouquet',
    name: 'Peacock Bouquet',
    paletteId: 'peacock-stone',
    caption: 'Chevron combed plumes curled into iridescent peacock medallions',
    build() {
      const ops = [];
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        const rx = Math.cos(ang) * (0.28 + (i % 3) * 0.12);
        const ry = Math.sin(ang) * (0.18 + (i % 2) * 0.1);
        ops.push({ type: 'drop', x: rx, y: ry, r: 0.088, colorIdx: i % 5 });
      }
      ops.push(...makeConcentricRings(0, 0, 10, 0.066, [0, 2, 1, 4, 3]));
      ops.push({ type: 'comb', axis: 'x', spacing: 0.11, offset: 0.0, alpha: 0.24, lambda: 0.04 });
      ops.push({ type: 'comb', axis: 'x', spacing: 0.11, offset: 0.055, alpha: -0.24, lambda: 0.04 });
      ops.push({ type: 'comb', axis: 'y', spacing: 0.18, offset: 0.0, alpha: 0.18, lambda: 0.06 });
      ops.push({ type: 'vortex', x: -0.32, y: 0.0, angle: 2.1, radius: 0.17 });
      ops.push({ type: 'vortex', x: 0.0, y: 0.0, angle: -2.3, radius: 0.19 });
      ops.push({ type: 'vortex', x: 0.32, y: 0.0, angle: 2.1, radius: 0.17 });
      return ops;
    }
  },
  {
    id: 'sakura-drift',
    name: 'Sakura Drift',
    paletteId: 'sakura-ash',
    caption: 'Blossom-rose & smoked-cedar ink drifting across a still spring pond',
    build() {
      const ops = [];
      ops.push(...makeConcentricRings(-0.38, -0.14, 10, 0.065, [1, 3, 0, 4, 2]));
      ops.push(...makeConcentricRings(0.05, 0.12, 12, 0.070, [1, 3, 4, 0, 3]));
      ops.push(...makeConcentricRings(0.42, -0.08, 10, 0.064, [2, 3, 1, 0, 4]));
      ops.push({ type: 'wave', axis: 'y', amp: 0.07, freq: 5.5, phase: 0.7 });
      ops.push({ type: 'tine', x: 0, y: -0.15, ux: 0.98, uy: 0.18, alpha: 0.22, lambda: 0.09 });
      ops.push({ type: 'tine', x: 0, y: 0.16, ux: -0.97, uy: 0.22, alpha: 0.20, lambda: 0.09 });
      ops.push({ type: 'vortex', x: -0.12, y: -0.02, angle: 1.5, radius: 0.24 });
      return ops;
    }
  },
  {
    id: 'blank-bath',
    name: 'Still Water Bath',
    paletteId: 'sumi-pine',
    caption: 'Unblemished water bath — click to drop ink, drag with stylus or comb',
    build() {
      return [];
    }
  }
];

export function getPreset(id) {
  return PRESETS.find(p => p.id === id) || PRESETS[0];
}
