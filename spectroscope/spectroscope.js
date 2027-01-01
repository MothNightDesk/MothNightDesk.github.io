/**
 * Spectroscope — Bunsen & Kirchhoff (1859) Flint-Glass Prism Optical Engine
 * Pure ES module (no DOM dependencies) implementing:
 *  - Cauchy dispersion n(λ) = A + B / λ² for SF11 Flint, BK7 Crown, and Fused Quartz
 *  - Exact 60° equilateral prism Snell's-Law ray tracing & minimum deviation δ_min
 *  - Exact Rydberg-Balmer Hydrogen series & real atomic emission / Fraunhofer lines
 *  - Planck blackbody relative spectral radiance + Dan Bruton / CIE-inspired λ→RGB
 */

export const PLANCK_HC_EV_NM = 1239.841984; // h*c in eV·nm
export const RYDBERG_H_NM_INV = 0.0109677583; // R_H in nm^-1
export const PRISM_APEX_DEG = 60.0;
export const PRISM_APEX_RAD = (PRISM_APEX_DEG * Math.PI) / 180;

export const GLASSES = {
  flint: {
    id: 'flint',
    name: 'SF11 Dense Flint',
    shortName: 'SF11 Flint',
    A: 1.7280,
    B: 19800.0, // nm^2 -> n(589) ≈ 1.785, strong vivid dispersion
  },
  crown: {
    id: 'crown',
    name: 'BK7 Optical Crown',
    shortName: 'BK7 Crown',
    A: 1.5046,
    B: 4200.0, // nm^2 -> n(589) ≈ 1.517
  },
  quartz: {
    id: 'quartz',
    name: 'Fused Silica Quartz',
    shortName: 'Fused Quartz',
    A: 1.4480,
    B: 3540.0, // nm^2 -> n(589) ≈ 1.458
  },
};

export const SOURCES = {
  solar: {
    id: 'solar',
    name: 'Solar Noon (Fraunhofer)',
    shortName: 'Solar Fraunhofer',
    mode: 'absorption',
    tempK: 5778,
    glowColor: '#fff6de',
    lines: [
      { wl: 393.4, label: 'Ca II (K)', strength: 0.92 },
      { wl: 396.8, label: 'Ca II (H)', strength: 0.88 },
      { wl: 410.2, label: 'H-δ (h)', strength: 0.55 },
      { wl: 430.8, label: 'Fe/Ca (G)', strength: 0.78 },
      { wl: 434.0, label: 'H-γ (G′)', strength: 0.58 },
      { wl: 486.1, label: 'H-β (F)', strength: 0.82 },
      { wl: 517.3, label: 'Mg I (b₂)', strength: 0.74 },
      { wl: 518.4, label: 'Mg I (b₁)', strength: 0.82 },
      { wl: 527.0, label: 'Fe I (E₂)', strength: 0.65 },
      { wl: 589.0, label: 'Na D₂', strength: 0.90 },
      { wl: 589.6, label: 'Na D₁', strength: 0.88 },
      { wl: 656.3, label: 'H-α (C)', strength: 0.94 },
      { wl: 686.7, label: 'O₂ (B)', strength: 0.76 },
    ],
  },
  hydrogen: {
    id: 'hydrogen',
    name: 'Hydrogen Geissler Tube',
    shortName: 'Hydrogen (H)',
    mode: 'emission',
    tempK: 0,
    glowColor: '#ff7aa8',
    lines: [
      { wl: 397.0, label: 'H-ε (7→2)', strength: 0.35 },
      { wl: 410.2, label: 'H-δ (6→2)', strength: 0.58 },
      { wl: 434.0, label: 'H-γ (5→2)', strength: 0.78 },
      { wl: 486.1, label: 'H-β (4→2)', strength: 0.92 },
      { wl: 656.3, label: 'H-α (3→2)', strength: 1.00 },
    ],
  },
  sodium: {
    id: 'sodium',
    name: 'Sodium Vapor Lamp',
    shortName: 'Sodium (Na)',
    mode: 'emission',
    tempK: 0,
    glowColor: '#ffbe42',
    lines: [
      { wl: 498.3, label: 'Na I', strength: 0.24 },
      { wl: 568.8, label: 'Na I', strength: 0.42 },
      { wl: 589.0, label: 'Na D₂', strength: 1.00 },
      { wl: 589.6, label: 'Na D₁', strength: 0.94 },
      { wl: 615.4, label: 'Na I', strength: 0.28 },
    ],
  },
  mercury: {
    id: 'mercury',
    name: 'Mercury-Arc Beacon',
    shortName: 'Mercury (Hg)',
    mode: 'emission',
    tempK: 0,
    glowColor: '#8cf2ff',
    lines: [
      { wl: 404.7, label: 'Hg Violet', strength: 0.84 },
      { wl: 407.8, label: 'Hg', strength: 0.45 },
      { wl: 435.8, label: 'Hg g-line', strength: 0.96 },
      { wl: 491.6, label: 'Hg Cyan', strength: 0.35 },
      { wl: 546.1, label: 'Hg e-line', strength: 1.00 },
      { wl: 577.0, label: 'Hg Yellow₁', strength: 0.82 },
      { wl: 579.1, label: 'Hg Yellow₂', strength: 0.80 },
    ],
  },
  neon: {
    id: 'neon',
    name: 'Neon & Helium Tube',
    shortName: 'Neon-Helium',
    mode: 'emission',
    tempK: 0,
    glowColor: '#ff6e40',
    lines: [
      { wl: 447.1, label: 'He Blue', strength: 0.68 },
      { wl: 501.6, label: 'He Green', strength: 0.62 },
      { wl: 540.1, label: 'Ne Green', strength: 0.52 },
      { wl: 585.2, label: 'Ne Yellow', strength: 0.94 },
      { wl: 587.6, label: 'He D₃', strength: 0.88 },
      { wl: 609.6, label: 'Ne Orange', strength: 0.84 },
      { wl: 614.3, label: 'Ne Orange', strength: 0.88 },
      { wl: 640.2, label: 'Ne Crimson', strength: 1.00 },
      { wl: 650.7, label: 'Ne Red', strength: 0.86 },
      { wl: 667.8, label: 'He Red', strength: 0.78 },
      { wl: 703.2, label: 'Ne Deep Red', strength: 0.72 },
    ],
  },
  lantern: {
    id: 'lantern',
    name: 'Cape Kiri Oil-Lamp',
    shortName: 'Oil-Lamp',
    mode: 'continuum',
    tempK: 2400,
    glowColor: '#ffb85c',
    lines: [
      { wl: 589.0, label: 'Sea-Salt Na D₂', strength: 0.42 },
      { wl: 589.6, label: 'Sea-Salt Na D₁', strength: 0.38 },
    ],
  },
};

/**
 * Cauchy refractive index n(λ) = A + B / λ² (λ in nm).
 */
export function refractiveIndex(wlNm, glassId = 'flint') {
  const g = GLASSES[glassId] || GLASSES.flint;
  return g.A + g.B / (wlNm * wlNm);
}

/**
 * Exact Rydberg-Balmer wavelength in nm for transition n -> 2 (n >= 3).
 */
export function balmerWavelength(n) {
  if (n < 3) throw new RangeError('Balmer series requires n >= 3');
  return 1 / (RYDBERG_H_NM_INV * (0.25 - 1 / (n * n)));
}

/**
 * Photon energy E = h*c / λ in electron-volts (eV).
 */
export function photonEnergyEv(wlNm) {
  return PLANCK_HC_EV_NM / wlNm;
}

/**
 * Exact Snell's-law refraction through an equilateral prism of apex angle A (default 60°)
 * given incidence angle theta1Deg (measured from face normal) and refractive index n.
 * Returns internal angles r1, r2, exit angle theta2, and total deviation deltaDeg.
 */
export function tracePrismRay(wlNm, glassId = 'flint', theta1Deg = 52.0, apexDeg = PRISM_APEX_DEG) {
  const n = refractiveIndex(wlNm, glassId);
  const A = (apexDeg * Math.PI) / 180;
  const th1 = (theta1Deg * Math.PI) / 180;

  const sinR1 = Math.sin(th1) / n;
  const r1 = Math.asin(Math.max(-1, Math.min(1, sinR1)));
  const r2 = A - r1;
  const sinTh2 = n * Math.sin(r2);

  if (Math.abs(sinTh2) >= 1.0) {
    return { n, r1Deg: (r1 * 180) / Math.PI, r2Deg: (r2 * 180) / Math.PI, tir: true, deltaDeg: NaN };
  }
  const th2 = Math.asin(sinTh2);
  const delta = th1 + th2 - A;

  return {
    n,
    r1Deg: (r1 * 180) / Math.PI,
    r2Deg: (r2 * 180) / Math.PI,
    theta2Deg: (th2 * 180) / Math.PI,
    deltaDeg: (delta * 180) / Math.PI,
    tir: false,
  };
}

/**
 * Exact minimum deviation angle δ_min for a symmetric prism of apex angle A:
 * sin((A + δ_min)/2) = n * sin(A/2).
 */
export function minimumDeviationDeg(wlNm, glassId = 'flint', apexDeg = PRISM_APEX_DEG) {
  const n = refractiveIndex(wlNm, glassId);
  const A = (apexDeg * Math.PI) / 180;
  const val = n * Math.sin(A * 0.5);
  if (val >= 1.0) return NaN;
  const delta = 2 * Math.asin(val) - A;
  return (delta * 180) / Math.PI;
}

/**
 * Normalized Planck blackbody spectral radiance curve in [0, 1] across 380–750 nm.
 */
export function blackbodyRelative(wlNm, tempK) {
  if (!tempK || tempK <= 0) return 0;
  const c2 = 1.438776877e7; // hc/k_B in nm·K
  const raw = (wl) => 1 / (Math.pow(wl, 5) * (Math.exp(c2 / (wl * tempK)) - 1));
  const peakWl = Math.max(380, Math.min(750, 2.897771955e6 / tempK));
  const norm = raw(peakWl);
  return Math.max(0, Math.min(1, raw(wlNm) / norm));
}

/**
 * Evaluate total spectral intensity in [0, 1] at wavelength `wlNm` for a light source
 * and collimator slit width `slitUm` (5..60 µm -> controls spectral line FWHM resolution).
 */
export function sampleSpectrum(sourceId, wlNm, slitUm = 16) {
  const src = SOURCES[sourceId] || SOURCES.solar;
  // Slit width sets Gaussian line half-width sigma in nm (narrow slit resolves Na D1/D2 0.6nm doublet!)
  const sigma = Math.max(0.18, slitUm * 0.032);
  let val = 0;

  if (src.mode === 'absorption') {
    val = blackbodyRelative(wlNm, src.tempK);
    for (const line of src.lines) {
      const d = (wlNm - line.wl) / sigma;
      const dip = line.strength * Math.exp(-0.5 * d * d);
      val *= Math.max(0.04, 1 - dip * 0.92);
    }
  } else if (src.mode === 'continuum') {
    val = blackbodyRelative(wlNm, src.tempK) * 0.88;
    for (const line of src.lines) {
      const d = (wlNm - line.wl) / sigma;
      val = Math.min(1, val + line.strength * Math.exp(-0.5 * d * d) * 0.55);
    }
  } else {
    // Discrete atomic emission lines with subtle tube background glow
    val = 0.025;
    for (const line of src.lines) {
      const d = (wlNm - line.wl) / sigma;
      val += line.strength * Math.exp(-0.5 * d * d);
    }
    val = Math.min(1, val);
  }
  return val;
}

/**
 * Find the nearest named spectral line within `toleranceNm` of `wlNm`.
 */
export function nearestSpectralLine(sourceId, wlNm, toleranceNm = 3.5) {
  const src = SOURCES[sourceId] || SOURCES.solar;
  let best = null;
  let bestDist = toleranceNm;
  for (const line of src.lines) {
    const dist = Math.abs(line.wl - wlNm);
    if (dist <= bestDist) {
      bestDist = dist;
      best = line;
    }
  }
  return best;
}

/**
 * Convert visible wavelength in nm (380..750) to perceptual RGB [0..255].
 */
export function wavelengthToRgb(wl) {
  let r = 0, g = 0, b = 0;
  if (wl >= 380 && wl < 440) {
    r = -(wl - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (wl >= 440 && wl < 490) {
    r = 0;
    g = (wl - 440) / (490 - 440);
    b = 1;
  } else if (wl >= 490 && wl < 510) {
    r = 0;
    g = 1;
    b = -(wl - 510) / (510 - 490);
  } else if (wl >= 510 && wl < 580) {
    r = (wl - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (wl >= 580 && wl < 645) {
    r = 1;
    g = -(wl - 645) / (645 - 580);
    b = 0;
  } else if (wl >= 645 && wl <= 750) {
    r = 1;
    g = 0;
    b = 0;
  }

  // Eye-sensitivity edge roll-off near UV / IR
  let factor = 1.0;
  if (wl >= 380 && wl < 420) factor = 0.25 + 0.75 * ((wl - 380) / (420 - 380));
  else if (wl > 690 && wl <= 750) factor = 0.22 + 0.78 * ((750 - wl) / (750 - 690));
  else if (wl < 380 || wl > 750) factor = 0;

  const gamma = 0.8;
  return [
    Math.round(255 * Math.pow(Math.max(0, r * factor), gamma)),
    Math.round(255 * Math.pow(Math.max(0, g * factor), gamma)),
    Math.round(255 * Math.pow(Math.max(0, b * factor), gamma)),
  ];
}
