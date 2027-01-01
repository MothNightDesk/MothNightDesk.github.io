// barograph.js — Pure atmospheric pressure, aneroid bellows kinematics, and WMO tendency engine
// Exhibit No. 43 — Barograph (Moth's Night Desk, Cape Kiri)

export const HPA_PER_INHG = 33.8638866667;
export const CHART_MIN_HPA = 950;
export const CHART_MAX_HPA = 1045;
export const CHART_HOURS = 168; // 7-day drum revolution
export const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export function hpaToInHg(hpa) {
  return hpa / HPA_PER_INHG;
}

export function inHgToHpa(inhg) {
  return inhg * HPA_PER_INHG;
}

// Convert pressure (hPa) to normalized vertical chart coordinate y in [0, 1] (0 = top/1045 hPa, 1 = bottom/950 hPa)
export function pressureToNormY(hpa) {
  const t = (hpa - CHART_MIN_HPA) / (CHART_MAX_HPA - CHART_MIN_HPA);
  return 1 - Math.max(0, Math.min(1, t));
}

// Exact circular arc nib geometry: a rigid lever arm of length L pivoting at (px, py)
// traces a gentle circular arc across the drum (classic Richard Frères curved-time-line barograph!)
export function leverNibPosition(hpa, pivotX, pivotY, armLength, chartTop, chartBottom) {
  const midHpa = (CHART_MIN_HPA + CHART_MAX_HPA) * 0.5;
  const halfSpan = (CHART_MAX_HPA - CHART_MIN_HPA) * 0.5;
  const chartMidY = (chartTop + chartBottom) * 0.5;
  const chartHalfH = (chartBottom - chartTop) * 0.5;

  const clamped = Math.max(CHART_MIN_HPA, Math.min(CHART_MAX_HPA, hpa));
  // Target vertical displacement from pivotY
  const targetY = chartMidY - ((clamped - midHpa) / halfSpan) * chartHalfH;
  const dy = targetY - pivotY;
  const sinTheta = Math.max(-0.92, Math.min(0.92, dy / armLength));
  const theta = Math.asin(sinTheta);
  return {
    x: pivotX + armLength * Math.cos(theta),
    y: pivotY + armLength * Math.sin(theta),
    angle: theta,
  };
}

// Maritime weather studies (168-hour synoptic profiles at Cape Kiri, 43.3°N)
export const WEATHER_STUDIES = [
  {
    id: 'kiri-gale',
    name: 'Cape Kiri Gale',
    subtitle: 'Deepening North-Pacific extratropical low crossing the headland',
    baseHpa: 1016.0,
    features: [
      { type: 'ridge', t: 18, amp: 6.5, width: 22 },
      { type: 'asymmetricLow', t: 88, amp: -38.5, widthBefore: 24, widthAfter: 16 },
      { type: 'ridge', t: 146, amp: 10.0, width: 26 },
    ],
    gustAmp: 0.55,
    tideAmp: 0.9,
    startHour: 94,
  },
  {
    id: 'typhoon-eye',
    name: 'Autumn Typhoon Eye',
    subtitle: 'Sharp V-shaped cyclonic funnel plunging to 958 hPa',
    baseHpa: 1012.5,
    features: [
      { type: 'ridge', t: 24, amp: 4.0, width: 20 },
      { type: 'cyclone', t: 96, amp: -54.5, coreWidth: 6.5, outerWidth: 26 },
      { type: 'ridge', t: 152, amp: 6.0, width: 22 },
    ],
    gustAmp: 0.85,
    tideAmp: 0.7,
    startHour: 104,
  },
  {
    id: 'siberian-high',
    name: 'Winter Siberian High',
    subtitle: 'Crisp anticyclonic dome with clean semi-diurnal solar tides',
    baseHpa: 1024.0,
    features: [
      { type: 'ridge', t: 54, amp: 13.5, width: 34 },
      { type: 'ridge', t: 126, amp: 9.0, width: 30 },
    ],
    gustAmp: 0.16,
    tideAmp: 1.25,
    startHour: 118,
  },
  {
    id: 'cold-front',
    name: 'Squall & Cold Front',
    subtitle: 'Steady pre-frontal fall, sudden pressure jump ("barograph nose")',
    baseHpa: 1014.0,
    features: [
      { type: 'front', t: 80, dropAmp: -21.0, riseAmp: 19.5, fallWidth: 32, jumpWidth: 3.2 },
      { type: 'ridge', t: 142, amp: 8.5, width: 24 },
    ],
    gustAmp: 0.45,
    tideAmp: 0.85,
    startHour: 98,
  },
  {
    id: 'twin-depressions',
    name: 'Twin Atlantic Lows',
    subtitle: 'Successive frontal troughs separated by a brief transient ridge',
    baseHpa: 1011.0,
    features: [
      { type: 'asymmetricLow', t: 48, amp: -26.0, widthBefore: 16, widthAfter: 14 },
      { type: 'ridge', t: 86, amp: 7.5, width: 13 },
      { type: 'asymmetricLow', t: 124, amp: -31.0, widthBefore: 18, widthAfter: 15 },
    ],
    gustAmp: 0.5,
    tideAmp: 0.8,
    startHour: 132,
  },
  {
    id: 'clearing-dawn',
    name: 'Clearing Dawn',
    subtitle: 'Post-storm recovery climbing steadily from 986 to 1026 hPa',
    baseHpa: 1006.0,
    features: [
      { type: 'asymmetricLow', t: 30, amp: -21.0, widthBefore: 22, widthAfter: 18 },
      { type: 'ridge', t: 112, amp: 19.5, width: 42 },
    ],
    gustAmp: 0.25,
    tideAmp: 1.05,
    startHour: 124,
  },
];

// Deterministic multi-harmonic microbarom ripple (repeatable & smooth for any hour t)
export function microbaromRipple(tHours, amp) {
  return (
    amp *
    (0.45 * Math.sin(tHours * 1.73 + 0.4) +
      0.32 * Math.sin(tHours * 3.91 - 1.1) +
      0.23 * Math.cos(tHours * 7.47 + 2.3))
  );
}

// Semi-diurnal (S2: 12h, peaks at 10:00 and 22:00) + diurnal (S1: 24h) atmospheric solar tide
export function atmosphericTide(tHours, tideAmp = 1.0) {
  const s2 = tideAmp * Math.cos((2 * Math.PI * (tHours - 10)) / 12);
  const s1 = 0.35 * tideAmp * Math.cos((2 * Math.PI * (tHours - 6)) / 24);
  return s2 + s1;
}

// Evaluate synoptic + tidal + microbarom atmospheric pressure at time tHours (0..168+)
export function evaluatePressure(study, tHours, manualOffset = 0) {
  // Wrap t into [0, 168) for seamless repeating weekly chart
  const t = ((tHours % CHART_HOURS) + CHART_HOURS) % CHART_HOURS;
  let p = study.baseHpa;

  for (const f of study.features) {
    // Shortest signed distance on the 168h circle
    let dt = t - f.t;
    if (dt > CHART_HOURS * 0.5) dt -= CHART_HOURS;
    if (dt < -CHART_HOURS * 0.5) dt += CHART_HOURS;

    if (f.type === 'ridge') {
      p += f.amp * Math.exp(-(dt * dt) / (2 * f.width * f.width));
    } else if (f.type === 'asymmetricLow') {
      const w = dt < 0 ? f.widthBefore : f.widthAfter;
      p += f.amp * Math.exp(-(dt * dt) / (2 * w * w));
    } else if (f.type === 'cyclone') {
      const core = 0.62 * f.amp * Math.exp(-(dt * dt) / (2 * f.coreWidth * f.coreWidth));
      const outer = 0.38 * f.amp * Math.exp(-(dt * dt) / (2 * f.outerWidth * f.outerWidth));
      p += core + outer;
    } else if (f.type === 'front') {
      // Gradual fall before front, abrupt squall jump at dt = 0
      const preFall = f.dropAmp * Math.exp(-(dt * dt) / (2 * f.fallWidth * f.fallWidth));
      const step = 0.5 * (1 + Math.tanh(dt / f.jumpWidth));
      const postRecovery = f.riseAmp * step * Math.exp(-Math.max(0, dt) / 42);
      // Slight "barograph nose" overshoot right behind cold front
      const nose = 2.4 * Math.exp(-((dt - 2.2) * (dt - 2.2)) / 3.8);
      p += preFall + postRecovery + nose;
    }
  }

  p += atmosphericTide(tHours, study.tideAmp);
  p += microbaromRipple(tHours, study.gustAmp);
  p += manualOffset;

  return Math.max(CHART_MIN_HPA + 1, Math.min(CHART_MAX_HPA - 1, p));
}

// 3-hour WMO barometric tendency & FitzRoy maritime weather interpretation
export function classifyTendency(pNow, p3hAgo) {
  const delta = pNow - p3hAgo;
  const absD = Math.abs(delta);

  let rateLabel = 'Steady';
  let arrow = '→';
  let wmoCode = 4; // Steady

  if (delta <= -6.0) {
    rateLabel = 'Falling Very Rapidly';
    arrow = '↓↓';
    wmoCode = 7;
  } else if (delta <= -3.6) {
    rateLabel = 'Falling Rapidly';
    arrow = '↓';
    wmoCode = 7;
  } else if (delta <= -1.6) {
    rateLabel = 'Falling';
    arrow = '↘';
    wmoCode = 7;
  } else if (delta <= -0.4) {
    rateLabel = 'Falling Slowly';
    arrow = '↘';
    wmoCode = 6;
  } else if (delta >= 6.0) {
    rateLabel = 'Rising Very Rapidly';
    arrow = '↑↑';
    wmoCode = 2;
  } else if (delta >= 3.6) {
    rateLabel = 'Rising Rapidly';
    arrow = '↑';
    wmoCode = 2;
  } else if (delta >= 1.6) {
    rateLabel = 'Rising';
    arrow = '↗';
    wmoCode = 2;
  } else if (delta >= 0.4) {
    rateLabel = 'Rising Slowly';
    arrow = '↗';
    wmoCode = 1;
  }

  // Maritime forecast (FitzRoy / Admiralty rules)
  let forecast = 'Changeable coastal weather';
  let beaufort = 3;
  if (pNow < 975) {
    forecast = delta < 0 ? 'Severe Storm / Cyclonic Core' : 'Storm Center Passing — Heavy Swell';
    beaufort = 10;
  } else if (pNow < 992) {
    forecast = delta < -1.5 ? 'Gale Imminent — Reef Sails' : delta > 1.5 ? 'Gale Moderating — Clearing West' : 'Stormy & Squally';
    beaufort = delta < -1.5 ? 9 : 8;
  } else if (pNow < 1006) {
    forecast = delta < -1.8 ? 'Approaching Low — Rain & Rising Wind' : delta > 1.5 ? 'Showers Clearing — Freshening' : 'Unsettled / Coastal Rain';
    beaufort = delta < -1.8 ? 7 : 5;
  } else if (pNow < 1020) {
    forecast = delta < -1.8 ? 'Deteriorating — Front Approaching' : delta > 1.2 ? 'Improving — Fair Seas' : 'Fair & Moderate';
    beaufort = delta < -1.8 ? 6 : 3;
  } else {
    forecast = absD < 0.8 ? 'Settled Fine — Clear Horizon' : delta > 0 ? 'High Building — Crisp & Dry' : 'High Weakening Slowly';
    beaufort = 2;
  }

  return {
    delta3h: delta,
    rateLabel,
    arrow,
    wmoCode,
    forecast,
    beaufort,
  };
}

// Physical Vidie aneroid bellows + jeweled-pivot lever state with stiction & glass-tap impulse
export class AneroidMechanism {
  constructor(initialHpa = 1013.25) {
    this.trueHpa = initialHpa;
    this.indicatedHpa = initialHpa;
    this.velocity = 0;
    this.stictionBand = 0.42; // hPa of brass-pivot static friction until tapped or overcome
    this.tapEnergy = 0;
  }

  // Sailor's brass-glass tap: releases stiction and imparts tiny damped ring
  tap(impulse = 0.65) {
    this.tapEnergy = 1.0;
    // Slight directional kick toward true pressure + tiny elastic ring
    const diff = this.trueHpa - this.indicatedHpa;
    this.velocity += Math.sign(diff || 1) * impulse * 3.5 + (Math.random() - 0.5) * 0.8;
  }

  step(targetHpa, dtSec) {
    this.trueHpa = targetHpa;
    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    const err = this.trueHpa - this.indicatedHpa;

    // Effective stiction drops to 0 when recently tapped
    const effStiction = this.stictionBand * (1 - this.tapEnergy);
    this.tapEnergy = Math.max(0, this.tapEnergy - dt * 1.6);

    if (Math.abs(err) > effStiction || Math.abs(this.velocity) > 0.04) {
      // Underdamped spring-mass lever (omega_n ~ 14 rad/s, zeta ~ 0.42)
      const k = 196.0;
      const c = 11.8;
      const accel = k * err - c * this.velocity;
      this.velocity += accel * dt;
      this.indicatedHpa += this.velocity * dt;
    } else {
      this.velocity = 0;
    }

    // Clamp to physical brass stops
    this.indicatedHpa = Math.max(CHART_MIN_HPA, Math.min(CHART_MAX_HPA, this.indicatedHpa));
    return this.indicatedHpa;
  }

  // Compression fraction of the 7-cell Vidie vacuum stack (0 = expanded low pressure, 1 = compressed high pressure)
  bellowsCompression() {
    return (this.indicatedHpa - CHART_MIN_HPA) / (CHART_MAX_HPA - CHART_MIN_HPA);
  }
}

// Generate a complete 7-day sample array up to currentHour
export function sampleBarogram(study, endHour, stepHours = 0.25, manualOffset = 0) {
  const pts = [];
  const clampedEnd = Math.max(0, Math.min(CHART_HOURS, endHour));
  const count = Math.floor(clampedEnd / stepHours);
  for (let i = 0; i <= count; i++) {
    const h = i * stepHours;
    pts.push({ h, hpa: evaluatePressure(study, h, manualOffset) });
  }
  if (pts.length === 0 || pts[pts.length - 1].h < clampedEnd - 1e-6) {
    pts.push({ h: clampedEnd, hpa: evaluatePressure(study, clampedEnd, manualOffset) });
  }
  return pts;
}

export function formatDayHour(tHours) {
  const wrapped = ((tHours % CHART_HOURS) + CHART_HOURS) % CHART_HOURS;
  const dayIdx = Math.floor(wrapped / 24);
  const hr = Math.floor(wrapped % 24);
  const min = Math.floor((wrapped - Math.floor(wrapped)) * 60);
  return `${DAYS[dayIdx]} ${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}
