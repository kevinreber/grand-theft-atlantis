// The Locker Bell. Save only the next waypoint so leaving and returning is safe.
// A drowned harbour pilot. Reuse the adult mesh for the face, cropping
// at the collar before adding the salt beard, watch cap and pea coat.
function lockerCaptain() {
  const coat='#18323c', trim='#52696b', brass='#bc965e', boot='#241e20', g=[];
  const face=merBody(3,[]).scale(2,2,2).translate(0,1.59-.947*2.5,-3.15);
  const p=face.attributes.position, colors=face.attributes.color, keep=[];
  for(let i=0;i<p.count;i++){
    const shade=.24+colors.getX(i)*.85;
    colors.setXYZ(i,.29*shade,.65*shade,.56*shade);
  }
  for(let i=0;i<face.index.count;i+=3){
    const tri=Array.from(face.index.array.subarray(i,i+3));
    if(tri.every(j=>p.getY(j)>1.09 && p.getZ(j)>-.539 && Math.abs(p.getX(j))<.46)) keep.push(...tri);
  }
  face.setIndex(keep);
  g.push(face.toNonIndexed());
  const wool=(z,a,x)=>col(coat).lerp(col(trim),.12+.08*Math.cos(27*x+z*3));
  g.push(solidLoft([[-1.24,.78,.54],[-.8,.71,.49],[-.28,.59,.43],[.5,.79,.48],[.82,.81,.41],[1,.44,.34]],30,36,wool).rotateX(-Math.PI/2),
    cyl(.64,.67,.18,32,boot,mat(0,-.27,0,0,0,0,1,1,.75)),
    box(.23,.14,.054,brass,mat(0,-.27,.495)),
    cyl(.48,.42,.39,32,coat,mat(0,1.05,-.09)),
    ball(1,coat,mat(0,1.97,-.07,-.13,0,0,.437,.31,.525),32),
    cyl(.44,.45,.155,40,'#293c44',mat(0,1.898,-.041,-.12,0,0,1,1,1.19)),
    ball(1,boot,mat(0,1.849,.45,.08,0,0,.42,.034,.27),28),
    ball(.09,brass,mat(0,1.978,.485,0,0,0,1,1,.33),16));
  for(const s of [-1,1]){
    const x=s*.141;
    g.push(ball(.072,'#233e40',mat(x,1.59,.3),16),
      ball(.032,lit('#73fadb',2),mat(x,1.59,.368),12),
      taper([[s*.045,1.656,.37],[s*.16,1.683,.354],[s*.256,1.66,.29]],.032,.008,trim),
      taper([[s*.31,1.06,.22],[s*.5,.83,.342],[s*.16,.1,.463]],.129,.015,trim),
      taper([[s*.68,.71,0],[s*.886,.19,.044],[s*.93,-.29,.21]],.236,.16,coat,20,14),
      cyl(.185,.168,.24,18,boot,mat(s*.93,-.34,.23,-.41)),
      cyl(.19,.19,.039,18,brass,mat(s*.93,-.29,.213,-.41)),
      ball(1,boot,mat(s*.93,-.586,.313,-.28,0,0,.13,.215,.13)),
      taper([[s*.34,-.85,0],[s*.38,-1.55,.06],[s*.44,-2.45,0]],.245,.167,'#202736'),
      cyl(.218,.17,.75,20,boot,mat(s*.435,-2.15,0)),
      ball(1,boot,mat(s*.44,-2.54,.128,0,s*.12,0,.207,.185,.39),18));
    for(let i=0;i<5;i++) g.push(ball(.043,brass,mat(s*.25,.61-i*.36,i===2?.463:.477),10));
    for(let i=0;i<32;i++){
      const t=i/32, a=.03+.28*t, z=.425-.254*t*t;
      g.push(taper([[s*a,1.35+.181*t,z-.09],[s*a,1.29,z+.042],[s*a*.86,1.09,z+.094],
        [s*(a*.64+.04*Math.sin(i)),.82+.27*t+.09*Math.sin(i*4),.53-.18*t]],.049,.005,
        ['#74968c','#476969','#73968a','#597976'][i%4],12,5));
    }
  }
  return merge(g);
}

function whiteWhale() {
  const ivory=col('#eee6d4'), grey=col('#788893');
  const hide=(z,a,x,y)=>{
    const fold=Math.sin(z*7+2*Math.sin(y*2)+x)*smooth(5,-3,z);
    const scars=smooth(.84,.99,Math.cos(5*y+2*z+.5*Math.cos(z)))*smooth(8,12,z);
    return ivory.clone().lerp(grey,.15+.38*noise(x+y,z*.64)+.09*fold+.19*scars-.14*smooth(1.4,3,a));
  };
  const g=[solidLoft([[-18,.64,.48],[-15,1,1.22],[-9,2.17,2.31],[-5,2.9,2.9],
    [2,3.85,3.67],[7,4.08,3.88],[11,3.95,3.51,.42],[15,3.61,3.25,.58],
    [16.3,3.16,2.89,.68],[16.75,2.41,2.21,.73],[16.94,.11,.13,.77]],132,72,hide),
    solidLoft([[6,2.1,.54,-2.71],[9,1.94,.71,-3.08],[14,1.31,.45,-2.92],[15.9,.3,.19,-2.62]],36,22,hide),
    ball(1,grey,mat(-1,3.802,14,0,0,0,.42,.1,.62))];
  for(let i=0;i<5;i++) g.push(ball(1,'#acb1aa',mat(0,2.83-i*.32,-4.6-i*1.66,0,0,0,.65-i*.09,.83-i*.12,1.49-i*.15)));
  for(const s of [-1,1]){
    g.push(solidLoft([[0,1.26,.34],[2,1.59,.31,0],[4,1.33,.23,0],[6,.76,.14,0],[7,.05,.03,0]],28,14,hide)
        .rotateY(s*1.93).translate(0,0,-18.1),
      solidLoft([[-4,.08,.05],[-3,.67,.22],[-1,1,.36],[1,.71,.27]],22,14,hide)
        .rotateY(-s*.57).rotateZ(-s*.46).translate(s*3,-1.8,5.6),
      ball(1,'#697379',mat(s*3.796,-1.31,7.3,0,0,-s*.32,.21,.34,.57),22),
      ball(.207,BLACK,mat(s*3.948,-1.34,7.3),18),
      ball(.048,ivory,mat(s*4.115,-1.25,7.34)),
      taper([[s*3.65,-1.64,8],[s*2.46,-2.52,10],[s*1.53,-2.55,13],[s*.82,-2.53,15.64]],.082,.038,'#514949'));
  }
  return merge(g);
}

// Built small and shown at four times the size: the body fills the trench floor.
const KRAKEN_SIZE = 4;
function krakenBody() {
  const skin = (dark, light) => { const a = col(dark), b = col(light); return (x, y, z) => a.clone().lerp(b, clamp(.5 + .3 * Math.sin(x * 1.7 + Math.sin(y * 1.3) * 2) + .3 * Math.sin(z * 1.9 + y * .8), 0, 1)); };
  const g = [ball(1, skin('#7a2c4a', '#b8506a'), mat(0,4,0,0,0,0,9,13,9), 56), ball(1, skin('#8f3750', '#c4637a'), mat(0,-4,2,0,0,0,11,7,10), 56)];
  const eye = col('#ffa634').multiplyScalar(1.5); // above 1, so the eyes glow in the dark
  for (const s of [-1,1]) g.push(ball(2.1, eye, mat(s*5,-2,10), 28), ball(1.6, BLACK, mat(s*5,-2,11.4,0,0,0,.32,1,.65), 20),
    ball(1, '#7a2c4a', mat(s*5,.75,10,.3,0,-s*.25,2.6,.7,2.2), 24));
  return merge(g);
}
function krakenArm(i) {
  const path = [[6,-6,0],[15,-9,1],[23,-4,2],[28,6,0],[25,15,-3],[20,16,-4],[19,12,-3]], curve = new THREE.CatmullRomCurve3(path.map(p => V(...p)));
  const parts = [taper(path, 3.2, .12, i % 2 ? '#c2506a' : '#9c3f5c', 56, 18)];
  for (let j = 0; j < 17; j++) { const t = .12 + j * .05, p = curve.getPointAt(t), r = lerp(3.2, .12, t); parts.push(ball(r * .34, '#de997f', mat(p.x, p.y, p.z + r * .9, 0, 0, 0, 1, 1, .5), 10)); }
  return merge(parts);
}

// A coral lunch counter and a pineapple garden float beside the old pier.
function bellPier() {
  const g = [cyl(18,17,1,32,'#534240',mat(0,-.5,0))];
  for (let i = -16; i <= 16; i++) {
    const length = 2 * Math.sqrt(17.5 ** 2 - i*i);
    g.push(box(length,.1,.96,i%2 ? '#896048' : '#734d37',mat(0,.04,i)));
  }
  for (let x = -15; x <= 15; x += 5) g.push(cyl(.43,.6,32,8,'#544039',mat(x,-16,0)));
  g.push(cyl(5,4,3.2,16,'#296978',mat(-8,1.6,-3)), cyl(1,6,2,16,'#bd4938',mat(-8,7,-3)));
  g.push(cyl(5.3,5.3,.32,20,'#fbd393',mat(-8,3.2,-3)),cyl(6,6,.32,20,'#fbd393',mat(-8,6,-3)));
  for (let i = -2; i <= 2; i++) {
    const x = -8 + 6.7 * Math.sin(i*.46), z = -3 + 6.7 * Math.cos(i*.46);
    g.push(cyl(.18,.4,1.6,8,'#294956',mat(x,.9,z)),cyl(.74,.64,.3,12,'#ec6442',mat(x,1.82,z)));
  }
  for (const s of [-1,1]) {
    g.push(cyl(.23,.23,3,8,'#e5cb99',mat(-8+s*3,4.5,-3)));
    // A pair of lobster claws over the counter.
    g.push(fin([0,0,s*1,1,s*.9,2,s*.38,1.3,0,2,-s*.2,.9],.18,'xz','#f56440',mat(-8+s*.5,6,2.9,-Math.PI/2)));
  }
  for (let i = 0; i < 3; i++) {
    const x = 7 + i * 2.5;
    g.push(ball(1,'#d59536',mat(x,1.65,-3,0,0,0,1,1.61,1)));
    for (let j = -2; j <= 2; j++) g.push(cyl(.01,.29,2,5,'#4c9965',mat(x+j*.32,3.52,-3,0,0,-j*.36)));
  }
  return merge(g);
}

const Locker = {
  init() {
    const pier = V(487, groundAt(487,390)+17,390);
    const whale = V(546,68,481), beast = V(KRAKEN.x,KRAKEN.y+38,KRAKEN.z);
    const material = new THREE.MeshLambertMaterial({vertexColors:true});
    const place = (geo, p, m = material) => {
      const obj = new THREE.Mesh(geo,m); obj.position.copy(p); G.scene.add(obj); return obj;
    };
    this.pier = place(bellPier(), pier);
    colCyl(pier.x,pier.z,18,pier.y-1,pier.y);
    colCyl(pier.x-8,pier.z-3,5,pier.y,pier.y+7);
    this.jones = place(lockerCaptain(),pier.clone().add(V(0,3,5)));
    this.whale = place(whiteWhale(),whale,bodyMat(1)); this.whale.material.uB.value.y = .38;
    this.head = place(krakenBody(),beast); this.head.rotation.y = Math.PI; this.head.scale.setScalar(KRAKEN_SIZE);
    colCyl(beast.x,beast.z,40,KRAKEN.y-5,beast.y+4); colCyl(beast.x,beast.z,31,beast.y,beast.y+58);
    this.arms = [];
    for (let i = 0; i < 8; i++) { // long arms run down the trench, short ones climb its walls
      const arm = place(krakenArm(i),beast), a = arm.rotation.y = (i+.5)*TAU/8, along = (Math.cos(a)*(TR[2]-TR[0]) - Math.sin(a)*(TR[3]-TR[1])) / Math.hypot(TR[2]-TR[0],TR[3]-TR[1]);
      const reach = lerp(2.5,3.7,along*along); arm.scale.set(reach,KRAKEN_SIZE*1.12,lerp(reach,KRAKEN_SIZE,.5)); this.arms.push(arm);
    }
    this.nodes = [this.jones.position,whale.clone().add(V(-6,0,7)),
      beast.clone().add(V(-42,62,-36)),beast.clone().add(V(0,8,-66)),beast.clone().add(V(46,52,-40)),this.jones.position];
    const ring = new THREE.TorusGeometry(3,.24,8,40);
    this.bell = place(merge([cyl(.44,.8,.8,16,'#e0ac49'), ball(.16,'#da9b42',mat(0,-.45,0))]),this.nodes[4]);
    this.marker = place(ring,pier,new THREE.MeshBasicMaterial({color:'#72ffe0'}));
    this.sync();
  },
  sync() {
    this.bell.visible = save.locker !== 5;
    if (save.locker === 6) this.bell.position.copy(this.jones.position).add(V(1.46,.2,.88));
    else this.bell.position.copy(this.nodes[4]);
    this.target = save.locker === 6 ? null : this.nodes[save.side === 'bell' ? save.locker : 0];
    this.marker.visible = !!this.target && !War.on && save.side !== 'club';
    if (this.target) this.marker.position.copy(this.target);
    this.marker.scale.setScalar(save.side === 'bell' && save.locker >= 2 && save.locker <= 4 ? 2.6 : 1); // echoes match the beast
  },
  update(dt) {
    const t = G.t;
    this.whale.material.uB.value.x = t*1.4;
    this.arms.forEach((arm,i) => { arm.rotation.z = .07*Math.sin(t*.5+i); });
    this.sync();
    if (!this.marker.visible || G.mode !== 'play') return;
    this.marker.lookAt(camera.position);
    if (save.side !== 'bell') return;
    const stage = save.locker;
    this.goal = stage === 1 ? 'Listen beside Moby Dick' : stage === 5 ? 'Return the bell to Davy Jones' : 'Echo '+(stage-1)+'/3 • swim in on teal';
    this.fill = stage / 6;
    this.marker.material.color.set('#72ffe0');
    if (stage >= 2 && stage <= 4) {
      const phase = (G.t + stage * 1.7) % 5, danger = phase < 2;
      this.fill = danger ? phase/2 : (5-phase)/3;
      if (danger) {
        this.marker.material.color.set('#ff5849');
        this.goal = 'Kraken surge • stay 16 m clear';
        if (near(P.pos,this.target,16) && t >= (this.hitAt || 0)) {
          this.hitAt = t+2; hurtRide(14,'Kraken surge');
          P.vel.y += 14; FX.bubbles(P.pos,20,4,.4);
        }
        return;
      }
    }
    if (near(this.target,P.pos,stage===5 ? 6 : 10)) this.advance();
  },
  advance() {
    const stage = save.locker || 0;
    this.target = this.nodes[stage];
    this.goal = '';
    save.locker = stage + 1;
    FX.bubbles(this.target,26,5,.5);
    if (stage===0) ui.phone('Davy Jones','Moby Dick swallowed my bell. Follow the teal J to the white whale and listen for it.');
    if (stage===1) ui.phone('Vinnie','That’s no bell in his belly. The Kraken below is ringing it! I’ll swim through the three echoes.');
    if (stage===2 || stage===3) ui.note('The Locker Bell', (stage-1)+' of 3 echoes found');
    if (stage===4) ui.phone('Vinnie','Got the bell. Back to Jones before the Kraken asks for an encore.');
    if (stage===5) {
      delete save.side; P.cash += 750; ui.big('THE LOCKER BELL','#72ffe0','S$750',4);
      ui.phone('Davy Jones','The Kraken rang once for every stolen anchor. Funny how your cousin never asked which one.');
    }
    store(); this.sync();
  },
  radar(edge) {
    if (this.marker.visible) edge(this.target.x,this.target.z,12,'#72ffe0','J');
  }
};
