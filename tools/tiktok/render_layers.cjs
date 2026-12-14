// TikTok lesson layer: render tools/tiktok/layer.html frame by frame in Chromium (Playwright; Arabic shaped by the
// browser, not ffmpeg) and encode the alpha layers as ProRes 4444 with alpha.
// usage: NODE_PATH=<playwright node_modules> node tools/tiktok/render_layers.cjs <video-dir> <mode> [args]
//   mode layers                   -> layer_full.mov, text_hook.mov, text_end.mov (1080x1920, fps from notes.json)
//   mode frames <outdir> <k,k,..> [layers=full,hook,end] [bg]  -> one PNG per frame (bg: on the #120a05 background)
// Timing (opts below): the whole video is FRAMES long; the note sheet starts at END_S; the last LOOP_FRAMES come back to
// frame 1's picture. Every event is drawn on its note's frame_on from notes.json (round(t_on x fps)).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), PORT = 8772;
const FFMPEG = fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
const [dir, mode, ...rest] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(path.join(dir, 'notes.json'), 'utf8'));
const cfg = fs.existsSync(path.join(dir, 'layer_opts.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'layer_opts.json'), 'utf8')) : {};
const fps = data.fps, TOTAL_S = cfg.total_s ?? 15.5, END_S = cfg.end_s ?? 12.5, LOOP_S = cfg.loop_s ?? 0.5;
const opts = { fps, frames: Math.round(TOTAL_S * fps), endFrame: Math.round(END_S * fps), loopFrames: Math.round(LOOP_S * fps),
  hook: cfg.hook ?? '<i>بداية «حب إيه» على العود</i><i>في ١٥ ثانية <span class="emo inv">🎶</span></i>',
  endText: cfg.end_text ?? '<i>احفظ المقطع وجربها <span class="emo">👇</span></i>' };

function encoder(out) {
  const ff = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16', '-vendor', 'apl0',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg ${c} on ${out}`)) : res())));
  return { write: (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res))), end: () => { ff.stdin.end(); return done; } };
}

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1200));
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    await p.goto(`http://127.0.0.1:${PORT}/tools/tiktok/layer.html`);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(async ([d, o]) => {
      await Promise.all(['700 80px "Noto Naskh Arabic"', '600 40px "Noto Naskh Arabic"', '700 60px Amiri', '600 20px Archivo'].map((f) => document.fonts.load(f, 'فا صول ١٢')));
      window.setup(d, o);
    }, [data, opts]);
    const fontsOk = await p.evaluate(() => ['Noto Naskh Arabic', 'Amiri', 'Archivo'].map((f) => `${f}:${document.fonts.check(`600 40px "${f}"`, 'فا')}`).join(' '));
    console.log('fonts', fontsOk, '| frames', opts.frames, '| sheet at', opts.endFrame, '| loop', opts.loopFrames);
    if (mode === 'frames') {
      const [out, list, layers = 'full,hook,end', bg] = rest; fs.mkdirSync(out, { recursive: true });
      await p.evaluate((on) => document.body.classList.toggle('bg', on), bg === 'bg');
      for (const k of list.split(',').map(Number)) {
        await p.evaluate(([k, l]) => window.draw(k, l), [k, layers.replace(/,/g, ' ')]);
        await p.screenshot({ path: path.join(out, `f${String(k).padStart(4, '0')}.png`), omitBackground: bg !== 'bg' });
      }
    } else if (mode === 'layers') {
      const enc = { full: encoder(path.join(dir, 'layer_full.mov')), hook: encoder(path.join(dir, 'text_hook.mov')), end: encoder(path.join(dir, 'text_end.mov')) };
      const t0 = Date.now();
      for (let k = 0; k < opts.frames; k++) {
        for (const l of ['full', 'hook', 'end']) {
          await p.evaluate(([k, l]) => window.draw(k, l), [k, l]);
          await enc[l].write(await p.screenshot({ omitBackground: true }));
        }
        if (k % 60 === 0) console.log(`frame ${k}/${opts.frames} ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      }
      await Promise.all(Object.values(enc).map((e) => e.end()));
      console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
  } finally { await b.close(); srv.kill(); }
})();
