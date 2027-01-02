// ---------------------------------------------------------------------------
// reef.js: the shapes that grow on the sea bed. Each coral is about 1 unit
// across, white to grey, and gets its colour and size when it is planted.
// Every shape comes as [near, far]: the far one is what you see past NEAR_REEF.
// ---------------------------------------------------------------------------
const NEAR_REEF = 95, NEAR_PHONE = 45;
// natural reef colours: the old candy palette, pulled towards what pigments do under water
const REEF_COLS = ['#b8604c', '#b98791', '#a9803f', '#75608f', '#9a4350', '#56837a', '#a9a06c'];
const Reef = {
  // a tapering bent tube through pts = [[x, y, z, radius]...], shaded from base to tip
  limb(out, pts, seg, from, to, cap = true) {
    const P = [], C = [], I = [], c = new THREE.Color(), t = V(), a = V(), b = V(), up = V(.31, .1, .95);
    pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]; t.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); a.crossVectors(t, up).normalize(); b.crossVectors(t, a); c.copy(from).lerp(to, i / (pts.length - 1));
      for (let j = 0; j < seg; j++) { const g = j / seg * TAU, r = p[3] * (1 + .13 * Math.sin(j * 2.4 + i * 1.7)); P.push(p[0] + (a.x * Math.cos(g) + b.x * Math.sin(g)) * r, p[1] + (a.y * Math.cos(g) + b.y * Math.sin(g)) * r, p[2] + (a.z * Math.cos(g) + b.z * Math.sin(g)) * r); C.push(c.r, c.g, c.b); } });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) { const k = i * seg + j, l = i * seg + (j + 1) % seg; I.push(k, l, k + seg, k + seg, l, l + seg); }
    if (cap) { const e = pts[pts.length - 1], n = P.length / 3; P.push(e[0] + t.x * e[3] * .8, e[1] + t.y * e[3] * .8, e[2] + t.z * e[3] * .8); C.push(to.r, to.g, to.b); for (let j = 0; j < seg; j++) I.push(n - seg + j, n - seg + (j + 1) % seg, n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); out.push(g);
  },
  join(L) { let n = 0; const P = [], N = [], C = [], I = []; for (const g of L) { P.push(g.attributes.position.array); N.push(g.attributes.normal.array); C.push(g.attributes.color.array); for (const i of g.index.array) I.push(i + n); n += g.attributes.position.count; } const o = new THREE.BufferGeometry(), A = (k, l) => { const a = new Float32Array(n * 3); let at = 0; for (const x of l) { a.set(x, at); at += x.length; } o.setAttribute(k, new THREE.BufferAttribute(a, 3)); }; A('position', P); A('normal', N); A('color', C); o.setIndex(I); o.computeBoundingSphere(); return o; },
  // staghorn: arms that fork and lift towards the light
  stag(far) {
    const L = [], lo = col('#8d8377'), hi = col('#f6f0e6'); let id = 0; const R = k => hash2(id * 3.7 + k, k * 9.1 + id);
    const grow = (x, y, z, yaw, tilt, len, r, d) => { id++; const n = far ? 2 : 3, p = [[x, y, z, r]], bend = (R(1) - .5) * .9; for (let i = 1; i <= n; i++) { const u = i / n, k = tilt * (1 - u * .35), w = yaw + bend * u; x += Math.sin(w) * Math.sin(k) * len / n; z += Math.cos(w) * Math.sin(k) * len / n; y += Math.cos(k) * len / n; p.push([x, y, z, r * (1 - u * .38)]); }
      Reef.limb(L, p, far ? 3 : 5, lo.clone().lerp(hi, d * .25), lo.clone().lerp(hi, Math.min(1, d * .25 + .35))); const m = d < (far ? 1 : 2) ? 2 + (R(2) > .45 ? 1 : 0) : 0; for (let i = 0; i < m; i++) grow(x, y, z, yaw + (i - (m - 1) / 2) * 1.5 + (R(5 + i) - .5), .25 + R(8 + i) * .6, len * (.55 + R(11 + i) * .25), r * .62, d + 1); };
    for (let i = 0; i < 8; i++) grow(Math.sin(i * 2.4) * .1, -.05, Math.cos(i * 2.4) * .1, i * 2.4, i ? .45 + (i % 3) * .28 : .05, .42 + (i % 3) * .1, .07, 0); return Reef.join(L);
  },
  // brain coral: a low dome with winding valleys cut into it
  brain(far) {
    const f = new THREE.Color(), L = []; for (const [x, z, r, s] of [[0, 0, .68, 0], [.6, .2, .36, 5]]) { const U = far ? 12 : r > .5 ? 56 : 34, Vn = far ? 7 : r > .5 ? 30 : 18, g = new THREE.SphereGeometry(1, U, Vn), p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), q = noise(a * 2.3 + d + 9 + s, b * 2.3 - d * 1.4 + 9), w = noise(a * 4.6 + 20 + s, d * 4.6 + b * 3 + 20), v = Math.sin((q * 1.5 + w * .7) * 30), k = 1 + (q - .5) * .28 + (far ? 0 : v * .022); p.setXYZ(i, a * k * r + x, b * k * r * .78 + .12, d * k * r + z); f.set('#cfc7b6').multiplyScalar(far ? .8 : .72 + .28 * smooth(-.5, .5, v)).toArray(c, i * 3); }
      g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); L.push(g); } return Reef.join(L);
  },
  // sea fan: one flat net of ribs, gently cupped
  fan(far) {
    const L = [], lo = col('#8a7f76'), hi = col('#e9dfd6'); let id = 0; const at = (x, y, r) => [x, y, Math.sin(x * 1.9) * .14 + .1 * y * y, r];
    const rib = (x, y, a, len, r, d) => { const s = ++id, n = far ? 2 : 4, p = [at(x, y, r)]; for (let i = 1; i <= n; i++) { a += (hash2(s, i) - .5) * .3 - a * .05; x += Math.sin(a) * len / n; y += Math.cos(a) * len / n; p.push(at(x, y, r * (1 - i / n * .35))); if (d < (far ? 2 : 4) && i >= (d ? 1 : 2)) rib(x, y, a + (i & 1 ? 1 : -1) * (.5 + .35 * hash2(s, i + 9)), len * (.6 + .12 * hash2(i, s)), r * .62, d + 1); } this.limb(L, p, 3, lo, d > 1 ? hi : lo.clone().lerp(hi, .4), false); };
    for (const a of [-.9, -.3, .25, .8]) rib(0, 0, a, .78, far ? .03 : .021, far ? 1 : 2); return Reef.join(L);
  },
  // tube sponges: open chimneys with thick rolled lips
  tubes(far) {
    const L = [], lo = col('#9b9184'), hi = col('#efe7d8'), dark = col('#1d1815'); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .17 + .2 * (i % 3) / 2 : 0, h = .55 + .5 * hash2(i, 3), w = .085 + .05 * hash2(i, 8), x = Math.sin(a) * r, z = Math.cos(a) * r, lean = .3 * r, S = far ? 5 : 14, p = []; const n = far ? 2 : 6; for (let k = 0; k <= n; k++) { const u = k / n; p.push([x + Math.sin(a) * lean * u * 1.6, u * h, z + Math.cos(a) * lean * u * 1.6, w * (.72 + .3 * u + .08 * Math.sin(u * 9 + i))]); }
      const e = p[n]; this.limb(L, p, S, lo, hi, false); this.limb(L, [[...e], [e[0], e[1] + w * .16, e[2], w * .9], [e[0], e[1] + w * .1, e[2], w * .66], [e[0], e[1] - w * 1.8, e[2], w * .5]], S, hi, dark); } return Reef.join(L);
  },
  kinds() { return [this.stag, this.brain, this.fan, this.tubes].map(f => { const g = f.call(this, false); g.userData.far = f.call(this, true); return g; }); },
  // swap the shapes of a batch on the outer sea bed as you come and go
  swap(M, d) { const g = M.userData.reef; if (!g) return; const w = d < (Phone.on ? NEAR_PHONE : NEAR_REEF) ? g : g.userData.far; if (M.geometry !== w) M.geometry = w; },
  // All corals of one kind in the city are two draws: the near ones, and the far ones that are in view.
  // The lists are packed again every frame, which costs less than a draw for every patch of sea bed
  beds: [],
  plant(scene, geo, mat, list, place) { // place(mesh, entry, i) sets the matrix and colour
    const all = new THREE.InstancedMesh(geo, mat, list.length), n = list.length, at = new Float32Array(n * 4); list.forEach((e, i) => { place(all, e, i); const m = all.instanceMatrix.array, o = i * 16; at.set([m[o + 12], m[o + 13], m[o + 14], Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * 1.6], i * 4); });
    const mk = (g, near) => { const M = new THREE.InstancedMesh(g, mat, n); M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.instanceColor.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.count = 0; M.userData = { nocast: !near, packed: true }; scene.add(M); return M; };
    this.beds.push({ n, at, m: all.instanceMatrix.array, c: all.instanceColor.array, near: mk(geo, true), far: mk(geo.userData.far, false) });
  },
  _f: new THREE.Frustum(), _m: new THREE.Matrix4(), _last: new THREE.Vector3(1e9, 0, 0),
  update(camera) {
    const p = camera.position, F = this._f.setFromProjectionMatrix(this._m.multiplyMatrices(camera.projectionMatrix, this._m.copy(camera.matrixWorld).invert())).planes, edge = Phone.on ? NEAR_PHONE : NEAR_REEF, lim = Math.min(Lean.reach(), 1150), moved = this._last.distanceTo(p) > 4; if (moved) this._last.copy(p);
    for (const b of this.beds) {
      const { at, m, c, near, far } = b, N = near.instanceMatrix.array, Q = far.instanceMatrix.array; let k = 0, l = 0;
      for (let i = 0; i < b.n; i++) { const o = i * 4, x = at[o], y = at[o + 1], z = at[o + 2], r = at[o + 3], d = Math.hypot(x - this._last.x, y - this._last.y, z - this._last.z);
        if (d < edge) { if (moved) { for (let e = 0; e < 16; e++) N[k * 16 + e] = m[i * 16 + e]; for (let e = 0; e < 3; e++) near.instanceColor.array[k * 3 + e] = c[i * 3 + e]; k++; } continue; }
        if (d > lim + r) continue; let out = false; for (let e = 0; e < 6; e++) { const q = F[e].normal; if (q.x * x + q.y * y + q.z * z + F[e].constant < -r) { out = true; break; } } if (out) continue;
        for (let e = 0; e < 16; e++) Q[l * 16 + e] = m[i * 16 + e]; for (let e = 0; e < 3; e++) far.instanceColor.array[l * 3 + e] = c[i * 3 + e]; l++; }
      for (const [M, n, on] of [[near, k, moved], [far, l, true]]) if (on) { M.count = n; M.visible = n > 0; for (const a of [M.instanceMatrix, M.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
    }
  },
};
