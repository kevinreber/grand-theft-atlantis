// The Locker Bell. Save only the next waypoint so leaving and returning is safe.
function lockerCaptain() {
  const coat = '#163642', brass = '#c7974c', ghost = '#8df5cf', g = [
    cyl(.68, .92, 1.9, 12, coat, mat(0, 0, 0)),
    cyl(.81, .86, .16, 12, brass, mat(0, -.38, 0)),
    ball(.57, ghost, mat(0, 1.4, 0, 0, 0, 0, 1, 1.22, 1)),
    cyl(1.04, 1, .12, 3, brass, mat(0, 1.94, 0)),
    cyl(.96, 1.05, .25, 3, coat, mat(0, 2.08, 0)),
    cyl(.57, .69, .43, 12, coat, mat(0, 2.18, 0)),
    ball(.115, brass, mat(0, 2.13, .93))
  ];
  for (const s of [-1, 1]) {
    g.push(ball(.14, BLACK, mat(s * .22, 1.5, .5)), ball(.065, '#bffff0', mat(s * .22, 1.5, .62)),
      taper([[s * .51,.7,0],[s * .94,.28,.12],[s * 1.44,.76,.88]], .28,.16,coat),
      ball(.19, ghost, mat(s * 1.44,.76,.88)),
      taper([[s * .45,-.7,0],[s * .38,-1.52,.1],[s * .6,-2.4,.1]], .34,.22,coat),
      box(.56,.38,.93,coat,mat(s * .6,-2.46,.23)));
    for (let i = 0; i < 3; i++) g.push(ball(.068, brass, mat(s * .27, .56 - i * .32, .68)));
  }
  for (let i = -3; i <= 3; i++) g.push(taper([[i*.122,1.28,.38],[i*.13,.95,.64],[i*.14,.24+Math.abs(i)*.17,.9]], .14,.01,'#539a92'));
  return merge(g);
}

function whiteWhale() {
  const ivory = col('#e3e0d1'), grey = col('#98a9ac');
  const g = [solidLoft([[-18,.63,.46],[-12,1.54,1.4],[-4,3.7,3.2],[4,4.3,4],
    [9,4.1,4],[15,3.5,3.35,.6],[16,2.9,2.8,.7]], 60, 32,
    (z,a) => ivory.clone().lerp(grey, .28 * (1 + Math.cos(a)) + .05 * Math.sin(z*3+a*7))),
    ball(1, ivory, mat(0,-2.88,10,0,0,0,1.85,.69,5.1), 20),
    ball(1, grey, mat(0,3,-6,0,0,0,.7,.72,2))];
  for (const s of [-1,1]) {
    g.push(fin([0,1,s*3,.2,s*7,-3.6,s*3,-3,0,-1.7], .37,'xz',ivory,mat(0,0,-18)),
      fin([0,1,s*3,-2,s*3.3,-4,0,-2], .32,'xz',grey,mat(s*3,-1.6,5,0,0,-s*.45)),
      ball(.26, BLACK, mat(s*3.98,-1.17,7.5)));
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
