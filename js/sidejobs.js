// The School of Bass. The club's sound engineer has been recording payoffs.
const SideJobs = {
  color: '#ff8ad7', club: V(-26.5, 8, 333), buyer: V(-252, 12, 252),
  route: [V(0,12,336),V(84,12,336),V(84,14,168),V(168,12,168),V(168,9,84)],
  init() {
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
    G.scene.add(this.ring,this.courier,this.deal);
    $('dropjob').onclick = () => { Yard.on ? Yard.drop() : this.drop(); drawFull(); };
    this.sync();
  },
  busy() { return !!save.side; },
  sync() {
    this.ring.visible = !War.on && save.side !== 'bell' && !save.mix;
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
    if (this.busy() || Yard.busy() || War.on || Gangs.war || P.veh || G.mode !== 'play') return '';
    if (!save.mix && near(P.pos,this.club,11)) return 'School of Bass • Off the Record';
    if (save.locker !== 6 && near(P.pos,Locker.jones.position,11)) return 'Davy Jones • The Locker Bell';
    return '';
  },
  accept() {
    if (!this.offer()) return false;
    if (W.stars) { ui.note('Lose the cops first'); return !findCar(); } // never block a getaway ride
    save.side = near(P.pos,this.club,11) ? 'club' : 'bell';
    if (save.side === 'club') {
      if (!save.tape) {
        this.startTail();
        ui.phone('DJ Cal Amari','The landlord wants hush money or he sinks the club. His purple wagon has the recording. Tail it. Don’t get made.');
      } else ui.note('Off the Record','Back on the trail');
    } else if (!save.locker) Locker.advance();
    else ui.note('The Locker Bell','Follow the teal J to resume');
    this.sync(); Locker.sync(); store(); return true;
  },
  drop(reason) {
    if (save.tape === 2 && !save.mix) save.tape = 1;
    delete save.side; this.leg = 0; this.risk = 0;
    this.sync(); Locker.sync(); store();
    if (reason) ui.note(reason,'Return to the job giver to retry');
  },
  reset() {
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
    if (this.busy() && G.mode === 'down') this.drop();
    this.sync();
    this.ring.lookAt(camera.position); this.deal.lookAt(camera.position);
    if (G.mode !== 'play' || War.on) return;
    if (!this.busy() && !Yard.busy() && !Gangs.war) {
      const host = !save.mix && near(P.pos,this.club,38) ? this.club :
        save.locker !== 6 && near(P.pos,Locker.jones.position,38) ? Locker.jones.position : null;
      if (host && !this.offer()) {
        const dy = Math.round(host.y - P.pos.y);
        ui.noteOnce('sideOffer',host === this.club ? 'School of Bass' : 'The Locker Bell',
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
    if (this.ring.visible || (!War.on && !this.busy() && save.mix === 'aired')) edge(this.target.x,this.target.z,12,this.color,'F');
    if (this.deal.visible) edge(this.buyer.x,this.buyer.z,12,'#ffc759','B');
  },
  hud() {
    const e = $('sidegoal'), active = this.busy() && !War.on && G.mode === 'play';
    e.hidden = !active;
    if (!active) return;
    const bell = save.side === 'bell', job = bell ? Locker : this;
    const target = job.target;
    if (!target) return;
    const dy = Math.round(target.y-P.pos.y), dist = Math.round(target.distanceTo(P.pos));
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
    $('jobs').textContent = '⚓ '+save.war+'/'+MISSIONS.length+'  '+story+'   ·   J   The Locker Bell — '+bell+'   ·   F   School of Bass — '+mix+'   ·   M   Lost Souls — '+(Yard.on ? Yard.held+' of 6' : save.souls ? 'At rest, for now' : 'Meet Mort');
    $('dropjob').hidden = !this.busy() && !Yard.on;
  }
};
