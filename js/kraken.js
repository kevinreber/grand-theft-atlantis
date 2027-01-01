// ---------------------------------------------------------------------------
// kraken.js: the Kraken, a giant octopus about a kilometre from end to end.
// Its body hangs across Midnight Trench, over the hole dug in rift.js, and its arms lie across the south-east of the map.
//
// Points are written as (s, w, y): s metres along the trench towards Rock Bottom,
// w metres across it towards the open sea, both measured from KRAKEN, y as usual.
// The meshes are built in world coordinates, so a mesh's own position stays at 0.
// ---------------------------------------------------------------------------
const KU = [-.687, .726], KN = [.726, .687];
const kPt = (s, w, y) => V(KRAKEN.x + KU[0] * s + KN[0] * w, y, KRAKEN.z + KU[1] * s + KN[1] * w);
const kSW = (x, z) => [(x - KRAKEN.x) * KU[0] + (z - KRAKEN.z) * KU[1], (x - KRAKEN.x) * KN[0] + (z - KRAKEN.z) * KN[1]];

// --- shape --------------------------------------------------------------------
// the body from the tip of the mantle to the crown of arms: [s, half width, half height, centre y]
const KBODY = [[-300, .5, .5, -62], [-290, 24, 24, -58], [-255, 58, 60, -36], [-195, 86, 92, -8], [-130, 92, 100, 2], [-70, 78, 84, -8], [-30, 60, 64, -18], [10, 62, 66, -12], [45, 64, 62, -26], [80, 60, 46, -56], [108, 42, 30, -80], [122, .5, .5, -88]];
const KEYE = { s: 22, w: 43, y: 25, r: 15, out: [-.35, .78, .52] }; // out: which way the eye looks, as (s, w, y)
// Each arm is a path of [x, z] in the world, or [x, z, y] where it leaves the sea bed.
// coil: [first radius, turns, side] of the curl at the end. roll: how far the suckers face sideways.
const KARMS = [
  { r: 23, at: -.7, path: [[455, 535], [385, 522], [310, 560], [235, 545, 34], [165, 590], [95, 565], [25, 640], [-60, 690]], coil: [34, 1.5, 1], roll: .9 },         // across Smugglers Kelp
  { r: 20, at: -1.9, path: [[500, 478], [530, 415], [572, 392, 46], [610, 345], [600, 300]], coil: [26, 1.4, 1], roll: -1 },                                              // past the pier to the harbor
  { r: 21, at: -1.25, path: [[492, 520, 10], [464, 516, 62], [470, 496, 122], [452, 516, 190]], coil: [22, 1.15, 0], up: 1, sway: 9, roll: 0 },                              // out of the sea
  { r: 21, at: .95, path: [[640, 700], [665, 760], [625, 815], [560, 835]], coil: [28, 1.5, -1], roll: .9 },
  { r: 22, at: 1.55, path: [[690, 655], [755, 690], [800, 640, 62], [815, 570], [775, 520]], coil: [32, 1.6, -1], roll: -.9 },
  { r: 20, at: 1.2, path: [[640, 668, 20], [674, 690, 78], [668, 712, 140], [696, 724, 198]], coil: [20, 1.2, 0], up: 1, sway: 9, roll: 0 },                                  // out of the sea
  { r: 21, at: 2.2, path: [[705, 585], [765, 535], [800, 470, 58], [835, 410], [800, 350]], coil: [28, 1.5, -1], roll: .9 },
  { r: 19, at: .1, path: [[478, 702, -120], [456, 706, -190], [448, 712, -262], [444, 716, -318]], coil: [15, 1.3, 0], hang: 1, sway: 6, roll: Math.PI },                       // down into Rock Bottom
];
const kCurve = (K, s, j) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < s) i++; const t = clamp((s - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), q = k => K[clamp(k, 0, K.length - 1)][j], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return Math.max(j < 3 ? .5 : -999, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); };
const kSag = s => lerp(1.28, 1.6, smooth(-70, 0, s)); // how much deeper the underside is than the back is high
const kNoise = (x, y, z) => fbm(x + z * .37 + 50, y - z * .61 + 50); // cheap noise over a curved surface

// A sheet of points as a smooth mesh. at(i, j) gives { p, c, k }: place, colour, [sway, phase].
function kGrid(n, m, wrap, at, out) {
  const w = wrap ? m : m + 1, P = new Float32Array((n + 1) * w * 3), C = new Float32Array(P.length), K = new Float32Array((n + 1) * w * 2), I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) { const v = at(i, j), o = i * w + j; P.set([v.p.x, v.p.y, v.p.z], o * 3); C.set([v.c.r, v.c.g, v.c.b], o * 3); if (v.k) K.set(v.k, o * 2); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * w + j, b = i * w + (j + 1) % w, c = a + w, d = b + w; out ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const KSKIN = { top: col('#6e3a2b'), dark: col('#3a1712'), pale: col('#c99a80'), under: col('#c79a84') };

// where the skin is: s along the body, a round it from the top
function kBodyAt(s, a, out = V()) {
  let W = kCurve(KBODY, s, 1), H = kCurve(KBODY, s, 2), Y = kCurve(KBODY, s, 3), x = Math.sin(a), y = Math.cos(a), f = 1;
  const sac = smooth(-15, -80, s), taper = clamp(W / 40, 0, 1);
  f += (kNoise(s * .016, x * 1.6, y * 1.6) - .5) * .2 * taper;                                        // slack, uneven flesh
  f += (1 - Math.abs(2 * noise(a * 2.6 + 20 + Math.sin(s * .03) * .5, s * .012 + 9) - 1)) * -.05 * sac;   // long folds in the mantle
  f += Math.sin(s * .34 + 2 * noise(s * .05, a * 2)) * .012 * smooth(-95, -45, s) * smooth(35, -20, s);  // rings round the neck
  const p = [s, x * W * f, Y + y * H * f * (y < 0 ? kSag(s) : 1)]; // it sags on to the sea bed
  for (const q of [-1, 1]) { // the eyes sit in raised sockets, with a hollow between them
    const e = [p[0] - KEYE.s, q * p[1] - KEYE.w, p[2] - KEYE.y], ax = e[0] * KEYE.out[0] + e[1] * KEYE.out[1] + e[2] * KEYE.out[2], rad = Math.sqrt(Math.max(0, e[0] * e[0] + e[1] * e[1] + e[2] * e[2] - ax * ax));
    const k = (8 * Math.exp(-Math.pow((rad - 18) / 8, 2)) - 13 * smooth(15, 9, rad)) * smooth(-12, 0, ax); p[0] += KEYE.out[0] * k; p[1] += q * KEYE.out[1] * k; p[2] += KEYE.out[2] * k;
  }
  p[2] -= 9 * Math.exp(-(p[1] * p[1]) / 420) * smooth(-30, 5, s) * smooth(75, 40, s) * Math.max(y, 0);
  return out.copy(kPt(...p));
}
function krakenBodyGeo() {
  const n = 210, m = 170;
  return kGrid(n, m, true, (i, j) => {
    const u = i / n, s = lerp(-300, 122, u - Math.sin(u * TAU) * .035), a = j / m * TAU, p = kBodyAt(s, a), low = smooth(-.15, -.85, Math.cos(a));
    const c = KSKIN.top.clone().lerp(KSKIN.dark, .55 * noise(s * .02 + 4, a * 2.2)).lerp(KSKIN.under, low * .6);
    return { p, c, k: [smooth(-20, -110, s) * smooth(-300, -240, s) * 2.6, 9] }; // aK for the body: how far it swells with a breath
  }, true);
}

// The middle line of an arm: points about 3 m apart, each with its radius, sucker side and sway.
function krakenArmLine(d, i) {
  const [cx, cz] = [KRAKEN.x + KU[0] * 72, KRAKEN.z + KU[1] * 72], a = d.at, root = [28, 50].map(q => { const s = 72 + Math.cos(a) * q, w = Math.sin(a) * q; const p = kPt(s, w, q === 28 ? -66 : -72); return [p.x, p.z, p.y, 1]; });
  const L = [[cx, cz, -62, 1], ...root, ...d.path].map(q => ({ p: V(q[0], q[2] ?? 0, q[1]), free: q[2] !== undefined }));
  // finish with a curl
  const e = L[L.length - 1].p, b = L[L.length - 2].p, [R, turns, side] = d.coil, up = d.up || d.hang;
  for (const q of L) if (!q.free) q.p.y = bedAt(q.p.x, q.p.z);
  const f = e.clone().sub(b); if (!up) f.y = 0; f.normalize(); const flat = V(f.x, 0, f.z).normalize();
  const r = up ? f.clone().cross(V(0, 1, 0).cross(f).normalize()).multiplyScalar(-1).normalize() : V(-flat.z * side, 0, flat.x * side); if (up && r.dot(V(e.x - cx, 0, e.z - cz)) * (d.hang ? -1 : 1) < 0) r.negate();
  const N = 9 * turns | 0, lift = up ? V(-flat.z, 0, flat.x) : V(0, 1, 0); let ang = 0; const pen = e.clone();
  for (let k = 1; k <= N; k++) { const rr = R * (1 - .8 * k / N), st = turns * TAU / N; ang += st; pen.addScaledVector(f, Math.cos(ang - st / 2) * rr * st).addScaledVector(r, Math.sin(ang - st / 2) * rr * st); L.push({ p: pen.clone().addScaledVector(lift, up ? k * .7 : 0), free: up, curl: k / N }); }
  const curve = new THREE.CatmullRomCurve3(L.map(q => q.p), false, 'centripetal'), len = curve.getLength(), n = Math.ceil(len / 3), P = [], at = [];
  for (let k = 0; k <= n; k++) { const u = k / n; P.push(curve.getPointAt(u)); at.push(d.r * Math.pow(1 - u, .8) * (.96 + .08 * noise(u * 40, i)) + .9 * (1 - Math.pow(u, 30))); }
  // rest on the sea bed, without following every bump in it
  for (let pass = 0; pass < 14; pass++) {
    if (!d.hang) for (let k = 12; k <= n; k++) P[k].y = Math.max(P[k].y, bedAt(P[k].x, P[k].z) + at[k] * .5);
    if (pass < 13) { const Y = P.map(p => p.y); for (let k = 10; k < n; k++) P[k].y = (Y[k - 2 < 0 ? 0 : k - 2] + Y[k - 1] + Y[k] + Y[k + 1] + Y[Math.min(n, k + 2)]) / 5; }
  }
  const T = P.map((p, k) => P[Math.min(n, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize());
  // carry the sucker side along the arm so it never twists by accident
  let o = V(0, -1, 0); const O = T.map((t, k) => { o = o.clone().addScaledVector(t, -o.dot(t)).normalize(); if (!up && k > 20) { const g = V(0, -1, 0).addScaledVector(t, t.y).normalize(); o.lerp(g, .08).normalize(); } const u = k / n; return o.clone().applyAxisAngle(t, d.roll * smooth(.08, .3, u) * (up ? 1 : .75 + .35 * Math.sin(u * 14 + i))); });
  const sway = T.map((_, k) => (d.sway || 1.5) * Math.pow(smooth(.12, 1, k / n), 1.4)), ph = T.map((_, k) => i * 2.1 - k * 3 / 95);
  return { P, T, O, R: at, sway, ph, n, len };
}
function krakenArmGeo(A, i) {
  const m = 30, p = V(), b = V();
  return kGrid(A.n, m, true, (k, j) => {
    const a = j / m * TAU, c = Math.cos(a), s = Math.sin(a), R = A.R[k]; b.crossVectors(A.T[k], A.O[k]); // c = 1 on the sucker side
    const f = R * (1 - .16 * smooth(.55, 1, c)) * (1 + (kNoise(k * .11 + i * 7, c * 1.5, s * 1.5) - .5) * .16 + .012 * Math.sin(k * 1.9)); // flattened below, muscled above
    p.copy(A.P[k]).addScaledVector(A.O[k], c * f).addScaledVector(b, s * f * 1.04);
    const col1 = KSKIN.top.clone().lerp(KSKIN.dark, .6 * noise(k * .05 + i * 9, s * 2 + 4)).lerp(KSKIN.under, smooth(.1, .75, c) * .85);
    return { p, c: col1, k: [A.sway[k], A.ph[k]] };
  }, false);
}
// Two rows of cupped suckers. One merged mesh per arm.
const KCUP = [[.62, -.5], [.8, -.1], [1, .2], [1.02, .42], [.86, .56], [.66, .46], [.46, .2], [.26, .06], [.02, .02]]; // outline from the stalk over the rim and into the cup
function krakenSuckerGeo(A) {
  const seg = 20, cup = KCUP.length, P = [], N = [], C = [], K = [], I = [], x = V(), y = V(), z = V(), o = V(), q = V(), rim = col('#c79f8c'), pit = col('#5a2f2a');
  let d = 34;
  while (true) {
    const f = d / A.len * A.n, k = f | 0; if (k >= A.n * .97) break; const R = A.R[k], r = R * .235;
    for (const side of [-1, 1]) {
      const kk = Math.min(A.n, Math.round(f + (side > 0 ? r / 3 : 0))), v = .85 + hash2(kk, side) * .25; z.crossVectors(A.T[kk], A.O[kk]).normalize(); y.copy(A.O[kk]).multiplyScalar(.93).addScaledVector(z, side * .36).normalize(); x.copy(A.T[kk]); z.crossVectors(x, y).normalize();
      o.copy(A.P[kk]).addScaledVector(A.O[kk], A.R[kk] * .8).addScaledVector(q.crossVectors(A.T[kk], A.O[kk]), side * A.R[kk] * .34); const base = P.length / 3;
      for (let i = 0; i < cup; i++) for (let j = 0; j < seg; j++) {
        const a = j / seg * TAU, rr = KCUP[i][0] * r * v * (1 + (i > 2 && i < 7 ? .05 * (noise(a * 2.2 + d, side + 5) - .5) * Math.sin(a / 2) : 0)); q.copy(o).addScaledVector(x, Math.cos(a) * rr).addScaledVector(z, Math.sin(a) * rr).addScaledVector(y, KCUP[i][1] * r * v);
        P.push(q.x, q.y, q.z); const c = i < 6 ? rim : pit, e = i < 3 ? .8 : i < 6 ? 1 : 1 - (i - 6) * .2; C.push(c.r * e, c.g * e, c.b * e); K.push(A.sway[kk], A.ph[kk]);
        if (i < cup - 1) { const b = base + i * seg, j1 = (j + 1) % seg; I.push(b + j, b + j + seg, b + j1, b + j1, b + j + seg, b + j1 + seg); }
      }
    }
    d += Math.max(r * 2.15, 1.6);
  }
  const g = new THREE.BufferGeometry(); for (const [n, L, s] of [['position', P, 3], ['color', C, 3], ['aK', K, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(L, s)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// The web of skin between two neighbouring arms.
function krakenWebGeo(A, B) {
  const n = 26, m = 22, reach = 30;
  return kGrid(n, m, false, (i, j) => {
    const v = j / m, bow = Math.sin(v * Math.PI), k = 4 + i / n * reach * (1 - .5 * bow), at = (L, q) => { const f = q | 0; return L.P[f].clone().lerp(L.P[f + 1], q - f).addScaledVector(L.O[f], -L.R[f] * .35); };
    const p = at(A, k).lerp(at(B, k), v); p.y += bow * 7 * (1 - i / n) - bow * i / n * 5 + (noise(v * 9, i * .3) - .5) * 3;
    return { p, c: KSKIN.top.clone().lerp(KSKIN.dark, .3 + .4 * noise(v * 6, i * .2)), k: [0, 0] };
  }, false);
}

// --- skin ------------------------------------------------------------------------
// uK: x = time, y = alarm (0 calm, 1 furious), z = breath
const KUNI = { value: { x: 0, y: 0, z: 0, w: 0 } };
const KMOVE = `
  { float am=aK.x, ph=aK.y; vR=position;
    #ifdef KBODY_SKIN
      transformed+=objectNormal*am*uK.z;
    #else
      transformed+=am*vec3(sin(uK.x*.42+ph),.55*sin(uK.x*.33+ph*1.3),cos(uK.x*.37+ph));
    #endif
  }`;
function krakenSway(am, ph, t, out) { return out.set(Math.sin(t * .42 + ph), .55 * Math.sin(t * .33 + ph * 1.3), Math.cos(t * .37 + ph)).multiplyScalar(am); }
// Wet octopus skin: blotches, a net of fine grooves and grain, all worked out from the resting position.
function krakenMat(kind) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === 'web' ? THREE.DoubleSide : THREE.FrontSide }); m.defines = { GLOSS: kind === 'cup' ? '.2' : '.2' }; if (kind === 'body') m.defines.KBODY_SKIN = 1;
  m.onBeforeCompile = s => {
    s.uniforms.uK = KUNI;
    s.vertexShader = 'uniform vec4 uK; attribute vec2 aK; varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + KMOVE);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec4 uK; varying vec3 vR;
      vec4 kTri(vec3 p,vec3 w,float f,inout vec3 g,float k){ vec4 a=texture2D(oN,p.zy*f),b=texture2D(oN,p.xz*f+.37),c=texture2D(oN,p.xy*f+.71); g+=k*(vec3(0.,a.g-.5,a.r-.5)*w.x+vec3(b.r-.5,0.,b.g-.5)*w.y+vec3(c.rg-.5,0.)*w.z); return a*w.x+b*w.y+c*w.z; } // g gathers the slope
      void main() {`).replace('#include <emissivemap_fragment>', `
      { vec3 wn=inverseTransformDirection(normal,viewMatrix), w=pow(abs(wn),vec3(4.)); w/=w.x+w.y+w.z; float px=length(fwidth(vR)), near=smoothstep(.5,.06,px), mid=smoothstep(1.8,.35,px), far=smoothstep(7.,1.5,px); // detail fades out before it gets finer than a pixel
        vec3 g=vec3(0.); vec4 A=kTri(vR,w,.0052,g,.5), B=kTri(vR,w,.021,g,.55*far), C=kTri(vR+(B.rgb-.5)*9.,w,.062,g,.95*mid), D=kTri(vR,w,.31,g,.95*near);
        #ifdef KCUP_SKIN
          diffuseColor.rgb*=.7+.6*C.b;
        #else
          float net=smoothstep(.2,1.,C.a), folds=smoothstep(.4,1.,B.a), blot=smoothstep(.47,.6,A.b*.62+B.b*.38), spot=smoothstep(.56,.66,B.b*.55+C.b*.45);
          vec3 c=diffuseColor.rgb; c=mix(c,c*vec3(.36,.3,.34),blot*.8); c=mix(c,vec3(.62,.42,.31),spot*.42*(1.-blot*.5)); // chromatophores: dark clouds and pale flecks
          c*=1.-.26*net*mid-.2*folds; c*=.72+.56*D.b*near+.28*(1.-near);
          float wave=smoothstep(.55,1.,sin(dot(vR,vec3(.021,.03,.026))+A.b*7.-uK.x*(.5+uK.y*4.))); // dark bands drift over the skin, and race when it is angry
          c*=1.-wave*(.2+.4*uK.y); c=mix(c,c*vec3(2.1,.62,.5)+vec3(.05,.0,.0),uK.y*.4);
          diffuseColor.rgb=c; oGlow+=vec3(.5,.05,.02)*uK.y*(1.-wave)*.1;
        #endif
        normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz);
        vec3 V=normalize(cameraPosition-vOW), N=inverseTransformDirection(normal,viewMatrix); float rim=pow(1.-abs(dot(V,N)),3.); totalEmissiveRadiance+=diffuseColor.rgb*(.05+rim*.22*(.3+oT.y)); // light soaking through the flesh
      }`);
  };
  if (kind === 'cup') m.defines.KCUP_SKIN = 1; m.customProgramCacheKey = () => 'kraken-' + kind; return m;
}
function krakenShadow(kind) { // shadows have to sway with the arms
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); if (kind === 'body') m.defines = { KBODY_SKIN: 1 };
  m.onBeforeCompile = s => { s.uniforms.uK = KUNI; s.vertexShader = 'uniform vec4 uK; attribute vec2 aK; varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 objectNormal=normal;' + KMOVE); };
  m.customProgramCacheKey = () => 'kraken-shadow-' + kind; return m;
}
// An octopus eye: brassy iris with a flat, level pupil that opens when it is angry. +z looks out.
function krakenEyeMat() {
  const m = new THREE.MeshLambertMaterial({ color: '#fff' }); m.defines = { GLOSS: '.55' };
  m.onBeforeCompile = s => {
    s.uniforms.uK = KUNI; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uK; varying vec3 vL;\nvoid main() {').replace('#include <emissivemap_fragment>', `
      { vec2 p=vL.xy/max(vL.z,.05); if(vL.z<.05) p=vec2(9.); float r=length(p), a=atan(p.y,p.x);
        float open=.12+.07*uK.y, pup=smoothstep(-.02,.03,abs(p.y+.05*cos(p.x*3.))-open*sqrt(max(0.,1.-p.x*p.x/.42)))+step(.65,abs(p.x)); pup=min(pup,1.);
        float fib=texture2D(oN,vec2(a*.95,r*.16)).b, fib2=texture2D(oN,vec2(a*3.1,r*.4+.3)).b;
        vec3 iris=mix(vec3(.2,.075,.018),vec3(.72,.4,.12),smoothstep(.3,.75,fib*.6+fib2*.5)); iris*=.55+.75*smoothstep(1.,.35,r); iris=mix(iris,vec3(.16,.06,.03),smoothstep(.82,1.02,r));
        vec3 c=mix(vec3(.006,.008,.012),iris,pup); c=mix(c,vec3(.2,.12,.1)*(.6+.6*fib),smoothstep(1.02,1.2,r));
        diffuseColor.rgb=c; float lit=pup*smoothstep(1.05,.5,r); totalEmissiveRadiance+=c*lit*(.16+.5*uK.y); oGlow+=vec3(1.,.36,.08)*lit*c.r*(.05+.45*uK.y); }`);
  };
  m.customProgramCacheKey = () => 'kraken-eye'; return m;
}

// --- the animal ---------------------------------------------------------------------
const Kraken = {
  alarm: 0, blink: 0, next: 4, puff: 0, arms: [], eyes: [], moving: [],
  init() {
    const add = (g, m, o = {}) => { const M = new THREE.Mesh(g, m); g.computeBoundingSphere(); g.boundingSphere.radius += 14; M.userData.nocast = !!o.nocast; if (o.shadow) M.customDepthMaterial = o.shadow; G.scene.add(M); return M; };
    const arm = krakenMat('arm'), cup = krakenMat('cup'), web = krakenMat('web'), sh = krakenShadow('arm'); this.lines = KARMS.map(krakenArmLine);
    add(krakenBodyGeo(), krakenMat('body'), { shadow: krakenShadow('body') });
    this.lines.forEach((A, i) => { add(krakenArmGeo(A, i), arm, { shadow: sh }); add(krakenSuckerGeo(A), cup, { nocast: 1 }); });
    const ring = KARMS.map((d, i) => [d.at, i]).sort((a, b) => a[0] - b[0]); for (let q = 0; q < ring.length - 1; q++) add(krakenWebGeo(this.lines[ring[q][1]], this.lines[ring[q + 1][1]]), web, { nocast: 1 });
    this.face(arm); this.wreckage(); this.solid();
  },
  face(skin) {
    const still = g => { g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }, em = krakenEyeMat(), r = KEYE.r, tone = KSKIN.top.clone().lerp(KSKIN.dark, .35);
    const lid = still(paint(new THREE.SphereGeometry(r * 1.07, 40, 16, 0, TAU, 0, Math.PI * .5), tone));
    for (const q of [-1, 1]) {
      const g = new THREE.Group(); g.position.copy(kPt(KEYE.s, q * KEYE.w, KEYE.y)); const out = kPt(KEYE.s + KEYE.out[0] * 60, q * (KEYE.w + KEYE.out[1] * 60), KEYE.y + KEYE.out[2] * 60); g.lookAt(out); G.scene.add(g);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), em), top = new THREE.Mesh(lid, skin), low = new THREE.Mesh(lid, skin); g.add(ball, top, low); for (const o of [ball, top, low]) o.userData.nocast = true;
      this.eyes.push({ g, ball, top, low, home: g.quaternion.clone(), side: q });
      // the horns of skin above each eye
      for (const [ds, h, k] of [[-9, 20, 3.4], [3, 27, 4.2], [14, 15, 2.8]]) { const b = kPt(KEYE.s + ds, q * (KEYE.w - 14), KEYE.y + 17), M = new THREE.Mesh(still(taper([[0, -5, 0], [q * 1.5, h * .4, 1], [q * 4, h * .8, -2], [q * 3, h, -4]], k, .3, tone, 18, 14)), skin); M.position.copy(b); G.scene.add(M); Solids.ball(b.x + q * 2, b.y + h * .42, b.z - 1, k * .95, h * .62, k * .95); }
    }
    // the siphon it breathes out of, on the city side
    const a = kPt(-28, -48, -34), b = kPt(-14, -70, -30), c = kPt(4, -84, -16), d = kPt(16, -92, -4); this.siphon = d; this.blow = d.clone().sub(c).normalize();
    const cv = new THREE.CatmullRomCurve3([a, b, c, d]), T = cv.getTangentAt(1), n = 40, m = 28, U = V(0, 1, 0).cross(T).normalize(), W = T.clone().cross(U);
    const tube = kGrid(n, m, true, (i, j) => { const inside = i > 32, u = inside ? 1 - (i - 32) * .02 : i / 32, ang = j / m * TAU, rr = inside ? 7.2 - (i - 32) * .25 : lerp(17, 8.6, Math.pow(u, .7)) * (1 + .03 * Math.sin(i * 1.7)); const p = cv.getPointAt(u).addScaledVector(U, Math.cos(ang) * rr).addScaledVector(W, Math.sin(ang) * rr); return { p, c: inside ? col('#1a0a0a') : tone.clone().lerp(KSKIN.under, .25), k: [0, 0] }; }, false);
    const M = new THREE.Mesh(tube, skin); G.scene.add(M); for (let i = 0; i < 9; i++) { const u = i / 8, p = cv.getPointAt(u), rr = lerp(16, 8, Math.pow(u, .7)); Solids.ball(p.x, p.y, p.z, rr, rr, rr); }
  },
  // Things that have stuck to it over the centuries: barnacles, harpoons and stolen anchors.
  wreckage() {
    const list = [], up = V(0, 1, 0), q = new THREE.Quaternion(), out = V(), one = (s, a) => { const p = kBodyAt(s, a), e = kBodyAt(s + 2, a).sub(p), f = kBodyAt(s, a + .02).sub(p); out.crossVectors(f, e).normalize(); const c = kPt(s, 0, kCurve(KBODY, s, 3)); if (out.dot(p.clone().sub(c)) < 0) out.negate(); return p; };
    const M = new THREE.Matrix4(), spin = new THREE.Quaternion();
    for (let c = 0; c < 26; c++) { const s0 = -270 + hash2(c, 1) * 240, a0 = (hash2(c, 2) - .5) * 3.4; for (let k = 0; k < 13; k++) { const r = Math.sqrt(k) * 1.5, p = one(s0 + Math.sin(k * 2.4) * r, a0 + Math.cos(k * 2.4) * r / 80), z = .4 + hash2(c, k + 5); q.setFromUnitVectors(up, out); M.compose(p, q, V(z, z, z)); const t = col('#b9b3a0').multiplyScalar(.32 + .3 * hash2(k, c)); list.push(cyl(.45, 1.1, 1.5, 9, t, M), cyl(.4, .1, .5, 9, '#2c2822', M.clone().multiply(mat(0, .53, 0)))); } }
    const iron = (x, y, z) => col('#4b3a30').lerp(col('#8a4a26'), noise(x * 2 + 9, y * 2 + z)), anchor = merge([cyl(.5, .6, 15, 10, iron, mat(0, 0, 0)), cyl(.35, .35, 9, 8, iron, mat(0, 5.6, 0, 0, 0, Math.PI / 2)), paint(new THREE.TorusGeometry(1.5, .32, 8, 18), iron, mat(0, 8.8, 0)), taper([[-6, -4, 0], [-4, -7, 0], [0, -8.4, 0], [4, -7, 0], [6, -4, 0]], .7, .7, iron, 20, 8), ...[-1, 1].map(k => cyl(.02, 1.5, 3.4, 4, iron, mat(k * 6, -3.2, 0, 0, 0, k * .3)))]);
    for (const [s, a, z, t] of [[-150, -.75, 1.3, 1.1], [-205, -1.15, 1, .9], [-95, -.5, 1, 1.25], [-175, .6, 1.4, 1], [-110, 1.15, 1.1, .8]]) { const p = one(s, a); q.setFromUnitVectors(up, out).multiply(spin.setFromEuler(new THREE.Euler(0, s, Math.PI - t))); list.push(anchor.clone().applyMatrix4(M.compose(p.addScaledVector(out, 2.4 * z), q, V(z, z, z)))); Solids.box(M, 0, 0, 0, 1.2, 15, 1.2); Solids.box(M, 0, -5, 0, 11, 3.4, 1.4); }
    for (let i = 0; i < 15; i++) { const p = one(-260 + i * 17, (hash2(i, 31) - .5) * 2.6); out.x += hash2(i, 3) - .5; out.z += hash2(i, 4) - .5; q.setFromUnitVectors(up, out.normalize()); const len = 7 + hash2(i, 8) * 7; list.push(cyl(.16, .16, len, 7, iron, M.compose(p.addScaledVector(out, len * .4), q, _one3)), cyl(.34, .34, .5, 8, '#8d8674', M.clone().multiply(mat(0, len * .42, 0)))); }
    const m = new THREE.Mesh(merge(list.map(g => g.index ? g.toNonIndexed() : g)), new THREE.MeshLambertMaterial({ vertexColors: true })); G.scene.add(m);
  },
  // Solid shapes: stretched balls, turned to line up with the trench
  solid() {
    const blob = (p, rs, ry, rw, pad = 0) => { const h = Math.max(rs, rw) + pad, c = { x0: p.x - h, x1: p.x + h, z0: p.z - h, z1: p.z + h, y0: p.y - ry - pad, y1: p.y + ry + pad, blob: [rs, ry, rw], cx: p.x, cy: p.y, cz: p.z }; addCol(c); return c; };
    for (let s = -272; s <= 104; s += 10) { const H = kCurve(KBODY, s, 2) * 1.01, k = kSag(s); blob(kPt(s, 0, kCurve(KBODY, s, 3) - H * (k - 1) / 2), 22, H * (k + 1) / 2, kCurve(KBODY, s, 1) * 1.01); }
    for (const e of this.eyes) blob(e.g.position, KEYE.r * 1.15, KEYE.r * 1.15, KEYE.r * 1.15);
    for (const A of this.lines) for (let k = 14, d = 0; k <= A.n; k += Math.max(1, Math.round(A.R[k] * .2))) { const c = blob(A.P[k], A.R[k] * 1.04, A.R[k] * 1.04, A.R[k] * 1.04, A.sway[k]); c.arm = 1; if (A.sway[k] > .6) this.moving.push([c, A.P[k], A.sway[k], A.ph[k]]); }
  },
  update(dt, alarm = 0) {
    this.alarm = damp(this.alarm, alarm, alarm > this.alarm ? 5 : 1.4, dt); const t = G.t, u = KUNI.value, breath = Math.sin(t * .55); Object.assign(u, { x: t, y: this.alarm, z: breath });
    for (const [c, p, am, ph] of this.moving) { krakenSway(am, ph, t, _kv); c.cx = p.x + _kv.x; c.cy = p.y + _kv.y; c.cz = p.z + _kv.z; }
    if (P.pos.distanceToSquared(KRAKEN) > 9e5) return;
    if ((this.next -= dt) < 0) { this.blink = 1; this.next = rnd(5, 11); } this.blink = Math.max(0, this.blink - dt * .9); const shut = Math.sin(this.blink * Math.PI) * (1 - this.alarm), open = lerp(.3, .52, this.alarm);
    for (const e of this.eyes) { // the eyes follow the shark as far as they can turn
      _kq.copy(e.home).invert(); _kv.copy(P.pos).sub(e.g.position).applyQuaternion(_kq).normalize(); const yaw = clamp(Math.atan2(_kv.x, Math.max(_kv.z, .2)), -.5, .5), pitch = clamp(Math.asin(clamp(_kv.y, -1, 1)), -.35, .4); e.ball.rotation.y = damp(e.ball.rotation.y, yaw, 1.8, dt); e.ball.rotation.x = damp(e.ball.rotation.x, -pitch, 1.8, dt);
      e.top.rotation.x = lerp(-open, .45, shut); e.low.rotation.x = Math.PI + lerp(open + .12, -.4, shut);
    }
    if (near(this.siphon, P.pos, 260)) { const out = Math.cos(t * .55); if (out < -.2 && rnd() < dt * 26) { const v = this.blow, k = 15 * -out; FX.add(this.siphon.x + rnd(-4, 4), this.siphon.y + rnd(-4, 4), this.siphon.z + rnd(-4, 4), v.x * k, v.y * k + 2, v.z * k, rnd(1.5, 3.5), rnd(.3, .9), 1.4, .85, 1, 1, .8, 0, 1, 4); } }
  },
  // the height of its back over a place on the sea bed, or -999 where there is none. Arms that rise to the surface don't count.
  top(x, z, pad = 0) {
    let y = -999; const g = bedAt(x, z); for (const c of GRID.get(cellKey(Math.floor(x / CS), Math.floor(z / CS))) || []) {
      if (!c.blob || c.cy - c.blob[1] > g + 45) continue; const dx = x - c.cx, dz = z - c.cz, d = Math.hypot((dx * KU[0] + dz * KU[1]) / (c.blob[0] + pad), (dx * KN[0] + dz * KN[1]) / (c.blob[2] + pad)); if (d < 1) y = Math.max(y, c.cy + c.blob[1] * Math.sqrt(1 - d * d));
    } return y;
  },
  // the outline on the map
  map(x) {
    x.save(); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#5b2430';
    for (const A of this.lines) for (let k = 0; k < A.n; k += 3) { x.lineWidth = Math.max(1.2, A.R[k]); x.beginPath(); x.moveTo(...m2(A.P[k].x, A.P[k].z)); const q = A.P[Math.min(A.n, k + 3)]; x.lineTo(...m2(q.x, q.z)); x.stroke(); }
    for (let s = -298; s < 118; s += 4) { const p = kPt(s, 0, 0); x.beginPath(); x.arc(...m2(p.x, p.z), kCurve(KBODY, s, 1) / 2, 0, TAU); x.fill(); } x.restore();
  }
};
const _kv = V(), _kq = new THREE.Quaternion();
