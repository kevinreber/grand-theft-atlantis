// ---------------------------------------------------------------------------
// sfx.js: the sound effects, worked out sample by sample instead of loaded from files
// ---------------------------------------------------------------------------
// Each recipe fills a mono recording `b` (32,000 samples a second) from a few physical parts: bubbles that ring
// like real ones, pressure thumps, rushing water, cracks and ringing metal. They are made once, in a few
// versions each, so that the same sound never plays twice in a row. To hear one: Sound.play('boom').
// range = how far away it can still be heard, in metres. vary = how much the pitch may wander.
const SFX = (() => {
  const SR = 32000, T2 = Math.PI * 2, R = (a = 0, b = 1) => a + (b - a) * Math.random();
  // A bubble rings at a pitch set by its size, rises as it nears the surface and dies away. Small ones die faster.
  const bubble = (b, t, f, g, rise = .1) => { const d = .043 * f + .0014 * f ** 1.5, n = Math.min(b.length, (t + 7 / d) * SR | 0), i0 = t * SR | 0; for (let i = i0, ph = 0; i < n; i++) { const s = (i - i0) / SR; ph += T2 * f * (1 + rise * d * s) / SR; b[i] += Math.sin(ph) * g * Math.exp(-d * s) * Math.min(1, s * 1500); } };
  const bubbles = (b, t0, t1, n, f0, f1, g) => { for (let i = 0; i < n; i++) { const u = R() ** 1.6; bubble(b, t0 + (t1 - t0) * u, f0 * (f1 / f0) ** (R() ** 1.3), g * R(.3, 1) * (1 - u * .7), R(.04, .16)); } };
  // A falling sine: the pressure wave you feel in the chest.
  const thump = (b, t, f0, f1, len, g, fall = 9) => { const i0 = t * SR | 0, n = Math.min(b.length, i0 + len * SR | 0); for (let i = i0, ph = 0; i < n; i++) { const s = (i - i0) / SR, u = s / len; ph += T2 * (f1 + (f0 - f1) * Math.exp(-fall * u)) / SR; b[i] += Math.sin(ph) * g * Math.exp(-5 * u) * Math.min(1, s * 900) * (1 - u); } };
  // Noise through a filter that slides from f0 to f1. mode: 0 low, 1 band, 2 high. env(u) shapes the loudness.
  const rush = (b, t, len, f0, f1, g, q = .8, mode = 1, env = u => Math.exp(-5 * u)) => { let lo = 0, bp = 0; const i0 = t * SR | 0, n = Math.min(b.length, i0 + len * SR | 0), k = 1 / q; for (let i = i0; i < n; i++) { const u = (i - i0) / (n - i0), w = 2 * Math.sin(Math.PI * Math.min(f0 * (f1 / f0) ** u, SR / 7) / SR), hi = Math.random() * 2 - 1 - lo - k * bp; bp += w * hi; lo += w * bp; b[i] += (mode === 0 ? lo : mode === 1 ? bp * k : hi) * g * env(u) * Math.min(1, (i - i0) / 24) * Math.min(1, (n - i) / 200); } };
  // Lots of tiny breaks: shell, bone, teeth.
  const cracks = (b, t0, t1, n, g, f = 2200) => { for (let i = 0; i < n; i++) rush(b, R(t0, t1), R(.006, .022), f * R(.5, 1.7), f * .5, g * R(.35, 1), 1.6); };
  // Struck metal: overtones that do not line up.
  const ring = (b, t, f, len, g, parts = [1, 2.32, 3.87, 5.21, 7.1]) => { const i0 = t * SR | 0, n = Math.min(b.length, i0 + len * SR | 0); parts.forEach((p, j) => { const w = T2 * f * p * R(.99, 1.01) / SR, d = (4 + j * 3.2) / len; for (let i = i0; i < n; i++) { const s = (i - i0) / SR; b[i] += Math.sin(w * (i - i0)) * g / (1 + j * .7) * Math.exp(-d * s) * Math.min(1, s * 2500); } }); };
  const bell = (b, t, f, len, g) => ring(b, t, f, len, g, [1, 2.0, 3.01, 4.2]);
  const swell = u => Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 2, puff = u => Math.min(1, u * 9) * Math.exp(-4 * u);
  const reed = (b, t, len, f, g, bend = 0) => { const i0 = t * SR | 0, n = Math.min(b.length, i0 + len * SR | 0); let ph = 0, l1 = 0, l2 = 0; for (let i = i0; i < n; i++) { const s = (i - i0) / SR, u = s / len; ph += f * (1 + bend * u) * (1 + .004 * Math.sin(s * 34)) / SR; const x = 2 * (ph % 1) - 1; l1 += .22 * (x - l1); l2 += .22 * (l1 - l2); b[i] += l2 * g * Math.min(1, s * 60) * Math.min(1, (len - s) * 22); } };

  // A living voice: a tone and its overtones, sung through a throat. f(u) is the pitch over time, open(u) how wide the mouth is, from 0 to 1.
  const moan = (b, t, len, f, g, { open = swell, air = .1, parts = 7, wob = .012, env = swell } = {}) => { const i0 = t * SR | 0, n = Math.min(b.length, i0 + len * SR | 0), amp = new Float32Array(parts + 1); let ph = 0, lo = 0; for (let i = i0; i < n; i++) { const u = (i - i0) / (n - i0), s = (i - i0) / SR, hz = f(u) * (1 + wob * Math.sin(s * 27) * Math.sin(s * 1.9)); ph += T2 * hz / SR; if (!((i - i0) & 127)) { const o = open(u), F1 = 240 + 420 * o, F2 = 700 + 900 * o; for (let h = 1; h <= parts; h++) { const q = h * hz; amp[h] = (.12 + Math.exp(-(((q - F1) / 190) ** 2)) + .55 * Math.exp(-(((q - F2) / 260) ** 2))) / h ** .35; } } let v = 0; for (let h = 1; h <= parts; h++) v += Math.sin(ph * h) * amp[h]; lo += .2 * (Math.random() * 2 - 1 - lo); b[i] += (v + lo * air * 4) * g * env(u); } };
  // Words with no voice behind them: breath pushed through a moving mouth, a syllable at a time.
  const whisper = (b, t, len, g) => { for (let s = t; s < t + len - .1;) { const d = R(.07, .24), v = R(700, 2100); rush(b, s, d, v, v * R(.6, 1.6), g * R(.5, 1), 3.2, 1, swell); rush(b, s, d, v * 1.9, v * 1.6, g * .5, 4, 1, swell); if (R() < .4) rush(b, s + d * .7, R(.05, .12), 5200, 4300, g * .35, 1.5, 1, swell); s += d * R(.75, 1.15) + (R() < .18 ? R(.15, .4) : 0); } };

  const L = {
    bite: { len: .5, n: 4, g: .55, make(b) { rush(b, 0, .07, 500, 1900, .7, .9, 1, swell); cracks(b, .06, .1, 7, 1.5, 1700); thump(b, .06, 190, 62, .16, .9); bubbles(b, .09, .4, 9, 500, 2200, .22); } },
    crunch: { len: .7, n: 4, g: .75, make(b) { cracks(b, 0, .05, 9, 1.8, 1500); cracks(b, .05, .24, 15, 1, 2500); thump(b, 0, 150, 46, .26, 1.2); rush(b, .01, .25, 900, 260, .5); bubbles(b, .08, .6, 16, 350, 1900, .26); } },
    hit: { len: .45, n: 4, g: .7, range: 90, make(b) { thump(b, 0, 170, 48, .24, 1.3); rush(b, 0, .1, 1100, 240, 1, .7); cracks(b, 0, .02, 3, .7, 1300); bubbles(b, .05, .36, 6, 450, 1500, .16); } },
    clang: { len: 1.1, n: 3, g: .6, range: 130, make(b) { thump(b, 0, 130, 50, .22, 1.1); rush(b, 0, .07, 2600, 700, 1); ring(b, 0, R(205, 260), .9, .36); ring(b, .012, R(510, 590), .5, .16); rush(b, .04, .45, 1500, 500, .22, 3); } },
    harpoon: { len: .75, n: 4, g: .62, range: 150, make(b) { thump(b, 0, 240, 70, .12, 1); rush(b, 0, .05, 3200, 1400, 1.1); ring(b, .004, R(330, 380), .22, .22); rush(b, .02, .4, 2300, 420, .7, 1.8, 1, puff); bubbles(b, .05, .65, 18, 600, 2600, .17); } },
    pistol: { len: .8, n: 4, g: .7, range: 170, make(b) { rush(b, 0, .03, 4200, 1800, .9, .6); thump(b, 0, 260, 55, .17, 1.5, 12); rush(b, .008, .3, 1300, 220, .8, .7, 0); bubbles(b, .03, .5, 10, 500, 2000, .16); } },
    smg: { len: .28, n: 5, g: .42, range: 160, make(b) { rush(b, 0, .02, 4800, 2400, .9, .6); thump(b, 0, 300, 90, .08, 1.1, 10); rush(b, .005, .12, 1700, 420, .7, .7, 0); } },
    shotgun: { len: 1.2, n: 3, g: .95, range: 220, make(b) { rush(b, 0, .05, 3300, 900, .9, .5); thump(b, 0, 170, 36, .36, 1.8, 10); rush(b, .01, .7, 900, 110, 1.5, .7, 0); bubbles(b, .05, .9, 22, 260, 1500, .22); } },
    rocket: { len: 1.5, n: 2, g: .8, range: 220, make(b) { thump(b, 0, 130, 40, .3, 1.5); rush(b, 0, 1.4, 420, 1700, 1, .8, 1, puff); rush(b, 0, 1, 180, 90, 1.2, .8, 0); bubbles(b, .1, 1.3, 30, 240, 1300, .2); } },
    lob: { len: .5, n: 3, g: .6, range: 100, make(b) { thump(b, 0, 120, 210, .16, 1.3, 2); rush(b, 0, .1, 700, 1500, .5); bubbles(b, .05, .4, 7, 400, 1300, .2); } },
    slash: { len: .4, n: 4, g: .4, make(b) { rush(b, 0, .3, 500, 2700, 1.1, 1.5, 1, swell); bubbles(b, .12, .36, 6, 900, 2600, .1); } },
    click: { len: .12, n: 3, g: .4, make(b) { rush(b, 0, .012, 2600, 1800, 1.3, 2); ring(b, .002, 890, .05, .22); rush(b, .05, .012, 1900, 1500, 1, 2); } },
    gang: { len: .7, n: 5, g: .55, range: 150, make(b) { rush(b, 0, .025, 3000, 1300, .8, .6); thump(b, 0, 210, 52, .16, 1.3, 11); rush(b, .006, .26, 950, 200, .8, .7, 0); bubbles(b, .03, .45, 6, 500, 1700, .13); } },
    cannon: { len: 1.7, n: 3, g: .95, range: 420, make(b) { rush(b, 0, .05, 1900, 500, .9, .5); thump(b, 0, 120, 28, .7, 2, 8); rush(b, .01, 1.5, 620, 60, 1.5, .7, 0); } },
    boom: { len: 3, n: 3, g: 1, range: 420, make(b) { rush(b, 0, .05, 2800, 700, 1, .5); thump(b, 0, 125, 24, 1.1, 2.2, 8); rush(b, .01, 2.6, 800, 46, 2.2, .7, 0, u => Math.exp(-4 * u)); thump(b, .32, 62, 26, .9, .8, 4); /* the gas bubble collapses and kicks again */ bubbles(b, .2, 2.6, 55, 110, 900, .24); cracks(b, .1, .9, 8, .4, 900); } },
    splash: { len: 1.7, n: 3, g: .6, range: 260, vary: .1, make(b) { thump(b, 0, 110, 46, .2, .8); rush(b, 0, .5, 1500, 800, 1.1, .5, 1); rush(b, .05, 1.5, 3300, 1500, .6, .5, 1, puff); bubbles(b, .06, 1.1, 32, 380, 2300, .22); for (let i = 0; i < 22; i++) bubble(b, R(.4, 1.5), R(1200, 3600), R(.03, .11), .2); } },
    ink: { len: 1.3, n: 2, g: .75, make(b) { rush(b, 0, 1.1, 520, 120, 1.5, 1.1, 1, puff); thump(b, 0, 150, 60, .35, .8, 3); bubbles(b, .05, 1, 26, 190, 900, .24); } },
    boost: { len: .9, n: 3, g: .34, make(b) { rush(b, 0, .85, 260, 900, 1.3, .8, 1, puff); bubbles(b, .05, .7, 14, 350, 1500, .14); } },
    door: { len: .5, n: 2, g: .6, make(b) { rush(b, 0, .02, 1800, 900, 1, 1.5); thump(b, .03, 125, 60, .16, 1.3); ring(b, .03, 172, .25, .2); rush(b, .035, .1, 800, 300, .7); bubbles(b, .1, .42, 7, 500, 1600, .15); } },
    honk: { len: .42, n: 1, g: .32, range: 120, vary: .09, make(b) { reed(b, 0, .4, 311, 1, -.02); reed(b, 0, .4, 392, .85, -.02); } },
    coin: { len: .6, n: 2, g: .3, vary: .05, make(b) { bell(b, 0, 1318, .3, .5); bell(b, .065, 1976, .5, .5); bubble(b, 0, 900, .3, .2); } },
    star: { len: 1.9, n: 1, g: .34, vary: 0, make(b) { [392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(b, i * .075, f, 1.4, i === 4 ? .5 : .36)); bubbles(b, .1, .7, 6, 900, 2400, .07); } },
    wanted: { len: 1.2, n: 1, g: .5, vary: 0, make(b) { for (const [t, l] of [[0, .16], [.22, .75]]) { reed(b, t, l, 146.8, .8); reed(b, t, l, 155.6, .7); reed(b, t, l, 73.4, .8); thump(b, t, 110, 45, .3, .9); } } },
    lose: { len: 2.8, n: 1, g: .5, vary: 0, make(b) { [220, 207.7, 174.6, 110].forEach((f, i) => { const l = i === 3 ? 1.5 : .42; reed(b, i * .4, l, f, .6, -.03); reed(b, i * .4, l, f * 1.5, .25, -.03); thump(b, i * .4, 90, 40, .3, .6); }); bubbles(b, 1.3, 2.6, 14, 180, 700, .16); } },
    ping: { len: .9, n: 1, g: .22, range: 190, vary: 0, make(b) { ring(b, 0, 1480, .85, .8, [1, 1.003]); } },
    // A throat the size of a bus. rate sets how deep.
    roar: { len: 3.2, n: 2, g: .7, range: 420, make(b) { const len = 3.1; let ph = 0, j = 0, a1 = 0, a2 = 0, c1 = 0, c2 = 0, d1 = 0, d2 = 0; for (let i = 0; i < len * SR; i++) { const s = i / SR, u = s / len; j += (Math.random() - .5 - j) * .004; ph += 62 * (1.25 - .75 * u + .1 * Math.sin(s * 5)) * (1 + j * 3) / SR; const p = ph % 1, x = (2 * p - 1) * (.6 + .4 * Math.sin(ph * 3.14)) + (Math.random() - .5) * .9 * (1 - p), form = (f, q, v, w) => { const k = 2 * Math.sin(Math.PI * f / SR), h = x - v[1] - v[0] / q; v[0] += k * h; v[1] += k * v[0]; return v[0]; }; const A = [a1, a2], B = [c1, c2], C = [d1, d2], open = swell(Math.min(1, u * 1.2)), y = form(190 + 160 * open, 3, A) + .7 * form(560 + 340 * open, 4, B) + .3 * form(1500, 3, C); [a1, a2] = A; [c1, c2] = B; [d1, d2] = C; b[i] += Math.tanh((y * .8 + x * .22) * 1.3) * Math.min(1, s * 7) * (1 - u) ** .8; } } },
    // --- monsters, played by dread.js. The first three are endless, the rest are single calls
    // Under R'lyeh: notes too close together to rest, and somebody breathing words behind them.
    dreaming: { len: 11, n: 1, g: .5, loop: true, seam: 1.5, make(b) { const N = b.length, H = [[55, .5], [58.4, .45], [82.1, .3], [110.6, .26], [116.9, .24], [233.2, .09], [247.6, .08], [349.5, .04]]; H.forEach(([f, g], k) => { const w = T2 * f / SR, a = R(.35, .8), p = R(0, 6); for (let i = 0; i < N; i++) { const s = i / SR; b[i] += Math.sin(w * i + .9 * Math.sin(s * .7 + k)) * g * .5 * (.55 + .45 * Math.sin(s * a + p)); } }); for (const [t, f] of [[.6, 174.6], [3.9, 185], [7.4, 164.8]]) for (const q of [1, 1.06]) moan(b, t + R(0, .4), 4, u => f * q * (1 - .05 * u), .24, { parts: 6, air: .1, wob: .006 }); for (let t = .5; t < 10;) { const d = R(1, 2.2); whisper(b, t, d, 2); t += d + R(.6, 1.6); } } },
    // Water moved by something too big to see, and the sea bed creaking under it.
    slumber: { len: 13, n: 1, g: .9, loop: true, seam: 1.5, make(b) { rush(b, 0, 6.2, 150, 330, .9, .9, 1, swell); rush(b, 6, 7.5, 300, 110, 1.1, .8, 1, swell); moan(b, 6.3, 5.5, u => 47 - 9 * u, .5, { open: u => .5 - .4 * u, parts: 9, air: .3 }); for (let i = 0; i < 9; i++) moan(b, R(.3, 12), R(.25, .7), (f => u => f * (1 + .2 * u))(R(90, 190)), .13, { parts: 5, wob: .08 }); bubbles(b, 6.5, 12.5, 30, 120, 480, .2); } },
    // A furnace with lungs.
    magma: { len: 9, n: 1, g: .55, loop: true, seam: 1.2, make(b) { rush(b, 0, 10.2, 90, 88, 1.6, .8, 0, () => 1); rush(b, .3, 4, 260, 520, .5, 1.2, 1, swell); rush(b, 4.6, 4.8, 480, 190, .75, 1.1, 1, swell); for (let i = 0; i < 26; i++) { const t = R(0, 9.6); thump(b, t, R(90, 190), R(40, 60), R(.12, .35), R(.15, .5)); cracks(b, t, t + .05, 2, .3, 1200); } bubbles(b, 0, 10, 40, 90, 420, .22); } },
    // A song from the far end of the ocean, answered by nobody.
    song: { len: 6.2, n: 3, g: .75, range: 340, vary: .1, make(b) { const a = R(120, 165), up = R(1.35, 1.8); moan(b, 0, 3.1, u => a * (1 + (up - 1) * swell(u * .62)), .8, { parts: 8, air: .12 }); moan(b, 2.9, 3.2, u => a * up * (1 - .58 * u ** .7), .7, { parts: 9, air: .2, wob: .03 }); moan(b, .25, 5.6, u => a * .5 * (1 + .08 * Math.sin(u * 9)), .35, { parts: 6 }); } },
    // Singing, if glass could mourn.
    wail: { len: 4.6, n: 3, g: .42, range: 260, vary: .08, make(b) { const a = R(430, 540); for (const [d, g] of [[1, .6], [1.059, .5], [1.498, .22]]) moan(b, R(0, .12), 4.4, u => a * d * (1 + .32 * swell(u * .8) - .3 * u * u + .008 * Math.sin(u * 62)), g, { open: u => .9 * swell(u), parts: 4, air: .05, wob: .004 }); rush(b, 0, 4.4, 2400, 1500, .12, 6, 1, swell); } },
    // Clicks that quicken into a creak, the way a hunting whale closes in.
    creak: { len: 3.4, n: 3, g: .6, range: 190, make(b) { let t = .02, gap = R(.2, .27); while (t < 2.5) { rush(b, t, .009, R(2100, 3000), 1500, 1.4, 2.4); thump(b, t, 420, 160, .02, .7); t += gap; gap = Math.max(.013, gap * .9); } moan(b, 2.3, 1, u => 300 + 520 * u ** 2, .35, { parts: 4, wob: .06, air: .4 }); } },
    // Shell rubbed on shell, and the tick of too many legs.
    chitter: { len: 1.9, n: 4, g: .5, range: 120, make(b) { for (let k = 0, t = .02; k < 3; k++) { const n = R(7, 16) | 0, gap = R(.022, .045); for (let i = 0; i < n; i++, t += gap * R(.8, 1.3)) { rush(b, t, .012, R(1500, 3400), 1100, 1.1, 3); thump(b, t, R(260, 480), 140, .022, .5); } rush(b, t - n * gap * .5, .22, 900, 2100, .25, 4, 1, swell); t += R(.1, .3); } } },
    // Stone dragged up a throat.
    grumble: { len: 3.8, n: 2, g: .8, range: 380, make(b) { moan(b, 0, 3.7, u => 44 + 13 * Math.sin(u * 3.1), .8, { parts: 14, air: .8, wob: .09, open: u => .25 + .6 * swell(u) }); rush(b, .1, 3.5, 210, 420, .8, 1.4, 1, swell); cracks(b, .3, 3.2, 16, .35, 700); } },
    // One second of a ride's motor, joined end to end.
    motor: { len: 1, n: 1, g: .5, loop: true, make(b) { const N = b.length; let l1 = 0; for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) { const p = i / SR * 48, k = Math.floor(p), q = p % 1, fire = Math.exp(-7 * q) * Math.sin(q * 15) * [1, .74, .9, .66][k % 4], v = fire + .22 * Math.sin(T2 * 24 * i / SR) + (Math.sin(i * 12.9898) * 43758.5453 % 1) * .09 * (1 - q); l1 += .16 * (v - l1); if (r) b[i] = l1; } } },
  };
  return {
    SR, L,
    // seam: how long the end of an endless sound overlaps its own start, so the join cannot be heard.
    render(id) { const r = L[id], m = (r.seam || 0) * SR | 0, n = Math.ceil(r.len * SR), all = new Float32Array(n + m), b = m ? all.subarray(0, n) : all; r.make(all); for (let i = 0; i < m; i++) { const a = i / m * Math.PI / 2; b[i] = b[i] * Math.sin(a) + all[n + i] * Math.cos(a); } let top = 0; for (const v of b) top = Math.max(top, Math.abs(v)); const k = 1.35 / (top || 1), cut = Math.tanh(1.35); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k) / cut * (r.loop ? 1 : Math.min(1, (b.length - i) / 400)); return b; },
  };
})();
// The same file runs as a worker, which makes the sounds without ever holding up the picture. See Sound.brew().
if (typeof importScripts === 'function') self.onmessage = e => { for (const id of e.data) { const b = SFX.render(id); self.postMessage([id, b], [b.buffer]); } };
