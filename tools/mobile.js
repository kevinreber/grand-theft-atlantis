// Only run inside the disposable Playwright page created by mobile.py.
// Use the normal game loop's simulation and force GPU completion as in bench.js.
window.mobileBench = async options => {
  if (!TOUCH || !window.TEST || G.mode !== 'title') throw Error('Expected fresh touch test page');
  const downtown = SCENES.find(s => s[0] === 'Downtown Atlantis');
  const scenes = [downtown, ['GT drive', 0, 34, -220, 0, 0, 12],
    ['City evacuation', 66, 103, -306, Math.PI, .1, 12]];
  const gl = renderer.getContext();
  GFX.set(options.tiers[0]);
  begin();
  step(1/60);
  GFX.render();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const firstFrameMs = Math.round(performance.now());
  const scenario = name => {
    if (name === downtown[0]) return null;
    if (name === 'GT drive') {
      const car = makeCar('cuda', '#c32129'), start = P.pos.clone();
      car.ai = 'player';
      car.pos.copy(P.pos);
      setDriver(car, false);
      P.veh = car;
      P.vel.set(0, 0, car.d.max);
      stick.y = 1;
      stick.boost = true;
      return {
        frame() {
          if (P.veh !== car || car.sink) throw Error('Lost benchmark vehicle');
        },
        finish() {
          const meters = Math.round(P.pos.distanceTo(start));
          stick.y = 0;
          stick.boost = false;
          leaveCar(true);
          if (meters < options.frames * .65) throw Error('Drive obstructed');
          return { meters };
        }
      };
    }
    Cinder.place(0, -470, 0);
    Cinder.change('city', 145);
    Kaiju.resting = 0;
    Kaiju.beamCD = 0;
    // Advance the warning off the clock so every measured frame includes the beam.
    for (let i = 0; i < 45; i++) Kaiju.update(.05);
    let beamFrames = 0;
    return {
      frame(i) {
        if (i >= 0 && Kaiju.ray.visible) beamFrames++;
      },
      finish() {
        if (!beamFrames || !Cinder.evacuation) throw Error('Missing evacuation or beam');
        return { beamFrames };
      }
    };
  };
  return { firstFrameMs, ...await runBench({ ...options, scenes, scenario }) };
};
