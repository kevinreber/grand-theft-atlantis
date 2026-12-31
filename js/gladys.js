// ---------------------------------------------------------------------------
// gladys.js: Gladys, a very old, very calm sea turtle 60 m long with a coral reef
// growing on her shell. She circles the city. Press E near her to ride: steer
// with the swim keys, rest and heal among the coral, and the cops lose sight of you.
// Nothing can hurt her and she hurts nobody.
// ---------------------------------------------------------------------------
const GL = { R: 385, y: 92, seat: [0, 17.5, 6] };
const GL_BONES = [['body', -1, 0, 0, 0], ['neck', 0, 0, 0, 24], ['head', 1, 0, 2, 34], ['ffL', 0, 17, -2, 14], ['fmL', 3, 34, -4, 8], ['ffR', 0, -17, -2, 14], ['fmR', 5, -34, -4, 8], ['bfL', 0, 13, -3, -22], ['bfR', 0, -13, -3, -22]];
function gladysGeo() {
  const { rod, egg, pair } = Sculpt, g = [], olive = col('#4e5a3a'), dark = col('#27301f'), sand = col('#c9b98b'), shell = col('#5b4327'), honey = col('#a9793a'), moss = col('#4c6b35'), black = col('#0a0b0a');
  const skin = (x, y, z, nx, ny) => dark.clone().lerp(olive, smooth(.25, .65, noise(x * .2, z * .2 + y * .1))).lerp(sand, .85 * smooth(.15, -.6, ny) + .25 * smooth(.6, .8, noise(x * .5 + 3, z * .5)));
  const F = (pts, b0, b1) => pair({ ...rod(pts[0], pts[1], 4.6, 5, 3), bone: b0 }, b0 + 2).concat(pair({ ...rod(pts[1], pts[2], 5, 3.4, 3), bone: b1 }, b1 + 2), pair({ ...rod(pts[2], pts[3], 3.4, 1, 3), bone: b1 }, b1 + 2));
  g.push([sculpt([rod([0, -1, 16], [0, 0, 27], 7, 5.6, 4, 1), rod([0, 0, 27], [0, 2, 35], 5.6, 5, 4, 1), egg([0, 3, 39], [5.4, 5.2, 7.6], 3, 2), egg([0, 1.4, 45], [3.4, 3, 4], 2.5, 2), ...pair(egg([3.6, 5.2, 41], [1.9, 1.7, 2.4], 1, 2)), ...pair(egg([4.6, 4.2, 41.6], [1.3, 1.1, 1.4], .5, 2, { cut: 1 })), rod([-5, .2, 46], [5, .2, 46], .35, .35, .5, 2, { cut: 1 }), rod([0, -3, -26], [0, -4, -34], 3, .6, 3, 0)], { cell: .62, ao: 2.2, bones: 1, soft: 2.5, colour: skin })]);
  // flippers are sculpted thick, then pressed flat
  const flat = (geo, y0) => { const p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < p.count; i++) { p.setY(i, y0(p.getX(i)) + (p.getY(i) - y0(p.getX(i))) * .34); n.setXYZ(i, n.getX(i) * .34, n.getY(i), n.getZ(i) * .34); const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); } return geo; };
  g.push([flat(sculpt(F([[12, -2, 15], [27, -3, 13], [40, -4, 1], [47, -4.5, -13]], 3, 4), { cell: .7, ao: 2, bones: 1, soft: 4, colour: skin }), x => -2 - Math.abs(x) * .055)]);
  g.push([flat(sculpt(pair(rod([10, -3, -20], [19, -3, -29], 4.4, 3.8, 3, 7), 8).concat(pair(rod([19, -3, -29], [23, -3, -37], 3.8, 1.4, 3, 7), 8)), { cell: .7, ao: 2, bones: 1, soft: 3, colour: skin }), () => -3)]);
  // shell: a dome cut into big plates, with a scalloped rim and a pale underside
  const plates = []; for (let r = 0; r < 5; r++) plates.push([0, 17 - r * 9.4]); for (const s of [1, -1]) for (let r = 0; r < 4; r++) plates.push([s * 12.4, 12.4 - r * 9.4]);
  const pos = [], cl = [], ex = [], idx = [], N = 150, Mm = 46, top = (r, a) => { const sx = 23.5 * (1 + .05 * Math.cos(a)), sz = Math.cos(a) > 0 ? 27 : 30, x = Math.sin(a) * r * sx, z = Math.cos(a) * r * sz; let d1 = 1e9, d2 = 1e9; for (const [px, pz] of plates) { const d = Math.hypot(x - px, z - pz); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const rim = smooth(.83, .87, r), seam = rim > .5 ? smooth(.12, .02, Math.abs(((a / 6.2832 * 26) % 1 + 1) % 1 - .5) < .44 ? 1 : 0) : smooth(1.1, .1, d2 - d1), cut = Math.max(seam * (1 - rim), smooth(.03, .0, Math.abs(r - .85)), rim * smooth(.44, .5, Math.abs(((a / 6.2832 * 26) % 1 + 1) % 1 - .5))); return [x * (1 + rim * .035 * Math.cos(a * 26)), 15.5 * Math.pow(Math.max(0, 1 - r * r), .62) - 1 + (1 - cut) * .75 * (1 - r * .3) + (1 - rim) * smooth(7, 0, d1) * 1.1, z, cut, d1, rim]; };
  for (let i = 0; i <= Mm; i++) for (let j = 0; j <= N; j++) { const r = i / Mm, a = j / N * 6.2832, p = top(r, a), k = noise(p[0] * .3, p[2] * .3), c = shell.clone().lerp(honey, .75 * smooth(6, 1, p[4]) * (.4 + k)).lerp(moss, .75 * smooth(.45, .7, noise(p[0] * .11 + 4, p[2] * .11))).multiplyScalar(1 - .65 * p[3]); pos.push(p[0], p[1], p[2]); cl.push(c.r, c.g, c.b); ex.push(0, 0, 0, .35); if (i < Mm && j < N) { const q = i * (N + 1) + j; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
  const base = pos.length / 3; for (let i = 0; i <= 12; i++) for (let j = 0; j <= N; j++) { const r = i / 12, p = top(1, j / N * 6.2832), c = sand.clone().multiplyScalar(.7 + .3 * noise(p[0] * r * .3, p[2] * r * .3)); pos.push(p[0] * r, p[1] - 5.5 * Math.pow(1 - r * r, .5), p[2] * r); cl.push(c.r, c.g, c.b); ex.push(0, 0, 0, .3); if (i < 12 && j < N) { const q = base + i * (N + 1) + j; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); s.setAttribute('aX', new THREE.Float32BufferAttribute(ex, 4)); s.setIndex(idx); s.computeVertexNormals(); g.push([s]);
  // the reef: branching coral, brain coral, tubes and weed, with a clear seat in the middle
  const cols = ['#c2566a', '#d98a4a', '#b9a04c', '#8a5a9c', '#5f9a86', '#d8c7a6'].map(c => col(c));
  for (let i = 0; i < 64; i++) { const r = .16 + .62 * Math.sqrt(hash2(i, 61)), a = hash2(i, 62) * 6.2832, p = top(r, a), y = p[1] - .3, c = cols[Math.floor(hash2(i, 63) * 6)], q = 1 + hash2(i, 64) * 1.6, kind = i % 4; if (Math.abs(p[0]) < 5.5 && p[2] > -1 && p[2] < 15) continue;
    if (kind === 0) for (let k = 0; k < 7; k++) { const b = k / 7 * 6.28 + i, l = q * (1.4 + hash2(i, k)); g.push([taper([[p[0], y, p[2]], [p[0] + Math.cos(b) * l * .4, y + l * .8, p[2] + Math.sin(b) * l * .4], [p[0] + Math.cos(b) * l * .8, y + l * 1.7, p[2] + Math.sin(b) * l * .8]], .34 * q, .12 * q, (x, yy) => c.clone().lerp(cols[5], smooth(y + l, y + l * 1.8, yy) * .7), 6, 6), 0, [0, 0, 0, .6]]); }
    else if (kind === 1) g.push([ball(q * 1.25, c.clone().multiplyScalar(.8), mat(p[0], y + q * .3, p[2], 0, a, 0, 1.2, .75, 1), 16), 0, [0, 0, 0, 0]]);
    else if (kind === 2) for (let k = 0; k < 5; k++) { const h = q * (1 + hash2(i, k + 9) * 1.8), x = p[0] + (hash2(k, i) - .5) * q * 2, z = p[2] + (hash2(k + 5, i) - .5) * q * 2; g.push([cyl(q * .34, q * .24, h, 9, c, mat(x, y + h / 2, z)), 0, [0, 0, 0, .5]], [cyl(q * .24, q * .24, .1, 9, black, mat(x, y + h + .01, z)), 0, [0, 0, 0, 1]]); }
    else for (let k = 0; k < 6; k++) { const h = q * (2 + hash2(i, k + 20) * 2), b = k * 1.1 + i; g.push([taper([[p[0] + Math.cos(b) * .6, y, p[2] + Math.sin(b) * .6], [p[0] + Math.cos(b), y + h * .5, p[2] + Math.sin(b) - .5], [p[0] + Math.cos(b) * 1.3, y + h, p[2] + Math.sin(b) - 1.8]], .24, .05, () => moss, 6, 5), 0, [0, 0, 0, .7]]); } }
  for (const s of [1, -1]) { g.push([ball(1.25, col('#2a1a0c'), mat(s * 4.3, 4.3, 41.7), 18), 2, [0, 0, 0, 1]], [ball(.7, black, mat(s * 4.95, 4.35, 42, 0, 0, 0, .75, 1, 1), 14), 2, [0, 0, 0, 1]], [ball(.16, WHITE, mat(s * 5.45, 4.85, 42.4), 8), 2, [0, 0, 0, 1]]); }
  return assemble(g, true);
}
const Gladys = {
  pos: V(-GL.R, GL.y, 0), yaw: 0, vel: V(), pitch: 0, roll: 0, spd: 12, phase: 0, riding: false, seat: V(), back: 0,
  init(scene) {
    const m = beastMat({ key: 'gladys', size: .75, deep: .12, gloss: .3, lift: .07 }), R = GL_BONES.map(b => V(b[2], b[3], b[4])); this.B = GL_BONES.map(([, p], i) => { const b = new THREE.Bone(); b.position.copy(R[i]); if (p >= 0) b.position.sub(R[p]); return b; }); GL_BONES.forEach(([, p], i) => { if (p >= 0) this.B[p].add(this.B[i]); }); this.b = Object.fromEntries(GL_BONES.map((b, i) => [b[0], this.B[i]]));
    const M = this.mesh = new THREE.SkinnedMesh(gladysGeo(), m); M.frustumCulled = false; M.add(this.B[0]); M.updateMatrixWorld(true); M.bind(new THREE.Skeleton(this.B)); scene.add(M); this.pose(0);
    // a few reef fish that live on her
    this.fish = [...Array(14)].map((_, i) => { const f = new THREE.Mesh(this.fg ||= paint(new THREE.SphereGeometry(.5, 8, 6).applyMatrix4(mat(0, 0, 0, 0, 0, 0, .35, .8, 1.3)), col('#f2b33d')), this.fm ||= new THREE.MeshLambertMaterial({ vertexColors: true })); f.k = i; scene.add(f); return f; });
  },
  offer() { return G.mode === 'play' && !P.veh && !this.riding && near(this.seat, P.pos, 24) ? 'Ride Gladys' : ''; },
  use() { if (this.riding) { this.off(); return true; } if (!this.offer()) return false; this.riding = true; P.tethers = []; P.vel.set(0, 0, 0); ui.big('GLADYS', '#9ff0c0', 'Steer with the swim keys, E to hop off', 3); Sound.tone(150, 105, 2.2, 'sine', .22); ui.phoneOnce('gladys', 'Cousin Hammer', 'You found Gladys! Two hundred years old and never late for anything. Nobody bothers you up there.'); return true; },
  off() { if (!this.riding) return; this.riding = false; P.vel.copy(this.vel); P.vel.y += 12; P.pos.y += 3; },
  update(dt) {
    if (this.riding && (G.mode !== 'play' || P.veh)) this.off(); const ride = this.riding, r = Math.hypot(this.pos.x, this.pos.z), y0 = this.yaw; let want, ty, spd;
    if (ride) { want = this.yaw - I.x * .9; ty = this.pos.y + I.v * 26; spd = 14 + Math.max(0, I.y) * 20 + (I.boost ? 12 : 0) - Math.max(0, -I.y) * 9; }
    else { const a = Math.atan2(this.pos.x, this.pos.z) + .12; want = Math.atan2(Math.sin(a) * GL.R - this.pos.x, Math.cos(a) * GL.R - this.pos.z); ty = GL.y + Math.sin(G.t * .07) * 12; spd = near(this.pos, P.pos, 90) ? 7 : 12; }
    // keep her clear of the city towers and the edge of the map
    if (ride && r < GL.R - 12) ui.noteOnce('gladysCity', 'Gladys will not go downtown', 'She turns back at the towers'); if (ride && r < GL.R) want = this.yaw + angDiff(this.yaw, Math.atan2(this.pos.x, this.pos.z)) * smooth(GL.R, GL.R - 25, r); const e = Math.max(Math.abs(this.pos.x), Math.abs(this.pos.z)); if (e > 760) want = Math.atan2(-this.pos.x, -this.pos.z);
    this.yaw += clamp(angDiff(this.yaw, want), -.55 * dt, .55 * dt) * (ride ? 1 : .6); const turn = angDiff(y0, this.yaw) / Math.max(dt, .001); this.roll = damp(this.roll, clamp(-turn * .5, -.3, .3), 1.5, dt); this.spd = damp(this.spd, spd, .8, dt); const y = clamp(ty, groundAt(this.pos.x, this.pos.z) + 26, SURF - 24), vy = clamp((y - this.pos.y) * .5, -10, 10); this.vel.y = damp(this.vel.y, vy, 1.5, dt); this.vel.x = Math.sin(this.yaw) * this.spd; this.vel.z = Math.cos(this.yaw) * this.spd; this.pos.addScaledVector(this.vel, dt);
    if (r < GL.R - 14) { const k = (GL.R - 14) / Math.max(r, 1); this.pos.x = damp(this.pos.x, this.pos.x * k, 2, dt); this.pos.z = damp(this.pos.z, this.pos.z * k, 2, dt); }
    this.pitch = damp(this.pitch, -this.vel.y * .025, 1.5, dt); const dc = G.cam.pos.distanceTo(this.pos); this.mesh.visible = dc < 560; if (this.mesh.visible) this.pose(dt); else this.seat.copy(this.pos).y += 17;
    this.fish.forEach(f => { f.visible = dc < 170; if (!f.visible) return; const a = G.t * (.35 + (f.k % 4) * .09) + f.k * 1.9, q = 8 + f.k % 5 * 2.6; _a.set(Math.sin(a) * q, 19 + Math.sin(a * 2.3 + f.k) * 2.5, Math.cos(a) * q * 1.2 - 5).applyMatrix4(this.mesh.matrixWorld); f.lookAt(_a); f.position.copy(_a); });
    this.back = damp(this.back, ride ? 1 : 0, 2, dt);
    if (ride) { P.pos.copy(this.seat); P.vel.copy(this.vel); P.yaw = this.yaw; P.pitch = this.pitch; dirOf(P.yaw, P.pitch, P.fwd); P.hp = Math.min(100, P.hp + dt * 6); P.st = 1; P.near = null; P.tethers = []; }
    else if (G.mode === 'play' && dc < 120) { for (const z of [12, 0, -12]) Beasts.push(_b.set(0, 3, z).applyMatrix4(this.mesh.matrixWorld), 13); Beasts.push(_b.setFromMatrixPosition(this.b.head.matrixWorld), 6); }
  },
  pose(dt) {
    const b = this.b, q = (n, x, y, z) => b[n].quaternion.setFromEuler(_eu.set(x, y, z, 'YXZ')), p = this.phase += dt * (.55 + this.spd * .035), s = Math.sin(p), c = Math.cos(p); const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, close = !this.riding && Math.hypot(dx, dz) < 110, look = close ? clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -.7, .7) : clamp(this.roll * -2, -.4, .4); this.look = damp(this.look || 0, look, 1.2, dt);
    for (const [k, m] of [['L', 1], ['R', -1]]) { q('ff' + k, c * .22, m * (.12 + c * .2), m * (s * .42 + .05)); q('fm' + k, c * .3, m * c * .12, m * Math.sin(p - .9) * .4); q('bf' + k, .1 * Math.sin(p * .5 + m), m * (.15 * Math.sin(p * .5) - this.roll * .8), m * .1 * c); }
    q('neck', -.05 + Math.sin(p * .5) * .04, this.look * .5, 0); q('head', .05 + Math.sin(p * .5 + 1) * .03, this.look * .5, 0); const M = this.mesh; M.position.copy(this.pos); M.position.y += -c * .5; M.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); M.updateMatrixWorld(true); this.seat.set(...GL.seat).applyMatrix4(M.matrixWorld);
  },
};
