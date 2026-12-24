// Starclock — Polyrhythmic Brass Astrolabe & WebAudio Chime Sequencer
(function () {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");

  const statusPill = document.getElementById("status-pill");
  const btnPlay = document.getElementById("btn-play");
  const btnRandom = document.getElementById("btn-random");
  const btnClear = document.getElementById("btn-clear");
  const bpmSlider = document.getElementById("bpm-slider");

  // 4 concentric polyrhythmic rings (inner -> outer)
  // Using F major / D minor pentatonic frequencies for lush consonance
  const RINGS = [
    {
      name: "Celesta",
      steps: 6,
      radiusFrac: 0.28,
      color: "#fff0c2",
      glow: "rgba(255, 240, 194, 0.48)",
      notes: [587.33, 659.25, 698.46, 880.0, 1046.5, 1174.66], // D5 E5 F5 A5 C6 D6
      wave: "sine",
      decay: 1.5,
      vol: 0.065,
      speedMul: 1.0,
    },
    {
      name: "Glass Harp",
      steps: 8,
      radiusFrac: 0.48,
      color: "#a8dfc0",
      glow: "rgba(168, 223, 192, 0.45)",
      notes: [440.0, 523.25, 587.33, 659.25, 698.46, 880.0, 698.46, 587.33],
      wave: "triangle",
      decay: 1.8,
      vol: 0.06,
      speedMul: 0.75,
    },
    {
      name: "Brass Bell",
      steps: 12,
      radiusFrac: 0.69,
      color: "#f2b84b",
      glow: "rgba(242, 184, 75, 0.45)",
      notes: [293.66, 329.63, 349.23, 440.0, 523.25, 587.33, 440.0, 349.23, 392.0, 440.0, 523.25, 349.23],
      wave: "sine",
      decay: 2.1,
      vol: 0.075,
      speedMul: 0.5,
    },
    {
      name: "Deep Cello",
      steps: 16,
      radiusFrac: 0.90,
      color: "#b7c9e6",
      glow: "rgba(183, 201, 230, 0.42)",
      notes: [174.61, 146.83, 130.81, 196.0, 174.61, 146.83, 220.0, 196.0, 174.61, 130.81, 146.83, 196.0, 174.61, 220.0, 146.83, 130.81],
      wave: "triangle",
      decay: 2.8,
      vol: 0.095,
      speedMul: 0.375,
    },
  ];

  const PRESETS = {
    solstice: [
      [0, 2, 4],
      [0, 3, 5, 7],
      [0, 4, 7, 10],
      [0, 4, 8, 12],
    ],
    tide: [
      [1, 4],
      [0, 2, 5],
      [0, 3, 6, 9],
      [0, 6, 10, 14],
    ],
    threeam: [
      [0, 3],
      [1, 4, 6],
      [2, 5, 8, 11],
      [0, 5, 11],
    ],
  };

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let cx = 0;
  let cy = 0;
  let maxR = 240;

  let playing = false;
  let bpm = 76;
  let phase = 0;
  let lastTs = 0;

  // Per-ring active node booleans & last triggered step index
  const activeNodes = RINGS.map((r) => new Array(r.steps).fill(false));
  const lastStep = RINGS.map(() => -1);
  const ripples = [];
  const bgStars = [];
  let hoverNode = null;

  // WebAudio
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playNote(ring, stepIdx) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const freq = ring.notes[stepIdx % ring.notes.length];

    const osc = audioCtx.createOscillator();
    const over = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    const overGain = audioCtx.createGain();

    osc.type = ring.wave;
    osc.frequency.setValueAtTime(freq, now);

    over.type = "sine";
    over.frequency.setValueAtTime(freq * 2, now);
    overGain.gain.setValueAtTime(0.12, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(3400, freq * 4.5), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(ring.vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + ring.decay);

    osc.connect(filter);
    over.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    over.start(now);
    osc.stop(now + ring.decay + 0.05);
    over.stop(now + ring.decay + 0.05);
  }

  function applyPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    RINGS.forEach((r, ri) => {
      activeNodes[ri].fill(false);
      for (const idx of p[ri]) {
        if (idx < r.steps) activeNodes[ri][idx] = true;
      }
    });
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = width * 0.5;
    cy = height * 0.5;
    maxR = Math.min(width, height) * 0.37;

    bgStars.length = 0;
    for (let i = 0; i < 95; i++) {
      bgStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.5 + Math.random() * 1.3,
        a: 0.15 + Math.random() * 0.45,
        p: Math.random() * Math.PI * 2,
      });
    }
  }

  function nodePos(ri, si) {
    const r = RINGS[ri];
    const rad = r.radiusFrac * maxR;
    const angle = -Math.PI / 2 + (si / r.steps) * Math.PI * 2;
    return {
      x: cx + Math.cos(angle) * rad,
      y: cy + Math.sin(angle) * rad,
      angle,
    };
  }

  function findNodeAt(x, y) {
    for (let ri = 0; ri < RINGS.length; ri++) {
      for (let si = 0; si < RINGS[ri].steps; si++) {
        const pos = nodePos(ri, si);
        if (Math.hypot(pos.x - x, pos.y - y) < 18) {
          return { ri, si };
        }
      }
    }
    return null;
  }

  function updateStatus() {
    statusPill.textContent = `${playing ? "Orbiting" : "Paused"} \u00b7 ${bpm} BPM`;
    btnPlay.textContent = playing ? "Pause" : "Play";
    btnPlay.classList.toggle("playing", playing);
  }

  function frame(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;

    if (playing) {
      // Advance master phase (cycles per second scaled by BPM)
      phase += dt * (bpm / 60) * 0.25;
      RINGS.forEach((ring, ri) => {
        const ringPhase = (phase * ring.speedMul) % 1;
        const step = Math.floor(ringPhase * ring.steps) % ring.steps;
        if (step !== lastStep[ri]) {
          lastStep[ri] = step;
          if (activeNodes[ri][step]) {
            const pos = nodePos(ri, step);
            playNote(ring, step);
            ripples.push({ x: pos.x, y: pos.y, r: 6, maxR: 46, color: ring.color, life: 1 });
          }
        }
      });
    }

    // Background sky
    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.72);
    bg.addColorStop(0, "#151a2a");
    bg.addColorStop(0.55, "#0d101b");
    bg.addColorStop(1, "#070910");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle field stars
    for (const s of bgStars) {
      const tw = s.a * (0.65 + 0.35 * Math.sin(ts * 0.0015 + s.p));
      ctx.fillStyle = `rgba(240, 232, 212, ${tw.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Astrolabe brass crosshairs & outer degree rim
    ctx.save();
    ctx.strokeStyle = "rgba(200, 164, 93, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 1.02, 0, Math.PI * 2);
    ctx.moveTo(cx - maxR * 1.06, cy);
    ctx.lineTo(cx + maxR * 1.06, cy);
    ctx.moveTo(cx, cy - maxR * 1.06);
    ctx.lineTo(cx, cy + maxR * 1.06);
    ctx.stroke();

    // Degree tick marks on outer bezel
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const len = i % 4 === 0 ? 10 : 5;
      ctx.strokeStyle = i % 4 === 0 ? "rgba(242, 184, 75, 0.35)" : "rgba(200, 164, 93, 0.16)";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (maxR * 1.02), cy + Math.sin(a) * (maxR * 1.02));
      ctx.lineTo(cx + Math.cos(a) * (maxR * 1.02 + len), cy + Math.sin(a) * (maxR * 1.02 + len));
      ctx.stroke();
    }
    ctx.restore();

    // Constellation lines connecting active stars within each ring
    RINGS.forEach((ring, ri) => {
      const rad = ring.radiusFrac * maxR;

      // Ring track
      ctx.strokeStyle = "rgba(232, 216, 186, 0.16)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      // Connect active stars delicately
      const litPts = [];
      for (let si = 0; si < ring.steps; si++) {
        if (activeNodes[ri][si]) litPts.push(nodePos(ri, si));
      }
      if (litPts.length >= 2) {
        ctx.strokeStyle = ring.glow;
        ctx.lineWidth = 1;
        ctx.beginPath();
        litPts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        if (litPts.length >= 3) ctx.closePath();
        ctx.stroke();
      }

      // Draw star nodes
      for (let si = 0; si < ring.steps; si++) {
        const pos = nodePos(ri, si);
        const on = activeNodes[ri][si];
        const isHover = hoverNode && hoverNode.ri === ri && hoverNode.si === si;

        if (on) {
          const halo = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, 18);
          halo.addColorStop(0, ring.glow);
          halo.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = ring.color;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, isHover ? 7.5 : 6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = isHover ? "rgba(242, 184, 75, 0.45)" : "rgba(232, 216, 186, 0.22)";
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, isHover ? 5.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sweeping orbital planet/pointer on each ring
      const ringAngle = -Math.PI / 2 + ((phase * ring.speedMul) % 1) * Math.PI * 2;
      const px = cx + Math.cos(ringAngle) * rad;
      const py = cy + Math.sin(ringAngle) * rad;

      ctx.strokeStyle = "rgba(242, 184, 75, 0.14)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = "#fff6d8";
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Center brass hub
    const hub = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 14);
    hub.addColorStop(0, "#fae3a2");
    hub.addColorStop(1, "#7a5b28");
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2b1f0e";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Expanding chime ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 1.4;
      rp.life -= 0.028;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = rp.life * 0.75;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  // Events
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    hoverNode = findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
    canvas.style.cursor = hoverNode ? "pointer" : "default";
  });

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const hit = findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) return;
    ensureAudio();
    activeNodes[hit.ri][hit.si] = !activeNodes[hit.ri][hit.si];
    if (activeNodes[hit.ri][hit.si]) {
      const pos = nodePos(hit.ri, hit.si);
      playNote(RINGS[hit.ri], hit.si);
      ripples.push({ x: pos.x, y: pos.y, r: 6, maxR: 40, color: RINGS[hit.ri].color, life: 1 });
    }
    document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
  });

  btnPlay.addEventListener("click", () => {
    ensureAudio();
    playing = !playing;
    if (playing) lastStep.fill(-1);
    updateStatus();
  });

  bpmSlider.addEventListener("input", () => {
    bpm = Number(bpmSlider.value);
    updateStatus();
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyPreset(btn.dataset.preset);
    });
  });

  btnRandom.addEventListener("click", () => {
    document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
    RINGS.forEach((r, ri) => {
      for (let si = 0; si < r.steps; si++) {
        activeNodes[ri][si] = Math.random() < 0.34;
      }
    });
  });

  btnClear.addEventListener("click", () => {
    document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
    activeNodes.forEach((arr) => arr.fill(false));
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      btnPlay.click();
    }
  });

  window.addEventListener("resize", resize);
  resize();
  applyPreset("solstice");
  updateStatus();
  requestAnimationFrame(frame);
})();
