/**
 * Bell Burnell-Hewish Rotating Pulsar Radio Telescope (Cambridge, 1967)
 * Pure astrophysics module — rotating magnetized neutron star lighthouse,
 * interstellar plasma dispersion delay dt = K_DM * DM * (nu1^-2 - nu2^-2),
 * dipole surface magnetic field B ~ 3.2e19 * sqrt(P * Pdot), and characteristic age P / (2 Pdot).
 */

export const K_DM = 4.148808e3;        // MHz^2 pc^-1 cm^3 s
export const SEC_PER_YEAR = 3.15576e7; // s

export const PULSARS = [
  {
    id: 'cp1919',
    name: 'CP 1919 (1967)',
    periodSec: 1.3373,
    pDot: 1.348e-15,
    dm: 12.44,
    tiltDeg: 34,
    note: 'Nov 28, 1967: Jocelyn Bell Burnell spots regular 1.3373 s radio pulses on the Cambridge chart recorder — the first pulsar!'
  },
  {
    id: 'crab',
    name: 'Crab Pulsar (1054)',
    periodSec: 0.0334,
    pDot: 4.21e-13,
    dm: 56.77,
    tiltDeg: 45,
    note: 'Young 29.9 Hz neutron star inside the Crab Nebula (SN 1054 AD), spinning down with a characteristic age of ~1,260 years.'
  },
  {
    id: 'vela',
    name: 'Vela Pulsar',
    periodSec: 0.0893,
    pDot: 1.25e-13,
    dm: 67.97,
    tiltDeg: 40,
    note: 'Bright 11.2 Hz Southern-sky pulsar with strong interstellar dispersion across 300–600 MHz radio bands.'
  },
  {
    id: 'ms1937',
    name: 'PSR B1937+21 (ms)',
    periodSec: 0.001558,
    pDot: 1.05e-19,
    dm: 71.02,
    tiltDeg: 28,
    note: 'Recycled millisecond pulsar spinning 642 times per second with a remarkably weak ~4×10⁸ G magnetic field!'
  }
];

/**
 * Characteristic spin-down age tau_c = P / (2 * P_dot) in years.
 */
export function characteristicAgeYears(periodSec, pDot) {
  const P = Math.max(1e-4, Number(periodSec));
  const pd = Math.max(1e-22, Number(pDot));
  return (P / (2.0 * pd)) / SEC_PER_YEAR;
}

/**
 * Dipole surface magnetic field in Gauss: B_surf = 3.2e19 * sqrt(P * P_dot).
 */
export function surfaceMagneticFieldG(periodSec, pDot) {
  const P = Math.max(1e-4, Number(periodSec));
  const pd = Math.max(1e-22, Number(pDot));
  return 3.2e19 * Math.sqrt(P * pd);
}

/**
 * Interstellar plasma dispersion arrival delay (in seconds) of frequency nuMHz
 * relative to reference top band nuRefMHz (e.g. 600 MHz).
 */
export function dispersionDelaySec(dm, nuMHz, nuRefMHz = 600.0) {
  const d = Math.max(0, Number(dm));
  const nu = Math.max(50, Number(nuMHz));
  const nuRef = Math.max(50, Number(nuRefMHz));
  return K_DM * d * (1.0 / (nu * nu) - 1.0 / (nuRef * nuRef));
}

/**
 * Compute 16-channel radio waterfall (300..600 MHz) and stacked pulse profile
 * both raw (dispersed) and de-dispersed across normalized phase u in [0, 1].
 */
export function simulateWaterfall(dm = 12.44, dedisperse = false, numChannels = 16, bins = 120) {
  const nuLow = 300.0;
  const nuHigh = 600.0;
  const channels = [];
  const rawStack = new Array(bins).fill(0);
  const dedispStack = new Array(bins).fill(0);

  // Reference time window for phase mapping (1.0 s span)
  const windowSec = 1.0;
  const pulseCenter = 0.25;
  const pulseSigma = 0.022;

  for (let ch = 0; ch < numChannels; ch++) {
    const frac = ch / (numChannels - 1);
    const nu = nuHigh - frac * (nuHigh - nuLow); // 600 MHz at top -> 300 MHz at bottom
    const delaySec = dispersionDelaySec(dm, nu, nuHigh);
    const phaseShift = (delaySec / windowSec) % 1.0;
    const effectiveShift = dedisperse ? 0.0 : phaseShift;

    const row = [];
    for (let i = 0; i < bins; i++) {
      const u = i / (bins - 1);
      // Wrapped distance on [0, 1)
      let duRaw = u - ((pulseCenter + phaseShift) % 1.0);
      if (duRaw > 0.5) duRaw -= 1.0;
      if (duRaw < -0.5) duRaw += 1.0;
      const valRaw = Math.exp(-0.5 * (duRaw / pulseSigma) ** 2);

      let duEff = u - ((pulseCenter + effectiveShift) % 1.0);
      if (duEff > 0.5) duEff -= 1.0;
      if (duEff < -0.5) duEff += 1.0;
      const valEff = Math.exp(-0.5 * (duEff / pulseSigma) ** 2);

      let duDedisp = u - pulseCenter;
      if (duDedisp > 0.5) duDedisp -= 1.0;
      if (duDedisp < -0.5) duDedisp += 1.0;
      const valDedisp = Math.exp(-0.5 * (duDedisp / pulseSigma) ** 2);

      rawStack[i] += valRaw / numChannels;
      dedispStack[i] += valDedisp / numChannels;
      row.push(valEff);
    }
    channels.push({ nu, delaySec, row });
  }

  return {
    channels,
    rawStack,
    dedispStack,
    rawPeak: Math.max(...rawStack),
    dedispPeak: Math.max(...dedispStack),
    totalSweepMs: dispersionDelaySec(dm, nuLow, nuHigh) * 1000.0
  };
}
