// ---------------------------------------------------------------------------
// talk.js: the conversation before a job. The player and the job giver face each
// other, talk the job through, and the job starts when the talking stops.
// Start one with Talk.start(). The world keeps moving, but nothing can hurt the
// player because G.mode is 'talk' instead of 'play'.
// ---------------------------------------------------------------------------
// Speech uses the voices on the player's own device. like = voices to look for, best first.
const VOICES = {
  'Vinnie': { like: /aaron|alex\b|microsoft (guy|mark)|tom\b/i, pitch: .82, rate: 1 },
  'Cousin Hammer': { like: /nathan|evan|microsoft (david|christopher)|fred|ralph/i, pitch: .68, rate: 1.06 },
  'Officer Ray': { like: /samantha|ava|allison|microsoft (aria|zira|jenny)/i, pitch: .95, rate: 1.04 },
  'DJ Cal Amari': { like: /rishi|gordon|lee\b|microsoft (ryan|george)/i, pitch: 1.02, rate: 1.08 },
  'Davy Jones': { like: /arthur|daniel|oliver|microsoft (george|ryan)/i, pitch: .5, rate: .84 },
  'The Lamplighter': { like: /oliver|daniel|arthur|microsoft (george|ryan)/i, pitch: .42, rate: .78 },
  'Mort the Undertaker': { like: /daniel|arthur|oliver|microsoft (george|david)/i, pitch: .62, rate: .8 },
};
// Toy voices that ship with macOS. They ruin the mood.
const TOY_VOICES = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|grandma|grandpa|hysterical|deranged|princess/i;

const Talk = {
  on: null, seen: new Set(), said: -1, voice: null,
  // id: a second visit gets a short version. host: the giver's mesh. eye and reach: how far its face is above and in front of its origin.
  // lines: [speaker, text]. The last line says what to do, and is the one repeated on a retry.
  start({ id, who, host, eye = 0, reach = 0, size = 1, lines, done }) {
    if (this.on) return;
    if (this.seen.has(id)) lines = [[who, 'Ready for another go? Same plan as before.'], lines[lines.length - 1]];
    this.seen.add(id);
    lines = lines.map(([a, t]) => [a, typeof t === 'function' ? t() : t]);
    if (P.veh) P.veh.vel.set(0, 0, 0); P.vel.set(0, 0, 0); P.tethers = []; P.net = 0; P.lock = null; phoneQ.length = 0;
    this.on = { who, host, eye, reach, size, lines, done, i: -1, t: 0, age: 0, born: performance.now(), rest: host.rotation.clone(), mark: this.mark(host.position, 6 + reach), side: 1 };
    setMode('talk'); Radio.level(); this.next(true);
  },
  // Where the player waits: a few lengths from the giver, on the side it came from if that is clear.
  mark(h, room) {
    const gap = room + (P.veh ? P.veh.d.r + 1 : 0), a = Math.atan2(P.pos.x - h.x, P.pos.z - h.z), r = P.veh ? P.veh.d.r * .8 : 1.45;
    for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
      const p = V(h.x + Math.sin(a + o) * gap, h.y, h.z + Math.cos(a + o) * gap), q = p.clone(); collide(q, r);
      if (q.distanceTo(p) < 1.2 && segHit(h, q) >= 1) return q;
    }
    return P.pos.clone();
  },
  next(first) {
    const c = this.on; if (!c || !first && c.age < .4 && performance.now() - c.born < 400) return; // ignore a key still held from swimming in
    if (++c.i >= c.lines.length) return this.end();
    c.t = 0; c.cut = true; const [who, text] = c.lines[c.i], e = $('talk');
    e.querySelector('b').textContent = who; e.querySelector('b').classList.toggle('me', who === 'Vinnie');
    e.querySelector('small').textContent = this.remote(who) ? 'on the shell phone' : ''; e.querySelector('p').textContent = text;
    this.said = -1;
  },
  remote(who) { return who !== 'Vinnie' && who !== this.on.who; },
  skip() { if (this.on) this.end(); },
  end() { const c = this.on; this.cancel(); setMode('play'); G.cam.yaw = P.yaw; G.cam.pitch = -.05; G.cam.idle = 0; c.done(); store(); },
  cancel() { const c = this.on; if (!c) return; this.on = null; if (c.host.material?.expression) c.host.material.expression.value.y = 0; c.host.rotation.copy(c.rest); this.hush(); Radio.level(); },

  // --- speech ----------------------------------------------------------------
  hush() { this.said = -1; this.voice = null; if (window.speechSynthesis) speechSynthesis.cancel(); },
  pick(who) { // never an online voice: those send the text to somebody else's server
    const d = VOICES[who], all = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang) && v.localService && !TOY_VOICES.test(v.name));
    return all.find(v => d.like.test(v.name)) || all[Object.keys(VOICES).indexOf(who) % all.length];
  },
  speak(who, text) {
    this.hush(); this.said = this.on.i; if (save.voices === 'off' || !window.speechSynthesis || !VOICES[who]) return;
    const v = this.pick(who); if (!v) return;
    const u = new SpeechSynthesisUtterance(text), s = this.voice = { u, begun: false, over: 0 }; // holding u stops the browser from dropping it mid-sentence
    u.voice = v; u.lang = v.lang; u.pitch = VOICES[who].pitch; u.rate = VOICES[who].rate; u.volume = Sound.vol;
    u.onstart = () => { s.begun = true; }; u.onend = () => { s.over = s.over || performance.now(); }; u.onerror = () => { if (this.voice === s) this.voice = null; };
    speechSynthesis.speak(u);
  },

  // --- every frame, after everybody else has moved ---------------------------------
  update(dt) {
    const c = this.on; if (!c) return; c.t += dt; c.age += dt; const [who, text] = c.lines[c.i];
    if (this.said !== c.i) { c.t = Math.min(c.t, dt); this.speak(who, text); } // also starts the line again after a pause
    const read = 1.5 + text.length * .058, v = this.voice, stuck = v && !v.begun && c.t > 2;
    const loud = v && v.begun ? !v.over : c.t < read - .9; // is a mouth moving?
    const k = 1 - Math.exp(-4 * dt), h = c.host.position;
    P.vel.set(0, 0, 0); P.pos.lerp(c.mark, k); P.yaw += angDiff(P.yaw, Math.atan2(h.x - P.pos.x, h.z - P.pos.z)) * k; P.pitch = damp(P.pitch, P.veh ? 0 : clamp((h.y + c.eye - P.pos.y) / 9, -.3, .3), 4, dt); P.turn = 0;
    const chew = loud ? Math.abs(Math.sin(G.t * 8.5) * Math.sin(G.t * 5.1 + 1)) : 0, nod = loud ? Math.sin(G.t * 3.1) * .035 + chew * .03 : 0;
    const mine = who === 'Vinnie', theirs = who === c.who;
    if (mine) hero.jaw.rotation.x = .05 + chew * .42;
    c.yaw = (c.yaw ?? c.rest.y) + angDiff(c.yaw ?? c.rest.y, Math.atan2(P.pos.x - h.x, P.pos.z - h.z)) * k;
    c.host.rotation.set(theirs ? nod : 0, c.yaw + (theirs ? Math.sin(G.t * 1.3) * .05 : 0), theirs ? Math.sin(G.t * 1.9) * .025 : 0, 'YXZ');
    if (c.host.material?.expression) c.host.material.expression.value.y = theirs ? chew : 0;
    if (c.host.jaw) c.host.jaw.rotation.x = .04 + (theirs ? chew * .4 : 0);
    if (v && v.begun && !stuck ? v.over ? performance.now() - v.over > 450 : c.t > read * 3 : c.t > read) this.next();
  },
  // A wide shot to open and for voices on the phone, then a close shot of whoever is talking.
  camera(dt) {
    const c = this.on, s = P.pos, h = _a.copy(c.host.position), who = c.lines[c.i][0], wide = !c.i || this.remote(who), mine = who === 'Vinnie'; h.y += c.eye;
    const d = _b.copy(h).sub(s); d.y = 0; const gap = d.length() || 1; d.divideScalar(gap); h.addScaledVector(d, -c.reach); const z = c.size, push = Math.min(c.t, 6) * .09;
    const big = P.veh ? P.veh.d.l * .7 : 0, at = V(), from = V(), place = side => {
      const rx = d.z * side, rz = -d.x * side;
      if (wide) { at.copy(s).lerp(h, .5); at.y += .2; const r = gap * .95 + 4 + big - push; from.set(at.x + rx * r, at.y + 1.3, at.z + rz * r); }
      else if (mine) { at.copy(s).addScaledVector(d, .9); at.y += P.veh ? 1.2 : .15; const r = 6.4 + big - push; from.copy(at).addScaledVector(d, r * .86); from.x += rx * r * .6; from.z += rz * r * .6; from.y += .5; }
      else { at.copy(h); const r = 7.2 * z - push * z; from.copy(h).addScaledVector(d, -r * .86); from.x += rx * r * .5; from.z += rz * r * .5; from.y += .35 * z; }
      return segHit(at, from, false);
    };
    if (c.cut) { const a = place(c.side), b = place(-c.side); if (a < 1 && b > a) c.side = -c.side; c.cut = false; } // keep to one side of the pair unless it is blocked
    const t = place(c.side); if (t < 1) from.lerpVectors(at, from.clone(), Math.max(t - .08, .2)); from.y = clamp(from.y, groundAt(from.x, from.z) + .8, Math.max(SURF - 1, at.y));
    G.cam.pos.copy(from); hero.group.visible = true; camera.position.copy(from); camera.lookAt(at); camera.fov = 40; camera.updateProjectionMatrix();
  },
};
