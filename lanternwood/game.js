(() => {
  'use strict';

  // ===== Hex Math (Pointy-Top Axial Coordinates: q, r) =====
  // Edge index 0..5 corresponds to neighbor direction 0..5:
  // Pointy-top vertices are at angles -30°, 30°, 90°, 150°, 210°, 270°.
  // Edge i runs from vertex i to vertex (i+1)%6, so its outward normal is at angle i*60°:
  // 0: E  (+1,  0)   angle 0°
  // 1: SE ( 0, +1)   angle 60°
  // 2: SW (-1, +1)   angle 120°
  // 3: W  (-1,  0)   angle 180°
  // 4: NW ( 0, -1)   angle 240°
  // 5: NE (+1, -1)   angle 300°
  const DIRS = [
    { dq: 1, dr: 0 },
    { dq: 0, dr: 1 },
    { dq: -1, dr: 1 },
    { dq: -1, dr: 0 },
    { dq: 0, dr: -1 },
    { dq: 1, dr: -1 },
  ];

  const HEX_SIZE = 54;
  const SQRT3 = Math.sqrt(3);

  function hexKey(q, r) {
    return `${q},${r}`;
  }

  function axialToWorld(q, r, size = HEX_SIZE) {
    return {
      x: size * (SQRT3 * q + (SQRT3 / 2) * r),
      y: size * (1.5 * r),
    };
  }

  function worldToAxial(x, y, size = HEX_SIZE) {
    const q = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
    const r = ((2 / 3) * y) / size;
    return axialRound(q, r);
  }

  function axialRound(qf, rf) {
    const sf = -qf - rf;
    let q = Math.round(qf);
    let r = Math.round(rf);
    let s = Math.round(sf);
    const dq = Math.abs(q - qf);
    const dr = Math.abs(r - rf);
    const ds = Math.abs(s - sf);
    if (dq > dr && dq > ds) q = -r - s;
    else if (dr > ds) r = -q - s;
    return { q, r };
  }

  // ===== Terrain Palette & Metadata =====
  const TERRAIN = {
    woods: {
      name: 'Woods',
      fill: '#1e3c34',
      fillAlt: '#264d42',
      accent: '#3d7660',
      stroke: '#5aa083',
    },
    meadow: {
      name: 'Meadow',
      fill: '#2b4730',
      fillAlt: '#365a3a',
      accent: '#78ad67',
      stroke: '#9fd08a',
    },
    water: {
      name: 'Water',
      fill: '#1c384d',
      fillAlt: '#234762',
      accent: '#5998bd',
      stroke: '#8ac2e2',
    },
    path: {
      name: 'Path',
      fill: '#3c342b',
      fillAlt: '#4f4437',
      accent: '#c8a36d',
      stroke: '#e5c690',
    },
  };

  const FEATURE_LABELS = {
    none: 'Open Clearing',
    lantern: 'Brass Lantern',
    blossoms: 'Moonflowers',
    cairn: 'River Cairn',
  };

  // ===== 6 Rare Moth Species (inspired by real specimens) =====
  const MOTH_SPECIES = [
    {
      id: 'luna',
      name: 'Luna Moth',
      latin: 'Actias luna',
      reqText: 'Connect a Brass Lantern to 2+ matching Woods edges',
      primary: '#9fe2bf',
      secondary: '#d8f6de',
      trim: '#c988a5',
      wingspan: 17,
      tailed: true,
    },
    {
      id: 'cecropia',
      name: 'Cecropia Moth',
      latin: 'Hyalophora cecropia',
      reqText: 'Connect 4+ matching Woods edges across the meadow',
      primary: '#b8533c',
      secondary: '#e9d6be',
      trim: '#3a2b2c',
      wingspan: 19,
      tailed: false,
    },
    {
      id: 'lemongum',
      name: 'Lemon Gum Moth',
      latin: 'Plesanemma fucata',
      reqText: 'Place Moonflowers adjacent to a Brass Lantern',
      primary: '#f2d36b',
      secondary: '#f9e9a8',
      trim: '#d47c8c',
      wingspan: 15,
      tailed: false,
    },
    {
      id: 'phlox',
      name: 'Phlox Moth',
      latin: 'Schinia indiana',
      reqText: 'Create 4+ matching Meadow edges',
      primary: '#d87fa3',
      secondary: '#f2c1d4',
      trim: '#7d5f8f',
      wingspan: 14,
      tailed: false,
    },
    {
      id: 'moonstream',
      name: 'Moonstream Moth',
      latin: 'Lyssa noctua',
      reqText: 'Link 3+ matching Water edges into a stream',
      primary: '#7ab7db',
      secondary: '#d5eefc',
      trim: '#315273',
      wingspan: 16,
      tailed: true,
    },
    {
      id: 'capekiri',
      name: 'Cape Kiri Hawkmoth',
      latin: 'Hyles kiriensis',
      reqText: 'Link 4+ matching Path edges across the lanternwood',
      primary: '#e8a254',
      secondary: '#f7d89d',
      trim: '#463638',
      wingspan: 18,
      tailed: false,
    },
  ];

  // ===== Procedural WebAudio Synthesizer =====
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }

    playRotate() {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.045);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    }

    playPlace(matches, isPerfect) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      // Soft felt thump
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(140, t);
      thump.frequency.exponentialRampToValueAtTime(58, t + 0.09);
      tg.gain.setValueAtTime(0.11, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      thump.connect(tg).connect(ctx.destination);
      thump.start(t);
      thump.stop(t + 0.11);

      // Pentatonic marimba chime per match
      const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
      const count = Math.max(1, Math.min(matches, 6));
      for (let i = 0; i < count; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const freq = scale[i % scale.length] * (isPerfect ? 1.12246 : 1);
        const start = t + 0.02 + i * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(matches > 0 ? 0.08 : 0.035, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, start + 0.45);
        osc.connect(g).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      }
    }

    playMothChime() {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const start = t + i * 0.075;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.07, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, start + 0.9);
        osc.connect(g).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.95);
      });
    }
  }

  const sound = new SoundEngine();

  // ===== Tile Generator =====
  // Generates cohesive, organic tiles (2-3 contiguous terrain arcs) so matching feels rewarding!
  function generateTile(index) {
    const types = ['woods', 'meadow', 'water', 'path'];
    const rand = Math.random;

    // Choose a pattern template:
    // 0: 3+3 split, 1: 4+2 split, 2: 2+2+2 triad, 3: 3+2+1, 4: straight river/path through meadow/woods
    const roll = rand();
    let edges = [];

    if (roll < 0.28) {
      // Straight stream or path cutting through woods/meadow
      const line = rand() < 0.5 ? 'path' : 'water';
      const bg = rand() < 0.5 ? 'woods' : 'meadow';
      edges = [line, bg, bg, line, bg, bg];
    } else if (roll < 0.54) {
      // 3 + 3 split
      const a = types[Math.floor(rand() * 4)];
      let b = types[Math.floor(rand() * 4)];
      while (b === a) b = types[Math.floor(rand() * 4)];
      edges = [a, a, a, b, b, b];
    } else if (roll < 0.78) {
      // 4 + 2 split
      const a = types[Math.floor(rand() * 4)];
      let b = types[Math.floor(rand() * 4)];
      while (b === a) b = types[Math.floor(rand() * 4)];
      edges = [a, a, a, a, b, b];
    } else {
      // 2 + 2 + 2 triad
      const shuffled = [...types].sort(() => rand() - 0.5);
      edges = [shuffled[0], shuffled[0], shuffled[1], shuffled[1], shuffled[2], shuffled[2]];
    }

    // Random initial rotation
    const rot = Math.floor(rand() * 6);
    edges = rotateArray(edges, rot);

    // Feature distribution: steady supply of lanterns & moonflowers so habitats are achievable
    let feature = 'none';
    if (index > 0 && index % 4 === 1) {
      feature = 'lantern';
    } else if (index > 0 && index % 4 === 3) {
      feature = 'blossoms';
    } else {
      const fRoll = rand();
      if (fRoll < 0.20) feature = 'lantern';
      else if (fRoll < 0.42) feature = 'blossoms';
      else if (fRoll < 0.55) feature = 'cairn';
    }

    return {
      edges,
      feature,
      seed: Math.floor(rand() * 100000),
    };
  }

  function rotateArray(arr, steps) {
    const n = arr.length;
    const s = ((steps % n) + n) % n;
    return arr.map((_, i) => arr[(i - s + n) % n]);
  }

  // ===== Game State =====
  const state = {
    board: new Map(),       // key -> { q, r, edges, feature, seed, placedAt }
    frontier: new Map(),    // key -> { q, r }
    score: 0,
    bestScore: Number(localStorage.getItem('lanternwood_best') || '0'),
    tilesLeft: 24,
    tilesPlaced: 0,
    perfectFits: 0,
    currentTile: null,
    nextTile: null,
    discoveredMoths: new Set(),
    moths: [],              // animated fluttering moths on canvas
    popups: [],             // floating score/event labels
    particles: [],          // ambient fireflies / snow motes
    camera: { x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1 },
    hoverHex: null,
    dragging: false,
    dragStart: { x: 0, y: 0, camX: 0, camY: 0, moved: false },
    gameOver: false,
    endedDismissed: false,
    time: 0,
  };

  // ===== DOM References =====
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const curCanvas = document.getElementById('currentPreview');
  const curCtx = curCanvas.getContext('2d');
  const nextCanvas = document.getElementById('nextPreview');
  const nextCtx = nextCanvas.getContext('2d');

  const scoreVal = document.getElementById('scoreVal');
  const tilesLeftVal = document.getElementById('tilesLeftVal');
  const mothsCountVal = document.getElementById('mothsCountVal');
  const bestScoreVal = document.getElementById('bestScoreVal');
  const currentFeatureTag = document.getElementById('currentFeatureTag');
  const nextFeatureTag = document.getElementById('nextFeatureTag');
  const toastEl = document.getElementById('toast');
  const folioPanel = document.getElementById('folioPanel');
  const folioList = document.getElementById('folioList');
  const endModal = document.getElementById('endModal');

  let toastTimer = null;
  function showToast(msg, duration = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), duration);
  }

  // ===== Board Logic =====
  function rebuildFrontier() {
    state.frontier.clear();
    for (const tile of state.board.values()) {
      for (const d of DIRS) {
        const nq = tile.q + d.dq;
        const nr = tile.r + d.dr;
        const k = hexKey(nq, nr);
        if (!state.board.has(k)) {
          state.frontier.set(k, { q: nq, r: nr });
        }
      }
    }
  }

  function evaluatePlacement(q, r, tile) {
    let neighbors = 0;
    let matches = 0;
    const edgeStatus = [];
    for (let dir = 0; dir < 6; dir++) {
      const nq = q + DIRS[dir].dq;
      const nr = r + DIRS[dir].dr;
      const neighbor = state.board.get(hexKey(nq, nr));
      if (!neighbor) {
        edgeStatus.push('empty');
      } else {
        neighbors++;
        const opp = (dir + 3) % 6;
        if (neighbor.edges[opp] === tile.edges[dir]) {
          matches++;
          edgeStatus.push('match');
        } else {
          edgeStatus.push('mismatch');
        }
      }
    }
    const isPerfect = neighbors >= 3 && matches === neighbors;
    const points = matches * 10 + (isPerfect ? 40 : 0);
    return { neighbors, matches, isPerfect, points, edgeStatus };
  }

  function countEdgeMatchesByTerrain() {
    const counts = { woods: 0, meadow: 0, water: 0, path: 0 };
    const seen = new Set();
    for (const tile of state.board.values()) {
      for (let dir = 0; dir < 6; dir++) {
        const nq = tile.q + DIRS[dir].dq;
        const nr = tile.r + DIRS[dir].dr;
        const neighbor = state.board.get(hexKey(nq, nr));
        if (!neighbor) continue;
        const pairKey = [hexKey(tile.q, tile.r), hexKey(nq, nr)].sort().join('|');
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);
        const opp = (dir + 3) % 6;
        if (tile.edges[dir] === neighbor.edges[opp]) {
          counts[tile.edges[dir]]++;
        }
      }
    }
    return counts;
  }

  function checkMothDiscoveries(lastTile) {
    const edgeCounts = countEdgeMatchesByTerrain();
    const newlyFound = [];

    // 1. Luna Moth: A lantern tile with 2+ matching woods edges
    if (!state.discoveredMoths.has('luna')) {
      for (const t of state.board.values()) {
        if (t.feature !== 'lantern') continue;
        let woodsMatches = 0;
        for (let dir = 0; dir < 6; dir++) {
          if (t.edges[dir] !== 'woods') continue;
          const nb = state.board.get(hexKey(t.q + DIRS[dir].dq, t.r + DIRS[dir].dr));
          if (nb && nb.edges[(dir + 3) % 6] === 'woods') woodsMatches++;
        }
        if (woodsMatches >= 2) {
          newlyFound.push({ id: 'luna', anchor: t });
          break;
        }
      }
    }

    // 2. Cecropia Moth: 4+ matching woods edges across map
    if (!state.discoveredMoths.has('cecropia') && edgeCounts.woods >= 4) {
      newlyFound.push({ id: 'cecropia', anchor: lastTile });
    }

    // 3. Lemon Gum Moth: Blossoms tile adjacent to a Lantern tile
    if (!state.discoveredMoths.has('lemongum')) {
      outer: for (const t of state.board.values()) {
        if (t.feature !== 'blossoms') continue;
        for (const d of DIRS) {
          const nb = state.board.get(hexKey(t.q + d.dq, t.r + d.dr));
          if (nb && nb.feature === 'lantern') {
            newlyFound.push({ id: 'lemongum', anchor: t });
            break outer;
          }
        }
      }
    }

    // 4. Phlox Moth: 4+ matching meadow edges
    if (!state.discoveredMoths.has('phlox') && edgeCounts.meadow >= 4) {
      newlyFound.push({ id: 'phlox', anchor: lastTile });
    }

    // 5. Moonstream Moth: 3+ matching water edges
    if (!state.discoveredMoths.has('moonstream') && edgeCounts.water >= 3) {
      newlyFound.push({ id: 'moonstream', anchor: lastTile });
    }

    // 6. Cape Kiri Hawkmoth: 4+ matching path edges
    if (!state.discoveredMoths.has('capekiri') && edgeCounts.path >= 4) {
      newlyFound.push({ id: 'capekiri', anchor: lastTile });
    }

    for (const found of newlyFound) {
      state.discoveredMoths.add(found.id);
      state.score += 50;
      state.tilesLeft += 2;
      const spec = MOTH_SPECIES.find((m) => m.id === found.id);
      const pos = axialToWorld(found.anchor.q, found.anchor.r);
      state.moths.push({
        spec,
        homeX: pos.x,
        homeY: pos.y,
        x: pos.x + (Math.random() - 0.5) * 40,
        y: pos.y + (Math.random() - 0.5) * 40,
        angle: Math.random() * Math.PI * 2,
        orbitR: 20 + Math.random() * 24,
        speed: 0.7 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
      state.popups.push({
        x: pos.x,
        y: pos.y - 26,
        text: `✦ ${spec.name}! +50 · +2 Tiles`,
        color: '#fce7bc',
        life: 1,
        maxLife: 2.3,
      });
      sound.playMothChime();
      showToast(`✦ ${spec.name} (${spec.latin}) arrived! +50 pts & +2 Tiles`, 3200);
    }

    if (newlyFound.length > 0) {
      renderFolio();
    } else {
      renderFolio();
    }
  }

  function placeCurrentTile(q, r) {
    if (state.gameOver || !state.currentTile) return;
    const key = hexKey(q, r);
    if (!state.frontier.has(key)) return;

    const evalRes = evaluatePlacement(q, r, state.currentTile);
    const placed = {
      q,
      r,
      edges: [...state.currentTile.edges],
      feature: state.currentTile.feature,
      seed: state.currentTile.seed,
      placedAt: state.time,
    };

    state.board.set(key, placed);
    state.tilesPlaced++;
    state.tilesLeft--;
    state.score += evalRes.points;

    const pos = axialToWorld(q, r);
    if (evalRes.isPerfect) {
      state.perfectFits++;
      state.tilesLeft += 1;
      state.popups.push({
        x: pos.x,
        y: pos.y - 10,
        text: `✦ PERFECT FIT +${evalRes.points} · +1 Tile`,
        color: '#ffd87a',
        life: 1,
        maxLife: 1.9,
      });
      showToast(`Perfect Fit! +${evalRes.points} pts & +1 Bonus Tile`, 2000);
    } else if (evalRes.points > 0) {
      state.popups.push({
        x: pos.x,
        y: pos.y - 8,
        text: `+${evalRes.points}`,
        color: '#e8d7b0',
        life: 1,
        maxLife: 1.3,
      });
    }

    sound.playPlace(evalRes.matches, evalRes.isPerfect);
    rebuildFrontier();
    checkMothDiscoveries(placed);

    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem('lanternwood_best', String(state.bestScore));
    }

    if (state.tilesLeft <= 0) {
      state.currentTile = null;
      state.nextTile = null;
      state.gameOver = true;
      updateHUD();
      setTimeout(openEndModal, 650);
    } else {
      state.currentTile = state.nextTile;
      state.nextTile = state.tilesLeft > 1 ? generateTile(state.tilesPlaced + 2) : null;
      updateHUD();
    }
  }

  function rotateCurrent(delta = 1) {
    if (!state.currentTile || state.gameOver) return;
    state.currentTile.edges = rotateArray(state.currentTile.edges, delta);
    sound.playRotate();
    drawPreviewTiles();
  }

  function initGame() {
    state.board.clear();
    state.frontier.clear();
    state.score = 0;
    state.tilesLeft = 24;
    state.tilesPlaced = 0;
    state.perfectFits = 0;
    state.discoveredMoths.clear();
    state.moths = [];
    state.popups = [];
    state.gameOver = false;
    state.endedDismissed = false;
    state.camera = { x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1 };

    // Starting central Lantern Clearing with balanced edges
    state.board.set(hexKey(0, 0), {
      q: 0,
      r: 0,
      edges: ['woods', 'meadow', 'water', 'path', 'woods', 'meadow'],
      feature: 'lantern',
      seed: 300,
      placedAt: -10,
    });

    rebuildFrontier();
    state.currentTile = generateTile(1);
    state.nextTile = generateTile(2);

    // Ambient fireflies / night motes
    state.particles = Array.from({ length: 46 }, () => ({
      x: (Math.random() - 0.5) * 1100,
      y: (Math.random() - 0.5) * 760,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      r: 1 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    }));

    endModal.classList.remove('open');
    endModal.setAttribute('aria-hidden', 'true');
    updateHUD();
    renderFolio();
    showToast('Welcome to Lanternwood · Match edges to summon all 6 moths', 2800);
  }

  // ===== HUD & Folio Rendering =====
  function updateHUD() {
    scoreVal.textContent = String(state.score);
    tilesLeftVal.textContent = String(state.tilesLeft);
    mothsCountVal.textContent = `${state.discoveredMoths.size} / ${MOTH_SPECIES.length}`;
    bestScoreVal.textContent = String(state.bestScore);

    currentFeatureTag.textContent = state.currentTile
      ? FEATURE_LABELS[state.currentTile.feature]
      : 'Empty Satchel';
    nextFeatureTag.textContent = state.nextTile
      ? FEATURE_LABELS[state.nextTile.feature]
      : 'Last Tile';

    drawPreviewTiles();
  }

  function renderFolio() {
    folioList.innerHTML = '';
    const counts = countEdgeMatchesByTerrain();
    const progressText = {
      cecropia: ` (${Math.min(4, counts.woods)}/4)`,
      phlox: ` (${Math.min(4, counts.meadow)}/4)`,
      moonstream: ` (${Math.min(3, counts.water)}/3)`,
      capekiri: ` (${Math.min(4, counts.path)}/4)`,
    };
    for (const m of MOTH_SPECIES) {
      const found = state.discoveredMoths.has(m.id);
      const entry = document.createElement('div');
      entry.className = `moth-entry ${found ? 'discovered' : ''}`;

      const swatch = document.createElement('div');
      swatch.className = 'moth-swatch';
      const iconCanvas = document.createElement('canvas');
      iconCanvas.width = 34;
      iconCanvas.height = 34;
      const ictx = iconCanvas.getContext('2d');
      drawMothSprite(ictx, 17, 17, m, 0.72, found ? 0.95 : 0.25, 0);
      swatch.appendChild(iconCanvas);

      const info = document.createElement('div');
      info.className = 'moth-info';
      const prog = !found && progressText[m.id] ? progressText[m.id] : '';
      info.innerHTML = `
        <div class="moth-name">${found ? '✦ ' : ''}${m.name}</div>
        <div class="moth-latin">${m.latin}</div>
        <div class="moth-req">${found ? 'Discovered · Fluttering in your meadow' : m.reqText + prog}</div>
      `;

      entry.appendChild(swatch);
      entry.appendChild(info);
      folioList.appendChild(entry);
    }
  }

  function openEndModal() {
    const count = state.discoveredMoths.size;
    let title = 'A Quiet Meadow';
    let desc = 'Soft lanterns hum beneath the night sky.';
    if (count === 6) {
      title = 'Master of the Lanternwood';
      desc = 'All six rare nocturnal moths now gather around your glowing hillside.';
    } else if (count >= 4) {
      title = 'A Radiant Sanctuary';
      desc = 'Rare wings drift between your lanterns, ponds, and wildflower trails.';
    } else if (count >= 2) {
      title = 'Glow of the Clearing';
      desc = 'A gentle haven takes shape under the 3:00 AM stars.';
    }

    document.getElementById('endTitle').textContent = title;
    document.getElementById('endDesc').textContent = desc;
    document.getElementById('endScore').textContent = String(state.score);
    document.getElementById('endMoths').textContent = `${count} / 6`;
    document.getElementById('endPerfects').textContent = String(state.perfectFits);
    endModal.classList.add('open');
    endModal.setAttribute('aria-hidden', 'false');
  }

  // ===== Canvas Drawing Helpers =====
  function hexVertex(cx, cy, size, i) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    return {
      x: cx + size * Math.cos(angle),
      y: cy + size * Math.sin(angle),
    };
  }

  function traceHexPath(c, cx, cy, size) {
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const v = hexVertex(cx, cy, size, i);
      if (i === 0) c.moveTo(v.x, v.y);
      else c.lineTo(v.x, v.y);
    }
    c.closePath();
  }

  function drawHexTile(c, cx, cy, size, tile, alpha = 1, time = 0) {
    c.save();
    c.globalAlpha = alpha;

    // Clip to hex interior
    traceHexPath(c, cx, cy, size - 0.8);
    c.save();
    c.clip();

    // Base fill
    c.fillStyle = '#192630';
    c.fillRect(cx - size, cy - size, size * 2, size * 2);

    // Draw 6 triangular terrain wedges
    for (let i = 0; i < 6; i++) {
      const tName = tile.edges[i];
      const pal = TERRAIN[tName];
      const v1 = hexVertex(cx, cy, size + 1, i);
      const v2 = hexVertex(cx, cy, size + 1, (i + 1) % 6);

      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(v1.x, v1.y);
      c.lineTo(v2.x, v2.y);
      c.closePath();
      c.fillStyle = i % 2 === 0 ? pal.fill : pal.fillAlt;
      c.fill();

      // Organic wedge details at midpoint
      const mx = (cx + (v1.x + v2.x) * 0.5) * 0.56 + cx * 0.44 - cx * 0.0;
      const my = (cy + (v1.y + v2.y) * 0.5) * 0.56 + cy * 0.44 - cy * 0.0;
      const ex = (v1.x + v2.x) * 0.5;
      const ey = (v1.y + v2.y) * 0.5;

      if (tName === 'woods') {
        // Tiny pine tree silhouettes
        drawPine(c, cx + (ex - cx) * 0.58, cy + (ey - cy) * 0.58, size * 0.14, pal.accent);
        drawPine(c, cx + (ex - cx) * 0.78 + (v1.x - ex) * 0.25, cy + (ey - cy) * 0.78 + (v1.y - ey) * 0.25, size * 0.11, '#2f5e4d');
      } else if (tName === 'water') {
        // Moonlit ripples
        c.strokeStyle = 'rgba(150, 212, 245, 0.38)';
        c.lineWidth = Math.max(1, size * 0.03);
        c.beginPath();
        const rx = cx + (ex - cx) * 0.58;
        const ry = cy + (ey - cy) * 0.58;
        c.moveTo(rx - size * 0.1, ry);
        c.quadraticCurveTo(rx, ry - size * 0.04, rx + size * 0.1, ry);
        c.stroke();
      } else if (tName === 'path') {
        // Stepping stones leading to edge
        c.strokeStyle = 'rgba(216, 179, 122, 0.65)';
        c.lineWidth = Math.max(2.5, size * 0.13);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cx + (ex - cx) * 0.18, cy + (ey - cy) * 0.18);
        c.lineTo(ex, ey);
        c.stroke();
      } else if (tName === 'meadow') {
        // Soft wildflower dots
        c.fillStyle = 'rgba(176, 219, 146, 0.55)';
        c.beginPath();
        c.arc(cx + (ex - cx) * 0.56, cy + (ey - cy) * 0.56, Math.max(1.2, size * 0.036), 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(235, 194, 214, 0.65)';
        c.beginPath();
        c.arc(cx + (ex - cx) * 0.72 + (v2.x - ex) * 0.2, cy + (ey - cy) * 0.72 + (v2.y - ey) * 0.2, Math.max(1.1, size * 0.03), 0, Math.PI * 2);
        c.fill();
      }

      // Colored outer edge ribbon for instant visual readability
      c.strokeStyle = pal.stroke;
      c.lineWidth = Math.max(2.2, size * 0.065);
      c.beginPath();
      c.moveTo(v1.x + (cx - v1.x) * 0.05, v1.y + (cy - v1.y) * 0.05);
      c.lineTo(v2.x + (cx - v2.x) * 0.05, v2.y + (cy - v2.y) * 0.05);
      c.stroke();
    }

    // Center softening vignette
    const centerGrad = c.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
    centerGrad.addColorStop(0, 'rgba(16, 24, 32, 0.45)');
    centerGrad.addColorStop(1, 'rgba(16, 24, 32, 0)');
    c.fillStyle = centerGrad;
    c.beginPath();
    c.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
    c.fill();

    // Draw Center Feature
    if (tile.feature === 'lantern') {
      const pulse = 0.92 + Math.sin(time * 2.6 + (tile.seed || 0)) * 0.08;
      const glow = c.createRadialGradient(cx, cy, 1, cx, cy, size * 0.72 * pulse);
      glow.addColorStop(0, 'rgba(255, 218, 128, 0.62)');
      glow.addColorStop(0.45, 'rgba(242, 174, 78, 0.22)');
      glow.addColorStop(1, 'rgba(242, 174, 78, 0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(cx, cy, size * 0.72 * pulse, 0, Math.PI * 2);
      c.fill();

      // Brass lantern body
      c.fillStyle = '#3b2d22';
      c.beginPath();
      c.arc(cx, cy, size * 0.19, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffe599';
      c.beginPath();
      c.arc(cx, cy, size * 0.125, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#d9a44b';
      c.lineWidth = Math.max(1.4, size * 0.035);
      c.stroke();
    } else if (tile.feature === 'blossoms') {
      // Cluster of glowing moonflowers
      const petals = [
        { dx: -0.11, dy: -0.05, col: '#f7dce8' },
        { dx: 0.11, dy: -0.04, col: '#f2e8b8' },
        { dx: 0, dy: 0.11, col: '#e8d4f5' },
      ];
      for (const p of petals) {
        c.fillStyle = p.col;
        c.beginPath();
        c.arc(cx + p.dx * size, cy + p.dy * size, size * 0.095, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#e5a94e';
        c.beginPath();
        c.arc(cx + p.dx * size, cy + p.dy * size, size * 0.032, 0, Math.PI * 2);
        c.fill();
      }
    } else if (tile.feature === 'cairn') {
      c.fillStyle = '#7b8a99';
      c.beginPath();
      c.ellipse(cx, cy + size * 0.05, size * 0.17, size * 0.11, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#9aaab8';
      c.beginPath();
      c.ellipse(cx - size * 0.02, cy - size * 0.04, size * 0.11, size * 0.075, -0.1, 0, Math.PI * 2);
      c.fill();
    }

    c.restore(); // end clip

    // Crisp hex border
    traceHexPath(c, cx, cy, size - 0.8);
    c.strokeStyle = 'rgba(10, 14, 20, 0.72)';
    c.lineWidth = 1.6;
    c.stroke();

    c.restore();
  }

  function drawPine(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - r * 1.1);
    c.lineTo(x - r * 0.8, y + r * 0.7);
    c.lineTo(x + r * 0.8, y + r * 0.7);
    c.closePath();
    c.fill();
  }

  function drawMothSprite(c, x, y, spec, scale = 1, alpha = 1, flap = 0) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.globalAlpha = alpha;

    const wingSpread = 0.65 + Math.abs(Math.sin(flap)) * 0.35;
    const w = spec.wingspan;

    // Subtle warm glow behind moth
    const g = c.createRadialGradient(0, 0, 1, 0, 0, w * 1.2);
    g.addColorStop(0, `${spec.primary}55`);
    g.addColorStop(1, `${spec.primary}00`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, w * 1.2, 0, Math.PI * 2);
    c.fill();

    // Left & Right wings
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side * wingSpread, 1);

      // Forewing
      c.fillStyle = spec.primary;
      c.beginPath();
      c.moveTo(0, -2);
      c.quadraticCurveTo(w * 0.9, -w * 0.65, w * 0.95, 0);
      c.quadraticCurveTo(w * 0.65, w * 0.35, 0, 3);
      c.closePath();
      c.fill();

      // Hindwing
      c.fillStyle = spec.secondary;
      c.beginPath();
      c.moveTo(0, 1);
      c.quadraticCurveTo(w * 0.7, w * 0.18, w * 0.52, w * 0.62);
      c.quadraticCurveTo(w * 0.18, w * 0.68, 0, 5);
      c.closePath();
      c.fill();

      // Swallowtail if tailed species
      if (spec.tailed) {
        c.strokeStyle = spec.primary;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(w * 0.4, w * 0.5);
        c.lineTo(w * 0.56, w * 0.92);
        c.stroke();
      }

      // Wing eyespot
      c.fillStyle = spec.trim;
      c.beginPath();
      c.arc(w * 0.45, -1, 2.2, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

    // Body
    c.fillStyle = '#2d2420';
    c.beginPath();
    c.ellipse(0, 1, 2.1, 5.5, 0, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  function drawPreviewTiles() {
    curCtx.clearRect(0, 0, curCanvas.width, curCanvas.height);
    if (state.currentTile) {
      drawHexTile(curCtx, 56, 56, 46, state.currentTile, 1, state.time);
    }
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (state.nextTile) {
      drawHexTile(nextCtx, 42, 42, 34, state.nextTile, 0.9, state.time);
    }
  }

  // ===== Main Render Loop =====
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function screenToWorld(sx, sy) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2 - 28;
    return {
      x: (sx - cx) / state.camera.zoom + state.camera.x,
      y: (sy - cy) / state.camera.zoom + state.camera.y,
    };
  }

  function render(dt) {
    state.time += dt;

    // Smooth camera lerp
    state.camera.x += (state.camera.targetX - state.camera.x) * Math.min(1, dt * 10);
    state.camera.y += (state.camera.targetY - state.camera.y) * Math.min(1, dt * 10);
    state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * Math.min(1, dt * 10);

    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2 - 28);
    ctx.scale(state.camera.zoom, state.camera.zoom);
    ctx.translate(-state.camera.x, -state.camera.y);

    // 1. Ambient lantern light halo under the board
    for (const tile of state.board.values()) {
      if (tile.feature === 'lantern') {
        const p = axialToWorld(tile.q, tile.r);
        const halo = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, HEX_SIZE * 2.5);
        halo.addColorStop(0, 'rgba(242, 185, 88, 0.16)');
        halo.addColorStop(1, 'rgba(242, 185, 88, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(p.x, p.y, HEX_SIZE * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Frontier placement slots (subtle glowing outlines)
    if (!state.gameOver) {
      const pulse = 0.20 + Math.sin(state.time * 2.2) * 0.06;
      for (const slot of state.frontier.values()) {
        const p = axialToWorld(slot.q, slot.r);
        const isHover = state.hoverHex && state.hoverHex.q === slot.q && state.hoverHex.r === slot.r;
        traceHexPath(ctx, p.x, p.y, HEX_SIZE - 2);
        ctx.fillStyle = isHover ? 'rgba(242, 190, 102, 0.12)' : 'rgba(255, 255, 255, 0.025)';
        ctx.fill();
        ctx.strokeStyle = isHover
          ? 'rgba(242, 190, 102, 0.75)'
          : `rgba(232, 198, 128, ${pulse.toFixed(2)})`;
        ctx.lineWidth = isHover ? 2 : 1.1;
        ctx.setLineDash(isHover ? [] : [4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 3. Placed hex tiles
    for (const tile of state.board.values()) {
      const p = axialToWorld(tile.q, tile.r);
      const age = Math.min(1, (state.time - tile.placedAt) * 5);
      const scale = age < 1 ? 0.88 + 0.12 * (1 - Math.pow(1 - age, 3)) : 1;
      if (scale < 0.999) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(scale, scale);
        drawHexTile(ctx, 0, 0, HEX_SIZE, tile, 1, state.time);
        ctx.restore();
      } else {
        drawHexTile(ctx, p.x, p.y, HEX_SIZE, tile, 1, state.time);
      }
    }

    // 4. Hover ghost preview + edge match indicators + live score badge
    if (!state.gameOver && state.currentTile && state.hoverHex) {
      const hk = hexKey(state.hoverHex.q, state.hoverHex.r);
      if (state.frontier.has(hk)) {
        const p = axialToWorld(state.hoverHex.q, state.hoverHex.r);
        drawHexTile(ctx, p.x, p.y, HEX_SIZE, state.currentTile, 0.72, state.time);

        const evalRes = evaluatePlacement(state.hoverHex.q, state.hoverHex.r, state.currentTile);
        for (let dir = 0; dir < 6; dir++) {
          const st = evalRes.edgeStatus[dir];
          if (st === 'empty') continue;
          const v1 = hexVertex(p.x, p.y, HEX_SIZE - 1, dir);
          const v2 = hexVertex(p.x, p.y, HEX_SIZE - 1, (dir + 1) % 6);
          const mx = (v1.x + v2.x) * 0.5;
          const my = (v1.y + v2.y) * 0.5;

          ctx.beginPath();
          ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
          ctx.fillStyle = st === 'match' ? '#ffd97a' : '#d96b6b';
          ctx.fill();
          ctx.strokeStyle = '#0c1118';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Floating preview badge
        const badgeText = evalRes.isPerfect
          ? `✦ +${evalRes.points} (+1 Tile)`
          : evalRes.points > 0
            ? `+${evalRes.points}`
            : '+0';
        ctx.font = 'bold 12px system-ui, sans-serif';
        const tw = ctx.measureText(badgeText).width + 14;
        ctx.fillStyle = 'rgba(12, 17, 24, 0.88)';
        ctx.beginPath();
        ctx.roundRect(p.x - tw / 2, p.y - 12, tw, 22, 11);
        ctx.fill();
        ctx.strokeStyle = evalRes.isPerfect ? '#ffd97a' : 'rgba(242, 190, 102, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = evalRes.isPerfect ? '#ffd97a' : '#f4ecd9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, p.x, p.y - 1);
      }
    }

    // 5. Animated moths fluttering above their habitats
    for (const m of state.moths) {
      m.phase += dt * m.speed;
      const tx = m.homeX + Math.cos(m.phase) * m.orbitR + Math.sin(m.phase * 1.7) * 10;
      const ty = m.homeY + Math.sin(m.phase * 0.9) * m.orbitR * 0.75;
      const dx = tx - m.x;
      const dy = ty - m.y;
      m.x += dx * Math.min(1, dt * 3.5);
      m.y += dy * Math.min(1, dt * 3.5);
      m.angle = Math.atan2(dy, dx) + Math.PI / 2;

      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      drawMothSprite(ctx, 0, 0, m.spec, 1, 0.96, state.time * 9 + m.phase);
      ctx.restore();
    }

    // 6. Ambient fireflies / night motes
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.x > 650) pt.x = -650;
      if (pt.x < -650) pt.x = 650;
      if (pt.y > 450) pt.y = -450;
      if (pt.y < -450) pt.y = 450;
      const a = 0.16 + 0.25 * (0.5 + 0.5 * Math.sin(state.time * 1.8 + pt.phase));
      ctx.fillStyle = `rgba(246, 212, 134, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Floating popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt / pop.maxLife;
      pop.y -= dt * 22;
      if (pop.life <= 0) {
        state.popups.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d14';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // ===== Postcard Export (PNG) =====
  function savePostcard() {
    const out = document.createElement('canvas');
    out.width = 1200;
    out.height = 800;
    const oc = out.getContext('2d');

    // Deep nocturnal gradient background
    const bg = oc.createRadialGradient(600, 360, 40, 600, 400, 680);
    bg.addColorStop(0, '#182538');
    bg.addColorStop(1, '#080c12');
    oc.fillStyle = bg;
    oc.fillRect(0, 0, 1200, 800);

    // Compute board bounding box
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const tile of state.board.values()) {
      const p = axialToWorld(tile.q, tile.r);
      minX = Math.min(minX, p.x - HEX_SIZE);
      maxX = Math.max(maxX, p.x + HEX_SIZE);
      minY = Math.min(minY, p.y - HEX_SIZE);
      maxY = Math.max(maxY, p.y + HEX_SIZE);
    }
    const bw = Math.max(200, maxX - minX);
    const bh = Math.max(200, maxY - minY);
    const scale = Math.min(1.15, 1020 / bw, 580 / bh);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    oc.save();
    oc.translate(600, 365);
    oc.scale(scale, scale);
    oc.translate(-midX, -midY);

    for (const tile of state.board.values()) {
      const p = axialToWorld(tile.q, tile.r);
      drawHexTile(oc, p.x, p.y, HEX_SIZE, tile, 1, 0);
    }
    for (const m of state.moths) {
      drawMothSprite(oc, m.homeX, m.homeY - 12, m.spec, 1.15, 0.96, 1.2);
    }
    oc.restore();

    // Postcard border & footer
    oc.strokeStyle = 'rgba(242, 190, 102, 0.4)';
    oc.lineWidth = 2;
    oc.strokeRect(24, 24, 1152, 752);

    oc.fillStyle = '#f6eedc';
    oc.font = '600 28px Georgia, serif';
    oc.textAlign = 'left';
    oc.fillText('✦ Lanternwood', 52, 740);

    oc.fillStyle = '#d4ba88';
    oc.font = '16px system-ui, sans-serif';
    oc.textAlign = 'right';
    oc.fillText(
      `Score: ${state.score}  ·  Moths Summoned: ${state.discoveredMoths.size}/6  ·  mothnightdesk.github.io`,
      1148,
      738
    );

    const link = document.createElement('a');
    link.download = `lanternwood-postcard-${state.score}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    showToast('Saved Lanternwood postcard PNG!', 2200);
  }

  // ===== Input Handling =====
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return; // right-click handled by contextmenu
    state.dragging = true;
    state.dragStart = {
      x: e.clientX,
      y: e.clientY,
      camX: state.camera.targetX,
      camY: state.camera.targetY,
      moved: false,
    };
    canvas.classList.add('dragging');
  });

  window.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (state.dragging) {
      const dx = e.clientX - state.dragStart.x;
      const dy = e.clientY - state.dragStart.y;
      if (Math.hypot(dx, dy) > 6) state.dragStart.moved = true;
      state.camera.targetX = state.dragStart.camX - dx / state.camera.zoom;
      state.camera.targetY = state.dragStart.camY - dy / state.camera.zoom;
    }

    if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
      const wpos = screenToWorld(sx, sy);
      const ax = worldToAxial(wpos.x, wpos.y);
      state.hoverHex = ax;
      const canPlace = !state.gameOver && state.frontier.has(hexKey(ax.q, ax.r));
      canvas.classList.toggle('can-place', canPlace && !state.dragging);
    } else {
      state.hoverHex = null;
      canvas.classList.remove('can-place');
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!state.dragging) return;
    const wasMoved = state.dragStart.moved;
    state.dragging = false;
    canvas.classList.remove('dragging');

    if (!wasMoved && e.button === 0) {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
        const wpos = screenToWorld(sx, sy);
        const ax = worldToAxial(wpos.x, wpos.y);
        placeCurrentTile(ax.q, ax.r);
      }
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    rotateCurrent(1);
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    state.camera.targetZoom = Math.max(0.55, Math.min(1.65, state.camera.targetZoom * factor));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R' || e.key === ' ' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      rotateCurrent(1);
    } else if (e.key === 'q' || e.key === 'Q') {
      e.preventDefault();
      rotateCurrent(-1);
    } else if (e.key === 'c' || e.key === 'C') {
      state.camera.targetX = 0;
      state.camera.targetY = 0;
      state.camera.targetZoom = 1;
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFolio();
    } else if (e.key === 'm' || e.key === 'M') {
      toggleSound();
    }
  });

  function toggleFolio(force) {
    const isOpen = typeof force === 'boolean' ? force : !folioPanel.classList.contains('open');
    folioPanel.classList.toggle('open', isOpen);
    folioPanel.setAttribute('aria-hidden', String(!isOpen));
  }

  function toggleSound() {
    sound.enabled = !sound.enabled;
    document.getElementById('btnSound').textContent = `Sound: ${sound.enabled ? 'On' : 'Off'}`;
  }

  document.getElementById('btnRotate').addEventListener('click', () => rotateCurrent(1));
  document.getElementById('btnFolio').addEventListener('click', () => toggleFolio());
  document.getElementById('btnCloseFolio').addEventListener('click', () => toggleFolio(false));
  document.getElementById('btnSound').addEventListener('click', toggleSound);
  document.getElementById('btnCenter').addEventListener('click', () => {
    state.camera.targetX = 0;
    state.camera.targetY = 0;
    state.camera.targetZoom = 1;
  });
  document.getElementById('btnPostcard').addEventListener('click', savePostcard);
  document.getElementById('btnNew').addEventListener('click', initGame);
  document.getElementById('btnPlayAgain').addEventListener('click', initGame);
  document.getElementById('btnKeepViewing').addEventListener('click', () => {
    endModal.classList.remove('open');
    endModal.setAttribute('aria-hidden', 'true');
  });
  document.getElementById('btnSavePostcard').addEventListener('click', savePostcard);

  // ===== Boot =====
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  initGame();

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    render(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
