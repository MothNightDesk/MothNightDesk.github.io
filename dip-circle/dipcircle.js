// Exhibit No. 72 — Dip Circle & Terrestrial Magnetism Compass (1576 / 1831)
// Exact geocentric dipole inclination law, azimuthal apparent dip,
// magnetic field decomposition (B, B_H, B_V), and damped needle dynamics.

export const B0_EQUATOR_UT = 31.2; // microtesla at magnetic equator

export const MAGNETIC_STATIONS = [
  {
    id: 'london1576',
    name: 'London 1576',
    subtitle: 'Robert Norman · The Newe Attractive',
    magLatDeg: 56.8,
    declinationDeg: 11.2,
    desc: 'Robert Norman’s 1576 discovery that a balanced needle dips ~71.8° below the horizon.'
  },
  {
    id: 'capekiri',
    name: 'Cape Kiri',
    subtitle: 'Headland Magnetic Pier · CK-02',
    magLatDeg: 31.2,
    declinationDeg: -7.8,
    desc: 'North Pacific volcanic headland station with moderate downward inclination.'
  },
  {
    id: 'boothia1831',
    name: 'Boothia 1831',
    subtitle: 'Capt. James Clark Ross · N. Mag. Pole',
    magLatDeg: 89.8,
    declinationDeg: 0.0,
    desc: 'June 1, 1831: Ross’s dip needle stood at 89°59′ vertical over Boothia Peninsula.'
  },
  {
    id: 'lima',
    name: 'Lima Equator',
    subtitle: 'Magnetic Equator · Zero Dip',
    magLatDeg: 0.1,
    declinationDeg: 1.4,
    desc: 'On the aclinic line (magnetic equator), field lines run strictly horizontal (I ≈ 0°).'
  },
  {
    id: 'sydney',
    name: 'Sydney Cove',
    subtitle: 'Southern Admiralty Observatory',
    magLatDeg: -46.0,
    declinationDeg: 12.6,
    desc: 'South of the magnetic equator, the north-seeking tip tilts upward into the sky.'
  },
  {
    id: 'antarctic1841',
    name: 'Victoria Land',
    subtitle: 'HMS Erebus & Terror · 1841',
    magLatDeg: -87.4,
    declinationDeg: 0.0,
    desc: 'Ross’s 1841 Antarctic survey approaching the South Magnetic Pole (I ≈ −88.7°).'
  }
];

/**
 * Compute exact geomagnetic dipole field & apparent inclination at magnetic latitude
 * magLatDeg (-90..+90) and circle azimuth offset alphaDeg (0 = aligned with magnetic meridian).
 * Optionally includes a nearby iron-hull stray perturbation in microtesla.
 */
export function computeDipField(magLatDeg, alphaDeg = 0, ironHull = false) {
  const latRad = (magLatDeg * Math.PI) / 180;
  const alphaRad = (alphaDeg * Math.PI) / 180;

  // Exact dipole inclination: tan(I) = 2 * tan(lat)
  let trueDipRad;
  if (Math.abs(magLatDeg) >= 89.999) {
    trueDipRad = Math.sign(magLatDeg) * (Math.PI / 2);
  } else {
    trueDipRad = Math.atan(2 * Math.tan(latRad));
  }

  // Dipole field magnitude B = B0 * sqrt(1 + 3*sin^2(lat))
  const sinL = Math.sin(latRad);
  const B = B0_EQUATOR_UT * Math.sqrt(1 + 3 * sinL * sinL);
  let BH = B * Math.cos(trueDipRad);
  let BV = B * Math.sin(trueDipRad);

  // Optional iron-hull stray horizontal/vertical anomaly
  if (ironHull) {
    BH += 6.5 * Math.cos(alphaRad + 0.4);
    BV += 4.2;
  }

  const Btot = Math.hypot(BH, BV);
  const trueDipDeg = (Math.atan2(BV, BH) * 180) / Math.PI;

  // Effective in-plane horizontal component in the rotated vertical circle plane:
  const BH_plane = BH * Math.cos(alphaRad);
  const B_eff = Math.hypot(BH_plane, BV);

  // Apparent dip angle in the plane of the vertical circle:
  // tan(I_app) = BV / (BH * cos(alpha))
  // Keep inclination in [-90, +90] relative to horizontal diameter
  const appDipRad = Math.atan2(BV, Math.abs(BH_plane));
  const appDipDeg = (appDipRad * 180) / Math.PI;

  // Signed orientation angle of the north-seeking needle tip in the circle plane (-pi..pi)
  const needleTargetRad = Math.atan2(BV, BH_plane);

  return {
    magLatDeg,
    alphaDeg,
    B: Btot,
    BH,
    BV,
    BH_plane,
    B_eff,
    trueDipRad: Math.atan2(BV, BH),
    trueDipDeg,
    appDipRad,
    appDipDeg,
    needleTargetRad
  };
}

/**
 * Create live simulation state for the Dip Circle.
 */
export function createDipState(stationId = 'london1576') {
  const st = MAGNETIC_STATIONS.find(s => s.id === stationId) || MAGNETIC_STATIONS[0];
  const field = computeDipField(st.magLatDeg, 0, false);
  return {
    stationId: st.id,
    magLatDeg: st.magLatDeg,
    alphaDeg: 0,
    ironHull: false,
    // Start slightly displaced so the needle oscillates & settles visibly
    theta: field.needleTargetRad - 0.35,
    omega: 0,
    elapsed: 0
  };
}

/**
 * Advance the jewel-bearing magnetized needle by dt seconds via RK4.
 */
export function stepDipNeedle(state, dt) {
  const field = computeDipField(state.magLatDeg, state.alphaDeg, state.ironHull);
  // Restoring torque ~ B_eff * sin(target - theta)
  const k = 0.85 * Math.max(4.0, field.B_eff); // rad/s^2 restoring stiffness
  const damp = 2.6; // magnetic + jewel air damping

  const accel = (th, om) => {
    const err = Math.atan2(Math.sin(field.needleTargetRad - th), Math.cos(field.needleTargetRad - th));
    return k * Math.sin(err) - damp * om;
  };

  const k1t = state.omega;
  const k1w = accel(state.theta, state.omega);
  const k2t = state.omega + 0.5 * dt * k1w;
  const k2w = accel(state.theta + 0.5 * dt * k1t, state.omega + 0.5 * dt * k1w);
  const k3t = state.omega + 0.5 * dt * k2w;
  const k3w = accel(state.theta + 0.5 * dt * k2t, state.omega + 0.5 * dt * k2w);
  const k4t = state.omega + dt * k3w;
  const k4w = accel(state.theta + dt * k3t, state.omega + dt * k3w);

  state.theta += (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
  state.omega += (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
  // Wrap theta cleanly to (-pi, pi]
  state.theta = Math.atan2(Math.sin(state.theta), Math.cos(state.theta));
  state.elapsed += dt;

  return field;
}
