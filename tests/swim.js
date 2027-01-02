// Fresh gameplay page. Take the same half-second turn at two simulation rates.
() => {
  const check = (ok, message) => { if (!ok) throw Error(message); };
  function turn(hz) {
    P.pos.set(0, 55, 0); P.vel.set(0, 0, 0);
    P.yaw = P.pitch = P.turn = P.roll = P.phase = G.cam.yaw = 0;
    G.cam.pitch = -.06;
    hero.thrust = hero.brake = hero.uB.z = 0;
    hero.uB.y = .085;
    I.y = 1; I.x = I.v = 0; I.boost = true; P.st = 1;
    for (let i = 0; i < hz / 2; i++) {
      if (i === hz / 6) check(hero.thrust > .6 && hero.uB.y > .22, 'tail loading');
      if (i === hz / 3) I.x = 1;
      updatePlayer(1 / hz);
    }
    check(P.roll * P.turn < 0 && hero.uB.z * P.turn < 0, 'bank and tail lag');
    const phase = hero.uB.x, amplitude = hero.uB.y;
    I.y = I.x = 0; I.boost = false;
    for (let i = 0; i < hz / 3; i++) updatePlayer(1 / hz);
    check(hero.brake > .5 && hero.uB.y < amplitude && hero.uB.x > phase, 'braking glide');
    return phase;
  }
  check(Math.abs(turn(30) - turn(60)) < .2, 'frame-rate dependent beat');
  return 'accelerate, turn and brake passed';
}
