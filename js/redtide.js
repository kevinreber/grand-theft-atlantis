// ---------------------------------------------------------------------------
// redtide.js: the Red Tide, a crimson ray 120 m across with a bad temper.
// It glides over the south of the map. Anger it and it circles, drags the water
// round into a whirlpool, then dives through three times. Each dive leaves a
// cloud of venom. Afterwards it is worn out and its pale belly is open to bites.
// ---------------------------------------------------------------------------
const RT = { hp: 1800, prize: 3000, span: 60, x: -120, z: 640, y: 96, R: 125 };
const RT_BONES = [[0, 0, 0], ...[1, -1].flatMap(s => [[s * 12, 0, 0], [s * 30, 0, 0], [s * 46, 0, 0]]), ...[...Array(9)].map((_, i) => [0, 0, -24 - i * 9])];
function redTideGeo() {
  const dark = col('#2a0509'), red = col('#8e1218'), hot = col('#c8372a'), pale = col('#d9b3a4'), black = col('#0b0506'), { rod, egg, pair } = Sculpt, g = [];
  const skin = (x, y, z, nx, ny) => { const a = noise(x * .07 + 9, z * .07), b = noise(x * .24, z * .24 + 4), edge = Math.abs(x) / RT.span; return dark.clone().lerp(red, smooth(.12, .5, a)).lerp(hot, .6 * smooth(.55, .8, b)).lerp(black, .6 * smooth(.72, 1, edge)).lerp(pale, .8 * smooth(.05, -.5, ny) * smooth(.8, .2, edge + (a - .5) * .5) * (.55 + .45 * b)); };
  // the disc and wings are one surface: leading edge, trailing edge and thickness along the span
  const lead = s => 27 - 51 * Math.pow(s, 2.1) - 12 * Math.exp(-Math.pow(s * 3, 2)), trail = s => lerp(-25, -25, s) + 6 * Math.sin(Math.PI * Math.pow(s, .75)) + .8 * Math.sin(s * 40) * s * (1 - s) * 3, thick = s => 4.6 * Math.exp(-Math.pow(s * 3.6, 2)) + 2.5 * (1 - s) + .12, NU = 120, NV = 34;
  const pos = [], cl = [], ex = [], si = [], sw = [], idx = [], at = (u, a) => { const s = Math.abs(u), v = (1 - Math.cos(a)) / 2, t = thick(s) * Math.pow(Math.sin(a), .8) * (1.15 - .5 * v); return [u * RT.span, t, lerp(lead(s), trail(s), v)]; };
  for (const side of [1, -1]) { const base = pos.length / 3;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU * 2 - 1, p = at(u, j / NV * Math.PI), x = Math.abs(p[0]), b = p[0] > 0 ? 1 : 4, q = side > 0 ? 1 : -.62; pos.push(p[0], p[1] * q, p[2]); const c = skin(p[0], 0, p[2], 0, side); cl.push(c.r, c.g, c.b); ex.push(0, 0, side > 0 ? .7 * smooth(8, 22, x) : 0, 0); const w1 = smooth(5, 19, x), w2 = smooth(22, 38, x), w3 = smooth(39, 54, x); si.push(0, b, b + 1, b + 2); sw.push(1 - w1, w1 * (1 - w2), w2 * (1 - w3), w2 * w3); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = base + i * (NV + 1) + j, b = a + NV + 1; side < 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const w = new THREE.BufferGeometry(), set = (k, a, n) => w.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); set('position', pos, 3); set('color', cl, 3); set('aX', ex, 4); set('skinIndex', si, 4); set('skinWeight', sw, 4); w.setIndex(idx); w.computeVertexNormals(); g.push([w]);
  // brow, spine ridge and the two curled lobes beside the mouth
  g.push([sculpt([rod([0, 4.5, 14], [0, 5.5, -18], 3.4, 2, 4), egg([0, 2, 12], [13, 4.6, 13], 5), ...pair(egg([10.5, 2.6, 16], [2.6, 2.2, 4], 4)), ...pair(rod([10.5, .8, 20], [11.4, -.6, 28], 1.9, 1.3, 4)), ...pair(rod([11.4, -.6, 28], [9.2, -2.6, 34], 1.3, .4, 1.5)), egg([0, -2.4, 15], [8, 2.6, 6], 3), egg([0, -1.8, 23], [5.6, 1.9, 5], 1.5, 0, { cut: 1 })], { cell: .62, ao: 2.4, colour: skin })]);
  for (const s of [1, -1]) { g.push([ball(1, col('#c98a2c'), mat(s * 12.3, 3.3, 18), 16), 0, [0, 0, 0, 1]], [ball(.72, black, mat(s * 12.85, 3.35, 18.2, 0, 0, 0, .6, .7, 1.2), 12), 0, [0, 0, 0, 1]]); for (let i = 0; i < 5; i++) g.push([egg2(s * (3.4 + i * .5), -4.1 + i * .12, 8 - i * 3.2, black), 0, [0, 0, 1, .8]]); }
  for (let i = 0; i < 13; i++) { const x = (i - 6) * .85; g.push([spike([[x, -3.4, 21.5 - x * x * .06], [x, -2.4, 22.6 - x * x * .06], [x, -1.4, 22.4 - x * x * .06]], .36, pale), 0, [0, 0, 0, 1]]); }
  // whip tail with barbs
  const T = RT_BONES.slice(7); g.push([sculpt([rod([0, 1, -14], T[0], 5, 3, 4), ...T.slice(0, -1).map((p, i) => rod(p, T[i + 1], lerp(3, .5, i / 8), lerp(3, .5, (i + 1) / 8), 1, 7 + i))], { cell: .55, ao: 1.6, bones: 1, soft: 2, colour: skin })]);
  for (let i = 0; i < 7; i++) { const z = -28 - i * 5, b = 7 + Math.min(7, Math.floor((-24 - z) / 9)), L = 8 - i * .7; g.push([spike([[0, 2, z], [0, 2 + L * .55, z - 1.5], [0, 2 + L * .8, z - L * .9]], .75, dark, pale), b, [0, 0, .5, .7]]); }
  return assemble(g, true);
}
const egg2 = (x, y, z, c) => ball(1, c, mat(x, y, z, 0, 0, 0, 2.3, .35, .5), 12);   // gill slits
const RedTide = {
  name: 'The Red Tide', icon: 'R', tint: '#ff5a5a', blood: [.4, .05, .08], beaten: ['LOW TIDE', 'The Red Tide goes out'], hp: RT.hp, max: RT.hp, prize: RT.prize, on: false,
  pos: V(RT.x + RT.R, RT.y, RT.z), dir: V(0, 0, 1), up: V(0, 1, 0), vel: V(), state: 'glide', t: 0, spd: 18, roll: 0, flap: 0, cd: 0, clouds: [], spin: 1,
  init(scene) {
    const m = beastMat({ key: 'redtide', size: .7, deep: .1, gloss: .6, hot: '#ff2f6e', climb: 'z', climbK: -.02, lift: .05 }); this.B = RT_BONES.map((p, i) => { const b = new THREE.Bone(), q = i === 0 ? -1 : i === 1 || i === 4 || i === 7 ? 0 : i - 1; b.position.set(...p); if (q >= 0) b.position.sub(V(...RT_BONES[q])); b.par = q; return b; }); for (const b of this.B) if (b.par >= 0) this.B[b.par].add(b);
    const M = this.mesh = new THREE.SkinnedMesh(redTideGeo(), m); M.frustumCulled = false; M.add(this.B[0]); M.updateMatrixWorld(true); M.bind(new THREE.Skeleton(this.B)); scene.add(M); this.u = m.uH.value;
    this.parts = [[0, 0, 0, 8, 9, .7], [0, 0, -4, 12, 7, 1.5], [0, 0, 1, -10, 8, .7], [2, 0, 0, 0, 7, .5], [5, 0, 0, 0, 7, .5], [9, 0, 0, 0, 4, .6]].map(([b, x, y, z, r, soft]) => ({ beast: this, bone: this.B[b], o: V(x, y, z), r, soft, base: soft, pos: V(), vel: this.vel })); this.pose(0);
  },
  alive() { return this.hp > 0; }, targets() { return this.parts; }, go(s, t = 0) { this.state = s; this.t = t; },
  anger() { this.go('circle', 4.5); this.dives = 3; this.spin = rnd() < .5 ? 1 : -1; Beasts.roar(this.pos, 70, 2.4); ui.phoneOnce('redtide', 'Cousin Hammer', 'That is the Red Tide, and it hates everybody. Boost sideways when it lines up, stay out of the red clouds, and bite its belly when it gets tired.'); },
  stung() { if (this.state === 'glide') this.anger(); }, fall() { this.go('dead', 300); Beasts.roar(this.pos, 50, 3); },
  // turn toward a point, bank into the turn
  fly(to, spd, turn, dt) { const w = _a.copy(to).sub(this.pos).normalize(), y0 = Math.atan2(this.dir.x, this.dir.z); if (w.dot(this.dir) < -.95) w.x += .4; this.dir.lerp(w, 1 - Math.exp(-turn * dt)).normalize(); const dy = angDiff(y0, Math.atan2(this.dir.x, this.dir.z)) / Math.max(dt, .001); this.roll = damp(this.roll, clamp(-dy * .9, -1.1, 1.1), 2.5, dt); this.spd = damp(this.spd, spd, 2.5, dt); this.vel.copy(this.dir).multiplyScalar(this.spd); this.pos.addScaledVector(this.vel, dt); this.pos.y = clamp(this.pos.y, groundAt(this.pos.x, this.pos.z) + 13, SURF - 12); },
  update(dt) {
    const c = G.cam.pos, dc = c.distanceTo(this.pos); this.on = dc < 420; this.mesh.visible = dc < 620 && !(this.state === 'dead' && this.t < 250); this.t -= dt; this.cd -= dt;
    const S = this.state, d = P.pos.distanceTo(this.pos), play = G.mode === 'play', out = Math.hypot(P.pos.x - RT.x, P.pos.z - RT.z) > 300 || P.pos.z < 400, sees = play && !out && !inkHide() && !(coverAt(P.pos) && P.vel.length() < 12); this.angry = this.alive() && S !== 'glide'; let glow = -1;
    if (S === 'glide') { const a = Math.atan2(this.pos.x - RT.x, this.pos.z - RT.z) + .45; this.fly(_b.set(RT.x + Math.sin(a) * RT.R, RT.y + Math.sin(G.t * .13) * 22, RT.z + Math.cos(a) * RT.R), 18, .9, dt); if (sees && d < 105 && this.cd < 0) this.anger(); }
    else if (S === 'circle') {
      const a = Math.atan2(this.pos.x - P.pos.x, this.pos.z - P.pos.z) + .8 * this.spin; this.fly(_b.set(P.pos.x + Math.sin(a) * 62, P.pos.y + 8, P.pos.z + Math.cos(a) * 62), 58, 2.6, dt);
      if (play && d < 100) { _b.copy(P.pos).sub(this.pos).setY(0).normalize(); P.vel.x += _b.z * this.spin * 13 * dt; P.vel.z -= _b.x * this.spin * 13 * dt; if (rnd() < dt * 40) { const q = rnd(0, 6.28), r = rnd(14, 50); FX.bubbles(_c.set(P.pos.x + Math.sin(q) * r, P.pos.y + rnd(-14, 14), P.pos.z + Math.cos(q) * r), 2, 5, .4); } }
      if (this.t < 0) this.go('aim', .85);
    } else if (S === 'aim') { glow = clamp(1 - this.t / .85, 0, 1); this.fly(P.pos, 14, 5, dt); if (this.t < 0) { this.go('dive', 1.25); this.struck = 0; this.mark = P.pos.clone().addScaledVector(P.vel, .3).addScaledVector(this.dir, 60); Sound.noise(500, 1, .8, .5, 'bandpass', 160); } }
    else if (S === 'dive') {
      glow = 1; this.fly(this.mark, 112, 1.6, dt); if (this.pos.distanceTo(this.mark) < 14) this.t = Math.min(this.t, 0); this.puffT = (this.puffT || 0) - dt; if (this.puffT < 0) { this.puffT = .24; this.clouds.push({ p: this.pos.clone().addScaledVector(this.dir, -26), t: 5 }); }
      if (play && !this.struck && this.parts.some(p => near(p.pos, P.pos, p.r + 5))) { this.struck = 1; hurtRide(17, 'The Red Tide'); P.vel.addScaledVector(this.dir, 34); Sound.hit(); G.shake = 1; } if (this.t < 0) --this.dives > 0 ? this.go('circle', 1.7) : this.go('tired', 5.5);
    } else if (S === 'tired') { this.fly(_b.copy(this.pos).addScaledVector(this.dir, 40).setY(clamp(P.pos.y + 10, 40, 130)), 9, .8, dt); if (this.t < 0) sees && d < 190 ? this.anger() : (this.cd = 5, this.go('glide')); }
    else if (S === 'dead') { this.pos.y = damp(this.pos.y, groundAt(this.pos.x, this.pos.z) + 6, .5, dt); this.roll = damp(this.roll, .1, 1, dt); this.dir.y = damp(this.dir.y, 0, 1, dt); this.dir.normalize(); this.vel.set(0, 0, 0); if (this.t < 0) { this.hp = this.max; this.pos.set(RT.x + RT.R, RT.y, RT.z); this.cd = 0; this.go('glide'); } }
    if (this.angry && S !== 'dead' && S !== 'dive') { this.lost = sees && d < 230 ? 0 : (this.lost || 0) + dt; if (this.lost > 4) { this.lost = 0; this.cd = 6; this.go('glide'); } }
    this.parts[1].soft = S === 'tired' ? 2.4 : this.parts[1].base; this.clouds = this.clouds.filter(k => (k.t -= dt) > 0); for (const k of this.clouds) { if (rnd() < dt * 7) FX.puff(k.p, 2, 9, 2, 9, [.5, .03, .07], .5, 2); if (play && near(k.p, P.pos, 13) && (this.sting = (this.sting || 0) - dt) < 0) { this.sting = .6; hurtRide(3, 'Red Tide venom'); } }
    this.u.y = damp(this.u.y, glow, 8, dt); if (glow < 0 && this.u.y < 0) this.u.y = -1; this.u.x = this.angry ? 1.1 : .25; this.u.z = this.flash || 0; if (this.mesh.visible) this.pose(dt); if (play && this.on && S !== 'dive') for (const p of this.parts) Beasts.push(p.pos, p.r * .7);
  },
  pose(dt) {
    const S = this.state, B = this.B, rate = S === 'dead' ? 0 : S === 'circle' ? 3.4 : S === 'tired' ? 1 : 1.5, amp = S === 'dead' ? 0 : S === 'dive' ? .06 : S === 'circle' ? .3 : .2; this.flap += dt * rate; this.amp = damp(this.amp ?? .2, amp, 3, dt); this.sweep = damp(this.sweep || 0, S === 'dive' ? .45 : 0, 5, dt);
    const M = this.mesh; M.position.copy(this.pos); M.rotation.set(-Math.asin(clamp(this.dir.y, -1, 1)), Math.atan2(this.dir.x, this.dir.z), this.roll, 'YXZ');
    for (const [s, o] of [[1, 1], [-1, 4]]) for (let i = 0; i < 3; i++) B[o + i].quaternion.setFromEuler(_eu.set(Math.cos(this.flap - i * .8) * this.amp * -.25, s * this.sweep * .5, s * (Math.sin(this.flap - i * .8) * this.amp * (1 + i * .35) + .05 - (S === 'dead' ? .12 : 0)), 'YXZ'));
    for (let i = 0; i < 9; i++) B[7 + i].quaternion.setFromEuler(_eu.set(Math.sin(this.flap * .8 - i * .6) * .07 + (S === 'aim' ? .13 : 0), Math.sin(G.t * .9 - i * .55) * .07 - this.roll * .09, 0, 'YXZ'));
    M.updateMatrixWorld(true); for (const p of this.parts) p.pos.copy(p.o).applyMatrix4(p.bone.matrixWorld);
  },
};
Beasts.L.push(RedTide);
