// ---------------------------------------------------------------------------
// solids.js: what you see is what stops you.
//
// Scenery: put() in world.js hands every piece it draws to Solids.piece(). Anything big enough
// to bump into becomes solid in the shape it is drawn: a leaning box, a tapered pole, a ball, a
// pitched roof. So new buildings need no extra work. Pass { pass: 1 } for something to swim
// through, or { solid: 1 } to keep the plain upright box or cylinder from pBox() and pCyl().
// Pieces wait in a queue until the place they belong to is finished, because most trim sits on a
// wall that is already solid, and those are left out.
//
// Creatures and vehicles: Bodies, at the end. Each is a line with a thickness, from tail to nose.
// Ghosts, souls, kelp, grass and glowing rings stay open on purpose.
// ---------------------------------------------------------------------------
const Solids = {
  wait: [],
  // one drawn piece: geometry, where it is, and the options given to put()
  piece(g, m, o) {
    if (o.pass || o.solid) return; const E = m.elements, sx = Math.hypot(E[0], E[1], E[2]), sy = Math.hypot(E[4], E[5], E[6]), sz = Math.hypot(E[8], E[9], E[10]); let k, hx = sx, hy = sy, hz = sz, top = 1;
    if (g === UNIT.box) { k = 'box'; hx /= 2; hy /= 2; hz /= 2; }
    else if (g === UNIT.gable) { k = 'roof'; hx /= 2; hy /= 2; hz /= 2; }
    else if (g.solid?.cyl) { const c = g.solid.cyl; if (c.open) return; k = 'cyl'; hy *= g.solid.y ?? .5; top = c.top; const r = Math.max(1, top) * (g.solid.x ?? 1); if (c.seg < 7) { hx *= .9; hz *= .9; } hx *= r; hz *= r; if (top > 1) { k = 'cup'; top = 1 / top; } }
    else if (g.solid) { k = g.solid.k; hx *= g.solid.x; hy *= g.solid.y; hz *= g.solid.z; }
    else return;
    const [a, b, c] = [hx, hy, hz].sort((p, q) => p - q); if (c < .7 || b < .22 || a < .02) return; // wires, studs and paint
    const F = E.slice(), up = g.solid?.up; if (up) for (let i = 0; i < 3; i++) F[12 + i] += E[4 + i] * up; // some are placed by their foot
    this.wait.push({ k, hx, hy, hz, top, thin: b < .55, E: F, lift: LIFT, size: hx * hy * hz });
  },
  // work out which waiting pieces add something, biggest first
  flush() {
    const L = this.wait; if (!L.length) return; this.wait = []; L.sort((a, b) => b.size - a.size);
    for (const s of L) { const c = this.shape(s.k, s.E, s.hx, s.hy, s.hz, s.top, s.lift); if (c.y1 < groundAt(c.cx, c.cz) + .5 || this.covered(c)) continue; c.thin = s.thin; addCol(c); }
  },
  // a solid from a matrix and half sizes. Upright boxes use the cheaper plain kind
  shape(k, E, hx, hy, hz, top = 1, lift = 0) {
    const n = i => 1 / (Math.hypot(E[i], E[i + 1], E[i + 2]) || 1), a = n(0), b = n(4), d = n(8), cx = E[12], cy = E[13] + lift, cz = E[14];
    const A = [E[0] * a, E[1] * a, E[2] * a, E[4] * b, E[5] * b, E[6] * b, E[8] * d, E[9] * d, E[10] * d], x = Math.abs(A[0]) * hx + Math.abs(A[3]) * hy + Math.abs(A[6]) * hz, y = Math.abs(A[1]) * hx + Math.abs(A[4]) * hy + Math.abs(A[7]) * hz, z = Math.abs(A[2]) * hx + Math.abs(A[5]) * hy + Math.abs(A[8]) * hz;
    const c = { x0: cx - x, x1: cx + x, y0: cy - y, y1: cy + y, z0: cz - z, z1: cz + z, cx, cy, cz }; if (k === 'box' && Math.abs(A[4]) > .9999 && Math.max(Math.abs(A[0]), Math.abs(A[2])) > .9999) return c;
    c.k = k; c.A = A; c.hx = hx; c.hy = hy; c.hz = hz; c.top = top; return c;
  },
  ball(x, y, z, hx, hy, hz) { const c = this.shape('ball', [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z], hx, hy, hz); c.reef = 1; addCol(c); }, // reef: part of the sea bed or a creature, not built
  rock(x, z, s) { if (s > 1.2) this.ball(x, groundAt(x, z), z, s * .95, s * .82, s * .95); }, // the boulders turn, so they are as wide one way as the other
  // staghorn, brain coral, sea fan, tube sponge. tall stretches the desert ones
  coral(kind, x, z, s, tall = 1) { if (s < 1.6) return; const y = groundAt(x, z); if (kind === 2) this.box(mat(x, y, z, 0, x * 7, 0), -.1 * s, .7 * s, .1 * s, 1.9 * s, 1.5 * s, .25 * s); else addCol({ reef: 1, ...this.shape('dome', [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y + [.5, .3, 0, .42][kind] * s * tall, z], s * [.5, .7, 0, .5][kind], s * [.5, .3, 0, .42][kind] * tall, s * [.5, .7, 0, .5][kind]) }); },
  box(m, x, y, z, w, h, d) { const c = this.shape('box', m.clone().multiply(mat(x, y, z)).elements, w / 2 * (this.s = m.getMaxScaleOnAxis()), h / 2 * this.s, d / 2 * this.s); c.thin = Math.max(Math.min(w, h), Math.min(h, d), Math.min(w, d)) < 1.1; addCol(c); },
  // a hoop standing in the plane of m: n straight pieces, t thick and d deep
  ring(m, r, t, d, n) { for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; addCol(this.shape('box', m.clone().multiply(mat(Math.sin(a) * r, Math.cos(a) * r, 0, 0, 0, -a)).elements, r * Math.tan(Math.PI / n) + t / 2, t / 2, d / 2)); } },
  // is this piece already inside, or hugging, things that are solid?
  covered(c) {
    const p = this._p, A = c.A, X = c.k ? c.hx : (c.x1 - c.x0) / 2, Y = c.k ? c.hy : (c.y1 - c.y0) / 2, Z = c.k ? c.hz : (c.z1 - c.z0) / 2, q = c.k && c.k !== 'box' ? .68 : .95;
    for (const [i, j, k] of this.probe) { const e = Math.abs(i) + Math.abs(j) + Math.abs(k) > 1 ? q : 1, x = i * X * e, y = j * Y * (c.k === 'ball' ? e : 1), z = k * Z * e; if (A) p.set(c.cx + A[0] * x + A[3] * y + A[6] * z, c.cy + A[1] * x + A[4] * y + A[7] * z, c.cz + A[2] * x + A[5] * y + A[8] * z); else p.set(c.cx + x, c.cy + y, c.cz + z); if (p.y > groundAt(p.x, p.z) && !this.at(p, .9)) return false; }
    return true;
  },
  _p: V(), _q: V(), probe: [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => [-1, 0, 1].map(k => [i, j, k]))).filter(p => p.some(v => v)).sort((a, b) => Math.hypot(...b) - Math.hypot(...a)),
  // does a ball at p touch anything solid? Looks without moving it
  at(p, r) { const L = GRID.get(cellKey(Math.floor(p.x / CS), Math.floor(p.z / CS))); if (L) for (const c of L) if (p.x + r > c.x0 && p.x - r < c.x1 && p.z + r > c.z0 && p.z - r < c.z1 && p.y + r > c.y0 && p.y - r < c.y1 && this.hit(c, p, r, null)) return true; return false; },

  // push a ball out of one solid. Returns false when they do not touch, and fills n with the way out
  hit(c, p, r, n) {
    const A = c.A, k = c.k; if (!k) { // upright box or cylinder: only used to look, collide() moves things
      if (c.blob) { const q = this._q.copy(p); return !!this.old(c, q, r); } if (c.r) return Math.hypot(p.x - c.cx, p.z - c.cz) < c.r + r; const x = p.x - clamp(p.x, c.x0, c.x1), y = p.y - clamp(p.y, c.y0, c.y1), z = p.z - clamp(p.z, c.z0, c.z1); return x * x + y * y + z * z < r * r;
    }
    const dx = p.x - c.cx, dy = p.y - c.cy, dz = p.z - c.cz, x = dx * A[0] + dy * A[1] + dz * A[2], z = dx * A[6] + dy * A[7] + dz * A[8]; let y = dx * A[3] + dy * A[4] + dz * A[5]; const X = c.hx, Y = c.hy, Z = c.hz; let nx = 0, ny = 0, nz = 0, push = 0;
    if (Math.abs(x) > X + r || Math.abs(y) > Y + r || Math.abs(z) > Z + r) return false;
    if (k === 'box') {
      const ex = x - clamp(x, -X, X), ey = y - clamp(y, -Y, Y), ez = z - clamp(z, -Z, Z), d = Math.hypot(ex, ey, ez); if (d >= r) return false;
      if (d > 1e-4) { nx = ex / d; ny = ey / d; nz = ez / d; push = r - d; }
      else { const a = X - Math.abs(x), b = Y - Math.abs(y), e = Z - Math.abs(z); if (a <= b && a <= e) { nx = Math.sign(x) || 1; push = a + r; } else if (b <= e) { ny = Math.sign(y) || 1; push = b + r; } else { nz = Math.sign(z) || 1; push = e + r; } }
    } else if (k === 'ball' || k === 'dome') {
      if (k === 'dome') { y += Y; if (y < 0) { const q = Math.hypot(x / X, z / Z), f = q > 1 ? 1 / q : 1, ex = x - x * f, ez = z - z * f, d = Math.hypot(ex, y, ez); if (d >= r || !d) return false; nx = ex / d; ny = y / d; nz = ez / d; push = r - d; } }
      if (!push) { const H = k === 'dome' ? Y * 2 : Y, d = Math.hypot(x / (X + r), y / (H + r), z / (Z + r)); if (d >= 1) return false; const gx = x / (X * X), gy = y / (H * H), gz = z / (Z * Z), g = Math.hypot(gx, gy, gz); if (g < 1e-6) { ny = 1; push = H + r; } else { nx = gx / g; ny = gy / g; nz = gz / g; push = (1 - d) * Math.hypot(x, y, z) / Math.max(d, .05); push = Math.min(push, Math.max(X, H, Z) + r); } }
    } else if (k === 'roof') { // a prism with its ridge along z
      const l = Math.hypot(2 * Y, X), ax = 2 * Y / l, ay = X / l, D = [[Math.abs(x) * ax + (y - Y) * ay, (Math.sign(x) || 1) * ax, ay, 0], [-Y - y, 0, -1, 0], [Math.abs(z) - Z, 0, 0, Math.sign(z) || 1]]; let b = D[0]; for (const e of D) if (e[0] > b[0]) b = e; if (b[0] >= r) return false; push = r - b[0]; nx = b[1]; ny = b[2]; nz = b[3];
    } else { // round, and narrower towards one end
      const t = clamp((y + Y) / (2 * Y || 1), 0, 1), f = Math.max(.02, k === 'cup' ? lerp(c.top, 1, t) : lerp(1, c.top, t)), q = Math.hypot(x / (X * f), z / (Z * f)), h = Math.hypot(x, z), rad = q > 1e-4 ? h / q : Math.min(X, Z) * f, side = h - rad, cap = Math.abs(y) - Y;
      if (side > 0) { const e = Math.max(cap, 0), d = Math.hypot(side, e); if (d >= r) return false; nx = x / h * side / d; nz = z / h * side / d; ny = Math.sign(y) * e / d; push = r - d; }
      else if (cap > side) { if (cap >= r) return false; ny = Math.sign(y) || 1; push = r - cap; } else { if (h > 1e-4) { nx = x / h; nz = z / h; } else nx = 1; push = r - side; }
    }
    if (n) { n.set(nx * A[0] + ny * A[3] + nz * A[6], nx * A[1] + ny * A[4] + nz * A[7], nx * A[2] + ny * A[5] + nz * A[8]); p.addScaledVector(n, push); } return true;
  },
  old(c, p, r) { const x = p.x - c.cx, z = p.z - c.cz, s = x * -.687 + z * .726, w = x * .726 + z * .687, [a, b, e] = c.blob; return Math.hypot(s / (a + r), (p.y - c.cy) / (b + r), w / (e + r)) < 1; },

  // where a line first meets a solid, as 0..1, or 2 when it misses
  ray(c, a, dx, dy, dz) {
    const A = c.A, X = c.hx, Y = c.hy, Z = c.hz, ox = a.x - c.cx, oy = a.y - c.cy, oz = a.z - c.cz, x = ox * A[0] + oy * A[1] + oz * A[2], y = ox * A[3] + oy * A[4] + oz * A[5], z = ox * A[6] + oy * A[7] + oz * A[8], u = dx * A[0] + dy * A[1] + dz * A[2], v = dx * A[3] + dy * A[4] + dz * A[5], w = dx * A[6] + dy * A[7] + dz * A[8]; let t0 = 0, t1 = 1;
    const cut = (n, d) => { if (Math.abs(d) < 1e-9) return n <= 0; const t = -n / d; if (d < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t; return t0 < t1; }, round = (px, py, pz, qx, qy, qz) => { const a2 = qx * qx + qy * qy + qz * qz, b2 = px * qx + py * qy + pz * qz, c2 = px * px + py * py + pz * pz - 1, D = b2 * b2 - a2 * c2; if (a2 < 1e-9) return c2 < 0; if (D < 0) return false; const s = Math.sqrt(D); t0 = Math.max(t0, (-b2 - s) / a2); t1 = Math.min(t1, (-b2 + s) / a2); return t0 < t1; };
    if (c.k === 'ball') return round(x / X, y / Y, z / Z, u / X, v / Y, w / Z) ? t0 : 2; if (!cut(y - Y, v) || !cut(-Y - y, -v)) return 2;
    if (c.k === 'dome') return round(x / X, (y + Y) / (2 * Y), z / Z, u / X, v / (2 * Y), w / Z) ? t0 : 2; if (c.k === 'cyl' || c.k === 'cup') { const f = (1 + c.top) / 2; return round(x / X / f, 0, z / Z / f, u / X / f, 0, w / Z / f) ? t0 : 2; }
    if (!cut(z - Z, w) || !cut(-Z - z, -w)) return 2; if (c.k === 'box') return cut(x - X, u) && cut(-X - x, -u) ? t0 : 2; return cut(x * 2 * Y + (y - Y) * X, u * 2 * Y + v * X) && cut(-x * 2 * Y + (y - Y) * X, -u * 2 * Y + v * X) ? t0 : 2;
  },

  // Move the player in short steps, so that no speed carries them through a wall. The body is a
  // ball, with a smaller one at the nose. Returns the way out of whatever was hit, or null.
  _a: V(), _b: V(), _n: V(),
  move(p, vel, dt, r, fwd, reach, nose) {
    const L = vel.length() * dt, n = Math.max(1, Math.ceil(L / (r * .8))), was = this._a; let hit = null;
    for (let i = 0; i < n; i++) {
      was.copy(p); p.addScaledVector(vel, dt / n); let h = collide(p, r); if (h) hit = this._n.copy(h);
      const q = this._b.copy(p).addScaledVector(fwd, reach), x = q.x, y = q.y, z = q.z; h = collide(q, nose); if (h) { hit = this._n.copy(h); p.x += q.x - x; p.y += q.y - y; p.z += q.z - z; collide(p, r); }
      // wedged between two things: stay where there was room
      if (hit && this.at(p, r * .55) && !this.at(was, r * .55)) { p.copy(was); break; }
      if (hit && n > 1) { const k = vel.dot(hit); if (k < 0) break; }
    }
    return hit;
  },
};

// --- creatures, vehicles and people ---------------------------------------------------------------
// give: how much of a shove the other one takes. 0 stands still, 1 gets out of the way.
const Bodies = {
  L: [], n: 0, _f: V(), _p: V(), _q: V(), _e: V(),
  // a line from tail to nose: pos, facing, how far it runs back and forward, thickness
  add(pos, yaw, pitch, back, front, r, give, o = null, up = 0) {
    const e = front > back ? Math.max(-back, front) : 0; if (pos.distanceToSquared(P.pos) > (e + r + 9) ** 2) return;
    const b = this.L[this.n] ??= { f: V(), pos: null }; this.n++; b.pos = pos; dirOf(yaw, pitch, b.f); b.a = back; b.b = front; b.r = r; b.give = give; b.o = o; b.up = up;
  },
  // everyone close enough to touch
  near() {
    this.n = 0; const v = P.veh;
    for (const c of cits) if (c.on) { const m = CITIZENS[c.k].mode; this.add(c.pos, c.yaw, c.pitch, m === 1 ? -2 : -.6, m === 1 ? .8 : .4, 1, .8, c); }
    for (const c of cops) { const t = c.type; this.add(c.pos, c.yaw, c.pitch, t === 'mer' ? -2 : -2.6, t === 'mer' ? .8 : 2, t === 'orca' ? 1.7 : 1.15, .5, c); if (t === 'manta') this.add(c.pos, c.yaw + Math.PI / 2, 0, -4.2, 4.2, 1, .5, c); }
    for (const c of cars) if (c !== v && c.ai !== 'pool') this.car(c);
    for (const m of Gangs.targets()) this.add(m.pos, m.yaw, 0, 0, 0, m.r * .9, .45, m);
    for (const a of Deep.targets()) if (!a.squid) this.add(a.pos, a.yaw, a.pitch, -3 * a.size, 1.4 * a.size, 1.5 * a.size, .2, a);
    if (Deep.root.visible) { for (const p of Squid.parts) this.add(p.pos, 0, 0, 0, 0, p.r * .9, 0); for (const j of Deep.jl) this.add(j.q, 0, 0, 0, 0, j.s * .85, 0, null, -.1 * j.s); Deep.crawl.forEach((c, i) => { for (const k of c.L) this.add(k.p, k.yaw, 0, i ? 0 : -1.2 * k.s, i ? 1.4 * k.s : 1.2 * k.s, (i ? 1.9 : 1) * k.s, 0, null, i ? 2.4 * k.s : 0); }); }
    for (const j of amb.jl) if (j.q) this.add(j.q, 0, 0, 0, 0, j[3] * .85, 0);
    this.add(amb.w.position, amb.w.rotation.y, 0, -22, 19, 4.6, 0); this.add(amb.sailback.position, amb.sailback.rotation.y, 0, -6, 6, 2, 0); this.add(Locker.whale.position, Locker.whale.rotation.y, 0, -15, 13.4, 3.5, 0);
    for (const [o, r, back] of [[War.ham, 1.2, -3.2], [Locker.jones, 1.2, 0], [Yard.mort, 1.9, -1.5], [Yard.bess, 1.1, -3], [CinderJobs.host, 1.55, -4], [SideJobs.cal, 1.6, -4], [SideJobs.courier, 2.1, -2.2]]) if (o.visible) this.add(o.position, o.rotation.y, 0, back, back ? .9 : 0, r, 0);
    if (Market.boss?.visible) { this.add(Market.boss.position, Market.boss.rotation.y, 0, -3, 2, 2.2, 0); for (const f of Market.folk) this.add(f.o.position, f.o.rotation.y, 0, -1, .5, 1.1, 0); }
    for (const s of Arms.shops) for (const up of [-5.5, -1, 3.5]) this.add(s.m.position, s.m.children[0].rotation.y + Math.PI / 2, 0, -4.2 + Math.abs(up + 1) * .5, 4.2 - Math.abs(up + 1) * .5, 3.3, 0, null, up); // the big shell over each weapon shop
    for (const m of Outer.moving) m.bodies?.();
    for (const s of War.swim) this.add(s.pos, 0, 0, 0, 0, .7, 1, s, 1);
    for (const f of War.foes) { const d = f.d; if (f.kind === 'sub') { if (f.dead) this.add(f.pos, f.yaw, -f.group.rotation.x, -4.2, 3.4, 1.8, 0); } else if (f.kind === 'buoy') { if (P.pos.y < SURF) this.add(f.pos, 0, 0, 0, 0, 2.1, 0); } else if (f.dead) for (const y of d.L > 20 ? [-3, 3] : [0]) this.add(f.pos, f.yaw, -f.group.rotation.x, -d.L + d.w, d.L - d.w * 1.5, d.w * .9, 0, null, y); }
  },
  car(c) { const d = c.d, r = Math.max(d.w, d.h) * 1.1 + .15; this.add(c.pos, c.yaw, c.pitch, -d.l + r, d.l - r, r, P.veh ? .5 : 0, c, d.h * .2); },
  // the player's own shape, as [distance ahead, radius]
  self() { const v = P.veh; if (!v) return [[0, 1.3], [1.9, .8]]; const r = v.d.r * .72, e = v.d.l - r; return [[0, r], [e, r], [-e, r]]; },
  // how deep the player is inside a body. Leaves the way out in _e
  touch(b, S = this.self()) {
    let deep = 0; for (const [s, r] of S) { const p = this._p.copy(P.pos).addScaledVector(P.fwd, s).sub(b.pos); p.y -= b.up; const t = clamp(p.dot(b.f), b.a, b.b); p.addScaledVector(b.f, -t); const d = p.length(), q = r + b.r - d; if (q > deep) { deep = q; d > .01 ? this._e.copy(p).divideScalar(d) : this._e.set(0, 1, 0); } } return deep;
  },
  // keep the player out of everyone, and nudge the small ones aside
  update() {
    if (G.mode !== 'play' || Gladys.riding) return; this.near(); const S = this.self(), fast = P.veh && P.vel.lengthSq() > 225; let moved = false;
    for (let i = 0; i < this.n; i++) {
      const b = this.L[i], q = this.touch(b, S); if (!q) continue; const e = this._q.copy(this._e), ram = fast && b.give > 0 && !b.o?.d?.seat, k = ram ? 1 : b.give; // a car at speed still runs people over
      if (k) { b.pos.addScaledVector(e, -q * k); collide(b.pos, Math.min(b.r, 1.2)); } const left = k ? this.touch(b, S) : q; if (left <= 0 || ram) continue;
      P.pos.addScaledVector(k ? this._e : e, left); moved = true; const into = P.vel.dot(e); if (into < 0 && !b.o?.d?.seat) P.vel.addScaledVector(e, -into * (1 - b.give * .6)); else if (into < 0 && !P.veh) P.vel.addScaledVector(e, -into);
    }
    if (moved) collide(P.pos, P.veh ? P.veh.d.r * .8 : 1.45);
  },
};
