// Synthesized sound module (WebAudio, no assets). Reusable across levels.
export class SoundBank {
  constructor() {
    this.muted = localStorage.getItem("xiaobai.muted") === "1";
    this.audio = null;
  }
  toggle() {
    this.muted = !this.muted;
    localStorage.setItem("xiaobai.muted", this.muted ? "1" : "0");
    if (!this.muted) this.ensure();
    return this.muted;
  }
  ensure() {
    if (!this.audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      this.audio = { ctx, master, whistles: new Map() };
    }
    if (this.audio.ctx.state === "suspended") this.audio.ctx.resume();
    return this.audio;
  }
  tone(f0, f1, dur, type = "sine", vol = 0.2, when = 0) {
    if (this.muted || !this.ensure()) return;
    const c = this.audio.ctx, t0 = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.audio.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  noise(dur, freq, vol, type = "highpass", when = 0) {
    if (this.muted || !this.ensure()) return;
    const c = this.audio.ctx, t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(g).connect(this.audio.master);
    src.start(t0);
  }
  whistle(id) {
    if (this.muted || !this.ensure()) return;
    const c = this.audio.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(820, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(2100, c.currentTime + 0.78);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.045, c.currentTime + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.82);
    o.connect(g).connect(this.audio.master);
    o.start(); o.stop(c.currentTime + 0.85);
    this.audio.whistles.set(id, o);
  }
  stopWhistle(id) {
    const o = this.audio && this.audio.whistles.get(id);
    if (o) { try { o.stop(); } catch { /* stopped */ } this.audio.whistles.delete(id); }
  }
  shatter(near) {
    this.noise(0.16, 3200, near ? 0.3 : 0.16);
    this.tone(3400, 2900, 0.09, "triangle", 0.1);
    this.tone(4700, 3900, 0.07, "triangle", 0.07, 0.02);
    this.tone(2600, 2100, 0.11, "triangle", 0.06, 0.045);
  }
  bonk() {
    this.tone(240, 62, 0.28, "sine", 0.5);
    this.noise(0.1, 900, 0.22, "lowpass");
    this.tone(880, 1320, 0.16, "triangle", 0.12, 0.05);
    this.tone(1174, 1568, 0.2, "triangle", 0.1, 0.16);
  }
  whoosh() { this.noise(0.18, 700, 0.13, "bandpass"); }
  // Poop drop: lower, dopier whistle than a bottle.
  poopWhistle(id) {
    if (this.muted || !this.ensure()) return;
    const c = this.audio.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(620, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(1500, c.currentTime + 0.9);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.98);
    o.connect(g).connect(this.audio.master);
    o.start(); o.stop(c.currentTime + 1.0);
    this.audio.whistles.set(id, o);
  }
  // Comic splat: wet low thud + descending blip. Not gross, just silly.
  splat(near) {
    this.noise(0.22, 420, near ? 0.42 : 0.22, "lowpass");
    this.tone(300, 70, 0.24, "sine", near ? 0.42 : 0.24);
    this.tone(520, 180, 0.2, "triangle", 0.14, 0.03);
    this.tone(190, 90, 0.3, "sine", 0.2, 0.08);
  }
  // Airship engine putter: looped putt-putt, gain by proximity (0..1).
  // Call every frame with level; 0 (or mute) silences it.
  airship(level) {
    if (this.muted || level <= 0.01) {
      if (this.audio?.ship) this.audio.ship.gain.gain.value = 0;
      return;
    }
    if (!this.ensure()) return;
    const c = this.audio.ctx;
    if (!this.audio.ship) {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 58;
      const lfo = c.createOscillator(); lfo.frequency.value = 11;
      const lfoGain = c.createGain(); lfoGain.gain.value = 26;
      lfo.connect(lfoGain).connect(o.frequency);
      const am = c.createOscillator(); am.frequency.value = 11;
      const amGain = c.createGain(); amGain.gain.value = 0.5;
      const vca = c.createGain(); vca.gain.value = 0.5;
      am.connect(amGain).connect(vca.gain);
      const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
      const gain = c.createGain(); gain.gain.value = 0;
      o.connect(f).connect(vca).connect(gain).connect(this.audio.master);
      o.start(); lfo.start(); am.start();
      this.audio.ship = { gain };
    }
    const target = Math.min(0.16, level * 0.16);
    this.audio.ship.gain.gain.setTargetAtTime(target, c.currentTime, 0.18);
  }
  step() { this.noise(0.05, 500, 0.05, "lowpass"); }
  skid() { this.noise(0.22, 1400, 0.08, "bandpass"); }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.22, "triangle", 0.2, i * 0.11));
    this.tone(1318, 1318, 0.4, "triangle", 0.16, 0.46);
  }
  pop() { this.tone(520, 880, 0.09, "triangle", 0.14); }
  jump() { this.tone(340, 880, 0.18, "triangle", 0.16); }
  land() {
    this.noise(0.09, 480, 0.14, "lowpass");
    this.tone(180, 90, 0.1, "sine", 0.16);
  }
  // Monster: low growl-roar as it lunges in.
  roar() {
    this.tone(82, 54, 0.85, "sawtooth", 0.34);
    this.tone(124, 70, 0.8, "square", 0.13, 0.04);
    this.noise(0.7, 520, 0.2, "lowpass", 0.02);
    this.tone(66, 44, 0.6, "sawtooth", 0.3, 0.3);
  }
  chomp() {
    this.noise(0.12, 900, 0.4, "lowpass");
    this.tone(210, 58, 0.22, "sine", 0.5);
    this.noise(0.08, 2400, 0.16, "bandpass", 0.03);
  }
  gulp() {
    this.tone(620, 240, 0.16, "sine", 0.26);
    this.tone(480, 180, 0.18, "sine", 0.24, 0.17);
    this.tone(360, 130, 0.24, "sine", 0.22, 0.36);
  }
  burp() {
    this.tone(150, 70, 0.42, "sawtooth", 0.3);
    this.noise(0.36, 640, 0.2, "bandpass", 0.02);
    this.tone(210, 96, 0.3, "square", 0.1, 0.06);
  }
  sneeze() {
    this.noise(0.1, 1600, 0.12, "bandpass");
    this.noise(0.3, 2200, 0.34, "highpass", 0.14);
    this.tone(700, 240, 0.3, "triangle", 0.18, 0.14);
  }
  acidSizzle() {
    this.noise(0.55, 4200, 0.2, "highpass");
    this.tone(900, 320, 0.4, "triangle", 0.12, 0.04);
  }
  // Bat: high double chirp as it swoops in.
  batSqueak() {
    this.tone(2900, 3600, 0.07, "sine", 0.07);
    this.tone(3200, 3900, 0.07, "sine", 0.06, 0.09);
    this.noise(0.12, 1800, 0.05, "bandpass", 0.02);
  }
  // Rat: quick squeak + scurry patter.
  ratSqueak() {
    this.tone(2100, 2700, 0.06, "triangle", 0.06);
    this.tone(2300, 1900, 0.07, "triangle", 0.05, 0.08);
  }
  // Big comic plop (she + the monster's poop land in the sewer).
  plop() {
    this.tone(420, 70, 0.3, "sine", 0.5);
    this.noise(0.24, 500, 0.34, "lowpass", 0.02);
    this.tone(240, 90, 0.34, "triangle", 0.24, 0.1);
  }
  eww() {
    this.tone(660, 440, 0.16, "triangle", 0.16);
    this.tone(520, 300, 0.24, "triangle", 0.16, 0.15);
  }
  scream() {
    this.tone(880, 1560, 0.42, "triangle", 0.2);
    this.tone(1174, 1760, 0.36, "sine", 0.12, 0.06);
  }
  splash(big = true) {
    this.noise(big ? 0.55 : 0.3, 1400, big ? 0.4 : 0.2, "bandpass");
    this.noise(0.4, 700, 0.24, "lowpass", 0.05);
    this.tone(520, 180, 0.34, "sine", 0.18, 0.03);
  }
  gull() {
    this.tone(1500, 1100, 0.16, "triangle", 0.1);
    this.tone(1600, 1150, 0.2, "triangle", 0.09, 0.2);
  }
  fishChomp() {
    this.noise(0.12, 900, 0.3, "bandpass");
    this.tone(220, 70, 0.16, "square", 0.14, 0.02);
    this.noise(0.2, 600, 0.2, "lowpass", 0.05);
  }
  grumble() {
    this.tone(98, 82, 0.34, "sawtooth", 0.16);
    this.tone(87, 73, 0.4, "sawtooth", 0.15, 0.3);
  }
  doorWhoosh() {
    this.noise(0.5, 500, 0.16, "bandpass");
    this.tone(180, 90, 0.3, "sine", 0.16, 0.34);
  }
  squish() {
    this.tone(300, 130, 0.16, "sine", 0.24);
    this.noise(0.14, 600, 0.18, "lowpass");
  }
}
