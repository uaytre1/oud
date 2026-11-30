# Strict check of the pluck bank (owner, 2026-11-30: "be more strict on the plucks, choose only the good plucks of each
# string"). Measures every pluck of a bank (render_balanced.py format), drops the ones outside the limits, levels the
# kept ones to the same ear-weighted loudness, lines every attack up, and writes a strict bank plus a report that says
# which positions need a new recording. usage: python audit_plucks.py <bank dir> <out bank dir> [report.json]
import sys, json, numpy as np, soundfile as sf, librosa
from scipy import signal
src, out = sys.argv[1:3]; rep = sys.argv[3] if len(sys.argv) > 3 else out + '/audit.json'
x, sr = sf.read(src + '/plucks.wav'); x = x if x.ndim == 1 else x[:, 0]; S = json.load(open(src + '/plucks.json'))['samples']
EAR = signal.butter(1, 180, 'highpass', fs=sr, output='sos'); db = lambda v: 20 * np.log10(v + 1e-12)
LIM = dict(pitch=8, drift=10, hnr=14, ring=0.30, bump=6, bright=0.30, attack=12)   # cents, cents, dB, s, dB, log2 ratio, ms
def measure(c, midi):
    f0 = librosa.midi_to_hz(midi); env = np.sqrt(signal.convolve(c ** 2, np.ones(64) / 64, mode='same') + 1e-15)
    pk = int(np.argmax(env[:int(.2 * sr)])); rise = int(np.argmax(np.diff(env[:pk + 1]))) if pk > 2 else 0
    f, v, _ = librosa.pyin(c[:int(.7 * sr)], fmin=f0 * 0.8, fmax=f0 * 1.25, sr=sr, frame_length=2048, hop_length=240)
    t = np.arange(len(f)) * 240 / sr; cents = 1200 * np.log2(f / f0); a = v & (t >= .08) & (t < .25); b = v & (t >= .4) & (t <= .65)
    pitch = float(np.nanmedian(cents[v & (t >= .08) & (t <= .6)])) if (v & (t >= .08)).any() else 99.0
    drift = float(abs(np.nanmedian(cents[b]) - np.nanmedian(cents[a]))) if a.any() and b.any() else 0.0
    seg = c[int(.15 * sr):int(.75 * sr)]; sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2; fr = np.fft.rfftfreq(len(seg), 1 / sr)
    part = np.maximum(1, np.round(fr / f0)) * f0; har = np.abs(fr - part) < np.maximum(15, part * .022); band = (fr > 80) & (fr < 6200)
    hnr = float(10 * np.log10(sp[band & har].sum() / (sp[band & ~har].sum() + 1e-15)))
    a0 = c[pk + int(.02 * sr):pk + int(.2 * sr)]; A = np.abs(np.fft.rfft(a0 * np.hanning(len(a0)))); fa = np.fft.rfftfreq(len(a0), 1 / sr)
    bright = float(np.log2((A * fa).sum() / (A.sum() + 1e-12) / f0))
    e2 = env[pk:]; under = np.nonzero(db(e2) < db(e2[0]) - 20)[0]; ring = float(under[0] / sr) if len(under) else len(e2) / sr
    late = db(env[pk + int(.25 * sr):]); bump = float((late - np.minimum.accumulate(late)).max()) if len(late) > 10 else 0.0
    loud = float(db(np.sqrt(np.mean(signal.sosfilt(EAR, c)[rise:rise + int(.3 * sr)] ** 2))))
    return dict(pitch=round(pitch, 1), drift=round(drift, 1), hnr=round(hnr, 1), ring=round(ring, 2), bump=round(bump, 1), bright=round(bright, 2),
                attack=round(1000 * rise / sr, 1), loud=round(loud, 1), rise=rise)
rows = []
for s in S:
    c = x[s['offset']:s['offset'] + s['frames']]; m = measure(c, s['pitch']); rows.append({**{k: s[k] for k in ('source', 'pitch', 'course', 'stroke')}, **m})
# brightness is judged against the takes of the same string (a string has its own colour)
for r in rows:
    same = [q['bright'] for q in rows if q['course'] == r['course'] and abs(q['pitch'] - r['pitch']) <= 5]
    r['bright_off'] = round(r['bright'] - float(np.median(same)), 2)
    why = []
    if abs(r['pitch']) > LIM['pitch']: why.append(f"pitch {r['pitch']:+.0f} cents")
    if r['drift'] > LIM['drift']: why.append(f"pitch moves {r['drift']:.0f} cents")
    if r['hnr'] < LIM['hnr']: why.append(f"noisy ({r['hnr']:.0f} dB)")
    if r['ring'] < LIM['ring']: why.append(f"dies fast ({r['ring']:.2f} s)")
    if r['bump'] > LIM['bump']: why.append(f"second sound ({r['bump']:.0f} dB)")
    if abs(r['bright_off']) > LIM['bright']: why.append('too bright' if r['bright_off'] > 0 else 'too dull')
    r['why'] = why; r['keep'] = not why
target = float(np.median([r['loud'] for r in rows if r['keep']])); pre = int(.003 * sr); outw = []; outs = []; pos = 0
for s, r in zip(S, rows):
    if not r['keep']: continue
    a = s['offset'] + max(0, r['rise'] - pre); c = x[a:s['offset'] + s['frames']].copy(); c[:8] *= np.linspace(0, 1, 8)
    c *= 10 ** ((target - r['loud']) / 20); c *= min(1, .95 / np.abs(c).max())
    outs.append({**{k: s[k] for k in ('source', 'pitch', 'course', 'stroke')}, 'offset': pos, 'frames': len(c), 'weighted_rms': float(np.sqrt(np.mean(signal.sosfilt(EAR, c)[:int(.5 * sr)] ** 2)))}); outw.append(c); pos += len(c)
import os; os.makedirs(out, exist_ok=True); sf.write(out + '/plucks.wav', np.concatenate(outw), sr, subtype='PCM_16'); json.dump({'rate': sr, 'samples': outs}, open(out + '/plucks.json', 'w'))
pos_ok = {}
for r in rows: k = f"string {r['course']} midi {r['pitch']:g}"; pos_ok.setdefault(k, [0, 0]); pos_ok[k][0 if r['keep'] else 1] += 1
json.dump({'limits': LIM, 'loudness_target_db': target, 'rows': rows, 'positions': pos_ok}, open(rep, 'w'), indent=1)
kept = [r for r in rows if r['keep']]
print(f"{len(rows)} plucks: kept {len(kept)}, dropped {len(rows) - len(kept)}")
print('loudness spread before (kept): %.1f dB, after: levelled to %.1f dB' % (max(r['loud'] for r in kept) - min(r['loud'] for r in kept), target))
for r in rows:
    if not r['keep']: print('  dropped', r['source'], f"(string {r['course']}, midi {r['pitch']:g}, {r['stroke']}):", ', '.join(r['why']))
print('positions with fewer than 2 good takes:', ', '.join(f'{k} ({v[0]} good)' for k, v in sorted(pos_ok.items()) if v[0] < 2) or 'none')
