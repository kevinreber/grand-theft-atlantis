// ---------------------------------------------------------------------------
// realism.js: tools for lifelike models the size of a person, a car or a ship.
//
// Each part carries a surface: [skin, cloth, metal, scales].
//   skin   0..1  wet hide with pores and mottling
//   cloth  0..1  woven and matte
//   metal  0..1  welded plates. The fourth number is then how rusty it is
//   scales       size in metres of shell pits or scales, 0 for none
// Real.weld() joins the parts. Real.mat() draws them. Everything faces +z.
// ---------------------------------------------------------------------------
const M_HIDE = [1, 0, 0, 0], M_SHELL = [.8, 0, 0, .09], M_CLOTH = [0, 1, 0, 0], M_STEEL = [0, 0, 1, .45], M_CLEAN = [0, 0, 1, .12], M_RUSTY = [0, 0, 1, 1], M_SMOOTH = [0, 0, 0, 0];
// turn a sheet so that its front is the side where out(position, normal) is positive
function face(g, out) { const p = g.attributes.position.array, n = g.attributes.normal.array, a = g.index.array; let k = 0; for (let i = 0; i < p.length; i += 3) k += out([p[i], p[i + 1], p[i + 2]], [n[i], n[i + 1], n[i + 2]]); if (k < 0) { for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); } return g; }
const Real = {
  // --- shapes ----------------------------------------------------------------
  grid(nu, nv, at, colour, wrap) { // a smooth sheet. at(u, v) -> [x, y, z], wrap joins v = 1 to v = 0
    const pos = [], rgb = [], ix = [], w = wrap ? nv : nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j < w; j++) { const p = at(i / nu, j / nv), c = colour(i / nu, j / nv, ...p); pos.push(...p); rgb.push(c.r, c.g, c.b); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = i * w + (j + 1) % w; ix.push(a, b, a + w, a + w, b, b + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); if (wrap && Real.volume(pos, ix) < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); return g;
  },
  // negative when a closed skin is inside out
  volume(p, ix) { const c = [0, 0, 0]; for (let i = 0; i < p.length; i++) c[i % 3] += p[i] * 3 / p.length; let v = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, d] = [0, 1, 2].map(k => [0, 1, 2].map(m => p[ix[i + k] * 3 + m] - c[m])); v += a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0]); } return v; },
  spline(keys, u, k) { const f = u * (keys.length - 1), i = Math.min(Math.floor(f), keys.length - 2), t = f - i, K = j => keys[clamp(j, 0, keys.length - 1)][k] ?? 0, a = K(i - 1), b = K(i), c = K(i + 1), d = K(i + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); },
  // A body swept along z. keys = [z, half width, half height, centre y] from tail to nose.
  // warp(p, z, a) can push points about: gills, lips, brows. a = 0 on top, pi underneath.
  body(keys, rings, seg, colour, warp) {
    const S = Real.spline, side = a => a > Math.PI ? TAU - a : a;
    return Real.grid(rings, seg, (u, v) => { const a = v * TAU, z = S(keys, u, 0), end = u === 0 || u === 1 ? 0 : 1, p = [Math.sin(a) * Math.max(S(keys, u, 1), .002) * end, Math.cos(a) * Math.max(S(keys, u, 2), .002) * end + S(keys, u, 3), z]; if (warp && end) warp(p, z, side(a)); return p; }, (u, v, x, y, z) => colour(z, side(v * TAU), x, y), true);
  },
  // A swimming fin: a = front of the root, b = back of the root, c = front of the tip, d = back of the tip.
  // bow curves the leading edge out, cut hollows the trailing edge, rays = number of fin rays.
  foil(o) {
    const A = V(...o.a), B = V(...o.b), C = V(...o.c), D = V(...o.d), N = V().crossVectors(C.clone().sub(A), B.clone().sub(A)).normalize(), th = o.th || .05, base = col(o.colour), edge = col(o.edge || o.colour), nu = o.nu || 12, nv = o.nv || (o.rays ? o.rays * 2 : 10), q = (p, r, m, u) => p.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(m, 2 * u * (1 - u)).addScaledVector(r, u * u);
    const M1 = A.clone().add(C).multiplyScalar(.5).add(V(...(o.bow || [0, 0, 0]))), M2 = B.clone().add(D).multiplyScalar(.5).add(V(...(o.cut || [0, 0, 0])));
    return Real.grid(nu, nv * 2, (u, w) => {
      const top = w < .5, v = top ? w * 2 : 2 - w * 2, l = q(A, C, M1, u), t = q(B, D, M2, u), p = l.clone().lerp(t, v), ray = o.rays ? .75 + .5 * Math.abs(Math.sin(v * o.rays * Math.PI)) : 1;
      if (o.rays) p.addScaledVector(t.clone().sub(l), (Math.abs(Math.sin(v * o.rays * Math.PI)) - .5) * .05 * u * (v > .05 ? 1 : 0));
      p.addScaledVector(N, (top ? 1 : -1) * th * (1 - u * .85) * Math.sqrt(Math.sin(Math.PI * v ** .7) + .0001) * ray); if (o.wave) p.addScaledVector(N, Math.sin(v * 9 + u * 4) * o.wave * u); return p.toArray();
    }, (u, w) => { const v = w < .5 ? w * 2 : 2 - w * 2, k = o.rays ? .7 + .42 * Math.abs(Math.sin(v * o.rays * Math.PI)) : .92 + .12 * Math.sin(v * 3); return base.clone().lerp(edge, clamp(Math.max(u, v * .7) ** 2 * (o.fade ?? .8), 0, 1)).multiplyScalar(k); }, true);
  },
  pair(o) { const f = p => p && [-p[0], p[1], p[2]]; return [Real.foil(o), Real.foil({ ...o, a: f(o.b), b: f(o.a), c: f(o.d), d: f(o.c), bow: f(o.cut) , cut: f(o.bow) })]; },
  // a wet eye set into a lid. look = where it points
  eye(x, y, z, r, iris, lid, look, slit = 1) {
    const d = V(...look).normalize(), ic = col(iris), turn = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d), V(1, 1, 1));
    const e = paint(new THREE.SphereGeometry(r, 26, 20).rotateX(Math.PI / 2), (a, b, c) => { const q = Math.hypot(a * slit, b) / r; return c < 0 ? BLACK : q < .36 ? BLACK : q < .7 ? ic.clone().multiplyScalar(.45 + 1.1 * hash2(Math.round(Math.atan2(a, b) * 9), 3) * smooth(.34, .6, q)) : q < .78 ? BLACK : col('#2a241f'); }, turn); e.userData.m = M_SMOOTH;
    const l = paint(new THREE.TorusGeometry(r * .9, r * .3, 8, 22), lid, turn.clone().multiply(mat(0, 0, r * .36))); l.userData.m = M_HIDE; return [l, e];
  },
  // soft shapes pressed into one skin (see Sculpt in beasts.js), written in tenths of a metre
  clay(shapes, cell, colour, ao) { const g = sculpt(shapes, { cell, ao: ao || cell * 2, colour: (x, y, z, nx, ny, nz, s, q) => q.tint ? col(q.tint).multiplyScalar(.8 + .4 * noise(x * .9 + 3, z * .9 + y)) : colour(x / 10, y / 10, z / 10, nx, ny, nz) }); g.scale(.1, .1, .1); return g; },
  // a strip of cloth tied round a body: the gang colours
  band(z, w, h, y, c, wide = .13, tilt = 0) {
    const k = col(c).lerp(col('#5a5348'), .45).multiplyScalar(.4), dark = k.clone().multiplyScalar(.55), g = [Real.grid(30, 10, (u, v) => { const a = u * TAU, b = v * TAU, r = 1.005 + Math.cos(b) * .028 + .009 * Math.sin(a * 11 + b) * Math.sin(a * 3); return [Math.sin(a) * w * r, y + Math.cos(a) * h * r, z + Math.sin(b) * wide * (1 + .15 * Math.sin(a * 5)) + Math.cos(a) * tilt]; }, (u, v) => k.clone().lerp(dark, .5 * noise(u * 40, v * 6)), true)];
    for (const s of [-1, 1]) g.push(Real.foil({ a: [s * .03, y + h, z + .05 + tilt], b: [s * .03, y + h + .03, z - .07 + tilt], c: [s * .2, y + h + .18, z - .62 + tilt], d: [s * .12, y + h + .3, z - .6 + tilt], th: .012, colour: k, wave: .03, nv: 6 }));
    return Real.as(M_CLOTH, ...g);
  },
  // half width, half height and centre of a body() at z
  sect(keys, z) { let a = 0, b = 1; const up = keys[0][0] < keys[keys.length - 1][0]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if ((Real.spline(keys, m, 0) < z) === up) a = m; else b = m; } return [1, 2, 3].map(k => Real.spline(keys, a, k)); },
  // a garment or saddle lying on a body() from z0 to z1, reaching an angle of `to` down both sides
  saddle(keys, z0, z1, to, k, colour) { return face(Real.grid(18, 40, (u, v) => { const z = lerp(z0, z1, u), a = lerp(-to, to, v), [w, h, y] = Real.sect(keys, z), q = k * (Math.min(u, 1 - u) * Math.min(v, 1 - v) ? 1 : .955); return [Math.sin(a) * w * q, Math.cos(a) * h * q + y, z]; }, () => col(colour)), (p, n) => p[0] * n[0] + p[1] * n[1]); },
  // a tube along a curve in the plane x = 0. size(u, a) = radius, a = 0 towards +y side of the path
  hose(pts, size, colour, steps = 60, seg = 18) { const C = new THREE.CatmullRomCurve3(pts.map(p => V(0, p[0], p[1]))); return Real.grid(steps, seg, (u, v) => { const c = C.getPointAt(u), t = C.getTangentAt(u), a = v * TAU, r = u === 0 || u === 1 ? .001 : size(u, a), n = Math.cos(a) * r; return [Math.sin(a) * r, c.y + t.z * n, c.z - t.y * n]; }, colour, true); },
  // a run of cones from a list of [from, to, radius]
  thorns(L, c, tip, sides = 5) { const a = col(c), b = col(tip || c); return L.map(([p, q, r]) => { const P = V(...p), Q = V(...q), l = P.distanceTo(Q), g = new THREE.ConeGeometry(r, l, sides, 1, true); return paint(g, (x, y) => a.clone().lerp(b, clamp(y / l + .5, 0, 1)), new THREE.Matrix4().compose(P.clone().add(Q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Q.sub(P).normalize()), V(1, 1, 1))); }); },
  as(m, ...gs) { const L = gs.flat(9); for (const g of L) g.userData.m = m; return L; },
  weld(parts) {
    const L = parts.flat(9); let n = 0, k = 0; for (const g of L) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
    const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) }, M = new Float32Array(n * 4), ix = new (n > 65535 ? Uint32Array : Uint16Array)(k); let b = 0, o = 0;
    for (const g of L) { const c = g.attributes.position.count, m = g.userData.m || M_SMOOTH; for (const q in A) A[q].set(g.attributes[q].array.subarray ? g.attributes[q].array.subarray(0, c * 3) : g.attributes[q].array, b * 3); for (let i = 0; i < c; i++) M.set(m, (b + i) * 4); if (g.index) for (const i of g.index.array) ix[o++] = b + i; else for (let i = 0; i < c; i++) ix[o++] = b + i; b += c; }
    const out = new THREE.BufferGeometry(); for (const q in A) out.setAttribute(q, new THREE.BufferAttribute(A[q], 3)); out.setAttribute('aM', new THREE.BufferAttribute(M, 4)); out.setIndex(new THREE.BufferAttribute(ix, 1)); out.computeBoundingSphere(); return out;
  },

  // --- the surface -----------------------------------------------------------
  // mode: how it swims, as in bodyMat() in core.js. Leave it out for things that do not bend.
  // plate: [length, height] of the steel plates in metres
  mat(mode, o = {}) {
    const m = mode === undefined ? new THREE.MeshLambertMaterial({ vertexColors: true }) : bodyMat(mode), swim = m.onBeforeCompile, [px, py] = o.plate || [1, .6];
    m.defines = { ...m.defines, PBR: 1, GLOSS: '(.16+.3*vM.x*(1.-vM.y)+.5*step(vM.x+vM.y+vM.z,.01)+.22*vM.z)' };
    m.onBeforeCompile = (s, r) => {
      if (mode !== undefined) swim(s, r);
      s.vertexShader = 'attribute vec4 aM; varying vec4 vM; varying vec3 vR,vRN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM; vR=position; vRN=normal;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', () => `varying vec4 vM; varying vec3 vR,vRN;
        vec4 tri(vec3 q,float k){ vec3 w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 p=q*k; return texture2D(oN,p.zy)*w.x+texture2D(oN,p.xz)*w.y+texture2D(oN,p.xy)*w.z; }
        vec2 seam(vec3 q){ vec2 p=vec2(q.z/${px.toFixed(3)},q.y/${py.toFixed(3)}); p.x+=.37*floor(p.y); vec2 f=abs(fract(p)-.5)*vec2(${px.toFixed(3)},${py.toFixed(3)}), e=vec2(${px.toFixed(3)},${py.toFixed(3)})*.5; return e-f; } // metres to the nearest weld
        float relief(vec3 q){
          float h=0.;
          if(vM.x>.01) h+=vM.x*((tri(q,.55).b-.5)*.026+(tri(q,2.3).b-.5)*.011);
          if(vM.z<.01&&vM.w>.001) h-=smoothstep(.3,.95,tri(q,.111/vM.w).a)*vM.w*.16;
          if(vM.y>.01) h+=vM.y*((tri(q,1.1).b-.5)*.03+sin((q.x+q.z)*150.)*sin((q.y-q.z*.4)*150.)*.0015);
          if(vM.z>.01){ vec2 s=seam(q); h+=(tri(q,${(.22 / px).toFixed(3)}).b-.5)*${(px * .03).toFixed(4)}+exp(-min(s.x,s.y)*${(90 / px).toFixed(1)})*${(px * .003).toFixed(4)}; }
          return h; }
        vec3 bump(vec3 N,vec3 sp){ float h=relief(vR), hx=relief(vR+dFdx(vR))-h, hy=relief(vR+dFdy(vR))-h; vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1); return normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)*smoothstep(${o.far || 70}.,12.,length(sp))+N*1e-7); }
        void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
        { vec4 a=tri(vR,.55), b=tri(vR,2.3); vec3 c=diffuseColor.rgb;
          c*=mix(1.,(.58+.84*a.b)*(.78+.44*b.b),vM.x);
          if(vM.z<.01&&vM.w>.001) c*=1.-.45*smoothstep(.3,.95,tri(vR,.111/vM.w).a);
          c*=mix(1.,.62+.76*a.b,vM.y);
          if(vM.z>.01){ // grime, chipped paint at the welds and rust that has run down from them
            float P=${px.toFixed(3)}; vec2 s=seam(vR)/P; vec4 g=tri(vR,.16/P); float run=texture2D(oN,vec2((vR.z+vR.x)*.5/P,vR.y*.045/P)).b, near=exp(-min(s.x,s.y)*26.);
            c*=.66+.66*g.b; c*=1.-.16*near; c*=.82+.36*run;
            float rust=vM.w*clamp(smoothstep(.56,.74,run*.62+g.b*.38+near*.1)+.6*smoothstep(.62,.72,tri(vR,.5/P).b),0.,1.); c=mix(c,mix(vec3(.12,.042,.016),vec3(.26,.1,.035),b.b),rust*.85); }
          diffuseColor.rgb=c; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=bump(normal,-vViewPosition);
        { int pm=vM.z>.5?${PM.steel}:vM.x>.5&&vM.y<.5&&vM.w<.001?${PM.hide}:-1; surf(pm,vR,normalize(vRN),vec3(0.),vec3(0.),length(vViewPosition),pm==${PM.hide}?.7:.25+.45*vM.w,diffuseColor.rgb,normal); if(pm==${PM.steel}) pMetal=.55*(1.-smoothstep(.1,.5,vM.w)); }`);
    };
    m.customProgramCacheKey = () => 'real-' + (mode === undefined ? 0 : 1) + [px, py, o.far || 70]; return m;
  },
};
