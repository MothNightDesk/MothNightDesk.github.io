// Planisphere — Exact Stereographic Star-Finder & Spherical Horizon Mathematics
// Pure ES module (browser + Node)

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const FINISHES = [
  {
    id: 'midnight-brass',
    name: 'Midnight Brass',
    bg: '#0b0e15',
    skyCenter: '#0d182b',
    skyEdge: '#070c16',
    maskOuter: '#171410',
    maskInner: '#100e0b',
    brass: '#cfa968',
    brassBright: '#ecd29b',
    brassDark: '#6b5228',
    grid: 'rgba(207, 169, 104, 0.16)',
    ecliptic: 'rgba(235, 192, 108, 0.42)',
    constLine: 'rgba(136, 178, 224, 0.42)',
    constLabel: 'rgba(174, 204, 236, 0.65)',
    starLabel: 'rgba(242, 235, 218, 0.88)',
    milkyWay: 'rgba(130, 165, 215, 0.11)',
    ink: '#efe6d4',
    isLight: false,
  },
  {
    id: 'antique-vellum',
    name: 'Antique Vellum',
    bg: '#1c1813',
    skyCenter: '#f3ead6',
    skyEdge: '#e3d5b8',
    maskOuter: '#33291e',
    maskInner: '#241c14',
    brass: '#c59d58',
    brassBright: '#e8cb8e',
    brassDark: '#5b431f',
    grid: 'rgba(84, 66, 44, 0.18)',
    ecliptic: 'rgba(164, 72, 42, 0.48)',
    constLine: 'rgba(62, 82, 108, 0.46)',
    constLabel: 'rgba(72, 56, 38, 0.72)',
    starLabel: 'rgba(38, 29, 19, 0.90)',
    milkyWay: 'rgba(120, 105, 82, 0.12)',
    ink: '#2a2117',
    isLight: true,
  },
  {
    id: 'cyanotype',
    name: 'Cyanotype Atlas',
    bg: '#08121f',
    skyCenter: '#123862',
    skyEdge: '#0a2240',
    maskOuter: '#0a1829',
    maskInner: '#06111e',
    brass: '#a7cde8',
    brassBright: '#ddf0ff',
    brassDark: '#365878',
    grid: 'rgba(180, 220, 248, 0.18)',
    ecliptic: 'rgba(218, 240, 255, 0.46)',
    constLine: 'rgba(198, 232, 255, 0.44)',
    constLabel: 'rgba(198, 230, 252, 0.70)',
    starLabel: 'rgba(240, 249, 255, 0.92)',
    milkyWay: 'rgba(205, 235, 255, 0.13)',
    ink: '#e8f5ff',
    isLight: false,
  },
  {
    id: 'red-lamp',
    name: 'Red Night-Lamp',
    bg: '#0c0505',
    skyCenter: '#1c0808',
    skyEdge: '#0e0303',
    maskOuter: '#140606',
    maskInner: '#0b0303',
    brass: '#c45242',
    brassBright: '#e87868',
    brassDark: '#591e17',
    grid: 'rgba(212, 88, 72, 0.17)',
    ecliptic: 'rgba(236, 118, 92, 0.42)',
    constLine: 'rgba(206, 78, 66, 0.44)',
    constLabel: 'rgba(220, 110, 96, 0.68)',
    starLabel: 'rgba(255, 190, 178, 0.88)',
    milkyWay: 'rgba(190, 62, 52, 0.10)',
    ink: '#ffd8cf',
    isLight: false,
  },
];

export const LOCATIONS = [
  { id: 'cape-kiri', name: 'Cape Kiri (35°N)', lat: 35.0 },
  { id: 'paris', name: 'Paris (49°N)', lat: 48.9 },
  { id: 'reykjavik', name: 'Reykjavik (64°N)', lat: 64.1 },
  { id: 'honolulu', name: 'Honolulu (21°N)', lat: 21.3 },
];

export const SKY_PRESETS = [
  { id: 'new-year-3am', name: "New Year's 3AM", month: 1, day: 1, hour: 3.0 },
  { id: 'winter-orion', name: 'Winter Orion', month: 1, day: 15, hour: 21.5 },
  { id: 'spring-leo', name: 'Spring Leo', month: 4, day: 15, hour: 22.0 },
  { id: 'summer-tri', name: 'Summer Triangle', month: 7, day: 15, hour: 23.0 },
  { id: 'autumn-peg', name: 'Autumn Pegasus', month: 10, day: 15, hour: 22.0 },
  { id: 'live-now', name: 'Live Clock', month: 1, day: 1, hour: 12.5, isLive: true },
];

// Real J2000 Bright Star Catalog (~105 stars across 20 Northern & Equatorial Constellations)
// Fields: id, name (optional), con (constellation), ra (hours 0..24), dec (deg), mag, bv (color index), note
export const STARS = [
  // Ursa Minor
  { id: 'polaris', name: 'Polaris', con: 'Ursa Minor', ra: 2.530, dec: 89.26, mag: 1.98, bv: 0.60, note: 'North Star · F7 supergiant 433 ly' },
  { id: 'kochab', name: 'Kochab', con: 'Ursa Minor', ra: 14.845, dec: 74.16, mag: 2.08, bv: 1.47, note: 'Guardian of the Pole · K4 orange giant' },
  { id: 'pherkad', name: 'Pherkad', con: 'Ursa Minor', ra: 15.345, dec: 71.83, mag: 3.05, bv: 0.05 },
  { id: 'yildun', con: 'Ursa Minor', ra: 17.537, dec: 86.59, mag: 4.35, bv: 0.02 },
  { id: 'eps_umi', con: 'Ursa Minor', ra: 16.766, dec: 82.04, mag: 4.23, bv: 0.89 },
  { id: 'zeta_umi', con: 'Ursa Minor', ra: 15.734, dec: 77.79, mag: 4.32, bv: 0.04 },
  { id: 'eta_umi', con: 'Ursa Minor', ra: 16.292, dec: 75.76, mag: 4.95, bv: 0.37 },

  // Ursa Major
  { id: 'dubhe', name: 'Dubhe', con: 'Ursa Major', ra: 11.062, dec: 61.75, mag: 1.79, bv: 1.07, note: 'Pointer star toward Polaris · 123 ly' },
  { id: 'merak', name: 'Merak', con: 'Ursa Major', ra: 11.031, dec: 56.38, mag: 2.37, bv: -0.02 },
  { id: 'phecda', name: 'Phecda', con: 'Ursa Major', ra: 11.897, dec: 53.69, mag: 2.44, bv: 0.00 },
  { id: 'megrez', con: 'Ursa Major', ra: 12.257, dec: 57.03, mag: 3.31, bv: 0.08 },
  { id: 'alioth', name: 'Alioth', con: 'Ursa Major', ra: 12.900, dec: 55.96, mag: 1.77, bv: -0.02, note: 'Brightest star of the Big Dipper · 83 ly' },
  { id: 'mizar', name: 'Mizar', con: 'Ursa Major', ra: 13.399, dec: 54.93, mag: 2.23, bv: 0.02, note: 'Famous naked-eye double with Alcor' },
  { id: 'alkaid', name: 'Alkaid', con: 'Ursa Major', ra: 13.792, dec: 49.31, mag: 1.86, bv: -0.19 },

  // Cassiopeia
  { id: 'caph', name: 'Caph', con: 'Cassiopeia', ra: 0.153, dec: 59.15, mag: 2.27, bv: 0.34 },
  { id: 'schedar', name: 'Schedar', con: 'Cassiopeia', ra: 0.675, dec: 56.54, mag: 2.23, bv: 1.17, note: 'Warm orange giant in Cassiopeia W' },
  { id: 'gamma_cas', name: 'Navi', con: 'Cassiopeia', ra: 0.945, dec: 60.72, mag: 2.47, bv: -0.15 },
  { id: 'ruchbah', name: 'Ruchbah', con: 'Cassiopeia', ra: 1.430, dec: 60.24, mag: 2.68, bv: 0.13 },
  { id: 'segin', con: 'Cassiopeia', ra: 1.906, dec: 63.67, mag: 3.38, bv: -0.15 },

  // Orion
  { id: 'betelgeuse', name: 'Betelgeuse', con: 'Orion', ra: 5.919, dec: 7.41, mag: 0.42, bv: 1.85, note: 'Crimson M2 supergiant · 548 ly' },
  { id: 'rigel', name: 'Rigel', con: 'Orion', ra: 5.242, dec: -8.20, mag: 0.13, bv: -0.03, note: 'Blue-white B8 supergiant · 863 ly' },
  { id: 'bellatrix', name: 'Bellatrix', con: 'Orion', ra: 5.419, dec: 6.35, mag: 1.64, bv: -0.22 },
  { id: 'mintaka', con: 'Orion', ra: 5.533, dec: -0.30, mag: 2.23, bv: -0.22 },
  { id: 'alnilam', name: 'Alnilam', con: 'Orion', ra: 5.604, dec: -1.20, mag: 1.69, bv: -0.18, note: 'Center jewel of Orion\'s Belt · 2,000 ly' },
  { id: 'alnitak', con: 'Orion', ra: 5.679, dec: -1.94, mag: 1.77, bv: -0.21 },
  { id: 'saiph', name: 'Saiph', con: 'Orion', ra: 5.796, dec: -9.67, mag: 2.09, bv: -0.17 },

  // Canis Major
  { id: 'sirius', name: 'Sirius', con: 'Canis Major', ra: 6.752, dec: -16.72, mag: -1.46, bv: 0.00, note: 'Brightest star in Earth\'s night sky · 8.6 ly' },
  { id: 'mirzam', con: 'Canis Major', ra: 6.378, dec: -17.96, mag: 1.98, bv: -0.23 },
  { id: 'wezen', con: 'Canis Major', ra: 7.140, dec: -26.39, mag: 1.84, bv: 0.68 },
  { id: 'adhara', name: 'Adhara', con: 'Canis Major', ra: 6.977, dec: -28.97, mag: 1.50, bv: -0.21 },
  { id: 'aludra', con: 'Canis Major', ra: 7.402, dec: -29.30, mag: 2.45, bv: -0.08 },

  // Canis Minor
  { id: 'procyon', name: 'Procyon', con: 'Canis Minor', ra: 7.655, dec: 5.22, mag: 0.34, bv: 0.42, note: 'Winter Triangle anchor · 11.5 ly' },
  { id: 'gomeisa', con: 'Canis Minor', ra: 7.452, dec: 8.29, mag: 2.90, bv: -0.09 },

  // Taurus
  { id: 'aldebaran', name: 'Aldebaran', con: 'Taurus', ra: 4.599, dec: 16.51, mag: 0.85, bv: 1.54, note: 'Fiery eye of Taurus · K5 giant 65 ly' },
  { id: 'elnath', name: 'Elnath', con: 'Taurus', ra: 5.438, dec: 28.61, mag: 1.65, bv: -0.13 },
  { id: 'alcyone', name: 'Pleiades', con: 'Taurus', ra: 3.791, dec: 24.11, mag: 2.87, bv: -0.09, note: 'Seven Sisters open cluster (M45) · 444 ly' },
  { id: 'zeta_tau', con: 'Taurus', ra: 5.627, dec: 21.14, mag: 3.00, bv: -0.19 },
  { id: 'gamma_tau', con: 'Taurus', ra: 4.330, dec: 15.63, mag: 3.65, bv: 0.99 },
  { id: 'eps_tau', con: 'Taurus', ra: 4.477, dec: 19.18, mag: 3.53, bv: 1.01 },

  // Gemini
  { id: 'pollux', name: 'Pollux', con: 'Gemini', ra: 7.755, dec: 28.03, mag: 1.14, bv: 1.00, note: 'Golden twin of Gemini · 34 ly' },
  { id: 'castor', name: 'Castor', con: 'Gemini', ra: 7.577, dec: 31.89, mag: 1.58, bv: 0.03, note: 'Sextuple star system · 51 ly' },
  { id: 'alhena', name: 'Alhena', con: 'Gemini', ra: 6.629, dec: 16.40, mag: 1.93, bv: 0.00 },
  { id: 'mu_gem', con: 'Gemini', ra: 6.383, dec: 22.51, mag: 2.88, bv: 1.64 },
  { id: 'eps_gem', con: 'Gemini', ra: 6.732, dec: 25.13, mag: 2.98, bv: 1.40 },
  { id: 'delta_gem', con: 'Gemini', ra: 7.335, dec: 21.98, mag: 3.53, bv: 0.34 },

  // Auriga
  { id: 'capella', name: 'Capella', con: 'Auriga', ra: 5.278, dec: 46.00, mag: 0.08, bv: 0.80, note: 'Golden twin-giant beacon · 43 ly' },
  { id: 'menkalinan', name: 'Menkalinan', con: 'Auriga', ra: 5.992, dec: 44.95, mag: 1.90, bv: 0.03 },
  { id: 'theta_aur', con: 'Auriga', ra: 5.995, dec: 37.21, mag: 2.62, bv: -0.08 },
  { id: 'iota_aur', con: 'Auriga', ra: 4.950, dec: 33.17, mag: 2.69, bv: 1.53 },

  // Perseus
  { id: 'mirfak', name: 'Mirfak', con: 'Perseus', ra: 3.405, dec: 49.86, mag: 1.79, bv: 0.48, note: 'Yellow-white supergiant in Perseus cluster' },
  { id: 'algol', name: 'Algol', con: 'Perseus', ra: 3.136, dec: 40.96, mag: 2.12, bv: -0.05, note: 'Eclipsing binary winking every 2.87 days' },
  { id: 'eps_per', con: 'Perseus', ra: 3.964, dec: 40.01, mag: 2.89, bv: -0.18 },
  { id: 'zeta_per', con: 'Perseus', ra: 3.902, dec: 31.88, mag: 2.85, bv: 0.12 },
  { id: 'delta_per', con: 'Perseus', ra: 3.715, dec: 47.79, mag: 3.01, bv: -0.13 },
  { id: 'eta_per', con: 'Perseus', ra: 2.845, dec: 55.90, mag: 3.76, bv: 1.69 },

  // Cygnus
  { id: 'deneb', name: 'Deneb', con: 'Cygnus', ra: 20.691, dec: 45.28, mag: 1.25, bv: 0.09, note: 'Luminous supergiant · Summer Triangle · 2,600 ly' },
  { id: 'sadr', name: 'Sadr', con: 'Cygnus', ra: 20.370, dec: 40.26, mag: 2.20, bv: 0.68 },
  { id: 'gienah_cyg', con: 'Cygnus', ra: 20.770, dec: 33.97, mag: 2.46, bv: 1.03 },
  { id: 'delta_cyg', con: 'Cygnus', ra: 19.750, dec: 45.13, mag: 2.87, bv: -0.03 },
  { id: 'albireo', name: 'Albireo', con: 'Cygnus', ra: 19.512, dec: 27.96, mag: 3.08, bv: 1.13, note: 'Gold & sapphire telescopic double star' },

  // Lyra
  { id: 'vega', name: 'Vega', con: 'Lyra', ra: 18.616, dec: 38.78, mag: 0.03, bv: 0.00, note: 'Sapphire-white beacon · Summer Triangle · 25 ly' },
  { id: 'sheliak', con: 'Lyra', ra: 18.835, dec: 33.36, mag: 3.45, bv: 0.00 },
  { id: 'sulafat', con: 'Lyra', ra: 18.982, dec: 32.69, mag: 3.24, bv: -0.05 },
  { id: 'delta2_lyr', con: 'Lyra', ra: 18.908, dec: 36.90, mag: 4.30, bv: 1.67 },
  { id: 'zeta_lyr', con: 'Lyra', ra: 18.746, dec: 37.60, mag: 4.36, bv: 0.19 },

  // Aquila
  { id: 'altair', name: 'Altair', con: 'Aquila', ra: 19.846, dec: 8.87, mag: 0.77, bv: 0.22, note: 'Rapidly spinning star · Summer Triangle · 17 ly' },
  { id: 'tarazed', con: 'Aquila', ra: 19.771, dec: 10.61, mag: 2.72, bv: 1.52 },
  { id: 'alshain', con: 'Aquila', ra: 19.922, dec: 6.41, mag: 3.71, bv: 0.86 },
  { id: 'zeta_aql', con: 'Aquila', ra: 19.090, dec: 13.86, mag: 2.99, bv: 0.01 },
  { id: 'theta_aql', con: 'Aquila', ra: 20.188, dec: -0.82, mag: 3.23, bv: -0.07 },
  { id: 'delta_aql', con: 'Aquila', ra: 19.425, dec: 3.11, mag: 3.36, bv: 0.32 },

  // Leo
  { id: 'regulus', name: 'Regulus', con: 'Leo', ra: 10.140, dec: 11.97, mag: 1.35, bv: -0.11, note: 'Heart of the Lion on the Ecliptic · 79 ly' },
  { id: 'denebola', name: 'Denebola', con: 'Leo', ra: 11.818, dec: 14.57, mag: 2.14, bv: 0.09 },
  { id: 'algieba', name: 'Algieba', con: 'Leo', ra: 10.333, dec: 19.84, mag: 2.08, bv: 1.15 },
  { id: 'zosma', con: 'Leo', ra: 11.235, dec: 20.52, mag: 2.56, bv: 0.12 },
  { id: 'theta_leo', con: 'Leo', ra: 11.237, dec: 15.43, mag: 3.34, bv: -0.01 },
  { id: 'eta_leo', con: 'Leo', ra: 10.122, dec: 16.76, mag: 3.52, bv: -0.03 },
  { id: 'zeta_leo', con: 'Leo', ra: 10.278, dec: 23.42, mag: 3.44, bv: 0.31 },
  { id: 'eps_leo', con: 'Leo', ra: 9.764, dec: 23.77, mag: 2.98, bv: 0.80 },

  // Boötes
  { id: 'arcturus', name: 'Arcturus', con: 'Boötes', ra: 14.261, dec: 19.18, mag: -0.05, bv: 1.23, note: 'Brightest star of the northern sky · 37 ly' },
  { id: 'izar', name: 'Izar', con: 'Boötes', ra: 14.750, dec: 27.07, mag: 2.37, bv: 0.97 },
  { id: 'muphrid', con: 'Boötes', ra: 13.911, dec: 18.40, mag: 2.68, bv: 0.58 },
  { id: 'seginus', con: 'Boötes', ra: 14.535, dec: 38.31, mag: 3.03, bv: 0.19 },
  { id: 'nekkar', con: 'Boötes', ra: 15.032, dec: 40.39, mag: 3.50, bv: 0.97 },
  { id: 'delta_boo', con: 'Boötes', ra: 15.258, dec: 33.31, mag: 3.47, bv: 0.95 },

  // Virgo (Spica)
  { id: 'spica', name: 'Spica', con: 'Virgo', ra: 13.420, dec: -11.16, mag: 0.97, bv: -0.23, note: 'Blue-white B1 binary on the Ecliptic · 250 ly' },
  { id: 'porrima', con: 'Virgo', ra: 12.694, dec: -1.45, mag: 2.74, bv: 0.36 },
  { id: 'vindemiatrix', con: 'Virgo', ra: 13.036, dec: 10.96, mag: 2.83, bv: 0.94 },
  { id: 'zeta_vir', con: 'Virgo', ra: 13.578, dec: -0.60, mag: 3.37, bv: 0.11 },

  // Pegasus & Andromeda
  { id: 'markab', name: 'Markab', con: 'Pegasus', ra: 23.079, dec: 15.21, mag: 2.49, bv: -0.04 },
  { id: 'scheat', name: 'Scheat', con: 'Pegasus', ra: 23.063, dec: 28.08, mag: 2.42, bv: 1.67 },
  { id: 'algenib', name: 'Algenib', con: 'Pegasus', ra: 0.221, dec: 15.18, mag: 2.83, bv: -0.23 },
  { id: 'enif', name: 'Enif', con: 'Pegasus', ra: 21.736, dec: 9.88, mag: 2.38, bv: 1.52 },
  { id: 'alpheratz', name: 'Alpheratz', con: 'Andromeda', ra: 0.140, dec: 29.09, mag: 2.06, bv: -0.11, note: 'Corner of the Great Square of Pegasus' },
  { id: 'mirach', name: 'Mirach', con: 'Andromeda', ra: 1.162, dec: 35.62, mag: 2.06, bv: 1.58, note: 'Guide star to the Andromeda Galaxy (M31)' },
  { id: 'almach', name: 'Almach', con: 'Andromeda', ra: 2.065, dec: 42.33, mag: 2.10, bv: 1.20 },

  // Draco
  { id: 'eltanin', name: 'Eltanin', con: 'Draco', ra: 17.943, dec: 51.49, mag: 2.23, bv: 1.52, note: 'Zenith star of London · orange giant' },
  { id: 'rastaban', con: 'Draco', ra: 17.507, dec: 52.30, mag: 2.79, bv: 0.98 },
  { id: 'kuma', con: 'Draco', ra: 17.537, dec: 55.18, mag: 4.88, bv: 0.25 },
  { id: 'xi_dra', con: 'Draco', ra: 17.892, dec: 56.87, mag: 3.75, bv: 1.18 },
  { id: 'altais', con: 'Draco', ra: 19.209, dec: 67.66, mag: 3.07, bv: 1.00 },
  { id: 'eta_dra', con: 'Draco', ra: 16.400, dec: 61.51, mag: 2.74, bv: 0.91 },
  { id: 'thuban', name: 'Thuban', con: 'Draco', ra: 14.073, dec: 64.38, mag: 3.65, bv: -0.05, note: 'Ancient Pole Star of the Great Pyramids (2600 BCE)' },

  // Cepheus
  { id: 'alderamin', name: 'Alderamin', con: 'Cepheus', ra: 21.310, dec: 62.59, mag: 2.44, bv: 0.22 },
  { id: 'alfirk', con: 'Cepheus', ra: 21.478, dec: 70.56, mag: 3.23, bv: -0.22 },
  { id: 'errai', con: 'Cepheus', ra: 23.656, dec: 77.63, mag: 3.21, bv: 1.03 },
  { id: 'iota_cep', con: 'Cepheus', ra: 22.828, dec: 66.20, mag: 3.52, bv: 1.05 },
  { id: 'zeta_cep', con: 'Cepheus', ra: 22.181, dec: 58.20, mag: 3.35, bv: 1.57 },

  // Corona Borealis
  { id: 'alphecca', name: 'Alphecca', con: 'Corona Bor.', ra: 15.578, dec: 26.71, mag: 2.23, bv: -0.02, note: 'Jewel of the Northern Crown · 75 ly' },
  { id: 'nusakan', con: 'Corona Bor.', ra: 15.464, dec: 29.11, mag: 3.68, bv: 0.28 },
  { id: 'gamma_crb', con: 'Corona Bor.', ra: 15.712, dec: 26.30, mag: 3.84, bv: -0.01 },
  { id: 'delta_crb', con: 'Corona Bor.', ra: 15.826, dec: 26.07, mag: 4.63, bv: 0.80 },

  // Scorpius (northern jewel)
  { id: 'antares', name: 'Antares', con: 'Scorpius', ra: 16.490, dec: -26.43, mag: 0.96, bv: 1.83, note: 'Heart of the Scorpion · red supergiant 550 ly' },
  { id: 'dschubba', con: 'Scorpius', ra: 16.006, dec: -22.62, mag: 2.32, bv: -0.12 },
  { id: 'graffias', con: 'Scorpius', ra: 16.091, dec: -19.81, mag: 2.62, bv: -0.07 },
  { id: 'pi_sco', con: 'Scorpius', ra: 15.981, dec: -26.11, mag: 2.89, bv: -0.19 },
];

export const STAR_MAP = Object.fromEntries(STARS.map((s) => [s.id, s]));

export const CONSTELLATIONS = [
  { name: 'Ursa Minor', labelAt: 'kochab', lines: [['polaris', 'yildun', 'eps_umi', 'zeta_umi', 'kochab', 'pherkad', 'eta_umi', 'zeta_umi']] },
  { name: 'Ursa Major', labelAt: 'alioth', lines: [['dubhe', 'merak', 'phecda', 'megrez', 'dubhe'], ['megrez', 'alioth', 'mizar', 'alkaid']] },
  { name: 'Cassiopeia', labelAt: 'schedar', lines: [['caph', 'schedar', 'gamma_cas', 'ruchbah', 'segin']] },
  { name: 'Orion', labelAt: 'alnilam', lines: [['betelgeuse', 'bellatrix', 'mintaka', 'alnilam', 'alnitak', 'betelgeuse'], ['mintaka', 'rigel', 'saiph', 'alnitak']] },
  { name: 'Canis Major', labelAt: 'sirius', lines: [['mirzam', 'sirius', 'wezen', 'adhara'], ['wezen', 'aludra']] },
  { name: 'Canis Minor', labelAt: 'procyon', lines: [['procyon', 'gomeisa']] },
  { name: 'Taurus', labelAt: 'aldebaran', lines: [['elnath', 'eps_tau', 'gamma_tau', 'aldebaran', 'zeta_tau'], ['eps_tau', 'alcyone']] },
  { name: 'Gemini', labelAt: 'pollux', lines: [['castor', 'eps_gem', 'mu_gem'], ['pollux', 'delta_gem', 'alhena'], ['castor', 'pollux']] },
  { name: 'Auriga', labelAt: 'capella', lines: [['capella', 'menkalinan', 'theta_aur', 'elnath', 'iota_aur', 'capella']] },
  { name: 'Perseus', labelAt: 'mirfak', lines: [['eta_per', 'mirfak', 'delta_per', 'eps_per', 'zeta_per'], ['mirfak', 'algol']] },
  { name: 'Cygnus', labelAt: 'sadr', lines: [['deneb', 'sadr', 'albireo'], ['delta_cyg', 'sadr', 'gienah_cyg']] },
  { name: 'Lyra', labelAt: 'vega', lines: [['vega', 'zeta_lyr', 'delta2_lyr', 'sulafat', 'sheliak', 'zeta_lyr']] },
  { name: 'Aquila', labelAt: 'altair', lines: [['zeta_aql', 'tarazed', 'altair', 'alshain', 'theta_aql'], ['altair', 'delta_aql']] },
  { name: 'Leo', labelAt: 'regulus', lines: [['eps_leo', 'zeta_leo', 'algieba', 'eta_leo', 'regulus', 'theta_leo', 'denebola', 'zosma', 'algieba']] },
  { name: 'Boötes', labelAt: 'arcturus', lines: [['muphrid', 'arcturus', 'izar', 'delta_boo', 'nekkar', 'seginus', 'arcturus']] },
  { name: 'Virgo', labelAt: 'spica', lines: [['vindemiatrix', 'porrima', 'spica', 'zeta_vir', 'vindemiatrix']] },
  { name: 'Pegasus', labelAt: 'markab', lines: [['markab', 'scheat', 'alpheratz', 'algenib', 'markab'], ['markab', 'enif']] },
  { name: 'Andromeda', labelAt: 'mirach', lines: [['alpheratz', 'mirach', 'almach']] },
  { name: 'Draco', labelAt: 'eltanin', lines: [['eltanin', 'rastaban', 'kuma', 'xi_dra', 'eltanin'], ['xi_dra', 'altais', 'eta_dra', 'thuban']] },
  { name: 'Cepheus', labelAt: 'alderamin', lines: [['alderamin', 'alfirk', 'errai', 'iota_cep', 'zeta_cep', 'alderamin'], ['alfirk', 'iota_cep']] },
  { name: 'Corona Bor.', labelAt: 'alphecca', lines: [['nusakan', 'alphecca', 'gamma_crb', 'delta_crb']] },
  { name: 'Scorpius', labelAt: 'antares', lines: [['graffias', 'dschubba', 'antares'], ['pi_sco', 'dschubba']] },
];

// Maximum declination shown at outer edge of star disc: -30°
export const DEC_MIN = -30;
const TAN_MAX = Math.tan(((90 - DEC_MIN) * DEG) / 2); // tan(60°) = sqrt(3)

// Stereographic radial distance r in [0, 1] for declination decDeg in [-30, +90]
export function decToRadius(decDeg) {
  return Math.tan(((90 - decDeg) * DEG) / 2) / TAN_MAX;
}

// Convert day-of-year (1..365) & local mean solar hour (0..24) to Local Sidereal Time (hours 0..24).
// Reference: Vernal Equinox (~Mar 20, day 79) at local midnight (0h) has LST ~ 12.0h;
// At Sept 22 (day 265) local midnight, LST ~ 0.0h.
export function localSiderealTimeHours(month, day, hourLocal) {
  const monthDays = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const doy = monthDays[Math.max(0, Math.min(11, month - 1))] + day;
  // Days since J2000-aligned vernal equinox (Mar 20.5 = day 79.5)
  const daysFromEq = doy - 79.5 + hourLocal / 24.0;
  // Sidereal advance: 24h per tropical year (365.2422 d) + solar hour
  let lst = 12.0 + (daysFromEq / 365.2422) * 24.0 + hourLocal;
  lst = ((lst % 24) + 24) % 24;
  return lst;
}

// Project (raHours, decDeg) onto the planisphere's fixed screen plane (South = +Y down,
// North = -Y up, East = -X left, West = +X right — classic sky-chart looking overhead!)
export function projectStar(raHours, decDeg, lstHours) {
  const r = decToRadius(decDeg);
  // Hour angle HA = LST - RA (positive = west of meridian, negative = east of meridian)
  const haRad = (lstHours - raHours) * 15 * DEG;
  // On sky map held overhead with North at top (-Y) and South at bottom (+Y):
  // Meridian (HA = 0) lies along +Y (south of pole) or -Y (north of pole);
  // Positive HA (west) is to the RIGHT (+X); Negative HA (east) is to the LEFT (-X).
  const x = r * Math.sin(haRad);
  const y = r * Math.cos(haRad);
  return { x, y, r };
}

// Exact spherical astronomy: Altitude & Azimuth (degrees) for (raHours, decDeg) at (lstHours, latDeg)
// Azimuth: 0° = N, 90° = E, 180° = S, 270° = W
export function eqToAltAz(raHours, decDeg, lstHours, latDeg) {
  const ha = (lstHours - raHours) * 15 * DEG;
  const dec = decDeg * DEG;
  const lat = latDeg * DEG;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD;

  const cosAlt = Math.cos(alt * DEG);
  let az = 0;
  if (cosAlt > 1e-8) {
    const sinAz = (-Math.cos(dec) * Math.sin(ha)) / cosAlt;
    const cosAz = (Math.sin(dec) - Math.sin(lat) * sinAlt) / (Math.cos(lat) * cosAlt);
    az = (Math.atan2(sinAz, cosAz) * RAD + 360) % 360;
  }
  return { alt, az };
}

// Exact horizon aperture curve for observer latitude latDeg in planisphere plane coords:
// Horizon satisfies sin(alt) = 0 => tan(dec) = -cos(HA) / tan(lat).
export function horizonPolygon(latDeg, samples = 180) {
  const latRad = latDeg * DEG;
  const tanLat = Math.tan(latRad);
  const pts = [];
  for (let i = 0; i < samples; i++) {
    const haRad = (i / samples) * Math.PI * 2;
    const decRad = Math.atan(-Math.cos(haRad) / tanLat);
    const decDeg = decRad * RAD;
    const r = decToRadius(decDeg);
    pts.push({
      x: r * Math.sin(haRad),
      y: r * Math.cos(haRad),
      haDeg: (haRad * RAD) % 360,
      decDeg,
    });
  }
  return pts;
}

// Spectral B-V color index to crisp star RGB
export function bvToRgb(bv, isLight = false) {
  if (isLight) {
    // Copperplate ink tones on antique vellum
    if (bv > 1.2) return '#7c3219';
    if (bv < 0.0) return '#1f3654';
    return '#2b2218';
  }
  if (bv < -0.1) return '#b9d8ff';
  if (bv < 0.15) return '#eef5ff';
  if (bv < 0.55) return '#fff8e5';
  if (bv < 1.05) return '#ffe3a8';
  if (bv < 1.45) return '#ffc37c';
  return '#ff9e68';
}

export function formatLST(hours) {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

export function formatHour(hours) {
  const norm = ((hours % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
