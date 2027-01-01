// Cyanotype — Botanical Sun-Print Darkroom Engine (Pure ES Module)
// Models Anna Atkins-style ferric-salt UV photochemistry, translucent botanical
// optical density, solarization, water-wash oxidation, and archival toning.

export const SPECIMENS = [
  {
    id: 'fern',
    name: 'Woodland Fern',
    latin: 'Dryopteris filix-mas',
    opacity: 0.88,
    radius: 0.19,
    aspect: 1.55,
    description: 'Arched rachis with translucent serrated pinnae'
  },
  {
    id: 'ginkgo',
    name: 'Ginkgo Leaf',
    latin: 'Ginkgo biloba',
    opacity: 0.62,
    radius: 0.13,
    aspect: 1.15,
    description: 'Bilobed fan blade with fine dichotomous venation'
  },
  {
    id: 'pine',
    name: 'Winter Pine',
    latin: 'Pinus thunbergii',
    opacity: 0.92,
    radius: 0.17,
    aspect: 1.35,
    description: 'Radiating needle fascicles & closed winter cone'
  },
  {
    id: 'yarrow',
    name: 'Wild Yarrow',
    latin: 'Achillea millefolium',
    opacity: 0.78,
    radius: 0.16,
    aspect: 1.45,
    description: 'Delicate clustered umbel florets on slender stem'
  },
  {
    id: 'kelp',
    name: 'Cape Kelp',
    latin: 'Laminaria saccharina',
    opacity: 0.72,
    radius: 0.21,
    aspect: 1.65,
    description: 'Undulating translucent ribbon frond (Atkins homage)'
  },
  {
    id: 'moth',
    name: 'Moon Moth',
    latin: 'Actias artemis',
    opacity: 0.76,
    radius: 0.14,
    aspect: 1.1,
    description: 'Tailed wings with delicate translucent veins & eyespots'
  },
  {
    id: 'lace',
    name: 'Bobbin Lace',
    latin: 'Textile Medallion',
    opacity: 0.84,
    radius: 0.13,
    aspect: 1.0,
    description: 'Radial Victorian linen threadwork & open apertures'
  },
  {
    id: 'key',
    name: 'Brass Key',
    latin: 'Horological Specimen',
    opacity: 0.99,
    radius: 0.12,
    aspect: 1.5,
    description: 'Solid opaque brass silhouette with ornate bow'
  }
];

export const SPECIMEN_MAP = Object.fromEntries(SPECIMENS.map(s => [s.id, s]));

export const TONES = [
  {
    id: 'prussian',
    name: 'Prussian Blue',
    subtitle: 'Classic Ferric Ferrocyanide',
    paper: [244, 239, 228],
    mid: [42, 108, 164],
    deep: [9, 36, 78],
    highlightTint: [216, 232, 240]
  },
  {
    id: 'tea',
    name: 'Green Tea Tannin',
    subtitle: 'Warm Slate & Parchment',
    paper: [241, 231, 209],
    mid: [58, 92, 114],
    deep: [22, 34, 48],
    highlightTint: [226, 217, 194]
  },
  {
    id: 'sepia',
    name: 'Sepia Ash',
    subtitle: 'Bleached & Coffee-Toned',
    paper: [245, 236, 218],
    mid: [110, 88, 72],
    deep: [40, 31, 26],
    highlightTint: [232, 218, 196]
  },
  {
    id: 'indigo',
    name: 'Midnight Indigo',
    subtitle: 'Deep Winter Exposure',
    paper: [236, 242, 248],
    mid: [30, 74, 138],
    deep: [6, 22, 56],
    highlightTint: [198, 220, 240]
  }
];

export const TONE_MAP = Object.fromEntries(TONES.map(t => [t.id, t]));

export const PLATES = [
  {
    id: 'atkins',
    name: 'Plate I — British Algae',
    latinTitle: 'LAMINARIA & DRYOPTERIS',
    subtitle: 'Homage to Anna Atkins (1843)',
    items: [
      { specimenId: 'kelp', x: 0.36, y: 0.52, scale: 1.15, rotation: -0.22, flipX: false },
      { specimenId: 'fern', x: 0.67, y: 0.48, scale: 1.05, rotation: 0.28, flipX: true },
      { specimenId: 'lace', x: 0.52, y: 0.77, scale: 0.78, rotation: 0.15, flipX: false }
    ]
  },
  {
    id: 'newyear',
    name: 'Plate II — Winter Pine',
    latinTitle: 'PINUS THUNBERGII & GINKGO',
    subtitle: 'New Year Morning Sun-Print',
    items: [
      { specimenId: 'pine', x: 0.38, y: 0.46, scale: 1.15, rotation: -0.35, flipX: false },
      { specimenId: 'ginkgo', x: 0.65, y: 0.38, scale: 1.05, rotation: 0.42, flipX: false },
      { specimenId: 'ginkgo', x: 0.72, y: 0.57, scale: 0.92, rotation: 0.95, flipX: true },
      { specimenId: 'ginkgo', x: 0.57, y: 0.67, scale: 0.85, rotation: -0.55, flipX: false },
      { specimenId: 'key', x: 0.28, y: 0.74, scale: 0.88, rotation: 0.52, flipX: false }
    ]
  },
  {
    id: 'nocturne',
    name: 'Plate III — Moon Moth',
    latinTitle: 'ACTIAS ARTEMIS & ACHILLEA',
    subtitle: 'Cape Kiri Herbarium Specimen',
    items: [
      { specimenId: 'moth', x: 0.50, y: 0.44, scale: 1.22, rotation: -0.04, flipX: false },
      { specimenId: 'yarrow', x: 0.27, y: 0.56, scale: 1.05, rotation: -0.32, flipX: false },
      { specimenId: 'yarrow', x: 0.74, y: 0.58, scale: 1.0, rotation: 0.34, flipX: true },
      { specimenId: 'fern', x: 0.50, y: 0.78, scale: 0.82, rotation: 1.54, flipX: false }
    ]
  },
  {
    id: 'atelier',
    name: 'Plate IV — Night Desk',
    latinTitle: 'HERBARIUM SPECIMINA MIXTA',
    subtitle: 'Pressed Botanical & Brass Study',
    items: [
      { specimenId: 'fern', x: 0.31, y: 0.50, scale: 1.08, rotation: -0.25, flipX: false },
      { specimenId: 'moth', x: 0.62, y: 0.35, scale: 0.95, rotation: 0.18, flipX: false },
      { specimenId: 'ginkgo', x: 0.73, y: 0.65, scale: 1.02, rotation: 0.62, flipX: false },
      { specimenId: 'lace', x: 0.48, y: 0.71, scale: 0.88, rotation: 0.0, flipX: false },
      { specimenId: 'key', x: 0.66, y: 0.76, scale: 0.76, rotation: -0.45, flipX: false }
    ]
  }
];

let nextItemUid = 1;

export function createItem(specimenId, x = 0.5, y = 0.5, scale = 1.0, rotation = 0, flipX = false) {
  if (!SPECIMEN_MAP[specimenId]) {
    throw new Error(`Unknown specimenId: ${specimenId}`);
  }
  return {
    uid: nextItemUid++,
    specimenId,
    x: clamp(x, 0.06, 0.94),
    y: clamp(y, 0.06, 0.94),
    scale: clamp(scale, 0.45, 1.9),
    rotation,
    flipX: Boolean(flipX)
  };
}

export function loadPlate(plateId) {
  const plate = PLATES.find(p => p.id === plateId) || PLATES[0];
  return {
    plate,
    items: plate.items.map(spec =>
      createItem(spec.specimenId, spec.x, spec.y, spec.scale, spec.rotation, spec.flipX)
    )
  };
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpRGB(c1, c2, t) {
  const k = clamp(t, 0, 1);
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k))
  ];
}

// Hit-test placed botanical items in normalized paper coordinates (0..1)
// Returns the top-most matching item or null.
export function hitTestItems(items, px, py) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    const spec = SPECIMEN_MAP[it.specimenId];
    if (!spec) continue;
    const dx = px - it.x;
    const dy = py - it.y;
    const cos = Math.cos(-it.rotation);
    const sin = Math.sin(-it.rotation);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const rx = spec.radius * it.scale;
    const ry = spec.radius * spec.aspect * it.scale;
    if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1.0) {
      return it;
    }
  }
  return null;
}

// Computes the photochemical color at a pixel given:
// - uvDose: 0..1.4 (1.0 = optimal 12-min winter sun exposure)
// - opticalDensity: 0..1 (0 = open sky, 1 = completely opaque brass/stem)
// - stage: 'compose' | 'expose' | 'wash' | 'developed'
// - washProgress: 0..1 (for 'wash' stage)
// - toneId: 'prussian' | 'tea' | 'sepia' | 'indigo'
// - paperGrain: -1..1 subtle cotton rag fiber texture
export function computePhotochemRGB(uvDose, opticalDensity, stage, washProgress = 0, toneId = 'prussian', paperGrain = 0) {
  const tone = TONE_MAP[toneId] || TONE_MAP.prussian;
  const density = clamp(opticalDensity, 0, 1);
  const transmitted = clamp(uvDose, 0, 1.5) * (1 - density * 0.965);

  // Sensitizer color (unexposed ferric ammonium citrate + potassium ferricyanide)
  const rawSensitizer = [215, 208, 122]; // luminous yellow-green
  const midExpose = [122, 146, 134];     // sage-slate
  const deepExpose = [74, 98, 118];      // dusty steel-blue
  const solarized = [126, 132, 126];     // bronze-silver solarization on heavy UV

  let exposedRGB;
  if (transmitted < 0.45) {
    exposedRGB = lerpRGB(rawSensitizer, midExpose, transmitted / 0.45);
  } else if (transmitted < 0.95) {
    exposedRGB = lerpRGB(midExpose, deepExpose, (transmitted - 0.45) / 0.5);
  } else {
    exposedRGB = lerpRGB(deepExpose, solarized, clamp((transmitted - 0.95) / 0.45, 0, 1));
  }

  // Developed Prussian Blue (or toned) curve after water wash
  // Smooth S-curve oxidation: low UV rinses cleanly to rag paper ivory;
  // optimal UV (~0.85..1.15) reaches deep velvety Prussian blue.
  const devStrength = clamp(1 - Math.exp(-3.1 * Math.pow(transmitted, 1.38)), 0, 1);
  let developedRGB;
  if (devStrength < 0.16) {
    developedRGB = lerpRGB(tone.paper, tone.highlightTint, devStrength / 0.16);
  } else if (devStrength < 0.58) {
    developedRGB = lerpRGB(tone.highlightTint, tone.mid, (devStrength - 0.16) / 0.42);
  } else {
    developedRGB = lerpRGB(tone.mid, tone.deep, (devStrength - 0.58) / 0.42);
  }

  let rgb;
  if (stage === 'compose') {
    rgb = rawSensitizer;
  } else if (stage === 'expose') {
    rgb = exposedRGB;
  } else if (stage === 'wash') {
    rgb = lerpRGB(exposedRGB, developedRGB, clamp(washProgress, 0, 1));
  } else {
    rgb = developedRGB;
  }

  const grainDelta = Math.round(paperGrain * 7);
  return [
    clamp(rgb[0] + grainDelta, 0, 255),
    clamp(rgb[1] + grainDelta, 0, 255),
    clamp(rgb[2] + grainDelta, 0, 255)
  ];
}

// Compute a 256-entry RGB LUT for fast Canvas ImageData development
// Maps normalized mask density (0..255, where 0 = open sky, 255 = fully opaque)
// to [r, g, b] for the current uvDose, stage, washProgress, and toneId.
export function buildPhotochemLUT(uvDose, stage, washProgress, toneId) {
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const density = i / 255;
    const [r, g, b] = computePhotochemRGB(uvDose, density, stage, washProgress, toneId, 0);
    lut[i * 3] = r;
    lut[i * 3 + 1] = g;
    lut[i * 3 + 2] = b;
  }
  return lut;
}

// Evaluate composition & exposure readout for the studio HUD
export function evaluateExposureStatus(uvDose) {
  if (uvDose <= 0.02) return { label: 'Unexposed', quality: 'Sensitized paper ready', minutes: 0 };
  const minutes = Math.round(uvDose * 12 * 10) / 10;
  if (uvDose < 0.45) return { label: 'Underexposed', quality: 'Pale sky-blue wash', minutes };
  if (uvDose < 0.80) return { label: 'Developing', quality: 'Soft cyan midtones', minutes };
  if (uvDose <= 1.15) return { label: 'Optimal Sun', quality: 'Deep velvety Prussian blue', minutes };
  return { label: 'Solarized', quality: 'High-contrast silvered shadows', minutes };
}
