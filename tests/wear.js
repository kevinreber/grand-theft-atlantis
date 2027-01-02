() => {
  function check(ok, message) { if (!ok) throw Error(message); }
  for (const type of Object.keys(CARS)) {
    const v = cars.find(c => c.type === type);
    check(v, type);
    const original = v.body.geometry;
    v.ai = 'player';
    P.veh = v;
    P.pos.copy(v.pos).y = v.pos.y = 10;
    setDriver(v, false);
    damageCar(v, v.d.hp * .3);
    updateCar(v, .016);
    check(v.body.geometry !== original && !v.dome.visible, 'dent only');
    check(v.body.geometry.attributes.color === original.attributes.color, 'preserve packed paint');
    check(v.body.geometry.attributes.position.array.some((x, i) => x !== original.attributes.position.array[i]), 'bent hull');
    damageCar(v, v.d.hp * .25);
    updateCar(v, .016);
    check(v.dome.visible && v.crack.visible && !v.leak, 'glass');
    v.hp = v.d.hp * .2;
    const start = FX.i;
    updateCar(v, .016);
    check(v.leak > 0 && FX.i !== start, 'leaking');
    v.hp = v.d.hp;
    updateCar(v, .016);
    check(v.body.geometry === original && !v.dome.visible && !v.crack.visible && !v.leak, 'repair');
    v.hp *= .4;
    updateCar(v, .016);
    const fresh = v.body.geometry = carGeo(type, '#ff3d5a');
    v.hp = v.d.hp;
    updateCar(v, .016);
    check(v.body.geometry === fresh, 'respray');
  }
  return 'five vehicle types passed';
}
