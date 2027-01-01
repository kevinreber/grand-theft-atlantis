// ---------------------------------------------------------------------------
// gangsters.js: who the gangs of Atlantis are, where their turf is, and their models.
// How they behave is in gangs.js. To add a gang: one entry in GANGS, one in TURF.
// Everything faces +z.
// ---------------------------------------------------------------------------
const eyesOf = (x, y, z, r = .13) => [-1, 1].flatMap(s => [ball(r, WHITE, mat(s * x, y, z), 8), ball(r * .55, BLACK, mat(s * x * 1.12, y, z + r * .7), 6)]);
const hatGeo = (x, y, z, k, c, band, tilt = 0) => [cyl(.62 * k, .62 * k, .06 * k, 16, c, mat(x, y, z, tilt)), cyl(.32 * k, .38 * k, .36 * k, 14, c, mat(x, y + .19 * k, z, tilt)), cyl(.395 * k, .4 * k, .1 * k, 14, band, mat(x, y + .08 * k, z, tilt))];
const wrapGeo = (y, z, r, c, sy = 1) => [paint(new THREE.TorusGeometry(r, .1, 6, 22), c, mat(0, y, z, 0, 0, 0, 1, sy, 1.4)), fin([-.1, .1, -.8, .35, -.65, 0, -.8, -.3], .05, 'yz', c, mat(0, y + r * sy * .7, z - .1))]; // a bandana tied at the back
const clawGeo = (s, x, y, z, k, c, tip) => [cyl(.12 * k, .16 * k, 1.1 * k, 7, c, mat(s * x, y, z - .5 * k, Math.PI / 2, 0, s * .25)), ball(.42 * k, c, mat(s * (x + .12), y, z + .25 * k, 0, 0, 0, .75, .6, 1.2), 10), fin([s * .1, 0, s * .35, .2, s * .18, .85, 0, .75], .18 * k, 'xz', c, mat(s * (x + .1), y, z + .45 * k, 0, 0, 0, k)), fin([s * -.1, 0, s * -.3, .25, s * -.14, .7, 0, .6], .18 * k, 'xz', tip, mat(s * (x + .1), y, z + .45 * k, 0, 0, 0, k))];
const spikes = (n, r, len, c, m, skip) => { const g = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.sin(a) * q, y, Math.cos(a) * q); if (skip && skip(d)) continue; const M = new THREE.Matrix4().compose(d.clone().multiplyScalar(r + len * .45), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), _one3); g.push(cyl(0, .07, len, 4, c, m ? m.clone().multiply(M) : M)); } return g; };
const _one3 = V(1, 1, 1);

// The Sun Pirates wear the same scarlet tide knot, with a gold torque
// reserved for the captain. Reuse the reef skeleton and its arm weights.
const corsairKind = rank => REEF_FOLK[[1,2,0][rank]];
function corsairGeo(rank) {
  const kind=corsairKind(rank), captain=rank===2;
  const reef={...kind,base:col(captain?'#132936':'#42262c'),skin:col(['#b36a51','#8b9f98','#457b79'][rank]),
    edge:col('#efb156'),web:col('#892f21')};
  const parts=[], gold='#dda34a', red='#991e21';
  reefTail(parts,reef);
  reefHead(parts,reef);
  // Wrap the brow below the crest. The tails of the knot float aft.
  parts.push(cyl(.157,.168,.076,36,red,mat(0,1.037,1.218,-.09,0,0,1,1,1.23)),
    cyl(.167,.169,.009,36,gold,mat(0,1.006,1.221,-.09,0,0,1,1,1.23)));
  for(const s of [-1,1]){
    const ribbon=taper([[-.115,1.045,1.158],[-.207,1.031,1],[-.32,.951+s*.089,.64],
      [-.49,1.02+s*.105,.24],[-.63,.85+s*.14,-.19]],.033,.006,red,20,6);
    ribbon.userData.hair=true;
    parts.push(ribbon);
    // Two leather belts across the waist, with a brass clasp.
    parts.push(paint(new THREE.TorusGeometry(.295,.028,7,36),s>0?'#352121':red,
      mat(0,0,-.126+s*.055,0,.21,0,1,.81,1)));
    if(captain) parts.push(taper([[s*.11,.72,1.118],[s*.196,.64,1.165],
      [s*.167,.455,1.107],[0,.32,.965]],.019,.019,gold,17));
  }
  parts.push(box(.121,.072,.041,gold,mat(0,-.251,-.126,1.57)));
  if(captain){
    parts.push(ball(.064,gold,mat(0,.32,.96,.8,0,0,1,1,.42),16));
    for(let i=-3;i<=3;i++) parts.push(ball(.013,gold,mat(.032*i,1.043,1.424-.007*i*i),9));
  }
  return merBody(kind.id,parts,reef);
}

// Original ensign: an eclipse behind a fanged fish skull and crossed oars.
function corsairFlag(){
  const canvas=document.createElement('canvas');
  canvas.width=768; canvas.height=512;
  const ctx=canvas.getContext('2d'), bone='#ffebbc', gold='#ffbd47', ink='#141927';
  ctx.fillStyle=ink; ctx.fillRect(0,0,768,512); ctx.translate(384,256);
  function oval(x,y,a,b,c){
    ctx.fillStyle=c; ctx.beginPath(); ctx.ellipse(x,y,a,b,0,0,TAU); ctx.fill();
  }
  function path(c,...p){
    ctx.fillStyle=c;ctx.beginPath();
    for(let i=0;i<p.length;i+=2) ctx.lineTo(p[i],p[i+1]);
    ctx.closePath();ctx.fill();
  }
  for(const s of [-1,1]){
    ctx.save(); ctx.scale(s,1);
    path(bone,-290,161,273,-164,281,-151,-282,176);
    path(bone,-316,144,-222,113,-203,143,-289,194);
    ctx.restore();
  }
  for(let i=0;i<18;i++){
    ctx.rotate(TAU/18);
    path(gold,-20,-156,-10,-182,29,i%2?-226:-208,18,-168,22,-156);
  }
  oval(0,0,167,167,ink); oval(0,0,153,153,'#ef502c'); oval(0,0,130,130,ink);
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);
    path(bone,62,9,136,-62,113,-6,142,-17,87,47);
    ctx.restore();
  }
  oval(0,-21,92,82,bone);
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);
    path(ink,12,-11,78,-44,66,-4,45,13,24,9);
    path(bone,45,30,83,25,64,95);
    path(bone,13,37,34,42,22,81);
    ctx.restore();
  }
  path(ink,-12,29,0,5,12,29);
  path(gold,-92,-57,0,-83,92,-57,71,-44,0,-59,-71,-44);
  const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace;
  const cloth=new THREE.PlaneGeometry(5.4,3.6,32,4), pos=cloth.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i);
    pos.setZ(i,.19*Math.sin((x+2.7)*1.89));
  }
  cloth.computeVertexNormals();
  return new THREE.Mesh(cloth,new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));
}

const GANGSTER = {
  corsair: corsairGeo,
  dogfish(c) {
    const t = col('#8b8272'), b = col('#efe8d8'), v = col(c), g = [loft([[-2.6, .06, .1, .1], [-1.8, .2, .26, .05], [-.6, .5, .56], [.5, .62, .64], [1.4, .5, .46, .05], [2.1, .26, .2, .1], [2.4, .06, .05, .12]], 40, 22, (z, a) => z > -.7 && z < .75 ? (a > .55 && a < 1.0 ? b : v) : a > 1.8 ? b : (Math.floor(z * 5) + Math.floor(a * 4)) % 5 ? t : b)];
    g.push(fin([-.4, 0, .5, 0, 0, .55, -.4, .95], .08, 'yz', t, mat(0, .55, 0)), fin([.3, 0, -.7, 1.1, -.42, .05, -.6, -.7, -.05, -.25], .07, 'yz', t, mat(0, .1, -2.4)), ...wrapGeo(.1, 1.2, .54, c, .95), ...eyesOf(.32, .26, 1.95, .14), box(.42, .05, .1, '#4a2530', mat(0, -.12, 2.1, .3)), ball(.05, BLACK, mat(.09, .16, 2.36), 5), ball(.05, BLACK, mat(-.09, .16, 2.36), 5));
    for (const s of [-1, 1]) g.push(fin([0, .35, 0, -.3, s * .9, -.8, s * 1.2, -.9, s * .6, .05], .08, 'xz', t, mat(s * .45, -.25, .4, 0, 0, -s * .3)));
    return merge(g);
  },
  urchin(c) {
    const g = [ball(.85, '#2b1740', null, 18), ...spikes(110, .8, .95, (x, y) => y > .1 ? col(c).multiplyScalar(1.25) : col('#3a1d57'), null, d => d.z > .72 && Math.abs(d.y) < .5)];
    g.push(ball(.62, '#4a2a68', mat(0, 0, .4), 14), ...eyesOf(.26, .16, .95, .2), box(.3, .07, .1, BLACK, mat(-.26, .42, 1.05, 0, 0, -.35)), box(.3, .07, .1, BLACK, mat(.26, .42, 1.05, 0, 0, .35)), box(.4, .06, .06, '#f4e9ff', mat(0, -.22, 1)));
    for (let i = 0; i < 6; i++) g.push(ball(.09, '#c9a2ff', mat(Math.sin(i * 1.05) * .5, -.95 - (i % 2) * .15, Math.cos(i * 1.05) * .5), 6)); return merge(g);
  },
  puffer(c) {
    const t = col(c), b = col('#fff6dc'), g = [paint(new THREE.SphereGeometry(1, 22, 16), (x, y, z) => y < -.12 ? b : (Math.sin(x * 9) * Math.sin(z * 9 + 1) > .55) ? col('#8a6414') : t, mat(0, 0, 0, 0, 0, 0, .95, .9, 1.1)), ...spikes(60, .93, .32, '#fff3c4', null, d => d.z > .75 || d.z < -.85)];
    g.push(paint(new THREE.TorusGeometry(.2, .1, 6, 14), '#e8806a', mat(0, -.1, 1.08)), fin([.2, 0, -.7, .6, -.5, 0, -.7, -.6], .07, 'yz', t, mat(0, 0, -1.15)), ...eyesOf(.5, .36, .85, .22), ...wrapGeo(.55, .1, .72, '#f7f3e4', .5));
    for (const s of [-1, 1]) g.push(fin([0, .3, s * .75, .1, s * .8, -.45, 0, -.25], .06, 'xz', t, mat(s * .85, -.05, .15, 0, 0, s * .2))); return merge(g);
  },
  bluering(c) {
    const s1 = col('#e2b25c'), ring = col('#2fa8ff').multiplyScalar(2.2), g = [ball(.72, s1, mat(0, .5, -.1, -.4, 0, 0, 1, 1.25, 1.05), 16), ...eyesOf(.32, .28, .62, .17), ...wrapGeo(.62, .05, .72, c, .8)];
    const R = (x, y, z, r, rx, ry) => g.push(paint(new THREE.TorusGeometry(r, .035, 5, 12), ring, mat(x, y, z, rx, ry)));
    for (const s of [-1, 1]) { R(s * .7, .55, .1, .15, 0, Math.PI / 2); R(s * .6, 1, -.25, .13, -.5, s * 1.2); R(s * .66, .3, -.4, .12, 0, s * 1.9); } R(0, 1.25, .3, .14, -.7, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (let k = 0; k < 7; k++) { const x = Math.sin(a) * (.35 + k * .14), y = -.1 + Math.cos(a) * .32, z = -.25 - k * .32; g.push(ball(.22 - k * .024, k % 2 ? s1 : '#c98f3a', mat(x, y, z), 6)); if (k === 2 || k === 4) R(x, y, z, .24 - k * .024, 0, 0); } } return merge(g);
  },
  flounder(c) {
    const a1 = col('#b59a6a'), a2 = col('#8d744a'), g = [loft([[-2, .12, .06], [-1.5, .3, .1], [-.6, 1.05, .2], [.4, 1.2, .24], [1.2, .75, .2], [1.7, .2, .1]], 30, 26, (z, a, x) => a > 1.7 ? col('#f3ead6') : noise(x * 4 + 9, z * 4 + 9) > .55 ? a2 : a1)];
    for (const s of [-1, 1]) g.push(fin([s * .3, 1.2, s * 1.35, .7, s * 1.65, -.1, s * 1.2, -.9, s * .4, -1.4], .05, 'xz', '#9c8354')); g.push(fin([0, .3, .55, -.5, 0, -.35, -.55, -.5], .06, 'xz', c, mat(0, 0, -1.9)));
    // both eyes on the same side of the face, as nature intended
    g.push(ball(.19, WHITE, mat(.34, .3, 1.02), 9), ball(.11, BLACK, mat(.38, .4, 1.14), 6), ball(.15, WHITE, mat(.02, .3, 1.2), 9), ball(.09, BLACK, mat(.05, .38, 1.3), 6));
    g.push(cyl(.4, .46, .24, 16, c, mat(-.25, .36, .55, .12, 0, .1)), fin([-.35, 0, .35, 0, .3, .5, -.3, .5], .05, 'xz', c, mat(-.25, .32, .9)), box(.3, .04, .3, '#fff', mat(-.25, .49, .55, .12))); return merge(g);
  },
  hermit(c) {
    const o = '#e8703a', d = '#b84a22', g = [cyl(.85, .85, 1.9, 18, (x, y) => Math.abs(y) < .55 ? (Math.abs(y) < .12 ? col('#fff3dc') : col(c)) : col('#b9c2c6'), mat(0, .35, -.7, Math.PI / 2 - .25)), paint(new THREE.TorusGeometry(.86, .06, 6, 18), '#dfe5e8', mat(0, .12, .24, -.25)), ball(.6, o, mat(0, -.1, .4, 0, 0, 0, 1, .7, 1), 14)];
    for (const s of [-1, 1]) { g.push(cyl(.05, .06, .55, 6, d, mat(s * .2, .42, .7, .3)), ball(.13, WHITE, mat(s * .2, .7, .78), 8), ball(.075, BLACK, mat(s * .2, .71, .88), 6), ...clawGeo(s, .65, -.15, 1.1, s > 0 ? 1.15 : .8, o, d)); for (let i = 0; i < 3; i++) g.push(cyl(.05, .09, 1, 5, d, mat(s * .85, -.5, .55 - i * .4, 0, 0, s * .8))); }
    return merge(g);
  },
  eel(c) {
    const k = col('#48504a'), b = col('#b9bd9a'), st = col(c), g = [loft([[-5, .03, .1], [-4, .14, .34], [-2.5, .28, .46], [-.8, .4, .48], [.6, .44, .48], [1.5, .42, .42, .04], [2.1, .28, .24, .06], [2.4, .08, .08, .06]], 70, 18, (z, a) => z > -1.6 && z < .95 ? (a > 2.55 ? col('#f7f7f4') : z > .82 ? col('#f7f7f4') : st) : noise(z * 5 + 9, a * 3) > .6 ? b : k)];
    g.push(fin([-4.4, .1, -.5, 0, -.9, .42, -4, .45], .05, 'yz', '#6b7468', mat(0, .32, 0)), box(.1, .5, .06, '#c22f45', mat(0, -.45, .95, .4)), box(.86, .2, .1, BLACK, mat(0, .3, 1.75, -.15)), box(.06, .06, .8, BLACK, mat(.42, .33, 1.35)), box(.06, .06, .8, BLACK, mat(-.42, .33, 1.35)));
    for (let i = 0; i < 7; i++) g.push(cyl(0, .035, .14, 4, WHITE, mat((i - 3) * .07, .02, 2.32 - Math.abs(i - 3) * .06, Math.PI))); return merge(g);
  },
  seahorse(c) {
    const s = '#c98a3a', d = '#8a5522', L = '#1c1d22', g = [ball(.55, L, mat(0, .3, 0, 0, 0, 0, .8, 1.25, .95), 12), ball(.4, s, mat(0, 1.25, .16), 12), cyl(.1, .14, .8, 8, s, mat(0, 1.18, .75, 1.5)), paint(new THREE.SphereGeometry(.47, 14, 8, 0, TAU, 0, 1.5), c, mat(0, 1.32, .1, -.25)), cyl(0, .09, .5, 5, '#dfe5e8', mat(0, 1.95, -.02, -.2)), box(.56, .5, .05, c, mat(0, .45, -.52, .12))];
    for (let i = 0; i < 11; i++) g.push(ball(.34 - i * .023, i % 2 ? s : d, mat(0, -.35 - Math.sin(i * .27) * 1.15, -.05 + (i > 5 ? (i - 5) * .17 : -i * .05)), 8));
    // handlebars and pipes: no bike needed
    g.push(cyl(.05, .05, 1.9, 7, '#dfe5e8', mat(0, .75, .75, 0, 0, Math.PI / 2)), cyl(.045, .045, .9, 6, '#dfe5e8', mat(0, .5, .5, .8)), ball(.2, col('#fff3c4').multiplyScalar(3), mat(0, .55, .92), 9), ...eyesOf(.32, 1.32, .4, .1));
    for (const q of [-1, 1]) g.push(cyl(.09, .09, .4, 7, BLACK, mat(q * .85, .75, .75, 0, 0, Math.PI / 2)), cyl(.11, .15, 1.2, 8, '#dfe5e8', mat(q * .5, -.1, -.5, 1.2)), cyl(.09, .1, .9, 6, s, mat(q * .6, .55, .4, 1.1, 0, q * .3))); return merge(g);
  },
  angler(c) {
    const k = col('#241c2e'), k2 = col('#3a2c48'), g = [paint(new THREE.SphereGeometry(1, 22, 16), (x, y, z) => noise(x * 5 + 9, z * 5 + y * 4 + 9) > .55 ? k2 : k, mat(0, .1, -.1, 0, 0, 0, .95, 1, 1.25)), paint(new THREE.SphereGeometry(1, 18, 10), '#51152a', mat(0, -.22, .72, 0, 0, 0, .72, .42, .55)), paint(new THREE.SphereGeometry(1, 18, 8, 0, TAU, Math.PI / 2, Math.PI / 2), k2, mat(0, -.42, .55, 0, 0, 0, .9, .5, .95))];
    for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * 2.6, h = .3 + (i % 2) * .2; g.push(cyl(0, .06, h, 4, '#f4f0dc', mat(Math.sin(a) * .78, -.3 + h * .3, .55 + Math.cos(a) * .82)), cyl(0, .05, h * .8, 4, '#f4f0dc', mat(Math.sin(a) * .7, .1 - h * .2, .55 + Math.cos(a) * .68, Math.PI))); }
    for (let i = 0; i < 9; i++) { const u = i / 8; g.push(ball(.06, k2, mat(0, 1.05 + Math.sin(u * 2.2) * .8, .2 + u * 1.7), 5)); } g.push(ball(.26, col(c).multiplyScalar(3.2), mat(0, 1.62, 2), 12), ...eyesOf(.5, .5, .85, .15), fin([.2, 0, -.8, .75, -.55, 0, -.8, -.75], .08, 'yz', c, mat(0, .1, -1.25)), paint(new THREE.TorusGeometry(.96, .07, 6, 24), '#e8c25a', mat(0, .1, -.35)));
    for (const s of [-1, 1]) g.push(fin([0, .3, s * .7, 0, s * .6, -.6, 0, -.25], .07, 'xz', c, mat(s * .85, -.1, -.3))); return merge(g);
  },
  lobster(c) {
    const r = col(c), st = col('#20242e'), pin = col('#cfd4dc'), g = [loft([[-2.7, .3, .12, -.1], [-2.2, .36, .22], [-1.2, .42, .34], [-.2, .5, .46], [.8, .52, .5], [1.5, .36, .34, .04], [1.9, .1, .1, .06]], 44, 24, (z, a) => z > -.9 && z < .95 ? (a > 2.4 ? WHITE : Math.floor(a * 9) % 3 ? st : pin) : (z * 3.2 % 1 + 1) % 1 < .18 ? r.clone().multiplyScalar(.6) : r)];
    g.push(...hatGeo(0, .52, 1.2, 1, '#20242e', c, .1), ...eyesOf(.3, .3, 1.6, .12), fin([0, .3, .9, -.2, .6, -.8, -.6, -.8, -.9, -.2], .07, 'xz', r, mat(0, -.1, -2.7)), box(.14, .6, .05, '#c22f45', mat(0, -.5, .6, 1.2)), cyl(.05, .05, .5, 6, '#8a5a2e', mat(.12, -.05, 2.05, 1.4)), ball(.07, col('#ff7a2e').multiplyScalar(3), mat(.12, -.01, 2.3), 6));
    for (const s of [-1, 1]) { g.push(...clawGeo(s, .75, -.05, 1.6, 1.2, r, '#8f1f22'), cyl(.02, .035, 2.6, 4, r, mat(s * .55, .75, .7, -1.05, 0, -s * .35))); for (let i = 0; i < 4; i++) g.push(cyl(.04, .06, .8, 5, r, mat(s * .7, -.35, .5 - i * .35, 0, 0, s * .9))); } return merge(g);
  },
  crab(c) {
    const r = col(c), g = [paint(new THREE.SphereGeometry(1, 22, 14), (x, y, z) => y < -.12 ? (Math.abs(x) < .3 ? WHITE : col('#2b3350')) : Math.hypot(((x * 3 + 9) % 1) - .5, ((z * 3 + 9) % 1) - .5) < .2 ? r.clone().multiplyScalar(.7) : r, mat(0, 0, 0, 0, 0, 0, 1.5, .62, .95))];
    g.push(...hatGeo(0, .58, .1, 1.05, '#2b3350', '#f7f3e4'), fin([-.32, .16, .32, -.16, .32, .16, -.32, -.16], .08, 'yz', '#f7f3e4', mat(0, -.3, .86, 0, Math.PI / 2)), box(.5, .06, .05, BLACK, mat(0, -.06, .95)));
    for (const s of [-1, 1]) { g.push(cyl(.05, .06, .5, 6, r, mat(s * .42, .5, .72, .4)), ball(.14, WHITE, mat(s * .42, .76, .84), 8), ball(.08, BLACK, mat(s * .42, .77, .95), 6), ...clawGeo(s, 1.35, .05, .95, 1.35, r, '#fff0d8')); for (let i = 0; i < 4; i++) g.push(cyl(.06, .1, 1, 5, r, mat(s * 1.55, -.3, .2 - i * .3, 0, 0, s * 1.1)), cyl(.02, .06, .8, 5, r, mat(s * 1.95, -.75, .2 - i * .3, 0, 0, s * .15))); } return merge(g);
  },
  cuttle(c) {
    const p = col(c), w = col('#f6eedd'), g = [loft([[-2.4, .1, .08], [-1.8, .45, .3], [-.6, .7, .48], [.4, .66, .5], [.9, .42, .4]], 34, 22, (z, a) => a > 2.2 ? w : Math.sin(z * 11 + Math.sin(a * 6) * 1.4) > .45 ? w : p), ball(.48, p, mat(0, .05, 1.05, 0, 0, 0, 1, .95, 1), 14)];
    for (const s of [-1, 1]) { const f = [s * .3, .7]; for (let i = 0; i <= 8; i++) f.push(s * (.95 + (i % 2) * .16 - Math.abs(i - 4) * .06), .5 - i * .36); f.push(s * .1, -2.4); g.push(fin(f, .04, 'xz', w)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; for (let k = 0; k < 5; k++) g.push(ball(.15 - k * .02, k % 2 ? w : p, mat(Math.sin(a) * (.22 + k * .05), -.08 + Math.cos(a) * (.2 + k * .03) - k * .04, 1.45 + k * .2), 6)); }
    g.push(box(1, .22, .1, BLACK, mat(0, .22, 1.46)), ...hatGeo(0, .55, .85, .95, '#f6eedd', c, .15), paint(new THREE.TorusGeometry(.5, .07, 6, 20), '#ffd23d', mat(0, 0, .72))); return merge(g);
  },
  bones(c) { // a fish skeleton in a pirate's bandana
    const b = col('#ece4ca'), d = col('#b7ab88'), g = [ball(.62, b, mat(0, .12, 1.25, 0, 0, 0, .8, .85, 1.1), 14), loft([[-.1, .3, .16], [.5, .42, .14], [1, .1, .08]], 8, 12, () => b, true).applyMatrix4(mat(0, -.42, 1.1, .25))];
    for (let i = 0; i < 12; i++) { const z = .55 - i * .27, k = Math.sin((i + 2) / 13 * Math.PI); g.push(ball(.15, i % 2 ? b : d, mat(0, .12, z), 7), cyl(.02, .07, .3 + k * .5, 5, b, mat(0, .3 + k * .25, z - .08, -.4))); if (i < 9) for (const s of [-1, 1]) g.push(paint(new THREE.TorusGeometry(.62 * k + .05, .045, 5, 12, 2.2), b, mat(s * .04, .1 - .62 * k, z, 0, s > 0 ? 0 : Math.PI, 0).multiply(mat(0, 0, 0, 0, 0, -.65)))); }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .36; g.push(cyl(.03, .07, 1.2, 5, b, mat(0, .12 + Math.sin(a) * .6, -2.7 - Math.cos(a) * .55, -Math.PI / 2 - a))); }
    for (let i = 0; i < 7; i++) g.push(cyl(0, .05, .2, 4, WHITE, mat((i - 3) * .1, -.24, 1.86 - Math.abs(i - 3) * .07, Math.PI)));
    g.push(ball(.2, BLACK, mat(.33, .22, 1.62), 9), ball(.08, col(c).multiplyScalar(1.6), mat(.42, .24, 1.8), 7), cyl(.24, .24, .06, 14, BLACK, mat(-.38, .22, 1.64, Math.PI / 2, 0, .5)), ...wrapGeo(.4, 1.2, .52, c, .55), paint(new THREE.SphereGeometry(.56, 14, 7, 0, TAU, 0, 1.35), c, mat(0, .3, 1.18, -.12)));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(cyl(.025, .06, .95, 5, b, mat(s * (.5 + i * .04), -.2 - i * .06, .35 - i * .16, .5 + i * .2, 0, s * 1.1))); return merge(g);
  },
  narwhal(c) {
    const b = col('#8fa3b3'), d = col('#5d7182'), w = col('#eef4f6'), coat = col('#2a4256'), g = [loft([[-3, .1, .1, .05], [-2.2, .24, .26], [-.9, .66, .7], [.4, .86, .88], [1.4, .74, .76], [2, .48, .46, .04], [2.25, .14, .14, .04]], 48, 26, (z, a) => z > -1 && z < .7 ? (a > 2.75 ? w : z > .52 ? w : coat) : a > 2.1 ? w : noise(z * 4 + 9, a * 5) > .58 ? d : b)];
    g.push(cyl(.015, .13, 3, 8, (x, y) => Math.floor(y * 6 + Math.atan2(x, 1) * 2) % 2 ? col('#fff8e0') : col('#cdbb90'), mat(0, .22, 3.5, Math.PI / 2)), ...eyesOf(.56, .2, 1.65, .1), paint(new THREE.TorusGeometry(.88, .16, 7, 26), c, mat(0, 0, .95)), box(.26, .9, .1, c, mat(.45, -.75, 1.05, .3)), paint(new THREE.SphereGeometry(.56, 14, 8, 0, TAU, 0, 1.45), c, mat(0, .5, 1.35, .15)), ball(.17, WHITE, mat(0, 1.08, 1.42), 8));
    for (let i = 0; i < 3; i++) g.push(ball(.07, '#ffd23d', mat(0, -.88, .3 - i * .35), 6));
    for (const s of [-1, 1]) g.push(fin([0, .4, s * .8, 0, s * .7, -.6, 0, -.3], .12, 'xz', d, mat(s * .7, -.4, .5, 0, 0, -s * .35)), fin([0, .3, s * .5, .15, s * 1.1, -.55, s * .5, -.4, 0, -.2], .09, 'xz', d, mat(0, .05, -2.9))); return merge(g);
  },
};

// tier: 1 street gang, 2 working crew, 3 professionals.
// temper: seconds you can hang around on their turf before they come for you. Without it, they leave you alone until you start something.
const GANGS = {
  dogfish: { name: 'The Kelp Court Dogfish', c: '#4fd05a', tier: 1, model: 'dogfish', r: 1.4, spd: 25, gun: .4, ally: 1, rivals: ['urchins', 'puffers'], biz: 'Family. Small sharks, big hearts.', idle: ['Vinnie! You owe me lunch.', 'Kelp Court till I croak.', 'Hammer says hi.', 'Got your back fin, cuz.', 'Nice shirt. Is it on fire?'], fight: ['For Kelp Court!', 'Fins up!', 'Nobody touches Vinnie!'], down: ['Tell my mum... I flossed...'] },
  urchins: { name: 'The Street Urchins', c: '#a45cff', tier: 1, model: 'urchin', r: 1.5, spd: 19, gun: .35, temper: 4, boss: 'Prickly Pete', rivals: ['dogfish', 'puffers'], biz: 'Loitering with a point.', idle: ['What are you looking at?', 'Hug? Anyone? No?', 'Mind the spikes.', 'We run this pavement.'], fight: ['Get the shark!', 'Stick him!', 'You are on Urchin rocks!'], down: ['That really... popped...'] },
  puffers: { name: 'The Yellow Bellies', c: '#ffc928', tier: 1, model: 'puffer', r: 1.4, spd: 20, gun: .25, puff: 1, temper: 6, boss: 'Big Puff', rivals: ['dogfish', 'urchins', 'bluerings'], biz: 'Puffed up about everything.', idle: ['Who are you calling a coward?', 'I am NOT touchy!', 'I will blow up. I mean it.', 'Deep breaths, deep breaths.'], fight: ['NOW I am angry!', 'Puff up, boys!', 'Say that to my cheeks!'], down: ['Pfffffffft...'] },
  bluerings: { name: 'The Blue Rings', c: '#25d6c8', tier: 1, model: 'bluering', r: 1.3, spd: 22, gun: .5, boss: 'Inkwell Ida', rivals: ['puffers', 'lowtides'], biz: 'Jewellery you should not touch.', idle: ['Like the rings? Do not touch the rings.', 'Eight arms, zero patience.', 'We are lovers, not biters. Mostly.', 'Three hearts and you broke all of them.'], fight: ['He touched the rings!', 'All arms, let us go!'], down: ['One heart... to go...'] },
  lowtides: { name: 'The Low Tides', c: '#7cc4ff', tier: 1, model: 'flounder', r: 1.3, spd: 24, gun: .4, boss: 'Pancake', rivals: ['bluerings', 'hermits'], biz: 'They keep a low profile.', idle: ['You never saw us.', 'Both my eyes are on you.', 'Lie flat, live long.', 'I am the floor. Move along.'], fight: ['Surprise!', 'Rise, Low Tides, rise!'], down: ['Flat... out...'] },
  hermits: { name: 'The Harbor Hermits', c: '#ff6a3d', tier: 2, model: 'hermit', r: 1.4, spd: 17, gun: .6, temper: 8, boss: 'Can-Do Carl', rivals: ['lanterns', 'lowtides'], biz: 'Smuggling. They live in the evidence.', idle: ['This can is taken.', 'Fell off a ship. Literally.', 'No visitors on the docks.', 'Looking for a bigger place, honestly.'], fight: ['He has seen the containers!', 'Pinch him!'], down: ['Can... crushed...'] },
  eels: { name: 'The Slick Syndicate', c: '#aab4b8', tier: 2, model: 'eel', r: 1.4, spd: 27, gun: .6, boss: 'Slick Vic', rivals: ['riders', 'coldfront'], biz: 'Glow algae, wholesale.', idle: ['Shocking weather.', 'We are in agriculture.', 'Strictly algae, officer.', 'You did not get this from me.'], fight: ['Ground him!', 'He is bad for business!'], down: ['Lights... out...'] },
  riders: { name: 'The Salt Riders', c: '#d8452e', tier: 2, model: 'seahorse', r: 1.4, spd: 30, gun: .5, boss: 'Mama Mare', rivals: ['eels'], biz: 'Bikers who are also the bikes.', idle: ['Vroom. I do my own noises.', 'Born to be tidal.', 'Live to gallop.', 'My other ride is me.'], fight: ['Mount up! I mean, me!', 'Run him off the reef!'], down: ['Out of... petrol...'] },
  lanterns: { name: 'The Lantern Society', c: '#52ffb0', tier: 3, model: 'angler', r: 1.6, spd: 20, gun: .7, boss: 'The Lamplighter', rivals: ['hermits', 'coldfront'], biz: 'Old, quiet and very deep.', idle: ['Follow the light.', 'We have been expecting you.', 'Few find the Society. Fewer leave.', 'Do close the door. It is dark in here.'], fight: ['Put him out.', 'The Society thanks you for coming.'], down: ['The bulb... has gone...'] },
  thermidors: { name: 'The Thermidor Family', c: '#ff3344', tier: 3, model: 'lobster', r: 1.5, spd: 21, gun: .8, boss: 'Old Man Thermidor', rivals: ['dungeness', 'cuttlebones'], biz: 'Casinos, tailoring and butter.', idle: ['The family is at dinner. Not AS dinner.', 'Nice shirt. Did you lose a bet?', 'Never say the B word. Butter.', 'We own this side of the Strip.'], fight: ['Boil him!', 'This is a respectable establishment!'], down: ['Not... the pot...'] },
  dungeness: { name: 'The Dungeness Family', c: '#ff9a3d', tier: 3, model: 'crab', r: 1.7, spd: 19, gun: .8, boss: 'Sideways Sid', rivals: ['thermidors', 'cuttlebones'], biz: 'Protection. It comes with a shell.', idle: ['We take a cut. Snip snip.', 'Everything here is above board. Sideways, but above.', 'Mister Sid sends his regards.', 'Shellfish? Yes. We never share.'], fight: ['Cut him down to sardine size!', 'Nobody walks forward on Mister Sid!'], down: ['I am... cracked...'] },
  cuttlebones: { name: 'The Cuttlebone Family', c: '#ff6fc4', tier: 3, model: 'cuttle', r: 1.4, spd: 25, gun: .8, boss: 'Madam Cuttlebone', rivals: ['thermidors', 'dungeness'], biz: 'Card tables. The house changes colour.', idle: ['The house always wins, darling.', 'Pick a card. Pick a tentacle.', 'Madam does not see walk-ins.', 'That was not cheating. That was camouflage.'], fight: ['Show him out, darling.', 'He is counting cards!'], down: ['I fold...'] },
  coldfront: { name: 'The Cold Front', c: '#d9f2ff', tier: 3, model: 'narwhal', r: 1.8, spd: 24, gun: .8, boss: 'The Icicle', rivals: ['lanterns', 'eels'], biz: 'Weapons, straight off the wreck.', idle: ['Buy something or leave.', 'We have a point to make.', 'Everything is fresh from the wreck.', 'Cold hands, cold cash.'], fight: ['Charge!', 'No refunds!'], down: ['I am... melting...'] },
  bones: { name: 'The Skeleton Crew', c: '#b8ff4a', tier: 2, model: 'bones', r: 1.4, spd: 24, gun: .55, temper: 7, boss: 'Captain Marrow', rivals: ['coldfront', 'hermits'], biz: 'Pirates. Dead ones. Still on the clock.', idle: ['No body told me you were coming.', 'I have a bone to pick with you.', 'Arrr. Humerus, aren\'t ye.', 'Died in 1720. Still no pension.', 'Seen me other leg?'], fight: ['All hands on neck!', 'Rattle him!', 'Ye will join the crew!'], down: ['Not... again...'] },
  sun: { name:'The Sun Pirates', c:'#f49a28', tier:2, model:'corsair', r:1.65, spd:23, gun:.36, temper:10,
    boss:'Captain Sol Vane', rivals:['bones','eels'], biz:'They raid the debt ships and burn the ledgers.',
    idle:['No chains. No interest. No refunds.', 'We took the bank. Left the vault.', 'The sun still shines down here.'],
    fight:['Cut the towlines!', 'For the free shoals!', 'Send him the bill!'], down:['Keep the sun flying…'] },
};
const GTIER = [null, { hp: 40, dmg: 5, shot: 4, grudge: 40, cash: 25, rent: 40 }, { hp: 75, dmg: 6, shot: 4, grudge: 70, cash: 50, rent: 70 }, { hp: 110, dmg: 7, shot: 5, grudge: 150, cash: 90, rent: 120 }];

// Turf: [x0, z0, x1, z1]. Streets run every 84 m from -420 to 420. home = where the boss is.
const TURF = [
  { id: 'court', name: 'Kelp Court', gang: 'dogfish', at: [-420, 84, -252, 252], home: 1 },
  { id: 'pin', name: 'The Pincushion', gang: 'urchins', at: [-420, -168, -252, 84], home: 1 },
  { id: 'spine', name: 'Spine Street', gang: 'urchins', at: [-420, -420, -168, -168] },
  { id: 'puff', name: 'Puffer Flats', gang: 'puffers', at: [-168, -420, 84, -168], home: 1 },
  { id: 'row', name: 'Bloat Row', gang: 'puffers', at: [168, 84, 420, 252] },
  { id: 'ring', name: 'Ringside', gang: 'bluerings', at: [84, -420, 420, -168], home: 1 },
  { id: 'flat', name: 'Flatside', gang: 'lowtides', at: [168, -168, 420, 84], home: 1 },
  { id: 'docks', name: 'The Container Yard', gang: 'hermits', at: [440, -205, 725, 205], home: 1, step: 1 },
  { id: 'farm', name: 'The Algae Farm', gang: 'eels', at: [-280, 470, 250, 740], home: 1 },
  { id: 'reef', name: 'Handlebar Reef', gang: 'riders', at: [-780, 270, -450, 740], home: 1 },
  { id: 'deep', name: 'Lantern Deep', gang: 'lanterns', at: [450, 450, 770, 790], home: 1 },
  { id: 'claw', name: 'The Gilded Claw', gang: 'thermidors', at: [-420, 252, -84, 420], home: 1 },
  { id: 'house', name: 'The House of Cards', gang: 'cuttlebones', at: [-84, 252, 168, 420], home: 1 },
  { id: 'shell', name: 'Shell Corporate', gang: 'dungeness', at: [168, 252, 420, 420], home: 1 },
  { id: 'wreck', name: 'Icebreaker Row', gang: 'coldfront', at: [440, -480, 800, -225], home: 1 },
  { id: 'sunwake', name: 'Sunwake Cut', gang: 'sun', at: [-423, 480, -292, 713], home: 1 },
  { id: 'yard', name: 'The Ship Graveyard', gang: 'bones', at: [290, -800, 790, -490], home: 1 },
];
