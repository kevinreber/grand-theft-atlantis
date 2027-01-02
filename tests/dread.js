// Playwright evaluates this in a fresh test-mode game.
async () => {
  const ok = (value, message) => { if (!value) throw Error(message); };
  const nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what) => { for (let i = 0; i < 200; i++) { if (f()) return; await nap(50); } throw Error('never happened: ' + what); };
  updateCops = updateCits = () => { };
  const go = (at, s, each) => { for (let i = 0; i < s * 10; i++) { P.hp = 100; P.pos.copy(at()); P.vel.set(0, 0, 0); phoneQ.length = 0; Dread.update(.1); each?.(); } };
  const calls = []; const play = Sound.play; Sound.play = function (id, p, o) { if (['song', 'wail', 'creak', 'chitter', 'grumble'].includes(id)) { ok(p, id + ' has no place'); calls.push(id); } return play.call(this, id, p, o); };
  ok(Sound.ctx, 'no sound'); await until(() => ['dreaming', 'slumber', 'magma', 'chitter'].every(id => Sound.made[id]), 'the sounds are made');

  // Nothing of it reaches the middle of any town.
  for (const [x, z] of [[0, 0], [SFC.x, SFC.z], [NYC.x, NYC.z], [BKN.x, BKN.z]]) go(() => V(x, 40, z), 30, () => ok(!Dread.now && !calls.length && !Dread.L.some(m => m.src), 'a monster is heard at ' + [x, z] + ': ' + calls));

  // Close by, every one of them makes itself heard, and is quiet again when you leave.
  const said = new Set(), say = Dread.say; Dread.say = function (m, l) { said.add(m.who); ok(m.mood() === l[0], 'wrong mood'); say.call(this, m, l); };
  for (const m of Dread.L) {
    calls.length = 0; go(() => m.at().clone().add(V(0, 30, 0)), 45, () => { if (Dread.now && !Dread.now.src) Dread.now.t = Math.min(Dread.now.t, 2); });
    const name = m.who || m.of.name; if (m.call) ok(calls.includes(m.call), name + ' makes no call'); if (m.bed) ok(m.src, name + ' has no sound of its own'); if (m.says) ok(said.has(m.who), name + ' says nothing');
    go(() => V(0, 40, 0), 2); ok(!m.src && !Dread.now, name + ' follows you home');
  }

  // Cthulhu's stare makes him speak at once, the words are shown while he does, and his mouth moves.
  for (const m of Dread.L) for (const l of m.says || []) l.back = 0;
  const C = Dread.L[0], by = () => Cthulhu.mouth.clone().add(V(0, 0, 60)); go(by, 1); Dread.hush(); Cthulhu.go('gaze', 9); go(by, .5); ok(Dread.now?.m === C, 'the stare is silent');
  await until(() => Dread.now?.src, 'the recording plays'); ok($('murmur').classList.contains('show') && $('murmur').textContent.startsWith('Cthulhu'), 'no subtitle');
  let wide = 0; await until(() => (wide = Math.max(wide, Dread.mouth(Cthulhu))) > .1, 'his mouth moves'); ok(!Dread.mouth(Leviathan), 'the wrong mouth');
  G.mode = 'pause'; Dread.update(.1); ok(!Dread.now && !$('murmur').classList.contains('show'), 'talks through a pause'); G.mode = 'play';

  // No line comes back within a minute, and a beaten monster is quiet.
  Cthulhu.go('sleep'); const lines = []; Dread.say = function (m, l) { lines.push(l[1]); l.back = G.t + 60; }; go(by, 200); ok(lines.length === 4 && new Set(lines).size === 4, 'repeats itself: ' + lines.length);
  Dread.say = say; Cthulhu.hp = 0; Cthulhu.go('dead', 300); go(by, 20, () => ok(!Dread.now, 'talks in its sleep')); ok(!C.src, 'hums when beaten');

  // Every line has a recording.
  let n = 0; for (const m of Dread.L) for (const [, t] of m.says || []) { ok((await Talk.clip(m.who, t))?.duration > .5, 'not recorded: ' + t); n++; }
  return `dread checks passed, ${n} lines`;
}
