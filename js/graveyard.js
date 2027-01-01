// ---------------------------------------------------------------------------
// graveyard.js: the Ship Graveyard. More wrecks, and who lives in them.
// The scenery is built as the file loads, before buildWorld() bakes it.
// It uses hash2(), never srand(), so the rest of the city stays where it is.
// The Skeleton Crew, the gang that holds the area, is in gangsters.js.
// ---------------------------------------------------------------------------
const YARD = { x: 540, z: -645, w: 500, d: 310 };
const inYard = (p, pad = 0) => rectD(p.x, p.z, YARD.x - YARD.w / 2, YARD.z - YARD.d / 2, YARD.x + YARD.w / 2, YARD.z + YARD.d / 2) <= pad;
const PLATES = [];   // painted ship names: {text, m, w}
const HULLS = {};    // name -> { m, L, W, H }, the frame of each new wreck. Souls and residents use it
{
  const WOOD = ['#6b4a31', '#5a3d29', '#75563a'], RUST = ['#7f4f36', '#6d4632', '#4a4442'], GREY = ['#59666b', '#4b565b', '#6b5a4e'];
  const _w0 = col('#fff'), _p = V(), _r = V(), at = (m, x, y, z, out = V()) => out.set(x, y, z).applyMatrix4(m);
  const part = (g, m, x, y, z, sx, sy, sz, c, o = {}) => put(g, m.clone().multiply(mat(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, sx, sy, sz)), c, o);
  const beam = (a, b, r, c, o = {}) => { const d = b.clone().sub(a), l = d.length(); put(unitCyl(o.top ?? 1, o.seg || 7, false), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)), V(r, l, r)), c, o); };
  // a solid stick: small boxes along a line, so a leaning mast blocks where it looks like it does
  const solid = (a, b, r) => { const n = Math.max(1, Math.ceil(a.distanceTo(b) / Math.max(r * 2, 3))); for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / n), q = a.clone().lerp(b, (i + 1) / n); addCol({ x0: Math.min(p.x, q.x) - r, x1: Math.max(p.x, q.x) + r, z0: Math.min(p.z, q.z) - r, z1: Math.max(p.z, q.z) + r, y0: Math.min(p.y, q.y) - r * .5, y1: Math.max(p.y, q.y) + r * .5 }); } };
  // where a ship lies: it follows the slope of the seabed under its bow and stern
  const lie = (x, z, L, ry, roll = 0, sink = 2) => { const s = Math.sin(ry) * L * .36, c = Math.cos(ry) * L * .36, a = groundAt(x + s, z + c), b = groundAt(x - s, z - c); return mat(x, (a + b) / 2 - sink, z, -Math.atan2(a - b, L * .72), ry, 0).multiply(mat(0, 0, 0, 0, 0, roll)); };

  // Hollow hull along local z. from/to cut it short, which leaves an open end to swim in by.
  function hull(m, L, W, H, o = {}) {
    const n = o.n || Math.max(10, Math.round(L / 5)), d = L / n, C = o.c || RUST, wf = q => W / 2 * Math.pow(Math.sin(clamp(q * .9 + .07, 0, 1) * Math.PI), .6), from = o.from || 0, to = o.to || 1;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n; if (t < from || t > to) continue; const z = (t - .5) * L, w = wf(t), ry = Math.atan2(wf(t + .03) - wf(t - .03), .06 * L), torn = Math.min(t - from, to - t) * n < 1 && (from || to < 1);
      for (const s of [-1, 1]) {
        const hole = (o.holes || []).includes(s * (i + 1)); if (hole) { part(UNIT.box, m, s * w * .8, H * .1, z, 1, H * .2, d, C[0], { ry: s * ry }); continue; }
        for (let k = 0; k < 4; k++) { if (torn && hash2(i * 3 + s, k + L) < .25 + k * .15) continue; part(UNIT.box, m, s * w * [.78, .9, .97, 1.02][k], (k + .5) * H / 4, z, 1.1, H / 4 + .15, d / Math.cos(ry) + .5, C[hash2(i + s * 7, k + L) * C.length | 0], { ry: s * ry }); }
        part(UNIT.box, m, s * (w * 1.02 + .3), H - .7, z, 1.3, .9, d / Math.cos(ry) + .5, o.trim || '#c9b48a', { ry: s * ry });
        for (let q = -.5; q < .5; q += 2.2 / d) { const zz = z + q * d, ww = wf(zz / L + .5); at(m, s * ww * .85, 0, zz, _p); at(m, s * ww, H, zz, _r); addCol({ x0: Math.min(_p.x, _r.x) - 1, x1: Math.max(_p.x, _r.x) + 1, z0: Math.min(_p.z, _r.z) - 1, z1: Math.max(_p.z, _r.z) + 1, y0: Math.min(_p.y, _r.y) - 2, y1: Math.max(_p.y, _r.y) }); }
      }
      if (!(o.gaps || []).includes(i) && !torn) { part(UNIT.box, m, 0, H, z, w * 2 + 1.4, 1, d + .4, i % 2 ? '#7a5a40' : '#6a4d38'); for (let x = -w; x <= w; x += d) { at(m, x, H, z, _p); colCyl(_p.x, _p.z, d * .6, _p.y - .8, _p.y + .8); } }
      if (i % 2) for (const s of [-1, 1]) part(UNIT.box, m, s * w * .82, H * .5, z, .7, H, .7, '#4b3a2c'); // ribs show through the holes
    }
    // cover, map footprint
    const step = W * .55; for (let z = (from - .5) * L + W * .35; z < (to - .5) * L - W * .2; z += step) { at(m, 0, H, z, _p); COVER.push({ x: _p.x, z: _p.z, r: W * .47, y1: _p.y, kind: 'wreck' }); MAPB.push([_p.x, _p.z, W * .8, W * .8, 20]); }
  }
  function ship(name, x, z, L, ry, o = {}) {
    const m = lie(x, z, L, ry, o.roll, o.sink), W = L * (o.beam || .27), H = L * (o.high || .19); hull(m, L, W, H, o); HULLS[name] = { m, L, W, H };
    if (name) for (const s of [-1, 1]) { const q = o.plate ?? .16; PLATES.push({ text: name, w: L * .26, m: m.clone().multiply(mat(s * (W / 2 * Math.pow(Math.sin((q + .5) * .9 * Math.PI + .07 * Math.PI), .6) * 1.02 + 1.3), H * .68, q * L, 0, s * Math.PI / 2 - s * .16 * Math.sign(q))) }); }
    const c = at(m, 0, H * .4, 0); if (o.glow !== false) glow(c.x, c.y, c.z, 20, '#7dffcf'); return HULLS[name];
  }
  const mast = (m, y, z, h, yard, sail = 1) => { // a mast with yards and what the shrimps left of the sails
    const a = at(m, 0, y, z), b = at(m, 0, y + h, z); beam(a, b, .8, '#4b3a2c', { top: .5 }); solid(a, b, .8);
    for (const [k, u] of [[.5, 1], [.84, .7]]) { const w = yard * u; beam(at(m, -w / 2, y + h * k, z + .7), at(m, w / 2, y + h * k, z + .7), .35, '#5a4636'); if (!sail) continue; for (let i = 0; i < 9; i++) { const l = h * .3 * (.25 + .75 * hash2(i + z, h + k)); if (hash2(i, z + k) < .2) continue; part(UNIT.box, m, (i - 4) * w / 9.5, y + h * k - l / 2, z + 1 + Math.sin(i) * .25, w / 9, l, .12, i % 2 ? '#b9b39a' : '#a39c84', { ry: Math.sin(i * 2) * .15 }); } }
  };
  const lantern = (p, s = 14) => { pBall(p.x, p.y, p.z, .5, '#8dffd0', { emi: 1.4, seg: 7 }); glow(p.x, p.y, p.z, s, '#7dffcf'); };
  function galleon(name, x, z, L, ry, o) {
    const S = ship(name, x, z, L, ry, { c: WOOD, trim: '#a98a4a', high: .2, plate: .3, ...o }), { m, W, H } = S;
    for (const [q, h] of [[-.36, .55], [-.42, .95]]) part(UNIT.box, m, 0, H + H * h / 2, q * L, W * .66, H * h, L * (.36 + q) * .6 + L * .13, WOOD[1]); // stern castle
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) part(UNIT.box, m, s * W * .332, H * 1.3, (-.41 + i * .06) * L, .3, H * .2, L * .03, '#ffd98a', { emi: .5 });
    { const a = at(m, 0, H, -.38 * L), b = at(m, 0, H * 1.95, -.38 * L); solid(a, b, W * .3); }
    for (const s of [-1, 0, 1]) { part(UNIT.box, m, s * W * .18, H * 1.55, -.42 * L - L * .043, W * .11, H * .3, .4, '#ffd98a', { emi: .5 }); lantern(at(m, s * W * .3, H * 2.1, -.44 * L), 10); }
    for (const [q, h] of [[-.17, .5], [.08, .62], [.28, .42]]) if (!(o.fallen || []).includes(q)) mast(m, H, q * L, h * L, W * 1.35); else { const a = at(m, 0, H + 1, q * L), b = at(m, W * .9, H * .2, q * L + L * .22); beam(a, b, .8, '#4b3a2c'); }
    beam(at(m, 0, H, L * .42), at(m, 0, H * 1.7, L * .66), .6, '#4b3a2c', { top: .4 });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (hash2(i, s + L) < .75) beam(at(m, s * W * .42, H * .72, (i - 2) * L * .09), at(m, s * W * .64, H * .74, (i - 2) * L * .09), .55, '#23262b', { seg: 9 });
    return S;
  }
  function works(S, q, c, funnels = 1) { // wheelhouse and funnels of a steel ship
    const { m, L, W, H } = S; part(UNIT.box, m, 0, H * 1.45, q * L, W * .62, H * .9, L * .17, '#b9b096'); part(UNIT.box, m, 0, H * 1.6, q * L, W * .64, H * .2, L * .175, '#1d2c33'); solid(at(m, 0, H, q * L), at(m, 0, H * 1.9, q * L), W * .3);
    for (let i = 0; i < funnels; i++) { const z = (q - .16 - i * .13) * L; beam(at(m, 0, H, z), at(m, 0, H * 2.1, z), W * .13, c, { seg: 12 }); beam(at(m, 0, H * 1.9, z), at(m, 0, H * 2.12, z), W * .137, '#22252a', { seg: 12 }); solid(at(m, 0, H, z), at(m, 0, H * 2.1, z), W * .13); }
  }

  // --- the wrecks -----------------------------------------------------------------------
  galleon('THE MARY NOSE', 612, -650, 92, .75, { roll: .07, sink: 4.5, holes: [6, 7, -11, -12], gaps: [8, 9, 13, 14], fallen: [.28] }); // Captain Marrow's
  galleon('HMS SINKY', 752, -700, 62, 2.5, { roll: -.12, holes: [5, 6, -8, -9], gaps: [5, 6], fallen: [.08] });
  works(ship('SHIP HAPPENS', 480, -762, 104, 1.35, { from: .52, c: GREY, trim: '#8f8a7c', plate: .27, gaps: [17] }), .2, '#c4492f');
  { const S = ship('SHIP HAPPENS ', 402, -778, 104, 1.05, { to: .46, c: GREY, trim: '#8f8a7c', plate: -.3, roll: .16, gaps: [5] }); works(S, -.22, '#c4492f', 0); }
  works(ship('BOATY McBITEFACE', 680, -756, 46, 0, { c: ['#a23a2c', '#8a3227', '#6d4632'], trim: '#d8cdb2', holes: [4, 5, -4, -5], gaps: [3, 4], beam: .32, high: .23 }), .14, '#e0b23c');
  works(ship('THE CODFATHER II', 352, -545, 50, .5, { c: ['#3f6a78', '#355a68', '#6d4632'], trim: '#d8cdb2', holes: [-4, -5, 7], gaps: [3, 4], beam: .32, high: .23 }), .14, '#d8cdb2'); // Bess lives here
  ship('MINNOW WAY OUT', 536, -698, 44, 2.1, { c: ['#b9b096', '#8f8a7c', '#6d4632'], holes: [3, 4, -7, -8], gaps: [2, 3, 6, 7], beam: .3, roll: -.12 });

  { // U-BOAT 4-2: a steel tube, open at both ends
    const L = 78, r = 8.5, m = lie(352, -640, L, .12, 0, -r + 2.4), tube = unitCyl(1, 24, true); HULLS['U-BOAT 4-2'] = { m, L, W: r * 2, H: r, mid: 1 };
    for (const [z, l, k] of [[-24, 30, 1], [2, 22, 1.03], [28, 22, 1]]) part(tube, m, 0, 0, z, r * k, l, r * k, z === 2 ? '#4d585c' : '#414b50', { rx: Math.PI / 2 }); part(tube, m, 0, 0, 0, r * .94, L * .98, r * .94, '#2d3337', { rx: Math.PI / 2 });
    for (let i = 0; i < 7; i++) { const g = UNIT.hoop ??= new THREE.TorusGeometry(1, .05, 6, 28).toNonIndexed(); part(g, m, 0, 0, (i - 3) * 12.6, r * .96, r * .96, r, '#6d4632'); }
    part(unitCyl(1, 16, false), m, 0, r + 3, 4, 3, 8, 6, '#4d585c'); part(UNIT.box, m, 0, r + 3.6, 5, 11, .6, 3, '#414b50'); beam(at(m, 0, r + 6, 5), at(m, 0, r + 14, 5), .3, '#8f9a9d'); solid(at(m, 0, r, 4), at(m, 0, r + 7, 4), 4);
    for (let z = -L / 2; z < L / 2; z += 2.4) { for (const s of [-1, 1]) { at(m, s * r, 0, z, _p); addCol({ x0: _p.x - 1.2, x1: _p.x + 1.2, z0: _p.z - 1.3, z1: _p.z + 1.3, y0: _p.y - r, y1: _p.y + r * .8 }); } at(m, 0, r, z, _p); addCol({ x0: _p.x - r * .8, x1: _p.x + r * .8, z0: _p.z - 1.3, z1: _p.z + 1.3, y0: _p.y - 1.2, y1: _p.y }); }
    for (let z = -L / 2 + 6; z < L / 2 - 2; z += 9) { at(m, 0, r, z, _p); COVER.push({ x: _p.x, z: _p.z, r: r + .5, y1: _p.y, kind: 'wreck' }); MAPB.push([_p.x, _p.z, r * 2, 10, 20]); }
    for (const s of [-1, 1]) PLATES.push({ text: 'U-BOAT 4-2', w: 9, m: m.clone().multiply(mat(s * 3.4, r + 5.2, 4, 0, s * Math.PI / 2, 0)) });
    lantern(at(m, 0, r * .6, -20)); lantern(at(m, 0, r * .6, 18));
  }
  { // LUSI-TUNA: went down by the nose and stayed that way
    const x = 398, z = -700, g = groundAt(x, z), L = 96, m = mat(x, g - 12, z, 0, .5, 0).multiply(mat(0, 0, 0, .2, 0, .1)), r = 12; HULLS['LUSI-TUNA'] = { m, L, W: r * 2, H: L, up: 1 };
    const S = loft([[0, .1, .4], [14, 6, 9], [34, 11, 13], [62, 12, 14], [L - 6, 11.4, 14], [L, 11, 14]], 24, 28, () => _w0).rotateX(-Math.PI / 2); // stands on its bow
    put(S, m, '#33404a', { shade: 0 }); for (const [y, h, c, k] of [[30, 3, '#d8cdb2', 1.012], [20, 9, '#8a3227', 1.01], [66, 1.4, '#d8cdb2', 1.012]]) { const t = 1; put(loft([[y, lerp(9.8, 11.9, smooth(14, 40, y)) * k * t, lerp(11.6, 13.9, smooth(14, 40, y)) * k * t], [y + h, lerp(9.8, 11.95, smooth(14, 40, y + h)) * k * t, lerp(11.6, 13.95, smooth(14, 40, y + h)) * k * t]], 3, 28, () => _w0).rotateX(-Math.PI / 2), m, c); }
    part(unitCyl(1, 24, false), m, 0, L - .6, 0, 11, 1, 14, '#22272b'); for (let i = 0; i < 8; i++) part(UNIT.box, m, Math.sin(i * .8) * 8, L + hash2(i, 4) * 3, Math.cos(i * .8) * 10, 1.4, 6 + hash2(i, 9) * 7, 1.4, RUST[i % 3], { rx: hash2(i, 2) - .5, rz: hash2(i, 3) - .5 }); // torn plating at the break
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) part(unitCyl(1, 10, false), m, s * 11.9, 38 + k * 5.6, 0, .9, .5, .9, k % 3 ? '#0f1a20' : '#8dffd0', { rz: Math.PI / 2, emi: k % 3 ? 0 : .9 });
    solid(at(m, 0, 14, 0), at(m, 0, L, 0), r * .9); beam(at(m, 0, 52, 12), at(m, 0, 56, 36), .9, '#4b3a2c'); MAPB.push([x, z, r * 2, r * 2, 70]);
    for (const s of [-1, 1]) PLATES.push({ text: 'LUSI-TUNA', w: 26, m: m.clone().multiply(mat(s * 12.6, 58, 5.5, 0, s * Math.PI / 2, 0).multiply(mat(0, 0, 0, 0, 0, Math.PI / 2))) });
    const top = at(m, 0, L + 5, 0); lantern(top, 46);
  }
  { // a hull stripped to its ribs
    const L = 58, m = lie(664, -520, L, 1.2, .1, 1), W = 17, c = '#5a4030'; beam(at(m, 0, 1, -L / 2), at(m, 0, 1, L / 2), 1, c); for (let i = 0; i <= 10; i++) { const u = i / 10, w = W / 2 * Math.pow(Math.sin((u * .86 + .07) * Math.PI), .6), z = (u - .5) * L, h = 11 * (.55 + .45 * hash2(i, 8)); for (const s of [-1, 1]) { let a = at(m, 0, 1, z); for (const [k, y] of [[.7, .15], [1, .5], [.94, 1]]) { const b = at(m, s * w * k, 1 + y * h, z); beam(a, b, .5, c); if (y > .2) solid(a, b, .5); a = b; } } } at(m, 0, 0, 0, _p); MAPB.push([_p.x, _p.z, 30, 12, 20]);
  }
  { // the gate: an old whale who came to look at the ships and never left
    const x = 436, z = -505, b = '#d9d0b4', g = q => groundAt(x + q * .25, z + q), top = q => g(0) + 23 + Math.cos(q / 34) * 5 - 5; let a = V(x - 9, top(-36) - 5, z - 36);
    for (let q = -32; q <= 34; q += 3.6) { const p = V(x + q * .25, top(q), z + q); beam(a, p, 1.1, b); pBall(p.x, p.y, p.z, 1.7, b, { seg: 7 }); a = p; if (q < -24 || q > 24) continue; const w = 14 * Math.cos(q / 34) + 2; for (const s of [-1, 1]) { let c = p; for (let k = 1; k <= 6; k++) { const t = k / 6 * 2.5, e = V(p.x + s * Math.sin(t) * w, 0, p.z - k * .5); e.y = lerp(p.y, g(q) - 1, (1 - Math.cos(t)) / 1.8); beam(c, e, .75 - k * .06, b); if (k > 2) solid(c, e, .6); c = e; } } }
    const s = V(x + 12, g(44) + 5, z + 45); pBall(s.x, s.y + 1, s.z, 7, b, { sy: .8, seg: 14 }); for (const q of [-1, 1]) { beam(V(s.x + q * 5, s.y - 1, s.z), V(s.x + q * 2.4 + 5, s.y - 4, s.z + 23), 1.2, b, { top: .5 }); pBall(s.x + q * 5, s.y + 2.4, s.z + 3, 1.9, '#141d22', { seg: 9 }); } beam(V(s.x, s.y + 2, s.z + 3), V(s.x + 4, s.y - 1, s.z + 24), 2, b, { top: .3 }); colCyl(s.x, s.z, 6.5, s.y - 6, s.y + 6);
    glow(x, g(0) + 14, z, 26, '#7dffcf');
  }
  { // Mort's plot: anchors for headstones
    const X = 455, Z = -660; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = X + (i - 2) * 9.5 + (j % 2) * 3, z = Z + (j - 1.2) * 9.5; if ((Math.abs(i - 2) < 2 && j === 1) || (i === 2 && j === 2) || hash2(i, j + 40) < .12) continue; const g = groundAt(x, z), k = .8 + hash2(i, j) * .5, m = mat(x, g - .4, z, (hash2(i, j + 5) - .5) * .4, .3, (hash2(i, j + 9) - .5) * .5, k), c = hash2(j, i) < .5 ? '#5d666a' : '#6d4c3a'; part(UNIT.box, m, 0, 3, 0, .55, 6, .55, c); part(UNIT.box, m, 0, 4.9, 0, 3.4, .45, .45, c); for (const s of [-1, 1]) { part(UNIT.box, m, s * 1.1, .9, 0, 2.6, .55, .55, c, { rz: s * .5 }); part(unitCyl(0, 4, false), m, s * 2.2, 2, 0, .7, 1.4, .5, c, { rz: -s * .4 }); } part(UNIT.hoop, m, 0, 6.6, 0, .8, .8, 1.6, c); colCyl(x, z, .9, g, g + 5 * k); if ((i + j) % 3 === 0) lantern(V(x + 1.6, g + 1, z + 1.6), 9); }
    const g = groundAt(X, Z); YARD.mort = V(X, g + 5, Z);
  }
  for (const n of ['THE MARY NOSE', 'HMS SINKY', 'BOATY McBITEFACE', 'U-BOAT 4-2']) { const h = HULLS[n], p = at(h.m, 0, h.mid ? -h.H * .5 : h.H * .3, 0); POI.clams.push(p); }
}

// --- models -------------------------------------------------------------------------------------
const boneCol = '#e8e0c6', soulCol = col('#7dffcf');
function ghostShipGeo() { // the Flying Dutchfish
  const c = col('#8dffd8').multiplyScalar(2.6), d = col('#3fae97').multiplyScalar(2.2), g = [loft([[-30, 7, 8, 3], [-24, 9, 9, 1], [0, 10, 9], [18, 8, 9], [30, 2.4, 8, 2], [34, .2, 5, 4]], 18, 18, (z, a) => a < .9 ? d : c)];
  g.push(box(15, 7, 11, d, mat(0, 12, -24)), cyl(.3, .6, 20, 6, c, mat(0, 13, 40, .95)));
  for (const [z, h] of [[-13, 34], [4, 42], [19, 30]]) { g.push(cyl(.4, .7, h, 6, c, mat(0, 7 + h / 2, z))); for (const [k, w] of [[.48, 22], [.86, 15]]) { g.push(cyl(.3, .3, w, 5, c, mat(0, 7 + h * k, z, 0, 0, Math.PI / 2))); for (let i = 0; i < 7; i++) { const l = h * .33 * (.35 + .65 * hash2(i, z + k)); g.push(box(w / 7.4, l, .15, c, mat((i - 3) * w / 7, 7 + h * k - l / 2, z + 1 + Math.cos(i - 3)))); } } }
  return merge(g);
}
function ghostGeo() { // a drowned sailor, mostly bedsheet
  const c = col('#a8ffe4'), g = [ball(.8, c, mat(0, 1.2, 0), 14), cyl(.75, 1.15, 2.4, 14, (x, y) => c.clone().multiplyScalar(clamp(.6 + y * .35, .15, 1)), mat(0, 0, -.1)), cyl(.72, .72, .26, 14, WHITE, mat(0, 1.75, 0)), cyl(.86, .86, .1, 14, WHITE, mat(0, 1.62, 0))];
  for (const s of [-1, 1]) g.push(ball(.17, BLACK, mat(s * .3, 1.25, .7), 8), cyl(.12, .3, 1.6, 7, c, mat(s * 1, .45, .5, 1.1, 0, s * .35))); g.push(ball(.2, BLACK, mat(0, .85, .72, 0, 0, 0, .8, 1.3, .6), 8)); return merge(g);
}
const mortGeo = () => merge([CITIZENS.find(c => c.say === 'turtle').make(), ...hatGeo(0, .42, 1.62, .95, '#1a1c22', '#7dffcf', -.1), cyl(.3, .3, .5, 14, '#1a1c22', mat(0, .95, 1.56, -.1)), cyl(.05, .05, 1.5, 5, '#5a4030', mat(.95, .1, 1.3, 1.1)), cyl(.05, .05, .5, 5, '#3a3f44', mat(.95, .2, 1.98)), ball(.24, soulCol.clone().multiplyScalar(2.6), mat(.95, -.14, 1.98), 9)]);

// --- the residents and the Lost Souls job ---------------------------------------------------------
const MORT = 'Mort the Undertaker', MARROW = 'Captain Marrow';
const Yard = {
  on: false, held: 0, souls: [], sayT: 0, healT: 0, ghosts: [], night: 0,
  lines: {
    mort: ['Mind the anchors. They are occupied.', 'Business is dead. I love it.', 'Two hundred years old. Still the youngest here.', 'We do a lovely group rate.', 'Everyone checks in. Nobody tips.'],
    bess: ['Soup? It is mostly rust.', 'This boat was unsinkable. I have a brochure.', 'I moved for the quiet. Then the singing started.', 'Do not lean on that. Or that.', 'Four bedrooms, no roof, great light.'],
    ghost: ['Is it Tuesday?', 'Has anyone seen a lifeboat?', 'I was told there would be a band.', 'Women and children first, they said.', 'I can stop haunting any time I like.', 'Boo. Sorry. Habit.'],
  },
  init() {
    save.souls ||= 0; const add = (g, m, p, k) => { const o = new THREE.Mesh(g, m); o.position.copy(p); o.scale.setScalar(k); G.scene.add(o); return o; };
    const tm = bodyMat(2); tm.uB.value.y = .05; this.mort = add(mortGeo(), tm, YARD.mort, 1.9);
    const c = HULLS['THE CODFATHER II'], b = V(-c.W * .85, c.H * .62, -c.L * .06).applyMatrix4(c.m); b.y = Math.max(b.y, groundAt(b.x, b.z) + 3.5); const bm = bodyMat(1, {mer:true}); bm.uB.value.y = .12;
    this.bess = add(merGeo({ id: 2, silver: true, tail: '#8a5a7a', hat: 'bag' }), bm, b, 1.15); this.bessYaw = Math.atan2(b.x - c.m.elements[12], b.z - c.m.elements[14]);
    // things that glow and are not really there
    const gm = o => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, ...o }); m.defines = { GLOW: 1 }; return m; };
    this.ship = add(ghostShipGeo(), this.shipM = gm(), V(560, 85, -640), 1); this.ship.userData.nocast = true;
    this.gm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 }); const gg = ghostGeo(), names = Object.keys(HULLS); for (let i = 0; i < 9; i++) { const h = HULLS[names[i % names.length]], o = add(gg, this.gm, V(), 1.2); o.userData.nocast = true; this.ghosts.push({ o, x: h.m.elements[12], z: h.m.elements[14], r: 16 + hash2(i, 3) * 26, a: i * 2.4, v: (i % 2 ? 1 : -1) * (.05 + hash2(i, 6) * .06) }); }
    const sm = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), am = gm({ opacity: .4 }), aura = ball(1.7, soulCol, null, 28), sg = merge([ball(.8, soulCol.clone().multiplyScalar(1.6), null, 14), cyl(0, .7, 2.6, 10, soulCol.clone().multiplyScalar(.6), mat(0, 0, -1.7, -Math.PI / 2)), ...[-1, 1].map(s => ball(.17, '#04201a', mat(s * .3, .15, .75), 7))]);
    for (const k of ['THE MARY NOSE', 'HMS SINKY', 'U-BOAT 4-2', 'SHIP HAPPENS', 'BOATY McBITEFACE', 'LUSI-TUNA']) { const o = add(sg, sm, V(), 1.2); o.add(new THREE.Mesh(aura, am)); o.children[0].userData.nocast = true; o.visible = false; o.userData.nocast = true; this.souls.push({ o, h: HULLS[k], a: 0, got: false, tail: V() }); }
    this.plates(); this.mistK = 0;
  },
  plates() { // faded names, painted on the hulls
    const names = [...new Set(PLATES.map(p => p.text.trim()))], cv = document.createElement('canvas'), n = names.length; cv.width = 512; cv.height = n * 72; const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    names.forEach((t, i) => { let f = 62; x.font = `900 ${f}px "Barlow Condensed", Impact, sans-serif`; const w = x.measureText(t).width; if (w > 496) x.font = `900 ${f * 496 / w}px "Barlow Condensed", Impact, sans-serif`; x.fillStyle = '#e8dfc4'; x.fillText(t, 256, i * 72 + 38); });
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = .5 + hash2(i, 1) * .5; x.fillRect(hash2(i, 2) * 512, hash2(i, 3) * cv.height, 1 + hash2(i, 4) * 7, 1 + hash2(i, 5) * 3); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const M = new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const p of PLATES) { const i = names.indexOf(p.text.trim()), g = new THREE.PlaneGeometry(p.w, p.w * 72 / 512), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + 1 - u.getY(k)) / n); const o = new THREE.Mesh(g, M); o.applyMatrix4(p.m); o.userData.nocast = true; G.scene.add(o); }
  },
  busy() { return this.on; },
  otherJob() { return SideJobs.busy() || Market.busy(); },
  offer() { return G.mode === 'play' && !this.on && !War.on && !Gangs.war && !P.veh && !this.otherJob() && near(P.pos, this.mort.position, 11) ? `${MORT}: Lost Souls` : ''; },
  accept() {
    if (!this.offer()) return false; if (W.stars) { ui.note('Lose the cops first', 'Mort runs a quiet place'); return !findCar(); }
    Talk.start({ id: save.souls ? 'souls2' : 'souls', who: MORT, host: this.mort, eye: .7, reach: 2.8, size: 1.15, done: () => this.begin(), lines: save.souls ? [
      [MORT, 'They got out again. It is the draught.'],
      ['Vinnie', 'The same six?'],
      [MORT, 'Same six, same ships, same fee for repeat business. Catch them all and bring them back to me.']] : [
      [MORT, 'Ah. A visitor with a pulse. How unusual.'],
      ['Vinnie', 'I am not here to be buried.'],
      [MORT, 'Nobody ever is. Six of my residents have wandered off to haunt their old ships.'],
      ['Vinnie', 'You want me to catch ghosts.'],
      [MORT, 'Souls, please. They are quick, but they only fly in circles. Cut them off.'],
      [MORT, 'Catch all six and bring them back to me. Do be gentle.']] });
    return true;
  },
  begin() {
    this.on = true; this.held = 0; for (const [i, s] of this.souls.entries()) { s.got = false; s.a = i * 1.9; s.o.visible = true; this.place(s); }
    ui.big('LOST SOULS', '#7dffcf', 'Catch six souls and bring them back to Mort', 3.4);
  },
  // souls fly laps inside their ship, or round the one that stands on its nose
  place(s) { const { m, L, W, H, up, mid } = s.h, a = s.a; if (up) s.o.position.set(Math.sin(a) * 21, 52 + Math.sin(a * .7) * 22, Math.cos(a) * 21); else s.o.position.set(Math.sin(a) * W * (mid ? .16 : .2), mid ? Math.sin(a * 2) * 1.5 : H * .5, (s.h === HULLS['SHIP HAPPENS'] ? .24 : 0) * L + Math.cos(a) * L * (s.h === HULLS['SHIP HAPPENS'] ? .15 : .36)); s.o.position.applyMatrix4(m); s.o.position.y = Math.max(s.o.position.y, groundAt(s.o.position.x, s.o.position.z) + 2.2); },
  drop(why) { if (!this.on) return; this.on = false; this.held = 0; for (const s of this.souls) s.o.visible = false; if (why) ui.note(why, 'The souls went back to their ships. Mort will wait'); },
  reset() { this.drop(); save.souls = 0; },
  finish() {
    const pay = save.souls ? 300 : 1000; this.drop(); save.souls++; P.cash += pay; P.hp = 100; FX.flash(this.mort.position, 14, [.5, 1, .8], .8); Sound.star(); ui.big('SOULS AT REST', '#7dffcf', money(pay), 4); store();
    ui.phone(MORT, save.souls > 1 ? 'All six, home again. Until the next draught.' : 'All six, tucked in. You have a gentle touch for something with that many teeth. I shall hold a plot for you. No rush.');
  },
  update(dt) {
    const day = OC.oT.value.y, here = inYard(P.pos, 60) && P.pos.y < SURF, play = G.mode === 'play', t = G.t; this.night = smooth(.5, .12, day);
    this.mort.visible = this.bess.visible = P.pos.distanceToSquared(this.mort.position) < 420 * 420; const face = (o, home) => { const d = near(o.position, P.pos, 30), y = d ? Math.atan2(P.pos.x - o.position.x, P.pos.z - o.position.z) : home; o.rotation.y += angDiff(o.rotation.y, y) * Math.min(1, dt * 3); };
    if (this.mort.visible) { face(this.mort, .6 + Math.sin(t * .2) * .5); face(this.bess, this.bessYaw); this.mort.position.y = YARD.mort.y + Math.sin(t * .9) * .5; this.mort.material.uB.value.x = t * 2; this.bess.material.uB.value.x = -t * 3; }
    // ghosts come out after dark
    const vis = this.night > .02 && G.cam.pos.y < SURF + 60; this.ship.visible = vis; if (vis) { const a = t * .035, o = this.ship; o.position.set(YARD.x + Math.sin(a) * 175, 92 + Math.sin(t * .4) * 3, YARD.z + Math.cos(a) * 88); o.rotation.set(Math.sin(t * .5) * .04, Math.atan2(Math.cos(a) * 175, -Math.sin(a) * 88), Math.sin(t * .37) * .06); this.shipM.opacity = this.night * (.7 + .12 * Math.sin(t * 1.7)); }
    this.gm.opacity = this.night * .62; for (const g of this.ghosts) { g.o.visible = vis; if (!vis) continue; g.a += g.v * dt * (near(g.o.position, P.pos, 12) ? 3 : 1); const x = g.x + Math.sin(g.a) * g.r, z = g.z + Math.cos(g.a) * g.r; g.o.position.set(x, groundAt(x, z) + 6 + Math.sin(t + g.a * 3) * 1.5, z); g.o.rotation.y = g.a + (g.v > 0 ? Math.PI / 2 : -Math.PI / 2); }
    if (play && here && t > this.sayT) { const by = [[this.mort, 'mort', 20], [this.bess, 'bess', 20], ...(this.night > .4 ? this.ghosts.map(g => [g.o, 'ghost', 24]) : [])].find(([o, , r]) => near(o.position, P.pos, r)); if (by) { ui.say(pick(this.lines[by[1]]), by[0].position); this.sayT = t + rnd(5, 9); } else this.sayT = t + .5; }
    if (play && !W.stars && P.hp < 100 && near(P.pos, this.bess.position, 10)) { P.hp = Math.min(100, P.hp + 25 * dt); ui.noteOnce('soup', "Bess's rust soup", 'It tastes awful and it works'); }
    if (play && here && !this.on) ui.phoneOnce('yard', 'Cousin Hammer', 'That is the Ship Graveyard. An old turtle called Mort runs it, M on your map. Watch out for the Skeleton Crew. They are all bone and no manners.');
    if (this.on) this.job(dt);
  },
  job(dt) {
    if (G.mode === 'down') return this.drop('You went down'); if (War.on) return this.drop('The navy needs dealing with'); if (G.mode !== 'play') return; let k = 0;
    for (const s of this.souls) {
      const o = s.o; if (s.got) { const i = k++; _yv.copy(P.pos).addScaledVector(P.fwd, -(5 + i * 2.6)); _yv.x += Math.sin(G.t * 3 + i * 2) * .9; _yv.y += 1.4 + Math.cos(G.t * 2.6 + i * 2) * .9; o.position.lerp(_yv, 1 - Math.exp(-(7 - i * .5) * dt)); o.lookAt(P.pos); continue; }
      const close = near(o.position, P.pos, 26); s.sp = damp(s.sp || 8, close ? 21 : 8, 3, dt); _yv.copy(o.position); s.a += s.sp / (s.h.up ? 21 : s.h.L * .28) * dt; this.place(s); _yw.copy(o.position).multiplyScalar(2).sub(_yv); o.lookAt(_yw); if (close) ui.noteOnce('soul', 'A lost soul', 'It flies in laps. Cut it off');
      if (near(o.position, P.pos, P.veh ? P.veh.d.r + 3 : 4.6)) { s.got = true; this.held++; FX.flash(o.position, 7, [.5, 1, .8], .5); FX.bubbles(o.position, 20, 6, .4); Sound.star(); ui.pop(`SOUL ${this.held} OF 6`, o.position.clone()); if (this.held === 3 && !Gangs.war && Gangs.owner(TURF.find(t => t.id === 'yard')) === 'bones') { Gangs.mad('bones', 45); ui.phone(MARROW, 'Those be MY lost souls, shark! Finders keepers! Skeleton Crew, fetch!'); } if (this.held === 6) ui.phone(MORT, 'That is everyone. Bring them home, please. No detours through any propellers.'); }
    }
    if (this.held === 6 && near(P.pos, this.mort.position, 12)) this.finish();
  },
  mist(cam) { // the water is thicker and greener here. Runs after updateSky, which sets the colours afresh each frame
    const k = cam.y > SURF ? 0 : 1 - smooth(0, 90, rectD(cam.x, cam.z, YARD.x - 210, YARD.z - 115, YARD.x + 210, YARD.z + 115)); if (k <= 0) return; OC.oT.value.z *= 1 + .3 * k; const f = (u, r, g, b) => { u.value.x *= lerp(1, r, k); u.value.y *= lerp(1, g, k); u.value.z *= lerp(1, b, k); }; f(OC.oMid, .72, .95, .8); f(OC.oUp, .8, .95, .85); f(OC.oDown, .8, 1, .85);
  },
  radar(edge) {
    if (War.on) return; if (!this.on) { if (!this.otherJob()) edge(this.mort.position.x, this.mort.position.z, 12, '#7dffcf', 'M'); return; }
    for (const s of this.souls) if (!s.got) edge(s.o.position.x, s.o.position.z, 9, '#7dffcf', ''); if (this.held === 6) edge(this.mort.position.x, this.mort.position.z, 13, '#7dffcf', 'M');
  },
  hud() { const e = $('soulgoal'), show = this.on && G.mode === 'play'; e.hidden = !show; if (!show) return; const t = this.held < 6 ? `Lost Souls: ${this.held} of 6 caught` : `Bring them to Mort, ${Math.round(this.mort.position.distanceTo(P.pos))} m`; if (e.textContent !== t) e.textContent = t; },
};
const _yv = V(), _yw = V();
