/**
 * Praxinoscope — Reynaud's 1877 Mirrored-Prism Optical Engine
 * Pure ES module (no DOM dependencies) for physics, optical reflection geometry,
 * and procedural 12-frame strip animation primitives.
 */

export const FRAME_COUNT = 12;
export const TAU = Math.PI * 2;
export const SECTOR_RAD = TAU / FRAME_COUNT; // 30 degrees per frame

export const FINISHES = {
  mahogany: {
    id: 'mahogany',
    name: '1877 Paris Mahogany',
    bgTop: '#16110e',
    bgBot: '#0c0907',
    rimOuter: '#4c2c1c',
    rimInner: '#2e1910',
    brassHi: '#f3d48a',
    brassMid: '#c69948',
    brassDark: '#69491b',
    paperBg: '#f3ead5',
    paperInk: '#1e1712',
    paperAccent: '#c45b2c',
    paperGold: '#d89b32',
    paperTeal: '#2d6a6a',
    mirrorTint: 'rgba(255, 244, 220, 0.14)',
    lampGlow: 'rgba(255, 196, 102, 0.28)',
    rayColor: '#f5c76b',
  },
  atelier: {
    id: 'atelier',
    name: 'Midnight Atelier',
    bgTop: '#0d131c',
    bgBot: '#070a10',
    rimOuter: '#1d2b3a',
    rimInner: '#121b26',
    brassHi: '#e6d3a3',
    brassMid: '#a58c58',
    brassDark: '#4f4024',
    paperBg: '#e7e9e4',
    paperInk: '#141c28',
    paperAccent: '#39788b',
    paperGold: '#d9a441',
    paperTeal: '#2d5c6e',
    mirrorTint: 'rgba(204, 232, 255, 0.14)',
    lampGlow: 'rgba(182, 218, 255, 0.22)',
    rayColor: '#8ad4f5',
  },
  blueprint: {
    id: 'blueprint',
    name: 'Optical Patent Plate',
    bgTop: '#0b1e33',
    bgBot: '#071424',
    rimOuter: '#153b61',
    rimInner: '#0e2944',
    brassHi: '#d6ecff',
    brassMid: '#7cb5e8',
    brassDark: '#2c5b85',
    paperBg: '#103152',
    paperInk: '#e8f4ff',
    paperAccent: '#78d2ff',
    paperGold: '#ffd97a',
    paperTeal: '#5ec9b8',
    mirrorTint: 'rgba(160, 220, 255, 0.18)',
    lampGlow: 'rgba(120, 210, 255, 0.22)',
    rayColor: '#ffd97a',
  },
};

export const STRIPS = [
  {
    id: 'moth',
    name: 'Night Moth in Flight',
    subtitle: 'Strip I · Nocturnal Wingbeat',
    defaultRpm: 50,
  },
  {
    id: 'lighthouse',
    name: 'Cape Kiri Fresnel',
    subtitle: 'Strip II · Headland Beacon',
    defaultRpm: 45,
  },
  {
    id: 'train',
    name: 'Kiri Line Night Mail',
    subtitle: 'Strip III · Viaduct Crossing',
    defaultRpm: 55,
  },
  {
    id: 'rain',
    name: 'Lantern on Rain-Pond',
    subtitle: 'Strip IV · Concentric Ripples',
    defaultRpm: 42,
  },
  {
    id: 'acrobat',
    name: 'Hoop & Crescent',
    subtitle: 'Strip V · 1877 Paris Theatre',
    defaultRpm: 52,
  },
];

/**
 * Normalize an angle in radians to [0, 2π).
 */
export function normalizeAngle(rad) {
  const m = rad % TAU;
  return m < 0 ? m + TAU : m;
}

/**
 * Compute optical telemetry for a Praxinoscope with N facets, outer drum radius R,
 * and mirror prism apothem rMirror (ideally R / 2).
 */
export function computeOptics({
  thetaRad = 0,
  rpm = 50,
  frameCount = FRAME_COUNT,
  drumRadius = 1.0,
  mirrorApothem = 0.5,
} = {}) {
  const sector = TAU / frameCount;
  const normTheta = normalizeAngle(thetaRad);
  const rawIdx = Math.floor(((normTheta + sector * 0.5) % TAU) / sector);
  const activeFrame = ((rawIdx % frameCount) + frameCount) % frameCount;

  // Signed facet offset angle δ in [-sector/2, +sector/2]
  const facetCenter = activeFrame * sector;
  let deltaRad = normTheta - facetCenter;
  if (deltaRad > Math.PI) deltaRad -= TAU;
  if (deltaRad < -Math.PI) deltaRad += TAU;

  // Virtual image radial distance from center for flat mirror at apothem rMirror:
  // Along normal, image of strip at R is at d = 2*rMirror - R (0 when rMirror = R/2)
  const axialError = 2 * mirrorApothem - drumRadius;
  // Second-order sagitta drift as flat facet rotates by deltaRad
  const sagittaDrift = drumRadius * (1 - Math.cos(deltaRad));
  // Lateral shift of virtual image across facet rotation
  const lateralShift = mirrorApothem * Math.sin(deltaRad);

  const fps = (Math.abs(rpm) / 60) * frameCount;
  const framePeriodMs = fps > 0.001 ? 1000 / fps : Infinity;

  // Human persistence-of-vision fusion factor (0..1, fuses smoothly around 10-14 fps)
  const fusion = Math.max(0, Math.min(1, (fps - 4) / 10));

  // Cross-fade blend weight toward next frame near facet edge
  const edgeRatio = Math.min(1, Math.abs(deltaRad) / (sector * 0.5));

  return {
    normTheta,
    activeFrame,
    deltaRad,
    deltaDeg: (deltaRad * 180) / Math.PI,
    fps,
    framePeriodMs,
    axialError,
    sagittaDrift,
    lateralShift,
    fusion,
    edgeRatio,
    mirrorRatio: mirrorApothem / drumRadius,
  };
}

/**
 * Step the drum angle forward under a damped crank-and-flywheel governor.
 */
export function stepDrum(state, dtSec) {
  const dt = Math.max(0, Math.min(0.1, dtSec));
  // Smoothly ease actual RPM toward target RPM (brass flywheel inertia)
  const tau = 0.28;
  const alpha = 1 - Math.exp(-dt / tau);
  const nextRpm = state.currentRpm + (state.targetRpm - state.currentRpm) * alpha;
  const omega = (nextRpm / 60) * TAU * (state.direction || 1);
  const nextTheta = normalizeAngle(state.theta + omega * dt);

  return {
    ...state,
    currentRpm: nextRpm,
    theta: nextTheta,
  };
}

/**
 * Compute the 2D reflection ray geometry (in unit drum coordinates)
 * from the opposite paper frame (at angle pi) off the central mirror facet (at r = 0.5)
 * to the viewer (at angle 0, outside the drum).
 */
export function computeReflectionRay(deltaRad, drumRadius = 1.0, mirrorApothem = 0.5) {
  // Viewer sits at (+1.45 * R, 0) looking left toward the central mirror facet
  // Opposite frame sits near (-R, 0); mirror facet plane is at x = -mirrorApothem?
  // In Reynaud's geometry, the viewer looks OVER the near rim (+R, 0) at the central
  // mirror facet facing them (at x = +mirrorApothem, normal pointing toward +x rotated by deltaRad),
  // which reflects the NEAR strip frame? No — a mirror facing +x reflects the strip at +R!
  // Specifically: viewer at (+1.6R, 0) looks down at the central mirror facet at (+r, 0)
  // whose normal points toward (+cos d, +sin d), reflecting the strip frame located at (+R, 0)
  // (on the near/inner wall facing inward toward the center)!
  const nx = Math.cos(deltaRad);
  const ny = Math.sin(deltaRad);
  const mirrorPoint = {
    x: mirrorApothem * nx,
    y: mirrorApothem * ny,
  };
  const stripPoint = {
    x: drumRadius * Math.cos(deltaRad * 2),
    y: drumRadius * Math.sin(deltaRad * 2),
  };
  const eyePoint = {
    x: drumRadius * 1.48,
    y: 0,
  };
  const virtualPoint = {
    x: (2 * mirrorApothem - drumRadius) * nx,
    y: (2 * mirrorApothem - drumRadius) * ny,
  };
  return { stripPoint, mirrorPoint, eyePoint, virtualPoint };
}

/**
 * Draw one of the 5 built-in procedural 12-frame animations onto a 2D canvas context
 * of size `w x h` for frame index `frameIdx` in [0, 11].
 */
export function drawStripFrame(ctx, stripId, frameIdx, w, h, palette) {
  const t = (frameIdx % FRAME_COUNT) / FRAME_COUNT; // 0 .. 11/12
  const phase = t * TAU;
  const cx = w * 0.5;
  const cy = h * 0.5;

  ctx.save();
  // Paper background
  ctx.fillStyle = palette.paperBg;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper frame border & sprocket registration mark
  ctx.strokeStyle = palette.paperInk;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.globalAlpha = 1;

  if (stripId === 'moth') {
    // Nocturnal moth beating its wings in a graceful figure-8 hover
    const flap = Math.sin(phase); // -1..1
    const bob = Math.cos(phase) * h * 0.055;
    const wingSpread = 0.36 + 0.64 * Math.abs(Math.cos(phase * 0.5));
    const wingLift = flap * h * 0.24;

    // Moon halo behind moth
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.04, w * 0.3, 0, TAU);
    ctx.fillStyle = palette.paperGold;
    ctx.globalAlpha = 0.16;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Drifting dust motes
    for (let i = 0; i < 6; i++) {
      const a = phase + i * 1.05;
      const mx = cx + Math.cos(a * 1.2 + i) * w * 0.34;
      const my = cy + Math.sin(a + i * 0.7) * h * 0.3;
      ctx.fillStyle = palette.paperGold;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(cx, cy + bob);

    // Draw symmetric left & right wings
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);

      // Forewing
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.bezierCurveTo(
        w * 0.16 * wingSpread,
        -h * 0.28 + wingLift * 0.6,
        w * 0.42 * wingSpread,
        -h * 0.22 + wingLift,
        w * 0.38 * wingSpread,
        h * 0.04 + wingLift * 0.45
      );
      ctx.bezierCurveTo(
        w * 0.24 * wingSpread,
        h * 0.1 + wingLift * 0.2,
        w * 0.1 * wingSpread,
        h * 0.05,
        2,
        4
      );
      ctx.closePath();
      ctx.fillStyle = palette.paperAccent;
      ctx.fill();
      ctx.strokeStyle = palette.paperInk;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Hindwing with swallowtail
      ctx.beginPath();
      ctx.moveTo(2, 4);
      ctx.bezierCurveTo(
        w * 0.25 * wingSpread,
        h * 0.06 + wingLift * 0.3,
        w * 0.28 * wingSpread,
        h * 0.26 + wingLift * 0.25,
        w * 0.13 * wingSpread,
        h * 0.33 + wingLift * 0.15
      );
      ctx.quadraticCurveTo(w * 0.05 * wingSpread, h * 0.2, 2, 12);
      ctx.closePath();
      ctx.fillStyle = palette.paperTeal;
      ctx.fill();
      ctx.stroke();

      // Eye-spot
      ctx.beginPath();
      ctx.arc(w * 0.21 * wingSpread, -h * 0.05 + wingLift * 0.55, w * 0.045, 0, TAU);
      ctx.fillStyle = palette.paperGold;
      ctx.fill();
      ctx.strokeStyle = palette.paperInk;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }

    // Moth body & feathered antennae
    ctx.fillStyle = palette.paperInk;
    ctx.beginPath();
    ctx.ellipse(0, 2, 4.2, 13, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = palette.paperInk;
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 1.5, -10);
      ctx.quadraticCurveTo(side * 8, -22 - flap * 2, side * 13, -18 - flap * 3);
      ctx.stroke();
    }
    ctx.restore();
  } else if (stripId === 'lighthouse') {
    // Cape Kiri headland lighthouse with revolving Fresnel beam and sea swells
    // Horizon sky & crescent moon
    ctx.fillStyle = palette.paperGold;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.22, w * 0.075, 0, TAU);
    ctx.fill();
    ctx.fillStyle = palette.paperBg;
    ctx.beginPath();
    ctx.arc(w * 0.25, h * 0.2, w * 0.068, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Rotating Fresnel beam (sweeps left-to-right-to-left)
    const sweep = Math.sin(phase);
    const beamLen = w * 0.48 * Math.abs(sweep) + w * 0.08;
    const beamDir = sweep >= 0 ? 1 : -1;
    const lampX = cx;
    const lampY = h * 0.3;

    ctx.save();
    ctx.fillStyle = palette.paperGold;
    ctx.globalAlpha = 0.38 + 0.28 * Math.abs(Math.cos(phase));
    ctx.beginPath();
    ctx.moveTo(lampX, lampY);
    ctx.lineTo(lampX + beamDir * beamLen, lampY - h * 0.14);
    ctx.lineTo(lampX + beamDir * beamLen, lampY + h * 0.12);
    ctx.closePath();
    ctx.fill();

    // Secondary opposing beam
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY);
    ctx.lineTo(lampX - beamDir * beamLen * 0.7, lampY - h * 0.08);
    ctx.lineTo(lampX - beamDir * beamLen * 0.7, lampY + h * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Lighthouse tower
    ctx.fillStyle = palette.paperInk;
    ctx.beginPath();
    ctx.moveTo(cx - 11, h * 0.74);
    ctx.lineTo(cx - 7, h * 0.35);
    ctx.lineTo(cx + 7, h * 0.35);
    ctx.lineTo(cx + 11, h * 0.74);
    ctx.closePath();
    ctx.fill();

    // Red/accent stripe
    ctx.fillStyle = palette.paperAccent;
    ctx.fillRect(cx - 8.5, h * 0.48, 17, h * 0.09);

    // Lantern dome & glowing lens
    ctx.fillStyle = palette.paperGold;
    ctx.beginPath();
    ctx.arc(lampX, lampY, 6 + Math.abs(Math.cos(phase)) * 2.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = palette.paperInk;
    ctx.beginPath();
    ctx.arc(lampX, lampY - 5, 7, Math.PI, 0);
    ctx.fill();

    // Rolling waves
    for (let row = 0; row < 3; row++) {
      const y0 = h * (0.74 + row * 0.08);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 6) {
        const wy = y0 + Math.sin((x / w) * TAU * 1.5 - phase + row * 1.4) * (3.5 + row);
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = row === 1 ? palette.paperTeal : palette.paperInk;
      ctx.globalAlpha = row === 0 ? 0.5 : row === 1 ? 0.75 : 0.9;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (stripId === 'train') {
    // Kiri Line Night Mail crossing the arched stone viaduct
    // Passing stars & telegraph poles
    const scroll = t * w;

    // Viaduct arches
    ctx.fillStyle = palette.paperInk;
    ctx.fillRect(0, h * 0.65, w, h * 0.06);
    for (let i = -1; i <= 3; i++) {
      const ax = ((i * w * 0.42 - scroll * 0.5) % (w * 1.68) + w * 1.68) % (w * 1.68) - w * 0.25;
      ctx.fillRect(ax - 5, h * 0.71, 10, h * 0.29);
      ctx.beginPath();
      ctx.arc(ax + w * 0.21, h * 0.78, w * 0.16, Math.PI, 0);
      ctx.strokeStyle = palette.paperInk;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Steam puffs drifting upward & backward
    for (let p = 0; p < 5; p++) {
      const age = (t + p / 5) % 1;
      const sx = cx + 18 - age * w * 0.55;
      const sy = h * 0.42 - age * h * 0.28 + Math.sin(age * TAU) * 3;
      const sr = 3.5 + age * 10;
      ctx.fillStyle = palette.paperTeal;
      ctx.globalAlpha = (1 - age) * 0.45;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Locomotive & lit night-mail carriage
    const chug = Math.sin(phase * 2) * 1.2;
    ctx.fillStyle = palette.paperInk;
    // Carriage
    ctx.fillRect(cx - 42, h * 0.49 + chug, 38, 17);
    // Engine boiler
    ctx.fillRect(cx, h * 0.47 - chug, 34, 19);
    // Smokestack
    ctx.fillRect(cx + 21, h * 0.37 - chug, 7, 11);
    // Cab roof
    ctx.fillRect(cx - 1, h * 0.42 - chug, 15, 7);

    // Warm lit windows
    ctx.fillStyle = palette.paperGold;
    for (let win = 0; win < 3; win++) {
      ctx.fillRect(cx - 36 + win * 11, h * 0.53 + chug, 7, 6);
    }
    // Headlamp beam
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(cx + 34, h * 0.54);
    ctx.lineTo(w, h * 0.44);
    ctx.lineTo(w, h * 0.64);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Rotating spoked wheels
    const wheelXs = [cx - 32, cx - 14, cx + 8, cx + 24];
    for (const wx of wheelXs) {
      ctx.beginPath();
      ctx.arc(wx, h * 0.66, 5.5, 0, TAU);
      ctx.fillStyle = palette.paperAccent;
      ctx.fill();
      ctx.strokeStyle = palette.paperInk;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(phase) * 4.5, h * 0.66 + Math.sin(phase) * 4.5);
      ctx.lineTo(wx - Math.cos(phase) * 4.5, h * 0.66 - Math.sin(phase) * 4.5);
      ctx.stroke();
    }
  } else if (stripId === 'rain') {
    // Raindrop falling into midnight pond + concentric ripples + bobbing paper lantern
    const dropPhase = t; // 0..1
    const pondY = h * 0.64;

    // Falling raindrop during first 35% of cycle
    if (dropPhase < 0.35) {
      const u = dropPhase / 0.35;
      const dy = h * 0.1 + u * u * (pondY - h * 0.1);
      ctx.fillStyle = palette.paperTeal;
      ctx.beginPath();
      ctx.moveTo(cx, dy - 7);
      ctx.quadraticCurveTo(cx + 4.5, dy, cx, dy + 4.5);
      ctx.quadraticCurveTo(cx - 4.5, dy, cx, dy - 7);
      ctx.fill();
    }

    // Expanding elliptical pond ripples
    for (let r = 0; r < 3; r++) {
      const age = (dropPhase - 0.32 + r * 0.33 + 1) % 1;
      const rx = 5 + age * w * 0.42;
      const ry = rx * 0.32;
      ctx.strokeStyle = r === 0 ? palette.paperGold : palette.paperTeal;
      ctx.globalAlpha = Math.max(0, (1 - age) * 0.85);
      ctx.lineWidth = 1.8 - age * 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, pondY, rx, ry, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Bobbing floating paper lantern
    const bobY = pondY - 12 + Math.sin(phase - 1.0) * 3.5;
    const tilt = Math.cos(phase) * 0.08;
    ctx.save();
    ctx.translate(cx + w * 0.18, bobY);
    ctx.rotate(tilt);
    // Glow
    ctx.fillStyle = palette.paperGold;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Lantern body
    ctx.fillStyle = palette.paperAccent;
    ctx.fillRect(-7, -11, 14, 17);
    ctx.fillStyle = palette.paperGold;
    ctx.fillRect(-4, -8, 8, 11);
    ctx.fillStyle = palette.paperInk;
    ctx.fillRect(-9, 6, 18, 3);
    ctx.fillRect(-8, -13, 16, 2.5);
    ctx.restore();
  } else {
    // Acrobat & Crescent (classic 1877 Paris Praxinoscope motif)
    // Twinkling stars
    for (let i = 0; i < 5; i++) {
      const sx = w * (0.16 + i * 0.17);
      const sy = h * (0.16 + ((i * 37) % 24) * 0.01);
      const tw = 1.5 + Math.abs(Math.sin(phase + i * 1.3)) * 2;
      ctx.fillStyle = palette.paperGold;
      ctx.beginPath();
      ctx.arc(sx, sy, tw, 0, TAU);
      ctx.fill();
    }

    // Brass hoop in center
    ctx.strokeStyle = palette.paperGold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, w * 0.24, h * 0.28, 0, 0, TAU);
    ctx.stroke();

    // Leaping silhouette tumbling smoothly through the hoop
    const lx = cx + Math.sin(phase) * w * 0.18;
    const ly = cy + 4 - Math.cos(phase) * h * 0.22;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(phase);
    ctx.fillStyle = palette.paperInk;
    // Head
    ctx.beginPath();
    ctx.arc(0, -14, 5.5, 0, TAU);
    ctx.fill();
    // Torso
    ctx.fillStyle = palette.paperAccent;
    ctx.beginPath();
    ctx.ellipse(0, -1, 5, 10, 0, 0, TAU);
    ctx.fill();
    // Arms & legs
    ctx.strokeStyle = palette.paperInk;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(0, -6);
    ctx.lineTo(11, -10);
    ctx.moveTo(-7, 16);
    ctx.lineTo(0, 7);
    ctx.lineTo(7, 16);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
