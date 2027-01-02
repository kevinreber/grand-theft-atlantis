// Playwright evaluates this in a fresh test-mode game.
async () => {
  const ok = (value, message) => { if (!value) throw Error(message); };
  const run = s => { for (let i = 0; i < s * 20; i++) { P.hp = 100; step(.05); } };
  const heard = f => { Sound.last = {}; f(); return Object.keys(Sound.last); };
  const at = d => P.pos.clone().add(V(d, 0, 0));

  // Every effect can be made, and is neither silent nor broken.
  for (const id in SFX.L) { const b = SFX.render(id); let top = 0; for (const v of b) { ok(Number.isFinite(v), id + ' is broken'); top = Math.max(top, Math.abs(v)); } ok(top > .5 && top <= 1, id + ' peaks at ' + top); }

  // Things are heard nearby and not from across the map.
  for (const id of ['boom', 'splash', 'gang', 'harpoon', 'hit']) { ok(heard(() => Sound[id] ? Sound[id](at(20)) : Sound.play(id, at(20))).includes(id), id + ' is silent nearby'); ok(!heard(() => Sound[id] ? Sound[id](at(500)) : Sound.play(id, at(500))).length, id + ' carries too far'); }
  ok(Sound.near(at(20)) > Sound.near(at(60)), 'distance'); G.cam.yaw = 0; G.cam.pos.copy(P.pos); ok(Sound.side(at(-30)) > .5 && Sound.side(at(30)) < -.5, 'left and right');

  // The Leviathan leaps far out at sea. Nobody in Atlantis hears it.
  let leaps = 0; const fly = Sound.splash; Sound.splash = function (p) { ok(p, 'a splash from nowhere'); leaps++; fly.call(this, p); };
  Sound.last = {}; run(70); ok(leaps && !Sound.last.splash && !Sound.last.boom, 'noise from far away: ' + leaps);

  // Every version of every mission line has a recording.
  const lines = []; for (const m of MISSIONS) for (const [who, text] of m.brief) for (const t of typeof text === 'string' ? [text] : [...text.toString().matchAll(/'((?:[^'\\]|\\.)* (?:[^'\\]|\\.)*)'/g)].map(x => x[1])) lines.push([who, t]);
  ok(lines.length > 40, 'lines'); for (const l of lines) ok(await Talk.clip(...l), 'not recorded: ' + l);
  const two = await Promise.all([Talk.clip('Cousin Hammer', 'not a line'), Talk.clip(...lines[0])]); ok(!two[0] && two[1].duration > 1, 'missing line');
  return 'sound checks passed';
}
