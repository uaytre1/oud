// The flat sign has one look in Arabic and Latin text (design.md step 3; js/note-signs.js).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/design-signs.cjs [base-url]
const { chromium } = require(process.env.PWMOD);
const base = process.argv[2] || 'http://127.0.0.1:8863/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
  await p.goto(base + '#/songs'); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => {
    const box = document.createElement('div'); box.innerHTML = '<p id="tLat">Ajam on Si♭</p><p id="tAr" class="ar">سي♭</p><svg><text id="tSvg">Si♭</text></svg>';
    document.querySelector('#homeSongs').append(box); await new Promise((r) => setTimeout(r, 100));
    const f = (id) => { const s = document.querySelector(`#${id} .nsign`); return s ? getComputedStyle(s).fontFamily + ' ' + getComputedStyle(s).fontSize : null; };
    const out = { lat: f('tLat'), ar: f('tAr'), svgWrapped: !!document.querySelector('#tSvg .nsign'), latText: document.querySelector('#tLat').textContent };
    box.remove(); return out;
  });
  await b.close();
  const ok = r.lat && r.ar && r.lat.split(' ')[0] === r.ar.split(' ')[0] && !r.svgWrapped && r.latText === 'Ajam on Si♭';
  console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(r)); process.exit(ok ? 0 : 1);
})();
