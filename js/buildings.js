// ---------------------------------------------------------------------------
// buildings.js: the city's towers, shops and houses.
//
// Everything is measured against the residents. A mermaid is 5 units from nose to
// tail and 1 across the shoulders, so doors are 3.4 wide and 5 tall, a storey is
// FLOOR and a lobby is LOBBY. Heights are always a whole number of storeys, and
// put() in world.js fits a whole number of windows to every wall.
//
// world.js calls these while it lays out the streets. The layout uses srand(), so
// each function has to keep making the same number of srand() calls. Anything
// extra takes its random numbers from own(x, z).
// ---------------------------------------------------------------------------
const FLOOR = 4.8, LOBBY = 7.2;
// window styles: the widths here must match the ones in the shader in world.js
const PUNCHED = 0, GLASS = 1, RIBBON = 2, ARCHED = 3, BALCONY = 4, SHOPFRONT = 5, PANE = 6, BAY = [2.6, 1.7, 2.4, 3.2, 3.6, 3.9, 1];
let MASON = 0; // -1 while something of stone is being built, so that brown stone is not taken for timber
const STONE = ['#b8ab92', '#a58672', '#9ba39c', '#935f4e', '#c2baa8', '#8d959c', '#a8906c', '#7d6a62'], STEEL = ['#4a5f68', '#3b4d57', '#5b6a70', '#4c5866', '#46605e'];
const TRIM = '#b9b1a0', COPPER = '#5f8f80', DARK = '#33434e', BRASS = '#a88a54', LAMP = '#ffdca0';
const aged = (c, k = .5) => col(c).lerp(col('#9a8d78'), k);   // paint and shell that have been under water for years
const own = (x, z) => { let i = 0; const f = (a = 0, b = 1) => a + (b - a) * hash2(x * .37 + ++i * 7.13, z * .53 + i * 3.31); f.of = L => L[Math.floor(f() * L.length)]; return f; };
const finRoof = fin([-1, 0, 1, 0, .75, .5, .72, 1.3, .1, 1, -.5, .5], .16, 'yz', '#fff'); finRoof.solid = { k: 'box', x: .08, y: .5, z: .8, up: .5 };

// One wall of a building. side 0 faces +z, 1 +x, 2 -z, 3 -x. The function it returns
// places a box by distance along the wall, height, and how far it stands out.
function wall(x, z, w, d, side) {
  const nx = Math.round(Math.sin(side * Math.PI / 2)), nz = Math.round(Math.cos(side * Math.PI / 2)), odd = side % 2, half = (odd ? w : d) / 2;
  const at = (u, out) => [x + nx * (half + out) + nz * u, z + nz * (half + out) - nx * u];
  const f = (u, y, out, W, H, D, c, o) => { const [px, pz] = at(u, out); pBox(px, y, pz, odd ? D : W, H, odd ? W : D, c, o); };
  return Object.assign(f, { at, len: odd ? d : w });
}
// the walls of a building that face a street, rather than an alley inside the block
function streetSides(x, z) {
  const u = x - (Math.floor(x / PITCH) + .5) * PITCH, v = z - (Math.floor(z / PITCH) + .5) * PITCH;
  return Math.abs(u) < 2 ? [0, 1, 2, 3] : [v > 0 ? 0 : 2, u > 0 ? 1 : 3];
}
// the colour and options of a pane of glass with a room behind it. y = floor of that room. home: a house and not a shop
const roomPane = (x, z, y = 0, home = 1) => ['#1b3541', { win: 1 + home * 50 + (hash2(x * 1.3, z * .7 + y) * 48 | 0), style: PANE, fh: 1, y0: y }];
function door(f, trim, canopy = true) {
  const [dark, glass] = roomPane(...f.at(0, 0), 0, 0);
  f(0, 0, .9, 6.4, .3, 2.2, '#8d9a9c');
  for (const s of [-1, 1]) {
    f(s * 2.1, 0, .35, .75, 5.9, .9, trim); f(s * .87, .3, .2, 1.66, 5, .2, '#1b3541'); f(s * .87, 1.1, .32, 1.1, 3.7, .06, dark, { ...glass, u0: ROOM.W / 2 + s * .87 });
    f(s * .2, 2, .44, .1, 1.3, .12, BRASS); f(s * 3.1, 4, .55, .4, 1, .5, LAMP, { emi: .85 });
  }
  f(0, 5.3, .35, 4.95, .7, .9, trim);
  if (canopy) { f(0, 6.15, 1.5, 6.8, .32, 3, DARK, { solid: 1 }); /* solid, or the camera ends up looking at its underside */ f(0, 6.2, 3.02, 6.9, .2, .1, BRASS); f(0, 6.06, 1.9, 5, .1, .3, LAMP, { emi: .7 }); }
}
function podium(x, z, w, d, stone, neon, seed, R) {
  const W = w + 1.4, D = d + 1.4, street = streetSides(x, z);
  pBox(x, 0, z, W, LOBBY - .7, D, stone, { win: seed, style: SHOPFRONT, fh: LOBBY }); pBox(x, 0, z, W + .5, .85, D + .5, DARK);
  pBox(x, LOBBY - .7, z, W + .9, .7, D + .9, TRIM); pBox(x, LOBBY - .98, z, W + .66, .12, D + .66, neon, { emi: .5 });
  for (let s = 0; s < 4; s++) {
    const f = wall(x, z, W, D, s), n = Math.round(f.len / (BAY[SHOPFRONT] * 2)), open = street.includes(s);
    for (let i = 0; i <= n; i++) f((i / n - .5) * (f.len - .6), .4, .1, .95, LOBBY - 1.1, .7, stone); // piers between the shop windows
    if (!open) continue; door(f, TRIM);
    const cloth = aged(R.of(PASTEL), .6); for (const a of [-1, 1]) { const u = a * (f.len / 4 + 1.9), aw = f.len / 2 - 5.6; if (aw < 3) continue; f(u, 5.25, .95, aw, .22, 1.7, cloth, { solid: 1 }); f(u, 4.75, 1.78, aw, .6, .1, TRIM); }
  }
  colBox(x, z, W + .9, D + .9, 0, LOBBY);
}
const ledge = (x, y, z, w, d, c = TRIM, h = .7) => pBox(x, y, z, w, h, d, c);
// a block of whole storeys, with its own collision so nothing invisible is left around it
function storeys(x, z, w, d, y, n, c, style, seed) { const h = n * FLOOR; pBox(x, y, z, w, h, d, c, { win: seed, style, y0: LOBBY }); colBox(x, z, w + .3, d + .3, y, y + h); return y + h; }
// ribs lying on a dome of radius r squashed by sy
function ribs(x, y, z, r, sy, n, m, t, c) { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n * TAU, e = (j + .5) / m * 1.45, l = 1.55 / m * r * Math.hypot(Math.sin(e), sy * Math.cos(e)); put(UNIT.box, mat(x + Math.sin(a) * Math.cos(e) * r, y + Math.sin(e) * r * sy, z + Math.cos(a) * Math.cos(e) * r, 0, a).multiply(mat(0, 0, 0, Math.atan2(-Math.sin(e), sy * Math.cos(e)), 0, 0, t, l, t)), c); } }
function piers(x, z, w, d, y, h, gap, c, t = .7) { for (let s = 0; s < 4; s++) { const f = wall(x, z, w, d, s), n = Math.max(1, Math.round(f.len / gap)); for (let i = s % 2 ? 1 : 0; i <= n - (s % 2); i++) f((i / n - .5) * f.len, y, .08, t, h, t, c); } }
function rooftop(x, z, w, d, y, R) { // parapet, stairs, tanks, vents, and whatever has grown there
  for (let s = 0; s < 4; s++) { const f = wall(x, z, w, d, s); f(0, y, -.2, f.len + .2, 1.3, .5, TRIM); }
  const k = Math.min(w, d), sx = R() < .5 ? 1 : -1; if (k < 9) return;
  pBox(x - sx * w * .22, y, z + d * .2, 4.2, 5.4, 4.2, '#93a3a5'); pBox(x - sx * w * .22, y, z + d * .2 + 2.12, 1.9, 4.6, .1, '#22404b');
  const r = k * .1 + .5, tx = x + sx * w * .22, tz = z - d * .2; { const was = MASON; MASON = 0; pCyl(tx, y + 1.8, tz, r, 4, '#6f5344', { seg: 12 }); MASON = was; } pCyl(tx, y + 5.8, tz, r * 1.1, 1.6, COPPER, { seg: 12, top: .1 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pBox(tx + a * r * .6, y, tz + b * r * .6, .25, 1.9, .25, DARK);
  for (let i = 0; i < 2; i++) pBox(x + sx * w * .2, y, z + d * (.1 + i * .17), 2.6, 1.5, 1.7, '#7f9197');
  for (let i = 0; i < 4; i++) pBall(x + R(-.36, .36) * w, y + .3, z - d * R(.28, .4), R(.5, 1.2), R.of(['#8f5648', '#96754a', '#6f5a70', '#5a7358']), { seg: 6, sy: .8 });
}

const KINDS = {
  // stone, stepped back twice, with piers running up to a lit crown
  deco(x, z, w, d, n, R, seed) {
    const c = R.of(STONE), p = col(c).multiplyScalar(1.12), a = Math.ceil(n * .52), b = Math.ceil((n - a) * .6), e = n - a - b; let y = LOBBY, W = w, D = d;
    [a, b, e].forEach((k, i) => { if (!k) return; const y0 = y; y = storeys(x, z, W, D, y, k, c, PUNCHED, seed); piers(x, z, W, D, y0, y - y0 + 1.6, BAY[0] * 2, p, i ? .6 : .8); ledge(x, y - .5, z, W + .5, D + .5, TRIM, .8); W *= .78; D *= .78; });
    W *= .82; D *= .82; ledge(x, y, z, W, D, c, 2.6); pBox(x, y + 2.6, z, W * 1.04, .3, D * 1.04, LAMP, { emi: .6 }); ledge(x, y + 2.9, z, W * .7, D * .7, c, 2.4); pCyl(x, y + 5.3, z, W * .34, 5, COPPER, { seg: 8, top: .12 }); pCyl(x, y + 10, z, .35, 9, BRASS, { seg: 6, top: .2 }); glow(x, y + 19, z, 9, '#ff5a5a');
    colBox(x, z, W, D, y, y + 5.3); return y + 10;
  },
  // glass, two slabs of different heights slipped past each other
  glass(x, z, w, d, n, R, seed) {
    const c = R.of(STEEL), low = Math.max(1, Math.round(n * R(.62, .8))), s = R() < .5 ? 1 : -1, W = w * .6, y1 = storeys(x - s * w * .19, z, w * .62, d * .9, LOBBY, low, c, GLASS, seed), y = storeys(x + s * w * .19, z, W, d, LOBBY, n, c, GLASS, seed + 1), hx = x + s * w * .19;
    for (const [X, DD, H, ww] of [[x - s * w * .19, d * .9, y1, w * .62], [hx, d, y, W]]) for (const a of [-1, 1]) for (const b of [-1, 1]) pBox(X + a * ww / 2, LOBBY, z + b * DD / 2, .5, H - LOBBY + 1.3, .5, '#8f9ca1');
    for (let k = 8; k < n - 2; k += 8) ledge(hx, LOBBY + k * FLOOR - .3, z, W + .5, d + .5, '#8f9ca1', .6); // plant floors
    ledge(hx, y, z, W + .3, d + .3, '#8f9ca1', 1.3); ledge(hx, y + 1.3, z, W * .72, d * .72, c, 3); for (let i = 0; i < 3; i++) pBox(hx, y + 4.3, z + (i - 1) * d * .2, W * .4, 1.3, d * .1, '#7f9197'); pBox(hx, y + 4.2, z, W * .74, .2, d * .74, '#7df3ff', { emi: .55 }); pCyl(hx, y + 4.4, z, .3, 13, '#dfe7ea', { top: .2, seg: 6 }); glow(hx, y + 17, z, 9, '#ff5a5a');
    rooftop(x - s * w * .19, z, w * .56, d * .84, y1, R); return y + 4;
  },
  // round, with arched windows, a ring every few floors and a ribbed dome
  round(x, z, w, d, n, R, seed) {
    const r = Math.min(w, d) / 2, c = R.of(STONE), h = n * FLOOR, y = LOBBY + h; pCyl(x, LOBBY, z, r, h, c, { win: seed, style: ARCHED, y0: LOBBY, seg: 28 }); colCyl(x, z, r + .2, LOBBY, y);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; put(UNIT.box, mat(X, LOBBY + h / 2, Z, 0, a, 0, .8, h, .9), TRIM); }
    ribs(x, y + 1, z, r * .95, .95, 8, 3, .45, TRIM);
    for (let k = 4; k <= n; k += 4) pCyl(x, LOBBY + k * FLOOR - .3, z, r + .55, .6, TRIM, { seg: 28 }); pCyl(x, y, z, r + .7, 1, TRIM, { seg: 28 });
    pDome(x, y + 1, z, r * .94, '#6d9c93', { emi: .05, seg: 20, sy: .95 }); pCyl(x, y + r * .88, z, r * .2, 2.6, TRIM, { seg: 8 }); pCyl(x, y + r * .88 + 2.6, z, r * .26, 3, COPPER, { seg: 8, top: .06 }); glow(x, y + r + 2, z, 10, '#8ffff0'); colCyl(x, z, r * .7, y, y + r * .8); return y + r;
  },
  // every floor turned a little further than the one below, like a whelk
  twist(x, z, w, d, n, R, seed) {
    const c = R.of(STEEL), k = Math.min(w, d), y = LOBBY + n * FLOOR, turn = R() < .5 ? .07 : -.07;
    for (let i = 0; i < n; i++) { const s = k * lerp(.8, .62, i / n), a = i * turn, Y = LOBBY + i * FLOOR; put(UNIT.box, mat(x, Y + FLOOR / 2, z, 0, a, 0, s, FLOOR, s), c, { win: seed, style: GLASS, y0: LOBBY }); put(UNIT.box, mat(x, Y, z, 0, a, 0, s + 1, .5, s + 1), TRIM); }
    const s = k * .62, a = n * turn; put(UNIT.box, mat(x, y + .4, z, 0, a, 0, s + 1, .9, s + 1), TRIM); pCyl(x, y + .8, z, s * .4, 7, COPPER, { seg: 10, top: .05 }); pBall(x, y + 8.6, z, 1, '#8ffff0', { emi: 1, seg: 8 }); glow(x, y + 8.6, z, 13, '#8ffff0');
    colCyl(x, z, k * .45, LOBBY, LOBBY + n * FLOOR / 2); colCyl(x, z, k * .38, LOBBY + n * FLOOR / 2, y + 1); return y + 8;
  },
  // offices: long bands of glass between solid ends, and a dorsal fin on the roof
  slab(x, z, w, d, n, R, seed, ry, neon) {
    const c = R.of(STONE), y = storeys(x, z, w, d, LOBBY, n, c, RIBBON, seed), p = col(c).multiplyScalar(.82), h = y - LOBBY;
    for (const a of [-1, 1]) for (const b of [-1, 1]) pBox(x + a * (w / 2 - .9), LOBBY, z + b * (d / 2 - .9), 2.6, h + 1.4, 2.6, p);
    for (let k = 1; k < n; k++) pBox(x, LOBBY + k * FLOOR + .55, z, w + .7, .22, d + .7, TRIM); // sun shades
    rooftop(x, z, w, d, y, R); ledge(x, y, z, w * .3, d * .3, p, 3); put(finRoof, mat(x, y + 2.6, z, 0, ry, 0, w * .3), c); glow(x, y + 5, z, 12, neon); return y + 3;
  },
  // flats: tall windows that open on to balconies
  flats(x, z, w, d, n, R, seed, ry, neon) {
    const c = R.of(STONE), y = storeys(x, z, w, d, LOBBY, n, c, BALCONY, seed), rail = R.of([DARK, '#5f8f8c', '#a86f5c']);
    for (let s = 0; s < 4; s++) { const f = wall(x, z, w, d, s), m = Math.max(2, Math.round(f.len / BAY[BALCONY])), b = f.len / m, wide = b * (n > 9 ? m - 2 : 1) - .5; if (!streetSides(x, z).includes(s)) continue;
      const us = n > 9 ? [0] : m < 5 ? [-(m - 1) / 2 * b, (m - 1) / 2 * b] : [-(m - 1) / 2 * b, m % 2 ? 0 : b / 2, (m - 1) / 2 * b];
      for (let k = 0; k < n; k++) for (const u of us) { const Y = LOBBY + k * FLOOR; f(u, Y - .1, .95, wide, .28, 1.9, TRIM, { solid: 1 }); f(u, Y + 1.25, 1.82, wide, .12, .12, rail); f(u, Y + .4, 1.84, wide, .62, .06, rail); if (R() < .3) f(u + R(-.3, .3) * wide, Y + .18, 1.3, .7, R(.7, 1.3), .7, R.of(['#4f6b4e', '#5f7a4a', '#7a5a48'])); } }
    for (let k = 3; k < n; k += 3) ledge(x, LOBBY + k * FLOOR - .25, z, w + .3, d + .3, TRIM, .3);
    ledge(x, y - .2, z, w + 1, d + 1, TRIM, .8); rooftop(x, z, w, d, y + .5, R); glow(x, y + 4, z, 8, neon); return y + 1;
  },
};
function tower(x, z, w, d, h) {
  srand(); const seed = sr(1, 90) | 0, k = srand(), neon = spick(NEON), R = own(x, z), tall = h > 60;
  const n = Math.max(2, Math.round((Math.min(tall ? h * 1.12 : h, 140) - LOBBY) / FLOOR)); let kind, ry = 0, top = neon;
  if (k < .3) kind = n > 12 && R() < .4 ? 'twist' : 'round'; else if (k < .7) kind = R() < (tall ? .55 : .7) ? 'deco' : 'glass';
  else { ry = spick([0, Math.PI / 2]); top = spick(NEON); kind = R() < (tall ? .35 : .6) ? 'flats' : 'slab'; }
  MAPB.push([x, z, w, d, h]); MASON = -1; podium(x, z, w, d, R.of(STONE), neon, seed, R); KINDS[kind](x, z, w, d, n, R, seed, ry, top); MASON = 0;
}

function shop(x, z, w, d, h, name, ry, c) {
  const n = spick(NEON), cloth = aged(spick(PASTEL), .45), n2 = spick(NEON), R = own(x, z), up = Math.max(0, Math.round((h - LOBBY) / FLOOR)), H = LOBBY + up * FLOOR, fz = Math.cos(ry), front = fz > 0 ? 0 : 2, seed = 1 + (R() * 89 | 0), wallC = col(c).lerp(col('#8f8a80'), .5);
  MASON = -1; pBox(x, 0, z, w, LOBBY, d, wallC, { win: seed, style: SHOPFRONT, fh: LOBBY }); if (up) pBox(x, LOBBY, z, w, up * FLOOR, d, wallC, { win: seed, style: R.of([PUNCHED, ARCHED, PUNCHED, RIBBON]), y0: LOBBY });
  pBox(x, 0, z, w + .4, .85, d + .4, DARK); ledge(x, LOBBY - .45, z, w + .7, d + .7, TRIM, .6); if (up) ledge(x, H - .3, z, w + .6, d + .6, TRIM, .6);
  colBox(x, z, w, d, 0, H + 1); MAPB.push([x, z, w, d, h]);
  for (let s = 0; s < 4; s++) { const f = wall(x, z, w, d, s), m = Math.round(f.len / 7.8); for (let i = 0; i <= m; i++) f((i / m - .5) * (f.len - .5), .4, .1, .9, H - .6, .6, wallC); }
  rooftop(x, z, w, d, H, R); for (const a of [-1, 1]) for (const b of [-1, 1]) pBox(x + a * (w / 2 + .5), .9, z + b * (d / 2 + .5), .28, H + .3, .28, n, { emi: 1.1 });
  for (let s = 0; s < 4; s++) { const f = wall(x, z, w, d, s); f(0, H + 1.2, .45, f.len + 1, .28, .28, n, { emi: 1 }); } // neon tubes along the roof line
  const f = wall(x, z, w, d, front); door(f, TRIM, false);
  for (const a of [-1, 1]) { const u = a * (w / 4 + 1.7), aw = w / 2 - 4.6, m = 6; for (let i = 0; i < m; i++) { f(u + ((i + .5) / m - .5) * aw, 5.3, 1.2, aw / m, .22, 2.2, i % 2 ? TRIM : cloth); f(u + ((i + .5) / m - .5) * aw, 4.8, 2.26, aw / m, .6, .1, i % 2 ? TRIM : cloth); } } // striped awnings
  { const [a, b] = f.at(0, 1.2); for (const s of [-1, 1]) colBox(a + s * (w / 4 + 1.7), b, w / 2 - 4.6, 2.2, 5.2, 5.6); }
  const sy = up ? LOBBY + 2.7 : H + 3.6; for (const a of [-1, 1]) f(a * w * .3, sy - 3, .4, .3, 4, .5, DARK);
  MASON = 0; sign(name, ...(([a, b]) => [a, sy, b])(f.at(0, .95)), ry, Math.min(26, w * .9), n, n2); glow(...(([a, b]) => [a, Math.min(sy, 12), b])(f.at(0, 4)), 15, n);
}

// Roofs grown by real molluscs, one unit across. Each is made once, with its growth lines and bands in the paint
const SHELLS = {
  get turret() { // a tube that winds upward and narrows by the same share every turn
    const turns = 5.2, nu = 92, nv = 9, at = (i, j) => { const u = i / nu, th = u * turns * TAU, k = Math.pow(.63, u * turns), a = j / nv * TAU, t = .47 * k, q = .54 * k, out = Math.cos(a) * t * 1.04 + .03 * k * Math.cos(a * 2), up = Math.sin(a) * t * .94; return [Math.sin(th) * (q + out), 2.02 - 1.75 * k + up, Math.cos(th) * (q + out)]; };
    return shellGeo(this, 'turret', nu, nv, at, (i, j, n) => { const a = j / nv * TAU; return .74 + .26 * Math.cos(a - .5) * .6 - .2 * (Math.sin(i * 1.9) > .55 ? 1 : 0) * (.4 + n) + .22 * (n - .5) - (j === 7 || j === 2 ? .17 : 0); }, true);
  },
  get scallop() { // the hinge is at the back (-z); ribs run from it over the dome
    const nu = 14, nv = 96, at = (i, j) => { const u = i / nu, a = (j / nv) * TAU, rib = .5 + .5 * Math.cos(a * 15), R = u * (1 + .035 * rib * u), x = Math.sin(a) * R, z = Math.cos(a) * R * .98; return [x, Math.pow(Math.max(1 - Math.pow(u, 1.7), 0), .72) * (1 - .17 * z) + .055 * rib * u * (1 - u * .4), z]; };
    return shellGeo(this, 'scallop', nu, nv, at, (i, j, n) => .62 + .34 * (.5 + .5 * Math.cos(j / nv * TAU * 15)) - .2 * (i % 4 === 3 ? 1 : 0) + .28 * (n - .5));
  },
  get limpet() {
    const nu = 11, nv = 76, at = (i, j) => { const u = i / nu, a = j / nv * TAU, rib = Math.abs(Math.sin(a * 9.5 + .4 * Math.sin(a * 3))), R = u * (1 + .07 * (rib - .5) * u + .05 * Math.sin(a * 2 + 1)); return [Math.sin(a) * R, 1.02 - Math.pow(u, 1.25) * (1 + .03 * (i % 3)) + .05 * rib * u, Math.cos(a) * R - .1 * (1 - u)]; };
    return shellGeo(this, 'limpet', nu, nv, at, (i, j, n) => .6 + .3 * Math.abs(Math.sin(j / nv * TAU * 9.5)) - .14 * (i % 3 === 2 ? 1 : 0) + .35 * (n - .5));
  },
};
function shellGeo(owner, name, nu, nv, at, shade, tube) { // a smooth sheet with paint, ready for put()
  const pos = [], rgb = [], ix = [], w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = at(i, j), n = noise(p[0] * 5 + 9, p[2] * 5 + p[1] * 7 + 9), k = clamp(shade(i, j, n), .2, 1.1); pos.push(...p); rgb.push(k, k * (.97 + .03 * n), k * (.9 + .1 * n)); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; tube ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * w, b = a + nv, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } // no seam where it closes
  const out = g.toNonIndexed(); out.solid = { turret: { cyl: { top: .28, seg: 12 }, x: .97, y: .95, up: .9 }, scallop: { k: 'dome', x: 1, y: .5, z: 1, up: .5 }, limpet: { cyl: { top: .25, seg: 12 }, x: 1, y: .52, up: .5 } }[name]; Object.defineProperty(owner, name, { value: out }); return out;
}

function shellHouse(x, z, r) {
  const c = aged(spick(PASTEL), .55), k = srand(), a = spick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), g = groundAt(x, z), R = own(x, z), Y = g + 5.8, cream = '#c4b79f'; let top; MAPB.push([x, z, r * 1.7, r * 1.7, 8]);
  const on = (t, y, out, W, H, D, q, o) => put(UNIT.box, mat(x + Math.sin(a + t) * (r + out), y + H / 2, z + Math.cos(a + t) * (r + out), 0, a + t, 0, W, H, D), q, o);
  pCyl(x, g - 1, z, r + .35, 1.7, '#8d9a9c', { seg: 16 }); pCyl(x, g - 1, z, r, 6.8, '#a89c86', { seg: 16 }); pCyl(x, Y - .5, z, r + .22, .42, '#8f8570', { seg: 16 });
  const tint = (t, q = 0) => col('#ffffff').lerp(col(cream), q).multiply(c).lerp(col(cream), t);
  if (k < .4) { // turret shell: one tube wound up to a point
    const s = r * 1.1; put(SHELLS.turret, mat(x, Y - r * .1, z, 0, a + R(0, TAU), 0, s, s, s), tint(.3)); top = r * 1.9;
  } else if (k < .72) { // scallop: ribs fanning out from the hinge at the back
    put(SHELLS.scallop, mat(x, Y - .1, z, 0, a, 0, r * 1.07, r * .8, r * 1.07), tint(.35)); pBall(x - Math.sin(a) * r * .86, Y + r * .22, z - Math.cos(a) * r * .86, r * .2, tint(.5), { seg: 9, sy: .8 }); top = r * .74;
  } else { // limpet: a worn, ridged cone with a stone chimney
    put(SHELLS.limpet, mat(x, Y - .15, z, 0, a + .4, 0, r * 1.07, r * 1.02, r * 1.07), tint(.3)); pCyl(x + r * .42, Y + r * .3, z, .62, r * .75, '#7d6f63', { seg: 9, top: .86 }); pCyl(x + r * .42, Y + r * 1.05, z, .74, .3, '#5f554c', { seg: 9 }); top = r;
  }
  // front door, lamp, path and round windows
  on(0, g, .05, 3.5, 5.3, .7, cream); on(0, g + .3, .32, 2.5, 4.7, .3, R.of(['#3b5a5e', '#6e4038', '#3d4a62', '#5f4c31'])); on(0, g + 2.9, .5, 1.3, 1.3, .06, ...roomPane(x, z, g)); on(.06, g + 2.2, .55, .22, .3, .15, BRASS); on(0, g, 1.3, 3.6, .3, 2, '#b7b7a8');
  on(2.6 / r, g + 4, .3, .45, .8, .5, LAMP, { emi: .9 });
  for (const t of [-1.05, 1.05, 2.1, -2.1, Math.PI]) { const X = x + Math.sin(a + t) * r, Z = z + Math.cos(a + t) * r; put(unitCyl(1, 12, false), mat(X, g + 3.2, Z, Math.PI / 2, 0, -(a + t), 1.35, .5, 1.35), aged(cream, .55)); put(unitCyl(1, 12, false), mat(X, g + 3.2, Z, Math.PI / 2, 0, -(a + t), 1.02, .66, 1.02), ...roomPane(x + t, z, g)); on(t, g + 2.2, .3, .14, 2, .12, cream); on(t, g + 3.13, .3, 2, .14, .12, cream); }
  colCyl(x, z, r + .1, g - 1, Y); colCyl(x, z, r * .72, Y, Y + top * .8);
}

// police station and hospital: a colonnade with a door on both streets
function civic(x, z, w, d, n, c, style, seed) {
  const y = LOBBY + (n - 1) * FLOOR; pBox(x, 0, z, w, LOBBY, d, c, { win: seed, style: SHOPFRONT, fh: LOBBY }); pBox(x, LOBBY, z, w, y - LOBBY, d, c, { win: seed, style, y0: LOBBY });
  pBox(x, 0, z, w + .6, .85, d + .6, DARK); ledge(x, LOBBY - .4, z, w + 1, d + 1); ledge(x, y - .3, z, w + 1, d + 1); colBox(x, z, w, d, 0, y + 1);
  piers(x, z, w, d, .4, y, 7.8, col(c).multiplyScalar(1.1), .9); rooftop(x, z, w, d, y, own(x, z));
  for (const s of [0, 2]) { const f = wall(x, z, w, d, s); door(f, TRIM); for (const u of [-10, -6, 6, 10]) { const [a, b] = f.at(u, 3.4); pCyl(a, 0, b, .55, LOBBY - .4, TRIM, { seg: 10 }); } f(0, LOBBY - .4, 2.2, 23, .7, 4.2, TRIM); }
}
