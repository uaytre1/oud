# Upload-to-chart pilot (Codex's run of 2026-11-29, fixed by Claude): a recording of a known maqam -> draft notes.
# Codex's first run passed offset=0 and every quarter tone, so a player tuned a quarter tone off came out half-flat.
# Now: the tuning offset is fitted to the maqam's own scale (tools/transcribe fit_offset), and names are limited to
# that scale (the owner: حب من تحب is Bayati on ري: ري مي½♭ فا صول لا سي♭ دو).
# usage: python import_pilot.py <source.wav> <out_dir> [maqam]   (maqam: bayati_re, default)
import json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'transcribe'))
from transcribe import transcribe

SCALES = {'bayati_re': {'re': 2, 'miHF': 3.5, 'fa': 5, 'sol': 7, 'la': 9, 'si': 10, 'do': 0}}
# Maqam found automatically (owner: "why does it need the maqam, can't you figure it out?"): every common maqam on every
# tonic, the player's tuning fitted to each (transcribe.fit_offset on pyin pitches), the best fit wins.
FAMILIES = {'Bayati': [0, 1.5, 3, 5, 7, 8, 10], 'Rast': [0, 2, 3.5, 5, 7, 9, 10.5], 'Hijaz': [0, 1, 4, 5, 7, 8, 10],
            'Saba': [0, 1.5, 3, 4, 7, 8, 10], 'Nahawand': [0, 2, 3, 5, 7, 8, 11], 'Kurd': [0, 1, 3, 5, 7, 8, 10],
            'Ajam': [0, 2, 4, 5, 7, 9, 11], 'Sikah': [0, 1.5, 3.5, 5.5, 7, 8.5, 10.5]}
SOLFA = ['do', 'doS', 're', 'miB', 'mi', 'fa', 'faS', 'sol', 'laB', 'la', 'si', 'siN']
# Range: the oud's playing range (low C2 to la4). Above it the "notes" were overtones (owner: "at 2.65 s some notes came
# out really squeaky and high pitched": صول written two octaves up, دو one octave up).
LO, HI = 36, 69
src, out = sys.argv[1], Path(sys.argv[2]); maq = sys.argv[3] if len(sys.argv) > 3 else 'auto'
out.mkdir(parents=True, exist_ok=True)
def scale_keys(pcs):
    k = {}
    for pc in pcs:
        for octv in range(1, 7):
            m = 12 * (octv + 1) + pc
            if LO <= m <= HI: k[f'p{pc:g}_{octv}'.replace('.', 'h')] = m
    return k
if maq == 'auto':
    import numpy as np, librosa, soundfile as sf
    from transcribe import fit_offset
    x, sr = sf.read(src); x = x if x.ndim == 1 else x.mean(1)
    f0, vv, pr = librosa.pyin(x, fmin=65, fmax=900, sr=sr, frame_length=2048, hop_length=256)
    m = librosa.hz_to_midi(f0[vv]); w = pr[vv]
    fits = []
    for fam, iv in FAMILIES.items():
        for tonic in range(12):
            km = np.array(sorted(scale_keys([(tonic + i) % 12 for i in iv]).values()), float)
            off, cost, *_ = fit_offset(m, w + 0.05, km, detail=True)
            fits.append((cost, fam, tonic, off))
    fits.sort(); cost, fam, tonic, off = fits[0]
    pcs = [(tonic + i) % 12 for i in FAMILIES[fam]]; maq = f'{fam} on {SOLFA[tonic]}'
    print('maqam found:', maq, f'(fit {cost:.3f}; next: ' + ', '.join(f'{f} on {SOLFA[t]} {c:.3f}' for c, f, t, _ in fits[1:4]) + ')')
    keys = scale_keys(pcs)
else:
    keys = {f'{n}{o}': 12 * (o + 1) + pc for n, pc in SCALES[maq].items() for o in range(1, 7) if LO <= 12 * (o + 1) + pc <= HI}
t0 = time.perf_counter()
res = transcribe(src, list(keys), [f'{k}={v}' for k, v in keys.items()], offset=None, threads=2)
res['processing_seconds'] = round(time.perf_counter() - t0, 2); res['candidates'] = keys; res['maqam'] = maq
(out / 'pilot.json').write_text(json.dumps(res, ensure_ascii=False, indent=1) + '\n')
print('notes', len(res['notes']), '| tuning', res.get('tuning'), '| start', res['start'], '| seconds', res['processing_seconds'])
