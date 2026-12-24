// Nightband — UI, Analog Meter, Phosphor Oscilloscope & Tuning Controls
(function () {
  const MIN_FREQ = 88.0;
  const MAX_FREQ = 108.0;

  const chassis = document.querySelector(".radio-chassis");
  const btnPower = document.getElementById("btn-power");
  const dialWindow = document.getElementById("dial-window");
  const dialScale = document.getElementById("dial-scale");
  const dialNeedle = document.getElementById("dial-needle");
  const freqReadout = document.getElementById("freq-readout");
  const stationTag = document.getElementById("station-tag");
  const decoderBar = document.getElementById("decoder-bar");
  const tuningKnob = document.getElementById("tuning-knob");
  const volumeKnob = document.getElementById("volume-knob");
  const logSlots = document.getElementById("log-slots");
  const foundCount = document.getElementById("found-count");

  const meterCanvas = document.getElementById("signal-meter");
  const meterCtx = meterCanvas.getContext("2d");
  const scopeCanvas = document.getElementById("scope-canvas");
  const scopeCtx = scopeCanvas.getContext("2d");

  const audio = window.NightbandAudio;
  const stations = window.NIGHTBAND_STATIONS;

  let powered = false;
  let freq = 90.4; // Start softly near Rain on Tin so first power-on feels magical
  let volume = 0.7;
  let tuningAngle = 0;
  let smoothedStrength = 0;
  const discovered = new Set();

  // Build dial scale ticks (88 to 108 MHz)
  for (let f = MIN_FREQ; f <= MAX_FREQ; f += 0.5) {
    const tick = document.createElement("div");
    const isMajor = Math.abs(f % 2) < 0.01;
    tick.className = "tick" + (isMajor ? " major" : "");
    if (isMajor) {
      const lbl = document.createElement("span");
      lbl.className = "tick-label";
      lbl.textContent = f.toFixed(0);
      tick.appendChild(lbl);
    }
    dialScale.appendChild(tick);
  }

  function clampFreq(f) {
    return Math.round(Math.max(MIN_FREQ, Math.min(MAX_FREQ, f)) * 10) / 10;
  }

  function setFrequency(newFreq) {
    freq = clampFreq(newFreq);
    audio.setFrequency(freq);
    updateDialUI();
  }

  function updateDialUI() {
    const ratio = (freq - MIN_FREQ) / (MAX_FREQ - MIN_FREQ);
    const pad = 22;
    const usable = dialWindow.clientWidth - pad * 2;
    dialNeedle.style.left = `${pad + ratio * usable}px`;

    freqReadout.textContent = `${freq.toFixed(1)} MHz`;
    tuningKnob.setAttribute("aria-valuenow", freq.toFixed(1));
    tuningKnob.style.transform = `rotate(${tuningAngle}deg)`;

    const volDeg = -135 + volume * 270;
    volumeKnob.style.transform = `rotate(${volDeg}deg)`;
    volumeKnob.setAttribute("aria-valuenow", String(Math.round(volume * 100)));

    if (!powered) {
      stationTag.textContent = "STANDBY";
      decoderBar.textContent = "Power on to scan the midnight band...";
      return;
    }

    const { station, strength } = audio.getSignalInfo();
    if (station && strength > 0.62) {
      if (!discovered.has(station.id)) {
        discovered.add(station.id);
        renderLog();
      }
      stationTag.textContent = station.tag;
      if (station.id === "lighthouse") {
        decoderBar.textContent = `RX: ${audio.morseText || "LISTENING..."}`;
      } else {
        decoderBar.textContent = station.blurb;
      }
    } else if (station && strength > 0.18) {
      stationTag.textContent = "WEAK CARRIER";
      decoderBar.textContent = "Fine-tune dial to lock signal...";
    } else {
      stationTag.textContent = "STATIC";
      decoderBar.textContent = "Open night air — keep turning the dial...";
    }
    highlightActiveSlot(station && strength > 0.62 ? station.id : null);
  }

  function renderLog() {
    foundCount.textContent = `${discovered.size}/${stations.length}`;
    logSlots.innerHTML = "";
    for (const s of stations) {
      const found = discovered.has(s.id);
      const btn = document.createElement("button");
      btn.className = "slot-btn" + (found ? "" : " locked");
      btn.dataset.id = s.id;
      btn.innerHTML = found
        ? `<div class="slot-freq">${s.freq.toFixed(1)}</div><div class="slot-name">${s.name}</div>`
        : `<div class="slot-freq">---.-</div><div class="slot-name">Unlogged</div>`;
      if (found) {
        btn.title = `Jump to ${s.freq.toFixed(1)} MHz (${s.name})`;
        btn.addEventListener("click", () => {
          tuningAngle += (s.freq - freq) * 28;
          setFrequency(s.freq);
        });
      }
      logSlots.appendChild(btn);
    }
  }

  function highlightActiveSlot(activeId) {
    logSlots.querySelectorAll(".slot-btn").forEach((el) => {
      el.classList.toggle("active", powered && el.dataset.id === activeId);
    });
  }

  // Draw analog signal strength meter
  function drawMeter() {
    const w = meterCanvas.width;
    const h = meterCanvas.height;
    meterCtx.clearRect(0, 0, w, h);

    // Warm meter backdrop
    meterCtx.fillStyle = powered ? "#1d1811" : "#111212";
    meterCtx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h + 12;
    const r = h - 4;

    // Arc scale
    meterCtx.beginPath();
    meterCtx.arc(cx, cy, r, Math.PI * 1.18, Math.PI * 1.82);
    meterCtx.strokeStyle = powered ? "rgba(244, 185, 76, 0.55)" : "rgba(200, 190, 170, 0.18)";
    meterCtx.lineWidth = 2;
    meterCtx.stroke();

    // Ticks
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (1.18 + (i / 8) * 0.64);
      meterCtx.beginPath();
      meterCtx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      meterCtx.lineTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
      meterCtx.strokeStyle = i >= 6 ? "#e06d44" : (powered ? "#f4b94c" : "#4a4640");
      meterCtx.lineWidth = i % 2 === 0 ? 1.8 : 1;
      meterCtx.stroke();
    }

    // Needle
    const target = powered ? audio.getSignalInfo().strength * (0.94 + Math.random() * 0.06) : 0;
    smoothedStrength += (target - smoothedStrength) * 0.14;
    const angle = Math.PI * (1.18 + smoothedStrength * 0.64);

    meterCtx.beginPath();
    meterCtx.moveTo(cx, cy);
    meterCtx.lineTo(cx + Math.cos(angle) * (r - 2), cy + Math.sin(angle) * (r - 2));
    meterCtx.strokeStyle = powered ? "#ff7a48" : "#66584b";
    meterCtx.lineWidth = 2;
    meterCtx.stroke();
  }

  // Draw live phosphor oscilloscope
  const waveData = new Uint8Array(128);
  function drawScope() {
    const w = scopeCanvas.width;
    const h = scopeCanvas.height;
    scopeCtx.fillStyle = "rgba(11, 15, 13, 0.42)";
    scopeCtx.fillRect(0, 0, w, h);

    // Subtle center reticle
    scopeCtx.strokeStyle = "rgba(180, 205, 150, 0.1)";
    scopeCtx.lineWidth = 1;
    scopeCtx.beginPath();
    scopeCtx.moveTo(0, h / 2);
    scopeCtx.lineTo(w, h / 2);
    scopeCtx.stroke();

    if (!powered || !audio.analyser) return;

    audio.analyser.getByteTimeDomainData(waveData);
    scopeCtx.strokeStyle = "#cbe29c";
    scopeCtx.lineWidth = 1.6;
    scopeCtx.beginPath();
    const slice = w / waveData.length;
    for (let i = 0; i < waveData.length; i++) {
      const v = (waveData[i] - 128) / 128;
      const y = h / 2 + v * (h * 0.46);
      const x = i * slice;
      if (i === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    }
    scopeCtx.stroke();
  }

  function loop() {
    drawMeter();
    drawScope();
    if (powered) {
      const { station, strength } = audio.getSignalInfo();
      if (station && station.id === "lighthouse" && strength > 0.62) {
        decoderBar.textContent = `RX: ${audio.morseText || "LISTENING..."}`;
      }
    }
    requestAnimationFrame(loop);
  }

  // Power button
  btnPower.addEventListener("click", () => {
    powered = !powered;
    chassis.classList.toggle("powered", powered);
    btnPower.setAttribute("aria-pressed", String(powered));
    audio.setPower(powered);
    updateDialUI();
  });

  // Dial click/drag tuning
  let draggingDial = false;
  function tuneFromDialEvent(e) {
    const rect = dialWindow.getBoundingClientRect();
    const pad = 22;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - pad) / (rect.width - pad * 2)));
    const next = MIN_FREQ + ratio * (MAX_FREQ - MIN_FREQ);
    tuningAngle += (next - freq) * 28;
    setFrequency(next);
  }
  dialWindow.addEventListener("pointerdown", (e) => {
    draggingDial = true;
    dialWindow.setPointerCapture(e.pointerId);
    tuneFromDialEvent(e);
  });
  dialWindow.addEventListener("pointermove", (e) => {
    if (draggingDial) tuneFromDialEvent(e);
  });
  dialWindow.addEventListener("pointerup", () => (draggingDial = false));

  // Tuning knob drag
  let draggingTune = false;
  let lastY = 0;
  tuningKnob.addEventListener("pointerdown", (e) => {
    draggingTune = true;
    lastY = e.clientY;
    tuningKnob.setPointerCapture(e.pointerId);
  });
  tuningKnob.addEventListener("pointermove", (e) => {
    if (!draggingTune) return;
    const dy = lastY - e.clientY;
    lastY = e.clientY;
    tuningAngle += dy * 2.5;
    setFrequency(freq + dy * 0.04);
  });
  tuningKnob.addEventListener("pointerup", () => (draggingTune = false));

  // Volume knob drag
  let draggingVol = false;
  let lastVolY = 0;
  volumeKnob.addEventListener("pointerdown", (e) => {
    draggingVol = true;
    lastVolY = e.clientY;
    volumeKnob.setPointerCapture(e.pointerId);
  });
  volumeKnob.addEventListener("pointermove", (e) => {
    if (!draggingVol) return;
    const dy = lastVolY - e.clientY;
    lastVolY = e.clientY;
    volume = Math.max(0, Math.min(1, volume + dy * 0.008));
    audio.setVolume(volume);
    updateDialUI();
  });
  volumeKnob.addEventListener("pointerup", () => (draggingVol = false));

  // Scroll wheel & keyboard tuning
  window.addEventListener("wheel", (e) => {
    const delta = e.deltaY > 0 ? -0.2 : 0.2;
    tuningAngle += delta * 28;
    setFrequency(freq + delta);
  }, { passive: true });

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      tuningAngle += 5;
      setFrequency(freq + 0.1);
    } else if (e.key === "ArrowLeft") {
      tuningAngle -= 5;
      setFrequency(freq - 0.1);
    } else if (e.key === " ") {
      e.preventDefault();
      btnPower.click();
    }
  });

  window.addEventListener("resize", updateDialUI);

  renderLog();
  updateDialUI();
  requestAnimationFrame(loop);
})();
