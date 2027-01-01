// The Cinder Shelf follows the daylight clock (34 seconds per game hour).
// One volcanic tide every three days, one city alert every four tides.
const Cinder = {
  phase:'sleep', day:0, tide:0, remaining:0, cooldown:0, pulse:0, looted:[],
  get story(){ return save.side==='cinder'; },
  get evacuation(){ return this.phase==='city' && Math.abs(P.pos.x)<540 && Math.abs(P.pos.z)<540; },
  get travelling(){ return ['march','lure','home'].includes(this.phase); },
  init(){
    const k=Kaiju, s=save.cinder;
    this.subs=[-1,1].map(side=>{
      const m=new THREE.Mesh(War.geo.sub,NAVY_SMALL);
      m.visible=false; m.userData.side=side; G.scene.add(m); return m;
    });
    if(s){
      const {x,z,yaw,hp,clock,phase,day,tide,remaining,cooldown,looted}=s;
      Object.assign(this,{phase,day,tide,remaining,cooldown,looted});
      G.clock=clock;
      k.hp=hp; this.place(x,z,yaw);
      if(!hp) k.go('dead',remaining);
    }
    this.last=G.clock;
    k.resting=this.phase==='sleep'?1:0;
    k.pose(0);
  },
  snapshot(){
    const k=Kaiju;
    if(!this.subs) return;
    save.cinder={phase:this.phase,day:this.day,tide:this.tide,cooldown:this.cooldown,
      remaining:k.alive()?this.remaining:k.t,looted:this.looted,clock:G.clock,
      x:k.pos.x,z:k.pos.z,yaw:k.yaw,hp:k.hp};
  },
  place(x,z,yaw){
    const k=Kaiju;
    k.pos.set(x,groundAt(x,z),z); k.yaw=yaw; k.sp=0; k.base=undefined;
    k.feet.forEach(f=>{f.k=1; f.yaw=yaw; f.slam=0; f.p.copy(k.spot(f.s,0));});
  },
  change(phase,seconds=0){
    this.phase=phase; this.remaining=seconds; this.pulse=0;
    const k=Kaiju;
    k.go('roam'); k.angry=false; k.blind=0; k.charge=-1;
    k.armTo=k.crouchTo=0; k.jawTo=.03;
    for(const m of this.subs) m.visible=false;
  },
  reset(){
    this.day=this.tide=this.cooldown=this.bruise=0;
    this.last=G.clock;
    this.looted=[];
    this.resetShelf();
  },
  resetShelf(){
    const k=Kaiju;
    this.place(CINDER.x+25,CINDER.z+15,0);
    this.change('sleep');
    k.resting=1; k.dead=0; k.hp=k.max; k.sore=k.wound=k.beamCD=0;
    k.bombs.forEach(b=>b.t=0); k.pose(0);
  },
  blast(p){
    if(this.phase!=='sleep'||!Kaiju.alive()||!near(p,Kaiju.pos,170)) return;
    this.change('stir',9);
    Beasts.roar(Kaiju.mouth,32,2);
    ui.note('SEISMIC ACTIVITY','The ridge just opened an eye.');
  },
  hit(n){
    if(this.phase!=='sleep'&&this.phase!=='stir') return false;
    this.bruise=(this.bruise||0)+n;
    if(this.bruise>=75 && !this.cooldown && !this.story) this.wake('attack');
    else this.blast(Kaiju.pos);
    return true;
  },
  wake(reason){
    const k=Kaiju;
    if(!k.alive()) this.resetShelf();
    this.change('roam',210); this.bruise=0;
    k.jawTo=.65; k.cd=2;
    Beasts.roar(k.mouth,47,4);
    if(reason==='attack') k.go('hunt',2);
    if(reason==='tide') ui.radio({name:'KELP FM • Tremor watch',tag:'Cinder Shelf vents erupt. Stay offshore.'});
  },
  rampage(){
    if(!Kaiju.alive()) this.resetShelf();
    this.change('march'); this.looted=[];
    ui.radio({name:'APD • Civil defence',tag:'Barnaclysm inbound. Clear North Atlantis.'});
  },
  lure(){ if(!Kaiju.alive()) this.resetShelf(); this.change('lure'); },
  rest(){
    this.cooldown=3*24*34;
    this.change('home');
  },
  defeated(){
    this.cooldown=3*24*34; this.phase='sleep'; this.bruise=0;
    for(const m of this.subs) m.visible=false;
  },
  // A triggered migration uses the same feet, turn limits and planted stride as patrol.
  travel(dt){
    const k=Kaiju, phase=this.phase;
    const goal=phase==='march'?[0,-470]:phase==='lure'?[470,425]:[CINDER.x+25,CINDER.z+15];
    const dx=goal[0]-k.pos.x, dz=goal[1]-k.pos.z, dist=Math.hypot(dx,dz);
    if(dist<22){
      if(phase==='home'){
        if(k.on) ui.radio({name:'KELP FM • All clear',tag:'Barnaclysm is settling down.'});
        this.resetShelf(); return;
      }
      this.change(phase==='march'?'city':'clash',145);
      k.sp=0; k.beamCD=0;
      ui.radio(phase==='march'?{name:'APD • Evacuate',tag:'Shops shuttered. Patrols diverted.'}:
        {name:'KELP FM • Midnight Trench',tag:'Two heartbeats on sonar. Get clear.'});
      store(); return;
    }
    const da=angDiff(k.yaw,Math.atan2(dx,dz)), rate=clamp(da,-.72,.72);
    k.yaw+=rate*dt; k.sp=damp(k.sp,Math.max(0,Math.cos(da))*Math.min(24,dist*.7),2,dt);
    k.vel.set(Math.sin(k.yaw)*k.sp,0,Math.cos(k.yaw)*k.sp);
    k.pos.addScaledVector(k.vel,dt); k.pos.y=groundAt(k.pos.x,k.pos.z);
    k.walk(dt,rate); k.pose(dt); k.solid();
  },
  shop(){
    return this.evacuation&&!Market.dealing()?Arms.shops.findIndex(s=>near(s.p,P.pos,15)):-1;
  },
  raid(i){
    if(this.looted.includes(i)){ui.note('SHUTTERED','You already cleared this till.'); return;}
    this.looted.push(i); P.cash+=350; crime(1,'Looting',true);
    ui.note('S$350','Emergency shutters jammed. You emptied the till.'); ui.stats(); store();
  },
  // Use the same terrain-clipped segment as the damage check for the shark.
  sweep(origin,dir,length,dt){
    for(const car of cars){
      if(car.ai!=='traffic' && car.ai!=='parked') continue;
      const delta=_k2.subVectors(car.pos,origin), t=delta.dot(dir);
      if(t>0 && t<length && delta.addScaledVector(dir,-t).lengthSq()<100)
        damageCar(car,260*dt,false);
    }
  },
  counterstrike(){
    const k=Kaiju;
    k.go('stagger',2.6);
    if(!k.on) return;
    const impact=k.b.chest.getWorldPosition(V());
    Beasts.roar(impact,38,2);
    FX.puff(impact,28,14,4,22,[.04,.015,.09],.8,2);
    FX.bubbles(impact,44,28,1);
    if(near(P.pos,impact,125))
      P.vel.addScaledVector(P.pos.clone().sub(impact).normalize(),22);
  },
  emergency(dt){
    const k=Kaiju, city=this.phase==='city';
    if(!city) Locker.alarm=1;
    for(const m of this.subs){
      m.visible=k.on;
      if(!m.visible) continue;
      const s=m.userData.side, a=G.t*.14+s*1.57;
      m.position.set(k.pos.x+Math.cos(a)*142,123+s*11,k.pos.z+Math.sin(a)*142);
      m.lookAt(k.pos.x,119,k.pos.z);
    }
    this.pulse-=dt;
    if(this.pulse<=0){
      this.pulse=4;
      if(city){
        scareAt(k.pos,1000,6);
        for(const v of cars) if(v.ai==='traffic'&&near(v.pos,k.pos,980)) v.panic=6;
        if(this.evacuation){
          Sound.tone(365,740,1.6,'sine',.1); Sound.tone(710,370,2,'sine',.06);
          G.shake=Math.max(G.shake,.32);
        }
      } else if(k.on){
        Beasts.roar(k.pos,39,1);
        FX.bubbles(k.pos,40,19,1);
      }
    }
    // Fire at the waterfront or the Kraken even when the player is out of sight.
    if(k.state==='roam'&&k.beamCD<=0){
      k.go('prime',KJ.prime);
      if(city) k.beamAim.set(Math.sin(G.t)*195,32,-135);
      else k.beamAim.set(KRAKEN.x,Math.max(KRAKEN.y,Kraken.top(KRAKEN.x,KRAKEN.z))+8,KRAKEN.z);
      k.fixedShot=true;
    }
  },
  tick(dt){
    const k=Kaiju;
    if(G.clock<this.last-12) this.day++;
    this.last=G.clock;
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!k.alive()) return false;
    if(this.phase==='sleep' && this.day>=3*(this.tide+1) && !this.cooldown &&
       G.mode==='play'&&!save.side&&!War.on){
      this.tide=Math.floor(this.day/3);
      this.wake('tide');
      if(this.tide%4===0) this.rampage();
      store();
    }
    this.remaining-=dt;
    if(this.phase==='stir'&&this.remaining<=0){ this.change('sleep'); this.bruise=0; }
    const asleep=this.phase==='sleep'||this.phase==='stir';
    k.resting=damp(k.resting,asleep?(this.phase==='stir'?.48:1):0,.97,dt);
    if(asleep){
      k.sp=0; k.vel.set(0,0,0); k.heat=.09; k.jawTo=.015;
      if(k.mesh.visible){ k.pose(dt); k.solid(); }
      return true;
    }
    if(this.travelling){this.travel(dt);return true;}
    if(!this.story && this.remaining<=0){this.rest();return true;}
    if(this.phase==='city'||this.phase==='clash') this.emergency(dt);
    return false;
  }
};
