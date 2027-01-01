// ---------------------------------------------------------------------------
// arsenal.js: lifelike models for Vinnie's weapons, and the surface they share.
//
// Every weapon is a real animal fitted with worn steel, wood and leather.
// The grip is at the origin and the muzzle points along +z. The player, the
// gangs, the pickups, the shop and the weapon wheel all use these models.
//
// Each part carries a surface for gunMat(): [hide, grain, metal, wear].
//   hide   0..1  wet skin or shell
//   grain  0..1  1 is oiled wood with its grain along z, .5 is leather or cord
//   metal  0..1  reflects the water around it. wear then adds scratches and rust
// ---------------------------------------------------------------------------
const G_HIDE = [1, 0, 0, 0], G_SHELL = [.7, 0, 0, 0], G_WOOD = [0, 1, 0, 0], G_LEATHER = [0, .5, 0, 0], G_BLUED = [0, 0, 1, .25], G_WORN = [0, 0, 1, .6], G_BRIGHT = [0, 0, 1, .12], G_PLAIN = [0, 0, 0, 0];

function gunMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.defines = { GLOSS: '(.25*vM.x+.05)' };
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 aM; varying vec4 vM; varying vec3 vR,vRN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM; vR=position; vRN=normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', () => `varying vec4 vM; varying vec3 vR,vRN;
      vec4 tri(vec3 p){ vec3 w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(oN,p.zy)*w.x+texture2D(oN,p.xz)*w.y+texture2D(oN,p.xy)*w.z; }
      float relief(vec3 p){
        float h=vM.x*((tri(p*1.7).b-.5)*.016+(tri(p*6.).b-.5)*.006);
        if(vM.y>.01) h+=vM.y>.75?(tri(p*vec3(7.,7.,.5)).b-.5)*.006:(tri(p*5.).b-.5)*.012;
        return h+vM.z*vM.w*(tri(p*3.).b-.5)*.006; }
      vec3 bump(vec3 N,vec3 sp){ float h=relief(vR), hx=relief(vR+dFdx(vR))-h, hy=relief(vR+dFdy(vR))-h; vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,N),r2=cross(N,sx); float det=dot(sx,r1); return normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)*smoothstep(30.,6.,length(sp))+N*1e-7); }
      float gRust=0.;
      void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec4 a=tri(vR*1.1), b=tri(vR*4.3); vec3 c=diffuseColor.rgb;
        c*=mix(1.,(.5+a.b)*(.72+.56*b.b),vM.x);
        if(vM.y>.75){ float g=tri(vR*vec3(5.,5.,.35)+a.b*.12).b; c*=.35+1.3*g; c*=.8+.4*b.b; }
        else if(vM.y>.01) c*=.55+.9*b.b;
        if(vM.z>.01){ c*=.75+.5*a.b; gRust=vM.w*smoothstep(.6,.8,a.b*.6+b.b*.4+.09*vM.w); c=mix(c,mix(vec3(.1,.036,.014),vec3(.24,.09,.03),b.b),gRust*.9);
          c*=.8+.4*tri(vR*vec3(6.,6.,.6)+3.).b; }
        diffuseColor.rgb=c; }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bump(normal,-vViewPosition);')
      .replace('#include <opaque_fragment>', `{ // what steel and wet skin reflect: bright water above, dark water below
        vec3 gv=normalize(-vViewPosition), gr=inverseTransformDirection(reflect(gv,normal),viewMatrix); float ff=pow(1.-abs(dot(gv,normal)),4.), day=1.;
        #ifdef USE_FOG
          day=.22+.78*oT.y*(1.-oT.w*.5);
        #endif
        vec3 sky=mix(vec3(.02,.045,.06),vec3(.62,.84,.92),smoothstep(-.15,.75,gr.y)); sky+=vec3(1.,.97,.88)*pow(max(dot(gr,normalize(vec3(-.35,.85,.3))),0.),22.)*1.5; sky*=day;
        float shine=vM.z*(1.-gRust*.9);
        outgoingLight=mix(outgoingLight,outgoingLight*.5+sky*(diffuseColor.rgb*1.5+.05+ff*.45),shine);
        outgoingLight+=sky*(vM.x*(.035+.32*ff)+step(.3,vM.y)*(.018+.1*ff)+step(vM.x+vM.y+vM.z,.01)*(.05+.3*ff)); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'arsenal'; return m;
}

// paint() colours a part after moving it. This colours it where it was made.
const dye = (g, c, m) => { const o = paint(g, c); return m ? o.applyMatrix4(m) : o; };

// --- building blocks -----------------------------------------------------------
const Smith = {
  // Turned on a lathe round the z axis. pts = [z, radius], walked so the outside is on the way to +z. Edges stay sharp.
  turned(pts, c, seg = 18, m) {
    const pos = [], nor = [], k = typeof c === 'function' ? c : () => col(c);
    for (let i = 0; i < pts.length - 1; i++) {
      const [z0, r0] = pts[i], [z1, r1] = pts[i + 1], l = Math.hypot(z1 - z0, r1 - r0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l;
      for (let j = 0; j < seg; j++) { const a = j / seg * TAU, b = (j + 1) / seg * TAU, put = (q, r, z) => { pos.push(Math.sin(q) * r, Math.cos(q) * r, z); nor.push(Math.sin(q) * nr, Math.cos(q) * nr, nz); }; if (r0) { put(a, r0, z0); put(a, r1, z1); put(b, r0, z0); } if (r1) { put(b, r0, z0); put(a, r1, z1); put(b, r1, z1); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return dye(g, k, m);
  },
  // A part cut from sheet or block: outline in (z, y), thickness across x, softened edges.
  cut(pts, th, c, bevel = .012, x = 0) {
    const s = new THREE.Shape(); s.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) s.lineTo(pts[i], pts[i + 1]); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: th - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -th / 2 + bevel); g.rotateY(-Math.PI / 2); return paint(g, c, mat(x, 0, 0));
  },
  // a round bar bent through points
  wire: (pts, r, c, steps = 12, sides = 6) => taper(pts, r, r, c, steps, sides),
  guard: (z, y, l, h, c) => Smith.wire([[0, y, z - l / 2], [0, y - h, z - l / 2 + .04], [0, y - h * 1.05, z + l / 2 - .06], [0, y, z + l / 2]], .014, c, 16, 6),
  trigger: (z, y, c) => Smith.wire([[0, y, z], [0, y - .06, z + .025], [0, y - .13, z - .005]], .014, c, 6, 5),
  // a hand grip from the top down, oval in section
  grip: (y0, z0, y1, z1, w, d, c, steps = 12) => Real.hose([[y0, z0], [lerp(y0, y1, .5), lerp(z0, z1, .45)], [y1, z1]], (u, a) => { const s = Math.sin(a) / w, t = Math.cos(a) / d; return (1 + .1 * Math.cos(u * 9)) * (u > .96 ? .8 : 1) / Math.hypot(s, t); }, () => col(c), steps, 14),
  // cord or leather wound round the z axis
  wound(z0, z1, n, rx, ry, y, r, c) { const p = [], N = n * 8; for (let i = 0; i <= N; i++) { const a = i / 8 * TAU, t = i / N; p.push([Math.sin(a) * rx(t), y + Math.cos(a) * ry(t), lerp(z0, z1, t)]); } return Smith.wire(p, r, c, N, 5); },
  // a metal strap round an oval body
  clamp(z, w, h, y, wide, c) { return Real.grid(18, 4, (u, v) => { const a = u * TAU, q = [[1, -1], [1.05, -1], [1.05, 1], [1, 1]][Math.min(Math.round(v * 4), 3)]; return [Math.sin(a) * w * q[0], y + Math.cos(a) * h * q[0], z + q[1] * wide / 2]; }, () => col(c), true); },
  bolt: (x, y, z, r, c) => cyl(r, r, .03, 6, c, mat(x, y, z, 0, 0, Math.PI / 2)),
  // a small wet eye in a fold of skin
  eye(x, y, z, r, iris, lid, look) {
    const d = V(...look).normalize(), ic = col(iris), turn = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d), V(1, 1, 1));
    return [Real.as(G_PLAIN, dye(new THREE.SphereGeometry(r, 12, 9).rotateX(Math.PI / 2), (a, b, c) => { const q = Math.hypot(a, b) / r; return c > 0 && q > .5 && q < .8 ? ic : BLACK; }, turn)), Real.as(G_HIDE, paint(new THREE.TorusGeometry(r * .95, r * .32, 5, 10), lid, turn.clone().multiply(mat(0, 0, r * .3))))];
  },
  // A pincer with its wrist at the origin, reaching along +z. skin(t, tip) colours it, gape opens it.
  claw(L, W, H, skin, gape = .25, teeth = 7, n = 1) {
    const palm = Real.body([[0, W * .22, H * .22], [L * .08, W * .5, H * .4], [L * .3, W, H * .95], [L * .5, W * .88, H * .85, -H * .08], [L * .62, W * .52, H * .48, -H * .42], [L * .8, W * .34, H * .3, -H * .5], [L * .94, W * .18, H * .16, -H * .36], [L, W * .05, H * .05, -H * .2]], 26 * n, 14 * n, (z, a) => skin(z / L, a), (p, z, a) => { if (z > L * .6 && a < .7) p[1] += Math.abs(Math.sin(z / L * teeth * 9)) * H * .07; });
    const hinge = new THREE.Matrix4().makeTranslation(0, H * .42, L * .5).multiply(mat(0, 0, 0, -gape)), finger = Real.body([[-L * .06, W * .3, H * .2], [L * .06, W * .44, H * .34, H * .05], [L * .24, W * .34, H * .26, H * .08], [L * .4, W * .2, H * .17, -H * .06], [L * .52, W * .04, H * .05, -H * .34]], 18 * n, 12 * n, (z, a) => skin(.5 + z / L, a), (p, z, a) => { if (a > 2.4) p[1] -= Math.abs(Math.sin(z / L * teeth * 9)) * H * .06; }).applyMatrix4(hinge);
    return [palm, finger];
  },
};
const mottle = (a, b, x, y) => col(a).lerp(col(b), clamp(noise(x, y) * 1.5 - .25, 0, 1));
const turnAll = (gs, m) => gs.flat(9).map(g => { const q = g.applyMatrix4(m); return q; });

const ARM_GEO = {
  // a dried shark jaw, for the menus
  teeth: () => {
    const g = [], bone = (x, y) => mottle('#c9b48c', '#8f7448', x * 5 + 3, y * 5), arch = (s, t) => { const a = lerp(-1.95, 1.95, t); return [Math.sin(a) * .8, s * (.1 + .48 * Math.max(Math.cos(a * .78), 0) ** .8), Math.cos(a) * .95]; };
    for (const s of [-1, 1]) {
      g.push(Real.as(G_HIDE, taper(Array.from({ length: 15 }, (_, i) => arch(s, i / 14)), .12, .12, bone, 44, 10)));
      for (let row = 0; row < 2; row++) for (let i = 0; i < 23; i++) { const t = (i + .5) / 23 * .84 + .08, p = arch(s, t), a = lerp(-1.95, 1.95, t), h = (.3 - .17 * Math.abs(t - .5) * 2) * (row ? .7 : 1), k = row ? .88 : 1.02;
        g.push(Real.as(G_SHELL, dye(new THREE.ConeGeometry(.075, h, 4, 2), (x, y) => col('#8d6f46').lerp(col('#efe9da'), smooth(-h * .55, -h * .2, y)), new THREE.Matrix4().makeTranslation(p[0] * k, p[1] - s * (.07 + h * .38), p[2] * k).multiply(mat(0, 0, 0, 0, a, 0)).multiply(mat(0, 0, 0, s > 0 ? Math.PI : 0, 0, 0, .95, 1, .4))))); }
    }
    for (const s of [-1, 1]) g.push(Real.as(G_HIDE, Real.clay([Sculpt.egg([s * 7.4, 0, -3.6], [1.5, 2.3, 1.9], 1)], .7, bone))); return Real.weld(g);
  },

  // a swordfish with a ground bill, held by a cord grip in front of the tail
  blade: () => {
    const keys = [[-1.62, .03, .035], [-1.4, .045, .05], [-.95, .1, .13], [-.35, .17, .235], [.1, .185, .25], [.42, .14, .185], [.62, .09, .105, .01], [.78, .055, .045, .025]], back = col('#16222d'), flank = col('#56646d'), belly = col('#b9bcb6'), dark = '#1a252e', { as, body, foil, pair } = Real, g = [];
    g.push(as(G_HIDE, body(keys, 64, 26, (z, a) => { const n = noise(z * 5 + 9, a * 3) * .25, c = back.clone().lerp(flank, smooth(.8, 1.35, a + n)).lerp(belly, smooth(1.5, 2.2, a + n)); return z > .33 && z < .37 && a > .8 ? c.multiplyScalar(.4) : c; }, (p, z, a) => { const gill = Math.exp(-(((z - .35 - .05 * Math.cos(a)) / .025) ** 2)) * smooth(.6, .9, a); p[0] *= 1 - gill * .1; const mouth = Math.exp(-(((a - 2) / .08) ** 2)) * smooth(.48, .56, z); p[0] *= 1 - mouth * .2; })));
    // the bill, flattened and ground to an edge on both sides
    g.push(as([.25, 0, .7, .2], Real.grid(40, 8, (u, v) => { const z = lerp(.68, 2.7, u), w = .075 * (1 - u) ** .55 + .002, h = .034 * (1 - u * .8), a = v * TAU, s = Math.sin(a), c = Math.cos(a); return [s * w, .03 + c * h * (1 - Math.abs(s) * .6) - u * .02, z]; }, (u, v) => { const e = Math.abs(Math.sin(v * TAU)); return col('#3b3f40').lerp(col('#8f9490'), smooth(0, .25, u)).lerp(col('#dfe3e0'), e > .9 ? .9 : 0); }, true)));
    g.push(as(G_HIDE, foil({ a: [0, .2, .28], b: [0, .2, -.12], c: [0, .72, -.3], d: [0, .69, -.38], bow: [0, .07, .12], cut: [0, -.1, .12], th: .018, colour: dark, rays: 8, nu: 8 }), foil({ a: [0, .03, -1.48], b: [0, .02, -1.6], c: [0, .62, -1.98], d: [0, .58, -2.02], bow: [0, .08, .13], cut: [0, -.08, .13], th: .02, colour: dark, nu: 8, nv: 6 }), foil({ a: [0, -.02, -1.6], b: [0, -.03, -1.48], c: [0, -.58, -2.02], d: [0, -.62, -1.98], cut: [0, -.08, .13], bow: [0, .08, .13], th: .02, colour: dark, nu: 8, nv: 6 }), pair({ a: [.14, -.1, .28], b: [.15, -.13, .14], c: [.34, -.42, -.12], d: [.31, -.42, -.17], bow: [.06, 0, .06], cut: [.03, 0, -.03], th: .014, colour: dark, nu: 6, nv: 6 }), foil({ a: [0, -.17, -.5], b: [0, -.14, -.72], c: [0, -.36, -.8], d: [0, -.34, -.83], cut: [0, .05, .05], th: .012, colour: dark, nu: 5, nv: 5 })));
    for (const s of [-1, 1]) g.push(as(G_HIDE, dye(new THREE.SphereGeometry(.05, 12, 16), (x, y) => Math.abs(y + .01) < .006 ? BLACK : flank.clone().multiplyScalar(.7), mat(s * .083, .045, .56, 0, 0, 0, .5, 1, 1.15)))); // fast asleep
    const sec = t => Real.sect(keys, lerp(-1.36, -.86, t)); g.push(as(G_LEATHER, Smith.wound(-1.36, -.86, 13, t => sec(t)[0] + .012, t => sec(t)[1] + .012, 0, .022, '#3a2415'))); for (const z of [-1.38, -.84]) { const [w, h] = Real.sect(keys, z); g.push(as([0, 0, 1, .5], Smith.clamp(z, w + .012, h + .012, 0, .05, '#8a6a34'))); }
    return Real.weld(g);
  },

  // A pistol shrimp. Its curled tail is the grip and its snapping claw is the barrel.
  pistol: () => {
    const { as, body } = Real, g = [], shell = (x, y) => mottle('#4d5330', '#8a6a3c', x * 6 + 4, y * 4 + 7), edge = col('#c79a62');
    g.push(as(G_SHELL, body([[-.42, .1, .11, -.02], [-.3, .15, .165], [-.02, .17, .19], [.18, .13, .15, .02], [.3, .06, .08, .05], [.42, .008, .012, .1]], 34, 20, (z, a) => shell(z, a).lerp(edge, smooth(1.9, 2.8, a) * .5), (p, z, a) => { const groove = Math.exp(-(((z + .06 - .07 * Math.cos(a)) / .025) ** 2)) * .05; p[0] *= 1 - groove * 1.5; p[1] *= 1 - groove; })));
    // six overlapping plates curl down into the hand
    g.push(as(G_SHELL, Real.hose([[.02, -.3], [-.01, -.46], [-.14, -.53], [-.3, -.49], [-.46, -.4]], (u, a) => { const k = u * 6.2 % 1; return lerp(.15, .075, u) * (1.05 - .13 * k) * (1 + .08 * Math.cos(a * 2)); }, (u, v) => { const k = u * 6.2 % 1; return shell(u * 1.4, Math.abs(v - .5) * 6).lerp(edge, k > .84 ? .55 : 0).multiplyScalar(k < .1 ? .5 : 1); }, 40, 12)));
    for (const s of [-1, 0, 1]) g.push(as(G_SHELL, Real.foil({ a: [s * .03 - .03, -.43, -.4], b: [s * .03 + .03, -.43, -.4], c: [s * .13 - .03, -.62, -.28], d: [s * .13 + .03, -.62, -.28], th: .016, colour: '#6d5a34', edge: '#a8753f', nu: 5, nv: 4 })));
    // the snapping claw
    const skin = (t, a) => mottle('#3f4a30', '#85552f', t * 7 + 2, a * 3).lerp(col('#d9c19a'), smooth(.68, .92, t) * .85).lerp(edge, smooth(2.3, 3, a) * .35);
    g.push(as(G_SHELL, ...turnAll([Smith.claw(.84, .165, .2, skin, .3, 3)], mat(0, .03, .2)), taper([[0, .0, .05], [0, .0, .2], [0, .02, .27]], .07, .06, shell, 6, 9)));
    // the other claw is small. Folded legs, and feelers swept back
    g.push(as(G_SHELL, ...turnAll([Smith.claw(.34, .035, .045, skin, .2, 2, .5)], mat(-.14, -.1, .24, .12, -.1))));
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) g.push(as(G_SHELL, taper([[s * .1, -.1, .12 - i * .11], [s * .17, -.2, .16 - i * .11], [s * .11, -.29, .04 - i * .1]], .018, .005, '#7a6238', 6, 5))); g.push(as(G_SHELL, taper([[s * .05, .07, .33], [s * .13, .24, .28], [s * .19, .31, -.1], [s * .24, .24, -.6]], .009, .002, '#8a5836', 14, 4), taper([[s * .03, .09, .36], [s * .07, .2, .42], [s * .1, .3, .3]], .007, .002, '#8a5836', 8, 4))); g.push(Smith.eye(s * .06, .1, .29, .026, '#2b2a20', '#5d5a34', [s, .5, .8])); }
    // the gunsmith's share: a frame under the body, a trigger and a strap round the grip
    g.push(as(G_WORN, Smith.cut([-.32, -.13, .36, -.15, .5, -.2, .48, -.24, .3, -.22, -.3, -.2], .09, '#4c5358'), Smith.guard(-.14, -.2, .32, .15, '#4c5358'), Smith.trigger(-.14, -.19, '#6c7478'), Smith.clamp(.3, .125, .15, .03, .05, '#565d61'), Smith.clamp(-.2, .17, .19, -.005, .045, '#565d61')), as(G_BRIGHT, ...[-1, 1].map(s => Smith.bolt(s * .05, -.175, .1, .02, '#9a8350'))));
    const wrap = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * 5 * TAU; wrap.push([Math.sin(a) * lerp(.14, .105, t), lerp(-.13, -.36, t) + Math.cos(a) * .035, lerp(-.52, -.46, t) + Math.cos(a) * lerp(.14, .105, t)]); } g.push(as(G_LEATHER, Smith.wire(wrap, .02, '#4a2c19', 44, 5))); return Real.weld(g);
  },

  // sawn-off side by side with a live sea urchin wedged in the breech
  shotgun: () => {
    const { as, body } = Real, g = [], steel = '#4a5258', wood = '#6b4024';
    for (const s of [-1, 1]) g.push(as(G_WORN, Smith.turned([[.02, 0], [.02, .098], [.3, .094], [.34, .088], [1.5, .084], [1.5, .064], [.9, .062], [.9, 0]], (x, y, z) => Math.hypot(x, y) < .066 && z > .85 ? col('#0a0b0c') : col(steel), 18, mat(s * .092, .03, 0))));
    g.push(as(G_BLUED, Smith.cut([.05, .1, 1.5, .1, 1.5, .115, .05, .125], .03, '#3c4449', .004), ball(.016, '#b08d4a', mat(0, .135, 1.46), 8))); // rib and bead sight
    g.push(as(G_WORN, Smith.cut([-.42, .0, -.3, .1, .06, .13, .08, -.13, -.1, -.17, -.38, -.13], .25, '#565e62', .025), Smith.guard(-.3, -.14, .34, .15, '#454d52'), Smith.trigger(-.27, -.14, '#767f83'), Smith.trigger(-.34, -.14, '#767f83')));
    for (const s of [-1, 1]) g.push(as(G_BLUED, Smith.wire([[s * .1, .05, -.3], [s * .1, .17, -.33], [s * .1, .2, -.4]], .02, '#3c4449', 6, 6), Smith.bolt(s * .13, -.04, -.28, .035, '#8a7a4c'), Smith.bolt(s * .13, -.07, -.05, .022, '#8a7a4c')));
    // walnut: a splinter fore-end, and a stock cut down to a pistol grip
    g.push(as(G_WOOD, body([[.16, .1, .05, -.08], [.24, .145, .09, -.07], [.6, .15, .1, -.07], [.82, .13, .085, -.06], [.9, .07, .05, -.05]], 18, 16, () => col(wood)), body([[-1.02, .05, .06, -.33], [-.97, .09, .115, -.31], [-.8, .088, .115, -.235], [-.6, .08, .1, -.12], [-.45, .1, .115, -.04], [-.36, .115, .125, -.02]], 22, 16, () => col(wood))));
    g.push(as(G_LEATHER, Smith.wound(-.92, -.64, 6, t => lerp(.1, .09, t), t => lerp(.128, .115, t), 0, .02, '#33291f')).map(q => { const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + lerp(-.29, -.14, clamp((p.getZ(i) + .92) / .28, 0, 1))); return q; }));
    // the urchin: a pitted shell under a thicket of spines
    const c = V(0, .17, -.06); g.push(as(G_SHELL, paint(new THREE.SphereGeometry(.17, 18, 12), (x, y, z) => mottle('#1c1020', '#3f2136', x * 30, z * 30 + y * 9), mat(...c, 0, 0, 0, 1.1, .85, 1.1)))); const spines = [];
    for (let i = 0; i < 190; i++) { const y = 1 - (i + .5) / 95, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (y < -.35) continue; const l = .15 + .24 * hash2(i, 5) * (y > -.1 ? 1 : .5), q = d.clone().add(V(hash2(i, 1) - .5, hash2(i, 2) - .5, hash2(i, 3) - .5).multiplyScalar(.35)).normalize(); spines.push([c.clone().addScaledVector(d, .14).toArray(), c.clone().addScaledVector(d, .14).addScaledVector(q, l).toArray(), .013]); }
    g.push(as(G_SHELL, ...Real.thorns(spines, '#170d1b', '#5d3a5c', 4))); return Real.weld(g);
  },

  // an electric eel strapped into the frame of a rifle
  smg: () => {
    const { as, body, foil } = Real, g = [], steel = '#434a4f', wood = '#6e3f20', top = col('#3a3a24'), side = col('#6b6238'), throat = col('#c07a35');
    // he lies along the top, neck arched, tail trailing over the stock
    const eel = [[-1.5, .008, .03, -.16], [-1.3, .03, .07, -.03], [-1, .055, .1, .045], [-.7, .08, .115, .05], [-.3, .095, .12, .03], [.2, .105, .125, .035], [.7, .1, .12, .035], [1, .098, .115, .06], [1.18, .115, .115, .075], [1.3, .125, .1, .075], [1.36, .11, .07, .07]], sway = z => Math.sin(z * 3.4 + .6) * .05 * smooth(-.2, -1, z) + Math.sin(z * 5) * .012;
    const skin = (z, a) => top.clone().lerp(side, smooth(.6, 1.4, a + noise(z * 9 + 20, a * 5) * .7)).lerp(throat, smooth(1.7, 2.4, a) * smooth(-.9, .9, z));
    g.push(as(G_HIDE, body(eel, 46, 16, skin, (p, z, a) => { p[0] += sway(z); const pit = Math.exp(-(((a - 1.25) / .1) ** 2)) * Math.max(0, Math.sin(z * 34)) ** 4; p[0] *= 1 - pit * .05; })));
    // jaws wide open round the muzzle
    g.push(as(G_HIDE, body([[1.2, .1, .05, .11], [1.32, .122, .062, .115], [1.46, .112, .052, .125], [1.58, .078, .038, .135], [1.66, .03, .018, .138]], 16, 16, (z, a) => a > 2 ? col('#7c4a42') : skin(z, a), (p, z, a) => { p[1] += a > 2 ? .012 : Math.exp(-(((z - 1.42) / .05) ** 2)) * Math.exp(-(((a - .7) / .3) ** 2)) * .018; }), body([[1.16, .09, .05, .0], [1.3, .115, .05, -.025], [1.44, .105, .04, -.055], [1.56, .07, .03, -.08], [1.63, .025, .014, -.088]], 14, 16, (z, a) => a < 1.1 ? col('#7c4a42') : skin(z, Math.max(a, 1.9)))));
    g.push(as(G_PLAIN, paint(new THREE.SphereGeometry(1, 14, 8), '#1a0b0a', mat(0, .04, 1.33, 0, 0, 0, .1, .075, .05)))); const teeth = []; for (let i = -6; i <= 6; i++) { const a = i * .24, x = Math.sin(a) * .088, z = 1.4 + Math.cos(a) * .2; teeth.push([[x, .1, z], [x * .95, .066, z - .012], .009], [[x * .92, -.055, z - .03], [x * .88, -.022, z - .042], .008]); } g.push(as(G_SHELL, ...Real.thorns(teeth, '#cfc4a0', '#efe8d2', 4)));
    g.push(as(G_HIDE, foil({ a: [0, -.06, .9], b: [0, -.02, -1.2], c: [0, -.15, .6], d: [0, -.16, -1.45], cut: [0, -.06, 0], bow: [0, -.03, 0], th: .012, colour: '#4a4428', edge: '#8a7442', rays: 20, nu: 3, nv: 40, wave: .012 })));
    for (const s of [-1, 1]) g.push(Smith.eye(s * .098, .15, 1.42, .021, '#a89a4e', '#33331f', [s, .45, .3]), as(G_HIDE, foil({ a: [s * .1, .07, 1.06], b: [s * .1, .0, .98], c: [s * .22, .05, .86], d: [s * .2, -.03, .84], th: .012, colour: '#6b6238', edge: '#a88a4a', rays: 6, nu: 5, nv: 12 })), as(G_HIDE, taper([[s * .04, .16, 1.62], [s * .05, .165, 1.69]], .013, .008, '#4a4428', 2, 6)));
    // stamped receiver, curved magazine, wooden furniture
    g.push(as(G_WORN, Smith.cut([-.46, -.2, -.46, -.08, .5, -.07, .5, -.2, .4, -.23, -.4, -.23], .17, steel, .015), Smith.turned([[.9, .034], [1.5, .034], [1.5, .046], [1.72, .046], [1.72, .026], [1.6, .024], [1.6, 0]], '#33393d', 12, mat(0, .035, 0)), Smith.guard(-.08, -.22, .32, .14, '#3a4146'), Smith.trigger(-.06, -.22, '#70797d')));
    const arc = (k, w) => { const o = [], A = t => [.3 + .42 * t ** 1.7, -.2 - .62 * t]; for (let i = 0; i <= 8; i++) { const [z, y] = A(i / 8), n = .3 * i / 8; o.push(z - w - n * .03, y - w * .3 * i / 8); } for (let i = 8; i >= 0; i--) { const [z, y] = A(i / 8); o.push(z + w, y + w * .9 * i / 8); } return Smith.cut(o, k, '#394046', .01); };
    g.push(as(G_WORN, arc(.085, .11), arc(.1, .03)), as(G_WORN, Smith.turned([[1.0, .03], [1.0, .034], [1.34, .034], [1.34, .022], [1.2, .02]], '#2f3539', 10, mat(0, -.115, 0))));
    g.push(as(G_WOOD, body([[-1.17, .05, .1, -.17], [-1.14, .062, .15, -.17], [-.95, .064, .135, -.15], [-.7, .056, .09, -.125], [-.5, .06, .07, -.125], [-.42, .05, .055, -.13]], 20, 14, () => col(wood)), body([[.5, .05, .04, -.15], [.55, .088, .068, -.145], [.8, .095, .075, -.14], [.98, .085, .065, -.13], [1.02, .05, .04, -.125]], 14, 14, () => col(wood)), Smith.grip(-.19, -.24, -.53, -.36, .05, .075, wood)), as(G_WORN, Smith.cut([-1.19, -.33, -1.165, -.33, -1.165, -.02, -1.19, -.02], .12, '#33393d', .006)));
    for (const z of [-.42, .1, .62]) { const [w, h, y] = Real.sect(eel, z); g.push(as(G_WORN, Smith.clamp(z, w + .018, h + .014, y, .05, '#596166')), as(G_BRIGHT, Smith.bolt(-w - .025, y, z, .02, '#a08a55'), Smith.bolt(w + .025, y, z, .02, '#a08a55'))); }
    // copper windings draw the current off his tail, with cables down to the magazine
    g.push(as([0, 0, 1, .2], Smith.wound(-.34, .02, 11, () => .116, () => .136, .032, .012, '#a65a2c')));
    for (const s of [-1, 1]) g.push(as(G_PLAIN, Smith.wire([[s * .11, .0, -.3], [s * .135, -.1, -.2], [s * .12, -.19, .05], [s * .08, -.3, .25]], .013, s > 0 ? '#571d16' : '#15181a', 14, 5)), as(G_PLAIN, ball(.022, col('#ffd873').multiplyScalar(1.6), mat(s * .1, -.185, .4), 8))); return Real.weld(g);
  },

  // police issue spear gun: rubber bands, a line reel and a barbed steel spear
  harpoon: () => {
    const { as } = Real, g = [], steel = '#8b9499', poly = '#141a24';
    g.push(as(G_BRIGHT, Smith.turned([[-.34, 0], [-.34, .07], [1.3, .066], [1.3, 0]], steel, 18)), as(G_BLUED, Smith.turned([[1.24, .066], [1.24, .095], [1.28, .1], [1.44, .1], [1.48, .085], [1.48, .03]], '#22282d', 18), Smith.cut([-.3, .055, 1.3, .055, 1.3, .085, -.3, .085], .05, '#22282d', .006)));
    g.push(as(G_LEATHER, Smith.cut([-.86, -.28, -.86, .05, -.8, .07, -.5, .02, -.3, .07, .2, .07, .24, -.09, .1, -.13, -.28, -.13, -.5, -.12, -.72, -.26], .13, poly, .03), Smith.grip(-.1, -.1, -.44, -.2, .052, .078, poly)), as(G_PLAIN, Smith.cut([-.89, -.29, -.855, -.29, -.855, .06, -.89, .06], .12, '#0c0e11', .012)));
    g.push(as(G_BLUED, Smith.guard(.06, -.12, .32, .16, '#2c3338'), Smith.trigger(.04, -.12, '#7b8488')));
    // reel
    const side = mat(0, -.22, .5, 0, Math.PI / 2, 0); g.push(as(G_WORN, Smith.turned([[-.1, 0], [-.1, .15], [-.08, .15], [-.08, .06], [.08, .06], [.08, .15], [.1, .15], [.1, 0]], '#6c757a', 24, side), Smith.cut([.44, -.24, .56, -.24, .54, -.05, .46, -.05], .03, '#3a4248', .006, -.115), Smith.cut([.44, -.24, .56, -.24, .54, -.05, .46, -.05], .03, '#3a4248', .006, .115), Smith.wire([[-.12, -.22, .5], [-.17, -.22, .5], [-.17, -.3, .55], [-.23, -.3, .55]], .014, '#9aa3a7', 10, 6)));
    g.push(as(G_LEATHER, Smith.turned([[-.078, .07], [-.07, .125], [.07, .125], [.078, .07]], '#8a7746', 20, side), ...Array.from({ length: 7 }, (_, i) => paint(new THREE.TorusGeometry(.123, .011, 4, 18), '#9b8750', new THREE.Matrix4().makeTranslation(-.06 + i * .02, -.22, .5).multiply(mat(0, 0, 0, 0, Math.PI / 2)))), Smith.wire([[0, -.1, .55], [.02, -.09, .9], [.03, -.06, 1.3], [.02, .05, 1.62], [0, .1, 1.78]], .009, '#9b8750', 18, 4)));
    // stretched rubber, from the muzzle back to a notch in the spear
    for (const s of [-1, 1]) g.push(as(G_BLUED, Smith.wire([[0, .1, .1], [s * .04, .11, .13], [s * .09, .08, .25]], .012, '#9aa3a7', 6, 5)), as(G_PLAIN, Smith.wire([[s * .09, .08, .24], [s * .115, .05, .8], [s * .105, .02, 1.36]], .028, '#1a0f0c', 12, 8)));
    // spear
    g.push(as(G_BRIGHT, Smith.turned([[.0, 0], [0, .021], [1.95, .021], [1.97, .034], [2.02, .034], [2.05, .026], [2.22, 0]], '#a9b1b4', 10, mat(0, .11, 0)), ...[-1, 1].map(s => Smith.wire([[0, .11 + s * .03, 2.04], [0, .11 + s * .065, 1.94], [0, .11 + s * .09, 1.8]], .012, '#b4bcbf', 6, 5))));
    g.push(as(G_BLUED, Smith.cut([-.12, .08, .1, .08, .08, .13, -.1, .13], .035, '#22282d', .006)), as(G_PLAIN, ball(.016, col('#4f8dff').multiplyScalar(1.7), mat(0, .145, -.09), 8)), as(G_PLAIN, paintedOn(null, 'A.P.D.', -.6, -.075, .1, (z, y) => [.045, y, z]))); return Real.weld(g);
  },

  // a blown-up pufferfish with a grenade fuse strapped to his back
  grenade: () => {
    const { as, body, foil } = Real, g = [], R = .42, back = (x, z) => mottle('#6a5430', '#2d2418', x * 11 + 5, z * 11 + 8);
    g.push(as(G_HIDE, body([[-.52, .03, .045, .03], [-.44, .09, .1, .02], [-.34, .25, .25], [-.15, .39, .38, -.02], [.06, .42, .41, -.03], [.24, .34, .33, -.02], [.35, .2, .19], [.43, .1, .085, .01], [.47, .05, .035, .01]], 44, 30, (z, a, x) => back(x + a * .1, z).lerp(col('#c8bfa4'), smooth(1.35, 1.95, a + noise(z * 9, a * 5) * .5)).lerp(col('#8a6a58'), smooth(.42, .46, z)), (p, z, a) => { const m = Math.exp(-(((z - .41) / .018) ** 2)) * .12; p[0] *= 1 - m; p[1] *= 1 - m; })));
    const sp = []; for (let i = 0; i < 260; i++) { const y = 1 - (i + .5) / 130, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > .74 || d.z < -.86 || y > .82 && Math.abs(d.x) < .25) continue; const q = V(0, -.02, 0).add(d.clone().multiply(V(.4, .385, .38))), l = .055 + .035 * hash2(i, 4); sp.push([q.toArray(), q.clone().addScaledVector(d.add(V(0, 0, -.35)).normalize(), l + .02).toArray(), .012]); }
    g.push(as(G_SHELL, ...Real.thorns(sp, '#8f7f5c', '#e3dabd', 4)));
    // four teeth fused into a beak
    g.push(as(G_SHELL, ...[-1, 1].map(s => dye(new THREE.SphereGeometry(1, 12, 8), (x) => Math.abs(x) < .01 ? col('#4a3c28') : col('#d8ceb0'), mat(0, .01 + s * .018, .465, 0, 0, 0, .045, .017, .028)))), as(G_PLAIN, paint(new THREE.SphereGeometry(1, 10, 6), '#120a08', mat(0, .01, .46, 0, 0, 0, .05, .013, .02))));
    for (const s of [-1, 1]) { g.push(Smith.eye(s * .262, .13, .262, .05, '#a8843a', '#4d3d25', [s, .25, .75])); g.push(as(G_HIDE, foil({ a: [s * .39, .04, .06], b: [s * .39, -.1, .03], c: [s * .6, .07, -.1], d: [s * .58, -.13, -.1], bow: [0, .04, 0], cut: [s * .05, 0, 0], th: .01, colour: '#7d6a42', edge: '#a8945f', rays: 9, nu: 6, nv: 18 }))); }
    g.push(as(G_HIDE, foil({ a: [0, .07, -.48], b: [0, -.02, -.48], c: [0, .14, -.68], d: [0, -.09, -.68], cut: [0, 0, 0], th: .012, colour: '#7d6a42', edge: '#a8945f', rays: 8, nu: 6, nv: 16 }), foil({ a: [0, .22, -.33], b: [0, .15, -.4], c: [0, .32, -.45], d: [0, .22, -.5], th: .01, colour: '#7d6a42', rays: 6, nu: 4, nv: 12 })));
    // strap, fuse, lever and ring
    g.push(as(G_LEATHER, Real.grid(36, 8, (u, v) => { const a = u * TAU, b = v * TAU, k = 1.02 + Math.cos(b) * .014; return [Math.sin(a) * .42 * k, Math.cos(a) * .41 * k - .03, .02 + Math.sin(b) * .035]; }, () => col('#3c2717'), true)));
    g.push(as(G_WORN, Smith.turned([[0, .062], [.05, .062], [.06, .045], [.12, .045], [.13, .03], [.17, .03], [.17, 0]], '#5d655c', 14, new THREE.Matrix4().makeTranslation(0, .375, .02).multiply(mat(0, 0, 0, -Math.PI / 2))), Smith.cut([.06, .53, -.06, .56, -.2, .5, -.36, .36, -.37, .33, -.35, .34, -.2, .475, -.06, .53, .06, .5], .06, '#4c5545', .005)), as(G_BRIGHT, paint(new THREE.TorusGeometry(.055, .009, 6, 18), '#b3b9ba', mat(.1, .47, .03, .3, .9)), Smith.wire([[-.07, .505, .02], [.06, .505, .02]], .008, '#b3b9ba', 2, 5))); return Real.weld(g);
  },

  // a shoulder launcher, loaded with one live lobster
  rocket: () => {
    const { as } = Real, g = [], od = '#3d4636', dark = '#23292a';
    g.push(as(G_WORN, Smith.turned([[-1.02, .235], [-1.02, .36], [-.98, .365], [-.72, .25], [-.68, .232], [1.2, .232], [1.24, .27], [1.52, .3], [1.55, .295], [1.55, .265], [1.2, .21], [-.7, .21], [-1.02, .335]], (x, y, z) => Math.hypot(x, y) < .212 && z < 1.3 ? col('#0c0e0e') : col(od), 30)));
    for (const z of [-.45, .12, .98]) g.push(as(G_WORN, Smith.turned([[z - .035, .23], [z - .035, .25], [z + .035, .25], [z + .035, .23]], dark, 26))); g.push(as([0, 0, .25, .6], Smith.turned([[.7, .231], [.7, .2345], [.78, .2345], [.78, .231]], '#a8862c', 30)));
    g.push(as(G_LEATHER, Real.body([[-.42, .1, .05, -.25], [-.36, .16, .09, -.27], [-.05, .16, .09, -.27], [.02, .1, .05, -.25]], 12, 14, () => col('#3a2a1c')), Smith.grip(-.24, .32, -.62, .22, .055, .08, '#1c1f20'), Smith.grip(-.24, .82, -.5, .8, .05, .06, '#1c1f20')));
    g.push(as(G_BLUED, Smith.cut([.18, -.22, .62, -.22, .58, -.29, .22, -.29], .09, dark), Smith.guard(.46, -.28, .28, .14, dark), Smith.trigger(.44, -.28, '#7b8488')));
    // optical sight on a bracket
    g.push(as(G_WORN, Smith.cut([.16, .22, .44, .22, .4, .32, .2, .32], .05, dark, .008), Smith.turned([[.02, .03], [.02, .062], [.1, .066], [.14, .05], [.42, .05], [.48, .07], [.62, .07], [.62, .055], [.56, .05], [.56, 0]], dark, 16, mat(0, .37, 0))), as(G_PLAIN, cyl(.053, .053, .01, 16, '#17333f', mat(0, .37, .585, Math.PI / 2))));
    g.push(as([0, 0, .2, .5], paintedOn(null, 'BISQUE', .42, .08, .1, (z, y) => [Math.sqrt(Math.max(.232 ** 2 - y * y, 0)) - .02, y, z]))); g.push(...turnAll([lobsterParts(true)], mat(0, -.01, 1.0, 0, 0, 0, .82))); return Real.weld(g);
  },
};

// a live lobster, blue-black with rust coloured joints, claws held out in front
function lobsterParts(loaded) { // loaded: the tail and back legs are out of sight in the tube
  const { as, body, foil } = Real, g = [], skin = (x, y) => mottle('#151c26', '#4a2a1a', x * 5 + 6, y * 4 + 2), joint = col('#9a4a26');
  g.push(as(G_SHELL, body([[-1.02, .07, .03, -.08], [-.94, .11, .06, -.06], [-.5, .15, .11], [-.16, .165, .14, .01], [-.1, .15, .13, .01], [.1, .19, .18, .01], [.34, .185, .18, .02], [.52, .11, .11, .05], [.62, .03, .03, .1], [.74, .004, .004, .13]], 62, 20, (z, a) => { const k = (z + 1) * 6.6 % 1; return skin(z, a).lerp(joint, z < -.12 ? (k > .82 ? .7 : 0) + smooth(1.7, 2.3, a) * .4 : smooth(1.5, 2.3, a) * .65); }, (p, z, a) => { if (z < -.12) { const k = (z + 1) * 6.6 % 1; p[0] *= 1.06 - .13 * k; p[1] *= 1.06 - .13 * k; } else { const n = Math.exp(-(((z - .2 - .07 * Math.cos(a)) / .025) ** 2)) * .07; p[0] *= 1 - n; p[1] *= 1 - n; } })));
  if (!loaded) for (let i = -2; i <= 2; i++) { const a = i * .42, o = [Math.sin(a), -Math.cos(a)], n = [Math.cos(a), Math.sin(a)], p = (l, w) => [o[0] * l + n[0] * w, -.07 - Math.abs(i) * .008, -.95 + o[1] * l + n[1] * w]; g.push(as(G_SHELL, foil({ a: p(.02, -.045), b: p(.02, .045), c: p(.34, -.085), d: p(.34, .085), th: .016, colour: '#1c2430', edge: '#7a3c22', rays: 3, nu: 5, nv: 6 }))); }
  for (const s of [-1, 1]) {
    const big = s > 0 ? 1.12 : .94; g.push(as(G_SHELL, taper([[s * .12, -.02, .42], [s * .24, -.02, .58], [s * .2, .01, .76]], .05, .068, (x, y, z) => skin(x, z).lerp(joint, z > .7 || z < .46 ? .6 : 0), 9, 9), ...turnAll([Smith.claw(.72 * big, .085, .155 * big, (t, a) => skin(t * 1.5 + s, a).lerp(joint, .25 + .5 * smooth(.75, 1, t)), .3, 5)], new THREE.Matrix4().makeTranslation(s * .2, .01, .76).multiply(mat(0, 0, 0, 0, s * .05, 0)).multiply(mat(0, 0, 0, 0, 0, s * 1.25)))));
    if (!loaded) for (let i = 0; i < 4; i++) g.push(as(G_SHELL, taper([[s * .13, -.09, .36 - i * .12], [s * .3, -.03, .36 - i * .17], [s * .3, -.2, .24 - i * .2]], .024, .006, (x, y) => skin(x * 3, y * 3).lerp(joint, .35), 7, 5)));
    g.push(as(G_SHELL, taper([[s * .06, .08, .55], [s * .2, .2, .75], [s * .34, .26, .6], [s * .42, .22, -.1]], .014, .003, '#7a3520', 16, 4), taper([[s * .04, .1, .58], [s * .09, .16, .82], [s * .13, .2, 1.0]], .009, .002, '#7a3520', 6, 4)), Smith.eye(s * .085, .13, .5, .03, '#1d1712', '#2a2420', [s, .5, .7]));
  } return g;
}
// one loose urchin spine, as fired by the shotgun. Pale, so it can be seen in flight
const spineGeo = () => Real.weld(Real.as(G_SHELL, paint(new THREE.CylinderGeometry(.008, .07, 1.3, 5).rotateX(Math.PI / 2), (x, y, z) => col('#8f5fa0').lerp(col('#f0d9f2').multiplyScalar(1.7), smooth(-.5, .6, z)))));
// the barbed spear the harpoon gun fires
const spearGeo = () => Real.weld([Real.as(G_BRIGHT, Smith.turned([[-1.25, 0], [-1.25, .035], [.95, .035], [.98, .055], [1.06, .055], [1.1, .042], [1.4, 0]], '#a9b1b4', 10), ...[-1, 1].map(s => Smith.wire([[0, s * .045, 1.08], [0, s * .1, .92], [0, s * .14, .7]], .02, '#b4bcbf', 6, 5))), Real.as(G_LEATHER, Smith.wound(-1.15, -.95, 5, () => .04, () => .04, 0, .014, '#8a7746'))]);
