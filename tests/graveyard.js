// Playwright evaluates this in a fresh test-mode game.
() => {
  const ok = (value, message) => { if (!value) throw Error(message); };
  const moved = (p, r) => { const q = p.clone(); collide(q, r); return q.distanceTo(p); };

  // Every hollow wreck has a way in for the shark, and hides you once inside.
  const S = 1.5, probe = V();
  for (const [name, h] of Object.entries(HULLS)) {
    if (h.up) continue;
    const z = { 'SHIP HAPPENS': .24, 'SHIP HAPPENS ': -.25 }[name] || 0;
    const start = V(0, h.mid ? 0 : h.H * .5, z * h.L).applyMatrix4(h.m);
    start.y = Math.max(start.y, groundAt(start.x, start.z) + 2.2);
    ok(moved(start, 1.5) < 3, name + ' has no room inside'); collide(start, 1.5); // a clam may sit in the middle, and it is solid
    ok(coverAt(start) === 'wreck', name + ' does not hide you');
    const free = (i, j, k) => moved(probe.set(start.x + i * S, start.y + j * S, start.z + k * S), 1.5) < .35;
    const seen = new Set(['0,0,0']), queue = [[0, 0, 0]]; let out = false;
    ok(free(0, 0, 0), name + ' is blocked inside');
    while (queue.length && seen.size < 90000) {
      const [i, j, k] = queue.shift();
      if (Math.hypot(i, j, k) * S > h.L * .62) { out = true; break; }
      for (const [a, b, c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]) {
        const next = [i + a, j + b, k + c], key = next.join();
        if (!seen.has(key)) { seen.add(key); if (free(...next)) queue.push(next); }
      }
    }
    ok(out, name + ' is sealed');
  }
  for (const [name, p, r] of [['Mort', YARD.mort, 1.5], ['Bess', Yard.bess.position, 1.2]])
    ok(moved(p, r) < .5, name + ' is inside something');

  // Lost Souls, from offer to payment.
  War.reset(); SideJobs.reset(); Yard.reset(); save.gangs.turf = {};
  G.mode = 'play'; P.veh = null; W.stars = 0;
  P.pos.copy(YARD.mort).add(V(3, 2, 6)); P.vel.set(0, 0, 0);
  ok(Yard.offer(), 'Mort has no job');
  useKey(); ok(Talk.on && !Yard.on, 'Mort did not explain the job'); Talk.skip(); ok(Yard.on, 'the job did not start');
  P.pos.copy(SideJobs.club); ok(!SideJobs.offer(), 'two jobs at once');
  Yard.souls.forEach((s, i) => {
    P.pos.copy(s.o.position); Yard.update(.01); ok(s.got, 'soul ' + i + ' was not caught');
  });
  ok(Gangs.grudge.bones > 0, 'the Skeleton Crew did not mind');
  const cash = P.cash; P.pos.copy(YARD.mort); Yard.update(.01);
  ok(!Yard.on && save.souls === 1 && P.cash === cash + 1000, 'no payment');
  P.pos.copy(YARD.mort).add(V(3, 2, 6)); useKey(); Talk.skip(); G.mode = 'down'; Yard.update(.01); G.mode = 'play';
  ok(!Yard.on, 'going down should end the job');

  // Bess's soup.
  P.pos.copy(Yard.bess.position).add(V(0, 0, 3)); P.hp = 40; Yard.update(1); ok(P.hp > 60, 'no soup');
  Yard.reset(); Gangs.grudge = {}; P.hp = 100;
  return 'ok';
}
