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
src, out = sys.argv[1], Path(sys.argv[2]); maq = sys.argv[3] if len(sys.argv) > 3 else 'bayati_re'
out.mkdir(parents=True, exist_ok=True)
keys = {}
for name, pc in SCALES[maq].items():
    for octv in range(2, 7):
        m = 12 * (octv + 1) + pc
        if 38 <= m <= 79: keys[f'{name}{octv}'] = m
t0 = time.perf_counter()
res = transcribe(src, list(keys), [f'{k}={v}' for k, v in keys.items()], offset=None, threads=2)
res['processing_seconds'] = round(time.perf_counter() - t0, 2); res['candidates'] = keys; res['maqam'] = maq
(out / 'pilot.json').write_text(json.dumps(res, ensure_ascii=False, indent=1) + '\n')
print('notes', len(res['notes']), '| tuning', res.get('tuning'), '| start', res['start'], '| seconds', res['processing_seconds'])
