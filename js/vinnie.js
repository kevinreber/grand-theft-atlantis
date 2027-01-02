// ---------------------------------------------------------------------------
// vinnie.js: the shark you play, a shortfin mako in a holiday shirt, aviators and
// a gold chain. Skin and cloth come from realism.js. He faces +z.
// ---------------------------------------------------------------------------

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

// [z, half width, half height, centre y] from tail to nose
const MAKO = [[-3.1, .15, .085, .12], [-2.5, .17, .17, .1], [-1.6, .36, .42, .04], [-.6, .68, .74, 0], [.4, .85, .9, 0], [1.2, .82, .84, .02], [1.9, .66, .62, .08], [2.5, .42, .36, .14], [2.84, .22, .16, .16], [2.98, .065, .05, .17], [3, .002, .002, .17]];
// The mouth is an oval under the snout. The same oval is hollowed out of the head
// and filled by the lower jaw, so the two close into one shape.
const MOUTH = { z: 1.93, w: .47, l: .55 }, HINGE = [0, -.3, 1.5];
const mouthAt = (x, z) => Math.hypot(x / MOUTH.w, (z - MOUTH.z) / MOUTH.l);
const chinAt = (x, z) => { const [w, h, y] = Real.sect(MAKO, z); return y - h * Math.sqrt(Math.max(1 - (x / w) ** 2, 0)); }; // underside of the head

function makoSkin() {
  const back = col('#364b5e'), side = col('#75899a'), pale = col('#dcdbd0'), scar = col('#a9b4b8'), lip = col('#8d7c78'), gum = col('#5c2226');
  const scars = [[1, 1.98, .44, 1.74, .2], [1, 1.9, .47, 1.7, .25], [-1, 2.62, .3, 2.3, .03], [-1, -1.35, .2, -1.8, .12], [1, -1.3, -.05, -1.75, .1]]; // side, from z, y to z, y
  return (z, a, x, y) => {
    const n = noise(z * 3 + 20, a * 4 + 7), m = noise(z * 9 + 3, a * 11 + 31), edge = 1.62 + .1 * Math.sin(z * 2.1) + (n - .5) * .34 + (m - .5) * .1;
    const C = back.clone().lerp(side, smooth(.55, edge, a) * .85).lerp(pale, smooth(edge - .07, edge + .13, a)); C.multiplyScalar(.9 + .2 * m);
    for (let i = 0; i < 5; i++) { const d = (z - gillAt(i, y)) / .017, h = Math.abs(y + .04) / (.47 - i * .02); if (a > .7 && a < 2.3 && h < 1) C.multiplyScalar(1 - .82 * Math.exp(-d * d) * smooth(1, .8, h)); }
    for (const [s, z0, y0, z1, y1] of scars) if (x * s > 0) { const t = clamp(((z - z0) * (z1 - z0) + (y - y0) * (y1 - y0)) / ((z1 - z0) ** 2 + (y1 - y0) ** 2), 0, 1); C.lerp(scar, .7 * smooth(.024, .006, Math.hypot(z - z0 - t * (z1 - z0), y - y0 - t * (y1 - y0)))); }
    if (z > 2.25 && hash2(Math.round(z * 46), Math.round(a * 19)) > .88) C.multiplyScalar(.78);                          // the pores sharks sense with
    C.multiplyScalar(1 - .9 * smooth(1, .5, Math.hypot((z - 2.68 + Math.abs(x) * .1) / .05, (a - 2.02) / .13)));         // nostrils
    if (a > 1.7) { const q = mouthAt(x, z); C.lerp(lip, .55 * smooth(1.14, 1.02, q)).lerp(gum, smooth(1.02, .93, q)); }
    return C;
  };
}
const gillAt = (i, y) => 1.63 - i * .083 - (y + .04) * .1 - .1 * (y + .04) ** 2;
function makoShape(p, z, a) {
  for (let i = 0; i < 5; i++) { const d = z - gillAt(i, p[1]), h = Math.abs(p[1] + .04) / (.47 - i * .02); if (a > .7 && a < 2.3 && h < 1 && d > -.05 && d < .06) { const k = 1 + .03 * smooth(1, .75, h) * (d > 0 ? 1 - d / .06 : -.7 * (1 + d / .05)); p[0] *= k; } } // each gill is a flap with a slot behind it
  if (a > 1.7) { const q = mouthAt(p[0], z); if (q < 1) { const k = smooth(1, .8, q); p[1] = lerp(p[1], Math.max(p[1], .02 - .1 * q * q), k); } else p[1] -= .014 * smooth(1.2, 1.04, q); }
  if (z < -2.2) { const k = smooth(-2.2, -2.8, z) * Math.exp(-(((a - 1.57) / .3) ** 2)); p[0] *= 1 + .45 * k; } // keels beside the tail
}

// A tooth like a mako's: long, thin and bent back towards the throat.
function makoTooth(x, y, z, turn, len, r, up) {
  const g = new THREE.ConeGeometry(r, len, 6, 4, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / len + .5; p.setZ(i, p.getZ(i) * .6 - len * .3 * t * t); } g.computeVertexNormals();
  return paint(g, (_x, h) => col('#f6f1e4').lerp(col('#b5a48c'), smooth(-.15, -.5, h / len)), mat(x, y + (up ? -1 : 1) * len * .42, z, 0, turn, up ? Math.PI : 0));
}
// two uneven rows round the front of the mouth. hinge moves the lower ones to the jaw
function makoTeeth(up, hinge = [0, 0, 0]) {
  const L = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 19; i++) {
    const a = ((i + .5 + row * .5) / 19 - .5) * 3.1, j = hash2(i + row * 31, up ? 5 : 9), q = (up ? .955 : .8) - row * .1, x = Math.sin(a) * MOUTH.w * q, z = MOUTH.z + Math.cos(a) * MOUTH.l * q, len = (.07 + .075 * Math.cos(a * .85) ** 2) * (.8 + .4 * j) * (1 - row * .3);
    L.push(makoTooth(x - hinge[0], chinAt(x, z) + (up ? .015 : .075) - hinge[1], z - hinge[2], a + (j - .5) * .5, len, .017 + .012 * Math.cos(a), up));
  }
  return Real.as(M_SMOOTH, L);
}

// The lower jaw, measured from its hinge at the back of the mouth.
function sharkJaw() {
  const pale = col('#dcdbd0'), lip = col('#9a8580'), gum = col('#7c3a3c'), deep = col('#4a1a1e'), at = (r, v) => { const a = v * TAU, x = Math.sin(a) * MOUTH.w * r, z = MOUTH.z + Math.cos(a) * MOUTH.l * r; return [x, chinAt(x, z), z]; };
  const half = top => Real.grid(16, 56, (u, v) => { const r = .87 * u, p = at(Math.max(r, .001), v), s = Math.sqrt(1 - u * u); p[1] += top ? .035 + .075 * smooth(1, .9, u) - .09 * smooth(.88, .5, u) : .035 - .055 * s; return p.map((q, i) => q - HINGE[i]); },
    (u, v, x, y, z) => top ? gum.clone().lerp(deep, smooth(.85, .3, u)).lerp(lip, smooth(.93, 1, u)).multiplyScalar(.85 + .3 * noise(x * 20 + 9, z * 20 + 9)) : pale.clone().lerp(lip, .5 * smooth(.95, 1, u)).multiplyScalar(.9 + .2 * noise(x * 9 + 9, z * 9 + 9)), true);
  const turn = (g, d) => face(g, (p, n) => n[1] * d);
  const tongue = ball(1, '#8f5f5c', mat(0, 0, .36, 0, 0, 0, .2, .05, .3), 24), t = tongue.attributes.position; for (let i = 0; i < t.count; i++) t.setY(i, t.getY(i) + chinAt(t.getX(i), t.getZ(i) + HINGE[2]) - HINGE[1] + .05); tongue.computeVertexNormals();
  return Real.weld([Real.as([.7, 0, 0, 0], turn(half(1), 1), turn(half(0), -1), tongue), makoTeeth(false, HINGE)]);
}

// The shirt is a shell that lies over the body from hem to hem.
const HEM = [-1.15, 1.12];
function holidayShirt() {
  const g = Real.grid(72, 80, (u, v) => {
    const a = v * TAU, z = lerp(HEM[0], HEM[1], clamp((u - .02) / .96, 0, 1)), [w, h, y] = Real.sect(MAKO, z), edge = Math.min(z - HEM[0], HEM[1] - z);
    const k = u === 0 || u === 1 ? .97 : 1.05 + .05 * smooth(.13, .08, edge) ; return [Math.sin(a) * w * k, (Math.cos(a) * h + y) * k, z];
  }, () => WHITE);
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), W = 81;
  for (let i = 0; i < p.count; i++) { const v = i % W / 80, t = Math.atan2(p.getX(i), p.getY(i)) / TAU; uv[i * 2] = t + Math.round(v - t); uv[i * 2 + 1] = clamp(.5 + (p.getZ(i) + .015) * .32, .145, .855); } // the cream trim runs round the edge of each hem
  face(g, (q, m) => q[0] * m[0] + q[1] * m[1]);
  for (let i = 0; i < p.count; i += W) { const s = V().fromBufferAttribute(n, i).add(V().fromBufferAttribute(n, i + W - 1)).normalize(); n.setXYZ(i, s.x, s.y, s.z); n.setXYZ(i + W - 1, s.x, s.y, s.z); } // close the join along the back
  g.userData.uv = uv; g.userData.m = [0, .3, 0, 0]; return g;
}

// Flat aviators. The straight bridge clears the highest point of the snout under
// it. Short angled stays join it to the rims.
function aviators() {
  const g = [], brass = '#efbc49', barZ = 2.22, [, h, y] = Real.sect(MAKO, barZ - .06), barY = y + h + .027;
  g.push(box(.89, .039, .05, brass, mat(0, barY, barZ)));
  for (const side of [-1, 1]) {
    const frame = mat(side * .62, .31, 2.12, 0, -side * .42, side * .24), outline = [-.26, .14, .24, .16, .22, -.09, .03, -.25, -.21, -.15];
    g.push(fin(outline, .026, 'yz', brass, frame), fin(outline.map(v => v * .89), .012, 'yz', '#101a28', frame.clone().multiply(mat(side * .027, 0, 0))));
    const link = (a, b) => g.push(paint(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .021, 8), brass));
    link(V(side * .43, barY, barZ), V(0, .15, .14).applyMatrix4(frame)); link(V(0, .12, -.25).applyMatrix4(frame), V(side * .79, .39, 1.23));
  }
  return Real.as(M_SMOOTH, g);
}

// A gold chain with a coin. Every second link is turned.
function goldChain() {
  const g = [], gold = '#dfa945', N = 64, R = a => { const low = smooth(.3, -1, Math.cos(a)), z = 1.2 + .1 * low, [w, h, y] = Real.sect(MAKO, z); return V(Math.sin(a) * (w + .035), Math.cos(a) * (h + .035) + y - .05 * low, z); };
  for (let i = 0; i < N; i++) { const a = i / N * TAU, p = R(a), t = R(a + .02).sub(p).normalize(), o = V(Math.sin(a), Math.cos(a), 0), q = new THREE.Matrix4().makeBasis(t, o, V().crossVectors(t, o).normalize()); q.setPosition(p); g.push(paint(new THREE.TorusGeometry(.042, .0145, 6, 12), gold, q.multiply(mat(0, 0, 0, i % 2 * 1.57, 0, 0, 1.35, .85, 1)))); }
  const at = m => mat(0, -1.06, 1.34, .12).multiply(m); // the coin faces forward
  g.push(cyl(.15, .15, .035, 32, gold, at(mat(0, 0, 0, Math.PI / 2))), paint(new THREE.TorusGeometry(.15, .018, 8, 36), gold, at(mat())), paint(new THREE.TorusGeometry(.035, .011, 6, 14), gold, at(mat(0, .18, 0, 0, Math.PI / 2))));
  for (const s of [-1, 1]) g.push(fin([-.07, .07, 0, .055, .07, .07, .03, -.02, 0, -.1, -.03, -.02], .02, 'xz', '#e3bd6a', at(mat(0, 0, s * .02).multiply(mat(0, 0, 0, -Math.PI / 2))))); // a tooth on both faces
  return Real.as([0, 0, .8, .04], g);
}

function sharkGeo() {
  const { as, foil, eye } = Real, top = '#435869', dark = '#26343f', pale = '#c9cbc4', body = Real.body(MAKO, 230, 88, makoSkin(), makoShape);
  const p = body.attributes.position, ix = body.index.array, keep = []; // the part under the shirt is never seen
  for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every(k => p.getZ(ix[i + k]) > HEM[0] + .1 && p.getZ(ix[i + k]) < HEM[1] - .1)) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  body.setIndex(keep); body.userData.m = [.7, 0, 0, 0]; const shirt = holidayShirt();
  const fins = [
    foil({ a: [0, .8, .8], b: [0, .72, -.5], c: [0, 2.14, -.66], d: [0, 2.11, -.7], bow: [0, .3, .16], cut: [0, -.3, .3], th: .085, colour: top, edge: dark, nu: 26, nv: 14 }),
    foil({ a: [0, .3, -1.78], b: [0, .24, -2.08], c: [0, .56, -2.16], d: [0, .5, -2.24], bow: [0, .05, .04], cut: [0, -.05, .05], th: .03, colour: top, edge: dark }),
    foil({ a: [0, -.16, -1.95], b: [0, -.1, -2.22], c: [0, -.44, -2.3], d: [0, -.38, -2.38], bow: [0, -.05, .04], cut: [0, .05, .05], th: .028, colour: pale, edge: top }),
    foil({ a: [0, .2, -2.72], b: [0, .06, -3.24], c: [0, 1.62, -3.86], d: [0, 1.6, -3.89], bow: [0, .1, .26], cut: [0, -.34, .3], th: .065, colour: top, edge: dark, nu: 26, nv: 12 }),
    foil({ a: [0, .18, -3.24], b: [0, .04, -2.72], c: [0, -1.1, -3.7], d: [0, -1.12, -3.67], bow: [0, .28, .24], cut: [0, -.08, .22], th: .06, colour: top, edge: dark, nu: 24, nv: 12 }),
    Real.pair({ a: [.6, -.36, 1.02], b: [.6, -.42, .3], c: [2.16, -1.1, -.34], d: [2.13, -1.09, -.38], bow: [.24, .06, .24], cut: [-.08, .04, .24], th: .085, colour: top, edge: dark, nu: 26, nv: 14 }),
    Real.pair({ a: [.24, -.26, -1.38], b: [.16, -.2, -1.76], c: [.6, -.5, -1.86], d: [.5, -.48, -1.98], bow: [.05, 0, .05], cut: [0, 0, .08], th: .035, colour: top, edge: dark }),
  ];
  const eyes = [-1, 1].map(s => eye(s * .505, .285, 2.1, .072, '#15181c', '#2a3a49', [s, .12, .25]));
  const mesh = Real.weld([shirt, body, as([.75, 0, 0, 0], fins), eyes, makoTeeth(true), aviators(), goldChain()]);
  const uv = new Float32Array(mesh.attributes.position.count * 2); uv.set(shirt.userData.uv); mesh.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); // everything else samples the white margin of the print
  return mesh;
}

function vinnie() {
  const group = new THREE.Group(), skin = Real.mat(0), body = new THREE.Mesh(sharkGeo(), skin), jaw = new THREE.Mesh(sharkJaw(), Real.mat()); skin.map = holidayPrint(); jaw.position.set(...HINGE);
  // Only Vinnie needs the extra deformation. Keep his welded mesh and draw call.
  const flow = V(), compile = skin.onBeforeCompile, key = skin.customProgramCacheKey();
  skin.customProgramCacheKey = () => key + '-flow';
  skin.onBeforeCompile = (s, r) => {
    compile(s, r);
    s.uniforms.uFlow = { value: flow };
    s.vertexShader = 'uniform vec3 uFlow;\n' + s.vertexShader.replace('#include <project_vertex>', `
      float trailing=smoothstep(.45,1.15,-position.z)*smoothstep(-1.15,-1.09,position.z);
      if(aM.y>.25 && aM.y<.35){
        // Lift the loose hem outwards. Leave the tucked edge and collar fixed.
        float ripple=sin(oT.x*3.4+position.x*4.+position.z*5.);
        float fold=.034+.016*ripple+.014*position.x*uFlow.x;
        transformed.xy+=position.xy*trailing*fold*(1.+uFlow.y);
      }
      float span=smoothstep(.85,2.16,abs(position.x));
      transformed.y+=span*(.05*sin(oT.x*2.3-span)+.19*sign(position.x)*uFlow.x+.28*uFlow.z);
      transformed.z-=span*.14*uFlow.y;
      #include <project_vertex>`);
  };
  group.add(body, jaw); group.traverse(o => { o.frustumCulled = false; }); return { group, flow, thrust: 0, brake: 0, uB: skin.uB.value, jaw };
}
