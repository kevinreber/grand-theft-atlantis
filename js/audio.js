// ---------------------------------------------------------------------------
// audio.js: the mixer, where each sound is heard from, and the radio stations. The effects are made in sfx.js
// ---------------------------------------------------------------------------
const Sound = {
  ctx: null, vol: .8,
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let c; try { c = this.ctx = new A(); } catch { return; }
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(comp);
    this.fx = c.createBiquadFilter(); this.fx.type = 'lowpass'; this.fx.frequency.value = 5200; this.fx.connect(this.master);
    this.music = c.createBiquadFilter(); this.music.type = 'lowpass'; this.music.frequency.value = 9000; this.mg = c.createGain(); this.mg.gain.value = 0; this.music.connect(this.mg); this.mg.connect(this.master);
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the deep rumble of open water, louder when moving fast
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; this.rf = c.createBiquadFilter(); this.rf.type = 'lowpass'; this.rf.frequency.value = 160; this.rg = c.createGain(); this.rg.gain.value = .2; s.connect(this.rf); this.rf.connect(this.rg); this.rg.connect(this.master); s.start();
    // every effect goes through duck, which drops while people talk, and a little of it into the echo of open water
    this.duck = c.createGain(); this.duck.connect(this.fx); const far = c.createConvolver(), wet = c.createGain(); far.buffer = this.echo(c); wet.gain.value = .3; this.duck.connect(far); far.connect(wet); wet.connect(this.master);
    this.voice = c.createGain(); this.ear = c.createAnalyser(); this.ear.fftSize = 512; this.voice.connect(this.ear); this.voice.connect(this.master); // spoken lines. ear is what moves the mouths
    // motor, only heard while driving
    this.eo = c.createBufferSource(); this.eo.buffer = this.take('motor'); this.eo.loop = true; const ef = this.ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 420; this.eg = c.createGain(); this.eg.gain.value = 0; this.eo.connect(ef); ef.connect(this.eg); this.eg.connect(this.duck); this.eo.start();
    // siren
    this.so = c.createOscillator(); this.so.type = 'sawtooth'; const sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 900; sf.Q.value = .8; this.sp = this.panner(c); this.sg = c.createGain(); this.sg.gain.value = 0; this.so.connect(sf); sf.connect(this.sp); this.sp.connect(this.sg); this.sg.connect(this.duck); this.so.start();
    this.brew(Object.keys(SFX.L).filter(id => id !== 'motor').flatMap(id => Array(SFX.L[id].n).fill(id)));
  },
  // --- recorded effects, see sfx.js --------------------------------------------------------------------
  made: {}, last: {},
  keep(id, d) { const b = this.ctx.createBuffer(1, d.length, SFX.SR); b.getChannelData(0).set(d); (this.made[id] ||= []).push(b); return b; },
  take(id, more) { const m = this.made[id]; return m && !more ? pick(m) : this.keep(id, SFX.render(id)); },
  // Makes the whole list in the background. Without workers it makes one at a time here, with a rest in between.
  brew(todo) { const here = () => { const id = todo.shift(); if (!id) return; this.take(id, true); setTimeout(here, 30); }; try { const w = new Worker('js/sfx.js'); let left = todo.length; w.onmessage = e => { todo.splice(todo.indexOf(e.data[0]), 1); this.keep(...e.data); if (!--left) w.terminate(); }; w.onerror = () => { w.terminate(); setTimeout(here, 200); }; w.postMessage([...todo]); } catch { setTimeout(here, 200); } },
  echo(c) { const n = c.sampleRate * 1.6 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const u = i / n; l += (.34 - .28 * u) * ((Math.random() * 2 - 1) * (1 - u) ** 3 - l); d[i] = i < 400 ? 0 : l * .09; } } return b; },
  panner(c) { return c.createStereoPanner ? c.createStereoPanner() : c.createGain(); },
  side(p) { const x = p.x - G.cam.pos.x, z = p.z - G.cam.pos.z, d = Math.hypot(x, z) || 1; return clamp((z * Math.sin(G.cam.yaw) - x * Math.cos(G.cam.yaw)) / d, -1, 1) * .75 * Math.min(1, d / 14); },
  // How loud something at p is, from 1 beside the player to 0 at `range` metres. Nothing is ever heard from further away.
  near(p, range = 110) { return p && p !== P.pos ? clamp(1 - p.distanceTo(P.pos) / range, 0, 1) ** 1.5 : 1; },
  play(id, p, { g = 1, rate = 1 } = {}) {
    const c = this.ctx, r = SFX.L[id]; if (!c) return; const k = this.near(p, r.range), t = c.currentTime, v = r.g * g * k; if (v < .004 || t - (this.last[id] ?? -1) < .035) return; this.last[id] = t;
    const s = c.createBufferSource(), a = c.createGain(), w = r.vary ?? .07; s.buffer = this.take(id); s.playbackRate.value = rate * rnd(1 - w, 1 + w); a.gain.value = v; let o = s;
    if (p && p !== P.pos) { const f = c.createBiquadFilter(), n = this.panner(c); f.type = 'lowpass'; f.frequency.value = 350 + 11000 * k * k; if (n.pan) n.pan.value = this.side(p); s.connect(f); f.connect(n); o = n; } // water swallows the high notes first
    o.connect(a); a.connect(this.duck); s.start(); },
  tone(f0, f1, dur, type = 'sine', g = .3, dest, t = 0) { const c = this.ctx; if (!c || g < .003) return; t = t || c.currentTime; const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(a); a.connect(dest || this.duck || this.fx); o.start(t); o.stop(t + dur + .02); },
  noise(f, q, dur, g = .3, type = 'bandpass', f1, dest, t = 0) { const c = this.ctx; if (!c || g < .003) return; t = t || c.currentTime; const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur); b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(a); a.connect(dest || this.duck || this.fx); s.start(t, Math.random()); s.stop(t + dur); },
  bite() { this.play('bite'); }, crunch(p) { this.play('crunch', p); }, hit(p) { this.play('hit', p); }, clang(p) { this.play('clang', p); }, harpoon(p) { this.play('harpoon', p); }, boom(p) { this.play('boom', p); }, splash(p) { this.play('splash', p); },
  coin() { this.play('coin'); }, star() { this.play('star'); }, wanted() { this.play('wanted'); }, lose() { this.play('lose'); }, ink(p) { this.play('ink', p); }, door() { this.play('door'); }, honk(p, mine) { this.play('honk', mine ? null : p, { g: mine ? 1 : .7, rate: mine ? .94 : 1 }); },
  update(dt) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, set = (p, v, k = .1) => p.setTargetAtTime(v, t, k), air = P.pos.y > SURF;
    set(this.rf.frequency, air ? 900 : 130 + P.spd * 9); set(this.rg.gain, .13 + P.spd * .005); set(this.eg.gain, P.veh ? .1 + P.spd * .0022 : 0); set(this.eo.playbackRate, .62 + P.spd * .021); set(this.ef.frequency, 260 + P.spd * 16); set(this.duck.gain, Talk.on ? .3 : 1, .2);
    if (P.boosting && !this.fast && !P.veh && !air) this.play('boost'); this.fast = P.boosting;
    let near = 0, who; if (W.stars) for (const k of cops) { const n = this.near(k.pos); if (n > near) { near = n; who = k; } } set(this.sg.gain, W.stars && W.seen ? .02 + near * .07 : near * .03); if (who && this.sp.pan) set(this.sp.pan, this.side(who.pos)); const wail = t * (W.stars > 2 ? 2.6 : .45) % 1; set(this.so.frequency, 560 + 620 * (wail < .6 ? wail / .6 : (1 - wail) / .4), .03);
    set(this.fx.frequency, air ? 14000 : 6500); Radio.tick();
  } };

// --- radio -------------------------------------------------------------------------------------------
const hz = n => 440 * 2 ** ((n - 69) / 12);
const Radio = {
  i: 0, on: false, step: 0, next: 0,
  list: [
    { name: 'Tidal Wave 88.8', tag: 'Synthwave for night swimmers', bpm: 104, play(s, t, d, R) { const ch = [45, 41, 48, 43][(s >> 4) & 3], q = s & 15, mn = ch === 45 ? 3 : 4; R.n(ch - 12 + (q % 4 === 2 ? 12 : 0), t, d * .9, 'sawtooth', .13, 520); if (q % 8 === 0) R.kick(t); if (q % 8 === 4) R.snare(t, .28); if (q % 2) R.hat(t, .05); const arp = [0, 7, 12, 12 + mn, 19, 12 + mn, 12, 7]; R.n(ch + 12 + arp[s % 8], t, d * 1.7, 'square', .035, 2400); if (q === 0) for (const k of [0, mn, 7]) R.n(ch + 12 + k, t, d * 15, 'sawtooth', .028, 1100, .4); const mel = { 0: 76, 6: 74, 12: 72, 16: 69, 22: 72, 28: 74, 32: 76, 38: 79, 44: 76, 48: 74, 54: 71, 60: 67 }[s & 63]; if (mel && (s & 128)) R.n(mel, t, d * 5, 'sawtooth', .05, 2600, .02); } },
    { name: 'Reef Breakers FM', tag: 'Surf rock, naturally', bpm: 164, play(s, t, d, R) { const q = s & 15, bar = (s >> 4) & 7, root = [40, 40, 45, 40, 47, 45, 40, 47][bar]; if (q % 4 === 0) R.n(root, t, d * 3, 'triangle', .26, 700); if (q % 4 === 2) R.n(root + 7, t, d * 2, 'triangle', .2, 700); if (q % 8 === 0) R.kick(t); if (q % 8 === 4 || q === 14) R.snare(t, .22); R.hat(t, q % 2 ? .02 : .05); const sc = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16], ph = [[0, 0, 2, 2, 4, 4, 3, 2], [5, 4, 3, 2, 3, 2, 1, 0], [4, 4, 5, 7, 5, 4, 3, 4], [7, 6, 5, 4, 3, 2, 1, 0]][(s >> 4) & 3]; R.n(root + 24 + sc[ph[q >> 1]], t, d * 1.1, 'sawtooth', q % 2 ? .035 : .065, 2900); } },
    { name: '20,000 BPM Under the Sea', tag: 'Deep house. Very deep.', bpm: 122, play(s, t, d, R) { const q = s & 15, ch = [38, 38, 43, 41][(s >> 5) & 3]; if (q % 4 === 0) R.kick(t, .85); if (q % 4 === 2) R.hat(t, .1, .12); if (q % 8 === 4) R.snare(t, .13); if ([0, 3, 6, 10, 13].includes(q)) R.n(ch - 12 + (q === 13 ? 10 : q === 6 ? 7 : 0), t, d * 1.5, 'sine', .34, 900); if ([3, 6, 11, 14].includes(q)) for (const k of [12, 15, 19, 22, 26]) R.n(ch + 12 + k, t, d * 1.4, 'sawtooth', .022, 700 + 900 * (.5 + .5 * Math.sin(s * .02))); if ((s & 127) > 95 && q % 3 === 0) R.n(ch + 36 + [0, 3, 7, 10][(s >> 1) & 3], t, d * 3, 'sine', .06, 5000); } },
    { name: 'Whale Public Radio', tag: 'Tonight: four hours of one song', bpm: 60, play(s, t, d, R) { if (s % 16 === 0) { const c = [36, 41, 33, 38][(s >> 4) & 3]; for (const k of [0, 7, 12, 16, 19]) R.n(c + k + 12, t, d * 17, 'triangle', .05, 900, 1.4); } if (s % 7 === 0) { const f = rnd(150, 380); Sound.tone(f, f * rnd(.5, 1.7), 2.6, 'sine', .11, Sound.music, t); } if (s % 5 === 0) R.n(pick([72, 76, 79, 81, 84]), t, 1.8, 'sine', .035, 4000); } },
    { name: 'Radio off', tag: 'Just the engine and your thoughts', bpm: 60, play() { } },
  ],
  n(m, t, len, type, g, cut, att = .006) { const c = Sound.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = type; o.frequency.value = hz(m); o.detune.value = rnd(-5, 5); f.type = 'lowpass'; f.frequency.value = cut; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.setValueAtTime(g, Math.max(t + att, t + len * .5)); a.gain.linearRampToValueAtTime(0, t + len); o.connect(f); f.connect(a); a.connect(Sound.music); o.start(t); o.stop(t + len + .03); },
  kick(t, g = .6) { Sound.tone(150, 42, .22, 'sine', g, Sound.music, t); }, snare(t, g) { Sound.noise(1700, .7, .16, g, 'highpass', 0, Sound.music, t); Sound.tone(210, 130, .1, 'triangle', g * .6, Sound.music, t); }, hat(t, g, d = .04) { Sound.noise(7500, .8, d, g, 'highpass', 0, Sound.music, t); },
  enter() { this.on = true; ui.radio(this.list[this.i]); this.level(); }, leave() { this.on = false; this.level(); },
  level() { if (Sound.ctx) Sound.mg.gain.setTargetAtTime(this.on ? Talk.on ? .18 : .85 : 0, Sound.ctx.currentTime, .15); },
  cycle() { if (!P.veh) { ui.note('The radio is in your ride', 'Boost something first'); return; } this.i = (this.i + 1) % this.list.length; this.step = 0; this.next = 0; Sound.ctx && Sound.noise(3000, .5, .25, .15, 'bandpass', 900, Sound.master); ui.radio(this.list[this.i]); },
  tick() { const c = Sound.ctx; if (!this.on || G.mode === 'pause') return; const s = this.list[this.i], d = 15 / s.bpm; if (this.next < c.currentTime) this.next = c.currentTime + .05; while (this.next < c.currentTime + .18) { s.play(this.step++, this.next, d, this); this.next += d; } } };
