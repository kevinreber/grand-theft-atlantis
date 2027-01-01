// Playwright evaluates this in a fresh test-mode game.
() => {
  const ok = (value, message) => { if (!value) throw Error(message); };
  const run = s => { for (let i = 0; i < s * 20; i++) step(.05); };
  const visit = p => { P.pos.copy(p); P.pos.x += 5; P.vel.set(0, 0, 0); };
  // A stand-in for the browser's voices, so the test hears what would be said.
  const spoken = []; let current = null;
  const fake = { getVoices: () => [{ name: 'Albert', lang: 'en-US', localService: true }, { name: 'Online', lang: 'en-US', localService: false }, { name: 'Daniel', lang: 'en-GB', localService: true }],
    cancel() { current = null; }, speak(u) { spoken.push(u); current = u; u.onstart(); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (text) { this.text = text; };
  Object.defineProperty(SpeechSynthesisUtterance.prototype, 'voice', { set(v) { this.v = v; }, get() { return this.v; } });

  // Every story mission waits for the conversation, which finishes by itself.
  save.voices = 'off'; War.reset();
  for (let i = 0; i < MISSIONS.length; i++) {
    save.war = i; War.place(); visit(War.spot); step(.05); step(.05);
    ok(Talk.on && !War.on && !War.foes.length, 'mission ' + i + ' did not wait'); ok(!War.beam.visible, 'the marker beam is in the shot');
    const lines = Talk.on.lines; ok(lines.length >= 5 && lines.every(l => typeof l[1] === 'string' && VOICES[l[0]]), 'lines ' + i);
    ok(lines.at(-1)[0] !== 'Vinnie', 'the last line must give the job');
    hurt(50, 'test'); ok(P.hp > 99, 'hurt during a briefing');
    run(lines.reduce((n, l) => n + 1.6 + l[1].length * .058, 1)); ok(War.on === MISSIONS[i], 'mission ' + i + ' did not start');
    War.stopJob(); War.on = null; War.clear(War.foes); War.place(); P.hp = 100;
  }
  ok(!spoken.length, 'spoke with voices off');

  // Speech: each line is said once, waits for the voice, and is said again after a pause.
  save.voices = 'on'; Talk.seen.clear(); save.war = 0; War.place(); visit(War.spot); step(.05); step(.05);
  ok(spoken.length === 1 && spoken[0].voice.name === 'Daniel', 'voice choice');
  run(5.5); ok(Talk.on.i === 0, 'cut the voice off'); press('KeyP'); ok(G.mode === 'pause' && !current, 'pause');
  press('KeyP'); step(.05); ok(G.mode === 'talk' && spoken.length === 2 && Talk.on.i === 0, 'resume');
  press('KeyE'); step(.05); ok(Talk.on.i === 1 && spoken.length === 3, 'next'); press('KeyX'); ok(!Talk.on && War.on && !current && G.mode === 'play', 'skip');

  // A retry gets the short version. So does arriving in a car, with the full text on a first visit.
  War.stopJob(); War.on = null; War.clear(War.foes); War.place(); visit(War.spot); step(.05); ok(Talk.on.lines.length === 2, 'retry is not short'); Talk.skip();
  War.stopJob(); War.on = null; War.clear(War.foes); save.war = 4; Talk.seen.clear(); War.place(); P.veh = cars[0]; P.veh.ai = 'player'; visit(War.spot); step(.05); run(1.5);
  ok(Talk.on && P.veh && P.pos.distanceTo(War.ham.position) > P.veh.d.r + 5, 'car'); $('reset').onclick(); ok(!Talk.on && !War.on, 'clear progress');
  return 'briefing checks passed';
}
