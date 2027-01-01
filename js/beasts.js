// ---------------------------------------------------------------------------
// beasts.js: tools shared by the colossal monsters, and the list of them.
//
// sculpt() turns a list of soft shapes into one smooth skin, the way clay is
// pressed together, so muscles and necks blend instead of looking like stacked
// balls. beastMat() gives that skin scales, wrinkles and glowing cracks.
// Bodies face +z and are measured in metres.
// ---------------------------------------------------------------------------
const Sculpt = {
  // shapes: rod = capsule that can change thickness, egg = ellipsoid. k = how softly it blends in
  rod: (a, b, r0, r1, k = 4, bone = 0, o) => ({ rod: 1, a, b, r0, r1, k, bone, ...o }),
  egg: (c, r, k = 4, bone = 0, o) => ({ c, r, k, bone, ...o }),
  // the same shape on both sides
  pair(s, boneR) { const f = p => p && [-p[0], p[1], p[2]]; return [s, { ...s, a: f(s.a), b: f(s.b), c: f(s.c), bone: boneR ?? s.bone }]; },
  dist(s, x, y, z) {
    if (s.rod) {
      const { a, b } = s, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
      return Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - lerp(s.r0, s.r1, t);
    }
    const px = (x - s.c[0]) / s.r[0], py = (y - s.c[1]) / s.r[1], pz = (z - s.c[2]) / s.r[2], k0 = Math.hypot(px, py, pz);
    return k0 < 1e-4 ? -Math.min(...s.r) : k0 * (k0 - 1) / Math.hypot(px / s.r[0], py / s.r[1], pz / s.r[2]);
  },
  field(L, x, y, z) {
    let d = 1e3;
    for (const s of L) { const q = this.dist(s, x, y, z), k = s.k; if (s.cut) { const h = Math.max(k - Math.abs(d + q), 0) / k; d = Math.max(d, -q) + h * h * k * .25; } else { const h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * .25; } }
    return d;
  },
};
// Surface nets over the blocks that touch the surface. Returns an indexed geometry
// with colours, and with bone weights when `bones` is set.
// o: { cell, colour(x, y, z, nx, ny, nz, shade, shape), extra(x, y, z) -> [4], keep(x, y, z), bones, soft }
function sculpt(shapes, o) {
  const c = o.cell, B = 8, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const s of shapes) if (!s.cut) for (let i = 0; i < 3; i++) { const p = s.rod ? [Math.min(s.a[i] - s.r0, s.b[i] - s.r1), Math.max(s.a[i] + s.r0, s.b[i] + s.r1)] : [s.c[i] - s.r[i], s.c[i] + s.r[i]]; lo[i] = Math.min(lo[i], p[0] - c * 3); hi[i] = Math.max(hi[i], p[1] + c * 3); }
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / c / B) * B + 1), sx = n[0], sxy = n[0] * n[1], val = new Float32Array(sxy * n[2]).fill(NaN), vid = new Int32Array(val.length).fill(-1), half = B * c * .87, blocks = [];
  for (let k = 0; k < n[2] - 1; k += B) for (let j = 0; j < n[1] - 1; j += B) for (let i = 0; i < n[0] - 1; i += B) {
    const x = lo[0] + (i + B / 2) * c, y = lo[1] + (j + B / 2) * c, z = lo[2] + (k + B / 2) * c, D = shapes.map(s => Sculpt.dist(s, x, y, z)), near = Math.min(...D.map((d, q) => shapes[q].cut ? 1e9 : d)); if (near > half * 1.6 + 5) continue;
    const L = shapes.filter((s, q) => D[q] < Math.max(near, 0) + half * 2.4 + s.k); if (Math.abs(Sculpt.field(L, x, y, z)) > half * 2.2) continue; blocks.push([i, j, k, L]);
  }
  for (const [i0, j0, k0, L] of blocks) for (let k = k0; k <= k0 + B; k++) for (let j = j0; j <= j0 + B; j++) for (let i = i0; i <= i0 + B; i++) { const q = i + j * sx + k * sxy; if (val[q] !== val[q]) val[q] = Sculpt.field(L, lo[0] + i * c, lo[1] + j * c, lo[2] + k * c); }
  const pos = [], nor = [], cols = [], ex = [], si = [], sw = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (const [i0, j0, k0, L] of blocks) for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) {
    const q = i + j * sx + k * sxy; let m = 0; for (let e = 0; e < 8; e++) { v[e] = val[q + (e & 1) + (e >> 1 & 1) * sx + (e >> 2) * sxy]; if (v[e] < 0) m |= 1 << e; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); w++; }
    x = lo[0] + (i + x / w) * c; y = lo[1] + (j + y / w) * c; z = lo[2] + (k + z / w) * c; if (o.keep && !o.keep(x, y, z)) continue;
    const e = c * .6, f = (a, b, d) => Sculpt.field(L, a, b, d); let nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const u = o.ao || c * 3, shade = clamp(.35 + .65 * Math.min(f(x + nx * u, y + ny * u, z + nz * u) / u, 1), .2, 1);   // creases are darker
    vid[q] = pos.length / 3; pos.push(x, y, z); nor.push(nx, ny, nz); ex.push(...(o.extra ? o.extra(x, y, z) : [0, 0, 0, 0]));
    const near = L.filter(s => !s.cut).map(s => [Sculpt.dist(s, x, y, z), s]).sort((a, b) => a[0] - b[0]), C = o.colour(x, y, z, nx, ny, nz, shade, near[0][1]); cols.push(C.r * shade, C.g * shade, C.b * shade);
    if (o.bones) { const W = new Map(); for (const [d, s] of near) { const g = Math.exp((near[0][0] - d) / (o.soft || 4)); if (g > .02) W.set(s.bone, Math.max(W.get(s.bone) || 0, g)); } const T = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = T.reduce((a, t) => a + t[1], 0); for (let t = 0; t < 4; t++) { si.push(T[t]?.[0] ?? 0); sw.push(T[t] ? T[t][1] / sum : 0); } }
  }
  for (const [i0, j0, k0] of blocks) for (let k = Math.max(k0, 1); k < k0 + B; k++) for (let j = Math.max(j0, 1); j < j0 + B; j++) for (let i = Math.max(i0, 1); i < i0 + B; i++) {
    const q = i + j * sx + k * sxy, a = val[q] < 0;
    for (const [step, d1, d2] of [[1, sx, sxy], [sx, sxy, 1], [sxy, 1, sx]]) { if ((val[q + step] < 0) === a) continue; const A = vid[q], b = vid[q - d1], C = vid[q - d1 - d2], D = vid[q - d2]; if (A < 0 || b < 0 || C < 0 || D < 0) continue; a ? idx.push(A, b, C, A, C, D) : idx.push(A, C, b, A, D, C); }
  }
  const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); set('position', pos, 3); set('normal', nor, 3); set('color', cols, 3); set('aX', ex, 4); if (o.bones) { set('skinIndex', si, 4); set('skinWeight', sw, 4); } g.setIndex(idx); return g;
}
// Joins sculpted skins with teeth, claws and fins. Parts are [geometry, bone, extra].
function assemble(parts, bones) {
  const keys = { position: 3, normal: 3, color: 3, aX: 4, ...(bones ? { skinIndex: 4, skinWeight: 4 } : {}) }, n = parts.reduce((a, p) => a + p[0].attributes.position.count, 0), out = new THREE.BufferGeometry(), idx = []; let base = 0;
  const A = {}; for (const k in keys) A[k] = new Float32Array(n * keys[k]);
  for (const [g, bone = 0, extra] of parts) {
    const m = g.attributes.position.count; for (const k in keys) { const s = keys[k]; if (g.attributes[k]) A[k].set(g.attributes[k].array, base * s); else for (let i = 0; i < m; i++) A[k].set(k === 'skinIndex' ? [bone, 0, 0, 0] : k === 'skinWeight' ? [1, 0, 0, 0] : typeof extra === 'function' ? extra(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : extra || [0, 0, 0, 0], (base + i) * s); }
    if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < m; i++) idx.push(base + i); base += m;
  }
  for (const k in keys) out.setAttribute(k, new THREE.BufferAttribute(A[k], keys[k])); out.setIndex(idx); return out;
}
// Skin. aX = jaw, fin, heat, plain (1 = no scales: teeth, eyes, horn). uH = heat, how far a charge has climbed, hurt flash, wound
// o: { size: metres per big scale, deep: how proud they stand, hot: colour of the cracks, bend: vertex code, uniforms }
function beastMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.side ?? THREE.FrontSide }); m.defines = { ...m.defines, GLOSS: (o.gloss ?? .5).toFixed(2) }; m.uH = { value: { x: 0, y: -1, z: 0, w: 0 } }; const hot = col(o.hot || '#ff5a1e');
  const vertex = s => { Object.assign(s.uniforms, o.uniforms); s.vertexShader = `attribute vec4 aX; varying vec4 vX; varying vec3 vR, vRN;\n${o.head || ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvX=aX; vR=position;\n#ifdef LAMBERT\nvRN=normal;\n#endif\n${o.bend || ''}`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.bendNormal || ''}`); };
  m.onBeforeCompile = s => {
    s.uniforms.uH = m.uH; s.uniforms.uHot = { value: hot }; vertex(s);
    const lib = `#define K1 ${(1 / 9 / (o.size || 3)).toFixed(4)}\n#define K2 ${(1 / 9 / (o.size || 3) * 3.7).toFixed(4)}\n#define DEEP ${(o.deep ?? .3).toFixed(3)}\nuniform vec4 uH; uniform vec3 uHot; varying vec4 vX; varying vec3 vR, vRN; float bCrack;
      vec4 tri(vec3 q,float k){ vec3 w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 p=q*k; return texture2D(oN,p.zy)*w.x+texture2D(oN,p.xz)*w.y+texture2D(oN,p.xy)*w.z; }
      float relief(vec3 q){ vec4 a=tri(q,K1); return (-smoothstep(.25,.95,a.a)+(a.b-.5)*1.4-smoothstep(.3,1.,tri(q,K2).a)*.3*smoothstep(140.,20.,length(vViewPosition)))*DEEP; }
      // tilt the surface by how the relief changes from this pixel to its neighbours
      vec3 bump(vec3 N,vec3 sp){ float h=relief(vR), hx=relief(vR+dFdx(vR))-h, hy=relief(vR+dFdy(vR))-h; vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1), k=(1.-vX.w)*smoothstep(330.,60.,length(sp)); vec3 g=sign(det)*(hx*r1+hy*r2)*k; return normalize(abs(det)*N-g+N*1e-7); }`;
    s.fragmentShader = s.fragmentShader.replace('void main() {', () => lib + 'void main() {').replace('#include <color_fragment>', `#include <color_fragment>
      { vec4 a=tri(vR,K1), b=tri(vR,K2), c=tri(vR,.013); float sc=1.-vX.w, nr=smoothstep(140.,20.,length(vViewPosition)), groove=smoothstep(.25,.95,a.a), fine=smoothstep(.3,1.,b.a)*nr;
        diffuseColor.rgb*=mix(1.,(1.-.5*groove)*(1.-.25*fine)*(.72+.6*b.b)*(.55+.9*c.b),sc);
        float v=abs(c.b-.5+(a.b-.5)*.35); bCrack=smoothstep(.055,.0,v)*vX.z; diffuseColor.rgb*=1.-.6*smoothstep(.13,.03,v)*vX.z; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bump(normal,-vViewPosition);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float wave=smoothstep(uH.y-.02,uH.y-.16,vR.${o.climb || 'y'}*${(o.climbK || .005).toFixed(5)})*step(0.,uH.y); oGlow+=uHot*(bCrack*(uH.x*(.6+.4*sin(oT.x*1.7+vR.y*.05))+wave*2.4)+vX.z*wave*.12); oGlow+=diffuseColor.rgb*vec3(1.,.35,.3)*uH.z*.8; totalEmissiveRadiance+=diffuseColor.rgb*${(o.lift ?? .05).toFixed(3)}; }`);
  };
  m.customProgramCacheKey = () => 'beast-' + (o.key || 'skin');
  // the same bend for shadows
  if (o.bend) { const d = m.shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = vertex; d.customProgramCacheKey = () => 'beast-depth-' + o.key; }
  return m;
}
// a curved spike: tooth, claw or horn
const spike = (pts, r, c, tip, n = 8) => { const L = pts[pts.length - 1], F = pts[0], t = Math.hypot(L[0] - F[0], L[1] - F[1], L[2] - F[2]), a = col(c), b = col(tip || c); return taper(pts, r, r * .06, (x, y, z) => a.clone().lerp(b, clamp(Math.hypot(x - F[0], y - F[1], z - F[2]) / t, 0, 1)), n, 7); };

// --- all the monsters -------------------------------------------------------------
// Each has: name, tag, icon, hp, max, prize, pos, on, targets(), hurt(), update(dt), alive()
const Beasts = {
  L: [], bar: null,
  init() { for (const b of this.L) b.init(G.scene); },
  *targets() { for (const b of this.L) if (b.on && b.alive()) yield* b.targets(); },
  // One bang can touch many parts of the same monster. It only counts once.
  hurt(p, n, at) {
    const b = p.beast; if (!b.alive()) return; if (b.hitT === G.t) { const more = n - b.hitN; if (more <= 0) return; b.hitN = n; n = more; } else { b.hitT = G.t; b.hitN = n; }
    n *= p.soft || 1; b.hp -= n; if(b===Kaiju && Cinder.story) b.hp=Math.max(1,b.hp); b.sore = 14; b.flash = 1; FX.bubbles(at, 14, 6, .5); FX.puff(at, 4, 4, 1, 5, b.blood, .55, 1.1);
    if (b.hp <= 0) { b.hp = 0; P.cash += b.prize; ui.big(b.beaten[0], '#ffd23d', `${b.beaten[1]}, S$${b.prize.toLocaleString('en-US')}`, 5); ui.stats(); Sound.boom(P.pos); Sound.star(); G.shake = 1; b.fall(); store(); } else b.stung?.(n);
  },
  update(dt) { for (const b of this.L) { b.sore = Math.max(0, (b.sore || 0) - dt); b.flash = damp(b.flash || 0, 0, 5, dt); b.update(dt); } },
  radar(edge) { for (const b of this.L) if (b.alive() && (!b.quiet || b.angry)) edge(b.pos.x, b.pos.z, 13, b.tint, b.icon); edge(Gladys.pos.x, Gladys.pos.z, 13, '#9ff0c0', 'G'); },
  // a health bar for whichever monster is after you
  hud() { const b = this.L.find(b => b.alive() && b.on && (b.sore > 0 || b.angry)), e = $('beast'); e.classList.toggle('show', !!b && G.mode === 'play'); if (b) { e.querySelector('span').textContent = b.name; e.querySelector('i').style.width = b.hp / b.max * 100 + '%'; } },
  // keep the shark outside a solid ball. Returns true on contact
  push(p, r) { const d = _d.copy(P.pos).sub(p), l = d.length(), m = r + (P.veh ? P.veh.d.r : 1.5); if (l >= m || l < .01) return false; d.multiplyScalar(1 / l); P.pos.addScaledVector(d, m - l); const v = P.vel.dot(d); if (v < 0) P.vel.addScaledVector(d, -v); return true; },
  // deep growl, loud for anyone nearby
  roar(p, f = 60, len = 3) { const g = clamp(1.3 - p.distanceTo(P.pos) / 420, 0, 1); Sound.tone(f, f * .45, len, 'sawtooth', .3 * g); Sound.tone(f * 1.49, f * .6, len * .9, 'square', .1 * g); Sound.noise(f * 6, .8, len, .55 * g, 'bandpass', f * 2.2); Sound.tone(f * .5, f * .3, len * 1.2, 'sine', .5 * g); G.shake = Math.max(G.shake, .55 * g); },
};
