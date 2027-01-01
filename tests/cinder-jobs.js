// Playwright, fresh test-mode game. Drive the mission checks independently of
// the long monster walks: the event tests cover movement and beam damage.
() => {
  const j = CinderJobs, check = (ok, what) => { if (!ok) throw Error(what); };
  step(.03);
  const cash = P.cash;
  const here = p => { P.pos.copy(p); P.vel.set(0,0,0); };
  const visit = () => { here(j.hostAt); useKey(); Talk.skip(); SideJobs.update(.05); };
  const sample = (seconds, phase = 3) => {
    here(j.target);
    for (let i = 0; i < Math.ceil(seconds*20); i++) {
      G.t = 60 + phase - 2*j.stage + .05*i;
      SideJobs.update(.05);
    }
  };
  for (const [i,path] of j.paths.entries()) for (const [k,p] of path.entries()) {
    const q = p.clone(); collide(q,3);
    check(q.distanceTo(p)<1, 'blocked target '+i+'/'+k);
  }
  here(j.hostAt); useKey(); check(Talk.on && !j.active, 'wait for briefing');
  Talk.skip(); check(j.active && j.mission===0,'Q started');
  War.begin(); check(!War.on, 'no concurrent navy');
  updateHud(.01,camera); drawFull();
  check(!$('sidegoal').hidden && $('jobs').textContent.includes('Let Sleeping Gods Lie'),'mission UI');
  sample(1); here(j.hostAt); SideJobs.update(.05); check(!j.held,'hold broken');
  sample(3.1); check(j.stage===1,'first reading');
  SideJobs.drop(); check(!j.active && j.stage===1, 'survey checkpoint');
  visit(); sample(3.1); sample(3.1);
  check(j.mission===1 && P.cash===cash+500, 'survey reward');
  const hp=P.hp; sample(.2,.2); check(P.hp<hp && !j.stage,'security surge');
  sample(1.1); sample(1.1);
  P.veh=cars[0]; sample(2.1); check(j.mission===1 && j.stage===2, 'must leave ride');
  P.veh=null; sample(2.1);
  check(j.mission===2 && Cinder.phase!=='sleep','awake');
  Cinder.phase='roam'; SideJobs.update(.05); check(Cinder.phase==='march','march');
  sample(.1); check(!j.stage,'no evacuation before arrival');
  Cinder.phase='city'; sample(.05); check(j.stage===1,'start escape');
  here(j.hostAt); SideJobs.update(66); check(!j.stage,'escape timeout resets gates');
  for (let i=0;i<6;i++) sample(.05);
  check(j.mission===3,'escaped');
  sample(2.1); check(Cinder.phase==='lure' && j.stage===1,'first lure');
  sample(2.1); sample(2.1); check(j.mission===3 && j.stage===2,'wait for clash');
  Cinder.phase='clash'; sample(2.1); check(j.mission===4,'clash');
  sample(2.1); sample(2.1);
  G.mode='down'; SideJobs.update(.05); G.mode='play';
  check(j.active && j.stage===2, 'respawn keeps last checkpoint');
  sample(.2,.3); check(j.active,'red pulse rejects release');
  sample(1.1);
  check(!j.active && j.done && !j.ring.visible && !j.probe.visible, 'closed chain');
  check(P.cash===cash+8000 && !j.offer(), 'paid once');
  const stored=JSON.parse(localStorage.getItem(SAVE_KEY));
  check(stored.cinderMission===5 && !stored.side,'persist completion');
  SideJobs.reset(); check(!j.done && !j.stage && !j.mission, 'reset progress');
  return 'Cinder Shelf mission checks passed';
}
