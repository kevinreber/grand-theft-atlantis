// ---------------------------------------------------------------------------
// wildlife.js: lifelike models for the animals of the city and the deep, the
// drivers and the ghosts. Shapes and surfaces come from realism.js, and the
// colours are baked into the skin. Everything faces +z and keeps the size of the
// space it swims in.
// ---------------------------------------------------------------------------
// the swimming skin for a model made here, or the plain one for the others
const wildMat = (g, mode, o) => g.attributes.aM ? Real.mat(mode) : bodyMat(mode, o);
const mix = (a, b, t) => col(a).lerp(col(b), clamp(t, 0, 1));
// plates or scales: [how far from the nearest edge, a random number for the plate]
function plates(x, y) {
  let a = 9, b = 9, id = 0; const i = Math.floor(x), j = Math.floor(y);
  for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const u = i + p, v = j + q, d = Math.hypot(u + .2 + .6 * hash2(u, v + 3) - x, v + .2 + .6 * hash2(u + 7, v) - y); if (d < a) { b = a; a = d; id = hash2(u + 2, v + 9); } else if (d < b) b = d; }
  return [b - a, id];
}
// repaint a part once it is in place
function restain(g, f) { const p = g.attributes.position, c = g.attributes.color, k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const q = f(p.getX(i), p.getY(i), p.getZ(i), k); c.setXYZ(i, q.r, q.g, q.b); } return g; }
const mirror = f => [1, -1].map(f);
// A fin held open by rays. root(t) and tip(t) run along the fin, t = 0 to 1, and n is the way its flat side faces.
function rayfin(o) {
  const nu = o.nu || 8, rays = o.rays || 10, nv = o.nv || rays * 2, n = o.n || [1, 0, 0], th = o.th || .02, a = col(o.colour), b = col(o.edge || o.colour), rib = t => Math.abs(Math.sin(t * rays * Math.PI));
  return Real.grid(nu, nv * 2, (u, w) => {
    const top = w < .5 ? 1 : -1, t = top > 0 ? w * 2 : 2 - w * 2, r = o.root(t), e = o.tip(t), k = 1 - (o.ragged ?? .1) * rib(t) * u * u, s = top * th * (1 - .8 * u) * (.35 + .65 * (1 - rib(t))) * Math.min(1, Math.min(t, 1 - t) * 12 + .02) + (o.wave || 0) * Math.sin(t * 7 + u * 3) * u;
    return [0, 1, 2].map(i => lerp(r[i], e[i], u * k) + n[i] * s);
  }, (u, w) => { const t = w < .5 ? w * 2 : 2 - w * 2; return o.paint ? o.paint(u, t, rib(t)) : a.clone().lerp(b, u * u).multiplyScalar(.72 + .4 * (1 - rib(t))); }, true);
}
const arc = (c, r0, r1, from, to) => t => { const a = lerp(from, to, t); return [0, c[0] + Math.sin(a) * r1, c[1] + Math.cos(a) * r0]; }; // in the plane x = 0: angle 0 points to +z
// a tooth or thorn that bends: three points
const fang = (pts, r, c = '#d9d6c4', tip = c) => { const a = col(c), b = col(tip), A = V(...pts[0]), L = A.distanceTo(V(...pts.at(-1))); return taper(pts, r, r * .05, (x, y, z) => a.clone().lerp(b, clamp(V(x, y, z).distanceTo(A) / L, 0, 1)), 5, 5); };

// --- sea turtles ----------------------------------------------------------------
// The back is a dome of horny plates: five down the middle, four pairs beside them and a row round the rim.
const SCUTES = (() => { const L = []; for (let i = 0; i < 5; i++) L.push([0, .86 - i * .43]); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) L.push([s * .47, .68 - i * .42]); } return L; })();
function turtleShell(o) {
  const dark = col(o.dark), mid = col(o.mid), glow = col(o.light), seam = col(o.seam), rim = a => (1 + .025 * Math.cos(a * 24)) * (1 - .09 * smooth(2.3, 3.1, Math.abs(a))), at = (r, a) => [Math.sin(a) * r * rim(a), Math.cos(a) * r * 1.25 * rim(a) - .03];
  const top = Real.grid(26, 72, (u, v) => {
    const a = (v * 2 - 1) * Math.PI, r = Math.sin(u * 1.5708), [x, z] = at(r, a); let d1 = 9, d2 = 9; for (const s of SCUTES) { const d = Math.hypot((x - s[0]) * 1.1, z - s[1]); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const groove = r < .84 ? smooth(.05, 0, d2 - d1) : Math.max(smooth(.06, .0, Math.abs(r - .85)), smooth(.16, .0, Math.abs(Math.sin(a * 12)))); return [x, .5 * Math.sqrt(Math.max(1 - r ** 2.3, 0)) + .05 * r ** 6 - .016 * groove + .018 * Math.exp(-((x / .06) ** 2)) * (1 - r), z];
  }, (u, v, x, y, z) => {
    const a = (v * 2 - 1) * Math.PI, r = Math.sin(u * 1.5708); let d1 = 9, d2 = 9, c = SCUTES[0], id = 0; SCUTES.forEach((s, i) => { const d = Math.hypot((x - s[0]) * 1.1, z - s[1]); if (d < d1) { d2 = d1; d1 = d; c = s; id = i; } else if (d < d2) d2 = d; });
    const edge = r > .84, n = noise(x * 7 + 30, z * 7 + 30), ang = Math.atan2(x - c[0] * .8, z - c[1] + .16), ray = .5 + .5 * Math.sin(ang * 13 + id * 2 + n * 4), k = edge ? .35 + .5 * hash2(Math.floor(a * 12 / Math.PI), 4) * n : ray * smooth(.03, .2, d1) * (.4 + .9 * n), line = edge ? Math.max(smooth(.035, .0, Math.abs(r - .85)), smooth(.18, .03, Math.abs(Math.sin(a * 12)))) : smooth(.05, .012, d2 - d1);
    return dark.clone().lerp(mid, .25 + .6 * n).lerp(glow, k * .8).lerp(seam, line * .85);
  }, true);
  const under = Real.grid(8, 40, (u, v) => { const a = (v * 2 - 1) * Math.PI, r = Math.sin(u * 1.5708) * .985, [x, z] = at(r, a); return [x, .035 - .25 * Math.sqrt(Math.max(1 - r ** 3, 0)), z]; }, (u, v, x, y, z) => mix(o.belly, '#8d7f55', .55 * smooth(.05, .0, Math.min(Math.abs(x), Math.abs(((z + 2) * 2.6) % 1 - .5) * .4)) + .3 * noise(x * 5 + 9, z * 5 + 9)), true);
  return [Real.as([.5, 0, 0, 0], face(top, (p, n) => n[1]), face(under, (p, n) => -n[1]))];
}
function turtleGeo(o = {}) {
  o = { dark: '#2b2014', mid: '#5b4526', light: '#a5803f', seam: '#1b150e', belly: '#cdbf8b', skin: '#4a4c33', line: '#b9ad7c', ...o };
  const g = turtleShell(o), skin = col(o.skin), line = col(o.line), scaly = k => (x, y, z, c) => { const [d, id] = plates(x * k + 40, z * k + y * k * .7 + 40); return skin.clone().multiplyScalar(.55 + .6 * id).lerp(line, .75 * smooth(.14, .03, d)).lerp(line, .5 * smooth(.02, -.12, y)).multiplyScalar(.9 + .1 * c.g); };
  const head = [[.7, .24, .2, .02], [1.05, .2, .18, .05], [1.3, .2, .185, .09], [1.52, .245, .225, .12], [1.7, .235, .215, .12], [1.86, .17, .17, .085], [1.98, .085, .115, .04], [2.03, .035, .05, .0], [2.035, .004, .004, -.02]];
  g.push(Real.as([.55, 0, 0, 0], restain(Real.body(head, 40, 28, () => WHITE, (p, z, a) => { const m = Math.exp(-(((a - 1.95) / .07) ** 2)) * smooth(1.55, 1.7, z); p[0] *= 1 - m * .1; p[1] -= .03 * smooth(1.9, 2.02, z) * (a < 1.9 ? 1 : 0); }), (x, y, z, c) => {
    const C = scaly(z > 1.4 ? 6.5 : 11)(x, y, z, c), a = Math.atan2(Math.abs(x), y - .1); C.lerp(line, .7 * smooth(1.9, 2.2, a)); if (z > 1.8) C.lerp(col('#6b5c3a'), smooth(1.8, 1.92, z)); return C.multiplyScalar(1 - .8 * Math.exp(-(((a - 1.95) / .07) ** 2)) * smooth(1.55, 1.7, z)); })));
  for (const s of [-1, 1]) g.push(Real.eye(s * .203, .165, 1.71, .052, '#2b2016', '#3b3a28', [s, .22, .35]));
  const limbs = [...Real.pair({ a: [.58, .0, 1], b: [.72, -.04, .42], c: [2.05, -.2, -.3], d: [1.86, -.19, -.42], bow: [.3, .04, .42], cut: [.02, 0, .2], th: .075, colour: '#fff', edge: '#fff', nu: 20, nv: 10 }), ...Real.pair({ a: [.52, -.02, -.72], b: [.3, -.03, -1.05], c: [.98, -.12, -1.48], d: [.72, -.12, -1.62], bow: [.14, 0, .05], cut: [0, 0, -.06], th: .055, colour: '#fff', edge: '#fff', nu: 10, nv: 7 }), Real.foil({ a: [-.07, 0, -1.15], b: [.07, 0, -1.15], c: [-.01, -.03, -1.45], d: [.01, -.03, -1.45], th: .05, colour: '#fff', nu: 6, nv: 6 })];
  for (const f of limbs) g.push(Real.as([.5, 0, 0, 0], restain(f, scaly(8)))); return Real.weld(g);
}

// --- octopus ----------------------------------------------------------------------
function octopusGeo() {
  const { rod, egg, pair } = Sculpt, dark = col('#4a231b'), mid = col('#8e4a33'), sand = col('#c79a70'), pale = col('#dcc3a3');
  const skin = (x, y, z, nx, ny) => { const a = noise(x * 3.2 + 20, z * 3.2 + y * 2 + 20), b = noise(x * 11 + 7, y * 11 + z * 9 + 31); return dark.clone().lerp(mid, smooth(.25, .6, a)).lerp(sand, .8 * smooth(.58, .8, a * .6 + b * .4)).multiplyScalar(.7 + .6 * b).lerp(pale, .7 * smooth(-.2, -.85, ny)); };
  const paths = [...Array(8)].map((_, i) => { const a = TAU * i / 8 + .2, curl = i % 2 ? .5 : -.42; return Array.from({ length: 10 }, (_, j) => { const t = j / 9, r = .3 + .98 * Math.sin(t * 2) + .07 * Math.sin(t * 9 + i * 2); return [r * Math.cos(a + t * curl), -.14 + .6 * r * Math.sin(a + t * curl) - .45 * Math.sin(t * 3), .34 - (2.15 + .24 * Math.cos(3 * a)) * t + .12 * Math.sin(8 * t + i)]; }); });
  const ten = p => p.map(q => q * 10), body = Real.clay([
    egg([0, 6.6, -4.4], [5.6, 7.6, 6.4], 2), egg([0, 10.5, -8.2], [4.3, 4.6, 4.6], 3), egg([0, 2.6, 2.2], [5, 4.4, 4.8], 2.5), ...pair(egg([3.9, 5.2, 4], [1.9, 2, 2], 1.1)), ...pair(rod([3, 1.2, -1], [4.9, 1, -4.4], 1.2, .9, .7)),
    ...paths.flatMap(p => [rod(ten(p[0]), ten(p[1]), 2, 1.75, 1.9), rod(ten(p[1]), ten(p[2]), 1.75, 1.45, .6)]),
    ...[...Array(26)].map((_, i) => { const a = i * 2.4, y = .1 + .85 * hash2(i, 32), r = Math.sqrt(1 - y * y); return egg([5.4 * r * Math.sin(a), 6.6 + 7.4 * y, -5 + 6.2 * r * Math.cos(a) - y * 3], [.5, .75, .5], .5); }),
  ], .8, skin);
  const g = [Real.as(M_HIDE, body)];
  for (let i = 0; i < 8; i++) {
    const p = paths[i].slice(1), C = new THREE.CatmullRomCurve3(p.map(q => V(...q))), mid2 = C.getPointAt(.4), inward = V(-mid2.x, -.14 - mid2.y, 0).normalize();
    g.push(Real.as(M_HIDE, taper(p, .176, .008, (x, y, z) => skin(x, y, z, 0, .2), 22, 8)));
    for (let j = 1; j < 13; j++) for (const s of [-1, 1]) { const t = j / 14, q = C.getPointAt(t), T = C.getTangentAt(t), r = lerp(.176, .008, t), w = V().crossVectors(T, inward).normalize(), at = q.clone().addScaledVector(inward, r * .86).addScaledVector(w, s * r * .42); g.push(Real.as([.3, 0, 0, 0], paint(new THREE.TorusGeometry(r * .27, r * .12, 3, 5), '#d3b392', new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), inward), V(1, 1, 1))))); }
  }
  for (const s of [-1, 1]) g.push(Real.eye(s * .5, .56, .5, .098, '#b98a3c', '#6b3526', [s, .15, .45], .3)); return Real.weld(g);
}

// --- seahorse: a tube of bony rings ----------------------------------------------------
function seahorseGeo() {
  const path = [[1.08, .1], [.93, -.14], [.66, -.14], [.32, .02], [-.05, .03], [-.4, -.16]]; for (let i = 1; i <= 15; i++) { const a = i * .4 - .1, r = .5 - i * .027; path.push([-.72 - r * Math.sin(a), .2 - r * Math.cos(a)]); }
  const girth = u => lerp(.15, .165, smooth(0, .06, u)) + .125 * Math.exp(-(((u - .2) / .085) ** 2)) - .07 * smooth(.24, .4, u) - .082 * smooth(.35, 1, u), ring = u => Math.abs(Math.sin(u * 44 * Math.PI)) ** 3, ochre = col('#8d642e'), dark = col('#4b3219'), pale = col('#cdae74');
  const skin = (x, y, z) => { const n = noise(x * 5 + y * 3 + 30, z * 5 + 30), m = noise(y * 14 + 9, z * 14 + x * 12 + 9); return ochre.clone().lerp(dark, .9 * smooth(.45, .75, n)).lerp(pale, .6 * smooth(.62, .8, m)); };
  const g = [Real.as([.6, 0, 0, .03], Real.hose(path, (u, a) => girth(u) * (1 + .1 * ring(u)) * (1 + .07 * Math.cos(a * 7)) * (1 - .22 * Math.abs(Math.sin(a)) * smooth(.45, .2, u)), (u, v, x, y, z) => skin(x, y, z).multiplyScalar(.7 + .5 * ring(u)), 176, 18))];
  const C = new THREE.CatmullRomCurve3(path.map(p => V(0, p[0], p[1]))), L = [];
  for (let i = 1; i < 30; i++) { const u = (i + .5) / 44, p = C.getPointAt(u), t = C.getTangentAt(u), r = girth(u) * 1.06; for (const a of [0, .9, -.9, Math.PI]) { const n = Math.cos(a), o = [Math.sin(a), t.z * n, -t.y * n], k = .035 + .05 * (i % 3 === 0); L.push([[o[0] * r, p.y + o[1] * r, p.z + o[2] * r], [o[0] * (r + k), p.y + o[1] * (r + k) + .012, p.z + o[2] * (r + k)], .017]); } }
  g.push(Real.as(M_HIDE, Real.thorns(L, '#8d642e', '#d8bf8a', 4)));
  const head = Real.body([[-.3, .1, .1, -.02], [-.14, .155, .2], [.06, .15, .185], [.2, .09, .105, -.02], [.34, .056, .062, -.035], [.62, .05, .054, -.045], [.74, .07, .075, -.04], [.79, .045, .05, -.035], [.795, .003, .003, -.035]], 40, 20, (z, a, x, y) => skin(x, y + 1, z).lerp(pale, .35 * smooth(.3, .7, Math.sin(z * 60)) * smooth(.2, .3, z)), (p, z, a) => { p[0] *= 1 + .18 * Math.exp(-(((z - .06) / .07) ** 2) - (((a - 1.25) / .4) ** 2)); });
  const tilt = mat(0, 1.12, .2, .32); head.applyMatrix4(tilt); g.push(Real.as([.7, 0, 0, .025], head));
  g.push(Real.as(M_HIDE, Real.thorns([[[0, .14, -.08], [0, .36, -.14], .06], [[.05, .15, -.1], [.1, .31, -.16], .03], [[-.05, .15, -.1], [-.1, .31, -.16], .03], [[0, .16, -.16], [0, .3, -.27], .035], [[.12, .1, .1], [.17, .18, .13], .022], [[-.12, .1, .1], [-.17, .18, .13], .022], [[0, .1, .22], [0, .17, .26], .02]], '#6b4a22', '#cdae74').map(q => q.applyMatrix4(tilt))));
  for (const s of [-1, 1]) g.push(Real.eye(s * .165, .05, .07, .048, '#a8813f', '#6b4a22', [s, .1, .25]).map(q => q.applyMatrix4(tilt)), Real.as([.3, 0, 0, 0], rayfin({ root: t => [s * .12, .98 - t * .13, .0 - t * .04], tip: t => [s * .26, 1.02 - t * .22, -.14 - .05 * Math.sin(t * 3)], n: [0, .4, -1], rays: 9, th: .006, nu: 4, colour: '#a3803f', edge: '#d9c48f' })));
  g.push(Real.as([.3, 0, 0, 0], rayfin({ root: t => [0, .62 - t * .42, -.36 + .1 * t], tip: t => [0, .7 - t * .56, -.62 + .08 * t - .07 * Math.sin(t * 3.1)], rays: 16, th: .008, nu: 6, wave: .025, colour: '#8d642e', edge: '#dccb9c' }))); return Real.weld(g);
}

// --- clownfish ------------------------------------------------------------------------
function clownfishGeo() {
  const keys = [[-1.3, .03, .17], [-1.05, .08, .19], [-.75, .17, .33], [-.25, .29, .55], [.25, .33, .58, .01], [.62, .29, .46], [.88, .2, .29, -.02], [1.04, .11, .15, -.05], [1.1, .03, .05, -.06], [1.105, .003, .003, -.06]], orange = col('#c4561a'), amber = col('#dd8a32'), white = col('#dfe2da'), black = col('#15110f');
  const band = (z, y) => Math.min(Math.abs(z - .47 + .22 * y * y) / 1.15, Math.abs(z + .28 - .22 * Math.exp(-((y / .2) ** 2))), Math.abs(z + 1.02) * 1.5), coat = (z, a, x, y) => { const b = band(z, y) + .012 * (noise(y * 9 + 9, z * 9 + 9) - .5), C = orange.clone().lerp(amber, .8 * smooth(1.4, 2.6, a) + .25 * noise(z * 6 + 9, y * 6 + 9)).multiplyScalar(.85 + .3 * smooth(2.4, .6, a)); return C.lerp(black, smooth(.15, .135, b)).lerp(white, smooth(.112, .098, b)); };
  const g = [Real.as([.42, 0, 0, 0], Real.body(keys, 64, 36, coat, (p, z, a) => { const gill = Math.exp(-(((z - .6 + .5 * (a - 1.5) ** 2 * .25) / .025) ** 2)) * smooth(.7, 1, a) * smooth(2.6, 2.2, a), m = Math.exp(-(((a - 1.9) / .12) ** 2)) * smooth(.94, 1.02, z); p[0] *= 1 - gill * .06 - m * .3; }))], fin = (u, t, r) => mix('#c4561a', '#dd8a32', .5 * r).multiplyScalar(.75 + .35 * r).lerp(black, smooth(.74, .84, u)).lerp(white, .5 * smooth(.95, 1, u)), F = o => g.push(Real.as([.3, 0, 0, 0], rayfin({ paint: fin, th: .018, ...o })));
  const back = z => { const [, h, y] = Real.sect(keys, z); return y + h; };
  F({ root: t => { const z = lerp(.42, -.28, t); return [0, back(z) - .04, z]; }, tip: t => { const z = lerp(.3, -.5, t); return [0, back(lerp(.42, -.28, t)) + .24 * Math.sin(t * 2.7 + .35), z]; }, rays: 10 });
  F({ root: t => { const z = lerp(-.28, -.9, t); return [0, back(z) - .04, z]; }, tip: t => [0, back(lerp(-.28, -.9, t)) + .36 * Math.sin(t * 2.2 + .7), lerp(-.5, -1.25, t)], rays: 12 });
  F({ root: t => { const z = lerp(-.42, -.9, t), [, h, y] = Real.sect(keys, z); return [0, y - h + .04, z]; }, tip: t => { const [, h, y] = Real.sect(keys, lerp(-.42, -.9, t)); return [0, y - h - .32 * Math.sin(t * 2.2 + .7), lerp(-.6, -1.22, t)]; }, rays: 11 });
  F({ root: t => [0, .17 - .34 * t, -1.22], tip: arc([0, -1.22], .68, .44, -1.15 + Math.PI, Math.PI + 1.15), rays: 14, nu: 10 }); // fills out behind
  for (const s of [-1, 1]) { F({ root: t => [s * .3, .05 - .2 * t, .38 - .05 * t], tip: t => [s * (.62 - .12 * t), .16 - .52 * t, .1 - .22 * Math.sin(t * 3.1)], n: [.3, 0, 1], rays: 12, th: .012 }); F({ root: t => [s * .1, -.5, .28 - .16 * t], tip: t => [s * .2, -.86 + .1 * t, .1 - .3 * t], rays: 6, th: .014, nu: 6 }); g.push(Real.eye(s * .215, .1, .78, .068, '#9a5a22', '#8a3f18', [s, .08, .35])); } return Real.weld(g);
}

// --- small silver fish and jellyfish: many at once, so they stay light ----------------------------
function minnowGeo() {
  const keys = [[-.58, .012, .035], [-.42, .035, .06], [-.1, .085, .15], [.2, .092, .165], [.42, .068, .115], [.56, .03, .05, -.01], [.6, .002, .004, -.015]], back = col('#33464f'), silver = col('#c6d0d2'), belly = col('#eef0ea');
  const g = [Real.as([.3, 0, .15, 0], Real.body(keys, 13, 10, (z, a) => back.clone().lerp(silver, smooth(.5, 1.1, a)).lerp(belly, smooth(1.7, 2.6, a)).multiplyScalar(z > .36 && z < .44 && a > .6 && a < 2.2 ? .6 : 1)))], f = o => g.push(Real.as([.2, 0, 0, 0], Real.foil({ nu: 3, nv: 3, th: .008, colour: '#93a2a6', edge: '#5f7076', ...o })));
  f({ a: [0, .04, -.52], b: [0, 0, -.58], c: [0, .24, -.84], d: [0, .2, -.87], cut: [0, -.05, .07] }); f({ a: [0, 0, -.58], b: [0, -.04, -.52], c: [0, -.2, -.87], d: [0, -.24, -.84], bow: [0, .05, .07] }); f({ a: [0, .15, .1], b: [0, .13, -.12], c: [0, .27, -.06], d: [0, .2, -.16] }); f({ a: [0, -.1, -.18], b: [0, -.06, -.38], c: [0, -.18, -.33], d: [0, -.12, -.42] });
  for (const s of [-1, 1]) { f({ a: [s * .07, -.06, .3], b: [s * .07, -.09, .25], c: [s * .13, -.13, .1], d: [s * .12, -.15, .08] }); g.push(Real.as(M_SMOOTH, ball(.034, '#d5d2b8', mat(s * .05, .025, .455, 0, 0, 0, .6, 1, 1), 6), ball(.02, '#07090b', mat(s * .066, .025, .46, 0, 0, 0, .6, 1, 1), 5))); } return Real.weld(g);
}
// A thin bell with canals, a scalloped hem, frilled mouth arms and trailing threads. White, because each one is tinted.
function medusa(o) {
  const g = [], k = (q, a = 1) => col('#fff').multiplyScalar(q * a), lobes = o.lobes, bell = Real.grid(o.nu || 20, o.nv || 64, (u, v) => { const a = v * TAU, e = u * 1.78, hem = smooth(1.3, 1.78, e), r = Math.sin(Math.min(e, 1.5708)) * (1 - .14 * smooth(1.5, 1.78, e)) + (o.groove || 0) * -Math.exp(-(((e - 1.05) / .07) ** 2)), s = 1 - .035 * hem * (1 - Math.abs(Math.cos(a * lobes / 2))); return [Math.sin(a) * r * s, (Math.cos(e) * (o.tall || .82)) + .1 * hem * (1 - Math.abs(Math.cos(a * lobes / 2))), Math.cos(a) * r * s]; },
    (u, v) => { const a = v * TAU, canal = Math.abs(Math.cos(a * lobes / 2)) ** 14; return k(.34 + .5 * u ** 3 + .4 * canal * smooth(.15, .5, u) + .12 * noise(u * 9 + 3, Math.sin(a) * 5 + 9)); }, true); g.push(bell);
  const arms = o.arms || 4; for (let i = 0; i < arms; i++) { const a = i / arms * TAU + .3; g.push(Real.grid(24, 4, (u, v) => { const w = (v - .5) * (.34 * (1 - u * .75)), y = .25 - u * (o.armLen || 2.1), b = a + Math.sin(u * 5 + i) * .35, r = .16 + .14 * Math.sin(u * 3), f = Math.sin(u * 46 + i * 2) * .07 * Math.abs(v - .5) * 2 * (1 - u * .5); return [Math.sin(b) * r + Math.cos(b) * w + Math.sin(b) * f, y + .03 * Math.sin(u * 40 + v * 4), Math.cos(b) * r - Math.sin(b) * w + Math.cos(b) * f]; }, (u, v) => k(.95 - .3 * u - .25 * Math.abs(v - .5)))); }
  for (let i = 0; i < o.threads; i++) { const a = (i + .5) / o.threads * TAU, x = Math.sin(a) * .9, z = Math.cos(a) * .9, l = o.len * (.65 + .5 * hash2(i, 3)), w = j => Math.sin(j * 1.7 + i * 2.1) * .07 * j; g.push(taper([0, 1, 2, 3, 4].map(j => [x * (1 - .05 * j) + w(j), -.12 - j / 4 * l, z * (1 - .05 * j) + w(j + 1)]), .013, .004, o.thread || k(.75), 9, 3)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.5708; g.push(paint(new THREE.TorusGeometry(.15, .04, 5, 14, 4.6), o.heart || k(.5), new THREE.Matrix4().makeRotationY(a).multiply(mat(0, .47, .27, .85, 0, .85)))); }
  return g;
}
const jellyGeo = () => Real.weld(medusa({ lobes: 16, threads: 26, len: 3.4, nu: 14, nv: 48 }));
// clear in the middle and milky at the edge, like the real thing
function jellyMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: '#3a3144', ...o });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float rim=1.-abs(dot(normal,normalize(vViewPosition))); diffuseColor.a=clamp(.2+.75*rim*rim+.25*max(vColor.r,max(vColor.g,vColor.b))*.8,0.,.95); }`); }; m.customProgramCacheKey = () => 'medusa'; return m;
}

// --- the old humpback that circles the city ---------------------------------------------------------
function whaleGeo() {
  const keys = [[-13.2, .25, .3, .55], [-11.5, .5, .75, .5], [-9, 1.05, 1.35, .35], [-5.5, 2.05, 2.2, .1], [-1, 3.1, 3], [3.5, 3.5, 3.3, -.1], [7, 3.15, 2.75, -.25], [10, 2.25, 1.85, -.3], [12.3, 1.25, 1, -.3], [13.5, .45, .38, -.3], [13.75, .01, .01, -.3]], dark = col('#232c33'), grey = col('#4b5860'), pale = col('#b9bdb8'), lip = z => 1.62 + .2 * smooth(9, 13, z) - .55 * Math.exp(-(((z - 5.6) / 1.1) ** 2));
  const hide = (z, a, x, y) => { const n = noise(x * .5 + z * .35 + 20, y * .6 + 20), m = noise(z * 1.6 + 9, a * 5 + 9), C = dark.clone().lerp(grey, .7 * smooth(.35, .8, n)).lerp(pale, smooth(2.1, 2.7, a + (n - .5) * .9)); C.multiplyScalar(.8 + .4 * m); if (z > 5.4) C.multiplyScalar(1 - .75 * Math.exp(-(((a - lip(z)) / .045) ** 2))); const sc = Math.abs(Math.sin(z * .7 + a * 2.3)) < .012 && n > .5; return sc ? C.lerp(pale, .5) : C; };
  const g = [Real.as(M_HIDE, Real.body(keys, 190, 112, hide, (p, z, a) => {
    const pleat = smooth(1.85, 2.1, a) * smooth(-1.5, 1, z) * smooth(13, 11, z), f = 1 - .028 * pleat * (1 - Math.abs(Math.sin(a * 17))) + .03 * pleat; p[0] *= f; p[1] = (p[1] + .1) * f - .1;
    p[1] += .5 * Math.exp(-(((z + 4.4) / 1.1) ** 2)) * Math.exp(-((a / .28) ** 2)); if (z > 5.4) { const d = a - lip(z), m = Math.exp(-((d / .05) ** 2)); p[0] *= 1 - m * .05 + (d > 0 ? .05 * smooth(.5, 0, d) : 0); }
    if (z < -6) p[1] += .12 * Math.abs(Math.sin(z * 2.6)) * Math.exp(-((a / .2) ** 2)); // knuckles down the tail
  }))];
  const bumps = []; for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, z = 7.6 + 5.6 * hash2(i, 8), a = i % 5 === 0 ? .03 : [.45, 1.15, 1.35][i % 3] + .2 * hash2(i, 5), [w, h, y] = Real.sect(keys, z); bumps.push(ball(.13 + .06 * hash2(i, 3), '#39444b', mat(s * Math.sin(a) * w, Math.cos(a) * h + y, z), 7)); }
  for (let i = 0; i < 46; i++) { const z = 9 + 4 * hash2(i, 18), a = 2.2 + .9 * hash2(i, 15), s = i % 2 ? 1 : -1, [w, h, y] = Real.sect(keys, z); bumps.push(paint(new THREE.CylinderGeometry(.05, .11, .1, 7), '#c3bda6', new THREE.Matrix4().compose(V(s * Math.sin(a) * w, Math.cos(a) * h + y, z), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(s * Math.sin(a), Math.cos(a), 0)), V(1, 1, 1)))); }
  g.push(Real.as([.5, 0, 0, 0], bumps));
  const arm = Real.pair({ a: [2.9, -1.3, 6.2], b: [2.6, -1.5, 4.4], c: [8.3, -4.1, 1], d: [7.9, -4, .5], bow: [1, .1, 1.5], cut: [.5, 0, .5], th: .3, colour: '#2b353c', edge: '#59656b', nu: 36, nv: 14 }), fl = Real.pair({ a: [0, .55, -11.9], b: [0, .55, -13.4], c: [4.5, .5, -15], d: [4.3, .5, -15.35], bow: [.3, 0, .9], cut: [.3, 0, .6], th: .2, colour: '#2b353c', edge: '#1b2227', nu: 26, nv: 12 });
  for (const f of arm) restain(f, (x, y, z, c) => { const n = noise(x * 1.3 + 30, z * 1.3 + 30); return c.lerp(pale, .75 * smooth(.5, .7, n)); }); g.push(Real.as(M_HIDE, arm, fl));
  for (const s of [-1, 1]) g.push(Real.eye(s * 3.05, -.75, 6.15, .17, '#3a2a1c', '#2b3338', [s, .0, .2])); return Real.weld(g);
}

// --- the people at the wheel ----------------------------------------------------------------------
function merFace(id) { // the head of one of the merfolk, cut off at the collar and centred on the neck
  const src = merGeo({ id, tail: '#24407a' }), p = src.attributes.position, c = src.attributes.color, ix = src.index.array, keep = [], map = new Map(), pos = [], rgb = [], ok = i => p.getZ(i) > 1.3 && p.getY(i) > (p.getZ(i) < 1.46 ? 1 : .86) && Math.abs(p.getX(i)) < .24 && !(p.getY(i) < 1.24 && Math.min(c.getX(i), c.getY(i), c.getZ(i)) > .22); // no teeth: they would poke through
  for (let i = 0; i < ix.length; i += 3) if (ok(ix[i]) && ok(ix[i + 1]) && ok(ix[i + 2])) for (let k = 0; k < 3; k++) { const q = ix[i + k]; if (!map.has(q)) { map.set(q, pos.length / 3); pos.push(p.getX(q), p.getY(q) - .86, p.getZ(q) - 1.53); rgb.push(c.getX(q), c.getY(q), c.getZ(q)); } keep.push(map.get(q)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); g.setIndex(keep); const few = distantSwimmer(g.scale(3.6, 3.6, 3.6)); few.scale(1 / 3.6, 1 / 3.6, 1 / 3.6).computeVertexNormals(); return few;
}
function driverGeo() {
  const { rod, egg, pair } = Sculpt, shirt = col('#3d4f57'), skin = '#a8755a', t = (s, tint) => [].concat(s).map(q => ({ ...q, tint })), head = merFace(3); head.applyMatrix4(mat(0, .33, .01, 0, 0, 0, 1.08));
  return Real.weld([Real.as(M_CLOTH, Real.clay([rod([0, -2.4, -.3], [0, 2.4, -.4], 1.9, 1.9, 1), ...pair(egg([1.7, 2.7, -.4], [1.25, 1, 1.05], 1)), ...pair(rod([2.5, 2.4, -.3], [3.1, -.1, .9], .75, .6, .6)), ...pair(rod([3.1, -.1, .9], [1.7, .3, 3.6], .58, .46, .4)), ...t(rod([0, 2.8, -.2], [0, 4, 0], .75, .68, .3), skin), ...t(pair(egg([1.55, .4, 4], [.45, .5, .6], .2)), skin)], .42, (x, y, z) => shirt.clone().multiplyScalar(.8 + .4 * noise(x * 9 + 9, y * 9 + z * 5 + 9)))), Real.as([.25, 0, 0, 0], head, ball(1, '#2a1812', mat(0, .33 + .22 * 1.08, .01 + .165 * 1.08, 0, 0, 0, .08, .11, .08), 8))]); // the ball fills the mouth
}

// --- the deep ------------------------------------------------------------------------------------
// The lights stay, but small: they sit in dark, wet skin.
function anglerGeo() {
  const skin = col('#563f33'), dark = col('#271c17'), grey = col('#8f7763'), glow = lit('#39e6ff', 2.6), glass = '#b9bba6', tone = (x, y, z) => { const n = noise(x * 1.7 + 20, z * 1.7 + y + 20), m = noise(x * 6 + 9, z * 6 + y * 5 + 9); return skin.clone().lerp(dark, smooth(.4, .8, n)).lerp(grey, .55 * smooth(.62, .85, m)).multiplyScalar(.75 + .5 * m); };
  const lump = (p, z, a) => { const k = 1 + .09 * (noise(z * 2.3 + 20, a * 3 + 9) - .5) + .05 * (noise(z * 7 + 9, a * 9 + 9) - .5); p[0] *= k; p[1] *= k; };
  const g = [Real.as(M_HIDE, Real.body([[-3, .09, .42], [-2.4, .27, .5], [-1.6, .8, 1.02], [-.6, 1.45, 1.62], [.4, 1.78, 1.86], [1.3, 1.62, 1.52, .3], [1.9, 1.32, .98, .72], [2.25, .85, .45, .98], [2.34, .4, .16, 1.02], [2.35, .01, .01, 1.02]], 84, 60, (z, a, x, y) => tone(x, y, z), (p, z, a) => { lump(p, z, a); if (z > .8) p[1] += .22 * Math.exp(-(((a - .72) / .25) ** 2)) * smooth(.8, 1.3, z) * smooth(2.2, 1.7, z); const gill = Math.exp(-(((z + .35) / .07) ** 2)) * smooth(1.7, 1.9, a) * smooth(2.5, 2.3, a); p[0] *= 1 - .09 * gill; })),
    Real.as(M_HIDE, Real.body([[-.6, .9, .4, -1], [.5, 1.52, .62, -1.16], [1.6, 1.56, .5, -1.1], [2.4, 1.2, .34, -.92], [2.82, .66, .22, -.72], [2.96, .25, .12, -.64], [2.98, .01, .01, -.62]], 50, 44, (z, a, x, y) => tone(x, y + 2, z).multiplyScalar(a < .9 ? .55 : 1), (p, z, a) => { lump(p, z, a + 3); if (z > .4) p[1] += a < 1.5 ? -.16 * smooth(.9, .2, a) : 0; })),
    Real.as([.7, 0, 0, 0], ball(1, (x, y, z) => col('#3c1715').lerp(col('#080404'), smooth(2.1, 1.2, z)), mat(0, -.22, 1.2, 0, 0, 0, 1.38, .9, .98), 20), Real.body([[.6, .5, .2, -.86], [1.6, .46, .17, -.78], [2.1, .28, .1, -.72], [2.2, .01, .01, -.72]], 14, 14, () => col('#4a211d')))];
  // fangs: uneven, curved back and a little clear
  const teeth = []; for (const up of [0, 1]) for (let i = -8; i <= 8; i++) {
    const a = i * .165, big = (i + 9 + up) % 3 === 0, l = (big ? 1.02 : .42) * (.8 + .4 * hash2(i + 9, up)) * (up ? .8 : 1) * (1 - .05 * Math.abs(i)), R = up ? [1.3, 1.1] : [1.42, 1.5], x = Math.sin(a) * R[0], z = (up ? 1.2 : 1.35) + Math.cos(a) * R[1] * .95, y = up ? .62 - .02 * i * i * .4 : -.78 + .005 * i * i, s = up ? -1 : 1, lean = .1 * Math.sin(i * 2.3);
    teeth.push(fang([[x, y, z], [x * 1.04 + lean * .5, y + s * l * .55, z + .09], [x * .96 + lean, y + s * l, z - .1]], big ? .062 : .04, '#5d5446', glass)); }
  g.push(Real.as([.15, 0, 0, 0], teeth));
  const C = { colour: '#4a372d', edge: '#86695a', ragged: .32, th: .035 };
  g.push(Real.as([.5, 0, 0, 0], rayfin({ ...C, root: t => [0, 1.35 - .6 * t, -.85 - 1.15 * t], tip: t => [0, 2.5 - 1.15 * t, -1.5 - 1.25 * t], rays: 7 }), rayfin({ ...C, root: t => [0, -1.05 + .4 * t, -1.2 - .8 * t], tip: t => [0, -1.8 + .55 * t, -2 - .9 * t], rays: 5 }), rayfin({ ...C, root: t => [0, .36 - .72 * t, -2.95], tip: arc([0, -2.7], 1.75, 1.35, Math.PI - .95, Math.PI + .95), rays: 9, nu: 10 })));
  for (const s of [-1, 1]) {
    g.push(Real.as([.5, 0, 0, 0], rayfin({ ...C, root: t => [s * (1.62 - .1 * t), -.35 - .5 * t, -.1 - .3 * t], tip: t => [s * (2.3 - .25 * t), -.35 - .95 * t, -.95 - .35 * Math.sin(t * 3)], n: [.5, 0, 1], rays: 8 })), Real.eye(s * 1.18, 1.12, 1.52, .15, '#8fa39a', '#2b1f1a', [s, .28, .5]));
    for (let i = 0; i < 6; i++) { const z = .9 - i * .6, [w] = Real.sect([[-3, .09], [-1.6, .8], [.4, 1.78], [1.3, 1.62]], z); g.push(Real.as(M_SMOOTH, ball(.04, glow, mat(s * w * .985, -.2 + Math.sin(i) * .15, z), 6))); }
  }
  // loose skin under the jaw
  const rag = []; for (let i = 0; i < 16; i++) { const a = (i - 7.5) * .19, x = Math.sin(a) * 1.35, z = 1.2 + Math.cos(a) * 1.2, l = .25 + .4 * hash2(i, 6); rag.push(taper([[x, -1.42 + .3 * Math.abs(a) * .5, z], [x * 1.05, -1.6 - l * .5, z - .05], [x, -1.6 - l, z - .2]], .035, .006, '#4f3a30', 5, 4)); } g.push(Real.as(M_HIDE, rag));
  // the rod and its bait
  g.push(Real.as(M_HIDE, taper([[0, 1.75, .7], [0, 2.75, 1.05], [0, 3.35, 2.3], [0, 3.05, 3.6], [0, 2.4, 4.3]], .1, .035, (x, y, z) => mix('#35261f', '#6d5a4c', .5 + .5 * Math.sin(z * 9)), 30, 8)), Real.as(M_SMOOTH, ball(.25, lit('#8dfff0', 5), mat(0, 2.15, 4.35, 0, 0, 0, .8, 1.1, .8), 14), ...Array.from({ length: 9 }, (_, i) => taper([[0, 2.0, 4.35], [Math.sin(i * .7) * .2, 1.72, 4.35 + Math.cos(i * .7) * .2], [Math.sin(i * .7 + .5) * .3, 1.2 + .25 * hash2(i, 2), 4.35 + Math.cos(i * .7 + .5) * .3]], .022, .006, lit('#39e6ff', 1.9), 6, 3)))); return Real.weld(g);
}
function viperGeo() {
  const back = col('#0d151c'), side = col('#5b7886'), keys = [[-4.2, .025, .07], [-3.4, .08, .15], [-2, .17, .27], [0, .26, .4], [1.5, .3, .44], [2.1, .29, .4, .02], [2.5, .2, .24, .09], [2.68, .08, .09, .13], [2.7, .004, .004, .13]], f = { colour: '#18242d', edge: '#4a6470', ragged: .2, th: .012 }, lamp = lit('#36c8ff', 3.6);
  const g = [Real.as([.6, 0, 0, 0], Real.body(keys, 64, 22, (z, a) => { const hex = plates(z * 7, a * 5)[0]; return back.clone().lerp(side, .75 * Math.exp(-(((a - 1.5) / .6) ** 2))).multiplyScalar(.65 + .5 * smooth(0, .25, hex)); }, (p, z, a) => { if (z > 1.9) p[1] += .1 * smooth(1.9, 2.4, z) * (a > 1.9 ? 1 : 0); })), Real.as(M_HIDE, Real.body([[1.3, .2, .12, -.3], [2, .22, .09, -.36], [2.6, .15, .07, -.3], [2.86, .05, .05, -.2], [2.88, .003, .003, -.2]], 22, 16, (z, a) => back.clone().lerp(side, .3 * smooth(1, 2, a))), ball(.2, '#2a0d10', mat(0, -.14, 2.05, 0, 0, 0, .9, .8, 1.6), 10))];
  const teeth = []; for (const s of [-1, 1]) { [[.05, 2.72, .62], [.11, 2.55, .74], [.15, 2.36, .4], [.17, 2.18, .28], [.19, 2.02, .2]].forEach(([x, z, l]) => teeth.push(fang([[s * x, -.24, z], [s * (x + .05), -.24 + l * .55, z + .07], [s * x, -.24 + l, z - .03]], .024, '#6d6c60', '#c6cbbb'))); [[.06, 2.6, .3], [.12, 2.46, .36], [.17, 2.28, .2]].forEach(([x, z, l]) => teeth.push(fang([[s * x, .02, z], [s * (x + .03), .02 - l * .5, z + .05], [s * x, .02 - l, z]], .02, '#6d6c60', '#c6cbbb')));
    g.push(Real.eye(s * .235, .2, 2.06, .1, '#a9b7a2', '#1a242b', [s, .1, .3])); const L = []; for (let i = 0; i < 34; i++) { const z = 1.9 - i * .17, [w, h, y] = Real.sect(keys, z); L.push(ball(.026, lamp, mat(s * w * .5, y - h * .87, z), 4)); if (i % 2) L.push(ball(.02, lamp, mat(s * w * .8, y - h * .6, z), 4)); } L.push(ball(.045, lit('#ff4058', 3), mat(s * .25, .06, 2.2, 0, 0, 0, .5, .6, 1.3), 6)); g.push(Real.as(M_SMOOTH, L), Real.as([.3, 0, 0, 0], rayfin({ ...f, root: t => [s * .24, -.2 - .06 * t, 1.4 - .1 * t], tip: t => [s * .55, -.5 - .15 * t, .9 - .2 * t], n: [0, 1, .3], rays: 5, nu: 4 }), rayfin({ ...f, root: t => [s * .12, -.34, -.9 - .12 * t], tip: t => [s * .3, -.85, -1.4 - .3 * t], rays: 5, nu: 4 }))); }
  g.push(Real.as([.15, 0, 0, 0], teeth), Real.as([.3, 0, 0, 0], rayfin({ ...f, root: t => [0, .4 - .01 * t, .95 - .5 * t], tip: t => [0, 1.15 - .55 * t, .4 - .5 * t], rays: 6 }), rayfin({ ...f, root: t => [0, .1 - .2 * t, -4.12], tip: t => [0, .55 - 1.1 * t, -4.72 + .38 * Math.sin(t * 3.14)], rays: 9 }), rayfin({ ...f, root: t => [0, -.12 - .08 * (1 - t), -3.1 - .6 * t], tip: t => [0, -.5 + .2 * t, -3.5 - .6 * t], rays: 6, nu: 4 }), taper([[0, .38, .95], [0, 1.2, .9], [0, 1.9, 1.5], [0, 2, 2.3]], .02, .005, '#4a6470', 14, 4)),
    Real.as(M_HIDE, taper([[0, -.4, 2.2], [0, -.95, 2.35], [.05, -1.4, 2.7], [0, -1.7, 3.1]], .028, .01, '#33434d', 14, 5)), Real.as(M_SMOOTH, ball(.075, lit('#ff3d6e', 4.5), mat(0, -1.72, 3.12), 8))); return Real.weld(g);
}
function gulperGeo() {
  const b = col('#1a1614'), brown = col('#4a3a33'), skin = (z, a, x, y) => b.clone().lerp(brown, .8 * noise(z * 2 + 20, a * 3 + 9)), g = [Real.as(M_HIDE, Real.body([[-8, .015, .03], [-6.4, .05, .07], [-3.6, .13, .17], [-1.4, .24, .3], [0, .42, .5], [.9, .78, .55, .14], [1.9, .98, .32, .46], [2.7, .72, .16, .66], [3, .25, .08, .72], [3.02, .003, .003, .72]], 110, 30, skin, (p, z, a) => { if (z > .3 && a > 1.7) p[1] += .22 * smooth(.3, 1.4, z) * smooth(1.7, 2.6, a); }))];
  // the throat is a loose bag of skin with folds, hung from a thin jaw
  g.push(Real.as([.9, 0, 0, 0], Real.grid(40, 52, (u, v) => { const a = (v - .5) * 3.1, t = u, z = lerp(-.7, 3, t), w = 1.16 * Math.sin(Math.min(1, t * 1.15 + .12) * 1.75) ** .7 * (1 - .55 * smooth(.75, 1, t)), d = 1.62 * Math.sin(Math.PI * (t * .86 + .07)) ** .8, k = 1 + .035 * Math.sin(a * 15 + Math.sin(z * 2)); return [Math.sin(a) * w * k, .22 + .26 * t - Math.max(0, Math.cos(a)) * d * k, z]; }, (u, v, x, y, z) => mix('#3b2528', '#73474a', .7 * noise(z * 2 + 9, x * 3 + 9) + .25 * Math.cos((v - .5) * 46))), Real.grid(40, 30, (u, v) => { const a = (.5 - v) * 3.1, t = u, z = lerp(-.68, 2.97, t), w = 1.13 * Math.sin(Math.min(1, t * 1.15 + .12) * 1.75) ** .7 * (1 - .55 * smooth(.75, 1, t)), d = 1.58 * Math.sin(Math.PI * (t * .86 + .07)) ** .8; return [Math.sin(a) * w * .98, .23 + .26 * t - Math.max(0, Math.cos(a)) * d * .98, z]; }, (u, v) => mix('#1c0d0f', '#5d3034', .6 * u))));
  for (const s of [-1, 1]) { const rim = t => { const w = 1.16 * Math.sin(Math.min(1, t * 1.15 + .12) * 1.75) ** .7 * (1 - .55 * smooth(.75, 1, t)); return [s * w, .22 + .26 * t, lerp(-.7, 3, t)]; }; g.push(Real.as(M_HIDE, taper([0, .2, .4, .6, .8, 1].map(rim), .06, .05, '#2b211d', 24, 6)), Real.as([.15, 0, 0, 0], Array.from({ length: 16 }, (_, i) => { const p = rim(.3 + i * .046); return fang([p, [p[0] * .98, p[1] + .05, p[2]], [p[0] * .94, p[1] + .1, p[2] - .03]], .016, '#8b8674', '#c9c7b4'); })), Real.eye(s * .42, .86, 2.66, .055, '#7e8f8a', '#1a1614', [s, .4, .6])); }
  g.push(Real.as([.3, 0, 0, 0], rayfin({ root: t => [0, lerp(.42, .05, t), lerp(-.6, -7.2, t)], tip: t => [0, lerp(.42, .05, t) + .28 * Math.sin(t * 2.9 + .15), lerp(-.9, -7.5, t)], rays: 42, nu: 3, th: .01, colour: '#1f1916', edge: '#5d4a42' })), Real.as(M_SMOOTH, taper([[0, 0, -7.8], [0, .03, -8.05], [0, 0, -8.35]], .05, .1, lit('#ff4fa8', 3), 6, 7), ball(.13, lit('#ff4fa8', 4.5), mat(0, 0, -8.4, 0, 0, 0, .8, .8, 1.4), 10), ...Array.from({ length: 14 }, (_, i) => ball(.026, lit('#ff7ac0', 3), mat(0, .33 - i * .018, -1.5 - i * .45), 5)))); return Real.weld(g);
}
function lanternGeo() {
  const back = col('#232c33'), side = col('#8ea3a8'), g = [Real.as([.3, 0, .15, 0], Real.body([[-.75, .02, .06], [-.3, .09, .17], [.15, .14, .25], [.48, .13, .22], [.66, .06, .1], [.7, .003, .003]], 12, 12, (z, a) => back.clone().lerp(side, smooth(.6, 1.3, a)).multiplyScalar(.8 + .4 * hash2(Math.round(z * 14), Math.round(a * 4)))))], f = o => g.push(Real.as([.2, 0, 0, 0], Real.foil({ nu: 2, nv: 4, th: .008, colour: '#55666c', edge: '#303b40', ...o })));
  f({ a: [0, .05, -.7], b: [0, 0, -.74], c: [0, .28, -1.02], d: [0, .22, -1.05], cut: [0, -.05, .08] }); f({ a: [0, 0, -.74], b: [0, -.05, -.7], c: [0, -.22, -1.05], d: [0, -.28, -1.02], bow: [0, .05, .08] }); f({ a: [0, .23, .2], b: [0, .18, -.15], c: [0, .44, -.02], d: [0, .32, -.25] });
  for (const s of [-1, 1]) g.push(Real.as(M_SMOOTH, ball(.062, '#5e6f6c', mat(s * .1, .05, .5, 0, 0, 0, .6, 1, 1), 7), ball(.045, '#05080a', mat(s * .122, .05, .505, 0, 0, 0, .6, 1, 1), 6), ...[0, 1, 2, 3, 4].map(i => ball(.026, lit('#3fd8ff', 4.6), mat(s * (.1 - .012 * i), [-.16, -.2, -.17, -.12, -.07][i], .42 - i * .23), 4)))); return Real.weld(g);
}
function deepJellyGeo() {
  const g = medusa({ lobes: 18, threads: 9, len: 4.2, groove: .05, arms: 5, armLen: 2.5, nu: 20, nv: 72, thread: (x, y) => lit('#fff', 1 + .8 * Math.max(0, Math.sin(y * 5))), heart: col('#fff').multiplyScalar(.8) });
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = Math.sin(a), z = Math.cos(a); g.push(ball(.036, lit('#fff', 3.4), mat(x * .96, -.16, z * .96), 5)); if (i % 3 === 0) for (let k = 1; k < 7; k++) { const e = k * .2; g.push(ball(.016, lit('#fff', 2.6), mat(x * Math.sin(e), Math.cos(e) * .83, z * Math.sin(e)), 4)); } } return Real.weld(g);
}
function isopodGeo() { // a giant woodlouse of the sea floor: overlapping plates, seven pairs of legs and a spiny tail
  const pale = col('#93878b'), dark = col('#5a4d55'), tan = col('#b9a78f'), g = [], tint = (x, y, z) => { const n = noise(x * 6 + 20, z * 6 + 20), m = noise(x * 19 + 9, z * 19 + y * 9 + 9); return pale.clone().lerp(dark, .8 * smooth(.35, .75, n)).lerp(tan, .4 * smooth(.6, .8, m)); };
  const plate = (z, len, w, h, y = .1, lift = 0) => face(Real.grid(7, 26, (u, v) => { const a = (v - .5) * 3.3, e = Math.sin(Math.min(1, u * 1.3 + .1) * 1.5708), s = w * (.93 + .07 * u); return [Math.sin(a) * s, y + Math.cos(a) * h * e * (1 + .05 * u) + lift * u - .05 * Math.abs(Math.sin(a)) ** 6, z + len * (.5 - u) - .16 * len * Math.abs(Math.sin(a)) ** 3]; }, (u, v, x, yy, q) => tint(x, yy, q).multiplyScalar(u > .9 ? 1.35 : u < .18 ? .45 : 1)), (p, n) => p[0] * n[0] + (p[1] - y) * n[1]);
  const W = [.8, .93, 1, 1.02, 1, .94, .86]; W.forEach((w, i) => g.push(Real.as([.35, 0, 0, .05], plate(1.1 - i * .31, .42, w, .52 - Math.abs(i - 3) * .015)))); for (let i = 0; i < 4; i++) g.push(Real.as([.35, 0, 0, .05], plate(-1.02 - i * .13, .2, .74 - i * .05, .42 - i * .03)));
  g.push(Real.as([.35, 0, 0, .05], Real.body([[1.0, .62, .4, .04], [1.3, .55, .31, .03], [1.52, .38, .18, 0], [1.6, .02, .02, -.03]], 16, 26, (z, a, x, y) => tint(x, y, z).multiplyScalar(.8)), plate(-1.62, .62, .6, .34)), Real.as(M_HIDE, Real.body([[-1.8, .3, .1], [-1, .62, .14, -.02], [.6, .8, .15, -.02], [1.4, .4, .12]], 14, 18, () => col('#6e5f5d'))));
  const sp = []; for (let i = -4; i <= 4; i++) sp.push([[i * .12, .1, -1.86], [i * .14, .08, -2.12 + .012 * i * i], .03]); g.push(Real.as(M_HIDE, Real.thorns(sp, '#9a8f92', '#d3c3a8')));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const z = 1.1 - i * .33, q = (i - 2.5) * .09, r = .062; g.push(Real.as([.5, 0, 0, .03], [[[.66, -.02, z], [1.14, .1, z - q]], [[1.14, .1, z - q], [1.45, -.22, z - q * 2]], [[1.45, -.22, z - q * 2], [1.52, -.52, z - q * 2.4]]].map(([a, b], k) => taper([[s * a[0], a[1], a[2]], [s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .03, (a[2] + b[2]) / 2], [s * b[0], b[1], b[2]]], r * (1 - k * .25), r * (.75 - k * .3), (x, y) => tint(x, y, z).multiplyScalar(.9), 4, 6)))); }
    for (let i = 0; i < 9; i++) g.push(Real.as(M_SMOOTH, ball(.026, lit(i % 2 ? '#4dffb0' : '#39d0ff', 3.6), mat(s * (.97 - .02 * Math.abs(i - 3)), .12, 1.05 - i * .3), 5)));
    g.push(Real.as(M_SMOOTH, ball(.13, (x, y, z) => col('#3a2c20').multiplyScalar(.55 + .6 * hash2(Math.round(y * 60), Math.round(z * 60))), mat(s * .4, .16, 1.42, 0, s * .5, 0, 1, .55, .6), 12)), Real.as([.5, 0, 0, .03], taper([[s * .18, .06, 1.55], [s * .55, .22, 1.95], [s * 1.05, .1, 2.3], [s * 1.6, -.1, 2.2]], .035, .006, (x) => mix('#9a8f92', '#4b4148', .5 + .5 * Math.sin(x * 40)), 18, 5), taper([[s * .1, .02, 1.58], [s * .25, .08, 1.8], [s * .45, 0, 1.95]], .025, .008, '#9a8f92', 6, 4), Real.foil({ a: [s * .35, 0, -1.72], b: [s * .5, 0, -1.6], c: [s * .62, -.02, -2.22], d: [s * .8, -.02, -2.06], th: .04, colour: '#9a8f92', edge: '#5d5054', nu: 6, nv: 6 })));
  } return Real.weld(g);
}
function spiderCrabGeo() {
  const { egg, pair } = Sculpt, rust = col('#8a3d28'), dark = col('#43201a'), cream = col('#c9ab8b'), tint = (x, y, z, k = 0) => { const n = noise(x * 2.2 + 20, z * 2.2 + 20), m = noise(x * 8 + 9, z * 8 + y * 6 + 9); return rust.clone().lerp(dark, .75 * smooth(.4, .75, n)).lerp(cream, .55 * smooth(.62, .82, m) + k); };
  const bumps = [...Array(34)].map((_, i) => { const a = i * 2.4, r = Math.sqrt(i / 34) * 10.5; return egg([Math.sin(a) * r * .92, 36 - r * r * .035, Math.cos(a) * r - 1], [1, 1.1, 1], .8); });
  const g = [Real.as([.5, 0, 0, .1], Real.clay([egg([0, 30, -2], [12.5, 7, 12.5], 3), egg([0, 30, 8], [7, 4.5, 7], 4), ...pair(egg([6.5, 31, -6], [6, 5, 6.5], 2)), ...bumps], 1.5, (x, y, z, nx, ny) => tint(x, y, z, .5 * smooth(-.1, -.8, ny))))], sp = [], lamp = lit('#5dffd6', 3.2), legs = [], joint = [];
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 26) * 1.12, x = Math.sin(a) * r, z = Math.cos(a) * r - .15, y = 3.66 - r * r * .34; sp.push([[x, y, z], [x * 1.16, y + .28, z * 1.14], .055]); } for (let i = 0; i < 10; i++) { const a = i * 2.4 + 1, r = Math.sqrt(i / 10) * 1; g.push(Real.as(M_SMOOTH, ball(.042, lamp, mat(Math.sin(a) * r, 3.72 - r * r * .3, Math.cos(a) * r - .1), 5))); }
  const limb = (pts, r0, r1, k) => { for (let j = 0; j < pts.length - 1; j++) { const a = pts[j], b = pts[j + 1], L = Math.hypot(...a.map((v, i) => v - b[i])), m = a.map((v, i) => (v + b[i]) / 2); m[1] += .05 * L; const q = j / (pts.length - 1), R = lerp(r0, r1, q); legs.push(taper([a, m, b], R, R * .74, (x, y, z) => tint(x, y, z, .45 * smooth(.3, .0, Math.abs(Math.sin((Math.hypot(x - a[0], y - a[1], z - a[2]) / L) * 6.3 + 1.2)))), 8, 8)); joint.push(ball(R * .92, (x, y, z) => tint(x, y, z, .35), mat(...b), 8)); for (let t = .25; t < 1; t += .28) { const p = a.map((v, i) => lerp(v, b[i], t)); p[1] += .05 * L * Math.sin(t * 3); sp.push([p, [p[0], p[1] + R * 1.9, p[2] + R * .5], R * .3]); } } };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const z = .8 - i * .55, k = z * 2.4; limb([[s * .95, 2.95, z], [s * 1.45, 3.15, z * 1.2], [s * 3, 4.5, k * .7], [s * 5.2, 3, k], [s * 6.2, .05, k * 1.15]], .2, .1); g.push(Real.as(M_SMOOTH, ball(.05, lit('#39e6ff', 3.2), mat(s * 3, 4.66, k * .7), 5), ball(.04, lit('#39e6ff', 3.2), mat(s * 5.2, 3.13, k), 5))); }
    limb([[s * .7, 2.9, .95], [s * 1.5, 3.3, 1.7], [s * 2, 3.5, 2.7], [s * 1.6, 2.6, 3.7]], .2, .17);
    g.push(Real.as([.5, 0, 0, .05], Real.clay([egg([s * 15.6, 25, 39], [2.3, 3, 4.2], 1.2)], .7, (x, y, z) => tint(x, y, z, .15)), ...[[.16, .0], [-.14, .18]].map(([dy, w]) => taper([[s * 1.55, 2.5 + dy, 4.2], [s * (1.5 - w), 2.48 + dy * 2.1, 4.65], [s * 1.38, 2.46 + dy * .5, 5.15]], .14, .02, (x, y, z) => mix('#8a3d28', '#e0cfb0', smooth(4.5, 5, z)), 9, 7))));
    g.push(Real.as(M_HIDE, taper([[s * .3, 3.15, 1.2], [s * .38, 3.3, 1.5], [s * .42, 3.34, 1.62]], .06, .05, rust, 5, 6)), Real.as(M_SMOOTH, ball(.09, '#0a0806', mat(s * .43, 3.36, 1.66), 9))); sp.push([[s * .18, 3.2, 1.4], [s * .3, 3.35, 2], .08]);
  } g.push(Real.as([.5, 0, 0, .05], legs, joint), Real.as(M_HIDE, Real.thorns(sp, '#8a3d28', '#d8c09c'))); return Real.weld(g);
}
function deepShrimpGeo() {
  const red = col('#a32f20'), pale = col('#d88a6c'), path = [[.02, .7], [.03, .35], [.02, .05], [-.06, -.28], [-.22, -.55], [-.42, -.74]], hue = (u, v, x, y, z) => red.clone().lerp(pale, .6 * noise(x * 14 + 9, z * 14 + y * 9 + 9)).multiplyScalar(u > .4 ? .7 + .4 * Math.abs(Math.sin(u * 22)) : 1);
  const g = [Real.as([.3, 0, .1, 0], Real.hose(path, (u, a) => (.03 + .15 * Math.sin(Math.min(1, u * 2.2 + .16) * 1.5708) * (1 - .72 * smooth(.35, 1, u))) * (1 + (u > .4 ? .05 * Math.abs(Math.sin(u * 22)) : 0)) * (1 - .25 * Math.abs(Math.sin(a))), hue, 26, 10), fang([[0, .12, .55], [0, .17, .85], [0, .2, 1.12]], .025, '#a32f20', '#e2a085'))];
  for (const [x, l] of [[-.14, .24], [0, .3], [.14, .24]]) g.push(Real.as([.2, 0, 0, 0], Real.foil({ a: [x * .3 - .03, -.42, -.74], b: [x * .3 + .03, -.42, -.74], c: [x - .05, -.5, -.74 - l], d: [x + .05, -.5, -.74 - l], th: .012, colour: red, edge: pale, nu: 3, nv: 3 })));
  for (const s of [-1, 1]) { g.push(Real.as([.2, 0, 0, 0], taper([[s * .04, .05, .75], [s * .35, .35, 1.3], [s * .7, .15, 2], [s * .95, .3, 2.8]], .01, .003, '#c9785c', 9, 3), ...[0, 1, 2, 3, 4].map(i => taper([[s * .07, -.1, .45 - i * .11], [s * .2, -.26, .5 - i * .13], [s * .17, -.46, .42 - i * .14]], .013, .005, '#b8523a', 4, 3)), ...[0, 1, 2, 3].map(i => taper([[s * .05, -.14 - i * .05, -.1 - i * .13], [s * .08, -.32 - i * .04, -.16 - i * .13]], .022, .006, '#c9785c', 2, 4))), Real.as(M_SMOOTH, ball(.042, '#0b0705', mat(s * .1, .1, .68), 7), ball(.02, lit('#5dc8ff', 3.6), mat(s * .09, -.1, .2), 4), ball(.016, lit('#5dc8ff', 3.6), mat(s * .07, -.16, -.15), 4))); } return Real.weld(g);
}

// --- the Ship Graveyard ------------------------------------------------------------------------------
// Mort: a very old turtle with a weedy, barnacled shell, a scrap of black crepe round his neck and a ship's lantern
const mortGeo = () => {
  const { rod } = Sculpt, body = turtleGeo({ dark: '#17170f', mid: '#3a3a26', light: '#6d6a45', seam: '#0c0c08', belly: '#8f8764', skin: '#3d3f38', line: '#8e8a74' }), c = body.attributes.color, p = body.attributes.position, m = body.attributes.aM, parts = [], weed = [], shells = [];
  for (let i = 0; i < 52; i++) { const a = i * 2.4, r = .2 + .7 * Math.sqrt(hash2(i, 2)), x = Math.sin(a) * r, z = Math.cos(a) * r * 1.25, y = .5 * Math.sqrt(Math.max(.02, 1 - r ** 2.3)) + .02; if (i % 2) { const k = .035 + .04 * hash2(i, 6); shells.push(paint(new THREE.CylinderGeometry(k * .45, k, k * 1.3, 7), (q, w) => mix('#6e6a58', '#b8b098', .5 + w / k * .5), mat(x, y + k * .3, z, .2 * Math.cos(a), 0, -.2 * Math.sin(a)))); } else { const l = .12 + .2 * hash2(i, 9); weed.push(taper([[x, y, z], [x * 1.03, y + l * .5, z - l * .3], [x * 1.05, y + l * .55, z - l]], .018, .004, '#3c4a26', 5, 3)); } }
  parts.push(body, Real.as(M_HIDE, shells, weed), Real.as(M_CLOTH, paint(new THREE.TorusGeometry(.215, .05, 8, 30), (x, y) => col('#14141a').multiplyScalar(.7 + .6 * noise(x * 20 + 9, y * 20 + 9)), mat(0, .06, 1.08, .1, 0, 0, 1.05, 1.02, 1.6)), ...[-.06, .05].map((x, i) => Real.foil({ a: [x - .06, -.12, 1.14], b: [x + .06, -.12, 1.14], c: [x * 2.4 - .07, -.5 + i * .08, .92], d: [x * 2.4 + .07, -.47 + i * .08, .92], th: .014, colour: '#14141a', wave: .03, nu: 8, nv: 6 }))));
  const iron = '#4b4a44', at = mat(.95, -.14, 1.98), L = (g, m = [0, 0, 1, .8]) => Real.as(m, g.map(q => q.applyMatrix4(at)));
  parts.push(Real.as([.5, .4, 0, 0], taper([[.2, .0, 1.02], [.55, .2, 1.45], [.95, .34, 1.98]], .05, .035, (x, y, z) => mix('#4a3626', '#2a1d14', noise(x * 9 + 9, z * 20 + 9)), 10, 7)), L([cyl(.16, .2, .07, 14, iron, mat(0, -.25, 0)), cyl(.07, .2, .12, 14, iron, mat(0, .25, 0)), paint(new THREE.TorusGeometry(.07, .014, 6, 14), iron, mat(0, .36, 0)), cyl(.012, .012, .12, 5, iron, mat(0, .44, 0)), ...[0, 1, 2, 3, 4, 5].map(i => cyl(.011, .011, .46, 5, iron, mat(Math.sin(i * 1.047) * .175, 0, Math.cos(i * 1.047) * .175))), paint(new THREE.TorusGeometry(.18, .01, 5, 18), iron, mat(0, 0, 0, Math.PI / 2))]), L([paint(new THREE.CylinderGeometry(.13, .13, .4, 14, 8), (x, y) => soulCol.clone().multiplyScalar(.5 + 3 * Math.exp(-(((y + .05) / .1) ** 2))))], M_SMOOTH));
  const turtle = body.userData.n = body.attributes.position.count; // the turtle already carries its surfaces: put them back after the weld
  const out = Real.weld(parts); out.attributes.aM.array.set(m.array.subarray(0, turtle * 4), 0); return out;
};
// Ghosts: drowned sailors, pale and worn through, fading away below the knee. The light is baked in because they glow by themselves.
function ghostGeo() {
  const { rod, egg, pair } = Sculpt, head = merFace(3).applyMatrix4(mat(0, 1.24, .0, .12, 0, .08, 1.3)), coat = Real.clay([rod([0, -2, -1], [0, 8, -1], 3.4, 3.2, 2), rod([0, 8, -1], [0, 11, -.6], 3.3, 2.2, 1.5), ...pair(egg([3.4, 10.4, -.8], [2, 1.7, 1.9], 1.4)), ...pair(rod([1.7, -2, -1], [1.5, -13, -3.4], 2.1, 1, 1.4)), rod([4.8, 10, -.6], [6.4, 5, 2.2], 1.35, 1.15, .8), rod([6.4, 5, 2.2], [4.4, 5.6, 9], 1.15, .8, .6), rod([-4.8, 10, -.6], [-6.8, 4.6, .6], 1.35, 1.15, .8), rod([-6.8, 4.6, .6], [-5, 7.4, 7.6], 1.15, .8, .6), rod([0, 10.5, -.6], [0, 14, 0], 1.3, 1.1, .6)], .62, () => WHITE);
  const g = [coat, head]; for (const [s, x, y, z] of [[1, .44, .56, .9], [-1, -.5, .74, .76]]) for (let i = 0; i < 5; i++) { const q = (i - 2) * .05; g.push(taper([[x + q * .6, y, z], [x + q * 1.4, y - .02, z + .14], [x + q * 1.7, y - .1, z + (i % 4 ? .28 : .2)]], .034, .014, WHITE, 6, 5)); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = .5 + .7 * hash2(i, 3), x = Math.sin(a) * .36, z = Math.cos(a) * .33 - .1; g.push(Real.foil({ a: [x * .96, .1, z * .96], b: [x * .9 + Math.cos(a) * .12, .1, z * .9 - Math.sin(a) * .12], c: [x * 1.25, -.2 - l, z * 1.1 - .14], d: [x * 1.25 + Math.cos(a) * .05, -.25 - l, z * 1.1 - .14], th: .012, colour: '#fff', wave: .05, nu: 10, nv: 5 })); }
  const out = Real.weld(g), p = out.attributes.position, n = out.attributes.normal, c = out.attributes.color, rgba = new Float32Array(p.count * 4), cold = col('#bfe6dc'), deep = col('#1d4a46');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = clamp(.42 + .36 * n.getY(i) + .24 * n.getZ(i), 0, 1), lum = y > 1.2 ? Math.pow(clamp(.35 * c.getX(i) + .5 * c.getY(i) + .15 * c.getZ(i), 0, 1), .45) * 1.15 : clamp(c.getY(i), 0, 1), k = deep.clone().lerp(cold, up * clamp(lum, 0, 1.1)).multiplyScalar(.75 + .4 * noise(x * 7 + 20, y * 7 + z * 4 + 20)); rgba.set([k.r, k.g, k.b, smooth(-1.35, .5, y) * (.72 + .28 * noise(x * 4 + 9, y * 4 + 30))], i * 4); }
  out.setAttribute('color', new THREE.BufferAttribute(rgba, 4)); out.deleteAttribute('aM'); return out.scale(1.3, 1.3, 1.3).translate(0, .15, 0);
}
