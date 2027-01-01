// ---------------------------------------------------------------------------
// rift.js: the bottom of Midnight Trench. Under the Kraken the trench drops to
// a kilometre deep. Apart from a few small lamps in the market on the
// floor (market.js), the only light is the strip of sea far overhead, with the Kraken's shape across it. That light is the way out.
//
// The top half runs while the scripts load, after deep.js: it digs the hole and
// adds what lies in it. It has its own random numbers, so nothing else on the
// map moves. `Rift` holds the darkness, the light overhead and the sounds.
// ---------------------------------------------------------------------------
// s runs along the trench towards Rock Bottom and w across it, measured from the Kraken (see kraken.js)
const RIFT = { s0: -345, s1: 102, b: 134, floor: -830, market: { s: -135, y: -826 }, rocks: [], anchors: [], links: [] }; // wreck.js models the last three
const riftPt = (s, w) => [KRAKEN.x - .687 * s + .726 * w, KRAKEN.z + .726 * s + .687 * w];
const riftSW = (x, z, a = 1, b = 1) => [((x - KRAKEN.x) * -.687 + (z - KRAKEN.z) * .726 - RIFT.market.s) / a, ((x - KRAKEN.x) * .726 + (z - KRAKEN.z) * .687) / b]; // measured from the market
// 0 along the middle of the hole, 1 at the rim
function riftAt(x, z) {
  const dx = x - KRAKEN.x, dz = z - KRAKEN.z, m = (RIFT.s0 + RIFT.s1) / 2, s = (dx * -.687 + dz * .726 - m) / (RIFT.s1 - m), w = (dx * .726 + dz * .687) / RIFT.b;
  return Math.cbrt(Math.abs(s) ** 3 + Math.abs(w) ** 3);
}
// The sea bed as it was before the hole was dug. The Kraken's arms still rest on it, so they bridge the gap.
const OLD_BED = HM.slice();
function bedAt(x, z) {
  if (riftAt(x, z) > 1.3) return groundAt(x, z);
  const fx = clamp((x + HALF) / GS, 0, GN - .001), fz = clamp((z + HALF) / GS, 0, GN - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * (GN + 1) + i;
  return lerp(lerp(OLD_BED[o], OLD_BED[o + 1], u), lerp(OLD_BED[o + GN + 1], OLD_BED[o + GN + 2], u), v);
}

// --- digging ----------------------------------------------------------------------
for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) {
  const x = i * GS - HALF, z = j * GS - HALF, d = riftAt(x, z); if (d > 1.2) continue;
  const q = d + (noise(x * .04 + 7, z * .04) - .5) * .09, o = j * (GN + 1) + i, n = noise(x * .05 + 2, z * .05); // two broken shelves on the way down
  let h = lerp(HM[o], Math.min(HM[o], -235 + n * 40), 1 - smooth(.94, 1.05, q));
  h = lerp(h, -520 + n * 60, 1 - smooth(.82, .9, q));
  HM[o] = lerp(h, RIFT.floor + noise(x * .03, z * .03 + 5) * 26 + noise(x * .11, z * .11) * 6, 1 - smooth(.64, .74, q));
  HM[o] = lerp(HM[o], RIFT.market.y, 1 - smooth(1, 1.35, Math.hypot(...riftSW(x, z, 96, 36)))); // level ground for the market
}
clearGround((x, z) => riftAt(x, z) < 1.08);
for (let s = -310; s <= 90; s += 50) { const [x, z] = riftPt(s, 0); COVER.push({ x, z, r: 135, y1: -190, kind: 'dark' }); }

// --- what lies down there: a thousand years of things the Kraken has dropped ---------------
{
  let sd = 977; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; }, g = groundAt;
  // boulders on the floor and the shelves
  for (let i = 0; i < 170; i++) { const [x, z] = riftPt(R(-335, 92), R(-118, 118)), q = Math.pow(R(), 2) * 5 + .8, y = g(x, z); if (riftAt(x, z) > .9 || Math.hypot(...riftSW(x, z, 102, 42)) < 1) continue; RIFT.rocks.push([x, z, q]); Solids.rock(x, z, q); }
  // stolen anchors, the big ones taller than a house
  const anchor = (x, z, k, lean, ry) => {
    const y = g(x, z) + k * 5; RIFT.anchors.push(mat(x, y, z, lean, ry, .2 - R(0, .4), k));
    const M = RIFT.anchors[RIFT.anchors.length - 1]; Solids.box(M, 0, -.2, 0, 1.5, 15.8, 1.2); Solids.box(M, 0, 5.6, 0, 10.8, 1.4, 1.4); Solids.box(M, 0, 8.9, 0, 3.4, 3.4, .6); for (const s of [-1, 1]) { Solids.box(M, s * 2.3, -7.7, 0, 4.6, 1.8, 1.4); Solids.box(M, s * 5.3, -5, 0, 2.6, 4.6, 2.6); }
  };
  for (const [s, w, k] of [[-232, 26, 2.6], [-215, -44, 1.5], [-118, 68, 2], [-165, -66, 3], [-45, 52, 1.6], [-45, -44, 2.3], [2, 18, 2.1]]) { const [x, z] = riftPt(s, w); anchor(x, z, k, R(-.5, .5), R(0, TAU)); }
  // One anchor chain still runs from the floor to the top of the north-east end: a way up you can follow by feel
  const [ax, az] = riftPt(-238, -14), [bx, bz] = riftPt(-352, -20), ay = g(ax, az) + 2, by = g(bx, bz) + 3, way = [], up = V(0, 1, 0), q = new THREE.Quaternion(), spin = new THREE.Quaternion();
  for (let i = 0; i <= 60; i++) { const t = i / 60, u = Math.pow(t, 1.6), x = lerp(ax, bx, u), z = lerp(az, bz, u); way.push(V(x, Math.max(lerp(ay, by, t), g(x, z) + 1), z)); }
  const line = new THREE.CatmullRomCurve3(way), links = Math.round(line.getLength() / 5.4);
  for (let i = 0; i <= links; i++) { q.setFromUnitVectors(up, line.getTangentAt(i / links)).multiply(spin.setFromAxisAngle(up, (i % 2) * Math.PI / 2 + i * .04)); RIFT.links.push(new THREE.Matrix4().compose(line.getPointAt(i / links), q, V(1, 1, 1))); if (i % 2) Solids.box(RIFT.links[i], 0, 0, 0, 3.4, 10.8, 1.6); }
  RIFT.chain = V(ax, ay, az);
  const clam = riftPt(-30, -58), shell = riftPt(-5, 24); POI.clams.push(V(clam[0], g(...clam), clam[1])); POI.conches.push(V(shell[0], g(...shell) + 5, shell[1]));
}

// --- darkness ---------------------------------------------------------------------------
const RIFT_UP = [.02, .1, .16]; // the last blue, straight up
const Rift = {
  k: 0, beat: 2, // k: 0 in open water, 1 where no daylight reaches
  inside: (x, z) => riftAt(x, z) < 1.12,
  init() {
    // The strip of sea at the top, as it looks from below. The fog would hide it at this range, so it is drawn on
    // its own. The cliffs and the Kraken are in front of it and cut out its shape.
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...OC, uK: this.u = { value: 0 } },
      vertexShader: 'varying vec3 w; varying vec2 q; void main(){ q=uv*2.-1.; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `uniform vec4 oT; uniform float uK; uniform sampler2D oN; varying vec3 w; varying vec2 q;
        void main(){ float up=max(w.y-cameraPosition.y,0.), t=oT.x, n=texture2D(oN,w.xz*.0042+t*vec2(.003,.002)).b*.5+texture2D(oN,w.xz*.021-t*vec2(.006,-.004)).b*.3+texture2D(oN,w.zx*.06+t*.009).b*.2;
          float a=uK*exp(-up*.0013)*pow(max(1.-dot(q,q),0.),1.2); gl_FragColor=vec4(mix(vec3(.2,.66,.84),vec3(.42,.95,1.),smoothstep(.34,.68,n))*a*2.1,1.); }` });
    const [x, z] = riftPt(-120, 0), M = this.light = new THREE.Mesh(new THREE.PlaneGeometry(700, 1000).rotateX(Math.PI / 2), m); M.position.set(x, 125, z); M.rotation.y = Math.atan2(-.687, .726); M.renderOrder = 3; /* after the sea surface, which would paint over it */ M.visible = false; G.scene.add(M);
  },
  // Runs after Deep.sky. Puts out what is left of the daylight, and returns how much stays.
  sky(rows, cam, day) {
    const k = this.k = this.inside(cam.x, cam.z) ? smooth(-120, -430, cam.y) : 0; if (!this.light) return 1; this.light.visible = k > 0;
    if (k) { this.u.value = k * (.3 + .7 * day); for (let i = 0; i < 4; i++) for (let c = 0; c < 3; c++) rows[i][c] = lerp(rows[i][c], i === 1 ? RIFT_UP[c] * (.3 + .7 * day) : rows[i][c] * .03, k); } return 1 - k;
  },
  update(dt) {
    const near = G.cam.pos.y < 60 && riftAt(G.cam.pos.x, G.cam.pos.z) < 1.5; if (near) Wreck.build(5); Wreck.show(near);
    if (G.mode !== 'play' || !this.inside(P.pos.x, P.pos.z)) return; const y = P.pos.y;
    if (y < -330) ui.phoneOnce('rift', 'Cousin Hammer', 'Vinnie? You are breaking up. If you lose your way down there, look up. The light is the way out.');
    if (y < groundAt(P.pos.x, P.pos.z) + 14 && y < -740 && !save.rift) { save.rift = 1; P.cash += 1000; ui.big('THE BOTTOM', '#7fb8d8', `${Math.round(SURF - y)} m down, S$1,000`, 4); store(); }
    // its heart, far above you
    if (y < -170 && (this.beat -= dt) < 0) { this.beat = lerp(3.4, 2.5, Kraken.alarm); const g = .34 * smooth(-170, -420, y); Sound.tone(52, 30, .5, 'sine', g); setTimeout(() => G.mode === 'play' && Sound.tone(44, 26, .6, 'sine', g * .7), 420); }
  },
};
