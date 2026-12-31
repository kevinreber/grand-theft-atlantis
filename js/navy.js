// ---------------------------------------------------------------------------
// navy.js: models for the war storyline. Everything faces +z.
// Ships have y = 0 at the waterline. Their sizes are shared with the hit tests in war.js.
// ---------------------------------------------------------------------------
const SHIPS = {
  boat: { L: 10, w: 3.3, H: 2.4, D: 3, spd: 11, boxes: [{ x: 1.5, y0: 2.4, y1: 5, z0: -4, z1: -.5 }] },
  ship: { L: 40, w: 7, H: 5.5, D: 7, spd: 5, boxes: [{ x: 4.2, y0: 5.5, y1: 14, z0: -4, z1: 10 }, { x: 2, y0: 5.5, y1: 12, z0: -14, z1: -9 }] },
};
// half width of a hull at a distance along it: full amidships, pointed bow, squared stern
const hullW = (d, z) => { const u = z / d.L; return d.w * (u > .25 ? Math.max(.04, 1 - ((u - .25) / .75) ** 2) : u < -.7 ? 1 - (-u - .7) * .6 : 1); };
function hullGeo(d, grey, red, deck) {
  const pos = [], cols = [], n = 22, tri = (a, b, c, k) => { pos.push(...a, ...c, ...b); for (let i = 0; i < 3; i++) cols.push(k.r, k.g, k.b); }, quad = (a, b, c, e, k) => { tri(a, b, c, k); tri(a, c, e, k); };
  const G1 = col(grey), G2 = col(grey).multiplyScalar(.72), R = col(red), K = col(deck);
  const ring = i => { const z = -d.L + i / n * d.L * 2, w = hullW(d, z), u = z / d.L, rise = u > .4 ? (u - .4) * d.H * .45 : 0, keel = -d.D * (u > .6 ? 1 - (u - .6) * 1.9 : 1); return [[w, d.H + rise, z], [w * .93, .5, z], [w * .84, -.6, z], [w * .5, keel * .75, z], [0, keel, z]]; };
  for (let i = 0; i < n; i++) {
    const a = ring(i), b = ring(i + 1), ks = [i % 2 ? G1 : G1.clone().multiplyScalar(.96), G2, R, R];
    for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const m = p => [p[0] * s, p[1], p[2]], q = [m(a[k]), m(a[k + 1]), m(b[k + 1]), m(b[k])]; s > 0 ? quad(...q, ks[k]) : quad(q[0], q[3], q[2], q[1], ks[k]); }
    quad([a[0][0], a[0][1], a[0][2]], [b[0][0], b[0][1], b[0][2]], [-b[0][0], b[0][1], b[0][2]], [-a[0][0], a[0][1], a[0][2]], K);
  }
  const e = ring(0); for (let k = 0; k < 4; k++) quad([-e[k][0], e[k][1], e[k][2]], [-e[k + 1][0], e[k + 1][1], e[k + 1][2]], [e[k + 1][0], e[k + 1][1], e[k + 1][2]], [e[k][0], e[k][1], e[k][2]], k > 1 ? R : G2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
}
const propGeo = (x, y, z, r) => [cyl(r * .2, r * .2, r, 8, '#c9973f', mat(x, y, z, Math.PI / 2)), ...[0, 1, 2].map(i => box(r * 2, r * .3, r * .12, '#d9a94c', mat(x, y, z - r * .4, 0, .3, i * Math.PI / 3)))];
function railGeo(d) { const g = []; for (let z = -d.L * .95; z < d.L * .6; z += d.L / 7) for (const s of [-1, 1]) g.push(cyl(.05, .05, 1, 5, '#dfe5e8', mat(s * (hullW(d, z) - .15), d.H + .5, z))); return g; }
const lamp = (c, n = 3) => col(c).multiplyScalar(n);

function boatGeo() {
  const d = SHIPS.boat, g = [hullGeo(d, '#8d9aa3', '#9c2f2b', '#5d6870'), ...railGeo(d), ...propGeo(-1, -2, -10.2, .8), ...propGeo(1, -2, -10.2, .8)];
  g.push(box(3, 2.2, 3.5, '#a9b5bc', mat(0, 3.5, -2.2)), box(3.1, .7, 2, '#1b2a38', mat(0, 4, -1.3)), box(3.3, .2, 3.9, '#7b8890', mat(0, 4.7, -2.2)), cyl(.07, .1, 3, 6, '#dfe5e8', mat(0, 6.2, -2.8)), box(1.3, .12, .3, '#dfe5e8', mat(0, 6.9, -2.8)), ball(.22, lamp('#ff3040'), mat(0, 7.8, -2.8), 8));
  for (const s of [-1, 1]) g.push(cyl(.5, .5, 1.3, 10, '#d8782a', mat(s * 1.3, 3, -7.6, 0, 0, Math.PI / 2)), box(.06, .9, 1.6, '#f4f6f2', mat(s * 3.2, 1.7, 3.2, 0, s * .12, 0)));
  return merge(g);
}
function shipGeo() {
  const d = SHIPS.ship, g = [hullGeo(d, '#7f8d97', '#8f2a27', '#59646c'), ...railGeo(d), ...propGeo(-3, -5, -40, 1.7), ...propGeo(3, -5, -40, 1.7)];
  g.push(box(8.4, 4, 14, '#95a2ab', mat(0, 7.5, 3)), box(7, 4.5, 9, '#a5b1b9', mat(0, 11.7, 4)), box(7.3, 1.1, 7.6, '#182736', mat(0, 12.4, 5)), box(8, .35, 10, '#77848d', mat(0, 14.1, 4)));
  g.push(cyl(1.7, 2, 6.5, 14, '#8d9aa3', mat(0, 8.7, -11.5, -.12)), cyl(1.75, 1.75, 1, 14, '#23282e', mat(0, 11.6, -11.9, -.12)));
  g.push(cyl(.16, .3, 9, 7, '#c8d0d5', mat(0, 18.5, 1.5)), box(5, .16, .3, '#c8d0d5', mat(0, 20, 1.5)), ball(.35, lamp('#ff3040'), mat(0, 23.2, 1.5), 8));
  for (const s of [-1, 1]) { g.push(loft([[-2.6, .3, .3], [-2, .8, .6], [1.6, .8, .6], [2.8, .1, .3]], 10, 10, () => col('#ff8a2a')).applyMatrix4(mat(s * 5.4, 6.9, -7))); for (let i = 0; i < 6; i++) g.push(cyl(.25, .25, .1, 10, lamp('#ffe6a0', 1.6), mat(s * hullW(d, -20 + i * 7) * .985, 3.2, -20 + i * 7, 0, 0, Math.PI / 2))); }
  return merge(g);
}
// gun turret, centred on its own turning point
const turretGeo = k => merge([cyl(1.1 * k, 1.3 * k, .5 * k, 14, '#59646c', mat(0, -.5 * k, 0)), box(1.7 * k, 1.1 * k, 2 * k, '#a3afb7', mat(0, .1 * k, 0)), ...[-1, 1].map(s => cyl(.13 * k, .16 * k, 2.8 * k, 8, '#2d343b', mat(s * .4 * k, .25 * k, 2.1 * k, Math.PI / 2 - .1))), box(.5 * k, .14 * k, .5 * k, lamp('#ff4a3d', 2.5), mat(0, .75 * k, -.3 * k))]);
const rackGeo = () => merge([box(5, .3, 4, '#59646c', mat(0, -.8, 0)), ...[-1.5, 0, 1.5].flatMap(x => [-1, .5].map(z => cyl(.6, .6, 1.2, 10, '#d8782a', mat(x, 0, z, 0, 0, Math.PI / 2)))), box(.5, .2, .5, lamp('#ff4a3d', 2.5), mat(0, .8, 0))]);
const dishGeo = () => merge([cyl(.2, .3, 1.6, 8, '#c8d0d5', mat(0, -.4, 0)), paint(new THREE.SphereGeometry(2, 16, 6, 0, TAU, 0, 1), '#e8edf0', mat(0, 1.7, -1, -Math.PI / 2)), ball(.3, lamp('#ff4a3d', 2.5), mat(0, 1.3, .9), 8)]);
function subGeo() {
  const g = [loft([[-5.2, .15, .15], [-4.2, .8, .8], [-2, 1.5, 1.5], [2, 1.6, 1.6], [4, 1.2, 1.2], [5, .3, .3]], 40, 22, (z, a) => z > 2.2 && z < 2.7 ? col('#ffd23d') : a > 2 ? col('#7d2f2b') : col('#56656f'))];
  g.push(loft([[-1.4, .1, .9, 1.9], [-.8, .5, 1, 1.9], [.8, .5, 1, 1.9], [1.5, .1, .9, 1.9]], 12, 14, () => col('#465560')), cyl(.08, .08, 1.6, 6, '#c8d0d5', mat(.1, 3.5, .3)), box(.2, .2, .5, '#c8d0d5', mat(.1, 4.3, .45)));
  for (const s of [-1, 1]) g.push(ball(.42, lamp('#fff0b8', 3), mat(s * .75, .2, 4.25), 10), cyl(.3, .3, 2, 9, '#2d343b', mat(s * 1.5, -.7, 2.4, Math.PI / 2)), fin([0, .5, s * 2, -.3, s * 2, -1, 0, -.8], .14, 'xz', '#465560', mat(0, 0, -4)), paint(new THREE.TorusGeometry(.42, .09, 6, 16), '#c9973f', mat(s * 1.53, .25, .8, 0, Math.PI / 2)));
  g.push(fin([-.6, 0, .6, 0, -.1, 1.7, -.7, 1.7], .14, 'yz', '#465560', mat(0, .3, -4)), ...propGeo(0, 0, -5.4, 1)); return merge(g);
}
const buoyGeo = () => merge([cyl(1.9, 1.3, 1.7, 16, '#ff5b2e', mat(0, .1, 0)), cyl(1.93, 1.93, .45, 16, '#fff3e0', mat(0, .5, 0)), ...[0, 1, 2].map(i => cyl(.09, .13, 3.6, 6, '#dfe5e8', mat(Math.sin(i * TAU / 3) * .6, 2.6, Math.cos(i * TAU / 3) * .6, -Math.cos(i * TAU / 3) * .16, 0, Math.sin(i * TAU / 3) * .16))), ball(.55, lamp('#ff3040', 3), mat(0, 4.8, 0), 12), cyl(.1, .1, 14, 5, '#59646c', mat(0, -7.5, 0)), ball(1.2, '#39434b', mat(0, -15, 0), 12), ...[0, 1, 2, 3].map(i => ball(.3, lamp('#52ff9d', 3), mat(Math.sin(i * TAU / 4) * 1.1, -15, Math.cos(i * TAU / 4) * 1.1), 6))]);
const sailorGeo = () => merge([cyl(.26, .3, .8, 8, '#f4f6f2', mat(0, .95, 0)), paint(new THREE.TorusGeometry(.33, .13, 6, 12), '#ff7a1e', mat(0, 1.05, 0, Math.PI / 2)), ball(.25, '#e2a582', mat(0, 1.65, 0), 10), cyl(.3, .24, .14, 10, WHITE, mat(0, 1.9, 0)), ...[-1, 1].flatMap(s => [cyl(.1, .1, .7, 6, '#27406b', mat(s * .14, .3, 0)), cyl(.08, .08, .7, 6, '#f4f6f2', mat(s * .42, 1.45, 0, 0, 0, -s * .6)), ball(.04, BLACK, mat(s * .09, 1.68, .24), 5)])]).scale(1.35, 1.35, 1.35);
const torpGeo = () => merge([loft([[-1.6, .1, .1], [-1.2, .26, .26], [1, .28, .28], [1.5, .05, .05]], 14, 10, z => z > .8 ? col('#ff4a3d') : col('#cfd6da')), box(.9, .06, .3, '#ffd23d', mat(0, 0, -1.4)), box(.06, .9, .3, '#ffd23d', mat(0, 0, -1.4))]);
const chargeGeo = () => merge([cyl(.6, .6, 1.4, 12, '#d8782a'), cyl(.64, .64, .2, 12, '#3a2a20', mat(0, .4, 0)), cyl(.64, .64, .2, 12, '#3a2a20', mat(0, -.4, 0)), ball(.2, lamp('#ff3040', 4), mat(0, .8, 0), 8)]);
const tracerGeo = () => cyl(.1, .1, 2.6, 5, lamp('#ffd27a', 3), mat(0, 0, 0, Math.PI / 2));

// Cousin Hammer: a hammerhead in a tracksuit
function hammerGeo() {
  const top = col('#7a7466'), bel = col('#eee6d6'), suit = col('#1f7a5c'), stripe = col('#f7f3e4');
  const g = [loft([[-3.4, .07, .13, .12], [-2.6, .15, .2, .1], [-1.6, .42, .48, .04], [-.4, .82, .9], [.7, .95, 1], [1.5, .8, .78, .04], [2.3, .5, .36, .1], [2.7, .2, .16, .12]], 60, 36, (z, a) => z < 1.3 && z > -1.5 ? (a > 1.2 && a < 1.42 || z > 1.18 || Math.abs(a) < .05 ? stripe : suit) : a > 1.8 ? bel : top)];
  g.push(paint(new THREE.SphereGeometry(1, 20, 10), (x, y) => y < -.08 ? bel : top, mat(0, .12, 2.6, 0, 0, 0, 1.9, .24, .5)), fin([-.55, 0, .7, 0, .1, .8, -.4, 1.6, -.6, 1.6, -.5, .7], .1, 'yz', top, mat(0, .85, 0)), fin([.35, 0, -.05, .1, -.75, 1.4, -1.1, 1.6, -.72, .55, -.42, .05, -.62, -.4, -.85, -.95, -.1, -.35], .08, 'yz', top, mat(0, .12, -3.2)));
  for (const s of [-1, 1]) g.push(ball(.17, WHITE, mat(s * 1.82, .16, 2.66), 8), ball(.1, BLACK, mat(s * 1.9, .17, 2.78), 6), fin([0, .45, 0, -.35, s * 1.05, -.78, s * 1.75, -1.05, s * 1.5, -.55, s * .7, .1], .1, 'xz', top, mat(s * .7, -.4, .6, 0, 0, -s * .38)));
  g.push(paint(new THREE.TorusGeometry(.9, .08, 6, 28), '#ffd23d', mat(0, -.02, 1.42, .16)), box(.42, .5, .08, '#ffd23d', mat(0, -.98, 1.6, .2))); return merge(g);
}
