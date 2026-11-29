"""Prepare a private catalog draft and review page from one recording."""
import argparse
from html import escape
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import librosa
import soundfile as sf


ROOT = Path(__file__).resolve().parents[2]


def review_page(title, result, report, out):
    start = result['start']
    flags = [(r['t'], 'Check timing' if r['verdict'] == 'off time' else 'Check the pitch or attack')
             for r in report['notes'] if r['verdict'] != 'ok']
    flags += [(r['t'], 'Possible missing pick') for r in report['stray_picks']]
    flags += [(r['t'], 'Possible soft note') for r in report['possible_missing_soft_notes']]
    flags += [(t, 'Pitch unclear') for t in result['unlabelledPicks']]
    rows = ''.join(f'<li><button type="button" data-time="{max(0, t + start):.3f}">{t + start:.2f} s</button>'
                   f'<span>{label}</span></li>' for t, label in sorted(flags))
    count = sum('g' not in n[3:] for n in result['notes'])
    status = ('Passed the audio check. Ready for listening review.' if report['passed'] and count
              else 'Needs review before it can be added to the catalog.')
    recording_label = 'Tuned recording' if result['offset'] else 'Original recording'
    (out / 'Review.html').write_text(f'''<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} · Recording review</title>
<style>
body{{max-width:660px;margin:0 auto;padding:24px 18px;background:#18110d;color:#f6e7cf;font:16px/1.5 system-ui,sans-serif}}
h1{{margin-bottom:0}}p{{margin:8px 0 20px}}audio{{width:100%;margin:12px 0}}
button{{background:#29201b;color:inherit;border:1px solid #8d7456;border-radius:8px;padding:8px 12px;min-height:44px;font:inherit}}
button[aria-pressed=true]{{background:#f3bc62;color:#18110d}}ol{{padding:0;list-style:none}}
li{{display:flex;align-items:center;gap:12px;margin:8px 0}}:focus-visible{{outline:2px solid #f3bc62;outline-offset:3px}}
</style>
<h1>{escape(title)}</h1><p>{status}</p>
<p>{report['score']}% matched the recording in the strict audio check · {len(result['notes'])} picks · {count} for practice</p>
<button type="button" data-track="Recording.wav" aria-pressed="true">{recording_label}</button>
<button type="button" data-track="Draft.wav" aria-pressed="false">Draft playback</button>
<audio controls preload="metadata" src="Recording.wav"></audio>
<h2>Places to review</h2><ol>{rows or '<li>No flags from the audio check.</li>'}</ol>
<script>
const audio = document.querySelector('audio');
const tracks = [...document.querySelectorAll('[data-track]')];
let seekTo = 0, resume = false;
audio.addEventListener('loadedmetadata', () => {{
  audio.currentTime = Math.min(seekTo, audio.duration);
  if (resume) audio.play().catch(() => {{}});
}});
tracks.forEach(button => button.onclick = () => {{
  if (button.getAttribute('aria-pressed') === 'true') return;
  seekTo = audio.currentTime;
  resume = !audio.paused;
  tracks.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
  audio.src = button.dataset.track;
}});
document.querySelectorAll('[data-time]').forEach(button => button.onclick = () => {{
  seekTo = Math.max(0, Number(button.dataset.time) - 0.6);
  if (audio.readyState) audio.currentTime = Math.min(seekTo, audio.duration);
}});
</script></html>''', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('recording', type=Path)
    parser.add_argument('output', type=Path, help='new private folder for the review and draft')
    parser.add_argument('--title')
    args = parser.parse_args()
    recording, out = args.recording.resolve(), args.output.resolve()
    if not recording.is_file():
        parser.error('Choose an existing audio or video file.')
    if out.is_relative_to(ROOT) or out.exists():
        parser.error('Choose a new output folder outside the public repository.')
    title = args.title or recording.stem
    support = ROOT.parent / 'Support' / 'Tools'
    env = {**os.environ, 'PATH': os.pathsep.join(map(str, [support / 'pw/node/bin', support, os.environ['PATH']]))}

    out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix='.oud-catalog-', dir=out.parent) as folder:
        tmp = Path(folder)
        staged = tmp / 'review'
        source = tmp / 'source.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(recording), '-vn', '-map', '0:a:0',
                        '-ac', '1', '-ar', '44100', '-c:a', 'pcm_f32le', str(source)], check=True, env=env)
        raw = subprocess.check_output(['node', str(ROOT / 'tools/lab/analyze_recording.mjs'), str(source)], env=env)
        result = json.loads(raw)
        notes, start = result['notes'], result['start']
        durations = [b[0] - a[0] for a, b in zip(notes, notes[1:])] + [1.0]
        gate_input = {'draft': {'pass': 'p1', 'notes': [[t, result['midi'][key], dur]
                       for (t, key, *_), dur in zip(notes, durations)]}}
        gate_bytes = json.dumps(gate_input).encode()
        audio, sr = sf.read(source, dtype='float32')
        offset = result['offset']
        reference = librosa.effects.pitch_shift(audio, sr=sr, n_steps=-offset) if offset else audio
        staged.mkdir()
        peak = max(abs(reference.min()), abs(reference.max()))
        sf.write(staged / 'Recording.wav', reference * min(1, 0.99 / max(peak, 0.01)), sr)
        subprocess.run([sys.executable, str(ROOT / 'tools/verify_version.py'), '--version', 'draft', '--media',
                        str(staged / 'Recording.wav'), '--start', str(start), '--strict', '--report', str(staged / 'Mirror.json')],
                       input=gate_bytes, check=True)
        report = json.loads((staged / 'Mirror.json').read_text())
        subprocess.run([sys.executable, str(ROOT / 'tools/plain/render.py'), 'draft', str(tmp)], input=gate_bytes, check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(tmp / 'draft__draft__p1.wav'),
                        '-af', f'atrim=start=1,asetpts=PTS-STARTPTS,adelay={round(start * 1000)}:all=1',
                        str(staged / 'Draft.wav')], check=True, env=env)
        (staged / 'Draft.json').write_text(json.dumps({'title': title, 'start': start, 'tuning_offset': offset,
            'maqam': result['maqam'], 'notes': notes, 'recovered_repeats': result['recoveredRepeats'],
            'unlabelled_picks': result['unlabelledPicks'],
            'mirror_passed': report['passed']}, ensure_ascii=False, indent=2) + '\n')
        review_page(title, result, report, staged)
        if out.exists():
            parser.error('This output folder was created by another run. Choose a new folder.')
        staged.rename(out)
    print(out / 'Review.html')


if __name__ == '__main__':
    main()
