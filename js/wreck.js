// ---------------------------------------------------------------------------
// wreck.js: lifelike models for the floor of Midnight Trench: the old ship, the
// market stalls and their goods, the anchors, the chain and the boulders.
//
// Old.mat() draws things that have lain in the deep for centuries: split timber,
// rusted iron, torn sailcloth, nets and silt. It also works out the light of every
// market lamp for each pixel. Old.kit() gathers parts into one mesh.
// Nothing is built until the first dive, a few milliseconds per frame.
// ---------------------------------------------------------------------------
const O_PLAIN = 0, O_WOOD = 1, O_IRON = 2, O_CLOTH = 3, O_STONE = 4, O_GLASS = 5, O_NET = 6, O_BRASS = 7, O_ROPE = 8;
const Old = {
  lampP: { value: [] }, lampC: { value: [] }, // where the lamps are, and their colour times strength. a = 0 while a real light stands in
  lampsReady() { if (this.lampP.value.length) return; for (const l of LAMPLIGHT) { this.lampP.value.push(l.p); this.lampC.value.push(new THREE.Vector4(l.c.r * l.k, l.c.g * l.k, l.c.b * l.k, 1)); } },
  // aS = [what it is made of, wear, how much silt settles on it, edge distance for cloth or glow for glass], aG = [metres along, metres around, seed]
  mat() {
    if (this.m) return this.m; this.lampsReady(); const N = LAMPLIGHT.length, m = this.m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.defines = { ...m.defines, PBR: 1, PBR_WORLD: 1, GLOSS: '.12' }; m.userData.ids = true;
    m.onBeforeCompile = s => {
      s.uniforms.uLP = this.lampP; s.uniforms.uLC = this.lampC;
      s.vertexShader = '#ifdef USE_INSTANCING\nattribute float aId;\n#endif\nattribute vec4 aS; attribute vec3 aG; varying vec4 vS; varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS; vG=aG;\n#ifdef USE_INSTANCING\nvG.z+=aId*.37;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('void main() {', () => `varying vec4 vS; varying vec3 vG; uniform vec3 uLP[${N}]; uniform vec4 uLC[${N}]; vec3 gW; float gKind, gShine=0.;
        bool is(float k){ return abs(gKind-k)<.5; }
        vec4 tri(vec3 p){ return texture2D(oN,p.zy)*gW.x+texture2D(oN,p.xz)*gW.y+texture2D(oN,p.xy)*gW.z; }
        float grain(){ vec2 g=vec2(vG.y*.42,vG.x*.014)+vG.z; float n=texture2D(oN,g+texture2D(oN,g*.3).b*.05).b*.6+texture2D(oN,vec2(vG.y*1.5,vG.x*.04)+vG.z*3.).b*.4; return clamp((n-.5)*2.+.5,0.,1.); }
        float split(){ return smoothstep(.56,.68,texture2D(oN,vec2(vG.y*.11,vG.x*.006)+vG.z*1.7).b)*vS.y; }
        float relief(vec3 q){
          if(is(1.)) return (grain()-.5)*.07-split()*.07+(tri(q*.35).b-.5)*.05;
          if(is(2.)||is(7.)) return ((tri(q*.16).b-.5)*.2+(tri(q*.7).b-.5)*.07)*vS.y;
          if(is(3.)) return (texture2D(oN,vG.xy*.09+vG.z).b-.5)*.16+(texture2D(oN,vG.xy*.5).b-.5)*.03;
          if(is(4.)) return ((tri(q*.045).b-.5)*.55+(tri(q*.21).b-.5)*.16+(tri(q*.9).b-.5)*.035)*vS.y;
          if(is(6.)||is(8.)) return sin((vG.x+vG.y*2.5)*34.)*.012;
          return (tri(q*.6).b-.5)*.02*vS.y; }
        vec3 bump(vec3 n,vec3 sp){ float h=relief(vOW), hx=dFdx(h), hy=dFdy(h); vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,n),r2=cross(n,sx); float det=dot(sx,r1); return normalize(abs(det)*n-sign(det)*(hx*r1+hy*r2)*smoothstep(90.,15.,length(sp))+n*1e-7); }
        void main() {
          gKind=floor(vS.x+.5); gW=pow(abs(normalize(cross(dFdx(vOW),dFdy(vOW)))),vec3(3.)); gW/=gW.x+gW.y+gW.z;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 c=diffuseColor.rgb; vec4 a=tri(vOW*.13), b=tri(vOW*.6);
          if(is(1.)){ float g=grain(); c*=.22+1.5*g; c=mix(c,c*.22,split()); c=mix(c,vec3(dot(c,vec3(.4)))*vec3(1.05,1.02,.92),.45); c*=.75+.5*a.b; c=mix(c,vec3(.16,.13,.085),smoothstep(.58,.72,b.b*.6+a.b*.4)*.5); }
          else if(is(2.)){ float r=b.b*.55+a.b*.45; c=mix(c,mix(vec3(.035,.018,.012),vec3(.23,.085,.03),smoothstep(.36,.62,r)),vS.y); c=mix(c,vec3(.3,.15,.06),smoothstep(.6,.72,b.b)*.6*vS.y); gShine=.25*(1.-vS.y); }
          else if(is(7.)){ float r=smoothstep(.42,.6,b.b*.5+a.b*.5); c=mix(c,mix(vec3(.045,.1,.08),vec3(.11,.2,.16),b.b),r*vS.y); gShine=.9*(1.-r*vS.y); }
          else if(is(3.)){ vec4 f=texture2D(oN,vG.xy*.045+vG.z), e=texture2D(oN,vG.xy*.16+vG.z); if(vS.w<(e.b-.3)*1.5||f.b*.7+e.b*.3>.675) discard; c*=.45+1.1*f.b; c*=.75+.5*e.b; }
          else if(is(4.)){ c*=.42+1.16*a.b; c*=.62+.76*b.b; }
          else if(is(6.)){ vec2 p=vG.xy/.5; vec2 q=abs(fract(vec2(p.x+p.y,p.x-p.y)+.06*sin(p.yx*2.))-.5); float d=min(.5-q.x,.5-q.y); if(d>.085||vS.w<texture2D(oN,vG.xy*.1).b*.9-.3) discard; c*=.6+.8*b.b; }
          else if(is(5.)) gShine=.9;
          else if(is(8.)) c*=.5+.35*sin((vG.x+vG.y*2.5)*34.)+.3*b.b;
          else { c*=.7+.6*b.b; gShine=1.-vS.y; }
          #ifdef USE_FOG
          { vec3 wn=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix); float st=smoothstep(.35,.95,wn.y+(a.b-.5)*1.5+(b.b-.5)*.5)*vS.z; c=mix(c,vec3(.13,.115,.09)*(.6+.8*b.b),st*(is(1.)?.55:1.)); gShine*=1.-st; }
          #endif
          diffuseColor.rgb=c; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=bump(normal,-vViewPosition); { int pm=is(1.)?${PM.wood}:is(2.)?${PM.steel}:is(4.)?${PM.rock}:-1; vec3 v=vOW-cameraPosition; float d=length(v); surf(pm,vOW,inverseTransformDirection(normal,viewMatrix),v/d,vec3(0.),d,pm==${PM.rock}?.8:.45,diffuseColor.rgb,normal); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if(is(5.)){ float f=abs(dot(normalize(vNormal),normalize(vViewPosition))), dirt=smoothstep(.3,.62,tri(vOW*.5).b); totalEmissiveRadiance+=vColor.rgb*vS.w*(.15+.85*f*f)*(.25+.75*dirt); oGlow+=vColor.rgb*vS.w*pow(f,5.)*.25*dirt; }`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          { vec3 eye=normalize(vViewPosition), sum=vec3(0.); float spec=0.;
            for(int i=0;i<${N};i++){ vec3 q=(viewMatrix*vec4(uLP[i],1.)).xyz+vViewPosition; float d=length(q); if(d>46.) continue; q/=max(d,.01);
              float fall=pow(clamp(1.-pow(d/46.,4.),0.,1.),2.)/pow(max(d,1.),1.5), nl=dot(normal,q); vec3 C=uLC[i].rgb*uLC[i].a*fall;
              sum+=C*(max(nl,0.)+(is(3.)?max(-nl,0.)*.5:0.)); reflectedLight.directDiffuse+=uLC[i].rgb*fall*pow(max(dot(normal,normalize(q+eye)),0.),40.)*gShine*.05; }
            reflectedLight.directDiffuse+=sum*diffuseColor.rgb*RECIPROCAL_PI; }`);
    };
    m.customProgramCacheKey = () => 'old' + N; return m;
  },

  // --- building ---------------------------------------------------------------
  kit(seed = 5) {
    const P = [], C = [], S = [], U = [], I = [], k = { T: new THREE.Matrix4(), n: 0 }, v = V(), R = k.R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
    // a sheet of points. at(i, j) -> [x, y, z, metres along, metres around, edge]
    const sheet = k.sheet = (nu, nv, wrap, at, c, kind, wear = 1, silt = 1, w = 0) => {
      const base = P.length / 3, row = wrap ? nv : nv + 1, sd = R(0, 9), fn = typeof c === 'function' ? c : null, q = fn ? null : c.isColor ? c : col(c);
      for (let i = 0; i <= nu; i++) for (let j = 0; j < row; j++) { const p = at(i, j), h = fn ? fn(i, j, p) : q; v.set(p[0], p[1], p[2]).applyMatrix4(k.T); P.push(v.x, v.y, v.z); C.push(h.r, h.g, h.b); S.push(kind, wear, silt, p[5] ?? w); U.push(p[3], p[4], sd); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * row + j, b = base + i * row + (j + 1) % row; I.push(a, b, a + row, a + row, b, b + row); }
    };
    // a beam along a list of points, w wide and h thick. sq: 1 round, .3 squared. brk: how splintered the ends are. fix: a direction the width keeps to
    k.beam = (pts, w, h, c, { kind = O_WOOD, wear = 1, silt = 1, sq = .34, brk = 0, fix, seg = 16, step = 1.6, thin = 1, knob = .22 } = {}) => {
      const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])); const len = L[L.length - 1], n = Math.max(2, Math.ceil(len / step)), sd = R(0, 99), t = V(), a = V(), b = V(), p = V(), pw = x => Math.sign(x) * Math.pow(Math.abs(x), sq);
      const spot = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = clamp((d - L[i - 1]) / (L[i] - L[i - 1]), 0, 1); return p.copy(pts[i - 1]).lerp(pts[i], f); }, turn = d => { t.copy(spot(Math.min(d + .3, len))); t.sub(spot(Math.max(d - .3, 0))).normalize(); };
      sheet(n + 2, seg, true, (i, j) => {
        const cap = i === 0 || i === n + 2, e = clamp(i - 1, 0, n) / n, d = e * len; turn(d); if (fix) a.copy(fix).addScaledVector(t, -fix.dot(t)).normalize(); else a.set(-t.z, 0, t.x).lengthSq() > .01 ? a.normalize() : a.set(1, 0, 0); b.crossVectors(t, a); spot(d);
        const q = j / seg * TAU, x = Math.cos(q), y = Math.sin(q), g = (1 + (noise(d * .5 + sd, j * .9 + sd) - .5) * knob * 2) * (cap ? .02 : 1) * lerp(1, thin, e), end = e < .01 ? -1 : e > .99 ? 1 : 0, sp = end * brk * ((noise(j * .55 + sd, end * 9) - .4) * 1.1 + (hash2(j + sd, end) - .5) * .35) * (cap ? .6 : 1);
        p.addScaledVector(a, pw(x) * w / 2 * g).addScaledVector(b, pw(y) * h / 2 * g).addScaledVector(t, sp); return [p.x, p.y, p.z, d, (q - .8) * (w + h) / TAU * 1.3];
      }, c, kind, wear, silt);
    };
    // turned on a lathe round the y axis. pts = [radius, height]. warp(angle, y) scales the radius
    k.lathe = (pts, c, { kind = O_PLAIN, wear = .5, silt = .7, seg = 18, glow = 0, warp } = {}) => sheet(pts.length - 1, seg, true, (i, j) => { const q = j / seg * TAU, [r, y] = pts[i], f = r * (warp ? warp(q, y) : 1); return [Math.sin(q) * f, y, Math.cos(q) * f, y, q * r]; }, c, kind, wear, silt, glow);
    k.at = (M, fn) => { const t = k.T; k.T = t.clone().multiply(M); fn(); k.T = t; };
    k.done = () => {
      const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', P, 3); f('color', C, 3); f('aS', S, 4); f('aG', U, 3); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
    };
    return k;
  },
  // a boulder: a lump cut by random planes, the way rock breaks
  rock(seed, detail) {
    const k = Old.kit(seed), cuts = [...Array(13)].map(() => { const a = k.R(0, TAU), y = k.R(-1, 1), q = Math.sqrt(1 - y * y); return [Math.sin(a) * q, y, Math.cos(a) * q, k.R(.62, .98)]; });
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = p.count, rad = d => { let r = 1.15; for (const [x, y, z, h] of cuts) { const c = d.x * x + d.y * y + d.z * z; if (c > .05) { const q = h / c; r = Math.min(r, q) - Math.max(.07 - Math.abs(r - q), 0) ** 2 * 3.5; } } return r * (1 + (noise(d.x * 3 + seed, d.z * 3 + d.y * 2 + 9) - .5) * .16 + (noise(d.x * 8 + seed, d.z * 8 + d.y * 7 + 9) - .5) * .06); };
    const at = (x, out) => { out.copy(x).normalize(); return out.multiplyScalar(rad(out)); }, d = V(), a = V(), b = V(), c = V(), u = V(), w = V(), t = V(), N = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { d.fromBufferAttribute(p, i).normalize(); u.set(d.y, d.z, -d.x).cross(d).normalize(); w.crossVectors(d, u); at(d, a); at(t.copy(d).addScaledVector(u, .04), b); at(t.copy(d).addScaledVector(w, .04), c); b.sub(a); c.sub(a); b.cross(c).normalize(); if (b.dot(d) < 0) b.negate(); p.setXYZ(i, a.x, a.y, a.z); b.toArray(N, i * 3); }
    const fill = (...v) => { const A = new Float32Array(n * v.length); for (let i = 0; i < n; i++) A.set(v, i * v.length); return new THREE.BufferAttribute(A, v.length); }; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', fill(.17, .16, .145)); g.setAttribute('aS', fill(O_STONE, 1, .85, 0)); g.setAttribute('aG', fill(0, 0, 0)); return g;
  },
};

// --- what it builds ---------------------------------------------------------------
const Wreck = {
  work: null, parts: [], done: false,
  // call every frame. Spends about `ms` on building, or finishes the job if ms is left out
  build(ms = 1e9) { if (this.done) return; this.work ||= this.steps(); const t = performance.now(); while (performance.now() - t < ms) if (this.work.next().done) { this.done = true; break; } },
  show(on) { if (this.on !== on) { this.on = on; for (const o of this.parts) o.visible = on; } },
  add(g, M) { const o = new THREE.Mesh(g, Old.mat()); if (M) { o.matrixAutoUpdate = false; o.matrix.copy(M); o.matrixWorldNeedsUpdate = true; } o.userData.nocast = true; o.visible = !!this.on; G.scene.add(o); this.parts.push(o); return o; },
  inst(g, L) { const o = new THREE.InstancedMesh(g, Old.mat(), L.length); L.forEach((m, i) => o.setMatrixAt(i, m)); o.frustumCulled = false; o.userData.nocast = true; o.visible = !!this.on; G.scene.add(o); this.parts.push(o); return o; },

  *steps() {
    const M0 = mat(...riftPt(0, 0).flatMap((v, i) => i ? [DIM.y, v] : [v]), 0, Math.atan2(-.687, .726), 0); let k;
    const wood = (R, b = 1) => col('#5e4d3c').lerp(col('#3b342d'), R()).multiplyScalar(b);
    // the ship
    k = Old.kit(41); { const R = k.R, Z = V(0, 0, 1), rib = DIM.rib, S0 = DIM.S0, S1 = DIM.S1;
      k.beam([V(0, .1, S0 - 3), V(.3, .3, -170), V(-.2, .2, -110), V(0, .1, S1 + 3)], 2.2, 2, wood(R), { brk: 1.6, step: 2, seg: 14 }); k.beam([V(.1, 1.3, S0 + 5), V(0, 1.4, -140), V(.2, 1.2, S1 - 16)], 1.3, .9, wood(R), { brk: 2, step: 2 }); yield;
      // frames: two layers of squared timber, butted and bolted, each layer broken off at its own height
      for (const r of DIM.ribs) { const c = wood(R, 1.05), path = (t0, t1) => [...Array(13)].map((_, i) => rib(r.s, r.side, lerp(t0, t1, i / 12)).add(V(0, 0, 0))), lay = (dz, top, w) => k.beam(path(0, top).map(p => p.add(V(0, 0, dz))), w, 1.5, c, { fix: Z, brk: 1.9, thin: .62, step: 1.5, knob: .3 });
        lay(-.48, r.top, 1); if (r.top > .5) lay(.5, r.top * R(.55, .9), .9);
        for (let t = .3; t < r.top * .9; t += R(.25, .5)) if (R() < .4) { const p = rib(r.s, r.side, t); for (let n = 0; n < 3; n++) { const l = R(.5, 2.4), x = R(-.35, .35), z = R(-.6, .6); k.beam([V(p.x + x, p.y - .4, r.s + z), V(p.x + x * 1.2, p.y - .7 - l, r.s + z)], .2, .2, '#4a2412', { kind: O_IRON, sq: 1, thin: .25, seg: 6, step: .6, silt: 0, knob: .5 }); } } yield; } // rusticles under the bolts
      // what is left of the planking
      for (let i = 0; i < 17; i++) for (const side of [-1, 1]) { const o = side > 0 ? 1 : 0, a = DIM.ribs[i * 2 + o], b = DIM.ribs[i * 2 + 2 + o];
        for (let t = .2; t < 1.8; t += .062) { if (t > Math.min(a.top, b.top) + .1 || R() < .36 + t * .27 + .25 * noise(i * .7 + side * 9, t * 4)) continue; const out = p => { const c = V(0, DIM.wide(p.z) * .95, p.z), d = V().subVectors(p, c).setZ(0).normalize(); return p.addScaledVector(d, .95); }, A = out(rib(a.s, side, t)), B = out(rib(b.s, side, t + R(-.012, .012))), e = B.clone().sub(A), x0 = R() < .3 ? R(.1, .5) : -.1, x1 = R() < .3 ? R(.55, .9) : 1.1, tilt = V(Math.cos(t), Math.sin(t) * side * side, 0);
          const p0 = A.clone().addScaledVector(e, x0), p1 = A.clone().addScaledVector(e, x1); if (x1 < 1) p1.y -= R(0, 1.6); k.beam([p0, p0.clone().lerp(p1, .5).add(V(0, R(-.1, .1), 0)), p1], 1.45, .28, wood(R, .95), { fix: V(side * Math.cos(t), Math.sin(t), 0), brk: 1.1, step: 2.4, seg: 18, sq: .25 }); } yield; }
      // planks and deck beams that have fallen into the hold
      for (let i = 0; i < 46; i++) { const s = R(S0 + 16, S1), w = R(4, 19) * (i % 2 ? 1 : -1), l = R(3, 8), a = R(0, TAU); if (DIM_STALLS.some(q => Math.abs(q[0] - s) < 10 && q[1] * w > 0) || Math.abs(s + 199) < 11) continue; const d = V(Math.sin(a) * l / 2, R(-.1, .5), Math.cos(a) * l / 2), c = V(w, .35, s); k.beam([c.clone().sub(d), c.clone().add(d)], R(.7, 1.5), R(.22, .7), wood(R), { brk: 1.1, seg: 18, step: 2 }); } }
    this.add(k.done(), M0); yield;

    // the floor inside the ship: drifted silt, darker where things stand on it
    k = Old.kit(7); { const nu = 150, nv = 56, dark = DIM_STALLS.flatMap(([s, d]) => [[s, d * 13, 4.6], [s, d * 18.6, 4]]);
      k.sheet(nu, nv, false, (i, j) => { const s = lerp(-230, -40, i / nu), w = lerp(-35, 35, j / nv), e = smooth(1, .82, Math.hypot((s + 135) / 95, w / 35)), r = DIM.wide(clamp(s, DIM.S0, DIM.S1)), bank = Math.exp(-(((Math.abs(w) - r * .6) / 6) ** 2)) * .75; return [w, -.8 + e * (.9 + (noise(s * .16, w * .16) - .4) * .7 + (noise(s * .6 + 9, w * .6) - .5) * .28 + bank), s, s, w]; },
        (i, j, [w, , s]) => { let a = 1; for (const [S, W, q] of dark) a *= 1 - .6 * smooth(1.25, .5, Math.hypot((s - S) / (q * 1.25), (w - W) / (q * .62))); a *= 1 - .45 * Math.exp(-((w / 1.8) ** 2)); return col('#5a5145').multiplyScalar(a); }, O_STONE, .55, .5); }
    this.add(k.done(), M0); yield;

    // the stalls
    for (let i = 0; i < 4; i++) { k = Old.kit(100 + i); yield* this.stall(k, i, wood); this.add(k.done(), M0); yield; }
    for (const [id, x, y, z, rx, ry, q] of [['shotgun', -.1, 2.62, -2.6, 0, 1.3, 1.5], ['harpoon', .5, 2.62, .2, 0, 1.75, 1.5], ['pistol', -.5, 2.62, 2, 0, 1.1, 1.5], ['grenade', .2, 2.75, 3.4, 0, .4, 1.1], ['smg', 1.9, 4.4, -1.6, 0, 0, 1.4]]) { const [s, d] = DIM_STALLS[0], m = Arms.model(id); m.matrixAutoUpdate = false; m.matrix.copy(M0).multiply(mat(d * 13 + d * x, y, s + z, rx, ry * d, id === 'grenade' || id === 'smg' ? 0 : 1.45, q)); m.userData.nocast = true; m.visible = !!this.on; G.scene.add(m); this.parts.push(m); } yield;

    // the Lamplighter's lantern, off the stern of a man of war, and the lamps on posts
    k = Old.kit(77); this.stern(k, wood); for (const r of DIM.pins) k.at(mat(r.x, r.y, r.z), () => this.lantern(k, '#7dffc0', .5, .8)); { const [w, y, z] = DIM.key; k.beam([V(w + .9, -.4, z), V(w + 1, y + 1.6, z)], .36, .36, wood(k.R), { sq: .8, brk: .5 }); k.beam([V(w + 1, y + 1, z), V(w, y + .95, z)], .12, .12, '#3a2a20', { kind: O_IRON, seg: 6 }); k.at(mat(w, y, z), () => this.lantern(k, '#ffb061', .9)); } for (const w of [-5, 5]) { k.beam([V(w, -.4, -50), V(w * 1.02, 3, -50), V(w * .94, 6.4, -50)], .42, .42, wood(k.R), { sq: .8, brk: .5 }); k.beam([V(w * .95, 6, -50), V(w * .8, 6.25, -50)], .14, .14, '#3a2a20', { kind: O_IRON, seg: 6 }); k.at(mat(w * .82, 5.3, -50), () => this.lantern(k, '#ffb061', .75)); } this.add(k.done(), M0); yield;

    // stones and broken shell underfoot, and the boulders of the trench
    const big = [3, 8, 15].map(s => Old.rock(s, 5)); yield; const small = [4, 9].map(s => Old.rock(s, 2)); k = Old.kit(19);
    for (let t = 0; t < 2; t++) this.inst(small[t], [...Array(230)].map(() => { const s = k.R(-224, -44), w = k.R(-31, 31), q = .12 + k.R() ** 4 * .9; return M0.clone().multiply(mat(w, .12 + q * .2, s, k.R(0, 6), k.R(0, 6), 0, q, q * .7, q * 1.2)); }));
    for (let t = 0; t < 3; t++) this.inst(big[t], RIFT.rocks.filter((_, i) => i % 3 === t).map(([x, z, s]) => mat(x, groundAt(x, z) + s * .1, z, x, z, 0, s * 1.1, s * .9, s * 1.25))); yield;

    // stolen anchors
    k = Old.kit(63); const [ax, az] = riftPt(0, 0), A0 = mat(ax, RIFT.floor, az), inv = A0.clone().invert(); for (const M of RIFT.anchors) { k.T = inv.clone().multiply(M); this.anchor(k, wood); yield; } this.add(k.done(), A0); yield;
    // the chain up to the rim: studded links
    k = Old.kit(65); { const N = 22; k.sheet(N, 8, true, (i, j) => { const t = i / N * TAU, q = j / 8 * TAU, x = Math.sin(t) * 1.45, y = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .8 * 3.1, nx = Math.sin(t), ny = Math.cos(t), r = .46 * (1 + (hash2(i % N, j) - .5) * .14); return [x + nx * Math.cos(q) * r, y + ny * Math.cos(q) * r, Math.sin(q) * r, t * 3, q * .5]; }, '#3a2a22', O_IRON, 1, .6); k.beam([V(-1.3, 0, 0), V(1.3, 0, 0)], .5, .5, '#3a2a22', { kind: O_IRON, sq: 1 }); } this.inst(k.done(), RIFT.links);
  },

  // a small ship's lantern, its flame at the origin
  lantern(k, c, glow = 1, q = 1) { k.at(mat(0, 0, 0, 0, 0, 0, q), () => {
    k.lathe([[.01, -.44], [.34, -.44], [.36, -.36], [.27, -.3], [.26, -.26]], '#7a5c2c', { kind: O_BRASS, seg: 14 }); k.lathe([[.2, -.27], [.25, -.1], [.25, .12], [.19, .3]], c, { kind: O_GLASS, silt: 0, glow: glow * .9, seg: 16 }); k.lathe([[.005, -.17], [.07, -.1], [.065, .02], [.005, .2]], c, { kind: O_GLASS, silt: 0, glow: glow * 3.4, seg: 8 });
    k.lathe([[.2, .28], [.33, .3], [.34, .35], [.2, .5], [.13, .55], [.13, .63], [.17, .65], [.01, .72]], '#7a5c2c', { kind: O_BRASS, seg: 14 }); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4, x = Math.sin(a), z = Math.cos(a); k.beam([V(x * .31, -.38, z * .31), V(x * .32, 0, z * .32), V(x * .29, .33, z * .29)], .035, .035, '#6b5026', { kind: O_BRASS, sq: 1, seg: 5, step: .4 }); }
    k.beam([...Array(9)].map((_, i) => V(Math.cos(i / 8 * Math.PI) * .22, .6 + Math.sin(i / 8 * Math.PI) * .34, 0)), .035, .035, '#4a3320', { kind: O_IRON, sq: 1, seg: 5, step: .12 }); }); },

  crate(k, M, h, wood, lid = true) { k.at(M, () => { const R = k.R, q = h / 2, n = 4, b = h / n; k.beam([V(0, .08, 0), V(0, h - .12, 0)], h * .9, h * .9, '#0c0907', { sq: .2, seg: 8, step: 9, knob: 0, kind: O_PLAIN, silt: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const y = b * (i + .5); k.beam([V(-q, y, s * q), V(q, y + R(-.03, .03), s * q)], .09, b * R(.84, .95), wood(R), { fix: V(0, 0, 1), sq: .2, seg: 8, step: 1.2, knob: .07, silt: .4 }); k.beam([V(s * q, y, -q), V(s * q, y + R(-.03, .03), q)], .09, b * R(.84, .95), wood(R), { fix: V(1, 0, 0), sq: .2, seg: 8, step: 1.2, knob: .07, silt: .4 }); }
    if (lid) for (let i = 0; i < n; i++) k.beam([V(-q * 1.04, h, (i + .5) * b - q), V(q * 1.04, h + R(0, .05), (i + .5) * b - q)], b * .93, .1, wood(R, 1.1), { sq: .2, seg: 8, step: 1.2, knob: .07 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.beam([V(x * q * 1.03, 0, z * q * 1.03), V(x * q * 1.03, h * .99, z * q * 1.03)], .2, .2, wood(R, .8), { sq: .25, seg: 8, step: 1.2, knob: .1, silt: .3 }); }); },

  barrel(k, M, r, h, wood) { k.at(M, () => { const c = wood(k.R, 1.05), N = 54, tint = [...Array(18)].map(() => k.R(.7, 1.2)), bulge = t => r * (1 - .2 * (2 * t - 1) ** 2); k.sheet(15, N, true, (i, j) => { const t = clamp(i / 13, 0, 1), a = j / N * TAU, rr = bulge(t) * (i > 13 ? (i === 14 ? .9 : .02) : 1) * (j % 3 ? 1 : .972); return [Math.sin(a) * rr, t * h - (i > 13 ? .12 : 0), Math.cos(a) * rr, t * h, a * r]; }, (i, j) => c.clone().multiplyScalar(tint[j / 3 | 0] * (j % 3 ? 1 : .35) * (i === 14 ? .4 : 1)), O_WOOD, 1, .8);
    for (const t of [.06, .24, .76, .94]) { const y = t * h; k.lathe([[bulge(t) * .97, y - h * .035], [bulge(t) * 1.03, y - h * .032], [bulge(t) * 1.03, y + h * .032], [bulge(t) * .97, y + h * .035]], '#3a2a20', { kind: O_IRON, wear: 1, seg: 30, silt: .4 }); } }); },

  coil(k, M, r, turns, th = .11) { k.at(M, () => { const p = []; for (let i = 0; i <= turns * 18; i++) { const a = i / 18 * TAU, q = r * (1 + .05 * Math.sin(a * .31)); p.push(V(Math.sin(a) * q, th + (i / 18 | 0) * th * .9 + (i % 18) / 18 * th * .9, Math.cos(a) * q)); } k.beam(p, th * 2, th * 2, '#7a684b', { kind: O_ROPE, sq: 1, seg: 7, step: .24, knob: .05, silt: .5 }); }); },

  // goods for the counters
  jar(k, M, c, o = {}) { k.at(M, () => k.lathe([[.01, 0], [.17, 0], [.2, .04], [.34, .35], [.4, .62], [.36, .86], [.2, 1.06], [.12, 1.14], [.11, 1.34], [.17, 1.4], [.17, 1.46], [.1, 1.45], [.08, 1.2]], c, { kind: O_PLAIN, wear: .8, seg: 22, ...o })); if (o.ears !== 0) k.at(M, () => { for (const s of [-1, 1]) k.beam([V(s * .13, 1.33, 0), V(s * .33, 1.3, 0), V(s * .37, 1.05, 0), V(s * .33, .85, 0)], .07, .09, c, { kind: O_PLAIN, sq: 1, seg: 7, step: .16, wear: .8, knob: .05 }); }); },
  bottle(k, M, c) { k.at(M, () => k.lathe([[.01, .06], [.12, 0], [.17, .03], [.175, .5], [.15, .62], [.07, .76], [.055, 1], [.075, 1.01], [.075, 1.07], [.05, 1.08], [.045, .9]], c, { kind: O_PLAIN, wear: .12, silt: .5, seg: 16 })); },
  clam(k, M, pearl = true) { k.at(M, () => { for (const up of [0, 1]) k.at(mat(0, .05, -.3, up ? -1.05 : .1, 0, 0), () => k.sheet(9, 44, false, (i, j) => { const u = i / 9, a = lerp(-2.7, 2.7, j / 44), fan = 1 + .03 * Math.cos(a * 15) * u, x = Math.sin(a) * .62 * fan, z = .5 + Math.cos(a) * .5 * fan; return [x * u, (up ? 1 : -1) * (.24 * Math.sin(u * Math.PI * .93) ** .7) * (1 - .25 * Math.abs(a) / 2.7), z * u, u, a]; }, (i, j) => col('#9a8d7c').lerp(col('#5d5044'), (i % 3) / 3).multiplyScalar(.8 + .2 * Math.cos(j / 44 * 81)), O_PLAIN, .55, .3)); if (pearl) k.at(mat(0, .02, .2), () => k.lathe([...Array(9)].map((_, i) => [Math.sin(i / 8 * Math.PI) * .13 + .001, -Math.cos(i / 8 * Math.PI) * .13]), '#8f877b', { wear: 0, silt: 0, seg: 14 })); }); },
  basket(k, M, r, h) { k.at(M, () => { const c = col('#6e5636'); k.sheet(16, 48, true, (i, j) => { const t = i / 16, a = j / 48 * TAU, q = r * (.78 + .24 * t) * (1 + .035 * (((i + (j >> 1)) & 1) ? 1 : -1)); return [Math.sin(a) * q, t * h, Math.cos(a) * q, a * r, t * h]; }, (i, j) => c.clone().multiplyScalar(((i + (j >> 1)) & 1) ? 1.1 : .55), O_PLAIN, .9, .4); k.lathe([[r * .95, h * .8], [.01, h * .86]], '#15100c', { wear: 1, silt: 0 }); }); },

  *stall(k, i, wood) {
    const [s, side] = DIM_STALLS[i], R = k.R, w = side * 13; k.T = mat(w, 0, s, 0, side > 0 ? 0 : Math.PI, 0); // from here +x is the back of the stall
    // a counter of driftwood planks across two crates
    for (const z of [-3.2, 3.2]) this.crate(k, mat(0, .1, z, 0, R(-.12, .12), 0), 2, wood, false); yield;
    for (let n = 0; n < 4; n++) { const x = (n - 1.5) * .78; k.beam([V(x, 2.3, -4.7 + R(-.4, .4)), V(x, 2.24, 0), V(x, 2.32, 4.7 + R(-.4, .4))], .74, .2, wood(R, 1.25), { fix: V(1, 0, 0), sq: .2, brk: .5, step: 1, knob: .08, silt: .15 }); }
    // spars, lashed at the top, and a sail that has seen better centuries
    const post = [[2.3, -4.8, 7.9], [2.2, 4.7, 7.6], [-2, -4.7, 6.7], [-2.1, 4.8, 6.9]], tops = post.map(([x, z, h]) => { const t = V(x * .95 + R(-.15, .15), h, z * .97); k.beam([V(x, -.4, z), V(x + R(-.12, .12), h * .5, z + R(-.12, .12)), t], .36, .34, wood(R, 1.1), { sq: .85, brk: .7, step: 1, thin: .75 }); return t; }), tie = t => { for (let n = 0; n < 3; n++) k.beam([...Array(9)].map((_, j) => V(t.x + Math.sin(j / 8 * TAU) * .2, t.y - .55 + n * .1 + j * .01, t.z + Math.cos(j / 8 * TAU) * .2)), .09, .09, '#7a684b', { kind: O_ROPE, sq: 1, seg: 6, step: .16, silt: 0 }); }; tops.forEach(tie);
    for (const [a, b] of [[0, 1], [2, 3]]) k.beam([tops[a].clone().add(V(0, -.4, -.7)), tops[b].clone().add(V(0, -.4, .7))], .24, .24, wood(R), { sq: .85, brk: .5 }); yield;
    const [A, B, C, D] = tops, tint = ['#8a7c64', '#806553', '#717568', '#85785f'][i], nu = 30, nv = 24, ph = R(0, 9);
    k.sheet(nu, nv, false, (a, b) => { const u = a / nu * 1.24 - .12, v = b / nv * 1.2 - .1, x = lerp(lerp(C.x, A.x, u), lerp(D.x, B.x, u), v), z = lerp(lerp(C.z, A.z, u), lerp(D.z, B.z, u), v), U = clamp(u, 0, 1), Q = clamp(v, 0, 1), over = Math.max(-u, u - 1, 0) + Math.max(-v, v - 1, 0); return [x, lerp(lerp(C.y, A.y, U), lerp(D.y, B.y, U), Q) - .15 - 4.2 * U * (1 - U) * Q * (1 - Q) * 1.5 - over * 7 + (noise(u * 5 + ph, v * 5) - .5) * .5 + .09 * Math.sin(v * 23 + u * 5 + ph), z, a / nu * 5.4, b / nv * 11.4, Math.min(a / nu, 1 - a / nu) * 5.4 > Math.min(b / nv, 1 - b / nv) * 11.4 ? Math.min(b / nv, 1 - b / nv) * 11.4 : Math.min(a / nu, 1 - a / nu) * 5.4]; }, tint, O_CLOTH, 1, .5);
    // an old net down one side
    { const z0 = (i % 2 ? 1 : -1) * 4.9; k.sheet(14, 14, false, (a, b) => { const u = a / 14, v = b / 14; return [lerp(-2, 2.4, u), lerp(6.3 + u, 1.4 + 1.6 * Math.abs(u - .4), v) - .6 * Math.sin(u * Math.PI) * (1 - v), z0 + (noise(u * 3 + ph, v * 3) - .5) * .9, u * 4.4, v * 5, Math.min(u, 1 - u, v, 1 - v) * 4.4]; }, '#6d6048', O_NET, 1, .3); }
    // the lamp, hung from the front spar
    k.beam([V(-1.9, 6.5, DIM.lampZ[i] * side), V(-1.3, 6.45, DIM.lampZ[i] * side), V(-.9, 6.1, DIM.lampZ[i] * side), V(-.9, 5.9, DIM.lampZ[i] * side)], .07, .07, '#3a2a20', { kind: O_IRON, sq: 1, seg: 6, step: .2 }); k.at(mat(-.9, 5, DIM.lampZ[i] * side), () => this.lantern(k, '#ffb061', 1)); yield;
    const on = (x, z, ry = 0, q = 1, rx = 0, rz = 0, y = 2.38) => mat(x, y, z, rx, ry, rz, q), G1 = ['#1f3a2c', '#3a2c18', '#22343a', '#2f3a20'], clay = ['#8a5a3c', '#7a6a54', '#93745a'];
    if (i === 0) { this.coil(k, on(-.8, -3.9), .45, 3, .08); this.crate(k, on(.9, 4, .3), .8, wood); } // the guns go on afterwards
    if (i === 1) { for (let n = 0; n < 5; n++) this.jar(k, on(R(.1, 1), -4 + n * 1.15, R(0, 3), R(.8, 1.15)), clay[n % 3]); this.jar(k, on(-.7, 2.6, 1.2, .9, 0, 1.45, 2.72), clay[1]); for (let n = 0; n < 5; n++) this.bottle(k, on(R(-1, .8), 2 + n * .5, 0, R(.85, 1.1)), G1[n % 4]); this.bottle(k, on(-.9, -.6, .6, 1, 0, 1.52, 2.55), G1[0]);
      for (let n = 0; n < 4; n++) k.at(on(-.8, -2.4, 0, 1, .03 * n, 0, 2.38 + n * .07), () => k.lathe([[.01, .03], [.3, .03], [.5, .12], [.52, .11], [.3, 0], [.01, 0]], '#7d776a', { wear: .3, seg: 22 })); }
    if (i === 2) { for (const [x, z, a] of [[-.7, -3.6, .4], [.5, -2.6, 2.2], [-.5, -1.4, -.5], [.7, 3.8, 2.8]]) this.clam(k, on(x, z, a - 1.5, 1, 0, 0, 2.62)); this.basket(k, on(.3, .6), .62, .7); this.basket(k, on(-.6, 2.2), .5, .5); for (const [x, z, n] of [[.3, .6, 11], [-.6, 2.2, 8]]) for (let j = 0; j < n; j++) { const a = j * 2.4, q = .1 * Math.sqrt(j) * 1.1; k.at(mat(x + Math.sin(a) * q * 1.3, x > 0 ? 2.99 : 2.83, z + Math.cos(a) * q * 1.3), () => k.lathe([[.005, -.12], [.085, -.085], [.12, 0], [.085, .085], [.005, .12]], x > 0 ? '#857d72' : '#35313a', { wear: .05, silt: .2, seg: 12 })); } this.bottle(k, on(.9, 2.9), G1[2]); }
    if (i === 3) { this.coil(k, on(-.4, -3.4), .62, 4, .1); this.coil(k, on(.5, 3.6), .5, 5, .08); k.at(on(-.2, -.9, .4, 1, 0, 0, 2.86), () => this.lantern(k, '#3a4438', .05, .95)); k.at(on(.7, .5, .4, 1.15, 0, 0, 2.92), () => this.lantern(k, '#3a4438', .05)); this.bottle(k, on(-.8, .8), G1[1]);
      for (let n = 0; n < 7; n++) k.at(mat(-.9 + n * .27, 2.47, 1.9 + (n % 2) * .05, n % 2 ? Math.PI / 2 : 0, 0, Math.PI / 2, .13), () => k.sheet(14, 7, true, (a, b) => { const t = a / 14 * TAU, q = b / 7 * TAU; return [Math.sin(t) * (.8 + .26 * Math.cos(q)), Math.cos(t) * (1.3 + .26 * Math.cos(q)), Math.sin(q) * .26, t, q]; }, '#3a2a20', O_IRON, .8, .2)); } yield;
    // stock behind the counter
    for (let n = 0; n < 6; n++) { const x = 4.5 + (n % 2) * 1.9 + R(-.2, .2), z = -4.6 + n * 1.75, h = R(1.5, 2.3); if (Math.abs(z) < 1.4) continue; if (n % 3) this.crate(k, mat(x, 0, z, 0, R(0, 1.5), 0), h, wood); else this.barrel(k, mat(x, 0, z, 0, R(0, 3), 0), h * .42, h * 1.15, wood); yield; }
    this.barrel(k, mat(-1, .75, 6.4 * (i % 2 ? -1 : 1), Math.PI / 2, 0, R(0, 3)), .85, 2.1, wood); k.T = new THREE.Matrix4();
  },

  stern(k, wood) {
    const L = DIM.L, R = k.R, N = 6, ring = (r, y) => [r, y]; for (const [a, b] of [[-4.5, -1.5], [-1, 3.2], [-3.4, 2.4]]) k.beam([V(-4.6, .5 + R(0, .4), L + a), V(4.4, .4, L + b)], 1.5, 1, wood(R), { brk: 1.4 }); // what it was bolted to
    k.at(mat(0, .6, L, .05, .3, -.07), () => { const br = { kind: O_BRASS, wear: 1, seg: N, silt: .8 }, c = '#8a6a34', at = (r, y, a) => V(Math.sin(a) * r, y, Math.cos(a) * r);
      k.lathe([[.01, 0], [1.1, 0], [1.25, .3], [.7, .7], [.8, 1], [2.1, 1.5], [2.5, 1.7], [2.5, 2], [2.2, 2.1], [.01, 2.1]].map(p => ring(...p)), c, br);
      k.lathe([[2.5, 9.6], [3.15, 9.7], [3.2, 10], [2.8, 10.3], [2.5, 11], [1.7, 11.9], [1, 12.3], [.8, 12.8], [1.05, 13], [1, 13.25], [.45, 13.5], [.3, 14], [.42, 14.25], [.3, 14.5], [.01, 14.9]], c, br); k.lathe([[2.5, 9.62], [.01, 9.7]], '#2a2016', br);
      for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; k.beam([at(2.25, 2, a), at(2.62, 9.7, a)], .3, .3, c, { kind: O_BRASS, sq: .5, step: 1.2 }); for (const y of [4.5, 7.1]) k.beam([at(2.25 + (y - 2) * .048, y, a), at(2.25 + (y - 2) * .048, y, b)], .13, .15, c, { kind: O_BRASS, sq: .5 }); k.beam([at(2.25, 2.1, a).lerp(at(2.25, 2.1, b), .5), at(2.62, 9.6, a).lerp(at(2.62, 9.6, b), .5)], .1, .1, c, { kind: O_BRASS, sq: .5 });
        if (i !== 1) k.sheet(8, 6, false, (u, v) => { const y = lerp(2.1, i === 4 ? 7.1 : 9.6, u / 8), r = 2.2 + (y - 2) * .048, p = at(r, y, a).lerp(at(r, y, b), v / 6); return [p.x * .985, y, p.z * .985, y, v]; }, (u, v, p) => col('#a5f5d0').multiplyScalar(Math.exp(-(((p[1] - 5) / 2.6) ** 2)) * (.55 + .45 * Math.sin(v / 6 * Math.PI))), O_GLASS, 1, 0, .34); }
      k.lathe([[.3, 2.1], [.42, 2.6], [.3, 3.6], [.5, 3.9], [.01, 4]], c, { ...br, seg: 12 }); k.lathe([[.01, 4], [.3, 4.3], [.36, 4.8], [.2, 5.5], [.01, 6.2]], '#a5f5d0', { kind: O_GLASS, glow: 2.2, silt: 0, seg: 12 }); });
  },

  // an admiralty anchor, 18 units tall before scaling
  anchor(k, wood) {
    const c = '#3b2b24', I = { kind: O_IRON, sq: .5, seg: 12, step: 1, silt: .8 }; k.beam([V(0, -8, 0), V(0, 0, 0), V(0, 7.6, 0)], 1.5, 1.2, c, { ...I, thin: .7 });
    k.beam([V(-5.4, 5.6, 0), V(0, 5.7, 0), V(5.4, 5.6, 0)], 1.3, 1.4, wood(k.R), { step: 1, brk: .5 }); for (const x of [-3.4, -1.3, 1.3, 3.4]) k.beam([V(x - .2, 5.65, 0), V(x + .2, 5.65, 0)], 1.55, 1.62, c, { ...I, seg: 14 });
    k.beam([...Array(17)].map((_, i) => V(Math.sin(i / 16 * TAU) * 1.5, 8.9 + Math.cos(i / 16 * TAU) * 1.5, 0)), .5, .5, c, { ...I, sq: 1, step: .5 });
    for (const s of [-1, 1]) { const arm = t => V(s * Math.sin(t) * 6.9, -1.3 - Math.cos(t) * 6.9, 0); k.beam([...Array(9)].map((_, i) => arm(i / 8 * 1.28)), 1.5, 1.3, c, { ...I, thin: .42, fix: V(0, 0, 1) });
      const a = arm(.86), b = arm(1.3), up = V(-s * .5, .55, 0).normalize(); k.beam([a.clone().addScaledVector(up, .55), a.clone().lerp(b, .5).addScaledVector(up, .5), b.clone().addScaledVector(up, .2)], 3.4, .35, c, { ...I, sq: .7, thin: .12, step: .5, fix: V(0, 0, 1) }); }
  },

  drum() { const k = Old.kit(9), p = [[.01, -1.2], [.86, -1.2], [.95, -1.16], [.95, -1.06], [.88, -1]]; for (const y of [-.42, .42]) p.push([.88, y - .13], [.95, y - .06], [.95, y + .06], [.88, y + .13]); p.push([.88, 1], [.95, 1.06], [.95, 1.16], [.86, 1.2], [.84, 1.1], [.01, 1.1]); k.lathe(p, '#4f5a52', { kind: O_IRON, wear: .55, seg: 32, silt: .35 }); k.lathe([[.3, 1.1], [.34, 1.3], [.01, 1.32]], '#26221e', { kind: O_IRON, wear: .5 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, x = Math.sin(a) * .42, z = Math.cos(a) * .42; k.beam([V(x, 1.1, z), V(x * 1.05, 1.6, z * 1.05), V(x * .5, 2, z * .5), V(0, 2.06, 0)], .07, .07, '#3a2a20', { kind: O_IRON, sq: 1, seg: 6, step: .2 }); } return k.done(); },
};
