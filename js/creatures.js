// ---------------------------------------------------------------------------
// creatures.js: every animal, merperson and vehicle, built from code.
// Everything faces +z. To add a new hero (a mermaid, say), add an entry to HEROES.
// ---------------------------------------------------------------------------
const WHITE = col('#ffffff'), BLACK = col('#0b0d12');

const solidLoft = (keys, rings, seg, colour) => loft(keys, rings, seg, colour, true);

// Draw one repeating panel of the holiday shirt. The white margin leaves skin
// and accessories unchanged when they sample the corner of the texture.
let shirtMap;
function holidayPrint() {
  if (shirtMap) return shirtMap;
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#e6386a'; ctx.fillRect(0, 64, 1024, 384);
  for (let row = 0; row < 3; row++) for (let i = -1; i <= 8; i++) {
    ctx.save(); ctx.translate(128 * i + (row % 2 ? 64 : 0), 146 + row * 110);
    ctx.rotate((i % 2 ? .45 : -.45) + row);
    for (let j = 0; j < 3; j++) {
      ctx.rotate(TAU / 3); ctx.fillStyle = '#087971'; ctx.beginPath();
      ctx.ellipse(38, 0, 30, 12, -.31, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#70d4ad'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(19, 6); ctx.lineTo(60, -7); ctx.stroke();
    }
    for (let j = 0; j < 5; j++) {
      ctx.rotate(TAU / 5); ctx.fillStyle = '#fff2d8'; ctx.beginPath();
      ctx.ellipse(19, 0, 21, 14, .22, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffad29'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.restore();
  }
  for (const y of [82, 430]) {
    ctx.fillStyle = '#fff1cf'; ctx.fillRect(0, y - 11, 1024, 22);
    ctx.fillStyle = '#11776c'; ctx.fillRect(0, y - 5, 1024, 10);
    for (let x = 0; x < 1024; x += 8) ctx.fillRect(x, y + 14, 5, 2);
  }
  shirtMap = new THREE.CanvasTexture(canvas); shirtMap.colorSpace = THREE.SRGBColorSpace;
  shirtMap.wrapS = THREE.RepeatWrapping; shirtMap.anisotropy = 4;
  return shirtMap;
}

function sharkGeo() {
  const top = col('#5f7f95'), bel = col('#eef3f1'), petal = col('#fff4e2'), gum = col('#7d2436');
  const sections = [[-3.1, .07, .13, .12], [-2.5, .13, .19, .1], [-1.6, .36, .42, .04], [-.6, .68, .74, 0], [.4, .85, .9, 0], [1.2, .82, .84, .02], [1.9, .66, .62, .08], [2.5, .42, .36, .14], [2.84, .22, .16, .16], [2.98, .065, .05, .17], [3, .002, .002, .17]];
  const body = solidLoft(sections, 150, 64, (z, a) => {
    if (z < 1.12 && z > -1.15) return WHITE;
    if (z > 1.2 && z < 1.62 && a > .85 && a < 2.05 && (z * 7.5) % 1 < .3) return col('#2f4658'); // gills
    const line = 1.72 + Math.sin(z * 3) * .08; return a > line ? bel : a > line - .16 ? top.clone().lerp(bel, .5) : top;
  });
  // shirt hems stand a little proud of the skin
  const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < 1.12 && z > -1.15) { const k = 1.05 + (z > 1.0 || z < -1.04 ? .05 : 0); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } }
  const g = [body];
  g.push(fin([-.55, 0, .75, 0, .1, .75, -.35, 1.35, -.62, 1.4, -.5, .7], .09, 'yz', top, mat(0, .78, .1)));
  g.push(fin([-.3, 0, .2, 0, -.15, .3, -.35, .33], .05, 'yz', top, mat(0, .36, -1.75)));
  g.push(fin([.35, 0, -.05, .1, -.75, 1.35, -1.1, 1.5, -.72, .55, -.42, .05, -.62, -.4, -.85, -.95, -.6, -.92, -.1, -.35, .3, -.12], .07, 'yz', top, mat(0, .12, -2.95)));
  for (const s of [-1, 1]) {
    g.push(fin([0, .45, 0, -.35, s * 1.05, -.78, s * 1.75, -1.05, s * 1.5, -.55, s * .7, .1], .09, 'xz', top, mat(s * .62, -.38, .62, 0, 0, -s * .38)));
    g.push(fin([0, .3, 0, -.25, s * .5, -.3, s * .42, 0], .16, 'xz', petal, mat(s * .66, -.4, .66, 0, 0, -s * .38)));
    g.push(fin([0, .2, 0, -.2, s * .5, -.42, s * .3, 0], .05, 'xz', top, mat(s * .28, -.24, -1.55, 0, 0, -s * .5)));
    g.push(ball(.031, BLACK, mat(s * .16, .105, 2.88, 0, 0, 0, 1, .55, 1), 8));
  }
  // Flat aviators. The rear edge of the straight bridge clears the highest
  // point of the snout under it. Short angled stays join it to the rims.
  const brass = '#efbc49';
  const barZ = 2.22;
  let crest = 0;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getZ(i) - barZ) < .06) crest = Math.max(crest, p.getY(i));
  }
  const barY = crest + .027;
  g.push(box(.89, .039, .05, brass, mat(0, barY, barZ)));
  for (const side of [-1, 1]) {
    const frame = mat(side * .62, .31, 2.12, 0, -side * .42, side * .24);
    const outline = [-.26, .14, .24, .16, .22, -.09, .03, -.25, -.21, -.15];
    g.push(fin(outline, .026, 'yz', brass, frame));
    const inset = frame.clone().multiply(mat(side * .027, 0, 0));
    g.push(fin(outline.map(v => v * .89), .012, 'yz', '#101a28', inset));
    const link = (a, b) => g.push(paint(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .021, 8), brass));
    link(V(side * .43, barY, barZ), V(0, .15, .14).applyMatrix4(frame));
    link(V(0, .12, -.25).applyMatrix4(frame), V(side * .79, .39, 1.23));
  }
  g.push(paint(new THREE.TorusGeometry(.93, .06, 6, 30), '#ffd23d', mat(0, -.03, 1.2, .16, 0, 0, .93, .93, 1)));
  g.push(cyl(.2, .2, .07, 14, '#ffd23d', mat(0, -.96, 1.33, 1.75))); g.push(cyl(.12, .12, .1, 3, '#fff3b0', mat(0, -.98, 1.34, 1.75)));
  g.push(paint(new THREE.SphereGeometry(1, 16, 8), gum, mat(0, -.13, 2.02, 0, 0, 0, .52, .2, .62)));
  for (let i = 0; i <= 14; i++) { const a = (i / 14 - .5) * 2.7; g.push(cyl(0, .055, .19, 4, WHITE, mat(Math.sin(a) * .5, -.24, 1.98 + Math.cos(a) * .6, Math.PI))); }
  const mesh = merge(g), uv = new THREE.BufferAttribute(new Float32Array(mesh.attributes.position.count * 2), 2);
  // Unwrap each body triangle across the belly seam, keeping every other
  // triangle at (0,0). The pattern follows the swimming deformation.
  for (let i = 0; i < p.count; i += 3) {
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (z < -1.15 || z > 1.12) continue;
    const u = j => Math.atan2(p.getX(j), p.getY(j)) / TAU;
    for (let j = i; j < i + 3; j++) uv.setXY(j, u(j) + Math.round(u(i) - u(j)), .5 + (p.getZ(j) + .015) * .32);
  }
  mesh.setAttribute('uv', uv);
  return mesh;
}
function sharkJaw() {
  const g = [paint(new THREE.SphereGeometry(1, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), '#eef3f1', mat(0, 0, .42, 0, 0, 0, .52, .26, .72)), cyl(1, 1, .03, 18, '#8d2c40', mat(0, 0, .42, 0, 0, 0, .5, 1, .7)), paint(new THREE.SphereGeometry(1, 10, 6), '#ff7d8e', mat(0, .03, .45, 0, 0, 0, .24, .07, .45))];
  for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * 2.7; g.push(cyl(0, .05, .17, 4, WHITE, mat(Math.sin(a) * .46, .07, .4 + Math.cos(a) * .64))); }
  return merge(g);
}
const HEROES = {
  shark: { name: 'Vinnie "The Fin" Mako', make() { const g = new THREE.Group(), m = bodyMat(0), b = new THREE.Mesh(sharkGeo(), m), j = new THREE.Mesh(sharkJaw(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.map = holidayPrint(); j.position.set(0, -.3, 1.58); g.add(b, j); g.traverse(o => o.frustumCulled = false); return { group: g, uB: m.uB.value, jaw: j }; } },
};

// Sweep a continuous taper along a swimming limb or lock of hair.
function taper(points, start, end, color, steps = 12, sides = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map(q => V(...q)));
  const tube = new THREE.TubeGeometry(curve, steps, 1, sides), p = tube.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, centre = curve.getPointAt(t), radius = lerp(start, end, t);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const v = V().fromBufferAttribute(p, k).lerp(centre, 1 - radius);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  return paint(tube, color);
}

// A swept, cambered tail blade. Rays radiate from the peduncle to the edge.
function fluke(side, tint) {
  const points = [], colors = [], indices = [];
  const n = 22, rows = 6;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / rows;
    const x = .98 * u;
    const y = -.1 + .18 * u * u - .09 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
    const leading = -2.16 - .98 * u ** 1.7;
    const chord = .42 * (1 - u) + .38 * Math.sin(Math.PI * u) + .018;
    const z = leading - chord * v;
    points.push(side * x, y, z);
    const shade = tint.clone().multiplyScalar(.58 + .32 * v + (i % 2 ? .08 : 0)).lerp(WHITE, .32 * v ** 4);
    colors.push(shade.r,shade.g,shade.b);
    if (j && i) {
      const a = j * (n + 1) + i, b = a - n - 1;
      indices.push(b-1,b,a, b-1,a,a-1);
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  surface.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  surface.setIndex(indices); surface.computeVertexNormals();
  const upper = surface.toNonIndexed();
  surface.setIndex(indices.reverse()); surface.computeVertexNormals();
  const lower = surface.toNonIndexed();
  lower.translate(0,-.002,0);
  return merge([upper,lower]);
}

// Ray-supported fins. Each rib curves aft and the membrane dips between
// adjacent spines. Offset the two faces so welding preserves both normals.
function merFan(g, count, root, tip, palette) {
  const {base, web, edge} = palette;
  const ribs = Array.from({length:count},(_,i)=>{
    const u=i/(count-1), a=V(...root(u)), b=V(...tip(u));
    const mid=a.clone().lerp(b,.52);
    mid.z+=a.distanceTo(b)*.065;
    g.push(taper([a.toArray(),mid.toArray(),b.toArray()],.011,.001,edge,9,5));
    return new THREE.CatmullRomCurve3([a,mid,b]);
  });
  const points=[], colors=[], indices=[], cols=(count-1)*4;
  for(let j=0;j<=8;j++) for(let i=0;i<=cols;i++){
    const k=Math.min(count-2,Math.floor(i/4)), u=i/4-k;
    const v=j/8, wave=Math.sin(u*Math.PI), t=v*(.94-.14*wave);
    const p=ribs[k].getPoint(t).lerp(ribs[k+1].getPoint(t),u);
    p.z-=.018*wave*t;
    points.push(...p.toArray());
    const band=palette.name==='Lionfish'?.42*smooth(.5,.95,Math.cos(t*24+u)):.045;
    const c=base.clone().lerp(web,t).lerp(edge,band+.33*v**6).multiplyScalar(.67+.33*wave);
    colors.push(...c.toArray());
    const a=points.length/3-1,b=a-cols-1;
    if(i&&j) indices.push(b-1,b,a,b-1,a,a-1);
  }
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  surface.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  g.push(surface.toNonIndexed());
  surface.setIndex(indices.reverse());
  surface.computeVertexNormals();
  g.push(surface.toNonIndexed().translate(0,0,-.001));
}

// All head fittings share the same deformation as the underlying skull.
// Positive z is forward. The waist stays fixed where the tail meets it.
function reefShape(xyz, reef) {
  const bull=reef.name==='Sunfin', veil=reef.name==='Moonveil';
  for(let i=0;i<xyz.length;i+=3){
    const x=xyz[i], y=xyz[i+1], z=xyz[i+2], u=Math.abs(x);
    const head=smooth(.68,.83,y)*smooth(.82,1.09,z)*smooth(.38,.18,u);
    const jaw=head*smooth(.954,.8,y), nose=head*smooth(.035,.006,u)*smooth(1.39,1.45,z);
    const eye=head*Math.exp(-(((u-.058)/.044)**2+((y-.946)/.038)**2));
    const build=smooth(.1,.58,z)*smooth(.85,.58,y);
    xyz[i]=x*(1+build*(bull?.24:veil?-.12:0)+head*(bull?.19:.03)+jaw*(bull?.11:-.23)+eye*.13);
    xyz[i+1]=y+(y-.947)*(.29*eye+head*(bull?-.1:veil?.14:0))
      +smooth(.18,1.16,z)*(bull?-.23:veil?.14:.045);
    xyz[i+2]=z-.019*nose+head*(bull?.22:veil?-.08:0)*(z-1.23)
      -smooth(.35,1.2,z)*(veil?.22:0);
  }
}

function reefHead(g, reef) {
  const {base,skin,edge,name,id}=reef;
  const bull=name==='Sunfin', veil=name==='Moonveil';
  const armor=base.clone().lerp(skin,.26);
  // The cranial shield follows the brow and flares back into the crest.
  const crest=bull?1.085:veil?1.23:1.164;
  g.push(solidLoft([[veil?.43:.76,.009,.014,crest-.045],[.967,.102,.071,crest],
    [1.16,.15,.104,1.083],[1.289,.135,.094,1.054],[1.365,.079,.058,1.024],
    [1.398,.032,.028,1.001],[1.41,.004,.003,.965]],42,32,(z,a,x,y)=>{
      const rib=Math.cos(138*x+z*7);
      return armor.clone().lerp(skin,.28+.18*rib).lerp(edge,.38*smooth(.89,1,rib));
    }));
  for(let j=-3;j<=3;j++){
    const u=Math.abs(j)/3;
    g.push(taper([[j*.021,1.017,1.365],[j*.031,1.135-.049*u,1.26],
      [j*.037,1.181-.052*u,1.127],[j*.044,crest+.057-.049*u,.976],
      [j*.053,crest-.03+.07*Math.sin(j*4),veil?.32:.685]],
      bull?.023:.014,.001,j%2?base:armor,18,6));
  }
  for(const s of [-1,1]){
    const x=s*(id===2?.055:.0565);
    g.push(ball(.029,'#081821',mat(x,.947,1.38),18),
      ball(.013,edge,mat(x,.947,1.405,0,0,0,1,1,.36),16),
      ball(.008,BLACK,mat(x,.947,1.409,0,0,0,veil?1:.48,1.12,.29),12),
      ball(.0025,WHITE,mat(x-.004,.952,1.412),7));
    for(const part of g.slice(-4)) part.userData.eye=true;
    const brow=MER_MESH.models[id][2];
    g.push(taper(s<0?brow.slice(0,10):brow.slice(10),bull?.019:.009,.003,armor,13,7));
    // Overlapping gill plates taper into the sides of the throat.
    for(let i=0;i<4;i++){
      const y=.972-.038*i;
      g.push(ball(1,i%2?armor:base,mat(s*.127,y,1.231,.39,0,s*.26,.033,.034,.123),14),
        taper([[s*.085,y,1.346],[s*.126,y+.012,1.307],[s*.154,y+.034,1.19]],
          .002,.007,skin,8,5));
    }
    if(bull){
      // Paired brow horns, a wedge-shaped casque and a row of scutes.
      g.push(taper([[s*.081,.992,1.327],[s*.146,1.073,1.19],[s*.22,1.14,.97],
        [s*.27,1.175,.68]],.065,.002,armor,19,10));
      merFan(g,4,u=>[s*.145,.98-u*.12,1.235],u=>[s*(.32-.1*u),1.02-.25*u,.73+.18*u],reef);
    }else if(veil){
      // A pair of sensory filaments and long folded, ray-like wings.
      const feeler=taper([[s*.111,1,1.283],[s*.237,1.26,1.14],[s*.36,1.39,.63],
        [s*.42,1.13,-.16],[s*.58,.76,-1.1],[s*.48,.86,-1.69]],.016,.002,edge,38,6);
      feeler.userData.hair=true;
      g.push(feeler);
      merFan(g,9,u=>[s*.126,1.022-.16*u,1.254],
        u=>[s*(.23+.23*Math.sin(Math.PI*u)),1.28-.64*u,.71-.89*(1-u)],reef);
      merFan(g,13,u=>[s*(.19-.075*u),.57-.61*u,.94-2.1*u],
        u=>[s*(.38+1.03*Math.sin(Math.PI*u)**.72),.52-.84*u+.26*Math.sin(7*u),.78-2.76*u],reef);
    }else{
      // Long leading spines rise above the shorter webbed cheek fans.
      merFan(g,10,u=>[s*.136,1.022-.167*u,1.249],
        u=>[s*(.19+.295*Math.sin(2.9*u)),1.26-.63*u,.922+.19*u],reef);
      for(let j=0;j<9;j++){
        const u=j/8, x=.039+.104*u;
        g.push(taper([[s*x,1.061-.09*u,1.32],[s*x*1.65,1.246-.18*u,1.145],
          [s*(.14+.49*u),1.39-.41*u+.064*Math.sin(7*j),.56+.23*Math.sin(4*j)]],
          .028,.001,j%2?edge:base,17,6));
      }
      merFan(g,10,u=>[s*(.16+.044*u),.5-.36*u,.91-.63*u],
        u=>[s*(.53+.4*Math.sin(3*u)),.84-.69*u,.31-1.31*u],reef);
    }
  }
}

function reefTail(g, reef){
  const {name,base,skin,edge}=reef;
  const bull=name==='Sunfin', veil=name==='Moonveil';
  const path=bull ? [[-2.23,.061,.123],[-1.65,.14,.21],[-1,.242,.284],[-.43,.32,.29]]
    : veil ? [[-3.81,.01,.016],[-3.12,.058,.079],[-2.35,.088,.119],[-1.56,.128,.155],[-.75,.182,.214]]
    : [[-2.16,.051,.066],[-1.66,.091,.121],[-1.15,.177,.217],[-.55,.255,.261]];
  path.push([-.15,.295,.232],[.13,.269,.188,.046],[.29,.202,.115,.124]);
  const trunk=solidLoft(path,82,40,(z,a,x,y)=>{
    const bars=Math.cos(z*(bull?8:14)+2.4*Math.sin(a*3+z));
    const spots=noise(17*z,12*a);
    return base.clone().lerp(skin,.19+.24*spots+.28*smooth(1.37,2.83,a))
      .lerp(edge,veil?.75*smooth(.82,.98,spots):smooth(.56,.99,bars)*(bull?.19:.61));
  });
  trunk.userData.tail=true;
  g.push(trunk);
  if(bull){
    merFan(g,12,u=>[0,.19,-.16-1.12*u],u=>[0,.29+.55*Math.sin(Math.PI*u)**2,-.26-1.21*u],reef);
    for(const s of [-1,1]){
      merFan(g,10,u=>[0,s*(.14-.11*u),-1.99-.23*u],
        u=>[.036*Math.sin(u*3),s*(1-u)*(s>0?1.01:.64),-2.51-.66*(1-u)**3],reef);
      merFan(g,6,u=>[s*.235,0,-.21-.63*u],u=>[s*(.74-.49*u),-.27+.22*u,-1.22+.26*u],reef);
    }
  }else if(veil){
    for(const s of [-1,1]) merFan(g,25,u=>[0,s*(.13-.12*u),-1.1-2.62*u],
      u=>[s*.17*Math.sin(7*u),s*(.19+.21*Math.sin(u*10)**2)*(1-u**4),-1.29-2.76*u],reef);
  }else{
    for(const s of [-1,1]){
      merFan(g,12,u=>[s*.05,.03,-1.91-.22*u],
        u=>[s*(.03+.87*(1-u)**.76),.49-.93*u+.17*Math.sin(7*u),-2.67-.91*(1-u)**4],reef);
      merFan(g,8,u=>[s*.17,0,-.42-.78*u],u=>[s*(.57-.34*u),.35-.68*u,-1.76+.32*u],reef);
    }
  }
}

const REEF_FOLK = [
  {name:'Sunfin',id:3,base:'#142f38',skin:'#619d99',web:'#985331',edge:'#e0b470',swim:'drive'},
  {name:'Lionfish',id:2,base:'#632736',skin:'#e5b194',web:'#952f28',edge:'#f5d6ad',swim:'fan'},
  {name:'Moonveil',id:1,base:'#202541',skin:'#7789aa',web:'#267470',edge:'#95dbcc',swim:'glide'}
];

// Use the same topology for six posed swimmers. Keep the baked mesh indexed
// when attaching the procedural fins, hair and equipment.
function merBody(id, details, reef, bag=false) {
  const bytes = str => Uint8Array.from(atob(str), ch => ch.charCodeAt(0));
  const [positions, shades, , pattern] = MER_MESH.models[id];
  const p = new Int16Array(bytes(positions).buffer), rgba = bytes(shades);
  if(reef){
    const pose=new Int16Array(bytes(MER_MESH.strokes[reef.name]).buffer);
    for(let i=0;i<pose.length;i+=4) p.set(pose.subarray(i+1,i+4),3*pose[i]);
  }
  const tex = new Int16Array(bytes(pattern).buffer);
  const xyz = Array.from(p, v => v/12000), rgb = [], motion = [], scales = Array.from(tex,v=>v/4096);
  const c = new THREE.Color();
  for (let i=0; i<p.length/3; i++) {
    c.setRGB(rgba[i*4]/255,rgba[i*4+1]/255,rgba[i*4+2]/255,THREE.SRGBColorSpace).toArray(rgb,i*3);
    if (reef) {
      const x=xyz[i*3], y=xyz[i*3+1], z=xyz[i*3+2];
      const u=Math.abs(x), face=smooth(.69,.82,y);
      const stripe=smooth(.61,.989,Math.cos(28*y+13*z+3*Math.sin(16*x)));
      const socket=Math.exp(-(((u-.058)/.064)**2+((y-.95)/.033)**2))*smooth(1.34,1.4,z);
      const mottling=noise(78*u+18*z,68*y);
      const cheek=face*smooth(.054,.12,u)*smooth(1.22,1.35,z);
      const shade=.23+.46*smooth(.012,.5,c.r)+.24*mottling-.45*socket
        -(id===2?.56:.26)*stripe*(1-.57*face+.67*cheek);
      c.copy(reef.base).lerp(reef.skin,clamp(shade,0,1)).lerp(reef.edge,.45*smooth(.81,.96,mottling));
      c.toArray(rgb,i*3);
    }
    motion.push(id===5 ? 0 : rgba[i*4+3]/255);
  }
  // Keep the anatomical coordinates from before species-specific reshaping.
  // The same eyelid, jaw and skin masks then fit all three skull shapes.
  const anatomy=[], joints=Array.from(bytes(MER_MESH.arms));
  for(let i=0;i<p.length/3;i++){
    const x=xyz[3*i], y=xyz[3*i+1], z=xyz[3*i+2];
    anatomy.push(x,y,z,id===5 && y<.74 ? 0 : 1);
    // Lock the gun grip and the hand carrying a satchel to their props.
    if(id===5 || (bag && x>0)) joints[2*i]=joints[2*i+1]=0;
  }
  const faces = Array.from(new Uint16Array(bytes(MER_MESH.indices).buffer));
  for (const part of details) {
    const {position,color} = part.attributes;
    const seen = new Map();
    for (let i=0; i<position.count; i++) {
      const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
      const key = (Math.round(x*20000)*200000+Math.round(y*20000))*200000+Math.round(z*20000);
      if (!seen.has(key)) {
        seen.set(key,motion.length);
        xyz.push(x,y,z);
        anatomy.push(x,y,z,part.userData.eye ? -1 : 0);
        joints.push(0,0);
        rgb.push(color.getX(i),color.getY(i),color.getZ(i));
        motion.push(part.userData.hair ? -smooth(1.12,-.45,z) : 0);
        if (part.userData.tail) scales.push(Math.atan2(x,y+.06), z*.85,1);
        else if (part.userData.hair) scales.push(x,y,-1);
        else scales.push(0,0,0);
      }
      faces.push(seen.get(key));
    }
  }
  if(reef) reefShape(xyz,reef);
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  mesh.setAttribute('anatomy',new THREE.Float32BufferAttribute(anatomy,4));
  mesh.setAttribute('armWeights',new THREE.Uint8BufferAttribute(joints,2,true));
  mesh.setAttribute('stroke',new THREE.Float32BufferAttribute(motion,1));
  mesh.setAttribute('scales',new THREE.Float32BufferAttribute(scales,3));
  mesh.setIndex(faces); mesh.computeVertexNormals();
  return mesh.scale(1.25,1.25,1.25);
}

// Sweep a continuous hairline over the skull and into the trailing locks.
// Longitudinal variation breaks up the highlights without alpha sorting.
function merHair(g, id, hair) {
  const segments = 104, rows = 17, xyz = [], rgb = [], ix = [];
  for (let i=0; i<segments; i++) {
    const u = i / segments * TAU, front = Math.cos(u);
    const noise = hash2(i, id);
    const start = .49 + .47 * smooth(1,.34,front) + .39 * smooth(.48,.32,front)
      + .62 * smooth(.22,-.12,front) + .6 * smooth(-.12,-1,front) + .019 * noise;
    for (let j=0; j<=rows; j++) {
      const v = j / rows, a = lerp(start,Math.PI,v);
      const turn = u + .24*Math.sin(a-start) + .035*Math.sin(3*a+u*4)*v;
      const r = Math.sin(a) * (1+.073*Math.sin(9*u+2*v)*v+.028*noise);
      xyz.push(.166*r*Math.sin(turn), .953+.235*r*Math.cos(turn), 1.229+.235*Math.cos(a) - .044*(1-smooth(0,.115,v))*Math.max(front,0));
      const tint = hair.clone().multiplyScalar((.62+.82*noise)*(.57+.55*Math.sin(Math.PI*v)));
      rgb.push(tint.r,tint.g,tint.b);
      if (j) {
        const k = i*(rows+1)+j, l = ((i+1)%segments)*(rows+1)+j;
        ix.push(k-1,k,l, k-1,l,l-1);
      }
    }
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  cap.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  cap.setIndex(ix.reverse()); cap.computeVertexNormals(); g.push(cap.toNonIndexed());
  if (id>=3) return;
  const first = g.length;
  // Flatten the locks into layered ribbons. Offset the centres, widths and
  // tips along the flow so there is no single abrupt end to the silhouette.
  for (let i=0; i<42; i++) {
    const angle = i*2.4, radius = Math.sqrt((i+.5)/42);
    const x=.13*radius*Math.sin(angle), h=.137*radius*Math.cos(angle);
    const phase=hash2(i,1)*TAU, length=(id===1?.86:1.55)+.58*hash2(i,8);
    const curve = new THREE.CatmullRomCurve3(Array.from({length:13},(_,j)=>{
      const t=j/12, w=Math.sin(t*7+phase);
      const drift=.054*Math.sin(t*8) + t*.105*Math.sin(phase+4*t);
      return V(x+drift, .972+h+.053*Math.sin(7*t)+t*(.11*w-.057), 1.185-length*t);
    }));
    const strands = 8, steps = 29;
    const shape = new THREE.TubeGeometry(curve, steps, 1, strands);
    const p = shape.attributes.position;
    for(let j=0; j<=steps; j++){
      const t=j/steps, middle=curve.getPointAt(t), width=(.038+.018*hash2(i,41))*(1-t*t);
      const roll=angle+.65*Math.sin(t*4+phase);
      for(let k=0; k<=strands; k++){
        const a=TAU*k/strands, r=width*Math.cos(a), b=width*.39*Math.sin(a);
        p.setXYZ(j*(strands+1)+k,middle.x+r*Math.cos(roll)-b*Math.sin(roll),
          middle.y+r*Math.sin(roll)+b*Math.cos(roll),middle.z);
      }
    }

    const shade=hair.clone().multiplyScalar(.64+.57*hash2(i,9));
    g.push(paint(shape,shade));
  }
  for (const s of [-1,1]) for (let i=0; i<6; i++) {
    const h=.009*i;
    const path=[[s*.073,1.068,1.331],[s*.11,1.084+h*.58,1.30],
      [s*(.151+h*.56),1+h,1.246],[s*.164,.965+h,1.148],
      [s*(.136+h),.973+h,.972],[s*.128,.945+h,.72],[s*.135,.866+h,.27+i*.05]];
    g.push(taper(path,.009,.0003,hair.clone().multiplyScalar(.64+i*.09),28,5));
  }
  for (const m of g.slice(first)) m.userData.hair = true;
}

function merHead(g, id, silver) {
  const long = id < 3, hr = silver ? col('#acaea9') : col(['#793622','#21151a','#956839','#35261d','#645b51','#251d19'][id]);
  const brow = MER_MESH.models[id][2];
  const eyeX = id===2 ? .055 : .0565;
  for (const s of [-1,1]) {
    const x = s*eyeX;
    g.push(ball(.029,'#b9aca0',mat(x,.947,1.38),16),
      ball(.0115,id===0?'#436058':'#4b3429',mat(x,.947,1.407,0,0,0,1,1,.25),12),
      ball(.005,BLACK,mat(x,.947,1.4095,0,0,0,1,1,.34),9),
      ball(.0016,WHITE,mat(x-.003,.95,1.411),6));
    for(const part of g.slice(-4)) part.userData.eye=true;
    const arc = s<0 ? brow.slice(0,10) : brow.slice(10);
    g.push(taper(arc,long?.0045:.006,.0007,hr.clone().multiplyScalar(.39),13,5));
    if (long) g.push(paint(new THREE.TorusGeometry(.016,.0028,5,14),'#b79a5c',mat(s*.148,.887,1.257,0,s*1.1)));
  }
  merHair(g,id,hr);
}

// Weld distant swimmers into 9 cm cells. Keep the same attributes so both
// batches can share a material and animation clock.
function distantSwimmer(mesh) {
  const g = new THREE.BufferGeometry(), grid = new Map(), ids = [], samples = [], faces = [];
  const p = mesh.attributes.position;
  for (let i=0; i<p.count; i++) {
    const key = Math.round(p.getX(i)*11)*65536+Math.round(p.getY(i)*11)*256+Math.round(p.getZ(i)*11);
    if (!grid.has(key)) { grid.set(key,samples.length); samples.push(i); }
    ids.push(grid.get(key));
  }
  const ix = mesh.index.array;
  for (let i=0; i<ix.length; i+=3) {
    const a=ids[ix[i]], b=ids[ix[i+1]], c=ids[ix[i+2]];
    if (a!==b && b!==c && c!==a) faces.push(a,b,c);
  }
  for (const [name,attr] of Object.entries(mesh.attributes)) {
    const out = new THREE.BufferAttribute(new attr.array.constructor(samples.length*attr.itemSize),attr.itemSize,attr.normalized);
    samples.forEach((src,i)=>out.copyAt(i,attr,src));
    g.setAttribute(name,out);
  }
  g.setIndex(faces);
  return g;
}

function merGeo({id, tail, cop, hat, silver, species}) {
  const reef=species && { ...species, base:col(species.base), skin:col(species.skin), web:col(species.web), edge:col(species.edge) };
  if(reef){
    const parts=[];
    reefTail(parts,reef);
    reefHead(parts,reef);
    return merBody(id,parts,reef);
  }
  const tl = col(tail).lerp(col('#173b40'),.42), g = [];
  g.push(solidLoft([[-2.32,.05,.056,-.1],[-1.68,.118,.121,-.08],[-.87,.216,.204,-.04],
    [-.18,.299,.235,0],[.13,.269,.188,.046],[.29,.202,.115,.124]],54,32,(z,a) => {
    const scale = .76+.17*Math.cos(45*z+1.8*Math.cos(a*16));
    return tl.clone().multiplyScalar(scale).lerp(col('#aac4b5'),.54*smooth(1.4,2.75,a));
  }));
  g[0].userData.tail = true;
  for (const s of [-1,1]) g.push(fluke(s,tl),
    fin([0,0,s*.16,-.09,s*.24,-.34,s*.12,-.27,0,-.2],.009,'xz',tl,mat(s*.25,0,-.27,0,0,-s*.42)));
  merHead(g,id,silver);
  if (hat === 'bowler') {
    const felt = '#28232a';
    g.push(ball(1,felt,mat(0,1.11,1.227,-.09,0,0,.187,.148,.221),24),
      cyl(.19,.191,.043,28,'#51382e',mat(0,1.12,1.227,-.09,0,0,1,1,1.18)),
      cyl(.232,.234,.012,32,felt,mat(0,1.096,1.227,-.09,0,0,1,1,1.18)));
  }
  if (hat === 'crown') {
    // The diadem follows an oval cross-section of the skull.
    const point = (a, rise=0) => [.169*Math.sin(a),1.055+.024*Math.cos(a)+rise,1.222+.216*Math.cos(a)];
    const band = new THREE.CatmullRomCurve3(Array.from({length:32},(_,i)=>V(...point(TAU*i/32))),true);
    g.push(paint(new THREE.TubeGeometry(band,48,.008,7,true),'#d2a252'));
    for (let i=-3;i<=3;i++) {
      const a=i*.235, h=.079-.017*Math.abs(i);
      g.push(taper([point(a-.23),point(a-.06,h*.53),point(a,h)],.008,.002,'#efc981',6,5),
        taper([point(a+.23),point(a+.06,h*.53),point(a,h)],.008,.002,'#b98437',6,5),
        ball(.008,'#fff1c8',mat(...point(a,h)),7));
    }
    g.push(ball(.017,'#228885',mat(...point(0,.027),0,0,0,1,1.55,.63)));
  }
  if (hat === 'cans') { // a DJ's headphones
    const band = Array.from({length:13},(_,i)=>{ const a=(i/12-.5)*2.9; return [.192*Math.sin(a),.985+.178*Math.cos(a),1.2]; });
    g.push(taper(band,.013,.013,'#17181d',36,8));
    for (const s of [-1,1]) g.push(cyl(.056,.056,.05,24,'#17181d',mat(s*.168,.955,1.2,0,0,Math.PI/2)),
      cyl(.036,.036,.056,20,'#b9a06a',mat(s*.17,.955,1.2,0,0,Math.PI/2)));
  }
  if (hat === 'bag') g.push(box(.12,.3,.39,'#754124',mat(.58,-.185,1.615)),
    box(.13,.04,.392,'#ac7146',mat(.58,-.05,1.615)),
    taper([[.58,-.08,1.51],[.58,.038,1.61],[.58,-.08,1.735]],.012,.012,'#613721',8));
  if (cop) {
    g.push(cyl(.211,.175,.085,24,'#17233f',mat(0,1.139,1.213,-.12,0,0,1,1,1.18)),
      cyl(.18,.18,.04,24,'#111d27',mat(0,1.085,1.213,-.12,0,0,1,1,1.2)),
      ball(1,'#0b1020',mat(0,1.097,1.416,.13,0,0,.161,.012,.102),18),
      cyl(.029,.029,.018,8,'#d4a74a',mat(0,1.152,1.452,1.44)));
    g.push(cyl(.05, .06, 1.7, 7, '#59636d', mat(0, .33, 2.05, Math.PI / 2))); g.push(box(.1, .24, .5, '#5a3a24', mat(0, .25, 1.45))); g.push(cyl(0, .1, .3, 4, '#dfe9ee', mat(0, .33, 3.02, Math.PI / 2))); g.push(cyl(.11, .11, .16, 8, '#ffb52e', mat(0, .42, 1.8, 0, 0, Math.PI / 2))); }
  return merBody(id,g,reef,hat==='bag');
}
// The copper sailback is a grazing marine reptile. Four hydrofoils
// drive the stroke in pairs while its neck stays clear of the wake.
function sailbackGeo() {
  const blue=col('#367aaa'), cream=col('#ffebc9'), shell=col('#94715c');
  const hide=(z,a,x,y)=>{
    const spots=noise(2*x+z,2.6*y-z);
    return blue.clone().lerp(col('#163c58'),.75*smooth(.68,.81,spots))
      .lerp(cream,.92*smooth(1.58,2.19,a)).multiplyScalar(.77+.47*noise(x*4,z*6));
  };
  const g=[solidLoft([[-8,.06,.08,.23],[-6,.94,.68],[-4,2.51,1.74],
    [-1,3.13,2.24],[1,3,2.17],[3,2.04,1.88,.48],[4.3,1.46,1.65,1.66],
    [5.1,1.15,1.79,3.38],[5.54,.96,1.86,5.1],[6.15,1.01,1.16,6.53],
    [7,1.35,1.39,6.98],[7.96,1.31,1.15,6.89],[8.9,.93,.68,6.65],
    [9.54,.52,.33,6.51],[9.72,.05,.06,6.47]],125,56,hide)];
  // Domed mantle with a scalloped edge and mineral accretions.
  const mantle=(x,y,z)=>shell.clone().lerp(cream,.12+.42*noise(x*2,z*2));
  g.push(ball(1,mantle,mat(0,1.45,-1.24,0,0,0,3.11,1.69,4.43),48));
  for(const [r,h,c] of [[.23,0,'#d2ac86'],[.052,.24,'#684638']]){
    const edge=[];
    for(let j=0;j<=64;j++){
      const a=j*TAU/64;
      edge.push([3.05*Math.cos(a),1.32+h+.22*Math.cos(6*a),4.38*Math.sin(a)-1.24]);
    }
    g.push(taper(edge,r,r,c,100,9));
  }
  for(const [x,z,h] of [[0,1.26,1.17],[0,-1.34,1.49],[0,-3.86,1.1],
    ...[-1,1].flatMap(s=>[[s*1.91,.19,1],[s*2.06,-2.62,.93],[s*1.5,-4.45,.58]])]){
    const y=1.45+1.69*Math.sqrt(1-(x/3.11)**2-((z+1.24)/4.43)**2);
    g.push(solidLoft([[-.36,.8,.8],[.14,.49,.49],[h,.25,.25],[h+.08,.02,.02]],16,16,
      (v,a)=>shell.clone().lerp(cream,.26+.33*v+.12*Math.cos(7*a))).rotateX(-1.82).rotateZ(-x*.2).translate(x,y,z));
  }
  g.push(taper([[0,7.65,8.14],[0,8.11,8.29],[0,8.67,8.54]],.34,.028,blue,16,12));
  for(const s of [-1,1]){
    for(const rear of [true,false]){
      const blade=solidLoft([[0,.73,.34],[1.84,1.12,.37],[3.7,.81,.25],[5.38,.32,.1],[6,.014,.02]],28,16,hide);
      blade.rotateY(s*2.14).rotateZ(-s*.21);
      blade.scale(rear?.81:1,1,1).translate(s*1.82,-.38,rear?-3.24:1.66);
      g.push(blade);
    }
    const spiral=[];
    for(let i=0;i<=38;i++){
      const a=i*.273,r=.8-.019*i;
      spiral.push([s*(1.25+.48*i/38),7.63+r*Math.cos(a),6.57+r*Math.sin(a)]);
    }
    g.push(ball(1,'#214e72',mat(s*1.19,7.62,6.61,0,0,0,.54,.83,.83),28),
      taper(spiral,.277,.084,'#518bad',50,12),
      ball(1,'#214258',mat(s*1.2,7.02,8.04,0,-s*.43,0,.15,.32,.44),28),
      ball(1,'#100f15',mat(s*1.29,7.04,8.11,0,-s*.43,0,.13,.22,.28),24),
      ball(.051,cream,mat(s*1.419,7.13,8.17)),
      taper([[s*1.19,7.16,7.59],[s*1.23,7.39,8],[s*1.02,7.23,8.58]],.098,.056,blue),
      ball(.08,'#14334a',mat(s*.446,6.75,9.39)),
      taper([[s*1.25,6.63,8.04],[s*1.09,6.4,8.5],[s*.83,6.39,9.1],[s*.49,6.41,9.57],[0,6.43,9.72]],.039,.021,'#20232c'));
  }
  return merge(g);
}

function sailbackMesh(){
  const m=new THREE.MeshLambertMaterial({vertexColors:true});
  m.clock={value:0};
  m.onBeforeCompile=shader=>{
    shader.uniforms.sailTime=m.clock;
    shader.vertexShader='uniform float sailTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float paddle=max(0.,abs(position.x)-2.36);
      paddle*=1.-smoothstep(.25,.8,position.y);
      float phase=sailTime*1.6+step(position.z,-3.)*1.2;
      transformed.y+=paddle*.42*sin(phase);
      transformed.z+=paddle*.25*cos(phase);
      transformed.x+=smoothstep(5.,12.,-position.z)*1.22*sin(sailTime+position.z*.56);
      transformed.y+=smoothstep(1.,6.,position.y)*.34*sin(sailTime*.75);`);
  };
  const mesh=new THREE.Mesh(sailbackGeo(),m);
  mesh.geometry.boundingSphere.radius+=3;
  mesh.name='Copper Sailback';
  return mesh;
}

function octopusGeo() {
  const skin=(x,y,z)=>col('#78352c').lerp(col('#da9561'),.61*noise(8*x+z,8*y)+.21*noise(x*36,y*36)).lerp(col('#ffce9d'),.38*smooth(.24,-.42,y));
  const g=[ball(.63,skin,mat(0,.49,-.23,-.86,0,0,1,1.52,1),32),
    ball(.54,skin,mat(0,.14,.32,0,0,0,1.1,.87,1),24)];
  for (let i = 0; i < 8; i++) {
    const a = TAU * i / 8, curl = i % 2 ? .44 : -.36;
    const path = Array.from({length: 9}, (_, j) => {
      const t = j / 8, r = .35 + .95 * Math.sin(t * 2);
      return [r * Math.cos(a + t * curl), -.1 + .63 * r * Math.sin(a + t * curl) - .45 * Math.sin(t * 3),
        .32 - (2.05 + .22 * Math.cos(3 * a)) * t + .12 * Math.sin(8 * t)];
    });
    g.push(taper(path, .19, .012, skin, 24, 9));
    for (let j = 1; j <= 6; j++) {
      const [x,y,z] = path[j], r = .18 - j * .021;
      for (const side of [-1,1]) g.push(paint(new THREE.TorusGeometry(.32*r,.13*r,4,7),'#edb583',mat(x+side*r*.4,y-.85*r,z,1.57)));
    }
  }
  for (const s of [-1,1]) {
    g.push(ball(.158, skin, mat(s * .415, .35, .62)),
      ball(.114, '#dfb15e', mat(s * .446, .356, .687)),
      ball(.088, BLACK, mat(s * .488, .36, .789, 0, s * .4, 0, 1, .31, .32)));
  }
  for(let i=0;i<48;i++){
    const a=i*2.4, y=.12+.86*hash2(i,32), r=Math.sqrt(1-y*y);
    const v=V(.63*r*Math.sin(a),.956*y,.63*r*Math.cos(a)).applyAxisAngle(V(1,0,0),-.86);
    g.push(ball(.024+.035*hash2(i,3),skin,mat(v.x,.49+v.y,v.z-.23),6));
  }
  return merge(g);
}

function seahorseGeo() {
  const c = '#ce8536', d = '#99522c';
  const path = [[0, 1.05, .17], [0, .84, -.18], [0, .4, 0], [0, -.13, -.08]];
  for (let i = 0; i <= 16; i++) {
    const a = i * .365, r = .55 - i * .028;
    path.push([0, -.68 - r * Math.sin(a), .29 - r * Math.cos(a)]);
  }
  const g = [taper(path, .218, .009, c, 48, 10),
    ball(.365, '#e7a448', mat(0, .26, .04, 0, 0, 0, .66, 1.36, .94)),
    ball(.285, c, mat(0, 1.04, .12, .25, 0, 0, .79, 1, 1.2)),
    cyl(.059, .12, .53, 10, c, mat(0, .91, .55, 1.88)),
    cyl(.075, .074, .055, 10, d, mat(0, .83, .806, 1.88)),
    fin([0, -.35, -.24, -.18, -.27, .18, .06, .31], .018, 'yz', '#d19a59', mat(0, .34, -.27))];
  for (const s of [-1,1]) {
    g.push(ball(.075, '#f3cc78', mat(s * .18, 1.08, .28)), ball(.046, BLACK, mat(s * .22, 1.08, .31)));
    for (let i = 0; i < 7; i++) g.push(ball(.031, '#ffe2a0', mat(s * .22, .54 - i * .08, .09 + .05 * Math.sin(i)), 6));
  }
  for (let i = 0; i < 5; i++) g.push(cyl(0, .07, .23, 6, d, mat(0, 1.33 - i * .106, .01 - i * .083, -.48 - i * .24)));
  return merge(g);
}

const CITIZENS = [
  { say: 'mermaid', mode: 1, make: () => merGeo({ id: 0, tail: '#17a58c' }) },
  { say: 'mermaid', mode: 1, make: () => merGeo({ id: 1, tail: '#ff7a59', hat: 'crown' }) },
  { say: 'mermaid', mode: 1, make: () => merGeo({ id: 2, tail: '#5a6bff' }) },
  { say: 'merman', mode: 1, make: () => merGeo({ id: 3, tail: '#2f6fd0', hat: 'bowler' }) },
  { say: 'merman', mode: 1, make: () => merGeo({ id: 4, tail: '#7bc043', hat: 'bag' }) },
  { say: 'turtle', mode: 2, make() { const g = []; const sh = paint(new THREE.SphereGeometry(1, 48, 24), (x, y, z) => y < -.05 ? col('#e9d9a0') : col('#493c25').lerp(col('#907538'), .3 + .34 * y + .21 * Math.cos(16 * z + 2 * Math.cos(x * 10))), mat(0, 0, 0, 0, 0, 0, 1, .5, 1.25)); for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12;
    g.push(taper(Array.from({length: 5}, (_, j) => {
      const t = .56 + j * .25;
      return [Math.sin(t) * Math.cos(a), .51 * Math.cos(t), 1.25 * Math.sin(t) * Math.sin(a)];
    }), .012, .018, '#473b25', 6, 4));
  }
  for (const t of [.56, 1.07, 1.49]) g.push(paint(new THREE.TorusGeometry(Math.sin(t), .014, 4, 36), '#473b25', mat(0, .5 * Math.cos(t), 0, Math.PI / 2, 0, 0, 1, 1.25, 1)));
  g.push(sh, ball(.36, '#8fae5c', mat(0, .1, 1.5, 0, 0, 0, .9, .85, 1.2)), cyl(.18, .2, .5, 8, '#8fae5c', mat(0, .05, 1.2, 1.5))); for (const s of [-1, 1]) { g.push(fin([0, .3, s * .8, .08, s * 1.48, -.85, s * 1.25, -.81, s * .64, -.45, 0, -.2], .08, 'xz', '#7d9a50', mat(s * .7, 0, .7))); g.push(fin([0, .2, s * .7, -.4, s * .2, -.4], .07, 'xz', '#7d9a50', mat(s * .5, 0, -.9))); g.push(ball(.06, BLACK, mat(s * .25, .22, 1.72), 6));  } return merge(g); } },
  { say: 'octopus', mode: 0, make: octopusGeo },
  { say: 'seahorse', mode: 0, make: seahorseGeo },
  { say: 'commuter fish', mode: 0, make() { const o = col('#ff8a2a'), w = col('#fff6e8'), g = [solidLoft([[-1.3, .05, .16], [-.9, .16, .3], [-.2, .34, .62], [.4, .34, .58], [.85, .2, .32], [1.05, .06, .1]], 60, 20, (z, a) => {
    const band = Math.min(Math.abs(z - .43), Math.abs(z + .32 - .1 * Math.cos(a)), Math.abs(z + 1.04));
    return band < .105 ? w : band < .164 ? col('#352e2b') : o.clone().multiplyScalar(.61 + .39 * Math.sin(a));
  }), fin([0, 0, -.6, .55, -.45, 0, -.6, -.55], .05, 'yz', o, mat(0, 0, -1.2)), fin([-.5, 0, .4, 0, 0, .35, -.4, .3], .05, 'yz', o, mat(0, .55, 0)), cyl(.36, .36, .04, 12, '#2a2d38', mat(0, .56, .5, .2)), ball(.25, '#2a2d38', mat(0, .62, .5), 9), box(.14, .4, .55, '#6b4423', mat(.45, -.35, .3))]; for (const s of [-1, 1]) { g.push(ball(.082, '#d8a759', mat(s * .26, .12, .72), 8), ball(.048, BLACK, mat(s * .32, .12, .77), 6), fin([0, 0, s * .4, -.35, 0, -.35], .04, 'xz', o, mat(s * .3, -.1, .3))); } return merge(g); } },
  ...REEF_FOLK.map(species=>({ say:species.name, swim:species.swim, mode:1, make:()=>merGeo({id:species.id,species}) })),
];

// --- police animals. Their harness carries a strobe bar and the unit's weapon ---
function strobes(y, z, w = .34) { const g = [metal(box(w * 2.5, .07, .3, '#14171b', mat(0, y, z)))]; for (const s of [-1, 1]) g.push(plain(ball(.1, lamp(s < 0 ? '#ff2438' : '#2a5cff', 1.5), mat(s * w * .72, y + .05, z, 0, 0, 0, 1.5, .8, 1.15), 14))); return g; }
function badge(keys, text, z, y, h) { const g = paintedOn(null, text, z, y, h, (q, v) => { const [w, H, c] = Real.sect(keys, q); return [w * 1.05 * Math.sqrt(Math.max(1 - ((v - c) / (H * 1.05)) ** 2, .02)), v, q]; }); g.userData.m = M_CLOTH; return g; }
function orcaGeo() {
  const keys = [[-4, .07, .13, .05], [-3.3, .17, .27, .05], [-2.2, .5, .62, .03], [-1, .94, 1.02], [.2, 1.13, 1.14], [1.3, 1.07, 1.02], [2.2, .86, .78, -.02], [2.85, .55, .48, -.08], [3.2, .3, .25, -.13], [3.34, .1, .09, -.15]], k = col('#0c1014'), w = col('#d9dedd'), gr = col('#59656c'), { as, foil, pair, eye, body } = Real;
  const g = [as([.35, 0, 0, 0], body(keys, 150, 72, (z, a) => {
    const n = noise(z * 3 + 9, a * 4) * .1, patch = Math.hypot((z - 1.72 - (1.15 - a) * .5) / .52, (a - 1.12) / .2), belly = 2.42 - .5 * smooth(.25, .0, Math.abs(z + 1.25) - .45) - .42 * smooth(1.9, 2.7, z) + n * .4;
    const saddle = smooth(.95, .6, a + Math.abs(z + 1) * .6 + n); return k.clone().lerp(gr, saddle * .8).lerp(w, Math.max(smooth(1.12, .9, patch), smooth(-2.85, -2.6, z) * smooth(belly - .05, belly + .05, a))); },
    (p, z, a) => { const mouth = Math.exp(-(((a - (1.92 - .12 * (3.3 - z))) / .035) ** 2)) * smooth(1.95, 2.3, z); p[0] *= 1 - mouth * .07; p[1] += mouth * .015; }))];
  g.push(as([.35, 0, 0, 0], foil({ a: [0, .95, .35], b: [0, .9, -.95], c: [0, 2.7, -.75], d: [0, 2.62, -.98], bow: [0, .25, .1], cut: [0, -.1, .22], th: .1, colour: k, nu: 18 }), pair({ a: [.8, -.52, 1.6], b: [.72, -.62, .75], c: [1.95, -1.15, .55], d: [1.6, -1.18, .05], bow: [.25, .02, .3], cut: [.12, 0, -.28], th: .08, colour: k, nu: 16 }), pair({ a: [.02, .06, -3.5], b: [.02, .05, -4.2], c: [1.35, .05, -4.35], d: [1.3, .05, -4.48], bow: [.05, 0, .22], cut: [0, 0, .02], th: .07, colour: k, nu: 16 })));
  for (const s of [-1, 1]) g.push(eye(s * .7, -.02, 2.3, .07, '#4a3626', '#0c1014', [s, .05, .35]));
  g.push(as([0, .45, .3, .1], Real.saddle(keys, -.3, .95, 1.5, 1.045, '#131b2c')), badge(keys, 'A.P.D.', .33, .42, .42)); for (const z of [-.18, .82]) { const [W, H, y] = Real.sect(keys, z); g.push(as(M_CLOTH, Real.grid(40, 8, (u, v) => { const a = u * TAU, b = v * TAU; return [Math.sin(a) * W * (1.055 + .012 * Math.cos(b)), Math.cos(a) * H * (1.055 + .012 * Math.cos(b)) + y, z + Math.sin(b) * .055]; }, () => col('#07090c'), true))); }
  g.push(strobes(1.27, .75)); // harpoon launcher on the flank
  g.push(metal(box(.22, .34, .9, '#20262b', mat(1.24, .1, .55)), cyl(.1, .1, 1.9, 16, '#3c4449', mat(1.3, .16, 1.5, Math.PI / 2)), cyl(.13, .13, .16, 16, '#20262b', mat(1.3, .16, 2.4, Math.PI / 2)), cyl(.15, .15, .36, 18, '#4a3b24', mat(1.3, -.14, .75, 0, 0, Math.PI / 2))), barb(1.3, .16, 2.5)); return Real.weld(g);
}
// a harpoon head with two swept barbs, point at z + .7
function barb(x, y, z) { const g = [cyl(.035, .035, .45, 10, '#8d979c', mat(x, y, z + .15, Math.PI / 2)), cyl(.002, .075, .42, 4, '#b4bcc0', mat(x, y, z + .5, Math.PI / 2, .785))]; for (const s of [-1, 1]) g.push(cyl(.003, .028, .3, 5, '#b4bcc0', mat(x + s * .08, y, z + .24, -1.95, 0, s * .2))); return Real.as(M_CLEAN, g); }
function swordGeo() {
  const keys = [[-3.5, .05, .07], [-3, .1, .12], [-2.1, .27, .38], [-.7, .48, .7], [.7, .52, .74], [1.6, .38, .52, .02], [2.15, .23, .28, .03], [2.5, .11, .09, .05], [3.1, .06, .035, .07], [4.7, .012, .01, .1]], t = col('#1b2c3c'), m = col('#4b6070'), w = col('#b7c1c5'), { as, foil, pair, eye, body } = Real;
  const g = [as([.4, 0, 0, 0], body(keys, 120, 44, (z, a) => { const c = t.clone().lerp(m, smooth(.9, 1.5, a)).lerp(w, smooth(1.5, 2.1, a)); return z > 2.4 ? c.lerp(col('#2b3238'), .6) : z < 1.52 && z > 1.44 && a > .7 && a < 2.5 ? c.multiplyScalar(.45) : c; }, (p, z, a) => { const gill = Math.exp(-(((z - 1.48) / .04) ** 2)) * smooth(.6, .9, a); p[0] *= 1 - gill * .07; const mouth = Math.exp(-(((a - 1.95) / .05) ** 2)) * smooth(1.75, 2, z) * smooth(2.7, 2.4, z); p[0] *= 1 - mouth * .14; }))], f = '#16232f';
  g.push(as([.3, 0, 0, 0], foil({ a: [0, .62, 1.25], b: [0, .66, .3], c: [0, 1.95, .1], d: [0, 1.85, -.08], bow: [0, .1, .25], cut: [0, -.3, .3], th: .035, colour: f, rays: 12, nu: 16 }), foil({ a: [0, .05, -3.3], b: [0, .02, -3.55], c: [0, 1.5, -4.25], d: [0, 1.42, -4.35], bow: [0, .15, .28], cut: [0, -.22, .3], th: .045, colour: f }), foil({ a: [0, -.02, -3.55], b: [0, -.05, -3.3], c: [0, -1.42, -4.35], d: [0, -1.5, -4.25], cut: [0, -.15, .28], bow: [0, .22, .3], th: .045, colour: f }), foil({ a: [0, -.55, -1.2], b: [0, -.42, -1.75], c: [0, -1.05, -1.9], d: [0, -1, -2], th: .03, colour: f }), pair({ a: [.38, -.42, 1.2], b: [.36, -.46, .85], c: [.85, -1.15, .1], d: [.8, -1.12, 0], bow: [.1, 0, .18], th: .03, colour: f }), pair({ a: [.1, 0, -2.9], b: [.05, 0, -3.45], c: [.32, 0, -3.3], d: [.3, 0, -3.5], th: .03, colour: f })));
  for (const s of [-1, 1]) g.push(eye(s * .2, .1, 1.98, .095, '#3b6076', '#1f2f3b', [s, .05, .22]));
  g.push(as([0, .45, .3, .1], Real.saddle(keys, -.45, .28, 1.4, 1.05, '#131b2c')), badge(keys, 'A.P.D.', -.08, .2, .24), strobes(.84, -.1, .24)); return Real.weld(g);
}
function mantaGeo() {
  const { as, grid, eye } = Real, T = col('#10161d'), P = col('#8d979b'), W2 = col('#c3cacb'), S = 5.2, lead = a => 1.75 - .25 * a - 4.25 * a ** 2.3, trail = a => -1.95 + 1.5 * a ** .6 - 2.35 * a ** 2.6;
  const g = [as([.4, 0, 0, 0], face(grid(90, 40, (u, w) => { const x = (u * 2 - 1), a = Math.abs(x), top = w < .5, v = top ? w * 2 : 2 - w * 2, z = lerp(lead(a), trail(a) - (a > .97 ? 0 : 0), v), body = Math.exp(-((a * S / 1) ** 2)), th = (.1 * (1 - a) + .56 * body) * Math.sin(Math.PI * clamp(v, 0, 1) ** .62) ** .8; return [x * S, .5 * a ** 2.4 + (top ? th : -th * .75), z]; }, (u, w, x, y, z) => { const a = Math.abs(x), v = w < .5 ? w * 2 : 2 - w * 2, n = noise(x * 2 + 20, z * 2 + 20); if (w < .5) { const chevron = smooth(.5, .25, Math.abs(z - .95 + a * .42 + (n - .5) * .5)) * smooth(.25, .6, a) * smooth(2.6, 1.7, a); return T.clone().lerp(P, chevron * .75).multiplyScalar(.8 + .4 * n); } return W2.clone().lerp(T, clamp(smooth(.7, .95, v) + smooth(3, 4.9, a) * .8 + (a < 1 && n > .72 ? .8 : 0), 0, 1)); }, true), (p, n) => p[1] * n[1]))];
  for (const s of [-1, 1]) { g.push(as([.4, 0, 0, 0], Real.foil({ a: [s * .62, .02, 1.72], b: [s * 1.02, .03, 1.45], c: [s * .5, -.22, 2.75], d: [s * .68, -.28, 2.7], bow: [s * .1, .12, .1], cut: [s * .25, -.05, .25], th: .06, colour: '#10161d' })), eye(s * 1.06, .1, 1.5, .085, '#54442e', '#10161d', [s, .1, .5])); for (let i = 0; i < 5; i++) g.push(plain(box(.5 - i * .05, .015, .035, '#14100f', mat(s * .55, -.44 + i * .012, .75 - i * .2, 0, s * .35, 0)))); }
  g.push(as([.4, 0, 0, 0], taper([[0, .05, -1.8], [0, .07, -3], [.05, .1, -4.4], [0, .02, -5.8]], .09, .012, '#10161d', 20, 8), Real.foil({ a: [0, .2, -1.35], b: [0, .15, -1.9], c: [0, .55, -1.95], d: [0, .5, -2.05], th: .04, colour: '#10161d' })), plain(paint(new THREE.SphereGeometry(1, 20, 8), '#080606', mat(0, -.02, 1.69, 0, 0, 0, .55, .1, .09))));
  g.push(metal(cyl(.34, .42, .3, 22, '#20262b', mat(0, -.58, .5)), cyl(.47, .47, .1, 24, '#3c4449', mat(0, -.76, .5)), box(.9, .05, .3, '#07090c', mat(0, -.44, .5))), plain(cyl(.4, .4, .03, 22, lamp('#fff0cc', 2.6), mat(0, -.815, .5))), strobes(.66, .1, .3)); return Real.weld(g);
}
const whaleGeo = () => { const b = col('#3f6f8f'), l = col('#9fc3cf'); const g = [solidLoft([[-13, .4, .3, .5], [-9, 1.2, 1.2, .3], [-3, 3, 3], [4, 3.6, 3.5], [9, 3, 2.7, -.2], [12.5, 1.4, 1.1, -.3], [13.4, .2, .2, -.3]], 50, 28, (z, a) => a > 1.9 ? (z > 0 && Math.floor(a * 14) % 2 ? b.clone().lerp(l, .5) : l) : b), fin([-.5, 0, .7, 0, -.4, .8], .2, 'yz', b, mat(0, 2, -6))]; for (const s of [-1, 1]) g.push(fin([0, 1, s * 4, -2, s * 4.6, -3.4, 0, -1], .3, 'xz', b, mat(s * 2.6, -1.6, 5, 0, 0, -s * .3)), fin([0, 1, s * 3, -.8, s * 3.8, -2.4, 0, -.8], .25, 'xz', b, mat(0, .5, -12.6))); return merge(g); };
const minnowGeo = () => merge([solidLoft([[-.6, .02, .06], [-.2, .1, .17], [.3, .1, .16], [.6, .02, .03]], 8, 8, (z, a) => col('#344d61').lerp(WHITE, smooth(.45, 2.1, a))), fin([0, 0, -.35, .25, -.2, 0, -.35, -.25], .02, 'yz', '#dfe8f0', mat(0, 0, -.5)),
  fin([-.24, 0, .09, 0, -.18, .14], .012, 'yz', '#697e85', mat(0, .14, 0)),
  ...[-1, 1].map(s => ball(.025, BLACK, mat(s * .074, .033, .4), 5))]);
const jellyGeo = () => { const g = [paint(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, 1.7), '#fff')]; for (let i = 0; i < 9; i++) { const a = i * .7; for (let k = 0; k < 5; k++) g.push(box(.06, .7, .06, '#fff', mat(Math.sin(a) * .6 + Math.sin(k + i) * .1, -.3 - k * .65, Math.cos(a) * .6))); } return merge(g); };

// --- vehicles -------------------------------------------------------------------------------
// speed in metres per second, hp, price when sold later, seat position
const CARS = {
  cuda: { name: 'Barracuda GT', max: 66, acc: 2.1, turn: 2.6, hp: 90, seat: [0, .75, -.5], r: 2.6, paint: ['#ff3d5a', '#ffd23d', '#22d3c5', '#7a4dff', '#ff7a2e'], w: 1.5, h: .72, l: 4.9 },
  cab: { name: 'Clownfish Cab', max: 50, acc: 1.6, turn: 2.3, hp: 110, seat: [0, 1.15, 0], r: 2.7, paint: ['#ff8a1e'], w: 1.5, h: 1.0, l: 4.1 },
  wagon: { name: 'Grouper Wagon', max: 44, acc: 1.3, turn: 2.1, hp: 130, seat: [0, 1.2, .3], r: 2.8, paint: ['#5fa08c', '#c96f5a', '#6a86b8', '#d8c9a4', '#8f6a9a'], w: 1.6, h: 1.15, l: 4.3 },
  truck: { name: 'Pufferfish Hauler', max: 37, acc: .9, turn: 1.5, hp: 240, seat: [0, 2.1, 2.6], r: 3.6, paint: ['#e0b34a', '#7fa6b5', '#c4553f'], w: 2.0, h: 1.9, l: 5.6 },
  cruiser: { name: 'Orca Cruiser', max: 61, acc: 2, turn: 2.5, hp: 160, seat: [0, 1.1, 0], r: 2.8, paint: ['#10141b'], w: 1.55, h: 1.0, l: 4.5, cop: 1 },
};
const _cars = {};
function carGeo(type, c) {
  const k = type + c; if (_cars[k]) return _cars[k];
  const d = CARS[type], C = col(c).lerp(col('#455462'), .22), D = C.clone().multiplyScalar(.45), W = col('#f4f6f2'), { w, h, l } = d, g = [], chrome = '#cfd9de', hot = (q, n) => col(q).multiplyScalar(n);
  const stripes = { cab: z => (z > .9 && z < 1.7) || (z < -1.3 && z > -2.1) ? W : C, cruiser: (z, a) => z < 1.5 && z > -1.2 && a > .75 ? W : C, cuda: (z, a) => a < .16 && a > .05 ? W : C }[type] || (() => C);
  if (type === 'truck') { g.push(solidLoft([[-5.4, 1.2, 1.3, .7], [-4.6, 2.2, 2.2, .7], [-1.5, 2.6, 2.6, .8], [.6, 2.2, 2.2, .7], [1.3, 1.1, 1.2, .3]], 26, 18, (z, a) => a > 1.9 ? W : C)); for (let i = 0; i < 46; i++) { const a = i * 2.4, z = -4.6 + (i / 46) * 5, r = 2.55 - Math.abs(z + 1.8) * .16; g.push(cyl(0, .14, .7, 4, '#fff3c4', mat(Math.sin(a) * r, Math.cos(a) * r + .8, z, 0, 0, -a))); } g.push(solidLoft([[1, 1.5, 1.2, .2], [2.4, 1.7, 1.4, .3], [4.4, 1.6, 1.1], [5.4, 1.1, .6, -.2]], 16, 18, () => D)); }
  else g.push(solidLoft([[-l, w * .35, h * .3, .1], [-l * .8, w * .8, h * .75, .05], [-l * .3, w, h], [l * .3, w * 1.02, h * .9, -.05], [l * .75, w * .82, h * .6, -.15], [l, w * .3, h * .2, -.2]], 44, 26, stripes));
  if (type !== 'truck') {
    // Raised pressure bands follow the hull profile.
    for (const [z, width, height, y] of [[-.8, .8, .75, .05], [.3, 1.02, .9, -.05], [.75, .82, .6, -.15]]) {
      g.push(paint(new THREE.TorusGeometry(1, .027, 5, 32), '#465865', mat(0, y, z * l, 0, 0, 0, w * width, h * height, 1.6)));
    }
    g.push(box(w * .62, h * .32, .16, '#223540', mat(0, .1, -l)));
    for (let i = -2; i <= 2; i++) g.push(box(.044, h * .27, .04, '#809299', mat(i * .14, .1, -l - .085)));
  }
  const z1 = l * .86, y1 = type === 'truck' ? 0 : -.05;
  for (const s of [-1, 1]) {
    const x = s * (w + .35), z = -l * .5, axis = Math.PI / 2;
    // Ducted thrusters with a recessed rotor, hub and reinforcing bands.
    g.push(cyl(.42, .5, 1.9, 16, D, mat(x, -.25, z, axis)),
      cyl(.52, .52, .34, 20, '#263846', mat(x, -.25, z - .91, axis)),
      cyl(.14, .17, .22, 12, chrome, mat(x, -.25, z - 1.11, axis)));
    for (const dz of [-1.13, -.77, .66]) g.push(paint(new THREE.TorusGeometry(dz > 0 ? .45 : .52, .045, 5, 20), '#879aa3', mat(x, -.25, z + dz)));
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      g.push(box(.34, .11, .045, '#879ba2', mat(x + .29 * Math.cos(a), -.25 + .29 * Math.sin(a), z - 1.12, 0, 0, a + .25)));
    }
    g.push(cyl(.235, .26, .48, 16, '#253340', mat(s * w * .55, y1, z1, axis)),
      ball(.18, hot('#fff3dc', 2.3), mat(s * w * .55, y1, z1 + .24, 0, 0, 0, 1, 1, .38), 12),
      box(.38, .12, .18, hot('#ee2632', 2), mat(s * w * .5, .15, -l * .9)));
    g.push(fin([0, .5, s * 1, -.3, s * 1.1, -.9, 0, -.6], .1, 'xz', C, mat(s * w * .85, -.2, l * .25, 0, 0, -s * .2)));
  }
  g.push(fin(type === 'cuda' ? [-.9, 0, .8, 0, -.5, 1.5, -1.1, 1.6] : [-.5, 0, .7, 0, -.1, .9, -.6, 1], .1, 'yz', type === 'cab' ? W : C, mat(0, type === 'truck' ? 3.2 : h * .7, -l * .7)));
  const [sx, sy, sz] = d.seat, dr = type === 'truck' ? 1.15 : 1.05;
  g.push(paint(new THREE.TorusGeometry(dr, .12, 6, 20), chrome, mat(sx, sy - .15, sz, Math.PI / 2)), cyl(dr, dr, .06, 16, '#2a2230', mat(sx, sy - .2, sz)));
  if (type === 'cab') g.push(box(1.1, .4, .35, hot('#ffe27a', 2.4), mat(0, sy - .1, -1.75)), box(.9, .12, .37, '#222', mat(0, sy - .1, -1.75)));
  if (type === 'cruiser') g.push(box(.62, .28, .4, hot('#ff2f4d', 2.2), mat(-.42, .98, -1.6)), box(.62, .28, .4, hot('#2f6bff', 2.6), mat(.42, .98, -1.6)));
  if (type === 'wagon') g.push(box(2.2, .12, 2, chrome, mat(0, 1.45, -2.1)), box(1.4, .5, .9, '#a8703a', mat(-.2, 1.75, -2.2)), box(.7, .4, .7, '#c94f4f', mat(.6, 1.7, -1.7)));
  return _cars[k] = merge(g);
}
const driverGeo = () => merge([cyl(.2, .34, .7, 8, '#3f6fa8', mat(0, .1, 0)), ball(.27, '#e2a582', mat(0, .62, .05), 9), paint(new THREE.SphereGeometry(.31, 10, 6, 0, TAU, 0, 1.6), '#7a2f2a', mat(0, .66, 0, -.5)), ball(.04, BLACK, mat(.1, .64, .3), 5), ball(.04, BLACK, mat(-.1, .64, .3), 5)]);
const harpoonGeo = () => merge([cyl(.035, .035, 2.5, 8, '#7d878c', mat(0, 0, 0, Math.PI / 2)), ...barb(0, 0, 1.15), ...[0, 1, 2].map(i => box(.16, .012, .3, '#5b2018', mat(Math.sin(i * 2.09) * .09, Math.cos(i * 2.09) * .09, -1.1, 0, 0, Math.PI / 2 - i * 2.09)))]);
const conchGeo = () => merge([...Array(6)].map((_, i) => ball(.55 - i * .08, i % 2 ? '#ffe28a' : '#ffbe2e', mat(0, 0, -.5 + i * .27), 10)).concat(fin([0, 0, .9, .2, .8, .9, 0, .5], .12, 'yz', '#ffd35a', mat(0, .1, -.5))));
const clamGeo = up => merge([paint(new THREE.SphereGeometry(1, 20, 6, 0, TAU, 0, Math.PI / 2), (x, y, z) => Math.floor((Math.atan2(x, z) + 4) * 4) % 2 ? col('#9a6fc0') : col('#c9a6e0'), mat(0, 0, 2.2, up ? 0 : Math.PI, 0, 0, 2.2, 1, 2.2)), cyl(2, 2, .1, 18, '#ffd9e8', mat(0, up ? .02 : -.02, 2.2))]);
