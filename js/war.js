// ---------------------------------------------------------------------------
// war.js: "The War Above". Missions, the surface navy and leaping at boats.
// The plot, including the parts not built yet, is in STORY.md.
// ---------------------------------------------------------------------------
const HAM = 'Cousin Hammer', ADM = 'Admiral Rod Fisher';
// Combat stages clear when all enemies sink. Jobs track separate objectives.
// at = where Hammer waits. site = the middle of the fight.
const MISSIONS = [
  { name: 'Bad Buoys', at: [0, 84], site: [0, 126], pay: 500, call: 'Come and see me at the yellow marker, cuz. Somebody has parked something on our sky.',
    brief: [
      ['Vinnie', 'Three years inside, cousin, and the first thing you do is send me to work. What is it?'],
      [HAM, 'Look up. Humans. Their navy hung five sonar buoys over Downtown while we were asleep.'],
      ['Vinnie', 'So they are listening. Let them listen.'],
      [HAM, 'They are drawing a map, Vinnie. Once they know where we live, the torpedoes come next.'],
      ['Vinnie', 'Then I go up there and bite them.'],
      [HAM, 'Not from below. The hull is armour. The top is all glass.'],
      [HAM, () => TOUCH ? 'Get up near the surface, hold Boost and Up together, and leap right out of the water. Land on the first buoy. Then smash the other four.' : 'Get up near the surface, hold Shift and Space together, and leap right out of the water. Land on the first buoy. Then smash the other four.']],
    stages: [
      { goal: 'Leap out of the water and land on the buoy', spawn() { War.buoy(0, 126); } },
      { goal: 'Smash the other sonar buoys', say: [HAM, 'Beautiful! Four more. You can steer a bit while you fly.'], spawn() { for (const [x, z] of [[60, 90], [48, 176], [-58, 168], [-62, 78]]) War.buoy(x, z); } }],
    end: [[ADM, 'This is Admiral Rod Fisher of the Surface Navy. Somebody down there stole my golden anchor. Return it, or we fish.'], [HAM, 'Golden anchor? Never heard of it. Stop looking at me like that.']] },
  { name: 'Sub Standard', at: [540, 90], site: [540, 40], pay: 1000, call: 'Submarines at Rust Harbor! Meet me on the docks, and bring your teeth.',
    brief: [
      [HAM, 'You hear that hum? Submarines, Vinnie. Right here in our harbor.'],
      ['Vinnie', 'How many?'],
      [HAM, 'Two scouts so far. More will come looking when those two stop answering.'],
      ['Vinnie', 'And I am supposed to sink them with what?'],
      [HAM, 'Your teeth. Four bites cracks one open. Their torpedoes follow you, but they turn like a shopping trolley.'],
      [HAM, 'Sink the two scouts, then sink whoever comes after them. Lead a torpedo back into a sub if you can, and use your ink when they get too close.']],
    stages: [
      { goal: 'Sink the scout submarines', spawn() { War.sub(500, 60, -60); War.sub(590, 70, -40); } },
      { goal: 'Sink the second wave', say: [HAM, 'Three more coming down from the surface!'], spawn() { War.sub(470, 110, 30); War.sub(560, 120, -60); War.sub(620, 110, 60); } }],
    end: [[ADM, 'Five submarines! Do you know what those cost? Neither do I. Send in the boats.'], [HAM, 'Boats. They stay on top, where they think a fish cannot reach. Adorable.']] },
  { name: 'Gunboat Diplomacy', at: [-40, 600], site: [-40, 620], pay: 1500, call: 'Gunboats are dropping barrels on Smugglers Kelp. That is my kelp, Vinnie! Get over here.',
    brief: [
      [HAM, 'Four gunboats, dropping depth charges on my kelp. My kelp, Vinnie.'],
      ['Vinnie', 'The kelp you told the police you had never seen before?'],
      [HAM, 'People hide in there. Good people. Somebody is going to get killed.'],
      ['Vinnie', 'I tried biting one of those boats. It is solid steel.'],
      [HAM, 'So forget the hull. Leap out and land on the deck, or chomp the gun as you fly over.'],
      [HAM, 'Take out the first boat, then the other three. And never stop underneath one. The orange barrels are the depth charges.']],
    stages: [
      { goal: 'Leap onto the gunboat', spawn() { War.boat(-40, 620, 45, 0); } },
      { goal: 'Sink the rest of the patrol', say: [HAM, 'One down, three to go! Sailors in the water are good for your health, by the way.'], spawn() { for (let i = 0; i < 3; i++) War.boat(-40, 620, 62, i * TAU / 3); } }],
    end: [[ADM, 'Fine. I will do it myself. Set a course for the middle of their silly little city.'], [HAM, 'Uh, cuz? The sun just went out over Downtown.']] },
  { name: 'Sink the Tartar', at: [0, 42], site: [0, 0], pay: 4000, call: 'The admiral brought his flagship, the USS Tartar. It is right over Downtown. This is the big one.',
    brief: [
      [HAM, 'There she is. The USS Tartar. Admiral Fisher brought her here himself.'],
      ['Vinnie', 'That is not a boat. That is a neighbourhood.'],
      [HAM, 'He says we stole his golden anchor, and he will flatten Downtown to get it back.'],
      ['Vinnie', 'Did we steal his golden anchor?'],
      [HAM, 'Look at the ship, Vinnie. Two guns, a radar and a barrel rack. Lose all four and she goes down.'],
      [HAM, 'Sink her two escorts first. Then leap aboard and wreck all four. Even the cops are on your side today. Do not get used to it.']],
    stages: [
      { goal: 'Sink the escorts', spawn() { War.boat(0, 0, 75, 0); War.boat(0, 0, 75, Math.PI); } },
      { goal: 'Leap aboard and wreck the USS Tartar', say: [ADM, 'You again? It is wearing a SHIRT. Why is it wearing a shirt? FIRE!'], spawn() { War.flagship(0, 0); } }],
    end: [[ADM, 'Abandon ship! This is not over, fish! I have a bigger boat! I have SO many bigger boats!'], [HAM, () => save.mix === 'sold' ? 'Cal says you sold his tape. Good. I need a cousin who can keep a secret.' : save.mix === 'aired' ? 'You played that tape live? Promise me the next thing you find stays between us.' : 'Party at the School of Bass. Pink F on your map. If Cal asks about the anchor, you never met me.']] },
  { name: 'Toll Me a Lie', at: [84, 252], site: [210, 210], pay: 1800,
    call: 'The toll cameras caught the anchor thief. Meet me on the Strip. Bring wheels. Any wheels.',
    brief: [
      [HAM, 'I need a favour. The toll cameras took a picture of the anchor thief.'],
      ['Vinnie', 'Good. Then we know who did it.'],
      [HAM, 'We do not want to know who did it. We want the picture gone.'],
      ['Vinnie', 'You told me it caught the thief. Why are we erasing it?'],
      [HAM, 'Because I asked nicely. The booth only keeps six pictures. Give it six new ones and the old one is wiped.'],
      [HAM, 'Take any ride you like and drive it through six gates. The clock starts at the first gate, and you get forty-two seconds.']],
    stages: [
      { goal: 'Get a ride', job: 'race', seconds: 42,
        route: [[84, 13, 168], [168, 13, 168], [252, 24, 168], [252, 13, 84], [336, 13, 84], [336, 13, 252]] }],
    end: [['Officer Ray', 'Nice run. The booth prints a receipt, genius. Your cousin towed that anchor in a stolen cab.'], [HAM, 'Borrowed. I even left the meter running.']] },
  { name: 'On Hold', at: [420, 168], site: [510, 165], pay: 2400,
    call: 'Officer Ray has the towing invoice at Rust Harbor. So does the Navy. Get there first.',
    brief: [
      [HAM, 'I have Officer Ray on the shell phone. Be polite. She still has your file.'],
      ['Officer Ray', 'Vinnie. The salvage office has an invoice for that anchor. I want to know who paid to have it towed.'],
      [HAM, 'Nobody needs to know that.'],
      ['Vinnie', 'I need to know that. What do you want me to do?'],
      ['Officer Ray', 'I can patch in through the harbor relay, but the Navy will see us do it. They will send submarines.'],
      ['Officer Ray', 'Get to the gold circle and stay inside it while the invoice copies. It takes sixteen seconds. Then sink every sub they send.']],
    stages: [
      { goal: 'Reach the harbor relay', job: 'copy', route: [[518, 62, 168]], seconds: 16,
        spawn() { War.sub(560, 75, 120); War.sub(535, 50, 210); } },
      { goal: 'Sink the last interception team', say: ['Officer Ray', 'Got it. Get these subs off my line before I read it to you.'], spawn() { War.sub(576, 89, 168); } }],
    end: [['Officer Ray', 'Salvage order signed by Admiral Fisher. He PAID Hammer to steal it. Then he billed the city for a war.'], [ADM, 'That invoice is classified! Especially the tip.']] },
  { name: 'The Family Jewel', at: [420, 336], site: [405, 336], pay: 3500,
    call: 'The Navy wants its evidence back. Meet me by the east garage. I owe you the truth.',
    brief: [
      ['Vinnie', 'Talk, cousin. Fisher paid you to steal his own anchor. I have seen the invoice.'],
      [HAM, 'He wanted a war, and he needed a reason. I was supposed to hide it in the trench and forget about it.'],
      ['Vinnie', 'And then?'],
      [HAM, 'Then he sent a submarine to make sure I forgot. So I hauled the anchor home.'],
      [HAM, () => save.locker === 6 ? 'Jones told you he heard the chain scrape, did he not? I knew I should have paid for the padded tow.' : 'It is in my garage. I have not slept since.'],
      [HAM, 'There are two sonar locks on it, up at the surface. Smash both, then dive for the anchor. After that, you decide who gets it.']],
    stages: [
      { goal: 'Leap onto both sonar locks', spawn() { War.buoy(420, 280); War.buoy(420, 392); } },
      { goal: 'Dive for the golden anchor', job: 'salvage', route: [[420, 10, 378]],
        say: ['Vinnie', 'You hid a solid gold anchor in the garage and made me pay for parking?'] },
      { goal: 'Choose where to deliver the anchor', job: 'deal', route: [[252, 18, 336], [588, 64, 336]],
        say: ['Officer Ray', 'Gold goes to City Hall for evidence. Blue goes to Hammer for bounty money. Your call, Vinnie.'] }],
    end: [['Vinnie', () => save.anchorDeal === 'city' ? 'I gave Ray the anchor. Her first arrest was the war budget.' : 'Hammer melted it down. Every Navy patrol we sink pays double out of the family fund.'],
      [ADM, 'The inquiry wants me in dry dock by Thursday. I intend to bring the whole carrier.']] },
];

const NAVY_SAYS = { hit: ['It can JUMP?', 'Shark on deck!', 'Nobody trained us for this!', 'It has a SHIRT!', 'Get it off! Get it off!'], swim: ['Abandon ship!', 'I want my mum!', 'I only joined for the hat!', 'Is something touching my leg?'] };
// height of the sea above SURF. Matches the vertex shader of the surface in world.js.
const waveAt = (x, z) => Math.sin(x * .045 + G.t * 1.1) * 1.1 + Math.sin(z * .06 - G.t * .9) * .9;

const War = {
  on: null, stage: 0, total: 1, foes: [], shots: [], swim: [], geo: {}, marks: [], cd: 0, gap: 0, patrolT: 20, left: 0,
  init() {
    const g = this.geo = { boat: boatGeo(), ship: shipGeo(), gun: turretGeo(1), big: turretGeo(1.7), rack: rackGeo(), dish: dishGeo(), sub: subGeo(), buoy: buoyGeo(), sailor: sailorGeo(), torp: torpGeo(), charge: chargeGeo(), bullet: tracerGeo() }; g.shell = g.bullet;
    this.initJobs();
    this.ham = new THREE.Mesh(hammerGeo(), bodyMat(0)); this.ham.material.uB.value.y = .13; this.ham.frustumCulled = false;
    const bm = new THREE.MeshBasicMaterial({ color: '#ffc93d', transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); bm.defines = { GLOW: 1 };
    hammerFit(this.ham); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 90, 28, 1, true), bm); this.beam.frustumCulled = false; G.scene.add(this.ham, this.beam); this.place();
  },
  get next() { return MISSIONS[save.war]; },
  place() { // put Hammer and the yellow marker at the next mission
    const m = this.next; this.ham.visible = this.beam.visible = !!m && !this.on; if (!m) return;
    const p = this.spot = V(m.at[0], groundAt(...m.at) + 18, m.at[1]); collide(p, 4); this.ham.position.copy(p); this.beam.position.set(p.x, p.y + 28, p.z);
  },
  call() { if (this.next) ui.phone(HAM, this.next.call); },
  talk(list) { phoneQ.length = 0; for (const [who, t] of list) ui.phone(who, typeof t === 'function' ? t() : t); },

  // Reuse the same markers across retries. A job owns its completion rule,
  // independent of how many submarines are still alive.
  initJobs() {
    const ring = new THREE.TorusGeometry(1, .036, 6, 48);
    this.gates = ['#ffd23d', '#49bfff'].map(color => {
      const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({color, toneMapped: false}));
      m.visible = false; G.scene.add(m); return m;
    });
    const gold = '#ffc448', pieces = [
      paint(new THREE.TorusGeometry(.78, .22, 8, 20), gold, mat(0, 2.7, 0)),
      cyl(.24, .27, 4.8, 10, gold, mat(0, -.42, 0)), box(4.2, .38, .45, gold, mat(0, 1.24, 0))
    ];
    for (const s of [-1,1]) {
      pieces.push(box(3.5, .44, .43, gold, mat(s * 1.36, -1.83, 0, 0, 0, s * .56)),
        cyl(0, .79, 1.55, 4, gold, mat(s * 2.78, -.54, 0, 0, 0, s * .25)));
    }
    this.anchor = new THREE.Mesh(merge(pieces), CAR_MAT); this.anchor.visible = false; G.scene.add(this.anchor);
  },
  stopJob() {
    this.job = null;
    for (const m of this.gates) m.visible = false;
    this.anchor.visible = false;
  },
  startJob(s) {
    const route = s.route.map(([x,y,z]) => { const p = V(x,y,z); collide(p, 4); return p; });
    this.job = { kind: s.job, goal: s.goal, fraction: 0, route, index: 0, elapsed: 0, seconds: s.seconds, running: false };
    this.showGate();
  },
  showGate() {
    const j = this.job;
    this.gates.forEach((m,i) => {
      m.visible = !i || j.kind === 'deal'; if (!m.visible) return;
      m.position.copy(j.route[j.index+i]);
      m.scale.setScalar(j.kind === 'copy' ? 22 : j.kind === 'race' ? 12 : 9);
      m.lookAt(P.pos);
    });
    this.anchor.visible = j.kind === 'salvage' || j.kind === 'deal';
    if (this.anchor.visible) this.anchor.position.copy(j.route[0]);
  },
  updateJob(dt) {
    const j = this.job, m = this.gates[0], d = m.position.distanceTo(P.pos);
    // Face the incoming player until close, then keep the hoop steady.
    for (const gate of this.gates) if (gate.visible && !near(P.pos, gate.position, gate.scale.x)) gate.lookAt(P.pos);
    if (j.kind === 'race') {
      if (!j.running && P.veh && d < 12) j.running = true;
      if (j.running) j.elapsed += dt;
      if (j.elapsed >= j.seconds) return this.fail('The toll office closed the books. Come back to the marker for another run.');
      if (P.veh && d < 12) {
        Sound.star(); FX.bubbles(m.position, 18);
        if (++j.index === j.route.length) return this.advance();
        this.showGate();
      }
      j.goal = P.veh ? 'Drive through gate ' + (j.index+1) + '/' + j.route.length : TOUCH ? 'Tap Ride by any vehicle' : 'Take any vehicle with E';
      j.goal += j.running ? ' · ' + Math.ceil(j.seconds-j.elapsed) + 's' : ' · Timer starts at gate 1';
      j.fraction = j.index / j.route.length;
    } else if (j.kind === 'copy') {
      if (d <= 22) {
        j.elapsed += dt;
        if (j.elapsed >= j.seconds) return this.advance();
      }
      j.fraction = j.elapsed / j.seconds;
      j.goal = (d <= 22 ? 'Stay within 22 m' : 'Reach the relay') + ' · ' + Math.floor(100*j.fraction) + '% copied';
    } else if (j.kind === 'salvage') {
      this.anchor.rotation.y += dt;
      if (d < 9) { Sound.star(); this.advance(); }
    } else if (j.kind === 'deal') {
      this.anchor.position.copy(P.pos); this.anchor.position.y += 4;
      this.anchor.rotation.y = P.yaw;
      const city = d < 9, family = near(this.gates[1].position, P.pos, 9);
      j.goal = 'Gold: fewer patrols · Blue: double bounties';
      if (city || family) { save.anchorDeal = city ? 'city' : 'family'; this.advance(); }
    }
  },
  jobMarkers(put) {
    if (!this.job) return;
    for (const [i,m] of this.gates.entries()) if (m.visible) put(m.position.x, m.position.z, i ? '#49bfff' : '#ffd23d', i ? 'H' : this.job.kind === 'deal' ? 'C' : '!');
  },

  // --- mission flow ----------------------------------------------------------
  begin() { // Hammer explains the job first, see talk.js
    if (SideJobs.busy()) return ui.noteOnce('warbusy', 'Finish the side job first', 'Open the map to drop the job');
    if (W.stars) { ui.noteOnce('warstars', 'Lose the cops first', 'Hammer does not want them at his place'); return; }
    Talk.start({ id: 'war' + save.war, who: HAM, host: this.ham, eye: .1, reach: 2, lines: this.next.brief, done: () => this.launch() });
  },
  launch() {
    this.clear(this.foes); const m = this.on = this.next; this.stage = -1; this.left = 0; P.hp = 100; this.place(); ui.big(m.name.toUpperCase(), '#ffd23d', `The War Above, part ${save.war + 1} of ${MISSIONS.length}`, 3.4); Sound.star(); this.advance();
  },
  advance() {
    this.stopJob();
    const s = this.on.stages[++this.stage]; if (!s) return this.pass();
    if (s.spawn) s.spawn(); if (s.job) this.startJob(s); if (s.say) ui.phone(...s.say); this.total = this.life(); this.gap = 0;
  },
  life() { return this.foes.reduce((n, f) => n + (f.dead ? 0 : f.parts ? f.parts.reduce((k, p) => k + Math.max(0, p.hp), 0) : f.hp), 0); },
  pass() {
    const m = this.on; this.on = null; save.war++; P.cash += m.pay; store(); ui.big('MISSION PASSED', '#ffd23d', `${m.name}, ${money(m.pay)}`, 4); Sound.star(); this.talk(m.end); this.place();
    if (this.next) this.call(); else ui.phone(HAM, save.anchorDeal === 'family' ? 'Six hundred shells per patrol now. You have a business, cuz.' : 'Fewer patrols on the water now. Even the gulls look relieved.');
  },
  fail(why) { // called when the player goes down, or swims away
    if (!this.on) return; this.stopJob(); this.on = null; const old = [...this.foes]; setTimeout(() => this.clear(old), 3200); this.talk([[HAM, why || 'Rough one, cuz. Come back to the yellow marker when you are patched up.']]); setTimeout(() => this.place(), 3200);
  },
  reset() { this.stopJob(); delete save.anchorDeal; this.on = null; this.clear(this.foes); save.war = 0; this.place(); },
  clear(list) { for (const f of [...list]) { G.scene.remove(f.group); const i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); } for (const s of this.shots) G.scene.remove(s.m); this.shots.length = 0; },

  // --- making enemies ----------------------------------------------------------
  add(f, geo) { f.group = new THREE.Group(); f.group.add(new THREE.Mesh(this.geo[geo], f.d ? NAVY_MAT : NAVY_SMALL)); G.scene.add(f.group); f.pos = f.group.position; f.dead = false; f.sink = 0; f.phase = rnd() * 6; this.foes.push(f); return f; },
  buoy(x, z) { const f = this.add({ kind: 'buoy', hp: 1, r: 2.6, ping: rnd(0, 3) }, 'buoy'); f.pos.set(x, SURF, z); f.top = V(x, SURF + 4, z); },
  sub(x, y, z) { const f = this.add({ kind: 'sub', hp: 4, r: 2.7, vel: V(), yaw: 0, pitch: 0, cd: rnd(1, 3), think: 0, want: V(0, 0, 1) }, 'sub'); f.pos.set(x, y, z); collide(f.pos, 3); f.side = this.foes.length % 2 ? 1 : -1; return f; },
  vessel(kind, cx, cz, R, a, parts, crew) {
    const d = SHIPS[kind], f = this.add({ kind, d, cx, cz, R, a, yaw: 0, slam: 0, drop: 3, parts: [], crew: [] }, kind);
    for (const [name, geo, x, y, z, r, hp, gun] of parts) { const m = new THREE.Mesh(this.geo[geo], NAVY_SMALL); m.position.set(x, y, z); f.group.add(m); f.parts.push({ f, name, m, off: V(x, y, z), pos: V(), r, hp, gun, cd: rnd(1, 3), yaw: 0 }); }
    for (const [x, z] of crew) { const m = new THREE.Mesh(this.geo.sailor, NAVY_SMALL); m.position.set(x, d.H, z); m.rotation.y = rnd() * TAU; f.group.add(m); f.crew.push(m); }
    this.moveShip(f, 0); return f;
  },
  boat(x, z, R, a) { return this.vessel('boat', x, z, R, a, [['gun', 'gun', 0, 3.2, 4, 2.4, 2, 'bullet']], [[1.6, 1.5], [-1.5, -6]]); },
  flagship(x, z) { return this.vessel('ship', x, z, 70, 0, [['forward gun', 'big', 0, 6.6, 21, 3.6, 3, 'shell'], ['aft gun', 'big', 0, 6.6, -22, 3.6, 3, 'shell'], ['radar', 'dish', 0, 15.5, 6, 4.2, 3], ['barrel rack', 'rack', 0, 6.5, -33, 3.6, 3]], [[4, 16], [-4, 15], [5.4, 2], [-5.2, -3], [3, -17], [-4, -27]]); },

  // --- things the teeth can reach (see doBite in actors.js) ----------------------
  *targets() {
    const air = P.pos.y > SURF + .3;
    for (const f of this.foes) { if (f.dead) continue; if (f.kind === 'sub') yield f; else if (air && f.kind === 'buoy') yield { pos: f.top, r: f.r, f }; else if (air) for (const p of f.parts) if (p.hp > 0) yield p; }
    for (const s of this.swim) yield s;
  },
  bite(o, at) {
    if (o.sailor) { if (!this.swim.includes(o)) return; this.swim.splice(this.swim.indexOf(o), 1); G.scene.remove(o.m); P.hp = Math.min(100, P.hp + 20); P.cash += 40; G.stats.chomps++; ui.pop('CHOMP S$40', at); FX.bubbles(at, 24, 6, .4); return; }
    ui.pop('CRUNCH', at); this.hit(o.f || o, 1, o.f && o.off ? o : null);
  },

  // --- damage ------------------------------------------------------------------------
  hit(f, n, part) {
    if (f.dead || part && part.hp <= 0) return; const p = part ? part.pos : f.kind === 'buoy' ? f.top : f.pos; FX.flash(p, 5, [1, .7, .35], .25); FX.puff(p, 5, 5, .8, 3, [.12, .12, .13], .6, 1.2); Sound.hit(); G.shake = Math.max(G.shake, .4);
    if (part) {
      part.hp -= n; if (part.hp > 0) return; part.m.visible = false; this.bang(part.pos, 9); if (f.kind === 'ship') ui.note(`Wrecked the ${part.name}`, f.parts.some(q => q.hp > 0) ? `${f.parts.filter(q => q.hp > 0).length} to go` : 'She is going down!');
      if (f.parts.every(q => q.hp <= 0)) this.kill(f);
    } else { f.hp -= n; if (f.hp <= 0) this.kill(f); }
  },
  kill(f) {
    f.dead = true; f.sink = .01; this.bang(f.kind === 'buoy' ? f.top : f.pos, f.kind === 'ship' ? 26 : f.kind === 'buoy' ? 6 : 14);
    if (f.crew) { while (f.crew.length) this.overboard(f); ui.say(pick(NAVY_SAYS.swim), f.pos.clone()); }
    if (f.kind === 'ship') for (let i = 1; i < 6; i++) setTimeout(() => this.bang(_v1.set(0, rnd(0, 9), rnd(-32, 28)).applyMatrix4(f.group.matrixWorld), 13), i * 420);
    if (!this.on) { const bounty = save.anchorDeal === 'family' ? 600 : 300; P.cash += bounty; ui.pop(money(bounty), f.pos.clone()); }
  },
  bang(p, s) { Cinder.blast(p); FX.flash(p, s, [1, .75, .4], .4); FX.puff(p, 10, s * .55, s * .1, s * .5, [.1, .1, .11], .6, 2); FX.puff(p, 6, s * .6, s * .08, s * .3, [1, .5, .15], .7, .6); FX.bubbles(p, 30, s * .8, .6); Sound.boom(p); G.shake = Math.max(G.shake, clamp(1 - p.distanceTo(P.pos) / 70, 0, .9)); },
  blast(p, r, dmg, n, from) { // an explosion that hurts whoever is near it
    this.bang(p, r); const d = p.distanceTo(P.pos); if (d < r) hurtRide(dmg * (1 - d / r * .6), 'blast'); scareAt(p, 40, 5);
    for (const f of this.foes) if (f !== from && !f.dead && f.kind === 'sub' && near(f.pos, p, r * .7)) this.hit(f, n);
  },
  overboard(f) { const m = f.crew.pop(); if (!m) return; const p = m.getWorldPosition(V()); f.group.remove(m); G.scene.add(m); m.position.copy(p); this.swim.push({ sailor: 1, m, pos: m.position, r: 1, t: 30, v: V(rnd(-7, 7), rnd(9, 14), rnd(-7, 7)) }); },
  fire(type, p, dir, spd, t, dmg, from) { const m = new THREE.Mesh(this.geo[type], NAVY_SMALL); m.scale.setScalar(type === 'shell' ? 2.4 : 1); m.frustumCulled = false; G.scene.add(m); m.position.copy(p); this.shots.push({ type, m, p: m.position, v: dir.clone().multiplyScalar(spd), t, age: 0, dmg, from }); },

  // --- every frame ----------------------------------------------------------------------
  update(dt) {
    if (this.spot && !this.on && this.ham.visible) {
      const p = this.ham.position; p.y = this.spot.y + Math.sin(G.t * 1.2) * .5; pose(this.ham, Math.atan2(P.pos.x - p.x, P.pos.z - p.z), 0); this.ham.material.uB.value.x = -G.t * 3; this.beam.visible = !Talk.on; this.beam.material.opacity = .16 + Math.sin(G.t * 3) * .05;
      if (G.mode === 'play' && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 9 && Math.abs(P.pos.y - p.y) < 20) this.begin();
    }
    for (const f of [...this.foes]) f.dead ? this.sinkFoe(f, dt) : f.kind === 'buoy' ? this.updateBuoy(f, dt) : f.kind === 'sub' ? this.updateSub(f, dt) : this.updateShip(f, dt);
    this.updateShots(dt); this.updateSwimmers(dt); if (P.pos.y > SURF + 1 && G.mode === 'play') this.assist(dt);
    if (this.on) {
      if (this.job) { if (G.mode === 'play') this.updateJob(dt); }
      else if (this.foes.every(f => f.dead)) { this.gap += dt; if (this.gap > 1.6 && G.mode === 'play') this.advance(); }
      const far = this.on && Math.hypot(P.pos.x - this.on.site[0], P.pos.z - this.on.site[1]); if (far > 330) ui.noteOnce('warfar', 'You are leaving the fight', 'Head back to the red markers'); if (far > 450) this.fail('Where are you going? The fight is back here! Find me at the marker when you are ready.');
    } else if (save.war >= 3) this.patrols(dt);
  },
  assist(dt) { // bend the flight a little toward a target the shark is already heading for
    let best = null, bs = 34; const h = Math.hypot(P.vel.x, P.vel.z) || 1; for (const t of this.targets()) { if (t.sailor || t.kind === 'sub') continue; const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z, d = Math.hypot(dx, dz), k = (dx * P.vel.x + dz * P.vel.z) / (d * h || 1); if (d > 6 && k < .3) continue; const s = d + (1 - k) * 8; if (s < bs) { bs = s; best = t; } }
    if (!best) return; const y = P.pos.y - best.pos.y, v = P.vel.y, T = (v + Math.sqrt(Math.max(0, v * v + 54 * y))) / 27; if (y < 0 && v < 8 || T < .1) return; const k = 1 - Math.exp(-2.6 * dt); P.vel.x += (clamp((best.pos.x - P.pos.x) / T, -30, 30) - P.vel.x) * k; P.vel.z += (clamp((best.pos.z - P.pos.z) / T, -30, 30) - P.vel.z) * k;
  },
  patrols(dt) { // once the boats have shown up in the story, some of them stay
    for (const f of [...this.foes]) if (!f.dead && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) > 480) this.clear([f]);
    this.patrolT -= dt; if (this.patrolT > 0) return; this.patrolT = save.anchorDeal === 'city' ? 60 : 25; if (this.foes.length < 2) { const a = rnd() * TAU, x = clamp(P.pos.x + Math.sin(a) * 190, -640, 640), z = clamp(P.pos.z + Math.cos(a) * 190, -640, 640); this.boat(x, z, 60, rnd() * TAU); }
  },
  sinkFoe(f, dt) {
    f.sink += dt; const g = f.group, floor = groundAt(f.pos.x, f.pos.z) + 1; if (f.pos.y > floor) { f.pos.y = Math.max(floor, f.pos.y - Math.min(f.sink * 2, 9) * dt); g.rotation.z += dt * .09; g.rotation.x -= dt * (f.kind === 'ship' ? .035 : .07); }
    if (rnd() < dt * 12) { _v1.copy(f.pos).add(_v2.set(rnd(-3, 3), 2, rnd(-3, 3))); FX.bubbles(_v1, 2, 3, .7); if (rnd() < .5) FX.puff(_v1, 1, 2, 1, 4, [.07, .07, .09], .5, 2); }
    if (f.sink > 14 && (f.sink > 40 || !near(f.pos, P.pos, 90))) { G.scene.remove(f.group); this.foes.splice(this.foes.indexOf(f), 1); }
  },
  updateBuoy(f, dt) {
    f.pos.y = SURF + waveAt(f.pos.x, f.pos.z); f.top.set(f.pos.x, f.pos.y + 3.5, f.pos.z); f.group.rotation.set(Math.sin(G.t * 1.3 + f.phase) * .1, G.t * .2, Math.cos(G.t * 1.1 + f.phase) * .1);
    f.ping -= dt; if (f.ping < 0) { f.ping = 4; Sound.tone(1500, 1480, .9, 'sine', .1 * Sound.near(f.pos)); FX.flash(_v1.set(f.pos.x, f.pos.y - 15, f.pos.z), 7, [.2, 1, .6], .7); }
    if (P.pos.y > SURF + .3 && near(P.pos, f.top, 4.6)) { ui.pop('SMASH', f.top.clone()); P.vel.y = Math.max(P.vel.y, 13); this.hit(f, 2); }
    else if (P.pos.y <= SURF + .3 && Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z) < 3.4 && P.pos.y > SURF - 4) ui.noteOnce('under', 'The underside is armoured', this.how());
  },
  how() { return TOUCH ? 'Hold Boost and Up to leap, then land on top' : 'Hold Shift and Space to leap, then land on top'; },
  updateSub(f, dt) {
    const d = f.pos.distanceTo(P.pos), hull = _v4.copy(f.pos).addScaledVector(dirOf(f.yaw, f.pitch, _v3), clamp(_v3.dot(_v1.copy(P.pos).sub(f.pos)), -4.2, 3.4)), blind = !!W.cover || G.mode !== 'play'; f.cd -= dt; f.think -= dt;
    if (f.think < 0) { // circle the shark, keeping off walls
      f.think = .25; const a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) + .6 * f.side; f.goal = f.goal || V(); if (!blind) f.goal.set(P.pos.x + Math.sin(a) * 34, clamp(P.pos.y + 4 * f.side, 6, SURF - 9), P.pos.z + Math.cos(a) * 34); f.want.copy(f.goal).sub(f.pos).normalize();
      if (segHit(f.pos, _v1.copy(f.pos).addScaledVector(f.want, 22)) < 1) { f.want.y += 1.2; f.want.normalize(); } f.see = d < 105 && !blind && P.pos.y < SURF && segHit(f.pos, P.pos) >= 1;
    }
    f.vel.lerp(_v1.copy(f.want).multiplyScalar(f.see ? 13 : 17), 1 - Math.exp(-1.2 * dt)); for (const o of this.foes) if (o !== f && !o.dead && near(o.pos, f.pos, 12)) f.vel.add(_v1.copy(f.pos).sub(o.pos).multiplyScalar(dt * 1.5));
    f.pos.addScaledVector(f.vel, dt); collide(f.pos, 3); f.pos.y = Math.min(f.pos.y, SURF - 5);
    const look = f.see ? _v1.copy(P.pos).sub(f.pos) : _v1.copy(f.vel), h = Math.hypot(look.x, look.z); f.yaw += clamp(angDiff(f.yaw, Math.atan2(look.x, look.z)), -1.5 * dt, 1.5 * dt); f.pitch = damp(f.pitch, clamp(Math.atan2(look.y, h + .1), -.7, .7), 2, dt); pose(f.group, f.yaw, f.pitch); if (rnd() < dt * 9) FX.bubbles(_v2.copy(f.pos).addScaledVector(dirOf(f.yaw, f.pitch, _v3), -6), 1, 1, .4);
    if (f.see && f.cd < 0 && G.t > this.cd) { dirOf(f.yaw, f.pitch, _v3); if (_v3.dot(_v1.copy(P.pos).sub(f.pos).normalize()) > .85) { f.cd = rnd(3.5, 5.5); this.cd = G.t + 1.2; this.fire('torp', _v2.copy(f.pos).addScaledVector(_v3, 7), _v3, 30, 7, 20, f); Sound.harpoon(f.pos); FX.bubbles(_v2, 16, 5, .4); } }
    const gap = 2.6 + (P.veh ? P.veh.d.r : 1.4); if (hull.distanceTo(P.pos) < gap) { _v1.copy(P.pos).sub(hull).normalize(); const into = -P.vel.dot(_v1); P.pos.copy(hull).addScaledVector(_v1, gap); if (into > 0) { P.vel.addScaledVector(_v1, into * 1.3); if (P.veh && into > 15) { ui.pop('RAMMED', f.pos.clone()); f.vel.addScaledVector(_v1, -into * .7); this.hit(f, 2); damageCar(P.veh, into * .5); } } }
  },

  // --- ships -------------------------------------------------------------------------------
  moveShip(f, dt) {
    f.a += f.d.spd / f.R * dt; f.pos.set(f.cx + Math.sin(f.a) * f.R, SURF + waveAt(f.cx + Math.sin(f.a) * f.R, f.cz + Math.cos(f.a) * f.R) * (f.kind === 'ship' ? .25 : .7), f.cz + Math.cos(f.a) * f.R); f.yaw = f.a + Math.PI / 2; const k = f.kind === 'ship' ? .015 : .06; pose(f.group, f.yaw, Math.sin(G.t * 1.1 + f.phase) * k, Math.cos(G.t * .9 + f.phase) * k);
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw); for (const p of f.parts) p.pos.set(f.pos.x + p.off.x * c + p.off.z * s, f.pos.y + p.off.y, f.pos.z - p.off.x * s + p.off.z * c);
  },
  updateShip(f, dt) {
    this.moveShip(f, dt); f.slam -= dt; f.drop -= dt; const play = G.mode === 'play', flat = Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z), depth = SURF - P.pos.y;
    if (rnd() < dt * 14) FX.add(...dirOf(f.yaw, 0, _v1).multiplyScalar(-f.d.L).add(f.pos).toArray(), rnd(-2, 2), rnd(0, 2), rnd(-2, 2), 2.4, 1, 5, .9, 1, 1, .5, 1); // wake
    for (const p of f.parts) {
      if (p.hp <= 0) { if (rnd() < dt * 5) FX.puff(p.pos, 1, 1.5, 1, 5, [.08, .08, .09], .6, 2.4); continue; }
      if (p.name === 'radar') p.m.rotation.y += dt * 1.5; if (!p.gun) continue;
      // guns can only reach a shark that is flying, or just under the surface
      const d = p.pos.distanceTo(P.pos), can = play && depth < (p.gun === 'shell' ? 16 : 9) && d < 120 && d > 5; _v1.copy(P.pos).addScaledVector(P.vel, d / 95 * .8).sub(p.pos).normalize(); p.m.rotation.y += angDiff(p.m.rotation.y, can ? Math.atan2(_v1.x, _v1.z) - f.yaw : 0) * (1 - Math.exp(-4 * dt)); p.cd -= dt; if (!can || p.cd > 0) continue;
      const big = p.gun === 'shell', e = big ? .05 : .07; p.n = ((p.n || 0) + 1) % 4; p.cd = big ? rnd(2.4, 3.6) : p.n ? .16 : rnd(1.8, 2.6); _v1.add(_v2.set(rnd(-e, e), rnd(-e, e), rnd(-e, e))).normalize(); _v2.copy(p.pos).addScaledVector(_v1, big ? 5 : 3); _v2.y += .5; this.fire(p.gun, _v2, _v1, big ? 72 : 95, 1.5, big ? 14 : 4, f); FX.flash(_v2, big ? 5 : 2, [1, .8, .4], .1); Sound.noise(big ? 300 : 900, .8, big ? .5 : .12, (big ? .8 : .35) * Sound.near(p.pos), 'lowpass', 90);
    }
    const rack = f.kind === 'boat' || f.parts[3].hp > 0; if (rack && play && f.drop < 0 && depth > 3 && depth < 70 && flat < (f.kind === 'ship' ? 60 : 38)) { f.drop = f.kind === 'ship' ? 1.7 : 3; dirOf(f.yaw, 0, _v1).multiplyScalar(-f.d.L - 1).add(f.pos); _v1.y = SURF; this.fire('charge', _v1, _v2.set(rnd(-.2, .2), -1, rnd(-.2, .2)), 11, 9, 24, f); this.shots[this.shots.length - 1].deep = P.pos.y; }
    if (play && flat < f.d.L + 10 && depth < f.d.D + 5) this.bump(f);
  },
  bump(f) { // the shark against a hull and its cabins
    const d = f.d, s = Math.sin(f.yaw), c = Math.cos(f.yaw), dx = P.pos.x - f.pos.x, dz = P.pos.z - f.pos.z, r = P.veh ? P.veh.d.r * .8 : 1.4; const x = dx * c - dz * s, z = dx * s + dz * c, y = P.pos.y - f.pos.y;
    const test = (w, y0, y1, z0, z1) => {
      if (Math.abs(x) > w + r || y < y0 - r || y > y1 + r || z < z0 - r || z > z1 + r) return false;
      const out = [[y1 + r - y, 0, 1, 0], [w + r - Math.abs(x), Math.sign(x) || 1, 0, 0], [z - z0 + r, 0, 0, -1], [z1 + r - z, 0, 0, 1]]; if (y0 < 0) out.push([y - y0 + r, 0, -1, 0]); const landed = y > y1 - 2 && P.vel.y <= 0, b = landed ? out[0] : out.reduce((a, q) => q[0] < a[0] ? q : a);
      P.pos.x += (b[1] * c + b[3] * s) * b[0]; P.pos.y += b[2] * b[0]; P.pos.z += (b[3] * c - b[1] * s) * b[0]; const n = _v1.set(b[1] * c + b[3] * s, b[2], b[3] * c - b[1] * s), into = -P.vel.dot(n);
      if (P.pos.y > SURF + 1) this.slam(f, x, z, c, s, into); else if (into > 0) { P.vel.addScaledVector(n, into * 1.1); ui.noteOnce('hull', 'That hull is solid steel', this.how()); } return true;
    };
    if (!d.boxes.some(b => test(b.x, b.y0, b.y1, b.z0, b.z1))) test(hullW(d, clamp(z, -d.L, d.L)), -d.D, d.H, -d.L, d.L);
  },
  slam(f, x, z, c, s, into) { // land on deck, break something, bounce over the side
    const side = Math.sign(x) || 1; P.vel.multiplyScalar(.25); P.vel.x += side * c * 13; P.vel.z -= side * s * 13; P.vel.y = 13; if (f.slam > 0) return; f.slam = .7; G.shake = Math.max(G.shake, .7);
    let best = null, bd = f.kind === 'boat' ? 99 : 12; for (const p of f.parts) if (p.hp > 0) { const q = p.pos.distanceTo(P.pos); if (q < bd) { bd = q; best = p; } }
    ui.pop(P.veh ? 'PARKED IT' : 'BELLY FLOP', P.pos.clone()); FX.puff(P.pos, 6, 5, 1, 4, [.6, .65, .7], .5, .8); Sound.hit(); if (rnd() < .6) ui.say(pick(NAVY_SAYS.hit), f.pos.clone().setY(P.pos.y + 1)); this.overboard(f);
    if (best) this.hit(f, P.veh ? 2 : 1, best); else ui.noteOnce('deck', 'Nothing breakable there', 'Aim for the red markers'); if (P.veh) damageCar(P.veh, 12 + Math.max(0, into) * .5);
  },

  // --- bullets, shells, torpedoes and depth charges ----------------------------------------------
  updateShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; if (!s) continue; s.t -= dt; s.age += dt; const wet = s.p.y < SURF; let end = s.t <= 0, boom = false;
      if (s.type === 'torp') { if (P.pos.y < SURF && W.cover !== 'ink' && G.mode === 'play') { const v = _v2.copy(s.v).normalize(), k = _v1.copy(P.pos).sub(s.p).normalize(), a = Math.acos(clamp(v.dot(k), -1, 1)); if (a > .01) v.lerp(k, Math.min(1, 1.15 * dt / a)).normalize(); s.v.copy(v).multiplyScalar(30); } if (s.p.y > SURF - 1.5 && s.v.y > 0) s.v.y = -2; if (rnd() < .7) FX.bubbles(s.p, 1, .6, .3); }
      else if (s.type === 'charge') { s.v.x *= .98; s.v.z *= .98; if (s.age > .8 && (s.p.y < s.deep || near(s.p, P.pos, 5))) end = true; s.m.rotation.x += dt * 2; }
      else if (wet) { s.v.multiplyScalar(Math.exp(-2.2 * dt)); if (!s.wet) { s.wet = 1; FX.bubbles(s.p, 6, 3, .3); } }
      const n = _v1.copy(s.p).addScaledVector(s.v, dt), ab = _v2.copy(n).sub(s.p), u = clamp(_v3.copy(P.pos).sub(s.p).dot(ab) / Math.max(ab.lengthSq(), 1e-6), 0, 1), hit = G.mode === 'play' && _v3.copy(s.p).addScaledVector(ab, u).distanceTo(P.pos) < (P.veh ? P.veh.d.r + .6 : 1.8);
      if (s.type === 'bullet') { if (hit) { end = true; hurtRide(s.dmg, 'shot'); FX.bubbles(P.pos, 6, 4, .3); Sound.hit(); } }
      else { boom = end || hit || segHit(s.p, n) < 1; if (!boom && s.type === 'torp' && s.age > .7) for (const f of this.foes) if (!f.dead && f.kind === 'sub' && near(f.pos, n, 4)) { boom = true; break; } }
      s.p.copy(n); if (s.type !== 'charge') s.m.quaternion.setFromUnitVectors(_v3.set(0, 0, 1), _v2.copy(s.v).normalize());
      if (end || boom) { this.shots.splice(i, 1); G.scene.remove(s.m); if (boom) this.blast(s.p, s.type === 'charge' ? 13 : s.type === 'torp' ? 9 : 6, s.dmg, 2, s.age < .7 ? s.from : null); }
    }
  },
  updateSwimmers(dt) {
    for (let i = this.swim.length - 1; i >= 0; i--) { const s = this.swim[i], y = SURF + waveAt(s.pos.x, s.pos.z) - 1.5; s.t -= dt; if (s.v) { s.v.y -= 22 * dt; s.pos.addScaledVector(s.v, dt); s.m.rotation.x += dt * 5; if (s.pos.y < y) { s.v = null; s.m.rotation.x = 0; FX.bubbles(s.pos, 14, 5, .4); } } else { s.pos.y = y + Math.sin(G.t * 5 + i) * .25; s.m.rotation.z = Math.sin(G.t * 8 + i) * .25; } if (s.t < 0) { G.scene.remove(s.m); this.swim.splice(i, 1); } }
  },

  // --- HUD --------------------------------------------------------------------------------------------
  points() { // what the red and yellow markers point at
    const L = []; if (!this.on) { if (this.next && this.spot && this.ham.visible) L.push([this.spot, 'go']); }
    if (this.job) for (const [i,m] of this.gates.entries()) if (m.visible) L.push([m.position, i ? 'family' : 'go']);
    if (this.on) for (const f of this.foes) if (!f.dead) { if (f.parts) { for (const p of f.parts) if (p.hp > 0) L.push([p.pos, '']); } else L.push([f.top || f.pos, '']); }
    for (const s of this.shots) if (s.type === 'torp' && near(s.p, P.pos, 70)) L.push([s.p, 'torp']); return L;
  },
  hud(camera) {
    const g = $('goal'); g.classList.toggle('show', !!this.on); if (this.on) { const s = this.on.stages[Math.min(this.stage, this.on.stages.length - 1)]; const goal = this.job ? this.job.goal : s.goal; if (g.firstElementChild.textContent !== goal) g.firstElementChild.textContent = goal; g.querySelector('i').style.width = clamp(this.job ? this.job.fraction : this.life() / this.total, 0, 1) * 100 + '%'; }
    const L = G.mode === 'play' ? this.points() : []; while (this.marks.length < L.length) { const e = document.createElement('div'); e.innerHTML = '<i></i><b></b>'; $('says').append(e); this.marks.push(e); }
    this.marks.forEach((e, i) => {
      const m = L[i]; e.style.display = m ? '' : 'none'; if (!m) return; const d = m[0].distanceTo(P.pos); _v1.copy(m[0]); _v1.y += m[1] === 'go' ? 5 : 2; const back = _v2.copy(_v1).applyMatrix4(camera.matrixWorldInverse).z > 0; _v1.project(camera); let x = _v1.x, y = _v1.y; if (back) { x = -x; y = -y; }
      const k = Math.max(Math.abs(x) / .9, Math.abs(y) / .8); if (k > 1 || back) { x /= k || 1; y /= k || 1; } e.className = 'mark ' + m[1]; e.firstElementChild.style.backgroundColor = m[1] === 'family' ? '#49bfff' : ''; e.lastElementChild.textContent = m[1] === 'torp' ? 'Torpedo' : `${Math.round(d)} m`; e.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`;
    });
  },
  radar(edge) { this.jobMarkers((x,z,c,ch) => edge(x,z,13,c,ch)); if (!this.on && this.next && this.spot) edge(this.spot.x, this.spot.z, 13, '#ffd23d', '!'); for (const f of this.foes) if (!f.dead && (this.on || near(f.pos, P.pos, 200))) edge(f.pos.x, f.pos.z, f.kind === 'ship' ? 13 : 9, '#ff5a4a', ''); },
  map(put) { this.jobMarkers(put); if (!this.on && this.next) put(...this.next.at, '#ffd23d', '!'); for (const f of this.foes) if (!f.dead) put(f.pos.x, f.pos.z, '#ff5a4a', 'N'); },
};
const _v1 = V(), _v2 = V(), _v3 = V(), _v4 = V();
