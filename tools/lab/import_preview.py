# Test site for the upload-to-notes pilot (owner, 2026-11-29: "show me in the website the test website of the songs you
# detected and the notes showing in time with original and computer generated"). One private page, all songs:
# Original / Computer switch at the same moment, the current note big, the next notes, a note row that follows.
# usage: python import_preview.py <out_dir> <title>=<pilot dir> [<title>=<pilot dir> ...]
#   each pilot dir holds source.wav, pilot.json (tools/lab/import_pilot.py) and gen_aligned.wav (the computer render)
import json, sys, shutil, subprocess
from pathlib import Path
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
FF = str(Path(__file__).resolve().parents[2].parent / 'Support' / 'Tools' / 'ffmpeg')
AR = {0: 'دو', 1: 'دو#', 1.5: 'ري½♭', 2: 'ري', 2.5: 'ري½#', 3: 'مي♭', 3.5: 'مي½♭', 4: 'مي', 4.5: 'فا½♭', 5: 'فا', 5.5: 'فا½#',
      6: 'فا#', 6.5: 'صول½♭', 7: 'صول', 7.5: 'صول½#', 8: 'لا♭', 8.5: 'لا½♭', 9: 'لا', 9.5: 'سي♭½♭', 10: 'سي♭', 10.5: 'سي½♭', 11: 'سي', 11.5: 'دو½♭'}
songs = []
for k, arg in enumerate(sys.argv[2:]):
    title, d = arg.split('=', 1); d = Path(d); r = json.load(open(d / 'pilot.json')); K = r['candidates']; N = r['notes']
    sid = f's{k + 1}'
    for src, name in ((d / 'source.wav', f'{sid}-original.mp3'), (d / 'gen_aligned.wav', f'{sid}-computer.mp3')):
        subprocess.run([FF, '-loglevel', 'error', '-y', '-i', str(src), '-codec:a', 'libmp3lame', '-b:a', '128k', str(out / name)], check=True)
    notes = []
    for i, n in enumerate(N):
        m = K[n[1]]; t = r['start'] + n[0]; nxt = r['start'] + (N[i + 1][0] if i + 1 < len(N) else n[0] + 0.6)
        notes.append({'t': round(t, 3), 'd': round(nxt - t, 3), 'ar': AR.get((round(m * 2) / 2) % 12, '?'), 'low': m < 48})
    songs.append({'id': sid, 'title': title, 'maqam': r.get('maqam', ''), 'tuning': r.get('offset_semitones'), 'notes': notes})
html = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Upload to notes · test</title>
<style>
:root{--bg:#120a05;--card:#21150c;--line:#3b2a1c;--text:#f6e7cf;--muted:#c9ae88;--gold:#f2b24c;--ok:#8fd3a3}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 -apple-system,system-ui,sans-serif}
.wrap{max-width:720px;margin:0 auto;padding:16px}h1{font-size:22px;margin:4px 0}.muted{color:var(--muted);font-size:14px}
.row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}button{min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--text);font:inherit;cursor:pointer}
button[aria-pressed=true]{background:var(--gold);color:#1d1108;border-color:var(--gold);font-weight:700}
audio{width:100%;margin:8px 0}.stage{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;text-align:center}
.big{font:700 72px/1.1 'Geeza Pro','Noto Naskh Arabic',serif;color:#ffdcaa;min-height:84px}.next{color:var(--muted);font-size:18px;min-height:26px}
.time{color:var(--gold);font-variant-numeric:tabular-nums}
.strip{display:flex;gap:6px;direction:rtl;overflow-x:auto;padding:10px 2px;scrollbar-width:none;margin-top:10px}
.chip{flex:0 0 auto;min-width:44px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;font:20px 'Geeza Pro','Noto Naskh Arabic',serif;text-align:center;color:var(--muted)}
.chip.low{font-size:15px;opacity:.7}.chip.now{background:var(--gold);color:#1d1108;border-color:var(--gold)}.chip.done{color:var(--ok)}
</style>
<div class="wrap"><h1>Upload to notes · test</h1>
<p class="muted">Each recording was analysed automatically: maqam, tuning and every note with its time. Play the original or the computer playing the notes it found; the notes move in time.</p>
<div class="row" id="songs"></div><p class="muted" id="info"></p>
<div class="row" id="src"><button type="button" data-k="original" aria-pressed="true">Original player</button><button type="button" data-k="computer" aria-pressed="false">Computer notes</button></div>
<audio id="a" controls preload="auto"></audio>
<div class="stage"><div class="time" id="tm">0.00 s</div><div class="big" id="big">—</div><div class="next" id="nx"></div><div class="strip" id="strip"></div></div>
</div>
<script>
const SONGS = /*SONGS*/null;
const $ = (s) => document.querySelector(s), a = $('#a'); let song = SONGS[0], kind = 'original', raf = 0, lastI = -2;
function load(s, k, keep) {
  const t = keep ? a.currentTime : 0, playing = !a.paused; song = s; kind = k;
  a.src = `${s.id}-${k}.mp3`; a.addEventListener('loadedmetadata', () => { a.currentTime = t; if (playing) a.play(); draw(true); }, { once: true });
  document.querySelectorAll('#songs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === s.id)));
  document.querySelectorAll('#src button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
  $('#info').textContent = `Maqam found: ${s.maqam} · tuning ${s.tuning > 0 ? '+' : ''}${Math.round(s.tuning * 100)} cents · ${s.notes.length} notes`;
  const st = $('#strip'); st.innerHTML = ''; s.notes.forEach((n, i) => { const c = document.createElement('span'); c.className = 'chip' + (n.low ? ' low' : ''); c.textContent = n.ar; st.append(c); });
  lastI = -2;
}
SONGS.forEach((s) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = s.id; b.textContent = s.title; b.onclick = () => load(s, kind, false); $('#songs').append(b); });
document.querySelectorAll('#src button').forEach((b) => b.onclick = () => load(song, b.dataset.k, true));
function idx(t) { let lo = 0, hi = song.notes.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (song.notes[m].t <= t + 0.01) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
function draw(force) {
  const t = a.currentTime, i = idx(t); $('#tm').textContent = t.toFixed(2) + ' s';
  if (i === lastI && !force) return; lastI = i;
  const n = song.notes[i]; $('#big').textContent = n && t < n.t + Math.max(n.d, 0.15) + 0.4 ? n.ar : '—';
  $('#nx').textContent = song.notes.slice(i + 1, i + 5).map((x) => x.ar).join('  ·  ');
  const chips = $('#strip').children;
  for (let k = Math.max(0, i - 40); k < Math.min(chips.length, i + 40); k++) chips[k].className = 'chip' + (song.notes[k].low ? ' low' : '') + (k === i ? ' now' : k < i ? ' done' : '');
  const c = chips[i]; if (c) { const st = $('#strip'), r = c.getBoundingClientRect(), q = st.getBoundingClientRect(), at = (r.left + r.width / 2 - q.left) / q.width; if (at < 0.3 || at > 0.9) st.scrollBy({ left: r.left + r.width / 2 - (q.left + q.width * 0.7), behavior: 'smooth' }); }
}
function loop() { draw(); if (!a.paused) raf = requestAnimationFrame(loop); }
a.addEventListener('play', () => { cancelAnimationFrame(raf); loop(); }); ['seeked', 'pause', 'timeupdate'].forEach((e) => a.addEventListener(e, () => draw(e === 'seeked')));
load(SONGS[0], 'original', false);
</script></html>'''
(out / 'index.html').write_text(html.replace('/*SONGS*/null', json.dumps(songs, ensure_ascii=False)), encoding='utf-8')
print('wrote', out / 'index.html', 'with', len(songs), 'songs')
