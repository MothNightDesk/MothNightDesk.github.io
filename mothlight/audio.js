// Gentle pentatonic WebAudio soundscape for Mothlight
(function () {
  const PENTATONIC = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.00, // G4
    440.00, // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
  ];

  class Soundscape {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.droneGain = null;
      this.lastChime = 0;
    }

    toggle() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this._setupDrone();
      }
      this.enabled = !this.enabled;
      if (this.enabled && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      this.droneGain.gain.cancelScheduledValues(now);
      this.droneGain.gain.setTargetAtTime(this.enabled ? 0.022 : 0.0, now, 0.45);
      return this.enabled;
    }

    _setupDrone() {
      const ctx = this.ctx;
      this.droneGain = ctx.createGain();
      this.droneGain.gain.value = 0;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.value = 130.81; // C3

      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.value = 196.0; // G3

      const g2 = ctx.createGain();
      g2.gain.value = 0.35;

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(this.droneGain);
      this.droneGain.connect(ctx.destination);

      osc1.start();
      osc2.start();
    }

    playChime(pitchBias = 0.5, volume = 0.075) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastChime < 0.14) return;
      this.lastChime = now;

      const idx = Math.max(
        0,
        Math.min(
          PENTATONIC.length - 1,
          Math.floor(pitchBias * PENTATONIC.length) + (Math.random() < 0.35 ? 1 : 0)
        )
      );
      const freq = PENTATONIC[Math.min(PENTATONIC.length - 1, idx)];

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.14, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.5);
      overtone.stop(now + 1.5);
    }

    playLanternLit(tint) {
      const bias = tint === "amber" ? 0.3 : tint === "moss" ? 0.55 : 0.78;
      this.playChime(bias, 0.09);
    }
  }

  window.MothSound = new Soundscape();
})();
