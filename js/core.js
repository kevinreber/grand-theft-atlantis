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

// One tileable texture feeds every surface detail: sand grain, wall grime, water
// ripples (rg = slope, b = height) and the caustic light web (a).
function bakeNoise() {
  const S = 512, H = new Float32Array(S * S), D = new Uint8Array(S * S * 4), M = S - 1;
  const L = []; for (let o = 0, f = 8; o < 6; o++, f *= 2) { const g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = hash2(i % f + o * 17.3, (i / f | 0) + o * 9.1); L.push([f, g, .5 ** o * .52]); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let h = 0; for (const [f, g, a] of L) { const u = x / S * f, v = y / S * f, i = u | 0, j = v | 0, p = u - i, q = v - j, sx = p * p * (3 - 2 * p), sy = q * q * (3 - 2 * q), i1 = (i + 1) % f, j1 = (j + 1) % f; h += a * lerp(lerp(g[j * f + i], g[j * f + i1], sx), lerp(g[j1 * f + i], g[j1 * f + i1], sx), sy); } H[y * S + x] = h; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = y * S + x, k = o * 4, dx = H[y * S + (x + 1 & M)] - H[y * S + (x - 1 & M)], dy = H[(y + 1 & M) * S + x] - H[(y - 1 & M) * S + x];
    // the light web: warped cell borders, bright where two cells meet
    const C = 9, wu = x / S * C + Math.sin(y / S * TAU * 2 + 1) * .28 + Math.sin(y / S * TAU * 5) * .1, wv = y / S * C + Math.sin(x / S * TAU * 2) * .28 + Math.cos(x / S * TAU * 5) * .1, cu = Math.floor(wu), cv = Math.floor(wv); let f1 = 9, f2 = 9;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const gx = (cu + i + C) % C, gy = (cv + j + C) % C, q = Math.hypot(cu + i + hash2(gx + 3.1, gy) - wu, cv + j + hash2(gx, gy + 7.7) - wv); if (q < f1) { f2 = f1; f1 = q; } else if (q < f2) f2 = q; }
    const c = Math.exp((f1 - f2) * 11) * .8 + Math.exp((f1 - f2) * 3) * .3;
    D[k] = clamp(128 - dx * 900, 0, 255); D[k + 1] = clamp(128 - dy * 900, 0, 255); D[k + 2] = clamp(H[o] * 255, 0, 255); D[k + 3] = clamp(c * 255, 0, 255);
  }
  const t = new THREE.DataTexture(D, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// --- ocean uniforms ---------------------------------------------------------
// Plain objects on purpose: three.js clones vectors per material but keeps a
// plain object by reference, so one write here reaches every material.
const OC = {
  oT: { value: { x: 0, y: 1, z: 1 / 270, w: 0 } },     // time, daylight, fog density, camera above water
  oMid: { value: { x: .1, y: .5, z: .6, w: 0 } },
  oUp: { value: { x: .4, y: .8, z: .9, w: 0 } },
  oDown: { value: { x: 0, y: .2, z: .3, w: 0 } },
  oSun: { value: { x: 0, y: 1, z: 0 } },               // direction of the light
  oN: { value: bakeNoise() },                          // detail texture: normal xy, height, caustics
};
const OCEAN_GLSL = `
uniform vec4 oMid,oUp,oDown; uniform sampler2D oN;
vec3 oceanCol(vec3 d){
  vec3 c=mix(oMid.rgb,oUp.rgb,smoothstep(0.02,.85,d.y));
  return mix(c,oDown.rgb,1.-smoothstep(-.6,.02,d.y));
}
float caus(vec2 p,float t){ // two webs drifting across each other
  vec2 w=(texture2D(oN,p*.011+t*.006).rg-.5)*.06;
  float a=texture2D(oN,p*.021+w+vec2(t*.012,t*.008)).a, b=texture2D(oN,mat2(.8,.6,-.6,.8)*p*.0165-w-vec2(t*.01,-t*.011)).a;
  return min(a,b)*1.1+a*b*1.3;
}`;
// light pools under the jellyfish street lamps, worked out from the street grid
const LAMP_GLSL = `
vec3 lampLight(vec3 p){
  vec3 s=vec3(0.); if(max(abs(p.x),abs(p.z))>${(CITY + 26).toFixed(1)}||p.y>30.||p.y<-2.) return s;
  for(int k=0;k<4;k++){
    vec2 o=k==0?vec2(11.,27.72):k==1?vec2(-11.,63.):k==2?vec2(27.72,-11.):vec2(63.,11.);
    vec2 id=floor((p.xz-o)/84.+.5), d=p.xz-id*84.-o; float q=dot(d,d)+(p.y-7.5)*(p.y-7.5)*.6;
    s+=(mod(id.x+id.y+30.,3.)>.5?vec3(1.,.3,.55):vec3(.15,.8,1.))/(1.+q*.022)*smoothstep(900.,100.,q);
  }
  if(p.z>255.){ vec3 c=.5+.5*cos(vec3(0.,2.1,4.2)+p.x*.045+sin(p.z*.05)*1.2); s+=c*c*.6*smoothstep(30.,0.,p.y); } // neon spill on the Strip
  return s*2.1;
}`;
{
  const S = THREE.ShaderChunk;
  S.fog_pars_vertex = `uniform vec4 oT;\n#ifdef USE_FOG\nvarying vec3 vOW;\n#endif`;
  S.fog_vertex = `#ifdef USE_FOG\nvOW=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif`;
  S.fog_pars_fragment = `uniform vec4 oT;\n${OCEAN_GLSL}\n#ifdef USE_FOG\nvarying vec3 vOW;\n#endif`;
  S.fog_fragment = `#ifdef USE_FOG
  vec3 oV=vOW-cameraPosition; float oD=length(oV);
  #ifdef GLOW
    gl_FragColor.rgb*=exp(-pow(oD*oT.z,1.35));
  #else
    float cz=caus(vOW.xz+vOW.y*.35,oT.x)*oT.y*smoothstep(-90.,60.,vOW.y)*exp(-oD*.01);
    #ifdef LAMBERT
      cz*=oLit; gl_FragColor.rgb+=oGlow;
    #endif
    if(vOW.y<${SURF.toFixed(1)}) gl_FragColor.rgb+=gl_FragColor.rgb*cz*(1.15-.75*dot(gl_FragColor.rgb,vec3(.33)));
    // Water absorbs warm light faster. Keep nearby colours and air fog intact.
    vec3 haze=oceanCol(oV/max(oD,.001));
    float water=(1.-oT.w)*smoothstep(2.,30.,oD);
    vec3 transmission=exp(-pow(oD*oT.z,1.35)*mix(vec3(1.),vec3(2.65,1.08,.88),water));
    gl_FragColor.rgb=mix(haze,gl_FragColor.rgb,transmission);
  #endif
  #endif`;
  // Every Lambert material in the game gets wet highlights, reflections of the
  // water and the light of nearby street lamps. material.defines.GLOSS sets how much.
  const L = THREE.ShaderLib.lambert;
  L.fragmentShader = L.fragmentShader.replace('void main() {', `
#ifndef GLOSS
#define GLOSS .35
#endif
uniform vec3 oSun; vec3 oGlow=vec3(0.); float oLit=1.;
${LAMP_GLSL}
void main() {`).replace('#include <opaque_fragment>', `
  #ifdef USE_FOG
  { vec3 wN=inverseTransformDirection(normal,viewMatrix), vd=normalize(vOW-cameraPosition), r=reflect(vd,wN); float sh=1.;
    #if NUM_DIR_LIGHTS > 0
      sh=clamp(directLight.color.g/max(directionalLights[0].color.g,.001),0.,1.);
      outgoingLight+=directionalLights[0].color*pow(max(dot(r,oSun),0.),28.)*sh*oT.y*GLOSS*.3;
    #endif
    oLit=(.12+.88*sh)*smoothstep(-.35,.6,wN.y);
    vec3 env=oceanCol(r); float fr=1.-abs(dot(vd,wN)); outgoingLight+=env*env*fr*fr*fr*GLOSS;
    if(oT.y<.9) outgoingLight+=diffuseColor.rgb*lampLight(vOW)*(1.-oT.y);
    #if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
      oGlow+=max(vColor.rgb-1.,0.)*.45;
    #endif
  }
  #endif
  #include <opaque_fragment>`);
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
function loft(keys, rings, seg, colour, closed = false) {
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
  if (closed) {
    // A fan at either end, sharing edge vertices for rounded normals.
    for (const end of [0, 1]) {
      const offset = end * rings * (seg + 1), centre = pos.length / 3;
      pos.push(0, at(end, 3), at(end, 0));
      cols.push(...cols.slice(offset * 3, offset * 3 + 3));
      for (let i = offset; i < offset + seg; i++) {
        if (end) idx.push(centre, i, i + 1);
        else idx.push(centre, i + 1, i);
      }
    }
  }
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
// Merfolk carry a signed motion weight for trailing hair and arm strokes.
function bodyMat(mode, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: opts.side ?? THREE.FrontSide });
  m.uB = { value: { x: 0, y: .2, z: 0, w: mode } };
  // Both LOD batches share the same stroke and animation phase.
  const strokeMode = {drive:1, fan:2, glide:3}[opts.swim] || 0;
  m.onBeforeCompile = s => {
    if (opts.mer) s.uniforms.uSwim = {value:strokeMode};
    s.uniforms.uB = m.uB;
    s.vertexShader = 'uniform vec4 uB;\n' + (opts.mer ? 'uniform float uSwim; attribute float stroke; attribute vec3 scales; varying vec3 vPattern;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph=uB.x;
      #ifdef USE_INSTANCING
        ph+=oT.x*9.+float(gl_InstanceID)*1.7;
      #endif
      float tw=1.-smoothstep(-3.6,1.4,position.z);
      if(uB.w<.5){ transformed.x+=sin(position.z*.85+ph)*uB.y*(tw+.06)+uB.z*tw*tw*1.6; }
      else if(uB.w<1.5){
        float kick=sin(position.z*.8+ph)*uB.y*(tw+.05);
        transformed.y+=${opts.mer ? 'uSwim<.5 ? kick : 0.' : 'kick'};
        transformed.x+=uB.z*tw*tw*1.6;
      }
      else { transformed.y+=sin(ph-abs(position.x)*.45)*abs(position.x)*uB.y; }${opts.mer ? `
      vPattern=scales;
      float freeHair=max(-stroke,0.);
      float reach=max(stroke,0.);
      transformed.xy+=freeHair*vec2(.11*sin(position.z*2.1+ph*.37),.08*sin(position.z*2.6+ph*.5));
      float beat=ph*.43+sign(position.x)*1.57;
      transformed.y+=reach*.105*sin(beat);
      transformed.x+=reach*.085*cos(beat);
      transformed.z+=reach*.035*sin(beat+.7);
      if(uSwim<.5) {
        transformed.y+=.22*tw*tw*sin(ph+position.z*1.14);
      } else {
        // Replace the default dolphin kick. Weight the wave from the hips
        // so that every attached fin follows the centreline of the tail.
        float aft=max(-position.z,0.);
        float weight=smoothstep(0.,3.9,aft);
        if(uSwim<1.5) {
          transformed.x+=.62*weight*sin(ph*.65-aft*1.04);
          transformed.y-=.18*weight;
        } else if(uSwim<2.5) {
          transformed.y+=.47*weight*sin(ph*.42-aft*1.2);
          transformed.y+=.16*abs(position.x)*sin(ph*.36+position.z);
        } else {
          transformed.x+=.53*weight*sin(ph*.37-aft*1.56);
          transformed.y+=.13*weight*cos(ph*.37-aft*1.56);
          transformed.y+=.38*max(0.,abs(position.x)-.5)*sin(ph*.32-abs(position.x));
        }
      } ` : ''}`);
    if (opts.mer) {
      s.fragmentShader = 'varying vec3 vPattern;\n' + s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 tile = vPattern.xy*vec2(6.,23.);
        float footprint = length(fwidth(tile));
        if(vPattern.z>.01){
          tile.x += .5*mod(floor(tile.y),2.);
          vec2 cell=fract(tile)-.5;
          float arc=cell.y-.32+1.55*cell.x*cell.x;
          float detail=vPattern.z*(1.-smoothstep(.3,1.,footprint));
          diffuseColor.rgb*=1.+detail*(.28*smoothstep(-.4,.0,arc)-.5*smoothstep(.0,.14,arc));
        }
      `);
    }
  };
  m.customProgramCacheKey = () => opts.mer ? 'body-merfolk' : 'body';
  return m;
}
