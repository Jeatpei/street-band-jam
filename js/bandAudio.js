import { getChordInfo } from './music.js';

// Multi-instrument Web Audio Live Band synthesizer + Backing Track Recorder
export class LiveBandAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.streamDest = null;

    this.mix = {
      guitar: true,
      bass: true,
      drums: true,
      keys: true
    };

    // Visual pulse feedback timestamps for the 4 musicians on stage
    this.pulses = {
      guitar: 0,
      bass: 0,
      drums: 0,
      keys: 0,
      lead: 0
    };
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.78;
      this.masterGain.connect(this.ctx.destination);
      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.streamDest = this.ctx.createMediaStreamDestination();
        this.masterGain.connect(this.streamDest);
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  getStream() {
    this.ensure();
    return this.streamDest ? this.streamDest.stream : null;
  }

  // --- Instruments ---
  playGuitarStrum(freqs, vol = 0.16, up = false) {
    if (!this.mix.guitar) return;
    const ctx = this.ensure();
    const now = ctx.currentTime;
    const notes = up ? [...freqs].reverse() : freqs;
    notes.forEach((f, i) => {
      const t = now + i * 0.017;
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2200, t);
      flt.frequency.exponentialRampToValueAtTime(520, t + 0.42);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.42, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.56);
    });
    this.pulses.guitar = 1;
  }

  playGuitarPluck(freq, vol = 0.15) {
    if (!this.mix.guitar) return;
    const ctx = this.ensure();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2600, t);
    flt.frequency.exponentialRampToValueAtTime(600, t + 0.35);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.48);
    this.pulses.guitar = 0.85;
  }

  playBass(freq, dur = 0.32, vol = 0.28) {
    if (!this.mix.bass) return;
    const ctx = this.ensure();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    sub.frequency.setValueAtTime(freq * 0.5, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    sub.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.03);
    sub.stop(t + dur + 0.03);
    this.pulses.bass = 1;
  }

  playKeysChord(freqs, dur = 0.65, vol = 0.13) {
    if (!this.mix.keys) return;
    const ctx = this.ensure();
    const t = ctx.currentTime;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const bell = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      bell.type = 'triangle';
      osc.frequency.setValueAtTime(f * 2, t);
      bell.frequency.setValueAtTime(f * 4, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.45, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const bellG = ctx.createGain();
      bellG.gain.setValueAtTime(vol * 0.12, t);
      bellG.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      bell.connect(bellG);
      bellG.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      bell.start(t);
      osc.stop(t + dur + 0.03);
      bell.stop(t + 0.18);
    });
    this.pulses.keys = 1;
  }

  playDrum(kind, vol = 0.25) {
    if (!this.mix.drums) return;
    const ctx = this.ensure();
    const t = ctx.currentTime;
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
      g.gain.setValueAtTime(vol * 1.45, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
      this.pulses.drums = 1;
    } else if (kind === 'snare') {
      this.noiseBurst(0.11, vol * 0.85, 1450, 'bandpass');
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(105, t + 0.08);
      g.gain.setValueAtTime(vol * 0.55, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.1);
      this.pulses.drums = 0.95;
    } else if (kind === 'hat') {
      this.noiseBurst(0.045, vol * 0.35, 6800, 'highpass');
      this.pulses.drums = Math.max(this.pulses.drums, 0.45);
    } else if (kind === 'crash') {
      this.noiseBurst(0.45, vol * 0.5, 4200, 'highpass');
      this.pulses.drums = 1;
    } else if (kind === 'tom') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180 + Math.random() * 60, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.14);
      g.gain.setValueAtTime(vol * 0.9, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.18);
      this.pulses.drums = 1;
    }
  }

  noiseBurst(dur, vol, freq, type = 'bandpass') {
    const ctx = this.ensure();
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    src.start(ctx.currentTime);
  }

  playLeadNote(freq) {
    const ctx = this.ensure();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    harm.frequency.setValueAtTime(freq * 2, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    const hg = ctx.createGain();
    hg.gain.value = 0.25;
    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    harm.start(t);
    osc.stop(t + 0.68);
    harm.stop(t + 0.68);
    this.pulses.lead = 1;
  }

  // Trigger one 8th-note groove step (stepInBar: 0..7)
  playGrooveStep(chordKey, keySemi, groove, section, stepInBar, isBarStart, fillActive) {
    const ch = getChordInfo(chordKey, keySemi);
    const dyn = section === 'verse' ? 0.72 : section === 'pre' ? 0.9 : 1.12;

    // 1. Drums
    if (fillActive && stepInBar >= 4) {
      this.playDrum(stepInBar % 2 === 0 ? 'snare' : 'tom', 0.28 * dyn);
    } else {
      if (isBarStart && section === 'chorus') this.playDrum('crash', 0.24);
      if (groove === 'rock_drive') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) this.playDrum('kick', 0.28 * dyn);
        if (stepInBar === 2 || stepInBar === 6) this.playDrum('snare', 0.26 * dyn);
        this.playDrum('hat', 0.22 * dyn);
      } else if (groove === 'citypop_funk') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 5) this.playDrum('kick', 0.26 * dyn);
        if (stepInBar === 2 || stepInBar === 6) this.playDrum('snare', 0.24 * dyn);
        if (stepInBar % 2 === 0 || stepInBar === 7) this.playDrum('hat', 0.2 * dyn);
      } else if (groove === 'ballad_arp') {
        if (stepInBar === 0 || (section !== 'verse' && stepInBar === 4)) this.playDrum('kick', 0.22 * dyn);
        if (section !== 'verse' && stepInBar === 4) this.playDrum('snare', 0.16 * dyn);
        if (stepInBar % 2 === 0) this.playDrum('hat', 0.14 * dyn);
      } else {
        // folk_strum
        if (stepInBar === 0 || stepInBar === 4) this.playDrum('kick', 0.24 * dyn);
        if (stepInBar === 2 || stepInBar === 6) this.playDrum('snare', 0.2 * dyn);
        if (stepInBar % 2 === 0) this.playDrum('hat', 0.16 * dyn);
      }
    }

    // 2. Bass (enters gently on verse, locks hard on pre & chorus)
    if (section !== 'verse' || stepInBar === 0) {
      if (stepInBar === 0 || (groove !== 'ballad_arp' && (stepInBar === 3 || stepInBar === 4))) {
        const bFreq = stepInBar === 3 ? ch.bassFreq * 1.5 : ch.bassFreq;
        this.playBass(bFreq, 0.34, 0.25 * dyn);
      }
    }

    // 3. Acoustic Guitar
    if (groove === 'ballad_arp') {
      const pat = [0, 1, 2, 3, 2, 1, 2, 3];
      this.playGuitarPluck(ch.freqs[pat[stepInBar] % ch.freqs.length], 0.15 * dyn);
    } else if (groove === 'folk_strum') {
      if (stepInBar === 0 || stepInBar === 2 || stepInBar === 5) this.playGuitarStrum(ch.freqs, 0.16 * dyn, false);
      if (stepInBar === 3 || stepInBar === 6) this.playGuitarStrum(ch.freqs, 0.12 * dyn, true);
    } else if (groove === 'citypop_funk') {
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) this.playGuitarStrum(ch.freqs, 0.14 * dyn, stepInBar === 6);
    } else {
      // rock_drive
      if (stepInBar % 2 === 0 || stepInBar === 7) this.playGuitarStrum(ch.freqs, 0.18 * dyn, stepInBar === 7);
    }

    // 4. Electric Piano Keys
    if (stepInBar === 0 || (section === 'chorus' && stepInBar === 4) || (groove === 'citypop_funk' && stepInBar === 3)) {
      this.playKeysChord(ch.freqs, section === 'chorus' ? 0.72 : 0.55, 0.12 * dyn);
    }
  }

  decayPulses(dt) {
    const rate = dt * 3.8;
    for (const k of Object.keys(this.pulses)) {
      this.pulses[k] = Math.max(0, this.pulses[k] - rate);
    }
  }
}
