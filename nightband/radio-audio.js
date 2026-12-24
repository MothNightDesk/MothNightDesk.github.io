// Procedural WebAudio shortwave engine for Nightband
(function () {
  const STATIONS = [
    {
      id: "rain",
      freq: 90.4,
      name: "Rain on Tin",
      tag: "COASTAL BUOY 04",
      blurb: "Steady coastal rain drumming softly on an iron roof.",
    },
    {
      id: "lighthouse",
      freq: 94.8,
      name: "Cape Kiri",
      tag: "CW MORSE BEACON",
      blurb: "Automated harbor beacon transmitting night sea conditions.",
    },
    {
      id: "organ",
      freq: 98.6,
      name: "Midnight Organ",
      tag: "TAPE DRIFT FM",
      blurb: "Slow, warm analog chords drifting on an old reel-to-reel loop.",
    },
    {
      id: "musicbox",
      freq: 102.2,
      name: "Attic Music Box",
      tag: "LULLABY RELAY",
      blurb: "Delicate high chimes echoed across a quiet sleeping town.",
    },
    {
      id: "pulsar",
      freq: 106.4,
      name: "Deep Pulsar",
      tag: "PSR B1919+21 FEED",
      blurb: "Rhythmic 1.337 Hz cosmic radio ticks from a distant neutron star.",
    },
  ];

  const MORSE_MAP = {
    A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.",
    G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..",
    M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
    S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
    Y: "-.--", Z: "--..", " ": "/",
  };

  const MORSE_MESSAGE = "CAPE KIRI LIGHT ON  WATERS CALM  KEEP YOUR LAMP LIT  ";

  class NightbandAudio {
    constructor() {
      this.ctx = null;
      this.powered = false;
      this.volume = 0.7;
      this.freq = 88.0;
      this.analyser = null;
      this.masterGain = null;
      this.staticGain = null;
      this.stationGains = {};
      this.morseText = "";
      this._timers = [];
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Shared white/pink noise buffer (3 seconds)
      const bufSize = this.ctx.sampleRate * 3;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.12) * 0.75;
      }

      // 1. Analog Radio Static
      const staticSrc = this.ctx.createBufferSource();
      staticSrc.buffer = noiseBuf;
      staticSrc.loop = true;
      const staticBP = this.ctx.createBiquadFilter();
      staticBP.type = "bandpass";
      staticBP.frequency.value = 1350;
      staticBP.Q.value = 0.75;
      this.staticGain = this.ctx.createGain();
      this.staticGain.gain.value = 0.22;
      staticSrc.connect(staticBP);
      staticBP.connect(this.staticGain);
      this.staticGain.connect(this.masterGain);
      staticSrc.start();

      // 2. Station 1: Rain on Tin (90.4)
      this._buildRain(noiseBuf);
      // 3. Station 2: Lighthouse Morse (94.8)
      this._buildLighthouse();
      // 4. Station 3: Midnight Organ (98.6)
      this._buildOrgan();
      // 5. Station 4: Attic Music Box (102.2)
      this._buildMusicBox();
      // 6. Station 5: Deep Pulsar (106.4)
      this._buildPulsar(noiseBuf);
    }

    _makeStationBus(id) {
      const g = this.ctx.createGain();
      g.gain.value = 0;
      g.connect(this.masterGain);
      this.stationGains[id] = g;
      return g;
    }

    _buildRain(noiseBuf) {
      const bus = this._makeStationBus("rain");
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 920;

      const bodyGain = this.ctx.createGain();
      bodyGain.gain.value = 0.34;

      src.connect(lp);
      lp.connect(bodyGain);
      bodyGain.connect(bus);
      src.start();

      // Occasional raindrop pings on tin
      this._timers.push(setInterval(() => {
        if (!this.powered || this.stationGains.rain.gain.value < 0.05) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1100 + Math.random() * 1400, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 0.06);
      }, 220));
    }

    _buildLighthouse() {
      const bus = this._makeStationBus("lighthouse");
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = 620;
      const keyGain = this.ctx.createGain();
      keyGain.gain.value = 0;
      osc.connect(keyGain);
      keyGain.connect(bus);
      osc.start();

      // Step through Morse message
      let charIdx = 0;
      let symIdx = 0;
      let state = "gap";
      let ticksLeft = 2;
      const unitMs = 105;

      this._timers.push(setInterval(() => {
        if (!this.powered) return;
        ticksLeft--;
        if (ticksLeft > 0) return;

        const ch = MORSE_MESSAGE[charIdx];
        const code = MORSE_MAP[ch] || "/";
        const now = this.ctx.currentTime;

        if (state === "tone") {
          keyGain.gain.setTargetAtTime(0, now, 0.008);
          state = "gap";
          symIdx++;
          if (symIdx >= code.length) {
            symIdx = 0;
            charIdx = (charIdx + 1) % MORSE_MESSAGE.length;
            this.morseText = (this.morseText + ch).slice(-34);
            ticksLeft = 3;
          } else {
            ticksLeft = 1;
          }
        } else {
          if (code === "/") {
            this.morseText = (this.morseText + " ").slice(-34);
            charIdx = (charIdx + 1) % MORSE_MESSAGE.length;
            symIdx = 0;
            ticksLeft = 4;
          } else {
            const sym = code[symIdx];
            keyGain.gain.setTargetAtTime(0.16, now, 0.008);
            state = "tone";
            ticksLeft = sym === "-" ? 3 : 1;
          }
        }
      }, unitMs));
    }

    _buildOrgan() {
      const bus = this._makeStationBus("organ");
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 640;
      filter.connect(bus);

      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 329.63], // G6
      ];
      let chordIdx = 0;
      const oscs = [];
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = i % 2 === 0 ? "triangle" : "sine";
        osc.frequency.value = chords[0][i];
        osc.detune.value = (i - 1.5) * 4;
        const g = this.ctx.createGain();
        g.gain.value = 0.065;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        oscs.push(osc);
      }

      this._timers.push(setInterval(() => {
        if (!this.powered) return;
        chordIdx = (chordIdx + 1) % chords.length;
        const now = this.ctx.currentTime;
        const next = chords[chordIdx];
        oscs.forEach((o, i) => {
          o.frequency.setTargetAtTime(next[i], now, 0.35);
        });
      }, 4200));
    }

    _buildMusicBox() {
      const bus = this._makeStationBus("musicbox");
      const notes = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 440.0];
      let step = 0;

      this._timers.push(setInterval(() => {
        if (!this.powered || this.stationGains.musicbox.gain.value < 0.05) return;
        const now = this.ctx.currentTime;
        const freq = notes[step % notes.length];
        step++;

        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.11, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 1.2);
      }, 540));
    }

    _buildPulsar(noiseBuf) {
      const bus = this._makeStationBus("pulsar");

      // Cosmic shimmer hiss
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 460;
      bp.Q.value = 3.2;
      const hissGain = this.ctx.createGain();
      hissGain.gain.value = 0.14;
      src.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(bus);
      src.start();

      // 1.337 Hz pulsar beats (~748 ms)
      this._timers.push(setInterval(() => {
        if (!this.powered || this.stationGains.pulsar.gain.value < 0.05) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 0.12);
      }, 748));
    }

    setPower(on) {
      this.init();
      this.powered = on;
      if (on && this.ctx.state === "suspended") this.ctx.resume();
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(on ? this.volume : 0.0001, now, 0.18);
      this.updateMix();
    }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.powered && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
      }
    }

    setFrequency(f) {
      this.freq = f;
      this.updateMix();
    }

    getSignalInfo() {
      let bestStation = null;
      let bestStrength = 0;
      for (const s of STATIONS) {
        const dist = Math.abs(this.freq - s.freq);
        const strength = Math.max(0, 1 - dist / 0.65);
        const shaped = strength * strength;
        if (shaped > bestStrength) {
          bestStrength = shaped;
          bestStation = s;
        }
      }
      return { station: bestStrength > 0.05 ? bestStation : null, strength: bestStrength };
    }

    updateMix() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      let maxSignal = 0;
      for (const s of STATIONS) {
        const dist = Math.abs(this.freq - s.freq);
        const strength = Math.max(0, 1 - dist / 0.65);
        const shaped = strength * strength;
        if (shaped > maxSignal) maxSignal = shaped;
        const g = this.stationGains[s.id];
        if (g) g.gain.setTargetAtTime(shaped, now, 0.06);
      }
      // Static fades smoothly as you lock onto a station
      const staticLevel = 0.025 + (1 - maxSignal) * 0.2;
      this.staticGain.gain.setTargetAtTime(staticLevel, now, 0.06);
    }
  }

  window.NIGHTBAND_STATIONS = STATIONS;
  window.NightbandAudio = new NightbandAudio();
})();
