// ---------------------------------------------------------------------------
// actors.js: player, residents, traffic, cops, harpoons, particles
// ---------------------------------------------------------------------------
const G = { t: 0, clock: 16.2, scene: null, mode: 'title', shake: 0, slow: 1, cam: { yaw: .6, pitch: -.05, dist: 11, pos: V(), idle: 9 }, stats: { chomps: 0, boosted: 0, escapes: 0, bestAir: 0 } };
const P = { pos: V(-84, 12, 100), vel: V(), yaw: Math.PI, pitch: 0, roll: 0, hp: 100, st: 1, cash: 0, ink: 3, veh: null, bite: 0, biteCd: 0, phase: 0, air: 0, airTop: 0, tethers: [], hurtT: 9, fwd: V(0, 0, 1), spd: 0, jacking: 0, stream: 0, net: 0, inkCd: 0 };
const W = { heat: 0, stars: 0, seen: false, last: V(), evade: 0, limit: 10, cover: null, sight: 110 };
const HEAT = [0, .9, 2, 3.8, 6.2, 9.5];
const I = { x: 0, y: 0, v: 0, boost: false, bite: false, ink: false, use: false };
const ui = {}; // filled in by ui.js

// --- particles ---------------------------------------------------------------------
const FX = {
  N: 1700, i: 0, L: [],
  init(scene) {
    const n = this.N, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 2));
    for (let i = 0; i < n; i++) this.L.push({ life: 0, v: V() });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: OC,
      vertexShader: `attribute vec4 aC; attribute vec2 aS; varying vec4 c; varying float k; void main(){ c=aC; k=aS.y; vec4 m=viewMatrix*vec4(position,1.); c.a*=smoothstep(330.,120.,-m.z)*(k<.5?smoothstep(1.5,7.,-m.z):1.); gl_PointSize=aS.x>0.?clamp(aS.x*900./-m.z,1.,k<.5?70.:700.):0.; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec4 c; varying float k; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p)*2.; if(d>1.)discard; float a; vec3 o=c.rgb;
        if(k<.5){ a=smoothstep(1.,.86,d)*(smoothstep(.45,.95,d)*.75+.1); a+=smoothstep(.28,.1,length(p-vec2(-.17,-.17)))*.8; gl_FragColor=vec4(o*a*c.a,a*c.a*.7); }
        else if(k<1.5){ a=pow(1.-d,1.3)*c.a; gl_FragColor=vec4(o*a,a); }
        else { a=pow(1.-d,2.2)*c.a; gl_FragColor=vec4(o*a*1.6,0.); } }` });
    const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 3; scene.add(q);
  },
  // kind 0 bubble, 1 cloud, 2 light
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, kind, drag = 1.5, buoy = 0) { const i = this.i = (this.i + 1) % this.N, o = this.L[i]; o.v.set(vx, vy, vz); o.life = o.max = life; o.s0 = s0; o.s1 = s1; o.a = a; o.d = drag; o.b = buoy; this.p.set([x, y, z], i * 3); this.c.set([r, g, b, a], i * 4); this.s[i * 2] = s0; this.s[i * 2 + 1] = kind; },
  bubbles(p, n, sp = 3, size = .25) { for (let i = 0; i < n; i++) this.add(p.x + rnd(-1, 1) * sp * .2, p.y + rnd(-1, 1) * sp * .2, p.z + rnd(-1, 1) * sp * .2, rnd(-sp, sp), rnd(-sp, sp), rnd(-sp, sp), rnd(.7, 2.2), rnd(.4, 1) * size, size * 1.2, .85, 1, 1, .9, 0, 2.2, 5); },
  puff(p, n, sp, s0, s1, c, a, life) { for (let i = 0; i < n; i++) this.add(p.x, p.y, p.z, rnd(-sp, sp), rnd(-sp, sp) * .7, rnd(-sp, sp), life * rnd(.6, 1.1), s0, s1 * rnd(.6, 1.2), c[0], c[1], c[2], a, 1, 1.4); },
  flash(p, s, c, life = .25) { this.add(p.x, p.y, p.z, 0, 0, 0, life, s, s * 1.4, c[0], c[1], c[2], 1, 2); },
  update(dt) {
    const { L, p, c, s, N } = this;
    for (let i = 0; i < N; i++) { const o = L[i]; if (o.life <= 0) { s[i * 2] = 0; continue; } o.life -= dt; const k = Math.exp(-o.d * dt); o.v.x *= k; o.v.y = o.v.y * k + o.b * dt; o.v.z *= k; p[i * 3] += o.v.x * dt; p[i * 3 + 1] += o.v.y * dt; p[i * 3 + 2] += o.v.z * dt; if (o.b > 0 && p[i * 3 + 1] > SURF) o.life = 0; const u = 1 - o.life / o.max; s[i * 2] = lerp(o.s0, o.s1, Math.sqrt(clamp(u, 0, 1))); c[i * 4 + 3] = o.a * Math.min(1, (1 - u) * 2.5); }
    for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true;
  } };

// --- shared movement helpers --------------------------------------------------------------
const _a = V(), _b = V(), _c = V(), _d = V(), _m4 = new THREE.Matrix4(), _eu = new THREE.Euler(0, 0, 0, 'YXZ'), _qq = new THREE.Quaternion(), _one = V(1, 1, 1), _hide = new THREE.Matrix4().makeScale(0, 0, 0);
const pose = (o, yaw, pitch, roll = 0) => o.rotation.set(-pitch, yaw, roll, 'YXZ');
const inWorld = (x, z, pad = 0) => x > WORLD.x0 + pad && x < WORLD.x1 - pad && z > WORLD.z0 + pad && z < WORLD.z1 - pad;
const nearest = L => L.reduce((a, b) => a.distanceToSquared(P.pos) <= b.distanceToSquared(P.pos) ? a : b);
const near = (a, b, r) => a.distanceToSquared(b) < r * r;
// a point near the player but out of view, for topping up the crowd
function offscreen(r0, r1) { const a = rnd() * TAU, r = rnd(r0, r1), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (r < 170) { _a.set(x - G.cam.pos.x, 0, z - G.cam.pos.z).normalize(); if (_a.x * Math.sin(G.cam.yaw) + _a.z * Math.cos(G.cam.yaw) > .35) return null; } return [x, z]; }

// --- traffic -------------------------------------------------------------------------------
const cars = [], CAR_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
let DOME_G, DOME_M, DRV_G, DRV_FAR, DRV_M;
const LANE = 5, laneY = d => d % 2 ? 9.5 : 3.6;         // east-west traffic flies above north-south
const DX = [0, 1, 0, -1], DZ = [1, 0, -1, 0];           // 0 = +z, 1 = +x, 2 = -z, 3 = -x
function makeCar(type, c) {
  DOME_G ??= new THREE.SphereGeometry(1.05, 14, 9); DOME_M ??= new THREE.MeshLambertMaterial({ color: '#c9f6ff', transparent: true, opacity: .28, depthWrite: false }); DRV_G ??= driverGeo(); DRV_FAR ??= distantSwimmer(DRV_G); DRV_M ??= Real.mat();
  const d = CARS[type], group = new THREE.Group(), body = new THREE.Mesh(carGeo(type, c), CAR_MAT), dome = new THREE.Mesh(DOME_G, DOME_M), drv = new THREE.LOD().addLevel(new THREE.Mesh(DRV_G, DRV_M), 0).addLevel(new THREE.Mesh(DRV_FAR, DRV_M), 20);
  dome.position.set(...d.seat); drv.position.set(...d.seat); if (type === 'truck') dome.scale.setScalar(1.1); group.add(body, dome, drv); G.scene.add(group);
  const v = { type, d, c, group, body, dome, drv, pos: group.position, vel: V(), yaw: 0, pitch: 0, roll: 0, hp: d.hp, ai: 'traffic', spd: 0, want: rnd(13, 20), cd: 0, sink: 0 }; cars.push(v); return v;
}
function setDriver(v, on) { v.dome.visible = on; v.drv.visible = on; }
// every place with traffic: the crossings run from -nx to nx and -nz to nz, PITCH apart, around (x, z)
const GRIDS = [{ x: 0, z: 0, nx: ROADS, nz: ROADS }];
const onGrid = (g, i, j) => Math.abs(i) <= g.nx && Math.abs(j) <= g.nz;
function routeCar(v, ni, nj, dir) { v.ni = ni; v.nj = nj; v.dir = dir; }
function laneTarget(v, out) { // drive on the right, heading for the next crossing
  const d = v.dir, g = v.grid || GRIDS[0], x = g.x + v.ni * PITCH, z = g.z + v.nj * PITCH; return out.set(x - DZ[d] * LANE, laneY(d) + (g === GRIDS[0] ? 0 : groundAt(v.pos.x + DX[d] * 7, v.pos.z + DZ[d] * 7)), z + DX[d] * LANE);
}
function placeTraffic(v) {
  const o = offscreen(130, 280); if (!o) return false; const g = GRIDS.reduce((a, b) => boxD(a, P.pos.x, P.pos.z) <= boxD(b, P.pos.x, P.pos.z) ? a : b); if (boxD(g, P.pos.x, P.pos.z) > 290) return false; const i = Math.round((o[0] - g.x) / PITCH), j = Math.round((o[1] - g.z) / PITCH), dir = rnd() * 4 | 0;
  if (!onGrid(g, i, j)) return false; const ni = i + DX[dir], nj = j + DZ[dir]; if (!onGrid(g, ni, nj)) return false;
  v.grid = g; if (v.type === 'cab') v.body.geometry = carGeo('cab', g.cab || v.c); routeCar(v, ni, nj, dir); laneTarget(v, v.pos); v.pos.x -= DX[dir] * PITCH * rnd(.3, .9); v.pos.z -= DZ[dir] * PITCH * rnd(.3, .9); if (g !== GRIDS[0]) v.pos.y = laneY(dir) + groundAt(v.pos.x, v.pos.z);
  for (const w of cars) if (w !== v && near(w.pos, v.pos, 14)) return false;
  v.yaw = Math.atan2(DX[dir], DZ[dir]); v.spd = v.want; v.vel.set(0, 0, 0); v.hp = v.d.hp; v.ai = 'traffic'; v.panic = 0; setDriver(v, true); return true;
}
const TRAFFIC = ['cab', 'cab', 'wagon', 'wagon', 'cuda', 'truck', 'wagon', 'cuda', 'cruiser', 'cab'];
function initTraffic() {
  for (let i = 0; i < 38; i++) { const t = TRAFFIC[i % TRAFFIC.length], v = makeCar(t, pick(CARS[t].paint)); v.pos.set(0, -500, 0); v.ai = 'pool'; }
  for (const [x, z, yaw, kind] of POI.parked) { const t = kind || pick(['cuda', 'wagon', 'cuda', 'cab', 'truck']), v = makeCar(t, kind ? CAB : pick(CARS[t].paint)); v.ai = 'parked'; v.home = [x, z, yaw]; v.pos.set(x, groundAt(x, z) + 1.9, z); v.yaw = yaw; setDriver(v, false); }
  for (const j of POI.jails) for (const s of [-12, 12]) { const v = makeCar('cruiser', '#10141b'); v.ai = 'parked'; v.home = [j.x + s, j.z - 6, 0]; v.pos.set(j.x + s, groundAt(j.x + s, j.z - 6) + 1.9, j.z - 6); setDriver(v, false); }
}
// The fleet shares paint meshes. Keep one buckled variant per original mesh.
const dentedHulls = new WeakMap();
function dentHull(base, d) {
  if (dentedHulls.has(base)) return dentedHulls.get(base);
  // Keep the packed half-float paint buffer and smooth normals outside the crease.
  const hull = new THREE.BufferGeometry(), p = base.attributes.position.clone();
  const normal = base.attributes.normal.clone(), n = V();
  hull.setAttribute('position', p).setAttribute('normal', normal).setAttribute('color', base.attributes.color);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const side = Math.sign(x), dz = (z - side * .52 * d.l) / (d.l * .24);
    const dist = dz ** 2 + ((y - .16) / d.h) ** 2 + ((Math.abs(x) - d.w * .85) / d.w) ** 2;
    if (dist >= 1) continue;
    const fold = (1 - dist) ** 2;
    const k = .66 * x * (1 - dist), nx = normal.getX(i);
    const slope = 1 - .33 * fold + k * 2 * (x - side * d.w * .85) / d.w ** 2;
    n.set(nx, normal.getY(i) * slope - nx * k * 2 * (y - .16) / d.h ** 2,
      normal.getZ(i) * slope - nx * k * 2 * dz / (d.l * .24)).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    p.setX(i, x * (1 - .33 * fold));
  }
  hull.computeBoundingSphere();
  dentedHulls.set(base, hull);
  return hull;
}

let fracture;
function crackedGlass() {
  if (!fracture) {
    const points = [];
    // Project branching fractures onto the curved pressure dome.
    const point = (x, y) => V(1, y, x).setLength(1.064);
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7, length = .48 + .09 * (i % 4);
      let prev = point(0, .54);
      for (let j = 1; j <= 5; j++) {
        const r = length * j / 5, b = a + Math.sin(i + j * 4) * .13;
        const x = r * Math.cos(b), y = .54 + r * Math.sin(b), next = point(x, y);
        points.push(prev, next);
        if (j === 3) points.push(next, point(x + .18 * Math.cos(a + .8), y + .18 * Math.sin(a + .8)));
        prev = next;
      }
    }
    fracture = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0xd6faff }));
  }
  return fracture.clone();
}

function carWear(v, dt, far) {
  const health = v.hp / v.d.hp;
  if (health > .75 || v.sink || v.ai === 'pool') {
    if (v.intact) {
      if (v.body.geometry === dentedHulls.get(v.intact)) v.body.geometry = v.intact;
      v.intact = null;
      v.dome.visible = v.drv.visible;
      if (v.crack) v.crack.visible = false;
      v.leak = 0;
    }
    return;
  }
  if (far > 100 * 100) return;
  if (!v.intact) {
    v.intact = v.body.geometry;
    v.body.geometry = dentHull(v.intact, v.d);
  }
  if (health <= .5 && !v.crack) {
    v.crack = crackedGlass();
    v.dome.add(v.crack);
  }
  v.dome.visible = v.drv.visible || health <= .5;
  if (v.crack) v.crack.visible = health <= .5;
  if (health <= .3 && v.pos.y < SURF && far < 60 * 60) {
    v.leak = (v.leak || 0) - dt;
    if (v.leak <= 0) {
      v.leak = .16;
      FX.bubbles(_a.set(.93, .5, 0).multiplyScalar(v.dome.scale.x).add(v.dome.position)
        .applyQuaternion(v.group.quaternion).add(v.pos), 2, .65, .2);
    }
  }
}

function damageCar(v, n, byPlayer) {
  if (v.sink) return; v.hp -= n; if (v.hp < v.d.hp * .35 && rnd() < .5) FX.puff(v.pos, 1, 1, .6, 2.6, [.05, .05, .07], .6, 1.3);
  if (v.hp <= 0) explode(v, byPlayer);
}
function explode(v, byPlayer) {
  const p = v.pos.clone(); Cinder.blast(p); v.sink = .01; v.ai = 'wreck'; setDriver(v, false); FX.flash(p, 16, [1, .75, .4], .4); FX.puff(p, 14, 7, 1.5, 7, [.1, .09, .1], .6, 2.2); FX.puff(p, 8, 9, 1, 4, [1, .5, .15], .7, .6); FX.bubbles(p, 70, 13, .7); Sound.boom(p);
  G.shake = Math.max(G.shake, clamp(1.4 - p.distanceTo(P.pos) / 60, 0, 1.2));
  if (P.veh === v) { leaveCar(true); hurt(35, 'blast'); } else if (near(p, P.pos, 11)) hurt(18, 'blast');
  for (const c of [...cits]) if (near(c.pos, p, 11)) chompCit(c, false); for (const c of [...cops]) if (near(c.pos, p, 12)) hurtCop(c, 70);
  for (const w of cars) if (w !== v && !w.sink && near(w.pos, p, 10)) { w.vel.add(_a.copy(w.pos).sub(p).normalize().multiplyScalar(20)); w.ai === 'traffic' && (w.panic = 6); setTimeout(() => damageCar(w, 60, byPlayer), 260); }
  Gangs.blast(p, 12, 70, byPlayer ? undefined : {});
  if (byPlayer) crime(.8, 'Blowing up a ride');
}
function updateCar(v, dt) {
  const far = v.pos.distanceToSquared(P.pos);
  if (v.intact || v.hp <= v.d.hp * .75) carWear(v, dt, far);
  if (v === P.veh) return;
  if (v.ai === 'pool' || (v.ai === 'traffic' && far > 330 * 330)) { v.cd -= dt; if (v.cd < 0) { v.cd = rnd(.1, .5); placeTraffic(v); } return; }
  if (v.sink) { v.sink += dt; v.vel.multiplyScalar(Math.exp(-1.5 * dt)); v.pos.addScaledVector(v.vel, dt); v.pos.y = Math.max(v.pos.y - 3 * dt, groundAt(v.pos.x, v.pos.z) + .7); v.roll = damp(v.roll, .7, 1, dt); if (rnd() < dt * 8) FX.puff(v.pos, 1, 1, .6, 3, [.06, .06, .08], .5, 2); if (v.sink > 14 && far > 80 * 80) { v.sink = 0; v.roll = 0; v.hp = v.d.hp; if (v.home) { v.ai = 'parked'; v.pos.set(v.home[0], groundAt(v.home[0], v.home[1]) + 1.9, v.home[1]); v.yaw = v.home[2]; v.pitch = 0; } else { v.ai = 'pool'; v.pos.y = -500; } } }
  else if (v.ai === 'traffic') {
    laneTarget(v, _a); const d = v.dir, left = (_a.x - v.pos.x) * DX[d] + (_a.z - v.pos.z) * DZ[d];
    if (left < 9) { // pick a way through the crossing
      const o = [d, d, (d + 1) % 4, (d + 3) % 4].filter(q => onGrid(v.grid || GRIDS[0], v.ni + DX[q], v.nj + DZ[q])), q = o.length ? pick(o) : (d + 2) % 4; routeCar(v, v.ni + DX[q], v.nj + DZ[q], q); laneTarget(v, _a);
    }
    let want = v.want * (v.panic > 0 ? 1.9 : 1); v.panic = Math.max(0, (v.panic || 0) - dt);
    // brake for whatever is ahead
    v.look = (v.look || 0) - dt; if (v.look < 0) { v.look = .18; v.block = 1; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); const chk = p => { const dx = p.x - v.pos.x, dz = p.z - v.pos.z, f = dx * fx + dz * fz; if (f > 0 && f < 17 && Math.abs(dx * fz - dz * fx) < 3.4 && Math.abs(p.y - v.pos.y) < 4) v.block = Math.min(v.block, clamp((f - 8) / 9, 0, 1)); }; for (const w of cars) if (w !== v) chk(w.pos); chk(P.pos); if (v.block < .15) { v.stuck = (v.stuck || 0) + .18; if (v.stuck > 5) { v.block = 1; if (v.stuck > 7) v.stuck = 0; } if (v.stuck > 1.5 && v.stuck < 1.7 && far < 1600) Sound.honk(v.pos); } else v.stuck = 0; }
    want *= v.block; v.spd = damp(v.spd, want, want < v.spd ? 5 : 1.5, dt);
    // aim a little way down the lane so turns are smooth
    const ahead = 13; let tx, tz; if (DX[d]) { tx = v.pos.x + DX[d] * ahead; tz = _a.z; } else { tz = v.pos.z + DZ[d] * ahead; tx = _a.x; }
    v.yaw += clamp(angDiff(v.yaw, Math.atan2(tx - v.pos.x, tz - v.pos.z)), -2.2 * dt, 2.2 * dt); const hill = v.grid && v.grid !== GRIDS[0] ? 2.4 : 1, vy = clamp((_a.y - v.pos.y) * 1.2 * hill, -7 * hill, 7 * hill);
    v.vel.multiplyScalar(Math.exp(-2.5 * dt)); v.pos.x += (Math.sin(v.yaw) * v.spd + v.vel.x) * dt; v.pos.z += (Math.cos(v.yaw) * v.spd + v.vel.z) * dt; v.pos.y += (vy + v.vel.y) * dt; v.pitch = damp(v.pitch, vy / 22, 4, dt); if (v.vel.lengthSq() > 4) collide(v.pos, 2);
  } else { v.vel.multiplyScalar(Math.exp(-1.6 * dt)); v.pos.addScaledVector(v.vel, dt); if (v.vel.lengthSq() > .1) collide(v.pos, 2); else if (v.ai === 'left') { v.idle = (v.idle || 0) + dt; if (v.idle > 40 && far > 200 * 200) { v.idle = 0; if (v.home) { v.ai = 'parked'; v.pos.set(v.home[0], groundAt(v.home[0], v.home[1]) + 1.9, v.home[1]); v.yaw = v.home[2]; v.hp = v.d.hp; } else v.ai = 'pool'; } } v.pitch = damp(v.pitch, 0, 1, dt); }
  pose(v.group, v.yaw, v.pitch, v.roll); v.group.position.y += 0;
  v.group.visible = far < 420 * 420;
}

// --- residents ------------------------------------------------------------------------------------
const cits = []; const CAP = 13; let citMesh = [];
const LINES = { scared: ['SHARK!', 'My tail!', 'Not again!', 'Swim for it!', 'Call the A.P.D.!', 'I taste terrible!', 'Aaaagh!', 'He has a SHIRT!'], jack: ['Hey! My ride!', 'I just had it waxed!', 'That was a lease!', 'Somebody stop that fish!'], idle: ['Nice shirt.', 'Lovely current today.', 'Rent in Pearl Heights is criminal.', 'Did you see the game?', 'Is that Vinnie Mako?', 'Water you looking at?'] };
function initCits() {
  citMesh = CITIZENS.map(c => {
    const g = c.make(), mer = !!g.attributes.stroke, m = wildMat(g, c.mode, {mer, swim:c.swim});
    m.uB.value.y = c.mode === 2 ? .12 : .16;
    function batch(geometry) {
      if(mer) geometry.setAttribute('mood',new THREE.InstancedBufferAttribute(new Float32Array(CAP*3),3));
      const mesh = new THREE.InstancedMesh(geometry,m,CAP);
      mesh.frustumCulled = false;
      mesh.count = 0;
      G.scene.add(mesh);
      return mesh;
    }
    const far = mer ? distantSwimmer(g) : null;
    const mesh = batch(g);
    if (far) mesh.farBatch = batch(far);
    return mesh;
  });
  for (let k = 0; k < CITIZENS.length; k++) for (let i = 0; i < (CITIZENS[k].mode === 1 ? 8 : CAP); i++) cits.push({ k, i, pos: V(0, -500, 0), vel: V(), yaw: 0, pitch: 0, goal: V(), on: false, scare: 0, cd: rnd(0, 2), hp: 1 });
}
function sidewalk(x, z, out) { // nearest-ish spot on a pavement
  const sf = inTown(x, z, 10); if (!sf && Math.max(Math.abs(x), Math.abs(z)) > CITY + 10) return out.set(x, Math.max(groundAt(x, z), Kraken.top(x, z), -150) + rnd(3, 14), z);
  const s = pick([-1, 1]) * rnd(10, 13); if (rnd() < .5) x = Math.round(x / PITCH) * PITCH + s; else z = Math.round(z / PITCH) * PITCH + s; return out.set(x, (sf ? groundAt(x, z) : 0) + (rnd() < .75 ? rnd(1.8, 6) : rnd(8, 40)), z);
}
function spawnCit(c, x, z) { sidewalk(x, z, c.pos); collide(c.pos, 1.2); c.on = true; c.scare = 0; c.vel.set(0, 0, 0); newGoal(c); }
function newGoal(c) { sidewalk(c.pos.x + rnd(-50, 50), c.pos.z + rnd(-50, 50), c.goal); }
function scareAt(p, r, t = 5) { for (const c of cits) if (c.on && near(c.pos, p, r)) { if (c.scare <= 0 && rnd() < .4) ui.say(pick(LINES.scared), c.pos); c.scare = t; c.from = p.clone(); } }
function chompCit(c, eaten = true) { if (!c.on) return; FX.bubbles(c.pos, 26, 6, .4); FX.puff(c.pos, 5, 3, .5, 2.2, [.95, .4, .5], .5, .7); c.on = false; c.cd = rnd(4, 9); if (c.batch) { c.batch.setMatrixAt(c.slot, _hide); c.batch.instanceMatrix.needsUpdate = true; } const n = rnd(5, 60) | 0; drop(c.pos, n); if (eaten) { P.hp = Math.min(100, P.hp + 12); G.stats.chomps++; } }
function updateCits(dt) {
  for (const m of citMesh) { m.count = 0; if (m.farBatch) m.farBatch.count = 0; }
  for (const c of cits) {
    if (!c.on) { c.cd -= dt; if (c.cd < 0) { c.cd = rnd(.2, 1.2); const o = offscreen(60, 200); if (o && inWorld(o[0], o[1], 40)) spawnCit(c, o[0], o[1]); } continue; }
    const d2 = c.pos.distanceToSquared(P.pos); if (d2 > 250 * 250) { c.on = false; c.batch = null; continue; }
    let sp = c.k === 5 ? 2.6 : 4.2; c.scare -= dt;
    if (c.scare > 0) { _a.copy(c.pos).sub(c.from || P.pos); _a.y = Math.abs(_a.y) * .4 + 3; _a.normalize(); sp = 14; }
    else { _a.copy(c.goal).sub(c.pos); if (_a.lengthSq() < 9) newGoal(c); _a.normalize(); if (d2 < 90 && !P.veh && rnd() < dt * .12) ui.say(pick(LINES.idle), c.pos); }
    c.vel.lerp(_a.multiplyScalar(sp), 1 - Math.exp(-2.5 * dt)); c.pos.addScaledVector(c.vel, dt); if (d2 < 120 * 120 && collide(c.pos, 1.1) && c.scare <= 0 && rnd() < .05) newGoal(c);
    const priorYaw = c.yaw;
    const h = Math.hypot(c.vel.x, c.vel.z); if (h > .3) c.yaw += angDiff(c.yaw, Math.atan2(c.vel.x, c.vel.z)) * (1 - Math.exp(-5 * dt)); c.pitch = damp(c.pitch, Math.atan2(c.vel.y, h + 1) * .8, 4, dt);
    _eu.set(-c.pitch, c.yaw, 0); _m4.compose(c.pos, _qq.setFromEuler(_eu), _one); const mesh = citMesh[c.k];
    c.batch = mesh.farBatch && c.pos.distanceToSquared(G.cam.pos)>45*45 ? mesh.farBatch : mesh;
    c.slot = c.batch.count++;
    c.batch.setMatrixAt(c.slot, _m4);
    const mood=c.batch.geometry.attributes.mood;
    if(mood){
      // Stable timing across compacted slots and near/far transitions.
      c.alarm=damp(c.alarm||0,c.scare>0?1:0,c.scare>0?12:3,dt);
      const turn = clamp((c.yaw-priorYaw)/Math.max(.001,dt*4),-1,1);
      c.drift = damp(c.drift||0,turn,4,dt);
      mood.setXYZ(c.slot, c.i*1.73+c.k*2.41, c.alarm, c.drift);
    }
  }
  for (const m of citMesh) {
    m.instanceMatrix.needsUpdate = true;
    if (m.farBatch) {
      m.farBatch.instanceMatrix.needsUpdate = true;
      m.geometry.attributes.mood.needsUpdate = true;
      m.farBatch.geometry.attributes.mood.needsUpdate = true;
    }
  }
}

// --- crime and witnesses --------------------------------------------------------------------------------
function crime(n, what, always) {
  if (War.on) return; // the A.P.D. looks away while Vinnie fights the navy
  let w = always || W.stars > 0;
  if (!w) for (const c of cops) if (near(c.pos, P.pos, 90) && segHit(c.pos, P.pos) >= 1) { w = 1; break; }
  if (!w) for (const c of cits) if (c.on && near(c.pos, P.pos, 38) && segHit(c.pos, P.pos, false) >= 1) { w = 1; break; }
  if (!w) for (const v of cars) if (v.ai === 'traffic' && near(v.pos, P.pos, 32)) { w = 1; break; }
  if (!w) { ui.note('No witnesses.', what); return; }
  W.heat = Math.min(W.heat + n, 12); const s = HEAT.filter((h, i) => i && W.heat >= h).length;
  if (s > W.stars) { if (!W.stars) ui.note(what, 'A witness called the cops'); W.stars = s; W.last.copy(P.pos); W.evade = 0; ui.stars(); Sound.star(); if (s === 1) ui.phoneOnce('cops', 'Cousin Hammer', 'Cops on you? Break line of sight, then sit tight in kelp, a wreck or a drain pipe until the stars fade. Press Q to drop ink.'); if (s === 3) ui.phoneOnce('manta', 'Cousin Hammer', "They've put a manta up with a searchlight. Stay under a roof."); }
}
function clearWanted(msg) { const had = W.stars; W.heat = 0; W.stars = 0; W.evade = 0; W.seen = false; ui.stars(); if (had) { ui.big(msg || 'LOST THEM', '#5dffd6', `${had} star${had > 1 ? 's' : ''} shaken`); G.stats.escapes++; P.cash += had * 50; } for (const c of cops) c.state = 'patrol'; }

// --- cops ---------------------------------------------------------------------------------------------------
const cops = [], harps = []; let harpMesh, ropeGeo, copGeo = {}, spotCone, rosterT = 0;
const COP = {
  mer: { hp: 45, spd: 19, r: 1.4, mode: 1, amp: .16, cd: 2.6, size: 1.1 },
  orca: { hp: 130, spd: 27, r: 2.3, mode: 1, amp: .4, cd: 2.0, size: 1 },
  sword: { hp: 60, spd: 44, r: 1.6, mode: 0, amp: .28, cd: 9, size: 1 },
  manta: { hp: 90, spd: 25, r: 3, mode: 2, amp: .3, cd: 9, size: 1.2 },
};
const ROSTER = [{ mer: 4, orca: 1 }, { mer: 4, orca: 1 }, { mer: 4, orca: 2 }, { mer: 4, orca: 3, manta: 1 }, { mer: 4, orca: 4, manta: 1, sword: 2 }, { mer: 5, orca: 6, manta: 2, sword: 3 }];
function initCops() {
  copGeo = { mer: merGeo({ id: 5, tail: '#24407a', cop: 1 }), orca: orcaGeo(), sword: swordGeo(), manta: mantaGeo() };
  harpMesh = new THREE.InstancedMesh(harpoonGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 40); harpMesh.frustumCulled = false; for (let i = 0; i < 40; i++) harpMesh.setMatrixAt(i, _hide); G.scene.add(harpMesh);
  ropeGeo = new THREE.BufferGeometry(); ropeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 6), 3)); const rl = new THREE.LineSegments(ropeGeo, new THREE.LineBasicMaterial({ color: '#ffe2a8' })); rl.frustumCulled = false; G.scene.add(rl);
  spotCone = new THREE.ConeGeometry(1, 1, 24, 1, true); spotCone.translate(0, -.5, 0);
}
function spawnCop(type, x, y, z) {
  const d = COP[type], m = type === 'mer' ? bodyMat(d.mode, {mer: true}) : Real.mat(d.mode); m.uB.value.y = d.amp; const mesh = new THREE.Mesh(copGeo[type], m); mesh.scale.setScalar(d.size); mesh.frustumCulled = false; G.scene.add(mesh);
  const c = { type, d, mesh, uB: m.uB.value, pos: mesh.position.set(x, y, z), vel: V(), yaw: rnd() * TAU, pitch: 0, hp: d.hp, state: 'patrol', goal: V(x, y, z), cd: rnd(1, 2.5), think: rnd(0, .25), dir: V(0, 0, 1), phase: rnd() * 6, sees: false, stun: 0 };
  if (type === 'manta') { c.cone = new THREE.Mesh(spotCone, new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); c.cone.material.defines = { GLOW: 1 }; c.cone.frustumCulled = false; G.scene.add(c.cone); c.spot = V(x, 0, z); }
  cops.push(c); return c;
}
function removeCop(c) { const i = cops.indexOf(c); if (i < 0) return; cops.splice(i, 1); G.scene.remove(c.mesh); c.mesh.material.dispose(); if (c.cone) { G.scene.remove(c.cone); c.cone.material.dispose(); } for (const t of P.tethers) if (t.c === c) t.t = 0; }
function hurtCop(c, n, shot) { c.hp -= n; c.stun = .7; FX.bubbles(c.pos, 18, 6, .4); FX.puff(c.pos, 3, 2, .6, 2.5, [.95, .4, .5], .5, .6); c.state = 'chase'; if (c.hp <= 0) { FX.bubbles(c.pos, 60, 10, .6); FX.flash(c.pos, 7, [.5, .8, 1]); drop(c.pos, 80); if ((c.type === 'mer' || c.type === 'orca') && rnd() < .4) Arms.drop('harpoon', c.pos, 4); crime(1.6, shot ? 'Shooting down an officer' : 'Eating an officer', true); removeCop(c); } else crime(shot ? Math.min(.95, n * .024) : .95, shot ? 'Shooting an officer' : 'Biting an officer', true); }
function copWaypoint(c) { // where should this cop swim right now?
  if (c.state === 'patrol') { if (near(c.pos, c.goal, 10) || rnd() < .02) { const a = rnd() * TAU; c.goal.set(clamp(c.pos.x + Math.sin(a) * 90, WORLD.x0 + 80, WORLD.x1 - 80), 0, clamp(c.pos.z + Math.cos(a) * 90, WORLD.z0 + 80, WORLD.z1 - 80)); c.goal.y = groundAt(c.goal.x, c.goal.z) + rnd(6, 26); } return c.goal; }
  if (c.sees) { if (c.type === 'manta') return _c.set(W.last.x, Math.min(W.last.y + 34, SURF - 12), W.last.z); if (c.type === 'sword') return c.cd < 1.4 ? _c.copy(P.pos).addScaledVector(P.vel, .35) : _c.copy(P.pos).add(_d.set(Math.sin(c.phase) * 38, 9, Math.cos(c.phase) * 38)); const a = Math.atan2(c.pos.x - P.pos.x, c.pos.z - P.pos.z) + .35, r = c.type === 'orca' ? 11 : 19; return _c.set(P.pos.x + Math.sin(a) * r, P.pos.y + Math.sin(c.phase * .1) * 3, P.pos.z + Math.cos(a) * r); }
  if (near(c.pos, c.goal, 9) || c.search !== W.sid) { c.search = W.sid; const r = Math.min(12 + W.evade * 5, 95), a = rnd() * TAU; c.goal.set(W.last.x + Math.sin(a) * r * rnd(.2, 1), 0, W.last.z + Math.cos(a) * r * rnd(.2, 1)); c.goal.y = Math.max(groundAt(c.goal.x, c.goal.z) + 4, W.last.y + rnd(-8, 14)); if (c.type === 'manta') c.goal.y = Math.min(W.last.y + 38, SURF - 12); }
  return c.goal;
}
function updateCops(dt) {
  rosterT -= dt; if (rosterT < 0) { // keep the right number of units in the area
    rosterT = W.stars ? 1.1 : 3; const want = ROSTER[W.stars]; for (const k in COP) { const n = cops.filter(c => c.type === k).length; if (n < (want[k] || 0)) { const o = offscreen(W.stars ? 95 : 120, 190); if (o && inWorld(o[0], o[1], 50)) { const y = clamp(P.pos.y + rnd(0, 25), Math.max(groundAt(o[0], o[1]), Kraken.top(o[0], o[1])) + 6, SURF - 10); const c = spawnCop(k, o[0], y, o[1]); collide(c.pos, c.d.r); if (W.stars) c.state = 'chase'; } } else if (n > (want[k] || 0)) { const f = cops.find(c => c.type === k && !near(c.pos, P.pos, 130)); if (f) removeCop(f); } }
    for (const c of [...cops]) if (!near(c.pos, P.pos, 330)) removeCop(c);
  }
  // how well hidden are we?
  const spd = P.vel.length(); W.cover = Gladys.riding ? 'coral' : inkHide() ? 'ink' : coverAt(P.pos); const night = 1 - OC.oT.value.y;
  W.sight = (125 - night * 40) * (P.veh ? 1.15 : spd < 5 ? .75 : 1); if (W.cover === 'ink') W.sight = 5; else if (W.cover === 'kelp') W.sight = P.veh ? 45 : spd < 12 ? 9 : 24; else if (W.cover) W.sight = spd < 12 ? 16 : 30;
  if (P.pos.y > SURF + 2) W.sight = 60;
  if(Cinder.evacuation) W.sight *= .35;
  let seen = false;
  for (const c of [...cops]) {
    const d = c.d, dist = c.pos.distanceTo(P.pos); c.stun = Math.max(0, c.stun - dt); c.think -= dt; c.cd -= dt;
    if (c.think < 0) {
      c.think = .22; let see = false;
      if (W.stars && G.mode === 'play') { c.state = 'chase'; const front = _a.copy(P.pos).sub(c.pos).normalize().dot(c.dir) > (c.sees ? -.7 : .05); see = dist < W.sight && (front || dist < 9) && segHit(c.pos, P.pos) >= 1; if (c.type === 'manta' && !see && c.spot.distanceTo(P.pos) < 9 && !W.cover) see = segHit(c.pos, P.pos) >= 1; }
      else c.state = 'patrol'; c.sees = see;
      const w = copWaypoint(c); _a.copy(w).sub(c.pos); const far = _a.length(); _a.normalize(); c.far = far;
      // feel for walls: straight on, else over, left or right
      const L = Math.min(far, 24); if (segHit(c.pos, _b.copy(c.pos).addScaledVector(_a, L)) < 1) { const s = c.pos.x * 7 % 2 > 0 ? 1 : -1, opt = [[0, 1.1], [s * .9, .3], [-s * .9, .3], [0, 4], [s * 1.7, .6], [-s * 1.7, .6]]; for (const [t, u] of opt) { const cs = Math.cos(t), sn = Math.sin(t); _d.set(_a.x * cs + _a.z * sn, _a.y + u, _a.z * cs - _a.x * sn).normalize(); if (segHit(c.pos, _b.copy(c.pos).addScaledVector(_d, L)) >= 1) { _a.copy(_d); break; } } }
      c.want = (c.want || V()).copy(_a);
    }
    if (c.sees) seen = true;
    let sp = c.state === 'patrol' ? 7 : d.spd * (1 + W.stars * .03); if (c.type === 'sword' && c.sees && c.cd < 1.4) sp = 62; else if (c.far < 10) sp *= clamp(c.far / 10, .1, 1); if (c.stun) sp *= .15; if (W.cover === 'ink' && dist < 16) sp *= .35;
    c.vel.lerp(_a.copy(c.want || c.dir).multiplyScalar(sp), 1 - Math.exp(-2.4 * dt)); for (const o of cops) if (o !== c && near(o.pos, c.pos, 5)) c.vel.add(_a.copy(c.pos).sub(o.pos).multiplyScalar(dt * 5));
    c.pos.addScaledVector(c.vel, dt); if (c.pos.y > SURF - 4) c.pos.y = SURF - 4; collide(c.pos, d.r);
    // face the way we swim, or face the shark while shooting
    const aim = c.sees && c.type !== 'sword' && c.type !== 'manta' && dist < 60; _a.copy(aim ? _b.copy(P.pos).sub(c.pos) : c.vel); const h = Math.hypot(_a.x, _a.z), dy = h > .2 ? angDiff(c.yaw, Math.atan2(_a.x, _a.z)) : 0; c.yaw += dy * (1 - Math.exp(-5 * dt)); c.pitch = damp(c.pitch, clamp(Math.atan2(_a.y, h + .5), -1, 1), 5, dt); dirOf(c.yaw, c.pitch, c.dir);
    const v = c.vel.length(); c.phase += dt * (2.5 + v * .28); c.uB.x = c.phase; c.uB.z = clamp(-dy, -1, 1) * .5; pose(c.mesh, c.yaw, c.pitch, clamp(-dy * .8, -.6, .6));
    if (c.type === 'mer') {
      const face = c.mesh.material.expression.value;
      face.x = damp(face.x, aim ? 1 : c.state === 'chase' ? .5 : 0, 6, dt);
    }
    if (c.sees && G.mode === 'play' && !c.stun) {
      if (c.type === 'sword') { if (dist < 4.5 && c.cd < 1.4) { c.cd = 4.5; hurtRide(16, 'stabbed'); P.vel.addScaledVector(c.dir, 14); FX.bubbles(P.pos, 24, 7, .4); Sound.hit(); } if (c.cd < 0) c.cd = 1.3; if (c.cd < .05) c.cd = 4; }
      else if (c.type !== 'manta' && c.cd < 0 && dist < 72 && G.t > (W.nextShot || 0)) { W.nextShot = G.t + .95 - W.stars * .12; c.cd = Math.max(.9, d.cd - W.stars * .2) * rnd(.8, 1.3); shoot(c, dist); }
      if (dist < 23) P.near = c;
    }
    if (c.cone) { const t = c.sees ? P.pos : _b.set(W.last.x + Math.sin(G.t * .7 + c.phase * .1) * 26, 0, W.last.z + Math.cos(G.t * .9) * 26); c.spot.lerp(_c.set(t.x, Math.max(groundAt(t.x, t.z), c.sees ? P.pos.y - 3 : -999), t.z), 1 - Math.exp(-2.2 * dt)); const L = c.pos.distanceTo(c.spot) + 8; c.cone.position.copy(c.pos); c.cone.scale.set(L * .2, L, L * .2); c.cone.quaternion.setFromUnitVectors(_a.set(0, -1, 0), _b.copy(c.spot).sub(c.pos).normalize()); c.cone.material.color.set(c.sees ? '#ffb0a0' : '#fff4c0'); }
  }
  if (W.stars) {
    if (seen) { W.seen = true; W.last.copy(P.pos); W.evade = 0; W.sid = (G.t * .5) | 0; }
    else { W.seen = false; W.evade += dt * (W.cover ? 1.6 : 1); W.limit = 9 + W.stars * 4; if (W.evade > W.limit) clearWanted(); }
  }
}
function shoot(c, dist) {
  if (harps.length > 34) return; const s = _a.copy(c.pos).addScaledVector(c.dir, 3); const t = dist / 85, err = .03 + Math.min(P.vel.length() / 42, 1.2) * .1 - W.stars * .004;
  const v = _b.copy(P.pos).addScaledVector(P.vel, t * rnd(.6, 1.1)).sub(s).normalize(); v.x += rnd(-err, err); v.y += rnd(-err, err); v.z += rnd(-err, err); harps.push({ p: s.clone(), v: v.normalize().multiplyScalar(85).clone(), c, t: 1.4 }); FX.bubbles(s, 7, 3, .22); Sound.harpoon(c.pos);
}
function updateHarps(dt) {
  const R = ropeGeo.attributes.position.array; let r = 0;
  for (let i = harps.length - 1; i >= 0; i--) {
    const h = harps[i]; h.t -= dt; const n = _a.copy(h.p).addScaledVector(h.v, dt); let end = h.t <= 0;
    // closest approach to the player this step
    const ab = _b.copy(n).sub(h.p), u = clamp(_c.copy(P.pos).sub(h.p).dot(ab) / ab.lengthSq(), 0, 1), hit = _c.copy(h.p).addScaledVector(ab, u).distanceTo(P.pos) < (P.veh ? P.veh.d.r + .6 : 1.75);
    if (hit && G.mode === 'play') { end = true; Sound.hit(); FX.bubbles(P.pos, 14, 5, .3); if (P.veh) damageCar(P.veh, 11); else { hurt(W.stars > 2 ? 6 : 4, 'harpooned'); if (cops.includes(h.c) && P.tethers.length < 4) P.tethers.push({ c: h.c, t: 3.4 }); ui.phoneOnce('rope', 'Cousin Hammer', "You're roped! Hold boost to snap the line before they reel you in."); } }
    else if (segHit(h.p, n) < 1) { end = true; FX.bubbles(h.p, 4, 2, .2); }
    if (end) { harps.splice(i, 1); continue; } h.p.copy(n); if (rnd() < .5) FX.bubbles(h.p, 1, .4, .15);
  }
  for (let i = 0; i < 40; i++) { const h = harps[i]; if (h) { _qq.setFromUnitVectors(_a.set(0, 0, 1), _b.copy(h.v).normalize()); harpMesh.setMatrixAt(i, _m4.compose(h.p, _qq, _one)); if (cops.includes(h.c)) { R.set([h.p.x, h.p.y, h.p.z, h.c.pos.x, h.c.pos.y, h.c.pos.z], r); r += 6; } } else harpMesh.setMatrixAt(i, _hide); }
  for (const t of P.tethers) { R.set([P.pos.x, P.pos.y + .5, P.pos.z, t.c.pos.x, t.c.pos.y, t.c.pos.z], r); r += 6; }
  ropeGeo.setDrawRange(0, r / 3); ropeGeo.attributes.position.needsUpdate = true; harpMesh.instanceMatrix.needsUpdate = true;
}

// --- ink, money and other things lying around ------------------------------------------------------------------
const inks = [], drops = [], items = []; let coinMesh;
const inkHide = () => inks.some(k => near(k.p, P.pos, k.r));
function dropInk() { if (P.inkCd > 0) return; if (P.ink < 1) { ui.note('Out of ink', 'Glowing black bottles refill it'); P.inkCd = .5; return; } P.ink--; P.inkCd = .6; const p = P.pos.clone(); inks.push({ p, r: 9, t: 9 }); FX.puff(p, 34, 9, 2, 11, [.03, .015, .07], .85, 7); Sound.ink(); ui.stats(); }
function drop(p, n) { for (let i = 0; i < clamp(n / 12, 1, 6); i++) if (drops.length < 60) drops.push({ p: V(p.x + rnd(-2, 2), p.y + rnd(-1, 1), p.z + rnd(-2, 2)), n: Math.ceil(n / clamp(n / 12, 1, 6)), t: 14, v: V(rnd(-4, 4), rnd(1, 5), rnd(-4, 4)) }); }
function initItems() {
  coinMesh = new THREE.InstancedMesh(merge([cyl(.55, .55, .12, 16, '#fff0c4', mat(0, 0, 0, Math.PI / 2)), ...[0, 1, 2, 3, 4].map(i => box(.09, .34, .16, '#c99a45', mat(Math.sin(i * TAU / 5) * .24, Math.cos(i * TAU / 5) * .24, 0, 0, 0, -i * TAU / 5)))]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6a4a10' }), 60); coinMesh.frustumCulled = false; for (let i = 0; i < 60; i++) coinMesh.setMatrixAt(i, _hide); G.scene.add(coinMesh);
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#553300' }), cg = conchGeo(), up = clamGeo(1), lo = clamGeo(0), bm = new THREE.MeshLambertMaterial({ vertexColors: true });
  POI.conches.forEach((p, i) => { const m = new THREE.Mesh(cg, lit); m.position.copy(p); m.scale.setScalar(1.5); G.scene.add(m); items.push({ kind: 'conch', id: i, p, m }); });
  POI.clams.forEach((p, i) => { const g = new THREE.Group(), a = new THREE.Mesh(up, bm), b = new THREE.Mesh(lo, bm), pearl = new THREE.Mesh(ball(.7, col('#fff6fb').multiplyScalar(1.6), null, 14), bm); a.position.set(0, .9, -2.2); b.position.set(0, .9, -2.2); pearl.position.set(0, 1.3, 0); g.add(a, b, pearl); a.rotation.x = -.16; g.position.copy(p); colCyl(p.x, p.z, 1.9, p.y - 1, p.y + 1.7); g.rotation.y = i * 1.7; G.scene.add(g); items.push({ kind: 'clam', id: i, p: V(p.x, p.y + 1.6, p.z), m: g, lid: a, pearl, open: 0, cd: 0 }); });
  const ig = merge([cyl(.45, .55, 1, 10, '#1a1030'), cyl(.16, .3, .5, 8, '#3a2260', mat(0, .7, 0)), cyl(.2, .2, .25, 8, '#d9a55a', mat(0, 1, 0)), box(.5, .4, .1, col('#b06bff').multiplyScalar(2), mat(0, 0, .5))]);
  for (const [x, z] of [[-42, 118], [168, 210], [-290, -120], [250, -250], [-200, 330], [60, 380], [470, -20], [560, -330], [0, -590], [-560, -480], [-520, 560], [-60, 610], [180, 560], [540, 330], [330, 40], [-370, 60], [690, 150], [-126, -300]]) { const p = V(x, groundAt(x, z) + 3.2, z), m = new THREE.Mesh(ig, bm); collide(p, 1); m.position.copy(p); m.scale.setScalar(1.2); G.scene.add(m); items.push({ kind: 'ink', p, m, cd: 0 }); }
}
function updateItems(dt) {
  for (let i = inks.length - 1; i >= 0; i--) { const k = inks[i]; k.t -= dt; k.r = Math.min(13, k.r + dt * 2); if (k.t < 0) inks.splice(i, 1); }
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t -= dt; d.v.multiplyScalar(Math.exp(-2 * dt)); d.v.y -= dt; const q = d.p.distanceTo(P.pos); if (q < 14 && d.t < 13.4) d.v.addScaledVector(_a.copy(P.pos).sub(d.p).normalize(), dt * 130); d.p.addScaledVector(d.v, dt); d.p.y = Math.max(d.p.y, groundAt(d.p.x, d.p.z) + .8); if (q < 3.2 && d.t < 13.4) { P.cash += d.n; Sound.coin(); ui.stats(); d.t = -1; } if (d.t < 0) drops.splice(i, 1); }
  for (let i = 0; i < 60; i++) { const d = drops[i]; coinMesh.setMatrixAt(i, d ? _m4.compose(d.p, _qq.setFromEuler(_eu.set(0, G.t * 4 + i, 0)), _one) : _hide); } coinMesh.instanceMatrix.needsUpdate = true;
  for (const t of items) {
    if (t.gone) continue; const near2 = t.p.distanceToSquared(P.pos);
    if (t.kind === 'conch') { t.m.rotation.y += dt * 1.6; t.m.position.y = t.p.y + Math.sin(G.t * 2 + t.id) * .3; if (rnd() < dt * 2 && near2 < 8000) FX.flash(_a.copy(t.p).add(_b.set(rnd(-1.5, 1.5), rnd(-1.5, 1.5), rnd(-1.5, 1.5))), .8, [1, .8, .3], .6); if (near2 < 16) { t.gone = true; t.m.visible = false; save.conch.push(t.id); P.cash += 250; const n = save.conch.length, N = POI.conches.length; ui.big(n === N ? 'KING OF THE CONCH' : 'GOLDEN CONCH', '#ffd23d', `${n} of ${N} found, S$250`); Sound.star(); store(); } }
    else if (t.kind === 'ink') { t.cd -= dt; t.m.visible = t.cd <= 0; t.m.rotation.y += dt; if (t.cd <= 0 && near2 < 14 && P.ink < 5) { P.ink = Math.min(5, P.ink + 2); t.cd = 60; ui.note('Squid ink +2', 'Press Q to disappear in it'); Sound.coin(); ui.stats(); } }
    else { t.cd -= dt; if (t.cd <= 0 && t.open === 1) { t.open = 0; t.pearl.visible = true; } t.lid.rotation.x = damp(t.lid.rotation.x, t.open ? -1.15 : -.16 + Math.sin(G.t * 1.3 + t.id) * .05, 5, dt); }
  }
}

// --- school fish, jellyfish and the old whale -----------------------------------------------------------------------
const amb = {};
function initAmbient() {
  const n = 480; amb.m = new THREE.InstancedMesh(minnowGeo(), Real.mat(0), n); amb.m.material.uB.value.y = .08; amb.m.frustumCulled = false; amb.f = [];
  const S = amb.s = [...Array(14)].map((_, i) => ({ x: sr(-500, 500), z: sr(-500, 500), y: sr(18, 80), r: sr(30, 90), w: sr(.06, .16) * (i % 2 ? 1 : -1), a: srand() * 6, c: V(), col: spick(['#d9c27a', '#8fb4c9', '#c99a86', '#c9d6df', '#a3bfae']) }));
  for (let i = 0; i < n; i++) { amb.f.push({ s: S[i % 14], o: V(sr(-7, 7), sr(-3.5, 3.5), sr(-7, 7)), p: V(0, -99, 0), k: srand() * 6 }); amb.m.setColorAt(i, col(S[i % 14].col)); } G.scene.add(amb.m);
  amb.j = new THREE.InstancedMesh(jellyGeo(), jellyMat(), 46); amb.j.frustumCulled = false; amb.j.renderOrder = 3; amb.jl = [...Array(46)].map((_, i) => { const x = sr(-780, 780), z = sr(-780, 780); amb.j.setColorAt(i, col(spick(['#e8b6c4', '#b9d3e6', '#cdb8de', '#dfe6d8']))); return [x, Math.max(groundAt(x, z), 0) + sr(35, 90), z, sr(1.5, 4.5), srand() * 6]; }); G.scene.add(amb.j);
  amb.sailback = sailbackMesh(); G.scene.add(amb.sailback);
  const wm = Real.mat(1); wm.uB.value.y = 0; amb.w = new THREE.Mesh(whaleGeo(), wm); amb.w.scale.setScalar(1.7); amb.w.frustumCulled = false; G.scene.add(amb.w);
  Deep.init(); Rift.init();
}
function updateAmbient(dt) {
  Deep.update(dt); Rift.update(dt);
  for (const s of amb.s) { s.a += s.w * dt; const x = s.x + Math.sin(s.a) * s.r, z = s.z + Math.cos(s.a) * s.r; s.v = Math.atan2(Math.cos(s.a) * s.w, -Math.sin(s.a) * s.w); s.c.set(x, s.y + Math.sin(s.a * 2.3) * 7, z); }
  amb.f.forEach((f, i) => { _a.copy(f.s.c).add(f.o); _a.y += Math.sin(G.t + f.k); const d = f.p.distanceTo(P.pos); if (d < 13) _a.add(_b.copy(f.p).sub(P.pos).normalize().multiplyScalar(26 - d)); f.p.lerp(_a, 1 - Math.exp(-(d < 14 ? 5 : 2) * dt)); amb.m.setMatrixAt(i, _m4.compose(f.p, _qq.setFromEuler(_eu.set(0, f.s.v + Math.sin(G.t * 1.5 + f.k) * .25, 0)), _one)); }); amb.m.instanceMatrix.needsUpdate = true;
  amb.jl.forEach((j, i) => { const b = Math.sin(G.t * 1.4 + j[4]); amb.j.setMatrixAt(i, _m4.compose((j.q ??= V()).set(j[0] + Math.sin(G.t * .06 + j[4]) * 20, j[1] + b * 1.4 + Math.sin(G.t * .05 + j[4]) * 12, j[2]), _qq.identity(), _b.set(j[3] * (1 + b * .1), j[3] * (1 - b * .12), j[3] * (1 + b * .1)))); }); amb.j.instanceMatrix.needsUpdate = true;
  const a = G.t * .012 + 2; amb.w.position.set(Math.sin(a) * 430, 128 + Math.sin(G.t * .1) * 6, Math.cos(a) * 430); pose(amb.w, a + Math.PI / 2, Math.cos(G.t * .1) * .05, 0); amb.w.material.uB.value.x = G.t * 1.1;
  // Follow a clockwise circuit in open water south of the city.
  const lap = G.t * .043, sail = amb.sailback;
  sail.position.set(155 + Math.sin(lap)*121, 114 + Math.sin(2*lap)*11, 625 + Math.cos(lap)*121);
  pose(sail, lap + Math.PI/2, .12*Math.cos(2*lap), -.076);
  sail.material.clock.value = G.t;
  // vents belch bubbles and smoke
  for (const v of POI.vents) if (near(v, P.pos, 260) && rnd() < dt * 9) { FX.add(v.x + rnd(-1, 1), v.y, v.z + rnd(-1, 1), rnd(-1, 1), rnd(7, 12), rnd(-1, 1), 5, 2, 9, .07, .06, .08, .45, 1, .25); FX.bubbles(v, 1, 2, .5); }
}

// --- the player -----------------------------------------------------------------------------------------------------------
let hero, seat;
function initPlayer() { hero = HEROES.shark.make(); G.scene.add(hero.group); }
function hurt(n, why) { if (G.mode !== 'play') return; P.hp -= n; P.hurtT = 0; ui.flash(); G.shake = Math.max(G.shake, .25); if (P.hp > 0) return; const ward = nearest(POI.hospitals); lose('FILLETED', '#ff4a5e', `You wake up at ${ward.name || 'Mercy Reef'}. They kept some cash for stitches.`, ward, .15); }
function hurtRide(n, why) { if (P.veh) damageCar(P.veh, n * 1.6); else hurt(n, why); }
function lose(title, c, sub, at, fee) {
  if (G.mode !== 'play') return; G.mode = 'down'; G.slow = .3; War.fail(); Arms.down(title === 'NETTED'); W.seen = false; if (P.veh) leaveCar(true); ui.big(title, c, sub, 4.2); Sound.lose();
  setTimeout(() => ui.fade(() => { G.slow = 1; P.cash = Math.floor(P.cash * (1 - fee)); P.hp = 100; P.st = 1; P.ink = Math.max(P.ink, 2); P.tethers = []; P.net = 0; W.heat = 0; W.stars = 0; W.evade = 0; ui.stars(); for (const c of [...cops]) removeCop(c); harps.length = 0; P.pos.copy(at); P.vel.set(0, 0, 0); P.yaw = G.cam.yaw = 0; G.mode = 'play'; ui.stats(); store(); }), 2600);
}
function findCar() { let b = null, bd = 9.5; for (const v of cars) { if (v.sink || v.ai === 'pool') continue; const d = v.pos.distanceTo(P.pos) - v.d.r * .5; if (d < bd) { bd = d; b = v; } } return b; }
function useKey() {
  if (Gladys.riding && Gladys.use()) return; if (SideJobs.accept() || Yard.accept() || Market.accept() || Gladys.use()) return;
  if (Arms.atShop()) { Arms.openShop(); return; }
  if (P.veh) { leaveCar(false); return; } const v = findCar(); if (!v) return;
  const driven = v.drv.visible; setDriver(v, false); P.veh = v; const owned = v.owned; v.owned = true; v.ai = 'player'; v.vel.set(Math.sin(v.yaw) * v.spd * .5, 0, Math.cos(v.yaw) * v.spd * .5); P.vel.copy(v.vel); P.pos.copy(v.pos); P.yaw = v.yaw; P.pitch = 0; P.tethers = []; Sound.door(); FX.bubbles(v.pos, 24, 6, .4); G.stats.boosted++;
  if (driven) { const c = cits.find(c => !c.on && CITIZENS[c.k].mode === 1) || cits.find(c => !near(c.pos, P.pos, 60)); if (c) { c.on = true; c.pos.copy(v.pos).add(_a.set(Math.cos(v.yaw) * 4, 2, -Math.sin(v.yaw) * 4)); collide(c.pos, 1.2); c.vel.set(0, 6, 0); c.scare = 6; c.from = P.pos.clone(); ui.say(pick(LINES.jack), c.pos); } }
  if (!owned) { if (v.d.cop) crime(2, 'Stealing a police cruiser', true); else if (driven) crime(1, 'Grand theft aqua'); else crime(.6, 'Hotwiring a ride'); }
  ui.car(v.d.name); Radio.enter(); ui.phoneOnce('car', 'Cousin Hammer', "Sweet ride. R changes the station. If it gets hot, Inky's Respray (pink on your map) wipes your stars for S$100.");
}
function leaveCar(force) { const v = P.veh; if (!v) return; P.veh = null; v.vel.copy(P.vel); v.ai = v.sink ? 'wreck' : 'left'; v.idle = 0; v.yaw = P.yaw; P.pos.y += 3; P.pos.addScaledVector(_a.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), 3.2); collide(P.pos, 1.5); P.vel.multiplyScalar(.4); if (force) P.vel.y += 14; Radio.leave(); Sound.door(); }
function doBite() {
  if (P.biteCd > 0) return; if (P.veh) { Sound.honk(P.pos, 1); P.biteCd = .5; scareAt(P.pos, 22, 3); return; }
  P.bite = 1; P.biteCd = .48; Sound.bite();
  // lunge toward the best thing in front of the teeth
  let best = null, bs = 1e9; const f = P.fwd, test = (o, p, r, kind) => { const d = _a.copy(p).sub(P.pos), l = d.length(); if (l > 11 + r) return; const k = d.dot(f) / l; if (k < .45 && l > 4 + r) return; if (k < -.1) return; const s = l - r + (1 - k) * 8; if (s < bs) { bs = s; best = { o, p, r, kind, l }; } };
  for (const c of cits) if (c.on) test(c, c.pos, 1, 'cit'); for (const c of cops) test(c, c.pos, c.d.r, 'cop'); for (const t of items) if (t.kind === 'clam' && !t.open) test(t, t.p, 2, 'clam'); for (const v of cars) if (!v.sink && v.ai !== 'pool') test(v, v.pos, v.d.r, 'car'); for (const n of War.targets()) test(n, n.pos, n.r, 'navy');
  for (const m of Gangs.targets()) if (!m.ally) test(m, m.pos, m.r, 'gang'); for (const a of Deep.targets()) test(a, a.pos, a.r, 'deep'); for (const a of Beasts.targets()) test(a, a.pos, a.r, 'beast');
  if (best) { _a.copy(best.p).sub(P.pos).normalize(); P.vel.addScaledVector(_a, 20); P.lock = { ...best, t: .28 }; } else P.vel.addScaledVector(f, 13);
}
function resolveBite(b) {
  const d = b.p.distanceTo(P.pos) - b.r; if (d > 4.6) return false; const at = _d.copy(b.p);
  if (b.kind === 'cit') { chompCit(b.o); scareAt(at, 34, 6); ui.pop('CHOMP', at); crime(.95, 'Eating a resident'); }
  else if (b.kind === 'cop') { ui.pop('CRUNCH', at); hurtCop(b.o, 40); scareAt(at, 30); }
  else if (b.kind === 'navy') War.bite(b.o, at);
  else if (b.kind === 'deep') { ui.pop('CRUNCH', at); Deep.hurt(b.o, 40, at); }
  else if (b.kind === 'beast') { ui.pop('CRUNCH', at); Beasts.hurt(b.o, 40, at); }
  else if (b.kind === 'gang') { ui.pop('CRUNCH', at); Gangs.hurt(b.o, 40, at); }
  else if (b.kind === 'clam') { b.o.open = 1; b.o.cd = 180; b.o.pearl.visible = false; P.cash += 150; ui.pop('PEARL S$150', at); FX.flash(at, 5, [1, .8, .95], .5); FX.bubbles(at, 30, 6, .4); Sound.star(); ui.stats(); }
  else { const v = b.o; ui.pop('CLANG', at); v.vel.addScaledVector(P.fwd, 9); if (v.ai === 'traffic') v.panic = 6; damageCar(v, 26, true); FX.bubbles(at, 16, 5, .35); Sound.hit(); if (!v.sink) crime(.3, 'Chewing on traffic'); }
  G.shake = Math.max(G.shake, .3); Sound.crunch(); return true;
}
function updatePlayer(dt) {
  const v = P.veh, cam = G.cam, playing = G.mode === 'play', grabber = P.near; P.near = null;
  const cf = dirOf(cam.yaw, v ? clamp(cam.pitch + .1, -.6, .6) : cam.pitch + .06, _a), rt = _b.set(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)); const want = _c.set(0, 0, 0);
  if (playing) { want.addScaledVector(cf, I.y).addScaledVector(rt, I.x); want.y += I.v * (v ? .75 : .9); } let mag = Math.min(want.length(), 1); if (mag > .05) want.normalize(); else mag = 0;
  const water = P.pos.y < SURF - .2, boosting = I.boost && mag && P.st > .02 && playing; P.boosting = boosting;
  P.st = clamp(P.st + (boosting ? -dt * (v ? .2 : .24) : dt * .2), 0, 1); if (boosting && P.st < .03) { I.boost = false; }
  P.hurtT += dt; if (P.hurtT > 7 && P.hp < 60) P.hp = Math.min(60, P.hp + dt * 4);
  P.tethers = P.tethers.filter(t => (t.t -= dt * (boosting ? 3.2 : 1)) > 0 && cops.includes(t.c)); const drag = Math.pow(.72, P.tethers.length);
  const max = (v ? v.d.max * (boosting ? 1.25 : .72) : boosting ? 42 : 21) * drag, acc = v ? v.d.acc : boosting ? 3.6 : 3, turn = v ? v.d.turn : 7;
  if (water) {
    if (P.air > .25) { // splash down
      const h = P.airTop - SURF; Sound.splash(); FX.bubbles(P.pos, 60, 11, .8); G.shake = .5; if (h > 5) { const cash = Math.round(h * 6 + P.air * 20); P.cash += cash; G.stats.bestAir = Math.max(G.stats.bestAir, h); if (War.on) ui.pop(`+S$${cash}`, P.pos); else ui.big(h > 22 ? 'INSANE BREACH' : 'BREACH BONUS', '#7df3ff', `${h.toFixed(0)} m high, ${P.air.toFixed(1)} s of air, S$${cash}`); ui.stats(); } }
    P.air = 0; P.airTop = SURF;
    if (mag) { const ty = Math.atan2(want.x, want.z), h = Math.hypot(want.x, want.z), dy = h > .15 ? angDiff(P.yaw, ty) : 0, step = clamp(dy * (v ? 3 : 7), -turn, turn) * dt; P.yaw += step; P.turn = damp(P.turn || 0, clamp(dy, -1, 1), 6, dt); P.pitch = damp(P.pitch, clamp(Math.asin(clamp(want.y, -1, 1)), v ? -.6 : -1.35, v ? .6 : 1.35), v ? 3 : 6, dt); } else { P.turn = damp(P.turn || 0, 0, 5, dt); P.pitch = damp(P.pitch, 0, 1.5, dt); }
    dirOf(P.yaw, P.pitch, P.fwd); const tv = _a.copy(P.fwd).multiplyScalar(max * mag);
    const k = 1 - Math.exp(-(mag ? acc : v ? .7 : 1.1) * dt); P.vel.lerp(tv, k); if (P.pos.y > SURF - 3 && P.vel.y > 0 && P.vel.length() < 26) P.vel.y *= Math.exp(-5 * dt);
  } else { // flying!
    P.vel.x += want.x * mag * 16 * dt; P.vel.z += want.z * mag * 16 * dt; // a little steering in the air
    P.vel.y -= 27 * dt; P.air += dt; P.airTop = Math.max(P.airTop, P.pos.y); const h = Math.hypot(P.vel.x, P.vel.z); if (h > 1) P.yaw += angDiff(P.yaw, Math.atan2(P.vel.x, P.vel.z)) * dt * 3; P.pitch = damp(P.pitch, clamp(Math.atan2(P.vel.y, h), -1.3, 1.3), 5, dt); dirOf(P.yaw, P.pitch, P.fwd); if (P.air < .1 && P.vel.y > 14) { Sound.splash(); FX.bubbles(P.pos, 30, 9, .6); }
  }
  for (const t of P.tethers) if (P.pos.distanceTo(t.c.pos) > 14) { _a.copy(t.c.pos).sub(P.pos).normalize(); _a.y *= .2; P.vel.addScaledVector(_a, dt * 20); }
  // the Expressway
  P.stream = 0; for (const L of STREAMS) {
    const n = L.pts.length; let bi = 0, bd = 1e9; for (let i = 0; i < n; i += 3) { const d = L.pts[i].distanceToSquared(P.pos); if (d < bd) { bd = d; bi = i; } } if (bd > 700) continue;
    for (let i = bi - 3, e = bi + 3; i <= e; i++) { const j = (i + n) % n, d = L.pts[j].distanceToSquared(P.pos); if (d < bd) { bd = d; bi = j; } } if (bd > 110) continue;
    P.stream = 1; const T = L.tan[bi]; _a.copy(L.pts[bi]).sub(P.pos);
    if (L.long && !(mag && want.dot(T) < .6)) P.vel.lerp(_a.multiplyScalar(6).addScaledVector(T, L.top), 1 - Math.exp(-2.6 * dt)); // the Conveyor holds on round the bends, unless you swim across it
    else { P.vel.addScaledVector(T, dt * L.push); P.vel.addScaledVector(_a, dt * 3.2); } if (P.vel.length() > L.top) P.vel.setLength(L.top); if (!mag) { P.yaw += angDiff(P.yaw, Math.atan2(T.x, T.z)) * dt * 3; }
    if (L.long) Outer.ride(L, bi); else ui.phoneOnce('stream', 'Cousin Hammer', "That's the Gulf Stream Expressway. Ride it and you can cross the whole map in no time."); break;
  }
  // the edge of the world is a strong current
  { const ex = Math.max(WORLD.x0 + 55 - P.pos.x, 0) - Math.max(P.pos.x - WORLD.x1 + 55, 0), ez = Math.max(WORLD.z0 + 55 - P.pos.z, 0) - Math.max(P.pos.z - WORLD.z1 + 55, 0); P.vel.x += ex * 2.4 * dt; P.vel.z += ez * 2.4 * dt; if (Math.max(Math.abs(ex), Math.abs(ez)) > 15) ui.noteOnce('edge', 'The current out here is too strong', 'There is nothing but open ocean beyond'); P.pos.x = clamp(P.pos.x, WORLD.x0 + 12, WORLD.x1 - 12); P.pos.z = clamp(P.pos.z, WORLD.z0 + 12, WORLD.z1 - 12); }
  const pre = P.vel.length(); const n = v ? Solids.move(P.pos, P.vel, dt, v.d.r * .8, P.fwd, v.d.l - v.d.r * .6, v.d.r * .5) : Solids.move(P.pos, P.vel, dt, 1.45, P.fwd, 1.9, .9);
  if (n) { const into = -P.vel.dot(n); if (into > 0) { P.vel.addScaledVector(n, into * (v ? 1.25 : 1)); if (v && into > 17) { damageCar(v, (into - 14) * .8); G.shake = Math.max(G.shake, into / 60); Sound.hit(); FX.bubbles(P.pos, 12, 5, .3); } } }
  // hitting residents, cops and other cars with a car
  if (v && !v.sink) {
    if (pre > 15) { for (const c of cits) if (c.on && near(c.pos, P.pos, v.d.r + 1)) { chompCit(c, false); ui.pop('SPLAT', c.pos); Sound.crunch(); scareAt(P.pos, 30); crime(.8, 'Hit and swim'); } for (const c of [...cops]) if (near(c.pos, P.pos, v.d.r + c.d.r)) { hurtCop(c, 45); c.vel.addScaledVector(P.vel, .8); damageCar(v, 8); } }
    Bodies.n = 0; for (const w of cars) if (w !== v && w.ai !== 'pool') Bodies.car(w);
    for (let i = 0; i < Bodies.n; i++) { const w = Bodies.L[i].o; if (!Bodies.touch(Bodies.L[i])) continue; _a.copy(Bodies._e).negate(); const f = P.vel.dot(_a) - w.vel.dot(_a); w.pos.addScaledVector(_a, .15); if (f > 3) { w.vel.addScaledVector(_a, f * .9); P.vel.addScaledVector(_a, -f * .55); Sound.hit(); G.shake = Math.max(G.shake, f / 70); FX.bubbles(_b.copy(P.pos).lerp(w.pos, .5), 14, 6, .35); damageCar(w, f * 1.1, true); damageCar(v, f * .5); if (w.ai === 'traffic') w.panic = 5; if (w.d.cop && !w.sink) crime(.6, 'Ramming a cruiser'); } }
  }
  Bodies.update();
  // busted: roped up and nearly still with a cop on top of you
  if (playing && !v && grabber && grabber.type !== 'sword' && grabber.type !== 'manta' && P.vel.length() < 9 && W.stars && (P.tethers.length > 1 || P.vel.length() < 4)) { P.net += dt; if (P.net > 2.4) lose('NETTED', '#5aa0ff', 'A night in the tank. The A.P.D. thanks you for your donation.', nearest(POI.jails), .1); } else P.net = Math.max(0, P.net - dt * 1.5);
  // respray shops
  for (const s of POI.sprays) if (v && near(s, P.pos, 7) && !G.sprayCd) { G.sprayCd = 1; if (P.cash < 100) { ui.note("Inky's Respray", 'Come back with S$100'); setTimeout(() => G.sprayCd = 0, 4000); } else { G.mode = 'down'; P.vel.set(0, 0, 0); ui.fade(() => { P.cash -= 100; v.c = v.d.cop ? pick(CARS.cuda.paint) : pick(['#ff3d5a', '#ffd23d', '#22d3c5', '#7a4dff', '#ff7a2e', '#f4f6f2', '#2f9bff', '#ff5fc0']); v.body.geometry = carGeo(v.type, v.c); v.hp = v.d.hp; P.pos.set(s.x, s.y, s.z + 15); P.yaw = G.cam.yaw = 0; if (W.stars) clearWanted('FRESH PAINT'); else ui.note("Inky's Respray", 'Good as new, S$100'); FX.puff(P.pos, 12, 5, 1, 6, [1, .35, .85], .5, 1.6); G.mode = 'play'; ui.stats(); setTimeout(() => G.sprayCd = 0, 9000); }); } }
  // bite follow-through
  P.biteCd = Math.max(0, P.biteCd - dt); P.inkCd = Math.max(0, P.inkCd - dt); P.bite = Math.max(0, P.bite - dt * 2.6); if (P.lock) { P.lock.t -= dt; if (resolveBite(P.lock) || P.lock.t < 0) P.lock = null; }
  // pose the model
  const sp = P.vel.length(), g = hero.group, turnPose = P.turn || 0;
  P.spd = sp;
  // Keep motion cues out of steering, weapon aim and collision coordinates.
  const swim = water && !v && playing;
  const speed = Math.min(1, sp / 42);
  const drive = swim ? clamp((max * mag - sp) / 18, 0, 1) : 0;
  const brake = swim ? clamp((sp - max * mag) / 24, 0, 1) : 0;
  hero.thrust = damp(hero.thrust, drive, 13, dt);
  hero.brake = damp(hero.brake, brake, 7, dt);
  // Load the tail before reaching cruising speed. Glide as the fins brake.
  const beat = 2.2 + 12 * speed + 4 * hero.thrust - 6 * hero.brake;
  P.phase += dt * (v ? 2.2 : Math.max(1.6, beat));
  const bank = v ? .55 : .35 + .55 * speed;
  P.roll = damp(P.roll, clamp(-turnPose * bank, -.9, .9), 5, dt);
  const trim = .115 * hero.brake - .045 * hero.thrust;
  if (v) { v.pos.copy(P.pos); v.yaw = P.yaw; v.pitch = P.pitch; v.roll = P.roll; v.group.visible = true; pose(v.group, v.yaw, v.pitch, v.roll); g.quaternion.copy(v.group.quaternion); g.position.copy(_a.set(v.d.seat[0], v.d.seat[1] + .35, v.d.seat[2] - .1).applyQuaternion(g.quaternion).add(v.pos)); g.rotateX(-.42); g.scale.setScalar(.62); hero.uB.y = .06; if (sp > 8 && rnd() < dt * sp * .7) FX.bubbles(_a.copy(P.pos).addScaledVector(P.fwd, -v.d.l * .8), 1, 1.5, .4); }
  else {
    g.position.copy(P.pos); pose(g, P.yaw, P.pitch + trim + Math.sin(P.bite * Math.PI) * .16, P.roll); g.scale.setScalar(1);
    const stroke = .085 + .36 * speed + .21 * hero.thrust - .24 * hero.brake;
    hero.uB.y = damp(hero.uB.y, stroke, 10, dt);
    if (boosting && rnd() < dt * 40) FX.bubbles(_a.copy(P.pos).addScaledVector(P.fwd, -3), 1, 1.4, .32);
  }
  hero.flow.set(v ? 0 : hero.uB.z, v ? 0 : speed, v ? 0 : hero.brake);
  // Positive phase sends the travelling wave from head (+z) to tail (-z).
  hero.uB.x = P.phase; hero.uB.z = damp(hero.uB.z, (P.turn || 0) * -.9, 6, dt); hero.jaw.rotation.x = Math.sin(clamp(P.bite * 1.3, 0, 1) * Math.PI) * .75 + .05 + (v ? .12 : 0);
}
