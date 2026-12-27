// Kiri Line — 10 Handcrafted Nocturnal Coastal Railway Levels
// Coordinate space: 1000 x 600

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KiriLevels = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LEVELS = [
    // =========================================================================
    // LEVEL 1: Cape Kiri Pier (1 train, 1 switch)
    // =========================================================================
    {
      id: 1,
      roman: 'I',
      title: 'Cape Kiri Pier',
      subtitle: 'Throw the brass switch to guide the 3:00 AM mail car to the Amber Halt.',
      hint: 'Click the glowing switch junction before pressing Dispatch (Space).',
      coastline: [[0, 470], [220, 455], [480, 485], [760, 460], [1000, 490]],
      nodes: {
        dep:   { x: 110, y: 310, type: 'station', role: 'origin', label: 'Pier Depot', color: 'amber' },
        sw1:   { x: 460, y: 310, type: 'switch', trunk: 'e1', branch0: 'e2', branch1: 'e3', initial: 0 },
        north: { x: 850, y: 200, type: 'station', role: 'dest', label: 'Basalt Siding', color: 'jade' },
        south: { x: 850, y: 410, type: 'station', role: 'dest', label: 'Amber Halt', color: 'amber' },
      },
      edges: [
        { id: 'e1', a: 'dep', b: 'sw1', angA: 0, angB: 180 },
        { id: 'e2', a: 'sw1', b: 'north', angA: 0, angB: 180 },
        { id: 'e3', a: 'sw1', b: 'south', angA: 0, angB: 180, bridge: true },
      ],
      mailbags: [
        { id: 'm1', edge: 'e3', t: 0.52 },
      ],
      trains: [
        { id: 't1', name: 'Amber Mail', color: 'amber', edge: 'e1', dir: 1, dest: 'south', speed: 110, delay: 0 },
      ],
      solution: {
        pre: [{ kind: 'switch', id: 'sw1' }],
        timed: [],
      },
    },

    // =========================================================================
    // LEVEL 2: Cedar Fork (2 trains, staggered starts, 2 switches)
    // =========================================================================
    {
      id: 2,
      roman: 'II',
      title: 'Cedar Fork',
      subtitle: 'Two staggered cars depart from the pier. Switch the track between them.',
      hint: 'Route the Amber car first, then flip the fork while the Jade car approaches.',
      coastline: [[0, 505], [300, 480], [640, 515], [1000, 470]],
      nodes: {
        dep:   { x: 95,  y: 300, type: 'station', role: 'origin', label: 'Kiri Depot', color: 'amber' },
        sw1:   { x: 370, y: 300, type: 'switch', trunk: 'e1', branch0: 'e2', branch1: 'e3', initial: 0 },
        sw2:   { x: 640, y: 210, type: 'switch', trunk: 'e2', branch0: 'e4', branch1: 'e5', initial: 0 },
        d1:    { x: 890, y: 145, type: 'station', role: 'dest', label: 'Lanternwood', color: 'jade' },
        d2:    { x: 890, y: 280, type: 'station', role: 'dest', label: 'Pine Siding', color: 'coral' },
        d3:    { x: 890, y: 415, type: 'station', role: 'dest', label: 'Footbridge', color: 'amber' },
      },
      edges: [
        { id: 'e1', a: 'dep', b: 'sw1', angA: 0, angB: 180 },
        { id: 'e2', a: 'sw1', b: 'sw2', angA: 0, angB: 180 },
        { id: 'e3', a: 'sw1', b: 'd3',  angA: 0, angB: 180, bridge: true },
        { id: 'e4', a: 'sw2', b: 'd1',  angA: 0, angB: 180 },
        { id: 'e5', a: 'sw2', b: 'd2',  angA: 0, angB: 180 },
      ],
      mailbags: [
        { id: 'm1', edge: 'e3', t: 0.55 },
        { id: 'm2', edge: 'e4', t: 0.55 },
      ],
      trains: [
        { id: 't1', name: 'Amber Local', color: 'amber', edge: 'e1', dir: 1, dest: 'd3', speed: 105, delay: 0 },
        { id: 't2', name: 'Jade Local',  color: 'jade',  edge: 'e1', dir: 1, dest: 'd1', speed: 105, delay: 3.2 },
      ],
      solution: {
        pre: [{ kind: 'switch', id: 'sw1' }],
        timed: [{ at: 3.1, kind: 'switch', id: 'sw1' }],
      },
    },

    // =========================================================================
    // LEVEL 3: The Passing Siding (Introduces Semaphore Signal)
    // =========================================================================
    {
      id: 3,
      roman: 'III',
      title: 'The Passing Siding',
      subtitle: 'Two cars merge onto the wooden trestle. Hold one at the semaphore.',
      hint: 'Click the crimson/teal Semaphore to HOLD the Jade car until Amber crosses the bridge.',
      coastline: [[0, 495], [260, 470], [520, 450], [780, 480], [1000, 455]],
      nodes: {
        depA: { x: 100, y: 205, type: 'station', role: 'origin', label: 'North Yard', color: 'amber' },
        depB: { x: 100, y: 395, type: 'station', role: 'origin', label: 'South Yard', color: 'jade' },
        semB: { x: 280, y: 395, type: 'semaphore', initial: 1 },
        swM:  { x: 420, y: 300, type: 'switch', trunk: 'eMid', branch0: 'eA', branch1: 'eB2', initial: 0 },
        swS:  { x: 680, y: 300, type: 'switch', trunk: 'eMid', branch0: 'eOutA', branch1: 'eOutB', initial: 0 },
        dstA: { x: 900, y: 200, type: 'station', role: 'dest', label: 'Glasshouse', color: 'amber' },
        dstB: { x: 900, y: 400, type: 'station', role: 'dest', label: 'Moss Quay', color: 'jade' },
      },
      edges: [
        { id: 'eA',    a: 'depA', b: 'swM',  angA: 0, angB: 180 },
        { id: 'eB1',   a: 'depB', b: 'semB', angA: 0, angB: 180 },
        { id: 'eB2',   a: 'semB', b: 'swM',  angA: 0, angB: 180 },
        { id: 'eMid',  a: 'swM',  b: 'swS',  angA: 0, angB: 180, bridge: true },
        { id: 'eOutA', a: 'swS',  b: 'dstA', angA: 0, angB: 180 },
        { id: 'eOutB', a: 'swS',  b: 'dstB', angA: 0, angB: 180 },
      ],
      mailbags: [
        { id: 'm1', edge: 'eMid', t: 0.5 },
      ],
      trains: [
        { id: 't1', name: 'Amber Mail', color: 'amber', edge: 'eA',  dir: 1, dest: 'dstA', speed: 102, delay: 0 },
        { id: 't2', name: 'Jade Mail',  color: 'jade',  edge: 'eB1', dir: 1, dest: 'dstB', speed: 102, delay: 0 },
      ],
      solution: {
        pre: [{ kind: 'semaphore', id: 'semB' }],
        timed: [
          { at: 4.5, kind: 'semaphore', id: 'semB' },
          { at: 6.2, kind: 'switch', id: 'swS' },
        ],
      },
    },

    // =========================================================================
    // LEVEL 4: Lanternwood Loop (Mailbag detour before docking)
    // =========================================================================
    {
      id: 4,
      roman: 'IV',
      title: 'Lanternwood Loop',
      subtitle: 'Take the northern lantern loop to collect both mailbags before docking.',
      hint: 'Both switches default to the straight line. Bend onto the high pine loop!',
      coastline: [[0, 510], [340, 495], [700, 520], [1000, 490]],
      nodes: {
        dep:  { x: 95,  y: 350, type: 'station', role: 'origin', label: 'West Halt', color: 'amber' },
        sw1:  { x: 270, y: 350, type: 'switch', trunk: 'e1', branch0: 'eLow1', branch1: 'eHigh1', initial: 0 },
        pTop: { x: 500, y: 150, type: 'pass' },
        sw2:  { x: 730, y: 350, type: 'switch', trunk: 'eOut', branch0: 'eLow1', branch1: 'eHigh2', initial: 0 },
        dst:  { x: 910, y: 350, type: 'station', role: 'dest', label: 'Lanternwood', color: 'amber' },
      },
      edges: [
        { id: 'e1',     a: 'dep',  b: 'sw1',  angA: 0, angB: 180 },
        { id: 'eLow1',  a: 'sw1',  b: 'sw2',  angA: 0, angB: 180 },
        { id: 'eHigh1', a: 'sw1',  b: 'pTop', angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eHigh2', a: 'pTop', b: 'sw2',  angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eOut',   a: 'sw2',  b: 'dst',  angA: 0, angB: 180, bridge: true },
      ],
      mailbags: [
        { id: 'm1', edge: 'eHigh1', t: 0.55 },
        { id: 'm2', edge: 'eHigh2', t: 0.45 },
      ],
      trains: [
        { id: 't1', name: 'Lantern Car', color: 'amber', edge: 'e1', dir: 1, dest: 'dst', speed: 112, delay: 0 },
      ],
      solution: {
        pre: [{ kind: 'switch', id: 'sw1' }],
        timed: [],
      },
    },

    // =========================================================================
    // LEVEL 5: Twin Trestles (Crossing swap — Amber goes South, Jade goes North)
    // =========================================================================
    {
      id: 5,
      roman: 'V',
      title: 'Twin Trestles',
      subtitle: 'Amber starts North but docks South; Jade starts South and docks North.',
      hint: 'Hold Amber at the North semaphore, let Jade cross the trunk to North, then flip the east switch.',
      coastline: [[0, 480], [220, 460], [500, 435], [780, 465], [1000, 445]],
      nodes: {
        depA: { x: 95,  y: 195, type: 'station', role: 'origin', label: 'Cliff Depot', color: 'amber' },
        depB: { x: 95,  y: 405, type: 'station', role: 'origin', label: 'Tide Depot', color: 'jade' },
        semA: { x: 265, y: 195, type: 'semaphore', initial: 1 },
        swM:  { x: 420, y: 300, type: 'switch', trunk: 'eMid', branch0: 'eA2', branch1: 'eB', initial: 0 },
        swS:  { x: 670, y: 300, type: 'switch', trunk: 'eMid', branch0: 'eNorth', branch1: 'eSouth', initial: 0 },
        dstB: { x: 905, y: 195, type: 'station', role: 'dest', label: 'Jade Point', color: 'jade' },
        dstA: { x: 905, y: 405, type: 'station', role: 'dest', label: 'Amber Cove', color: 'amber' },
      },
      edges: [
        { id: 'eA1',    a: 'depA', b: 'semA', angA: 0, angB: 180 },
        { id: 'eA2',    a: 'semA', b: 'swM',  angA: 0, angB: 180 },
        { id: 'eB',     a: 'depB', b: 'swM',  angA: 0, angB: 180 },
        { id: 'eMid',   a: 'swM',  b: 'swS',  angA: 0, angB: 180, bridge: true },
        { id: 'eNorth', a: 'swS',  b: 'dstB', angA: 0, angB: 180 },
        { id: 'eSouth', a: 'swS',  b: 'dstA', angA: 0, angB: 180, bridge: true },
      ],
      mailbags: [
        { id: 'm1', edge: 'eNorth', t: 0.5 },
        { id: 'm2', edge: 'eSouth', t: 0.5 },
      ],
      trains: [
        { id: 't1', name: 'Amber Mail', color: 'amber', edge: 'eA1', dir: 1, dest: 'dstA', speed: 100, delay: 0 },
        { id: 't2', name: 'Jade Mail',  color: 'jade',  edge: 'eB',  dir: 1, dest: 'dstB', speed: 100, delay: 0 },
      ],
      solution: {
        pre: [{ kind: 'semaphore', id: 'semA' }],
        timed: [
          { at: 4.5, kind: 'semaphore', id: 'semA' },
          { at: 6.4, kind: 'switch', id: 'swS' },
        ],
      },
    },

    // =========================================================================
    // LEVEL 6: The Night Express (Overtake puzzle! Fast Express behind Slow Local)
    // =========================================================================
    {
      id: 6,
      roman: 'VI',
      title: 'The Night Express',
      subtitle: 'The fast Coral Express is catching up to the slow Amber Local. Sidetrack the Local!',
      hint: 'Send the Amber Local into the upper passing siding and HOLD it at the semaphore while Coral flies past.',
      coastline: [[0, 500], [320, 485], [680, 505], [1000, 475]],
      nodes: {
        dep:   { x: 85,  y: 340, type: 'station', role: 'origin', label: 'West Pier', color: 'amber' },
        sw1:   { x: 260, y: 340, type: 'switch', trunk: 'e1', branch0: 'eMain', branch1: 'eSide1', initial: 0 },
        semS:  { x: 500, y: 195, type: 'semaphore', initial: 1 },
        sw2:   { x: 700, y: 340, type: 'switch', trunk: 'eOut', branch0: 'eMain', branch1: 'eSide2', initial: 0 },
        sw3:   { x: 815, y: 340, type: 'switch', trunk: 'eOut', branch0: 'eDstC', branch1: 'eDstA', initial: 0 },
        dstC:  { x: 930, y: 245, type: 'station', role: 'dest', label: 'Express Pier', color: 'coral' },
        dstA:  { x: 930, y: 430, type: 'station', role: 'dest', label: 'Local Halt', color: 'amber' },
      },
      edges: [
        { id: 'e1',     a: 'dep',  b: 'sw1',  angA: 0, angB: 180 },
        { id: 'eMain',  a: 'sw1',  b: 'sw2',  angA: 0, angB: 180, bridge: true },
        { id: 'eSide1', a: 'sw1',  b: 'semS', angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eSide2', a: 'semS', b: 'sw2',  angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eOut',   a: 'sw2',  b: 'sw3',  angA: 0, angB: 180 },
        { id: 'eDstC',  a: 'sw3',  b: 'dstC', angA: 0, angB: 180 },
        { id: 'eDstA',  a: 'sw3',  b: 'dstA', angA: 0, angB: 180 },
      ],
      mailbags: [
        { id: 'm1', edge: 'eSide1', t: 0.5 },
        { id: 'm2', edge: 'eMain',  t: 0.5 },
      ],
      trains: [
        { id: 't1', name: 'Amber Local',   color: 'amber', edge: 'e1', dir: 1, dest: 'dstA', speed: 72,  delay: 0 },
        { id: 't2', name: 'Coral Express', color: 'coral', edge: 'e1', dir: 1, dest: 'dstC', speed: 145, delay: 3.1 },
      ],
      solution: {
        pre: [
          { kind: 'switch', id: 'sw1' },
          { kind: 'semaphore', id: 'semS' },
        ],
        timed: [
          { at: 3.0, kind: 'switch', id: 'sw1' },
          { at: 8.6, kind: 'semaphore', id: 'semS' },
          { at: 8.6, kind: 'switch', id: 'sw3' },
        ],
      },
    },

    // =========================================================================
    // LEVEL 7: Basalt Delta (3 trains fanning out across 3 switches)
    // =========================================================================
    {
      id: 7,
      roman: 'VII',
      title: 'Basalt Delta',
      subtitle: 'Three midnight cars depart in sequence. Fan them out to all three coastal halts.',
      hint: 'Amber goes North, Jade goes Middle, Coral goes South. Flip switches as each car clears a junction.',
      coastline: [[0, 515], [260, 495], [580, 520], [840, 490], [1000, 505]],
      nodes: {
        dep:  { x: 80,  y: 300, type: 'station', role: 'origin', label: 'Delta Yard', color: 'amber' },
        sw1:  { x: 280, y: 300, type: 'switch', trunk: 'e0', branch0: 'eU', branch1: 'eL', initial: 0 },
        sw2:  { x: 560, y: 210, type: 'switch', trunk: 'eU', branch0: 'eD1', branch1: 'eD2', initial: 0 },
        sw3:  { x: 560, y: 390, type: 'switch', trunk: 'eL', branch0: 'eD3', branch1: 'eD4', initial: 0 },
        d1:   { x: 900, y: 120, type: 'station', role: 'dest', label: 'Amber Cliff', color: 'amber' },
        d2:   { x: 900, y: 255, type: 'station', role: 'dest', label: 'Jade Garden', color: 'jade' },
        d3:   { x: 900, y: 365, type: 'station', role: 'dest', label: 'Old Quarry', color: 'amber' },
        d4:   { x: 900, y: 475, type: 'station', role: 'dest', label: 'Coral Beacon', color: 'coral' },
      },
      edges: [
        { id: 'e0',  a: 'dep', b: 'sw1', angA: 0, angB: 180 },
        { id: 'eU',  a: 'sw1', b: 'sw2', angA: 0, angB: 180 },
        { id: 'eL',  a: 'sw1', b: 'sw3', angA: 0, angB: 180, bridge: true },
        { id: 'eD1', a: 'sw2', b: 'd1',  angA: 0, angB: 180 },
        { id: 'eD2', a: 'sw2', b: 'd2',  angA: 0, angB: 180 },
        { id: 'eD3', a: 'sw3', b: 'd3',  angA: 0, angB: 180 },
        { id: 'eD4', a: 'sw3', b: 'd4',  angA: 0, angB: 180, bridge: true },
      ],
      mailbags: [
        { id: 'm1', edge: 'eD1', t: 0.5 },
        { id: 'm2', edge: 'eD2', t: 0.5 },
        { id: 'm3', edge: 'eD4', t: 0.5 },
      ],
      trains: [
        { id: 't1', name: 'Amber Car', color: 'amber', edge: 'e0', dir: 1, dest: 'd1', speed: 105, delay: 0 },
        { id: 't2', name: 'Jade Car',  color: 'jade',  edge: 'e0', dir: 1, dest: 'd2', speed: 105, delay: 2.8 },
        { id: 't3', name: 'Coral Car', color: 'coral', edge: 'e0', dir: 1, dest: 'd4', speed: 105, delay: 5.6 },
      ],
      solution: {
        pre: [{ kind: 'switch', id: 'sw3' }],
        timed: [
          { at: 5.4, kind: 'switch', id: 'sw2' },
          { at: 5.4, kind: 'switch', id: 'sw1' },
        ],
      },
    },

    // =========================================================================
    // LEVEL 8: Head-On on the Causeway (Opposite-direction trains passing loop!)
    // =========================================================================
    {
      id: 8,
      roman: 'VIII',
      title: 'Cape Kiri Causeway',
      subtitle: 'Two trains approach from opposite ends of the single-track causeway. Use the passing loop!',
      hint: 'Send Westbound Coral onto the upper loop and Eastbound Amber onto the lower track. Use semaphores if needed!',
      coastline: [[0, 470], [250, 440], [500, 465], [750, 435], [1000, 460]],
      nodes: {
        west: { x: 90,  y: 300, type: 'station', role: 'both', label: 'West Pier', color: 'coral' },
        swW:  { x: 290, y: 300, type: 'switch', trunk: 'eW', branch0: 'eTop1', branch1: 'eBot1', initial: 0 },
        semT: { x: 500, y: 185, type: 'semaphore', initial: 1 },
        semB: { x: 500, y: 415, type: 'semaphore', initial: 1 },
        swE:  { x: 710, y: 300, type: 'switch', trunk: 'eE', branch0: 'eTop2', branch1: 'eBot2', initial: 0 },
        east: { x: 910, y: 300, type: 'station', role: 'both', label: 'East Lighthouse', color: 'amber' },
      },
      edges: [
        { id: 'eW',    a: 'west', b: 'swW',  angA: 0, angB: 180, bridge: true },
        { id: 'eTop1', a: 'swW',  b: 'semT', angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eTop2', a: 'semT', b: 'swE',  angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eBot1', a: 'swW',  b: 'semB', angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eBot2', a: 'semB', b: 'swE',  angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eE',    a: 'swE',  b: 'east', angA: 0, angB: 180, bridge: true },
      ],
      mailbags: [
        { id: 'm1', edge: 'eTop1', t: 0.55 },
        { id: 'm2', edge: 'eBot2', t: 0.45 },
      ],
      trains: [
        { id: 't1', name: 'Amber Eastbound', color: 'amber', edge: 'eW', dir: 1,  dest: 'east', speed: 95, delay: 0 },
        { id: 't2', name: 'Coral Westbound', color: 'coral', edge: 'eE', dir: -1, dest: 'west', speed: 95, delay: 0 },
      ],
      solution: {
        pre: [{ kind: 'switch', id: 'swW' }],
        timed: [],
      },
    },

    // =========================================================================
    // LEVEL 9: Foghorn Exchange (Opposite directions + staggered timing + mailbags)
    // =========================================================================
    {
      id: 9,
      roman: 'IX',
      title: 'Foghorn Exchange',
      subtitle: 'Coral departs Eastbound late, while Amber heads Westbound. Keep the causeway clear!',
      hint: 'Switches start misaligned! Flip both switches so Amber takes the North loop and Coral takes the South loop, holding if needed.',
      coastline: [[0, 490], [300, 460], [650, 485], [1000, 455]],
      nodes: {
        wA:   { x: 85,  y: 205, type: 'station', role: 'dest', label: 'Amber Quay', color: 'amber' },
        wC:   { x: 85,  y: 395, type: 'station', role: 'origin', label: 'Coral Yard', color: 'coral' },
        sw1:  { x: 255, y: 300, type: 'switch', trunk: 'eL', branch0: 'eWA', branch1: 'eWC', initial: 1 },
        sw2:  { x: 375, y: 300, type: 'switch', trunk: 'eL', branch0: 'eN1', branch1: 'eS1', initial: 0 },
        semN: { x: 525, y: 185, type: 'semaphore', initial: 1 },
        semS: { x: 525, y: 415, type: 'semaphore', initial: 1 },
        sw3:  { x: 675, y: 300, type: 'switch', trunk: 'eR', branch0: 'eN2', branch1: 'eS2', initial: 1 },
        sw4:  { x: 795, y: 300, type: 'switch', trunk: 'eR', branch0: 'eEA', branch1: 'eEC', initial: 1 },
        eA:   { x: 920, y: 205, type: 'station', role: 'origin', label: 'North Pier', color: 'amber' },
        eC:   { x: 920, y: 395, type: 'station', role: 'dest', label: 'Coral Cape', color: 'coral' },
      },
      edges: [
        { id: 'eWA', a: 'wA',   b: 'sw1',  angA: 0, angB: 180 },
        { id: 'eWC', a: 'wC',   b: 'sw1',  angA: 0, angB: 180 },
        { id: 'eL',  a: 'sw1',  b: 'sw2',  angA: 0, angB: 180, bridge: true },
        { id: 'eN1', a: 'sw2',  b: 'semN', angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eN2', a: 'semN', b: 'sw3',  angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eS1', a: 'sw2',  b: 'semS', angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eS2', a: 'semS', b: 'sw3',  angA: 0, angB: 180, hA: 0.45, hB: 0.45 },
        { id: 'eR',  a: 'sw3',  b: 'sw4',  angA: 0, angB: 180, bridge: true },
        { id: 'eEA', a: 'sw4',  b: 'eA',   angA: 0, angB: 180 },
        { id: 'eEC', a: 'sw4',  b: 'eC',   angA: 0, angB: 180 },
      ],
      mailbags: [
        { id: 'm1', edge: 'eN1', t: 0.5 },
        { id: 'm2', edge: 'eS2', t: 0.5 },
      ],
      trains: [
        { id: 't1', name: 'Coral Express', color: 'coral', edge: 'eWC', dir: 1,  dest: 'eC', speed: 102, delay: 0 },
        { id: 't2', name: 'Amber Mail',    color: 'amber', edge: 'eEA', dir: -1, dest: 'wA', speed: 102, delay: 0.6 },
      ],
      solution: {
        pre: [
          { kind: 'switch', id: 'sw1' },
          { kind: 'switch', id: 'sw2' },
          { kind: 'switch', id: 'sw3' },
        ],
        timed: [],
      },
    },

    // =========================================================================
    // LEVEL 10: The 3:00 AM Grand Dispatch (3 trains, 2 semaphores, 4 switches)
    // =========================================================================
    {
      id: 10,
      roman: 'X',
      title: 'The 3:00 AM Grand Dispatch',
      subtitle: 'All three night cars converge on the Cape Kiri trunk. Orchestrate the final watch.',
      hint: 'Hold Jade on the South Yard while Amber crosses first, then send Jade to the North Pier and Coral to the South Beacon.',
      coastline: [[0, 495], [220, 470], [490, 450], [770, 475], [1000, 460]],
      nodes: {
        depA: { x: 80,  y: 180, type: 'station', role: 'origin', label: 'North Depot', color: 'amber' },
        depJ: { x: 80,  y: 410, type: 'station', role: 'origin', label: 'South Depot', color: 'jade' },
        semA: { x: 220, y: 180, type: 'semaphore', initial: 1 },
        semJ: { x: 220, y: 410, type: 'semaphore', initial: 1 },
        sw1:  { x: 355, y: 295, type: 'switch', trunk: 'eCore', branch0: 'eA2', branch1: 'eJ2', initial: 0 },
        sw2:  { x: 585, y: 295, type: 'switch', trunk: 'eCore', branch0: 'eTop', branch1: 'eBot', initial: 0 },
        sw3:  { x: 750, y: 195, type: 'switch', trunk: 'eTop', branch0: 'eD1', branch1: 'eD2', initial: 0 },
        sw4:  { x: 750, y: 395, type: 'switch', trunk: 'eBot', branch0: 'eD3', branch1: 'eD4', initial: 0 },
        d1:   { x: 925, y: 120, type: 'station', role: 'dest', label: 'Jade Lighthouse', color: 'jade' },
        d2:   { x: 925, y: 250, type: 'station', role: 'dest', label: 'Amber Wharf', color: 'amber' },
        d3:   { x: 925, y: 350, type: 'station', role: 'dest', label: 'Cedar Halt', color: 'amber' },
        d4:   { x: 925, y: 470, type: 'station', role: 'dest', label: 'Coral Point', color: 'coral' },
      },
      edges: [
        { id: 'eA1',   a: 'depA', b: 'semA', angA: 0, angB: 180 },
        { id: 'eA2',   a: 'semA', b: 'sw1',  angA: 0, angB: 180 },
        { id: 'eJ1',   a: 'depJ', b: 'semJ', angA: 0, angB: 180 },
        { id: 'eJ2',   a: 'semJ', b: 'sw1',  angA: 0, angB: 180 },
        { id: 'eCore', a: 'sw1',  b: 'sw2',  angA: 0, angB: 180, bridge: true },
        { id: 'eTop',  a: 'sw2',  b: 'sw3',  angA: 0, angB: 180 },
        { id: 'eBot',  a: 'sw2',  b: 'sw4',  angA: 0, angB: 180, bridge: true },
        { id: 'eD1',   a: 'sw3',  b: 'd1',   angA: 0, angB: 180 },
        { id: 'eD2',   a: 'sw3',  b: 'd2',   angA: 0, angB: 180 },
        { id: 'eD3',   a: 'sw4',  b: 'd3',   angA: 0, angB: 180 },
        { id: 'eD4',   a: 'sw4',  b: 'd4',   angA: 0, angB: 180 },
      ],
      mailbags: [
        { id: 'm1', edge: 'eD1', t: 0.52 },
        { id: 'm2', edge: 'eD2', t: 0.52 },
        { id: 'm3', edge: 'eD4', t: 0.52 },
      ],
      trains: [
        { id: 't1', name: 'Amber Local',   color: 'amber', edge: 'eA1', dir: 1, dest: 'd2', speed: 102, delay: 0 },
        { id: 't2', name: 'Jade Mail',     color: 'jade',  edge: 'eJ1', dir: 1, dest: 'd1', speed: 102, delay: 0 },
        { id: 't3', name: 'Coral Express', color: 'coral', edge: 'eA1', dir: 1, dest: 'd4', speed: 120, delay: 4.5 },
      ],
      solution: {
        pre: [
          { kind: 'semaphore', id: 'semJ' },
          { kind: 'switch', id: 'sw3' },
          { kind: 'switch', id: 'sw4' },
        ],
        timed: [
          { at: 3.5, kind: 'semaphore', id: 'semJ' },
          { at: 4.8, kind: 'semaphore', id: 'semA' },
          { at: 7.4, kind: 'switch', id: 'sw3' },
          { at: 7.4, kind: 'semaphore', id: 'semA' },
          { at: 8.6, kind: 'switch', id: 'sw2' },
        ],
      },
    },
  ];

  return LEVELS;
});
