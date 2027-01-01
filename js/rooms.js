// ---------------------------------------------------------------------------
// rooms.js: what you see through the windows.
//
// Every window in the game looks into a furnished room with residents in it. The
// rooms are not models: the wall shader in world.js follows your line of sight
// through the glass and works out what it meets, so a city of them costs nothing to
// store or to draw apart from the window's own pixels.
//
//   the picture   the game's own residents, and the furniture modelled below, are
//                 drawn once into one texture (Rooms.tick), a few each frame
//                 while the title screen is up
//   ROOM_GLSL     room() goes through a room from front to back: resident, furniture,
//                 resident, then the walls, floor and ceiling
//
// Add a room: a back wall in BACKS and the furniture to go with it in STUFF, then
// name it in the list of room kinds in room().
// ---------------------------------------------------------------------------
const ROOM = { W: 7.2, back: 5.4, stuff: 3.6, man: [2.7, 5.4], map: [2048, 2304] }; // sizes in game units, and the picture in pixels
{
  const WOOD = ['#6b4a30', '#4d3423', '#8a6540'], PAPER = ['#7d3b33', '#35556b', '#8a7a3d', '#3f6350', '#6d4a68', '#b9a67f', '#2e3a44'];
  const of = (L, k) => L[Math.floor(hash2(k, 3.7) * L.length)];
  const B = (w, h, d, c, x = 0, y = 0, z = 0, ry = 0, rz = 0) => box(w, h, d, c, mat(x, y + h / 2, z, 0, ry, rz)), C = (r, h, c, x, y, z, top = 1, s = 16) => cyl(r * top, r, h, s, c, mat(x, y + h / 2, z)), S = (r, c, x, y, z, sy = 1) => ball(r, c, mat(x, y, z, 0, 0, 0, r ? 1 : 1, sy, 1), 14);
  const lit = (c, k) => col(c).multiplyScalar(k);
  const shelf = (w, h, x, y, z, c, fill, rows = 4) => { const g = [B(w, h, .08, lit(c, .45), x, y, z - .42)]; for (const s of [-1, 1]) g.push(B(.09, h, .9, c, x + s * w / 2, y, z)); for (let i = 0; i <= rows; i++) g.push(B(w, .08, .9, c, x, y + i * (h - .08) / rows, z)); for (let i = 0; i < rows; i++) g.push(...fill(x - w / 2 + .12, x + w / 2 - .12, y + .08 + i * (h - .08) / rows, z + .1, (h - .08) / rows - .12, i)); return g; };
  const books = (a, b, y, z, h, k) => { const g = []; let x = a, i = 0; while (x < b - .12) { const q = hash2(x * 9, k + y), w = .07 + q * .1; if (q > .93) { x += .3; continue; } g.push(B(w * .92, h * (.66 + .3 * hash2(i, x)), .5, lit(of(PAPER, x * 7 + k), .8), x + w / 2, y, z, 0, q < .06 ? .12 : 0)); x += w; i++; } return g; };
  const bottles = (a, b, y, z, h, k) => { const g = []; for (let x = a + .12; x < b - .1; x += .24) { const q = hash2(x * 5, k), c = of(['#2f5a35', '#7a4a1c', '#8fa9a4', '#3b2a55', '#a8742a', '#611f22'], x * 3 + k); g.push(C(.085, h * (.4 + .12 * q), c, x, y, z, 1, 10), C(.085, h * .14, c, x, y + h * (.4 + .12 * q), z, .35, 10), C(.03, h * .2, c, x, y + h * (.52 + .12 * q), z, 1, 8), B(.13, h * .17, .02, '#cfc5a6', x, y + h * .14, z + .085)); } return g; };
  const goods = (a, b, y, z, h, k) => { const g = []; for (let x = a; x < b - .2;) { const q = hash2(x * 5, k + 2), w = .2 + q * .3, c = of(['#a8432f', '#c29a3d', '#47705a', '#3f5f80', '#c9bfa5', '#7a4a5f'], x * 4 + k); if (q < .4) g.push(C(w * .42, h * (.45 + q * .5), c, x + w / 2, y, z, 1, 12), C(w * .43, h * .06, '#8f9899', x + w / 2, y + h * (.45 + q * .5), z, 1, 12)); else g.push(B(w * .92, h * (.5 + q * .35), .5, c, x + w / 2, y, z), B(w * .6, h * .16, .02, '#ded5bd', x + w / 2, y + h * .25, z + .26)); x += w + .04; } return g; };
  const picture = (x, y, w, h, k) => [B(w + .2, h + .2, .1, of(WOOD, k), x, y - .1, .05), B(w, h, .04, '#cfc8b4', x, y, .11), B(w * .78, h * .7, .03, of(['#33586b', '#6f4436', '#41604c', '#8a7344'], k), x, y + h * .15, .14), S(h * .17, of(['#d9a24a', '#c9d6d0', '#b85a44'], k + 1), x + w * .14, y + h * .52, .1), B(w * .78, h * .2, .03, lit(of(['#22394a', '#4a2f2a', '#26402f'], k), 1), x, y + h * .15, .16)];
  const plant = (x, z, s = 1) => { const g = [C(.34 * s, .62 * s, '#8a5a42', x, 0, z, 1.2)]; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .15 + .5 * hash2(i, 2), h = 1 + 1.3 * hash2(i, 5); g.push(paint(new THREE.ConeGeometry(.1, h * s, 4), lit(of(['#3f6b3a', '#587d3c', '#2f5540'], i), .7 + .5 * hash2(i, 8)), mat(x + Math.sin(a) * r * s * .7, (.6 + h * .42) * s, z + Math.cos(a) * r * s * .5, Math.cos(a) * r, 0, -Math.sin(a) * r, 1, 1, .4))); } return g; };
  const lamp = (x, z, h = 3.2) => [C(.32, .08, '#2b2a28', x, 0, z), C(.035, h, '#7a6a48', x, 0, z), C(.48, .6, lit('#ffdca0', 1.5), x, h - .25, z, .62)];
  const chair = (x, z, c, ry = 0) => [B(.95, .1, .9, c, x, 1.15, z, ry), B(.95, 1.25, .1, c, x - Math.sin(ry) * .42, 1.2, z - Math.cos(ry) * .42, ry), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => C(.045, 1.15, '#2c2925', x + a * .38, 0, z + b * .36, 1, 8))];
  const table = (x, z, w, d, h, c) => [B(w, .12, d, c, x, h - .12, z), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => B(.12, h - .12, .12, lit(c, .7), x + a * (w / 2 - .14), 0, z + b * (d / 2 - .14)))];
  const mug = (x, y, z) => [C(.085, .17, '#d8d2c4', x, y, z, 1.1, 12)];
  const shirts = (a, b, y, z, k) => { const g = [C(.03, 1, '#8c9497', 0, 0, 0)].slice(1); g.push(cyl(.03, .03, b - a, 8, '#9aa2a4', mat((a + b) / 2, y, z, 0, 0, Math.PI / 2))); for (let x = a + .15; x < b; x += .17) { const c = lit(of(['#8a3a35', '#c9bea4', '#34506a', '#5d7a5c', '#2c2f38', '#a87f43', '#7b5573'], x * 6 + k), .8 + .3 * hash2(x, k)); const l = .95 + .45 * hash2(x * 3, k); g.push(B(.13, l, .75, c, x, y - .12 - l, z, .15), B(.1, .14, .4, c, x, y - .14, z)); } return g; };
  const bust = (x, y, z, c) => { const skin = '#cbbda2', torso = new THREE.LatheGeometry([[.02, 0], [.3, .02], [.35, .18], [.33, .36], [.25, .62], [.27, .8], [.34, 1.02], [.37, 1.2], [.33, 1.36], [.19, 1.45], [.1, 1.5]].map(p => new THREE.Vector2(...p)), 24), coat = col(c); // a tailor's dummy in a jacket
    return [C(.3, .05, '#26282a', x, y, z), C(.03, .95, '#8c9497', x, y, z, 1, 8), paint(torso, (q, h, d) => h > 1.43 ? col(skin) : coat.clone().multiplyScalar(d > 0 && Math.abs(q) < .02 ? .45 : h < .1 ? .7 : .92 + .1 * Math.sin(q * 24)), mat(x, y + .8, z, 0, 0, 0, 1.15, 1, .78)), ...[-1, 1].map(s => cyl(.07, .1, .95, 12, lit(c, .85), mat(x + s * .45, y + 1.62, z, 0, 0, s * .13))), C(.08, .22, skin, x, y + 2.25, z), ball(.17, skin, mat(x, y + 2.6, z, 0, 0, 0, .82, 1.2, .95), 18)]; };

  // back walls, 7.2 wide and 5.4 tall. An ordinary ceiling is at 4.4, a shop's at 6.4
  const BACKS = [
    () => [ // 0 office: cabinets, a whiteboard, a clock
      ...[-2.9, -2.1].flatMap(x => [B(.76, 2.1, .7, '#77807e', x, 0, .35), ...[0, 1, 2].flatMap(i => [B(.68, .6, .04, '#8b9492', x, .1 + i * .66, .72), B(.22, .05, .05, '#2d3335', x, .5 + i * .66, .76)])]), ...plant(-2.5, .4, .01), B(.6, .35, .5, '#a58a5c', -2.9, 2.1, .35), B(.5, .5, .4, '#3b4a55', -2.1, 2.1, .35),
      B(2.9, 1.6, .06, '#dfe3df', .2, 1.9, .04), B(3, .07, .12, '#7f8887', .2, 1.84, .06), ...[0, 1, 2, 3, 4].map(i => B(.5 + hash2(i, 1) * .9, .035, .02, ['#2f5f9a', '#a8402f', '#22302f'][i % 3], -.55 + hash2(i, 4) * .8, 2.15 + i * .24, .08)), B(.5, .4, .02, '#d9c34a', 1.2, 2.6, .08), cyl(.34, .34, .07, 24, '#22282a', mat(2.6, 3.5, .06, Math.PI / 2)), cyl(.3, .3, .09, 24, '#e6e2d4', mat(2.6, 3.5, .06, Math.PI / 2)), B(.03, .22, .03, '#111', 2.6, 3.5, .12), B(.03, .16, .03, '#111', 2.66, 3.48, .12, 0, -1.3), B(1.1, 1.3, .06, '#8d6f4c', 2.65, 1.5, .04), ...[...Array(7)].map((_, i) => B(.28, .34, .02, of(['#e0dccb', '#d9c34a', '#9ec0c4', '#d08a70'], i), 2.28 + i % 3 * .36, 1.6 + (i / 3 | 0) * .4, .08, 0, (hash2(i, 2) - .5) * .2))],
    () => [...shelf(5.9, 4, -.45, 0, .45, WOOD[1], books, 5), ...plant(3, .5, .95)],                                                                     // 1 study: a wall of books
    () => [...picture(-1.7, 1.9, 1.7, 1.25, 1), ...picture(.3, 2.3, .8, 1, 5), ...picture(1.4, 1.9, .7, .75, 9), B(2.6, .9, .7, WOOD[1], 2, 0, .4), B(1.5, .9, .1, '#0e1418', 1.9, 1.05, .4), B(1.42, .8, .02, lit('#3f7f95', 1), 1.9, 1.1, .46), ...lamp(-3.1, .5)], // 2 living room
    () => [B(5.1, 1.5, .9, '#66807a', .95, 0, .45), B(5.2, .1, 1, '#c3bba9', .95, 1.5, .48), ...[0, 1, 2, 3, 4, 5].map(i => B(.8, 1.25, .04, '#748f88', -1.18 + i * .85, .12, .92)), ...[0, 1, 2, 3, 4, 5].map(i => B(.25, .04, .05, '#c2a96b', -1.18 + i * .85, 1.2, .96)), B(3.2, 1.1, .6, '#748f88', 1.9, 2.95, .3), ...[0, 1, 2, 3].map(i => B(.74, 1, .04, '#7f9a92', .72 + i * .79, 3, .62)), B(1.2, .35, .7, '#a7adab', -.6, 3.1, .35), B(5.1, 1.2, .03, '#b9b7a5', .95, 1.6, .02), ...[...Array(24)].map((_, i) => B(.38, .25, .01, lit('#a9b3a6', .85 + .25 * hash2(i, 4)), -1.35 + i % 12 * .42, 1.75 + (i / 12 | 0) * .5, .04)), B(1.1, .05, .7, '#15191b', -.6, 1.6, .5), C(.25, .32, '#9a4a34', -.8, 1.65, .5), C(.14, .3, '#b6bcbb', -.35, 1.65, .4), ...[0, 1, 2].map(i => C(.12, .28 - i * .05, '#cfc5ab', 2.4 + i * .3, 1.6, .4)), B(1.35, 3.6, 1, '#b3b9b5', -2.75, 0, .5), B(1.25, .04, .02, '#5d6462', -2.75, 2.2, 1.01), B(.06, .8, .08, '#6f7674', -2.25, 2.4, 1.03), B(.06, .9, .08, '#6f7674', -2.25, 1.1, 1.03)], // 3 kitchen
    () => [B(2.3, 3.7, .9, WOOD[2], -2.2, 0, .45), ...[-1, 1].flatMap(s => [B(1.05, 3.4, .04, lit(WOOD[2], 1.15), -2.2 + s * .56, .15, .92), B(.05, .5, .06, '#c2a96b', -2.2 + s * .1, 1.7, .96)]), ...picture(1.5, 2.35, 1.8, 1.1, 14), B(.9, 1.1, .7, WOOD[1], 3, 0, .4), C(.14, .35, '#587a84', 3, 1.1, .4), C(.34, .42, lit('#ffd9a0', 1.5), 3, 1.45, .4, .65)], // 4 bedroom
    () => [...shirts(-3.3, -.5, 3.5, .5, 1), ...shirts(.5, 3.3, 3.5, .5, 7), ...shirts(.5, 3.3, 1.75, .5, 4), B(2.9, .1, .9, WOOD[2], -1.9, 1.5, .45), ...[...Array(8)].flatMap((_, i) => [0, 1, 2].map(j => B(.62, .13, .6, of(PAPER, i * 3 + j), -3.05 + i % 4 * .75, 1.6 + j * .14 - (i > 3 ? 1.55 : 0), .5))), B(.9, 2.9, .06, '#a8bcc0', 0, .5, .08), B(1.05, 3.05, .05, WOOD[1], 0, .42, .05), B(6.9, .07, .35, lit('#ffe6c0', 1.3), 0, 4.15, .2), B(6.9, .5, .2, WOOD[1], 0, 4.3, .1)], // 5 clothes shop
    () => [...shelf(4.4, 2.3, .6, 2, .45, WOOD[1], bottles, 3), B(4.4, 2.3, .02, '#9a7a4a', .6, 2, .06), B(5.6, 1.9, .9, WOOD[0], .6, 0, 1), ...[0, 1, 2, 3, 4].map(i => B(.95, 1.35, .05, lit(WOOD[0], 1.25), -1.65 + i * 1.12, .25, 1.47)), B(5.9, .12, 1.15, '#3a2a20', .6, 1.9, 1), ...[0, 1].flatMap(i => [C(.05, .5, '#c2a96b', i * 1.9 - .2, 2, 1.1), B(.4, .1, .1, '#c2a96b', i * 1.9 - .2, 2.45, 1.15)]), B(1.5, 2.1, .06, '#1b2422', -2.75, 2.1, .05), ...[...Array(9)].map((_, i) => B(.5 + .5 * hash2(i, 3), .05, .02, '#cfcab8', -2.85 + .1 * hash2(i, 9), 2.3 + i * .18, .09)), B(4.4, .06, .3, lit('#ffd48a', 1.4), .6, 4.4, .4)], // 6 bar
    () => [...shelf(3.4, 4.3, -1.8, 0, .45, '#8d8a80', goods, 5), ...shelf(3.4, 4.3, 1.75, 0, .45, '#8d8a80', goods, 5), B(7.1, .55, .2, '#3f5f4e', 0, 4.45, .5)], // 7 grocer
  ];
  // furniture that stands in the middle of the room, 7.2 wide and 3.6 tall
  const STUFF = [
    () => [-1.75, 1.75].flatMap((x, i) => [...table(x, 0, 2.6, 1.2, 1.5, '#a58a66'), B(.95, .62, .06, '#14191c', x - .1, 1.82, -.1), B(.85, .52, .02, lit('#6fb4c8', 1.1), x - .1, 1.87, -.06), C(.05, .35, '#14191c', x - .1, 1.5, -.15), B(.7, .04, .25, '#d0d0c8', x - .1, 1.5, .3), ...[0, 1, 2].map(j => B(.5, .05, .4, '#e0dccb', x + .85, 1.5 + j * .05, .05, hash2(j, i) * .3)), ...mug(x - .9, 1.5, .2), ...chair(x + .1, 1.2, '#2f4450', Math.PI + .3 * (i - .5))]),
    () => [...table(0, 0, 5.4, 1.6, 1.5, WOOD[0]), ...[-2, -.7, .7, 2].flatMap((x, i) => chair(x, 1.1, '#5d3a30', Math.PI + (i - 1.5) * .1)), ...[-1.9, -.4, 1.1].flatMap((x, i) => [B(.55, .04, .4, '#e6e0cd', x, 1.5, .1, .2 * i), ...mug(x + .5, 1.5, 0)]), ...books(1.7, 2.4, 1.5, 0, .5, 3), C(.05, .9, '#a88a54', -2.4, 1.5, 0), B(.7, .18, .26, '#2f5a46', -2.4, 2.35, 0)],
    () => [B(3.9, .75, 1.3, '#4f6b6d', -.7, .35, 0), B(3.9, 1.25, .45, '#557476', -.7, .9, -.5), ...[-1, 1].map(s => B(.5, 1.25, 1.35, '#486264', -.7 + s * 1.95, .3, .05)), ...[-1, 0, 1].map(i => B(1.1, .25, 1.05, '#5f8081', -.7 + i * 1.13, 1.05, .12)), B(.7, .62, .2, '#b8743c', -1.9, 1.3, -.05, .2, .2), B(.65, .6, .2, '#cdbf9c', .5, 1.3, -.05, -.2, -.15), ...table(-.5, 1.6, 2.4, .9, .75, WOOD[0]), B(.6, .07, .4, '#7d3b33', -.8, .75, 1.6, .2), ...mug(.1, .75, 1.6), ...plant(2.9, 0, 1.15)],
    () => [C(1.35, .1, '#8a6540', 0, 1.45, 0, 1, 30), C(.12, 1.45, '#5b4330', 0, 0, 0), C(.6, .08, '#5b4330', 0, 0, 0), ...chair(-1.9, 0, '#8a5a3a', Math.PI / 2 - .2), ...chair(1.9, 0, '#8a5a3a', -Math.PI / 2 + .2), C(.42, .16, '#c9bfa5', 0, 1.55, 0, 1.25), ...[0, 1, 2, 3].map(i => S(.14, ['#b8452f', '#c9a23a', '#7a9a48', '#c9702f'][i], Math.sin(i * 1.7) * .2, 1.78, Math.cos(i * 1.7) * .2)), ...mug(-.8, 1.55, .3), C(.3, .03, '#d8d2c4', .8, 1.55, .3)],
    () => [B(4.4, .6, 2, WOOD[0], .2, .25, 0), B(4.3, .5, 1.95, '#cfc6b2', .2, .8, 0), B(3, .22, 2.05, '#5a6f86', .9, 1.2, .02), B(3, .7, .05, '#516479', .9, .6, 1.02), B(.3, 1.9, 2.1, WOOD[0], -2.1, .2, 0), ...[-1, 1].map(s => B(.8, .3, .8, '#e0dac9', -1.45, 1.28, s * .5, 0, .1)), B(.8, 1, .8, WOOD[1], -2.95, 0, .3), C(.1, .3, '#587a84', -2.95, 1, .3), C(.28, .36, lit('#ffd9a0', 1.5), -2.95, 1.3, .3, .65)],
    () => [...[-2.5, 0, 2.5].flatMap((x, i) => [C(.7, .35, '#b3aa98', x, 0, 0, 1, 24), ...bust(x, .3, 0, ['#8a3a35', '#31505f', '#a9894f'][i])]), ...[-1.25, 1.25].flatMap((x, i) => [B(1, 1.1, .9, '#a79d8a', x, 0, .1), B(.7, .1, .5, of(PAPER, i), x, 1.1, .1), B(.62, .1, .45, of(PAPER, i + 4), x, 1.2, .1), C(.2, .22, '#3b2c26', x + .05, 1.3, .1, .8)])],
    () => [-2.1, 1.9].flatMap((x, i) => [C(.85, .09, '#3a2a20', x, 1.7, 0, 1, 26), C(.08, 1.7, '#23282a', x, 0, 0), C(.5, .07, '#23282a', x, 0, 0), ...[-1, 1].flatMap(s => [C(.36, .12, '#7a3a30', x + s * 1.15, 1.15, .1, 1, 20), C(.05, 1.15, '#9aa2a4', x + s * 1.15, 0, .1), C(.3, .05, '#9aa2a4', x + s * 1.15, 0, .1)]), C(.1, .3, lit('#ffbf70', 1.5), x, 1.79, 0), ...mug(x - .4, 1.79, .2), C(.07, .32, i ? '#b87a2a' : '#8a2f3a', x + .4, 1.79, .15, 1.25)]),
    () => [-2.35, 0, 2.35].flatMap((x, i) => [B(2, .8, 1.3, '#7a5a3c', x, 0, 0), B(2.05, .1, 1.35, '#8d6b49', x, .75, 0), ...[...Array(26)].map((_, j) => S(.17, lit([['#b8432f', '#c9702f'], ['#7d9a48', '#a8b04a'], ['#c9a23a', '#8a4a6a']][i][j % 2], .8 + .3 * hash2(j, i)), x - .8 + j % 9 * .2, .92 + (j / 9 | 0) * .13, .45 - (j / 9 | 0) * .35)), B(.5, .34, .03, '#e0d9c4', x, 1.15, .55), C(.02, .4, '#444', x, .85, .55)]),
  ];

  // A resident who floats upright indoors: the body rises at the waist, the tail hangs and the hair falls down the back
  function upright(g) {
    const P = g.attributes.position, A = g.attributes.stroke; if (!A) return g; g = g.clone(); const p = g.attributes.position;
    const bend = (i, y0, z0, R, max) => { const z = p.getZ(i), y = p.getY(i), s = z0 - z; if (s <= 0) return; const a = Math.min(s / R, max), over = s - a * R, r = R + (y - y0); // round a hinge R below the spine
      const cy = y0 - R; p.setY(i, cy + Math.cos(a) * r - Math.sin(a) * over); p.setZ(i, z0 - Math.sin(a) * r - Math.cos(a) * over); };
    for (let i = 0; i < p.count; i++) A.getX(i) < 0 ? bend(i, 1.25, 1.5, .3, 1.35) : bend(i, .12, .75, .75, 1.2);
    for (let i = 0; i < p.count; i++) if (A.getX(i) >= 0 && p.getY(i) < -1.5) { const k = -1.5 - p.getY(i); p.setZ(i, p.getZ(i) + k * k * .1); } // and the fluke swings forward
    g.computeVertexNormals(); return g;
  }
  const FOLK = [[0, .45], [1, -.5], [2, .7], [3, -.35], [4, .55], [0, -1.35], [1, 1.25], [3, 1.3], [2, 2.7], [4, -2.6], [5, .9], [6, .2], [7, 1.1], [3, .1], [2, -.75], [1, .15]];

  const [MW, MH] = ROOM.map, tex = new THREE.DataTexture(new Uint8Array(4), 1, 1); tex.needsUpdate = true;
  window.Rooms = {
    u: { value: tex }, n: 0, ready: false, BACKS, STUFF, FOLK,
    // draw a few more pieces of the picture. Done after 32
    tick(r, many = 1) {
      if (this.ready) return; if (!this.scene) this.start();
      const keep = [r.getRenderTarget(), r.autoClear, r.toneMapping, r.shadowMap.needsUpdate], clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), day = { ...OC.oT.value }; r.toneMapping = THREE.NoToneMapping; r.shadowMap.needsUpdate = false; r.setClearColor(0, 0); r.autoClear = true; Object.assign(OC.oT.value, { x: 0, y: 0, z: 1e-6, w: 1 });
      while (many-- > 0 && this.n < 32) this.draw(r, this.n++);
      if (this.n === 32) { this.out.texture.generateMipmaps = true; this.copy.visible = false; r.autoClear = false; r.setRenderTarget(this.out); r.render(this.flat, this.cam); r.setRenderTarget(null); this.u.value = this.out.texture; this.ready = true; this.small.dispose(); this.copy.material.dispose(); this.scene = this.flat = null; } // leaving the target makes the smaller copies
      Object.assign(OC.oT.value, day); r.setRenderTarget(keep[0]); r.autoClear = keep[1]; r.toneMapping = keep[2]; r.shadowMap.needsUpdate = keep[3]; r.setClearColor(clear, alpha);
    },
    start() {
      const opt = { colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearFilter };
      this.small = new THREE.WebGLRenderTarget(512, 512, { ...opt, samples: 4 }); this.out = new THREE.WebGLRenderTarget(MW, MH, { ...opt, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, generateMipmaps: false }); this.fresh = true;
      this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0, 1e-9); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60); this.cam.position.z = 20; const key = new THREE.DirectionalLight('#fff3e0', 2.1); key.position.set(-.5, 1.1, 1); const side = new THREE.DirectionalLight('#dfe9ff', .5); side.position.set(1, .2, .5); this.scene.add(key, side, new THREE.HemisphereLight('#fff6ea', '#5a4a3a', 1.5));
      this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.mat.defines = { GLOSS: '.12' };
      this.flat = new THREE.Scene(); this.copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: this.small.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,u); }' })); this.copy.frustumCulled = false; this.flat.add(this.copy); this.body = {};
    },
    draw(r, n) {
      const c = this.cam, man = n < 16; let m, at; c.bottom = 0;
      if (man) { const [k, turn] = FOLK[n], kind = CITIZENS[k]; const b = this.body[k] ??= (() => { const g = upright(kind.make()), q = wildMat(g, kind.mode, { mer: !!g.attributes.stroke, swim: kind.swim }); q.uB.value.y = .02; g.computeBoundingBox(); return new THREE.Mesh(g, q); })(); m = b; b.frustumCulled = false;
        const mer = b.geometry.attributes.stroke, v = V(), P = b.geometry.attributes.position, e = [9, -9, 9, -9]; b.rotation.set(mer ? -.12 : 0, turn, 0, 'YXZ'); for (let i = 0; i < P.count; i += 2) { v.fromBufferAttribute(P, i).applyEuler(b.rotation); e[0] = Math.min(e[0], v.x); e[1] = Math.max(e[1], v.x); e[2] = Math.min(e[2], v.y); e[3] = Math.max(e[3], v.y); }
        const size = Math.min(mer ? .8 : .92, 2.56 / (e[1] - e[0]), mer ? 9 : 3 / (e[3] - e[2])); b.scale.setScalar(size); b.position.set(-(e[0] + e[1]) / 2 * size, mer ? .12 - e[2] * size : 2.5 - (e[2] + e[3]) / 2 * size, 0);
        [c.left, c.right, c.top] = [-ROOM.man[0] / 2, ROOM.man[0] / 2, ROOM.man[1]]; at = [n % 8 * 256, (n >> 3) * 512, 256, 512]; }
      else { const i = n - 16, back = i < 8, k = i % 8; m = new THREE.Mesh(merge((back ? BACKS : STUFF)[k]()), this.mat); if (back) m.add(new THREE.Mesh(paint(new THREE.PlaneGeometry(7.4, 5.6), (x, y) => col('#b9b2a2').multiplyScalar(.72 + .28 * smooth(-3, 0, y)), mat(0, 2.7, 0)), this.mat), new THREE.Mesh(box(7.4, .32, .08, '#8f8777', mat(0, .16, .04)), this.mat));
        [c.left, c.right, c.top] = [-3.6, 3.6, back ? 5.4 : 3.6]; if (!back) { c.position.y = 20 * .12; c.rotation.x = -.12; } else { c.position.y = 0; c.rotation.x = 0; } at = back ? [k % 4 * 512, 1024 + (k >> 2) * 384, 512, 384] : [k % 4 * 512, 1792 + (k >> 2) * 256, 512, 256]; }
      if (man) { c.position.y = 0; c.rotation.x = 0; } c.updateProjectionMatrix();
      this.scene.add(m); r.setRenderTarget(this.small); r.render(this.scene, c); this.scene.remove(m); if (!man) m.traverse(o => o.geometry?.dispose());
      const o = this.out; r.autoClear = false; if (this.fresh) { r.setRenderTarget(o); r.clear(); this.fresh = false; } o.viewport.set(...at); o.scissor.set(...at); o.scissorTest = true; r.setRenderTarget(o); r.render(this.flat, c); o.scissorTest = false; o.viewport.set(0, 0, MW, MH); r.autoClear = true;
    },
  };
}

// room(): the colour and light behind a window.
//   p      where the line of sight passes the glass, in game units from the room's lower left corner
//   s      how far it moves right and up for each unit it goes in
//   size   width and height of the room
//   far    distance from the eye to the glass, step = length of the sight line per unit of depth, px = size of a pixel at distance 1
//   id     a number for this room. shop: 1 for the ground floor of a street
//   on     is the light on, day = daylight, lamp = colour of the light
const ROOM_GLSL = `
uniform sampler2D rA;
float rH(float n){ return fract(sin(n*91.3458)*47453.5453); }
vec4 rGet(vec2 uv,vec4 cell,float dens,float d,float px){ // cell = corner and size in pixels
  float l=clamp(log2(max(dens*d*px,.001))-.4,0.,6.), pad=.5*exp2(l)+.5; return textureLod(rA,(cell.xy+clamp(uv*cell.zw,vec2(pad),cell.zw-pad))/vec2(${ROOM.map.map(v => v.toFixed(1))}),l); }
vec4 rMan(vec2 q,float z,float w,float id,float busy,float d,float px){ // a row of places to be, each taken or not
  float n=max(floor(w/3.3+.5),1.), c=w/n, i=clamp(floor(q.x/c),0.,n-1.), a=id+i*17.3+z*3.1, h=rH(a); if(h>busy) return vec4(0.);
  float k=floor(rH(a+5.)*16.), t=oT.x*(.5+.4*rH(a+2.)); vec2 o=vec2((i+.5)*c+(rH(a+3.)-.5)*max(c-2.4,0.)+.16*sin(t*.37+a),-.05+.09*sin(t+a));
  vec2 u=(q-o)/vec2(${ROOM.man.map(v => v.toFixed(2))}); u.x+=.02*sin(t*1.7-u.y*5.)*max(.55-u.y,0.)*2.; if(rH(a+7.)>.5) u.x=-u.x; u.x+=.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return vec4(0.);
  return rGet(u,vec4(mod(k,8.)*256.,floor(k/8.)*512.,256.,512.),${(256 / ROOM.man[0]).toFixed(1)},d,px); }
vec3 room(vec2 p,vec2 s,vec2 size,float far,float stp,float px,float id,int kind,float on,float day,vec3 lamp,float busy){
  float D=kind>4?8.5:6.6, tile=size.x>12.?size.x*.5:size.x; vec2 k=vec2(((s.x>0.?size.x:0.)-p.x)/(abs(s.x)<1e-4?1e-4:s.x),((s.y>0.?size.y:0.)-p.y)/(abs(s.y)<1e-4?1e-4:s.y)); float z=min(min(k.x,k.y),D); vec3 h=vec3(p+s*z,z);
  vec3 wall=mix(vec3(.62,.56,.47),vec3(.42,.5,.49),rH(id+1.)); wall=mix(wall,vec3(.6,.42,.34),step(.8,rH(id+4.))); vec3 c; vec3 cool=vec3(.1,.33,.42)*day;
  // light from the ceiling falls off towards the floor and the corners, and daylight reaches in from the glass
  float ao=smoothstep(-.1,.9,min(min(h.x,size.x-h.x)+step(z,k.x-.001)*0.,1.))*.35+.65, dn=.0;
  if(z==D){ vec2 u=vec2(fract(h.x/tile),h.y/${ROOM.back.toFixed(1)}); vec4 t=rGet(u,vec4(mod(float(kind),4.)*512.,1024.+floor(float(kind)/4.)*384.,512.,384.),${(512 / ROOM.W).toFixed(1)},far+z*stp,px); c=u.y>.985?wall*.5:t.rgb*mix(vec3(1.),wall*1.9,.55); ao*=.95; }
  else if(z==k.y){ if(s.y<0.){ vec2 q=h.xz; float f=kind>4?step(.5,fract((floor(q.x/.9)+floor(q.y/.9))*.5)):.5+.5*rH(floor(q.x/.5)+id); vec3 wd=kind>4?mix(vec3(.16,.15,.14),vec3(.46,.43,.38),f):mix(vec3(.2,.12,.07),vec3(.32,.2,.12),f); c=mix(vec3(.28,.25,.2),wd,smoothstep(.5,.1,px*(far+z*stp))); if(kind==2||kind==4){ vec2 r=abs(q-vec2(size.x*.5,3.4))-vec2(2.3,1.5); if(max(r.x,r.y)<0.) c=mix(vec3(.3,.1,.08),vec3(.45,.36,.24),step(-.22,max(r.x,r.y))); } ao*=.7+.3*smoothstep(0.,2.,D-z); }
    else { c=vec3(.5); vec2 q=abs(vec2(fract(h.x/3.6)*3.6-1.8,fract(h.z/3.2)*3.2-1.6)); dn=on*step(max(q.x*(kind<2?.8:1.6),q.y*2.4),.75); } }
  else { int j=kind>4?kind:kind<2?1-kind:kind==2?4:2; vec2 u=vec2(s.x>0.?1.-h.z/D:h.z/D,h.y/${ROOM.back.toFixed(1)}); vec4 t=rGet(u,vec4(mod(float(j),4.)*512.,1024.+floor(float(j)/4.)*384.,512.,384.),${(512 / ROOM.W).toFixed(1)}*max(1.,.35*abs(s.x)),far+z*stp,px); c=(u.y>.985?wall*.5:t.rgb*mix(vec3(1.),wall*1.9,.55))*.86; }
  float top=.55+.45*smoothstep(0.,size.y,h.y); vec3 L=lamp*on*(.62+.5*top)+cool*(.35+1.1*exp(-z*.45))+vec3(.012,.02,.03); vec2 gq=z==D?h.xy:z==k.y?h.xz:h.zy; c*=.78+.44*mix(.5,texture2D(oN,gq*.31+id*.13).b*.6+texture2D(oN,gq*vec2(.9,.12)).b*.4,smoothstep(.06,.02,px*(far+z*stp))); c*=L*ao;
  // residents and furniture, from the back to the front
  #define LAY(Z,G) if(z>Z){ vec2 q=p+s*Z; vec4 t=G; vec3 l=lamp*on*1.06+cool*(.35+1.1*exp(-Z*.45))+vec3(.012,.02,.03); c=c*(1.-t.a)+t.rgb*l; }
  float zb=D-1.9, zf=D*.52, za=1.5+1.1*rH(id+6.);
  LAY(zb,rMan(q,1.,size.x,id,busy*.75,far+zb*stp,px))
  LAY(zf,(q.y<${ROOM.stuff.toFixed(1)}?rGet(vec2(fract(q.x/tile),q.y/${ROOM.stuff.toFixed(1)}),vec4(mod(float(kind),4.)*512.,1792.+floor(float(kind)/4.)*256.,512.,256.),${(512 / ROOM.W).toFixed(1)},far+zf*stp,px):vec4(0.)))
  LAY(za,rMan(q,0.,size.x,id+40.,busy*.62,far+za*stp,px))
  return c+lamp*dn*1.5; }
`;
