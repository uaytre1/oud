// Material for a screens critic: phone-size pictures and measured facts of each screen (docs/memory/teaching-and-ui/critic-standard.md, area SCREENS).
// usage: PWMOD=<playwright> node tools/lab/ui-tests/critic-facts.cjs <base-url> <outdir>     SPOIL=1 makes the secretly worse copy that tests the critic
const { chromium } = require(process.env.PWMOD), fs = require('fs'), path = require('path');
const [base, out] = process.argv.slice(2);
const SCREENS = [['home', '#/'], ['songs', '#/songs'], ['practice', '#/practice'], ['lesson', '#/lesson/1/slow'], ['tuner', '#/tuner'], ['settings', '#/settings']];
const SPOIL = `body *{letter-spacing:-.2px} small,span,p,li,label,figcaption{font-size:10px!important;color:#6b6157!important} button,a[role=button]{min-height:28px!important;height:auto!important;padding:3px 8px!important} section,article,li{margin:3px 9px!important}`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }), facts = {};
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
    await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
    const p = await ctx.newPage();
    for (const [name, hash] of SCREENS) {
      await p.goto(base + hash); if (process.env.SPOIL) await p.addStyleTag({ content: SPOIL }); await p.waitForTimeout(700);
      if (w === 390) await p.screenshot({ path: path.join(out, name + '.png') });
      facts[`${name} ${w}x${h}`] = await p.evaluate(() => {
        const seen = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && c.visibility !== 'hidden' && +c.opacity > .05 && !e.closest('[hidden],[aria-hidden=true]'); };
        const lum = c => { const a = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
        const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
        const ground = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.backgroundImage !== 'none') return null; const v = rgb(c.backgroundColor); if (v.length === 3 || v[3] === 1) return v; } return null; };
        const texts = [...document.querySelectorAll('body *')].filter(e => seen(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
        const sizes = {}, low = [];
        for (const e of texts) { const c = getComputedStyle(e), px = Math.round(parseFloat(c.fontSize)); (sizes[px] = sizes[px] || []).push(e.textContent.trim().slice(0, 24));
          const g = ground(e); if (g) { const x = lum(rgb(c.color)), y = lum(g), k = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (k < 4.5) low.push([e.textContent.trim().slice(0, 24), +k.toFixed(1)]); } }
        const taps = [...document.querySelectorAll('button,a[href],input,select,[role=button]')].filter(seen).map(e => { const r = e.getBoundingClientRect(); return [(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), Math.round(r.width), Math.round(r.height)]; });
        return { 'text sizes px (examples)': Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, v.length + 'x ' + v.slice(0, 2).join(' | ')])), 'contrast under 4.5 (text on a picture is not measured)': low.slice(0, 10),
          'things to tap': taps.length, 'smaller than 44 px (width, height)': taps.filter(t => t[1] < 44 || t[2] < 44).slice(0, 12), 'wider than the screen px': Math.max(0, document.documentElement.scrollWidth - innerWidth) };
      });
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(path.join(out, 'facts.json'), JSON.stringify(facts, null, 1)); console.log('pictures and facts:', out);
})();
