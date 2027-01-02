// ---------------------------------------------------------------------------
// main.js: start-up, input, camera, day and night, the loop
// ---------------------------------------------------------------------------
const TOUCH = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('touch', TOUCH);
let renderer, camera, world, sunL, hemi, glowL, copL = [], ratio = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 1.75), slowT = 0, fastT = 0;
const keys = {};

// colours of the water through the day: [hour, middle, up, down, sun, daylight]
const DAY = [[0, '#0a2550', '#1a4f86', '#040b22', '#4f7fd0', 0], [4.8, '#0d2c58', '#275e8f', '#050f28', '#5f86c8', .04], [6.3, '#8a5f86', '#ffb48a', '#26305c', '#ffb080', .5], [8, '#2a9ab0', '#a5efe6', '#0d5673', '#fff0cf', .95], [13, '#1f98b4', '#9df5f0', '#0a5575', '#ffffff', 1], [16.8, '#2b92a8', '#c9f0cf', '#114e6c', '#ffe9b8', .95], [18.4, '#a35f84', '#ffb07c', '#33285c', '#ff9a66', .6], [19.7, '#3a3a78', '#b0608f', '#120f34', '#9a6ab0', .18], [21, '#0c2854', '#1f5790', '#050c26', '#5a86d8', 0], [24, '#0a2550', '#1a4f86', '#040b22', '#4f7fd0', 0]].map(r => [r[0], ...r.slice(1, 5).map(h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }), r[5]]);
const _sky = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
function updateSky(dt) {
  if (G.mode !== 'pause') G.clock = (G.clock + dt / 34) % 24; let i = 0; while (DAY[i + 1][0] <= G.clock) i++; const a = DAY[i], b = DAY[i + 1], t = (G.clock - a[0]) / (b[0] - a[0]);
  for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) _sky[k][c] = lerp(a[k + 1][c], b[k + 1][c], t); const cam = G.cam.pos, noon = lerp(a[5], b[5], t), day = noon * Deep.sky(_sky, cam.y), local = Outer.sky(_sky, cam), lit = Rift.sky(_sky, cam, noon), above = cam.y > SURF + .3;
  const deep = above ? 1 : lerp(.3, 1, smooth(-125, 5, cam.y)); const set = (u, c, m) => { u.value.x = c[0] * m; u.value.y = c[1] * m; u.value.z = c[2] * m; };
  if (above) { const s = [lerp(.05, .62, day), lerp(.09, .84, day), lerp(.22, .93, day)], w = [_sky[1][0] * .6 + s[0] * .4, _sky[1][1] * .6 + s[1] * .4, _sky[1][2] * .6 + s[2] * .4]; set(OC.oMid, w, 1); set(OC.oUp, [s[0] * .5, s[1] * .72, s[2]], 1); set(OC.oDown, _sky[0], .8); } else { set(OC.oMid, _sky[0], deep); set(OC.oUp, _sky[1], deep); set(OC.oDown, _sky[2], deep); }
  Object.assign(OC.oT.value, { x: G.t, y: day, z: above ? 1 / 1500 : local / lerp(170, 285, deep), w: above ? 1 : 0 });
  const sa = (G.clock - 6) / 12 * Math.PI, sy = Math.max(Math.sin(sa), .12); world.sun.set(Math.cos(sa) * .7, sy, .35).normalize(); sunL.position.copy(world.sun).multiplyScalar(100); sunL.color.setRGB(..._sky[3]); sunL.intensity = (.45 + 3.4 * day) * lit; hemi.color.setRGB(..._sky[1]); hemi.groundColor.setRGB(_sky[2][0] * .9 + .1, _sky[2][1] * .9 + .1, _sky[2][2] * .9 + .12); hemi.intensity = lerp(1.35, 1.75, day) * lerp(.12, 1, lit);
  glowL.intensity = (1 - day * deep) * lerp(190, 260, lit); glowL.color.setRGB(lerp(.66, .28, lit), lerp(.72, .86, lit), lerp(.7, 1, lit)); glowL.position.copy(P.pos).addScaledVector(P.fwd, 3); glowL.position.y += 5;
  // red and blue wash from the two nearest units
  const L = W.stars ? cops.filter(c => c.type !== 'manta').sort((p, q) => p.pos.distanceToSquared(P.pos) - q.pos.distanceToSquared(P.pos)) : []; copL.forEach((l, k) => { const c = L[k]; const on = c && Math.sin(G.t * 13 + k * 3) > 0; l.intensity = on ? 130 : 0; if (c) { l.position.copy(c.pos); l.position.y += 3; l.color.set(Math.sin(G.t * 6.5 + k * 2) > 0 ? '#ff2038' : '#2458ff'); } }); Deep.lamps(copL); Market.lamps(copL);
}
function updateCamera(dt) {
  const c = G.cam, v = P.veh;
  if (G.mode === 'title') { const a = G.t * .035 + 2.2; c.pos.set(Math.sin(a) * 190 - 40, 62 + Math.sin(G.t * .1) * 12, Math.cos(a) * 190 - 40); camera.position.copy(c.pos); camera.lookAt(-42, 52, -42); c.yaw = a + Math.PI; camera.fov = 62; camera.updateProjectionMatrix(); return; }
  if (Talk.on) return Talk.camera(dt);
  c.idle += dt; const h = Math.hypot(P.vel.x, P.vel.z); // drift back behind the shark when the mouse is still
  if (c.idle > (v ? .9 : 1.6) && h > 5 && I.y > -.2) { const k = (v ? 2.1 : 1.1) * dt * Math.min(1, (c.idle - .9) * 2); c.yaw += angDiff(c.yaw, P.yaw) * k; if (!lock || TOUCH) c.pitch = lerp(c.pitch, clamp(P.pitch * .55 - .09, -.6, .5), k * .6); }
  const dist = (v ? 13 + v.d.l * .9 : 10.5) + P.spd * .055 + Gladys.back * 62; c.dist = damp(c.dist, dist, 4, dt); const f = dirOf(c.yaw, c.pitch, _a), tgt = _d.copy(P.pos); tgt.y += v ? 3 : 1.9; const side = c.side = damp(c.side || 0, Arms.gun && Arms.cur !== 'blade' && !v ? 2.1 : 0, 5, dt); tgt.x -= Math.cos(c.yaw) * side; tgt.z += Math.sin(c.yaw) * side; tgt.y += side * .35; /* over the shoulder while armed */ const want = _b.copy(tgt).addScaledVector(f, -c.dist); want.y += .8; const t = segHit(tgt, want, false); if (t < 1) want.copy(tgt).lerp(_c.copy(want), Math.max(t - .06, .12)); Deep.clip(tgt, want); want.y = Math.max(want.y, groundAt(want.x, want.z) + 1.1);
  c.pos.copy(want); hero.group.visible = want.distanceToSquared(P.pos) > 14; camera.position.copy(want); G.shake = Math.max(0, G.shake - dt * 1.6); const s = G.shake * G.shake * 2.2; camera.position.x += rnd(-s, s); camera.position.y += rnd(-s, s); camera.lookAt(tgt.addScaledVector(f, 6)); const fov = 64 + clamp(P.spd - 20, 0, 60) * .28 + (P.stream ? 6 : 0); camera.fov = damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix();
}
let lock = false;
function look(dx, dy, k = .0023) { G.cam.yaw -= dx * k; G.cam.pitch = clamp(G.cam.pitch - dy * k, -1.25, 1.2); G.cam.idle = 0; }
function grab() { if (TOUCH) return; try { const r = renderer.domElement.requestPointerLock?.(); r?.catch?.(() => { }); } catch { } }
function setMode(m) { if (m === 'play' && Talk.on) m = 'talk'; /* back from a pause */ if (m === 'pause') Talk.hush(); G.mode = m; document.body.classList.toggle('talking', m === 'talk'); $('pause').classList.toggle('show', m === 'pause'); $('mapview').classList.toggle('show', m === 'map'); $('shop').classList.toggle('show', m === 'shop'); if (m !== 'play') { Arms.trigger(false); Arms.closeWheel(); } document.body.classList.toggle('playing', m !== 'title'); if (m === 'map') openMap(); if (m === 'play' || m === 'talk') grab(); else if (document.pointerLockElement) document.exitPointerLock(); if (Sound.ctx) Sound.master.gain.setTargetAtTime(m === 'pause' ? 0 : m === 'map' ? .3 : Sound.vol, Sound.ctx.currentTime, .05); }
function begin() {
  if (G.mode !== 'title') return; Sound.start(); $('title').classList.add('gone'); setTimeout(() => $('title').remove(), 900); P.cash = save.cash; G.cam.yaw = P.yaw; G.cam.pitch = -.04; ui.stats(); ui.stars(); setMode('play'); lastDist = '';
  ui.phone('Cousin Hammer', TOUCH ? 'Vinnie! Fresh out of Alcatrawl and already in a loud shirt. Stick to swim, drag to look. Go and stretch your fins.' : 'Vinnie! Fresh out of Alcatrawl and already in a loud shirt. WASD to swim, mouse to steer, hold Shift to boost. Go and stretch your fins.');
  ui.phone('Cousin Hammer', TOUCH ? 'Need wheels? Get close to any ride and tap Ride. Bite chomps whatever is in front of you.' : 'Need wheels? Get close to any ride and press E. Click to chomp whatever is in front of you.');
  ui.phone('Cousin Hammer', TOUCH ? 'Near the surface, hold Boost and Up together. You will like what happens.' : 'Near the surface, hold Shift and Space together. You will like what happens.');
  ui.phone('Cousin Hammer', "Atlantis too small for you? Look for the E on your radar. That's the Conveyor, a fast current out to San Fransquidsco, New Orca and three little towns.");
  War.call();
}
function press(k) {
  if (G.mode === 'talk' && (k === 'KeyE' || k === 'Enter')) return Talk.next(); if (G.mode === 'talk' && k === 'KeyX') return Talk.skip();
  if (k === 'KeyP' || k === 'Escape') { if (G.mode === 'play' || G.mode === 'talk') setMode('pause'); else if (G.mode === 'pause' || G.mode === 'map' || G.mode === 'shop') setMode('play'); return; }
  if (k === 'Tab' && G.mode !== 'map') { Arms.openWheel(); return; } if (k === 'KeyE' && G.mode === 'shop') { setMode('play'); return; }
  if (k === 'KeyM' || k === 'Tab') { if (G.mode === 'play') setMode('map'); else if (G.mode === 'map') setMode('play'); return; }
  if (G.mode === 'title' && (k === 'Enter' || k === 'Space')) return begin(); if (G.mode !== 'play') return;
  if (k === 'KeyE') useKey(); if (k === 'KeyQ') dropInk(); if (k === 'KeyF') doBite(); if (k.startsWith('Digit')) Arms.slot(+k[5]); if (k === 'arm') Arms.cycle(1); if (k === 'KeyR') Radio.cycle(); if (k === 'KeyG') Gangs.call(); if (k === 'KeyH') Sound.honk(P.pos, 1);
}
const stick = { x: 0, y: 0, v: 0, boost: false };
function readInput(dt) {
  const k = c => keys[c] ? 1 : 0; I.x = clamp(k('KeyD') - k('KeyA') + stick.x, -1, 1); I.y = clamp(k('KeyW') - k('KeyS') + stick.y, -1, 1); I.v = clamp(k('Space') - k('KeyC') + stick.v, -1, 1); I.boost = !!(k('ShiftLeft') || k('ShiftRight') || stick.boost); Cthulhu.steer(I);
  const ax = k('ArrowRight') - k('ArrowLeft'), ay = k('ArrowDown') - k('ArrowUp'); if (ax || ay) look(ax * dt * 60, ay * dt * 40, .035);
}
function bindInput() {
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (G.mode !== 'title' && G.mode !== 'shop' && (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow'))) e.preventDefault(); if (!e.repeat) press(e.code); keys[e.code] = true; });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Tab') Arms.closeWheel(true); }); addEventListener('blur', () => { Arms.trigger(false); Arms.closeWheel(); for (const k in keys) keys[k] = false; });
  const cv = renderer.domElement; 
  document.addEventListener('pointerlockchange', () => { const was = lock; lock = document.pointerLockElement === cv; if (was && !lock && (G.mode === 'play' || G.mode === 'talk')) setMode('pause'); else if (lock && G.mode !== 'play' && G.mode !== 'talk' && G.mode !== 'down') document.exitPointerLock(); /* the grant can arrive after a quick pause */ });
  if (!TOUCH) { cv.addEventListener('mousedown', e => { if (G.mode === 'talk') { if (!lock) grab(); return Talk.next(); } if (G.mode !== 'play') return; if (!lock) grab(); if (e.button === 0) Arms.trigger(true); if (e.button === 2) dropInk(); }); addEventListener('mouseup', e => { if (e.button === 0) Arms.trigger(false); }); addEventListener('wheel', e => { if (G.mode !== 'play' || !e.deltaY || G.t < (Arms.rollT || 0)) return; const d = Math.sign(e.deltaY); if (Arms.wheel !== null) Arms.spin(d); else { Arms.rollT = G.t + .12; Arms.cycle(d); } }, { passive: true }); addEventListener('mousemove', e => { if (G.mode !== 'play') return; const x = clamp(e.movementX, -150, 150), y = clamp(e.movementY, -150, 150); if (Arms.wheel !== null) Arms.steer(x, y); else look(x, y); }); addEventListener('contextmenu', e => e.preventDefault()); }
  $('go').onclick = begin; $('resume').onclick = () => setMode('play'); $('closemap').onclick = $('closeshop').onclick = () => setMode('play'); $('openmap').onclick = () => setMode('map');
  $('gfx').value = GFX.choice; $('gfx').onchange = e => { save.gfx = e.target.value; GFX.set(save.gfx); store(); }; $('voices').value = save.voices || 'on'; $('voices').onchange = e => { save.voices = e.target.value; store(); }; $('talknext').onclick = () => Talk.next(); $('talkskip').onclick = () => Talk.skip(); $('vol').oninput = e => { Sound.vol = +e.target.value; }; $('reset').onclick = () => { Talk.cancel(); Talk.seen.clear(); save.conch = []; save.found = []; delete save.rift; War.reset(); SideJobs.reset(); Cinder.reset(); Gangs.reset(); Arms.reset(); Yard.reset(); Market.reset(); P.cash = 0; for (const t of items) if (t.kind === 'conch') { t.gone = false; t.m.visible = true; } store(); $('reset').textContent = 'Progress cleared'; };
  // touch: left half steers, right half looks
  if (TOUCH) { let sid = null, lid = null, ox = 0, oy = 0, lx = 0, ly = 0; const nub = $('nub'), base = $('stick');
    cv.addEventListener('pointerdown', e => { if (e.clientX < innerWidth * .45 && sid === null) { sid = e.pointerId; ox = e.clientX; oy = e.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
    addEventListener('pointermove', e => { if (e.pointerId === sid) { const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.max(1, Math.hypot(dx, dy) / 52); stick.x = dx / 52 / l; stick.y = -dy / 52 / l; nub.style.transform = `translate(${stick.x * 40}px,${-stick.y * 40}px)`; } else if (e.pointerId === lid) { look(e.clientX - lx, e.clientY - ly, .006); lx = e.clientX; ly = e.clientY; } });
    const up = e => { if (e.pointerId === sid) { sid = null; stick.x = stick.y = 0; nub.style.transform = ''; base.classList.remove('on'); } if (e.pointerId === lid) lid = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    for (const b of document.querySelectorAll('#pad button')) { const a = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (a === 'boost') stick.boost = true; else if (a === 'up') stick.v = 1; else if (a === 'down') stick.v = -1; else if (a === 'fire') Arms.trigger(true); else press(a); }); const off = () => { b.classList.remove('on'); if (a === 'boost') stick.boost = false; if (a === 'fire') Arms.trigger(false); if (a === 'up' || a === 'down') stick.v = 0; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); }
  }
}
function step(dt) { // one tick of the world. Tests call this directly.
  const run = G.mode === 'play' || G.mode === 'down' || G.mode === 'title' || G.mode === 'talk'; if (run) { const d = dt * G.slow; G.t += d; readInput(d); if (G.mode !== 'title') { updatePlayer(d); updateCops(d); updateHarps(d); updateItems(d); War.update(d); Gangs.update(d); Arms.update(d); SideJobs.update(d); Locker.update(d); Yard.update(d); Market.update(d); Beasts.update(d); Gladys.update(d); Talk.update(d); } for (const v of cars) updateCar(v, d); updateCits(d); updateAmbient(d); FX.update(d); }
  updateCamera(dt); updateSky(run ? dt : 0); Yard.mist(G.cam.pos); world.update(G.cam.pos, G.t); if (G.mode !== 'title') updateHud(dt, camera); Dread.update(dt); Sound.update(dt);
}
function resize() { G.w = innerWidth; G.h = innerHeight; /* asking the browser for these in every frame makes it lay out the page again */ renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); GFX.resize(); }
function boot() {
  try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { $('go').textContent = 'WebGL is off in this browser'; $('go').disabled = true; return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; $('view').append(renderer.domElement); renderer.domElement.addEventListener('webglcontextrestored', () => location.reload()); // the graphics card was reset and its copies are gone
  const scene = G.scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0, .001); camera = new THREE.PerspectiveCamera(64, 1, .3, 1900); scene.add(camera);
  sunL = new THREE.DirectionalLight('#fff', 2); hemi = new THREE.HemisphereLight('#fff', '#234', 1.4); glowL = new THREE.PointLight('#8fefff', 0, 60, 1.6); copL = [0, 1].map(() => new THREE.PointLight('#f00', 0, 70, 1.5)); scene.add(sunL, hemi, glowL, ...copL);
  GFX.init(renderer, scene, camera, sunL, save.gfx); world = buildWorld(scene); Kraken.init(); initTraffic(); initCits(); initCops(); initItems(); initAmbient(); FX.init(scene); initPlayer(); War.init(); Gangs.init(); Arms.init(); Locker.init(); SideJobs.init(); Yard.init(); Market.init(); Beasts.init(); Cinder.init(); Gladys.init(scene); drawMapBase(); Lean.squeeze(scene); for (const t of items) if (t.kind === 'conch' && save.conch.includes(t.id)) { t.gone = true; t.m.visible = false; }
  resize(); addEventListener('resize', resize); bindInput(); ui.stars(); ui.stats(); setInterval(() => G.mode === 'play' && store(), 8000);
  let last = performance.now(); const loop = now => { requestAnimationFrame(loop); if (window.TEST) return; const raw = (now - last) / 1000; last = now; step(clamp(raw, .001, .05)); GFX.render(); Phone.show(raw);
    // keep it smooth: drop resolution when slow, restore when there is room
    if (document.hidden || raw > .5 || G.mode === 'title') return; /* models are still being made behind the title */ slowT = raw > Phone.slow ? slowT + Math.min(raw, .1) : Math.max(0, slowT - raw * 2); if (slowT > 1.6 && GFX.slower()) slowT = 0; else if (slowT > 1.6 && ratio > .7) { ratio = Math.max(.7, ratio * .84); slowT = 0; resize(); } }; requestAnimationFrame(loop);
  $('go').disabled = false; $('go').textContent = save.cash ? 'Keep swimming' : 'Start swimming';
}
const fontsReady = document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('900 40px "Barlow Condensed"'), document.fonts.load('26px Yellowtail')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { }) : Promise.resolve();
Promise.all([fontsReady, TOUCH && Phone.clock()]).then(() => setTimeout(() => window.THREE && boot(), 30));
