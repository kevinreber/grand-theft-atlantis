// ---------------------------------------------------------------------------
// kaiju.js: Barnaclysm, the living volcano that wades across the Cinder
// Shelf, in the far north-west beyond the Golden Bait Bridge.
// About 200 m tall: the serrated plates on its back stand out of the sea like an
// island. A real skeleton moves one smooth skin, and each foot stays planted
// on the sea bed until the next step.
// ---------------------------------------------------------------------------
const KJ = { hp: 3200, prize: 6000, stride: 62, bombs: 14, prime: 2.2, duration: 2.35, range: 415 };
// [name, parent, x, y, z] of every joint, standing at rest
const KJ_BONES = [['hips', -1, 0, 84, -10], ['spine', 0, 0, 106, 0], ['chest', 1, 0, 134, 14], ['neck', 2, 0, 169, 32], ['head', 3, 0, 184, 48], ['jaw', 4, 0, 177, 50],
  ['tail1', 0, 0, 78, -34], ['tail2', 6, 0, 62, -62], ['tail3', 7, 0, 46, -90], ['tail4', 8, 0, 33, -118], ['tail5', 9, 0, 24, -144],
  ['armL', 2, 38, 144, 18], ['foreL', 11, 55, 104, 14], ['handL', 12, 51, 62, 36], ['armR', 2, -38, 144, 18], ['foreR', 14, -55, 104, 14], ['handR', 15, -51, 62, 36],
  ['legL', 0, 21, 80, -8], ['shinL', 17, 29, 48, 14], ['footL', 18, 27, 15, -10], ['legR', 0, -21, 80, -8], ['shinR', 20, -29, 48, 14], ['footR', 21, -27, 15, -10]];
// Vents between the plates: x, y, z, plume offset, width, bone
const KJ_VENTS = [[0, 158, -12, 12, 17, 2], [22, 154, 0, 7, 11, 2], [-24, 152, -4, 9, 12, 2], [12, 134, -26, 9, 11, 2], [-13, 128, -28, 8, 10, 1], [2, 108, -34, 20, 10, 0], [0, 84, -46, 13, 7.5, 6], [1, 66, -72, 9, 5.5, 7]];
function kaijuGeo() {
  const { rod, egg, pair } = Sculpt, ash = col('#36393b'), rust = col('#515153'), pale = col('#635e55'), coal = col('#1c1819');
  const skin = (x, y, z, nx, ny, nz) => { const k = noise(x * .045 + 20, y * .045 + z * .03), under = smooth(.35, .9, nz) * smooth(26, 8, Math.abs(x)) * smooth(70, 95, y); return ash.clone().lerp(rust, smooth(.4, .75, k) * .8).lerp(pale, under * .49).lerp(coal, smooth(.1, -.8, nz) * .55 + smooth(40, 0, y) * .4).multiplyScalar(.47+.76*noise(x*.42+y*.31,z*.37+y*.62)); };
  const LL = 17, LS = 18, LF = 19, AL = 11, AF = 12, AH = 13;
  const body = [egg([0, 86, -8], [39, 32, 36], 10, 0), egg([0, 110, 4], [36, 33, 33], 12, 1), egg([0, 136, 10], [41, 30, 32], 12, 2), egg([0, 102, 16], [27, 32, 18], 10, 1), ...pair(egg([16, 137, 27], [16, 12, 11], 5, 2)), egg([0, 150, -8], [27, 17, 20], 12, 2),
    rod([0, 146, 20], [0, 152, 46], 26, 19, 10, 3), ...pair(rod([26, 154, 6], [8, 156, 36], 11, 8, 8, 2)),
    // tapering tail with a lifted, recurved tip
    rod([0, 84, -20], [0, 78, -34], 29, 25, 12, 0), rod([0, 78, -34], [0, 62, -62], 25, 19, 8, 6), rod([0, 62, -62], [0, 46, -90], 19, 14, 6, 7), rod([0, 46, -90], [0, 33, -118], 14, 10, 5, 8), rod([0, 33, -118], [0, 24, -144], 9, 8, 5, 9), rod([0,24,-144],[0,24,-163],8,7,5,10),
    ...pair(egg([21, 74, -5], [25, 33, 27], 8, LL), 20), ...pair(rod([22, 76, -4], [29, 48, 14], 21, 15, 6, LL), 20), ...pair(egg([29, 50, 15], [14.5, 14, 14], 4, LS), 21), ...pair(rod([29, 48, 13], [27, 15, -10], 15, 11, 6, LS), 21), ...pair(egg([28.5, 38, -1], [13, 16, 13], 6, LS), 21),
    ...pair(rod([27, 14, -11], [28, 7, 12], 11.5, 10, 6, LF), 22), ...[-10, 0, 10].flatMap(q => pair(rod([28 + q * .5, 8, 8], [28 + q * 1.25, 4.4, 27 - Math.abs(q) * .5], 7.4, 5.4, 4, LF), 22)), ...pair(rod([27, 10, -12], [26, 4.5, -24], 6, 3.8, 4, LF), 22),
    // arms: heavy shoulders, forearms thicker than the upper arm
    ...pair(egg([40, 145, 16], [18, 18, 18], 9, AL), 14), ...pair(rod([42, 140, 17], [55, 104, 14], 14, 10.5, 6, AL), 14), ...pair(egg([51, 122, 20], [10, 15, 10], 6, AL), 14), ...pair(rod([55, 104, 14], [51, 64, 35], 13.5, 10, 6, AF), 15), ...pair(egg([56, 92, 20], [13, 17, 13], 6, AF), 15),
    ...pair(egg([51, 57, 38], [11, 12, 8], 5, AH), 16), ...[-8, 0, 8].flatMap(q => [...pair(rod([51 + q, 54, 39], [51 + q * 1.35, 41, 46], 4.8, 4, 3, AH), 16), ...pair(rod([51 + q * 1.35, 41, 46], [50 + q * 1.3, 30, 44], 4, 3, 2.5, AH), 16)]), ...pair(rod([42, 58, 42], [36, 47, 50], 4.6, 3.4, 3, AH), 16)];
  // Deep cheek muscles, a sloping nasal bridge and a recessed eye beneath the brow.
  const head = [rod([0, 146, 20], [0, 152, 46], 26, 19, 10, 3), egg([0, 157, 58], [18, 15, 18], 8, 4), egg([0, 155, 74], [14.2, 9.3, 15], 7, 4), egg([0, 155.9, 82], [10, 6.4, 7], 5, 4), ...pair(rod([17, 165.2, 54], [12.5, 160.4, 77], 4.5, 2.4, 3, 4)), ...pair(egg([15.5, 151, 56], [7, 8, 11], 5, 4)), ...pair(egg([4.6, 159.6, 87], [2.3, 2, 2.2], 2, 4)),
    ...pair(egg([16.4, 158.6, 66], [3.4, 2.1, 4], 2, 4, { cut: 1 })), ...pair(egg([5, 160.2, 89], [.9, .9, 1.2], 1, 4, { cut: 1 })), egg([0, 142, 77], [13.5, 9.5, 21], 2, 4, { cut: 1 })];
  const jaw = [...pair(rod([14, 146, 54], [11.5, 143.5, 76], 5, 4.4, 5, 5)), rod([-9, 142.8, 85], [9, 142.8, 85], 4.4, 4.4, 5, 5), egg([0, 141.5, 70], [12, 4, 18], 5, 5)];
  const hotAt = (x, y, z) => { let h = 0; for (const [vx, vy, vz, H, w] of KJ_VENTS) h = Math.max(h, smooth(w * 3, w * .8, Math.hypot(x - vx, (y - vy) * .8, z - vz))); return Math.max(h, .75 * smooth(24, 6, Math.hypot(x, (y - 122) * .5)) * smooth(8, 24, z)); }, extra = (x, y, z) => [0, 0, hotAt(x, y, z), 0], S = { bones: 1, soft: 4.5, extra };
  const gum = col('#4e1c14'), g = [[sculpt(body, { cell: 1.85, ao: 6, colour: skin, ...S, keep: (x, y, z) => z < 45 || y < 126 })], [sculpt(head, { cell: 1.05, ao: 4, bones: 1, soft: 3, extra, keep: (x, y, z) => z > 35, colour: (x, y, z, nx, ny, nz) => z > 60 && y < 153 && ny < -.4 && Math.abs(x) < 12 ? gum : skin(x, y, z, nx, ny, nz * .4) })], [sculpt(jaw, { cell: 1.05, ao: 3, bones: 1, soft: 3, colour: (x, y, z, nx, ny, nz) => ny > .5 && Math.abs(x) < 10 && z < 83 ? gum : skin(x, y, z, nx, ny, nz * .4) })],
    [ball(1, col('#572732'), mat(0, 149, 58, 0, 0, 0, 8.5, 5, 7), 16), 4, [1, 1, 0, 1]]];
  // eyes: set deep under the brow
  for (const s of [-1, 1]) { for (const [x, y, z, r] of [[14.9, 158.2, 66, 1.17]]) g.push([ball(r, col('#eeab53'), mat(s * x, y, z), 16), 4, [0, -1, 0, 1]], [ball(r * .5, BLACK, mat(s * (x + r * .78), y, z + r * .25, 0, 0, 0, .6, .9, 1.7), 10), 4, [0, -1, 0, 1]]);
    // interleaved upper and lower teeth
    for (let i = 0; i < 11; i++) { const u = i / 10, a = u * 1.45, x = s * Math.cos(a) * 11.4 * (u < .3 ? 1.04 : 1), z = 66 + Math.sin(a) * 21; g.push([spike([[x, 150, z], [x, 147.6, z + .3], [x * .97, 146.1 - (i % 3)*.65, z]], 1.04, '#6f624d', '#ac9e83'), 4, [0, 0, 0, 1]], [spike([[x * .93, 145, z - 1], [x * .93, 147, z - .8], [x * .92, 149 + (i % 2), z - 1]], 1.01, '#6f624d', '#ac9e83'), 5, [0, 0, 0, 1]]); }
    g.push([ball(1,coal,mat(s*6,161.05,85,0,0,s*-.5,1.34,.76,2.3),12),4]);
    // claws
    for (const q of [-10, 0, 10]) g.push([spike([[s * (28 + q * 1.25), 5, 26 - Math.abs(q) * .5], [s * (28 + q * 1.4), 5.4, 32 - Math.abs(q) * .5], [s * (28 + q * 1.5), 1, 38 - Math.abs(q) * .5]], 3.3, '#2a2422', '#8c806c'), s > 0 ? 19 : 22, [0, 0, 0, 1]]);
    for (const q of [-8, 0, 8]) g.push([spike([[s * (50 + q * 1.3), 31, 44], [s * (50 + q * 1.3), 24, 41], [s * (49 + q * 1.2), 21 + Math.abs(q)*.23, 34]], 2.7, '#2a2422', '#8c806c'), s > 0 ? 13 : 16, [0, 0, 0, 1]]);
  }
  // Irregular double-sided scutes. The ridge stands proud of both faces,
  // with small chipped lobes below the swept tip. aX.xy store glow and timing.
  const rim=[[-.39,-.23],[-.41,.15],[-.54,.36],[-.31,.31],[-.42,.62],
    [-.21,.51],[-.27,.76],[-.13,.69],[-.12,1],[.13,.65],[.27,.72],
    [.22,.49],[.41,.53],[.32,.24],[.4,.22],[.32,-.21]];
  function plate(bone,x,y,z,h,tilt,fan,phase){
    const up=V(fan,1,-tilt).normalize(), along=V(0,tilt,1).normalize();
    const normal=up.clone().cross(along), base=V(x,y,z), pts=[], colors=[], extra=[];
    function point(u,v,w){
      const p=base.clone().addScaledVector(up,h*v).addScaledVector(along,h*(u*.38-.13*v*v))
        .addScaledVector(normal,h*(w+.028*Math.sin(11*u+z+5*v)));
      pts.push(...p.toArray());
      const edge=smooth(.18,1,v);
      const shade=.64+.64*noise(p.x*.37+p.y*.15,p.z*.28);
      colors.push(...col('#202831').lerp(col('#67717a'),edge).multiplyScalar(shade).toArray());
      extra.push(.19+.72*edge+(Math.abs(w)<.01?.16:0),phase,.41,.12);
    }
    for(const side of [-1,1]) for(let i=0;i<rim.length;i++){
      const a=rim[i], b=rim[(i+1)%rim.length];
      const inner=q=>[q[0]*.53,.125+q[1]*.54,side*(.102+.031*Math.sin(q[0]*16+z))];
      const A=inner(a),B=inner(b),C=[0,.26,side*.151];
      const tris=[[...a,0],[...b,0],A,A,[...b,0],B,A,B,C];
      for(const q of side>0?tris:tris.reverse()) point(...q);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setAttribute('aX',new THREE.Float32BufferAttribute(extra,4));
    geo.computeVertexNormals();
    g.push([geo,bone]);
  }
  const ridge=[[166,44,12,.6,3],[166,33,16,.58,3],[165,21,23,.54,2],[163,5,33,.69,2],
    [155,-14,48,1.04,2],[137,-23,55,1.51,2],[114,-29,49,1.54,1],[94,-42,39,1.32,0],
    [82,-60,31,1.12,6],[68,-79,25,.81,7],[56,-96,20,.78,8],[43,-112,16,.62,9],
    [35,-127,13,.53,9],[31,-141,11,.36,10],[30,-155,8,.24,10]];
  ridge.forEach(([y,z,h,t,b],i)=>{
    const phase=.89-i*.054;
    plate(b,0,y,z,h,t,0,phase);
    if(h>=33) for(const s of [-1,1]){
      const offset=Math.min(20,h*.46);
      plate(b,s*offset,y-9,z+7,h*.56,t,s*1.12,phase);
    }
  });
  const tip=[[0,24,-158],[0,25,-178],[0,34,-197],[0,54,-209],[0,76,-208],[0,97,-195],[0,110,-180]];
  g.push([taper(tip,7.8,1.1,ash,48,14),10]);
  for(let j=1;j<6;j++){
    const [,y,z]=tip[j];
    g.push([spike([[0,y,z],[0,y+5,z-6],[0,y+7,z-12+j]],5-j*.61,ash,rust),10,[.74,.13-j*.024,.24,.18]]);
  }
  // Lift the neck in bind space, keeping both jaw hinges and the throat aligned.
  const mesh=assemble(g,true), pos=mesh.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const lift=smooth(-5,49,z)*smooth(103,137,y)*smooth(42,21,Math.abs(x));
    const snout=smooth(54,91,z)*lift;
    const ripple=.55*Math.sin(y*.94+z*.41)*smooth(18,32,Math.abs(x))*smooth(18,42,y);
    pos.setXYZ(i,x*(1-.099*snout)+Math.sign(x)*ripple,y+30*lift-2*snout,z-6*lift-5*snout);
  }
  mesh.computeVertexNormals();
  return mesh;

}
// The same finite segment drives the light column, impact and damage.
function atomicRay(){
  const cylinder=new THREE.CylinderGeometry(1,1,1,32,1,true);
  cylinder.rotateX(Math.PI/2).translate(0,0,.5);
  const material=new THREE.ShaderMaterial({
    uniforms:{clock:{value:0}}, transparent:true, depthWrite:false,
    blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
    vertexShader:`
      varying vec3 local;
      varying vec2 sight;
      void main(){
        local=position;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vec3 cameraLocal=cameraPosition-modelMatrix[3].xyz;
        sight=vec2(dot(cameraLocal,modelMatrix[0].xyz),dot(cameraLocal,modelMatrix[1].xyz));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 local;
      varying vec2 sight;
      void main(){
        // Distance from the projected axis. Extend a narrow white core into a blue halo.
        float z=local.z;
        float r=abs(dot(local.xy,normalize(vec2(-sight.y,sight.x)+vec2(.00001))));
        float pulse=.94+.06*sin(93.*z-clock*24.);
        vec3 light=vec3(.008,.28,1.)*exp(-r*r*5.)*.69+
          vec3(.04,.72,1.)*exp(-r*r*31.)+vec3(1.)*exp(-r*r*98.);
        gl_FragColor=vec4(light*pulse,.58);
      }`
  });
  const mesh=new THREE.Mesh(cylinder,material);
  mesh.visible=false;
  return mesh;
}

const Kaiju = {
  name: 'Barnaclysm', icon: 'V', tint: '#ff8a4a', blood: [.5, .16, .04], beaten: ['EXTINCT', 'Barnaclysm goes dormant'], hp: KJ.hp, max: KJ.hp, prize: KJ.prize, on: false,
  pos: V(CINDER.x + 25, 0, CINDER.z + 15), yaw: 0, vel: V(), state: 'roam', t: 0, cd: 5, sp: 0, gait: 0, way: 0, heat: .5, charge: -1, crouch: 0, look: { x: 0, y: 0 }, jaw: 0, jawTo: 0, mouth: V(), arm: 0, armTo: 0,
  route: [[75, 95], [90, -35], [5, -95], [-75, -35], [-60, 85]].map(([x, z]) => [CINDER.x + x, CINDER.z + z]),
  zone: p => Math.hypot(p.x - CINDER.x, p.z - CINDER.z) < 300,
  init(scene) {
    const m = beastMat({ key: 'kaiju', size: 1.84, deep: .51, gloss: .2, hot: '#ff5216', climb: 'y', climbK: .005, lift: .07 }), R = this.rest = KJ_BONES.map(b => V(b[2], b[3], b[4])); this.B = KJ_BONES.map(([n, p], i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(R[i]); if (p >= 0) b.position.sub(R[p]); return b; }); KJ_BONES.forEach(([, p], i) => { if (p >= 0) this.B[p].add(this.B[i]); });
    // uH.w advances along the spine. The tips and ridges are brighter than the roots.
    const compile=m.onBeforeCompile;
    this.lids={value:0};
    m.onBeforeCompile=shader=>{
      compile(shader);
      shader.uniforms.lids=this.lids;
      shader.fragmentShader='uniform float lids;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(vX.y<-.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.021,.024),lids);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float lit=smoothstep(vX.y,vX.y+.13,uH.w)*vX.x;
        totalEmissiveRadiance+=lit*vec3(.012,.54,1.9)*(1.+lit*lit*3.2);
      `);
    };
    this.ray=atomicRay(); scene.add(this.ray);
    this.beamAim=V(); this.beamEnd=V(); this.beamDir=V(); this.beamCD=0;
    const M = this.mesh = new THREE.SkinnedMesh(kaijuGeo(), m); M.frustumCulled = false; M.add(this.B[0]); M.updateMatrixWorld(true); M.bind(new THREE.Skeleton(this.B), new THREE.Matrix4()); scene.add(M); this.u = m.uH.value; this.b = Object.fromEntries(this.B.map(b => [b.name, b]));
    // Shorten the arms after binding. Hands and hit volumes follow.
    for(const side of ['L','R']) this.b['arm'+side].scale.set(.81,.625,.77);
    this.pos.y = groundAt(this.pos.x, this.pos.z); this.feet = [1, -1].map(s => { const p = this.spot(s, 0); return { s, p, from: p.clone(), to: p.clone(), k: 1, down: true, yaw: this.yaw }; });
    // solid parts: joint, offset from the joint, radius, how much a hit there counts
    const K = [['hips', 0, 2, 0, 27, .5], ['spine', 0, 4, 6, 31, .5], ['chest', 0, 4, 0, 31, .6], ['chest', 0, 24, -26, 15, 1.5], ['neck', 0, 0, 0, 16, .8], ['head', 0, 3, 8, 16, 1.3], ['head', 0, 1, 19, 12, 1.3], ['tail1', 0, 0, 0, 21, .5], ['tail2', 0, 0, 0, 17, .5], ['tail3', 0, 0, 0, 13, .5], ['tail4', 0, 0, 0, 10, .5], ['tail5', 0, -2, -14, 14, .5]];
    for (const s of ['L', 'R']) K.push(['arm' + s, 0, 0, 0, 18, .5], ['fore' + s, 0, 0, 0, 13, .5], ['fore' + s, 0, -20, 11, 12, .5], ['hand' + s, 0, -8, 4, 13, .5], ['leg' + s, 0, -8, 4, 20, .5], ['shin' + s, 0, -4, -2, 13, .5], ['foot' + s, 0, -7, 14, 13, .5]);
    this.parts = K.map(([n, x, y, z, r, soft]) => ({ beast: this, bone: this.b[n], o: V(x, y, z), r, soft, pos: V(), vel: this.vel }));
    this.vents = KJ_VENTS.map(([x, y, z, H, w, b]) => ({ bone: this.B[b], o: V(x, y + H * .9, z - H * .32).sub(R[b]), w, pos: V() }));
    const rock = paint(new THREE.IcosahedronGeometry(1, 2), (x, y, z) => { const k = noise(x * 3 + 5, y * 3 + z * 2); return k > .5 ? col('#ff6a1a').multiplyScalar(1 + k * 1.6) : col('#2a1a16'); });
    { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = .8 + .45 * noise(p.getX(i) * 2 + 9, p.getY(i) * 2 + p.getZ(i) * 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rock.computeVertexNormals(); }
    this.rocks = new THREE.InstancedMesh(rock, new THREE.MeshLambertMaterial({ vertexColors: true }), KJ.bombs); this.rocks.frustumCulled = false; scene.add(this.rocks); this.bombs = [...Array(KJ.bombs)].map((_, i) => (this.rocks.setMatrixAt(i, _hide), { p: V(), v: V(), t: 0, r: 2 })); this.pose(0);
  },
  alive() { return this.hp > 0; }, targets() { return this.parts; },
  go(s,t=0){
    this.state=s; this.t=t;
    if(s!=='beam'){ this.ray.visible=false; this.fixedShot=false; }
    if(s!=='prime' && s!=='beam') this.u.w=0;
    if(s==='prime'){
      this.beamAim.copy(P.pos);
      this.beamCD=13;
      Sound.tone(58,420,KJ.prime,'sine',.24);
      if(this.on) ui.note('ATOMIC BREATH','Boost sideways when the neck turns blue');
    }
    if(s==='beam'){
      this.scorch=0;
      Sound.noise(540,KJ.duration,.65,.42,'lowpass',95);
      Sound.tone(96,47,KJ.duration,'sawtooth',.13);
    }
  },
  rayUpdate(dt){
    const firing=this.state==='beam', ray=this.ray;
    if(!firing && this.state!=='prime') return;
    this.u.w=firing?1.2:clamp(1-this.t/KJ.prime,0,1)*1.08;
    if(!firing) return;
    const dir=this.beamDir.subVectors(this.beamAim,this.mouth).normalize();
    const end=this.beamEnd.copy(this.mouth).addScaledVector(dir,KJ.range);
    const length=KJ.range*segHit(this.mouth,end);
    end.copy(this.mouth).addScaledVector(dir,length);
    ray.visible=this.mesh.visible && length>0;
    ray.position.copy(this.mouth);
    ray.lookAt(end);
    ray.scale.set(24,24,Math.max(.001,length));
    ray.material.uniforms.clock.value=G.t;
    if(Cinder.phase==='city') Cinder.sweep(this.mouth,dir,length,dt);
    this.scorch-=dt;
    const offset=_k1.subVectors(P.pos,this.mouth), along=offset.dot(dir);
    if(G.mode==='play' && along>0 && along<length && this.scorch<=0 &&
        offset.addScaledVector(dir,-along).lengthSq()<(P.veh?121:64)){
      this.scorch=.32;
      hurtRide(8,'Atomic breath');
      FX.bubbles(P.pos,14,6,.5);
    }
    if(ray.visible && rnd()<dt*22){
      FX.flash(this.mouth,22,[.03,.49,1],.15);
      if(length<KJ.range){
        FX.flash(end,26,[.06,.62,1],.23);
        FX.bubbles(end,8,9,.8);
      }
    }
  },
  // where a foot should land, `ahead` metres in front of the hips
  spot(s, ahead) { const f = Math.sin(this.yaw), c = Math.cos(this.yaw), x = this.pos.x + c * s * 28 + f * (ahead - 10), z = this.pos.z - f * s * 28 + c * (ahead - 10); return V(x, groundAt(x, z), z); },
  fall() { Cinder.defeated(); this.go('dead', 300); this.charge = -1; Beasts.roar(this.pos, 40, 6); this.jawTo = .5; },
  stung(n) { if(Cinder.hit(n)||Cinder.travelling) return; this.wound = (this.wound || 0) + n; if (this.state === 'roam') { this.go('hunt', 3); Beasts.roar(this.mouth, 48, 3.5); this.jawTo = .5; } if (this.wound > 700 && this.state !== 'stagger') { this.wound = 0; this.go('stagger', 2.6); this.charge = -1; Beasts.roar(this.mouth, 66, 2.4); } },
  sees() { return G.mode === 'play' && (this.zone(P.pos)||Cinder.phase==='city') && !inkHide() && !(coverAt(P.pos) && P.vel.length() < 12); },
  update(dt) {
    const c = G.cam.pos, dc = Math.hypot(c.x - this.pos.x, c.z - this.pos.z); this.on = dc < 420; this.mesh.visible = this.rocks.visible = dc < (c.y > SURF ? 1500 : 620); this.t -= dt; this.cd -= dt; this.beamCD-=dt; this.fly(dt);
    if(Cinder.tick(dt)) return;
    if (!this.alive()) { this.sleep(dt); return; }
    const S = this.state, dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, d = Math.hypot(dx, dz), sees = this.sees(); let want = 0, to = this.yaw, turn = .22; this.angry = this.fixedShot || (S !== 'roam' && d < 380); this.jawTo = S === 'steam' ? .55 : damp(this.jawTo, .03, .8, dt); this.armTo = 0;
    if (S !== 'roam' && !this.fixedShot) { this.blind = sees && d < 380 ? 0 : (this.blind || 0) + dt; if (this.blind > 5) { this.go('roam'); this.cd = 5; this.charge = -1; this.pose(dt); return; } }
    if(S==='roam' && (Cinder.phase==='city'||Cinder.phase==='clash')){
      if(sees && d<300 && this.cd<=0) this.go('hunt',1);
    } else if (S === 'roam') {
      const w = this.route[this.way], x = w[0] - this.pos.x, z = w[1] - this.pos.z; if (x * x + z * z < 900) this.way = (this.way + 1) % this.route.length; to = Math.atan2(x, z); want = 13;
      if (this.on && d < 300) ui.phoneOnce('kaiju', 'Cousin Hammer', 'See that smoking island out past the bridge? It has legs. They call it Barnaclysm. Orange means falling rocks. Blue means boost sideways.');
      if (this.cd < 0 && sees && d < (this.sore > 0 ? 380 : 105)) { this.go('hunt', 3); this.jawTo = .6; Beasts.roar(this.mouth, 46, 4); }
    } else if (S === 'hunt') { // turn to the shark and pick an attack
      to = Math.atan2(dx, dz); turn = .42; want = d > 130 ? 17 : d < 60 ? -5 : 0;
      if (this.t < 0 && sees) { const front = Math.abs(angDiff(this.yaw, to)) < .5; if (d < 85 && P.pos.y < this.pos.y + 75) { this.go('rear', 1.5); this.stomper = this.feet[dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw) > 0 ? 0 : 1]; } else if (front && d >= 94 && d<355 && this.beamCD<=0) this.go('prime',KJ.prime);
        else if (front && d < 150 && rnd() < .55) this.go('inhale', 1.4); else { this.go('charge', 2.3); Sound.tone(40, 150, 2.3, 'sawtooth', .22); } }
    } else if (S==='prime' || S==='beam'){
      // Lock the target before release. A lateral boost can evade the entire shot.
      if(S==='prime' && !this.fixedShot && this.t>.56 && sees) this.beamAim.copy(P.pos);
      to=Math.atan2(this.beamAim.x-this.pos.x,this.beamAim.z-this.pos.z);
      turn=.59; this.jawTo=S==='beam'?.62:.46;
      if(this.t<=0){
        if(S==='prime') this.go('beam',KJ.duration);
        else if(Cinder.phase==='clash') Cinder.counterstrike();
        else this.go(this.fixedShot?'roam':'hunt',3.5);
      }
    } else if (S === 'charge') { this.charge = clamp(1 - this.t / 2.3, 0, 1) * 1.25; this.armTo = .5; if (this.t < 0) this.erupt(); }
    else if (S === 'inhale') { to = Math.atan2(dx, dz); turn = .5; this.jawTo = .6; this.armTo = .3; if (rnd() < dt * 40) { _a.copy(this.mouth).add(_b.set(rnd(-30, 30), rnd(-20, 20), rnd(-30, 30))); _b.copy(this.mouth).sub(_a); FX.add(_a.x, _a.y, _a.z, _b.x * 1.6, _b.y * 1.6, _b.z * 1.6, .6, 1.2, .3, 1, .6, .3, .7, 0, 0); } if (this.t < 0) { this.go('steam', 2.6); this.jet = _a.copy(P.pos).sub(this.mouth).normalize().clone(); this.burn = 0; Sound.noise(900, .5, 2.6, .8, 'bandpass', 350); Beasts.roar(this.mouth, 80, 2.4); } }
    else if (S === 'steam') this.steam(dt);
    else if (S === 'rear') { this.armTo = .7; const f = this.stomper; if (this.t < .25 && !f.slam) { f.slam = 1; } if (this.t < 0) { f.slam = 0; this.land(f, 1); this.go('hunt', rnd(2, 3.5)); } }
    else if (S === 'stagger') { if (this.t < 0) this.go(Cinder.phase==='clash'?'roam':'hunt', 1.5); }
    this.crouchTo = S === 'stagger' ? 18 : S === 'charge' ? 9 : 0;
    this.heat = damp(this.heat, S === 'charge' ? 1.6 : S === 'roam' ? .5 : .9, 1.2, dt); if (S !== 'charge') { this.charge -= dt * 1.4; if (this.charge < 0) this.charge = -1; }
    const patrol=Cinder.phase==='roam';
    const center=patrol?CINDER:this.pos;
    if(!patrol) want=0;
    const da = angDiff(this.yaw, to), rate = clamp(da, -turn, turn); this.yaw += rate * dt; this.sp = damp(this.sp, want * clamp(1.3 - Math.abs(da), .15, 1), 1, dt); const x = clamp(this.pos.x + Math.sin(this.yaw) * this.sp * dt, center.x - 145, center.x + 140), z = clamp(this.pos.z + Math.cos(this.yaw) * this.sp * dt, center.z - 135, center.z + 140); this.vel.set((x - this.pos.x) / dt, 0, (z - this.pos.z) / dt); this.pos.x = x; this.pos.z = z; this.walk(dt, rate); this.pose(dt); this.rayUpdate(dt); this.solid();
  },
  walk(dt, rate) {
    const F = this.feet, busy = F.some(f => f.k < 1); if (!busy) { let worst = null, wd = 13; for (const f of F) { const e = this.spot(f.s, this.sp * .7).distanceTo(f.p) * (f === this.last ? .72 : 1); if (e > wd) { wd = e; worst = f; } } if (worst && this.state !== 'rear') { worst.k = 0; worst.from.copy(worst.p); this.last = worst; } }
    for (const f of F) if (f.k < 1) { f.to = this.spot(f.s, this.sp * 1.5); f.k = Math.min(1, f.k + dt / clamp(1.7 - Math.abs(this.sp) * .03, 1.1, 1.8)); const k = f.k * f.k * (3 - 2 * f.k); f.p.lerpVectors(f.from, f.to, k); f.p.y += Math.sin(f.k * Math.PI) * 15; f.yaw += angDiff(f.yaw, this.yaw) * Math.min(1, dt * 3); if (f.k === 1) this.land(f); } else if (this.state === 'rear' && f === this.stomper) { const g = groundAt(f.p.x, f.p.z), up = f.slam ? clamp(this.t / .25, 0, 1) : clamp((1.5 - this.t) / .9, 0, 1); f.p.y = g + 34 * up * up * (3 - 2 * up); }
  },
  land(f, slam) {
    f.p.y = groundAt(f.p.x, f.p.z); const d = f.p.distanceTo(P.pos), k = clamp(1 - d / (slam ? 260 : 190), 0, 1); if (!this.on) return; G.shake = Math.max(G.shake, k * (slam ? 1.1 : .55)); Sound.tone(62, 24, slam ? 1.3 : .8, 'sine', .9 * k); Sound.noise(170, .6, .9, .7 * k, 'lowpass', 50);
    for (let i = 0; i < (slam ? 46 : 20); i++) { const a = rnd(0, TAU), v = slam ? rnd(24, 46) : rnd(7, 18); FX.add(f.p.x + Math.sin(a) * 12, f.p.y + 2, f.p.z + Math.cos(a) * 12, Math.sin(a) * v, rnd(2, 9), Math.cos(a) * v, rnd(1.6, 3), 3, rnd(9, 17), .26, .5, .5, .4, 1, 1.1); }
    if (slam && G.mode === 'play' && d < 95 && P.pos.y < f.p.y + 42) { hurtRide(lerp(28, 8, d / 95), 'Stomp'); P.vel.addScaledVector(_a.copy(P.pos).sub(f.p).normalize(), 46); }
  },
  // each vent on its back throws molten rock that sinks towards the shark
  erupt() {
    this.go('hunt', rnd(4.5, 6.5)); this.charge = 1.3; G.shake = Math.max(G.shake, .8); Sound.boom(this.pos); Beasts.roar(this.pos, 38, 3); let i = 0;
    for (const b of this.bombs) { const v = this.vents[i % 5], T = rnd(2.7, 4.3), a = rnd(0, TAU), r = i < 3 ? 0 : rnd(10, 52); b.p.copy(v.pos); b.r = rnd(2.2, 4.2); b.t = T + 2; b.v.set((P.pos.x + P.vel.x * T * .55 + Math.sin(a) * r - b.p.x) / T, (P.pos.y - b.p.y + 15 * T * T) / T, (P.pos.z + P.vel.z * T * .55 + Math.cos(a) * r - b.p.z) / T); FX.puff(v.pos, 4, 16, 4, 20, [.12, .1, .1], .7, 3); FX.flash(v.pos, 30, [1, .5, .15], .5); i++; }
  },
  fly(dt) {
    let n = 0; this.bombs.forEach((b, i) => { if (b.t <= 0) return; n++; b.t -= dt; const was = b.p.y; b.v.y -= 30 * dt; b.p.addScaledVector(b.v, dt); if ((was - SURF) * (b.p.y - SURF) < 0) { FX.bubbles(b.p, 24, 10, 1); Sound.splash && b.v.y < 0 && near(b.p, P.pos, 120) && Sound.splash(); }
      if (rnd() < dt * 26) FX.add(b.p.x, b.p.y, b.p.z, 0, 2, 0, 1.6, b.r, b.r * 2.6, .16, .12, .11, .5, 1); if (rnd() < dt * 20) FX.flash(b.p, b.r * 3.4, [1, .42, .1], .22);
      if (b.t <= 0 || b.p.y < groundAt(b.p.x, b.p.z) + b.r || near(b.p, P.pos, b.r + 2)) { b.t = 0; this.rocks.setMatrixAt(i, _hide); FX.flash(b.p, 22, [1, .55, .18], .4); FX.puff(b.p, 9, 9, 2, 9, [.14, .11, .1], .65, 2.2); FX.bubbles(b.p, 26, 12, .7); Sound.boom(b.p); const d = b.p.distanceTo(P.pos); if (G.mode === 'play' && d < 15) { hurtRide(lerp(19, 6, d / 15), 'Lava bomb'); P.vel.addScaledVector(_a.copy(P.pos).sub(b.p).normalize(), 20); } for (const c of [...cops]) if (near(c.pos, b.p, 13)) { FX.bubbles(c.pos, 30, 8, .5); removeCop(c); } return; }
      this.rocks.setMatrixAt(i, _m4.compose(b.p, _qq.setFromEuler(_eu.set(b.t * 2 + i, i, b.t)), _b.setScalar(b.r))); }); if (n || this.was) this.rocks.instanceMatrix.needsUpdate = true; this.was = n;
  },
  // a jet of boiling water that pushes the shark back. It turns slower than a boosting shark swims
  steam(dt) {
    const j = this.jet, w = _a.copy(P.pos).sub(this.mouth), d = w.length(); w.normalize(); const ang = Math.acos(clamp(j.dot(w), -1, 1)); if (ang > .001) j.lerp(w, Math.min(1, .14 * dt / ang)).normalize();
    for (let i = 0; i < 5; i++) if (rnd() < dt * 60) { const v = rnd(70, 105), s = .09; FX.add(this.mouth.x, this.mouth.y, this.mouth.z, (j.x + rnd(-s, s)) * v, (j.y + rnd(-s, s)) * v, (j.z + rnd(-s, s)) * v, rnd(1.4, 2.1), 4, rnd(18, 28), .86, .92, .92, .3, 1, .35, 3); FX.add(this.mouth.x, this.mouth.y, this.mouth.z, (j.x + rnd(-s, s)) * v, (j.y + rnd(-s, s)) * v, (j.z + rnd(-s, s)) * v, .35, 4, 9, .8, .75, .7, .16, 2, .3); }
    this.burn -= dt; if (G.mode === 'play' && d < 170 && ang < .13 + 6 / Math.max(d, 8)) { P.vel.addScaledVector(j, 60 * dt); if (this.burn < 0) { this.burn = .35; hurtRide(5, 'Boiling steam'); FX.bubbles(P.pos, 10, 5, .4); } } if (this.t < 0) this.go('hunt', rnd(2.5, 4));
  },
  solid() { if (G.mode !== 'play' || !this.on) return; for (const p of this.parts) if (Beasts.push(p.pos, p.r * .92)) { const h = p.bone.name.startsWith('foot') && this.feet[p.bone.name === 'footL' ? 0 : 1]; if (h && h.k < 1 && h.k > .3 && G.t > (this.kick || 0)) { this.kick = G.t + 2; hurtRide(10, 'Kicked'); P.vel.addScaledVector(_a.copy(P.pos).sub(p.pos).normalize(), 30); Sound.hit(); } } },
  // rotate a limb so that it points from a to b, with its front towards `front`
  aim(bone, i, j, a, b, front) {
    const R = this.rest, y0 = _k1.copy(R[j]).sub(R[i]).normalize(), basis = (y, f, m) => { _k2.crossVectors(y, f).normalize(); _k3.crossVectors(_k2, y); return m.makeBasis(_k2, y, _k3); }; const q0 = _q0.setFromRotationMatrix(basis(y0, _k4.set(0, 0, 1), _m0)).invert(), q1 = _q1.setFromRotationMatrix(basis(_k1.copy(b).sub(a).normalize(), front, _m0)); q1.multiply(q0); const w = q1.clone(); bone.parent.getWorldQuaternion(_q0).invert(); bone.quaternion.copy(_q0.multiply(q1)); return w;
  },
  pose(dt) {
    const b = this.b, F = this.feet, t = G.t, set = (k, x, y = 0, z = 0) => b[k].quaternion.setFromEuler(_eu.set(x, y, z, 'YXZ')); this.jaw = damp(this.jaw, this.jawTo, 4, dt); this.arm = damp(this.arm, this.armTo, 2, dt); this.crouch = damp(this.crouch, this.crouchTo || 0, this.alive() ? 2 : .7, dt);
    const g0 = F[0].p.y, g1 = F[1].p.y, lift = F.find(f => f.k < 1), side = lift ? lift.s * Math.sin(lift.k * Math.PI) : 0; this.lean = damp(this.lean || 0, side, 2.5, dt); const rest=this.resting||0, fall = this.dead || rest;
    this.lids.value=rest;
    const breath=Math.sin(t*.93)*rest;
    const gy = Math.min(groundAt(F[0].p.x, F[0].p.z), groundAt(F[1].p.x, F[1].p.z)) + 5; this.base = this.base === undefined ? gy : damp(this.base, gy, 1.4, dt);
    b.hips.position.set(this.pos.x - Math.cos(this.yaw) * this.lean * 5, this.base + 81 - this.crouch - fall * 42 + rest*(-7+breath*1.6) + Math.abs(this.lean) * 2.5, this.pos.z + Math.sin(this.yaw) * this.lean * 5); b.hips.quaternion.setFromEuler(_eu.set(.05 + fall * .3, this.yaw + this.lean * .05, this.lean * .035, 'YXZ'));
    // Hold the head on the locked aim point during the discharge.
    const aim=this.state==='beam'||this.state==='prime'?this.beamAim:P.pos;
    const look = this.alive() && this.angry && G.mode === 'play', dx = aim.x - b.hips.position.x, dz = aim.z - b.hips.position.z, y = look ? clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -.9, .9) : Math.sin(t * .23) * .25, x = look ? clamp(-Math.atan2(aim.y - this.mouth.y, Math.max(Math.hypot(dx, dz) - 60, 20)), -.78, 1.1) : .06 + Math.sin(t * .31) * .05; this.look.x = damp(this.look.x, x, 1.5, dt); this.look.y = damp(this.look.y, y, 1.5, dt);
    const br = Math.sin(t * .9) * .012 + breath*.022, L = this.look; set('spine', -.055 + br + this.crouch * .012 + fall * .35, L.y * .2 - this.lean * .05, -this.lean * .03); set('chest', .05 - br + this.crouch * .01 + fall * .3 - this.arm * .12, L.y * .25 - this.lean * .06 + .075*(this.swing||0), -this.lean * .03); set('neck', L.x * .45 + fall * .2 + rest*.19, L.y * .3); set('head', L.x * .55 - this.jaw * .18, L.y * .3, Math.sin(t * .4) * .02); set('jaw', this.jaw);
    const slope = clamp((groundAt(this.pos.x - Math.sin(this.yaw) * 120, this.pos.z - Math.cos(this.yaw) * 120) - this.base) / 120, -.1, .6); for (let i = 1; i < 6; i++) set('tail' + i, slope * (i < 3 ? .42 : .06) + (i === 1 ? .05 + fall * .1 : 0), Math.sin(t * .55 - i * .7) * .075 - this.lean * .04);
    // A planted foot drifts back relative to the hips. Its arm swings forward,
    // with a slight delay in the forearm and a loose wrist on the return stroke.
    const step=F.reduce((sum,f)=>sum+f.s*((f.p.x-this.pos.x)*Math.sin(this.yaw)
      +(f.p.z-this.pos.z)*Math.cos(this.yaw)),0);
    this.swing=damp(this.swing||0,clamp(step/37,-1,1)*smooth(0,8,Math.abs(this.sp)),5,dt);
    this.follow=damp(this.follow||0,this.swing,3.2,dt);
    for(const [s,k] of [['L',1],['R',-1]]){
      // Let the scapula roll with the stride. Relax the fingers below the elbow,
      // then open both shoulders for a roar or a sustained discharge.
      const stride=k*this.swing, trail=k*this.follow, roll=Math.sin(t*1.1+k*.4);
      const spread=Math.max(this.arm,this.jaw*.88);
      set('arm'+s,.12+.24*stride-.21*spread-.34*fall+.025*roll,
        k*(.15+.11*stride),k*(-.065+.41*spread+.025*roll));
      set('fore'+s,-.51+.13*trail-.20*spread-.28*rest,k*.13,-k*.14);
      set('hand'+s,.26-.14*trail+.15*spread+.05*roll,k*.12,k*.07);
    }
    this.mesh.updateMatrixWorld(true);
    // legs: bend the knee so that the ankle meets the planted foot
    for (const f of F) {
      const s = f.s > 0 ? 'L' : 'R', i = f.s > 0 ? 17 : 20, R = this.rest, l1 = R[i].distanceTo(R[i + 1]), l2 = R[i + 1].distanceTo(R[i + 2]), hip = b['leg' + s].getWorldPosition(_h0), fw = _h1.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)), heel = f.k < 1 ? Math.sin(f.k * Math.PI) * .45 : 0, ank = _h2.copy(f.p).setY(f.p.y + 15 + heel * 6).addScaledVector(fw, -2), v = _h3.copy(ank).sub(hip), D = clamp(v.length(), 12, (l1 + l2) * .998); v.normalize(); ank.copy(hip).addScaledVector(v, D);
      const a = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), pole = _h4.copy(fw).addScaledVector(v, -fw.dot(v)).normalize(), knee = _h5.copy(hip).addScaledVector(v, Math.cos(a) * l1).addScaledVector(pole, Math.sin(a) * l1); this.aim(b['leg' + s], i, i + 1, hip, knee, fw); b['leg' + s].updateMatrixWorld(true); this.aim(b['shin' + s], i + 1, i + 2, knee, ank, fw); b['shin' + s].updateMatrixWorld(true);
      b['shin' + s].getWorldQuaternion(_q0).invert(); b['foot' + s].quaternion.copy(_q0.multiply(_q1.setFromEuler(_eu.set(heel, f.yaw, 0, 'YXZ')))); b['foot' + s].updateMatrixWorld(true);
    }
    // Curl along a horizontal arc. Specify each segment's heading in body space
    // so turning one shoulder does not also roll the neck or twist the tail.
    if(rest>.0001){
      const heading=(name,yaw,pitch,roll=0)=>{
        const bone=b[name];
        const target=new THREE.Quaternion().setFromEuler(_eu.set(pitch,yaw,roll,'YXZ'));
        const parent=frames.get(bone.parent);
        frames.set(bone,target.clone());
        if(parent) target.premultiply(parent.clone().invert());
        bone.quaternion.slerp(target,rest);
      };
      const frames=new Map();
      heading('hips',this.yaw,1.04);
      heading('spine',this.yaw+.32,1.04+.027*breath);
      heading('chest',this.yaw+.8,1.19+.025*breath);
      heading('neck',this.yaw+1.44,1.31);
      heading('head',this.yaw+2.27,.07);
      for(const [i,angle] of [.55,1.18,1.83,2.47,1.93].entries())
        heading('tail'+(i+1),this.yaw-angle,i===4?-.18:.235,[-.08,-.18,-.35,-.76,-1.66][i]);
      for(const [s,k] of [['L',1],['R',-1]]){
        heading('arm'+s,this.yaw+(k>0?.13:1.23),-.72,k*.13);
        heading('fore'+s,this.yaw+(k>0?1.19:2.1),-1.04,-k*.28);
        heading('hand'+s,this.yaw+1.7,-1);
        heading('leg'+s,this.yaw+.68,-.64,k*.23);
        heading('shin'+s,this.yaw+.25,-1.94,k*.12);
        heading('foot'+s,this.yaw+.6,.06);
      }
      this.mesh.updateMatrixWorld(true);
    }
    for (const p of this.parts) p.pos.copy(p.o).applyMatrix4(p.bone.matrixWorld); for (const v of this.vents) v.pos.copy(v.o).applyMatrix4(v.bone.matrixWorld); this.mouth.set(0, -9-10*this.jaw, 23).applyMatrix4(b.head.matrixWorld);
    this.u.x = this.heat; this.u.y = this.charge; this.u.z = this.flash || 0;
    // Steam escapes between the plates except during atomic breath.
    if (this.mesh.visible && this.alive() && !this.u.w) this.vents.forEach((v, i) => { if (i < 5 && rnd() < dt * (i ? 1.6 : 4) * (.6 + this.heat)) { const w = v.pos.y > SURF; FX.add(v.pos.x, v.pos.y, v.pos.z, rnd(-2, 2), w ? rnd(8, 13) : rnd(6, 10), rnd(-2, 2), 6, v.w * .35, v.w * 1.9, .1, .085, .09, .5, 1, .2); } });
  },
  sleep(dt) { // it slumps where it stands, cools, and wakes when nobody is watching
    this.angry = false; this.dead = damp(this.dead || 0, 1, .7, dt); this.heat = damp(this.heat, 0, .5, dt); this.charge = -1; this.jawTo = .12; for (const f of this.feet) { f.k = 1; f.p.y = groundAt(f.p.x, f.p.z); } this.pose(dt); this.solid();
    if (this.t < 0 && !this.on) { Cinder.resetShelf(); this.cd=5; }
  },
};
const _k1 = V(), _k2 = V(), _k3 = V(), _k4 = V(), _h0 = V(), _h1 = V(), _h2 = V(), _h3 = V(), _h4 = V(), _h5 = V(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _m0 = new THREE.Matrix4();
Beasts.L.push(Kaiju);
