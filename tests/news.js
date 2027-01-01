// Playwright evaluates this in a fresh test-mode game.
() => {
  const ok = (value, message) => { if (!value) throw Error(message); };
  const days = NEWS.map(d => d.day); ok(days.every(d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d))), 'bad date');
  ok(days.every((d, i) => !i || d < days[i - 1]), 'newest day must come first, one list a day');
  const all = NEWS.flatMap(d => d.items); ok(NEWS.every(d => d.items.length) && all.every(i => i.length === 2 && i.every(s => typeof s === 'string' && s.trim())), 'every line needs a headline and a text');
  ok(new Set(all.map(i => i[0])).size === all.length, 'same headline twice');

  setMode('pause'); $('pausenews').click(); ok($('news').open, 'did not open'); ok($('newslist').querySelectorAll('li').length === all.length, 'lines missing');
  const key = code => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  ok($('news').contains(document.activeElement), 'focus'); key('KeyP'); ok(G.mode === 'pause', 'a key reached the game');
  $('closenews').click(); ok(!$('news').open && G.mode === 'pause', 'did not go back to the pause menu');
  $('pausenews').click(); ok($('newslist').querySelectorAll('li').length === all.length, 'lines twice'); $('closenews').click(); setMode('play');
  return 'news checks passed';
}
