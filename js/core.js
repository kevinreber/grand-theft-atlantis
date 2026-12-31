// ---------------------------------------------------------------------------
// core.js: helpers, the shared "ocean" shader (fog, caustics), geometry tools
// Every file here is a plain script and shares one global scope.
// ---------------------------------------------------------------------------
const SURF = 170;          // height of the sea surface
const HALF = 900;          // the world runs from -HALF to +HALF on x and z
const PITCH = 84;          // distance between two parallel roads
const ROADS = 5;           // roads run from -ROADS*PITCH to +ROADS*PITCH
const CITY = PITCH * ROADS;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = h => new THREE.Color(h);
// world building uses a seeded generator, so the city is the same every time
let _seed = 90210;
const srand = () => { _seed = (_seed + 0x6D2B79F5) | 0; let t = Math.imul(_seed ^ _seed >>> 15, 1 | _seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sr = (a, b) => a + (b - a) * srand();
const spick = a => a[Math.floor(srand() * a.length)];
const rnd = (a = 0, b = 1) => a + (b - a) * Math.random();
const pick = a => a[Math.floor(Math.random() * a.length)];
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(ix, iy), hash2(ix + 1, iy), u), lerp(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), u), v);
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .28 + noise(x * 4.3, y * 4.3) * .17;
// yaw/pitch -> unit direction. Yaw 0 looks along +z.
const dirOf = (yaw, pitch, out = V()) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

// --- ocean uniforms ---------------------------------------------------------
// Plain objects on purpose: three.js clones vectors per material but keeps a
// plain object by reference, so one write here reaches every material.
const OC = {
  oT: { value: { x: 0, y: 1, z: 1 / 270, w: 0 } },     // time, daylight, fog density, camera above water
  oMid: { value: { x: .1, y: .5, z: .6, w: 0 } },
  oUp: { value: { x: .4, y: .8, z: .9, w: 0 } },
  oDown: { value: { x: 0, y: .2, z: .3, w: 0 } },
};
const OCEAN_GLSL = `
uniform vec4 oMid,oUp,oDown;
vec3 oceanCol(vec3 d){
  vec3 c=mix(oMid.rgb,oUp.rgb,smoothstep(0.02,.85,d.y));
  return mix(c,oDown.rgb,smoothstep(0.02,-.6,d.y));
}
float caus(vec2 p,float t){
  p*=.2; vec2 q=p+vec2(sin(p.y*1.7+t),cos(p.x*1.9-t*.8))*.6;
  float a=abs(sin(q.x*2.+t*.6)+sin(q.y*2.3-t*.5)+sin((q.x+q.y)*1.6+t*.4));
  float b=1.-min(a*.62,1.); return b*b*b;
}`;
{
  const S = THREE.ShaderChunk;
  S.fog_pars_vertex = `uniform vec4 oT;\n#ifdef USE_FOG\nvarying vec3 vOW;\n#endif`;
  S.fog_vertex = `#ifdef USE_FOG\nvOW=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif`;
  S.fog_pars_fragment = `uniform vec4 oT;\n${OCEAN_GLSL}\n#ifdef USE_FOG\nvarying vec3 vOW;\n#endif`;
  S.fog_fragment = `#ifdef USE_FOG
  vec3 oV=vOW-cameraPosition; float oD=length(oV);
  float oF=1.-exp(-pow(oD*oT.z,1.35));
  #ifdef GLOW
    gl_FragColor.rgb*=1.-oF;
  #else
    if(vOW.y<${SURF.toFixed(1)}){
      float cz=caus(vOW.xz+vOW.y*.35,oT.x*.9)*oT.y*smoothstep(-90.,60.,vOW.y)*exp(-oD*.012);
      gl_FragColor.rgb+=gl_FragColor.rgb*cz*.5;
    }
    gl_FragColor.rgb=mix(gl_FragColor.rgb,oceanCol(oV/max(oD,.001)),oF);
  #endif
  #endif`;
  for (const k in THREE.ShaderLib) Object.assign(THREE.ShaderLib[k].uniforms, OC);
}

// --- geometry tools ---------------------------------------------------------
// paint(): bakes a colour (or a per-vertex colour function) into a geometry.
function paint(g, c, m) {
  if (g.index) g = g.toNonIndexed(); else g = g.clone();
  if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
  const fn = typeof c === 'function' ? c : null, k = fn ? null : (c.isColor ? c : col(c));
  for (let i = 0; i < n; i++) { const q = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), i) : k; a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const a = new Float32Array(n * 3); let o = 0;
    for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(a, 3));
  }
  out.computeBoundingSphere();
  return out;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// loft(): sweeps an ellipse along z. keys = [z, halfWidth, halfHeight, yCentre]
function loft(keys, rings, seg, colour) {
  const pos = [], idx = [], cols = [];
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = (u, k) => { const f = u * (keys.length - 1), i = Math.min(Math.floor(f), keys.length - 2), t = f - i; const K = j => keys[clamp(j, 0, keys.length - 1)][k] ?? 0; return cr(K(i - 1), K(i), K(i + 1), K(i + 2), t); };
  for (let i = 0; i <= rings; i++) {
    const u = i / rings, z = at(u, 0), w = Math.max(at(u, 1), .001), h = Math.max(at(u, 2), .001), y0 = at(u, 3);
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * TAU; // 0 = top
      const x = Math.sin(a) * w, y = Math.cos(a) * h + y0; pos.push(x, y, z);
      const c = colour(z, a > Math.PI ? TAU - a : a, x, y, a); cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  // rings run nose to tail (z falling) or tail to nose: keep faces outward
  if (keys[0][0] < keys[keys.length - 1][0]) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.setIndex(idx); g.computeVertexNormals();
  const out = g.toNonIndexed(); return out;
}
// fin(): an outline cut from a sheet. plane 'yz' stands upright, 'xz' lies flat.
function fin(pts, th, plane, c, m) {
  const s = new THREE.Shape(); s.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) s.lineTo(pts[i], pts[i + 1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .5, bevelSize: th * .5, bevelSegments: 1 });
  g.translate(0, 0, -th / 2);
  if (plane === 'yz') g.rotateY(-Math.PI / 2); else g.rotateX(Math.PI / 2);
  return paint(g, c, m);
}
const box = (w, h, d, c, m) => paint(new THREE.BoxGeometry(w, h, d), c, m);
const cyl = (r1, r2, h, s, c, m) => paint(new THREE.CylinderGeometry(r1, r2, h, s), c, m);
const ball = (r, c, m, s = 12) => paint(new THREE.SphereGeometry(r, s, Math.ceil(s * .7)), c, m);

// Body material: vertex colours plus a swim wave.
// uB = phase, amplitude, turn, mode (0 fish: side to side, 1 whale: up and down, 2 manta: flap)
function bodyMat(mode, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: opts.side ?? THREE.FrontSide });
  m.uB = { value: { x: 0, y: .2, z: 0, w: mode } };
  m.onBeforeCompile = s => {
    s.uniforms.uB = m.uB;
    s.vertexShader = 'uniform vec4 uB;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph=uB.x;
      #ifdef USE_INSTANCING
        ph+=oT.x*9.+float(gl_InstanceID)*1.7;
      #endif
      float tw=smoothstep(1.4,-3.6,position.z);
      if(uB.w<.5){ transformed.x+=sin(position.z*.85+ph)*uB.y*(tw+.06)+uB.z*tw*tw*1.6; }
      else if(uB.w<1.5){ transformed.y+=sin(position.z*.8+ph)*uB.y*(tw+.05); transformed.x+=uB.z*tw*tw*1.6; }
      else { transformed.y+=sin(ph-abs(position.x)*.45)*abs(position.x)*uB.y; }`);
  };
  m.customProgramCacheKey = () => 'body';
  return m;
}
