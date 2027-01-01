// Zoetrope — Victorian Brass-and-Mahogany Optical Animation Drum Engine
// Pure ES module: rotational flywheel physics, stroboscopic slit-shutter
// optics, wagon-wheel aliasing (slits vs frames), and 6 Cape Kiri strip presets.

export const STRIPS = [
  {
    id: 'luna_moth',
    name: 'Luna Moth Flight',
    frames: 12,
    defaultRpm: 50,
    paperBg: '#f6eedc',
    inkPrimary: '#1b3530',
    inkAccent: '#69b89c',
    inkGold: '#d89b3c',
    desc: 'Actias luna wingbeat cycle with trailing tails & pollen',
  },
  {
    id: 'lighthouse',
    name: 'Cape Kiri Beacon',
    frames: 12,
    defaultRpm: 45,
    paperBg: '#efe8d5',
    inkPrimary: '#182436',
    inkAccent: '#e5b24c',
    inkGold: '#c94c38',
    desc: 'Rotating Fresnel beam sweeping over bobbing harbor surf',
  },
  {
    id: 'winter_wave',
    name: 'Breaking Wave',
    frames: 12,
    defaultRpm: 55,
    paperBg: '#f5efe2',
    inkPrimary: '#1c3a5e',
    inkAccent: '#528db8',
    inkGold: '#d6a44e',
    desc: 'Rolling coastal swell curling into seafoam spray',
  },
  {
    id: 'crane_flight',
    name: 'Tancho Crane',
    frames: 12,
    defaultRpm: 48,
    paperBg: '#f7f0e0',
    inkPrimary: '#1b1d22',
    inkAccent: '#c43e31',
    inkGold: '#d49e46',
    desc: 'Red-crowned crane in full wing-cycle across winter sun',
  },
  {
    id: 'brass_orrery',
    name: 'Keplerian Orrery',
    frames: 16,
    defaultRpm: 38,
    paperBg: '#162030',
    inkPrimary: '#f2dfb8',
    inkAccent: '#e5b254',
    inkGold: '#6ec4c9',
    desc: 'Sun, ringed planet & moon in nested harmonic orbits',
  },
  {
    id: 'lantern_drift',
    name: 'Lantern Drift',
    frames: 12,
    defaultRpm: 42,
    paperBg: '#1c1824',
    inkPrimary: '#f5d488',
    inkAccent: '#e07a42',
    inkGold: '#76b5c5',
    desc: 'Paper canal lanterns bobbing on midnight ripples',
  },
];

export const FINISHES = {
  mahogany: {
    id: 'mahogany',
    name: 'Mahogany & Brass',
    drumOuter: '#191412',
    drumRim: '#5c2d1b',
    woodLight: '#753c24',
    woodDark: '#2c140b',
    brassLight: '#f4d78e',
    brassMid: '#c89844',
    brassDark: '#75511a',
    accent: '#e5b869',
  },
  ebony: {
    id: 'ebony',
    name: 'Ebonized Lacquer',
    drumOuter: '#101216',
    drumRim: '#232730',
    woodLight: '#363b47',
    woodDark: '#12141a',
    brassLight: '#f0d58c',
    brassMid: '#bfa052',
    brassDark: '#69531f',
    accent: '#e2bd6b',
  },
  prussian: {
    id: 'prussian',
    name: 'Prussian Tinplate',
    drumOuter: '#111b26',
    drumRim: '#1e354d',
    woodLight: '#2c4c6b',
    woodDark: '#0f1c29',
    brassLight: '#f2dba0',
    brassMid: '#c7a45a',
    brassDark: '#6b5324',
    accent: '#7ec4cf',
  },
  ivory: {
    id: 'ivory',
    name: 'Ivory & Copper',
    drumOuter: '#201b18',
    drumRim: '#d4c4a4',
    woodLight: '#e6d9be',
    woodDark: '#857459',
    brassLight: '#f0b68c',
    brassMid: '#c77a4a',
    brassDark: '#703d1f',
    accent: '#e39664',
  },
};

/**
 * Compute stroboscopic optical properties for a spinning Zoetrope drum.
 *
 * @param {object} params
 * @param {number} params.rpm - Drum angular speed in RPM (positive = CCW, negative = CW)
 * @param {number} params.slitCount - Number of viewing slits around the drum (e.g., 10, 12, 16)
 * @param {number} params.frameCount - Number of frames on the inner paper strip (e.g., 12, 16)
 * @param {number} params.slitWidthDeg - Angular width of each slit in degrees (2..10)
 */
export function computeStrobeOptics({ rpm, slitCount, frameCount, slitWidthDeg = 4.0 }) {
  const revPerSec = rpm / 60;
  const slitHz = Math.abs(revPerSec) * slitCount;

  // Angular spacing between slits and between strip frames
  const slitStepDeg = 360 / slitCount;
  const frameStepDeg = 360 / frameCount;

  // Duty cycle: fraction of time the eye sees through a slit
  const dutyCycle = Math.min(1, Math.max(0.01, slitWidthDeg / slitStepDeg));

  // Apparent motion per slit flash:
  // When drum turns by 1 slit (360/N_s), the opposite side moves in the opposite screen direction.
  // If N_s == N_f, each successive slit aligns with the next frame -> apparent drift = 0 (stationary in place, animating at slitHz).
  // If N_s != N_f, the image appears to drift horizontally by (frameCount - slitCount) / slitCount frames per slit!
  const driftFramesPerSlit = (frameCount - slitCount) / slitCount;
  const apparentFps = revPerSec * slitCount;

  // Persistence-of-vision quality: fusion begins around 10 Hz, silky smooth at 12–24 Hz
  const povFusion = Math.min(1, slitHz / 12.0);
  // Angular blur in degrees during slit open window
  const blurDeg = slitWidthDeg * Math.min(1, Math.abs(rpm) / 45);

  return {
    revPerSec,
    slitHz,
    dutyCycle,
    slitStepDeg,
    frameStepDeg,
    driftFramesPerSlit,
    apparentFps,
    povFusion,
    blurDeg,
  };
}

/**
 * Step the Zoetrope drum angle and angular velocity (RPM) forward by dt seconds.
 * Supports either clockwork motor drive toward targetRpm or free-spinning flywheel coasting.
 */
export function stepDrum(state, { dt, motorOn, targetRpm, friction = 0.42 }) {
  const safeDt = Math.max(0, Math.min(0.1, dt || 0));
  let rpm = state.rpm;

  if (motorOn) {
    // Smooth brass governor convergence to targetRpm
    const alpha = Math.min(1, safeDt * 3.8);
    rpm += (targetRpm - rpm) * alpha;
  } else {
    // Exponential bearing friction decay
    rpm *= Math.exp(-friction * safeDt);
    if (Math.abs(rpm) < 0.05) rpm = 0;
  }

  const omegaRad = (rpm * Math.PI * 2) / 60;
  const angleRad = ((state.angleRad + omegaRad * safeDt) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);

  return { rpm, omegaRad, angleRad };
}

/**
 * Given the current drum angle (radians), slitCount, and frameCount, compute:
 * - activeSlitIndex: which slit is currently passing dead-center in front of the viewer
 * - slitAlignment: [0..1] how squarely centered a slit is (1 = dead center open, 0 = opaque louver)
 * - strobedFrameIndex: which strip frame index [0..frameCount-1] is currently visible through the slit
 * - apparentOffsetFrames: fractional horizontal wagon-wheel drift when slitCount !== frameCount
 */
export function sampleStrobeView(angleRad, slitCount, frameCount, slitWidthDeg = 4.0) {
  const normAngle = ((angleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const angleDeg = (normAngle * 180) / Math.PI;
  const slitStepDeg = 360 / slitCount;

  const slitFloat = angleDeg / slitStepDeg;
  const activeSlitIndex = Math.floor(slitFloat) % slitCount;
  const fracInSlit = slitFloat - Math.floor(slitFloat); // [0, 1)

  // Distance from slit center (at frac = 0.5)
  const distDeg = Math.abs(fracInSlit - 0.5) * slitStepDeg;
  const halfOpen = slitWidthDeg * 0.5;
  const slitAlignment = distDeg <= halfOpen ? 1 - (distDeg / halfOpen) * 0.35 : 0;

  // Frame index seen through the slit (advances by 1 per slit)
  const strobedFrameIndex = ((activeSlitIndex % frameCount) + frameCount) % frameCount;
  const apparentOffsetFrames = (activeSlitIndex * (frameCount - slitCount)) / slitCount;

  return {
    activeSlitIndex,
    slitAlignment,
    strobedFrameIndex,
    apparentOffsetFrames,
  };
}
