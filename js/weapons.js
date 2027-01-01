// ---------------------------------------------------------------------------
// weapons.js: Vinnie's weapons. Models, shooting, pickups, the shop and the wheel.
// To add a weapon, add an entry to WEAPONS, a model to ARM_GEO, and a price.
// ---------------------------------------------------------------------------
// dmg is per hit (a bite does 40). rate = seconds between shots. auto = keeps firing while held.
// len = where the muzzle is, along +z from the grip. pack = shots in one pickup or one purchase.
const WEAPONS = {
  teeth: { name: 'Teeth', about: 'Always loaded.' },
  blade: { name: 'Swordfish', about: 'He is asleep. Do not wake him.', dmg: 65, rate: .5, range: 8.5, price: 300 },
  pistol: { name: 'Pistol Shrimp', about: 'Small, loud, never misses a chance to snap.', dmg: 20, rate: .24, spd: 170, range: 120, spread: .006, pack: 40, max: 200, price: 400, refill: 60, len: .95, kick: .1 },
  shotgun: { name: 'Sea-Off Shotgun', about: 'Fires a whole sea urchin. Get close.', dmg: 11, n: 9, rate: .85, spd: 140, range: 48, spread: .075, pack: 16, max: 80, price: 900, refill: 100, len: 1.5, kick: .35 },
  smg: { name: 'Eel-47', about: 'Hold to zap. The shock jumps to whoever is close by.', dmg: 9, rate: .09, auto: 1, range: 62, spread: .02, pack: 120, max: 600, price: 1800, refill: 150, len: 1.75, kick: .05 },
  harpoon: { name: 'A.P.D. Harpoon', about: 'Police issue. Hits hard and reels them in.', dmg: 80, rate: 1.15, spd: 135, range: 170, spread: 0, pack: 8, max: 40, price: 1400, refill: 120, len: 1.9, kick: .25 },
  grenade: { name: 'Puffer Bomb', about: 'Throw it, then swim. He gets big when he is upset.', dmg: 130, blast: 13, rate: .9, spd: 40, range: 45, spread: 0, pack: 4, max: 20, price: 500, refill: 200, len: .9, kick: .1 },
  rocket: { name: 'Rocket Lobster', about: 'Follows whatever you aimed at. Boiled on arrival.', dmg: 240, blast: 16, rate: 1.7, spd: 78, range: 300, spread: 0, pack: 3, max: 12, price: 4000, refill: 450, len: 1.7, kick: .5 },
};
const SLOTS = Object.keys(WEAPONS);

const ARM_GEO = {
  blade: () => merge([loft([[-1.5, .04, .06], [-1.1, .1, .16], [-.5, .19, .27], [.1, .2, .24], [.45, .1, .11, .02], [.6, .06, .035, .03], [2.7, .012, .01, .04]], 40, 16, (z, a) => z > .5 ? col('#dfe9f2') : a > 1.8 ? col('#cfe0ee') : col('#2459b8')), fin([-.25, 0, .3, 0, .02, .5, -.12, .6, -.15, .2], .04, 'yz', '#2459b8', mat(0, .2, -.3)), fin([.12, 0, -.35, .55, -.2, 0, -.35, -.55], .04, 'yz', '#2459b8', mat(0, 0, -1.45)), ...[-1, 1].flatMap(s => [ball(.055, WHITE, mat(s * .16, .08, .2), 8), box(.02, .025, .11, BLACK, mat(s * .2, .08, .2))])]),
  pistol: () => {
    const o = col('#ff7a3d'), p = col('#ff4f8f'), c = col('#ffd2a0'), g = [loft([[-.7, .05, .07, -.06], [-.4, .13, .15], [.05, .16, .18], [.3, .09, .1, .02]], 18, 12, z => Math.floor(z * 9) % 2 ? o : p)];
    g.push(loft([[.15, .07, .08, .05], [.4, .2, .22, .06], [.7, .18, .19, .06], [.95, .05, .06, .1]], 14, 12, z => z > .75 ? c : p), loft([[.45, .06, .05, -.14], [.7, .09, .07, -.16], [.98, .03, .02, -.05]], 8, 8, () => c), box(.11, .42, .17, '#7a3b1e', mat(0, -.3, -.18, .3)));
    for (const s of [-1, 1]) g.push(ball(.05, BLACK, mat(s * .11, .17, .2), 6), cyl(.008, .012, .8, 4, p, mat(s * .1, .3, -.05, -1.1, 0, s * .3)), box(.03, .16, .03, o, mat(s * .1, -.18, .05, .3))); return merge(g);
  },
  shotgun: () => {
    const g = [box(.16, .22, .75, '#7a4a28', mat(0, -.1, -.55, .16)), box(.2, .16, .5, '#8f5a32', mat(0, -.12, .55))]; for (const s of [-1, 1]) g.push(cyl(.09, .09, 1.7, 10, '#59636d', mat(s * .1, .03, .65, Math.PI / 2)), cyl(.065, .065, .02, 10, BLACK, mat(s * .1, .03, 1.505, Math.PI / 2)));
    g.push(ball(.26, '#3d1f5c', mat(0, .08, -.05), 10)); for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 17, r = Math.sqrt(1 - y * y), a = i * 2.4, d = V(Math.cos(a) * r, y, Math.sin(a) * r), m = new THREE.Matrix4().compose(d.clone().multiplyScalar(.36).add(V(0, .08, -.05)), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1)); g.push(cyl(.002, .028, .34, 4, i % 3 ? '#8a4fd0' : '#c79bff', m)); } return merge(g);
  },
  smg: () => {
    const y = col('#ffe14d').multiplyScalar(1.7), e = col('#2f8f5b'), d = col('#1d5c43'); const g = [loft([[-.95, .03, .08, -.1], [-.5, .09, .13, -.02], [.1, .13, .16], [.9, .11, .12, .03], [1.35, .14, .14, .05], [1.65, .09, .08, .05]], 44, 14, (z, a) => a > .95 && a < 1.35 && Math.floor(z * 6 + 20) % 2 ? y : a > 2 ? d : e)];
    g.push(fin([-.8, 0, 1.1, 0, .9, .16, -.4, .14], .02, 'yz', d, mat(0, .13, 0)), box(.13, .22, .62, '#8a4a22', mat(0, -.12, -.85, .14)), box(.13, .14, .45, '#8a4a22', mat(0, -.16, .85)), box(.1, .36, .15, '#5a2f18', mat(0, -.3, -.2, .3))); for (let i = 0; i < 5; i++) g.push(box(.09, .15, .2, '#2b3138', mat(0, -.24 - i * .1, .28 + i * i * .022, -.12 - i * .1))); for (const s of [-1, 1]) g.push(ball(.045, y, mat(s * .12, .12, 1.42), 6)); return merge(g);
  },
  harpoon: () => merge([cyl(.075, .09, 1.7, 9, '#59636d', mat(0, 0, .5, Math.PI / 2)), box(.14, .22, .8, '#1b2c55', mat(0, -.1, -.45, .12)), box(.1, .34, .15, '#0b1020', mat(0, -.28, -.05, .3)), cyl(.17, .17, .18, 12, '#ffb52e', mat(0, -.2, .45, 0, 0, Math.PI / 2)), box(.8, .05, .08, '#2b3138', mat(0, .04, 1.1)), cyl(.03, .03, 1, 6, '#aab7bf', mat(0, .05, 1.5, Math.PI / 2)), cyl(0, .11, .34, 4, '#f2f7f8', mat(0, .05, 2.05, Math.PI / 2)), box(.05, .07, .25, col('#4f8dff').multiplyScalar(2), mat(0, .14, 0))]),
  grenade: () => {
    const g = [paint(new THREE.SphereGeometry(.42, 18, 12), (x, y, z) => y < -.08 ? col('#fff3cf') : Math.sin(x * 19) * Math.sin(z * 19 + 1) > .45 ? col('#8a5a1e') : col('#ffc12e'))]; for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.4, d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > .8) continue; g.push(cyl(.002, .025, .14, 4, '#fff3cf', new THREE.Matrix4().compose(d.clone().multiplyScalar(.47), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1)))); }
    for (const s of [-1, 1]) g.push(ball(.11, WHITE, mat(s * .2, .14, .34), 8), ball(.06, BLACK, mat(s * .22, .15, .43), 6), fin([0, .12, s * .28, .1, s * .3, -.12, 0, -.1], .03, 'xz', '#ff9a2e', mat(s * .38, 0, 0, 0, 0, s * .3))); g.push(paint(new THREE.TorusGeometry(.08, .03, 6, 12), '#d9705f', mat(0, -.04, .43)), fin([0, 0, -.25, .18, -.25, -.18], .03, 'yz', '#ff9a2e', mat(0, 0, -.38))); return merge(g);
  },
  rocket: () => { const g = [cyl(.27, .27, 2.1, 14, '#3f5f52', mat(0, 0, .3, Math.PI / 2)), cyl(.34, .27, .3, 14, '#2b3f38', mat(0, 0, 1.4, Math.PI / 2)), cyl(.27, .38, .35, 14, '#2b3f38', mat(0, 0, -.85, Math.PI / 2)), cyl(.275, .275, .14, 14, '#ffd23d', mat(0, 0, .75, Math.PI / 2)), box(.1, .36, .15, '#22302b', mat(0, -.4, .1, .3)), box(.06, .2, .3, '#22302b', mat(0, .34, .3))]; g.push(lobsterGeo().applyMatrix4(mat(0, 0, 1.1, 0, 0, 0, .8))); return merge(g); },
};
function lobsterGeo() {
  const r = col('#e8402a'), d = col('#a82416'), g = [loft([[-1, .16, .05, -.05], [-.75, .12, .1], [-.2, .19, .18], [.35, .21, .2], [.65, .06, .07]], 24, 12, z => Math.floor(z * 8 + 20) % 2 && z < .1 ? d : r)];
  for (const s of [-1, 1]) { g.push(cyl(.045, .05, .45, 6, r, mat(s * .2, 0, .72, Math.PI / 2, 0, -s * .25)), loft([[0, .05, .05], [.16, .13, .08], [.34, .1, .06], [.5, .02, .02]], 10, 8, () => r).applyMatrix4(mat(s * .26, 0, .88, 0, -s * .1)), ball(.045, BLACK, mat(s * .09, .16, .55), 6), fin([0, .1, s * .3, -.02, s * .24, -.24, 0, -.16], .04, 'xz', d, mat(s * .04, -.03, -.98))); for (let i = 0; i < 3; i++) g.push(box(.26, .025, .03, d, mat(s * .28, -.1, .3 - i * .2, 0, s * .3, -s * .5))); }
  return merge(g);
}
// the shop: a nautilus shell the size of a house
function nautilusGeo() {
  const g = [], a = col('#fff1dc'), b = col('#d9653b'), N = 60; for (let i = 0; i < N; i++) { const u = i / N, t = u * TAU * 2.1, R = 1.1 * Math.exp(u * 2.05), r = R * .56; g.push(paint(new THREE.SphereGeometry(r, 18, 12), () => i % 6 < 3 && u < .82 ? b : a, mat(Math.sin(t) * R * .9, 1 - Math.cos(t) * R * .9, 0, 0, 0, 0, 1, 1, .8))); }
  return merge(g);
}

const _w1 = V(), _w2 = V(), _w3 = V(), _w4 = V(), _w5 = V(), _wq = new THREE.Quaternion(), _wm = new THREE.Matrix4(), _wz = V(0, 0, 1);
const SHOPS = [[-84, 27, 84], [252, 27, -84], [0, 27, 336], [-336, 27, -252]];

const Arms = {
  cur: 'teeth', ammo: {}, cd: 0, held: false, swing: 0, kick: 0, aimT: 0, lock: null, pick: [], shots: [], arcs: [], geo: {}, icon: {}, wheel: null, hinted: 0,
  get w() { return WEAPONS[this.cur]; }, get gun() { return this.cur !== 'teeth'; }, has(id) { return id in this.ammo; },

  init() {
    for (const id in ARM_GEO) this.geo[id] = ARM_GEO[id](); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.hold = new THREE.Mesh(this.geo.pistol, this.mat); this.hold.position.set(-1.12, -.42, .95); this.hold.visible = false; this.hold.frustumCulled = false; hero.group.add(this.hold);
    // one instanced mesh per kind of shot
    const glowMat = c => { const m = new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(2.2) }); return m; };
    const inst = (g, m, n) => { const M = new THREE.InstancedMesh(g, m, n); M.frustumCulled = false; for (let i = 0; i < n; i++) M.setMatrixAt(i, _hide); G.scene.add(M); return M; };
    const long = (r, l) => new THREE.CylinderGeometry(r, r * .3, l, 6).rotateX(Math.PI / 2);
    this.mesh = { pistol: inst(long(.13, 2.2), glowMat('#ffb36b'), 40), shotgun: inst(long(.09, 1), glowMat('#b77bff'), 80), harpoon: inst(harpoonGeo(), this.mat, 12), grenade: inst(this.geo.grenade, this.mat, 12), rocket: inst(lobsterGeo().scale(1.5, 1.5, 1.5), this.mat, 12) };
    const seg = this.segs = 90, lg = this.lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seg * 18), 3)); const lm = new THREE.MeshBasicMaterial({ color: col('#fff27a').multiplyScalar(2), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); lm.defines = { GLOW: 1 }; const L = new THREE.Mesh(lg, lm); L.frustumCulled = false; G.scene.add(L);
    const ng = nautilusGeo(), sg = new THREE.TorusGeometry(10.5, .22, 6, 48).rotateX(Math.PI / 2), sm = glowMat('#ff8a3d');
    this.shops = SHOPS.map(([x, y, z]) => { const p = V(x, y, z), m = new THREE.Group(); m.add(new THREE.Mesh(ng, this.mat), new THREE.Mesh(sg, sm)); m.position.copy(p); m.add(...this.signs()); G.scene.add(m); return { p, m }; });
    // a few weapons lie about in the wild and come back after a while
    for (const [id, x, y, z] of [['pistol', -84, 9, 72], ['blade', 0, 0, -600], ['shotgun', 610, 0, -430], ['smg', 470, 0, 440], ['harpoon', -210, 0, 172], ['grenade', -40, 0, 560], ['rocket', -42, 162, -34], ['pistol', 300, 0, 210], ['grenade', 540, 0, 130], ['shotgun', -610, 0, 470], ['smg', -560, 0, -560]]) { const p = V(x, Math.max(y, groundAt(x, z) + 4), z); collide(p, 2); this.place(id, p, WEAPONS[id].pack || 0, 0); }
    this.photos(); this.load(); this.buildUI();
  },
  signs() {
    if (!this.signMat) {
      const c = document.createElement('canvas'); c.width = 1536; c.height = 240;
      const x = c.getContext('2d');
      x.fillStyle = '#102331'; x.fillRect(0, 0, c.width, c.height);
      x.lineWidth = 6; x.strokeStyle = '#e69556'; x.strokeRect(10, 10, 1516, 220);
      const label = 'AMMU-NAUTILUS';
      x.font = '900 168px "Barlow Condensed",sans-serif';
      x.letterSpacing = '5px';
      const bounds = x.measureText(label);
      x.translate(768, 120);
      const scale = Math.min(1400 / bounds.width, 148 / (bounds.actualBoundingBoxAscent + bounds.actualBoundingBoxDescent));
      x.scale(scale, scale);
      x.fillStyle = '#fff1d2'; x.shadowColor = '#ff762e'; x.shadowBlur = 14;
      x.fillText(label, -bounds.width / 2, (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      this.signMat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    }
    const m = this.signMat, g = new THREE.PlaneGeometry(19, 3);
    return [0, 1, 2, 3].map(i => { const s = new THREE.Mesh(g, m), a = i * Math.PI / 2; s.rotation.y = a; s.position.set(Math.sin(a) * 10.7, -6.6, Math.cos(a) * 10.7); return s; });
  },
  // take a picture of each model for the menus
  photos() {
    const W2 = 256, H2 = 128, rt = new THREE.WebGLRenderTarget(W2, H2, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-2, 2, 1, -1, .1, 20), px = new Uint8Array(W2 * H2 * 4); const sun = new THREE.DirectionalLight('#fff', 3); sun.position.set(-5, 6, 3); sc.add(sun, new THREE.HemisphereLight('#fff', '#8ab', 2.4)); const jaw = merge([sharkJaw(), sharkJaw().applyMatrix4(mat(0, .5, 0, 0, 0, Math.PI))]); const old = renderer.getClearAlpha(), oc = renderer.getClearColor(new THREE.Color());
    for (const id of SLOTS) {
      const m = new THREE.Mesh(this.geo[id] || jaw, this.mat); sc.add(m); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V()), s = b.getSize(V()), k = Math.max(s.z / 4, s.y / 2) * 1.12; cam.left = -2 * k; cam.right = 2 * k; cam.top = k; cam.bottom = -k; cam.updateProjectionMatrix(); cam.position.set(c.x - 9, c.y + 1.6, c.z + 1.5); cam.lookAt(c);
      renderer.setRenderTarget(rt); renderer.setClearColor('#000', 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, px); sc.remove(m);
      const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const x = cv.getContext('2d'), im = x.createImageData(W2, H2); for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const a = ((H2 - 1 - j) * W2 + i) * 4, o = (j * W2 + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = 255 * Math.pow(px[a + q] / 255, 1 / 2.2); im.data[o + 3] = px[a + 3]; } x.putImageData(im, 0, 0); this.icon[id] = cv.toDataURL();
    }
    renderer.setRenderTarget(null); renderer.setClearColor(oc, old); rt.dispose();
  },
  model(id) { return new THREE.Mesh(this.geo[id], this.mat); },

  // --- what Vinnie owns ------------------------------------------------------------
  load() { const s = save.arms || {}; this.ammo = { teeth: 0 }; for (const id of SLOTS) if (s.ammo && Number.isFinite(s.ammo[id])) this.ammo[id] = clamp(s.ammo[id], 0, WEAPONS[id].max || 0); this.cur = this.has(s.cur) ? s.cur : 'teeth'; this.keep(); },
  keep() { save.arms = { ammo: this.ammo, cur: this.cur }; },
  reset() { save.arms = null; this.load(); this.show(); },
  give(id, n, quiet) { // returns false when there is no room for it
    const w = WEAPONS[id], had = this.has(id); if (had && (!w.max || this.ammo[id] >= w.max)) return false; const empty = had && !this.ammo[id];
    this.ammo[id] = Math.min((this.ammo[id] || 0) + n, w.max || 0); if (!had && !this.held || empty && this.cur === 'teeth') this.select(id); this.keep(); this.show();
    if (!quiet) ui.note(had ? `${w.name} +${n}` : w.name, had ? '' : w.about);
    if (!had && Object.keys(this.ammo).length === 2) ui.phone('Cousin Hammer', TOUCH ? 'Now you are dressed. The red button fires. Tap Weapon to swap, back round to your teeth.' : 'Now you are dressed. Click to use it, F still bites. Hold Tab for the weapon wheel, or use the number keys.'); return true;
  },
  select(id) { if (!this.has(id) || id === this.cur) return; this.cur = id; this.lock = null; this.cd = Math.max(this.cd, .15); this.keep(); Sound.noise(1500, 3, .07, .25); this.show(); },
  cycle(d) { let i = SLOTS.indexOf(this.cur); do i = (i + d + SLOTS.length) % SLOTS.length; while (!this.has(SLOTS[i]) || WEAPONS[SLOTS[i]].max && !this.ammo[SLOTS[i]]); this.select(SLOTS[i]); },
  slot(n) { const id = SLOTS[n - 1]; if (this.has(id)) this.select(id); },
  down(netted) { this.trigger(false); this.closeWheel(); if (netted) { let had = 0; for (const id in this.ammo) { had += this.ammo[id]; this.ammo[id] = Math.ceil(this.ammo[id] / 2); } this.keep(); if (had) setTimeout(() => ui.note('Half your ammo is evidence now', 'The A.P.D. keeps what it takes'), 4200); } this.show(); },

  // --- pulling the trigger ------------------------------------------------------------
  trigger(on) { if (!on) { this.held = false; return; } if (this.wheel !== null) return; if (!this.gun) { doBite(); return; } this.held = true; this.pull = true; },
  // everything the player's weapons can hit: [position, radius, kind, object]
  *targets() {
    for (const c of cits) if (c.on) yield [c.pos, 1.25, 'cit', c]; for (const c of cops) yield [c.pos, c.d.r + .3, 'cop', c]; for (const v of cars) if (v !== P.veh && !v.sink && v.ai !== 'pool') yield [v.pos, v.d.r, 'car', v];
    for (const n of War.targets()) yield [n.pos, n.r, 'navy', n]; if (typeof Gangs !== 'undefined') for (const m of Gangs.targets()) yield [m.pos, m.r, 'gang', m]; for (const a of Deep.targets()) yield [a.pos, a.r, 'deep', a]; for (const a of Beasts.targets()) yield [a.pos, a.r, 'beast', a];
  },
  // Find what the crosshair is on. Close to a target it snaps, more so on a touch screen.
  aim(from, out) {
    const w = this.w, o = G.cam.pos, d = camera.getWorldDirection(_w4); let best = null, bs = TOUCH ? .17 : .055; const min = o.distanceTo(P.pos) - 1;
    for (const t of this.targets()) { if (t[3].ally || t[3].sailor) continue; _w1.copy(t[0]).sub(o); const l = _w1.length(); if (l < min || t[0].distanceTo(P.pos) > w.range) continue; const a = Math.max(0, Math.acos(clamp(_w1.dot(d) / l, -1, 1)) - t[1] / l * .8) + (t[2] === 'cit' ? .012 : t[2] === 'car' ? .02 : 0); if (a < bs && segHit(from, t[0]) >= 1) { bs = a; best = t; } }
    this.lock = best; if (!out) return;
    if (best) { out.copy(best[0]); if (w.spd && best[3].vel) out.addScaledVector(best[3].vel, out.distanceTo(from) / w.spd); }
    else { _w2.copy(o).addScaledVector(d, 260); const k = segHit(o, _w2); out.copy(o).addScaledVector(d, Math.max(260 * Math.min(k, 1), min + 8)); }
    return out.sub(from).normalize();
  },
  fire() {
    const w = this.w, id = this.cur; if (this.cd > 0) return;
    if (id === 'blade') { this.cd = w.rate; this.swing = 1; Sound.noise(900, 1.5, .2, .4, 'bandpass', 2600); this.slash(w); return; }
    if (this.ammo[id] <= 0) { this.cd = .3; this.held = false; Sound.tone(300, 200, .05, 'square', .12); ui.noteOnce('dry', 'Out of ammo', 'Buy more at an Ammu-Nautilus, marked A on your map'); this.cycle(-1); return; }
    this.cd = w.rate; this.ammo[id]--; this.aimT = 1; this.kick = 1; const from = this.muzzle(_w3); if (segHit(P.pos, from) < 1) from.copy(P.pos); const dir = this.aim(from, _w5); if (!P.veh && P.vel.length() < 6) { P.yaw = Math.atan2(dir.x, dir.z); P.pitch = clamp(Math.asin(dir.y), -1.2, 1.2); }
    this.shoot(id, from, dir, this.lock); G.shake = Math.max(G.shake, w.kick); if (id === 'rocket' || id === 'shotgun') P.vel.addScaledVector(dir, id === 'rocket' ? -9 : -6);
    if (id !== 'grenade' && G.t > (this.scareT || 0)) { this.scareT = G.t + .8; scareAt(P.pos, 34, 5); } this.show();
  },
  muzzle(out) { if (P.veh) return out.copy(P.pos).addScaledVector(P.fwd, P.veh.d.l * .6).add(_w1.set(0, 1.8, 0)); return out.set(-1.12, -.42, 1 + (this.w.len || 0)).applyQuaternion(hero.group.quaternion).add(P.pos); },
  shoot(id, from, dir, lock) {
    const w = WEAPONS[id], S = Sound, rs = w.spread; FX.flash(from, id === 'rocket' ? 5 : 2.4, id === 'smg' ? [1, 1, .4] : id === 'shotgun' ? [.8, .5, 1] : [1, .75, .4], .09); FX.bubbles(from, id === 'smg' ? 1 : 5, 3, .22);
    if (id === 'smg') { S.tone(rnd(1500, 1900), 260, .07, 'sawtooth', .1); S.noise(3800, 1.5, .06, .3); this.zap(from, dir, w); return; }
    if (id === 'pistol') { S.noise(2600, 1, .1, .7, 'bandpass', 600); S.tone(900, 90, .09, 'square', .22); } else if (id === 'shotgun') { S.noise(900, .6, .4, 1, 'lowpass', 120); S.tone(170, 45, .22, 'triangle', .5); } else if (id === 'harpoon') S.harpoon(); else if (id === 'grenade') S.tone(260, 520, .16, 'sine', .25); else { S.noise(500, .8, .8, .9, 'bandpass', 1600); S.tone(120, 300, .5, 'sawtooth', .15); }
    for (let i = 0; i < (w.n || 1); i++) { if (this.shots.length > 130) break; const v = dir.clone(); if (rs) { v.x += rnd(-rs, rs); v.y += rnd(-rs, rs); v.z += rnd(-rs, rs); v.normalize(); } v.multiplyScalar(w.spd); if (id === 'grenade') { v.y += 5; v.addScaledVector(P.vel, .5); } this.shots.push({ id, w, p: from.clone(), v, t: id === 'grenade' ? 1.7 : w.range / w.spd, age: 0, lock: id === 'rocket' ? lock : null }); }
  },
  // first thing on a straight line. Returns [target, how far along 0..1], or null.
  sweep(a, b, pad = 0, skip) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l2 = dx * dx + dy * dy + dz * dz || 1e-6; let best = null, bu = 2;
    for (const t of this.targets()) { if (skip && skip.includes(t[3]) || t[3].ally) continue; const px = t[0].x - a.x, py = t[0].y - a.y, pz = t[0].z - a.z, u = clamp((px * dx + py * dy + pz * dz) / l2, 0, 1); if (u >= bu) continue; const x = px - dx * u, y = py - dy * u, z = pz - dz * u, r = t[1] + pad; if (x * x + y * y + z * z < r * r) { bu = u; best = t; } }
    return best && [best, bu];
  },
  slash(w) {
    const f = _w4.copy(P.fwd), hit = []; for (const t of this.targets()) { if (t[3].ally) continue; _w1.copy(t[0]).sub(P.pos); const l = _w1.length() - t[1]; if (l < w.range && (_w1.normalize().dot(f) > .35 || l < 1.5) && segHit(P.pos, t[0]) >= 1) hit.push([l, t]); }
    hit.sort((p, q) => p[0] - q[0]); if (hit[0]) P.vel.addScaledVector(_w1.copy(hit[0][1][0]).sub(P.pos).normalize(), 12); else P.vel.addScaledVector(f, 7);
    hit.slice(0, 3).forEach(([, t], i) => { if (!i) ui.pop('SLICE', t[0].clone()); this.hit(t, w.dmg, t[0].clone(), f); }); if (hit.length) { Sound.hit(); G.shake = Math.max(G.shake, .25); }
  },
  zap(from, dir, w) { // the eel's shock is instant, and jumps to two more
    const s = w.spread, a = from.clone(), b = _w1.copy(dir).add(_w2.set(rnd(-s, s), rnd(-s, s), rnd(-s, s))).normalize().multiplyScalar(w.range).add(from).clone(), wall = Math.min(segHit(a, b), 1), h = this.sweep(a, b, .4);
    if (!h || h[1] > wall) { b.lerpVectors(a, b, wall * (wall < 1 ? 1 : .5)); this.arc(a, b); if (wall < 1) FX.flash(b, 1.6, [1, 1, .5], .1); return; }
    let t = h[0], p = a; const done = []; for (let k = 0; k < 3 && t; k++) { const q = t[0].clone(); this.arc(p, q); FX.flash(q, 2.6, [1, 1, .4], .1); done.push(t[3]); this.hit(t, w.dmg * (k ? .6 : 1), q, dir); p = q; let n = null, nd = 13; for (const o of this.targets()) { if (done.includes(o[3]) || o[3].ally || o[2] === 'car') continue; const d = o[0].distanceTo(q); if (d < nd && segHit(q, o[0]) >= 1) { nd = d; n = o; } } t = n; }
  },
  arc(a, b) { if (this.arcs.length > 14) this.arcs.shift(); this.arcs.push({ a: a.clone(), b: b.clone(), t: .09 }); },

  // --- what a hit does ---------------------------------------------------------------------
  hit(t, dmg, at, dir) {
    const [, , kind, o] = t; this.markT = .12; FX.bubbles(at, 5, 4, .25);
    if (kind === 'cit') { if (!o.on) return; chompCit(o, false); scareAt(at, 30, 6); crime(.95, 'Shooting a resident'); }
    else if (kind === 'cop') { if (cops.includes(o)) hurtCop(o, dmg, true); }
    else if (kind === 'car') { if (o.sink) return; if (o.ai === 'traffic') o.panic = 6; if (dir) o.vel.addScaledVector(dir, dmg * .08); damageCar(o, dmg * .8, true); if (!o.sink) crime(dmg * .008, 'Shooting up traffic'); }
    else if (kind === 'gang') Gangs.hurt(o, dmg, at);
    else if (kind === 'deep') Deep.hurt(o, dmg, at);
    else if (kind === 'beast') Beasts.hurt(o, dmg, at);
    else if (o.sailor) { const i = War.swim.indexOf(o); if (i >= 0) { War.swim.splice(i, 1); G.scene.remove(o.m); FX.bubbles(at, 24, 6, .4); } }
    else { const part = o.f && o.off ? o : null, f = o.f || o, k = part || f; k.wear = (k.wear || 0) + dmg / 40; const n = Math.floor(k.wear + .01); if (n > 0) { k.wear -= n; War.hit(f, n, part); } else FX.flash(at, 1.8, [1, .8, .4], .12); } // the navy counts damage in bites
  },
  blast(p, r, dmg) {
    War.bang(p, r); const L = [...this.targets()].map(t => [t, t[0].distanceTo(p) - t[1] * .6]).filter(q => q[1] < r); for (const [t, d] of L) { if (t[3].ally) continue; const k = 1 - clamp(d / r, 0, 1) * .65; if (t[3].vel) t[3].vel.addScaledVector(_w1.copy(t[0]).sub(p).normalize(), 22 * k); this.hit(t, dmg * k, t[0].clone(), null); }
    const d = p.distanceTo(P.pos); if (d < r) { hurtRide(dmg * .22 * (1 - d / r * .7), 'blast'); P.vel.addScaledVector(_w1.copy(P.pos).sub(p).normalize(), 24 * (1 - d / r)); } scareAt(p, 50, 6);
  },

  // --- every frame ----------------------------------------------------------------------------
  update(dt) {
    this.cd -= dt; this.swing = Math.max(0, this.swing - dt * 3.2); this.kick = damp(this.kick, 0, 9, dt); this.aimT -= dt; this.markT = (this.markT || 0) - dt; const play = G.mode === 'play';
    if (play && this.gun) { this.look = (this.look || 0) - dt; if (this.look < 0 && this.cur !== 'blade') { this.look = .08; this.aim(this.muzzle(_w3)); } if (this.pull || this.held && this.w.auto) { if (this.cd <= 0) { this.pull = false; this.fire(); } else if (this.cd > .25) this.pull = false; } } else this.pull = false;
    this.pose(); this.fly(dt); this.pickups(dt); for (const s of this.shops) { s.m.position.y = s.p.y + Math.sin(G.t * .8 + s.p.x) * .5; s.m.children[0].rotation.y = .78 + Math.sin(G.t * .3) * .3; // the spiral can be seen from every street
      s.m.visible = near(s.p, G.cam.pos, 420); }
    if (play && this.atShop() && !Market.dealing()) ui.phoneOnce('ammu', 'Cousin Hammer', 'Ammu-Nautilus! If it is legal, they do not sell it.');
  },
  pose() { // hang the weapon by the right fin and point it where Vinnie aims
    const m = this.hold, id = this.cur; m.visible = this.gun; if (!m.visible) return; if (m.geometry !== this.geo[id]) m.geometry = this.geo[id]; const thrown = id === 'grenade' && this.cd > .25; m.scale.setScalar(thrown ? .001 : id === 'grenade' ? .9 : 1.15);
    m.position.set(-1.12, -.42, .95 - this.kick * .3); if (id === 'blade') { const s = Math.sin(this.swing * Math.PI); m.rotation.set(-s * .3, s * 1.9 - .15, 0); m.position.z += s * .9; return; }
    camera.getWorldDirection(_w1); _wq.copy(hero.group.quaternion).invert(); _w1.applyQuaternion(_wq); if (_w1.z < .1) _w1.set(_w1.x, _w1.y, .1).normalize(); _wq.setFromUnitVectors(_wz, _w1); m.quaternion.slerp(_wq, .35); m.rotateX(-this.kick * .25);
  },
  fly(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], w = s.w; s.t -= dt; s.age += dt; let end = s.t <= 0, boom = end && w.blast;
      if (s.id === 'grenade') { s.v.multiplyScalar(Math.exp(-.9 * dt)); s.v.y -= 9 * dt; }
      if (s.id === 'rocket') { const o = s.lock && s.lock[3]; if (o && !(o.dead || o.sink || o.on === false || o.hp <= 0)) { _w2.copy(s.v).normalize(); _w1.copy(s.lock[0]).sub(s.p).normalize(); const a = Math.acos(clamp(_w2.dot(_w1), -1, 1)); if (a > .01) _w2.lerp(_w1, Math.min(1, 2.4 * dt / a)).normalize(); s.v.copy(_w2).multiplyScalar(w.spd); } FX.bubbles(s.p, 2, 1.5, .4); if (rnd() < .6) FX.flash(s.p, 2, [1, .5, .2], .2); }
      const n = _w3.copy(s.p).addScaledVector(s.v, dt); if (s.p.y < SURF && n.y >= SURF) { FX.bubbles(n, 8, 4, .3); if (w.blast) { n.y = SURF - .5; boom = true; } end = true; } // nothing Vinnie fires can leave the water. He has to
      const wall = segHit(s.p, n), h = this.sweep(s.p, n, s.id === 'shotgun' ? .35 : s.id === 'grenade' ? .4 : .2);
      if (h && h[1] <= wall) { n.lerpVectors(s.p, n, h[1]); end = true; if (w.blast) boom = true; else { if (s.id === 'harpoon' && h[0][3].vel) { h[0][3].vel.addScaledVector(_w1.copy(P.pos).sub(h[0][0]).normalize(), 34); Sound.hit(); } this.hit(h[0], w.dmg, n.clone(), _w2.copy(s.v).normalize()); } }
      else if (wall < 1) { if (s.id === 'grenade') { n.copy(s.p); collide(n, .7); s.v.multiplyScalar(-.35); s.v.y = Math.abs(s.v.y) * .6 + 2; } else { end = true; n.lerpVectors(s.p, n, wall); if (w.blast) boom = true; else if (rnd() < .6) { FX.bubbles(n, 3, 2, .2); FX.flash(n, 1.2, [1, .8, .5], .1); } } }
      s.p.copy(n); if (end || boom) { this.shots.splice(i, 1); if (boom) this.blast(s.p.clone(), w.blast, w.dmg); }
    }
    for (const id in this.mesh) { const M = this.mesh[id]; let k = 0; for (const s of this.shots) if (s.id === id && k < M.count) { const z = id === 'grenade' ? 1 + smooth(.8, 1.7, s.age) * 2.2 + Math.sin(s.age * 30) * .06 : 1; _wq.setFromUnitVectors(_wz, _w1.copy(s.v).normalize()); M.setMatrixAt(k++, _wm.compose(s.p, _wq, _w2.setScalar(z))); } for (let j = k; j < (M.used || 0); j++) M.setMatrixAt(j, _hide); if (k || M.used) M.instanceMatrix.needsUpdate = true; M.used = k; }
    // lightning: jagged ribbons that face the camera
    const A = this.lg.attributes.position.array; let q = 0; const N = 6; for (let i = this.arcs.length - 1; i >= 0; i--) { const c = this.arcs[i]; c.t -= dt; if (c.t < 0) { this.arcs.splice(i, 1); continue; } const L = c.a.distanceTo(c.b), side = _w1.copy(c.b).sub(c.a).cross(_w2.copy(G.cam.pos).sub(c.a)).normalize().clone(), j = Math.min(L * .05, 1.1); let p = c.a.clone(); for (let k = 1; k <= N; k++) { const e = c.a.clone().lerp(c.b, k / N); if (k < N) e.add(_w3.set(rnd(-j, j), rnd(-j, j), rnd(-j, j))); const o = side.clone().multiplyScalar(.07 + c.t * .8); if (q + 18 <= A.length) { const P0 = p.clone().add(o), P1 = p.clone().sub(o), P2 = e.clone().add(o), P3 = e.clone().sub(o); for (const v of [P0, P1, P2, P2, P1, P3]) { A[q++] = v.x; A[q++] = v.y; A[q++] = v.z; } } p = e; } }
    this.lg.setDrawRange(0, q / 3); this.lg.attributes.position.needsUpdate = true;
  },

  // --- pickups --------------------------------------------------------------------------------------
  place(id, pos, n, t) { const m = this.model(id); m.scale.setScalar(1.7); m.position.copy(pos); G.scene.add(m); this.pick.push({ id, n, p: pos.clone(), m, t, cd: 0, wild: !t }); },
  drop(id, pos, n = WEAPONS[id].pack || 0) { if (this.pick.filter(k => !k.wild).length > 14) return; const p = pos.clone(); p.y = Math.min(p.y, SURF - 4); this.place(id, p, n, 45); },
  loot(pos, tier = 1) { if (rnd() > .3 + tier * .15) return; const id = pick([['pistol', 'pistol', 'blade', 'shotgun'], ['pistol', 'shotgun', 'smg', 'grenade'], ['smg', 'shotgun', 'grenade', 'rocket']][clamp(tier, 1, 3) - 1]); this.drop(id, pos, Math.ceil((WEAPONS[id].pack || 0) * .5)); },
  pickups(dt) {
    for (let i = this.pick.length - 1; i >= 0; i--) {
      const k = this.pick[i]; if (k.cd > 0) { k.cd -= dt; k.m.visible = k.cd <= 0; continue; } const d = k.p.distanceToSquared(P.pos); k.m.visible = d < 260 * 260; k.m.rotation.y += dt * 1.8; k.m.position.y = k.p.y + Math.sin(G.t * 2.2 + i) * .3;
      if (!k.wild) { k.t -= dt; k.p.y = Math.max(k.p.y - dt * 2, Math.min(k.p.y, groundAt(k.p.x, k.p.z) + 2)); } if (d < 9000 && rnd() < dt * 5) FX.flash(_w1.copy(k.p).add(_w2.set(rnd(-1.6, 1.6), rnd(-1.2, 1.2), rnd(-1.6, 1.6))), .8, [1, .65, .3], .6);
      if (d < 17 + (P.veh ? 14 : 0) && G.mode === 'play' && this.give(k.id, k.n)) { Sound.coin(); FX.flash(k.p, 4, [1, .7, .3], .3); if (k.wild) { k.cd = 150; k.m.visible = false; } else k.t = -1; } if (!k.wild && k.t < 0) { G.scene.remove(k.m); this.pick.splice(i, 1); }
    }
  },

  // --- the shop -----------------------------------------------------------------------------------------
  atShop() { return Market.dealing() || this.shops.some(s => near(s.p, P.pos, 15)); },
  openShop() { const dim = Market.dealing(); document.querySelector('#shop h2').textContent = dim ? DIM.name : 'Ammu-Nautilus'; if (W.stars && !dim) { ui.note('Closed', 'Come back without the police'); Sound.tone(220, 160, .2, 'square', .1); return; } P.vel.set(0, 0, 0); this.trigger(false); setMode('shop'); this.stock(); },
  stock(focus) {
    $('shopcash').textContent = money(P.cash); $('shelf').innerHTML = ''; for (const id of SLOTS) {
      const w = WEAPONS[id]; if (!w.price) continue; const own = this.has(id), full = own && (!w.max || this.ammo[id] >= w.max), cost = own ? w.refill : w.price, b = document.createElement('button'); b.className = 'gun'; b.disabled = full || P.cash < cost; b.dataset.id = id;
      b.innerHTML = `<img alt="" src="${this.icon[id]}"><b>${w.name}</b><span>${w.about}</span><i>${full ? (w.max ? 'Full' : 'Owned') : own ? `${w.pack} more, ${money(cost)}` : money(cost)}</i><small>${own && w.max ? `${this.ammo[id]} of ${w.max}` : ''}</small>`; b.onclick = () => this.buy(id); $('shelf').append(b);
    } const f = focus && $('shelf').querySelector(`[data-id="${focus}"]`); (f && !f.disabled ? f : $('closeshop')).focus({ preventScroll: true });
  },
  buy(id) { const w = WEAPONS[id], cost = this.has(id) ? w.refill : w.price; if (P.cash < cost || !this.give(id, w.pack || 0, true)) return; P.cash -= cost; Sound.coin(); store(); this.stock(id); },

  // --- the weapon wheel and the HUD ------------------------------------------------------------------------
  buildUI() {
    $('ring').innerHTML = SLOTS.map((id, i) => { const a = i / SLOTS.length * TAU; return `<div class="slot" style="left:${50 + Math.sin(a) * 39}%;top:${50 - Math.cos(a) * 39}%"><img alt="" src="${this.icon[id]}"><b></b><kbd>${i + 1}</kbd></div>`; }).join(''); this.show();
  },
  show() { const w = this.w; $('arm').classList.toggle('on', this.gun); if (this.shown !== this.cur) { this.shown = this.cur; $('armpic').src = this.icon[this.cur] || ''; $('armname').textContent = w.name; const h = $('hot'); h.textContent = this.gun ? (this.cur === 'blade' ? 'Slash' : 'Fire') : 'Bite'; } $('armn').textContent = w.max ? this.ammo[this.cur] : ''; $('armn').classList.toggle('low', !!w.max && this.ammo[this.cur] < w.pack * .25); if (this.wheel !== null) this.drawWheel(); },
  openWheel() { if (this.wheel !== null || G.mode !== 'play') return; this.trigger(false); this.wheel = SLOTS.indexOf(this.cur); this.mx = this.my = 0; G.slow = .2; $('wheel').classList.add('show'); this.drawWheel(); },
  closeWheel(use) { if (this.wheel === null) return; const id = SLOTS[this.wheel]; this.wheel = null; $('wheel').classList.remove('show'); if (G.mode === 'play') G.slow = 1; if (use) this.select(id); },
  steer(dx, dy) { this.mx += dx; this.my += dy; const l = Math.hypot(this.mx, this.my); if (l > 90) { this.mx *= 90 / l; this.my *= 90 / l; } if (l < 28) return; const i = Math.round((Math.atan2(this.mx, -this.my) + TAU) % TAU / TAU * SLOTS.length) % SLOTS.length; if (i !== this.wheel) { this.wheel = i; Sound.tone(700, 690, .03, 'square', .04); this.drawWheel(); } },
  spin(d) { this.wheel = (this.wheel + d + SLOTS.length) % SLOTS.length; this.drawWheel(); },
  drawWheel() { const id = SLOTS[this.wheel], w = WEAPONS[id], own = this.has(id); [...$('ring').children].forEach((e, i) => { const k = SLOTS[i]; e.className = `slot${this.has(k) ? ' own' : ''}${i === this.wheel ? ' at' : ''}`; e.querySelector('b').textContent = this.has(k) && WEAPONS[k].max ? this.ammo[k] : ''; }); $('wname').textContent = own ? w.name : 'Empty'; $('wabout').textContent = own ? w.about : 'Find one, or buy one at an Ammu-Nautilus'; },
  hud() { const c = $('dotc'), on = this.gun && this.cur !== 'blade'; c.className = on ? `aim${this.lock ? ' lock' : ''}${this.markT > 0 ? ' mark' : ''}` : ''; },
  radar(edge) { let s = this.shops[0]; for (const q of this.shops) if (q.p.distanceToSquared(P.pos) < s.p.distanceToSquared(P.pos)) s = q; edge(s.p.x, s.p.z, 12, '#ff9a4a', 'A'); },
};
