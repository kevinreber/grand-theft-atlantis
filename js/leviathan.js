// ---------------------------------------------------------------------------
// leviathan.js: the Leviathan, a sea serpent 340 m long that patrols the
// Open Blue, half way between Atlantis and San Fransquidsco. The body follows the exact path the head took, so it
// pours over hills and arcs out of the sea.
// ---------------------------------------------------------------------------
const LV = { dx: -630, dz: -680, bite: 24, len: 340, step: 8, nodes: 46, hp: 2600, prize: 4000 };
// how thick the body is, by distance behind the head
const lvR = s => { const K = [[-6, 8], [0, 8], [18, 7.9], [45, 9.4], [85, 11.4], [140, 11.8], [200, 9.8], [255, 6.4], [300, 3.4], [340, .9]]; for (let i = 1; i < K.length; i++) if (s <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth(K[i - 1][0], K[i][0], s)); return .9; };
function leviathanGeo() {
  const { rod, egg, pair } = Sculpt, back = col('#142939'), side = col('#36516a'), belly = col('#839a9e'), dark = col('#0c1b24'), bone = col('#d8ceb0'), gum = col('#5a2028');
  const skin = (x, y, z, nx, ny) => { const k = noise(z * .06 + 30, Math.atan2(x, y) * 1.6 + 9), c = back.clone().lerp(side, smooth(.55, -.35, ny + (k - .5) * .7)).lerp(belly, smooth(-.35, -.8, ny)); return c.lerp(dark, smooth(.52, .75, noise(z * .11 + 7, x * .12 + 3)) * .65 * smooth(-.6, .1, ny)); };
  const body = []; for (let s = 0; s < LV.len; s += 10) { const a = lvR(s), b = lvR(s + 10); body.push(rod([0, 0, -s], [0, 0, -s - 10], a, b, 3)); if (s > 10) body.push(rod([0, a * .86, -s], [0, b * .86, -s - 10], a * .26, b * .26, a * .5)); }
  const skull = [rod([0, 0, -14], [0, 0, 0], 7.9, 8, 3), egg([0, 1.8, 7], [9, 7.4, 13], 5), ...pair(egg([6, -1.2, 5], [4.6, 6, 8], 4)),
    // A deep, tapered rostrum with a high bridge and paired nasal ridges.
    rod([0,2.2,13],[0,1.6,31],6.7,3.62,4),
    ...pair(rod([3.8,.7,14],[2.1,.26,31],4.1,2.65,3)),
    ...pair(rod([6.6,6,7],[4.2,5.6,21],2.25,1.6,2.5)),
    rod([0,7.2,6],[0,4.6,30],2.36,1.1,3),
    ...pair(egg([2,3.59,31],[1.6,1.38,2.12],1.5)),
    ...pair(egg([8.1,3.1,14],[2.4,2,2.9],1.4,0,{cut:1})),
    ...pair(egg([2.41,4.81,31.76],[.59,.64,.98],.5,0,{cut:1})),
    egg([0,-6.4,24],[7.5,5.6,19],1.2,0,{cut:1})];
  // Keep the gum line below the upper arcade and add mass underneath it.
  const jaw=[
    ...pair(rod([6.2,-4.6,1],[5.1,-6.1,15],3.4,3.64,3)),
    ...pair(rod([5.1,-6.1,15],[1.9,-5.6,30],3.64,2.89,3)),
    egg([0,-5.56,30],[3.77,3.02,3.3],2),
    rod([0,-7.54,6],[0,-7.44,28],3.39,2.1,4)];
  const mouth = (x, y, z, nx, ny, nz, sh, inside) => inside ? gum.clone().lerp(dark, smooth(26, 6, z) * .6) : skin(x, y, z, nx, ny);
  const g = [
    [sculpt(body, { cell: 1.5, ao: 3, keep: (x, y, z) => z < -6, colour: skin })],
    [sculpt(skull, { cell: .72, ao: 2.2, keep: (x, y, z) => z > -8, colour: (x, y, z, nx, ny, nz, sh) => mouth(x, y, z, nx, ny, nz, sh, z > 7 && ny < -.45 && y < 1.5 && Math.abs(x) < 5.4 - (z - 7) * .06) })],
    [sculpt(jaw, { cell: .72, ao: 2, extra: () => [1, 0, 0, 0], colour: (x, y, z, nx, ny, nz, sh) => mouth(x, y, z, nx, ny, nz, sh, ny > .45 && Math.abs(x) < 5.2 - z * .07) })],
    [ball(1, col('#2a0a10'), mat(0, -1.8, 6, 0, 0, 0, 5.6, 4.4, 8), 20), 0, [0, 0, 0, 1]],
    [ball(1, gum, mat(0, -4.8, 17, .05, 0, 0, 3.2, 1.25, 11), 18), 0, [1, 0, 0, .6]],
  ];
  for (const s of [-1, 1]) {
    g.push([ball(1, col('#70deec').multiplyScalar(1.25), mat(s * 7.05, 3.1, 14, 0, 0, 0, 1.4, 1.26, 1.9), 22), 0, [0, 0, 0, 1]], [ball(1, BLACK, mat(s * 7.75, 3.15, 14.3, 0, s * .12, 0, .9, 1.5, .5), 16), 0, [0, 0, 0, 1]]);
    // Offset the lower arcade inward. The two long outer canines sweep
    // outside the mandible when it closes. aX.x binds the lower teeth to it.
    const enamel=col('#f4edcf'), root=col('#80725b');
    for(let i=0;i<12;i++){
      const u=i/11, z=lerp(13.4,32.3,u), x=lerp(6.48,2.5,u);
      const fang=i===3 || i===10;
      const length=fang ? 9.85 : (i%2?3.55:5.08)*(.88+.21*hash2(i,2));
      const reach=x+(fang?3.2:1.28);
      g.push([spike([[s*x,.46,z],[s*reach,-2,z+.47],
        [s*(reach+.21),-length*.76,z-.1],[s*reach,-length,z-length*.32]],
        fang?1.22:.79,root,enamel,13),0,[0,0,0,1]]);
      const w=x-.81, h=i%3===1?4.82:3.4;
      g.push([spike([[s*w,-4.1,z-1],[s*(w+.37),-2.35,z-.72],
        [s*w,h-3.66,z-2]],.72,root,bone,11),0,[1,0,0,1]]);
    }
    // Swept brow blades and a flared fan of torn gill membranes.
    g.push([spike([[s*5,5.1,24],[s*7.55,5.52,14],[s*9.4,9.2,2],
      [s*12,13,-11],[s*16,14,-24]],2.3,back,'#839ba4',22)]);
    const fan=[];
    merFan(fan,9,u=>[s*7.8,6-11*u,9-5*u],
      u=>[s*(14+7*Math.sin(u*3.14)),15-27*u,-30+17*u+4*Math.cos(19*u)],
      {base:dark,web:side,edge:col('#6c919c')});
    for(const sheet of fan.slice(-2)) g.push([sheet,0,[0,.33,0,.66]]);
    for(let j=0;j<=8;j++){
      const u=j/8, y=6-11*u;
      g.push([spike([[s*7.6,y,10],[s*11,y*1.38,0],
        [s*(14+7*Math.sin(u*3.14)),15-27*u,-30+17*u+4*Math.cos(19*u)]],
        1.35,back,'#acc9cb',16),0,[0,.33,0,.66]]);
    }
    for(let j=0;j<3;j++) g.push([spike([[s*8,-1-j*2,3],[s*14,-5-j*2,-9],
      [s*(19+j*3),-3-j*3,-29],[s*22,-8-j*4,-46-j*6]],.64,side,'#9abbc7',24),0,[0,.74,0,.65]]);
    // paddles: two pairs, like a mosasaur
    for (const [z, L, y] of [[-34, 27, -4.5], [-196, 17, -4]]) g.push([lvFin([[0, 5], [.25, 6.5], [.6, 1], [1, -13]], [[0, -5.5], [.3, -7], [.65, -11.5], [1, -14.5]], L, lvR(-z) * .8, s, z, y, back, dark), 0, (x) => [0, clamp((Math.abs(x) - 8) / 24, 0, 1), 0, .35]]);
  }
  for(let i=0;i<11;i++){
    const z=25-i*3.4, y=4+4*smooth(32,8,z), h=3+10*Math.sin(i*.262);
    g.push([spike([[0,y-2,z],[0,y+h*.45,z-h*.31],[0,y+h,z-1.3*h]],1.1+h*.072,back,'#8cabb5',14)]);
  }
  // a low ragged fin down the spine, and an upright tail blade
  const pos = [], c = []; const H = s => (3.2 + 4.6 * smooth(0, 90, s) - 4 * smooth(170, 280, s) + 15 * Math.pow(clamp((s - 268) / 48, 0, 1), 1.6) * (1 - smooth(322, 340, s))) * (.72 + .28 * Math.abs(Math.sin(s * .42))) * (.8 + .35 * hash2(Math.floor(s / 7.5), 4));
  const strip = (top, sgn) => { for (let s = top ? 12 : 262; s < 338; s += 1.5) { const q = [s, s + 1.5].map(t => [t, sgn * lvR(t) * .9, sgn * (lvR(t) * .9 + H(t) * (top ? 1 : .8)), t + H(t) * .75]), T = [[0, q[0][1], -q[0][0]], [0, q[1][1], -q[1][0]], [0, q[0][2], -q[0][3]], [0, q[1][2], -q[1][3]]]; for (const i of [0, 1, 2, 2, 1, 3, 0, 2, 1, 2, 3, 1]) { pos.push(...T[i]); const k = (i > 1 ? 1 : .35) * (.7 + .5 * Math.abs(Math.sin(s * 2.1))); const w = dark.clone().lerp(side, .5 * k); c.push(w.r, w.g, w.b); } } }; strip(1, 1); strip(0, -1);
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); f.computeVertexNormals(); g.push([f, 0, (x, y, z) => [0, clamp((Math.abs(y) - lvR(-z)) / 14, 0, 1), 0, .5]]);
  return assemble(g);
}
// a paddle: leading and trailing edges as [how far out, z], thick at the root
function lvFin(lead, trail, L, x0, s, z, y, c1, c2) {
  const at = (E, u) => { for (let i = 1; i < E.length; i++) if (u <= E[i][0]) return lerp(E[i - 1][1], E[i][1], smooth(E[i - 1][0], E[i][0], u)); return E[E.length - 1][1]; }, pos = [], cl = [], n = 16, m = 10, V3 = (i, j, q) => { const u = i / n, v = j / m, th = 2.1 * (1 - u * .85) * Math.sin(Math.PI * Math.sqrt(v)) + .06; return [s * (x0 + u * L), y - u * L * .34 + q * th, z + lerp(at(lead, u), at(trail, u), v)]; };
  for (const q of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = V3(i, j, q), B = V3(i + 1, j, q), C = V3(i, j + 1, q), D = V3(i + 1, j + 1, q), T = [A, B, C, C, B, D]; if (q * s > 0) T.reverse(); for (const p of T) { pos.push(...p); const k = c1.clone().lerp(c2, .3 + .5 * Math.abs(Math.sin(p[2] * 1.7))); cl.push(k.r, k.g, k.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); return g;
}
const LV_BEND = `uniform vec3 uP[${LV.nodes}]; uniform vec3 uU[${LV.nodes}]; uniform vec4 uL; // jaw, time, fin flutter
  void bend(inout vec3 p, inout vec3 n){
    if(aX.x>.5){ float a=uL.x*smoothstep(-3.,6.,p.z), c=cos(a), s=sin(a); vec2 q=p.yz-vec2(-2.,2.); p.yz=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+vec2(-2.,2.); n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z); }
    float d=max(-p.z,0.)/${LV.step.toFixed(1)}; int i=int(clamp(floor(d),0.,${LV.nodes - 2}.)); float f=d-float(i);
    vec3 a=uP[max(i-1,0)],b=uP[i],c=uP[i+1],e=uP[min(i+2,${LV.nodes - 1})];
    vec3 m=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-e)*f*f+(3.*b-a-3.*c+e)*f*f*f);
    vec3 T=-normalize((c-a)+2.*(2.*a-5.*b+4.*c-e)*f+3.*(3.*b-a-3.*c+e)*f*f), U=normalize(mix(uU[i],uU[i+1],f)); U=normalize(U-T*dot(U,T)); vec3 R=cross(U,T);
    p.x+=aX.y*aX.y*sin(p.z*.16+uL.y*2.2)*uL.z; p.y+=aX.y*step(.3,aX.w)*step(.36,1.-aX.w+.01)*sin(uL.y*1.3+p.z*.02)*uL.z*1.6*step(8.,abs(p.x));
    p=m+R*p.x+U*p.y+T*max(p.z,0.); n=R*n.x+U*n.y+T*n.z; }`;
const Leviathan = {
  name: 'The Leviathan', icon: 'L', tint: '#7fc8d8', blood: [.16, .05, .1], beaten: ['NASTY, BRUTISH AND LONG', 'The Leviathan is beaten'], hp: LV.hp, max: LV.hp, prize: LV.prize, on: false,
  pos: V(LV.dx - 560, 90, LV.dz + 60), dir: V(0, 0, -1), up: V(0, 1, 0), vel: V(), trail: [], state: 'cruise', t: 0, cd: 6, jaw: .06, jawTo: .06, sp: 16, way: 0, breachIn: 18, phase: 0, mouth: V(), slip: 0,
  // where it swims: x, height above the sea bed, z
  route: [[-540, 60, -200], [-640, 45, -330], [-690, 70, -120], [-600, 50, 120], [-690, 60, 330], [-620, 50, 560], [-500, 65, 640], [-480, 50, 420], [-560, 70, 220]].map(([x, y, z]) => [x + LV.dx, y, z + LV.dz]),
  zone: p => p.x < LV.dx - 436 && p.x > LV.dx - 850 && p.z > LV.dz - 440 && p.z < LV.dz + 780,
  init(scene) {
    const N = LV.nodes; this.P = [...Array(N)].map(() => V()); this.U = [...Array(N)].map(() => V(0, 1, 0)); this.uL = { value: { x: 0, y: 0, z: 1, w: 0 } };
    const m = beastMat({ key: 'leviathan', size: 2.6, deep: .34, gloss: .4, climb: 'z', hot: '#7fe8ff', head: LV_BEND, uniforms: { uP: { value: this.P }, uU: { value: this.U }, uL: this.uL }, bend: 'vec3 bN=vec3(0.,1.,0.); bend(transformed,bN);', bendNormal: 'vec3 bP=position; bend(bP,objectNormal);' });
    this.mesh = new THREE.Mesh(leviathanGeo(), m); this.mesh.customDepthMaterial = m.shade; this.mesh.frustumCulled = false; scene.add(this.mesh); this.u = m.uH.value;
    this.parts = [{ z: LV.bite, r: 10, soft: 1.4 }, { z: 6, r: 10, soft: 1.4 }, ...[...Array(13)].map((_, i) => ({ s: 20 + i * 22, r: lvR(20 + i * 22) + 1, soft: .7 }))].map(p => ({ ...p, beast: this, pos: V(), vel: this.vel })); this.lay();
  },
  alive() { return this.hp > 0; }, targets() { return this.parts; },
  // fill the trail with a straight body behind the head
  lay() { this.trail = [...Array(190)].map((_, i) => this.pos.clone().addScaledVector(this.dir, -(i + 1) * 2)); this.body(0); },
  go(s, t = 0) { this.state = s; this.t = t; },
  fall() { this.go('dead', 300); this.free(); Beasts.roar(this.pos, 48, 5); this.jawTo = .5; },
  stung(n) { this.wound = (this.wound || 0) + n; if (this.state === 'carry') this.held += n; if (this.state === 'cruise') { this.go('stalk', 3); Beasts.roar(this.pos, 70, 2.5); } if (this.wound > 620) { this.wound = 0; this.free(); this.go('dive', 7); this.cd = 5; Beasts.roar(this.pos, 85, 2.5); } },
  free(torn) { if (this.state === 'carry' && torn) { ui.pop('TORN LOOSE', P.pos.clone()); FX.bubbles(P.pos, 40, 9, .5); Sound.hit(); } this.slip = 0; },
  sees() { return G.mode === 'play' && this.zone(P.pos) && !inkHide() && !(coverAt(P.pos) && P.vel.length() < 12); },
  update(dt) {
    const cam = G.cam.pos; let near = 1e9; for (let i = 0; i < LV.nodes; i += 5) near = Math.min(near, this.P[i].distanceTo(cam)); this.on = near < 480; this.mesh.visible = near < 700; this.t -= dt; this.cd -= dt;
    if (!this.alive()) return this.sink(dt);
    const d = this.mouth.distanceTo(P.pos), S = this.state, to = _a; let sp = 17, turn = .42; this.angry = S !== 'cruise' && d < 330; const calm = () => { this.free(); this.go('cruise'); this.cd = 6; };
    if (S !== 'cruise' && S !== 'dive' && S !== 'breach' && S !== 'carry' && (!this.sees() && (this.blind = (this.blind || 0) + dt) > 3.5)) calm(); else if (this.sees()) this.blind = 0;
    this.jawTo = .05 + .03 * Math.sin(G.t * .7);
    if (S === 'cruise') {
      const w = this.route[this.way]; to.set(w[0], groundAt(w[0], w[2]) + w[1], w[2]).sub(this.pos); if (to.x * to.x + to.z * to.z < 1600) this.way = (this.way + 1) % this.route.length; this.breachIn -= dt;
      if (this.breachIn < 0 && this.pos.x < LV.dx - 470) { this.breachIn = rnd(30, 50); this.go('breach', 9); }
      if (d < 260 && this.on) ui.phoneOnce('leviathan', 'Cousin Hammer', TOUCH ? 'That shape in the blue is the Leviathan. Kelp or ink hides you. If it bites, hold Boost to tear loose, or enjoy the view.' : 'That shape in the blue is the Leviathan. Kelp or ink hides you. If it bites, hold Shift to tear loose, or enjoy the view.');
      if (this.cd < 0 && this.sees() && d < (this.sore > 0 ? 300 : 120)) { this.go('stalk', rnd(4, 6)); Beasts.roar(this.mouth, 62, 3.2); }
    } else if (S === 'stalk') { // ring round the shark, closing in
      const a = Math.atan2(this.pos.x - P.pos.x, this.pos.z - P.pos.z) + .7, r = 88; to.set(P.pos.x + Math.sin(a) * r, P.pos.y + 14, P.pos.z + Math.cos(a) * r).sub(this.pos); sp = 34; turn = .85; if (this.t < 0) this.go('rear', 6);
    } else if (S === 'rear') { // turns to face the shark, then opens its jaws as a warning
      to.copy(P.pos).sub(this.pos); sp = d < 70 ? 3 : 13; turn = 1.5; const f = to.dot(this.dir) / to.length(); if (f > .96 && d < 170) { this.jawTo = .62; this.warn = (this.warn || 0) + dt; if (!this.said) { this.said = 1; Beasts.roar(this.mouth, 95, 1.7); } if (this.warn > 1.25) { this.go('lunge', 2.6); this.aim = P.pos.clone().addScaledVector(P.vel, clamp(d / 85, 0, .8)); } } else { this.warn = 0; sp = d < 70 ? 8 : 26; } if (this.t < 0) this.go('stalk', 2); if (this.state !== 'rear') { this.warn = 0; this.said = 0; }
    } else if (S === 'lunge') {
      this.jawTo = .7; sp = 84; turn = this.mouth.distanceTo(this.aim) > 45 ? .9 : .4; to.copy(this.aim).sub(this.pos); if (to.dot(this.dir) < 20) to.copy(this.dir);
      if (G.mode === 'play' && d < (P.veh ? 11 : 8.5)) { hurtRide(12, 'Leviathan'); Sound.crunch(); G.shake = 1; FX.bubbles(P.pos, 50, 12, .6); if (P.veh) { this.go('pass', 2.5); this.cd = 5; } else if (G.mode === 'play') { this.go('carry', 7); this.slip = 0; this.held = 0; this.nip = 1.1; ui.note('In its jaws', TOUCH ? 'Hold Boost to tear loose' : 'Hold Shift to tear loose'); } } else if (this.t < 0) this.go('pass', 2.2);
    } else if (S === 'pass') { to.copy(this.dir).setY(.1); sp = 48; if (this.t < 0) { this.cd = 3; this.go(d < 330 ? 'stalk' : 'cruise', rnd(3.5, 6)); } }
    else if (S === 'dive') { to.copy(this.pos).sub(P.pos).setY(0).normalize(); if (!this.zone(this.pos)) to.set(LV.dx - 620 - this.pos.x, 0, LV.dz + 100 - this.pos.z).normalize(); to.y = -.3; sp = 56; turn = .9; if (this.t < 0) this.go('cruise'); }
    else if (S === 'breach' || S === 'carry') { // up and out of the sea in one long arc
      const carry = S === 'carry'; if (this.pos.y < SURF - 4 && !this.flew) { to.set(this.dir.x, 0, this.dir.z); if (this.pos.x > LV.dx - 500) to.set(-1, 0, this.dir.z); to.normalize().multiplyScalar(.75).setY(1); sp = carry ? 66 : 54; turn = 1.15; } else { this.flew = (this.flew || 0) + dt; if (this.flew === dt) Sound.splash(this.pos); if (this.flew < .1) { FX.bubbles(this.pos, 120, 22, 1.4); G.shake = Math.max(G.shake, .7 * clamp(1.4 - d / 200, 0, 1)); } to.copy(this.dir); this.fly = (this.fly ?? this.vel.y) - 25 * dt; to.multiplyScalar(this.sp).setY(this.fly); turn = 3; sp = Math.max(to.length(), 26);
        if (carry && this.fly < 5) { P.pos.copy(this.mouth); P.vel.copy(this.dir).setY(0).normalize().multiplyScalar(20).setY(27); P.air = .3; this.free(); ui.big('SPAT OUT', '#7df3ff', 'It did not like the shirt', 2.4); this.go('breach', 4); this.cd = 9; }
        if (this.flew > .5 && this.pos.y < SURF - 6) { this.flew = 0; this.fly = undefined; Sound.splash(this.pos); FX.bubbles(this.pos, 150, 24, 1.5); G.shake = Math.max(G.shake, .8 * clamp(1.4 - d / 200, 0, 1)); if (carry) this.free(); this.go('cruise'); this.cd = Math.max(this.cd, 4); } }
      if (carry && this.state === 'carry') { P.pos.copy(this.mouth); P.vel.copy(this.vel); this.jawTo = .2; this.nip -= dt; if (this.nip < 0) { this.nip = 1.1; hurt(5, 'Leviathan'); Sound.crunch(); } if (P.boosting) this.slip += dt; if (this.slip > .8 || this.held > 150 || G.mode !== 'play') { this.free(true); P.vel.addScaledVector(_b.set(this.dir.z, .3, -this.dir.x), 34); P.pos.addScaledVector(_b, 9); this.go(this.flew ? 'breach' : 'pass', 3); this.cd = 5; } }
      else if (!carry && this.t < -8) { this.go('cruise'); this.flew = 0; this.fly = undefined; }
    }
    if (S !== 'breach' && S !== 'carry') { this.flew = 0; this.fly = undefined; }
    // steer: a body this long turns slowly and keeps off the sea bed
    to.normalize(); if (!this.flew) { const x = this.pos.x + this.dir.x * 45, z = this.pos.z + this.dir.z * 45, floor = Math.max(groundAt(x, z), groundAt(this.pos.x, this.pos.z)) + 20; if (this.pos.y < floor) to.y = Math.max(to.y, clamp((floor - this.pos.y) / 22, .1, .9)); if (S !== 'breach' && S !== 'carry' && this.pos.y > SURF - 26) to.y = Math.min(to.y, -.12); to.normalize(); }
    const ang = Math.acos(clamp(this.dir.dot(to), -1, 1)), yaw0 = Math.atan2(this.dir.x, this.dir.z); if (ang > .001) { if (ang > 3) to.x += .1; this.dir.lerp(to, Math.min(1, turn * dt / ang)).normalize(); } this.bank = damp(this.bank || 0, clamp(angDiff(yaw0, Math.atan2(this.dir.x, this.dir.z)) / Math.max(dt, .001) * .9, -.8, .8), 1.5, dt);
    this.sp = damp(this.sp, sp, S === 'lunge' ? 4 : 1.4, dt); this.vel.copy(this.dir).multiplyScalar(this.sp); this.pos.addScaledVector(this.vel, dt); this.phase += dt * (.5 + this.sp * .045); this.body(dt); this.touch(dt);
  },
  // lay the body out along the path the head took
  body(dt) {
    const L = this.trail; while (this.pos.distanceTo(L[0]) >= 2) { L.unshift(L[0].clone().lerp(this.pos, 2 / this.pos.distanceTo(L[0]))); if (L.length > 190) L.pop(); }
    const d0 = this.pos.distanceTo(L[0]), N = this.P, U = this.U, up = this.up.set(-this.dir.z, 0, this.dir.x).multiplyScalar(this.bank || 0).setY(1).normalize();
    for (let i = 0; i < LV.nodes; i++) { const s = i * LV.step; if (s < d0) N[i].copy(this.pos).lerp(L[0], s / d0); else { const q = (s - d0) / 2, k = Math.min(q | 0, L.length - 2); N[i].copy(L[k]).lerp(L[k + 1], q - k); } }
    for (let i = LV.nodes - 1; i > 0; i--) { const s = i * LV.step; _b.copy(N[i - 1]).sub(N[Math.min(i + 1, LV.nodes - 1)]).normalize(); _c.set(_b.z, 0, -_b.x); N[i].addScaledVector(_c, Math.sin(this.phase - s * .034) * 7 * smooth(20, 190, s)); }
    for (let i = 0; i < LV.nodes; i++) { _b.copy(N[Math.max(i - 1, 0)]).sub(N[Math.min(i + 1, LV.nodes - 1)]).normalize(); if (i) up.copy(U[i - 1]).lerp(_c.set(0, 1, 0), .1); up.addScaledVector(_b, -up.dot(_b)).normalize(); U[i].copy(up); }
    this.show(dt);
  },
  show(dt) {
    this.jaw = damp(this.jaw, this.jawTo, 6, dt); const u = this.uL.value; u.x = this.jaw + Dread.mouth(this) * .16; u.y = G.t; u.z = 1; this.u.z = this.flash || 0;
    const at = (z, o) => o.copy(this.pos).addScaledVector(this.dir, z); at(LV.bite, this.mouth).addScaledVector(this.U[0], -3);
    for (const p of this.parts) if (p.s === undefined) at(p.z, p.pos); else { const k = p.s / LV.step, i = k | 0; p.pos.copy(this.P[i]).lerp(this.P[i + 1], k - i); }
  },
  // its flanks are solid, and a coil at full speed hurts
  touch(dt) {
    this.slap = (this.slap || 0) - dt; if (this.state === 'carry' || G.mode !== 'play') return;
    for (let i = 0; i < 38; i++) { const r = lvR(i * LV.step); if (Beasts.push(this.P[i], r) && this.state === 'lunge' && this.slap < 0) { this.slap = 1.5; hurtRide(8, 'Leviathan'); Sound.hit(); P.vel.addScaledVector(this.dir, 26); } }
    // foam where the coils break the surface
    for (let i = 0; i < 40; i += 2) if (this.on && Math.abs(this.P[i].y - SURF) < 9 && rnd() < dt * 14) { const p = this.P[i]; FX.add(p.x + rnd(-9, 9), SURF - .4, p.z + rnd(-9, 9), rnd(-6, 6), rnd(2, 9), rnd(-6, 6), 1.2, 1.5, 6, .85, .95, 1, .5, 1, 1.4, -9); }
  },
  sink(dt) { // the body settles on the sea bed, then a new day brings it back
    this.angry = false; this.P.forEach((p, i) => { const g = groundAt(p.x, p.z) + lvR(i * LV.step) * .75; p.y = p.y > SURF ? p.y - 22 * dt : Math.max(g, p.y - (5 + 2 * Math.sin(i * .7)) * dt); this.U[i].lerp(_b.set(1, -.25, .2).normalize(), .25 * dt).normalize(); }); this.pos.copy(this.P[0]); this.dir.copy(this.P[0]).sub(this.P[1]).normalize(); this.show(dt);
    if (this.t < 0 && !this.on) { this.hp = this.max; this.wound = 0; this.sore = 0; this.pos.set(-620, 80, P.pos.z > 100 ? -200 : 500); this.dir.set(0, 0, P.pos.z > 100 ? 1 : -1); this.U.forEach(u => u.set(0, 1, 0)); this.go('cruise'); this.lay(); }
  },
};
Beasts.L.push(Leviathan);
