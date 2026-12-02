// usage: node tools/lab/trem_along_test.mjs [app dir]
// TREM_ALONG unit check: a 5-stroke la tremolo (tremSpan 1) between two notes; the learner plays la once at its start and
// lets it sound (one pick), then the next note. Expect: the 4 later strokes 'ok' (held), score 100; a wrong note in the
// stretch instead: the strokes stay missed.
const dir = process.argv[2] || new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const { analyzeTake, TREM_ALONG } = await import(dir + '/js/analyze.js'), { NOTES } = await import(dir + '/js/notes.js');
const N = (t, key, extra = {}) => ({ t, key, ...NOTES[key], ...extra });
const ref = [N(0, 're'), N(0.5, 'la', { tremSpan: 1 }), N(0.6, 'la', { tremSpan: 1 }), N(0.7, 'la', { tremSpan: 1 }), N(0.8, 'la', { tremSpan: 1 }), N(0.9, 'la', { tremSpan: 1 }), N(1.4, 'sol')];
const P = (t, key, d = 0) => ({ t, midi: NOTES[key].midi + d, spread: 0 });
let fails = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails++; };
const a = analyzeTake([P(10, 're'), P(10.52, 'la'), P(10.75, 'la'), P(11.41, 'sol')], ref, { mode: 'along', start: 10, speed: 1 });
console.log('TREM_ALONG', TREM_ALONG, a.items.map((it) => `${it.ref.key}@${it.ref.t}:${it.status}${it.held ? '(held)' : ''}`).join(' '), JSON.stringify(a.score));
check(a.items.filter((it) => it.ref.tremSpan).every((it) => it.status === 'ok'), 'every tremolo stroke ok when la sounds through the stretch');
check(a.score.notes === 100, 'notes score 100');
const b = analyzeTake([P(10, 're'), P(10.52, 'sol'), P(11.41, 'sol')], ref, { mode: 'along', start: 10, speed: 1 });
console.log(b.items.map((it) => `${it.ref.key}@${it.ref.t}:${it.status}`).join(' '));
check(b.items.filter((it) => it.ref.tremSpan).every((it) => it.status !== 'ok'), 'no tremolo stroke ok when la is never heard');
console.log(fails ? 'FAIL' : 'PASS: In time takes a tremolo as its note sounding through its stretch.'); process.exit(fails ? 1 : 0);
