// The School of Bass. The club's sound engineer has been recording payoffs.
const SideJobs = {
  color: '#ff8ad7', club: V(-26.5, 8, 333), buyer: V(-252, 12, 252),
  route: [V(0,12,336),V(84,12,336),V(84,14,168),V(168,12,168),V(168,9,84)],
  init() {
    CinderJobs.init();
    // Wanted levels are session-only. Resume at the evidence pickup so a
    // reload cannot skip the chase or automatically choose the club ending.
    if (save.tape === 2 && !save.mix) save.tape = 1;
    this.courier = new THREE.Mesh(carGeo('wagon','#5a285e'), CAR_MAT);
    this.courier.add(new THREE.Mesh(new THREE.SphereGeometry(1.05,14,9),DOME_M));
    this.courier.children[0].position.set(...CARS.wagon.seat);
    this.courier.visible = false;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(3,.22,8,40),new THREE.MeshBasicMaterial({color:this.color}));
    this.deal = this.ring.clone(); this.deal.material = new THREE.MeshBasicMaterial({color:'#ffc759'});
    this.deal.position.copy(this.buyer);
    this.cal = new THREE.Mesh(merGeo({id:3,tail:'#6a3f8c',hat:'cans'}),bodyMat(1,{mer:true}));
    this.cal.position.copy(this.club); this.cal.scale.setScalar(1.6); this.cal.material.uB.value.y = .12;
    G.scene.add(this.ring,this.courier,this.deal,this.cal);
    $('dropjob').onclick = () => { Yard.on ? Yard.drop() : Market.on ? Market.drop() : this.drop(); drawFull(); };
    this.sync();
  },
  busy() { return !!save.side; },
  sync() {
    CinderJobs.sync();
    this.cal.visible = save.mix !== 'sold'; // he loses the club if you sell his tape
    this.ring.visible = !War.on && !Talk.on && save.side !== 'bell' && !CinderJobs.active && !save.mix;
    this.deal.visible = this.ring.visible && save.side === 'club' && save.tape === 2 && !W.stars;
    this.courier.visible = save.side === 'club' && !save.tape;
    if (this.courier.visible && !this.leg) this.startTail();
    this.target = this.courier.visible ? this.courier.position : save.side === 'club' && save.tape === 1 ? this.route[4] : this.club;
    this.ring.position.copy(this.target);
    this.ring.visible = this.ring.visible && !(save.side === 'club' && save.tape === 2 && W.stars);
  },
  startTail() {
    this.leg = 1; this.risk = 0; this.grace = 4;
    this.courier.position.copy(this.route[0]);
  },
  offer() {
    if (this.busy() || Yard.busy() || Market.busy() || War.on || Gangs.war || P.veh || G.mode !== 'play') return '';
    if (CinderJobs.offer()) return 'Dr. Isla Fault • '+CinderJobs.missions[CinderJobs.mission].name;
    if (!save.mix && near(P.pos,this.club,11)) return 'School of Bass • Off the Record';
    if (save.locker !== 6 && near(P.pos,Locker.jones.position,11)) return 'Davy Jones • The Locker Bell';
    return '';
  },
  accept() {
    if (!this.offer()) return false;
    if (W.stars) { ui.note('Lose the cops first'); return !findCar(); } // never block a getaway ride
    if (CinderJobs.offer()) { CinderJobs.accept(); return true; }
    const side = near(P.pos,this.club,11) ? 'club' : 'bell', go = () => this.begin(side);
    if (side === 'club' && !save.tape) Talk.start({ id: 'club', who: 'DJ Cal Amari', host: this.cal, eye: 1.4, reach: 2.1, size: .62, done: go, lines: [
      ['DJ Cal Amari', 'You are Vinnie, right? Keep your voice down. My landlord owns these walls.'],
      ['Vinnie', 'Nice club. What does he want?'],
      ['DJ Cal Amari', 'Hush money, every month, or he sinks the place. His driver keeps every payoff on tape.'],
      ['Vinnie', 'And you would like that tape.'],
      ['DJ Cal Amari', 'If it goes out on air, he is finished. It is in the purple wagon, just up the road.'],
      ['DJ Cal Amari', 'Tail the wagon until he makes his drop, then grab the tape. Not too close, or he will spot you. Not too far, or you will lose him.']] });
    else if (side === 'bell' && !save.locker) Talk.start({ id: 'bell', who: 'Davy Jones', host: Locker.jones, eye: 1.5, size: .72, done: go, lines: [
      ['Davy Jones', 'Mind the boards, shark. They are older than you are.'],
      ['Vinnie', 'I heard you lost a bell.'],
      ['Davy Jones', 'Not lost. Taken. I rang that bell for every ship that went down. Now they go down in silence.'],
      ['Vinnie', 'Who takes a bell?'],
      ['Davy Jones', 'Moby Dick. The white whale. He swallowed it whole, and I hear it ringing every night.'],
      ['Davy Jones', 'Follow the teal J to the whale. Get close to him, and listen for my bell.']] });
    else go();
    return true;
  },
  begin(side) {
    save.side = side;
    if (save.side === 'club') {
      if (!save.tape) { this.startTail(); ui.big('OFF THE RECORD',this.color,'Tail the purple wagon',3.4); }
      else ui.note('Off the Record','Back on the trail');
    } else if (!save.locker) { Locker.advance(); ui.big('THE LOCKER BELL','#72ffe0','Find the white whale',3.4); }
    else ui.note('The Locker Bell','Follow the teal J to resume');
    this.sync(); Locker.sync(); store();
  },
  drop(reason) {
    if (CinderJobs.active) CinderJobs.drop();
    if (save.tape === 2 && !save.mix) save.tape = 1;
    delete save.side; this.leg = 0; this.risk = 0;
    this.sync(); Locker.sync(); store();
    if (reason) ui.note(reason,'Return to the job giver to retry');
  },
  reset() {
    CinderJobs.reset();
    for (const k of ['side','locker','mix','tape']) delete save[k];
    this.leg = 0; this.sync(); Locker.sync();
  },
  tail(dt) {
    const v = this.courier, dest = this.route[this.leg], d = dest.distanceTo(v.position);
    v.lookAt(dest);
    v.position.lerp(dest, Math.min(1,dt * 12 / Math.max(d,.01)));
    const gap = P.pos.distanceTo(v.position);
    this.grace -= dt;
    const exposed = gap < 13 || gap > 68;
    this.risk = clamp(this.risk + (exposed && this.grace < 0 ? dt : -dt*.75),0,5);
    if (this.risk >= 5) return this.drop(gap < 13 ? 'The driver spotted you' : 'Lost the wagon');
    this.goal = (exposed ? (gap < 13 ? 'Back off' : 'Catch up') : 'Tail the wagon') + ' • stay 13–68 m away';
    this.fill = 1 - this.risk / 5;
    if (d <= dt*12 && ++this.leg === this.route.length) {
      save.tape = 1; store(); this.sync();
      ui.phone('DJ Cal Amari','He dropped the tape at the intersection. Grab it before the A.P.D. does.');
    }
  },
  finish(sell) {
    save.mix = sell ? 'sold' : 'aired';
    const pay = sell ? 1500 : 900;
    P.cash += pay; this.drop(); Sound.star();
    ui.big('OFF THE RECORD',this.color,money(pay),4);
    ui.phone('DJ Cal Amari',sell ? 'You sold my evidence? Enjoy your money. I’ll be spinning records at a laundromat.' :
      'We aired it live. The landlord’s skipping town. Drinks on the house, and free ink refills at the door.');
  },
  update(dt) {
    if (this.busy() && !CinderJobs.active && G.mode === 'down') this.drop();
    this.sync();
    this.ring.lookAt(camera.position); this.deal.lookAt(camera.position);
    if (G.mode !== 'play' || War.on) return;
    if (CinderJobs.active) { CinderJobs.update(dt); return; }
    if (!this.busy() && !Yard.busy() && !Market.busy() && !Gangs.war) {
      const host = !save.mix && near(P.pos,this.club,38) ? this.club :
        save.locker !== 6 && near(P.pos,Locker.jones.position,38) ? Locker.jones.position :
        !CinderJobs.done && near(P.pos,CinderJobs.hostAt,38) ? CinderJobs.hostAt : null;
      if (host && !this.offer()) {
        const dy = Math.round(host.y - P.pos.y);
        ui.noteOnce('sideOffer',host === this.club ? 'School of Bass' : host === CinderJobs.hostAt ? CinderJobs.name : 'The Locker Bell',
          P.veh ? 'Leave your ride to talk' : Math.abs(dy)>6 ? (dy>0?'Ascend ':'Dive ')+Math.abs(dy)+' m' : 'Swim toward the ring');
      }
    }
    if (save.mix === 'aired' && P.ink < 5 && near(P.pos,this.club,9)) { P.ink = 5; ui.note('School of Bass','Ink topped up'); }
    if (save.side !== 'club') return;
    this.fill = 1;
    if (!save.tape) return this.tail(dt);
    if (save.tape === 1) {
      this.goal = 'Recover the tape • pink F';
      if (near(P.pos,this.target,8)) {
        save.tape = 2; store(); crime(2,'Evidence theft',true);
        ui.phone('Private number','Bring me the tape for S$1,500. Or play hero at the club for S$900 and free ink. Lose the heat first.');
      }
    } else if (W.stars) this.goal = 'Lose the cops • break sight and hide';
    else {
      this.goal = 'F • air it for S$900 + ink   /   B • sell for S$1,500';
      if (near(P.pos,this.club,9)) this.finish(false);
      else if (near(P.pos,this.buyer,9)) this.finish(true);
    }
  },
  radar(edge) {
    CinderJobs.radar(edge);
    if (this.ring.visible || (!War.on && !this.busy() && save.mix === 'aired')) edge(this.target.x,this.target.z,12,this.color,'F');
    if (this.deal.visible) edge(this.buyer.x,this.buyer.z,12,'#ffc759','B');
  },
  hud() {
    const e = $('sidegoal'), active = this.busy() && !War.on && G.mode === 'play';
    e.hidden = !active;
    if (!active) return;
    const bell = save.side === 'bell', job = bell ? Locker : CinderJobs.active ? CinderJobs : this;
    const target = job.target;
    if (!target) return;
    const dy = Math.round(target.y-P.pos.y), dist = Math.round(target.distanceTo(P.pos));
    if (CinderJobs.active) {
      e.firstElementChild.textContent = job.goal || job.missions[job.mission].name;
      e.querySelector('small').textContent = 'Q '+(job.mission+1)+'/5 · '+dist+' m'+(Math.abs(dy)>5 ? ' · '+(dy>0?'↑ ':'↓ ')+Math.abs(dy)+' m' : '');
      e.style.color = job.hot ? '#ff6469' : job.color;
      e.querySelector('i').style.width = (100 * clamp(job.fill,0,1))+'%';
      return;
    }
    e.firstElementChild.textContent = job.goal || (bell ? 'The Locker Bell' : 'Off the Record');
    e.querySelector('small').textContent = this.deal.visible ? 'Choose where to deliver the tape' :
      this.ring.visible || bell ? (bell ? 'J' : 'F')+' · '+dist+' m'+(Math.abs(dy)>5 ? ' · '+(dy>0?'↑ ':'↓ ')+Math.abs(dy)+' m' : '') : 'Hide in kelp or use ink';
    e.style.color = bell ? '#72ffe0' : this.color;
    e.querySelector('i').style.width = (100 * (job.fill ?? 1))+'%';
  },
  journal() {
    const mix = save.mix === 'aired' ? 'On air • free ink' : save.mix === 'sold' ? 'Tape sold' : ['Tail the wagon','Collect the tape','Deliver the tape'][save.tape || 0];
    const bell = ['Meet Jones','Find Moby Dick','First echo','Second echo','Recover the bell','Return to Jones','Complete'][save.locker || 0];
    const story = War.next ? War.next.name : save.anchorDeal === 'family' ? 'Double bounties' : 'Reduced patrols';
    $('jobs').textContent = '⚓ '+save.war+'/'+MISSIONS.length+'  '+story+CinderJobs.journal()+'   ·   J   The Locker Bell — '+bell+'   ·   F   School of Bass — '+mix+'   ·   M   Lost Souls — '+(Yard.on ? Yard.held+' of 6' : save.souls ? 'At rest, for now' : 'Meet Mort')+(Market.journal() && '   ·   D   Dim Market — '+Market.journal());
    $('dropjob').hidden = !this.busy() && !Yard.on && !Market.on;
  }
};
