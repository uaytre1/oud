// The brightness dip of a screen change (motion builder 2, 2026-12-13; the owner: "every button you press, there is a bad
// animation"). Records the screen with the Chrome screencast (every composited frame) while a tab or a push / Back happens,
// and computes the mean brightness of the page area (above the tab bar) in each frame. A cross-fade of the old and new
// screen shows the dark page through both halfway: the brightness falls below both ends (a dip, seen as a flash).
//   mean dip % = 100 * (1 - darkest frame / the darker of the first and last frames); 0 = no dip.
//   per-pixel dip % = the lit amount shared by the first and last frames that is missing in the worst frame between.
//   double image ms = frames clearly neither the old nor the new screen (a cross-fade's ghost text) x 16.7 ms.
// Run with Playwright's Node: PWMOD=<.../pw/node_modules/playwright> BASE=http://127.0.0.1:8989/ node tools/lab/ui-tests/motion-dip.cjs [out-dir]
// SLOW=10 slows every animation 10 times (CDP Animation.setPlaybackRate) so a 140 ms fade is sampled in many frames.
const fs = require('fs'), path = require('path');
const { launch, BASE } = require('./lesson-lib.cjs');
const OUT = process.argv[2] || '';
const SLOW = +(process.env.SLOW || 1);
const W = +(process.env.W || 390), H = +(process.env.H || 844);

const MOVES = [
  ['tab Today -> Songs', '#/', '#tabbar [data-tab=songs]'],
  ['tab Songs -> Practice', '#/songs', '#tabbar [data-tab=practice]'],
  ['tab Practice -> Today', '#/practice', '#tabbar [data-tab=home]'],
  ['push Songs -> song', '#/songs', '#songsView .song-card'],
  ['back song -> Songs', null, '#songView:not([hidden]) [data-back]'],
  ['push Today -> Settings', '#/', '#home [data-tool=settings], #home .gear, [data-tool=settings]'],
];

(async () => {
  const { b, ctx, p, log } = await launch({ seed: { song: 'hob-eih', 'ver.hob-eih': 'main', 'mig.main': 1 }, w: W, h: H, vp: false });
  const cdp = await ctx.newCDPSession(p);
  if (SLOW !== 1) { await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW }); }
  const meter = await ctx.newPage();
  await meter.setContent('<canvas id=c></canvas>');
  // every frame's luma (page area above the tab bar), then two measures: the mean brightness of each frame, and the per-pixel
  // dip: how much of what is lit in BOTH the first and the last frame goes dark in between (the flash the eye sees on
  // text and cards that sit in the same place on both screens), as a % of that lit amount
  const measure = (list) => meter.evaluate(async ({ list, cut }) => {
    const c = document.getElementById('c'), g = c.getContext('2d', { willReadFrequently: true }), L = [];
    for (const b64 of list) {
      const img = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob());
      c.width = img.width; c.height = img.height; g.drawImage(img, 0, 0);
      const h = Math.round(img.height * cut), d = g.getImageData(0, 0, img.width, h).data, y = new Float32Array(d.length / 4);
      for (let i = 0, j = 0; i < d.length; i += 4, j++) y[j] = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      L.push(y);
    }
    const A = L[0], Z = L[L.length - 1], n = A.length;
    let lit = 0; for (let j = 0; j < n; j++) lit += Math.min(A[j], Z[j]);
    // a pixel counts only when it is more than 3 of 255 darker than both ends (a VT snapshot is 1 unit off the live page)
    return L.map((y) => { let m = 0, dip = 0, mix = 0; for (let j = 0; j < n; j++) { m += y[j]; const lo = Math.min(A[j], Z[j]); if (lo - y[j] > 3) dip += lo - y[j];
        const d = Math.min(Math.abs(y[j] - A[j]), Math.abs(y[j] - Z[j])); if (d > 3) mix += d; }
      return { mean: +(m / n).toFixed(2), pix: +(100 * dip / Math.max(1, lit)).toFixed(1), mix: +(mix / n).toFixed(2) }; });
  }, { list, cut: (H - 110) / H });
  const res = [];
  for (const [name, from, sel] of MOVES) {
    if (from) { await p.goto(BASE + from); await p.waitForTimeout(1200); }
    else await p.waitForTimeout(600);
    const frames = [];
    const onFrame = async (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); };
    cdp.on('Page.screencastFrame', onFrame);
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    await p.waitForTimeout(250);
    const t0 = Date.now() / 1000;
    const el = await p.$(sel);
    if (!el) { console.log(`${name}: no ${sel}`); cdp.off('Page.screencastFrame', onFrame); await cdp.send('Page.stopScreencast'); continue; }
    await el.click();
    await p.waitForTimeout(700 * SLOW);
    await cdp.send('Page.stopScreencast'); cdp.off('Page.screencastFrame', onFrame);
    const pre = frames.filter((f) => f.t < t0), use = (pre.length ? [pre[pre.length - 1]] : []).concat(frames.filter((f) => f.t >= t0));
    const m = await measure(use.map((f) => f.data));
    const vals = use.map((f, k) => ({ ms: Math.round((f.t - t0) * 1000), y: m[k].mean, pix: m[k].pix, mix: m[k].mix }));
    const first = vals[0].y, last = vals[vals.length - 1].y, low = Math.min(...vals.map((v) => v.y)), ref = Math.min(first, last);
    const dip = +(100 * Math.max(0, 1 - low / ref)).toFixed(1), pixDip = Math.max(...vals.map((v) => v.pix));
    // a double image: frames that are clearly neither the old nor the new screen (mean distance to the nearer end over 4 units;
    // a 10 px settle of the new screen alone stays under 3.5, measured on these pages)
    const mixed = vals.filter((v) => v.mix > 4), mixMs = mixed.length * 16.7 | 0, mixPeak = Math.max(...vals.map((v) => v.mix));
    res.push({ name, frames: vals.length, first, last, low, dip, pixDip, mixMs, mixPeak, trace: vals.map((v) => `${v.ms}:${v.y}/${v.pix}/${v.mix}`).join(' ') });
    console.log(`${name}: per-pixel dip ${pixDip}%, mean dip ${dip}%; double image ${mixMs} ms (peak ${mixPeak}); ${vals.length} frames`);
    if (OUT) { const dir = path.join(OUT, name.replace(/[^\w]+/g, '_')); fs.mkdirSync(dir, { recursive: true });
      frames.forEach((f, k) => fs.writeFileSync(path.join(dir, `${String(k).padStart(3, '0')}_${Math.round((f.t - t0) * 1000)}ms.jpg`), Buffer.from(f.data, 'base64'))); }
  }
  if (OUT) fs.writeFileSync(path.join(OUT, 'dip.json'), JSON.stringify(res, null, 1));
  const worst = Math.max(...res.map((r) => r.pixDip)), worstMean = Math.max(...res.map((r) => r.dip));
  console.log(`worst per-pixel dip ${worst}%, worst mean dip ${worstMean}%, longest double image ${Math.max(...res.map((r) => r.mixMs))} ms`, log.length ? log.slice(0, 3) : '');
  await b.close();
})();
