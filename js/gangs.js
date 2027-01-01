// ---------------------------------------------------------------------------
// gangs.js: how the gangs behave. Turf, grudges, brawls, turf wars and the crew.
// Who they are is in gangsters.js.
// Weapons use Gangs.targets(), Gangs.hurt(member, damage, at) and Gangs.blast(pos, radius, damage).
// ---------------------------------------------------------------------------
const HOME_GANG = 'dogfish', STASH_CAP = 5000;
const _g1 = V(), _g2 = V(), _g3 = V(), _g4 = V();
const inTurf = (t, x, z, pad = 0) => x > t.at[0] - pad && x < t.at[2] + pad && z > t.at[1] - pad && z < t.at[3] + pad;
const feud = (a, b) => a !== b && (GANGS[a].rivals.includes(b) || GANGS[b].rivals.includes(a));

const Gangs = {
  mem: [], shots: [], grudge: {}, patience: {}, hits: {}, war: null, raid: null, here: null, seen: {}, popT: 0, raidT: 35, squadT: 20, defT: 300, sayT: 0, nextShot: 0, geo: {}, mat: {}, visit: {},

  init() {
    save.gangs = Object.assign({ turf: {}, stash: 0, met: [] }, save.gangs);
    this.corsairs=Array.from({length:SUN_CREW.length+1},corsairMaterial);
    for (const k in GANGS) { if(k==='sun') continue; const m = this.mat[k] = Real.mat(0); m.uB.value.y = { eel: .34, dogfish: .16, narwhal: .14, cuttle: .08, flounder: .06, lobster: .05 }[GANGS[k].model] ?? .02; }
    for (const t of TURF) t.spots = this.spotsOf(t);
    setTimeout(() => this.warm(), 900);
    // a flag at every hangout, in the colour of whoever holds the turf
    const n = TURF.reduce((k, t) => k + t.spots.length, 0), pole = '#c9ccd0';
    this.flags = new THREE.InstancedMesh(merge([cyl(.09, .13, 9, 7, pole, mat(0, 4.5, 0)), ball(.24, WHITE, mat(0, 9.1, 0), 8), fin([0, 1.1, 3.4, .75, 2.7, 0, 3.4, -.75, 0, -1.1], .05, 'yz', '#ffffff', mat(0, 7.7, 0))]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n); this.flags.frustumCulled = false;
    const ensign=corsairFlag();
    ensign.add(new THREE.Mesh(merge([
      cyl(.09,.13,9.75,7,pole,mat(-2.7,-2.845,0)),
      ball(.24,'#f7bd47',mat(-2.7,2.1,0),8)
    ]),this.flags.material));
    this.sunFlags=new THREE.Group();
    for(const spot of TURF.find(t=>t.gang==='sun').spots){
      const flag=ensign.clone();
      flag.position.set(spot.x+2.7,groundAt(spot.x,spot.z)+7.72,spot.z);
      this.sunFlags.add(flag);
    }
    G.scene.add(this.sunFlags);
    let i = 0; for (const t of TURF) for (const s of t.spots) s.i = i++; G.scene.add(this.flags); this.paintFlags();
    const bg = cyl(.09, .09, 1.6, 5, '#ffffff', mat(0, 0, 0, Math.PI / 2)), bm = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }); this.bul = new THREE.InstancedMesh(bg, bm, 60); this.bul.frustumCulled = false; for (let k = 0; k < 60; k++) { this.bul.setMatrixAt(k, _hide); this.bul.setColorAt(k, WHITE); } G.scene.add(this.bul);
    // the stash at Kelp Court, where the rent ends up
    const p = this.safe = V(-323, 3, 181); collide(p, 2); this.box = new THREE.Mesh(merge([box(3.4, 1.6, 2, '#7a4f2c'), cyl(1, 1, 3.4, 14, '#8d5c34', mat(0, .8, 0, 0, 0, Math.PI / 2)), ...[-1.2, 0, 1.2].map(x => box(.24, 2.1, 2.1, '#ffd23d', mat(x, .15, 0))), box(.6, .6, .2, col('#4fd05a').multiplyScalar(2), mat(0, .4, 1.05))]), CAR_MAT); this.box.position.copy(p); this.box.position.y = groundAt(p.x, p.z) + .9; G.scene.add(this.box); colBox(p.x, p.z, 3.4, 2, this.box.position.y - .9, this.box.position.y + 1.8);
  },
  spotsOf(t) {
    const [x0, z0, x1, z1] = t.at, L = [], city = Math.max(Math.abs(x0), Math.abs(x1)) <= CITY && Math.max(Math.abs(z0), Math.abs(z1)) <= CITY;
    if (city) for (let x = x0; x <= x1; x += PITCH) for (let z = z0; z <= z1; z += PITCH) { const a = x === x0 ? 1 : x === x1 ? -1 : hash2(x, z) < .5 ? 1 : -1, b = z === z0 ? 1 : z === z1 ? -1 : hash2(z, x) < .5 ? 1 : -1; if (hash2(x + 3, z) < .75) L.push(V(x + a * 13, 0, z + b * 13)); }
    else for (let i = 0; L.length < 8 && i < (t.id === 'deep' ? 240 : 60); i++) { const x = t.step ? 479 + 34 * Math.floor(hash2(i, x0) * 6) : lerp(x0 + 25, x1 - 25, hash2(i, x0)), z = t.step ? -161 + 46 * Math.floor(hash2(i, z1) * 8) : lerp(z0 + 25, z1 - 25, hash2(i, z1)); if (Kraken.top(x, z, 10) < -900 && riftAt(x, z) > 1.15 && L.every(q => Math.hypot(q.x - x, q.z - z) > 45)) L.push(V(x, 0, z)); }
    for (const s of L) { s.y = groundAt(s.x, s.z) + 3; collide(s, 2); } return L;
  },
  paintFlags() {
    for(const t of TURF){
      const owner=this.owner(t);
      if(t.gang==='sun') this.sunFlags.visible=owner==='sun';
      for(const s of t.spots) {
        this.flags.setMatrixAt(s.i,owner==='sun'?_hide:mat(s.x,groundAt(s.x,s.z),s.z,0,hash2(s.x,s.z)*TAU));
        this.flags.setColorAt(s.i,col(GANGS[owner].c));
      }
    }
    this.flags.instanceMatrix.needsUpdate=true;
    this.flags.instanceColor.needsUpdate=true;
  },
  owner(t) { return save.gangs.turf[t.id] || t.gang; },
  turfAt(x, z) { return TURF.find(t => inTurf(t, x, z)); },
  taken() { return TURF.filter(t => t.gang !== HOME_GANG && this.owner(t) === HOME_GANG); },
  ally(m) { return m.g === HOME_GANG; },

  // --- members ---------------------------------------------------------------------
  // sculpting a model takes up to half a second, so do it while the title screen is up
  warm(names = Object.keys(GANGS).filter(g => g !== 'sun')) { const g = names.pop(); if (!g) { Market.model(); return; } this.geo[g] ??= GANGSTER[GANGS[g].model](GANGS[g].c); setTimeout(() => this.warm(names), 60); },
  spawn(g, x, y, z, o = {}) {
    const d = GANGS[g], T = GTIER[d.tier];
    const rank=g==='sun' ? (o.boss?SUN_CAPTAIN:SUN_CREW[this.mem.length%SUN_CREW.length]) : null;
    const key=rank===null?g:g+rank;
    this.geo[key] ??= GANGSTER[d.model](rank??d.c);
    const k=rank===null ? (o.boss?1.75:1) : corsairScale(rank,this.geo[key]);
    const mesh = new THREE.Mesh(this.geo[key], rank===null?this.mat[g]:this.corsairs[rank]); mesh.scale.setScalar(k); mesh.frustumCulled = false; G.scene.add(mesh); mesh.position.set(x, y, z);
    const m = { gang: 1, g, d, T, mesh, pos: mesh.position, vel: V(), yaw: rnd() * TAU, pitch: 0, r: d.r * k, k, hp: T.hp * (o.boss ? 3.2 : 1), max: 0, armed: o.boss || rnd() < d.gun * (o.arm ?? 1), cd: rnd(.6, 2), think: rnd(0, .25), sp: 0, want: V(), foe: null, stun: 0, puff: 0, off: rnd() * TAU, side: rnd() < .5 ? 1 : -1, stroll: rnd(15, 40), ally: g === HOME_GANG, role: 'hang', age: 0, ...o }; m.max = m.hp;
    if (m.armed && typeof Arms !== 'undefined' && Arms.model) { const w = Arms.model(['', 'pistol', 'shotgun', 'smg'][d.tier]); if (w) {
      // Corsairs swim with both hands free. Seat the stock in the brass belt clasp.
      if (g === 'sun') {
        w.scale.setScalar(.57*mesh.geometry.userData.beltDepth);
        w.position.set(0, -.342, (rank===1?.93:.68)*mesh.geometry.userData.beltDepth);
      } else w.position.set(d.r * .75, -.35, d.r * .8);
      mesh.add(w);
    } }
    collide(m.pos, m.r); this.mem.push(m); return m;
  },
  remove(m) { const i = this.mem.indexOf(m); if (i >= 0) { this.mem.splice(i, 1); G.scene.remove(m.mesh); m.hp = 0; } },
  // a clear spot around the player for people who come looking for trouble
  ring(r0, r1, a = rnd() * TAU) { const r = rnd(r0, r1), p = V(clamp(P.pos.x + Math.sin(a) * r, WORLD.x0 + 60, WORLD.x1 - 60), 0, clamp(P.pos.z + Math.cos(a) * r, WORLD.z0 + 60, WORLD.z1 - 60)); if (this.war) this.keepIn(p); p.y = clamp(P.pos.y + rnd(-2, 8), Math.max(groundAt(p.x, p.z), Kraken.top(p.x, p.z)) + 3, SURF - 8); collide(p, 2); return p; },
  keepIn(p) { const a = this.war.t.at; p.x = clamp(p.x, a[0] - 8, a[2] + 8); p.z = clamp(p.z, a[1] - 8, a[3] + 8); return p; },
  *targets() { for (const m of this.mem) if (m.hp > 0) yield m; },

  // does this member want a piece of the player right now?
  hostile(m) { if (m.ally || War.on || G.mode !== 'play') return false; return m.role === 'war' || m.role === 'squad' || (this.grudge[m.g] || 0) > 0; },
  versus(a, b) { // would these two fight?
    if (a.g === b.g) return false; if (a.ally || b.ally) { const o = a.ally ? b : a, d = a.ally ? a : b; if (this.hostile(o) && (d.role === 'crew' || near(d.pos, P.pos, 70))) return true; }
    if (a.role === 'war' || b.role === 'war') return false; return (a.role === 'raid' || b.role === 'raid') && feud(a.g, b.g);
  },
  mad(g, s) { if (g !== HOME_GANG) this.grudge[g] = Math.max(this.grudge[g] || 0, s); },
  say(m, k) { if (G.t < this.sayT || !near(m.pos, P.pos, 55)) return; this.sayT = G.t + 1.6; ui.say(pick(m.d[k]), m.pos); },

  // --- damage ------------------------------------------------------------------------
  hurt(m, n, at, by) { // without `by`, the player did it
    if (!m || m.hp <= 0) return; m.hp -= n; m.stun = m.boss ? .12 : .4; FX.bubbles(m.pos, 14, 5, .35); FX.puff(m.pos, 3, 2, .5, 2, [.95, .4, .5], .45, .6);
    if (!by) { if (m.ally) { this.sayT = 0; if (m.hp > 0) ui.say(pick(['Ow! Same team!', 'Vinnie! It is ME!', 'Watch the teeth, cuz!']), m.pos); } else { if ((this.grudge[m.g] || 0) <= 0) this.say(m, 'fight'); this.mad(m.g, m.T.grudge); } }
    if (m.hp <= 0) this.down(m, by);
  },
  down(m, by) {
    const mine = !by || by.role === 'crew'; FX.bubbles(m.pos, 46, 9, .5); FX.flash(m.pos, m.boss ? 12 : 5, col(m.d.c).toArray()); if (near(m.pos, P.pos, 50)) ui.say(m.d.down[0], m.pos.clone());
    if (mine && !m.ally) { drop(m.pos, m.T.cash * (m.boss ? 8 : 1)); if (typeof Arms !== 'undefined' && Arms.loot) Arms.loot(m.pos.clone(), m.boss ? 3 : m.d.tier); }
    if (!by) { P.hp = Math.min(100, P.hp + 8); if (!this.war) crime(.45, 'Gang violence'); }
    this.remove(m); if (m.boss) { ui.big('BOSS CHOMPED', m.d.c, `${m.d.boss} is out of the picture`); G.shake = .8; }
    // three knocked out on their own turf starts a turf war
    if (mine && !m.ally && !this.war && !War.on && m.role === 'hang') { const t = m.turf; if (t && this.owner(t) === m.g && inTurf(t, P.pos.x, P.pos.z, 20)) { const h = this.hits[t.id] = this.hits[t.id] && G.t - this.hits[t.id].t < 90 ? this.hits[t.id] : { n: 0 }; h.n++; h.t = G.t; if (h.n >= 3) { delete this.hits[t.id]; this.startWar(t); } else ui.note(`${t.name}: ${h.n} of 3 down`, h.n === 2 ? 'One more starts a turf war' : 'Two more start a turf war'); } }
  },
  blast(p, r, n, by) { for (const m of [...this.mem]) { const d = m.pos.distanceTo(p); if (d < r + m.r) { m.vel.add(_g4.copy(m.pos).sub(p).normalize().multiplyScalar(22)); this.hurt(m, n * (1 - clamp(d / (r + m.r), 0, 1) * .5), p, by); } } },
  strike(m, n) { if (m.foe === 'P') hurtRide(n, 'gang'); else if (m.foe) this.hurt(m.foe, n * 1.6, m.pos, m); },

  // --- turf wars ------------------------------------------------------------------------
  startWar(t, attackers) { // attackers: someone is trying to take our turf back
    const g = attackers || this.owner(t); for (const m of [...this.mem]) if (m.role === 'raid' || m.role === 'squad') this.remove(m); else if (m.g === g && m.role === 'hang') m.role = 'war';
    this.raid = null; this.war = { t, g, wave: 0, waves: attackers ? 2 : 3, gap: 2.5, out: 0, defend: !!attackers }; const d = GANGS[g];
    ui.big(attackers ? 'DEFEND YOUR TURF' : 'TURF WAR', d.c, `${d.name}, ${t.name}`, 3.2); Sound.star(); ui.phoneOnce('turfwar', HAM, TOUCH ? 'Three waves, cuz. Stay on their turf until they are all down. Tap Crew near any Dogfish and they will fight with you.' : 'Three waves, cuz. Stay on their turf until they are all down. Press G near any Dogfish and they will fight with you.');
  },
  wave() {
    const w = this.war, d = GANGS[w.g], last = ++w.wave === w.waves, boss = last && !w.defend && w.t.home; const n = Math.max(0, 3 + w.wave - this.mem.filter(m => m.role === 'war').length), a = rnd() * TAU;
    for (let i = 0; i < n; i++) { const p = this.ring(42, 62, a + i * .5); this.spawn(w.g, p.x, p.y, p.z, { role: 'war', arm: .3 + w.wave * .2 }); }
    if (boss) { const p = this.ring(48, 55, a + 3); const b = this.spawn(w.g, p.x, p.y, p.z, { role: 'war', boss: 1 }); ui.big(d.boss.toUpperCase(), d.c, `Boss of ${d.name}`, 3); this.sayT = 0; this.say(b, 'fight'); }
    else ui.note(`Wave ${w.wave} of ${w.waves}`, `${d.name} ${last ? 'are giving it everything' : 'are coming'}`);
    w.total = this.warHp(); if (w.wave > 1) { P.hp = Math.min(100, P.hp + 35); FX.flash(P.pos, 6, [.4, 1, .6], .5); }
  },
  warHp() { return this.mem.reduce((n, m) => n + (m.role === 'war' ? m.hp : 0), 0); },
  updateWar(dt) {
    const w = this.war; if (G.mode === 'down' && G.slow < 1) return this.endWar(false, 'You went down'); if (War.on) return this.endWar(false, 'The navy got in the way');
    if (G.mode !== 'play') return;
    if (!inTurf(w.t, P.pos.x, P.pos.z, 45)) { w.out += dt; ui.noteOnce('turfout', 'You are leaving the turf war', `Get back to ${w.t.name}`); if (w.out > 10) return this.endWar(false, 'You swam away'); } else w.out = 0;
    const L = this.mem.filter(m => m.role === 'war'); for (const m of L) if (!near(m.pos, P.pos, 115)) { const p = this.ring(45, 60); m.pos.copy(p); }
    if (!L.length) { w.gap -= dt; if (w.gap < 0) { if (w.wave >= w.waves) return this.endWar(true); w.gap = 3; this.wave(); } } else if (!w.wave) { w.gap -= dt; if (w.gap < 0) { w.gap = 3; this.wave(); } }
  },
  endWar(won, why) {
    const w = this.war, d = GANGS[w.g]; this.war = null; this.grudge[w.g] = 0; for (const m of this.mem) if (m.role === 'war') { m.role = 'leave'; m.foe = null; }
    if (won) {
      const pay = w.defend ? 300 : 400 * GANGS[w.t.gang].tier; P.cash += pay; if (!w.defend) { save.gangs.turf[w.t.id] = HOME_GANG; for (const m of this.mem) if (m.g === w.g) { m.role = 'leave'; m.foe = null; } this.paintFlags(); }
      const left = TURF.filter(t => t.gang !== HOME_GANG && this.owner(t) !== HOME_GANG).length; ui.big(w.defend ? 'TURF DEFENDED' : 'TURF TAKEN', GANGS[HOME_GANG].c, `${w.t.name}, ${money(pay)}`, 4); Sound.star();
      if (!w.defend) { ui.phoneOnce('rent', HAM, 'That block pays rent to us now. Pick it up from the chest at Kelp Court, green on your map.'); if (!left) ui.phone(HAM, 'Every reef, every dock, every table on the Strip. Vinnie, you run ALL of Atlantis!'); this.defT = Math.max(this.defT, 240); }
    } else {
      if (w.defend) this.lose(w.t); else ui.big('TURF WAR LOST', '#ff4a5e', why, 3);
    }
    store();
  },
  lose(t) { delete save.gangs.turf[t.id]; this.attack = null; this.paintFlags(); for (const m of this.mem) if (m.ally && m.turf === t) m.role = 'leave'; ui.note(`${GANGS[t.gang].name} took ${t.name} back`, 'You can always return the favour'); store(); },
  updateDefence(dt) {
    const A = this.attack; if (A) { A.left -= dt; if (inTurf(A.t, P.pos.x, P.pos.z)) { this.attack = null; this.startWar(A.t, A.t.gang); } else if (A.left < 0) this.lose(A.t); return; }
    this.defT -= dt; if (this.defT > 0) return; this.defT = rnd(330, 480); const L = this.taken(); if (!L.length) return; const t = pick(L); this.attack = { t, left: 150 }; ui.phone(HAM, `${GANGS[t.gang].name} want ${t.name} back! Get there before they do. It is flashing on your map.`);
  },

  // --- the crew ----------------------------------------------------------------------------
  call() {
    const crew = this.mem.filter(m => m.role === 'crew'), L = crew.length < 3 ? this.mem.filter(m => m.ally && m.role === 'hang' && near(m.pos, P.pos, 48)).sort((a, b) => a.pos.distanceToSquared(P.pos) - b.pos.distanceToSquared(P.pos)).slice(0, 3 - crew.length) : [];
    if (L.length) { for (const m of L) { m.role = 'crew'; m.hp = m.max = 80; } this.sayT = 0; this.say(L[0], 'fight'); ui.note(`${crew.length + L.length} Dogfish with you`, TOUCH ? 'Tap Crew again to send them home' : 'Press G again to send them home'); }
    else if (crew.length) { for (const m of crew) { m.role = 'leave'; m.foe = null; } ui.note('Crew sent home', 'Fins up, cuz'); } else ui.note('No Dogfish around', 'Your crew hangs out at Kelp Court');
  },

  // --- every frame -------------------------------------------------------------------------
  update(dt) {
    const play = G.mode === 'play', t = this.here = this.turfAt(P.pos.x, P.pos.z);
    for (const g in this.grudge) if (this.grudge[g] > 0 && !(this.war && this.war.g === g)) this.grudge[g] -= dt;
    if (this.war) this.updateWar(dt); else if (play && !War.on) { this.arrive(t); this.updateRaid(dt, t); this.updateSquads(dt); this.updateDefence(dt); }
    this.popT -= dt; if (this.popT < 0) { this.popT = .5; this.populate(); }
    const S = save.gangs; let rent = 0; for (const q of this.taken()) rent += GTIER[GANGS[q.gang].tier].rent; S.stash = Math.min(STASH_CAP, S.stash + rent * dt / 60);
    if (play && S.stash >= 1 && near(P.pos, this.box.position, 6)) { const n = Math.floor(S.stash); if (n >= 10) { S.stash = 0; P.cash += n; ui.pop('RENT ' + money(n), this.box.position.clone()); Sound.star(); store(); } }
    this.temper(dt, t); for (const m of [...this.mem]) if (m.hp > 0) this.move(m, dt); this.updateShots(dt);
    this.corsairs.forEach((m,i)=>{m.clock.value=G.t*3.6+i*2;});
    for (const k in this.mat) this.mat[k].uB.value.x = -G.t * (GANGS[k].model === 'eel' ? 4 : 6);
  },
  arrive(t) { // a sign for whose block this is
    if (!t || (this.visit[t.id] || -99) > G.t - 45) { if (t) this.visit[t.id] = Math.max(this.visit[t.id], G.t - 40); return; } if (P.pos.y > SURF) return; this.visit[t.id] = G.t; const g = this.owner(t), d = GANGS[g]; ui.note(t.name, g === HOME_GANG ? (t.gang === HOME_GANG ? 'Your crew: ' + d.name : 'Your turf now') : `${d.name}. ${d.biz}`);
    if (!save.gangs.met.includes(g)) { save.gangs.met.push(g); if (g === HOME_GANG) ui.phone(HAM, TOUCH ? 'Kelp Court! Home sweet home. Tap Crew and the Dogfish will swim with you.' : 'Kelp Court! Home sweet home. Press G and the Dogfish will swim with you.'); else ui.phoneOnce('gangs', HAM, 'See the flags? That is gang turf. Chomp three of them on their own block and it is war. Win and the block is ours.'); }
  },
  populate() {
    const out = p => { _g1.copy(p).sub(G.cam.pos); const d = _g1.length(); return d > 150 || d > 28 && _g1.x * Math.sin(G.cam.yaw) + _g1.z * Math.cos(G.cam.yaw) < d * .2; }; // not in view
    for (const m of [...this.mem]) { const d = m.pos.distanceTo(P.pos); if (m.role === 'crew') { if (d > 130) { const p = this.ring(14, 22, G.cam.yaw + Math.PI + rnd(-.5, .5)); m.pos.copy(p); } } else if (m.role === 'leave' ? (d > 60 && out(m.pos)) || d > 140 : m.role !== 'war' && d > 250) this.remove(m); }
    if (War.on || P.pos.y > SURF + 40) return;
    for (const t of TURF) { if (!inTurf(t, P.pos.x, P.pos.z, 120) || this.war && this.war.t === t) continue; const g = this.owner(t), n = this.mem.filter(m => m.turf === t && m.role === 'hang').length; if (n >= 8 || this.mem.length > 26) continue; if (t.calm > G.t) continue;
      const s = pick(t.spots), d = s.distanceTo(P.pos); if (d > 210 || !out(s) || this.mem.some(m => m.spot === s)) continue; for (let i = 0, k = 2 + (rnd() * 2.4 | 0); i < k; i++) { const a = i / k * TAU + s.x; this.spawn(g, s.x + Math.sin(a) * 3.6, s.y, s.z + Math.cos(a) * 3.6, { turf: t, spot: s, off: a }); } }
  },
  temper(dt, t) { // touchy gangs give a warning, then attack
    const g = t && this.owner(t), d = g && GANGS[g]; for (const k in this.patience) if (k !== g) this.patience[k] = Math.max(0, this.patience[k] - dt);
    if (!d || !d.temper || War.on || this.war || G.mode !== 'play' || this.grudge[g] > 0) return; const m = this.mem.find(m => m.g === g && m.role === 'hang' && near(m.pos, P.pos, P.veh ? 14 : 24) && !W.cover && segHit(m.pos, P.pos) >= 1); const v = this.patience[g] || 0;
    if (!m) { this.patience[g] = Math.max(0, v - dt * .5); return; } this.patience[g] = v + dt; if (v <= .3 && v + dt > .3) ui.say(pick(['Wrong turf, fish.', 'Keep swimming, shark.', 'You lost?', 'This block is taken.']), m.pos); if (this.patience[g] > d.temper) { this.patience[g] = 0; this.mad(g, 25); this.sayT = 0; this.say(m, 'fight'); Sound.hit(); }
  },
  updateRaid(dt, t) { // now and then a rival gang pays the block a visit
    if (this.raid) { this.raid.t -= dt; const L = this.mem.filter(m => m.role === 'raid'); if (!L.length || this.raid.t < 0) { for (const m of L) { m.role = 'leave'; m.foe = null; } this.raid = null; } return; }
    this.raidT -= dt; if (this.raidT > 0 || !t || W.stars > 2) return; this.raidT = rnd(50, 90); const g = this.owner(t), L = this.mem.filter(m => m.g === g && m.role === 'hang'); const riv = Object.keys(GANGS).filter(k => k !== HOME_GANG && feud(k, g)); if (L.length < 2 || !riv.length) return;
    const r = pick(riv), at = pick(L).pos, a = rnd() * TAU; for (let i = 0; i < 3; i++) { const p = V(at.x + Math.sin(a + i * .15) * 48, 0, at.z + Math.cos(a + i * .15) * 48); p.y = Math.max(at.y, groundAt(p.x, p.z) + 3) + 3; this.spawn(r, p.x, p.y, p.z, { role: 'raid', goal: at.clone() }); }
    this.raid = { t: 45 }; ui.note('Gang fight!', `${GANGS[r].name} are hitting ${t.name}`);
  },
  updateSquads(dt) { // cross the professionals and they send someone after you, wherever you go
    this.squadT -= dt; if (this.squadT > 0) return; this.squadT = 8; const g = Object.keys(this.grudge).find(k => this.grudge[k] > 5 && GANGS[k].tier === 3); if (!g || this.mem.some(m => m.g === g && near(m.pos, P.pos, 130)) || W.cover) return;
    this.squadT = 45; const a = G.cam.yaw + Math.PI; for (let i = 0; i < 3; i++) { const p = this.ring(60, 75, a + (i - 1) * .3); this.spawn(g, p.x, p.y, p.z, { role: 'squad' }); } ui.phone(GANGS[g].boss, pick(['You bit one of mine. I am sending you a gift basket. It has guns in it.', 'Nobody chomps my people for free, shark.', 'My associates would like a word. The word is ouch.']));
  },
  findFoe(m) {
    if (m.role === 'leave' || War.on) return null; let best = null, bd = m.role === 'crew' ? 50 : 62; const hid = W.cover ? 14 : m.role === 'war' || m.role === 'squad' ? 140 : 62;
    if (this.hostile(m)) { const d = m.pos.distanceTo(P.pos); if (d < hid && P.pos.y < SURF + 3) { best = 'P'; bd = d * .8; } }
    for (const o of this.mem) if (o !== m && o.hp > 0 && this.versus(m, o)) { const d = m.pos.distanceTo(o.pos); if (d < bd) { bd = d; best = o; } } return best;
  },
  move(m, dt) {
    m.age += dt; m.stun = Math.max(0, m.stun - dt); m.cd -= dt; m.think -= dt; if (m.foe && m.foe !== 'P' && m.foe.hp <= 0) m.foe = null;
    if (m.think < 0) {
      m.think = .24; m.foe = this.findFoe(m); const f = m.foe === 'P' ? P : m.foe; let sp = m.d.spd;
      if (f) { // close in, or keep a shooting distance
        const gap = m.armed ? 12 : (m.foe === 'P' ? (P.veh ? P.veh.d.r : 1.5) : f.r) + m.r * .8, a = Math.atan2(m.pos.x - f.pos.x, m.pos.z - f.pos.z) + (m.armed ? .5 * m.side : .12 * m.side); _g1.set(f.pos.x + Math.sin(a) * gap, f.pos.y + (m.armed ? Math.sin(m.off + G.t) * 4 : 0), f.pos.z + Math.cos(a) * gap);
        if (m.armed && near(m.pos, f.pos, gap * 1.5)) sp *= .55; // hold still enough to be bitten
      } else if (m.role === 'crew') { const a = P.yaw + Math.PI + ((m.off * 7 | 0) % 3 - 1) * .7; _g1.set(P.pos.x + Math.sin(a) * 9, P.pos.y + 1, P.pos.z + Math.cos(a) * 9); sp = Math.max(24, P.spd * 1.15); }
      else if (m.role === 'raid') { _g1.copy(m.goal); sp *= .8; } else if (m.role === 'war' || m.role === 'squad') { _g1.copy(P.pos); if (W.cover) _g1.add(_g2.set(Math.sin(m.off + G.t * .3) * 22, 4, Math.cos(m.off + G.t * .3) * 22)); }
      else if (m.role === 'leave') { _g1.copy(m.pos).sub(P.pos).setY(0).normalize().multiplyScalar(60).add(m.pos); _g1.y += 6; }
      else { m.stroll -= .24; if (m.stroll < 0 && m.turf) { m.stroll = rnd(20, 50); const s = pick(m.turf.spots); if (near(s, m.spot, 130)) for (const o of this.mem) if (o.spot === m.spot && o !== m) { o.spot = s; o.stroll = m.stroll + 5; } if (near(s, m.spot, 130)) m.spot = s; } _g1.set(m.spot.x + Math.sin(m.off) * 3.6, m.spot.y + Math.sin(G.t + m.off) * .5, m.spot.z + Math.cos(m.off) * 3.6); sp = 6; }
      if (m.role === 'war' && this.war) this.keepIn(_g1); // a turf war stays on the turf
      _g1.y = Math.min(_g1.y, SURF - 4); _g2.copy(_g1).sub(m.pos); const L = _g2.length(); if (L > .01) _g2.divideScalar(L); m.sp = sp * clamp(L / (m.role === 'hang' && !f ? 3 : 8), 0, 1);
      // feel for walls: straight on, else over, left or right
      const q = Math.min(L, 22); if (q > 2 && segHit(m.pos, _g3.copy(m.pos).addScaledVector(_g2, q)) < 1) for (const [t, u] of [[0, 1.1], [m.side * .9, .3], [-m.side * .9, .3], [0, 4], [m.side * 1.7, .6], [-m.side * 1.7, .6]]) { const c = Math.cos(t), s = Math.sin(t); _g4.set(_g2.x * c + _g2.z * s, _g2.y + u, _g2.z * c - _g2.x * s).normalize(); if (segHit(m.pos, _g3.copy(m.pos).addScaledVector(_g4, q)) >= 1) { _g2.copy(_g4); break; } }
      m.want.copy(_g2); m.los = f ? segHit(m.pos, f.pos) >= 1 : false; for (const o of this.mem) if (o !== m && near(o.pos, m.pos, m.r + o.r + .6)) m.want.add(_g3.copy(m.pos).sub(o.pos).normalize().multiplyScalar(.6));
    }
    const f = m.foe === 'P' ? P : m.foe, sp = m.sp * (m.stun ? .2 : 1); m.vel.lerp(_g1.copy(m.want).multiplyScalar(sp), 1 - Math.exp(-3 * dt)); m.pos.addScaledVector(m.vel, dt); if (m.pos.y > SURF - 3) m.pos.y = SURF - 3; if (near(m.pos, P.pos, 130)) collide(m.pos, m.r * .9);
    // face the foe, the way we swim, or each other
    if (f) _g1.copy(f.pos).sub(m.pos); else if (m.vel.lengthSq() > 4) _g1.copy(m.vel); else if (m.spot) { near(m.pos, P.pos, 16) && !P.veh ? _g1.copy(P.pos).sub(m.pos) : _g1.copy(m.spot).sub(m.pos); _g1.y *= .5; } else _g1.set(Math.sin(m.yaw), 0, Math.cos(m.yaw));
    const h = Math.hypot(_g1.x, _g1.z), dy = h > .2 ? angDiff(m.yaw, Math.atan2(_g1.x, _g1.z)) : 0; m.yaw += dy * (1 - Math.exp(-6 * dt)); m.pitch = damp(m.pitch, clamp(Math.atan2(_g1.y, h + .5), -.9, .9), 5, dt); m.lunge = Math.max(0, (m.lunge || 0) - dt * 3); pose(m.mesh, m.yaw, m.pitch + Math.sin(m.lunge * Math.PI) * .5, clamp(-dy * .5, -.5, .5) + (m.d.model === 'flounder' ? .55 * m.side : 0));
    if (m.d.puff) { m.puff = damp(m.puff, f ? .55 : 0, 4, dt); m.mesh.scale.setScalar(m.k * (.85 + m.puff)); }
    if (m.role === 'hang' && !f && near(m.pos, P.pos, 15) && rnd() < dt * .16) this.say(m, 'idle');
    if (f && !m.stun && m.cd < 0) {
      const d = m.pos.distanceTo(f.pos), reach = m.r + (f === P ? (P.veh ? P.veh.d.r : 1.5) : f.r) + 1.1;
      if (d < reach) { m.cd = rnd(1.1, 1.7); m.lunge = 1; FX.bubbles(f.pos, 10, 5, .3); if (near(f.pos, P.pos, 40)) Sound.hit(); this.strike(m, m.T.dmg * (m.boss ? 1.6 : 1)); }
      else if (m.armed && d < 58 && m.los && this.shots.length < 56 && (m.foe !== 'P' || G.t > this.nextShot)) { if (m.foe === 'P') this.nextShot = G.t + .42; // they take turns, so a crowd is not a firing squad
        m.cd = [0, 1.7, 1.35, 1.1][m.d.tier] * rnd(.8, 1.4) * (m.boss ? .6 : 1); this.shoot(m, f, d); }
    }
    // run over
    if (P.veh && !m.ally && P.spd > 15 && !(m.ram > G.t) && near(m.pos, P.pos, P.veh.d.r + m.r)) { m.ram = G.t + .8; m.vel.addScaledVector(P.vel, .9); ui.pop('SPLAT', m.pos.clone()); Sound.crunch(); damageCar(P.veh, 5); this.hurt(m, 60, P.pos); }
  },

  // --- gunfire --------------------------------------------------------------------------------
  shoot(m, f, d) {
    const s = _g1.copy(f.pos).sub(m.pos).normalize().multiplyScalar(m.r + .4).add(m.pos).clone(), e = .035 + (f === P ? Math.min(P.spd / 42, 1.2) * .06 : .03), v = _g2.copy(f.pos).addScaledVector(f.vel, d / 78 * rnd(.4, 1)).sub(s).normalize(); v.x += rnd(-e, e); v.y += rnd(-e, e); v.z += rnd(-e, e);
    this.shots.push({ p: s, v: v.normalize().clone().multiplyScalar(78), t: .9, by: m, dmg: m.T.shot * (m.boss ? 1.5 : 1), c: col(m.d.c).multiplyScalar(2.2) }); FX.flash(s, 1.6, [1, .85, .5], .1); FX.bubbles(s, 3, 2, .2); const g = Sound.near(m.pos); Sound.noise(1500, 1, .12, .35 * g, 'bandpass', 300); Sound.tone(320, 90, .09, 'square', .1 * g); if (rnd() < .3) scareAt(m.pos, 28, 4);
  },
  updateShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], n = _g1.copy(s.p).addScaledVector(s.v, dt), ab = _g2.copy(n).sub(s.p), at = o => { const u = clamp(_g3.copy(o).sub(s.p).dot(ab) / ab.lengthSq(), 0, 1); return _g3.copy(s.p).addScaledVector(ab, u).distanceTo(o); }; s.t -= dt; let end = s.t <= 0;
      if (!s.by.ally && G.mode === 'play' && at(P.pos) < (P.veh ? P.veh.d.r + .4 : 1.6)) { end = true; if (this.hostile(s.by)) { hurtRide(s.dmg, 'gang'); Sound.hit(); FX.bubbles(P.pos, 8, 4, .3); } }
      else for (const o of this.mem) if (o.g !== s.by.g && o.hp > 0 && at(o.pos) < o.r) { end = true; this.hurt(o, s.dmg * 2.2, n, s.by); break; }
      if (!end && segHit(s.p, n) < 1) { end = true; FX.bubbles(s.p, 3, 2, .2); } if (end) this.shots.splice(i, 1); else s.p.copy(n);
    }
    for (let i = 0; i < 60; i++) { const s = this.shots[i]; if (s) { this.bul.setMatrixAt(i, _m4.compose(s.p, _qq.setFromUnitVectors(_g1.set(0, 0, 1), _g2.copy(s.v).normalize()), _one)); this.bul.setColorAt(i, s.c); } else this.bul.setMatrixAt(i, _hide); } this.bul.instanceMatrix.needsUpdate = true; this.bul.instanceColor.needsUpdate = true;
  },
  reset() { for (const m of [...this.mem]) this.remove(m); this.war = this.raid = this.attack = null; this.grudge = {}; this.shots.length = 0; save.gangs = { turf: {}, stash: 0, met: [] }; this.paintFlags(); },

  // --- HUD ---------------------------------------------------------------------------------------
  hud() {
    const e = $('turf'), w = this.war; e.classList.toggle('show', !!w && !War.on); if (!w) return; const n = this.mem.filter(m => m.role === 'war').length, t = w.wave ? `${w.defend ? 'Defend' : 'Take'} ${w.t.name}: wave ${w.wave} of ${w.waves}, ${n} left` : `${w.defend ? 'Defend' : 'Take'} ${w.t.name}`;
    if (e.firstElementChild.textContent !== t) e.firstElementChild.textContent = t; const i = e.querySelector('i'); i.style.width = clamp(this.warHp() / (w.total || 1), 0, 1) * 100 + '%'; i.style.background = GANGS[w.g].c;
  },
  tint(x, ox = 0, oz = 0) { // turf colours, in the pixels of the base map
    for (const t of TURF) { const [a, b] = m2(t.at[0], t.at[1]), [c, d] = m2(t.at[2], t.at[3]), hot = this.attack?.t === t || this.war?.t === t, k = GANGS[this.owner(t)].c; x.globalAlpha = hot ? .35 + .25 * Math.sin(G.t * 7) : .32; x.fillStyle = hot ? '#ff3344' : k; x.fillRect(a - ox, b - oz, c - a, d - b); x.globalAlpha = .9; x.strokeStyle = k; x.lineWidth = 1.5; x.strokeRect(a - ox + 1, b - oz + 1, c - a - 2, d - b - 2); } x.globalAlpha = 1;
  },
  radar(x, T, edge) {
    if (save.gangs.stash >= 10) edge(this.safe.x, this.safe.z, 11, '#4fd05a', '$'); if (this.attack) { const a = this.attack.t.at; edge((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, 13, '#ff3344', '!'); }
    for (const m of this.mem) { const war = m.role === 'war' || m.role === 'squad'; if (war) { edge(m.pos.x, m.pos.z, m.boss ? 10 : 6, m.d.c, m.boss ? '!' : ''); continue; } const [a, b] = T(m.pos.x, m.pos.z); x.fillStyle = m.d.c; x.strokeStyle = this.hostile(m) ? '#ff2030' : '#071420'; x.lineWidth = this.hostile(m) ? 4 : 2; x.beginPath(); x.arc(a, b, 6, 0, TAU); x.fill(); x.stroke(); }
  },
  map(put) {
    put(this.safe.x, this.safe.z, '#4fd05a', '$'); const n = this.taken().length, all = TURF.filter(t => t.gang !== HOME_GANG).length;
    $('turfs').replaceChildren(...Object.entries(GANGS).map(([k, d]) => { const e = document.createElement('span'), i = document.createElement('i'); i.style.background = d.c; e.append(i, d.name.replace('The ', '')); if (!TURF.some(t => this.owner(t) === k)) e.className = 'out'; return e; })); return `, ${n} of ${all} turfs taken, ${money(save.gangs.stash)} rent waiting`;
  },
};
