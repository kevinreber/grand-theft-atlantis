// Run in a fresh test-mode game. Advance just Barnaclysm to sample long migrations.
()=>{
  const k=Kaiju, c=Cinder;
  const check=(ok,msg)=>{if(!ok) throw Error(msg+' ('+c.phase+', '+k.state+')')};
  const run=seconds=>{for(let i=0;i<seconds*10;i++){ G.t+=.1; k.update(.1); }};
  const arrive=(phase,limit)=>{
    while(c.phase!==phase && limit-->0) run(1);
    check(c.phase===phase,'arrival '+phase);
  };
  step(.03);
  check(c.phase==='sleep'&&k.resting>.95,'starts asleep');
  const start=k.pos.clone();
  G.cam.pos.copy(start);
  run(3);
  check(k.mouth.y<85&&k.pos.equals(start),'curled at rest');
  c.blast(start); run(3);
  check(c.phase==='stir'&&k.resting<.65,'stirs');
  run(7); check(c.phase==='sleep','settles again');
  k.stung(40); k.stung(40);
  check(c.phase==='roam','sustained hits wake');
  c.rest(); run(1);
  check(c.phase==='sleep'&&c.cooldown>2400,'three day cooldown');
  k.stung(100); run(10); check(c.phase==='sleep','cooldown blocks hits');
  c.cooldown=0; c.day=2; c.last=23.99; G.clock=.01;
  run(1); check(c.phase==='roam','volcanic tide');
  c.resetShelf(); c.day=11; c.last=23.99;
  run(4); check(c.phase==='march','seasonal march');
  store();
  const saved=JSON.parse(localStorage.getItem(SAVE_KEY)).cinder;
  check(saved.phase==='march'&&saved.day===12&&saved.x===k.pos.x,'save position and season');
  arrive('city',155);
  G.cam.pos.copy(k.pos);
  P.pos.copy(Arms.shops[0].p);
  const cash=P.cash;
  Arms.openShop(); Arms.openShop();
  check(P.cash===cash+350&&c.looted.length===1,'one raid per shop');
  run(3); check(k.ray.visible&&c.subs.every(m=>m.visible),'city beam and navy');
  c.lure(); check(!c.subs.some(m=>m.visible)&&!k.ray.visible,'evacuation ends');
  arrive('clash',65);
  run(3); check(Locker.alarm===1&&k.state==='beam','Kraken showdown');
  run(2); check(k.state==='stagger'&&!k.ray.visible,'Kraken interrupts the beam');
  c.rest(); arrive('sleep',200);
  check(k.pos.equals(start)&&k.resting===1,'home again');
  return 'dormancy, tides, evacuation, loot, clash and return passed';
}
