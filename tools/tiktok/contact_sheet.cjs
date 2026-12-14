// TikTok lesson layer: frames_at_onsets.jpg, one frame of the RENDERED layers (layer_full + text_hook + text_end over
// the espresso background, taken from the .mov files) at every note's frame_on, labelled with t_on and the note, plus
// safe-zone overlay frames (the guide lines drawn on a lesson frame and a sheet frame). Also phone_360x640.png: two
// frames at 360x640, the size of a phone screen in points, to judge if the text reads.
// usage: NODE_PATH=<playwright node_modules> node tools/tiktok/contact_sheet.cjs <video-dir> [sheet-frame=420]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { execFileSync } = require('child_process');
const FF = '/opt/homebrew/bin/ffmpeg';
const [dir, sheetArg] = process.argv.slice(2);
const meta = JSON.parse(fs.readFileSync(path.join(dir, 'notes.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'tiktok-sheet-'));
const p = (f) => path.join(dir, f);
const comp = (sel, scale, out) => execFileSync(FF, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=0x120a05:s=1080x1920:r=${meta.fps}`,
  '-i', p('layer_full.mov'), '-i', p('text_hook.mov'), '-i', p('text_end.mov'), '-filter_complex',
  `[0][1]overlay=shortest=1[a];[a][2]overlay[b];[b][3]overlay,select='${sel}',scale=${scale}`, '-fps_mode', 'passthrough', out]);
const sheetFrame = +(sheetArg || 420);
const ks = meta.notes.map((n) => n.frame_on);
comp(ks.map((k) => `eq(n\\,${k})`).join('+'), '270:480', path.join(tmp, 'o%03d.png'));
comp(`eq(n\\,0)+eq(n\\,${sheetFrame})`, '1080:1920', path.join(tmp, 'g%d.png'));
comp(`eq(n\\,104)+eq(n\\,${sheetFrame})`, '360:640', path.join(tmp, 'm%d.png'));
const img = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(tmp, f)).toString('base64');
const AD = (x) => String(x).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
const tiles = meta.notes.map((n, j) => `<figure><img src="${img(`o${String(j + 1).padStart(3, '0')}.png`)}"><figcaption>` +
  `<b>#${n.i}</b> ${n.t_on.toFixed(3)} s · f${n.frame_on}<br><span class="ar">${n.name_ar}${n.octave ? ' ' + n.octave : ''}</span> ` +
  `S${n.string} ${n.finger ? 'F' + n.finger : 'open'} ${n.risha === 'down' ? '↓' : '↑'}${n.grace ? ' (heard-only)' : ''}</figcaption></figure>`).join('');
const guide = (f, label) => `<figure class="g"><div class="gw"><img src="${img(f)}">` +
  '<i class="no" style="top:0;height:12%;left:0;right:0"></i><i class="no" style="bottom:0;height:18.02%;left:0;right:0"></i>' +
  '<i class="no" style="top:12%;bottom:18.02%;right:0;width:13.98%"></i><i class="zn" style="top:12.5%;height:7.29%;left:5.56%;width:77.78%"></i>' +
  `<i class="zn" style="top:20.83%;height:60.42%;left:5.56%;width:77.78%"></i></div><figcaption>${label}</figcaption></figure>`;
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://${path.resolve(__dirname, '../../fonts/fonts.css')}"><style>
body{margin:0;padding:24px;background:#1b1410;color:#f6e7cf;font:600 15px Archivo,sans-serif;width:${8 * 286 + 24}px}
h1{font:700 24px Archivo;margin:0 0 6px}p{margin:0 0 16px;color:#a99c87}
.grid{display:flex;flex-wrap:wrap;gap:16px}figure{margin:0;width:270px}figure img{display:block;width:270px;height:480px}
figcaption{padding:6px 2px;line-height:1.35}.ar{font:700 22px 'Noto Naskh Arabic';color:#f2b24c}
.g{width:540px}.gw{position:relative;width:540px;height:960px}.gw img{width:540px;height:960px}.gw i{position:absolute;box-sizing:border-box}
.no{background:rgba(255,40,40,.35);border:2px solid #ff3b3b}.zn{border:2px dashed #49d17d}</style></head><body>
<h1>v01 hob-eih line 1 · frames at every note onset (${meta.notes.length}) · ${meta.fps} fps</h1>
<p>Taken from the rendered layer_full.mov + text_hook.mov + text_end.mov over #120a05. Red: TikTok safe zones (top 12 %, bottom 18 %, right 14 %), must stay empty. Green dashed: the hook band (y 240-380) and the lesson area (y 400-1560).</p>
<div class="grid">${guide('g1.png', 'safe-zone overlay · frame 0 (hook + first note)')}${guide('g2.png', `safe-zone overlay · frame ${sheetFrame} (note sheet + end text)`)}${tiles}</div></body></html>`;
(async () => {
  const b = await chromium.launch();
  try {
    const pg = await b.newPage({ viewport: { width: 8 * 286 + 48, height: 1000 } });
    const hf = path.join(tmp, 'sheet.html'); fs.writeFileSync(hf, html);
    await pg.goto('file://' + hf); await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: p('frames_at_onsets.jpg'), fullPage: true, type: 'jpeg', quality: 88 });
    execFileSync(FF, ['-v', 'error', '-y', '-i', path.join(tmp, 'm1.png'), '-i', path.join(tmp, 'm2.png'), '-filter_complex', 'hstack', p('phone_360x640.png')]);
    console.log('wrote frames_at_onsets.jpg and phone_360x640.png');
  } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})();
