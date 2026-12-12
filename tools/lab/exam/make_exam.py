# The made part of the exam (step 2 of tools/lab/exam/README.md): recordings whose every note is known, because we
# render them ourselves from the owner's pluck bank. Harder than a clean render on purpose: strings ring until the same
# string is plucked again, the oud is tuned off (0, -0.91, -0.48, +0.27, -0.2 half steps), the tempo varies, some
# melody notes are picked together with the open string an octave under them (the answer is the melody note), plucks
# differ in loudness, and the result gets a phone-like low cut and a little noise.
# usage: python make_exam.py <charts.json> <bank dir> <low-fa.wav> <out dir>     (audio stays private, never in git)
import sys, os, json, zlib, numpy as np, soundfile as sf, librosa
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'oud'))
from pluck_start import trim   # every clip from 10 ms before its attack (some takes start up to 130 ms late: the truth was early)
from scipy import signal

# NOISY (2026-12-12, the owner's upload orders item 4): degraded copies of DEV recordings only, so a change can be judged
# on what phones and the web do to a recording: a long room echo, Opus at 16 kb/s, a heavy limiter, white hiss.
# Sources: the real Player 1 recording of حب من تحب (both dev items, 203 notes) and the clean made copy of its line 1
# (111 notes, every note known, so ADDED counts). The sealed half is never copied.
# usage: python make_exam.py degraded <exam dir>    (writes <exam dir>/noisy/*.wav and noisy.json; score.mjs reads them)
def degraded(exam):
    import subprocess, tempfile
    REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); SR = 44100
    out = os.path.join(exam, 'noisy'); os.makedirs(out, exist_ok=True)
    charts = json.load(open(os.path.join(exam, 'charts.json'))); made = json.load(open(os.path.join(exam, 'made', 'made.json')))
    REAL = ['real__hob-min-tihib__player-1__p1', 'real__hob-min-tihib__player-1__p2']; MADE = ['hob-min-tihib__player-1__p1__v0']
    def load(f):   # any file -> mono float at 44.1 kHz (ffmpeg, as the exam reads it)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', f, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        return np.frombuffer(b, np.float32).astype(np.float64)
    def echo(x, rng):    # a long room: exponentially decaying noise, RT60 1.5 s, the wet part as loud as the dry
        n = int(1.5 * SR); ir = rng.normal(0, 1, n) * np.exp(-6.91 * np.arange(n) / n); ir[:int(.012 * SR)] = 0
        w = signal.fftconvolve(x, ir)[:len(x)]; w *= np.sqrt(np.mean(x ** 2) / (np.mean(w ** 2) + 1e-20)); return x + w
    def opus(x, rng):    # Opus 16 kb/s (a voice-call / messenger codec), decoded back
        with tempfile.TemporaryDirectory() as d:
            sf.write(d + '/a.wav', x, SR, subtype='FLOAT')
            subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-i', d + '/a.wav', '-c:a', 'libopus', '-b:a', '16k', d + '/a.opus'], check=True)
            y = load(d + '/a.opus')
        return y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
    def limiter(x, rng): # +20 dB into a brick-wall limiter (5 ms look-ahead, instant attack, 60 ms release, ceiling -1 dB)
        g0 = 10 ** (20 / 20); y = x * g0; ceil = 10 ** (-1 / 20); la = int(.005 * SR)
        pk = np.abs(y)
        from scipy.ndimage import maximum_filter1d
        need = np.minimum(1.0, ceil / np.maximum(maximum_filter1d(pk, 2 * la + 1), 1e-12))
        rel = np.exp(-1 / (.06 * SR)); g = np.empty_like(need); cur = 1.0
        for i, v in enumerate(need): cur = v if v < cur else v + (cur - v) * rel; g[i] = cur
        return np.clip(y * g, -ceil, ceil)
    def hiss(x, rng):    # white noise 10 dB under the recording's own RMS
        return x + rng.normal(0, np.sqrt(np.mean(x ** 2)) * 10 ** (-10 / 20), len(x))
    KINDS = [('echo', echo), ('opus16', opus), ('limiter', limiter), ('hiss', hiss)]
    src = {}   # audio file -> items using it
    for r in charts['real']:
        if r['id'] in REAL: src.setdefault(os.path.join(REPO, r['audio']), []).append({**r, 'complete': False})
    for m in made:
        if m['id'] in MADE: src.setdefault(os.path.join(exam, 'made', m['audio']), []).append({**m, 'complete': True})
    manifest = []
    for f, items in src.items():
        x = load(f); base = os.path.splitext(os.path.basename(f))[0]
        for kind, fn in KINDS:
            rng = np.random.default_rng(zlib.crc32(f'{base}#{kind}'.encode()))
            y = fn(x, rng); y *= min(1, .95 / np.abs(y).max())
            name = f'{base}__{kind}.wav'; sf.write(os.path.join(out, name), y, SR, subtype='PCM_16')
            for it in items:
                manifest.append({'id': f"noisy__{it['id']}__{kind}", 'kind': 'n-made' if it['complete'] else 'n-real', 'degr': kind, 'set': 'dev',
                                 'audio': name, 'maqam': it.get('maqam', ''), 'notes': it['notes'], 'bass': it.get('bass', []), 'complete': it['complete'],
                                 'source': it['id']})
            print(name, f'{len(x) / SR:.1f} s')
    json.dump(manifest, open(os.path.join(out, 'noisy.json'), 'w')); print(len(manifest), 'noisy items (dev only)')

if sys.argv[1] == 'degraded': degraded(sys.argv[2]); sys.exit(0)
charts, bank_dir, lowfa, out = sys.argv[1:5]
bank, rate = sf.read(bank_dir + '/plucks.wav'); bank = bank if bank.ndim == 1 else bank[:, 0]
S = json.load(open(bank_dir + '/plucks.json'))['samples']; LOWEST = min(r['pitch'] for r in S)
lf, lr = sf.read(lowfa); lf = lf if lf.ndim == 1 else lf[:, 0]; lf = librosa.resample(lf, orig_sr=lr, target_sr=rate) if lr != rate else lf
lf = lf * S[0]['weighted_rms'] / (np.sqrt(np.mean(lf[:int(.2 * rate)] ** 2)) + 1e-9); lf = trim(lf, rate)
OFFSETS = [0.0, -0.91, -0.48, 0.27, -0.2]; BASS = {57: (45, 4), 62: (50, 3)}; LEAD = 0.6
def pluck(m, string, cnt):
    if m < LOWEST - 2: return lf, 41.0
    r = min(S, key=lambda r: (abs(r['pitch'] - m) > 2.5, r['course'] != string, abs(r['pitch'] - m)))
    k = (r['pitch'], r['course']); pool = [q for q in S if (q['pitch'], q['course']) == k]
    r = pool[cnt.get(k, 0) % len(pool)]; cnt[k] = cnt.get(k, 0) + 1
    return trim(bank[r['offset']:r['offset'] + r['frames']], rate), r['pitch']
# The halves, by TUNE, so no tune is in both (2026-11-30, the gate: a version of a song in dev and another version of the
# same song in sealed let the sealed half be learnt). The three real songs are one tune each, fixed here; the four
# collections are many different tunes, so each chart is its own: that collection's chart ids sorted, alternating dev,
# sealed, dev, ... (so maqam families and drills are in both halves). Both variants (v0, v1) of a chart share a half.
SONG_HALF = {'hob-min-tihib': 'dev', 'hob-eih': 'sealed', 'ahib-al-lail': 'sealed'}
COLLECTIONS = ('maqamat', 'drills', 'warmups')   # first-tunes removed from the app 2026-12-11
CHARTS = json.load(open(charts))['made']
def half(cid):
    song = cid.split('__')[0]
    if song in SONG_HALF: return SONG_HALF[song]
    if song not in COLLECTIONS: sys.exit(f'{cid}: a new song; give it a half in SONG_HALF')
    return ('dev', 'sealed')[sorted(c['id'] for c in CHARTS if c['id'].split('__')[0] == song).index(cid) % 2]
manifest = []
for c in CHARTS:
    for variant in (0, 1):
        seed = zlib.crc32(f"{c['id']}#{variant}".encode()); rng = np.random.default_rng(seed)
        off = OFFSETS[seed % len(OFFSETS)] if variant else 0.0; tempo = 1.0 if not variant else float(rng.uniform(0.85, 1.2))
        ev = []                                                    # (t, midi, string, gain, answer?)
        for n in c['notes']:
            t = LEAD + n['t'] / tempo; g = float(10 ** (rng.uniform(-3, 3) / 20)) if variant else 1.0
            ev.append([t, n['midi'], n['string'], g, n['key']])
            if variant and round(n['midi']) in BASS and n['midi'] == round(n['midi']) and rng.random() < 0.2:
                bm, bs = BASS[round(n['midi'])]; ev.append([t + float(rng.uniform(-0.004, 0.004)), bm, bs, g, None])
        ev.sort(key=lambda e: e[0]); starts = [int(e[0] * rate) for e in ev]; nxt = {}; choke = [None] * len(ev)
        for i in reversed(range(len(ev))): s = ev[i][2]; choke[i] = nxt.get(s); nxt[s] = starts[i]
        mix = np.zeros(starts[-1] + 5 * rate); cnt = {}; tail = 0
        for (t, m, string, g, key), a, ck in zip(ev, starts, choke):
            clip, src = pluck(m, string, cnt); tgt = m + off
            if abs(tgt - src) > 0.02: clip = librosa.resample(clip, orig_sr=rate, target_sr=rate * 2 ** ((src - tgt) / 12))
            clip = clip * g
            if ck is not None and len(clip) > ck - a:
                e = ck - a; st = min(len(clip), e + int(.015 * rate)); clip = clip[:st].copy(); clip[e:] *= np.linspace(1, 0, st - e)
            mix[a:a + len(clip)] += clip; tail = max(tail, a + len(clip))
        mix = mix[:min(len(mix), tail + int(.1 * rate))]; mix *= min(1, .8 / np.abs(mix).max())
        if variant:                                                # phone-like: low cut and a noise floor 45 dB under the peak
            mix = signal.sosfilt(signal.butter(2, 130, 'highpass', fs=rate, output='sos'), mix)
            mix = mix + rng.normal(0, 10 ** (-45 / 20) * 0.8 / 3, len(mix))
        name = f"{c['id']}__v{variant}"; sf.write(f'{out}/{name}.wav', mix, rate, subtype='PCM_16')
        manifest.append({'id': name, 'kind': 'made', 'audio': name + '.wav', 'offset': off, 'tempo': round(tempo, 3), 'maqam': c['maqam'],
                         'set': half(c['id']),
                         'notes': [{'t': round(e[0], 3), 'key': e[4], 'midi': e[1]} for e in ev if e[4]],
                         'bass': [round(e[0], 3) for e in ev if not e[4]]}
                        # a chart in no maqam (the chromatic half-steps drill) has no key to read: score.mjs leaves it out
                        # of "tuning read right" and counts its notes in any key (gate, 2026-11-30)
                        | ({'nokey': True} if c['id'].startswith('drills__half-steps') else {}))
json.dump(manifest, open(out + '/made.json', 'w')); n = sum(len(m['notes']) for m in manifest)
print(len(manifest), 'recordings,', n, 'notes; dev', sum(len(m['notes']) for m in manifest if m['set'] == 'dev'), 'sealed', sum(len(m['notes']) for m in manifest if m['set'] == 'sealed'), '; with bass under the melody:', sum(len(m['bass']) for m in manifest))
# the answer key must sit on the audio (check_truth.py: the steepest rise within 30 ms of each true note)
import subprocess; subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'check_truth.py'), out])
