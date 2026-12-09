/* ===================== Sonido: choques reales sintetizados + ambiente de cada local ===================== */
const Sound = {
  ctx: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const c = this.ctx = new C();
      this.master = c.createGain(); this.master.gain.value = Settings.sound ? 1 : 0;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.master);
      this.amb = c.createGain(); this.amb.gain.value = Settings.ambience ? 1 : 0; this.amb.connect(this.master);
      // reverb corta de sala
      this.rev = c.createConvolver(); const L = c.sampleRate * 1.2, ir = c.createBuffer(2, L, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
      this.rev.buffer = ir; this.revG = c.createGain(); this.revG.gain.value = 0.18; this.sfx.connect(this.revG); this.revG.connect(this.rev); this.rev.connect(this.master);
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // rodadura continua
      this.roll = this.noiseSrc(); this.rollF = c.createBiquadFilter(); this.rollF.type = 'lowpass'; this.rollF.frequency.value = 180;
      this.rollG = c.createGain(); this.rollG.gain.value = 0; this.roll.connect(this.rollF); this.rollF.connect(this.rollG); this.rollG.connect(this.sfx); this.roll.start();
      if (this.pendingScene) this.startAmbience(this.pendingScene);
    } catch (e) { this.ctx = null; }
  },
  setSound(on) { Settings.sound = on; saveSettings(); if (this.master) this.master.gain.value = on ? 1 : 0; },
  setAmb(on) { Settings.ambience = on; saveSettings(); if (this.amb) this.amb.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.3); },
  noiseSrc() { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopStart = Math.random(); return s; },
  burst(t, f, q, dur, vol, type, dest) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const fl = c.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  tone(t, f, dur, vol, type, dest, f2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.02);
  },
  last: 0,
  ball(v) {
    if (!this.ctx || v < 0.02) return; const t = this.ctx.currentTime;
    if (t - this.last < 0.006) return; this.last = t;
    const vol = Math.min(1, Math.pow(v / 4, 0.8)) * 0.9;
    this.burst(t, 4200 + Math.random() * 800, 1.6, 0.018, vol * 0.9);
    this.tone(t, 2150 + Math.random() * 400 + v * 60, 0.05, vol * 0.35);
    this.tone(t, 3900 + Math.random() * 300, 0.025, vol * 0.18);
  },
  cushion(v) {
    if (!this.ctx || v < 0.05) return; const t = this.ctx.currentTime, vol = Math.min(0.8, v / 4);
    this.burst(t, 380, 0.8, 0.09, vol * 0.9, 'lowpass'); this.tone(t, 140, 0.09, vol * 0.5, 'sine', null, 90);
  },
  pocket(v) {
    if (!this.ctx) return; const t = this.ctx.currentTime, vol = clamp(v / 3 + 0.3, 0.3, 0.9);
    this.burst(t, 600, 1, 0.07, vol * 0.6); this.tone(t, 180, 0.15, vol * 0.5, 'sine', null, 110);
    for (let i = 1; i < 6; i++) { const tt = t + 0.09 + i * 0.07 + Math.random() * 0.03; this.burst(tt, 900 + Math.random() * 500, 2, 0.04, vol * 0.25 / i); this.tone(tt, 260 + Math.random() * 60, 0.06, vol * 0.2 / i); }
  },
  cue(p) {
    if (!this.ctx) return; const t = this.ctx.currentTime, vol = 0.35 + p * 0.6;
    this.burst(t, 1500, 1.2, 0.03, vol * 0.7); this.tone(t, 820, 0.035, vol * 0.4); this.tone(t, 260, 0.06, vol * 0.25);
  },
  chalk() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.burst(t + i * 0.09, 5000, 0.7, 0.07, 0.08); },
  ui() { if (!this.ctx) return; this.tone(this.ctx.currentTime, 1300, 0.04, 0.08, 'triangle'); },
  good() { if (!this.ctx) return; const t = this.ctx.currentTime; [659, 880, 1319].forEach((f, i) => this.tone(t + i * 0.08, f, 0.25, 0.08, 'triangle')); },
  bad() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(t, 300, 0.3, 0.1, 'sawtooth', null, 150); },
  rolling(total) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.rollG.gain.setTargetAtTime(Math.min(0.5, total * 0.1), t, 0.05);
    this.rollF.frequency.setTargetAtTime(120 + Math.min(total, 6) * 40, t, 0.05);
  },
  /* ---------- ambiente ---------- */
  startAmbience(id) {
    this.pendingScene = id;
    if (!this.ctx) return;
    this.stopAmbience();
    const c = this.ctx, A = this.A = { id, nodes: [], next: c.currentTime + 0.1, step: 0, t0: c.currentTime };
    const murmur = (vol, base) => {
      for (let i = 0; i < 5; i++) {
        const s = this.noiseSrc(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (base || 350) + i * 180 + Math.random() * 100; f.Q.value = 3;
        const g = c.createGain(); g.gain.value = 0; const lfo = c.createOscillator(); lfo.frequency.value = 0.4 + Math.random() * 1.6; const lg = c.createGain(); lg.gain.value = vol;
        const off = c.createConstantSource ? c.createConstantSource() : null;
        lfo.connect(lg); lg.connect(g.gain); if (off) { off.offset.value = vol * 1.1; off.connect(g.gain); off.start(); A.nodes.push(off); }
        s.connect(f); f.connect(g); g.connect(this.amb); s.start(); lfo.start(); A.nodes.push(s, lfo);
      }
    };
    if (id === 'bar') { murmur(0.05, 300); A.bpm = 0; }
    if (id === 'pub') { murmur(0.045, 280); A.bpm = 112; }
    if (id === 'disco') { murmur(0.012, 500); A.bpm = 124; }
    if (id === 'salon') { murmur(0.012, 320); A.bpm = 96; }
    if (id === 'playa') {
      A.bpm = 84;
      const s = this.noiseSrc(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = c.createGain(); g.gain.value = 0.05; const lfo = c.createOscillator(); lfo.frequency.value = 0.11; const lg = c.createGain(); lg.gain.value = 0.045;
      lfo.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(this.amb); s.start(); lfo.start(); A.nodes.push(s, lfo);
    }
    this.timer = setInterval(() => this.schedule(), 50);
  },
  stopAmbience() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    if (this.A) for (const n of this.A.nodes) try { n.stop(); } catch (e) { }
    this.A = null;
  },
  mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  note(t, m, dur, vol, kind) {
    const c = this.ctx, f = this.mtof(m), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass';
    const o = c.createOscillator(); let o2 = null;
    if (kind === 'piano') { o.type = 'triangle'; fl.frequency.value = 2600; o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2; }
    else if (kind === 'pluck') { o.type = 'sawtooth'; fl.frequency.setValueAtTime(3200, t); fl.frequency.exponentialRampToValueAtTime(400, t + 0.4); }
    else if (kind === 'bass') { o.type = 'sawtooth'; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(160, t + 0.18); }
    else if (kind === 'ubass') { o.type = 'sine'; fl.frequency.value = 600; }
    else if (kind === 'fiddle') { o.type = 'sawtooth'; fl.frequency.value = 2200; const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.5; vg.gain.value = f * 0.008; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + dur + 0.1); }
    else if (kind === 'stab') { o.type = 'sawtooth'; fl.frequency.setValueAtTime(2400, t); fl.frequency.exponentialRampToValueAtTime(500, t + 0.25); }
    else if (kind === 'pad') { o.type = 'sawtooth'; fl.frequency.value = 900; }
    o.frequency.value = f;
    const att = kind === 'fiddle' || kind === 'pad' ? 0.04 : 0.004;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); if (o2) { const g2 = c.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(fl); o2.start(t); o2.stop(t + dur + 0.05); }
    fl.connect(g); g.connect(this.amb); o.start(t); o.stop(t + dur + 0.05);
  },
  kick(t, v) { this.tone(t, 150, 0.28, v, 'sine', this.amb, 42); },
  hat(t, v, open) { this.burst(t, 9000, 0.8, open ? 0.18 : 0.04, v, 'highpass', this.amb); },
  clap(t, v) { for (let i = 0; i < 3; i++) this.burst(t + i * 0.012, 1400, 0.9, 0.12, v, 'bandpass', this.amb); },
  clink(t) { const f = 2400 + Math.random() * 2000; this.tone(t, f, 0.4, 0.025, 'sine', this.amb); this.tone(t + 0.01, f * 1.51, 0.25, 0.012, 'sine', this.amb); },
  schedule() {
    const A = this.A, c = this.ctx; if (!A || !c) return;
    // efectos sueltos
    if (Math.random() < 0.012 && (A.id === 'bar' || A.id === 'pub')) this.clink(c.currentTime + 0.05);
    if (A.id === 'bar' && Math.random() < 0.002) { const t = c.currentTime; for (let i = 0; i < 6; i++) this.tone(t + i * 0.09, [988, 1319, 1568, 1319, 1976, 2637][i], 0.12, 0.025, 'square', this.amb); }
    if (A.id === 'bar' && Math.random() < 0.0015) { this.burst(c.currentTime, 3000, 0.5, 1.6, 0.03, 'bandpass', this.amb); }
    if (A.id === 'playa' && Math.random() < 0.004) { const t = c.currentTime; for (let i = 0; i < 3; i++) this.tone(t + i * 0.22, 1700 + Math.random() * 300, 0.2, 0.02, 'sine', this.amb, 1100); }
    if (!A.bpm) return;
    const sp = 60 / A.bpm / 4;
    while (A.next < c.currentTime + 0.2) { this.musicStep(A, A.step, A.next, sp); A.step++; A.next += sp; }
  },
  musicStep(A, s, t, sp) {
    const bar = Math.floor(s / 16), b = s % 16;
    if (A.id === 'disco') {
      const prog = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]][bar % 4], root = prog[0] - 24;
      if (b % 4 === 0) this.kick(t, 0.5);
      if (b % 8 === 4) this.clap(t, 0.07);
      if (b % 4 === 2) this.hat(t, 0.045, true); else this.hat(t, 0.015);
      if (b % 4 === 2 || b === 15) this.note(t, root + (b === 15 ? 12 : 0), sp * 1.6, 0.11, 'bass');
      if (b === 2 || b === 6 || b === 11) for (const m of prog) this.note(t, m, sp * 1.8, 0.022, 'stab');
    } else if (A.id === 'pub') {
      // jig en 6/8 (cada compás = 12 semicorcheas aprox.)
      const mel = [62, 66, 69, 71, 69, 66, 64, 67, 71, 69, 67, 64, 62, 66, 69, 74, 73, 71, 69, 66, 64, 62, 64, 66];
      if (b % 2 === 0) { const i = (s / 2) % mel.length; this.note(t, mel[i | 0] + 12, sp * 2.2, 0.018, 'fiddle'); }
      if (b % 8 === 0) { const ch = [[50, 57, 62], [55, 59, 62], [50, 57, 62], [57, 61, 64]][bar % 4]; ch.forEach(m => this.note(t, m, sp * 7, 0.016, 'pluck')); }
    } else if (A.id === 'salon') {
      const chords = [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]], ch = chords[bar % 4];
      const sw = (b % 4 === 2) ? sp * 0.33 : 0;
      if (b % 4 === 0) this.note(t, ch[0] - 12 + [0, 4, 7, 5][(b / 4) | 0], sp * 3.5, 0.06, 'ubass');
      if (b === 2 || b === 10) this.hat(t + sw, 0.01);
      if (b === 0 || b === 7 || b === 11) ch.forEach((m, i) => this.note(t + i * 0.008 + sw, m + 12, sp * 5, 0.014, 'piano'));
      if (Math.random() < 0.22 && b % 2 === 0) this.note(t + sw, ch[(Math.random() * 4) | 0] + 24, sp * 2, 0.012, 'piano');
    } else if (A.id === 'playa') {
      const chords = [[57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 67], [48, 55, 59, 64]], ch = chords[bar % 4];
      const pat = [0, 2, 1, 3, 2, 1, 3, 2];
      if (b % 2 === 0) this.note(t, ch[pat[(b / 2) | 0]] + 12, sp * 4, 0.03, 'pluck');
      if (b === 0 || b === 10) this.note(t, ch[0] - 12, sp * 6, 0.05, 'ubass');
      if (b % 4 === 2) this.burst(t, 6000, 1, 0.05, 0.008, 'highpass', this.amb);
    }
  }
};
