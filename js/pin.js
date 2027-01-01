// ---------------------------------------------------------------------------
// pin.js: a pin you drop on the big map. Click or tap the map to place it, and again on the pin
// to take it up. Until you get there it shows on the radar, as a marker with the distance on the
// screen, and as a shaft of light over the spot. It is kept with the saved game.
// ---------------------------------------------------------------------------
const Pin = {
  c: '#c08bff', NEAR: 40, el: null, beam: null,
  get at() { return save.pin || null; },
  far() { return Math.hypot(this.at[0] - P.pos.x, this.at[1] - P.pos.z); },
  name() { const d = districtAt(...this.at); return d === 'The Open Blue' ? 'Open water' : d; },
  set(x, z) { save.pin = [Math.round(clamp(x, WORLD.x0 + 50, WORLD.x1 - 50)), Math.round(clamp(z, WORLD.z0 + 50, WORLD.z1 - 50))]; store(); },
  clear() { delete save.pin; store(); },
  // a tap at a place on the big map. reach is how far off the pin still counts as a tap on it
  tap(x, z, reach) { if (this.at && Math.hypot(x - this.at[0], z - this.at[1]) < reach) this.clear(); else this.set(x, z); },
  // the Conveyor stops to use, when that is a much shorter swim than going straight there
  ride() {
    const S = STREAMS[1].stops, close = (x, z) => S.reduce((a, s) => Math.hypot(s.p.x - x, s.p.z - z) < Math.hypot(a.p.x - x, a.p.z - z) ? s : a), on = close(P.pos.x, P.pos.z), off = close(...this.at);
    const swim = Math.hypot(on.p.x - P.pos.x, on.p.z - P.pos.z) + Math.hypot(off.p.x - this.at[0], off.p.z - this.at[1]); return on !== off && swim < this.far() * .6 ? [on.name, off.name] : null;
  },
  // --- the big map and the radar ---
  glyph(x, a, b, r) { x.save(); x.translate(a, b); x.beginPath(); x.arc(0, -r * 1.75, r, Math.PI * .82, Math.PI * .18); x.lineTo(0, 0); x.closePath(); x.lineWidth = r * .36; x.strokeStyle = '#071420'; x.stroke(); x.fillStyle = this.c; x.fill(); x.beginPath(); x.arc(0, -r * 1.75, r * .4, 0, TAU); x.fillStyle = '#071420'; x.fill(); x.restore(); },
  map(x) {
    const at = this.at; $('clearpin').hidden = !at; $('pininfo').textContent = at ? this.text() : `${TOUCH ? 'Tap' : 'Click'} the map to drop a pin`; if (!at) return;
    const [a, b] = m2(...at), [p, q] = m2(P.pos.x, P.pos.z); x.save(); x.setLineDash([12, 9]); x.lineWidth = 7; x.strokeStyle = 'rgba(7,20,32,.75)'; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(p, q); x.lineTo(a, b); x.stroke(); x.lineWidth = 3.5; x.strokeStyle = this.c; } x.restore(); this.glyph(x, a, b, 14);
  },
  text() { const r = this.ride(), d = this.far(); return `Pin: ${this.name()}, ${Math.round(d / 10) * 10} m away.` + (r ? ` Fastest: take the Conveyor from ${r[0]} to ${r[1]}.` : ''); },
  radar(edge) { if (this.at) edge(...this.at, 14, this.c, '◆'); },
  // --- out in the water ---
  hud(camera) {
    const at = this.at, on = !!at && G.mode === 'play'; if (!this.el) { this.el = document.createElement('div'); this.el.className = 'mark pin'; this.el.innerHTML = '<i></i><b></b>'; $('says').append(this.el); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 1, 20, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: this.c, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.beam.frustumCulled = false; G.scene.add(this.beam); }
    this.el.style.display = on ? '' : 'none'; this.beam.visible = !!at; if (!at) return;
    const d = this.far(), g = Math.max(groundAt(...at), -90); this.beam.position.set(at[0], g - 4, at[1]); this.beam.scale.set(1, SURF - g, 1); this.beam.material.opacity = .22 + Math.sin(G.t * 2.4) * .06; if (!on) return;
    if (d < this.NEAR) { const n = this.name(); this.clear(); ui.note("You've reached your pin", n); return; }
    // the marker floats at your own depth, clear of the sea bed, so it points the way and not up or down
    _v1.set(at[0], clamp(P.pos.y, g + 14, SURF - 6), at[1]); const back = _v2.copy(_v1).applyMatrix4(camera.matrixWorldInverse).z > 0; _v1.project(camera); let x = _v1.x, y = _v1.y; if (back) { x = -x; y = -y; }
    const k = Math.max(Math.abs(x) / .9, Math.abs(y) / .72); if (k > 1 || back) { x /= k || 1; y /= k || 1; } this.el.lastElementChild.textContent = `${Math.round(d)} m`; this.el.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`;
  },
};
$('clearpin').onclick = () => { Pin.clear(); drawFull(); };
