// ---------------------------------------------------------------------------
// market.js: the Dim Market, on the floor of Midnight Trench. The Lantern Society
// trades here inside the bones of an old ship, by a few very small lamps.
//
// The top half adds the scenery while the scripts load, with its own random
// numbers. `Market` holds the traders, the Lamplighter and the Society's first job.
// ---------------------------------------------------------------------------
const DIM = { s: RIFT.market.s, y: RIFT.market.y, name: 'The Dim Market' };
const dimPt = (s, w, y = 0) => { const [x, z] = riftPt(s, w); return V(x, DIM.y + y, z); };
const DIM_STALLS = [[-98, 1], [-118, -1], [-146, 1], [-166, -1]]; // [s, which side of the aisle]
const LAMPLIGHT = []; // every lamp: { p, c, k } place, colour, strength
{
  let sd = 311; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; }, [ox, oz] = riftPt(0, 0);
  // everything is placed as (w, y, s): across the trench, up from the floor, along the trench
  const M0 = mat(ox, DIM.y, oz, 0, Math.atan2(-.687, .726), 0), part = (g, m, c, o) => put(g, M0.clone().multiply(m), c, o);
  const box1 = (w, y, s, a, h, d, c, rx = 0, ry = 0, rz = 0) => part(UNIT.box, mat(w, y + h / 2, s, rx, ry, rz, a, h, d), c), up = V(0, 1, 0), q = new THREE.Quaternion(), dir = V(), at = V();
  const beam = (a, b, r, c, flat = 1) => { dir.copy(b).sub(a); const l = dir.length(); q.setFromUnitVectors(up, dir.divideScalar(l)); part(unitCyl(.96, 8, false), new THREE.Matrix4().compose(at.copy(a).lerp(b, .5), q, V(r, l + r * .5, r * flat)), c); };
  const wood = (k = 1) => col('#4a3d31').lerp(col('#2c2a28'), R()).multiplyScalar(k);
  const lamp = (w, y, s, r, c, size, k) => { part(unitBall(10), mat(w, y, s, 0, 0, 0, r, r * 1.3, r), c, { emi: 1.5 }); part(unitCyl(.6, 8, false), mat(w, y + r * 1.5, s, 0, 0, 0, r * .9, r * .7, r * .9), '#6a5232'); const p = dimPt(s, w, y); glow(p.x, p.y, p.z, size, c); LAMPLIGHT.push({ p, c: col(c), k }); };
  // the ship: a keel, curved ribs, and the planks that are left
  const S0 = -222, S1 = -52, wide = s => { const u = (s - S0) / (S1 - S0); return 27 * Math.pow(Math.sin(clamp(.1 + u * .84, 0, 1) * Math.PI), .55); }, rib = (s, side, t) => V(side * Math.sin(t) * wide(s), .4 + (1 - Math.cos(t)) * wide(s) * .95, s);
  for (let s = S0; s < S1; s += 10) beam(V(0, .2, s), V(0, .2, s + 10), 1.3, wood(), 1);
  const ribs = []; for (let i = 0; i < 18; i++) for (const side of [-1, 1]) {
    const s = S0 + 8 + i * 9, gone = DIM_STALLS.some(q => q[1] === side && Math.abs(q[0] - s) < 7), top = gone ? .3 : R() < .28 ? R(.8, 1.3) : R(1.65, 2.05), c = wood(1.1), n = 16; ribs.push({ s, side, top });
    for (let k = 0; k < n; k++) beam(rib(s, side, top * k / n), rib(s, side, top * (k + 1) / n), lerp(1.05, .5, k / n), c, .8);
    const p = dimPt(s, side * Math.sin(Math.min(top, 1.3)) * wide(s)); colCyl(p.x, p.z, 1.3, DIM.y, DIM.y + (1 - Math.cos(top)) * wide(s) * .95);
  }
  for (let i = 0; i < 17; i++) for (const side of [-1, 1]) for (let t = .35; t < 1.75; t += .13) { const a = ribs[i * 2 + (side > 0 ? 1 : 0)], b = ribs[i * 2 + 2 + (side > 0 ? 1 : 0)]; if (t > Math.min(a.top, b.top) || R() < .42 + t * .2) continue; beam(rib(a.s, side, t), rib(b.s, side, t), 1.25, wood(), .22); }
  // stalls: a counter of planks and crates under torn sailcloth, with one lamp each
  const cloth = new THREE.PlaneGeometry(1, 1, 12, 8); { const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -.13 * Math.cos(x * Math.PI) * Math.cos(y * Math.PI) + .03 * Math.sin(x * 17 + y * 9)); } cloth.rotateX(-Math.PI / 2); cloth.computeVertexNormals(); } const sail = cloth.toNonIndexed();
  DIM_STALLS.forEach(([s, side], i) => {
    const w = side * 13;
    for (let k = 0; k < 3; k++) box1(w, 1.9 + k * .02, s, 1, .22, 9 - k * .5, wood(1.2), 0, 0, 0), box1(w - 1 + k, 2.1, s + R(-.2, .2), .95, .2, 9, wood(1.3), 0, R(-.03, .03));
    for (const z of [-3.2, 3.2]) { box1(w, 0, s + z, 2.1, 2, 2.1, wood(1.15), 0, R(-.2, .2)); for (const y of [.2, 1.6]) box1(w, y, s + z, 2.25, .2, 2.25, '#3a3532'); }
    for (const z of [-4.7, 4.7]) beam(V(w + side * 2.2, 0, s + z), V(w + side * 2, 7.6, s + z * .96), .2, wood()), beam(V(w - side * 1.8, 0, s + z), V(w - side * 1.9, 6.6, s + z), .17, wood());
    part(sail, mat(w, 7, s, 0, 0, side * .24, 6.4, 7, 11), ['#4a4438', '#4d3a33', '#3b4440', '#454039'][i]);
    lamp(w - side * .9, 5, s + R(-1, 1), .24, '#ffb061', 7, 120); beam(V(w - side * .9, 5.5, s), V(w - side * .9, 6.6, s), .04, '#222');
    // goods
    for (let k = 0; k < 9; k++) { const z = s - 3.9 + k * .95, x = w + R(-.8, .8), t = (k * 3 + i) % 5;
      if (t === 0) part(unitCyl(.8, 9, false), mat(x, 2.75, z, 0, 0, 0, .26, .9, .26), '#39504a'), part(unitCyl(1, 7, false), mat(x, 3.3, z, 0, 0, 0, .1, .4, .1), '#6b5f4a');
      else if (t === 1) part(unitBall(9), mat(x, 2.65, z, 0, R(0, 3), 0, .5, .38, .42), '#6a5c48'); else if (t === 2) box1(x, 2.3, z, .7, .5, .8, '#5b4630', 0, R(0, 2));
      else if (t === 3) part(unitBall(10), mat(x, 2.55, z, 0, 0, 0, .25), '#d8d2c4'); else part(unitCyl(1, 8, false), mat(x, 2.5, z, 0, R(0, 3), Math.PI / 2, .16, 1.1, .16), '#5a5f63'); }
    for (let k = 0; k < 6; k++) { const x = w + side * R(4.4, 7), z = s + R(-5, 5), h = R(1.4, 2.4); if (k % 2) part(unitCyl(.86, 11, false), mat(x, h / 2, z, 0, 0, 0, h * .42, h, h * .42), wood(1.2)); else box1(x, 0, z, h, h, h, wood(1.2), 0, R(0, 1.5)); }
    const p = dimPt(s, w); for (const z of [-3, 0, 3]) { const c = dimPt(s + z, w); colCyl(c.x, c.z, 1.7, DIM.y, DIM.y + 2.4); } DIM_STALLS[i].p = p;
  });
  // the Lamplighter's own light: a ship's stern lantern, taller than he is and barely lit
  const L = -213; part(unitCyl(.9, 8, false), mat(0, .7, L, 0, 0, 0, 3, 1.4, 3), '#4f4431'); part(unitCyl(1.25, 8, false), mat(0, 11, L, 0, 0, 0, 2.2, .7, 2.2), '#5d4d31'); part(unitCyl(.1, 8, false), mat(0, 12.9, L, 0, 0, 0, 2.9, 3.2, 2.9), '#4f4431');
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU, x = Math.sin(a), z = Math.cos(a); beam(V(x * 2.3, 1.2, L + z * 2.3), V(x * 2.6, 10.8, L + z * 2.6), .16, '#6b5835'); } for (const y of [4.3, 7.6]) part(new THREE.TorusGeometry(1, .05, 5, 24).rotateX(Math.PI / 2).toNonIndexed(), mat(0, y, L, 0, 0, 0, 2.5), '#6b5835');
  lamp(0, 5.6, L, .45, '#a5f5d0', 15, 130); { const p = dimPt(L, 0); colCyl(p.x, p.z, 3, DIM.y, DIM.y + 14); }
  // pinprick lamps along the ribs, and two that mark the way in
  ribs.forEach((r, i) => { if (i % 5 === 2 && r.top > 1.5) { const p = rib(r.s, r.side, 1.2); lamp(p.x - r.side * 1.4, p.y, p.z, .12, '#7dffc0', 4, 14); } }); for (const w of [-5, 5]) { beam(V(w, 0, -50), V(w * .94, 5, -50), .14, wood()); lamp(w * .94, 5.3, -50, .16, '#ffb061', 5, 22); }
}

const LAMPLIGHTER = 'The Lamplighter', DIM_GREEN = '#52ffb0';
const Market = {
  on: false, got: 0, sayT: 0, popT: 0, blinkT: 0, here: false, staffed: false,
  lines: ['Half now. Half when the light goes out.', 'I never saw you. Nobody sees anybody.', 'It fell off a ship. So did the ship.', 'Touch the merchandise and you are the merchandise.', 'No names. No receipts. No flash photography.', 'Fresh pearls. Do not ask whose.', 'Keep your voice down. The ceiling is asleep.'],
  init() {
    save.dim ||= 0; this.home = dimPt(-199, 0, 6.5); this.mid = dimPt(DIM.s, 0, 8);
    // three sealed drums that blink in the dark
    const g = merge([cyl(.9, .9, 2.4, 16, '#5d625c'), ...[-.8, 0, .8].map(y => cyl(.97, .97, .16, 16, '#3c3f3a', mat(0, y, 0))), cyl(.3, .36, .3, 10, '#2a2a28', mat(0, 1.3, 0))]), m = new THREE.MeshLambertMaterial({ vertexColors: true }), bm = this.bulb = new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false });
    this.drums = [[-8, -46], [-62, 104], [-300, 34]].map(([s, w]) => { const [x, z] = riftPt(s, w), o = new THREE.Mesh(g, m); o.position.set(x, groundAt(x, z) + 1.1, z); o.rotation.set(.3, s, .25); o.add(new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8).translate(0, 1.55, 0), bm)); o.visible = false; G.scene.add(o); return { o, home: o.position.clone(), got: false }; });
  },
  // models are made on the first dive, so they do not slow down loading
  build() {
    if (this.boss) return; Gangs.geo.lanterns ??= GANGSTER.angler(GANGS.lanterns.c); const bm = Real.mat(0); bm.uB.value.y = .02; this.bossM = bm;
    const b = this.boss = new THREE.Mesh(Gangs.geo.lanterns, bm); b.scale.setScalar(2.1); b.position.copy(this.home); b.rotation.y = this.face = Math.atan2(.687, -.726); G.scene.add(b); b.userData.nocast = true;
    this.folk = [[0, 1, '#3f4a5c', 'bag'], [2, 2, '#54404f', 'bag'], [3, 3, '#3d5148', '']].map(([i, id, tail, hat]) => { const [s, side] = DIM_STALLS[i], mm = bodyMat(1, { mer: true }); mm.uB.value.y = .1; const o = new THREE.Mesh(merGeo({ id, tail, hat }), mm); o.scale.setScalar(1.25); o.position.copy(dimPt(s + 1.5, side * 7.5, 4)); const c = dimPt(s, side * 13); o.rotation.y = Math.atan2(c.x - o.position.x, c.z - o.position.z); o.userData.nocast = true; G.scene.add(o); return { o, y: o.position.y, mm }; });
  },
  // the Society's people. They are ordinary gang members, so biting one starts a grudge
  staff() {
    const post = (s, w, ts, tw, o = {}) => { const a = dimPt(s, w, 4.2), b = dimPt(ts, tw, 4.2), dx = a.x - b.x, dz = a.z - b.z, off = Math.atan2(dx, dz); Gangs.spawn('lanterns', a.x, a.y, a.z, { role: 'stall', off, yaw: off + Math.PI, spot: V(a.x - Math.sin(off) * 3.6, a.y, a.z - Math.cos(off) * 3.6), ...o }); };
    for (const [s, side] of DIM_STALLS) post(s, side * 17.5, s, side * 8, { arm: 0 }); for (const w of [-9, 9]) post(-54, w, -30, w * .6, { armed: true });
  },
  known() { return save.war > 0 || save.souls > 0 || save.locker === 6 || !!save.mix; }, // the Society only deals with sharks who have a name
  cross() { return (Gangs.grudge.lanterns || 0) > 0; },
  busy() { return this.on; },
  free() { return G.mode === 'play' && !this.on && !War.on && !Gangs.war && !P.veh && !SideJobs.busy() && !Yard.busy(); },
  offer() { return this.boss && this.free() && near(P.pos, this.boss.position, 13) ? `${LAMPLIGHTER}: ${this.known() ? 'Dead Drop' : 'Introduce yourself'}` : ''; },
  // friends of the Society can buy weapons at the stalls, wanted or not
  dealing() { return save.dim > 0 && !this.cross() && !this.on && DIM_STALLS.some(s => near(s.p, P.pos, 13)); },
  accept() {
    if (!this.offer()) return false; if (this.cross()) { ui.note('You bit one of the Society', 'Come back when they have calmed down'); return true; }
    if (!this.known()) { ui.say('I do not know your name, shark. Finish one job up there. Then I will have heard of you.', this.boss.position); ui.note('Nobody here knows you yet', 'Finish any mission or side job, then come back'); return true; }
    const again = save.dim > 0;
    Talk.start({ id: again ? 'dim2' : 'dim', who: LAMPLIGHTER, host: this.boss, eye: .5, reach: 6, size: 1.45, done: () => this.begin(), lines: again ? [
      [LAMPLIGHTER, 'The light finds you again, Vinnie.'],
      ['Vinnie', 'Somebody drop something?'],
      [LAMPLIGHTER, 'Somebody always does. Three drums, out in the dark. Watch for the blink, and bring them to me.']] : [
      [LAMPLIGHTER, 'Close your mouth, shark. You are letting the dark in.'],
      ['Vinnie', 'Nice place. Who pays the electric bill?'],
      [LAMPLIGHTER, 'Nobody. That is the point. The police do not come down here, and neither does the Family.'],
      ['Vinnie', 'So this is where Atlantis does its real shopping.'],
      [LAMPLIGHTER, 'The Lantern Society only keeps the lamps. But tonight a courier panicked and let go of his cargo.'],
      ['Vinnie', 'In this? He could have dropped a whale and never found it.'],
      [LAMPLIGHTER, 'Each drum blinks. Once every few seconds, very small. Patience will show you the way.'],
      [LAMPLIGHTER, 'Find the three drums in the dark and bring them back to me. The Cold Front want them too, so do not dawdle.']] });
    return true;
  },
  begin() { this.on = true; this.got = 0; for (const d of this.drums) { d.got = false; d.o.visible = true; d.o.position.copy(d.home); } this.blinkT = 1; ui.big('DEAD DROP', DIM_GREEN, 'Find three blinking drums in the dark', 3.4); },
  drop(why) { if (!this.on) return; this.on = false; this.got = 0; for (const d of this.drums) d.o.visible = false; for (const m of Gangs.mem) if (m.dim) { m.role = 'leave'; m.foe = null; } if (why) ui.note(why, 'The Lamplighter will wait. He is good at it'); },
  reset() { this.drop(); save.dim = 0; delete save.dimMet; },
  finish() {
    const first = !save.dim, pay = first ? 1500 : 500; this.drop(); save.dim++; P.cash += pay; Sound.star(); FX.flash(this.boss.position, 9, [.3, 1, .7], .8); ui.big('DEAD DROP', DIM_GREEN, money(pay), 4); store();
    ui.phone(LAMPLIGHTER, first ? 'All three. Good. The stalls will sell to you now, even with the police behind you. I will have other work for you, in time.' : 'All three, again. You see well in the dark, Vinnie.');
  },
  update(dt) {
    const d = P.pos.distanceTo(this.mid), t = G.t; if (Rift.inside(P.pos.x, P.pos.z) && P.pos.y < -300) this.build();
    if (d > 290) this.staffed = false; if (this.on) this.job(dt); if (!this.boss) return; const vis = d < 420; this.boss.visible = vis; for (const f of this.folk) f.o.visible = vis; if (!vis) return;
    if (!this.staffed && d < 260 && !War.on) { this.staffed = true; if (!Gangs.mem.some(m => m.role === 'stall')) this.staff(); }
    this.boss.position.y = this.home.y + Math.sin(t * .8) * .35; this.bossM.uB.value.x = -t * 2.4;
    if (!Talk.on) { const look = near(P.pos, this.boss.position, 40) ? Math.atan2(P.pos.x - this.boss.position.x, P.pos.z - this.boss.position.z) : this.face; this.boss.rotation.y += angDiff(this.boss.rotation.y, look) * Math.min(1, dt * 2); }
    this.folk.forEach((f, i) => { f.o.position.y = f.y + Math.sin(t * .9 + i * 2) * .3; f.mm.uB.value.x = -t * 2.6 + i; });
    if (G.mode !== 'play') return;
    if (d < 95) { if (!this.here) { this.here = true; ui.place(DIM.name); } if (!save.dimMet) { save.dimMet = 1; store(); ui.phone('Cousin Hammer', 'Is that... lights? Vinnie, that is the Dim Market! Lantern Society turf. Be polite, and do NOT bite anybody. The big one at the far end is the Lamplighter.'); } } else if (d > 150) this.here = false;
    if (d < 90 && t > this.sayT) { this.sayT = t + rnd(5, 9); const L = [...this.folk.map(f => f.o), ...Gangs.mem.filter(m => m.role === 'stall').map(m => m.mesh)].filter(o => near(o.position, P.pos, 26)); if (L.length && !this.cross()) ui.say(pick(this.lines), pick(L).position); }
  },
  job(dt) {
    if (G.mode === 'down') return this.drop('You went down'); if (War.on) return this.drop('The navy needs dealing with'); if (G.mode !== 'play') return; let k = 0;
    this.blinkT -= dt; const lit = this.blinkT < .45; this.bulb.color.setRGB(...(lit ? [1.2, 3.4, 2.4] : [.02, .05, .04]));
    if (this.blinkT < 0) this.blinkT = 2.8; else if (lit && !this.lit) { let best = 1e9; for (const q of this.drums) if (!q.got) { FX.flash(_dv.copy(q.o.position).setY(q.o.position.y + 1.6), 9, [.35, 1, .7], .55); best = Math.min(best, q.o.position.distanceTo(P.pos)); } if (best < 260) Sound.tone(1250, 1230, .16, 'sine', .1 * (1 - best / 280)); } this.lit = lit;
    for (const q of this.drums) {
      if (q.got) { const i = k++; _dv.copy(P.pos).addScaledVector(P.fwd, -(5.5 + i * 2.7)); _dv.y -= 1; q.o.position.lerp(_dv, 1 - Math.exp(-(6 - i) * dt)); continue; } // towed on a line
      if (near(q.o.position, P.pos, P.veh ? P.veh.d.r + 3.5 : 5)) { q.got = true; this.got++; Sound.star(); FX.bubbles(q.o.position, 18, 5, .4); ui.pop(`DRUM ${this.got} OF 3`, q.o.position.clone()); if (this.got === 3) this.ambush(); }
    }
    if (this.got === 3 && near(P.pos, this.home, 14)) this.finish();
  },
  ambush() { // narwhals in the dark. Outswim them or bite back
    ui.phone('The Icicle', 'That cargo belongs to the Cold Front, shark. Cold hands. Cold cash. Cold you.'); const a = G.cam.yaw + Math.PI;
    for (let i = 0; i < 3; i++) { const p = Gangs.ring(48, 62, a + (i - 1) * .5); Gangs.spawn('coldfront', p.x, p.y, p.z, { role: 'squad', dim: 1, arm: .5 }); }
  },
  // lend the two police lamps to the nearest stall lamps
  lamps(L) { if (Rift.k < .5 || P.pos.distanceToSquared(this.mid || _zero) > 160 * 160) return; const S = LAMPLIGHT.filter(l => l.k > 20).sort((a, b) => a.p.distanceToSquared(P.pos) - b.p.distanceToSquared(P.pos)); L.forEach((l, i) => { if (l.intensity) return; l.position.copy(S[i].p); l.color.copy(S[i].c); l.intensity = S[i].k * (1 + .06 * Math.sin(G.t * 9 + i * 2)); }); },
  radar(edge) {
    if (War.on) return; if (this.on) for (const q of this.drums) if (!q.got) edge(q.o.position.x, q.o.position.z, 9, DIM_GREEN, '');
    if (save.dimMet && !SideJobs.busy() && !Yard.busy() && (!this.on || this.got === 3)) edge(this.home.x, this.home.z, 12, DIM_GREEN, 'D');
  },
  hud() {
    const e = $('dimgoal'), show = this.on && G.mode === 'play'; e.hidden = !show; if (!show) return; let p = this.home; if (this.got < 3) { let b = 1e9; for (const q of this.drums) if (!q.got) { const d = q.o.position.distanceTo(P.pos); if (d < b) { b = d; p = q.o.position; } } }
    const dy = Math.round(p.y - P.pos.y), t = `${this.got < 3 ? `Dead Drop: ${this.got} of 3 drums, watch for the blink` : 'Take the drums to the Lamplighter'}, ${Math.round(p.distanceTo(P.pos))} m${Math.abs(dy) > 12 ? dy > 0 ? ' ↑' : ' ↓' : ''}`; if (e.textContent !== t) e.textContent = t;
  },
  journal() { return this.on ? `${this.got} of 3 drums` : save.dim ? 'The Society trusts you' : save.dimMet ? 'Meet the Lamplighter' : ''; },
};
const _dv = V();
