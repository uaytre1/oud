# A detected recording (tools/lab/import_pilot.py output) -> an app song version, checked by Three Witnesses.
# docs/memory/songs-and-audio/witness-standard.md. Steps:
#  1. each detected note -> the app key of its pitch (js/notes.js, within 0.3 half step);
#  2. a tuned copy of the recording (pitch shift by the measured offset, length unchanged) for the Real player;
#  3. Three Witnesses on every note (tools/mirror2/name_v8.py, rule A: sieve = pyin = the key, and it rises 5 dB):
#     confirmed = a main note (Slowly asks it); not confirmed = 'g' (heard, never asked or scored); a confirmed note
#     that repeats the main note before it = 'r';
#  4. lines split at the longer gaps; prints the version as JS and writes the candidate + witness report.
# usage: python import_to_song.py <pilot dir> <version id> <name> <media file id> <out dir>
import sys, json, re, os, subprocess, numpy as np, soundfile as sf, librosa
pdir, vid, vname, mfile, out = sys.argv[1:6]
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); os.makedirs(out, exist_ok=True)
src = open(os.path.join(REPO, 'js/notes.js')).read(); blk = src[:src.index('};')]
K = {k: (float(m), int(s)) for k, m, s in re.findall(r"^\s*(\w+):\s*\{[^}]*?midi:\s*([\d.]+),\s*string:\s*(\d)", blk, re.M)}
PREF = ['doLL', 'reLL', 'miBLL', 'miLL', 'faL', 'faHSL', 'solL', 'laBL', 'laL', 'siL', 'siLN', 'doL', 're', 'miB', 'mi', 'miN',
        'fa', 'faHS', 'faS', 'sol', 'laB', 'laHF', 'la', 'si', 'siN', 'do', 'reH', 'miH', 'miNH', 'faH', 'laBH', 'laH']
def key_of(m):
    c = [k for k in PREF if k in K and abs(K[k][0] - m) <= 0.3]
    return min(c, key=lambda k: abs(K[k][0] - m)) if c else None
mid = lambda k: (lambda g: 12 * (int(g[2]) + 1) + int(g[0]) + (0.5 if g[1] else 0))(re.match(r'p(\d+)(h\d)?_(\d+)', k).groups())
P = json.load(open(os.path.join(pdir, 'pilot.json'))); off = float(P['offset_semitones']); start = float(P['start'])
D = [(float(n[0]), key_of(mid(n[1]))) for n in P['notes']]; drop = [t for t, k in D if k is None]; D = [(t, k) for t, k in D if k]
t0 = D[0][0]; W = [(round(t - t0, 3), k) for t, k in D]; mstart = round(start + t0, 3)
# 2. tuned copy, same length (phase vocoder pitch shift; never re-time the audio)
x, sr = librosa.load(os.path.join(pdir, 'source.wav'), sr=None, mono=True)
y = librosa.effects.pitch_shift(x, sr=sr, n_steps=-off); wav = os.path.join(out, mfile + '.wav'); sf.write(wav, y, sr)
cand = os.path.join(out, 'candidate.json'); json.dump({'notes': [[t, k] for t, k in W]}, open(cand, 'w'))
# 3. witnesses
PY = sys.executable
r = subprocess.run([PY, os.path.join(REPO, 'tools/mirror2/name_v8.py'), 'song', wav, str(mstart), str(W[-1][0] + 1.5), cand], capture_output=True, text=True)
wit = json.loads([l for l in r.stdout.splitlines() if l.startswith('{')][-1])['notes']; json.dump(wit, open(os.path.join(out, 'witness.json'), 'w'))
same = lambda a, b: a and b and abs(K[a][0] - K[b][0]) <= 0.3
ok = [bool(same(w['sieve'], w['key']) and same(w['pyin'], w['key']) and w["rise"].get(w["sieve"], -99) >= 5) for w in wit]
# 4. flags and lines
notes, line, inline, lastmain = [], 1, 0, None
for i, ((t, k), c) in enumerate(zip(W, ok)):
    if i and inline >= 5 and (t - W[i - 1][0] >= 0.45 or inline >= 14): line += 1; inline = 0
    flag = 'r' if c and lastmain == k else ('' if c else 'g')
    if c: lastmain = k
    notes.append([t, k, line, flag] if flag else [t, k, line]); inline += 1
end = round(W[-1][0] + 1.0, 3); dur = round(len(x) / sr, 3)
rows = ',\n'.join('          ' + json.dumps(n, ensure_ascii=False).replace('"', "'") for n in notes)
js = f"""  {{
    id: '{vid}', name: '{vname}', about: 'Made automatically from an uploaded recording: notes found by the detector, each checked by Three Witnesses (only confirmed notes are asked in Slowly; the rest are heard).',
    media: {{ file: '{mfile}', duration: {dur}, starts: {{ p1: {mstart} }} }},
    source: 'tools/lab/import_to_song.py from an upload (2026-11-29); tuning offset {off:+.2f} removed; {sum(ok)} of {len(W)} notes confirmed by Three Witnesses.',
    passes: [
      {{ id: 'p1', title: 'Whole recording', end: {end},
        notes: [
{rows}] }},
    ],
  }},
"""
open(os.path.join(out, 'version.js.txt'), 'w').write(js)
json.dump({'notes': [{'t': n[0] + 1.0, 'midi': K[n[1]][0], 'string': K[n[1]][1]} for n in notes]}, open(os.path.join(out, 'my-oud-notes.json'), 'w'))
print(f'{vid}: {len(W)} notes ({len(drop)} with no app key dropped), confirmed {sum(ok)} ({100 * sum(ok) / len(W):.0f}%), lines {line}, media start {mstart}, offset {off:+.2f}')
