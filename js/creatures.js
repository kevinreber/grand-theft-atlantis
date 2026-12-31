// ---------------------------------------------------------------------------
// creatures.js: every animal, merperson and vehicle, built from code.
// Everything faces +z. To add a new hero (a mermaid, say), add an entry to HEROES.
// ---------------------------------------------------------------------------
const WHITE = col('#ffffff'), BLACK = col('#0b0d12');

const solidLoft = (keys, rings, seg, colour) => loft(keys, rings, seg, colour, true);

// Draw one repeating panel of the holiday shirt. The white margin leaves skin
// and accessories unchanged when they sample the corner of the texture.
let shirtMap;
function holidayPrint() {
  if (shirtMap) return shirtMap;
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#e6386a'; ctx.fillRect(0, 64, 1024, 384);
  for (let row = 0; row < 3; row++) for (let i = -1; i <= 8; i++) {
    ctx.save(); ctx.translate(128 * i + (row % 2 ? 64 : 0), 146 + row * 110);
    ctx.rotate((i % 2 ? .45 : -.45) + row);
    for (let j = 0; j < 3; j++) {
      ctx.rotate(TAU / 3); ctx.fillStyle = '#087971'; ctx.beginPath();
      ctx.ellipse(38, 0, 30, 12, -.31, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#70d4ad'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(19, 6); ctx.lineTo(60, -7); ctx.stroke();
    }
    for (let j = 0; j < 5; j++) {
      ctx.rotate(TAU / 5); ctx.fillStyle = '#fff2d8'; ctx.beginPath();
      ctx.ellipse(19, 0, 21, 14, .22, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffad29'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.restore();
  }
  for (const y of [82, 430]) {
    ctx.fillStyle = '#fff1cf'; ctx.fillRect(0, y - 11, 1024, 22);
    ctx.fillStyle = '#11776c'; ctx.fillRect(0, y - 5, 1024, 10);
    for (let x = 0; x < 1024; x += 8) ctx.fillRect(x, y + 14, 5, 2);
  }
  shirtMap = new THREE.CanvasTexture(canvas); shirtMap.colorSpace = THREE.SRGBColorSpace;
  shirtMap.wrapS = THREE.RepeatWrapping; shirtMap.anisotropy = 4;
  return shirtMap;
}

function sharkGeo() {
  const top = col('#5f7f95'), bel = col('#eef3f1'), petal = col('#fff4e2'), gum = col('#7d2436');
  const sections = [[-3.1, .07, .13, .12], [-2.5, .13, .19, .1], [-1.6, .36, .42, .04], [-.6, .68, .74, 0], [.4, .85, .9, 0], [1.2, .82, .84, .02], [1.9, .66, .62, .08], [2.5, .42, .36, .14], [2.84, .22, .16, .16], [2.98, .065, .05, .17], [3, .002, .002, .17]];
  const body = solidLoft(sections, 150, 64, (z, a) => {
    if (z < 1.12 && z > -1.15) return WHITE;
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
  // Flat aviators. The rear edge of the straight bridge clears the highest
  // point of the snout under it. Short angled stays join it to the rims.
  const brass = '#efbc49';
  const barZ = 2.22;
  let crest = 0;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getZ(i) - barZ) < .06) crest = Math.max(crest, p.getY(i));
  }
  const barY = crest + .027;
  g.push(box(.89, .039, .05, brass, mat(0, barY, barZ)));
  for (const side of [-1, 1]) {
    const frame = mat(side * .62, .31, 2.12, 0, -side * .42, side * .24);
    const outline = [-.26, .14, .24, .16, .22, -.09, .03, -.25, -.21, -.15];
    g.push(fin(outline, .026, 'yz', brass, frame));
    const inset = frame.clone().multiply(mat(side * .027, 0, 0));
    g.push(fin(outline.map(v => v * .89), .012, 'yz', '#101a28', inset));
    const link = (a, b) => g.push(paint(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .021, 8), brass));
    link(V(side * .43, barY, barZ), V(0, .15, .14).applyMatrix4(frame));
    link(V(0, .12, -.25).applyMatrix4(frame), V(side * .79, .39, 1.23));
  }
  g.push(paint(new THREE.TorusGeometry(.93, .06, 6, 30), '#ffd23d', mat(0, -.03, 1.2, .16, 0, 0, .93, .93, 1)));
  g.push(cyl(.2, .2, .07, 14, '#ffd23d', mat(0, -.96, 1.33, 1.75))); g.push(cyl(.12, .12, .1, 3, '#fff3b0', mat(0, -.98, 1.34, 1.75)));
  g.push(paint(new THREE.SphereGeometry(1, 16, 8), gum, mat(0, -.13, 2.02, 0, 0, 0, .52, .2, .62)));
  for (let i = 0; i <= 14; i++) { const a = (i / 14 - .5) * 2.7; g.push(cyl(0, .055, .19, 4, WHITE, mat(Math.sin(a) * .5, -.24, 1.98 + Math.cos(a) * .6, Math.PI))); }
  const mesh = merge(g), uv = new THREE.BufferAttribute(new Float32Array(mesh.attributes.position.count * 2), 2);
  // Unwrap each body triangle across the belly seam, keeping every other
  // triangle at (0,0). The pattern follows the swimming deformation.
  for (let i = 0; i < p.count; i += 3) {
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (z < -1.15 || z > 1.12) continue;
    const u = j => Math.atan2(p.getX(j), p.getY(j)) / TAU;
    for (let j = i; j < i + 3; j++) uv.setXY(j, u(j) + Math.round(u(i) - u(j)), .5 + (p.getZ(j) + .015) * .32);
  }
  mesh.setAttribute('uv', uv);
  return mesh;
}
function sharkJaw() {
  const g = [paint(new THREE.SphereGeometry(1, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), '#eef3f1', mat(0, 0, .42, 0, 0, 0, .52, .26, .72)), cyl(1, 1, .03, 18, '#8d2c40', mat(0, 0, .42, 0, 0, 0, .5, 1, .7)), paint(new THREE.SphereGeometry(1, 10, 6), '#ff7d8e', mat(0, .03, .45, 0, 0, 0, .24, .07, .45))];
  for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * 2.7; g.push(cyl(0, .05, .17, 4, WHITE, mat(Math.sin(a) * .46, .07, .4 + Math.cos(a) * .64))); }
  return merge(g);
}
const HEROES = {
  shark: { name: 'Vinnie "The Fin" Mako', make() { const g = new THREE.Group(), m = bodyMat(0), b = new THREE.Mesh(sharkGeo(), m), j = new THREE.Mesh(sharkJaw(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.map = holidayPrint(); j.position.set(0, -.3, 1.58); g.add(b, j); g.traverse(o => o.frustumCulled = false); return { group: g, uB: m.uB.value, jaw: j }; } },
};

// Sweep a continuous taper along a swimming limb or lock of hair.
function taper(points, start, end, color, steps = 12, sides = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map(q => V(...q)));
  const tube = new THREE.TubeGeometry(curve, steps, 1, sides), p = tube.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, centre = curve.getPointAt(t), radius = lerp(start, end, t);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const v = V().fromBufferAttribute(p, k).lerp(centre, 1 - radius);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  return paint(tube, color);
}

// A swept, cambered tail blade. Rays radiate from the peduncle to the edge.
function fluke(side, tint) {
  const points = [], colors = [], indices = [];
  const n = 22, rows = 6;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / rows;
    const x = .98 * u;
    const y = -.1 + .18 * u * u - .09 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
    const leading = -2.16 - .98 * u ** 1.7;
    const chord = .42 * (1 - u) + .38 * Math.sin(Math.PI * u) + .018;
    const z = leading - chord * v;
    points.push(side * x, y, z);
    const shade = tint.clone().multiplyScalar(.58 + .32 * v + (i % 2 ? .08 : 0)).lerp(WHITE, .32 * v ** 4);
    colors.push(shade.r,shade.g,shade.b);
    if (j && i) {
      const a = j * (n + 1) + i, b = a - n - 1;
      indices.push(b-1,b,a, b-1,a,a-1);
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  surface.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  surface.setIndex(indices); surface.computeVertexNormals();
  const upper = surface.toNonIndexed();
  surface.setIndex(indices.reverse()); surface.computeVertexNormals();
  return merge([upper,surface.toNonIndexed()]);
}

// Fit a shell to a lofted body: hair, beards and bodices follow the skin under
// them and end on a smooth curve instead of a ring of triangles.
// from(a) and to(a) give the two edges at angle a, thick(t, a) the gap to the skin.
function fitted(keys, seg, rows, from, to, thick, colour, a0 = 0, a1 = TAU) {
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const table = [], last = keys.length - 1;
  for (let i = 0; i <= last * 12; i++) {
    const k = Math.min(i / 12 | 0, last - 1), key = j => keys[clamp(j, 0, last)];
    table.push([0, 1, 2, 3].map(q => cr(key(k - 1)[q], key(k)[q], key(k + 1)[q], key(k + 2)[q], i / 12 - k)));
  }
  const at = z => {
    let i = 1; while (i < table.length - 1 && table[i][0] < z) i++;
    const p = table[i - 1], q = table[i], t = clamp((z - p[0]) / (q[0] - p[0]), 0, 1); return p.map((v, k) => lerp(v, q[k], t));
  };
  const pos = [], cols = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) {
    const t = i / rows, a = lerp(a0, a1, j / seg), z = lerp(from(a), to(a), t), [, w, h, y] = at(z), k = thick(t, a);
    pos.push(Math.sin(a) * Math.max(w + k, .001), Math.cos(a) * Math.max(h + k, .001) + y, z);
    const c = colour(z, a > Math.PI ? TAU - a : a, t, a); cols.push(c.r, c.g, c.b);
    if (i && j) { const q = i * (seg + 1) + j, p = q - seg - 1; idx.push(p - 1, q, p, p - 1, q - 1, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx); g.computeVertexNormals();
  if (a1 - a0 > 6.28) { // one normal on both sides of the seam
    const n = g.attributes.normal; for (let i = 0; i <= rows; i++) { const p = i * (seg + 1), v = V().fromBufferAttribute(n, p).add(V().fromBufferAttribute(n, p + seg)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(p + seg, v.x, v.y, v.z); }
  }
  return g.toNonIndexed();
}

// Sections of the skull from chin to crown. Angle 0 is the back of the head.
const SKULL = [[-.232,.04,.055,-.092],[-.18,.108,.125,-.053],[-.08,.151,.166,-.026],[.015,.174,.199,0],[.12,.17,.186,.012],[.195,.115,.123,.014],[.22,.03,.04,0]];
const onHead = g => { g.rotateX(-Math.PI / 2); g.translate(0, .966, 1.27); return g; };

// One flat lock of hair. Its width swells, then runs out to a fine tip.
// turn rolls it about its length, so locks at the side of the head lie flat against it.
function hairLock(points, width, color, turn, steps = 9) {
  const curve = new THREE.CatmullRomCurve3(points.map(q => V(...q))), pos = [], idx = [], side = V(), up = V();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = curve.getPointAt(t), d = curve.getTangentAt(t), w = width * Math.min(1, .55 + t * 2) * (1 - t ** 3) + .001;
    side.set(Math.cos(turn), -Math.sin(turn), 0); side.addScaledVector(d, -side.dot(d)).normalize(); up.crossVectors(d, side);
    for (const [u, v] of [[-1, 0], [0, .2], [1, 0], [0, -.2]]) { const p = c.clone().addScaledVector(side, u * w).addScaledVector(up, v * w); pos.push(p.x, p.y, p.z); }
    if (i) for (let j = 0; j < 4; j++) { const q = i * 4 + j, r = i * 4 + (j + 1) % 4; idx.push(q - 4, q, r, q - 4, r, r - 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return paint(g, color);
}

function merHead(g, sk, hr, long, beard) {
  // Elliptical horizontal sections from chin through cheekbones to the crown.
  g.push(onHead(solidLoft(SKULL, 20, 20, z => sk.clone().multiplyScalar(.84 + .16 * smooth(-.18, .015, z)))));
  const brow = hr.clone().multiplyScalar(.29), lips = sk.clone().lerp(col('#8e4042'),.62);
  for (const s of [-1,1]) {
    const x = s * .071;
    g.push(ball(.04, '#ece5d4', mat(x,.968,1.449,0,s*.42,0,1,.41,.36),10),
      ball(.015, '#385052', mat(x,.968,1.462,0,s*.42,0,1,1,.45),8),
      ball(.008,BLACK,mat(x,.968,1.468),6),
      ball(.0038,WHITE,mat(x-.004,.973,1.476),5),
      taper([[s*.032,.966,1.465],[s*.071,.985,1.457],[s*.115,.977,1.422]],.005,.003,brow,6,4),
      taper([[s*.033,1.01,1.464],[s*.082,1.025,1.449],[s*.126,1.012,1.42]],.009,.003,brow,6,4),
      ball(.037,sk,mat(s*.165,.936,1.244,0,0,0,.56,1.42,.78),8));
    if (long) g.push(paint(new THREE.TorusGeometry(.032,.006,4,12),'#dcb566',mat(s*.184,.868,1.25,0,s*1.3)));
  }
  g.push(taper([[0,.995,1.458],[0,.936,1.477],[0,.906,1.496]],.014,.022,sk,6),
    ball(.022,sk,mat(0,.904,1.49,0,0,0,1.13,.76,1)),
    taper([[-.05,.854,1.452],[0,.849,1.462],[.05,.854,1.452]],.008,.006,lips,7),
    ball(.021,lips,mat(0,.84,1.455,0,0,0,1.72,.44,.4),8));
  // Combed hair on the scalp: forehead, over the ears, down to the nape.
  const strand = (a, k = 1) => hr.clone().multiplyScalar(k * (.78 + .13 * Math.sin(a * 17) + .09 * Math.sin(a * 41)));
  g.push(onHead(fitted(SKULL, 48, 9, a => { const f = Math.abs(a - Math.PI); return lerp(lerp(.128, .02, smooth(.55, 1.25, f)), -.15, smooth(1.5, 2.3, f)); }, () => .238,
    (t, a) => t === 1 ? -1 : lerp(-.006, .022 + .003 * Math.sin(a * 17), Math.min(1, t * 5)) + .03 * smooth(.6, .9, t), (z, _, t, a) => strand(a, .9 + .2 * t))));
  if (long) { // three layers, longest underneath. They share one wave in the shader.
    for (const [row, n, root, fall, end, wide] of [[0, 13, -.06, -.15, -.62, .05], [1, 14, .05, -.07, -.42, .034], [2, 12, .15, .015, -.12, .032]]) for (let i = 0; i < n; i++) {
      const u = Math.sin((i / (n - 1) - .5) * Math.PI), j = Math.sin(i * 12.9 + row * 7.3), w = lerp(.15, .1, row / 2);
      const x = u * w, y = .966 + root - Math.abs(u) * .05 + (i % 3 - 1) * .036 * Math.abs(u), back = 1.27 - .16 * Math.sqrt(1 - u * u * .8);
      const tip = end + .16 * j, low = .966 + fall - Math.abs(u) * .06 + (i % 3 - 1) * .05;
      const p = hairLock([[x * .9, y, back + .05], [x * 1.12, y + .012, back - .07], [x * 1.25 + j * .01, low + .05, lerp(back, tip, .4)], [x * 1.15 - j * .025, low + .03 * j, lerp(back, tip, .72)], [x * .8 + j * .05, low - .035 + .035 * Math.sin(i * 2), tip]],
        wide * (.8 + .2 * Math.cos(i * 3)) * (1 - .3 * Math.abs(u)), hr.clone().multiplyScalar(.66 + .12 * row + .17 * j), u * 1.25);
      p.hair = true; g.push(p);
    }
  }
  if (beard) {
    // A full beard along the jaw, cut under the lip and joined to the hair.
    g.push(onHead(fitted(SKULL, 26, 7, a => -.232 - .05 * (1 - smooth(0, .8, Math.abs(a - Math.PI))), a => lerp(lerp(-.148, -.095, smooth(.18, .5, Math.abs(a - Math.PI))), .045, smooth(.7, 1.36, Math.abs(a - Math.PI))),
      (t, a) => lerp(-.004, .012 + .022 * (1 - smooth(.2, 1.1, Math.abs(a - Math.PI))), Math.min(1, (1 - t) * 4)) + .003 * Math.sin(a * 21), (z, _, t, a) => strand(a, .86), Math.PI - 1.42, Math.PI + 1.42)));
    for (const s of [-1, 1]) g.push(taper([[s*.004,.876,1.476],[s*.04,.874,1.464],[s*.082,.846,1.428]],.014,.004,strand(1),6,5));
  }
}

function merHat(g, hat, cop) {
  // Everything sits on the same oval: a little wider than the hair at the temples.
  const on = (y, rx = 0) => mat(0, y, 1.268, rx, 0, 0, 1, 1, 1.12), felt = '#26282f', gold = '#e0ac45';
  if (hat === 'bowler') g.push(paint(new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2), felt, mat(0, 1.098, 1.268, -.07, 0, 0, .203, .182, .226)),
    cyl(.206, .206, .036, 20, '#7a3d31', on(1.113, -.07)), cyl(.292, .285, .014, 24, felt, on(1.095, -.07)), paint(new THREE.TorusGeometry(.29, .011, 5, 24), felt, on(1.1, -.07).multiply(mat(0, 0, 0, Math.PI / 2))));
  if (hat === 'crown') {
    g.push(paint(new THREE.CylinderGeometry(.204, .192, .045, 24, 1, true), gold, on(1.112, -.1)), paint(new THREE.TorusGeometry(.193, .009, 5, 24), '#f4cf71', on(1.09, -.1).multiply(mat(0, 0, 0, Math.PI / 2))), paint(new THREE.TorusGeometry(.204, .007, 5, 24), '#f4cf71', on(1.134, -.1).multiply(mat(0, 0, 0, Math.PI / 2))));
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9, tall = i ? .062 : .092, at = on(1.134, -.1).multiply(mat(Math.sin(a) * .204, tall / 2, Math.cos(a) * .204, 0, a)); g.push(cyl(.004, .026, tall, 4, gold, at), ball(.0105, i % 3 ? '#fff4dc' : '#e2486f', at.clone().multiply(mat(0, tall / 2, 0)), 6)); }
  }
  if (cop) { const navy = '#17233f', dark = '#0b1020';
    g.push(cyl(.205, .2, .055, 20, dark, on(1.112, -.08)), cyl(.268, .206, .075, 20, navy, on(1.176, -.08)), cyl(.21, .268, .022, 20, navy, on(1.224, -.08)),
      paint(new THREE.CylinderGeometry(.212, .222, .012, 16, 1, false, -1.15, 2.3), dark, mat(0, 1.108, 1.31, .14, 0, 0, .93, 1, 1.15)), cyl(.036, .036, .016, 6, '#ffd23d', mat(0, 1.178, 1.523, 1.3))); }
}

function merGeo({ skin, hair, tail, top, long, cop, hat, beard }) {
  const sk = col(skin), tl = col(tail), t2 = tl.clone().lerp(WHITE, .35), tp = col(top), hr = col(hair), g = [];
  const scales = (c, z, a) => c.multiplyScalar(.66 + .18 * Math.cos(26 * z + Math.cos(a * 12)));
  g.push(solidLoft([[-2.3, .05, .06, -.1], [-1.6, .12, .13, -.08], [-.8, .24, .24, -.04], [0, .33, .29, 0], cop ? [.35, .27, .23, .06] : [.3, .2, .16, .05]], 40, 24, (z, a) => scales(tl.clone(), z, a).lerp(t2, .58 * smooth(.65, 2.7, a))));
  for (const s of [-1,1]) g.push(fluke(s, tl),
    fin([0,0,s*.26,-.12,s*.33,-.47,0,-.2],.014,'xz',t2,mat(s*.23,0,-.28,0,0,-s*.42)));
  const shoulder = long ? .28 : .317;
  const torso = [[.25,.27,.22,.05],[.47,.235,.178,.144],[.67,.222,.174,.263],[.93,shoulder,.206,.456],[1.074,shoulder,.155,.565],[1.2,.097,.09,.66]];
  g.push(solidLoft(torso, 26, 18, (z, a) => cop ? tp.clone().multiplyScalar(.54+.32*Math.sin(a)+.1*Math.cos(14*a)) : sk));
  if (!cop) {
    // The tail's scales climb into a bodice, turning from tail to costume colour.
    // It is cut low behind the shoulders. On mermen it stops at the ribs.
    const edge = a => { const f = Math.abs(a - Math.PI); return long ? lerp(1.05 - .035 * Math.exp(-((f / .22) ** 2)), .68, smooth(.75, 2.5, f)) : lerp(.6, .48, smooth(.4, 2.6, f)); };
    g.push(fitted([[-.06,.334,.292,-.002],[.12,.314,.268,.016], ...torso], 32, 20, () => -.05, edge, t => .016 * Math.sin(Math.PI * Math.min(1, .12 + t * .6)) - (t === 1 ? .012 : 0),
      (z, a, t) => { const c = scales(tl.clone(), z, a).lerp(t2, .58 * smooth(.65, 2.7, a) * (1 - smooth(.1, .5, z))); return c.lerp(scales(tp.clone(), z, a).multiplyScalar(1.12), smooth(.25, long ? .72 : .6, z) * (long ? 1 : .55)).lerp(long ? WHITE : t2, t > .94 ? .35 : 0); }));
  }
  g.push(taper([[0,.576,1.104],[0,.71,1.174],[0,.86,1.255]],.104,.081,sk,6,10));
  merHead(g,sk,hr,long,beard);
  const trim = tp.clone().lerp(col('#ffd58a'),.58);
  for (const s of [-1,1]) {
    const elbow = [s*.417,.321,cop?1.37:1.18], wrist = cop?[s*.138,.315,1.75]:[s*.49,.107,1.566];
    g.push(ball(cop ? .112 : .102,cop?tp:sk,mat(s*shoulder*.87,.535,1.044),12),
      taper([[s*shoulder*.87,.535,1.044],[s*.353,.47,1.1],elbow],.092,.059,cop?tp:sk,8),
      ball(.06,sk,mat(...elbow),8),ball(.038,sk,mat(...wrist),6),taper([elbow,wrist],.063,.036,sk,7));
    if (cop) g.push(taper([[s*shoulder*.87,.535,1.044],[s*.353,.47,1.1],[s*.377,.423,1.19]],.106,.087,tp,7),
      taper([[s*.371,.437,1.163],[s*.383,.411,1.208]],.092,.087,trim,2));
    const hand = mat(...wrist, cop?0:.43, cop?-s*.89:0, s*.27);
    g.push(ball(.049,sk,hand.clone().multiply(mat(0,0,.056,0,0,0,1,.56,1.48)),8));
    for (let i = 0; i < 4; i++) {
      const x = s*(i-1.5)*.021;
      g.push(taper([[x,0,.096],[x*1.1,-.009,.14],[x*1.19,-.023,.179-Math.abs(i-1)*.014]],.012,.006,sk,4,4).applyMatrix4(hand));
    }
    g.push(taper([[-s*.036,0,.035],[-s*.067,-.008,.09],[-s*.058,-.018,.116]],.017,.009,sk,4,5).applyMatrix4(hand));
  }
  merHat(g, hat, cop);
  if (hat === 'bag') g.push(box(.12,.32,.42,'#754124',mat(.5,-.13,1.66)),
    box(.13,.055,.425,'#ac7146',mat(.5,.01,1.66)),
    taper([[.5,0,1.55],[.5,.088,1.63],[.5,0,1.77]],.016,.016,'#613721',7));
  if (cop) { g.push(cyl(.06, .06, .03, 6, '#ffd23d', mat(.14, .66, 1.16, 1)));
    g.push(cyl(.05, .06, 1.7, 7, '#59636d', mat(0, .33, 2.05, Math.PI / 2))); g.push(box(.1, .24, .5, '#5a3a24', mat(0, .25, 1.45))); g.push(cyl(0, .1, .3, 4, '#dfe9ee', mat(0, .33, 3.02, Math.PI / 2))); g.push(cyl(.11, .11, .16, 8, '#ffb52e', mat(0, .42, 1.8, 0, 0, Math.PI / 2))); }
  const mesh = merge(g).scale(1.25, 1.25, 1.25);
  if (long) { // how freely each point drifts: 0 at the scalp, 1 at the tips
    const sway = new Float32Array(mesh.attributes.position.count); let o = 0;
    for (const p of g) { const q = p.attributes.position; if (p.hair) for (let i = 0; i < q.count; i++) sway[o + i] = smooth(1.12, -.5, q.getZ(i)); o += q.count; }
    mesh.setAttribute('sway', new THREE.BufferAttribute(sway, 1));
  }
  return mesh;
}
function octopusGeo() {
  const skin = '#b54743', g = [
    ball(.68, skin, mat(0, .52, -.16, -.51, 0, 0, .96, 1.22, 1), 18),
    ball(.54, '#c95846', mat(0, .14, .32, 0, 0, 0, 1.1, .87, 1), 14)];
  for (let i = 0; i < 8; i++) {
    const a = TAU * i / 8, curl = i % 2 ? .44 : -.36;
    const path = Array.from({length: 9}, (_, j) => {
      const t = j / 8, r = .35 + .95 * Math.sin(t * 2);
      return [r * Math.cos(a + t * curl), -.1 + .63 * r * Math.sin(a + t * curl) - .45 * Math.sin(t * 3),
        .32 - (2.05 + .22 * Math.cos(3 * a)) * t + .12 * Math.sin(8 * t)];
    });
    g.push(taper(path, .19, .012, i % 2 ? skin : '#cc6149', 18));
    for (let j = 1; j <= 6; j++) {
      const [x,y,z] = path[j], r = .18 - j * .021;
      g.push(ball(r * .41, '#f3bc96', mat(x, y - r, z), 5));
    }
  }
  for (const s of [-1,1]) {
    g.push(ball(.158, skin, mat(s * .415, .35, .62)),
      ball(.114, '#dfb15e', mat(s * .446, .356, .687)),
      ball(.088, BLACK, mat(s * .47, .36, .766, 0, s * .4, 0, 1, .29, .32)));
  }
  g.push(cyl(.4, .4, .05, 16, '#222633', mat(0, 1.19, -.4, -.3)),
    cyl(.27, .27, .55, 16, '#222633', mat(0, 1.45, -.48, -.3)),
    cyl(.275, .275, .08, 16, '#974336', mat(0, 1.28, -.43, -.3)));
  return merge(g);
}

function seahorseGeo() {
  const c = '#ce8536', d = '#99522c';
  const path = [[0, 1.05, .17], [0, .84, -.18], [0, .4, 0], [0, -.13, -.08]];
  for (let i = 0; i <= 16; i++) {
    const a = i * .365, r = .55 - i * .028;
    path.push([0, -.68 - r * Math.sin(a), .29 - r * Math.cos(a)]);
  }
  const g = [taper(path, .218, .009, c, 48, 10),
    ball(.365, '#e7a448', mat(0, .26, .04, 0, 0, 0, .66, 1.36, .94)),
    ball(.285, c, mat(0, 1.04, .12, .25, 0, 0, .79, 1, 1.2)),
    cyl(.059, .12, .53, 10, c, mat(0, .91, .55, 1.88)),
    cyl(.075, .074, .055, 10, d, mat(0, .83, .806, 1.88)),
    fin([0, -.35, -.24, -.18, -.27, .18, .06, .31], .018, 'yz', '#d19a59', mat(0, .34, -.27))];
  for (const s of [-1,1]) {
    g.push(ball(.075, '#f3cc78', mat(s * .18, 1.08, .28)), ball(.046, BLACK, mat(s * .22, 1.08, .31)));
    for (let i = 0; i < 7; i++) g.push(ball(.031, '#ffe2a0', mat(s * .22, .54 - i * .08, .09 + .05 * Math.sin(i)), 6));
  }
  for (let i = 0; i < 5; i++) g.push(cyl(0, .07, .23, 6, d, mat(0, 1.33 - i * .106, .01 - i * .083, -.48 - i * .24)));
  return merge(g);
}

const CITIZENS = [
  { say: 'mermaid', mode: 1, make: () => merGeo({ skin: '#f0b890', hair: '#e8442f', tail: '#17a58c', top: '#b45cff', long: 1 }) },
  { say: 'mermaid', mode: 1, make: () => merGeo({ skin: '#8a5636', hair: '#2a1d2c', tail: '#ff7a59', top: '#ffd23d', long: 1, hat: 'crown' }) },
  { say: 'mermaid', mode: 1, make: () => merGeo({ skin: '#7fd0c0', hair: '#f6e27a', tail: '#5a6bff', top: '#ff5fa2', long: 1 }) },
  { say: 'merman', mode: 1, make: () => merGeo({ skin: '#d99a6c', hair: '#5a3a22', tail: '#2f6fd0', top: '#e8eef0', hat: 'bowler', beard: 1 }) },
  { say: 'merman', mode: 1, make: () => merGeo({ skin: '#6a4630', hair: '#dfe3e6', tail: '#7bc043', top: '#3a4660', hat: 'bag', beard: 1 }) },
  { say: 'turtle', mode: 2, make() { const g = []; const sh = paint(new THREE.SphereGeometry(1, 48, 24), (x, y, z) => y < -.05 ? col('#e9d9a0') : col('#493c25').lerp(col('#907538'), .3 + .34 * y + .21 * Math.cos(16 * z + 2 * Math.cos(x * 10))), mat(0, 0, 0, 0, 0, 0, 1, .5, 1.25)); for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12;
    g.push(taper(Array.from({length: 5}, (_, j) => {
      const t = .56 + j * .25;
      return [Math.sin(t) * Math.cos(a), .51 * Math.cos(t), 1.25 * Math.sin(t) * Math.sin(a)];
    }), .012, .018, '#473b25', 6, 4));
  }
  for (const t of [.56, 1.07, 1.49]) g.push(paint(new THREE.TorusGeometry(Math.sin(t), .014, 4, 36), '#473b25', mat(0, .5 * Math.cos(t), 0, Math.PI / 2, 0, 0, 1, 1.25, 1)));
  g.push(sh, ball(.36, '#8fae5c', mat(0, .1, 1.5, 0, 0, 0, .9, .85, 1.2)), cyl(.18, .2, .5, 8, '#8fae5c', mat(0, .05, 1.2, 1.5))); for (const s of [-1, 1]) { g.push(fin([0, .3, s * .8, .08, s * 1.48, -.85, s * 1.25, -.81, s * .64, -.45, 0, -.2], .08, 'xz', '#7d9a50', mat(s * .7, 0, .7))); g.push(fin([0, .2, s * .7, -.4, s * .2, -.4], .07, 'xz', '#7d9a50', mat(s * .5, 0, -.9))); g.push(ball(.06, BLACK, mat(s * .25, .22, 1.72), 6));  } return merge(g); } },
  { say: 'octopus', mode: 0, make: octopusGeo },
  { say: 'seahorse', mode: 0, make: seahorseGeo },
  { say: 'commuter fish', mode: 0, make() { const o = col('#ff8a2a'), w = col('#fff6e8'), g = [solidLoft([[-1.3, .05, .16], [-.9, .16, .3], [-.2, .34, .62], [.4, .34, .58], [.85, .2, .32], [1.05, .06, .1]], 60, 20, (z, a) => {
    const band = Math.min(Math.abs(z - .43), Math.abs(z + .32 - .1 * Math.cos(a)), Math.abs(z + 1.04));
    return band < .105 ? w : band < .164 ? col('#352e2b') : o.clone().multiplyScalar(.61 + .39 * Math.sin(a));
  }), fin([0, 0, -.6, .55, -.45, 0, -.6, -.55], .05, 'yz', o, mat(0, 0, -1.2)), fin([-.5, 0, .4, 0, 0, .35, -.4, .3], .05, 'yz', o, mat(0, .55, 0)), cyl(.36, .36, .04, 12, '#2a2d38', mat(0, .56, .5, .2)), ball(.25, '#2a2d38', mat(0, .62, .5), 9), box(.14, .4, .55, '#6b4423', mat(.45, -.35, .3))]; for (const s of [-1, 1]) { g.push(ball(.082, '#d8a759', mat(s * .26, .12, .72), 8), ball(.048, BLACK, mat(s * .32, .12, .77), 6), fin([0, 0, s * .4, -.35, 0, -.35], .04, 'xz', o, mat(s * .3, -.1, .3))); } return merge(g); } },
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
