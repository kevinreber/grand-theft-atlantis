// Five connected jobs from the seismologist on the Pearl Heights crossing.
// Cinder owns the monster's movement. Here we own the route, not its clock.
const CinderJobs = {
  name: 'Dr. Isla Fault', color: '#ff9e43', hostAt: V(-168, 23, -168),
  missions: [
    { name: 'Let Sleeping Gods Lie', pay: 500,
      line: 'The shakes started out west. Follow the orange Q to the Cinder Shelf. Hold still by each of my three instruments.' },
    { name: 'The Nuclear Option', pay: 1000,
      line: 'A heartbeat. Barnaclysm. The Navy wired a test reactor to his spine! Slip past both locks on green, then steal the core.' },
    { name: 'Code Blue', pay: 1500,
      line: 'That reactor was his pacemaker! Take the core back to Atlantis. Get the evacuation sirens online before he flattens the place.' },
    { name: 'Clash of the Titans', pay: 2000,
      line: 'The core sings when it gets wet. Turn up the sonar buoys and lead him to the Kraken. It owes me a favour.' },
    { name: 'Return to the Abyss', pay: 3000,
      line: 'The Kraken has him pinned. Reverse the two coolers. Drop the core into the trench on green to put him back to sleep.' }
  ],
  get active() { return save.side === 'cinder'; },
  get mission() { return save.cinderMission || 0; },
  get stage() { return save.cinderStage || 0; },
  get done() { return this.mission >= this.missions.length; },
  get target() { return this.active && !this.done ? this.paths[this.mission][this.stage] : this.hostAt; },
  init() {
    VOICES[this.name] = { like: /serena|karen|samantha/i, pitch: .89, rate: 1.02 };
    const shelf = (dx, y, dz) => V(CINDER.x + dx, y, CINDER.z + dz);
    this.paths = [
      [shelf(220, 46, 135), shelf(135, 52, -90), shelf(-95, 67, -140)],
      [shelf(-148, 47, 0), shelf(-94, 66, 115), shelf(30, 72, 132)],
      [V(0, 46, -336), V(0, 28, -168), V(168, 32, -168), V(168, 62, 0), V(336, 50, 0), V(475, 44, 0)],
      [V(510, 64, 96), V(510, 79, 263), V(560, 101, 451)],
      [kPt(-134, -70, 120), kPt(-40, -101, 45), kPt(-40, -114, -73)]
    ];
    for (const path of this.paths) for (const p of path) collide(p, 6);
    this.host = new THREE.Mesh(merGeo({ id: 1, tail: '#c05e26', silver: true }), bodyMat(1, { mer: true }));
    this.host.scale.setScalar(1.55); this.host.position.copy(this.hostAt); this.host.material.uB.value.y = .1;
    const lit = new THREE.MeshBasicMaterial({ color: this.color, toneMapped: false });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 8, 52), lit);
    const shell = [cyl(1.12, 1.55, 1, 12, '#273946', mat(0,-1.7,0))];
    for (const side of [-1, 1]) {
      shell.push(cyl(1.18, 1.18, .3, 16, '#a2b4c2', mat(0,side*1.18,0)),
        box(.19, 2.4, .23, '#cf8e45', mat(side*1.05,0,0)));
    }
    this.probe = new THREE.Mesh(merge(shell), CAR_MAT);
    this.light = new THREE.Mesh(new THREE.IcosahedronGeometry(.93,1), lit);
    this.probe.add(this.light);
    G.scene.add(this.host,this.ring,this.probe);
    // The evacuation clock is local to a single run. Never reload halfway
    // through a timed run with a fresh clock at the last gate.
    if (this.mission === 2) delete save.cinderStage;
    this.clearRun();
    this.sync();
  },
  clearRun() {
    this.elapsed = 0; this.held = 0; this.fill = 0; this.goal = ''; this.shockAt = 0;
  },
  offer() { return !this.done && near(P.pos,this.hostAt,11); },
  accept() {
    const go = () => {
      Cinder.resetShelf();
      save.side = 'cinder';
      this.clearRun();
      this.restore();
      SideJobs.sync(); Locker.sync(); this.sync();
      ui.big(this.missions[this.mission].name.toUpperCase(), this.color, 'Follow Q • '+(this.mission + 1)+'/5', 3);
      store();
    };
    if (this.mission || this.stage) { go(); ui.phone(this.name,this.missions[this.mission].line); return; }
    Talk.start({ id:'cinder', who:this.name, host:this.host, eye:1.4, reach:2.1, size:.62, done:go, lines:[
      [this.name, 'Can you feel that? Every forty seconds the ocean floor moves exactly six inches.'],
      ['Vinnie', 'My landlord calls that a balcony.'],
      [this.name, 'The Navy says it’s a volcano. Volcanoes don’t roll over in their sleep.'],
      ['Vinnie', 'You want me to go poke it?'],
      [this.name, 'Measure it. There’s a very expensive difference.'],
      [this.name, this.missions[0].line]
    ] });
  },
  restore() {
    // Save/load can restore the monster partway along either march. Never
    // restart a march that is already under way.
    const phase = Cinder.phase;
    if (this.mission === 2 && phase !== 'march' && phase !== 'city') Cinder.rampage();
    if (this.mission === 3 && !this.stage && phase !== 'city' && phase !== 'march') Cinder.rampage();
    if ((this.mission === 4 || (this.mission === 3 && this.stage)) && phase !== 'lure' && phase !== 'clash') Cinder.lure();
  },
  drop() {
    if (this.mission === 2) delete save.cinderStage;
    if (this.mission >= 2) Cinder.rest();
    this.clearRun();
  },
  reset() {
    if (this.active) this.drop();
    delete save.cinderMission; delete save.cinderStage;
    this.clearRun();
  },
  sync() {
    const on = this.active, m = this.mission, s = this.stage;
    this.ring.visible = !this.done && !Talk.on && !War.on && (on || !save.side);
    this.probe.visible = this.ring.visible && on && m !== 2;
    if (!this.ring.visible) return;
    this.ring.position.copy(this.target);
    this.ring.scale.setScalar(!on ? 4 : m === 2 ? 14 : 10);
    this.ring.lookAt(camera.position);
    this.probe.position.copy(this.target);
    this.light.rotation.y = G.t;
    this.host.material.uB.value.x = G.t * 2;
    this.pulse = on && (m === 1 && s < 2 || m === 4 && s === 2);
    this.hot = this.pulse && (G.t + s * 2) % 6 < 2;
    this.ring.material.color.set(this.pulse ? (this.hot ? '#ff414c' : '#4efab2') : this.color);
  },
  advance() {
    const m = this.mission, path = this.paths[m];
    this.held = 0;
    FX.bubbles(this.target, 20, 5, .5);
    Sound.star();
    if (this.stage + 1 < path.length) {
      if (m === 2 && !this.stage) this.elapsed = 0;
      if (m === 3 && !this.stage) Cinder.lure();
      save.cinderStage = this.stage + 1;
      if (m === 0) ui.phone(this.name, this.stage === 1 ? 'Heat from the vent. Normal. What is that thumping?' : 'Those two peaks are moving together. Get me one more reading.');
    } else {
      const job = this.missions[m];
      P.cash += job.pay;
      save.cinderMission = m + 1;
      delete save.cinderStage;
      this.clearRun();
      if (m === 1) Cinder.wake('story');
      if (this.done) {
        delete save.side;
        Cinder.rest();
        ui.phone(this.name, 'Pulse steady. He’s going home. I’ve filed my report. The Navy owes us one mountain.');
      } else ui.phone(this.name, this.missions[this.mission].line);
      ui.big(job.name.toUpperCase(), this.color, money(job.pay) + (this.done ? ' • Case closed' : ' • Next: '+this.missions[this.mission].name), 4);
    }
    SideJobs.sync(); Locker.sync(); store();
  },
  update(dt) {
    if (!this.active || G.mode !== 'play' || War.on) return;
    const m = this.mission, s = this.stage, path = this.paths[m], d = this.target.distanceTo(P.pos);
    this.fill = s / path.length;
    if (m === 2 && Cinder.phase === 'stir') {
      this.goal = 'Get clear • Barnaclysm is waking';
      return;
    }
    this.restore();
    if (this.hot) {
      this.held = 0;
      this.goal = 'Red discharge • keep 16 m clear';
      if (d < 16 && G.t >= this.shockAt) {
        this.shockAt = G.t + 2;
        const out = P.pos.clone().sub(this.target);
        if (!out.lengthSq()) out.y = 1;
        P.vel.addScaledVector(out.normalize(), 22); hurtRide(12,'Core discharge');
      }
      return;
    }
    if (m === 2) {
      if (Cinder.phase !== 'city') {
        const distance = Math.round(Math.hypot(Kaiju.pos.x, Kaiju.pos.z + 470));
        this.goal = 'Reach north Atlantis • monster '+distance+' m out';
        return;
      }
      if (s) {
        this.elapsed += dt;
        if (this.elapsed >= 65) {
          delete save.cinderStage; this.clearRun(); this.sync(); store();
          ui.note('Sirens went offline','Try again at the first gate');
          return;
        }
      }
      this.goal = s ? 'Escape • gate '+(s+1)+'/6 • '+Math.ceil(65-this.elapsed)+' s' : 'Cross gate 1 to start the 65 s escape';
      if (d < 14) this.advance();
      return;
    }
    if (m === 3 && !s && Cinder.phase !== 'city') { this.goal = 'Stand by at the first buoy for Barnaclysm'; return; }
    if ((m === 3 && s === 2 || m === 4) && Cinder.phase !== 'clash') {
      this.goal = 'Draw him to the Kraken • '+Math.round(Math.hypot(Kaiju.pos.x-470,Kaiju.pos.z-425))+' m left';
      return;
    }
    if (m === 1 && s === 2 && P.veh) { this.goal = 'Leave your ride to steal the core'; return; }
    const action = m === 0 ? 'Read tremor '+(s+1)+'/3' :
      m === 1 ? (s === 2 ? 'Steal the experimental core' : 'Green • bypass lock '+(s+1)+'/2') :
      m === 3 ? 'Amplify sonar '+(s+1)+'/3' : s === 2 ? 'Green • release the core' : 'Reverse cooler '+(s+1)+'/2';
    const seconds = m === 0 ? 3 : this.pulse ? 1 : 2;
    this.held = d < 10 ? this.held + dt : 0;
    this.fill = (s + this.held / seconds) / path.length;
    this.goal = action+' • stay close '+Math.ceil(Math.max(0,seconds-this.held))+' s';
    if (this.held >= seconds) this.advance();
  },
  radar(edge) {
    if (this.ring.visible) edge(this.target.x, this.target.z, 12, this.color, 'Q');
  },
  journal() {
    return '   ·   Q   '+this.mission+'/5  '+(this.done ? 'Barnaclysm at rest' : this.missions[this.mission].name);
  }
};
