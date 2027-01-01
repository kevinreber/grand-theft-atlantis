() => {
  step(.03);
  const check = (ok, label) => { if (!ok) throw Error(label); };
  const g = Gangs, t = TURF.find(t => t.gang === 'sun');
  P.pos.set(-355, 55, 592);
  P.vel.set(0, 0, 0);
  check(g.turfAt(-355, 592) === t && t.spots.length && g.sunFlags.visible, 'Sunwake Cut');
  for (let i = 0; i < 3; i++) {
    const m = g.spawn('sun', -355, 55, 592, { turf: t });
    g.hurt(m, 1000, m.pos);
  }
  check(g.war?.t === t, 'pirate turf war');
  const heights = new Map();
  for (let wave = 1; wave <= 3; wave++) {
    g.updateWar(4);
    const pirates = g.mem.filter(m => m.role === 'war');
    check(g.war.wave === wave && pirates.length, 'wave ' + wave);
    check(pirates.some(m => m.boss) === (wave === 3), 'captain timing');
    for (const m of pirates) {
      const geo = m.mesh.geometry, scale = m.mesh.scale.y;
      heights.set(geo, geo.userData.bodyHeight * scale);
      if (m.boss) {
        const box = geo.boundingBox;
        check(Math.abs((box.max.y - box.min.y) * scale - 5.207) < .001, 'captain stands 17 feet 1 inch');
      }
      g.hurt(m, 1000, m.pos);
    }
  }
  const models = [0, 1, 2, 3, 4, 5].map(i => g.geo["sun" + i]);
  check(new Set(models).size === 6 && models.every(m => m?.boundingSphere.radius > 0), "six pirate builds");
  const ordered = [...heights.values()].sort((a,b) => a-b);
  check(ordered.length === 6 && ordered.every((v,i) => !i || v-ordered[i-1] > .15), 'distinct heights');
  const expected = [2.63, 3.46, 5.207, 2.2, 2.95, 3.12];
  models.forEach((geo, i) => {
    check(Math.abs(heights.get(geo) - expected[i]) < .001, 'pirate height ' + i);
    const size = geo.boundingBox.getSize(new THREE.Vector3());
    check(Number.isFinite(size.length()) && size.x > 0 && size.z > 0, 'pirate bounds ' + i);
  });
  const cash = P.cash;
  g.updateWar(4);
  check(!g.war && P.cash === cash + 800, 'capture reward');
  check(save.gangs.turf.sunwake === HOME_GANG && !g.sunFlags.visible, 'capture');
  g.lose(t);
  check(g.owner(t) === 'sun' && g.sunFlags.visible, 'recapture');
  return 'Sunwake Cut, captain, payout and flags';
}
