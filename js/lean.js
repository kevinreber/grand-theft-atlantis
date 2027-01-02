// ---------------------------------------------------------------------------
// lean.js: less to store and less to draw.
//
//   Lean.pack()    joins equal corners of a baked batch, stores directions in 4
//                  bytes and colours in 8, and sorts its pieces from big to small
//   Lean.squeeze() the same storage for every other model that does not change
//   level of detail: a batch draws only the pieces at least about a pixel wide
//   from where you are, which is just a shorter run of the sorted list
//   hidden batches: the graphics card draws the box round each batch against the
//   finished depth picture. If no pixel passes, the batch sits out the next frames
// ---------------------------------------------------------------------------
const Lean = {
  list: [], px: 1.1, stats: { hidden: 0, asked: 0, saved: 0, drawn: 0, whole: 0 },
  // --- storage
  drop() { this.array = null; }, // once the graphics card has its own copy. Kept out here: written inside pack() it would hold on to all of pack()'s lists
  half(a, n, s = 3) { // colours can be brighter than 1, so they are kept as half floats, 8 bytes each
    const o = new Uint16Array(n * 4), f = new Float32Array(1), u = new Uint32Array(f.buffer); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { f[0] = a[i * s + c]; const b = u[0], e = b >>> 23 & 255; o[i * 4 + c] = f[0] <= 0 || e < 103 ? 0 : e > 142 ? 31743 : e < 113 ? ((b & 8388607 | 8388608) >> 126 - e) : (e - 112 << 10) + ((b & 8388607) + 4096 >> 13); }
    const d = new THREE.InterleavedBuffer(o, 4); d.isFloat16BufferAttribute = true; return new THREE.InterleavedBufferAttribute(d, 3, 0);
  },
  dirs(a, n, s = 3) { const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.round(clamp(a[i * s + c], -1, 1) * 127); return new THREE.BufferAttribute(o, 4, true); },
  squeeze(scene) {
    const seen = new Set(); scene.traverse(o => { const g = o.geometry; if (!g || seen.has(g) || !o.isMesh || g.isInstancedBufferGeometry) return; seen.add(g);
      const { normal: n, color: c, position: p } = g.attributes; if (!p || p.count < 300 || p.usage !== THREE.StaticDrawUsage) return; let old = 0;
      for (const [k, a, f] of [['normal', n, this.dirs], ['color', c, this.half]]) if (a && a.array instanceof Float32Array && a.itemSize === 3 && a.usage === THREE.StaticDrawUsage && !a.version) { old += a.array.byteLength; g.setAttribute(k, f(a.array, a.count)); } this.stats.saved += old / 2; });
  },
  // k = the lists put() fills in world.js. Returns one or more geometries
  pack(k) {
    const n = k.e.length, W = 13, F = new Float32Array(n * W); for (let i = 0, o = 0; i < n; i++) { const t = i * 3; F[o++] = k.p[t]; F[o++] = k.p[t + 1]; F[o++] = k.p[t + 2]; F[o++] = k.n[t]; F[o++] = k.n[t + 1]; F[o++] = k.n[t + 2]; F[o++] = k.c[t]; F[o++] = k.c[t + 1]; F[o++] = k.c[t + 2]; F[o++] = k.w[t]; F[o++] = k.w[t + 1]; F[o++] = k.w[t + 2]; F[o++] = k.e[i]; }
    const U = new Uint32Array(F.buffer), size = 2 ** Math.ceil(Math.log2(n * 1.6 + 16)), tab = new Int32Array(size).fill(-1), ix = new Uint32Array(n); let m = 0; const src = new Uint32Array(n);
    for (let i = 0; i < n; i++) { // equal corners share one number
      const o = i * W; let h = 2166136261; for (let c = 0; c < W; c++) h = Math.imul(h ^ U[o + c], 16777619) ^ h >>> 15; h = (h ^ h >>> 13) & size - 1;
      for (;;) { const j = tab[h]; if (j < 0) { tab[h] = m; src[m] = i; ix[i] = m++; break; } const q = src[j] * W; let c = 0; while (c < W && U[q + c] === U[o + c]) c++; if (c === W) { ix[i] = j; break; } h = h + 1 & size - 1; }
    }
    // pieces: triangles that share corners. A piece is as wide as the second longest side of its box
    const up = new Uint32Array(m).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < n; i += 3) { const a = root(ix[i]); up[root(ix[i + 1])] = a; up[root(ix[i + 2])] = a; }
    const B = new Float32Array(m * 6); for (let i = 0; i < m; i++) { B[i * 6] = B[i * 6 + 1] = B[i * 6 + 2] = 1e9; B[i * 6 + 3] = B[i * 6 + 4] = B[i * 6 + 5] = -1e9; }
    for (let i = 0; i < m; i++) { const r = root(i) * 6, s = src[i] * W; for (let c = 0; c < 3; c++) { const v = F[s + c]; if (v < B[r + c]) B[r + c] = v; if (v > B[r + 3 + c]) B[r + 3 + c] = v; } }
    const T = n / 3, wide = new Float32Array(T), part = new Uint8Array(T), big = T > 40000; let mx = 0, mz = 0; if (big) { for (let i = 0; i < n; i++) { mx += F[i * W]; mz += F[i * W + 2]; } mx /= n; mz /= n; }
    for (let t = 0; t < T; t++) { const r = root(ix[t * 3]) * 6, a = B[r + 3] - B[r], b = B[r + 4] - B[r + 1], c = B[r + 5] - B[r + 2]; wide[t] = a + b + c - Math.max(a, b, c) - Math.min(a, b, c); if (big) part[t] = (B[r] + B[r + 3] > mx * 2 ? 1 : 0) | (B[r + 2] + B[r + 5] > mz * 2 ? 2 : 0); }
    const out = []; for (let q = 0; q < (big ? 4 : 1); q++) {
      const L = []; for (let t = 0; t < T; t++) if (part[t] === q) L.push(t); if (!L.length) continue; L.sort((a, b) => wide[b] - wide[a] || a - b);
      const map = new Int32Array(m).fill(-1), I = new (L.length * 3 > 65535 ? Uint32Array : Uint16Array)(L.length * 3), use = []; let c = 0; for (const t of L) for (let e = 0; e < 3; e++) { const v = ix[t * 3 + e]; if (map[v] < 0) { map[v] = use.length; use.push(v); } I[c++] = map[v]; }
      const N = use.length, pick = (o, s) => { const a = new Float32Array(N * s); for (let i = 0; i < N; i++) { const b = src[use[i]] * W + o; for (let c = 0; c < s; c++) a[i * s + c] = F[b + c]; } return a; }, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pick(0, 3), 3)); g.setAttribute('normal', this.dirs(pick(3, 3), N)); g.setAttribute('color', this.half(pick(6, 3), N)); g.setAttribute('aWin', new THREE.BufferAttribute(pick(9, 3), 3)); g.setAttribute('aEmi', new THREE.BufferAttribute(pick(12, 1), 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
      g.computeBoundingBox(); g.computeBoundingSphere(); const steps = []; for (let w = .05; w < 9; w *= 1.3) { let lo = 0, hi = L.length; while (lo < hi) { const mid = lo + hi >> 1; if (wide[L[mid]] >= w) lo = mid + 1; else hi = mid; } steps.push([w, lo * 3]); } g.userData.steps = steps;
      for (const a of [g.index, ...Object.values(g.attributes)]) { const b = a.data || a; b.onUploadCallback = Lean.drop; }
      out.push(g);
    }
    return out;
  },
  // --- drawing
  add(mesh) { // a batch from pack()
    const g = mesh.geometry, e = { mesh, g, all: g.index.count, hide: false, tested: -99, q: null }, box = g.boundingBox; this.list.push(e);
    const range = k => { let n = e.all; for (const [w, c] of g.userData.steps) { if (w > k) break; n = c; } return n; };
    mesh.onBeforeRender = (r, s, camera) => { g.drawRange.count = e.hide ? 0 : range(box.distanceToPoint(camera.position) * this.k); this.stats.drawn += g.drawRange.count / 3; this.stats.whole += e.all / 3; };
    mesh.onBeforeShadow = () => { g.drawRange.count = range(.35); }; mesh.onAfterShadow = mesh.onAfterRender = () => { g.drawRange.count = e.all; }; return mesh;
  },
  frame(camera, h) { // before the scene is drawn
    this.fog(camera, h); this.k = this.px * 2 * Math.tan(camera.fov * Math.PI / 360) / h; const p = camera.position, S = this.stats, gl = this.gl; S.hidden = 0; S.drawn = S.whole = 0; this.t = (this.t || 0) + 1;
    for (const e of this.list) { if (e.q && gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) { e.hide = !gl.getQueryParameter(e.q, gl.QUERY_RESULT); this.free.push(e.q); e.q = null; } if (e.hide) { if (this.t - e.tested > 8 || !e.mesh.visible || e.g.boundingBox.distanceToPoint(p) < 6) e.hide = false; else S.hidden++; } }
  },
  // Where everything is. three.js works this out for every object in every frame, hidden or not. Here hidden ones
  // wait until they show, and ones that have not moved are left as they are
  move(o, all) {
    if (!o.visible) { o.matrixWorldNeedsUpdate = true; return; }
    if (o.matrixAutoUpdate) { const p = o.position, q = o.quaternion, s = o.scale, w = o._at ??= new Float64Array(10).fill(NaN); if (w[0] !== p.x || w[1] !== p.y || w[2] !== p.z || w[3] !== q._x || w[4] !== q._y || w[5] !== q._z || w[6] !== q._w || w[7] !== s.x || w[8] !== s.y || w[9] !== s.z) { w[0] = p.x; w[1] = p.y; w[2] = p.z; w[3] = q._x; w[4] = q._y; w[5] = q._z; w[6] = q._w; w[7] = s.x; w[8] = s.y; w[9] = s.z; o.updateMatrix(); } }
    if (o.isSkinnedMesh || o.isCamera || o.isLight) { o.updateMatrixWorld(all); return; }
    if (o.matrixWorldNeedsUpdate || all) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; all = true; }
    const c = o.children; for (let i = 0; i < c.length; i++) this.move(c[i], all);
  },
  // leave out whatever the water hides completely, and whatever is smaller than a pixel. Uses layers, because the game switches .visible itself.
  // A quarter of the objects is looked at each frame
  reach() { return Math.min((Phone.on ? 3.3 : 3.9) / OC.oT.value.z, 1900); },
  fog(camera, h) {
    const lim = this.reach(), p = camera.position, px = this.px * .8 * Math.tan(camera.fov * Math.PI / 360) / h, v = this._v ??= V(); const L = this.every; let n = 0;
    for (let i = (this.t || 0) % 4; i < L.length; i += 4) { const o = L[i]; let b = o.isInstancedMesh || o.isSkinnedMesh ? o.boundingSphere : o.geometry.boundingSphere; if (!b) { if (o.isInstancedMesh) continue; if (o.isSkinnedMesh) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); b = o.geometry.boundingSphere; } else { o.geometry.computeBoundingSphere(); b = o.geometry.boundingSphere; } }
      const e = o.matrixWorld.elements, r = b.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])) * (o.isSkinnedMesh ? 1.6 : 1.05), d = v.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(p) - r, out = d > lim + 8 || r < d * px; o.layers.mask = out ? 0 : 1; if (out) n++; }
    this.stats.fogged = n * 4;
  },
  // Groups of animals, rocks and plants: send only the ones in view. The game keeps writing to its own full list
  herds: [], known: new WeakMap(),
  herd(o) {
    const was = this.known.get(o); if (was) { was.seen = this.t; return; } if (o.userData.packed) return; const g = o.geometry, cap = o.instanceMatrix.count, used = g.userData.herds = (g.userData.herds || 0) + 1, own = o.material.userData.ids && used > 1 || Object.entries(g.attributes).some(([k, a]) => k !== 'aId' && a.isInstancedBufferAttribute);
    if (!g.attributes.aId || g.attributes.aId.count < cap) g.setAttribute('aId', new THREE.InstancedBufferAttribute(new Float32Array(cap).map((_, i) => i), 1)); // shaders tell the animals apart by this, and not by gl_InstanceID
    const e = { seen: this.t }; this.known.set(o, e); if (own || cap < 4) return; g.boundingSphere || g.computeBoundingSphere(); const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.herds.push(Object.assign(e, { o, g, ids: !!o.material.userData.ids, tris: (g.index || g.attributes.position).count / 3, id: g.attributes.aId, M: at(cap, 16), I: at(cap, 1), C: null, on: false }));
  },
  pick(camera, h) {
    const F = Reef._f.planes, p = camera.position, lim = this.reach(), px = this.px * .6 * Math.tan(camera.fov * Math.PI / 360) / h, v = this._v ??= V(); let gone = 0;
    for (let q = this.herds.length; q--;) { const e = this.herds[q], { o, g } = e; if (this.t - e.seen > 90 || e.ids && g.userData.herds > 1) { this.herds.splice(q, 1); this.known.delete(o); continue; } const N = o.count; if (!o.visible || !o.layers.mask || N < 2 || N * e.tris < 6000) continue;
      const A = o.instanceMatrix.array, B = e.M.array, c = g.boundingSphere.center, W = o.matrixWorld.elements, still = W[0] === 1 && W[5] === 1 && W[10] === 1 && !W[12] && !W[13] && !W[14], more = o.castShadow ? 30 : 3, col = o.instanceColor; if (col && !e.C) { e.C = new THREE.InstancedBufferAttribute(new Float32Array(col.array.length), 3); e.C.setUsage(THREE.DynamicDrawUsage); } let k = 0, near = 1e9, big = 0;
      for (let i = 0; i < N; i++) { const t = i * 16, a = A[t], b = A[t + 1], d = A[t + 2], a1 = A[t + 4], b1 = A[t + 5], d1 = A[t + 6], a2 = A[t + 8], b2 = A[t + 9], d2 = A[t + 10]; v.set(a * c.x + a1 * c.y + a2 * c.z + A[t + 12], b * c.x + b1 * c.y + b2 * c.z + A[t + 13], d * c.x + d1 * c.y + d2 * c.z + A[t + 14]); let r = g.boundingSphere.radius * Math.sqrt(Math.max(a * a + b * b + d * d, a1 * a1 + b1 * b1 + d1 * d1, a2 * a2 + b2 * b2 + d2 * d2)) * 1.3; if (!still) { v.applyMatrix4(o.matrixWorld); r *= o.matrixWorld.getMaxScaleOnAxis(); }
        const far = v.distanceTo(p); if (r <= far * px || far > lim + r) continue; let out = false; for (let j = 0; j < 6; j++) { const n = F[j].normal; if (n.x * v.x + n.y * v.y + n.z * v.z + F[j].constant < -r - more) { out = true; break; } } if (out) continue; if (far - r < near) near = far - r; if (r > big) big = r;
        for (let j = 0; j < 16; j++) B[k * 16 + j] = A[t + j]; if (col) for (let j = 0; j < 3; j++) e.C.array[k * 3 + j] = col.array[i * 3 + j]; e.I.array[k++] = i; }
      gone += N - k; e.on = true; e.near = near; e.big = big / (g.boundingSphere.radius * 1.3); e.was = [o.instanceMatrix, col, N]; for (const a of [e.M, e.ids && e.I, col && e.C]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(k, 1) * a.itemSize); a.needsUpdate = true; } o.instanceMatrix = e.M; if (col) o.instanceColor = e.C; if (e.ids) g.attributes.aId = e.I; o.count = k; }
    this.stats.out = gone;
  },
  putBack() { for (const e of this.herds) if (e.on) { const { o } = e; [o.instanceMatrix, o.instanceColor, o.count] = e.was; if (e.ids) e.g.attributes.aId = e.id; e.on = false; } },
  every: [], // filled by GFX.shadows()
  free: [], _f: new THREE.Frustum(), _m: new THREE.Matrix4(),
  init(r) {
    const gl = this.gl = r.getContext(); this.r = r; if (!r.capabilities.isWebGL2) return; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = this.prog = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
      uniform mat4 m; uniform vec3 a,b; void main(){ int i=gl_VertexID, k=int[36](0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3)[i]; gl_Position=m*vec4(mix(a,b,vec3(k&1,k>>1&1,k>>2&1)),1.); }`));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision lowp float; layout(location=0) out vec4 a; layout(location=1) out vec4 b; void main(){ a=b=vec4(0.); }`));
    gl.linkProgram(p); this.ok = gl.getProgramParameter(p, gl.LINK_STATUS); this.u = ['m', 'a', 'b'].map(n => gl.getUniformLocation(p, n)); this.vao = gl.createVertexArray();
  },
  ask(camera) { // after the scene is drawn, while its depth is still at hand
    if (!this.ok || this.t % 3) return; const gl = this.gl, m = this._m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this._f.setFromProjectionMatrix(m); const L = this.list.filter(e => !e.q && e.mesh.visible && e.g.boundingBox.distanceToPoint(camera.position) > 8 && this._f.intersectsBox(e.g.boundingBox)); this.stats.asked = L.length; if (!L.length) return;
    gl.useProgram(this.prog); gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.colorMask(false, false, false, false); gl.uniformMatrix4fv(this.u[0], false, m.elements);
    for (const e of L) { const { min: a, max: b } = e.g.boundingBox, q = e.q = this.free.pop() || gl.createQuery(); gl.uniform3f(this.u[1], a.x - 1, a.y - 1, a.z - 1); gl.uniform3f(this.u[2], b.x + 1, b.y + 1, b.z + 1); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q); gl.drawArrays(gl.TRIANGLES, 0, 36); gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); e.tested = this.t; }
    gl.depthMask(true); gl.colorMask(true, true, true, true); this.r.resetState();
  },
};
