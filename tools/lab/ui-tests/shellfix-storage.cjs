// Shell fix builder (2026-12-13 fix round; review T5): Settings says how much storage the app uses (navigator.storage.estimate) and its link opens My takes.
// usage: PWMOD=<playwright> node tools/lab/ui-tests/shellfix-storage.cjs <base-url>
const { chromium } = require(process.env.PWMOD);
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => { for (const k of ['introSeen', 'seenIntro', 'modeAsked']) localStorage.setItem('oudcoach.' + k, 'true'); });
const p = await ctx.newPage(); await p.goto(process.argv[2] + '#/settings'); await p.waitForTimeout(1500);
const r = await p.evaluate(() => { const e = document.querySelector('#setStorage'); return e ? { shown: !e.hidden, text: e.textContent.trim() } : null; });
await p.click('#setStorageTakes').catch(() => {}); await p.waitForTimeout(400);
const t = await p.evaluate(() => !document.querySelector('#takesSheet').hidden);
console.log((r && r.shown && /uses .* on this phone/.test(r.text) && t ? 'PASS' : 'FAIL') + ' T5 Settings says the storage used and opens My takes', JSON.stringify({ r, takes: t }));
await b.close(); })();
