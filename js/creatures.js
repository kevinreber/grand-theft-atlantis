// ---------------------------------------------------------------------------
// creatures.js: every animal, merperson and vehicle, built from code.
// Everything faces +z. To add a new hero (a mermaid, say), add an entry to HEROES.
// ---------------------------------------------------------------------------
const WHITE = col('#ffffff'), BLACK = col('#0b0d12');

const solidLoft = (keys, rings, seg, colour) => loft(keys, rings, seg, colour, true);

function sharkGeo() {
  const top = col('#5f7f95'), bel = col('#eef3f1'), shirt = col('#ff4f8f'), leaf = col('#19b8a6'), petal = col('#fff4e2'), heart = col('#ffc73d'), gum = col('#7d2436');
  const sections = [[-3.1, .07, .13, .12], [-2.5, .13, .19, .1], [-1.6, .36, .42, .04], [-.6, .68, .74, 0], [.4, .85, .9, 0], [1.2, .82, .84, .02], [1.9, .66, .62, .08], [2.5, .42, .36, .14], [2.84, .22, .16, .16], [2.98, .065, .05, .17], [3, .002, .002, .17]];
  const body = solidLoft(sections, 150, 64, (z, a, x, y, raw) => {
    if (z < 1.12 && z > -1.15) { // the holiday shirt
      if (z > 1.03 || z < -1.07) return petal;
      if (a > 2.95) return col('#d93a74');
      const cu = raw * 2.05, cv = z * 2.3, iu = Math.floor(cu), iv = Math.floor(cv), fu = cu - iu - .5, fv = cv - iv - .5, r = Math.hypot(fu, fv), t = Math.atan2(fu, fv) + iu + iv * 2;
      if ((iu + iv) % 2 === 0) { if (r < .11) return heart; if (r < .27 + .15 * Math.cos(t * 5)) return petal; }
      else if (r < .16 + .2 * Math.abs(Math.cos(t * 1.5))) return leaf;
      return shirt;
    }
    if (z > 1.2 && z < 1.62 && a > .85 && a < 2.05 && (z * 7.5) % 1 < .3) return col('#2f4658'); // gills
    const line = 1.72 + Math.sin(z * 3) * .08; return a > line ? bel : a > line - .16 ? top.clone().lerp(bel, .5) : top;
  });
  // shirt hems stand a little proud of the skin
  const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < 1.12 && z > -1.15) { const k = 1.05 + (z > 1.0 || z < -1.04 ? .05 : 0); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } }
  const g = [body];
  g.push(fin([-.55, 0, .75, 0, .1, .75, -.35, 1.35, -.62, 1.4, -.5, .7], .09, 'yz', top, mat(0, .78, .1)));
  g.push(fin([-.3, 0, .2, 0, -.15, .3, -.35, .33], .05, 'yz', top, mat(0, .36, -1.75)));
  g.push(fin([.35, 0, -.05, .1, -.75, 1.35, -1.1, 1.5, -.72, .55, -.42, .05, -.62, -.4, -.85, -.95, -.6, -.92, -.1, -.35, .3, -.12], .07, 'yz', top, mat(0, .12, -2.95)));
  for (const s of [-1, 1]) {
    g.push(fin([0, .45, 0, -.35, s * 1.05, -.78, s * 1.75, -1.05, s * 1.5, -.55, s * .7, .1], .09, 'xz', top, mat(s * .62, -.38, .62, 0, 0, -s * .38)));
    g.push(fin([0, .3, 0, -.25, s * .5, -.3, s * .42, 0], .16, 'xz', petal, mat(s * .66, -.4, .66, 0, 0, -s * .38)));
    g.push(fin([0, .2, 0, -.2, s * .5, -.42, s * .3, 0], .05, 'xz', top, mat(s * .28, -.24, -1.55, 0, 0, -s * .5)));
    g.push(ball(.031, BLACK, mat(s * .16, .105, 2.88, 0, 0, 0, 1, .55, 1), 8));
  }
  // Fit lenses, rims and arms to the same elliptical sections as the head.
  const onHead = (angle, z, lift = .045) => {
    const i = sections.findIndex(row => row[0] >= z), a = sections[i - 1], b = sections[i];
    const at = j => lerp(a[j], b[j], (z - a[0]) / (b[0] - a[0]));
    return V((at(1) + lift) * Math.sin(angle), at(3) + (at(2) + lift) * Math.cos(angle), z);
  };
  const wire = (points, closed = false) => g.push(paint(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, closed), points.length * 2, .018, 6, closed), '#c79b54'));
  for (const side of [-1, 1]) {
    const lens = (u, v) => onHead(side * (1.16 + .36 * v), 2.14 + .29 * u, .062);
    // Subdivide the disk radially so the centre follows the cheek.
    const points = lens(0, 0).toArray(), indices = [], rim = [];
    for (let j = 1; j <= 5; j++) for (let i = 0; i < 32; i++) {
      const angle = i * TAU / 32, pt = lens(Math.cos(angle) * j / 5, Math.sin(angle) * j / 5);
      points.push(...pt.toArray());
      if (j === 5) rim.push(pt);
      const start = 1 + (j - 1) * 32, a = start + i, b = start + (i + 1) % 32;
      if (j === 1) indices.push(0, a, b);
      else indices.push(a - 32, a, b, a - 32, b, b - 32);
    }
    if (side < 0) indices.reverse();
    const panel = new THREE.BufferGeometry();
    panel.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    panel.setIndex(indices); panel.computeVertexNormals();
    g.push(paint(panel, (x, y) => col('#091522').lerp(col('#396378'), smooth(.15, .52, y))));
    wire(rim, true);
    wire([lens(-1, 0), onHead(side * 1.12, 1.6, .067), onHead(side * 1.16, 1.33), onHead(side * 1.32, 1.19, .018)]);
  }
  wire(Array.from({ length: 13 }, (_, i) => onHead((i - 6) * .14, 2.27, .066)));
  g.push(paint(new THREE.TorusGeometry(.93, .06, 6, 30), '#ffd23d', mat(0, -.03, 1.2, .16, 0, 0, .93, .93, 1)));
  g.push(cyl(.2, .2, .07, 14, '#ffd23d', mat(0, -.96, 1.33, 1.75))); g.push(cyl(.12, .12, .1, 3, '#fff3b0', mat(0, -.98, 1.34, 1.75)));
  g.push(paint(new THREE.SphereGeometry(1, 16, 8), gum, mat(0, -.13, 2.02, 0, 0, 0, .52, .2, .62)));
  for (let i = 0; i <= 14; i++) { const a = (i / 14 - .5) * 2.7; g.push(cyl(0, .055, .19, 4, WHITE, mat(Math.sin(a) * .5, -.24, 1.98 + Math.cos(a) * .6, Math.PI))); }
  return merge(g);
}
function sharkJaw() {
  const g = [paint(new THREE.SphereGeometry(1, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), '#eef3f1', mat(0, 0, .42, 0, 0, 0, .52, .26, .72)), cyl(1, 1, .03, 18, '#8d2c40', mat(0, 0, .42, 0, 0, 0, .5, 1, .7)), paint(new THREE.SphereGeometry(1, 10, 6), '#ff7d8e', mat(0, .03, .45, 0, 0, 0, .24, .07, .45))];
  for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * 2.7; g.push(cyl(0, .05, .17, 4, WHITE, mat(Math.sin(a) * .46, .07, .4 + Math.cos(a) * .64))); }
  return merge(g);
}
const HEROES = {
  shark: { name: 'Vinnie "The Fin" Mako', make() { const g = new THREE.Group(), m = bodyMat(0), b = new THREE.Mesh(sharkGeo(), m), j = new THREE.Mesh(sharkJaw(), new THREE.MeshLambertMaterial({ vertexColors: true })); j.position.set(0, -.3, 1.58); g.add(b, j); g.traverse(o => o.frustumCulled = false); return { group: g, uB: m.uB.value, jaw: j }; } },
};

function merGeo({ skin, hair, tail, top, long, cop, hat, beard }) {
  const sk = col(skin), tl = col(tail), t2 = tl.clone().lerp(WHITE, .35), tp = col(top), hr = col(hair), g = [];
  g.push(solidLoft([[-2.3, .05, .06, -.1], [-1.6, .12, .13, -.08], [-.8, .24, .24, -.04], [0, .33, .29, 0], [.35, .27, .23, .06]], 26, 14, (z, a) => (Math.floor(z * 7) + Math.floor(a * 4)) % 2 ? tl : t2));
  for (const s of [-1, 1]) { g.push(fin([0, .1, s * .15, .12, s * .75, -.5, s * .85, -.95, s * .4, -.62, 0, -.3], .05, 'xz', t2, mat(0, -.1, -2.25))); g.push(fin([0, 0, s * .3, -.1, s * .35, -.4, 0, -.2], .04, 'xz', t2, mat(s * .28, 0, -.2))); }
  g.push(solidLoft([[.25, .27, .22, .05], [.6, .23, .19, .22], [.95, .34, .22, .45], [1.12, .3, .17, .58], [1.2, .1, .09, .66]], 18, 14, z => cop || !long ? (z > .4 ? tp : sk) : (z > .72 && z < 1.02 ? tp : sk)));
  g.push(cyl(.09, .1, .22, 8, sk, mat(0, .72, 1.18, .5))); g.push(ball(.25, sk, mat(0, .96, 1.27, 0, 0, 0, 1, 1.12, 1), 12));
  for (const s of [-1, 1]) { g.push(ball(.045, BLACK, mat(s * .1, 1, 1.5), 6)); g.push(cyl(.075, .065, .5, 7, cop ? tp : sk, mat(s * .4, .42, 1.2, cop ? 1.2 : .5, 0, s * .3))); g.push(cyl(.06, .055, .5, 7, sk, mat(s * (cop ? .28 : .5), cop ? .32 : .2, cop ? 1.6 : 1.42, cop ? 1.45 : 1.0, 0, cop ? -s * .5 : 0))); g.push(ball(.07, sk, mat(s * (cop ? .17 : .52), cop ? .3 : .08, cop ? 1.85 : 1.62), 6)); }
  g.push(paint(new THREE.SphereGeometry(.285, 12, 8, 0, TAU, 0, 1.75), hr, mat(0, .99, 1.23, -.55)));
  if (long) for (let i = 0; i < 7; i++) g.push(ball(.2 - i * .013, hr, mat(Math.sin(i * 1.3) * .07, .98 - i * .02 + (i === 6 ? .03 : 0), 1.05 - i * .2, 0, 0, 0, 1.15, .8, 1.1), 8));
  if (beard) g.push(ball(.19, hr, mat(0, .8, 1.4, .3, 0, 0, .95, 1.1, .7), 8));
  if (hat === 'bowler') { g.push(cyl(.4, .4, .04, 14, '#26282f', mat(0, 1.16, 1.24, -.1))); g.push(ball(.27, '#26282f', mat(0, 1.2, 1.23), 10)); }
  if (hat === 'crown') { g.push(cyl(.24, .2, .14, 10, '#ffd23d', mat(0, 1.26, 1.2, -.2))); }
  if (hat === 'bag') g.push(box(.12, .32, .42, '#8a5a2e', mat(.56, -.12, 1.62)));
  if (cop) { g.push(cyl(.33, .27, .14, 12, '#17233f', mat(0, 1.23, 1.22, -.1))); g.push(cyl(.27, .27, .07, 12, '#0b1020', mat(0, 1.14, 1.23, -.1))); g.push(box(.36, .03, .2, '#0b1020', mat(0, 1.12, 1.52, .2))); g.push(cyl(.07, .07, .03, 6, '#ffd23d', mat(0, 1.25, 1.53, 1.5))); g.push(cyl(.06, .06, .03, 6, '#ffd23d', mat(.14, .66, 1.16, 1)));
    g.push(cyl(.05, .06, 1.7, 7, '#59636d', mat(0, .33, 2.05, Math.PI / 2))); g.push(box(.1, .24, .5, '#5a3a24', mat(0, .25, 1.45))); g.push(cyl(0, .1, .3, 4, '#dfe9ee', mat(0, .33, 3.02, Math.PI / 2))); g.push(cyl(.11, .11, .16, 8, '#ffb52e', mat(0, .42, 1.8, 0, 0, Math.PI / 2))); }
  return merge(g).scale(1.25, 1.25, 1.25);
}
const CITIZENS = [
  { say: 'mermaid', mode: 1, make: () => merGeo({ skin: '#f0b890', hair: '#e8442f', tail: '#17a58c', top: '#b45cff', long: 1 }) },
  { say: 'mermaid', mode: 1, make: () => merGeo({ skin: '#8a5636', hair: '#2a1d2c', tail: '#ff7a59', top: '#ffd23d', long: 1, hat: 'crown' }) },
  { say: 'mermaid', mode: 1, make: () => merGeo({ skin: '#7fd0c0', hair: '#f6e27a', tail: '#5a6bff', top: '#ff5fa2', long: 1 }) },
  { say: 'merman', mode: 1, make: () => merGeo({ skin: '#d99a6c', hair: '#5a3a22', tail: '#2f6fd0', top: '#e8eef0', hat: 'bowler', beard: 1 }) },
  { say: 'merman', mode: 1, make: () => merGeo({ skin: '#6a4630', hair: '#dfe3e6', tail: '#7bc043', top: '#3a4660', hat: 'bag', beard: 1 }) },
  { say: 'turtle', mode: 2, make() { const g = []; const sh = paint(new THREE.SphereGeometry(1, 16, 10), (x, y, z) => y < -.05 ? col('#e9d9a0') : (Math.floor(x * 3 + 9) + Math.floor(z * 3 + 9)) % 2 ? col('#5d7a34') : col('#87994a'), mat(0, 0, 0, 0, 0, 0, 1, .5, 1.25)); g.push(sh, ball(.36, '#8fae5c', mat(0, .1, 1.5, 0, 0, 0, .9, .85, 1.2)), cyl(.18, .2, .5, 8, '#8fae5c', mat(0, .05, 1.2, 1.5))); for (const s of [-1, 1]) { g.push(fin([0, .3, s * 1.2, -.1, s * 1.5, -.6, s * .7, -.35, 0, -.2], .08, 'xz', '#7d9a50', mat(s * .7, 0, .7))); g.push(fin([0, .2, s * .7, -.4, s * .2, -.4], .07, 'xz', '#7d9a50', mat(s * .5, 0, -.9))); g.push(ball(.06, BLACK, mat(s * .25, .22, 1.72), 6)); g.push(paint(new THREE.TorusGeometry(.12, .02, 5, 10), '#ffd23d', mat(s * .28, .22, 1.76, 0, s * .9))); } return merge(g); } },
  { say: 'octopus', mode: 0, make() { const g = [ball(.7, '#e0567a', mat(0, .5, .1, -.4, 0, 0, 1, 1.2, 1), 14)]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (let k = 0; k < 6; k++) g.push(ball(.22 - k * .028, k % 2 ? '#e0567a' : '#f08aa0', mat(Math.sin(a) * (.35 + k * .13), -.05 + Math.cos(a) * .3, -.2 - k * .3), 6)); } for (const s of [-1, 1]) { g.push(ball(.16, WHITE, mat(s * .28, .35, .72), 8)); g.push(ball(.08, BLACK, mat(s * .28, .35, .86), 6)); } g.push(cyl(.4, .4, .05, 12, '#222633', mat(0, 1.12, -.05, -.3)), cyl(.27, .27, .55, 12, '#222633', mat(0, 1.4, -.15, -.3))); return merge(g); } },
  { say: 'seahorse', mode: 0, make() { const c = '#ffb52e', d = '#ff8a3d', g = [ball(.42, c, mat(0, .3, 0, 0, 0, 0, .7, 1.2, .9)), ball(.3, c, mat(0, 1.05, .12)), cyl(.07, .1, .6, 7, c, mat(0, 1, .55, 1.5)), fin([0, -.3, -.5, 0, 0, .4], .04, 'yz', d, mat(0, .35, -.3))]; for (let i = 0; i < 9; i++) g.push(ball(.26 - i * .022, i % 2 ? c : d, mat(0, -.2 - Math.sin(i * .3) * .9, -.05 + (i > 4 ? (i - 4) * .14 : -i * .04)), 7)); for (const s of [-1, 1]) g.push(ball(.07, BLACK, mat(s * .23, 1.12, .3), 6)); for (let i = 0; i < 4; i++) g.push(cyl(0, .06, .25, 4, d, mat(0, 1.35 - i * .1, -.02 - i * .09, -.4 - i * .3))); return merge(g); } },
  { say: 'commuter fish', mode: 0, make() { const o = col('#ff8a2a'), w = col('#fff6e8'), g = [solidLoft([[-1.3, .05, .16], [-.9, .16, .3], [-.2, .34, .62], [.4, .34, .58], [.85, .2, .32], [1.05, .06, .1]], 26, 16, z => (z > .3 && z < .55) || (z > -.45 && z < -.2) || (z < -.95 && z > -1.1) ? w : o), fin([0, 0, -.6, .55, -.45, 0, -.6, -.55], .05, 'yz', o, mat(0, 0, -1.2)), fin([-.5, 0, .4, 0, 0, .35, -.4, .3], .05, 'yz', o, mat(0, .55, 0)), cyl(.36, .36, .04, 12, '#2a2d38', mat(0, .56, .5, .2)), ball(.25, '#2a2d38', mat(0, .62, .5), 9), box(.14, .4, .55, '#6b4423', mat(.45, -.35, .3))]; for (const s of [-1, 1]) { g.push(ball(.11, WHITE, mat(s * .26, .12, .72), 8), ball(.06, BLACK, mat(s * .33, .12, .77), 6), fin([0, 0, s * .4, -.35, 0, -.35], .04, 'xz', o, mat(s * .3, -.1, .3))); } return merge(g); } },
];

function orcaGeo() {
  const k = col('#11151c'), w = col('#f3f6f6'), gr = col('#7b8a94');
  const g = [solidLoft([[-3.9, .08, .12, .05], [-3, .24, .28, .02], [-1.8, .68, .72], [-.4, 1.12, 1.15], [1, 1.15, 1.12], [2.2, .9, .86], [3, .55, .5, -.03], [3.35, .16, .16, -.05]], 80, 40, (z, a) => {
    if (Math.hypot((z - 1.85) / .55, (a - 1.12) / .23) < 1) return w; if (a > 2.35 - (z < -.6 && z > -2 ? .55 : 0)) return w; if (z < -.5 && z > -1.5 && a < .5) return gr; return k; })];
  g.push(fin([-.6, 0, .6, 0, 0, 1.3, -.45, 2, -.6, 1.9, -.45, .8], .12, 'yz', k, mat(0, 1, -.35)));
  for (const s of [-1, 1]) { g.push(fin([0, .5, s * .9, .3, s * 1.5, -.5, s * 1.1, -1, 0, -.4], .13, 'xz', k, mat(s * .85, -.5, 1.1, 0, 0, -s * .35))); g.push(fin([0, .35, s * .5, .2, s * 1.35, -.65, s * .7, -.45, 0, -.25], .09, 'xz', k, mat(0, .05, -3.75))); g.push(ball(.08, BLACK, mat(s * .84, .16, 2.32), 6)); }
  // cap, badge, vest and shoulder-mounted harpoon launcher
  g.push(cyl(.72, .58, .28, 16, '#1b2c55', mat(0, 1.0, 1.95, .28)), cyl(.6, .6, .14, 16, '#0b1020', mat(0, .83, 1.99, .28)), box(.8, .05, .42, '#0b1020', mat(0, .7, 2.55, .45)), cyl(.14, .14, .05, 6, '#ffd23d', mat(0, .95, 2.62, 1.75)));
  g.push(paint(new THREE.TorusGeometry(1.17, .1, 6, 26), '#ffb52e', mat(0, 0, .35)), box(.5, .18, .5, '#ff2f4d', mat(-.3, 1.2, .75)), box(.5, .18, .5, '#2f6bff', mat(.3, 1.2, .75)));
  g.push(cyl(.16, .16, 2.2, 8, '#59636d', mat(1.35, .1, 1.3, Math.PI / 2)), cyl(0, .16, .5, 4, '#dfe9ee', mat(1.35, .1, 2.65, Math.PI / 2)), box(.3, .3, .6, '#2b3138', mat(1.25, .1, .7)));
  return merge(g);
}
function swordGeo() {
  const b = col('#223f56'), s2 = col('#dfe9f2'), g = [solidLoft([[-3.4, .07, .1], [-2.4, .22, .32], [-.6, .5, .75], [.9, .52, .72], [1.9, .34, .4, .02], [2.4, .12, .12, .04], [4.6, .015, .015, .06]], 60, 22, (z, a) => a > 1.75 ? s2 : z < .5 && z > .1 ? col('#ffd23d') : b)];
  g.push(fin([-.8, 0, .7, 0, .2, 1.2, -.2, 1.5, -.35, .5], .08, 'yz', b, mat(0, .6, .5)), fin([.3, 0, -.9, 1.5, -.55, 0, -.9, -1.5], .08, 'yz', b, mat(0, 0, -3.3)), box(.36, .14, .4, '#ff2f4d', mat(-.2, .82, 1.2)), box(.36, .14, .4, '#2f6bff', mat(.2, .82, 1.2)));
  for (const s of [-1, 1]) g.push(fin([0, .2, s * 1.1, -.7, 0, -.2], .07, 'xz', b, mat(s * .4, -.2, 1)), ball(.092, '#ad9666', mat(s * .3, .14, 1.95), 8), ball(.059, BLACK, mat(s * .36, .14, 2), 6));
  return merge(g);
}
function mantaGeo() {
  const g = [], n = 16, pos = [], c = []; const T2 = col('#182238'), W2 = col('#e9f0f4'), O = col('#ffb52e');
  const pt = (u, v, s) => { const x = (u * 2 - 1) * 5.2, ax = Math.abs(x) / 5.2, z0 = 2 - ax * 1.6 - ax * ax * 1.2, z1 = -2 + ax * .9; return [x, s * .55 * (1 - ax * ax) * Math.sin(v * Math.PI) ** .7, lerp(z0, z1, v)]; };
  for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const q = [pt(i / n, j / 8, s), pt((i + 1) / n, j / 8, s), pt((i + 1) / n, (j + 1) / 8, s), pt(i / n, (j + 1) / 8, s)], t = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of t) { pos.push(...q[k]); const a = Math.abs(q[k][0]); const cc = s < 0 ? W2 : a > 2 && a < 2.6 ? O : T2; c.push(cc.r, cc.g, cc.b); } }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); m.computeVertexNormals(); g.push(m);
  g.push(cyl(.02, .1, 4, 5, T2, mat(0, 0, -3.8, -Math.PI / 2)), cyl(.35, .55, .5, 12, '#59636d', mat(0, -.6, .8)), cyl(.5, .5, .1, 12, col('#fffbe0').multiplyScalar(4), mat(0, -.88, .8)), box(.5, .16, .4, '#ff2f4d', mat(-.3, .6, 0)), box(.5, .16, .4, '#2f6bff', mat(.3, .6, 0)));
  return merge(g);
}
const whaleGeo = () => { const b = col('#3f6f8f'), l = col('#9fc3cf'); const g = [solidLoft([[-13, .4, .3, .5], [-9, 1.2, 1.2, .3], [-3, 3, 3], [4, 3.6, 3.5], [9, 3, 2.7, -.2], [12.5, 1.4, 1.1, -.3], [13.4, .2, .2, -.3]], 50, 28, (z, a) => a > 1.9 ? (z > 0 && Math.floor(a * 14) % 2 ? b.clone().lerp(l, .5) : l) : b), fin([-.5, 0, .7, 0, -.4, .8], .2, 'yz', b, mat(0, 2, -6))]; for (const s of [-1, 1]) g.push(fin([0, 1, s * 4, -2, s * 4.6, -3.4, 0, -1], .3, 'xz', b, mat(s * 2.6, -1.6, 5, 0, 0, -s * .3)), fin([0, 1, s * 3, -.8, s * 3.8, -2.4, 0, -.8], .25, 'xz', b, mat(0, .5, -12.6))); return merge(g); };
const minnowGeo = () => merge([solidLoft([[-.6, .02, .06], [-.2, .1, .17], [.3, .1, .16], [.6, .02, .03]], 8, 8, (z, a) => col('#344d61').lerp(WHITE, smooth(.45, 2.1, a))), fin([0, 0, -.35, .25, -.2, 0, -.35, -.25], .02, 'yz', '#dfe8f0', mat(0, 0, -.5)),
  fin([-.24, 0, .09, 0, -.18, .14], .012, 'yz', '#697e85', mat(0, .14, 0)),
  ...[-1, 1].map(s => ball(.025, BLACK, mat(s * .074, .033, .4), 5))]);
const jellyGeo = () => { const g = [paint(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, 1.7), '#fff')]; for (let i = 0; i < 9; i++) { const a = i * .7; for (let k = 0; k < 5; k++) g.push(box(.06, .7, .06, '#fff', mat(Math.sin(a) * .6 + Math.sin(k + i) * .1, -.3 - k * .65, Math.cos(a) * .6))); } return merge(g); };

// --- vehicles -------------------------------------------------------------------------------
// speed in metres per second, hp, price when sold later, seat position
const CARS = {
  cuda: { name: 'Barracuda GT', max: 66, acc: 2.1, turn: 2.6, hp: 90, seat: [0, .75, -.5], r: 2.6, paint: ['#ff3d5a', '#ffd23d', '#22d3c5', '#7a4dff', '#ff7a2e'], w: 1.5, h: .72, l: 4.9 },
  cab: { name: 'Clownfish Cab', max: 50, acc: 1.6, turn: 2.3, hp: 110, seat: [0, 1.15, 0], r: 2.7, paint: ['#ff8a1e'], w: 1.5, h: 1.0, l: 4.1 },
  wagon: { name: 'Grouper Wagon', max: 44, acc: 1.3, turn: 2.1, hp: 130, seat: [0, 1.2, .3], r: 2.8, paint: ['#5fa08c', '#c96f5a', '#6a86b8', '#d8c9a4', '#8f6a9a'], w: 1.6, h: 1.15, l: 4.3 },
  truck: { name: 'Pufferfish Hauler', max: 37, acc: .9, turn: 1.5, hp: 240, seat: [0, 2.1, 2.6], r: 3.6, paint: ['#e0b34a', '#7fa6b5', '#c4553f'], w: 2.0, h: 1.9, l: 5.6 },
  cruiser: { name: 'Orca Cruiser', max: 61, acc: 2, turn: 2.5, hp: 160, seat: [0, 1.1, 0], r: 2.8, paint: ['#10141b'], w: 1.55, h: 1.0, l: 4.5, cop: 1 },
};
const _cars = {};
function carGeo(type, c) {
  const k = type + c; if (_cars[k]) return _cars[k];
  const d = CARS[type], C = col(c).lerp(col('#455462'), .22), D = C.clone().multiplyScalar(.45), W = col('#f4f6f2'), { w, h, l } = d, g = [], chrome = '#cfd9de', hot = (q, n) => col(q).multiplyScalar(n);
  const stripes = { cab: z => (z > .9 && z < 1.7) || (z < -1.3 && z > -2.1) ? W : C, cruiser: (z, a) => z < 1.5 && z > -1.2 && a > .75 ? W : C, cuda: (z, a) => a < .16 && a > .05 ? W : C }[type] || (() => C);
  if (type === 'truck') { g.push(solidLoft([[-5.4, 1.2, 1.3, .7], [-4.6, 2.2, 2.2, .7], [-1.5, 2.6, 2.6, .8], [.6, 2.2, 2.2, .7], [1.3, 1.1, 1.2, .3]], 26, 18, (z, a) => a > 1.9 ? W : C)); for (let i = 0; i < 46; i++) { const a = i * 2.4, z = -4.6 + (i / 46) * 5, r = 2.55 - Math.abs(z + 1.8) * .16; g.push(cyl(0, .14, .7, 4, '#fff3c4', mat(Math.sin(a) * r, Math.cos(a) * r + .8, z, 0, 0, -a))); } g.push(solidLoft([[1, 1.5, 1.2, .2], [2.4, 1.7, 1.4, .3], [4.4, 1.6, 1.1], [5.4, 1.1, .6, -.2]], 16, 18, () => D)); }
  else g.push(solidLoft([[-l, w * .35, h * .3, .1], [-l * .8, w * .8, h * .75, .05], [-l * .3, w, h], [l * .3, w * 1.02, h * .9, -.05], [l * .75, w * .82, h * .6, -.15], [l, w * .3, h * .2, -.2]], 44, 26, stripes));
  if (type !== 'truck') {
    // Raised pressure bands follow the hull profile.
    for (const [z, width, height, y] of [[-.8, .8, .75, .05], [.3, 1.02, .9, -.05], [.75, .82, .6, -.15]]) {
      g.push(paint(new THREE.TorusGeometry(1, .027, 5, 32), '#465865', mat(0, y, z * l, 0, 0, 0, w * width, h * height, 1.6)));
    }
    g.push(box(w * .62, h * .32, .16, '#223540', mat(0, .1, -l)));
    for (let i = -2; i <= 2; i++) g.push(box(.044, h * .27, .04, '#809299', mat(i * .14, .1, -l - .085)));
  }
  const z1 = l * .86, y1 = type === 'truck' ? 0 : -.05;
  for (const s of [-1, 1]) {
    const x = s * (w + .35), z = -l * .5, axis = Math.PI / 2;
    // Ducted thrusters with a recessed rotor, hub and reinforcing bands.
    g.push(cyl(.42, .5, 1.9, 16, D, mat(x, -.25, z, axis)),
      cyl(.52, .52, .34, 20, '#263846', mat(x, -.25, z - .91, axis)),
      cyl(.14, .17, .22, 12, chrome, mat(x, -.25, z - 1.11, axis)));
    for (const dz of [-1.13, -.77, .66]) g.push(paint(new THREE.TorusGeometry(dz > 0 ? .45 : .52, .045, 5, 20), '#879aa3', mat(x, -.25, z + dz)));
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      g.push(box(.34, .11, .045, '#879ba2', mat(x + .29 * Math.cos(a), -.25 + .29 * Math.sin(a), z - 1.12, 0, 0, a + .25)));
    }
    g.push(cyl(.235, .26, .48, 16, '#253340', mat(s * w * .55, y1, z1, axis)),
      ball(.18, hot('#fff3dc', 2.3), mat(s * w * .55, y1, z1 + .24, 0, 0, 0, 1, 1, .38), 12),
      box(.38, .12, .18, hot('#ee2632', 2), mat(s * w * .5, .15, -l * .9)));
    g.push(fin([0, .5, s * 1, -.3, s * 1.1, -.9, 0, -.6], .1, 'xz', C, mat(s * w * .85, -.2, l * .25, 0, 0, -s * .2)));
  }
  g.push(fin(type === 'cuda' ? [-.9, 0, .8, 0, -.5, 1.5, -1.1, 1.6] : [-.5, 0, .7, 0, -.1, .9, -.6, 1], .1, 'yz', type === 'cab' ? W : C, mat(0, type === 'truck' ? 3.2 : h * .7, -l * .7)));
  const [sx, sy, sz] = d.seat, dr = type === 'truck' ? 1.15 : 1.05;
  g.push(paint(new THREE.TorusGeometry(dr, .12, 6, 20), chrome, mat(sx, sy - .15, sz, Math.PI / 2)), cyl(dr, dr, .06, 16, '#2a2230', mat(sx, sy - .2, sz)));
  if (type === 'cab') g.push(box(1.1, .4, .35, hot('#ffe27a', 2.4), mat(0, sy - .1, -1.75)), box(.9, .12, .37, '#222', mat(0, sy - .1, -1.75)));
  if (type === 'cruiser') g.push(box(.62, .28, .4, hot('#ff2f4d', 2.2), mat(-.42, .98, -1.6)), box(.62, .28, .4, hot('#2f6bff', 2.6), mat(.42, .98, -1.6)));
  if (type === 'wagon') g.push(box(2.2, .12, 2, chrome, mat(0, 1.45, -2.1)), box(1.4, .5, .9, '#a8703a', mat(-.2, 1.75, -2.2)), box(.7, .4, .7, '#c94f4f', mat(.6, 1.7, -1.7)));
  return _cars[k] = merge(g);
}
const driverGeo = () => merge([cyl(.2, .34, .7, 8, '#3f6fa8', mat(0, .1, 0)), ball(.27, '#e2a582', mat(0, .62, .05), 9), paint(new THREE.SphereGeometry(.31, 10, 6, 0, TAU, 0, 1.6), '#7a2f2a', mat(0, .66, 0, -.5)), ball(.04, BLACK, mat(.1, .64, .3), 5), ball(.04, BLACK, mat(-.1, .64, .3), 5)]);
const harpoonGeo = () => merge([cyl(.06, .06, 2.4, 6, '#aab7bf', mat(0, 0, 0, Math.PI / 2)), cyl(0, .2, .6, 4, '#f2f7f8', mat(0, 0, 1.4, Math.PI / 2)), box(.5, .04, .2, '#ffb52e', mat(0, 0, -1.1))]);
const conchGeo = () => merge([...Array(6)].map((_, i) => ball(.55 - i * .08, i % 2 ? '#ffe28a' : '#ffbe2e', mat(0, 0, -.5 + i * .27), 10)).concat(fin([0, 0, .9, .2, .8, .9, 0, .5], .12, 'yz', '#ffd35a', mat(0, .1, -.5))));
const clamGeo = up => merge([paint(new THREE.SphereGeometry(1, 20, 6, 0, TAU, 0, Math.PI / 2), (x, y, z) => Math.floor((Math.atan2(x, z) + 4) * 4) % 2 ? col('#9a6fc0') : col('#c9a6e0'), mat(0, 0, 2.2, up ? 0 : Math.PI, 0, 0, 2.2, 1, 2.2)), cyl(2, 2, .1, 18, '#ffd9e8', mat(0, up ? .02 : -.02, 2.2))]);
