// ---------------------------------------------------------------------------
// navy.js: models for the war storyline. Everything faces +z.
// Ships have y = 0 at the waterline. Their sizes are shared with the hit tests in war.js.
// Shapes and steel come from realism.js. Draw them with NAVY_MAT or NAVY_SMALL.
// ---------------------------------------------------------------------------
const SHIPS = {
  boat: { L: 10, w: 3.3, H: 2.4, D: 3, spd: 11, boxes: [{ x: 1.5, y0: 2.4, y1: 5, z0: -4, z1: -.5 }] },
  ship: { L: 40, w: 7, H: 5.5, D: 7, spd: 5, boxes: [{ x: 4.2, y0: 5.5, y1: 14, z0: -4, z1: 10 }, { x: 2, y0: 5.5, y1: 12, z0: -14, z1: -9 }] },
};
const NAVY_MAT = Real.mat(undefined, { plate: [5, 1.7], far: 160 }), NAVY_SMALL = Real.mat(undefined, { plate: [.9, .55] });
const PAINT = { haze: '#76818a', light: '#8b969d', deck: '#3d4448', dark: '#23282c', bottom: '#4d1d19', boot: '#121518', bronze: '#8a6a35', glass: '#0b1216', white: '#c9cdcb', oxide: '#8c4522', rope: '#8b7a5b' };
// half width of a hull at a distance along it: full amidships, pointed bow, squared stern
const hullW = (d, z) => { const u = z / d.L; return d.w * (u > .25 ? Math.max(.04, 1 - ((u - .25) / .75) ** 2) : u < -.7 ? 1 - (-u - .7) * .6 : 1); };
const hullRise = (d, z) => { const u = z / d.L; return u > .2 ? ((u - .2) / .8) ** 2 * d.H * .34 : 0; };
// Half section of the hull. s runs from 0 at the deck edge, .5 at the waterline, to 1 at the keel.
function hullAt(d, z, s) {
  const u = z / d.L, w = hullW(d, z), top = d.H + hullRise(d, z), fine = smooth(.1, .95, u), keel = -d.D * (u > .55 ? 1 - ((u - .55) / .45) ** 2 * .75 : u < -.6 ? 1 - ((-u - .6) / .4) ** 1.5 * .55 : 1);
  if (s < .5) { const k = s * 2; return [w * (1 - (.06 + .5 * fine) * k ** (1 + fine * .6)), lerp(top, 0, k), z + (u > .9 ? -(u - .9) * 10 * k * d.H * .28 : 0)]; }
  const k = (s - .5) * 2, a = k * Math.PI / 2, n = lerp(.5, 1.15, fine), x = w * (.94 - .5 * fine); return [x * Math.cos(a) ** n, keel * Math.sin(a) ** lerp(.8, 1, fine), z - (u > .9 ? (u - .9) * 10 * d.H * (.28 + .5 * k) : 0)];
}
function hullGeo(d) {
  const big = d.L > 20, c = k => col(PAINT[k]), H = c('haze'), B = c('bottom'), K = c('boot'), D = c('deck'), weed = col('#27301d'), g = [];
  const shade = (u, v, x, y, z) => y > (big ? .55 : .28) ? H : y > (big ? -.5 : -.22) ? K : B.clone().lerp(weed, .8 * smooth(.45, .75, noise(z * .5 + 40, y * .6 + 9)));
  const zs = u => -d.L + u * d.L * 2, side = Real.grid(64, 46, (u, v) => { const r = v < .5, s = r ? v * 2 : 2 - v * 2, p = hullAt(d, zs(u), s); return [r ? p[0] : -p[0], p[1], p[2]]; }, shade); g.push(side);
  // transom, deck and a raised edge round it
  g.push(Real.grid(1, 23, (u, v) => { const p = hullAt(d, -d.L, v); return [u ? p[0] : -p[0], p[1], p[2] + .001]; }, shade));
  g.push(Real.grid(50, 6, (u, v) => { const p = hullAt(d, zs(u), 0), x = lerp(-p[0], p[0], v); return [x, p[1] + .02 + (1 - (v * 2 - 1) ** 2) * .07, p[2]]; }, () => D));
  for (const s of [-1, 1]) g.push(Real.grid(50, 4, (u, v) => { const p = hullAt(d, zs(u), 0), q = [[0, -.12], [.07, 0], [.03, .16], [-.06, .16], [-.08, 0]][Math.round(v * 4)]; return [s * Math.max(p[0] + q[0], .01), p[1] + q[1], p[2]]; }, () => H));
  for (const q of g) q.userData.m = M_STEEL; g[2].userData.m = [0, .55, .25, .3];
  face(g[0], (p, n) => p[0] * n[0]); face(g[1], (p, n) => -n[2]); face(g[2], (p, n) => n[1]); face(g[3], (p, n) => n[1]); face(g[4], (p, n) => n[1]); return [g, paintedOn(d, big ? 'F 51' : 'P 14', big ? 27 : 5.6, big ? 3.9 : 1.55, big ? 2.5 : 1.15)];
}
// Text painted on both bows. Each row of pixels becomes short strips that follow the curve of the hull.
function paintedOn(d, text, z0, y0, h, at) {
  const H = 34, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = 150; cv.height = H; x.font = `bold ${H}px Arial, sans-serif`; x.textBaseline = 'middle'; x.fillText(text, 2, H / 2 + 1); const W = Math.ceil(x.measureText(text).width) + 4, px = x.getImageData(0, 0, 150, H).data, k = h / H, pos = [];
  at ||= (z, y) => { const top = d.H + hullRise(d, z); return hullAt(d, z, clamp((1 - y / top) / 2, 0, .5)); };
  for (const s of [1, -1]) for (let j = 0; j < H; j++) { let a = -1; for (let i = 0; i <= W; i++) { const on = i < W && px[(j * 150 + i) * 4 + 3] > 110; if (on && a < 0) a = i; if (a >= 0 && (!on || i - a > 7)) { const P = (u, v) => { const z = z0 + s * (W / 2 - u) * k, y = y0 + (H / 2 - v) * k, p = at(z, y); return [s * (p[0] + .025), y, z]; }, q = [P(a, j), P(a, j + 1), P(i, j + 1), P(i, j)]; pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); a = on ? i : -1; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const out = paint(g, PAINT.white); out.userData.m = [0, 0, 1, .5]; return out;
}
// A steel cabin: [half width, back z, front z] at the bottom and at the top, so the sides can lean
function house(y0, y1, bot, top, c = PAINT.haze) {
  const q = (b, y) => [[-b[0], y, b[1]], [b[0], y, b[1]], [b[0], y, b[2]], [-b[0], y, b[2]]], A = q(bot, y0), B = q(top, y1), pos = [], f = (a, b, d, e) => pos.push(...a, ...b, ...d, ...a, ...d, ...e);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f(A[j], A[i], B[i], B[j]); } f(B[3], B[2], B[1], B[0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const out = paint(g, c); out.userData.m = M_STEEL; return out;
}
const tube = (a, b, r, c = PAINT.light, n = 6) => { const A = V(...a), B = V(...b), L = A.distanceTo(B), g = paint(new THREE.CylinderGeometry(r, r, L, n), c, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()), V(1, 1, 1))); g.userData.m = M_CLEAN; return g; };
const metal = (...g) => Real.as(M_STEEL, ...g), plain = (...g) => Real.as(M_SMOOTH, ...g);
// windows along a wall: panes of dark glass in frames
function panes(n, from, to, h, lean, turn = 0) { const g = []; for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = from.map((v, k) => lerp(v, to[k], t)), w = Math.hypot(to[0] - from[0], to[2] - from[2]) / n, m = mat(...p, lean, turn, 0); g.push(metal(box(w * .92, h * 1.18, .05, PAINT.dark, m)), plain(box(w * .78, h, .08, PAINT.glass, m))); } return g; }
// a propeller with five twisted bronze blades, on its shaft
function propGeo(x, y, z, r) {
  const g = [cyl(r * .1, r * .2, r * .7, 12, PAINT.bronze, mat(x, y, z - r * .2, -Math.PI / 2))]; for (let i = 0; i < 5; i++) { const a = i * TAU / 5, b = Real.foil({ a: [-r * .16, r * .1, r * .14], b: [r * .16, r * .1, -r * .14], c: [-r * .2, r, r * .05], d: [r * .24, r * .9, -r * .07], bow: [-r * .22, 0, r * .1], cut: [r * .16, 0, -r * .05], th: r * .03, colour: PAINT.bronze, nu: 6, nv: 5 }); g.push(b.applyMatrix4(mat(x, y, z, 0, 0, a))); } return Real.as([0, 0, .6, .15], g);
}
function railGeo(d, z0 = -.96, z1 = .9) { const g = [], n = Math.round(d.L * 1.1), P = (i, s, h) => { const p = hullAt(d, lerp(z0, z1, i / n) * d.L, 0); return [s * Math.max(p[0] - .1, .02), p[1] + h, p[2]]; }; for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { g.push(tube(P(i, s, 0), P(i, s, 1), .028, PAINT.light, 5)); if (i < n) for (const h of [.5, .98]) g.push(tube(P(i, s, h), P(i + 1, s, h), .014, '#4c5356', 4)); } return g; }
const lamp = (c, n = 3) => col(c).multiplyScalar(n);
const raft = (x, y, z, k = 1, ry = 0) => [metal(cyl(.34 * k, .34 * k, 1.25 * k, 16, PAINT.white, mat(x, y, z, Math.PI / 2, 0, ry))), ...[-.35, .35].map(o => metal(cyl(.355 * k, .355 * k, .06 * k, 16, PAINT.dark, mat(x + (ry ? o * k : 0), y, z + (ry ? 0 : o * k), Math.PI / 2, 0, ry)))), metal(box(.5 * k, .3 * k, .9 * k, PAINT.dark, mat(x, y - .35 * k, z)))];
const drum = (r, h, m) => { const g = [cyl(r, r, h, 22, PAINT.oxide, m), ...[-.46, -.16, .16, .46].map(k => cyl(r * 1.05, r * 1.05, h * .035, 22, PAINT.oxide, m.clone().multiply(mat(0, h * k, 0)))), cyl(r * .34, r * .34, h * 1.08, 12, PAINT.dark, m)]; return Real.as(M_RUSTY, g); };
const bollard = (x, y, z) => metal(...[-.16, .16].flatMap(o => [cyl(.07, .08, .3, 9, PAINT.dark, mat(x, y + .15, z + o)), cyl(.1, .1, .05, 9, PAINT.dark, mat(x, y + .3, z + o))]), box(.24, .04, .6, PAINT.dark, mat(x, y + .03, z)));
function anchorGeo(s, x, y, z, k) { return metal(cyl(.07 * k, .09 * k, 1.1 * k, 8, PAINT.dark, mat(s * x, y, z, 0, 0, s * .25)), box(.16 * k, .2 * k, .95 * k, PAINT.dark, mat(s * (x - .13 * k), y - .52 * k, z)), ...[-1, 1].map(o => cyl(0, .17 * k, .55 * k, 4, PAINT.dark, mat(s * (x + .02), y - .3 * k, z + o * .42 * k, 0, 0, s * .2)))); }
// a tripod mast with radar, lamps and whip aerials
function mastGeo(y, z, h, k) { const g = [tube([0, y, z], [0, y + h, z - h * .04], .07 * k, PAINT.light, 9)], at = t => y + h * t; for (const s of [-1, 1]) { g.push(tube([s * .55 * k, y, z - .9 * k], [0, at(.72), z - h * .03], .045 * k), tube([-.9 * k * s, at(.62), z], [0, at(.62), z], .035 * k), tube([s * .8 * k, at(.62), z], [s * .8 * k, at(.95), z], .012 * k, '#33393c', 4), tube([s * .3 * k, at(.34), z - .5 * k], [-s * .3 * k, at(.5), z - .35 * k], .03 * k)); } g.push(metal(cyl(.16 * k, .2 * k, .22 * k, 12, PAINT.dark, mat(0, at(.8), z + .16 * k)), box(1.7 * k, .16 * k, .2 * k, PAINT.white, mat(0, at(.8) + .2 * k, z + .16 * k, 0, .5)), cyl(.05 * k, .06 * k, .16 * k, 8, PAINT.dark, mat(0, at(1), z - h * .04))), plain(ball(.07 * k, lamp('#ff3a2e', 2.2), mat(0, at(1) + .14 * k, z - h * .04), 10))); return g; }

function boatGeo() {
  const d = SHIPS.boat, g = [hullGeo(d), railGeo(d), propGeo(-1.1, -2, -9.9, .75), propGeo(1.1, -2, -9.9, .75)], y = 2.45;
  for (const s of [-1, 1]) g.push(tube([s * 1.1, -2, -9.8], [s * 1.1, -1.5, -6], .07, PAINT.dark, 8), tube([s * 1.1, -2, -9.2], [s * 1.1, -1.1, -9.1], .06, PAINT.dark), Real.as(M_STEEL, Real.foil({ a: [s * 1.1, -.9, -9.9], b: [s * 1.1, -.9, -10.6], c: [s * 1.1, -2.9, -10.1], d: [s * 1.1, -2.9, -10.6], th: .06, colour: PAINT.bottom })));
  // wheelhouse, leaning windscreen, flying bridge
  g.push(house(y, 3.7, [1.5, -4, -.55], [1.46, -4, -.75]), house(3.7, 4.78, [1.34, -3.5, -.8], [1.2, -3.4, -1.15], PAINT.light), metal(box(2.75, .09, 3.1, PAINT.haze, mat(0, 4.82, -2.2))), house(4.86, 5.2, [1, -3.1, -1.3], [1.05, -3.1, -1.2]));
  g.push(panes(4, [-1.1, 4.27, -.97], [1.1, 4.27, -.97], .55, -.31)); for (const s of [-1, 1]) g.push(panes(3, [s * 1.3, 4.27, s > 0 ? -1.3 : -3.2], [s * 1.3, 4.27, s > 0 ? -3.2 : -1.3], .5, -.12, s * Math.PI / 2), metal(box(.04, 1.05, .62, PAINT.dark, mat(s * 1.5, 3.05, -2.9)), box(.06, .95, .52, PAINT.light, mat(s * 1.5, 3.05, -2.9))), raft(s * 1.95, 3.12, -4.9, .8), plain(ball(.07, lamp(s > 0 ? '#27d06a' : '#ff3a2e', 1.6), mat(s * 1.36, 4.72, -1.2), 8)), bollard(s * 2.6, y, -8.6), bollard(s * 1.3, y + .2, 7), anchorGeo(s, 1.9, 1.5, 6.6, .55));
  g.push(mastGeo(4.85, -3, 2.9, .9)); // searchlight on the bridge
  g.push(metal(cyl(.05, .07, .35, 8, PAINT.dark, mat(.72, 5.35, -1.35)), cyl(.19, .16, .3, 14, PAINT.dark, mat(.72, 5.62, -1.3, Math.PI / 2))), plain(cyl(.165, .165, .02, 14, lamp('#fff0cf', 1.3), mat(.72, 5.62, -1.14, Math.PI / 2))));
  // depth charge racks over the stern, hatch, vents, coiled rope, ensign
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) g.push(drum(.34, .95, mat(s * 1.25, 3.02 - i * .07, -7.2 - i * .78, 0, 0, Math.PI / 2))); for (const o of [-.34, .34]) g.push(tube([s * 1.25 + o, 2.72, -6.7], [s * 1.25 + o, 2.48, -9.6], .05, PAINT.dark), tube([s * 1.25 + o, 3.5, -6.8], [s * 1.25 + o, 3.2, -9.3], .035, PAINT.dark), tube([s * 1.25 + o, 2.5, -6.8], [s * 1.25 + o, 3.5, -6.8], .035, PAINT.dark), tube([s * 1.25 + o, 2.5, -9.3], [s * 1.25 + o, 3.2, -9.3], .035, PAINT.dark)); g.push(metal(cyl(.12, .14, .5, 10, PAINT.haze, mat(s * .9, 2.75, .6)), ball(.18, PAINT.haze, mat(s * .9, 3.05, .65, .6, 0, 0, 1, .7, 1), 12))); }
  g.push(metal(box(1, .16, 1, PAINT.haze, mat(0, 2.62, 6.9)), cyl(.3, .32, .1, 16, PAINT.dark, mat(0, 2.95, 8)))); for (let i = 0; i < 4; i++) g.push(Real.as(M_CLOTH, paint(new THREE.TorusGeometry(.34 - i * .05, .045, 6, 20), PAINT.rope, mat(-1.9, 2.55 + i * .05, -5.9, Math.PI / 2))));
  g.push(tube([0, 2.4, -9.7], [0, 4.5, -10.2], .03), Real.as(M_CLOTH, Real.foil({ a: [0, 4.45, -10.2], b: [0, 3.75, -10.05], c: [.1, 4.3, -11.3], d: [-.05, 3.55, -11.2], th: .01, colour: '#25406b', edge: '#1a2c4c', wave: .09 }))); return Real.weld(g);
}
function shipGeo() {
  const d = SHIPS.ship, y = 5.55, g = [hullGeo(d), railGeo(d), propGeo(-2.7, -5, -38.8, 1.7), propGeo(2.7, -5, -38.8, 1.7)];
  for (const s of [-1, 1]) g.push(tube([s * 2.7, -5, -38.6], [s * 2.7, -3.9, -26], .17, PAINT.dark, 10), tube([s * 2.7, -5, -37], [s * 1.6, -2.4, -36.8], .13, PAINT.dark), Real.as(M_STEEL, Real.foil({ a: [s * 2.7, -2, -39], b: [s * 2.7, -2, -41.4], c: [s * 2.7, -6.6, -39.3], d: [s * 2.7, -6.6, -41.2], th: .16, colour: PAINT.bottom }), Real.foil({ a: [s * 6, -4, 9], b: [s * 6, -4, -11], c: [s * 6.9, -5.1, 7], d: [s * 6.9, -5.1, -9], th: .06, colour: PAINT.bottom })), anchorGeo(s, 3.6, 4.4, 31.5, 1.5), bollard(s * 4.9, y, -35), bollard(s * 3.2, y + .6, 27));
  // superstructure in three steps with a raked front, then the bridge
  g.push(house(y, 8.3, [4.2, -4, 10], [4.05, -4, 9.6]), house(8.3, 11, [3.7, -3.4, 8.8], [3.55, -3.3, 8.3], PAINT.light), house(11, 13.6, [3.3, -1.5, 8.1], [3.05, -1.3, 7.2]), metal(box(8.5, .16, 14, PAINT.haze, mat(0, 8.33, 2.9)), box(7.9, .14, 12.4, PAINT.haze, mat(0, 11.02, 2.9)), box(6.9, .2, 9.6, PAINT.haze, mat(0, 13.68, 3))));
  g.push(panes(7, [-2.95, 12.6, 7.66], [2.95, 12.6, 7.66], 1, -.33)); for (const s of [-1, 1]) {
    g.push(panes(5, [s * 3.19, 12.6, s > 0 ? 6.9 : 1.2], [s * 3.19, 12.6, s > 0 ? 1.2 : 6.9], .9, -.1, s * Math.PI / 2), metal(box(1.9, .12, 2.2, PAINT.haze, mat(s * 4.1, 11.1, 5.8)), box(.08, 1, 2.2, PAINT.haze, mat(s * 5, 11.6, 5.8)), box(1.7, 1, .08, PAINT.haze, mat(s * 4.2, 11.6, 6.9))), plain(ball(.13, lamp(s > 0 ? '#27d06a' : '#ff3a2e', 1.6), mat(s * 5.06, 11.9, 6.4), 8)));
    for (const [yy, zz] of [[6.8, -2], [6.8, 3], [9.5, -1.6]]) g.push(metal(box(.1, 1.9, .95, PAINT.dark, mat(s * (yy > 9 ? 3.66 : 4.14), yy, zz)), box(.14, 1.75, .8, PAINT.light, mat(s * (yy > 9 ? 3.66 : 4.14), yy, zz)))); // doors
    for (let i = 0; i < 9; i++) { const z = -24 + i * 5.6, p = hullAt(d, z, .17); g.push(metal(cyl(.34, .34, .1, 16, PAINT.dark, mat(s * (p[0] + .01), p[1], z, 0, 0, Math.PI / 2))), plain(cyl(.24, .24, .14, 14, i % 3 ? PAINT.glass : lamp('#ffdf9a', .9), mat(s * (p[0] + .02), p[1], z, 0, 0, Math.PI / 2)))); }
    for (let i = 0; i < 3; i++) g.push(raft(s * 5.5, y + .8, -6.2 - i * 2.1, 1.25)); g.push(tube([s * 5.9, y, -16], [s * 6.1, y + 2.6, -16.4], .09), tube([s * 6.1, y + 2.6, -16.4], [s * 7, y + 3.1, -16.4], .08), tube([s * 5.9, y, -20.4], [s * 6.1, y + 2.6, -20], .09), tube([s * 6.1, y + 2.6, -20], [s * 7, y + 3.1, -20], .08));
    g.push(Real.as([.1, .2, .4, .3], Real.body([[-3, .1, .2, .3], [-2.3, .75, .6], [0, .95, .75], [2, .75, .62], [3, .05, .2, .35]], 20, 20, (z, a) => a < 1.35 ? col('#9b9a8f') : col(PAINT.white))).map(q => q.applyMatrix4(mat(s * 6.2, y + 1.35, -18.2)))); // ship's boats under canvas
    for (let i = 0; i < 4; i++) g.push(tube([s * (3.9 - i * .0), y, -5 - i * .0], [s * 3.6, 8.3, -4.1], .03 + i * 0, PAINT.dark));
  }
  // funnel, raked back, with a sooty top
  g.push(metal(Real.grid(8, 28, (u, v) => { const a = v * TAU, k = 1 - u * .14, yy = lerp(y, 12, u); return [Math.sin(a) * 1.75 * k, yy, -11.4 - u * 1.1 + Math.cos(a) * 2.35 * k]; }, u => u > .84 ? col(PAINT.boot) : col(PAINT.haze), true), cyl(1.35, 1.35, .05, 24, '#050505', mat(0, 11.96, -12.5, 0, 0, 0, 1, 1, 1.35)), ...[-.7, .1, .9].map(o => cyl(.34, .36, .9, 14, PAINT.boot, mat(0, 12.1, -12.4 + o, -.15))), box(3.9, 1.3, 5.6, PAINT.haze, mat(0, 6.15, -11.4))));
  g.push(mastGeo(13.7, .6, 9, 2)); // the radar stands at the front of this roof, so the mast is behind it
  g.push(metal(box(2.6, .25, 2.6, PAINT.haze, mat(0, 5.72, 30)), box(1.4, .5, 1.4, PAINT.haze, mat(2.6, 5.8, 14)), box(1.4, .5, 1.4, PAINT.haze, mat(-2.6, 5.8, -27.5)), ...[-1, 1].map(s => cyl(.5, .55, .7, 14, PAINT.dark, mat(s * 1, 6.3, 28.5))), cyl(3, 3.1, .7, 30, PAINT.haze, mat(0, 5.7, 21)), cyl(3, 3.1, .7, 30, PAINT.haze, mat(0, 5.7, -22)))); for (const s of [-1, 1]) g.push(tube([s * 1, 6.1, 29], [s * .8, 6.6, 33.5], .08, PAINT.dark));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(tube([s * 2.3, 13.8, -1 + i * 1.3], [s * 2.3, 16 + i * .6, -1.1 + i * 1.3], .02, '#33393c', 4));
  g.push(tube([0, y, -39], [0, y + 4.4, -40], .06), Real.as(M_CLOTH, Real.foil({ a: [0, y + 4.3, -40], b: [0, y + 2.5, -39.6], c: [.2, y + 3.9, -43], d: [-.1, y + 2.1, -42.6], th: .015, colour: '#25406b', edge: '#1a2c4c', wave: .2 }))); return Real.weld(g);
}
// Gun mount, centred on its own turning point. Its deck ring sits .8 below.
function turretGeo(k) {
  const g = [metal(cyl(1.15, 1.22, .22, 26, PAINT.deck, mat(0, -.68, 0)), cyl(.95, 1.02, .2, 26, PAINT.dark, mat(0, -.5, 0))), house(-.42, .68, [.92, -1.15, 1], [.68, -.95, .45]), house(-.42, .25, [.98, -.7, .7], [.94, -.6, .55], PAINT.light), metal(box(.5, .1, .6, PAINT.dark, mat(.2, .72, -.35)), cyl(.16, .2, .26, 12, PAINT.haze, mat(-.36, .78, -.1)), box(.05, .7, .5, PAINT.dark, mat(-.86, 0, -.55, 0, 0, .18)))];
  for (const s of [-1, 1]) { const m = (z, r1, r2, h, c) => cyl(r1, r2, h, 16, c, mat(s * .36, .17 + (z - .5) * .1, z, Math.PI / 2 - .1)); g.push(Real.as(M_CLOTH, m(.86, .15, .25, .5, PAINT.dark)), Real.as(M_CLEAN, m(1.55, .1, .13, 1.3, '#3a4146'), m(2.7, .068, .09, 1.7, '#31373b'), m(3.44, .1, .1, .26, '#262b2e')), plain(m(3.58, .05, .05, .02, '#000000'))); }
  return Real.weld(g).scale(k, k, k);
}
function rackGeo() { const g = []; for (const x of [-1.6, 0, 1.6]) { for (let i = 0; i < 4; i++) g.push(drum(.5, 1.25, mat(x, .12 - i * .1, 1.5 - i * 1.12, 0, 0, Math.PI / 2))); for (const o of [-.45, .45]) g.push(tube([x + o, -.34, 2.2], [x + o, -.72, -2.6], .07, PAINT.dark), tube([x + o, .72, 2.1], [x + o, .35, -2.3], .05, PAINT.dark), ...[2.1, 0, -2.2].map(z => tube([x + o, -.95, z], [x + o, .55 + z * .08, z], .05, PAINT.dark))); } g.push(metal(box(5.2, .14, 5, PAINT.deck, mat(0, -.92, -.2)))); return Real.weld(g); }
function dishGeo() { // an open mesh reflector on a turntable
  const at = (u, v) => [(u - .5) * 4.6, 1.1 + (v - .5) * 2 * (1 - (u * 2 - 1) ** 4 * .55), -.9 + (u - .5) ** 2 * 3 + (v - .5) ** 2 * .9], g = [metal(cyl(.42, .6, .7, 18, PAINT.dark, mat(0, -1, 0)), cyl(.22, .3, 1, 14, PAINT.light, mat(0, -.3, 0)), box(.7, .5, .7, PAINT.haze, mat(0, .2, -.35)))];
  for (let j = 0; j <= 10; j++) for (let i = 0; i < 12; i++) g.push(tube(at(i / 12, j / 10), at((i + 1) / 12, j / 10), .022, PAINT.light, 4)); for (let i = 0; i <= 12; i++) for (let j = 0; j < 5; j++) g.push(tube(at(i / 12, j / 5), at(i / 12, (j + 1) / 5), i % 4 ? .025 : .05, PAINT.haze, 4));
  for (const s of [-1, 1]) g.push(tube([0, .2, 0], at(.5 + s * .3, .5), .06, PAINT.dark), tube([0, .3, 0], [s * .1, .9, 1.35], .04, PAINT.dark)); g.push(metal(box(.7, .3, .3, PAINT.dark, mat(0, .98, 1.4)))); return Real.weld(g);
}
// A two-man attack submarine
function subGeo() {
  const keys = [[-5.3, .1, .1], [-4.6, .48, .48], [-3.4, 1.05, 1.05], [-1.8, 1.5, 1.5], [.6, 1.6, 1.6], [2.8, 1.55, 1.55], [4.1, 1.2, 1.2], [4.8, .66, .66], [5, .2, .2]], top = col('#262d31'), side = col('#39434a'), red = col(PAINT.bottom), g = [Real.as([0, 0, 1, .3], Real.body(keys, 60, 40, (z, a) => a > 2.05 ? red : a > 1.98 ? col(PAINT.boot) : a < .6 ? top : side))];
  const R = z => { for (let u = 0; u < 1; u += .004) if (Real.spline(keys, u, 0) >= z) return Real.spline(keys, u, 1); return .2; };
  g.push(metal(box(1.05, .18, 5.6, top, mat(0, 1.57, -.2)))); // casing over the pressure hull, with flood slots
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) g.push(plain(box(.05, .07, .3, '#020303', mat(s * .52, 1.57, -2.6 + i * .58)))); for (let i = 0; i < 6; i++) g.push(plain(box(.04, .12, .42, '#050708', mat(s * 1.5, .62 , -1.9 + i * .78, 0, 0, s * -.4)))); }
  g.push(metal(Real.grid(8, 28, (u, v) => { const a = v * TAU, k = 1 - u * .1, y = lerp(1.5, 2.95, u); return [Math.sin(a) * .42 * k, y, .15 + Math.cos(a) * (Math.cos(a) > 0 ? .85 : 1.25) * k]; }, () => side, true), cyl(.4, .4, .05, 28, top, mat(0, 2.96, -.05, 0, 0, 0, .93, 1, 2.3)))); // sail
  g.push(tube([.1, 2.9, .35], [.1, 4.15, .35], .055, '#59636a', 10), metal(box(.15, .24, .2, PAINT.dark, mat(.1, 4.2, .38))), plain(cyl(.05, .05, .02, 10, '#3e6d86', mat(.1, 4.23, .49, Math.PI / 2))), tube([-.1, 2.9, -.1], [-.1, 3.8, -.1], .04, '#59636a', 8), tube([.06, 2.9, -.6], [.06, 4.4, -.75], .014, PAINT.dark, 4), metal(cyl(.11, .11, .18, 12, PAINT.dark, mat(-.1, 3.85, -.1))));
  for (const s of [-1, 1]) {
    g.push(metal(Real.foil({ a: [s * .35, 2.35, .5], b: [s * .35, 2.35, -.25], c: [s * 1.5, 2.35, .3], d: [s * 1.5, 2.35, -.2], th: .05, colour: side }), Real.foil({ a: [s * .5, 0, -3.5], b: [s * .3, 0, -4.6], c: [s * 1.95, 0, -4.15], d: [s * 1.95, 0, -4.75], th: .07, colour: side }), Real.foil({ a: [0, s * .6, -3.4], b: [0, s * .35, -4.6], c: [0, s * 1.85, -4.1], d: [0, s * 1.85, -4.75], th: .07, colour: side }))); // planes and rudders
    // searchlight in a cowl, torpedo tube with its door open
    g.push(metal(cyl(.3, .26, .6, 20, PAINT.dark, mat(s * .8, .5, 4.42, Math.PI / 2)), cyl(.33, .33, .09, 20, side, mat(s * .8, .5, 4.74, Math.PI / 2))), plain(cyl(.25, .25, .03, 18, lamp('#ffe7b4', 1.7), mat(s * .8, .5, 4.8, Math.PI / 2))));
    g.push(metal(cyl(.33, .33, 2.7, 22, side, mat(s * 1.38, -.72, 2.5, Math.PI / 2)), cyl(.36, .36, .1, 22, PAINT.dark, mat(s * 1.38, -.72, 3.85, Math.PI / 2)), ball(.33, side, mat(s * 1.38, -.72, 1.15, 0, 0, 0, 1, 1, 1.6), 16)), plain(cyl(.28, .28, .02, 20, '#000000', mat(s * 1.38, -.72, 3.91, Math.PI / 2)), ball(.2, '#4a4f4c', mat(s * 1.38, -.72, 3.78, 0, 0, 0, 1, 1, .8), 14)), plain(ball(.05, lamp(s > 0 ? '#27d06a' : '#ff3a2e', 1.5), mat(s * 1.52, 2.35, .05), 8)));
  }
  g.push(metal(cyl(.28, .3, .1, 20, top, mat(0, 1.72, 1.9)), paint(new THREE.TorusGeometry(.17, .025, 6, 18), PAINT.light, mat(0, 1.8, 1.9, Math.PI / 2))), plain(ball(.36, '#0a1418', mat(0, .2, 4.84, 0, 0, 0, 1.1, .8, .6), 20)), metal(paint(new THREE.TorusGeometry(.38, .05, 8, 24), PAINT.dark, mat(0, .2, 4.94, 0, 0, 0, 1.1, .8, 1)))); // hatch and the pilot's port
  g.push(propGeo(0, 0, -5.35, .95), paintedOn(null, 'S 7', 1.9, .35, .8, (z, y) => { const r = R(z); return [Math.sqrt(Math.max(r * r - y * y, .01)), y, z]; })); return Real.weld(g);
}
function buoyGeo() {
  const or = '#a84d1e', g = [metal(cyl(1.9, 1.9, .9, 32, or, mat(0, .35, 0)), cyl(1.9, 1.2, .8, 32, or, mat(0, -.5, 0)), cyl(1.75, 1.9, .1, 32, PAINT.deck, mat(0, .84, 0))), Real.as([0, .4, 0, 0], paint(new THREE.TorusGeometry(1.92, .15, 10, 36), '#15171a', mat(0, .12, 0, Math.PI / 2)))], leg = (i, t) => { const a = i * TAU / 4 + .78, r = lerp(1.2, .38, t); return [Math.sin(a) * r, lerp(.85, 3.5, t), Math.cos(a) * r]; };
  for (let i = 0; i < 4; i++) { g.push(tube(leg(i, 0), leg(i, 1), .06, or, 8)); for (let k = 0; k < 3; k++) g.push(tube(leg(i, k / 3), leg(i + 1, (k + 1) / 3), .028, or), tube(leg(i, (k + 1) / 3), leg(i + 1, (k + 1) / 3), .032, or)); g.push(metal(paint(new THREE.TorusGeometry(.15, .045, 6, 14), PAINT.dark, mat(Math.sin(i * TAU / 4) * 1.6, .98, Math.cos(i * TAU / 4) * 1.6, 0, i * TAU / 4)))); }
  for (const s of [-1, 1]) g.push(plain(box(.85, .03, .62, '#0c1830', mat(0, 1.9, s * .98, s * .75))), metal(box(.92, .03, .69, PAINT.light, mat(0, 1.88, s * .96, s * .75)))); // solar panels
  g.push(metal(cyl(.55, .55, .1, 22, PAINT.dark, mat(0, 3.53, 0)), cyl(.42, .42, .08, 20, PAINT.dark, mat(0, 4.72, 0)), box(.34, .5, .34, '#4c5356', mat(0, 3.85, 0))), plain(paint(new THREE.SphereGeometry(.5, 26, 16), '#16282c', mat(0, 4.12, 0, 0, 0, 0, 1, 1.15, 1)), ball(.13, lamp('#ff3a2e', 2.6), mat(0, 4.88, 0), 12)), ...[0, 1, 2, 3, 4, 5].map(i => tube([Math.sin(i * 1.047) * .53, 3.55, Math.cos(i * 1.047) * .53], [Math.sin(i * 1.047) * .45, 4.72, Math.cos(i * 1.047) * .45], .022, '#4c5356', 5)));
  // chain down to the listening gear
  for (let i = 0; i < 34; i++) g.push(metal(paint(new THREE.TorusGeometry(.13, .045, 5, 10), '#3a3531', mat(0, -1.1 - i * .36, 0, 0, i % 2 ? Math.PI / 2 : 0, 0, .75, 1.7, 1))));
  g.push(metal(cyl(.62, .62, 2.3, 26, '#2b3134', mat(0, -15, 0)), cyl(.2, .62, .5, 26, '#2b3134', mat(0, -13.6, 0)), cyl(.62, .3, .45, 26, '#2b3134', mat(0, -16.35, 0)))); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = Math.sin(a), z = Math.cos(a); g.push(tube([x * .78, -16, z * .78], [x * .78, -14, z * .78], .03, '#5d666a', 5), Real.as([0, .5, 0, 0], ...[-.7, 0, .7].map(y => cyl(.13, .13, .05, 12, '#101314', mat(x * .63, -15 + y, z * .63, Math.PI / 2, 0, -a))))); }
  for (const y of [-16, -15, -14]) g.push(metal(paint(new THREE.TorusGeometry(.78, .035, 6, 30), '#5d666a', mat(0, y, 0, Math.PI / 2)))); for (let i = 0; i < 4; i++) g.push(plain(ball(.05, lamp('#52ff9d', 2.4), mat(Math.sin(i * TAU / 4) * .8, -14, Math.cos(i * TAU / 4) * .8), 8))); return Real.weld(g);
}
// A sailor in helmet, life vest and deck boots. The face is one of the merfolk heads.
function sailorGeo() {
  const navy = '#1f2b3d', vest = '#a2431f', skin = '#a8755a', { rod, egg, pair } = Sculpt, t = (s, tint) => [].concat(s).map(q => ({ ...q, tint })), g = [];
  g.push(Real.as(M_CLOTH, Real.clay([...t(egg([0, 9.6, 0], [1.75, 1.3, 1.2], 1), navy), ...t(pair(rod([.95, 9, 0], [1.25, 5, .25], .92, .62, .8)), navy), ...t(pair(rod([1.25, 5, .25], [1.35, 1.3, -.1], .6, .5, .5)), navy), ...t(rod([0, 9.6, 0], [0, 13.6, -.1], 1.35, 1.5, 1), navy), ...t(pair(rod([1.75, 14, -.1], [2.75, 11.5, -.15], .68, .5, .7)), navy), ...t(pair(rod([2.75, 11.5, -.15], [2.35, 10, 1.9], .48, .38, .4)), navy), ...t(rod([0, 14.4, -.1], [0, 15.4, 0], .6, .55, .3), skin)], .28, () => col(navy))));
  g.push(Real.as([.3, .8, 0, 0], Real.clay([...pair(rod([.95, 11, .95], [.9, 13.9, .95], .62, .6, .5)), ...pair(rod([.8, 11, -1.05], [.8, 14, -1.05], .6, .6, .8)), ...pair(rod([1.7, 11, 0], [1.6, 13.1, 0], .42, .4, .8)), ...pair(rod([1, 14.5, -.9], [1, 14.5, .7], .5, .5, .5)), rod([-1, 15, -.9], [1, 15, -.9], .5, .5, .4)], .26, () => col(vest))), Real.as(M_CLOTH, paint(new THREE.TorusGeometry(.172, .014, 6, 26), '#15181a', mat(0, 1.15, 0, Math.PI / 2, 0, 0, 1.08, .98, 1)), box(.05, .05, .03, '#8d9498', mat(0, 1.15, .165))));
  g.push(Real.as([.3, .3, 0, 0], Real.clay([...t(pair(rod([1.35, 1.6, -.1], [1.36, .5, -.1], .58, .5, .3)), '#0d0e10'), ...t(pair(rod([1.36, .36, -.4], [1.42, .34, 1.35], .42, .42, .4)), '#0d0e10')], .22, () => BLACK))); g.push(Real.as([.5, 0, 0, 0], Real.clay([...pair(rod([2.35, 10, 1.9], [2.25, 9.85, 2.5], .34, .42, .2)), ...pair(rod([2.1, 9.9, 2.5], [1.8, 9.6, 2.9], .2, .15, .2)), ...pair(rod([2.3, 9.7, 2.7], [2.2, 9.1, 3], .32, .2, .2))], .15, () => col(skin))));
  // head: cut from the merfolk mesh above the collar
  const src = merGeo({ id: 3, tail: '#24407a' }), p = src.attributes.position, c = src.attributes.color, ix = src.index.array, keep = [], map = new Map(), pos = [], rgb = [], ok = i => p.getZ(i) > 1.3 && p.getY(i) > .86 && Math.abs(p.getX(i)) < .24;
  for (let i = 0; i < ix.length; i += 3) if (ok(ix[i]) && ok(ix[i + 1]) && ok(ix[i + 2])) for (let k = 0; k < 3; k++) { const q = ix[i + k]; if (!map.has(q)) { map.set(q, pos.length / 3); pos.push(p.getX(q), p.getY(q), p.getZ(q)); rgb.push(c.getX(q), c.getY(q), c.getZ(q)); } keep.push(map.get(q)); }
  const head = new THREE.BufferGeometry(); head.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); head.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); head.setIndex(keep); head.applyMatrix4(mat(0, 1.64, 0).multiply(mat(0, 0, 0, 0, 0, 0, .6)).multiply(mat(0, -1.19, -1.53))); head.computeVertexNormals(); g.push(Real.as([.25, 0, 0, 0], head));
  g.push(Real.as([0, 0, .5, .15], paint(new THREE.SphereGeometry(.157, 28, 14, 0, TAU, 0, 1.62), '#4d575c', mat(0, 1.685, -.015, -.06, 0, 0, 1, .98, 1.16)), paint(new THREE.TorusGeometry(.157, .011, 6, 30), '#3a4347', mat(0, 1.679, -.015, Math.PI / 2 - .06, 0, 0, 1.03, 1.2, 1))), Real.as(M_CLOTH, ...[-1, 1].map(s => tube([s * .132, 1.68, .03], [s * .05, 1.535, .07], .007, '#14171a', 5))));
  return Real.weld(g).scale(1.35, 1.35, 1.35);
}
function torpGeo() {
  const g = [metal(Real.body([[-1.65, .05, .05], [-1.3, .14, .14], [-.85, .25, .25], [-.3, .28, .28], [.9, .28, .28], [1.3, .25, .25], [1.52, .13, .13], [1.56, .05, .05]], 40, 28, z => col(z > .82 ? '#5b2018' : z > .76 || Math.abs(z + .25) < .025 ? '#0c0e0f' : '#4b5350'))), propGeo(0, 0, -1.68, .25), propGeo(0, 0, -1.56, .25)]; for (let i = 0; i < 4; i++) g.push(metal(Real.foil({ a: [0, .15, -.85], b: [0, .1, -1.42], c: [0, .44, -1.1], d: [0, .44, -1.45], th: .018, colour: '#2d3331' }).applyMatrix4(mat(0, 0, 0, 0, 0, i * Math.PI / 2 + .78)))); g.push(plain(ball(.035, lamp('#ff3a2e', 2.4), mat(0, .29, -.1), 8))); return Real.weld(g);
}
const chargeGeo = () => Real.weld([drum(.6, 1.4, mat()), metal(cyl(.2, .22, .14, 14, PAINT.bronze, mat(0, .78, 0)), cyl(.08, .08, .2, 10, PAINT.dark, mat(0, .84, 0)), cyl(.2, .22, .14, 14, PAINT.dark, mat(0, -.78, 0))), plain(ball(.045, lamp('#ff3a2e', 2.6), mat(.3, .74, 0), 8))]);
const tracerGeo = () => Real.weld([plain(cyl(.1, .1, 2.6, 5, lamp('#ffd27a', 3), mat(0, 0, 0, Math.PI / 2)))]);

// Cousin Hammer: an old great hammerhead. He wears what is left of his green
// tracksuit as a scarf, and his chain.
const HAMMER = [[-3.4, .06, .08, .1], [-2.9, .12, .14, .09], [-2.2, .24, .27, .06], [-1.3, .45, .5, .02], [-.4, .65, .69], [.4, .71, .74], [1, .67, .69], [1.3, .5, .5]];
function hammerGeo() {
  const { egg, rod, pair } = Sculpt, { as, foil, clay, eye } = Real, back = col('#4a4940'), side = col('#787361'), pale = col('#d5cfbd'), scar = col('#b9ab98'), gum = col('#5a1f22'), fin = '#4f4e45';
  const scars = [[.55, .3, .35, .5], [.3, .42, .2, .42], [.05, .5, .05, .36], [-1.5, .1, -.9, .34], [2.35, .28, 2.05, .14]]; // from z, y to z, y
  const skin = (x, y, z, nx, ny) => {
    const n = noise(x * 3 + z * 2 + 20, y * 3 + z * 3 + 20), C = back.clone().lerp(side, smooth(.55, -.05, ny + (n - .5) * .5)).lerp(pale, smooth(-.1, -.5, ny + (n - .5) * .3));
    C.multiplyScalar(.86 + .28 * noise(z * 7 + 5, x * 7 + y * 6 + 9));
    for (let i = 0; i < 5; i++) { const t = (z - (1.42 - i * .115) - (y + .1) * .12) / .016, h = Math.abs(y + .03) / (.27 - i * .015); if (Math.abs(x) > .3 && h < 1) C.multiplyScalar(1 - .8 * Math.exp(-t * t) * smooth(1, .8, h)); } // gill slits
    for (const [z0, y0, z1, y1] of scars) { const t = clamp(((z - z0) * (z1 - z0) + (y - y0) * (y1 - y0)) / ((z1 - z0) ** 2 + (y1 - y0) ** 2), 0, 1), d = Math.hypot(z - z0 - t * (z1 - z0), y - y0 - t * (y1 - y0)); if (x > 0) C.lerp(scar, .75 * smooth(.022, .006, d)); }
    if (z > 2.3 && Math.abs(Math.abs(x) - .8) < .11 && Math.abs(y - .05 - (Math.abs(x) - .8) * .2) < .02) C.multiplyScalar(.15); // nostrils
    return C.lerp(gum, smooth(.36, .3, Math.hypot(x / .95, (z - 1.98) * 1.02, (y + .33) * 1.5)));
  };
  const g = [as(M_HIDE, Real.body(HAMMER, 150, 64, (z, a, x, y) => skin(x, y, z, Math.sin(a), Math.cos(a))), clay([
    rod([0, 0, 8.5], [0, .1, 19], 7.05, 3.8, 3),
    egg([0, .7, 23], [5.5, 2.1, 4.6], 3), ...pair(egg([6.3, .6, 23.3], [5.2, 1.25, 2.7], 2)), ...pair(egg([10.6, .6, 22.9], [1.5, 1.15, 2.3], 1.2)),
    { ...egg([0, .6, 28.4], [.9, 2.5, 1], 1), cut: 1 }, ...pair({ ...egg([5, .6, 27], [1, 2.5, .7], 1), cut: 1 }), { ...egg([0, -3.5, 19.9], [2.6, 2.3, 2.8], .7), cut: 1 },
  ], .42, skin))];
  g.push(as(M_HIDE, foil({ a: [0, .68, .42], b: [0, .6, -.7], c: [0, 2.15, -1.3], d: [0, 2.08, -1.35], bow: [0, .3, .16], cut: [0, -.28, .3], th: .075, colour: fin, nu: 24, nv: 14 }), foil({ a: [0, .3, -1.75], b: [0, .24, -2.2], c: [0, .78, -2.4], d: [0, .6, -2.62], bow: [0, .06, .08], cut: [0, -.1, .12], th: .035, colour: fin }),
    foil({ a: [0, .18, -2.75], b: [0, .02, -3.3], c: [0, 1.7, -4.35], d: [0, 1.6, -4.4], bow: [0, .1, .25], cut: [0, -.3, .36], th: .06, colour: fin, nu: 24 }), foil({ a: [0, .1, -3.25], b: [0, 0, -2.75], c: [0, -.72, -3.5], d: [0, -.75, -3.35], bow: [0, .12, .14], cut: [0, -.12, .1], th: .05, colour: fin }),
    Real.pair({ a: [.55, -.32, .95], b: [.5, -.4, .3], c: [1.62, -.98, -.3], d: [1.52, -.97, -.38], bow: [.22, .04, .2], cut: [.02, .04, .22], th: .07, colour: fin, nu: 18 }), Real.pair({ a: [.22, -.28, -1.2], b: [.16, -.24, -1.65], c: [.6, -.55, -1.8], d: [.45, -.52, -1.95], bow: [.05, 0, .06], cut: [0, 0, .1], th: .035, colour: fin }), foil({ a: [0, -.22, -1.85], b: [0, -.16, -2.25], c: [0, -.62, -2.45], d: [0, -.5, -2.6], cut: [0, .08, .12], th: .03, colour: fin })));
  for (const s of [-1, 1]) g.push(eye(s * 1.18, .07, 2.33, .082, '#c79a3a', '#6a675a', [s, .03, .75]));
  g.push(hammerTeeth(1), Real.band(.98, .715, .715, 0, '#1fb07a', .15, .03));
  for (const z of [.93, 1.03]) g.push(as(M_CLOTH, Real.grid(36, 6, (u, v) => { const a = u * TAU, b = v * TAU, r = 1.034 + .004 * Math.cos(b); return [Math.sin(a) * .715 * r, Math.cos(a) * .715 * r, z + Math.sin(b) * .018 + Math.cos(a) * .03]; }, () => col('#9d9884'), true)));
  const N = 58, R = a => V(Math.sin(a) * .628, Math.cos(a) * .628 - .05 * smooth(.2, -1, Math.cos(a)), 1.19 + .1 * smooth(0, -1, Math.cos(a))); // a real chain: every second link is turned
  for (let i = 0; i < N; i++) { const a = i / N * TAU, p = R(a), t = R(a + .02).sub(p).normalize(), o = V(Math.sin(a), Math.cos(a), 0), q = new THREE.Matrix4().makeBasis(t, o, V().crossVectors(t, o)); q.setPosition(p); g.push(as(M_CLEAN, paint(new THREE.TorusGeometry(.036, .0125, 6, 12), '#a8843a', q.multiply(mat(0, 0, 0, i % 2 * 1.57, 0, 0, 1.35, .85, 1))))); }
  return Real.weld(g);
}
// Two rows of saw-edged triangles round the front of the mouth. up = 1 for the upper jaw.
function hammerTeeth(up) {
  const L = []; for (let r = 0; r < 2; r++) for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * 2.7 + r * .1, q = 1 - r * .13, s = .5 + .5 * Math.cos(a * .8), l = (.05 + .04 * s) * (1 - r * .25);
    L.push(paint(new THREE.ConeGeometry(.027 + .008 * s, l, 4), (x, y) => col('#d9d2bd').lerp(col('#8d7a5c'), smooth(.1, -.5, y / l)), mat(Math.sin(a) * .225 * q, up ? -.235 - l / 2 : l / 2, (up ? 1.95 : .5) + Math.cos(a) * .235 * q, up ? Math.PI : 0, a, 0, 1, 1, .45))); }
  return Real.as(M_SMOOTH, L);
}
// The lower jaw hinges at the back of the mouth, so it can move when he talks.
function hammerJaw() {
  const { egg, rod, pair } = Sculpt, pale = col('#d5cfbd'), gum = col('#8a4546');
  const g = Real.as(M_HIDE, Real.clay([egg([0, -.5, 4.3], [2.75, 1.05, 3.25], .8), ...pair(rod([2.1, -.35, 0], [2.2, -.3, 4], .7, .55, .8)), { ...egg([0, .7, 4.4], [2.3, 1.25, 2.75], .3), cut: 1 }], .3, (x, y, z, nx, ny) => pale.clone().multiplyScalar(.8 + .3 * noise(x * 8 + 9, z * 8 + 9)).lerp(gum, smooth(.3, .75, ny))));
  g.push(...Real.as(M_HIDE, ball(1, '#8a4a4c', mat(0, -.045, .42, 0, 0, 0, .13, .04, .2), 16)), ...hammerTeeth(0)); return Real.weld(g);
}
// gives a mesh of hammerGeo() its skin and its jaw
function hammerFit(ham) {
  const swim = ham.material.uB.value; ham.material = Real.mat(0); ham.material.uB.value.copy?.(swim) ?? Object.assign(ham.material.uB.value, swim);
  ham.clear(); ham.jaw = new THREE.Mesh(hammerJaw(), Real.mat()); ham.jaw.position.set(0, -.27, 1.45); ham.jaw.rotation.x = .04; ham.jaw.frustumCulled = false; ham.add(ham.jaw);
}
