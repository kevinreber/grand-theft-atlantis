// ---------------------------------------------------------------------------
// outer.js: the sea beyond Atlantis. Its ground, its wildlife patches, the
// Conveyor (the long express current) and what is loaded when.
//
// The old square around Atlantis is one mesh made at startup (world.js). All the
// rest is split into tiles, and a tile is made the first time the camera comes
// near it, so a bigger map costs nothing while the game loads. The towns in
// towns.js are built the same way: a little in every frame, nearest place first.
// ---------------------------------------------------------------------------
const TILE = 180, TN = 30, TS = TILE / TN;                       // tile size, cells along a side, size of a cell (the same 6 units as HM)
const NEAR = 1000;                                               // beyond this the fog hides everything
const GULP = { x: -1764, z: 504 }, CRUDE = { x: -900, z: -1720 }, BRR = { x: 330, z: -1760 }, LAKE = { x: -1585, z: 655, r: 78 };
const BRIDGE = { x: -2352, z0: -1000, z1: -1600, y: 45 }, ROCKPEN = { x: -1965, z: -1330 };

const RLYEH = { x: 1560, z: -1760 }, ashy = (x, z) => 1 - smooth(170, 380, Math.hypot(x - CINDER.x, z - CINDER.z)), drowned = (x, z) => 1 - smooth(200, 520, Math.hypot(x - RLYEH.x, z - RLYEH.z)); // where Barnaclysm walks, and where Cthulhu sleeps
const HARBOR = { x: 1560, z: 470 };                             // the statue stands here
const bump = (x, z, p, r0, r1) => 1 - smooth(r0, r1, Math.hypot(x - p.x, z - p.z));
// how much a place belongs to each kind of sea bed
const dryness = (x, z) => bump(x, z, GULP, 420, 720), cold = (x, z) => smooth(-1180, -1420, z) * smooth(-420, -180, x) * smooth(1010, 720, x), oily = (x, z) => bump(x, z, CRUDE, 230, 520);
function outerHeight(x, z) {
  const r = Math.max(Math.abs(x), Math.abs(z)), away = smooth(930, 1250, r);
  let h = fbm(x * .011 + 40, z * .011 + 9) * 46 - 8 + (noise(x * .0023 + 11, z * .0023 + 4) - .5) * 74 * away;
  // mesas in the desert: flat tops and steep walls
  const dry = dryness(x, z); if (dry > 0) {
    const town = smooth(150, 260, Math.hypot(x - GULP.x, (z - GULP.z) * .8)) * smooth(104, 170, Math.hypot(x - LAKE.x, z - LAKE.z)), m = noise(x * .0078 + 5.3, z * .0078 + 2.1) + (noise(x * .05, z * .05) - .5) * .05;
    const mesa = (smooth(.6, .645, m) * (34 + 22 * noise(x * .004, z * .004 + 8)) + smooth(.72, .75, m) * 26) * town;
    h = lerp(h, 6 + noise(x * .02, z * .02) * 5 * town + mesa, dry);
    h = lerp(h, -16, bump(x, z, LAKE, LAKE.r * .55, LAKE.r + 14));
  }
  h = lerp(h, -4 + noise(x * .03, z * .03) * 5, bump(x, z, CRUDE, 190, 330));
  h = lerp(h, 9 + noise(x * .025, z * .025) * 4, bump(x, z, BRR, 190, 330));
  // San Fransquidsco, the bay north of it, the far end of the bridge, and Alcatrawl rock
  const sf = rectD(x, z, SFC.x - SFC.half - 14, SFC.z - SFC.half - 14, SFC.x + SFC.half + 14, SFC.z + SFC.half + 14);
  if (sf < 420) {
    h = lerp(sfHeight(x, z), h, smooth(4, 130, sf));
    h = lerp(h, -62 + noise(x * .02, z * .02) * 16, 1 - smooth(0, 92, rectD(x, z, -2720, -1470, -1740, -1116)));
  }
  if (z < -1000 && x < -1700) { h = lerp(h, BRIDGE.y - 1, bump(x, z, { x: BRIDGE.x, z: -1665 }, 74, 190)); const q = Math.hypot(x - ROCKPEN.x, z - ROCKPEN.z) + (noise(x * .05, z * .05) - .5) * 22; h = lerp(h, 36, 1 - smooth(74, 122, q)); }
  // New Orca: an island and a river bank, both flat, with a deep river and a harbour between them
  const ny = Math.min(boxD(NYC, x, z), boxD(BKN, x, z)) - 14; if (ny < 420) {
    h = lerp(h, -74 + noise(x * .02, z * .02) * 12, Math.max(1 - smooth(60, 240, ny), 1 - smooth(0, 170, rectD(x, z, 1380, 240, 2000, 640))));
    h = lerp(NYC.base, h, smooth(3, 62, ny)); h = lerp(h, -16, bump(x, z, HARBOR, 46, 92));
  }
  h = lerp(h, 4 + noise(x * .03, z * .03) * 3, bump(x, z, RLYEH, 150, 330));
  { const a = Math.hypot(x - CINDER.x, z - CINDER.z); if (a < 420) { let c = -6 + noise(x * .03, z * .03) * 9; for (let i = 0; i < 9; i++) { const q = i * .7 + .3, r = 205 + 60 * hash2(i, 2), e = Math.hypot(x - CINDER.x - Math.sin(q) * r, z - CINDER.z - Math.cos(q) * r), R = 34 + 26 * hash2(i, 5); if (e < R) c += e < R * .22 ? R * .62 : R * .8 * (1 - e / R); } h = lerp(c, h, smooth(260, 420, a)); } } // a ring of small cinder cones
  if (x > 0 && x < 1060 && z > 0) h -= 135 * (1 - smooth(18, 105, segDist(x, z, TR) + (noise(x * .03, z * .03) - .5) * 26)) * smooth(1060, 920, x); // the end of Midnight Trench climbs out through the hills
  // hills: round Atlantis, and along the edge of the world
  const jag = r + (noise(x * .012, z * .012) - .5) * 70, e = Math.min(x - WORLD.x0, z - WORLD.z0, WORLD.x1 - x, Math.abs(x) > HALF ? WORLD.z1 - z : 1e9) + (noise(x * .015, z * .015) - .5) * 50 * away;
  const rim = smooth(770, 930, jag) * (1 - smooth(935, 1090, r)) * (1 - .9 * pass(x, z)), edge = 1 - smooth(20, 150, e);
  return h + Math.max(rim, edge) * rimLift(x, z);
}

const outside = (x, z) => x < -HALF || z < -HALF || x > HALF;

// --- districts -----------------------------------------------------------------------------------------------
DISTRICTS.unshift(
  ['Alcatrawl', (x, z) => Math.hypot(x - ROCKPEN.x, z - ROCKPEN.z) < 135],
  ['The Golden Bait Bridge', (x, z) => Math.abs(x - BRIDGE.x) < 60 && z < -1022 && z > -1640],
  ["Fisherman's Warp", (x, z) => inSF(x, z, 130) && z < SFC.z - SFC.half + 84 && z > SFC.z - SFC.half - 130],
  ['Nob Krill', (x, z) => inSF(x, z, 12) && x > SFC.x - 84 && z < SFC.z + 168],
  ['Haight-Abyssbury', (x, z) => inSF(x, z, 12)],
  ['Central Shark', (x, z) => x > NYC.x - 84 && x < NYC.x + 84 && z > NYC.z - 420 && z < NYC.z - 168],
  ['Tides Square', (x, z) => Math.abs(x - NYC.x + 84) < 84 && Math.abs(z - NYC.z - 42) < 84],
  ['Whale Street', (x, z) => boxD(NYC, x, z) < 14 && z > NYC.z + 252],
  ['Mantahattan', (x, z) => boxD(NYC, x, z) < 30],
  ['Brookfin', (x, z) => boxD(BKN, x, z) < 30],
  ['The Brookfin Bridge', (x, z) => Math.abs(z - NYC.z) < 50 && x > NYC.x && x < BKN.x],
  ['Lady Libertide', (x, z) => Math.hypot(x - HARBOR.x, z - HARBOR.z) < 110],
  ["R'lyeh", (x, z) => Math.hypot(x - RLYEH.x, z - RLYEH.z) < 260],
  ['The Cinder Shelf', (x, z) => Math.hypot(x - CINDER.x, z - CINDER.z) < 320],
  ['Dry Gulp', (x, z) => Math.hypot(x - GULP.x, z - GULP.z) < 230],
  ['Brine Lake', (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < 110],
  ['Crudewater', (x, z) => Math.hypot(x - CRUDE.x, z - CRUDE.z) < 260],
  ['Brrmuda', (x, z) => Math.hypot(x - BRR.x, z - BRR.z) < 270],
  ['The Parched Sea', (x, z) => x < -HALF && dryness(x, z) > .3],
  ['The Cold Shelf', (x, z) => z < -HALF && cold(x, z) > .5],
  ['The Eastern Deep', (x, z) => x > HALF],
  ['The Open Blue', (x, z) => outside(x, z)]);
// names for the map: [name, x, z, big]
const OUTER_NAMES = [['San Fransquidsco', SFC.x, SFC.z - 20, 1], ['The Golden Bait Bridge', BRIDGE.x - 30, -1330], ['Alcatrawl', ROCKPEN.x + 10, ROCKPEN.z - 70], ['Dry Gulp', GULP.x, GULP.z + 205, 1], ['Brine Lake', LAKE.x + 105, LAKE.z + 15], ['Crudewater', CRUDE.x, CRUDE.z + 110, 1], ['Brrmuda', BRR.x, BRR.z - 120, 1], ['The Parched Sea', -1250, 620], ['The Cold Shelf', 560, -1330], ['New Orca', NYC.x, NYC.z + 30, 1], ['Brookfin', BKN.x, BKN.z - 190], ['Central Shark', NYC.x, NYC.z - 290], ['Lady Libertide', HARBOR.x, HARBOR.z + 80], ["R'lyeh", RLYEH.x, RLYEH.z + 110, 1], ['The Cinder Shelf', CINDER.x, CINDER.z + 190, 1]];
const OUTER_SHOPS = [[SFC.x + 84, sfHeight(SFC.x + 84, SFC.z + 84) + 27, SFC.z + 84], [GULP.x, 36, GULP.z + 84], [NYC.x - 84, NYC.base + 27, NYC.z + 252]];
POI.jails.push(V(SFC.x + 126, sfHeight(SFC.x + 126, SFC.z + 75) + 5, SFC.z + 75));
POI.hospitals.push(Object.assign(V(SFC.x - 42, sfHeight(SFC.x - 42, SFC.z + 156) + 5, SFC.z + 156), { name: 'San Fransquidsco General' }));
POI.sprays.push(V(SFC.x + 210, sfHeight(SFC.x + 210, SFC.z + 210) + 6, SFC.z + 210), V(GULP.x + 42, 13, GULP.z + 126));

POI.jails.push(V(NYC.x + 126, NYC.base + 5, NYC.z + 159));
POI.hospitals.push(Object.assign(V(NYC.x - 126, NYC.base + 5, NYC.z - 93), { name: 'Mount Siren Hospital' }));
POI.sprays.push(V(NYC.x - 210, NYC.base + 6, NYC.z + 210));

// --- the Conveyor: one long express current in each direction -------------------------------------------------
const STOPS = [['Atlantis West', -700, 60], ['Dry Gulp', -1655, 340], ['San Fransquidsco', -1768, -560], ['Crudewater', -920, -1545], ['Brrmuda', 180, -1590], ['New Orca', 1400, -520], ['Atlantis North', -60, -500]];
const STREAMS = [{ pts: STREAM_PTS, tan: STREAM_TAN, push: 120, top: 92 }];
{
  const c = new THREE.CatmullRomCurve3([[-560, 94, -140], [-632, 90, 10], [-745, 87, 70], [-900, 85, 84], [-1150, 88, 190], [-1440, 84, 372], [-1640, 84, 345], [-1768, 92, 110], [-1772, 104, -300], [-1766, 108, -600], [-1640, 104, -1010], [-1390, 92, -1380], [-1080, 90, -1540], [-760, 90, -1560], [-300, 92, -1620], [60, 90, -1600], [330, 92, -1540], [660, 94, -1440], [1030, 96, -1290], [1290, 98, -1060], [1392, 98, -780], [1400, 98, -500], [1310, 98, -350], [1120, 100, -322], [900, 104, -335], [700, 110, -400], [430, 116, -462], [100, 118, -478], [-110, 115, -480], [-400, 104, -455], [-520, 98, -320]].map(p => V(...p)), true, 'centripetal');
  const n = Math.round(c.getLength() / 12), a = c.getSpacedPoints(n); a.pop();
  const lane = (side, turn) => { // the two directions run side by side
    let p = a.map((q, i) => { const s = a[(i + 1) % n].clone().sub(a[(i + n - 1) % n]).normalize(); return V(q.x - s.z * side, q.y, q.z + s.x * side); }); if (turn) p.reverse();
    return { long: 1, pts: p, tan: p.map((q, i) => p[(i + 1) % n].clone().sub(p[(i + n - 1) % n]).normalize()), push: 60, top: 150, way: turn ? -1 : 1, c: turn ? '#ffb454' : '#7dfcff' };
  };
  STREAMS.push(lane(-15, 0), lane(15, 1));
  for (const L of STREAMS.slice(1)) L.stops = STOPS.map(([name, x, z]) => { let k = 0, b = 1e9; L.pts.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; k = i; } }); return { name, k, p: L.pts[k] }; }).sort((p, q) => p.k - q.k);
}

const Outer = {
  tiles: new Map(), places: [], moving: [], mapRows: 0, lastStop: '',
  key: (i, j) => i * 64 + j,
  // --- ground ------------------------------------------------------------------------------------------
  vert(x, z) { // ground height at a grid corner. On the edge of the old square it is the old ground, so the two meet
    if (Math.max(Math.abs(x), Math.abs(z)) <= HALF) return HM[Math.round((z + HALF) / GS) * (GN + 1) + Math.round((x + HALF) / GS)]; return outerHeight(x, z);
  },
  tile(i, j) {
    const k = this.key(i, j); let t = this.tiles.get(k); if (t) return t;
    t = { i, j, x: WORLD.x0 + i * TILE, z: WORLD.z0 + j * TILE, h: new Float32Array((TN + 1) * (TN + 1)) };
    for (let b = 0, o = 0; b <= TN; b++) for (let a = 0; a <= TN; a++) t.h[o++] = this.vert(t.x + a * TS, t.z + b * TS);
    this.tiles.set(k, t); return t;
  },
  ground(x, z) {
    const X = clamp(x, WORLD.x0, WORLD.x1 - .01), Z = clamp(z, WORLD.z0, WORLD.z1 - .01), fi = (X - WORLD.x0) / TILE, fj = (Z - WORLD.z0) / TILE, i = fi | 0, j = fj | 0;
    const h = this.tile(i, j).h, u = (fi - i) * TN, v = (fj - j) * TN, a = u | 0, b = v | 0, o = b * (TN + 1) + a; return lerp(lerp(h[o], h[o + 1], u - a), lerp(h[o + TN + 1], h[o + TN + 2], u - a), v - b);
  },
  paint(c, x, y, z, up) {
    const K = this.K ??= Object.fromEntries(Object.entries({ sand: '#c9ae78', sand2: '#a88f62', rock: '#4c5f72', pave: '#82959b', red: '#bf7443', red2: '#9c5430', strata: '#8a4a2e', salt: '#dcd6c4', snow: '#dbe9ee', snow2: '#a9c3d0', ice: '#6f93a8', oil: '#4c463c', oil2: '#2c2a28', moss: '#7c8a63', deep: '#1c2742', track: '#8d6a4a', ash: '#2f2a33', slime: '#3c4a3e' }).map(([k, v]) => [k, col(v)]));
    const n = noise(x * .05, z * .05), dry = dryness(x, z), ice = cold(x, z), oil = oily(x, z); c.copy(K.sand).lerp(K.sand2, n); let rock = this._r ??= col(0); rock.copy(K.rock);
    c.lerp(K.moss, .6 * smooth(-1250, -1650, x) * smooth(100, -250, z) * (.5 + n));
    if (dry > 0) { c.lerp(this._t.copy(K.red).lerp(K.red2, n), dry); rock.lerp(this._t.copy(K.strata).multiplyScalar(.75 + .5 * noise(y * .22, 3)), dry); c.lerp(K.salt, smooth(LAKE.r + 34, LAKE.r + 2, Math.hypot(x - LAKE.x, z - LAKE.z) + n * 16)); if (Math.abs(x - GULP.x) < 13 + n * 3 && Math.abs(z - GULP.z) < 190) c.lerp(K.track, .75); }
    if (ice > 0) { c.lerp(this._t.copy(K.snow).lerp(K.snow2, n * .8), ice); rock.lerp(K.ice, ice); }
    if (oil > 0) c.lerp(this._t.copy(K.oil).lerp(K.oil2, smooth(.45, .7, noise(x * .03 + 4, z * .03))), oil);
    { const a = ashy(x, z), d = drowned(x, z); if (a > 0) { c.lerp(K.ash, a); rock.lerp(K.ash, a); } if (d > 0) { c.lerp(K.slime, d * .85); rock.lerp(K.slime, d); } }
    c.lerp(rock, smooth(.93, .72, up)); c.lerp(K.deep, smooth(-25, -75, y) * .8); if (inTown(x, z, 16)) c.copy(K.pave);
    return c.multiplyScalar(.88 + .24 * noise(x * .3, z * .3));
  },
  _t: col(0),
  // the part of a tile you can see: ground, then whatever grows there
  show(t) {
    const W = TN + 1, N3 = W * W, P = new Float32Array(N3 * 3), N = new Float32Array(N3 * 3), C = new Float32Array(N3 * 3), idx = new Uint16Array(TN * TN * 6), c = col(0), G0 = (a, b) => a >= 0 && b >= 0 && a <= TN && b <= TN ? t.h[b * W + a] : this.vert(clamp(t.x + a * TS, WORLD.x0, WORLD.x1), clamp(t.z + b * TS, WORLD.z0, WORLD.z1));
    for (let b = 0, o = 0; b <= TN; b++) for (let a = 0; a <= TN; a++, o++) {
      const x = t.x + a * TS, z = t.z + b * TS, y = t.h[o]; let nx = G0(a - 1, b) - G0(a + 1, b), nz = G0(a, b - 1) - G0(a, b + 1); const l = 1 / Math.hypot(nx, TS * 2, nz); P.set([x, y, z], o * 3); N.set([nx * l, TS * 2 * l, nz * l], o * 3); this.paint(c, x, y, z, TS * 2 * l); C.set([c.r, c.g, c.b], o * 3);
    }
    for (let b = 0, q = 0; b < TN; b++) for (let a = 0; a < TN; a++) { const o = b * W + a; idx.set([o, o + W, o + 1, o + W, o + W + 1, o + 1], q); q += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, this.kit.terrain); m.userData.nocast = true; t.group = new THREE.Group(); t.group.add(m); this.grow(t); this.scene.add(t.group);
  },
  // free of streets, buildings and the express lanes
  wild: (x, z) => !inTown(x, z, 24) && Math.hypot(x - HARBOR.x, z - HARBOR.z) > 75 && Math.hypot(x - RLYEH.x, z - RLYEH.z) > 190 && Math.hypot(x - CINDER.x, z - CINDER.z) > 270 && !(x > NYC.x && x < BKN.x && Math.abs(z - NYC.z) < 40) && Math.hypot(x - GULP.x, z - GULP.z) > 175 && Math.hypot(x - CRUDE.x, z - CRUDE.z) > 165 && Math.hypot(x - BRR.x, z - BRR.z) > 150 && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 12 && Math.hypot(x - ROCKPEN.x, z - ROCKPEN.z) > 100,
  grow(t) {
    const k = this.kit, seed = t.i * 31 + t.j * 7.7, R = (i, n) => hash2(i * 1.37 + seed, n + t.j * .61), g = groundAt, cx = t.x + TILE / 2, cz = t.z + TILE / 2, dry = dryness(cx, cz), ice = cold(cx, cz), oil = oily(cx, cz), rocks = [], reef = [], grass = [], weed = [];
    const spot = (i, n) => { const x = t.x + R(i, n) * TILE, z = t.z + R(i, n + 1) * TILE; return this.wild(x, z) && outside(x, z) ? [x, z] : null; };
    for (let i = 0; i < 9; i++) { const p = spot(i, 1.3); if (p) rocks.push([...p, Math.pow(R(i, 9.1), 3) * 13 + 1.5]); }
    for (let i = 0; i < (oil > .4 ? 2 : ice > .5 ? 5 : 20); i++) { const p = spot(i, 21.7); if (p && g(...p) > -45) reef.push([...p, dry > .5 ? 2.5 + R(i, 4.4) * 5 : 1.5 + R(i, 4.4) * 3.5]); }
    if (ice < .4 && oil < .4) for (let i = 0; i < 560 * (1 - dry * .75); i++) { const p = spot(i, 41.1); if (!p) continue; const [x, z] = p, y = g(x, z); if (y < -30 || y > 75 || noise(x * .022 + 7, z * .022) < .56 - .1 * R(i, 3.3)) continue; grass.push([x, z, .7 + R(i, 9.9) * 1.5]); }
    if (ice < .3 && dry < .3 && oil < .2 && hash2(t.i * 3.3, t.j * 5.1) < .42) { const r = 22 + R(1, 77) * 20, x = cx + (R(2, 77) - .5) * 90, z = cz + (R(3, 77) - .5) * 90, hh = 30 + R(4, 77) * 22; if (this.wild(x - r, z) && this.wild(x + r, z) && this.wild(x, z - r) && this.wild(x, z + r) && Math.max(Math.abs(x), Math.abs(z)) > HALF + r) { COVER.push({ x, z, r, y1: g(x, z) + hh * .85, kind: 'kelp' }); for (let i = 0; i < r * 2; i++) { const a = R(i, 81) * TAU, q = Math.sqrt(R(i, 83)) * r; weed.push([x + Math.sin(a) * q, z + Math.cos(a) * q, hh * (.7 + R(i, 85) * .45)]); } } }
    const inst = (geo, m, L, fn, far) => { if (!L.length) return; const M = new THREE.InstancedMesh(geo, m, L.length); L.forEach((e, i) => fn(M, e, i)); M.computeBoundingSphere(); M.boundingSphere.radius += 12; M.userData.far = far; if (geo.userData.far) M.userData.reef = geo; t.group.add(M); return M; };
    inst(k.rockGeo, k.rock, rocks, (M, [x, z, s], i) => { M.setMatrixAt(i, mat(x, g(x, z), z, x, z, 0, s, s * .85, s * 1.1)); M.setColorAt(i, this._t.set(dry > .5 ? '#d98a5c' : ice > .5 ? '#e4f6ff' : '#ffffff')); Solids.rock(x, z, s); }, 700);
    // in the desert the reef is organ pipe sponge, the nearest thing the sea has to cactus
    inst(k.corals[dry > .5 ? 3 : (t.i + t.j) % 4], k.coral, reef, (M, [x, z, s], i) => { M.setMatrixAt(i, mat(x, g(x, z) - .15, z, 0, x * 7, 0, s, dry > .5 ? s * 1.5 : s, s)); Solids.coral(dry > .5 ? 3 : (t.i + t.j) % 4, x, z, s, dry > .5 ? 1.5 : 1); M.setColorAt(i, this._t.set(dry > .5 ? ['#7d8a52', '#94804e', '#6c7f5a'][i % 3] : ice > .5 ? '#cfe3ea' : k.coralCols[Math.floor(hash2(x, z) * 7)])); }, 560);
    inst(k.kelpGeo, k.kelp, weed, (M, [x, z, h], i) => M.setMatrixAt(i, mat(x, g(x, z) - .5, z, 0, x * 3, 0, h * .8, h, h * .8)), 800);
    const gr = inst(k.bladeGeo, k.grass, grass, (M, [x, z, s], i) => M.setMatrixAt(i, mat(x, g(x, z) - .1, z, 0, x * 5, 0, s * 1.1, s, s * 1.1)), 175); if (gr) gr.userData.nocast = true;
  },

  // --- places ---------------------------------------------------------------------------------------------
  // A place is a list of small jobs. Run them with LIFT, srand() and the batches set up as at startup.
  place(name, x, z, jobs, done) { this.places.push({ name, x, z, jobs, done, at: 0, seed: 7001 + this.places.length * 977, chunks: new Map(), glows: [], signs: [], map: MAPB.length }); },
  work(p) { // one job of this place. Returns false when there is nothing left to do
    if (p.ready) return false; const old = _seed; _seed = p.seed; const g0 = GLOWS.length, s0 = SIGNS.length, m0 = MAPB.length;
    if (p.at < p.jobs.length) { p.jobs[p.at++](); LIFT = 0; Solids.flush(); p.seed = _seed; p.glows.push(...GLOWS.splice(g0)); p.signs.push(...SIGNS.splice(s0)); (p.foot ??= []).push(...MAPB.slice(m0)); for (const [k, c] of CHUNKS) p.chunks.set(k, c); _seed = old; return true; }
    _seed = old; const k = p.chunks.keys().next(); // then bake it, one chunk at a time
    if (!k.done) { if (!p.baking) { p.baking = 1; CHUNKS.clear(); } bakeChunk(this.scene, p.chunks.get(k.value), this.kit.build, NEAR + 150); p.chunks.delete(k.value); return true; }
    if (p.signs.length) makeSigns(this.scene, p.signs, 900); if (p.glows.length) this.kit.makeGlows(p.glows, NEAR); p.done && p.done(); mapPlace(p.foot || []); p.ready = true; return true;
  },
  current: null,
  finish(p) { if (this.current && this.current !== p) while (this.work(this.current)); while (this.work(p)); this.current = null; },
  finishAll() { for (const p of [this.current, ...this.places]) if (p) this.finish(p); while (!mapRows(16)); },

  // --- start and every frame ---------------------------------------------------------------------------------
  init(scene, kit) {
    this.scene = scene; this.kit = kit;
    // rings and gates of the Conveyor, in stretches so the camera can skip the far ones
    const ring = new THREE.TorusGeometry(10.5, .3, 5, 22), gate = merge([paint(new THREE.TorusGeometry(15, 1.1, 8, 36), '#6b7a80'), paint(new THREE.TorusGeometry(13.6, .28, 6, 36), col('#bff8ff').multiplyScalar(2.2)), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => box(2.4, 3.4, 3, '#465359', mat(Math.sin(i * TAU / 8) * 15, Math.cos(i * TAU / 8) * 15, 0, 0, 0, -i * TAU / 8)))]);
    const gm = new THREE.MeshLambertMaterial({ vertexColors: true }), signs = [], aim = (L, k) => { const o = this._o ??= new THREE.Object3D(); o.position.copy(L.pts[k]); o.scale.setScalar(1); o.lookAt(L.pts[k].clone().add(L.tan[k])); o.updateMatrix(); return o.matrix; };
    for (const L of STREAMS) if (L.long) {
      const m = new THREE.MeshBasicMaterial({ color: L.way > 0 ? '#39e6ff' : '#ff9a3d', toneMapped: false }), n = L.pts.length;
      for (let a = 0; a < n; a += 60) { const ks = []; for (let k = a; k < Math.min(a + 60, n); k += 8) ks.push(k); const M = new THREE.InstancedMesh(ring, m, ks.length); ks.forEach((k, i) => M.setMatrixAt(i, aim(L, k))); M.computeBoundingSphere(); M.userData.far = 900; M.userData.nocast = true; scene.add(M); }
      for (const [i, s] of L.stops.entries()) { // a gate at every stop, with the name of the next one
        const M = new THREE.Mesh(gate, gm); M.applyMatrix4(aim(L, s.k)); M.updateMatrix(); M.matrixAutoUpdate = false; M.boundingSphere = gate.boundingSphere.clone().translate(L.pts[s.k]); M.frustumCulled = false; M.userData.far = 800; scene.add(M); Solids.ring(M.matrix, 15, 2.2, 2.2, 18);
        const T = L.tan[s.k], ry = Math.atan2(-T.x, -T.z), next = L.stops[(i + 1) % L.stops.length].name; for (const [txt, y, w] of [[s.name, 21, 30], ['NEXT: ' + next, 16.6, 22]]) signs.push({ text: txt.toUpperCase(), x: s.p.x - T.x * 3.4, y: s.p.y + y, z: s.p.z - T.z * 3.4, ry, w, c: L.way > 0 ? '#7df3ff' : '#ffb454', c2: '#c9e6ee' });
      }
      // streaks, only along the stretch near the camera
      L.N = 420; L.seed = [...Array(L.N)].map(() => [Math.random(), Math.random() * TAU, Math.sqrt(Math.random()) * 8.5]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L.N * 3), 3)); const pm = new THREE.PointsMaterial({ map: kit.dot, color: L.c, size: 2.8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); pm.defines = { GLOW: 1 }; L.streak = new THREE.Points(g, pm); L.streak.frustumCulled = false; scene.add(L.streak);
    }
    makeSigns(scene, signs, 99999); this.scene.updateMatrixWorld();
  },
  ride(L, k) { // told as you pass a stop: where you are, and where the water is taking you
    const n = L.pts.length, next = L.stops.reduce((a, s) => ((s.k - k + n) % n) < ((a.k - k + n) % n) ? s : a), m = ((next.k - k + n) % n) * 12;
    ui.phoneOnce('conveyor', 'Cousin Hammer', "That's the Conveyor. It runs all the way out to San Fransquidsco, New Orca and the towns. Blue goes west first, amber goes east first. Steer out of it when you see your stop.");
    if (m < 420 && this.lastStop !== next.name + L.way) { this.lastStop = next.name + L.way; ui.note(next.name, 'Next stop. Steer out of the current to get off'); }
  },
  update(cam, t) {
    const i0 = (cam.x - WORLD.x0) / TILE, j0 = (cam.z - WORLD.z0) / TILE, r = NEAR / TILE, due = []; const start = performance.now(), busy = () => performance.now() - start > (G.mode === 'title' ? 9 : 4);
    for (const q of this.tiles.values()) if (q.group) q.group.visible = Math.hypot(q.i + .5 - i0, q.j + .5 - j0) < r + .8;
    for (let i = Math.max(0, Math.floor(i0 - r)); i <= Math.min((WORLD.x1 - WORLD.x0) / TILE - 1, i0 + r); i++) for (let j = Math.max(0, Math.floor(j0 - r)); j <= Math.min((WORLD.z1 - WORLD.z0) / TILE - 1, j0 + r); j++) {
      const d = Math.hypot(i + .5 - i0, j + .5 - j0); if (d > r + .8 || !outside(WORLD.x0 + (i + .5) * TILE, WORLD.z0 + (j + .5) * TILE)) continue; const q = this.tiles.get(this.key(i, j)); if (!q?.group) due.push([d, i, j]);
    }
    if (due.length) { due.sort((a, b) => a[0] - b[0]); for (const [d, i, j] of due) { if (d * TILE > 420 && busy()) break; this.show(this.tile(i, j)); } } // the closest ground can't wait
    // places: nearest first, a few milliseconds at a time, all at once if you are nearly there
    let p = this.current; if (!p) { let b = 1e9; for (const q of this.places) { const d = Math.hypot(q.x - cam.x, q.z - cam.z); if (!q.ready && d < b) { b = d; p = q; } } }
    for (const q of this.places) if (!q.ready && Math.hypot(q.x - cam.x, q.z - cam.z) < 820) { this.finish(q); p = null; }
    if (p) { this.current = p; while (!busy()) if (!this.work(p)) { this.current = null; break; } } else while (!busy() && !mapRows(1));
    Street.tick(t); for (const f of this.moving) if (Math.hypot(f.x - cam.x, f.z - cam.z) < 700) f.tick(t);
    for (const L of STREAMS) if (L.long) {
      const n = L.pts.length; let k0 = 0, b = 1e9; for (let i = 0; i < n; i += 9) { const d = L.pts[i].distanceToSquared(cam); if (d < b) { b = d; k0 = i; } } L.streak.visible = b < 620 * 620; if (!L.streak.visible) continue;
      const A = L.streak.geometry.attributes.position, st = A.array, span = 76; for (let i = 0; i < L.N; i++) { const s = L.seed[i], rel = ((s[0] * span + t * 7 - k0) % span + span) % span - span / 2, f = ((k0 + rel) % n + n) % n, k = f | 0, u = f - k, a = L.pts[k], c = L.pts[(k + 1) % n], T = L.tan[k], an = s[1] + t * .6; st[i * 3] = lerp(a.x, c.x, u) - Math.cos(an) * s[2] * T.z; st[i * 3 + 1] = lerp(a.y, c.y, u) + Math.sin(an) * s[2]; st[i * 3 + 2] = lerp(a.z, c.z, u) + Math.cos(an) * s[2] * T.x; } A.needsUpdate = true;
    }
  },
  // every region has its own water. Returns how much thicker the haze is
  sky(rows, cam) {
    const x = cam.x, z = cam.z; if (cam.y > SURF || !outside(x, z)) return 1; const mix = (k, r, g, b, m = 1) => { for (let i = 0; i < 3; i++) { const c = rows[i], l = (c[0] + c[1] + c[2]) / 3; c[0] = lerp(c[0], (c[0] * .6 + l * .4) * r, k * m); c[1] = lerp(c[1], (c[1] * .6 + l * .4) * g, k * m); c[2] = lerp(c[2], (c[2] * .6 + l * .4) * b, k * m); } };
    const dry = dryness(x, z), ice = cold(x, z), oil = oily(x, z), ny = 1 - smooth(40, 380, Math.min(boxD(NYC, x, z), boxD(BKN, x, z))), old = drowned(x, z), ash = ashy(x, z), sf = 1 - smooth(60, 420, rectD(x, z, SFC.x - SFC.half, -1560, SFC.x + SFC.half, SFC.z + SFC.half));
    if (dry) mix(dry, 1.6, 1.02, .92); if (ice) mix(ice, 1.25, 1.1, 1.14); if (oil) mix(oil, 1.0, .72, .7); if (sf) mix(sf, 1.12, 1, 1); if (ny) mix(ny, 1.05, .97, 1.02); if (old) mix(old, .62, .98, .62); if (ash) mix(ash, 1.3, .7, .62); return 1 + old * .25 + ash * .15 + oil * .2 - ice * .12 - dry * .08;
  },
};
outerGround = (x, z) => Outer.ground(x, z);
