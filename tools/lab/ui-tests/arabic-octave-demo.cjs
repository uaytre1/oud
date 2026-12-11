// For the owner's choice (words.md W10, fix 9): the low فا (string 6 open) and the فا of string 3 finger 2 look the same in
// line 1 of حب إيه. noteHTML(note, { oct: true }) adds a small قرار (low) / جواب (high) under the name. Not switched on in
// the lesson (that is app.js); this draws line 1's notes both ways from the app's own data and component.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/arabic-octave-demo.cjs <base-url> <png>
const { chromium } = require(process.env.PWMOD);
const [base, png] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 600 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
  await p.goto(base + '#/songs'); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => {
    const { NOTES, noteHTML, octaveOf } = await import('/js/notes.js');
    const line = ['si', 'do', 'la', 'sol', 're', 'faL', 'fa', 'fa'].map((k) => NOTES[k]);   // line 1 of حب إيه, first notes
    const chip = (n, oct) => `<div style="display:flex;flex-direction:column;align-items:center;min-width:44px;padding:8px 6px;border:1px solid var(--line);border-radius:var(--r-chip,16px);background:var(--card)"><span class="ar" style="font-size:24px;line-height:1.2">${noteHTML(n)}</span>${oct && octaveOf(n) ? `<small class="ar" style="font-size:12px;color:var(--gold);line-height:1">${octaveOf(n)}</small>` : '<small style="font-size:12px;line-height:1">&nbsp;</small>'}</div>`;
    const row = (oct) => `<div style="display:flex;gap:6px;direction:rtl;flex-wrap:wrap">${line.map((n) => chip(n, oct)).join('')}</div>`;
    const big = (n, oct) => `<div style="text-align:center;flex:1"><div class="ar" style="font-family:var(--ar-big);font-size:64px;line-height:1.1">${noteHTML(n)}</div>${oct ? `<div class="ar" style="font-size:16px;color:var(--gold)">${octaveOf(n) || '&nbsp;'}</div>` : '<div style="font-size:16px">&nbsp;</div>'}<div style="font-size:13px;color:var(--muted)">String ${n.string} · ${n.finger ? 'finger ' + n.finger : 'open'}</div></div>`;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--bg);color:var(--text);padding:14px;font:600 15px/1.4 var(--ui)';
    box.innerHTML = `<div style="color:var(--muted);font-size:13px">Now: the low فا and the فا look the same</div>${row(false)}
      <div style="display:flex;margin:8px 0">${big(NOTES.faL, false)}${big(NOTES.fa, false)}</div>
      <div style="color:var(--muted);font-size:13px;margin-top:6px">With the octave tag (قرار = low, جواب = high)</div>${row(true)}
      <div style="display:flex;margin:8px 0">${big(NOTES.faL, true)}${big(NOTES.fa, true)}</div>`;
    document.body.append(box); await new Promise((r) => setTimeout(r, 200));
    return line.map((n) => octaveOf(n) || '-').join(' ');
  });
  await p.screenshot({ path: png }); console.log('octave tags of line 1:', r); await b.close();
})();
