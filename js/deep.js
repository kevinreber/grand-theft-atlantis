// ---------------------------------------------------------------------------
// deep.js: Rock Bottom, the shaft at the south-west end of Midnight Trench.
// It is 600 m down and pitch dark, so everything that lives there glows.
//
// The top half runs while the scripts load, before buildWorld(): it digs the
// shaft and adds the scenery. It has its own random numbers, so nothing else on
// the map moves. `Deep` holds the animals and runs from initAmbient().
// ---------------------------------------------------------------------------
const ABYSS = { x: 398, z: 742, a: 112, b: 95, floor: -430, name: 'Rock Bottom' }; // a = half length along the trench, b = across it
const ABU = [-.687, .726]; // direction of the trench
// 0 in the middle of the shaft, 1 at the rim
function abyssAt(x, z) { const dx = x - ABYSS.x, dz = z - ABYSS.z; return Math.hypot((dx * ABU[0] + dz * ABU[1]) / ABYSS.a, (dx * ABU[1] - dz * ABU[0]) / ABYSS.b); }
const abyssPt = (a, r) => { const u = Math.sin(a) * r * ABYSS.a, v = Math.cos(a) * r * ABYSS.b; return [ABYSS.x + u * ABU[0] + v * ABU[1], ABYSS.z + u * ABU[1] - v * ABU[0]]; };
const LEDGE = .82, FLOOR_R = .64; // how far out the ledge half way down and the floor reach

// clear away whatever stood on the old sea bed wherever gone(x, z) is true
function clearGround(gone) {
  const sift = (L, f) => { const k = L.filter(e => !f(e)); L.length = 0; for (const e of k) L.push(e); };
  for (const L of [KELP, CORAL, ROCK]) sift(L, e => gone(e[0], e[1])); sift(GLOWS, e => gone(e[0], e[2]));
  sift(COVER, c => gone(c.x, c.z)); const old = c => gone((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2); sift(ALLCOL, old); for (const L of GRID.values()) sift(L, old);
  for (const c of CHUNKS.values()) {
    const keep = []; for (let i = 0; i < c.e.length; i += 3) if (!gone(c.p[i * 3], c.p[i * 3 + 2])) keep.push(i); if (keep.length * 3 === c.e.length) continue;
    for (const k of ['p', 'n', 'c', 'w', 'e']) { const s = k === 'e' ? 3 : 9, from = c[k], to = c[k] = []; for (const i of keep) for (let q = 0; q < s; q++) to.push(from[i / 3 * s + q]); }
  }
}

// --- digging ----------------------------------------------------------------------
{
  for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) {
    const x = i * GS - HALF, z = j * GS - HALF, d = abyssAt(x, z); if (d > 1.2) continue;
    const q = d + (noise(x * .045 + 3, z * .045) - .5) * .12, o = j * (GN + 1) + i, rim = 1 - smooth(.92, 1.06, q), pit = 1 - smooth(FLOOR_R, .77, q), h = HM[o];
    const ledge = -235 + noise(x * .05, z * .05) * 26, floor = ABYSS.floor + noise(x * .035, z * .035 + 8) * 20 + noise(x * .1, z * .1) * 5;
    HM[o] = lerp(lerp(h, Math.min(h, ledge), rim), floor, pit);
  }
  clearGround((x, z) => abyssAt(x, z) < 1.08);
  DISTRICTS.unshift([ABYSS.name, (x, z) => abyssAt(x, z) < .98]);
  COVER.push({ x: ABYSS.x, z: ABYSS.z, r: 118, y1: -190, kind: 'dark' }); // nobody can see far down here
}

// --- scenery ------------------------------------------------------------------------
const lit = (c, k = 3) => col(c).multiplyScalar(k); // vertex colours above 1 glow
{
  let s = 4021; const R = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }, one = L => L[Math.floor(R() * L.length)], g = groundAt;
  const spot = (r0, r1) => { const [x, z] = abyssPt(R(0, TAU), Math.sqrt(R(r0 * r0, r1 * r1))); return [x, z, g(x, z)]; };
  const SEA = ['#25f5d0', '#2f8dff', '#8a5cff', '#ff4fc4', '#49ff8f'];
  // black smokers with tube worms huddled round the warm end
  ABYSS.hot = []; for (const [a, r] of [[.6, .38], [2.2, .5], [3.6, .3], [5, .52]]) {
    const [cx, cz] = abyssPt(a, r); ABYSS.hot.push([cx, cz, 15]);
    for (let i = 0; i < 5; i++) {
      const x = cx + (i ? R(-9, 9) : 0), z = cz + (i ? R(-9, 9) : 0), y = g(x, z), h = i ? R(5, 13) : R(20, 27), w = i ? R(1, 2) : 3.2;
      const n = i ? 7 : 11; for (let k = 0; k < n; k++) { const u = k / n; pBall(x + Math.sin(k * 2 + i) * w * .16, y + h * u, z + Math.cos(k * 3) * w * .16, w * (1.3 - u * .65) * R(.9, 1.1), k % 3 ? '#4a3c42' : '#352c38', { seg: 10, sy: h / n / w * 1.35 }); }
      colCyl(x, z, w, y - 1, y + h); pCyl(x, y + h * .9, z, w * .72, h * .12, '#241d26', { seg: 12, top: .7 }); pBall(x, y + h * 1.02, z, w * .42, '#ff7a2e', { emi: 1.5, seg: 10, sy: .4 }); glow(x, y + h + 1, z, i ? 14 : 34, '#ff6a2a'); if (!i || i === 3) POI.vents.push(V(x, y + h + 1, z));
    }
    for (let i = 0; i < 46; i++) { const b = R(0, TAU), q = R(6, 15), x = cx + Math.sin(b) * q, z = cz + Math.cos(b) * q, h = R(1.5, 5); pCyl(x, g(x, z) - .4, z, .24, h, '#d8d3c4', { seg: 6, top: 1.15 }); pBall(x, g(x, z) + h, z, .42, '#ff3b4e', { emi: 1.1, seg: 6, sy: 1.9 }); }
    glow(cx, g(cx, cz) + 4, cz, 40, '#ff4a4a');
  }
  // sea pens and lantern stalks, thickest on the floor and along the ledge
  for (let i = 0; i < 300; i++) {
    const [x, z, y] = i < 190 ? spot(.05, .66) : spot(.76, .9), c = one(SEA), k = R(); if (y > -200) continue;
    if (k < .4) { const h = R(3, 12), l = R(-.12, .12); pCyl(x, y - .4, z, .2, h, '#173044', { seg: 5, rz: l }); pBall(x - Math.sin(l) * h * .5, y + h, z, R(.4, 1), c, { emi: 1.3, seg: 8, sy: 1.3 }); glow(x, y + h, z, R(8, 16), c); }
    else if (k < .7) { const h = R(2, 5); for (let j = 0; j < 7; j++) { const b = j / 7 * TAU; pCyl(x + Math.sin(b) * .7, y - .3, z + Math.cos(b) * .7, .16, h * R(.7, 1), c, { seg: 5, top: .3, emi: .8, rx: Math.cos(b) * .35, rz: -Math.sin(b) * .35 }); } glow(x, y + h * .7, z, 9, c); }
    else { const n = 3 + (R() * 4 | 0); for (let j = 0; j < n; j++) { const px = x + R(-1.8, 1.8), pz = z + R(-1.8, 1.8), h = R(.6, 2.6); pCyl(px, y - .3, pz, .22, h, '#c9d6e6', { seg: 6 }); pDome(px, y + h - .4, pz, R(.6, 1.3), c, { emi: 1, seg: 9, sy: .7 }); } glow(x, y + 1.6, z, 12, c); }
  }
  // glowing shelves up the cliffs, so you can see how far down you are
  for (let i = 0; i < 230; i++) { const [x, z] = abyssPt(R(0, TAU), R(.68, 1.02)), y = g(x, z); if (y > -60) continue; const c = one(SEA); pBall(x, y, z, R(.7, 2.1), c, { emi: .9, seg: 8, sy: .35 }); if (i % 2) glow(x, y + 1, z, R(7, 13), c); }
  for (let i = 0; i < 60; i++) { const [x, z, y] = spot(.1, .92), q = R(1.5, 7); ROCK.push([x, z, q]); if (q > 4) colCyl(x, z, q * .85, y - q, y + q * .7); }
  // a whale fall: one old whale feeds the whole neighbourhood
  const [wx, wz] = abyssPt(1.35, .22), bone = '#cfd6cf', wy = Math.max(g(wx - 14, wz), g(wx, wz), g(wx + 14, wz));
  for (let i = 0; i < 26; i++) { const x = wx - 20 + i * 1.5, w = i < 6 ? .5 + i * .1 : 1.1; pBall(x, wy + 1.2, wz, w, bone, { seg: 8 }); if (i < 8 || i > 21) continue;
    const r = 5.4 * Math.sin((i - 5) / 19 * Math.PI) + 1; for (const q of [-1, 1]) for (let k = 0; k < 22; k++) { const t = k / 21 * 2.5; pBall(x + k * .05, wy + 1.4 + (1 - Math.cos(t)) * r * .72, wz + q * Math.sin(t) * r, .44 - k * .011, bone, { seg: 7, sy: 1.25 }); }
    if (i % 3 === 0) { pBall(x, wy + 2.2, wz + 1, .5, '#ff5fc0', { emi: 1.2, seg: 6 }); glow(x, wy + 3, wz, 10, '#ff5fc0'); } }
  pBall(wx + 23, wy + 2, wz, 3.4, bone, { seg: 14, sy: .75 }); for (const q of [-1, 1]) { put(unitCyl(.3, 7, false), mat(wx + 28, wy + .9, wz + q * 1.6, 0, q * .16, -Math.PI / 2, .8, 11, .8), bone); pBall(wx + 24, wy + 2.8, wz + q * 2.7, .9, '#0b0f16', { seg: 8 }); }
  colBox(wx, wz, 40, 3, wy - 4, wy + 2.4); colCyl(wx + 23, wz, 3.2, wy - 3, wy + 4.4); ABYSS.whale = V(wx, wy, wz); for (const d of [-16, 0, 16]) ABYSS.hot.push([wx + d, wz, 10]);
  POI.clams.push(V(wx + 6, g(wx + 6, wz + 12), wz + 12)); const [qx, qz] = abyssPt(4.2, .08); POI.conches.push(V(qx, g(qx, qz) + 5, qz));
}

// --- the animals -------------------------------------------------------------------------
// forward is +z
function anglerGeo() {
  const skin = col('#4a3040'), dark = col('#201520'), tooth = lit('#d9fff2', 1.25), blue = lit('#39e6ff', 3.4);
  const g = [solidLoft([[-3, .1, .5], [-2.2, .4, .72], [-.9, 1.35, 1.5], [.4, 1.75, 1.85], [1.4, 1.6, 1.55, .28], [2, 1.3, .95, .75], [2.25, .8, .4, .95]], 40, 28, (z, a) => skin.clone().lerp(dark, smooth(1, 2.6, a) * .7 + noise(z * 3, a * 4) * .35)),
    solidLoft([[-.4, 1.1, .5, -1], [.8, 1.55, .6, -1.15], [1.9, 1.45, .45, -1.05], [2.65, .9, .28, -.85], [2.85, .3, .1, -.8]], 24, 24, () => skin.clone().lerp(dark, .35)),
    ball(1, '#2a0712', mat(0, -.25, 1.35, 0, 0, 0, 1.35, .85, .95), 14),
    fin([-1.4, 0, .5, 0, -.2, 1.1, -1.5, .7], .1, 'yz', dark, mat(0, 1.35, -.9)), fin([0, .3, -1.5, 1.35, -1.2, 0, -1.5, -1.35, 0, -.3], .1, 'yz', dark, mat(0, 0, -2.7)),
    taper([[0, 1.75, .7], [0, 3, 1.3], [0, 3.55, 2.7], [0, 3, 3.9], [0, 2.4, 4.3]], .13, .05, skin, 16, 6), ball(.36, lit('#8dfff0', 6), mat(0, 2.15, 4.35), 12)];
  for (let i = 0; i < 6; i++) g.push(taper([[0, 2.15, 4.35], [Math.sin(i) * .35, 1.75, 4.35 + Math.cos(i) * .35], [Math.sin(i) * .5, 1.35, 4.35 + Math.cos(i) * .5]], .04, .015, blue, 5, 4));
  for (let i = -4; i <= 4; i++) { const a = i * .27, l = .55 + (i & 1) * .4; g.push(cyl(.09, .01, l, 5, tooth, mat(Math.sin(a) * 1.15, .42 - l / 2 + Math.abs(i) * -.03, 1.35 + Math.cos(a) * .9, -.12)), cyl(.01, .09, l * 1.15, 5, tooth, mat(Math.sin(a) * 1.25, -.72 + l / 2, 1.5 + Math.cos(a) * 1.2, .14))); }
  for (const s of [-1, 1]) { g.push(ball(.27, lit('#d6ffe9', 1.5), mat(s * 1.2, 1.05, 1.5), 10), ball(.13, BLACK, mat(s * 1.33, 1.08, 1.7), 8), fin([0, .3, s * 1.2, .1, s * 1.3, -.7, 0, -.4], .08, 'xz', dark, mat(s * 1.55, -.35, .1, 0, 0, -s * .4)));
    for (let i = 0; i < 6; i++) g.push(ball(.07, blue, mat(s * (1.62 - Math.abs(i - 3) * .2), -.2 + Math.sin(i) * .15, .9 - i * .6), 5)); }
  return merge(g);
}
// a long dragonfish with rows of lights, and a gulper eel that is mostly mouth
function viperGeo() {
  const b = col('#23364e'), g = [solidLoft([[-4.2, .03, .06], [-2.5, .16, .24], [0, .27, .4], [1.6, .32, .46], [2.4, .24, .3], [2.7, .06, .08]], 40, 14, (z, a) => b.clone().lerp(col('#6fa9c9'), .35 * (1 + Math.cos(a)) * .5)), fin([0, 0, -.9, .6, -.6, 0, -.9, -.6], .05, 'yz', b, mat(0, 0, -4)), fin([0, 0, -.7, 1.2, -.9, 0], .05, 'yz', b, mat(0, .35, 1))];
  g.push(taper([[0, -.4, 2.2], [0, -1.2, 2.5], [0, -1.7, 3.1]], .04, .02, b, 8, 4), ball(.13, lit('#ff3d6e', 6), mat(0, -1.72, 3.12), 7));
  for (const s of [-1, 1]) { g.push(ball(.11, lit('#ff4058', 4), mat(s * .24, .14, 2.1), 7)); for (let i = 0; i < 17; i++) g.push(ball(.055, lit('#36c8ff', 5), mat(s * .2 * (1 - i * .035), -.27 + i * .008, 1.9 - i * .34), 4)); for (let i = 0; i < 3; i++) g.push(cyl(.035, .005, .5, 4, lit('#e8fff8', 1.3), mat(s * (.1 + i * .05), -.12, 2.55 - i * .14))); }
  return merge(g);
}
function gulperGeo() {
  const b = col('#2a1f3d'), g = [solidLoft([[-8, .02, .03], [-5, .09, .1], [-1.6, .22, .26], [0, .5, .55], [1, .95, .7, .1], [2.2, 1.05, .3, .55], [2.8, .4, .12, .7]], 50, 16, () => b), solidLoft([[-.4, .4, .4, -.3], [.8, 1.15, .95, -.85], [2, 1.25, .8, -1.1], [2.9, .7, .2, -.75]], 20, 18, (z, a) => col('#3d2850').lerp(col('#a04a78'), smooth(1.6, 0, a) * .6))];
  g.push(ball(.22, lit('#ff4fa8', 6), mat(0, 0, -8), 8)); for (let i = 0; i < 12; i++) g.push(ball(.05, lit('#ff7ac0', 4), mat(0, .22 - i * .012, -1.6 - i * .5), 4)); for (const s of [-1, 1]) g.push(ball(.1, lit('#dffcff', 2), mat(s * .5, .82, 2.35), 6));
  return merge(g);
}
function lanternGeo() {
  const b = col('#5d7f96'), g = [solidLoft([[-.75, .03, .08], [-.25, .13, .22], [.3, .16, .26], [.68, .06, .1]], 10, 8, (z, a) => b.clone().lerp(col('#c6e4ee'), smooth(1, 2.4, a))), fin([0, 0, -.4, .3, -.25, 0, -.4, -.3], .02, 'yz', b, mat(0, 0, -.65))];
  for (const s of [-1, 1]) { g.push(ball(.07, lit('#d8fff4', 2.5), mat(s * .12, .06, .45), 4)); for (let i = 0; i < 4; i++) g.push(ball(.045, lit('#3fd8ff', 6), mat(s * .12, -.12, .35 - i * .25), 4)); }
  return merge(g);
}
// crown jellyfish: a skirted bell, a ring of lights and long arms
function deepJellyGeo() {
  const g = [paint(new THREE.SphereGeometry(1, 26, 12, 0, TAU, 0, 1.75), (x, y) => col('#fff').multiplyScalar(.28 + .5 * smooth(.6, -.2, y))), paint(new THREE.SphereGeometry(.45, 12, 8), lit('#fff', 1.6), mat(0, .2, 0, 0, 0, 0, 1, .8, 1))];
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = Math.sin(a), z = Math.cos(a); g.push(ball(.065, lit('#fff', 4), mat(x, -.2, z), 5)); if (i % 3 === 0) for (let k = 1; k < 6; k++) { const e = k * .24; g.push(ball(.03, lit('#fff', 3.2), mat(x * Math.sin(e) * 1.01, Math.cos(e) * 1.01, z * Math.sin(e) * 1.01), 4)); }
    if (i % 2) g.push(taper([[x * .95, -.2, z * .95], [x * 1.05, -1.4, z * 1.05], [x * .8, -3, z * .8], [x * .95, -4.6, z * .95]], .028, .008, (p, y) => lit('#fff', 1.1 + .9 * Math.max(0, Math.sin(y * 5))), 14, 4)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57; g.push(taper([[Math.sin(a) * .2, 0, Math.cos(a) * .2], [Math.sin(a) * .35, -1, Math.cos(a) * .35], [Math.sin(a + .6) * .3, -2.4, Math.cos(a + .6) * .3]], .13, .03, col('#fff').multiplyScalar(.7), 10, 5)); }
  return merge(g);
}
function isopodGeo() {
  const g = [], c = col('#8b93b8'), d = col('#4a4f74'); for (let i = 0; i < 9; i++) { const w = [.55, .8, .95, 1, 1, .95, .85, .7, .5][i]; g.push(ball(1, i % 2 ? c : c.clone().lerp(d, .35), mat(0, .1, 1.3 - i * .33, 0, 0, 0, w, .52, .3), 12)); for (const s of [-1, 1]) { g.push(ball(.06, lit(i % 2 ? '#4dffb0' : '#39d0ff', 5), mat(s * w * .93, .2, 1.3 - i * .33), 5)); if (i > 0 && i < 8) g.push(taper([[s * w * .8, 0, 1.3 - i * .33], [s * (w + .35), -.05, 1.35 - i * .36], [s * (w + .5), -.5, 1.35 - i * .4]], .06, .02, d, 5, 4)); } }
  for (const s of [-1, 1]) g.push(ball(.14, lit('#ffe08a', 2.4), mat(s * .35, .28, 1.5), 7), taper([[s * .2, .1, 1.5], [s * .7, .4, 2.2], [s * 1.2, .2, 2.7]], .04, .012, c, 7, 4)); return merge(g);
}
function spiderCrabGeo() {
  const shell = col('#c0543a'), pale = col('#e8a98a'), g = [ball(1.3, (x, y) => shell.clone().lerp(pale, smooth(.1, -.6, y)), mat(0, 3, 0, 0, 0, 0, 1, .6, 1.15), 16)];
  for (let i = 0; i < 12; i++) g.push(ball(.1, lit('#5dffd6', 4.5), mat(Math.sin(i * 2.4) * .8 * Math.sqrt(i / 12) * 1.3, 3.72 - i * .02, Math.cos(i * 2.4) * Math.sqrt(i / 12) * 1.1), 5));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const z = .8 - i * .55, k = z * 2.4; g.push(taper([[s * 1, 3, z], [s * 3, 4.6, k * .7], [s * 5.2, 3, k], [s * 6.2, .05, k * 1.15]], .22, .05, shell, 14, 6), ball(.17, lit('#39e6ff', 4), mat(s * 3, 4.62, k * .7), 6), ball(.13, lit('#39e6ff', 4), mat(s * 5.2, 3.05, k), 6)); }
    g.push(taper([[s * .8, 3, 1], [s * 2, 3.7, 2.6], [s * 1.5, 2.4, 4.2]], .24, .2, shell, 12, 6), fin([0, 0, .32, .7, .1, 1.5, 0, .8, -.2, 1.4, -.34, .6], .2, 'xz', pale, mat(s * 1.5, 2.35, 4.1)), ball(.13, lit('#fff3b0', 3), mat(s * .4, 3.25, 1.45), 6));
  }
  return merge(g);
}
function deepShrimpGeo() {
  const c = col('#e0523f'), g = [solidLoft([[-.8, .03, .04, -.35], [-.45, .12, .13, -.12], [.1, .17, .2, 0], [.6, .1, .12, 0], [.95, .01, .01, .12]], 14, 8, () => c), fin([0, 0, .2, -.35, -.2, -.35], .03, 'xz', c, mat(0, -.35, -.75))];
  for (const s of [-1, 1]) g.push(taper([[s * .05, .05, .8], [s * .4, .4, 1.4], [s * .7, .1, 2.2]], .015, .006, '#ff9a7a', 6, 3), ball(.05, lit('#ffe08a', 4), mat(s * .1, .1, .7), 4)); for (let i = 0; i < 5; i++) g.push(ball(.045, lit('#5dc8ff', 6), mat(0, -.16 - i * .03, .3 - i * .2), 4), box(.02, .3, .02, c, mat(0, -.3, .3 - i * .18, .3))); return merge(g);
}

// animals that swim in place of the swim wave: jellies pulse, crabs walk
function deepMat(kind) {
  const jelly = kind === 'jelly', m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: jelly, opacity: jelly ? .8 : 1, depthWrite: !jelly, side: jelly ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vY; varying float vId;\n' + s.vertexShader.replace('#include <begoververtex>', '#include <begoververtex>\nvY=position.y; vId=float(gl_InstanceID);\n' + (jelly
      ? 'float pu=sin(oT.x*1.5+vId*2.1), dn=max(0.,-position.y-.2); transformed.xz*=1.+pu*.13*smoothstep(.9,-.3,position.y)*(dn>0.?exp(-dn*.5):1.); transformed.x+=sin(position.y*1.3+oT.x*1.2+vId)*.1*dn; transformed.z+=cos(position.y*1.1+oT.x*.9+vId)*.1*dn;'
      : 'float lg=max(0.,abs(position.x)-1.1); float st=sin(oT.x*3.+position.z*2.6+sign(position.x)*1.57+vId); transformed.y+=max(0.,st)*min(lg,3.)*.13; transformed.z+=cos(oT.x*3.+position.z*2.6+sign(position.x)*1.57+vId)*min(lg,4.)*.08;'));
    if (jelly) s.fragmentShader = 'varying float vY; varying float vId;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float rim=1.-abs(dot(normalize(vOW-cameraPosition),inverseTransformDirection(normal,viewMatrix))); float run=pow(.5+.5*sin(vY*3.2+oT.x*3.+vId),6.);
        oGlow+=diffuseColor.rgb*(rim*rim*.5+run*.55*smoothstep(-5.,-.5,vY)+.1); }`);
  };
  m.customProgramCacheKey = () => 'deep-' + kind; return m;
}

const DEEP_SKY = [[.012, .05, .1], [.02, .1, .17], [.004, .012, .035], [.1, .25, .4]]; // middle, up, down, light
const Deep = {
  k: 0, ready: false, anglers: [], glows: [],
  inside: (x, z) => abyssAt(x, z) < 1.12,
  dark: y => smooth(-110, -290, y), // 0 in the city, 1 at the bottom
  // The shaft walls are nearly upright. Push sideways off them, or swimming into one would lift you to the top.
  wall(p, r) {
    if (!this.inside(p.x, p.z) && !Rift.inside(p.x, p.z) || p.y > 60) return null; let n = null;
    for (let i = 0; i < 4; i++) { const pen = groundAt(p.x, p.z) + r * .8 - p.y; if (pen <= 0) break; const gx = (groundAt(p.x + 2, p.z) - groundAt(p.x - 2, p.z)) / 4, gz = (groundAt(p.x, p.z + 2) - groundAt(p.x, p.z - 2)) / 4, s = Math.hypot(gx, gz); if (s < 1.2) break; const k = Math.min(pen / s, 4) / s; p.x -= gx * k; p.z -= gz * k; const l = Math.hypot(s, 1); n = (this._w ??= V()).set(-gx / l, 1 / l, -gz / l); }
    return n;
  },
  // stop the camera at a cliff behind the shark
  clip(from, to) { if (!this.inside(from.x, from.z) && !Rift.inside(from.x, from.z)) return; const L = Math.ceil(from.distanceTo(to)), dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z; for (let i = 1; i <= L; i++) { const t = i / L; if (groundAt(from.x + dx * t, from.z + dz * t) + 1.1 > from.y + dy * t) { const q = Math.max(.12, (i - 1.5) / L); to.set(from.x + dx * q, from.y + dy * q, from.z + dz * q); break; } } this.wall(to, 1.6); },
  // blend the water towards black on the way down. Returns how much daylight is left
  sky(rows, y) { const k = this.k = this.dark(y); if (k) for (let i = 0; i < 4; i++) for (let c = 0; c < 3; c++) rows[i][c] = lerp(rows[i][c], DEEP_SKY[i][c], k); return 1 - k; },
  label() { const x = $('fullmap').getContext('2d'), [p, q] = m2(ABYSS.x - 20, ABYSS.z + 6); x.textAlign = 'center'; x.font = '26px Yellowtail, cursive'; x.lineWidth = 5; x.strokeStyle = '#06182a'; x.strokeText(ABYSS.name, p, q); x.fillStyle = save.found.includes(ABYSS.name) ? '#fff' : '#9fc4cf'; x.fillText(ABYSS.name, p, q); },

  init() {
    const root = this.root = new THREE.Group(); G.scene.add(root); const flock = (geo, m, n) => { const M = new THREE.InstancedMesh(geo, m, n); M.frustumCulled = false; M.userData.nocast = true; root.add(M); return M; };
    const fishM = a => { const m = bodyMat(0); m.uB.value.y = a; return m; }, at = (r, lo, hi) => { const [x, z] = abyssPt(rnd(0, TAU), Math.sqrt(rnd()) * r); return V(x, groundAt(x, z) + rnd(lo, hi), z); };
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(this.ag ??= anglerGeo(), fishM(.12)), p = i < 5 ? at(.5, 6, 70) : at(.5, 80, 180); m.frustumCulled = false; root.add(m); this.anglers.push({ name: 'angler', mesh: m, uB: m.material.uB.value, pos: m.position.copy(p), vel: V(), goal: p.clone(), yaw: rnd(0, TAU), pitch: 0, r: 1.9 * 1.25, hp: 70, cd: rnd(1, 3), lunge: 0, phase: rnd(0, 6), size: rnd(.95, 1.45), off: 0 }); }
    // drifters follow wide loops: [mesh, how many, loop radius, height, speed, scatter]
    const loop = (geo, amp, n, groups, r, lo, hi, sp, sc) => { const M = flock(geo, fishM(amp), n), S = [...Array(groups)].map((_, i) => ({ r: rnd(r * .45, r), y: lerp(lo, hi, (i + .5) / groups), w: sp / 70 * (i % 2 ? 1 : -1), a: rnd(0, TAU), e: rnd(.7, 1), c: V() })); return { M, S, F: [...Array(n)].map((_, i) => ({ s: S[i % groups], o: V(rnd(-sc, sc), rnd(-sc, sc) * .5, rnd(-sc, sc)), p: V(0, -999, 0), k: rnd(0, 6), z: rnd(.8, 1.3) })) }; };
    this.loops = [loop(lanternGeo(), .08, 300, 6, .56, -400, -190, 7, 6), loop(viperGeo(), .14, 12, 6, .5, -405, -230, 5, 7), loop(gulperGeo(), .3, 5, 5, .5, -400, -250, 3, 4), loop(deepShrimpGeo(), .05, 90, 4, .42, -412, -340, 2.5, 5)];
    // jellies
    const JC = ['#ff4f8a', '#4fa8ff', '#57ffd0', '#b070ff', '#ff8a4a'], n = 42; this.jelly = flock(deepJellyGeo(), deepMat('jelly'), n); this.jelly.renderOrder = 1;
    this.jl = [...Array(n)].map((_, i) => { const p = at(.6, 14, i < 26 ? 90 : 220), c = col(JC[i % 5]); this.jelly.setColorAt(i, c); return { p, c, s: i % 9 === 0 ? rnd(6, 8.5) : rnd(1.6, 3.8), k: rnd(0, 6), q: V() }; });
    // crustaceans on the floor
    this.crawl = [[isopodGeo(), 24, 1.3, 1.1, .5], [spiderCrabGeo(), 9, 1.5, 1.7, 0]].map(([g, n, s, sp, up]) => ({ M: flock(g, deepMat('crab'), n), sp, up, L: [...Array(n)].map(() => { const p = at(.58, 0, 0); return { p, goal: at(.58, 0, 0), yaw: rnd(0, TAU), s: s * rnd(.7, 1.25), rest: 0 }; }).map(k => (this.skirt(k.p, k.s * 2, 0), k)) }));
    // two siphonophores: living chains of lights, longer than a whale
    this.chains = [0, 1].map(i => { const pts = [], g = []; for (let k = 0; k < 12; k++) pts.push([Math.sin(k * .75) * (5 + k * 1.1), k * 1.5, Math.cos(k * .75) * (5 + k * 1.1)]); const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); g.push(taper(pts, .22, .1, lit(i ? '#7a5cff' : '#2f9dff', 1.2), 110, 5)); for (let k = 0; k < 90; k++) { const p = cv.getPointAt(k / 89); g.push(ball(k % 6 ? .26 : .6, lit(i ? (k % 6 ? '#d08aff' : '#ff6ad0') : (k % 6 ? '#5fe8ff' : '#ffd27a'), k % 6 ? 2.6 : 3.4), mat(p.x, p.y, p.z), 6)); if (k % 3 === 0) g.push(taper([[p.x, p.y, p.z], [p.x + .3, p.y - 2, p.z], [p.x - .2, p.y - 4 - k % 4, p.z + .3]], .04, .01, lit(i ? '#ff8ae0' : '#8ff4ff', 1.5), 5, 3)); } const m = new THREE.Mesh(merge(g), new THREE.MeshLambertMaterial({ vertexColors: true })), [x, z] = abyssPt(1 + i * 3, .3); m.position.set(x, i ? -300 : -365, z); m.userData.nocast = true; root.add(m); return m; });
    // soft halos round the moving lights
    const N = this.N = 7 + 12 + n + 9 + 5, g = this.hg = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['color', 3], ['aS', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * s), s));
    const hm = new THREE.PointsMaterial({ map: world.dotTex, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, size: 1, toneMapped: false }); hm.defines = { GLOW: 1 }; hm.onBeforeCompile = s => { s.vertexShader = 'attribute float aS;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size*aS;'); }; hm.customProgramCacheKey = () => 'deep-halo';
    const h = new THREE.Points(g, hm); h.frustumCulled = false; root.add(h); Squid.init(root); this.ready = true;
  },
  // crawlers walk round the vents and the whale
  skirt(p, r, dt) { for (const [x, z, q] of ABYSS.hot) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, over = q + r - d; if (over > 0) { const k = Math.min(over, 4 * dt || over) / d; p.x += dx * k; p.z += dz * k; } } },
  halo(p, s, c, k = 1) { const i = this.hn++; if (i >= this.N) return; const A = this.hg.attributes; A.position.setXYZ(i, p.x, p.y, p.z); A.color.setXYZ(i, c.r * k, c.g * k, c.b * k); A.aS.setX(i, s); },
  // what the player can bite or shoot
  targets() { return this.root.visible ? [...this.anglers.filter(a => a.hp > 0), ...Squid.targets()] : []; },
  hurt(a, n, at) {
    if (a.squid) return Squid.hurt(a, n, at);
    if (a.hp <= 0) return; a.hp -= n; a.mad = 8; FX.bubbles(at, 14, 5, .35); FX.flash(at, 4, [.3, 1, .9], .25);
    if (a.hp <= 0) { FX.bubbles(a.pos, 50, 9, .5); FX.puff(a.pos, 8, 4, 1, 4, [.1, .5, .5], .6, 1.4); drop(a.pos, 120); a.mesh.visible = false; a.off = 45; ui.pop('LIGHTS OUT', a.pos.clone()); Sound.crunch(); }
  },
  update(dt) {
    if (!this.ready) return; const cam = G.cam.pos, on = this.root.visible = Math.hypot(cam.x - ABYSS.x, cam.z - ABYSS.z) < 330 && cam.y < 40; if (!on) return; const t = G.t, deep = P.pos.y < -200 && this.inside(P.pos.x, P.pos.z) && G.mode === 'play'; this.hn = 0;
    if (deep) { ui.phoneOnce('abyss', 'Cousin Hammer', TOUCH ? 'You found Rock Bottom! The A.P.D. can barely see you down there. If a little light wants to be friends, it has teeth.' : 'You found Rock Bottom! The A.P.D. can barely see you down there. If a little light wants to be friends, it has teeth.'); this.song = (this.song ?? 4) - dt; if (this.song < 0) { this.song = rnd(9, 20); const f = rnd(48, 82); Sound.tone(f, f * rnd(.6, 1.3), 4, 'sine', .2); Sound.tone(f * 1.5, f * rnd(1, 1.7), 3.2, 'sine', .07); } }
    this.hunt(dt); Squid.update(dt);
    this.loops.forEach((l, li) => {
      for (const s of l.S) { s.a += s.w * dt; const [x, z] = abyssPt(s.a, s.r); s.c.set(x, s.y + Math.sin(s.a * 2.7) * 8, z); const [x2, z2] = abyssPt(s.a + Math.sign(s.w) * .05, s.r); s.v = Math.atan2(x2 - x, z2 - z); }
      l.F.forEach((f, i) => { _a.copy(f.s.c).add(f.o); _a.y += Math.sin(t * .8 + f.k) * 1.2; _a.y = Math.max(_a.y, groundAt(_a.x, _a.z) + 2); const d = f.p.distanceTo(P.pos); if (d < 11) _a.add(_b.copy(f.p).sub(P.pos).normalize().multiplyScalar(22 - d)); if (f.p.y < -900) f.p.copy(_a); f.p.lerp(_a, 1 - Math.exp(-(d < 12 ? 4 : 1.6) * dt)); l.M.setMatrixAt(i, _m4.compose(f.p, _qq.setFromEuler(_eu.set(0, f.s.v + Math.sin(t + f.k) * .2, 0)), _b.setScalar(f.z))); if (li === 1) this.halo(_a.set(f.p.x + Math.sin(f.s.v) * 3, f.p.y - 1.7, f.p.z + Math.cos(f.s.v) * 3), 4, RED, .8); }); l.M.instanceMatrix.needsUpdate = true;
    });
    this.jl.forEach((j, i) => { const b = Math.sin(t * 1.5 + i * 2.1); j.q.set(j.p.x + Math.sin(t * .07 + j.k) * 9, j.p.y + b * .5 * j.s * .3 + Math.sin(t * .06 + j.k) * 9, j.p.z + Math.cos(t * .05 + j.k) * 9); this.jelly.setMatrixAt(i, _m4.compose(j.q, _qq.setFromEuler(_eu.set(Math.sin(t * .2 + j.k) * .18, j.k, Math.cos(t * .17 + j.k) * .18)), _b.setScalar(j.s))); this.halo(j.q, j.s * 7, j.c, .5 + .2 * b); }); this.jelly.instanceMatrix.needsUpdate = true;
    for (const c of this.crawl) { c.L.forEach((k, i) => { k.rest -= dt; const dx = k.goal.x - k.p.x, dz = k.goal.z - k.p.z; if (dx * dx + dz * dz < 9) { const [x, z] = abyssPt(rnd(0, TAU), Math.sqrt(rnd()) * .58); k.goal.set(x, 0, z); k.rest = rnd(0, 5); } else if (k.rest < 0) { k.yaw += clamp(angDiff(k.yaw, Math.atan2(dx, dz)), -.8 * dt, .8 * dt); k.p.x += Math.sin(k.yaw) * c.sp * dt; k.p.z += Math.cos(k.yaw) * c.sp * dt; } this.skirt(k.p, k.s * 2, dt); const y = groundAt(k.p.x, k.p.z), e = 1.5; k.p.y = y + c.up * k.s; // sit flat on the slope
      _b.set(groundAt(k.p.x - e, k.p.z) - groundAt(k.p.x + e, k.p.z), 2 * e, groundAt(k.p.x, k.p.z - e) - groundAt(k.p.x, k.p.z + e)).normalize(); _qq.setFromUnitVectors(_c.set(0, 1, 0), _b); _qq.multiply(_q.setFromAxisAngle(_c, k.yaw)); c.M.setMatrixAt(i, _m4.compose(k.p, _qq, _b.setScalar(k.s))); if (!c.up) this.halo(_a.copy(k.p).setY(k.p.y + 4), 16, TEAL, .4); }); c.M.instanceMatrix.needsUpdate = true; }
    this.chains.forEach((m, i) => { m.rotation.y = t * (i ? -.03 : .04); m.position.y += Math.sin(t * .2 + i * 2) * dt * .4; });
    this.hg.setDrawRange(0, this.hn); for (const k in this.hg.attributes) this.hg.attributes[k].needsUpdate = true;
  },
  // Anglerfish hang about looking like loose change until a shark comes close.
  hunt(dt) {
    for (const a of this.anglers) {
      if (a.hp <= 0) { a.off -= dt; if (a.off < 0) { const [x, z] = abyssPt(rnd(0, TAU), rnd(0, .5)); a.pos.set(x, groundAt(x, z) + rnd(8, 60), z); if (a.pos.distanceTo(P.pos) > 60) { a.hp = 70; a.mesh.visible = true; a.vel.set(0, 0, 0); } } continue; }
      const d = a.pos.distanceTo(P.pos), prey = G.mode === 'play' && d < (a.mad > 0 ? 45 : 19) && !inkHide() && this.inside(P.pos.x, P.pos.z) && P.pos.y < -130; a.cd -= dt; a.lunge -= dt; a.mad = (a.mad || 0) - dt; let sp = 1.6, turn = 1;
      if (a.lunge > 0) { _a.copy(a.dash); sp = 34; turn = 7; if (d < a.r + 1.9 && !a.bit) { a.bit = 1; hurtRide(12, 'Anglerfish'); P.vel.addScaledVector(a.dash, 12); Sound.crunch(); FX.bubbles(P.pos, 16, 6, .35); a.lunge = 0; } }
      else if (prey) { _a.copy(P.pos).sub(a.pos).normalize(); turn = 3.4; sp = a.cd < 0 ? 5 : -3; if (a.cd < 0 && d < 15 && segHit(a.pos, P.pos) >= 1) { a.dash = _a.clone(); a.lunge = .55; a.bit = 0; a.cd = rnd(3, 4.6); Sound.tone(420, 90, .3, 'sawtooth', .12); } }
      else { if (near(a.pos, a.goal, 6)) { const [x, z] = abyssPt(rnd(0, TAU), rnd(0, .52)); a.goal.set(x, groundAt(x, z) + rnd(5, 80), z); } _a.copy(a.goal).sub(a.pos).normalize(); }
      a.vel.lerp(_b.copy(_a).multiplyScalar(sp), 1 - Math.exp(-(a.lunge > 0 ? 9 : 1.6) * dt)); a.pos.addScaledVector(a.vel, dt); collide(a.pos, a.r);
      const h = Math.hypot(_a.x, _a.z); a.yaw += angDiff(a.yaw, Math.atan2(_a.x, _a.z)) * (1 - Math.exp(-turn * dt)); a.pitch = damp(a.pitch, clamp(Math.atan2(_a.y, h), -.7, .7), turn, dt); a.phase += dt * (2 + a.vel.length() * .5); a.uB.x = -a.phase; pose(a.mesh, a.yaw, a.pitch, 0); a.mesh.scale.setScalar(a.size);
      (a.lure ??= V()).set(0, 2.15, 4.35).multiplyScalar(a.size).applyQuaternion(a.mesh.quaternion).add(a.pos); this.halo(a.lure, 15 + Math.sin(t2(a)) * 2, TEAL, 1.2);
    }
  },
  // the two police lamps are free down here, so lend them to the nearest lights
  lamps(L) { if (this.k < .3 || Rift.k || !this.root.visible) return; const S = [[Squid.beak, PINK, 320 * (Squid.glow * .5 + Squid.flash)], ...this.anglers.filter(a => a.hp > 0 && a.lure).map(a => [a.lure, TEAL, 190]), ...this.jl.filter(j => j.s > 2.6).map(j => [j.q, j.c, 60 + j.s * 24])].sort((p, q) => p[0].distanceToSquared(P.pos) - q[0].distanceToSquared(P.pos)); L.forEach((l, i) => { const s = S[i]; if (l.intensity || !s) return; l.position.copy(s[0]); l.color.copy(s[1]); l.intensity = s[2] * this.k; }); },
};
const TEAL = col('#5dffe6'), RED = col('#ff3d6e'), t2 = a => G.t * 5 + a.phase;
