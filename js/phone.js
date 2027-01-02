// ---------------------------------------------------------------------------
// phone.js: what runs differently on a touch screen, at Auto, Medium and Low.
//
//   simpler shapes  every detailed model gets up to six coarser lists of triangles.
//                   Corners closer together than about a pixel of the picture become
//                   one corner, so what is far away keeps its outline and its colours
//                   but costs a fraction. They share the model's own corners, so
//                   animation works as before. Worked out in the background (a Worker)
//   frame rate      hz is how often this screen shows a new picture. iPhones in Low
//                   Power Mode show 30 a second whatever the game does, and that
//                   must not count as being slow (see the loop in main.js)
//
// Add ?fps to the address to see the speed on the screen, on any device.
// ---------------------------------------------------------------------------
const Phone = {
  on: false, px: 1.2, least: 400, herd: 90, shapes: new WeakMap(), jobs: new Map(), id: 0, hz: 60, stats: { models: 0, before: 0, after: 0 },
  // runs inside the worker, so it can use nothing from outside
  work() {
    onmessage = ({ data: { id, p, ix, r } }) => {
      const n = p.length / 3, T = (ix ? ix.length : n) / 3, out = [], size = 2 ** Math.ceil(Math.log2(n * 1.6 + 16)), tab = new Int32Array(size), same = new Uint32Array(n), Q = new Int32Array(n * 3); let last = T;
      for (const k of [320, 130, 52, 21, 8, 3]) {
        const c = r / k, far = (c * 5) ** 2, L = new Uint32Array(T * 3); let m = 0; tab.fill(-1); for (let i = 0; i < n * 3; i++) Q[i] = Math.floor(p[i] / c);
        for (let i = 0; i < n; i++) { const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & size - 1; for (;;) { const j = tab[h]; if (j < 0) { tab[h] = same[i] = i; break; } if (Q[j * 3] === x && Q[j * 3 + 1] === y && Q[j * 3 + 2] === z) { same[i] = j; break; } h = h + 1 & size - 1; } }
        const gap = (a, b) => { const x = p[a * 3] - p[b * 3], y = p[a * 3 + 1] - p[b * 3 + 1], z = p[a * 3 + 2] - p[b * 3 + 2]; return x * x + y * y + z * z; };
        for (let t = 0; t < T; t++) { let a = t * 3, b = a + 1, d = a + 2; if (ix) { a = ix[a]; b = ix[b]; d = ix[d]; }
          if (gap(a, b) < far && gap(b, d) < far && gap(d, a) < far) { a = same[a]; b = same[b]; d = same[d]; if (a === b || b === d || d === a) continue; } // big flat pieces keep their own corners, and so their shading
          L[m++] = a; L[m++] = b; L[m++] = d; }
        if (m / 3 > last * .75) continue; last = m / 3; out.push([c, n > 65535 ? L.slice(0, m) : Uint16Array.from(L.subarray(0, m))]);
      }
      postMessage({ id, out }, out.map(o => o[1].buffer));
    };
  },
  init(r) {
    if (!TOUCH || !r.capabilities.isWebGL2) return;
    try { this.worker = new Worker(URL.createObjectURL(new Blob([`(${this.work.toString().replace('work', 'function work')})()`]))); } catch { return; }
    this.worker.onmessage = ({ data: { id, out } }) => { const g = this.jobs.get(id); this.jobs.delete(id); if (g) this.shapes.set(g, out.map(([c, a]) => [c, new THREE.BufferAttribute(a, 1)])); };
    const draw = r.renderBufferDirect; r.renderBufferDirect = (camera, scene, g, m, o, group) => {
      const a = this.on && o.isMesh && !group && g.drawRange.count === Infinity ? this.pick(g, o, camera) : null; if (!a) return draw.call(r, camera, scene, g, m, o, group);
      const own = g.index; g.index = a; draw.call(r, camera, scene, g, m, o, group); g.index = own;
    };
  },
  // the coarsest list of triangles that still looks the same from here, or null for the full model
  pick(g, o, camera) {
    if (o.isSkinnedMesh) return null; /* bones stretch and bend, so corners that are close at rest may not stay close */ const all = (g.index || g.attributes.position).count / 3, L = this.shapes.get(g); if (all < (o.isInstancedMesh ? this.herd : this.least)) return null; if (!L) { if (L === undefined) this.ask(g); return null; } if (!L.length) return null;
    const e = o.matrixWorld.elements, s = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
    let d, k = s; if (o.isInstancedMesh) { const h = Lean.known.get(o) || this.near(o); if (!h.on && !(h.look > this.t)) this.near(o, h); d = h.near; k = h.big; } else {
      if (!o.frustumCulled && (!g.boundingSphere || g.boundingSphere.radius * s > 25)) return null; // monsters laid out by their shader: the box does not say where they are
      g.boundingBox || g.computeBoundingBox(); d = g.boundingBox.distanceToPoint((this._v ??= V()).copy(G.cam.pos).applyMatrix4((this._m ??= new THREE.Matrix4()).copy(o.matrixWorld).invert())) * s; }
    let c = Math.max(d, .5) * Lean.k / Lean.px * this.px; if (camera.isOrthographicCamera) c = Math.max(c * 1.5, .15); c /= k; let a = null; for (const [q, i] of L) if (q <= c) a = i; return a;
  },
  // groups Lean.pick() leaves alone: look for the nearest one now and then
  near(o, e = {}) {
    const A = o.instanceMatrix.array, c = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere), v = this._v ??= V(), w = o.matrixWorld.getMaxScaleOnAxis(); let near = 1e9, big = 0;
    for (let i = 0; i < o.count; i++) { const t = i * 16, s = Math.sqrt(Math.max(A[t] * A[t] + A[t + 1] * A[t + 1] + A[t + 2] * A[t + 2], A[t + 4] * A[t + 4] + A[t + 5] * A[t + 5] + A[t + 6] * A[t + 6], A[t + 8] * A[t + 8] + A[t + 9] * A[t + 9] + A[t + 10] * A[t + 10])) * w; const d = v.set(A[t + 12], A[t + 13], A[t + 14]).applyMatrix4(o.matrixWorld).distanceTo(G.cam.pos) - (c.center.length() + c.radius) * s; if (d < near) near = d; if (s > big) big = s; }
    e.near = near - 4; e.big = big || 1; e.look = this.t + 10; return e;
  },
  t: 0,
  ask(g) {
    const p = g.attributes.position; if (this.jobs.size > 7) return; if (!p.array || p.isInterleavedBufferAttribute || p.itemSize !== 3 || p.usage !== THREE.StaticDrawUsage || p.version > 2 || g.morphAttributes.position || g.index && !g.index.array) { this.shapes.set(g, null); return; }
    g.boundingSphere || g.computeBoundingSphere(); const id = ++this.id, a = new Float32Array(p.array), ix = g.index ? g.index.array.slice() : null; this.jobs.set(id, g); this.worker.postMessage({ id, p: a, ix, r: g.boundingSphere.radius }, ix ? [a.buffer, ix.buffer] : [a.buffer]);
  },
  // how often does this screen show a picture? Asked before the game starts to load, while nothing else is going on
  clock() { return new Promise(done => { const t = []; const f = now => { t.push(now); if (t.length < 14) return requestAnimationFrame(f); const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); this.hz = 1000 / Math.max(d[6], 1); done(); }; requestAnimationFrame(f); setTimeout(done, 1200); }); },
  get slow() { return Math.max(.024, 1.35 / this.hz); }, // seconds a frame may take
  // ?fps
  show(raw) {
    if (this.box === undefined) { this.box = null; if (new URLSearchParams(location.search).has('fps')) { this.box = document.createElement('div'); this.box.style.cssText = 'position:fixed;left:50%;top:max(4px,env(safe-area-inset-top));transform:translateX(-50%);z-index:99;font:12px monospace;color:#fff;background:#000a;padding:2px 6px;pointer-events:none;white-space:nowrap'; document.body.append(this.box); this.n = this.sum = this.worst = 0; } }
    if (!this.box) return; this.n++; this.sum += raw; this.worst = Math.max(this.worst, raw); if (this.sum < 1) return;
    this.box.textContent = `${Math.round(this.n / this.sum)} fps, longest ${Math.round(this.worst * 1000)} ms, screen ${Math.round(this.hz)}, ${['low', 'medium', 'high', 'ultra'][GFX.tier]} ${GFX.main?.width}x${GFX.main?.height}, ${Math.round(renderer.domElement.width)} wide`; this.n = this.sum = this.worst = 0;
  },
};
