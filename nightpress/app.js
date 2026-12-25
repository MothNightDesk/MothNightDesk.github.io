(() => {
  'use strict';

  const W = 480;
  const H = 600;

  // ===== Japanese Nocturnal Woodblock Palettes =====
  const PALETTES = [
    {
      id: 'hiroshige',
      name: 'Hiroshige Midnight',
      paper: '#ede3cd',
      inks: ['#162640', '#3d6e73', '#d4863b'],
    },
    {
      id: 'capekiri',
      name: 'Cape Kiri Brass',
      paper: '#121822',
      inks: ['#2a4259', '#6e9e86', '#f2be62'],
    },
    {
      id: 'persimmon',
      name: 'Persimmon Moon',
      paper: '#f0e6d2',
      inks: ['#1e1c24', '#4e635a', '#c9513c'],
    },
    {
      id: 'pinesnow',
      name: 'Pine & Snow',
      paper: '#e6ebf0',
      inks: ['#1b2c3d', '#4f7a96', '#b85346'],
    },
    {
      id: 'sumigold',
      name: 'Sumi & Gold',
      paper: '#171412',
      inks: ['#36322e', '#82735c', '#e8c068'],
    },
  ];

  // ===== Offscreen Plate Canvases (Alpha = raised inkable wood) =====
  const plates = [0, 1, 2].map(() => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  });
  const plateCtxs = plates.map((c) => c.getContext('2d'));

  // Undo history per plate (stores ImageData snapshots)
  const undoStack = [[], [], []];

  // State
  const state = {
    activePlate: 0,
    visible: [true, true, true],
    tool: 'ink', // 'ink' | 'carve'
    brushSize: 10,
    symmetry: true,
    showSeal: true,
    paletteIdx: 0,
    misreg: 3,
    grain: 0.45,
    pressSeed: 1,
    drawing: false,
    lastPt: null,
  };

  // DOM
  const carveCanvas = document.getElementById('carveCanvas');
  const carveCtx = carveCanvas.getContext('2d');
  const printCanvas = document.getElementById('printCanvas');
  const printCtx = printCanvas.getContext('2d');
  const activePlateHint = document.getElementById('activePlateHint');
  const printStatus = document.getElementById('printStatus');

  // ===== Procedural Woodgrain Texture (Offscreen) =====
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = W;
  grainCanvas.height = H;
  const grainCtx = grainCanvas.getContext('2d');

  function buildWoodgrain(seed) {
    grainCtx.clearRect(0, 0, W, H);
    let s = seed * 9301 + 49297;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    for (let y = 0; y < H; y += 2) {
      const wave = Math.sin(y * 0.04 + seed) * 14;
      const alpha = 0.06 + rand() * 0.14;
      grainCtx.strokeStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
      grainCtx.lineWidth = 1 + rand() * 1.4;
      grainCtx.beginPath();
      grainCtx.moveTo(0, y);
      grainCtx.bezierCurveTo(W * 0.33, y + wave * 0.4, W * 0.66, y - wave * 0.4, W, y + (rand() - 0.5) * 4);
      grainCtx.stroke();
    }
  }

  // ===== Gentle WebAudio Press Sound =====
  let audioCtx = null;
  function playPressSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime;
      const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.25, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.09));
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filt = audioCtx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(900, t);
      filt.frequency.exponentialRampToValueAtTime(220, t + 0.24);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      src.connect(filt).connect(gain).connect(audioCtx.destination);
      src.start(t);
    } catch (_) {}
  }

  // ===== Starter Carved Woodblock Templates =====
  function clearAllPlates() {
    plateCtxs.forEach((c) => c.clearRect(0, 0, W, H));
    undoStack.forEach((u) => (u.length = 0));
  }

  function loadTemplate(name) {
    clearAllPlates();
    const [p0, p1, p2] = plateCtxs;

    if (name === 'blank') {
      renderAll();
      return;
    }

    if (name === 'moth') {
      // Plate 0: Keyblock border + Moth body/outlines + night sky frame
      p0.fillStyle = '#fff';
      p0.fillRect(28, 28, W - 56, H - 56);
      p0.globalCompositeOperation = 'destination-out';
      p0.fillRect(42, 42, W - 84, H - 84);
      p0.globalCompositeOperation = 'source-over';

      // Moth silhouette on Plate 1 (Midtone)
      p1.fillStyle = '#fff';
      for (const side of [-1, 1]) {
        p1.save();
        p1.translate(W / 2, 290);
        p1.scale(side, 1);
        // Forewing
        p1.beginPath();
        p1.moveTo(0, -18);
        p1.bezierCurveTo(60, -110, 175, -105, 185, -18);
        p1.bezierCurveTo(165, 38, 70, 48, 0, 22);
        p1.closePath();
        p1.fill();
        // Hindwing + swallowtail
        p1.beginPath();
        p1.moveTo(0, 14);
        p1.bezierCurveTo(85, 22, 130, 82, 86, 135);
        p1.bezierCurveTo(72, 175, 92, 205, 72, 212);
        p1.bezierCurveTo(50, 188, 56, 145, 34, 126);
        p1.bezierCurveTo(14, 108, 0, 80, 0, 56);
        p1.closePath();
        p1.fill();
        // Carve wing veins
        p1.globalCompositeOperation = 'destination-out';
        p1.strokeStyle = '#fff';
        p1.lineWidth = 4;
        p1.beginPath();
        p1.moveTo(12, -4);
        p1.quadraticCurveTo(95, -52, 155, -24);
        p1.moveTo(12, 8);
        p1.quadraticCurveTo(80, 2, 128, 12);
        p1.stroke();
        p1.globalCompositeOperation = 'source-over';
        p1.restore();
      }

      // Plate 0: Moth body, antennae, wing trim
      p0.fillStyle = '#fff';
      p0.beginPath();
      p0.ellipse(W / 2, 300, 13, 56, 0, 0, Math.PI * 2);
      p0.fill();
      for (const side of [-1, 1]) {
        p0.strokeStyle = '#fff';
        p0.lineWidth = 5;
        p0.beginPath();
        p0.moveTo(W / 2 + side * 6, 248);
        p0.quadraticCurveTo(W / 2 + side * 34, 208, W / 2 + side * 52, 216);
        p0.stroke();
        // Eyespot rings
        p0.beginPath();
        p0.arc(W / 2 + side * 88, 268, 18, 0, Math.PI * 2);
        p0.fill();
      }

      // Plate 2: Highlight moon + glowing eyespot centers + stars
      p2.fillStyle = '#fff';
      p2.beginPath();
      p2.arc(W / 2, 128, 46, 0, Math.PI * 2);
      p2.fill();
      p2.globalCompositeOperation = 'destination-out';
      p2.beginPath();
      p2.arc(W / 2 + 18, 118, 38, 0, Math.PI * 2);
      p2.fill();
      p2.globalCompositeOperation = 'source-over';

      for (const side of [-1, 1]) {
        p2.beginPath();
        p2.arc(W / 2 + side * 88, 268, 10, 0, Math.PI * 2);
        p2.fill();
        p2.beginPath();
        p2.arc(W / 2 + side * 56, 355, 8, 0, Math.PI * 2);
        p2.fill();
      }
      // Stars
      [[105, 115], [375, 115], [95, 180], [385, 180], [125, 490], [355, 490]].forEach(([x, y]) => {
        p2.beginPath();
        p2.arc(x, y, 4.5, 0, Math.PI * 2);
        p2.fill();
      });
    } else if (name === 'lighthouse') {
      // Plate 0: Cliff, dark sea waves, frame
      p0.fillStyle = '#fff';
      p0.fillRect(28, 28, W - 56, H - 56);
      p0.globalCompositeOperation = 'destination-out';
      p0.fillRect(42, 42, W - 84, H - 84);
      p0.globalCompositeOperation = 'source-over';
      // Cliff silhouette
      p0.beginPath();
      p0.moveTo(210, 558);
      p0.lineTo(255, 425);
      p0.lineTo(350, 405);
      p0.lineTo(438, 415);
      p0.lineTo(438, 558);
      p0.closePath();
      p0.fill();
      // Tower outline
      p0.beginPath();
      p0.moveTo(295, 412);
      p0.lineTo(312, 240);
      p0.lineTo(352, 240);
      p0.lineTo(369, 412);
      p0.closePath();
      p0.fill();
      // Cupola
      p0.beginPath();
      p0.moveTo(306, 200);
      p0.lineTo(332, 168);
      p0.lineTo(358, 200);
      p0.closePath();
      p0.fill();

      // Plate 1: Sea waves & snowy cliff cap
      p1.fillStyle = '#fff';
      for (let y = 450; y <= 545; y += 22) {
        p1.beginPath();
        p1.moveTo(42, y);
        p1.quadraticCurveTo(130, y - 12, 220, y);
        p1.lineTo(220, y + 10);
        p1.quadraticCurveTo(130, y - 2, 42, y + 10);
        p1.closePath();
        p1.fill();
      }
      // Lighthouse band
      p1.fillRect(306, 305, 52, 34);

      // Plate 2: Golden Lighthouse Beam & Lantern Core + Moon
      p2.fillStyle = '#fff';
      p2.fillRect(314, 202, 36, 36);
      p2.beginPath();
      p2.moveTo(314, 212);
      p2.lineTo(314, 230);
      p2.lineTo(42, 310);
      p2.lineTo(42, 145);
      p2.closePath();
      p2.fill();
      // Carve beam rays
      p2.globalCompositeOperation = 'destination-out';
      p2.strokeStyle = '#fff';
      p2.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        p2.beginPath();
        p2.moveTo(295, 218 + i * 2);
        p2.lineTo(42, 175 + i * 38);
        p2.stroke();
      }
      p2.globalCompositeOperation = 'source-over';
    } else if (name === 'moonpine') {
      // Plate 0: Frame + Pine branches
      p0.fillStyle = '#fff';
      p0.fillRect(28, 28, W - 56, H - 56);
      p0.globalCompositeOperation = 'destination-out';
      p0.fillRect(42, 42, W - 84, H - 84);
      p0.globalCompositeOperation = 'source-over';
      p0.strokeStyle = '#fff';
      p0.lineWidth = 14;
      p0.lineCap = 'round';
      p0.beginPath();
      p0.moveTo(42, 480);
      p0.quadraticCurveTo(180, 410, 320, 420);
      p0.stroke();
      // Pine needle fans
      [[155, 425], [225, 405], [295, 412], [110, 448]].forEach(([cx, cy]) => {
        for (let a = -2.4; a <= -0.7; a += 0.28) {
          p1.strokeStyle = '#fff';
          p1.lineWidth = 5;
          p1.beginPath();
          p1.moveTo(cx, cy);
          p1.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
          p1.stroke();
        }
      });
      // Plate 2: Big Full Moon + Falling Snow
      p2.fillStyle = '#fff';
      p2.beginPath();
      p2.arc(310, 185, 76, 0, Math.PI * 2);
      p2.fill();
      [[95, 120], [160, 175], [125, 260], [210, 310], [390, 290], [360, 360]].forEach(([x, y]) => {
        p2.beginPath();
        p2.arc(x, y, 5, 0, Math.PI * 2);
        p2.fill();
      });
    }

    renderAll();
  }

  // ===== Rendering =====
  function renderCarveBlock() {
    const pal = PALETTES[state.paletteIdx];
    // Warm cedar woodblock surface
    carveCtx.fillStyle = '#2d231a';
    carveCtx.fillRect(0, 0, W, H);

    // Subtle cedar grain lines on block
    carveCtx.save();
    carveCtx.globalAlpha = 0.25;
    carveCtx.drawImage(grainCanvas, 0, 0);
    carveCtx.restore();

    // Draw inactive visible plates faintly as registration guides
    for (let i = 0; i < 3; i++) {
      if (!state.visible[i]) continue;
      const isAct = i === state.activePlate;
      const tinted = tintPlate(plates[i], pal.inks[i]);
      carveCtx.save();
      carveCtx.globalAlpha = isAct ? 0.94 : 0.22;
      carveCtx.drawImage(tinted, 0, 0);
      carveCtx.restore();
    }

    // Center symmetry guide line
    if (state.symmetry) {
      carveCtx.save();
      carveCtx.strokeStyle = 'rgba(234, 184, 96, 0.35)';
      carveCtx.setLineDash([5, 6]);
      carveCtx.lineWidth = 1;
      carveCtx.beginPath();
      carveCtx.moveTo(W / 2, 0);
      carveCtx.lineTo(W / 2, H);
      carveCtx.stroke();
      carveCtx.restore();
    }
  }

  const tintScratch = document.createElement('canvas');
  tintScratch.width = W;
  tintScratch.height = H;
  const tintCtx = tintScratch.getContext('2d');

  function tintPlate(plateCanvas, color) {
    tintCtx.clearRect(0, 0, W, H);
    tintCtx.globalCompositeOperation = 'source-over';
    tintCtx.drawImage(plateCanvas, 0, 0);
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = color;
    tintCtx.fillRect(0, 0, W, H);
    tintCtx.globalCompositeOperation = 'source-over';
    return tintScratch;
  }

  function renderPrint() {
    const pal = PALETTES[state.paletteIdx];
    // Washi paper base
    printCtx.fillStyle = pal.paper;
    printCtx.fillRect(0, 0, W, H);

    // Subtle paper fiber mottling
    let s = state.pressSeed * 3571 + 17;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    printCtx.save();
    for (let i = 0; i < 180; i++) {
      printCtx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      printCtx.fillRect(rand() * W, rand() * H, 4 + rand() * 24, 1 + rand() * 2);
    }
    printCtx.restore();

    // Composite each visible plate with slight hand-press misregistration & woodgrain bite
    const offsets = [
      { dx: 0, dy: 0 },
      { dx: (rand() - 0.5) * 2 * state.misreg, dy: (rand() - 0.5) * 2 * state.misreg },
      { dx: (rand() - 0.5) * 2 * state.misreg, dy: (rand() - 0.5) * 2 * state.misreg },
    ];

    const layerBuf = document.createElement('canvas');
    layerBuf.width = W;
    layerBuf.height = H;
    const lbCtx = layerBuf.getContext('2d');

    for (let i = 0; i < 3; i++) {
      if (!state.visible[i]) continue;
      lbCtx.clearRect(0, 0, W, H);
      lbCtx.drawImage(tintPlate(plates[i], pal.inks[i]), 0, 0);

      // Bite woodgrain into the ink
      if (state.grain > 0.01) {
        lbCtx.globalCompositeOperation = 'destination-out';
        lbCtx.globalAlpha = state.grain * 0.72;
        lbCtx.drawImage(grainCanvas, 0, 0);
        lbCtx.globalAlpha = 1;
        lbCtx.globalCompositeOperation = 'source-over';
      }

      printCtx.save();
      printCtx.globalAlpha = 0.94;
      printCtx.drawImage(layerBuf, offsets[i].dx, offsets[i].dy);
      printCtx.restore();
    }

    // Optional red hanko studio seal in lower-right
    if (state.showSeal) {
      const sx = W - 68;
      const sy = H - 72;
      printCtx.save();
      printCtx.fillStyle = '#bf4236';
      printCtx.fillRect(sx, sy, 26, 26);
      printCtx.strokeStyle = pal.paper;
      printCtx.lineWidth = 1.6;
      printCtx.strokeRect(sx + 3, sy + 3, 20, 20);
      printCtx.fillStyle = pal.paper;
      printCtx.font = 'bold 12px Georgia, serif';
      printCtx.textAlign = 'center';
      printCtx.textBaseline = 'middle';
      printCtx.fillText('M', sx + 13, sy + 14);
      printCtx.restore();
    }
  }

  function renderAll() {
    renderCarveBlock();
    renderPrint();
  }

  // ===== Carving Input =====
  function pushUndo(plateIdx) {
    const stack = undoStack[plateIdx];
    stack.push(plateCtxs[plateIdx].getImageData(0, 0, W, H));
    if (stack.length > 20) stack.shift();
  }

  function canvasCoords(e) {
    const rect = carveCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  }

  function applyStroke(a, b, mode) {
    const c = plateCtxs[state.activePlate];
    c.save();
    c.globalCompositeOperation = mode === 'carve' ? 'destination-out' : 'source-over';
    c.strokeStyle = '#ffffff';
    c.fillStyle = '#ffffff';
    c.lineWidth = state.brushSize;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const drawLine = (p1, p2) => {
      c.beginPath();
      c.moveTo(p1.x, p1.y);
      c.lineTo(p2.x, p2.y);
      c.stroke();
    };

    drawLine(a, b);
    if (state.symmetry) {
      drawLine({ x: W - a.x, y: a.y }, { x: W - b.x, y: b.y });
    }
    c.restore();
  }

  let activeStrokeMode = 'ink';

  carveCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    carveCanvas.setPointerCapture(e.pointerId);
    pushUndo(state.activePlate);
    state.drawing = true;
    activeStrokeMode = e.button === 2 ? 'carve' : state.tool;
    const pt = canvasCoords(e);
    state.lastPt = pt;
    applyStroke(pt, { x: pt.x + 0.1, y: pt.y + 0.1 }, activeStrokeMode);
    renderAll();
  });

  carveCanvas.addEventListener('pointermove', (e) => {
    if (!state.drawing) return;
    const pt = canvasCoords(e);
    applyStroke(state.lastPt, pt, activeStrokeMode);
    state.lastPt = pt;
    renderAll();
  });

  carveCanvas.addEventListener('pointerup', () => {
    state.drawing = false;
    state.lastPt = null;
  });

  carveCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ===== UI Wiring =====
  function updateSwatches() {
    const pal = PALETTES[state.paletteIdx];
    for (let i = 0; i < 3; i++) {
      document.getElementById(`swatch${i}`).style.background = pal.inks[i];
    }
  }

  function buildPaletteUI() {
    const list = document.getElementById('paletteList');
    list.innerHTML = '';
    PALETTES.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = `pal-item ${idx === state.paletteIdx ? 'active' : ''}`;
      btn.innerHTML = `
        <span>${p.name}</span>
        <span class="pal-dots">
          <i style="background:${p.paper}"></i>
          <i style="background:${p.inks[0]}"></i>
          <i style="background:${p.inks[1]}"></i>
          <i style="background:${p.inks[2]}"></i>
        </span>
      `;
      btn.addEventListener('click', () => {
        state.paletteIdx = idx;
        buildPaletteUI();
        updateSwatches();
        renderAll();
      });
      list.appendChild(btn);
    });
  }

  const plateNames = ['Plate 1 · Keyblock', 'Plate 2 · Midtone', 'Plate 3 · Highlight'];
  document.querySelectorAll('.plate-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activePlate = Number(btn.dataset.plate);
      document.querySelectorAll('.plate-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activePlateHint.textContent = `(${plateNames[state.activePlate]})`;
      renderCarveBlock();
    });
  });

  [0, 1, 2].forEach((i) => {
    document.getElementById(`vis${i}`).addEventListener('change', (e) => {
      state.visible[i] = e.target.checked;
      renderAll();
    });
  });

  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tool = btn.dataset.tool;
      document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.getElementById('brushSize').addEventListener('input', (e) => {
    state.brushSize = Number(e.target.value);
    document.getElementById('brushSizeVal').textContent = `${state.brushSize} px`;
  });

  document.getElementById('chkSymmetry').addEventListener('change', (e) => {
    state.symmetry = e.target.checked;
    renderCarveBlock();
  });

  document.getElementById('chkSeal').addEventListener('change', (e) => {
    state.showSeal = e.target.checked;
    renderPrint();
  });

  document.getElementById('regSlider').addEventListener('input', (e) => {
    state.misreg = Number(e.target.value);
    document.getElementById('regVal').textContent = `${state.misreg} px`;
    renderPrint();
  });

  document.getElementById('grainSlider').addEventListener('input', (e) => {
    state.grain = Number(e.target.value) / 100;
    document.getElementById('grainVal').textContent = `${e.target.value}%`;
    renderPrint();
  });

  document.getElementById('btnUndo').addEventListener('click', () => {
    const stack = undoStack[state.activePlate];
    if (stack.length > 0) {
      plateCtxs[state.activePlate].putImageData(stack.pop(), 0, 0);
      renderAll();
    }
  });

  document.getElementById('btnInvert').addEventListener('click', () => {
    pushUndo(state.activePlate);
    const c = plateCtxs[state.activePlate];
    const img = c.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = 255 - d[i + 3];
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
      d[i + 3] = a;
    }
    c.putImageData(img, 0, 0);
    renderAll();
  });

  document.getElementById('btnClearPlate').addEventListener('click', () => {
    pushUndo(state.activePlate);
    plateCtxs[state.activePlate].clearRect(0, 0, W, H);
    renderAll();
  });

  document.getElementById('templateSelect').addEventListener('change', (e) => {
    loadTemplate(e.target.value);
  });

  function pullFreshPrint() {
    state.pressSeed++;
    buildWoodgrain(state.pressSeed);
    playPressSound();
    renderAll();
    printStatus.textContent = `Impression #${state.pressSeed} pulled · ${PALETTES[state.paletteIdx].name}`;
  }

  document.getElementById('btnPull').addEventListener('click', pullFreshPrint);

  document.getElementById('btnSave').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `nightpress-impression-${state.pressSeed}.png`;
    link.href = printCanvas.toDataURL('image/png');
    link.click();
    printStatus.textContent = `Saved nightpress-impression-${state.pressSeed}.png`;
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') pullFreshPrint();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      document.getElementById('btnUndo').click();
    }
  });

  // ===== Boot =====
  buildWoodgrain(state.pressSeed);
  buildPaletteUI();
  updateSwatches();
  loadTemplate('moth');
})();
