// Vitrail — Gothic Rose Window Tracery & Glass Pane Engine
// Pure deterministic ES module generating radial rose-window geometries,
// symmetry orbits, mouth-blown glass palettes, and point-in-polygon hit testing.

export const GLASS_PALETTE = [
  { id: 'cobalt',    name: 'Chartres Cobalt',  hex: '#1c4fb8', glow: '#4e8dff', dark: '#0c235c', note: 261.63 }, // C4
  { id: 'ruby',      name: 'Ruby Flash',       hex: '#b81d2c', glow: '#ff5263', dark: '#5c0a12', note: 293.66 }, // D4
  { id: 'amber',     name: 'Gold Amber',       hex: '#d9931a', glow: '#ffd65c', dark: '#704505', note: 329.63 }, // E4
  { id: 'emerald',   name: 'Emerald Viridian', hex: '#1c8a56', glow: '#4ce098', dark: '#0a4026', note: 349.23 }, // F4
  { id: 'amethyst',  name: 'Amethyst Plum',    hex: '#6d2e99', glow: '#b86ef0', dark: '#34114d', note: 392.00 }, // G4
  { id: 'rose',      name: 'Rose Madder',      hex: '#c94978', glow: '#ff8fb8', dark: '#631c36', note: 440.00 }, // A4
  { id: 'turquoise', name: 'Turquoise Sea',    hex: '#1a8fa6', glow: '#5be3f5', dark: '#09434f', note: 493.88 }, // B4
  { id: 'topaz',     name: 'Smoky Topaz',      hex: '#9e6234', glow: '#e09a60', dark: '#4d2b12', note: 523.25 }, // C5
  { id: 'ivory',     name: 'Ivory Clear',      hex: '#e6dec8', glow: '#fff9e6', dark: '#8c8470', note: 587.33 }, // D5
  { id: 'lead',      name: 'Onyx Lead',        hex: '#222026', glow: '#3c3944', dark: '#111014', note: 196.00 }, // G3
];

export const GLASS_BY_ID = Object.fromEntries(GLASS_PALETTE.map((g) => [g.id, g]));

export const ROSETTES = {
  chartres12: {
    id: 'chartres12',
    name: 'Chartres XII',
    petals: 12,
    rings: [
      { r0: 0.00, r1: 0.16, style: 'oculus' },
      { r0: 0.16, r1: 0.42, style: 'lancet' },
      { r0: 0.42, r1: 0.68, style: 'diamond' },
      { r0: 0.68, r1: 0.90, style: 'medallion' },
      { r0: 0.90, r1: 1.00, style: 'spandrel' },
    ],
  },
  notredame16: {
    id: 'notredame16',
    name: 'Notre-Dame XVI',
    petals: 16,
    rings: [
      { r0: 0.00, r1: 0.14, style: 'oculus' },
      { r0: 0.14, r1: 0.38, style: 'lancet' },
      { r0: 0.38, r1: 0.64, style: 'trefoil' },
      { r0: 0.64, r1: 0.88, style: 'lancet' },
      { r0: 0.88, r1: 1.00, style: 'spandrel' },
    ],
  },
  saintechapelle8: {
    id: 'saintechapelle8',
    name: 'Sainte-Chapelle VIII',
    petals: 8,
    rings: [
      { r0: 0.00, r1: 0.18, style: 'oculus' },
      { r0: 0.18, r1: 0.46, style: 'diamond' },
      { r0: 0.46, r1: 0.74, style: 'medallion' },
      { r0: 0.74, r1: 1.00, style: 'trefoil' },
    ],
  },
};

// Build normalized unit-circle polygons (radius 1.0 centered at 0,0) for a rosette
export function buildRosette(rosetteId = 'chartres12') {
  const spec = ROSETTES[rosetteId] || ROSETTES.chartres12;
  const N = spec.petals;
  const dTheta = (Math.PI * 2) / N;
  const panes = [];
  let idCounter = 1;

  for (let ringIdx = 0; ringIdx < spec.rings.length; ringIdx++) {
    const ring = spec.rings[ringIdx];
    const { r0, r1, style } = ring;

    if (style === 'oculus') {
      // Single central jewel polygon (24-gon)
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        pts.push([Math.cos(a) * r1, Math.sin(a) * r1]);
      }
      panes.push({
        id: idCounter++,
        ringIdx,
        sectorIdx: 0,
        subIdx: 0,
        isCenter: true,
        cx: 0,
        cy: 0,
        pts,
        colorId: 'amber',
      });
      continue;
    }

    for (let s = 0; s < N; s++) {
      const a0 = -Math.PI / 2 + s * dTheta;
      const a1 = a0 + dTheta;
      const am = (a0 + a1) * 0.5;
      const rm = (r0 + r1) * 0.5;

      if (style === 'lancet') {
        // Pointed Gothic arch petal + two subtle side spandrels? Keep crisp single pointed petal
        const pts = [
          [Math.cos(a0) * r0, Math.sin(a0) * r0],
          [Math.cos(a0 + dTheta * 0.08) * (r0 + (r1 - r0) * 0.65), Math.sin(a0 + dTheta * 0.08) * (r0 + (r1 - r0) * 0.65)],
          [Math.cos(am) * r1, Math.sin(am) * r1],
          [Math.cos(a1 - dTheta * 0.08) * (r0 + (r1 - r0) * 0.65), Math.sin(a1 - dTheta * 0.08) * (r0 + (r1 - r0) * 0.65)],
          [Math.cos(a1) * r0, Math.sin(a1) * r0],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 0, pts));

        // Upper-right interstitial kite between adjacent lancets
        const nextA0 = a1;
        const kitePts = [
          [Math.cos(a1 - dTheta * 0.08) * (r0 + (r1 - r0) * 0.65), Math.sin(a1 - dTheta * 0.08) * (r0 + (r1 - r0) * 0.65)],
          [Math.cos(am) * r1, Math.sin(am) * r1],
          [Math.cos(nextA0) * r1, Math.sin(nextA0) * r1],
          [Math.cos(nextA0 + dTheta * 0.08) * (r0 + (r1 - r0) * 0.65), Math.sin(nextA0 + dTheta * 0.08) * (r0 + (r1 - r0) * 0.65)],
          [Math.cos(nextA0) * r0, Math.sin(nextA0) * r0],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 1, kitePts));
      } else if (style === 'diamond') {
        // Faceted lozenge + two flanking triangles
        const loz = [
          [Math.cos(am) * r0, Math.sin(am) * r0],
          [Math.cos(a0) * rm, Math.sin(a0) * rm],
          [Math.cos(am) * r1, Math.sin(am) * r1],
          [Math.cos(a1) * rm, Math.sin(a1) * rm],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 0, loz));

        const triA = [
          [Math.cos(a0) * r0, Math.sin(a0) * r0],
          [Math.cos(am) * r0, Math.sin(am) * r0],
          [Math.cos(a0) * rm, Math.sin(a0) * rm],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 1, triA));

        const triB = [
          [Math.cos(a0) * rm, Math.sin(a0) * rm],
          [Math.cos(a0) * r1, Math.sin(a0) * r1],
          [Math.cos(am) * r1, Math.sin(am) * r1],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 2, triB));
      } else if (style === 'medallion') {
        // Circular jewel medallion inside each sector + outer frame arc
        const medR = Math.min((r1 - r0) * 0.44, rm * Math.sin(dTheta * 0.44));
        const mcx = Math.cos(am) * rm;
        const mcy = Math.sin(am) * rm;
        const medPts = [];
        for (let k = 0; k < 12; k++) {
          const ka = (k / 12) * Math.PI * 2;
          medPts.push([mcx + Math.cos(ka) * medR, mcy + Math.sin(ka) * medR]);
        }
        // Background sector wedge (drawn first so medallion sits on top)
        const wedge = [
          [Math.cos(a0) * r0, Math.sin(a0) * r0],
          [Math.cos(a0) * r1, Math.sin(a0) * r1],
          [Math.cos(am) * r1, Math.sin(am) * r1],
          [Math.cos(a1) * r1, Math.sin(a1) * r1],
          [Math.cos(a1) * r0, Math.sin(a1) * r0],
          [Math.cos(am) * r0, Math.sin(am) * r0],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 0, wedge));
        panes.push(makePane(idCounter++, ringIdx, s, 1, medPts));
      } else if (style === 'trefoil') {
        // Split arch: left & right curved lancet halves
        const left = [
          [Math.cos(a0) * r0, Math.sin(a0) * r0],
          [Math.cos(a0) * r1, Math.sin(a0) * r1],
          [Math.cos(am) * r1, Math.sin(am) * r1],
          [Math.cos(am) * r0, Math.sin(am) * r0],
        ];
        const right = [
          [Math.cos(am) * r0, Math.sin(am) * r0],
          [Math.cos(am) * r1, Math.sin(am) * r1],
          [Math.cos(a1) * r1, Math.sin(a1) * r1],
          [Math.cos(a1) * r0, Math.sin(a1) * r0],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 0, left));
        panes.push(makePane(idCounter++, ringIdx, s, 1, right));
      } else {
        // Outer spandrel rim arc
        const rim = [
          [Math.cos(a0) * r0, Math.sin(a0) * r0],
          [Math.cos(a0) * r1, Math.sin(a0) * r1],
          [Math.cos(am) * (r1 + 0.012), Math.sin(am) * (r1 + 0.012)],
          [Math.cos(a1) * r1, Math.sin(a1) * r1],
          [Math.cos(a1) * r0, Math.sin(a1) * r0],
        ];
        panes.push(makePane(idCounter++, ringIdx, s, 0, rim));
      }
    }
  }

  return { rosetteId: spec.id, petals: N, panes };
}

function makePane(id, ringIdx, sectorIdx, subIdx, pts) {
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x; cy += y; }
  cx /= pts.length;
  cy /= pts.length;
  return { id, ringIdx, sectorIdx, subIdx, isCenter: false, cx, cy, pts, colorId: 'cobalt' };
}

export function applyPreset(windowData, presetId = 'chartres') {
  const presets = {
    chartres: [
      ['amber'],
      ['ruby', 'cobalt'],
      ['cobalt', 'amber', 'emerald'],
      ['cobalt', 'ruby'],
      ['amber'],
    ],
    vespers: [
      ['ivory'],
      ['rose', 'amethyst'],
      ['amber', 'ruby', 'topaz'],
      ['amethyst', 'amber'],
      ['ruby'],
    ],
    conservatory: [
      ['amber'],
      ['emerald', 'turquoise'],
      ['turquoise', 'ivory', 'emerald'],
      ['cobalt', 'amber'],
      ['emerald'],
    ],
  };
  const scheme = presets[presetId] || presets.chartres;
  for (const p of windowData.panes) {
    const ringColors = scheme[p.ringIdx % scheme.length];
    p.colorId = ringColors[p.subIdx % ringColors.length];
  }
  return windowData;
}

// Point-in-polygon ray casting
export function pointInPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Hit-test from top-most pane down (so medallions win over their backing wedge)
export function hitTestPane(windowData, nx, ny) {
  for (let i = windowData.panes.length - 1; i >= 0; i--) {
    if (pointInPoly(nx, ny, windowData.panes[i].pts)) {
      return windowData.panes[i];
    }
  }
  return null;
}

// Paint a pane + its radial symmetry orbit (mode: 'full' | 'half' | 'single')
export function paintPaneWithSymmetry(windowData, targetPane, colorId, symmetryMode = 'full') {
  const changed = [];
  if (targetPane.isCenter || symmetryMode === 'single') {
    targetPane.colorId = colorId;
    changed.push(targetPane);
    return changed;
  }
  const N = windowData.petals;
  const step = symmetryMode === 'half' ? 2 : 1;
  for (const p of windowData.panes) {
    if (p.ringIdx === targetPane.ringIdx && p.subIdx === targetPane.subIdx) {
      if (step === 1 || (p.sectorIdx % 2 === targetPane.sectorIdx % 2)) {
        p.colorId = colorId;
        changed.push(p);
      }
    }
  }
  return changed;
}
