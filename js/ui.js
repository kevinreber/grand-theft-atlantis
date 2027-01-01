// ---------------------------------------------------------------------------
// ui.js: everything drawn on top of the 3D view
// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
const SAVE_KEY = 'grand-theft-atlantis';
let save = { conch: [], cash: 0, found: [], war: 0 }; try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { }
function store() { Cinder.snapshot(); save.cash = P.cash; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { } }
const money = n => 'S$' + Math.floor(n).toLocaleString('en-US').padStart(1, '0');
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.6l3.1 6.9 7.4.8-5.5 5 1.6 7.4L12 17.9l-6.6 3.8L7 14.3l-5.5-5 7.4-.8z"/></svg>';
let cashShown = 0, phoneQ = [], phoneBusy = false; const once = {}, bubbles = [];
const timers = {}; const later = (k, f, ms) => { clearTimeout(timers[k]); timers[k] = setTimeout(f, ms); };
Object.assign(ui, {
  stars() { $('stars').innerHTML = [...Array(5)].map((_, i) => `<i class="${i < W.stars ? 'on' : ''}">${STAR}</i>`).join(''); },
  stats() { $('ink').innerHTML = [...Array(5)].map((_, i) => `<i class="${i < P.ink ? 'on' : ''}"></i>`).join(''); },
  big(t, c, sub = '', s = 2.6) { const e = $('big'); e.querySelector('b').textContent = t; e.querySelector('b').style.color = c; e.querySelector('span').textContent = sub; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); later('big', () => e.classList.remove('show'), s * 1000); },
  note(t, sub = '') { const e = $('note'); e.querySelector('b').textContent = t; e.querySelector('span').textContent = sub; e.classList.add('show'); later('note', () => e.classList.remove('show'), 3200); },
  noteOnce(k, a, b) { if (once[k] > G.t) return; once[k] = G.t + 12; this.note(a, b); },
  phoneOnce(k, from, t) { if (once['p' + k]) return; once['p' + k] = 1; this.phone(from, t); },
  phone(from, t) { phoneQ.push([from, t]); if (!phoneBusy) nextPhone(); },
  car(n) { const e = $('place'); e.textContent = n; e.className = 'car show'; later('place', () => e.classList.remove('show'), 2600); },
  place(n) { const e = $('place'); e.textContent = n; e.className = 'show'; later('place', () => e.classList.remove('show'), 3400); },
  radio(s) { const e = $('radio'); e.querySelector('b').textContent = s.name; e.querySelector('span').textContent = s.tag; e.classList.add('show'); later('radio', () => e.classList.remove('show'), 3200); },
  flash() { const e = $('hurt'); e.style.transition = 'none'; e.style.opacity = .6; void e.offsetWidth; e.style.transition = 'opacity .9s'; e.style.opacity = 0; },
  fade(mid) { const e = $('fade'); e.classList.add('on'); setTimeout(() => { mid(); setTimeout(() => e.classList.remove('on'), 250); }, 550); },
  say(t, pos, cls = '') { if (bubbles.length > 5) return; const e = document.createElement('div'); e.className = 'say ' + cls; e.textContent = t; $('says').append(e); bubbles.push({ e, pos: cls ? pos.clone() : pos, t: cls ? .9 : 2.4, cls }); },
  pop(t, pos) { this.say(t, pos, 'pop'); },
});
function nextPhone() { if (Talk.on) { phoneBusy = true; setTimeout(nextPhone, 500); return; } /* nobody rings during a briefing */ const m = phoneQ.shift(); if (!m) { phoneBusy = false; return; } phoneBusy = true; const e = $('phone'); e.querySelector('b').textContent = m[0]; e.querySelector('p').textContent = m[1]; e.classList.add('show'); Sound.tone(880, 890, .1, 'sine', .1); Sound.tone(1175, 1180, .16, 'sine', .1, null, (Sound.ctx?.currentTime || 0) + .12); setTimeout(() => { e.classList.remove('show'); setTimeout(nextPhone, 600); }, 3200 + m[1].length * 42); }

// --- maps ------------------------------------------------------------------------------------------------
// The base map holds the whole ocean at half a pixel a unit. m2() turns a place in the world into pixels of
// whichever map is being drawn: the base map, or the part of it that the big map shows.
const BASE = { x: WORLD.x0, z: WORLD.z0, k: .5 }, mapCv = document.createElement('canvas'); let MV = BASE;
const m2 = (x, z) => [(x - MV.x) * MV.k, (z - MV.z) * MV.k]; // north (up) is -z, east (right) is +x
const mapR = (cx, cz, w, d, c) => { const [a, b] = m2(cx - w / 2, cz - d / 2), x = mapCv.getContext('2d'); x.fillStyle = c; x.fillRect(a, b, w / 2, d / 2); };
const mapStreets = (cx, cz, n, m = n) => { const w = n * PITCH * 2, h = m * PITCH * 2; mapR(cx, cz, w + 24, h + 24, '#2b5563'); for (let i = -n; i <= n; i++) mapR(cx + i * PITCH, cz, 16, h + 16, '#d8f3ee'); for (let i = -m; i <= m; i++) mapR(cx, cz + i * PITCH, w + 16, 16, '#d8f3ee'); };
function mapPlace(L) { for (const [a, b, w, d, h, c] of L) mapR(a, b, w, d, c || (h > 60 ? '#17323f' : h > 25 ? '#1d3f4d' : '#24505d')); }
function mapStreams() {
  const x = mapCv.getContext('2d'); x.setLineDash([9, 6]); for (const L of STREAMS) { x.strokeStyle = L.long ? L.way > 0 ? 'rgba(60,215,255,.9)' : 'rgba(255,170,80,.9)' : 'rgba(110,250,255,.75)'; x.lineWidth = L.long ? 4 : 3; x.beginPath(); L.pts.forEach((p, i) => { const [a, b] = m2(p.x, p.z); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); } x.setLineDash([]);
}
// the sea bed beyond Atlantis is drawn a few rows at a time while you play. Returns true when it is done
let mapRow = 0; function mapRows(n) {
  const S = 12, W = (WORLD.x1 - WORLD.x0) / S, H = (WORLD.z1 - WORLD.z0) / S; if (mapRow >= H) return true; const x = mapCv.getContext('2d'), c = col(0), m = Math.min(n, H - mapRow), px = S / 2; let last = 0;
  for (let j = mapRow; j < mapRow + m; j++) for (let i = W - 1; i >= 0; i--) { const wx = WORLD.x0 + (i + .5) * S, wz = WORLD.z0 + (j + .5) * S; if (!outside(wx, wz)) continue; const h = outerHeight(wx, wz), k = clamp((h + 90) / 230, 0, 1), sh = .62 + k * .55 + clamp((last - h) * .012, -.16, .16); last = h; Outer.paint(c, wx, h, wz, 1); x.fillStyle = `rgb(${(8 + c.r * 190 * sh) | 0},${(34 + c.g * 205 * sh) | 0},${(62 + c.b * 190 * sh) | 0})`; x.fillRect(i * px, j * px, px, px); }
  mapRow += m; if (mapRow >= H) { for (const c of COVER) if (c.kind === 'kelp' && outside(c.x, c.z)) { const [a, b] = m2(c.x, c.z); x.fillStyle = 'rgba(120,190,70,.6)'; x.beginPath(); x.arc(a, b, c.r / 2, 0, TAU); x.fill(); } mapStreets(SFC.x, SFC.z, SFC.n); for (const c of [NYC, BKN]) mapStreets(c.x, c.z, c.nx, c.nz); for (const p of Outer.places) if (p.ready) mapPlace(p.foot || []); mapStreams(); } return mapRow >= H;
}
function drawMapBase() {
  mapCv.width = (WORLD.x1 - WORLD.x0) / 2; mapCv.height = (WORLD.z1 - WORLD.z0) / 2; const x = mapCv.getContext('2d'), n = 225, im = x.createImageData(n, n); x.fillStyle = '#123a52'; x.fillRect(0, 0, mapCv.width, mapCv.height);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = (i + .5) / n * HALF * 2 - HALF, wz = (j + .5) / n * HALF * 2 - HALF, h = groundAt(wx, wz), o = (j * n + i) * 4, k = clamp((h + 110) / 230, 0, 1), sh = clamp((groundAt(Math.min(wx + 8, HALF), wz) - h) * .035, -.18, .18); let r = lerp(8, 92, k), g = lerp(28, 168, k), b = lerp(66, 178, k); if (wz > 455 && h > -20) { r *= .75; g *= 1.02; b *= .7; } if (wx < -330 && wz > 200) r *= 1.3; if (Math.hypot(wx - VOLC.x, wz - VOLC.z) < 210) { r = 88 + k * 60; g = 58; b = 70; } if (Math.hypot(wx - TEMPLE.x, wz - TEMPLE.z) < 130) { r = 176; g = 172; b = 140; } im.data.set([r * (1 + sh), g * (1 + sh), b * (1 + sh), 255], o); }
  const t = document.createElement('canvas'); t.width = t.height = n; t.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(t, ...m2(-HALF, -HALF), HALF, HALF);
  mapStreets(0, 0, ROADS); mapR(548, 0, 250, 400, '#46606a'); for (let i = -ROADS; i <= ROADS; i++) { mapR(i * PITCH, 0, 16, CITY * 2 + 16, '#d8f3ee'); mapR(0, i * PITCH, CITY * 2 + 16, 16, '#d8f3ee'); }
  mapPlace(MAPB); for (const c of COVER) if (c.kind === 'kelp') { const [a, b] = m2(c.x, c.z); x.fillStyle = 'rgba(120,190,70,.75)'; x.beginPath(); x.arc(a, b, c.r / 2, 0, TAU); x.fill(); }
  Kraken.map(x); mapStreams();
}
const icon = (x, a, b, r, c, ch) => { x.fillStyle = '#071420'; x.beginPath(); x.arc(a, b, r + 1.5, 0, TAU); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.fillStyle = '#071420'; x.font = `800 ${r * 1.5}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, a, b + .5); };
const arrow = (x, a, b, rot, s) => { x.save(); x.translate(a, b); x.rotate(rot); x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .72, s * .8); x.lineTo(0, s * .4); x.lineTo(-s * .72, s * .8); x.closePath(); x.fillStyle = '#fff'; x.strokeStyle = '#071420'; x.lineWidth = 2; x.stroke(); x.fill(); x.restore(); };
function drawRadar() {
  const cv = $('radar'), x = cv.getContext('2d'), S = 360, C = S / 2, Z = P.veh ? 1.05 : 1.45, yaw = G.cam.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(C, C, C - 14, 0, TAU); x.clip(); x.fillStyle = '#0a2238'; x.fillRect(0, 0, S, S);
  // screen up = where the camera looks; screen right = the camera's right
  const T = (px, pz) => { const dx = px - P.pos.x, dz = pz - P.pos.z; return [C + (-dx * cs + dz * sn) * Z, C - (dx * sn + dz * cs) * Z]; };
  x.save(); x.translate(C, C); x.rotate(yaw + Math.PI); const k = Z / BASE.k, [mx, mz] = m2(P.pos.x, P.pos.z); x.scale(k, k); x.drawImage(mapCv, -mx, -mz); Gangs.tint(x, mx, mz); x.restore();
  if (W.stars) { const [a, b] = T(W.last.x, W.last.z), r = (W.seen ? 26 : Math.min(26 + W.evade * 6, 110)) * Z; x.fillStyle = W.seen ? 'rgba(255,60,80,.3)' : 'rgba(255,205,60,.22)'; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
  const edge = (px, pz, r, c, ch) => { let [a, b] = T(px, pz); const d = Math.hypot(a - C, b - C); if (d > C - 30) { a = C + (a - C) / d * (C - 30); b = C + (b - C) / d * (C - 30); } icon(x, a, b, r, c, ch); };
  { let s = nearest(POI.sprays); edge(s.x, s.z, 12, '#ff4fd8', 'S'); for (const L of STREAMS) if (L.long) { s = nearest(L.stops.map(q => q.p)); edge(s.x, s.z, 11, L.c, 'E'); } } War.radar(edge); Gangs.radar(x, T, edge); Arms.radar(edge); Locker.radar(edge); SideJobs.radar(edge); Yard.radar(edge); Market.radar(edge); Beasts.radar(edge); Pin.radar(edge);
  for (const t of items) if (!t.gone && t.kind !== 'ink' && !t.open && near(t.p, P.pos, 130)) { const [a, b] = T(t.p.x, t.p.z); x.fillStyle = t.kind === 'conch' ? '#ffd23d' : '#e6b6ff'; x.beginPath(); x.arc(a, b, 6, 0, TAU); x.fill(); }
  for (const c of cops) { const [a, b] = T(c.pos.x, c.pos.z), f = W.stars ? ((G.t * 5 | 0) % 2 ? '#ff4a5e' : '#4f8dff') : '#7fb0ff'; if (W.stars) { const h = Math.atan2(-c.dir.x * cs + c.dir.z * sn, c.dir.x * sn + c.dir.z * cs) - Math.PI / 2, R = Math.min(W.sight, 60) * Z; x.fillStyle = c.sees ? 'rgba(255,74,94,.35)' : 'rgba(120,180,255,.28)'; x.beginPath(); x.moveTo(a, b); x.arc(a, b, R, h - .55, h + .55); x.fill(); } x.fillStyle = f; x.strokeStyle = '#071420'; x.lineWidth = 2; x.beginPath(); x.arc(a, b, 7, 0, TAU); x.fill(); x.stroke(); }
  arrow(x, C, C, -(P.yaw - yaw), 15); x.restore();
  // health on the left arc, stamina on the right
  const arc = (a0, a1, v, c, bg) => { x.lineWidth = 11; x.lineCap = 'round'; x.strokeStyle = bg; x.beginPath(); x.arc(C, C, C - 8, a0, a1); x.stroke(); if (v > .01) { x.strokeStyle = c; x.beginPath(); x.arc(C, C, C - 8, a0, a0 + (a1 - a0) * v); x.stroke(); } };
  arc(Math.PI * .56, Math.PI * 1.44, clamp(P.hp / 100, 0, 1), P.hp < 30 ? '#ff4a5e' : '#5df29a', 'rgba(5,20,34,.75)'); x.save(); x.translate(S, 0); x.scale(-1, 1); arc(Math.PI * .56, Math.PI * 1.44, P.veh ? clamp(P.veh.hp / P.veh.d.hp, 0, 1) : P.st, P.veh ? '#ffb23d' : '#4fd8ff', 'rgba(5,20,34,.75)'); x.restore();
}
// the big map: drag to move, wheel or buttons to zoom, click to drop a pin (pin.js).
// half is half the height of sea on show. On a wide screen the map is wider than it is tall
const view = { x: 0, z: 0, half: HALF }, WHOLE = 1810, MAPH = 900; let wideness = 1;
function clampView() { const cv = $('fullmap'), w = innerWidth > innerHeight * 1.2 ? 1440 : 900, most = Math.max(WHOLE, (WORLD.x1 - WORLD.x0) / 2 / (w / MAPH)); if (cv.width !== w) cv.width = w; wideness = w / MAPH; view.half = clamp(view.half, 420, most); view.whole = view.half >= most; const fit = (v, a, b, h) => b - a <= h * 2 ? (a + b) / 2 : clamp(v, a + h, b - h); view.x = fit(view.x, WORLD.x0, WORLD.x1, view.half * wideness); view.z = fit(view.z, WORLD.z0, WORLD.z1, view.half); }
function openMap() { while (!mapRows(16)); view.half = HALF; view.x = P.pos.x; view.z = P.pos.z; if (inWorld(P.pos.x, P.pos.z) && Math.max(Math.abs(P.pos.x), Math.abs(P.pos.z)) < HALF) view.x = view.z = 0; drawFull(); }
function zoomMap(f) { view.half *= f; drawFull(); }
function drawFull() { clampView(); const S = MAPH; MV = { x: view.x - view.half * wideness, z: view.z - view.half, k: S / 2 / view.half }; try { paintFull(S); } finally { MV = BASE; } }
{
  let at = null, from = null; const cv = $('fullmap'), d = () => view.half * 2 / cv.clientHeight; cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
  cv.addEventListener('pointerdown', e => { at = from = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointerup', e => { at = null; if (!from) return; from = null; const r = cv.getBoundingClientRect(), k = d(); Pin.tap(view.x + (e.clientX - r.left - r.width / 2) * k, view.z + (e.clientY - r.top - r.height / 2) * k, 18 * k); drawFull(); }); cv.addEventListener('pointercancel', () => at = from = null);
  cv.addEventListener('pointermove', e => { if (!at || from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 7) return; from = null; view.x -= (e.clientX - at[0]) * d(); view.z -= (e.clientY - at[1]) * d(); at = [e.clientX, e.clientY]; drawFull(); });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomMap(e.deltaY > 0 ? 1.18 : 1 / 1.18); }, { passive: false });
  $('zoomin').onclick = () => zoomMap(1 / 1.5); $('zoomout').onclick = () => zoomMap(1.5); $('zoomall').onclick = () => { const all = view.whole; view.half = all ? HALF : 9999; if (all) { view.x = P.pos.x; view.z = P.pos.z; } drawFull(); };
}
function paintFull(S) {
  SideJobs.journal(); const wide = view.half > 1200;
  const cv = $('fullmap'), x = cv.getContext('2d'); x.fillStyle = '#0a2238'; x.fillRect(0, 0, cv.width, S); { const [a, b] = m2(WORLD.x0, WORLD.z0), k = MV.k / BASE.k; x.drawImage(mapCv, a, b, mapCv.width * k, mapCv.height * k); } $('zoomall').textContent = wide ? 'Near you' : 'Whole ocean'; Gangs.tint(x); x.textAlign = 'center'; x.font = '26px Yellowtail, cursive'; x.lineWidth = 5; x.lineJoin = 'round';
  const names = wide ? [['Atlantis', 0, 0, 1], ...OUTER_NAMES.filter(o => o[3])] : [...OUTER_NAMES, ['Downtown Atlantis', 0, 95], ['Pearl Heights', -300, 60], ['The Neon Strip', 0, 336], ['Little Lagoon', 0, -300], ['Eastfin', 300, -60], ['Rust Harbor', 560, 90], ['Smugglers Kelp', -40, 640], ['Midnight Trench', 630, 620], ['Shipwreck Shallows', 640, -340], ['The Ship Graveyard', 545, -640], ['Temple of Poseidon', 0, -690], ['Mount Barnacle', -610, -680], ['Coral Gables', -610, 500]];
  for (const [n, a, b, big] of names) { let [p, q] = m2(a, b); x.font = `${big ? 34 : 26}px Yellowtail, cursive`; const half = x.measureText(n).width / 2 + 8; if (p > 0 && p < cv.width) p = clamp(p, half, cv.width - half); x.strokeStyle = '#06182a'; x.strokeText(n, p, q); x.fillStyle = big || save.found.includes(n) ? '#fff' : '#9fc4cf'; x.fillText(n, p, q); }
  if (!wide) Deep.label(); for (const s of STREAMS[1].stops) icon(x, ...m2(s.p.x, s.p.z), wide ? 10 : 13, '#7dfcff', 'E');
  if (!wide) { for (const s of POI.sprays) icon(x, ...m2(s.x, s.z), 13, '#ff4fd8', 'S'); for (const s of POI.jails) icon(x, ...m2(s.x, s.z), 13, '#5aa0ff', 'P'); for (const s of POI.hospitals) icon(x, ...m2(s.x, s.z), 13, '#ff6a78', 'H'); for (const s of Arms.shops) icon(x, ...m2(s.p.x, s.p.z), 13, '#ff9a4a', 'A'); Beasts.radar((a, b, r, c, ch) => icon(x, ...m2(a, b), r, c, ch)); Yard.radar((a, b, r, c, ch) => icon(x, ...m2(a, b), r, c, ch)); Market.radar((a, b, r, c, ch) => icon(x, ...m2(a, b), r, c, ch)); SideJobs.radar((a,b,r,c,ch) => icon(x, ...m2(a,b), r,c,ch)); Locker.radar((a,b,r,c,ch) => icon(x, ...m2(a,b), r,c,ch)); War.map((a, b, c, ch) => icon(x, ...m2(a, b), 14, c, ch)); }
  if(wide) CinderJobs.radar((a,b,r,c,ch)=>icon(x,...m2(a,b),r,c,ch));
  const turf = Gangs.map((a, b, c, ch) => wide || icon(x, ...m2(a, b), 13, c, ch)); Pin.map(x); arrow(x, ...m2(P.pos.x, P.pos.z), Math.PI - P.yaw, 17);
  $('mapstat').textContent = `${save.conch.length} of ${POI.conches.length} golden conches, ${save.found.length} of ${new Set(DISTRICTS.map(d => d[0])).size - 1} places found${turf}`;
}
// --- per-frame HUD --------------------------------------------------------------------------------------------
let lastDist = '', hudT = 0; const _s = V();
function updateHud(dt, camera) {
  War.hud(camera); Gangs.hud(); Arms.hud(); SideJobs.hud(); Yard.hud(); Market.hud(); Beasts.hud(); Pin.hud(camera);
  cashShown = Math.abs(P.cash - cashShown) < 1 ? P.cash : damp(cashShown, P.cash, 8, dt); $('cash').textContent = money(cashShown);
  $('stars').classList.toggle('lost', W.stars > 0 && !W.seen);
  hudT -= dt; if (hudT < 0) { hudT = .033; drawRadar(); }
  const c = $('cover'); let txt = '', cls = ''; if (W.stars) { if (W.seen) { txt = 'Spotted'; cls = 'bad'; } else { const s = Math.max(0, (W.limit - W.evade) / (W.cover ? 1.6 : 1)); txt = `${W.cover ? 'Hidden' : 'Out of sight'}, ${Math.ceil(s)} s`; cls = 'good'; } } else if (W.cover) { txt = { kelp: 'In the kelp', ink: 'In the ink', pipe: 'In a drain pipe', wreck: 'In a wreck', temple: 'In the temple', dark: 'In the dark' }[W.cover]; cls = 'calm'; } c.textContent = txt; c.className = cls;
  const h = Math.floor(G.clock), m = Math.floor((G.clock % 1) * 60 / 5) * 5; $('clock').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; $('depth').textContent = P.pos.y > SURF ? `${Math.round(P.pos.y - SURF)} m up` : `${Math.round(SURF - P.pos.y)} m deep`;
  $('speed').textContent = P.veh ? `${Math.round(P.spd * 1.6)} knots` : '';
  const d = districtAt(P.pos.x, P.pos.z); if (d !== lastDist) { lastDist = d; ui.place(d); if (d !== 'The Open Blue' && !save.found.includes(d)) { save.found.push(d); P.cash += 50; store(); } }
  let hint = SideJobs.offer() || Yard.offer() || Market.offer() || Gladys.offer(); if (!hint && G.mode === 'play' && Arms.atShop()) hint = Cinder.shop()>=0 ? (Cinder.looted.includes(Cinder.shop()) ? "Shuttered" : "Loot the till • S$350") : `Shop at ${Market.dealing() ? DIM.name : 'Ammu-Nautilus'}`; else if (!hint && !P.veh && G.mode === 'play') { const v = findCar(); if (v) hint = `${v.drv.visible ? 'Jack' : 'Take'} the ${v.d.name}`; } const e = $('hint'); if (TOUCH) e.querySelector('kbd').textContent = 'Ride'; e.classList.toggle('show', !!hint); if (hint) e.querySelector('span').textContent = hint;
  $('net').style.opacity = P.net > .3 ? 1 : 0; $('net').firstElementChild.style.width = clamp(P.net / 2.4, 0, 1) * 100 + '%';
  for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t -= dt; _s.copy(b.pos); _s.y += b.cls ? 1 + (.9 - b.t) * 3 : 2.6; const dd = _s.distanceTo(G.cam.pos); _s.project(camera); const ok = b.t > 0 && _s.z < 1 && dd < 70; if (b.t <= 0) { b.e.remove(); bubbles.splice(i, 1); continue; } b.e.style.opacity = ok ? Math.min(1, b.t * 3) : 0; b.e.style.transform = `translate(${(_s.x * .5 + .5) * innerWidth}px,${(-_s.y * .5 + .5) * innerHeight}px) translate(-50%,-100%)`; }
}
