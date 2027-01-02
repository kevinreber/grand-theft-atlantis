// ---------------------------------------------------------------------------
// crustaceans.js: giant crabs and lobsters, each buried in its own corner of the map.
// Only the top of the shell shows, like a rock. Swim close and one digs itself
// out, chases on foot and snaps. The shell shrugs off bites: go for the face
// or the belly. Every leg is planted on the real sea bed and steps in turn.
// ---------------------------------------------------------------------------
const CR_ROOM = 140; // how far one will chase you from its bed
const CR_KINDS = {
  crab: { name: 'Anvil Crab', beaten: 'The Anvil Crab is cracked', hp: 520, prize: 600, ride: 11, speed: 19, side: 1, tint: '#ff9d6b', leg: { x: 13, z: 7, gap: 4.6, out: 17, up: 11, out2: 11, r: 2.1, fan: [.55, -.75] }, arm: { s: [11, -1, 9], e: [20, 1, 18], w: [11, 1, 33], h: [8.5, 3, 29], tip: [4.5, 2, 44], big: 1.3 } },
  lobster: { name: 'Dockside Lobster', beaten: 'The Dockside Lobster is boiled', hp: 460, prize: 600, ride: 9, speed: 24, side: 0, tint: '#7fb4ff', leg: { x: 5.5, z: 6, gap: 4.4, out: 10, up: 8, out2: 7, r: 1.5, fan: [.6, -.7] }, arm: { s: [5, -1, 12], e: [13, 0, 22], w: [9, 0, 40], h: [6.5, 1, 35], tip: [4, 1, 54], big: 1.2 } },
};
const crLeg = (K, i) => { const s = i < 4 ? 1 : -1, k = i % 4, L = K.leg, a = lerp(L.fan[0], L.fan[1], k / 3), o = [s * Math.cos(a), Math.sin(a)], h = [s * L.x, -1.5, L.z - k * L.gap], n = [h[0] + o[0] * L.out, h[1] + L.up, h[2] + o[1] * L.out]; return { h, n, f: [n[0] + o[0] * L.out2, -K.ride, n[2] + o[1] * L.out2] }; };
const CR_TAIL = [...Array(6)].map((_, i) => [0, 0, -11 - i * 5.6]);
function crustaceanGeo(kind) {
  const K = CR_KINDS[kind], crab = kind === 'crab', { rod, egg, pair } = Sculpt, g = [];
  const dark = col(crab ? '#4a1d14' : '#101d2e'), main = col(crab ? '#8d3a22' : '#26435e'), warm = col(crab ? '#a9653f' : '#8a4f33'), pale = col('#cdb894'), weed = col('#3e4a2a'), black = col('#0d0b0a');
  const skin = (x, y, z, nx, ny) => { const a = noise(x * .16 + 5, z * .16 + y * .1), b = noise(x * .55 + 2, z * .55 - y * .4); return dark.clone().lerp(main, smooth(.3, .65, a)).lerp(warm, .6 * smooth(.6, .82, b)).lerp(pale, .75 * smooth(.1, -.7, ny)).lerp(weed, .7 * smooth(.6, .95, ny) * smooth(.5, .7, noise(x * .09, z * .09 + 7))); };
  const S = (list, cell, ao) => g.push([sculpt(list, { cell, ao, bones: 1, soft: .5, colour: skin })]);
  if (crab) S([egg([0, 0, 0], [16.5, 6, 11.5], 3), egg([0, 2.5, -2], [12, 5.5, 8.5], 3), ...pair(egg([6, 5.4, 1], [4.6, 2.6, 4.2], 2.5)), egg([0, 5.8, -5], [4, 2.4, 3.6], 2.5), ...pair(egg([11.5, 2.8, -1], [3.6, 2.6, 4], 2)), egg([0, -3, -1], [11, 4, 9], 2), ...pair(egg([2.4, -2.4, 10], [2.1, 2.7, 1.9], .7)), ...pair(rod([3, 1.5, 10], [4.2, 4.2, 13], 1.1, .9, 1))], .62, 1.8);
  else S([rod([0, 0, -8], [0, .4, 11], 6.6, 5.4, 3), rod([0, 4.2, -6], [0, 4, 12], 3, 2, 3), egg([0, -2, 13], [4, 3.2, 4], 2), ...pair(rod([2.4, 2.2, 14], [3.6, 3.4, 17.5], .9, .7, 1)), ...pair(egg([1.7, -2.8, 16], [1.4, 1.9, 1.9], .6))], .55, 1.6);
  for (let i = 0; i < 8; i++) { const { h, n, f } = crLeg(K, i), r = K.leg.r, m = [lerp(n[0], f[0], .62), lerp(n[1], f[1], .5), lerp(n[2], f[2], .62)]; S([rod(h, n, r * 1.1, r * .72, .6, 1 + i * 2), egg(n, [r * .95, r * .9, r * .95], .5, 1 + i * 2), rod(n, m, r * .85, r * .6, .5, 2 + i * 2), rod(m, f, r * .62, r * .14, .5, 2 + i * 2)], .45, 1); }
  for (const s of [1, -1]) {
    const A = K.arm, big = s > 0 ? A.big : 1, b = s > 0 ? 17 : 20, f = p => [s * p[0], p[1], p[2]], w = crab ? 1 : .92, c = [lerp(A.e[0], A.w[0], .62), 1, lerp(A.e[2], A.w[2], .62)];
    S([rod(f(A.s), f(A.e), 2.6, 3.2, 1, b), egg(f(A.e), [3.6, 3.4, 3.6], .7, b), rod(f(A.e), f(c), 2.7 * w, 4 * w * big, 2, b + 1), egg(f(c), [5.4 * w * big, 4.3 * w * big, 7.5 * w], 2.5, b + 1), rod(f([A.w[0] + 1.5, .6, A.w[2] - 2]), f([A.tip[0] + 3.4, .4, A.tip[2]]), 2.7 * big, .5, 2.5, b + 1), ...[0, 1, 2, 3].map(i => egg(f([lerp(A.w[0] - .6, A.tip[0] + 2.6, i / 4), .5, lerp(A.w[2], A.tip[2], i / 4)]), [.95 * big, .8, .95], .5, b + 1))], .5, 1.3);
    S([rod(f(A.h), f([A.h[0] - 3.2, 1.6, lerp(A.h[2], A.tip[2], .5)]), 2.4 * big, 1.8 * big, 1.5, b + 2), rod(f([A.h[0] - 3.2, 1.6, lerp(A.h[2], A.tip[2], .5)]), f([A.tip[0] + .8, .8, A.tip[2] - .5]), 1.8 * big, .4, 1.5, b + 2), ...[1, 2, 3].map(i => egg(f([lerp(A.h[0] - .8, A.tip[0] + 1.6, i / 4), 1, lerp(A.h[2], A.tip[2], i / 4)]), [.8, .8, .9], .5, b + 2))], .5, 1.2);
  }
  if (!crab) {
    CR_TAIL.forEach((p, i) => { const r = lerp(6, 3.8, i / 5); S(i < 5 ? [egg([0, .3, p[2] - 2.6], [r, r * .8, 4.1], .6, 23 + i), ...pair(egg([r * .85, -1.8, p[2] - 3], [1.1, 2.6, 1.7], .8, 23 + i))] : [egg([0, 0, p[2] - 4], [2.6, 1, 5.4], .5, 28), ...pair(egg([4.2, -.2, p[2] - 3.6], [2.6, .8, 5], .5, 28)), ...pair(egg([7.6, -.5, p[2] - 2], [2.5, .7, 4.4], .5, 28))], .5, 1.2); });
    g.push([spike([[0, 4.4, 12], [0, 5, 17], [0, 6.6, 21]], 1.3, main, pale), 0, [0, 0, 0, .6]]);
    for (const s of [1, -1]) g.push([taper([[s * 1.6, .5, 16], [s * 9, 9, 30], [s * 20, 15, 34], [s * 32, 12, 24], [s * 40, 6, 6]], .62, .1, () => warm, 26, 6), 0, [0, 0, 0, .5]], [taper([[s * .9, 0, 17], [s * 3, 4, 25], [s * 7, 5, 32]], .35, .06, () => warm, 10, 5), 0, [0, 0, 0, .5]]);
  } else for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = lerp(.25, 1.45, i / 5), x = s * 16 * Math.sin(a), z = 11 * Math.cos(a) - .3; g.push([spike([[x, .4, z], [x * 1.1, .8, z * 1.12 + .6], [x * 1.17, 1.8, z * 1.2 + 1.6]], 1, main, pale), 0, [0, 0, 0, .7]]); }
  const E = crab ? [4.4, 4.9, 13.6, 1.25] : [3.8, 3.8, 18, 1]; for (const s of [1, -1]) g.push([ball(E[3], black, mat(s * E[0], E[1], E[2]), 14), 0, [0, 0, 0, 1]]);
  // barnacles that settled while it slept
  for (let i = 0; i < 26; i++) { const a = hash2(i, 41) * 6.28, q = Math.sqrt(hash2(i, 42)), x = Math.cos(a) * q * (crab ? 11 : 3), z = Math.sin(a) * q * 7 - 2, y = crab ? 2.5 + 5.4 * Math.sqrt(Math.max(0, 1 - (x / 12) ** 2 - ((z + 2) / 8.5) ** 2)) : 6.4 - x * x * .16, r = .5 + hash2(i, 43) * .7; if (y < 4.4) continue; g.push([cyl(r * .45, r, r * 1.1, 8, pale.clone().multiplyScalar(.65 + .3 * hash2(i, 44)), mat(x, y + .2, z)), 0, [0, 0, 0, .8]]); }
  return assemble(g, true);
}
const crIK = (h, t, l1, l2, up, knee) => { const d = V().copy(t).sub(h), L = clamp(d.length(), Math.abs(l1 - l2) + .1, l1 + l2 - .05); d.normalize(); const a = (l1 * l1 - l2 * l2 + L * L) / 2 / L, k = Math.sqrt(Math.max(0, l1 * l1 - a * a)), u = V().copy(up).addScaledVector(d, -up.dot(d)).normalize(); knee.copy(h).addScaledVector(d, a).addScaledVector(u, k); return V().copy(h).addScaledVector(d, L); };
class Crustacean {
  constructor(kind, x, z, yaw) { const K = this.K = CR_KINDS[kind]; Object.assign(this, { kind, name: K.name, icon: 'X', tint: K.tint, blood: [.12, .2, .32], beaten: ['CRACKED', K.beaten], hp: K.hp, max: K.hp, prize: K.prize, quiet: true, on: false, home: V(x, 0, z), pos: V(x, 0, z), vel: V(), yaw, state: 'hide', t: 0, deep: 1, open: [0, 0], hit: [0, 0], curl: 0, hop: 0, vy: 0, lost: 0, flip: 0 }); }
  init(scene) {
    const K = this.K, A = K.arm, geo = Crustacean[this.kind] ||= crustaceanGeo(this.kind), mt = Crustacean[this.kind + 'M'] = beastMat({ key: 'shell', size: .3, deep: .07, gloss: .45, lift: .06 });
    this.legs = [...Array(8)].map((_, i) => { const l = crLeg(K, i), h = V(...l.h), n = V(...l.n), f = V(...l.f); return { h, n, f, l1: h.distanceTo(n), l2: n.distanceTo(f), d1: n.clone().sub(h).normalize(), d2: f.clone().sub(n).normalize(), p: V(), from: V(), k: 1, grp: (i + (i > 3)) % 2 }; });
    this.arms = [1, -1].map(s => { const v = p => V(s * p[0], p[1], p[2]), a = v(A.s), e = v(A.e), w = v(A.w); return { s, a, e, w, h: v(A.h), tip: v(A.tip), l1: a.distanceTo(e), l2: e.distanceTo(w), d1: e.clone().sub(a).normalize(), d2: w.clone().sub(e).normalize(), end: V() }; });
    const R = [V()]; for (const l of this.legs) R.push(l.h, l.n); for (const a of this.arms) R.push(a.a, a.e, a.h); for (const p of CR_TAIL) R.push(V(...p));
    this.B = R.map((r, i) => { const b = new THREE.Bone(); b.position.copy(r); if (i) this.B0.add(b); else this.B0 = b; return b; }); this.R = R.map(r => r.clone());
    const M = this.mesh = new THREE.SkinnedMesh(geo, mt); M.frustumCulled = false; M.add(this.B0); M.updateMatrixWorld(true); M.bind(new THREE.Skeleton(this.B)); scene.add(M); this.u = mt.uH.value;
    const crab = this.kind === 'crab', P0 = crab ? [[0, 0, 0, -1, 12, .35], [0, 0, -3, 10, 6, 1.7]] : [[0, 0, 0, 0, 8, .35], [0, 0, -2, 14, 5, 1.7], [24, 0, 0, -3, 6, .7], [26, 0, 0, -3, 5, .8]];
    this.parts = [...P0, [18, this.arms[0].w.x - this.arms[0].e.x, 0, 12, 7, .4], [21, this.arms[1].w.x - this.arms[1].e.x, 0, 12, 6, .4]].map(([b, x, y, z, r, soft]) => ({ beast: this, bone: this.B[b], o: V(x, y, z), r, soft, pos: V(), vel: this.vel }));
    this.pos.y = groundAt(this.pos.x, this.pos.z) - 4; this.plant(); this.pose(0);
  }
  alive() { return this.hp > 0; } targets() { return this.parts; } go(s, t = 0) { this.state = s; this.t = t; }
  world(p, o) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return o.set(this.pos.x + p.x * c + p.z * s, 0, this.pos.z - p.x * s + p.z * c); }
  plant() { for (const l of this.legs) { this.world(l.f, l.p); l.p.y = groundAt(l.p.x, l.p.z); l.k = 1; } }
  burst() { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; FX.puff(_b.set(this.pos.x + Math.cos(a) * 14, groundAt(this.pos.x, this.pos.z) + 3, this.pos.z + Math.sin(a) * 14), 3, 7, 2, 7, [.42, .38, .28], .5, 2.4); } }
  wake() { this.go('rise', 1); this.lost = 0; this.burst(); Beasts.roar(this.pos, 95, 1.2); ui.phoneOnce('crustacean', 'Cousin Hammer', 'That rock has legs! Their shells are like iron, so bite the face or get underneath. They cannot swim, so go up if it gets bad.'); }
  stung() { if (this.state === 'hide') this.wake(); else if (this.kind === 'lobster' && this.hop <= 0 && rnd() < .5) { this.go('flick', .9); this.burst(); Sound.noise(300, .4, .4, .6 * Sound.near(this.pos), 'lowpass', 90); } }
  fall() { this.go('dead', 240); this.burst(); }
  update(dt) {
    const c = G.cam.pos, dc = Math.hypot(c.x - this.pos.x, c.z - this.pos.z); this.t -= dt; this.on = dc < 300; this.mesh.visible = dc < 430 && !(this.state === 'dead' && this.t < 200);
    if (this.state === 'dead' && this.t < 0) { this.hp = this.max; this.pos.x = this.home.x; this.pos.z = this.home.z; this.flip = 0; this.plant(); this.go('hide'); } if (!this.mesh.visible) { if (this.state !== 'dead') this.go('hide'); return; }
    const K = this.K, S = this.state, dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, flat = Math.hypot(dx, dz), up = P.pos.y - this.pos.y, to = Math.atan2(dx, dz), sees = G.mode === 'play' && !inkHide() && !(coverAt(P.pos) && P.vel.length() < 12); let v = 0, dir = this.yaw, want = this.yaw, curl = .12;
    this.angry = this.alive() && S !== 'hide' && S !== 'dig'; if (S !== 'windup') this.open[0] = damp(this.open[0], .12, 6, dt), this.open[1] = damp(this.open[1], .12, 6, dt);
    if (S === 'hide') { if (sees && Math.hypot(flat, up) < 42) this.wake(); }
    else if (S === 'rise') { want = to; if (this.t < 0) this.go('chase', 0); }
    else if (S === 'chase') {
      this.lost = sees && flat < 130 && up < 70 ? 0 : this.lost + dt; if (this.lost > 5) { this.go('dig', 1.6); this.burst(); }
      const far = flat > 34; want = to + (K.side && far ? 1.25 * (this.lead ||= rnd() < .5 ? 1 : -1) : 0); dir = to; v = far ? K.speed : flat < 20 ? -K.speed * .5 : 0;
      if (!far && Math.abs(angDiff(this.yaw, to)) < .5 && up < 34 && this.t < 0) { this.arm = up > 12 || rnd() < .6 ? 0 : 1; this.go('windup', .62); Sound.noise(1400, .3, .3, .25 * Sound.near(this.pos), 'bandpass', 700); }
    } else if (S === 'windup') { want = to; this.open[this.arm] = damp(this.open[this.arm], .75, 9, dt); if (this.t < 0) { this.go('snap', .42); this.done = 0; this.aim = P.pos.clone().addScaledVector(P.vel, .1); } }
    else if (S === 'snap') { const a = this.arms[this.arm]; if (this.t < .24) this.open[this.arm] = -.12; if (!this.done && this.t < .24) { this.done = 1; Sound.crunch(a.end); FX.bubbles(a.end, 16, 8, .5); if (G.mode === 'play' && [0, .35, .7, 1].some(k => near(_b.lerpVectors(this.parts[this.parts.length - 2 + this.arm].pos, a.end, k), P.pos, 10.5))) { hurtRide(this.arm ? 11 : 15, K.name); P.vel.addScaledVector(_a.copy(P.pos).sub(this.pos).normalize(), 26); G.shake = .7; Sound.hit(); } } if (this.t < 0) { this.go('chase', rnd(.7, 1.4)); this.lead = 0; } }
    else if (S === 'flick') { v = -62 * clamp(this.t / .9, 0, 1); curl = .75 * Math.abs(Math.sin(this.t * 11)); if (this.t < 0) this.go('chase', .3); }
    else if (S === 'dig' && this.t < 0) this.go('hide');
    this.yaw += clamp(angDiff(this.yaw, want), -1.9 * dt, 1.9 * dt); const vx = Math.sin(dir) * v, vz = Math.cos(dir) * v; this.vel.x = damp(this.vel.x, vx, 5, dt); this.vel.z = damp(this.vel.z, vz, 5, dt);
    this.pos.x = clamp(this.pos.x + this.vel.x * dt, this.home.x - CR_ROOM, this.home.x + CR_ROOM); this.pos.z = clamp(this.pos.z + this.vel.z * dt, this.home.z - CR_ROOM, this.home.z + CR_ROOM); if (S !== 'hide' && S !== 'dead') { const y = this.pos.y; this.pos.y += 4; collide(this.pos, K.side ? 15 : 9); this.pos.y = y; } for (const o of Beasts.L) if (o !== this && o.legs) { const ex = this.pos.x - o.pos.x, ez = this.pos.z - o.pos.z, l = Math.hypot(ex, ez); if (l < 46 && l > .1) { this.pos.x += ex / l * dt * 14; this.pos.z += ez / l * dt * 14; } }
    this.deep = damp(this.deep, S === 'hide' || S === 'dig' ? 1 : 0, S === 'rise' ? 5 : 2.4, dt); this.flip = damp(this.flip, S === 'dead' ? 1 : 0, 2.2, dt); this.curl = damp(this.curl, S === 'dead' ? .5 : curl, 14, dt);
    let gy = 0; for (const l of this.legs) gy += l.p.y / 8; const ground = lerp(gy, groundAt(this.pos.x, this.pos.z), .4); this.pos.y = damp(this.pos.y, ground + lerp(lerp(K.ride, -3.5, this.deep), 6, this.flip) + Math.sin(G.t * 1.6 + this.home.x) * .35, 7, dt);
    this.pose(dt); if (G.mode === 'play') for (const p of this.parts) Beasts.push(p.pos, p.r * .8);
  }
  pose(dt) {
    const M = this.mesh, B = this.B, R = this.R, up = V(0, 1, 0); M.position.copy(this.pos); M.rotation.set(0, this.yaw, this.flip * 3.05, 'YXZ'); M.updateMatrixWorld(true);
    // legs: one half of them lifts while the other half stands
    const lift = [0, 1].map(g => this.legs.some(l => l.grp === g && l.k < 1)), dead = this.flip > .1;
    this.legs.forEach((l, i) => {
      const w = this.world(l.f, _a).addScaledVector(this.vel, .16); w.y = groundAt(w.x, w.z); if (l.k >= 1 && !lift[1 - l.grp] && Math.hypot(w.x - l.p.x, w.z - l.p.z) > this.K.leg.r * 2.2) { l.k = 0; l.from.copy(l.p); lift[l.grp] = true; }
      if (l.k < 1) { l.k = Math.min(1, l.k + dt * 6.5); const e = l.k * l.k * (3 - 2 * l.k); l.p.lerpVectors(l.from, w, e); l.p.y += Math.sin(l.k * Math.PI) * 4; }
      const t = dead ? V(l.f.x * .55, -9 + Math.sin(G.t * 2 + i) * clamp(this.t - 232, 0, 1), l.f.z * .7) : M.worldToLocal(_b.copy(l.p)).clone(); if (this.deep > .02 && !dead) t.lerp(V(l.f.x * .75, -10, l.f.z), this.deep);
      const n = V(), hint = V(l.d1.x * .4, 1 - 1.5 * this.deep, l.d1.z * .4), f = crIK(l.h, t, l.l1, l.l2, dead ? V(l.d1.x, -.6, l.d1.z) : hint, n), a = B[1 + i * 2], b = B[2 + i * 2]; a.quaternion.setFromUnitVectors(l.d1, _c.copy(n).sub(l.h).normalize()); b.position.copy(n); b.quaternion.setFromUnitVectors(l.d2, _c.copy(f).sub(n).normalize());
    });
    this.arms.forEach((a, i) => {
      const act = this.arm === i, wind = act && this.state === 'windup' ? 1 : 0, snap = act && this.state === 'snap' ? 1 : 0; this.hit[i] = damp(this.hit[i], snap, snap ? 22 : 5, dt); a.w1 = damp(a.w1 || 0, wind, 7, dt);
      const t = a.w.clone(); t.y += Math.sin(G.t * 1.3 + i * 2) * .8 + a.w1 * 7 - this.deep * 11; t.z -= a.w1 * 9 + this.deep * 6; if (this.aim && this.hit[i] > .01) { const q = M.worldToLocal(this.aim.clone()), l = q.clone().sub(a.a); q.addScaledVector(l.normalize(), -8); t.lerp(q, this.hit[i]); }
      const n = V(), w = crIK(a.a, t, a.l1, a.l2, V(a.s, .35, 0), n), b = 17 + i * 3, q = B[b + 1].quaternion.setFromUnitVectors(a.d2, _c.copy(w).sub(n).normalize()); B[b].quaternion.setFromUnitVectors(a.d1, _c.copy(n).sub(a.a).normalize()); B[b + 1].position.copy(n); B[b + 2].position.copy(a.h).sub(a.e).applyQuaternion(q).add(n); B[b + 2].quaternion.setFromAxisAngle(up, -a.s * this.open[i]).premultiply(q); a.end.copy(a.tip).sub(a.e).applyQuaternion(q).add(n).applyMatrix4(M.matrixWorld);
    });
    const q = new THREE.Quaternion(), p = R[23].clone(), s = V(0, 0, -5.6); for (let i = 0; i < 6; i++) { q.multiply(_q.setFromAxisAngle(_c.set(1, 0, 0), -this.curl - Math.sin(G.t * 1.4 + i) * .02)); B[23 + i].position.copy(p); B[23 + i].quaternion.copy(q); p.add(_c.copy(s).applyQuaternion(q)); }
    M.updateMatrixWorld(true); for (const k of this.parts) k.pos.copy(k.o).applyMatrix4(k.bone.matrixWorld); this.u.z = this.flash || 0;
  }
}
// in the red desert, by the oil town, on the shelf north of New Orca, and in the sea west of the statue
const Crabs = [new Crustacean('crab', -1210, 590, .6), new Crustacean('lobster', -430, -1900, 2.4), new Crustacean('lobster', 1700, -1130, -1), new Crustacean('crab', 1190, 240, 1.2)];
Beasts.L.push(...Crabs);
