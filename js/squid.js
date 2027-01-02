// ---------------------------------------------------------------------------
// squid.js: Big Squidney, the giant squid that hunts in Rock Bottom.
// Forward (+z) is the arms. It cruises tail first, turns to face its prey,
// flares as a warning, then throws two long tentacles. Boost, bite or ink to get free.
// ---------------------------------------------------------------------------
const SQ = { size: 1.25, hp: 700, reach: 38, prize: 1500 };
function squidGeo() {
  const red = col('#b85240'), dark = col('#4f2229'), pale = col('#d3a692');
  const hide = (z, a, x, y) => red.clone().lerp(dark, .55 * smooth(.35, .8, noise(z * 2.6 + 40, a * 7 + 9)) + .3 * noise(z * .9 + 40, a * 3) + .31 * noise(x * 6 + z * 3, y * 6) + .25 * smooth(1, 0, a)).lerp(pale, .6 * smooth(1.9, 3, a));
  const g = [solidLoft([[-22, .05, .05], [-20.5, .55, .5], [-15, 2, 1.8], [-8, 3, 2.75], [-3, 2.95, 2.75], [-.6, 2.5, 2.3], [0, 2, 1.8]], 115, 56, hide), solidLoft([[-1.5, 1.5, 1.4], [0, 1.75, 1.6], [1.4, 2, 1.7], [2.8, 1.7, 1.5], [3.6, 1.1, 1]], 24, 28, hide),
    ball(1, dark, mat(0, 0, 3.5, 0, 0, 0, .8, .8, .7), 12), cyl(.45, .8, 2.4, 12, pale, mat(0, -1.9, 1, Math.PI / 2 + .2))];
  const wing=solidLoft([[-22.23,.01,.02],[-21,2.65,.22],[-18.9,5.47,.42],[-17.6,5.87,.32],[-15.8,4.1,.28],[-13,1.12,.2]],40,18,hide);
  g.push(wing);
  for (const s of [-1, 1]) {
    g.push(...Real.as(M_SMOOTH, ball(1.23, dark, mat(s*1.69,.28,1.4,0,0,0,.59,1,1),28),
      ball(1.05,'#8b7440',mat(s*1.926,.29,1.46,0,0,0,.54,1,1),28),
      ball(.87,BLACK,mat(s*2.12,.29,1.47,0,0,0,.53,1,1),26),
      ball(.06,lit('#acf4ff',2),mat(s*2.53,.6,1.69),8)));
  }
  for (let i = 0; i < 90; i++) { const z = -1.5 - hash2(i, 2) * 18, a = hash2(i, 7) * TAU, r = z > -8 ? 2.97 : 2.97 * Math.pow(clamp((z + 22) / 14, 0, 1), .62); g.push(...Real.as(M_SMOOTH, ball(.06 + hash2(i, 4) * .07, lit(i % 3 ? '#4fe0ff' : '#ff6ad0', 3.4), mat(Math.sin(a) * r, Math.cos(a) * r * .92, z), 5))); }
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * TAU, x = Math.sin(a), y = Math.cos(a), at = (r, z) => [x * r, y * r, z], L = 13 + (i % 3) * 1.5;
    const path=[at(1,3),at(1.7,5),at(1.8,9),at(1.25,3+L*.8),at(.9,3+L)];
    const curve=new THREE.CatmullRomCurve3(path.map(v=>V(...v)));
    g.push(taper(path,.55,.05,(px,py,pz)=>hide(pz,a,px,py).lerp(pale,px*x+py*y<1.35?.55:0),32,12));
    for(let k=0;k<17;k++){
      const t=.075+.05*k, p=curve.getPointAt(t), r=.55-.5*t;
      for(const side of [-1,1]){
        const cup=paint(new THREE.TorusGeometry(.254*r,.106*r,5,9),pale);
        cup.rotateX(Math.PI/2).rotateZ(-a);
        cup.translate(p.x-r*(.91*x+side*.37*y),p.y-r*(.91*y-side*.37*x),p.z);
        g.push(cup);
      }
    }
  }
  for (const p of g) if (!p.userData.m) Real.as(M_HIDE, p); return Real.weld(g);
}
// uS = sway phase, how far the arms spread, how bright the lights are, warning flash
function squidMat() {
  const m = Real.mat(), skin = m.onBeforeCompile; m.uS = { value: { x: 0, y: 0, z: 1, w: 0 } };
  m.onBeforeCompile = (s, r) => {
    skin(s, r); s.uniforms.uS = m.uS; s.vertexShader = 'uniform vec4 uS; varying float vZ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vZ=position.z; float q=clamp((position.z-3.2)/13.,0.,1.3), ar=atan(position.x,position.y); vec2 od=normalize(position.xy+vec2(.0001));
      transformed.xy+=od*(uS.y*7.*q*(1.35-q)+sin(uS.x-q*5.+ar*3.)*.8*q); transformed.xy+=vec2(cos(uS.x*.7-q*3.),sin(uS.x*.6-q*3.))*.9*q*q;
      float br=smoothstep(-1.,-9.,position.z)*smoothstep(-21.,-14.,position.z); transformed.xy*=1.+br*.09*sin(uS.x*1.3);
      float wf=smoothstep(2.4,6.,abs(position.x))*step(position.z,-10.); transformed.y+=sin(uS.x*2.+position.z*.7)*1.5*wf;`);
    s.fragmentShader = 'uniform vec4 uS; varying float vZ;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float hot=max(vColor.r,max(vColor.g,vColor.b)); float wave=pow(.5+.5*sin(vZ*.8-oT.x*9.),3.); if(hot>1.8) oGlow-=max(vColor.rgb-1.,0.)*.45*(1.-uS.z);
        oGlow+=mix(vec3(1.,.16,.2),vec3(1.,.75,.7),wave)*uS.w*(.1+.5*wave); totalEmissiveRadiance+=diffuseColor.rgb*.07; }`);
  };
  m.customProgramCacheKey = () => 'squid'; return m;
}
const Squid = {
  pos: V(), vel: V(), hp: SQ.hp, state: 'roam', t: 0, cd: 5, yaw: 0, pitch: 0, spread: 0, glow: 1, flash: 0, off: 0, reach: 0, hold: 0, slip: 0, wound: 0, goal: V(), tip: V(), beak: V(), N: 46,
  init(root) {
    this.root = root; const m = this.mesh = new THREE.Mesh(squidGeo(), squidMat()); m.frustumCulled = false; m.scale.setScalar(SQ.size); m.userData.nocast = true; root.add(m); this.u = m.material.uS.value; this.pos = m.position.set(ABYSS.x, -290, ABYSS.z); this.roam();
    // the two long tentacles are strings of short pieces, laid out every frame
    const M = this.tents = new THREE.InstancedMesh(Real.weld([Real.as(M_HIDE, cyl(1, 1, 1, 9, '#b85240', mat(0, 0, 0, Math.PI / 2)), ball(1, '#b85240', mat(0, 0, .45, 0, 0, 0, .99, .99, .7), 10), ball(1, '#b85240', mat(0, 0, -.45, 0, 0, 0, .99, .99, .7), 10)), Real.as(M_SMOOTH, ball(.25, lit('#5ff0ff', 2.6), mat(0, -.92, 0), 6))]), Real.mat(), this.N * 2); M.frustumCulled = false; M.userData.nocast = true; root.add(M);
    // what bites and shots can land on: the mantle, the middle and the head
    this.parts = [-14, -6, 2].map((z, i) => ({ squid: 1, z, r: [2.6, 3.8, 3][i] * SQ.size, pos: V(), vel: this.vel, get hp() { return Squid.hp; } })); this.place();
  },
  alive() { return this.hp > 0; },
  targets() { return this.alive() ? this.parts : []; },
  roam() { const [x, z] = abyssPt(rnd(0, TAU), rnd(.1, .42)); this.goal.set(x, rnd(-365, -235), z); },
  go(s, t = 0) { this.state = s; this.t = t; },
  place() { const m = this.mesh; pose(m, this.yaw, this.pitch, 0); for (const p of this.parts) p.pos.set(0, 0, p.z * SQ.size).applyQuaternion(m.quaternion).add(this.pos); this.beak.set(0, 0, 6 * SQ.size).applyQuaternion(m.quaternion).add(this.pos); },
  hurt(o, n, at) {
    if (!this.alive()) return; this.hp -= n; this.wound += n; this.flash = 1; FX.bubbles(at, 12, 5, .35); FX.puff(at, 3, 3, .6, 3, [.1, .25, .5], .6, 1); this.mad = 14;
    if (this.hp <= 0) { this.free(); FX.bubbles(this.pos, 90, 16, .9); FX.puff(this.pos, 26, 12, 3, 14, [.03, .015, .07], .85, 6); for (const p of this.parts) FX.flash(p.pos, 12, [1, .4, .7], .5); P.cash += SQ.prize; ui.big('CALAMARI', '#ff6ad0', `Big Squidney is sushi, S$${SQ.prize.toLocaleString('en-US')}`, 4); Sound.boom(this.pos); Sound.star(); store(); this.go('dead'); this.off = 240; }
    else if (this.wound > 210) { this.wound = 0; this.flee(); }
  },
  flee() { this.free(); this.go('flee', 5); this.cd = rnd(7, 11); FX.puff(this.pos, 40, 13, 3, 15, [.03, .015, .07], .9, 6); Sound.ink(this.pos); this.goal.copy(this.pos).sub(P.pos).setY(0).normalize().multiplyScalar(60).add(V(ABYSS.x, 0, ABYSS.z)); const d = abyssAt(this.goal.x, this.goal.z); if (d > .5) this.goal.set(lerp(ABYSS.x, this.goal.x, .5 / d), 0, lerp(ABYSS.z, this.goal.z, .5 / d)); this.goal.y = P.pos.y > -300 ? -375 : -235; },
  free(torn) { if (this.hold > 0 && torn) { ui.pop('TORN LOOSE', P.pos.clone()); FX.bubbles(P.pos, 30, 8, .4); Sound.hit(); } this.hold = 0; },
  update(dt) {
    if (!this.alive()) { this.off -= dt; this.vel.set(0, -5, 0); this.pos.y = Math.max(this.pos.y - 5 * dt, groundAt(this.pos.x, this.pos.z) + 3); this.glow = damp(this.glow, 0, 2, dt); this.flash = 0; this.spread = damp(this.spread, .7, 1, dt); if (this.off < 0 && (P.pos.distanceTo(this.pos) > 120 || P.pos.y > -120)) { this.hp = SQ.hp; this.wound = 0; this.pos.set(ABYSS.x, -260, ABYSS.z); this.go('roam'); this.roam(); this.mad = 0; } return this.draw(dt); }
    const d = this.pos.distanceTo(P.pos), sees = G.mode === 'play' && Deep.inside(P.pos.x, P.pos.z) && P.pos.y < -175 && !inkHide() && d < (this.mad > 0 ? 110 : 62) && segHit(this.pos, P.pos) >= 1; this.cd -= dt; this.t -= dt; this.mad = (this.mad || 0) - dt;
    let sp = 9, tail = true, turn = 1.1; const to = _a; const S = this.state;
    if (G.mode !== 'play' && S !== 'roam') { this.free(); this.go('roam'); this.roam(); }
    if (S === 'roam') { to.copy(this.goal).sub(this.pos); if (to.lengthSq() < 150) this.roam(); if (sees && this.cd < 0) { this.go('stalk', 14); ui.phoneOnce('squid', 'Cousin Hammer', TOUCH ? 'That is Big Squidney! When the arms flare, move. If the tentacles get you, hold Boost to tear loose.' : 'That is Big Squidney! When the arms flare, move. If the tentacles get you, hold Shift to tear loose.'); Sound.tone(70, 38, 2.2, 'sine', .3); } }
    else if (S === 'stalk') { // lights out, closing in
      to.copy(P.pos).sub(this.pos); tail = false; turn = 2.2; sp = d > 26 ? 17 : d < 17 ? -9 : 2; if (!sees && this.t < 10 || this.t < 0) { this.go('roam'); this.cd = 4; } else if (sees && d < 31 && this.facing() > .9) { this.go('warn', .85); Sound.tone(130, 520, .8, 'sawtooth', .13); }
    } else if (S === 'warn') { to.copy(P.pos).sub(this.pos); tail = false; turn = 3; sp = 0; this.flash = Math.max(this.flash, .9); if (this.t < 0) { this.go('strike', .4); this.tip.copy(P.pos).addScaledVector(P.vel, .22); this.from = null; Sound.noise(500, .8, .35, .6, 'bandpass', 1900); } }
    else if (S === 'strike') { to.copy(this.tip).sub(this.pos); tail = false; sp = 7; this.reach = 1 - this.t / .4; if (this.t < 0) { this.reach = 1; if (G.mode === 'play' && near(this.tip, P.pos, P.veh ? 6.5 : 4.6) && d < SQ.reach + 6) { this.go('hold', 5); this.hold = 1; this.slip = 0; this.held = this.hp; this.nip = .3; hurtRide(6, 'Squid'); Sound.crunch(); G.shake = .6; } else { this.go('recoil', 1.2); this.cd = 3; } } }
    else if (S === 'hold') { // reel the shark in
      to.copy(P.pos).sub(this.pos); tail = false; turn = 3; sp = 1; const b = _b.copy(this.beak).sub(P.pos), l = b.length(); P.vel.multiplyScalar(Math.exp(-3.2 * dt)); P.vel.addScaledVector(b.normalize(), dt * (l > 5 ? 75 : 10)); this.tip.copy(P.pos); this.nip -= dt; if (l < 8 && this.nip < 0) { this.nip = .7; hurtRide(7, 'Squid beak'); Sound.crunch(); FX.bubbles(P.pos, 12, 5, .35); }
      if (P.boosting) this.slip += dt; if (this.slip > .9 || this.held - this.hp >= 80 || inkHide()) { this.free(true); P.vel.addScaledVector(_c.copy(P.pos).sub(this.pos).normalize(), 30); this.go('recoil', 1.4); this.cd = 4; } else if (this.t < 0 || G.mode !== 'play') { this.free(); this.go('recoil', 1.4); this.cd = 6; }
    } else if (S === 'recoil') { to.copy(P.pos).sub(this.pos); tail = false; sp = -12; this.reach = Math.max(0, this.reach - dt * 1.6); if (this.t < 0) { this.reach = 0; this.go(sees ? 'stalk' : 'roam', 14); } }
    else { to.copy(this.goal).sub(this.pos); sp = 40; turn = 4; if (this.t < 0 || to.lengthSq() < 200) { this.go('roam'); this.roam(); } }
    if (S !== 'strike' && S !== 'hold' && S !== 'recoil') this.reach = damp(this.reach, 0, 4, dt);
    // move in jets, stay off the walls and the floor
    to.normalize(); const jet = tail ? .75 + .5 * Math.max(0, Math.sin(G.t * 1.9)) : 1; this.vel.lerp(_b.copy(to).multiplyScalar(sp * jet), 1 - Math.exp(-(S === 'flee' ? 4 : 1.8) * dt)); const e = abyssAt(this.pos.x, this.pos.z); if (e > .5) { this.vel.x -= (this.pos.x - ABYSS.x) * (e - .5) * 3 * dt * 4; this.vel.z -= (this.pos.z - ABYSS.z) * (e - .5) * 3 * dt * 4; }
    this.pos.addScaledVector(this.vel, dt); this.pos.y = Math.max(this.pos.y, groundAt(this.pos.x, this.pos.z) + 9); collide(this.pos, 4);
    const k = tail ? -1 : 1, h = Math.hypot(to.x, to.z); this.yaw += clamp(angDiff(this.yaw, Math.atan2(to.x * k, to.z * k)), -turn * dt, turn * dt); this.pitch = damp(this.pitch, clamp(Math.atan2(to.y * k, h + .01), -.9, .9), turn, dt);
    this.spread = damp(this.spread, S === 'warn' ? 1 : S === 'strike' || S === 'hold' ? .55 : S === 'flee' ? -.05 : .12, S === 'warn' ? 5 : 3, dt); this.glow = damp(this.glow, S === 'stalk' ? .12 : 1, 2.4, dt); this.flash = damp(this.flash, 0, 3, dt); this.draw(dt);
  },
  facing() { return _c.set(0, 0, 1).applyQuaternion(this.mesh.quaternion).dot(_d.copy(P.pos).sub(this.pos).normalize()); },
  draw(dt) {
    this.place(); const u = this.u; u.x += dt * (1.6 + this.vel.length() * .08); u.y = this.spread; u.z = this.glow; u.w = this.flash;
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, A = _a.set(s * .9, -.5, 4).multiplyScalar(SQ.size).applyQuaternion(this.mesh.quaternion).add(this.pos).clone(), rest = _b.set(s * (3 + Math.sin(u.x * .5 + i) * 2), -3 + Math.cos(u.x * .4 + i * 2) * 2, 26).multiplyScalar(SQ.size).applyQuaternion(this.mesh.quaternion).add(this.pos).clone(), r = clamp(this.reach, 0, 1), E = rest.lerp(this.tip, r), side = V(s * 6 * (1 - r * .7), -4 * (1 - r), 15).multiplyScalar(SQ.size).applyQuaternion(this.mesh.quaternion).add(this.pos); let p = A;
      for (let k = 0; k < this.N; k++) { const t = (k + 1) / this.N, q = V().copy(A).multiplyScalar((1 - t) * (1 - t)).addScaledVector(side, 2 * t * (1 - t)).addScaledVector(E, t * t); q.x += Math.sin(u.x * 1.4 - t * 7 + i * 2) * .8 * t * (1 - r); q.y += Math.cos(u.x * 1.2 - t * 6) * .8 * t * (1 - r); const w = (t > .84 ? .5 * Math.sin((t - .84) / .16 * Math.PI) ** .7 + .2 : lerp(.36, .2, t)) * SQ.size, dir = _c.copy(q).sub(p), L = dir.length() || .01; _qq.setFromUnitVectors(_d.set(0, 0, 1), dir.divideScalar(L)); this.tents.setMatrixAt(i * this.N + k, _m4.compose(_d.copy(p).lerp(q, .5), _qq, _b.set(w, w, L * 1.12))); p = q; }
      if (this.glow > .05) Deep.halo(p, 9, TEAL, this.glow); } this.tents.instanceMatrix.needsUpdate = true;
    if (this.glow > .05) this.parts.forEach((p, i) => Deep.halo(p.pos, [24, 34, 26][i] * (1 + this.flash * .8), PINK, this.glow * .35 + this.flash * .5));
  },
};
const PINK = col('#ff5f9a');
