// Speed test. Paste tools/scenes.js and then this file into the console of any version of the
// game, or load them with a script tag, and wait for BENCH.done. Keep the tab in front.
//
//   runBench({ w: 2560, h: 1440, frames: 240, tiers: ['high'] })
//
// Optional scenario(name) returns a route with frame(i) and finish(), or null for a camera pan.
// Every frame: move the world on by 1/60 s, move the camera, draw, then wait until the
// graphics card has really finished (a one pixel read). So the numbers are not capped by the
// screen, and a frame time is processor and graphics card added up. The random numbers, the
// places and the camera path are the same for every version.
window.runBench = async ({ w = 2560, h = 1440, frames = 240, warm = 90, tiers = ['high'], only = null, scenes = SCENES, scenario = null } = {}) => {
  const B = window.BENCH = { done: false, rows: [], size: [w, h], frames }; window.TEST = true; const old = Math.random; let s = 7; Math.random = () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  const gl = renderer.getContext(), one = new Uint8Array(4), info = renderer.info, e = gl.getExtension('WEBGL_debug_renderer_info'); B.gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; info.autoReset = false;
  const nap = ms => new Promise(r => { const c = new MessageChannel(), t = performance.now(); c.port1.onmessage = () => performance.now() - t >= ms ? r() : c.port2.postMessage(0); c.port2.postMessage(0); }), // a timer would be slowed down in a tab that is not in front
    q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))], r2 = x => Math.round(x * 100) / 100;
  try {
    if (G.mode === 'title') begin(); await nap(300); if (typeof Talk !== 'undefined' && Talk.cancel) Talk.cancel(); G.mode = 'play'; Outer.finishAll();
    for (const tier of tiers) {
      GFX.set(tier); renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); GFX.resize(); if (typeof Pages !== 'undefined') await Pages.loading;
      for (const sc of scenes) {
        if (only && !only.includes(sc[0])) continue; s = 7; G.mode = 'play'; goScene(sc, 5); const at = P.pos.clone(), T = [], C = []; let calls = 0, tris = 0;
        const route = scenario?.(sc[0]);
        for (let i = -warm; i < frames; i++) {
          await nap(i < 0 && i % 30 === 0 ? 60 : 0); info.reset(); const t0 = performance.now(); P.hp = 100; G.mode = 'play'; step(1 / 60);
          if (route) route.frame(i);
          else { P.pos.copy(at); P.vel.set(0, 0, 0); G.cam.yaw = sc[4] + Math.max(i, 0) / frames * Math.PI * 2; G.cam.pitch = sc[5]; G.cam.idle = -1e9; G.clock = sc[6]; }
          GFX.render(); const t1 = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const t2 = performance.now();
          if (i >= 0) { T.push(t2 - t0); C.push(t1 - t0); calls += info.render.calls; tris += info.render.triangles; }
        }
        const details = route?.finish();
        const avg = T.reduce((a, b) => a + b) / T.length; T.sort((a, b) => a - b); C.sort((a, b) => a - b); const worst = T.slice(-Math.max(1, Math.round(T.length / 100)));
        B.rows.push({ ...details, tier, scene: sc[0], fps: r2(1000 / avg), low1: r2(1000 / (worst.reduce((a, b) => a + b) / worst.length)), ms: r2(avg), p50: r2(q(T, .5)), p99: r2(q(T, .99)), cpu50: r2(q(C, .5)), calls: Math.round(calls / frames), mtris: r2(tris / frames / 1e6), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 });
      }
    }
  } catch (x) { B.error = x.stack; }
  Math.random = old; info.autoReset = true; B.done = true; return B;
};
