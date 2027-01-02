// ---------------------------------------------------------------------------
// dread.js: what you hear near a monster. Most only make noises. Some have listened to people for long enough to try words.
// ---------------------------------------------------------------------------
// Each monster has: at() where the sound comes from, range in metres beyond which it is silent, and mood(), which is null when it is quiet.
// bed: an endless sound under everything. call: a single sound now and then, every [from, to] seconds. Both are made in sfx.js.
// says: [mood, words]. Every line is recorded by tools/voices.py, which needs running after a change here.
// A line comes back only after a minute, so staying near a monster never turns into a loop.
const Dread = {
  L: [
    { of: Cthulhu, who: 'Cthulhu', range: 300, voice: 240, bed: 'dreaming', at: () => Cthulhu.mouth,
      mood: () => ({ sleep: 'asleep', focus: 'stare', gaze: 'stare', dead: Cthulhu.t > 350 ? 'beaten' : null })[Cthulhu.state] ?? (Cthulhu.alive() ? 'awake' : null),
      says: [
        ['asleep', 'Ph’nglui mglw’nafh Cthulhu R’lyeh wgah’nagl fhtagn.'],
        ['asleep', 'Little shark. I dreamed you, before you were born.'],
        ['asleep', 'Closer. The stars are almost right.'],
        ['asleep', 'I know the name your mother gave you.'],
        ['awake', 'You should have let me sleep.'],
        ['awake', 'Your city is a dream. I am waking up.'],
        ['awake', 'Vinnie. Vinnie. Vinnie.'],
        ['stare', 'Look at me.'],
        ['stare', 'Do not close your eyes.'],
        ['beaten', 'That is not dead, which can eternal lie.'],
      ],
    },
    { of: Kraken, who: 'The Kraken', range: 300, voice: 260, bed: 'slumber', // the nearest part of its body, which is almost 400 m long without the arms
      at: () => { const [s] = kSW(P.pos.x, P.pos.z); return kPt(clamp(s, -272, 104), 0, -15); },
      mood: () => Kraken.alarm > .5 ? 'angry' : 'calm',
      says: [
        ['calm', 'Who is swimming in my bed?'],
        ['calm', 'So small. So warm.'],
        ['calm', 'I have held bigger ships than you.'],
        ['calm', 'I can feel your heart. It is very fast.'],
        ['angry', 'Mine. All of it is mine.'],
      ],
    },
    { of: Leviathan, who: 'The Leviathan', range: 340, voice: 220, call: 'song', every: [9, 18], at: () => Leviathan.mouth,
      mood: () => !Leviathan.alive() ? null : Leviathan.state === 'carry' ? 'bite' : ['stalk', 'rear', 'lunge', 'pass'].includes(Leviathan.state) ? 'hunt' : 'calm',
      says: [
        ['calm', 'Alone. So long. Alone.'],
        ['calm', 'Small thing. I hear you.'],
        ['hunt', 'Swim. Swim. I like it when they swim.'],
        ['hunt', 'Nasty. Brutish. Short.'],
        ['bite', 'Mine.'],
      ],
    },
    // It has heard one voice come down the shell phone, over and over, and has learned what sharks swim towards.
    { of: Squid, who: 'Cousin Hammer?', range: 190, voice: 170, call: 'creak', every: [6, 13], at: () => Squid.pos,
      mood: () => !Squid.alive() ? null : Squid.state === 'roam' ? 'lure' : 'hunt',
      says: [
        ['lure', 'Hey, cuz. Down here, cuz.'],
        ['lure', 'It is only me, cuz. Swim closer.'],
        ['lure', 'Turn off your light, cuz. You do not need it.'],
      ],
    },
    { of: Kaiju, range: 380, bed: 'magma', call: 'grumble', every: [11, 22], at: () => Kaiju.mouth, mood: () => Kaiju.alive() ? 'calm' : null },
    { of: RedTide, range: 260, call: 'wail', every: [7, 15], at: () => RedTide.pos, mood: () => RedTide.alive() ? 'calm' : null },
    // still buried, they tick. It is the only warning there is
    ...Crabs.map(c => ({ of: c, range: 120, call: 'chitter', every: [3, 8], at: () => c.pos, mood: () => c.alive() ? 'calm' : null })),
  ],
  now: null, wave: new Float32Array(512),
  quick: ['stare', 'bite', 'angry', 'beaten'], // moods that do not wait their turn

  // How wide the mouth of a monster is open, from 0 to 1, taken from the recording
  mouth(of) { const n = this.now; if (!n || n.m.of !== of || !n.ear) return 0; n.ear.getFloatTimeDomainData(this.wave); let e = 0; for (const v of this.wave) e += v * v; return clamp(Math.sqrt(e / 512) * 5, 0, 1); },
  hush() { const n = this.now; if (!n) return; this.now = null; $('murmur').classList.remove('show'); if (n.src) { n.src.onended = null; n.src.stop(); } },
  // the ends of a chain that places a sound: in goes the source, set() moves it
  place(m) { const c = Sound.ctx, f = c.createBiquadFilter(), n = Sound.panner(c), a = c.createGain(); f.type = 'lowpass'; a.gain.value = 0; f.connect(n); n.connect(a); a.connect(Sound.duck); return { f, a, set: (p, v, far) => { const t = c.currentTime; f.frequency.setTargetAtTime(500 + 9000 * (1 - far) ** 2, t, .1); a.gain.setTargetAtTime(v, t, .12); n.pan?.setTargetAtTime(Sound.side(p), t, .1); } }; },
  say(m, line) {
    const text = line[1], n = this.now = { m, t: 2 + text.length * .07, src: null }, e = $('murmur'); line.back = G.t + 60;
    e.querySelector('b').textContent = m.who; e.querySelector('span').textContent = text;
    if (save.voices === 'off' || !Sound.ctx) { e.classList.add('show'); return; }
    n.t = 30; Talk.clip(m.who, text).then(b => { // the words appear when the voice starts
      if (this.now !== n) return; e.classList.add('show'); if (!b) { n.t = 2 + text.length * .07; return; }
      const s = n.src = Sound.ctx.createBufferSource(); s.buffer = b; n.ear = Sound.ctx.createAnalyser(); n.ear.fftSize = 512; n.out = this.place(m); s.connect(n.ear); n.ear.connect(n.out.f); s.onended = () => { if (this.now === n) { n.src = null; this.hush(); } }; s.start(); n.t = b.duration + 1;
    });
  },
  update(dt) {
    const play = G.mode === 'play', on = play || G.mode === 'down' || G.mode === 'talk'; if (!play && this.now) this.hush();
    for (const m of this.L) {
      const mood = on && m.mood(), p = mood && m.at(), d = p ? p.distanceTo(P.pos) : 1e9, far = clamp(d / m.range, 0, 1), heard = far < 1;
      // the endless sound, started on the way in and dropped on the way out
      if (m.bed && Sound.ctx) { if (heard && !m.src && Sound.made[m.bed]) { const s = m.src = Sound.ctx.createBufferSource(); s.buffer = Sound.take(m.bed); s.loop = true; m.out = this.place(m); s.connect(m.out.f); s.start(0, rnd(s.buffer.duration)); m.gone = 0; } if (m.src) { if (p) m.p = p.clone(); m.out.set(m.p, heard ? SFX.L[m.bed].g * (1 - far) ** 1.4 : 0, far); m.gone = heard ? 0 : m.gone + dt; if (m.gone > 1) { m.src.stop(); m.out.a.disconnect(); m.src = null; } } }
      if (!heard) { m.wait = m.next = undefined; m.was = null; if (this.now?.m === m) this.hush(); continue; }
      if (m.call && play && (m.next = (m.next ?? rnd(.5, 3)) - dt) < 0) { m.next = rnd(...m.every) * (mood === 'hunt' ? .5 : 1); if (Sound.ctx) Sound.play(m.call, p); }
      if (!m.says || !play) continue;
      const n = this.now; if (n?.m === m) { n.out?.set(p, 1.25 * (1 - clamp(d / m.voice, 0, 1)) ** .8, far); if ((n.t -= dt) < 0) this.hush(); continue; }
      if (d > m.voice) continue;
      m.wait = (m.wait ?? rnd(2, 5)) - dt; if (mood !== m.was) { m.wait = Math.min(m.wait, this.quick.includes(mood) ? .2 : 2.5); m.was = mood; }
      if (m.wait < 0 && !n) { const L = m.says.filter(l => l[0] === mood && !(l.back > G.t)); m.wait = L.length ? rnd(9, 17) : 2; if (L.length) this.say(m, pick(L)); }
    }
  },
};
