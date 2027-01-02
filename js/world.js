// ---------------------------------------------------------------------------
// world.js: terrain, city, districts, plants, collisions
// ---------------------------------------------------------------------------

// --- height map ---------------------------------------------------------------
const TR = [860, 300, 330, 860];               // the trench runs along this line
const segDist = (x, z, a) => { const dx = a[2] - a[0], dz = a[3] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const rectD = (x, z, x0, z0, x1, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
// gaps in the hills round Atlantis: west towards the desert and San Fransquidsco, north towards the ice, east towards New Orca
const pass = (x, z) => Math.max(x > 600 ? 1 - smooth(50, 115, Math.abs(z + 335 + (noise(x * .02, 11) - .5) * 30)) : 0, x < -600 ? 1 - smooth(50, 125, Math.abs(z - 75 + (noise(x * .02, 3) - .5) * 40)) : 0, z < -600 ? 1 - smooth(45, 105, Math.abs(x - 96 + (noise(z * .02, 7) - .5) * 30)) : 0);
const rimLift = (x, z) => 95 + noise(x * .02, z * .02) * 50;
const TEMPLE = { x: 0, z: -640 }, VOLC = { x: -610, z: -600 }, CINDER = { x: -2390, z: -2010 }; // CINDER is the lava field where Barnaclysm walks
function rawHeight(x, z) {
  const flat = Math.min(rectD(x, z, -CITY - 14, -CITY - 14, CITY + 14, CITY + 14), rectD(x, z, CITY, -210, 670, 210));
  const m = smooth(4, 110, flat);
  let h = (fbm(x * .011 + 40, z * .011 + 9) * 46 - 8) * m;
  const tr = segDist(x, z, TR) + (noise(x * .03, z * .03) - .5) * 26;
  h -= 135 * (1 - smooth(18, 105, tr)) * m;
  const td = Math.hypot(x - TEMPLE.x, z - TEMPLE.z); h = lerp(h, 34, 1 - smooth(95, 175, td));
  const vd = Math.hypot(x - VOLC.x, z - VOLC.z) + (noise(x * .04, z * .04) - .5) * 14;
  if (vd < 210) h += vd < 26 ? 82 : 112 * Math.pow(1 - vd / 210, 1.25);
  const r = Math.max(Math.abs(x), Math.abs(z)) + (noise(x * .012, z * .012) - .5) * 70;
  h += smooth(770, 930, r) * rimLift(x, z) * (1 - .9 * pass(x, z));
  return h;
}
const GN = 300, GS = HALF * 2 / GN, HM = new Float32Array((GN + 1) * (GN + 1));
for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) HM[j * (GN + 1) + i] = rawHeight(i * GS - HALF, j * GS - HALF);
let outerGround = null; // the ground beyond this square, set by outer.js
function groundAt(x, z) {
  if (outerGround && (x < -HALF || z < -HALF || x > HALF)) return outerGround(x, z);
  const fx = clamp((x + HALF) / GS, 0, GN - .001), fz = clamp((z + HALF) / GS, 0, GN - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * (GN + 1) + i;
  return lerp(lerp(HM[o], HM[o + 1], u), lerp(HM[o + GN + 1], HM[o + GN + 2], u), v);
}

// --- districts ----------------------------------------------------------------
const DISTRICTS = [
  ['Midnight Trench', (x, z) => segDist(x, z, TR) < 115 && x + z > 700],
  ['Rust Harbor', (x, z) => x > CITY + 12 && Math.abs(z) < 260],
  ['Mount Barnacle', (x, z) => Math.hypot(x - VOLC.x, z - VOLC.z) < 230],
  ['Temple of Poseidon', (x, z) => Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 190],
  ['Poseidon Plaza', (x, z) => x > -84 && x < 0 && z > -84 && z < 0],
  ['Downtown Atlantis', (x, z) => Math.abs(x) < 174 && Math.abs(z) < 174],
  ['The Neon Strip', (x, z) => Math.abs(x) < CITY + 12 && z > 252 && z < CITY + 12],
  ['Pearl Heights', (x, z) => x < -168 && x > -CITY - 12 && Math.abs(z) < CITY + 12],
  ['Little Lagoon', (x, z) => Math.abs(x) < CITY + 12 && z < -168 && z > -CITY - 12],
  ['Eastfin', (x, z) => Math.abs(x) < CITY + 12 && Math.abs(z) < CITY + 12],
  ['Smugglers Kelp', (x, z) => z > CITY && x > -330],
  ['The Ship Graveyard', (x, z) => x > 285 && x < 800 && z < -488 && z > -810],
  ['Shipwreck Shallows', (x, z) => x > CITY && z < -200],
  ['Coral Gables', (x, z) => x < -330 && z > 200],
  ['The Open Blue', () => true],
];
const districtAt = (x, z) => DISTRICTS.find(d => d[1](x, z))[0];

// --- collision grid -------------------------------------------------------------
const CS = 42, GRID = new Map(), ALLCOL = [];
const cellKey = (i, j) => (i + 500) * 1000 + j + 500;
function addCol(c) { ALLCOL.push(c); for (let i = Math.floor(c.x0 / CS); i <= Math.floor(c.x1 / CS); i++) for (let j = Math.floor(c.z0 / CS); j <= Math.floor(c.z1 / CS); j++) { const k = cellKey(i, j); GRID.has(k) ? GRID.get(k).push(c) : GRID.set(k, [c]); } }
let LIFT = 0; // raises whatever is being built, so the same building fits on a flat street or a hillside
const colBox = (x, z, w, d, y0, y1) => addCol({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y0 + LIFT, y1: y1 + LIFT });
const colCyl = (x, z, r, y0, y1) => addCol({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: y0 + LIFT, y1: y1 + LIFT, r, cx: x, cz: z });
const _n = V(), _m = V();
// push a sphere out of everything solid. Returns the strongest contact normal, or null.
function collide(p, r) {
  let hit = null;
  const i0 = Math.floor((p.x - r) / CS), i1 = Math.floor((p.x + r) / CS), j0 = Math.floor((p.z - r) / CS), j1 = Math.floor((p.z + r) / CS);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const L = GRID.get(cellKey(i, j)); if (!L) continue;
    for (const c of L) {
      if (p.y + r < c.y0 || p.y - r > c.y1 || p.x + r < c.x0 || p.x - r > c.x1 || p.z + r < c.z0 || p.z - r > c.z1) continue;
      if (c.k) { if (Solids.hit(c, p, r, _m)) hit = _n.copy(_m); } // leaning, tapered and round shapes, see solids.js
      else if (c.blob) { // a stretched ball lying along the trench: part of the Kraken
        const x = p.x - c.cx, z = p.z - c.cz, y = p.y - c.cy, s = x * -.687 + z * .726, w = x * .726 + z * .687, [a, b, e] = c.blob, d = Math.hypot(s / (a + r), y / (b + r), w / (e + r)) || .01; if (d >= 1) continue;
        const k = 1 / d - 1; p.x += x * k; p.y += y * k; p.z += z * k; const nx = s / (a * a), ny = y / (b * b), nw = w / (e * e), l = Math.hypot(nx, ny, nw) || 1; hit = _n.set((nx * -.687 + nw * .726) / l, ny / l, (nx * .726 + nw * .687) / l);
      } else if (c.r) {
        const dx = p.x - c.cx, dz = p.z - c.cz, d = Math.hypot(dx, dz) || .01; if (d > c.r + r) continue;
        const side = c.r + r - d, top = c.y1 + r - p.y;
        if (top < side && p.y > c.y1 - 1) { p.y = c.y1 + r; hit = _n.set(0, 1, 0); }
        else { p.x += dx / d * side; p.z += dz / d * side; hit = _n.set(dx / d, 0, dz / d); }
      } else {
        const qx = clamp(p.x, c.x0, c.x1), qy = clamp(p.y, c.y0, c.y1), qz = clamp(p.z, c.z0, c.z1);
        let dx = p.x - qx, dy = p.y - qy, dz = p.z - qz; const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > r * r) continue;
        if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.y += dy * k; p.z += dz * k; hit = _n.set(dx / d, dy / d, dz / d); }
        else {
          const o = [[p.x - c.x0, -1, 0, 0], [c.x1 - p.x, 1, 0, 0], [p.z - c.z0, 0, 0, -1], [c.z1 - p.z, 0, 0, 1], [c.y1 - p.y, 0, 1, 0]].sort((a, b) => a[0] - b[0])[0];
          p.x += o[1] * (o[0] + r); p.y += o[2] * (o[0] + r); p.z += o[3] * (o[0] + r); hit = _n.set(o[1], o[2], o[3]);
        }
      }
    }
  }
  hit = Deep.wall(p, r) || hit;
  const g = groundAt(p.x, p.z) + r * .8;
  if (p.y < g) { p.y = g; if (!hit) hit = _n.set(0, 1, 0); }
  return hit;
}
// first hit along a segment as 0..1, or 1 when the way is clear
let _stamp = 0;
function segHit(a, b, ground = true) {
  let best = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; _stamp++;
  const i0 = Math.floor(Math.min(a.x, b.x) / CS), i1 = Math.floor(Math.max(a.x, b.x) / CS), j0 = Math.floor(Math.min(a.z, b.z) / CS), j1 = Math.floor(Math.max(a.z, b.z) / CS);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const L = GRID.get(cellKey(i, j)); if (!L) continue;
    for (const c of L) {
      if (c.st === _stamp || c.thin) continue; c.st = _stamp; // you can see, and shoot, past a lamp post
      if (c.k) { const t = Solids.ray(c, a, dx, dy, dz); if (t < best) best = t; continue; }
      if (c.blob) {
        const [ra, rb, re] = c.blob, x = a.x - c.cx, z = a.z - c.cz, os = (x * -.687 + z * .726) / ra, ow = (x * .726 + z * .687) / re, oy = (a.y - c.cy) / rb, ds = (dx * -.687 + dz * .726) / ra, dw = (dx * .726 + dz * .687) / re, vy = dy / rb;
        const A = ds * ds + dw * dw + vy * vy, B = os * ds + ow * dw + oy * vy, C = os * os + ow * ow + oy * oy - 1, D = B * B - A * C; if (C <= 0 || A < 1e-9 || D < 0) continue; const t = (-B - Math.sqrt(D)) / A; if (t > 0 && t < best) best = t; continue;
      }
      let t0 = 0, t1 = best;
      const ax = (o, d, lo, hi) => { if (Math.abs(d) < 1e-6) return o > lo && o < hi; let p = (lo - o) / d, q = (hi - o) / d; if (p > q) { const t = p; p = q; q = t; } if (p > t0) t0 = p; if (q < t1) t1 = q; return t0 < t1; };
      if (!ax(a.y, dy, c.y0, c.y1)) continue;
      if (c.r) {
        const ox = a.x - c.cx, oz = a.z - c.cz, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - c.r * c.r;
        if (A < 1e-6) { if (C > 0) continue; } else { const D = B * B - A * C; if (D < 0) continue; const s = Math.sqrt(D); t0 = Math.max(t0, (-B - s) / A); t1 = Math.min(t1, (-B + s) / A); if (t0 >= t1) continue; }
      } else if (!ax(a.x, dx, c.x0, c.x1) || !ax(a.z, dz, c.z0, c.z1)) continue;
      if (t0 < best) best = t0;
    }
  }
  if (ground) { const n = Math.ceil(Math.hypot(dx, dz) / 9); for (let i = 1; i <= n; i++) { const t = i / n; if (t >= best) break; if (a.y + dy * t < groundAt(a.x + dx * t, a.z + dz * t)) { best = t; break; } } }
  return best;
}

// --- static batches ---------------------------------------------------------------
// Buildings and props are baked into a few big meshes, split into chunks so the
// camera can skip what it can't see.
const UNIT = { box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed() };
const unitCyl = (top, seg, open) => UNIT['c' + top + seg + open] ??= Object.assign(new THREE.CylinderGeometry(top, 1, 1, seg, 1, open).toNonIndexed(), { solid: { cyl: { top, seg, open } } });
const unitBall = s => UNIT['s' + s] ??= Object.assign(new THREE.SphereGeometry(1, s, Math.ceil(s * .7)).toNonIndexed(), { solid: { k: 'ball', x: 1, y: 1, z: 1 } });
const unitDome = s => UNIT['d' + s] ??= Object.assign(new THREE.SphereGeometry(1, s, Math.ceil(s * .5), 0, TAU, 0, Math.PI / 2).toNonIndexed(), { solid: { k: 'dome', x: 1, y: .5, z: 1, up: .5 } });
const CHUNKS = new Map();
const _v = V(), _nm = new THREE.Matrix3();
function put(g, m, color, o = {}) {
  Solids.piece(g, m, o);
  const x = m.elements[12], z = m.elements[14], key = Math.floor(x / 210) + ',' + Math.floor(z / 210);
  let c = CHUNKS.get(key); if (!c) CHUNKS.set(key, c = { p: [], n: [], c: [], w: [], e: [] });
  const P = g.attributes.position, N = g.attributes.normal, C = color.isColor ? color : col(color), seed = o.win || 0, e = o.emi || 0;
  const CC = g.attributes.color, E = m.elements, sx = Math.hypot(E[0], E[1], E[2]), sz = Math.hypot(E[8], E[9], E[10]), round = g !== UNIT.box, UV = g.attributes.uv, bays = l => Math.max(1, Math.round(l / BAY[o.style || 0]));
  _nm.getNormalMatrix(m);
  for (let i = 0; i < P.count; i++) {
    _v.fromBufferAttribute(P, i).applyMatrix4(m); const px = _v.x, py = _v.y, pz = _v.z; c.p.push(px, py + LIFT, pz);
    _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); c.n.push(_v.x, _v.y, _v.z);
    const sh = o.shade ? lerp(.62, 1, clamp((py - o.shade) / 40, 0, 1)) : 1;
    CC ? c.c.push(C.r * sh * CC.getX(i), C.g * sh * CC.getY(i), C.b * sh * CC.getZ(i)) : c.c.push(C.r * sh, C.g * sh, C.b * sh); c.e.push(e);
    if (seed && Math.abs(_v.y) < .5) { // which window: bays along the wall, storeys up it, style and seed
      const nx = N.getX(i), nz = N.getZ(i), u = o.style === PANE ? (o.u0 ?? ROOM.W / 2) + (px - x) * _v.z - (pz - z) * _v.x : round ? UV.getX(i) * bays(TAU * sx) : Math.abs(nx) > .5 ? (.5 - P.getZ(i) * Math.sign(nx)) * bays(sz) : (.5 + P.getX(i) * Math.sign(nz)) * bays(sx);
      c.w.push(u, (py - (o.y0 || 0)) / (o.fh || FLOOR), seed + (o.style || 0) * 100);
    } else c.w.push(0, 0, MASON);
  }
}
const pBox = (x, y, z, w, h, d, c, o = {}) => { put(UNIT.box, mat(x, y + h / 2, z, 0, o.ry || 0, 0, w, h, d), c, o); if (o.solid) colBox(x, z, w, d, y, y + h); };
const pCyl = (x, y, z, r, h, c, o = {}) => { put(unitCyl(o.top ?? 1, o.seg || 12, !!o.open), mat(x, y + h / 2, z, o.rx || 0, o.ry || 0, o.rz || 0, r, h, r), c, o); if (o.solid) colCyl(x, z, r, y, y + h); };
const pBall = (x, y, z, r, c, o = {}) => put(unitBall(o.seg || 10), mat(x, y, z, 0, 0, 0, r, r * (o.sy || 1), r), c, o);
const pDome = (x, y, z, r, c, o = {}) => put(unitDome(o.seg || 14), mat(x, y, z, 0, 0, 0, r, r * (o.sy || 1), r), c, o);

const GLOWS = [];    // [x,y,z,size,color] soft lights drawn as sprites
const glow = (x, y, z, s, c) => GLOWS.push([x, y + LIFT, z, s, col(c)]);
const SIGNS = [];    // neon signs, all drawn from one texture
const sign = (text, x, y, z, ry, w, c, c2) => SIGNS.push({ text, x, y: y + LIFT, z, ry, w, c, c2 });
const COVER = [];    // hiding places: {x,z,r,y1,kind}
const MAPB = [];     // building footprints for the map
const KELP = [], CORAL = [], ROCK = [];
const POI = { sprays: [], jails: [], hospitals: [], clams: [], conches: [], vents: [], parked: [] };
const NEON = ['#ff3d8b', '#22e6ff', '#ffd23d', '#7dff6b', '#ff7a2e', '#b45cff'];

// --- city -------------------------------------------------------------------------
const PASTEL = ['#ff9f8f', '#ffd08a', '#8fe0cf', '#a9c8ff', '#f6b2d4', '#fff0c9'];
// tower(), shop() and shellHouse() are in buildings.js
const CLUBS = ['THE BLOWHOLE', 'CLAM SLAM', 'REEF MADNESS', 'SQUID PRO QUO LAW', "KRILL BILL'S", 'PRAWN SHOP', 'HOLY MACKEREL', 'SOLE FOOD DINER', "MOBY'S DIVE BAR", 'BAIT & SWITCH', 'SHELL SHOCKED TATTOO', 'COD ALMIGHTY', 'TUNA TOWN KARAOKE', 'EEL GOOD INC', 'THE CODFATHER', 'BASS DROP', 'CARPE DIEM PAYDAY LOANS', 'ANEMONE OF THE STATE'];
let club = 0; const nextClub = featured => {
  const name = CLUBS[club++ % CLUBS.length];
  return featured ? 'SCHOOL OF BASS' : name;
};
function park(cx, cz) {
  for (let i = 0; i < 46; i++) KELP.push([cx + sr(-27, 27), cz + sr(-27, 27), sr(13, 24)]);
  for (let i = 0; i < 16; i++) CORAL.push([cx + sr(-28, 28), cz + sr(-28, 28), sr(1.2, 3)]);
  COVER.push({ x: cx, z: cz, r: 30, y1: 19, kind: 'kelp' });
}
function spray(x, z) {
  for (const s of [-1, 1]) pBox(x + s * 9, 0, z, 2, 12, 18, '#5a3f8a', { solid: 1 });
  pBox(x, 12, z, 22, 3, 19, '#7a4fc0', { solid: 1 }); pBox(x, 0, z, 16, .5, 18, '#ff4fd8', { emi: .6 });
  for (const s of [-1, 1]) { sign("INKY'S RESPRAY", x, 17.5, z + s * 9.8, s > 0 ? 0 : Math.PI, 20, '#ff4fd8', '#22e6ff'); glow(x, 6, z + s * 8, 14, '#ff4fd8'); }
  POI.sprays.push(V(x, 5, z)); MAPB.push([x, z, 22, 18, 12]);
}
function plaza(cx, cz) {   // the giant trident at the centre of the city
  pCyl(cx, 0, cz, 30, 3, '#efe3cd', { seg: 28, solid: 1 }); pCyl(cx, 3, cz, 22, 3, '#d9c7a6', { seg: 28, solid: 1 });
  pCyl(cx, 6, cz, 7, 104, '#f3d06b', { seg: 14, top: .55, solid: 1, emi: .12 }); pBox(cx, 106, cz, 40, 5, 6, '#ffe08a', { emi: .5, solid: 1 });
  for (const s of [-17, 0, 17]) { const h = s ? 26 : 38; pBox(cx + s, 110, cz, 4.6, h, 4.6, '#ffe08a', { emi: .5 }); pCyl(cx + s, 110 + h, cz, 5, 12, '#fff2b8', { top: .02, seg: 4, emi: .9 }); glow(cx + s, 118 + h, cz, 26, '#ffd76a'); }
  colBox(cx, cz, 40, 6, 106, 142);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pCyl(cx + Math.sin(a) * 26, 3, cz + Math.cos(a) * 26, 1.3, 12, '#efe3cd', { seg: 8 }); pBall(cx + Math.sin(a) * 26, 16.5, cz + Math.cos(a) * 26, 1.9, '#8ffff0', { emi: 1, seg: 8 }); glow(cx + Math.sin(a) * 26, 16.5, cz + Math.cos(a) * 26, 11, '#58ffe8'); }
  MAPB.push([cx, cz, 44, 44, 140]);
}
function humanAquarium(cx, cz) {
  pCyl(cx, 0, cz, 25, 4, '#27506b', { seg: 24, solid: 1 }); pCyl(cx, 4, cz, 22, .5, '#e8cf94', { seg: 24 });
  colCyl(cx, cz, 23, 4, 26);
  for (let i = 0; i < 7; i++) { // bored tourists in flippers
    const a = i * 2.4, r = 5 + i * 2, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, c = spick(NEON);
    pCyl(x, 6.6, z, .7, 2.6, c, { seg: 8 }); pBall(x, 8.7, z, .8, '#e2a582', { seg: 8 }); pBox(x - .4, 4.5, z, .4, 2.2, .5, '#e2a582'); pBox(x + .4, 4.5, z, .4, 2.2, .5, '#e2a582');
  }
  pCyl(cx, 4.5, cz, .3, 9, '#fff', { seg: 6 }); pCyl(cx, 13, cz, 5, 2.4, '#ff6b5e', { seg: 10, top: .05 });
  sign('HUMAN AQUARIUM', cx, 6, cz + 26, 0, 26, '#22e6ff', '#ffd23d'); sign('DO NOT TAP THE GLASS', cx, 6, cz - 26, Math.PI, 26, '#ffd23d', '#ff3d8b');
  glow(cx, 14, cz, 40, '#6fd8ff'); MAPB.push([cx, cz, 46, 46, 20]); POI.dome = V(cx, 4.5, cz);
}
const SPECIAL = { '-1,-1': plaza, '2,-4': humanAquarium, '0,1': park, '-4,2': park, '3,-1': park, '-3,-4': park,
  '-3,1': (x, z) => { civic(x, z, 48, 40, 3, '#77808c', RIBBON, 5); pBox(x, 21.6, z, 30, 9.6, 26, '#66707e', { win: 9, style: RIBBON, y0: LOBBY, solid: 1 }); ledge(x, 31.2, z, 31, 27); pBox(x, 32, z, 32, .5, 28, '#3f7bff', { emi: 1 }); sign('ATLANTIS P.D.', x, 14, z + 21.6, 0, 34, '#5aa0ff', '#ff4a4a'); sign('ATLANTIS P.D.', x, 14, z - 21.6, Math.PI, 34, '#5aa0ff', '#ff4a4a'); MAPB.push([x, z, 48, 40, 30]); POI.jails.push(V(x, 5, z + 33)); glow(x, 36, z, 30, '#3f7bff'); },
  '2,2': (x, z) => { civic(x, z, 46, 34, 4, '#bcc2c0', PUNCHED, 11); pBox(x, 27.5, z, 3, 13, 3, '#ff4a5e', { emi: 1 }); pBox(x, 32.5, z, 11, 3, 3, '#ff4a5e', { emi: 1 }); sign('MERCY REEF HOSPITAL', x, 17, z + 18.6, 0, 32, '#ff4a5e', '#ffffff'); MAPB.push([x, z, 46, 34, 24]); POI.hospitals.push(V(x, 5, z + 30)); glow(x, 33, z, 26, '#ff4a5e'); },
  '-5,-3': spray, '3,3': spray, '1,-5': spray };
for (let i = -ROADS; i < ROADS; i++) for (let j = -ROADS; j < ROADS; j++) {
  const cx = (i + .5) * PITCH, cz = (j + .5) * PITCH, k = i + ',' + j;
  if (SPECIAL[k]) { SPECIAL[k](cx, cz); continue; }
  const dn = Math.max(Math.abs(cx), Math.abs(cz));
  if (dn < 174) { // downtown
    const n = srand();
    if (n < .35) tower(cx, cz, 40, 40, sr(95, 128)); else for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (srand() < .9) tower(cx + a * 15.5, cz + b * 15.5, sr(17, 24), sr(17, 24), sr(38, 100));
  } else if (j >= 3) { // neon strip
    for (const s of [-1, 1]) for (const b of [-1, 1]) shop(cx + s * 15.5, cz + b * 17, 26, 24, sr(8, 20), nextClub(i === -1 && j === 3 && s === 1 && b === 1), b > 0 ? 0 : Math.PI, spick(['#39305e', '#1f4a66', '#5a2c56', '#24425c', '#653a4a']));
    pBox(cx, 0, cz, 60, .4, 6, '#ff3d8b', { emi: .5 });
  } else if (i <= -3 || j <= -3) { // homes
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if ((a || b) && srand() < .85) shellHouse(cx + a * 21, cz + b * 21, sr(5.5, 8)); else for (let q = 0; q < 5; q++) CORAL.push([cx + a * 21 + sr(-6, 6), cz + b * 21 + sr(-6, 6), sr(1, 2.4)]);
  } else { // midtown
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = srand(); if (q < .6) tower(cx + a * 16, cz + b * 16, sr(18, 26), sr(18, 26), sr(16, 44)); else if (q < .85) shop(cx + a * 16, cz + b * 16, 25, 24, sr(8, 14), nextClub(), b > 0 ? 0 : Math.PI, spick(['#8a5a62', '#4a7a86', '#927a5a'])); }
  }
}
// jellyfish street lamps
for (let i = -ROADS; i <= ROADS; i++) for (let j = -ROADS; j < ROADS; j++) for (const [x, z] of [[i * PITCH + 11, (j + .33) * PITCH], [i * PITCH - 11, (j + .75) * PITCH], [(j + .33) * PITCH, i * PITCH - 11], [(j + .75) * PITCH, i * PITCH + 11]]) {
  pCyl(x, 0, z, .28, 8.5, '#29414d', { seg: 5 }); pDome(x, 8.4, z, 1.5, '#ff9ed2', { emi: .9, seg: 8 });
  for (const q of [-.7, 0, .7]) pBox(x + q, 6.9, z, .12, 1.6, .12, '#ffd3ec', { emi: .8 });
  glow(x, 8.4, z, 11, (i + j) % 3 ? '#ff8fc8' : '#7df3ff');
}

// --- Rust Harbor ---------------------------------------------------------------------
const CONT = ['#c4492f', '#2f7a8c', '#d49a35', '#5a7a3d', '#8b8f94', '#7a3f5e'];
for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
  const x = 462 + i * 34, z = -184 + j * 46; if ((i === 2 || i === 3) && j > 2 && j < 6) continue; if (srand() < .22) continue;
  const n = 1 + (srand() * 3.4 | 0); for (let k = 0; k < n; k++) { const c = spick(CONT); pBox(x, k * 6, z, 12, 5.8, 28, c); pBox(x, k * 6 + 2.6, z, 12.3, .5, 28.3, col(c).multiplyScalar(.6)); }
  colBox(x, z, 12, 28, 0, n * 6); MAPB.push([x, z, 12, 28, n * 6]);
}
for (const [x, z] of [[480, -90], [622, 60], [480, 128]]) { // cranes
  for (const [a, b] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) pBox(x + a, 0, z + b, 1.8, 56, 1.8, '#e8a02e', { solid: 1 });
  pBox(x, 54, z, 22, 3, 22, '#e8a02e', { solid: 1 }); pBox(x + 20, 57, z, 74, 3, 4, '#e8a02e', { solid: 1 }); pBox(x + 40, 26, z, .4, 31, .4, '#222'); pBox(x + 40, 20, z, 12, 5.8, 28, '#c4492f', { solid: 1 }); glow(x + 57, 60, z, 10, '#ff5a3d');
}
for (const z of [-150, 0, 150]) { // drain pipes: drive in, disappear
  const x = 690, r = 9; put(unitCyl(1, 20, true), mat(x, 9, z, 0, 0, Math.PI / 2, r, 60, r), '#6b5a48'); put(unitCyl(1, 20, true), mat(x, 9, z, 0, 0, Math.PI / 2, r + 1, 60, r + 1), '#4e4136');
  colBox(x, z - r - .5, 60, 2, 0, 18); colBox(x, z + r + .5, 60, 2, 0, 18); colBox(x, z, 60, 20, 18, 20); COVER.push({ x, z, r: 9, x0: x - 30, x1: x + 30, z0: z - 9, z1: z + 9, y1: 18, kind: 'pipe' });
}
sign('RUST HARBOR', 446, 22, 0, -Math.PI / 2, 40, '#ff7a2e', '#ffd23d'); pBox(447, 0, -19, 1.5, 28, 1.5, '#444', { solid: 1 }); pBox(447, 0, 19, 1.5, 28, 1.5, '#444', { solid: 1 });

// --- shipwrecks: hollow hulls you can hide in -------------------------------------------
function wreck(x, z, L, name) {
  const g = groundAt(x, z) - 2, W = L * .26, H = L * .2, rust = col('#6d4632'), dark = col('#3b3a3a');
  const n = 16;
  for (let i = 0; i < n; i++) { // ribbed plating with holes
    const t = i / (n - 1), zz = z + (t - .5) * L, wf = q => W / 2 * Math.pow(Math.sin(clamp(q * .9 + .07, 0, 1) * Math.PI), .6), w = wf(t), ry = Math.atan2(wf(t + .03) - wf(t - .03), .06 * L);
    for (const s of [-1, 1]) { const hole = (i === 5 && s > 0) || (i === 10 && s < 0) || (i === 6 && s > 0); for (let k = 0; k < 3; k++) { if (hole && k) break; const kk = [.8, .93, 1][k], c = srand() < .3 ? dark : k === 2 ? rust : col('#7f4f36'); pBox(x + s * w * kk, g + k * H / 3, zz, 1.2, H / 3 + .1, L / n / Math.cos(ry) + .5, c, { ry: s * ry }); } if (!hole) pBox(x + s * (w + .3), g + H - 1.4, zz, 1.4, 1, L / n / Math.cos(ry) + .5, '#c9b48a', { ry: s * ry }); if (!hole) colBox(x + s * w, zz, 1.6, L / n + .6, g, g + H); }
    if (i % 5 !== 3) { pBox(x, g + H, zz, w * 2 + 1.5, 1.2, L / n + .4, i % 2 ? '#7a5a40' : '#6a4d38'); colBox(x, zz, w * 2 + 1.5, L / n, g + H, g + H + 1.2); }
  }
  pBox(x, g + H, z + L * .28, W * .6, H * .8, L * .16, '#cfc4a8', { win: 3, solid: 1 }); pCyl(x, g + H * 1.8, z + L * .27, W * .12, H * .6, '#c4492f', { solid: 1 });
  pCyl(x, g + H, z - L * .15, .8, H * 1.7, '#4b3a2c', { seg: 6, top: .5 }); pBox(x, g + H * 2.1, z - L * .15, W, .8, .8, '#4b3a2c');
  sign(name, x + W / 2 * .98 + 1.2, g + H * .7, z - L * .02, Math.PI / 2, L * .22, '#e8dcc0', '#e8dcc0');
  COVER.push({ x, z, r: L / 2, x0: x - W / 2, x1: x + W / 2, z0: z - L / 2, z1: z + L / 2, y1: g + H, kind: 'wreck' }); POI.clams.push(V(x, g + 3, z)); MAPB.push([x, z, W, L, 20]);
  glow(x, g + 6, z, 18, '#7dffcf');
}
wreck(600, -400, 120, 'SS TITANIC-ISH'); wreck(720, -560, 80, 'UNSINKABLE II'); wreck(500, -610, 66, 'CTRL-SEA'); wreck(-190, 660, 76, 'MARY CELESTEAL');

// --- Temple of Poseidon -------------------------------------------------------------------
{
  const { x, z } = TEMPLE, g = 34, m = '#e9e0cc';
  for (let i = 0; i < 4; i++) pBox(x, g - 2 + i * 1.6, z, 64 - i * 4, 1.7, 92 - i * 4, i % 2 ? '#d8ccb2' : m); colBox(x, z, 60, 88, g - 2, g + 4.4);
  const top = g + 4.4;
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const broke = srand() < .22, h = broke ? sr(6, 14) : 24, cz = z - 36 + i * 10.3; pCyl(x + s * 23, top, cz, 2, h, m, { seg: 10, top: .85, solid: 1 }); if (!broke) pBox(x + s * 23, top + 24, cz, 5.4, 1.4, 5.4, m); }
  for (const s of [-1, 1]) for (const q of [-8, 8]) pCyl(x + q, top, z + s * 36, 2, 24, m, { seg: 10, top: .85, solid: 1 });
  pBox(x, top + 25.4, z, 54, 3, 82, '#d8ccb2', { solid: 1 });
  for (let i = 0; i < 5; i++) pBox(x, top + 28.4 + i * 2, z, 52 - i * 11, 2.05, 82, m);
  // the statue, with a jaunty trident
  const sy = top; pCyl(x, sy, z - 14, 5, 3, '#c9b98f', { seg: 10, solid: 1 }); pCyl(x, sy + 3, z - 14, 2.8, 9, '#6fc9b4', { seg: 10, top: 1.1 }); pBall(x, sy + 14, z - 14, 2.1, '#6fc9b4'); pCyl(x, sy + 10.4, z - 12.9, 1.6, 4, '#a5e6d6', { rx: .2, seg: 8, top: 1.2 }); pCyl(x + 4.6, sy + 1, z - 14, .4, 19, '#ffd76a', { emi: .5, seg: 6 }); pBox(x + 4.6, sy + 18, z - 14, 4, .6, .6, '#ffd76a', { emi: .5 }); for (const q of [-1.8, 0, 1.8]) pCyl(x + 4.6 + q, sy + 18, z - 14, .4, 4, '#ffd76a', { top: .1, emi: .6, seg: 5 });
  glow(x, sy + 12, z - 10, 34, '#ffd76a'); COVER.push({ x, z, r: 40, x0: x - 24, x1: x + 24, z0: z - 40, z1: z + 40, y1: top + 25, kind: 'temple' }); MAPB.push([x, z, 60, 88, 20]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1, r = sr(105, 150), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, gy = groundAt(px, pz); if (srand() < .5) pCyl(px, gy - 1, pz, 2.2, sr(6, 20), m, { seg: 9, solid: 1 }); else { put(unitCyl(1, 9, false), mat(px, gy + 1.6, pz, Math.PI / 2, srand() * 3, 0, 2, 15, 2), m); } }
  for (let i = 0; i < 4; i++) { const zz = z + 130 + i * 24; for (const s of [-1, 1]) pCyl(x + s * 11, groundAt(x + s * 11, zz) - 1, zz, 1.8, 22, m, { seg: 9, solid: 1 }); const y = groundAt(x, zz) + 20; pBox(x, y, zz, 28, 3, 4, '#d8ccb2', { solid: 1 }); }
}
// --- Mount Barnacle: vents and lava -----------------------------------------------------------
{
  const { x, z } = VOLC, y = groundAt(x, z); pCyl(x, y - 1, z, 27, 4, '#ff5a1e', { emi: 1.4, seg: 20 }); glow(x, y + 14, z, 120, '#ff5a1e'); for (let k = 0; k < 6; k++) { let a = k * 1.05 + .3; for (let q = 0; q < 34; q++) { const r = 24 + q * 4; a += sr(-.05, .05); const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (srand() < .1 + q * .012) continue; if (q % 7 === 3) glow(px, groundAt(px, pz) + 4, pz, 30, '#ff5a1e'); } } POI.vents.push(V(x, y + 4, z));
  for (let i = 0; i < 12; i++) { const a = i * 2.1, r = 90 + i * 11, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, g = groundAt(px, pz), h = sr(9, 22); pCyl(px, g - 2, pz, sr(3, 5), h, '#2e2a30', { top: .5, seg: 7, solid: 1 }); pBall(px, g + h - 2.2, pz, 1.8, '#ff7a2e', { emi: 1.3, seg: 7, sy: .5 }); glow(px, g + h, pz, 18, '#ff6a2a'); if (i % 2) POI.vents.push(V(px, g + h, pz)); }
}
// --- Midnight Trench: glowing things and something asleep ---------------------------------------
for (let i = 0; i < 190; i++) {
  const t = srand(), x = lerp(TR[0], TR[2], t) + sr(-75, 75), z = lerp(TR[1], TR[3], t) + sr(-75, 75), g = groundAt(x, z); if (g > -25 || Math.abs(x) > 860 || Math.abs(z) > 860) continue;
  const c = spick(['#38ffd0', '#7a5cff', '#22b8ff', '#ff4fd8']), h = sr(2, 11); pCyl(x, g - .5, z, .35, h, '#1d3a4a', { seg: 5 }); pDome(x, g + h - .8, z, sr(1, 3), c, { emi: 1.1, seg: 8, sy: .6 }); glow(x, g + h, z, sr(9, 18), c);
}
// The Kraken itself is built in kraken.js. Its old sleeping body used eight random
// numbers here, and everything planted below depends on that count.
const KRAKEN = V(595, 0, 580); KRAKEN.y = groundAt(595, 580);
for (let i = 0; i < 8; i++) srand();
// --- wild planting ---------------------------------------------------------------------------------
const isWild = (x, z) => rectD(x, z, -CITY - 16, -CITY - 16, CITY + 16, CITY + 16) > 0 && rectD(x, z, CITY, -210, 725, 210) > 0;
for (let i = 0; i < 26; i++) { const x = sr(-290, 300), z = sr(470, 740); if (segDist(x, z, TR) < 130) continue; const r = sr(24, 42), hh = sr(30, 52); COVER.push({ x, z, r, y1: groundAt(x, z) + hh * .85, kind: 'kelp' }); for (let k = 0; k < r * 2.1; k++) { const a = srand() * TAU, q = Math.sqrt(srand()) * r; KELP.push([x + Math.sin(a) * q, z + Math.cos(a) * q, hh * sr(.7, 1.15)]); } }
for (let i = 0; i < 1500; i++) { const d = srand() < .6, x = d ? sr(-800, -440) : sr(-800, 800), z = d ? sr(180, 800) : sr(-800, 800); if (!isWild(x, z) || Math.hypot(x - VOLC.x, z - VOLC.z) < 200 || groundAt(x, z) < -30) continue; CORAL.push([x, z, d ? sr(2, 8) : sr(1.5, 4)]); }
for (let i = 0; i < 420; i++) { const x = sr(-840, 840), z = sr(-840, 840); if (!isWild(x, z) || Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 100) continue; const s = Math.pow(srand(), 3) * 13 + 1.5; ROCK.push([x, z, s]); Solids.rock(x, z, s); }
for (const [x, z, r] of [[-560, 420, 30], [-660, 560, 38], [-520, 640, 26]]) for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, px = x + Math.cos(a) * r, g = groundAt(x, z) - 4; pBall(px, g + Math.sin(a) * r, z, 5.5 + noise(i, x) * 3, i % 2 ? '#d9705f' : '#c95a78', { seg: 16 }); if (i < 3 || i > 11) colCyl(px, z, 6, g - 4, g + r * .5); }
// --- collectables --------------------------------------------------------------------------------------
for (const [x, z] of [[-560, 420], [-660, 560], [425, 440], [860, 300], [0, -560], [-90, 560], [140, 640], [-740, -300], [250, -600], [760, 0], [-700, 100], [365, 462]]) POI.clams.push(V(x, groundAt(x, z), z));
for (const [x, y, z] of [[-42, 162, -42], [0, 79, -640], [0, 45, -640], [-610, 0, -600], [600, 0, -400], [520, 66, -90], [690, 9, 0], [580, 62, 595], [210, 3, 238], [-294, 3, 210], [42, 9, 126], [462, 48, 92], [-560, 22, 420], [-660, 28, 560], [-190, 0, 660], [100, 0, 600], [252, 34, -336], [-390, 8, -210], [330, 7, 294], [-126, 138, 126], [0, 100, 336], [-800, 0, 700], [790, 0, -780], [-330, 0, -420]]) { const g = groundAt(x, z); POI.conches.push(V(x, Math.max(y || g + 6, g + 4), z)); }
for (let i = 0; i < 44; i++) { const r = (Math.floor(sr(-ROADS, ROADS + 1))) * PITCH, t = (Math.floor(sr(-ROADS, ROADS)) + sr(.3, .7)) * PITCH, s = spick([-1, 1]); POI.parked.push(srand() < .5 ? [r + s * 7.6, t, s > 0 ? Math.PI : 0] : [t, r + s * 7.6, s > 0 ? Math.PI / 2 : -Math.PI / 2]); }
POI.parked.push([446, 40, 0], [560, 0, 1], [0, -505, 0], [-440, 330, 1], [60, 470, 2]);

// --- the Gulf Stream Expressway: a current that carries you round the map -------------------------------
const STREAM = new THREE.CatmullRomCurve3([[455, 60, 280], [620, 70, 240], [735, 60, 0], [690, 60, -330], [430, 65, -520], [150, 90, -500], [-150, 90, -510], [-440, 75, -470], [-700, 80, -330], [-690, 60, 60], [-620, 60, 380], [-420, 60, 600], [-60, 80, 560], [250, 75, 480]].map(p => V(...p)), true);
const STREAM_PTS = STREAM.getSpacedPoints(360), STREAM_TAN = STREAM_PTS.map((p, i) => STREAM_PTS[(i + 1) % 360].clone().sub(STREAM_PTS[(i + 359) % 360]).normalize());

// --- cover lookup: how far away can you be seen from here? -----------------------------------------------
function coverAt(p) {
  for (const c of COVER) {
    if (p.y > c.y1) continue;
    if (c.x0 !== undefined ? (p.x > c.x0 && p.x < c.x1 && p.z > c.z0 && p.z < c.z1) : Math.hypot(p.x - c.x, p.z - c.z) < c.r) return c.kind;
  }
  return null;
}

// --- the sky above the waves --------------------------------------------------------------------------------
const SKY_GLSL = `
vec3 skyCol(vec3 v,vec3 sun){ float y=max(v.y,0.); vec3 c=mix(oMid.rgb*1.04,oUp.rgb,1.-exp(-y*3.2)); float s=max(dot(v,sun),0.); return c+(pow(s,8.)*.18+pow(s,90.)*.4)*vec3(1.,.72,.42)*(.15+.85*oT.y); }
vec4 clouds(vec3 v,vec3 sun){ if(v.y<.015) return vec4(0.); vec2 p=v.xz/(v.y+.12); vec2 m=vec2(oT.x*.0012,0.); float a=texture2D(oN,p*.035+m).b*.62+texture2D(oN,p*.11+m*2.).b*.3+texture2D(oN,p*.37+m*3.).b*.12, b=texture2D(oN,(p+sun.xz*.5)*.035+m).b*.62+texture2D(oN,(p+sun.xz*.3)*.11+m*2.).b*.42;
  float k=smoothstep(.5,.68,a); vec3 c=mix(vec3(.62,.7,.8),vec3(1.05,1.02,.98),clamp(.55+(a-b)*4.,0.,1.)); c=mix(c,c*vec3(1.1,.8,.7),pow(max(dot(v,sun),0.),3.)*(1.-oT.y)); return vec4(c*(.12+.88*oT.y),k*.9*smoothstep(.015,.16,v.y)); }`;

// --- baking ---------------------------------------------------------------------------------------------------
// Meshes with userData.far are skipped once the camera is that far away: the fog hides them anyway.
function farMesh(scene, m, far) { if (far) { if (!m.boundingSphere) { m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere; } m.userData.far = far; } scene.add(m); return m; }
function bakeChunk(scene, k, m, far) { for (const g of Lean.pack(k)) { const M = farMesh(scene, new THREE.Mesh(g, m), far); Lean.add(M); } } // see lean.js
function bakeChunks(scene, m, far) { Solids.flush(); for (const k of CHUNKS.values()) bakeChunk(scene, k, m, far); CHUNKS.clear(); }
function makeSigns(scene, list, far = 0) {
  if (far) list = list.flatMap(s => [s, { ...s, ry: s.ry + Math.PI, x: s.x - Math.sin(s.ry) * .1, z: s.z - Math.cos(s.ry) * .1 }]); // these can be read from both sides
  const names = [...new Set(list.map(s => s.text + '|' + s.c + '|' + s.c2))], cols = 2, rows = Math.ceil(names.length / cols), cv = document.createElement('canvas'); H = far ? rows * 92 : 2048; cv.width = 1024; cv.height = H;
  const x = cv.getContext('2d'), rh = H / rows;
  names.forEach((n, i) => {
    const [s, a, b] = n.split('|'), X = (i % 2) * 512, Y = (i >> 1) * rh, h = rh - 6; x.save(); x.translate(X, Y);
    x.fillStyle = '#0b1220'; x.fillRect(3, 3, 506, h); x.lineWidth = 5; x.strokeStyle = b; x.shadowColor = b; x.shadowBlur = 14; x.strokeRect(12, 10, 488, h - 14);
    let f = h * .56; x.font = `900 ${f}px "Barlow Condensed", Impact, sans-serif`; const w = x.measureText(s).width; if (w > 450) f *= 450 / w; x.font = `900 ${f}px "Barlow Condensed", Impact, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = a; x.shadowBlur = 20; x.fillStyle = a; x.fillText(s, 256, h / 2 + 3); x.fillText(s, 256, h / 2 + 3); x.shadowBlur = 0; x.globalAlpha = .55; x.fillStyle = '#fff'; x.fillText(s, 256, h / 2 + 3); x.restore();
  });
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const sg = { p: [], u: [], n: [], i: [] };
  list.forEach((s, q) => { const i = names.indexOf(s.text + '|' + s.c + '|' + s.c2), w = s.w / 2, h = s.w * rh / 512 / 2, rx = Math.cos(s.ry), rz = -Math.sin(s.ry); const u0 = (i % 2) / 2, v1 = 1 - (i >> 1) / rows, v0 = v1 - (rh - 3) / H;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { sg.p.push(s.x + rx * a * w, s.y + b * h, s.z + rz * a * w); sg.u.push(u0 + (a > 0 ? .5 : 0), b > 0 ? v1 : v0); } sg.i.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); });
  const sgg = new THREE.BufferGeometry(); sgg.setAttribute('position', new THREE.Float32BufferAttribute(sg.p, 3)); sgg.setAttribute('uv', new THREE.Float32BufferAttribute(sg.u, 2)); sgg.setIndex(sg.i);
  return farMesh(scene, new THREE.Mesh(sgg, new THREE.MeshBasicMaterial({ map: tx, side: far ? THREE.FrontSide : THREE.DoubleSide, toneMapped: false, color: new THREE.Color(1.55, 1.55, 1.55) })), far);
}

// --- turn all of it into meshes ------------------------------------------------------------------------------
function buildWorld(scene) {
  // terrain
  const g = new THREE.PlaneGeometry(HALF * 2, HALF * 2, GN, GN); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position, C = new Float32Array(P.count * 3), c = col(0), t = col(0);
  for (let i = 0; i < P.count; i++) P.setY(i, HM[i]);
  g.computeVertexNormals(); const N = g.attributes.normal;
  const K = { sand: col('#c9ae78'), sand2: col('#a88f62'), rock: col('#4c5f72'), pave: col('#82959b'), dock: col('#6d7a7c'), coral: col('#d99a86'), lava: col('#2f2a33'), deep: col('#1c2742'), marble: col('#c4b99f'), silt: col('#3b3a38'), moss: col('#6f9a72') };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    c.copy(K.sand).lerp(K.sand2, noise(x * .05, z * .05));
    if (x < -330 && z > 150) c.lerp(K.coral, .55 * noise(x * .03, z * .03) + .2);
    if (z > 450) c.lerp(K.moss, .6 * smooth(450, 520, z));
    c.lerp(K.marble, 1 - smooth(90, 150, Math.hypot(x - TEMPLE.x, z - TEMPLE.z)));
    c.lerp(K.lava, 1 - smooth(150, 230, Math.hypot(x - VOLC.x, z - VOLC.z)));
    c.lerp(K.rock, smooth(.93, .72, N.getY(i))); c.lerp(K.deep, smooth(-12, -60, y)); c.lerp(K.silt, smooth(-470, -640, y));
    if (!isWild(x, z)) c.copy(x > CITY + 14 ? K.dock : K.pave);
    c.multiplyScalar(.88 + .24 * noise(x * .3, z * .3)); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const tm = new THREE.MeshLambertMaterial({ vertexColors: true }); tm.defines = { GLOSS: '.16', PBR: 1, PBR_WORLD: 1 };
  tm.onBeforeCompile = s => { // roads are drawn by the shader, so their edges stay crisp
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `
      { vec2 p=vOW.xz; float dist=length(vOW-cameraPosition), far=smoothstep(320.,120.,dist), near=smoothstep(110.,25.,dist);
        vec3 wn=inverseTransformDirection(normal,viewMatrix); float town=min(${BOX_GLSL(SFC, 'p')},min(${BOX_GLSL(NYC, 'p')},${BOX_GLSL(BKN, 'p')})), sf=step(town,14.), city=max(sf,step(max(abs(p.x),abs(p.y)),${(CITY + 14).toFixed(1)})), steep=smoothstep(.9,.7,wn.y);
        vec4 a=texture2D(oN,p*.013), b=texture2D(oN,p*.09), c=texture2D(oN,p*.6);
        vec4 st=texture2D(oN,vec2((p.x+p.y)*.01,vOW.y*.05+a.b*.3)); // rock strata on slopes
        float pave=0., grain=(.8+.4*a.b)*(.93+.14*b.b); // the fine grain comes from surf() below
        diffuseColor.rgb*=mix(grain,1.,city*.6); diffuseColor.rgb*=mix(1.,.55+.9*st.b,steep);
        float rp=(p.x*.94+p.y*.34)*1.9+(b.b+a.b*2.)*7., wild=(1.-city)*(1.-steep); // sand ripples
        diffuseColor.rgb*=1.+.09*sin(rp)*near*wild;
        vec2 bump=(b.rg-.5)*(.2+steep*.5)+vec2(.94,.34)*cos(rp)*.2*near*wild; bump*=1.-city*.75;
        normal=normalize(normal+(viewMatrix*vec4(bump.x,0.,bump.y,0.)).xyz);
        float vd=min(length(p-vec2(${VOLC.x}.,${VOLC.z}.)),length(p-vec2(${CINDER.x}.,${CINDER.z}.))); if(vd<240.){ // lava glows through cracks in the volcano
          float cr=abs(texture2D(oN,p*.0105+3.1).b-.5)+abs(b.b-.5)*.05, wd=mix(.004,.03,smoothstep(230.,20.,vd)); float l=smoothstep(wd,wd*.2,cr)*smoothstep(238.,150.,vd); float pu=.75+.25*sin(oT.x*.9+vd*.12);
          diffuseColor.rgb*=.8; totalEmissiveRadiance+=mix(vec3(1.,.13,.01),vec3(1.,.55,.12),l*l)*l*pu*1.6; oGlow+=vec3(1.,.38,.08)*l*l*pu*.8+vec3(.5,.1,.01)*smoothstep(wd*4.,0.,cr)*.12*smoothstep(238.,150.,vd); }
        if(max(abs(p.x),abs(p.y))<${(CITY + 12).toFixed(1)}||town<12.){
          vec2 g=abs(mod(p+42.,84.)-42.); float d=min(g.x,g.y), aa=max(fwidth(d),.02);
          float road=1.-smoothstep(9.-aa,9.+aa,d); pave=1.+road; float curb=(1.-smoothstep(12.-aa,12.+aa,d))*(1.-road);
          vec2 tl=p/3.,tf=abs(fract(tl)-.5),ti=floor(tl); float ta=max(fwidth(tl.x)+fwidth(tl.y),.004), joint=smoothstep(.5-.018-ta,.5,max(tf.x,tf.y))*far; // paving stones
          diffuseColor.rgb*=(.86+.24*fract(sin(dot(ti,vec2(12.98,78.23)))*4375.5)*far)*(1.-joint*.38);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.62,.45),smoothstep(.5,.72,a.b*.6+b.b*.45)*.55); // algae
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.55)*(.8+.4*b.b),curb*.6);
          diffuseColor.rgb*=1.-.5*smoothstep(1.2,0.,abs(d-9.5))*(1.-road);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.075,.09)*(.7+.6*b.b),road);
          // Sediment settles against the kerb and wears through lane paint.
          float silt=smoothstep(6.7,9.4,d+1.7*(b.b-.5))*road*near;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.26,.18)*(.45+c.b),silt*.56);
          float wear=1.-near*.65*smoothstep(.55,.78,c.b*.7+b.b*.3);
          float cross_=step(max(g.x,g.y),10.5);
          float along=g.x<g.y?p.y:p.x; float dash=step(fract(along/9.),.5);
          float mk=(1.-smoothstep(.22,.22+aa,d))*dash*(1.-cross_)+(1.-smoothstep(.16,.16+aa,abs(d-8.3)))*(1.-cross_);
          float zm=max(g.x,g.y), za=max(fwidth(zm),.02), zf=abs(fract(d/2.4)-.5)*2.4; float zeb=smoothstep(9.8-za,9.8+za,zm)*(1.-smoothstep(14.-za,14.+za,zm))*step(d,7.5)*smoothstep(.6-aa,.6+aa,zf);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.95,.9),clamp(mk+zeb*.7,0.,1.)*road*far*wear);
          totalEmissiveRadiance+=vec3(.05,.9,.8)*mk*road*far*(1.05-oT.y); oGlow+=vec3(.02,.3,.28)*mk*road*far*(1.-oT.y);
        }
        // what the ground is made of here
        float pick=pDice(211.)*.5+.25, reefy=smoothstep(.52,.74,a.b*.55+b.b*.45)*smoothstep(-60.,0.,vOW.y);
        int pm=pave>1.5?${PM.asphalt}:pave>.5?${PM.stone}:city>.5?${PM.plaster}:vd<215.?${PM.basalt}:steep>pick?${PM.rock}:reefy>pick?${PM.reef}:${PM.sand};
        surf(pm,vOW,wn,(vOW-cameraPosition)/dist,oSun*step(.02,oT.y),dist,pm==${PM.reef}?.75:1.,diffuseColor.rgb,normal); }`);
  };
  { // nine pieces that share one list of corners, so the ones behind you are not drawn
    const all = g.index.array, n = GN / 3, L = [...Array(9)].map(() => []); for (let i = 0; i < all.length; i += 6) { const q = i / 6, k = Math.min(q % GN / n | 0, 2) + Math.min((q / GN | 0) / n | 0, 2) * 3; for (let e = 0; e < 6; e++) L[k].push(all[i + e]); }
    for (const l of L) { const t = new THREE.BufferGeometry(); Object.assign(t.attributes, g.attributes); t.setIndex(l); const b = new THREE.Box3(), v = V(); for (const i of l) b.expandByPoint(v.fromBufferAttribute(g.attributes.position, i)); t.boundingBox = b; t.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const M = new THREE.Mesh(t, tm); M.boundingSphere = t.boundingSphere; M.userData.nocast = true; farMesh(scene, M, 1150); } }

  // static batches
  const sm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); sm.defines = { PBR: 1, PBR_WORLD: 1 };
  sm.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 aWin; attribute float aEmi; varying vec3 vWin; varying float vEmi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin=aWin; vEmi=aEmi;');
    s.uniforms.rA = Rooms.u; s.fragmentShader = 'varying vec3 vWin; varying float vEmi; float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n' + s.fragmentShader.replace('void main() {', () => ROOM_GLSL + 'void main() {').replace('#include <emissivemap_fragment>', `
      float nite=1.-oT.y, dd=length(vOW-cameraPosition), near=smoothstep(120.,30.,dd);
      vec3 wn=inverseTransformDirection(normal,viewMatrix), an=abs(wn), V=(vOW-cameraPosition)/dd;
      vec2 uw=an.y>.6?vOW.xz:an.x>an.z?vOW.zy:vOW.xy; vec4 a=texture2D(oN,uw*.03), b=texture2D(oN,uw*.17), st=texture2D(oN,uw*vec2(.07,.006));
      float solid=1.-smoothstep(.05,.3,vEmi), pShow=1.; vec3 raw=vColor.rgb;
      diffuseColor.rgb*=mix(1.,(.84+.34*a.b)*(.86+.28*b.b)*(an.y>.6?1.:.86+.28*st.b),solid);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.36,.6,.42),solid*smoothstep(.5,.68,a.b+(b.b-.5)*.4)*smoothstep(38.,0.,vOW.y)*.4); // algae climbs from the seabed
      float town=solid*max(step(max(abs(vOW.x),abs(vOW.z)),${(CITY + 14).toFixed(1)}),step(${HALF}.,max(abs(vOW.x),-vOW.z))), upright=1.-smoothstep(.1,.4,an.y); // years of weather on the city's buildings
      vec4 run=texture2D(oN,vec2(uw.x*.31+.13,vOW.y*.014)), fine=texture2D(oN,uw*.7);
      diffuseColor.rgb*=1.-town*upright*(.34*smoothstep(.5,.74,run.b)*smoothstep(.3,.65,a.b)+.2*(1.-smoothstep(0.,4.,vOW.y)));      // streaks run down the walls
      diffuseColor.rgb*=1.+town*(fine.b-.5)*.5*near;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.185,.14)*(.35+1.1*a.b)*(.7+.6*b.b),town*smoothstep(.6,.9,wn.y)*(.6+.35*b.b)); // silt settles on every ledge and roof
      vec3 bn=an.y>.6?vec3(b.r-.5,0.,b.g-.5):an.x>an.z?vec3(0.,b.g-.5,b.r-.5):vec3(b.r-.5,b.g-.5,0.); vec3 wb=wn+bn*.5*near*solid;
      // Staggered stone courses on the solid street-level walls.
      vec2 block=uw/vec2(2.4,.76), pixel=max(fwidth(block),vec2(.001));
      block.x+=.5*mod(floor(block.y),2.);
      vec2 seam=abs(fract(block+.5)-.5);
      vec2 mortar=1.-smoothstep(vec2(.009,.026)-pixel,vec2(.009,.026)+pixel,seam);
      float stone=solid*near*(1.-smoothstep(3.,6.,vOW.y))*(1.-step(.5,vWin.z))*(1.-smoothstep(.02,.1,an.y));
      float bevel=exp(-fract(block.y)*16.)-exp((fract(block.y)-1.)*16.);
      diffuseColor.rgb*=1.+stone*(.23*(h21(floor(block))-.5)-.46*max(mortar.x,mortar.y)+.29*bevel);
      if(vWin.z>.5){ vec3 T=normalize(vec3(wn.z,0.,-wn.x));
        int ws=int(vWin.z*.01+.001); // window style, see buildings.js. 6 is a plain pane, measured in game units
        vec2 cs=ws==6?vec2(1.):vec2(ws==0?2.6:ws==1?1.7:ws==2?2.4:ws==3?3.2:ws==4?3.6:3.9,ws==5?7.2:4.8);
        vec4 R=ws==0?vec4(.23,.2,.77,.82):ws==1?vec4(.035,.21,.965,.985):ws==2?vec4(.03,.3,.97,.8):ws==3?vec4(.22,.16,.78,.88):ws==4?vec4(.13,.05,.87,.8):ws==5?vec4(.05,.14,.95,.7):vec4(-9.,-9.,9.,9.);
        vec2 q=vWin.xy,id=ws==6?vec2(0.):floor(q),f=q-id,aa=fwidth(q)*.7+.002,lip=vec2(.16,.17)/cs; float farW=smoothstep(130.,280.,dd),detail=1.-smoothstep(45.,120.,dd);
        // the glass sits back in the wall, so the line of sight meets the side of the opening first when you look along the street
        float cz=max(-dot(V,wn),.03), px=length(dFdx(V))*.5+length(dFdy(V))*.5; vec2 run=vec2(dot(V,T),V.y)/cz; float deep=(ws==1?.07:ws==6?0.:ws==5?.3:.42)*(1.-smoothstep(70.,130.,dd)); vec2 g=f+clamp(run*deep,-1.6,1.6)/cs;
        #define HOLE(F,G) { vec2 e_=min(F-R.xy+G,R.zw+G-F)/aa; h_=clamp(min(e_.x,e_.y)+.5,0.,1.); if(ws==3&&F.y>.58){ float s0=max(aa.x,aa.y)*3.; h_*=1.-smoothstep(1.-s0,1.+s0,length((F-vec2(.5,.58))/(vec2(.28,.3)+G))); } }
        float h_,w,fr,w1; HOLE(f,vec2(0.)) w=h_; HOLE(f,lip) fr=h_; HOLE(g,vec2(0.)) w1=h_;
        float cover=(R.z-R.x)*(R.w-R.y)*(ws==3?.85:1.); fr=(fr-w)*(1.-farW); if(ws!=6) w=mix(w,cover,farW); float jamb=w*(1.-w1)*(1.-farW); w-=jamb;
        if(ws!=1&&ws<5){ // cut stone between the windows
          vec2 bk=vec2(q.x*cs.x/1.5,q.y*cs.y/.6), bp=max(fwidth(bk),vec2(.001)); bk.x+=.5*mod(floor(bk.y),2.); vec2 sm=abs(fract(bk+.5)-.5); vec2 jt=1.-smoothstep(vec2(.012,.03)-bp,vec2(.012,.03)+bp,sm);
          diffuseColor.rgb*=1.+near*detail*(1.-w)*(1.-jamb)*(1.-fr)*(.2*(h21(floor(bk))-.5)-.32*max(jt.x,jt.y)); }
        if(ws==1) diffuseColor.rgb*=mix(1.,.5,(1.-w)*step(f.y,R.y)*(1.-farW)); // dark panels hide the floors of a glass wall
        // offices light up several bays at a time, homes one room at a time
        float rn=ws==1||ws==5?4.:ws==0||ws==2?3.:2.; vec2 lid=vec2(floor(id.x/rn),id.y); float sd=mod(floor(vWin.z+.5),100.);
        float r=h21(lid+sd*7.3),r2=h21(lid.yx+sd+3.),on=ws>4?1.:1.-smoothstep(.5,.52,r);
        vec3 lc=r2>.86?vec3(.74,.9,1.):mix(vec3(1.,.66,.34),vec3(1.,.84,.6),r2);
        // glazing bars and a pale sill. The sides of the opening are stone, dark above and light below
        vec2 bar=vec2(.045)/cs, bars=1.-smoothstep(bar-aa,bar+aa,abs(g-vec2(.5,ws==5?.56:R.y+(R.w-R.y)*.72))); if(ws==1||ws==2||ws==6) bars=vec2(0.);
        vec2 rim=min(g-R.xy,R.zw-g)*cs; float sash=ws==6?0.:1.-smoothstep(.07,.09,min(rim.x,rim.y)); float frame=max(max(bars.x,bars.y),sash)*detail*w;
        vec3 paintw=ws==1||ws==2?vec3(.1,.12,.13):ws==5?vec3(.09,.08,.07):mix(vec3(.42,.4,.34),vec3(.1,.16,.17),step(.5,fract(sd*.37)));
        diffuseColor.rgb*=1.-jamb*(g.y<R.y?.1:g.y>R.w?.74:.5); diffuseColor.rgb=mix(diffuseColor.rgb,paintw,frame); w-=frame;
        if(ws==3) diffuseColor.rgb*=1.-.3*jamb*step(.58,g.y);
        float soft=(1.-smoothstep(0.,.45,min(rim.x+.1,rim.y+.1)))*detail*w; // the wall shades the edge of the glass
        // the room behind it
        bool house=ws==6&&sd>50.5; vec2 size=ws==6?vec2(7.2,house?4.6:6.4):vec2(cs.x*rn,ws==5?6.4:4.45); vec2 at=ws==6?q:vec2((g.x+id.x-lid.x*rn)*cs.x,g.y*cs.y); float rid=dot(lid,vec2(7.13,3.71))+sd*1.37, pickr=h21(lid+sd*3.1); vec3 in_;
        float home=ws==4||house||(ws==0||ws==3)&&fract(sd*.61)<.65?1.:0., noon=oT.y; if(home<.5&&ws<5) on*=1.-nite*step(.3,r);
        int kind=ws>4&&!house?5+int(floor(h21(vec2(floor(lid.x/2.)+sd,2.))*2.999)):home>.5?2+int(floor(pickr*2.999)):pickr<.72?0:1;
        float busy=(ws>4?.72:home>.5?mix(.95,.7,noon):mix(.5,.95,noon))*step(.5,on), k1=smoothstep(200.,110.,dd); vec3 day_=mix(vec3(.05,.16,.2)*noon,lc*.34,on); in_=day_;
        if(w>.004&&k1>0.) in_=mix(day_,room(at,run,size,dd,1./cz,px,rid,kind,on*(.5+.28*nite),noon,lc,busy),k1);
        // curtains and blinds hang just behind the glass
        float cl=h21(id+sd), drop=(g.y-R.y)/(R.w-R.y), sidew=.1+.22*h21(lid+sd+1.), cx=(g.x-R.x)/(R.z-R.x), hang=0.; vec3 cc=mix(vec3(.5,.47,.4),vec3(.36,.2,.17),step(.6,h21(lid+sd*2.))); cc=mix(cc,vec3(.2,.3,.34),step(.8,h21(lid+sd*5.)));
        if(home>.5&&ws<5&&cl>.3){ float e1=min(cx,1.-cx); hang=1.-smoothstep(sidew-.01,sidew+.01,e1+.012*sin(g.y*19.+oT.x*.5+rid)); cc*=.72+.3*sin(cx*95.+2.*sin(g.y*5.)); }
        else if(ws<5&&ws!=1&&cl>.25){ hang=smoothstep(-.01,.01,drop-1.+.5*h21(id.yx+sd*3.)); cc=vec3(.5,.49,.44)*(.78+.22*detail*sin(g.y*cs.y*40.)); }
        in_=mix(in_,cc*(vec3(.1,.3,.36)*noon+lc*on*.24),hang*.94*(1.-farW)); in_*=1.-.45*soft;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.014,.016),w); diffuseColor.rgb*=1.+fr*(f.y<R.y?.45:-.28);
        totalEmissiveRadiance+=in_*w*(.95+.25*nite); oGlow+=lc*w*on*nite*.1*r2*(1.-hang*.6);
        vec3 rf=reflect(V,normalize(wn+bn*.08+vec3(h21(id)-.5,h21(id+9.)-.5,h21(id+5.)-.5)*.035)); vec3 env=oceanCol(rf); float fz=1.-cz; totalEmissiveRadiance+=env*env*w*((ws==1?.13:.06)+.85*fz*fz*fz*fz)*(.8+.4*a.b);
        wb=mix(wb,wn,w); pShow=1.-w-frame; }
      normal=normalize((viewMatrix*vec4(wb,0.)).xyz);
      // what it is made of, judged by its paint: timber is brown, hulls and girders are dark grey, temples are pale
      float hi=max(raw.r,max(raw.g,raw.b)), lo=min(raw.r,min(raw.g,raw.b)), sat=(hi-lo)/max(hi,.001);
      int pm=wn.y>.75&&town>.5?${PM.plaster}:raw.r>raw.b*1.55&&raw.g<raw.r*.86&&hi<.34&&(vWin.z>.5?min(distance(vOW.xz,vec2(${GULP.x}.,${GULP.z}.)),distance(vOW.xz,vec2(${CRUDE.x}.,${CRUDE.z}.)))<330.:vWin.z>-.5)?${PM.wood}:hi<.2&&sat<.22&&vWin.z<.5?${PM.steel}:vOW.y<6.&&an.y<.1&&vWin.z<.5&&town>.5||hi>.5&&sat<.35?${PM.stone}:${PM.plaster};
      surf(pm,vOW,wn,V,oSun*step(.02,oT.y),dd,solid*pShow*(pm==${PM.steel}?.5:1.),diffuseColor.rgb,normal); pRough=mix(.07,pRough,pShow);
      totalEmissiveRadiance+=diffuseColor.rgb*vEmi*(.42+.38*nite); oGlow+=diffuseColor.rgb*vEmi*smoothstep(.35,.8,vEmi)*(.12+.5*nite);`);
  };
  bakeChunks(scene, sm, 1150);

  makeSigns(scene, SIGNS); // signs, all from one atlas

  // glows
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const d = dot.getContext('2d'), r = d.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.18, 'rgba(255,255,255,.42)'); r.addColorStop(.5, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); d.fillStyle = r; d.fillRect(0, 0, 64, 64); }
  const dt = new THREE.CanvasTexture(dot);
  const gm = new THREE.PointsMaterial({ map: dt, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, size: 1, toneMapped: false }); gm.defines = { GLOW: 1 };
  gm.onBeforeCompile = s => { s.vertexShader = 'attribute float aS;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size*aS*(.55+.65*(1.-oT.y));'); };
  const makeGlows = (list, far) => { const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(a => a.slice(0, 3)), 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(a => a[4].toArray()), 3)); gg.setAttribute('aS', new THREE.Float32BufferAttribute(list.map(a => a[3]), 1));
    const pts = new THREE.Points(gg, gm); pts.frustumCulled = false; return farMesh(scene, pts, far); };
  makeGlows(GLOWS, 1150);

  // instanced plants and rocks
  const inst = (geo, m, list, fn) => { const M = new THREE.InstancedMesh(geo, m, list.length); list.forEach((e, i) => fn(M, e, i)); M.frustumCulled = false; scene.add(M); return M; };
  const split = (L, n) => { const o = []; for (const e of L) { const k = Math.floor(e[0] / n) + ',' + Math.floor(e[1] / n); (o[k] ??= []).push(e); } return Object.values(o); };
  const leaf = []; for (let i = 0; i < 16; i++) { const y = .04 + i * .055, a = i * 2.4, s = new THREE.PlaneGeometry(.026, .2, 1, 3); { const p = s.attributes.position; for (let q = 0; q < p.count; q++) { const u = (p.getY(q) + .1) / .2; p.setX(q, p.getX(q) * (.35 + Math.sin(u * 2.9) * .9)); p.setZ(q, u * u * .03); } } s.translate(0, .1, 0); leaf.push(paint(s, ['#8c9a35', '#6b8a3a', '#a39a3c'][i % 3], mat(0, y, 0, 0, a, -.75))); }
  for (const a of [0, 1.57]) leaf.push(paint(new THREE.PlaneGeometry(.009, 1, 1, 6), '#8a8f3c', mat(0, .5, 0, 0, a, 0)));
  const kg = merge(leaf), km = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); km.defines = { GLOSS: '.25' };
  km.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float f=instanceMatrix[3].x*.05+instanceMatrix[3].z*.07; float q=position.y*position.y; transformed.x+=sin(oT.x*.8+f+position.y*2.5)*.1*q; transformed.z+=cos(oT.x*.6+f*1.3+position.y*2.)*.08*q; }`); };
  km.onBeforeCompile = (f => s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { float kd=length(vOW-cameraPosition); if(kd<11.&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>(kd-3.)/8.) discard; }`); })(km.onBeforeCompile); // blades melt away near the camera
  const chunk = (L, n, geo, m, fn) => split(L, n).forEach(l => { const M = inst(geo, m, l, fn); M.computeBoundingSphere(); M.boundingSphere.radius += 15; M.frustumCulled = true; M.userData.far = 1150; });
  chunk(KELP, 230, kg, km, (M, [x, z, h], i) => M.setMatrixAt(i, mat(x, groundAt(x, z) - .5, z, 0, x * 3, 0, h * .8, h, h * .8)));
  const CG = Reef.kinds(); // staghorn, brain coral, sea fan, tube sponge
  const CC = REEF_COLS.map(col), cm = new THREE.MeshLambertMaterial({ vertexColors: true }); cm.defines = { PBR: 1, PBR_WORLD: 1 }; cm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `{ vec3 wn=inverseTransformDirection(normal,viewMatrix), v=vOW-cameraPosition; float d=length(v); surf(${PM.reef},vOW*1.6,wn,v/d,vec3(0.),d,.7,diffuseColor.rgb,normal); }`); };
  CG.forEach((geo, k) => Reef.plant(scene, geo, cm, CORAL.filter((_, i) => i % 4 === k), (M, [x, z, s], i) => { M.setMatrixAt(i, mat(x, groundAt(x, z) - .15, z, 0, x * 7, 0, s)); M.setColorAt(i, CC[Math.floor(hash2(x, z) * 7)]); }));
  CORAL.forEach(([x, z, s], i) => Solids.coral(i % 4, x, z, s));
  const rg = new THREE.IcosahedronGeometry(1, 4); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const k = .75 + noise(p.getX(i) * 3 + 9, p.getY(i) * 3 + p.getZ(i) * 2 + 5) * .5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rg.computeVertexNormals(); }
  const rkm = new THREE.MeshLambertMaterial({ color: '#7d8a92' }); rkm.defines = { PBR: 1, PBR_WORLD: 1 }; rkm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `
    { vec3 wn=inverseTransformDirection(normal,viewMatrix); vec4 a=texture2D(oN,vOW.xz*.06+vOW.y*.04), b=texture2D(oN,vec2(vOW.x+vOW.z,vOW.y*1.6)*.12); diffuseColor.rgb*=(.7+.6*a.b)*(.8+.4*b.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.33,.14)*(.5+b.b),smoothstep(.3,.8,wn.y+(a.b-.5))*.7); normal=normalize(normal+(viewMatrix*vec4((a.r-.5)*.5,(b.g-.5)*.5,(a.g-.5)*.5,0.)).xyz); vec3 v=vOW-cameraPosition; float d=length(v); surf(a.b*.6+b.b*.4>.6?${PM.reef}:${PM.rock},vOW,wn,v/d,oSun*step(.02,oT.y),d,1.,diffuseColor.rgb,normal); }`); };
  { const M = inst(rg, rkm, ROCK, (M, [x, z, s], i) => M.setMatrixAt(i, mat(x, groundAt(x, z), z, x, z, 0, s, s * .85, s * 1.1))); M.computeBoundingSphere(); M.userData.far = 1150; }

  // seagrass meadows. They use hash2 rather than srand so the city layout stays the same
  const GRASS = []; for (let i = 0; i < 60000; i++) { const x = (hash2(i, 1.7) - .5) * 1640, z = (hash2(i, 5.3) - .5) * 1640, y = groundAt(x, z); if (!isWild(x, z) || y < -25 || y > 75 || noise(x * .022 + 7, z * .022) < .56 - .1 * hash2(i, 3.3) || Math.hypot(x - VOLC.x, z - VOLC.z) < 235 || Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 95) continue; GRASS.push([x, z, .7 + hash2(i, 9.1) * 1.5]); }
  const blade = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .1 + (i % 5) * .3, b = new THREE.PlaneGeometry(.15, 1, 1, 3), p = b.attributes.position; for (let q = 0; q < p.count; q++) { const u = p.getY(q) + .5; p.setX(q, p.getX(q) * (1 - u * .85)); p.setZ(q, u * u * .35); } b.translate(0, .5, 0); const k = paint(b, (x, y) => col('#2f6a3a').lerp(col('#a9c25a'), clamp(y, 0, 1)), mat(Math.sin(a) * r, 0, Math.cos(a) * r, 0, a, 0, 1, .7 + (i % 4) * .2, 1)); const n = k.attributes.normal; for (let q = 0; q < n.count; q++) n.setXYZ(q, n.getX(q) * .3, .9, n.getZ(q) * .3); blade.push(k); }
  const gsm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); gsm.defines = { GLOSS: '.1' };
  gsm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 o=instanceMatrix[3].xyz; float q=position.y*position.y; transformed*=smoothstep(170.,110.,distance(o,cameraPosition)); transformed.x+=sin(oT.x*1.1+o.x*.12+o.z*.05)*.22*q; transformed.z+=cos(oT.x*.8+o.z*.1)*.16*q; }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal*=gl_FrontFacing?1.:-1.;'); };
  split(GRASS, 120).forEach(l => { const M = inst(blade.g ??= merge(blade), gsm, l, (M, [x, z, s], i) => M.setMatrixAt(i, mat(x, groundAt(x, z) - .1, z, 0, x * 5, 0, s * 1.1, s, s * 1.1))); M.computeBoundingSphere(); M.frustumCulled = true; M.userData = { nocast: true, far: 175 }; });

  // the Human Aquarium's glass
  const gl = new THREE.Mesh(new THREE.SphereGeometry(23, 28, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#bff4ff', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })); gl.position.copy(POI.dome); scene.add(gl);

  // sea surface
  const sf = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600, 120, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...OC, uSun: { value: V(0, 1, 0) } },
    vertexShader: `uniform vec4 oT; varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; w.y+=sin(w.x*.045+oT.x*1.1)*1.1+sin(w.z*.06-oT.x*.9)*.9; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `uniform vec4 oT; uniform vec3 uSun; varying vec3 w; ${OCEAN_GLSL} ${SKY_GLSL}
      void main(){ vec3 d=w-cameraPosition; float l=length(d); d/=l; vec2 p=w.xz; float t=oT.x, nr=smoothstep(260.,20.,l), md=smoothstep(900.,120.,l);
      vec4 A=surfaceRipple(p,t); vec2 ripple=A.rg-.5;
      vec4 B=texture2D(oN,p*.017-vec2(t*.007,-t*.005)), C=texture2D(oN,p.yx*.06+vec2(t*.016,t*.011));
      vec2 s=ripple*.7+(B.rg-.5)*.7*md+(C.rg-.5)*.5*nr; s+=vec2(cos(p.x*.045+t*1.1)*.05,cos(p.y*.06-t*.9)*.054); float c=caus(p*1.4,t*1.3,ripple*.06); vec3 o; float a=1.;
      if(oT.w<.5){ // from below: a bright window straight up, a mirror of the deep around it
        vec3 n=normalize(vec3(s.x*.8,1.,s.y*.8)); float cs=dot(d,n); vec3 base=oceanCol(d); // Snell’s window at the water-to-air critical angle, softened over one pixel.
        const float eta=1.333;
        float critical=sqrt(1.-1./(eta*eta)), edge=clamp(fwidth(cs),.012,.085);
        float win=smoothstep(critical-edge,critical+edge,cs);
        vec3 skyRay=refract(d,-n,eta);
        o=mix(oceanCol(reflect(d,-n)*vec3(1.,.6,1.))*.95,oUp.rgb*(1.02+.35*(B.b-.5))+.06*oT.y,win); o+=c*oUp.rgb*(.1+.4*win)*(.3+.7*oT.y)*md;
        float sn=max(dot(skyRay,uSun),0.); o+=(pow(sn,220.)*1.6+pow(sn,14.)*.32)*win*vec3(1.,.96,.82)*(.15+.85*oT.y);
        float f=1.-exp(-pow(l*oT.z*.8,1.35)); o=mix(o,base,f); a=.95; }
      else { // from above: sky reflection, sun glitter, foam on the crests
        vec3 n=normalize(vec3(s.x*.55,1.,s.y*.55)); vec3 r=reflect(d,n); r.y=abs(r.y); float fr=.0204+.9796*pow(1.-clamp(dot(-d,n),0.,1.),5.);
        float hh=sin(p.x*.045+t*1.1)*.55+sin(p.y*.06-t*.9)*.45; vec3 deep=mix(vec3(.0,.1,.19),vec3(.02,.42,.46),clamp(.35+hh*.22+(A.b-.5)*1.3,0.,1.))*(.12+.88*oT.y);
        o=mix(deep,skyCol(r,uSun),clamp(fr,0.,1.)); o+=pow(max(dot(r,uSun),0.),350.)*vec3(1.,.9,.7)*2.2*(.1+.9*oT.y); o+=pow(max(dot(r,uSun),0.),24.)*vec3(1.,.75,.45)*.16;
        float foam=smoothstep(.63,.8,B.b*.62+C.b*.42+hh*.07)*(.35+.65*smoothstep(.4,.6,texture2D(oN,p*.21-t*.01).b))*smoothstep(420.,40.,l); o=mix(o,vec3(.85,.96,1.)*(.2+.8*oT.y),foam*.6);
        vec3 hz=skyCol(normalize(vec3(d.x,.015,d.z)),uSun); o=mix(o,hz,1.-exp(-pow(l*.0011,1.6))); a=.985; }
      gl_FragColor=vec4(o,a); }` }));
  sf.position.y = SURF; sf.renderOrder = 2; scene.add(sf);

  // sky / open water backdrop
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...OC, uSun: sf.material.uniforms.uSun },
    vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
    fragmentShader: `uniform vec4 oT; uniform vec3 uSun; varying vec3 d; ${OCEAN_GLSL} ${SKY_GLSL} void main(){ vec3 v=normalize(d); vec3 c=oceanCol(v); if(oT.w>.5){ c=skyCol(v,uSun); float dc=dot(v,uSun); c+=smoothstep(.9988,.9993,dc)*vec3(1.6,1.45,1.1); vec4 cl=clouds(v,uSun); c=mix(c,cl.rgb,cl.a); } gl_FragColor=vec4(c,1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // sunbeams that travel with the camera
  const rays = new THREE.Group(), rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: OC,
    vertexShader: `varying vec2 u; varying float s; void main(){ u=uv; s=modelMatrix[3].x*.1+modelMatrix[3].z*.13; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec4 oT; uniform vec4 oUp; varying vec2 u; varying float s; void main(){ float e=sin(u.x*3.14159); float a=e*e*smoothstep(0.,.75,u.y)*(.5+.5*sin(oT.x*.35+s))*.13*oT.y*(1.-oT.w); gl_FragColor=vec4(oUp.rgb*a,1.); }` });
  const rg2 = new THREE.PlaneGeometry(1, 1); for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(rg2, rm); m.userData = { x: rnd(-220, 220), z: rnd(-220, 220), w: rnd(8, 26) }; rays.add(m); } scene.add(rays);

  // drifting specks
  const mk = new THREE.BufferGeometry(); mk.setAttribute('position', new THREE.Float32BufferAttribute([...Array(1000 * 3)].map(() => Math.random() * 90), 3));
  const snow = new THREE.Points(mk, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: OC, vertexShader: `uniform vec4 oT; varying float a; void main(){ vec3 p=position+vec3(sin(oT.x*.2+position.y)*2.,-oT.x*.7,oT.x*.3); p=mod(p-cameraPosition,90.)-45.+cameraPosition; vec4 m=viewMatrix*vec4(p,1.); a=smoothstep(45.,20.,length(m.xyz))*step(p.y,${SURF}.)*.5; gl_PointSize=clamp(46./-m.z,1.,5.); gl_Position=projectionMatrix*m; }`, fragmentShader: `varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(.85,1.,.97,a*smoothstep(.5,.1,d)); }` })); snow.frustumCulled = false; scene.add(snow);

  Outer.init(scene, { terrain: tm, build: sm, makeGlows, dot: dt, kelpGeo: kg, kelp: km, corals: CG, coralCols: CC, coral: cm, rockGeo: rg, rock: rkm, bladeGeo: blade.g ??= merge(blade), grass: gsm });

  // the Expressway: streaks flowing along the curve
  const N2 = 1500, st = new Float32Array(N2 * 3), sd = [...Array(N2)].map(() => [Math.random(), Math.random() * TAU, Math.sqrt(Math.random()) * 8]); const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(st, 3));
  const em = new THREE.PointsMaterial({ map: dt, color: '#7dfcff', size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); em.defines = { GLOW: 1 }; const ex = new THREE.Points(eg, em); ex.frustumCulled = false; scene.add(ex);
  const ring = new THREE.TorusGeometry(10, .35, 6, 28), ringM = new THREE.MeshBasicMaterial({ color: '#39e6ff', toneMapped: false }); for (let i = 0; i < 360; i += 15) { const m = new THREE.Mesh(ring, ringM); m.position.copy(STREAM_PTS[i]); m.lookAt(STREAM_PTS[i].clone().add(STREAM_TAN[i])); m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); }

  return { rays, dotTex: dt, sun: sf.material.uniforms.uSun.value,
    update(cam, t) {
      Outer.update(cam, t);
      sf.position.x = Math.round(cam.x / 30) * 30; sf.position.z = Math.round(cam.z / 30) * 30;
      for (const m of rays.children) { const u = m.userData, wx = ((u.x - cam.x) % 440 + 660) % 440 - 220 + cam.x, wz = ((u.z - cam.z) % 440 + 660) % 440 - 220 + cam.z; m.position.set(wx, SURF - 75, wz); m.scale.set(u.w, 150, 1); m.rotation.set(0, Math.atan2(cam.x - wx, cam.z - wz), .18); }
      for (let i = 0; i < N2; i++) { const s = sd[i], f = (s[0] + t * .012) % 1 * 360, k = f | 0, u = f - k, a = STREAM_PTS[k], b = STREAM_PTS[(k + 1) % 360], an = s[1] + t * .5; st[i * 3] = lerp(a.x, b.x, u) + Math.cos(an) * s[2] * -STREAM_TAN[k].z; st[i * 3 + 1] = lerp(a.y, b.y, u) + Math.sin(an) * s[2]; st[i * 3 + 2] = lerp(a.z, b.z, u) + Math.cos(an) * s[2] * STREAM_TAN[k].x; }
      eg.attributes.position.needsUpdate = true;
    } };
}
