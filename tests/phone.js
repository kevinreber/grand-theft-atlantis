// Playwright evaluates this in a fresh test-mode game, on a pretend iPhone.
async () => {
  const ok = (value, message) => { if (!value) throw Error(message); }, frame = () => { step(1 / 60); GFX.render(); };
  ok(TOUCH && Phone.on && GFX.tier === 1, 'phones start at medium, with phone.js on'); ok(GFX.R === 100 && sunL.shadow.mapSize.x === 1024, 'lighter shadows');
  ok(Phone.hz > 0 && Phone.slow >= .024, 'frame rate of the screen'); const hz = Phone.hz; Phone.hz = 30; ok(Phone.slow > 1 / 30, 'Low Power Mode is not slowness'); Phone.hz = hz;
  renderer.setPixelRatio(.2); GFX.resize(); G.mode = 'play'; // small pictures: only the shapes matter here
  const own = new Map(); G.scene.traverse(o => { if (o.isMesh && !o.userData.reef) own.set(o.geometry, o.geometry.index); });
  for (let i = 0; i < 12; i++) { frame(); while (Phone.jobs.size) await new Promise(r => setTimeout(r, 5)); }
  ok(!Beasts.L.some(b => b.mesh?.isSkinnedMesh && Phone.shapes.get(b.mesh.geometry)), 'monsters with bones keep their full shape'); let models = 0; for (const [g, index] of own) { ok(g.index === index, 'a model lost its own triangles'); const L = Phone.shapes.get(g); if (!L?.length) continue; models++;
    const n = g.attributes.position.count; let last = (index || g.attributes.position).count; for (const [, a] of L) { ok(a.count < last && a.count % 3 === 0, 'every step is simpler'); last = a.count; for (const i of a.array) if (i >= n) throw Error('corner out of range'); } }
  ok(models > 20, 'only ' + models + ' models have simpler shapes');
  const count = () => { renderer.info.autoReset = false; renderer.info.reset(); for (let i = 0; i < 6; i++) frame(); return renderer.info.render.triangles; }; const less = count(); Phone.on = false; const all = count(); Phone.on = true; ok(less < all * .7, `triangles ${less} of ${all}`);
  GFX.set('low'); ok(GFX.time && !sunL.castShadow && GFX.main.samples !== 4, 'low is light'); frame();
  GFX.set('high'); ok(!Phone.on && GFX.R === 150 && sunL.shadow.mapSize.x === 2048, 'high is the same as on a computer'); frame();
  const e = renderer.getContext().getError(); ok(!e, 'graphics error ' + e); return `phone checks passed, ${models} models, ${Math.round(less / all * 100)}% of the triangles`;
}
