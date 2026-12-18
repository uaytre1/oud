"""MAQAM_NAME lab, step 1: the notes of an existing reading with their MEASURED pitch (no recording is read again).

For each reading (a reader result read.json beside its pYIN.npz, as the video maker keeps them), every written note gets
the median pYIN pitch 25-150 ms after its start (cut at the next note), minus the reader's tuning offset: the pitch the
player actually played, in the reader's own key (written midi = sounding midi - offset). That is what the app's reader
has at the hook as readTuning's window pitches. Output: one JSON per reading, the input js/maqam-name.js takes.

usage: python tools/lab/exam/maqam_fine.py <list.json> <out dir>
  list.json: [{"id": "...", "dir": "<folder with read.json and pYIN.npz>", ...any truth fields, copied through}]
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MIDI = json.load(open(os.path.join(HERE, 'midi.json')))


def fine_notes(d, z):
    t, m, p = z['t'], z['m'], z['p']
    start, off = d.get('start', 0) or 0, d.get('offset', 0) or 0
    N = [n for n in d['notes'] if n[1] in MIDI]
    out = []
    for i, n in enumerate(N):
        a = start + n[0]
        nxt = start + N[i + 1][0] if i + 1 < len(N) else a + 1.0
        hi = max(a + 0.055, min(nxt - 0.005, a + 0.15))
        s = (t >= a + 0.025) & (t <= hi) & ~np.isnan(m)
        fine = None
        if s.sum() >= 2:
            w = p[s] + 1e-3
            o = np.argsort(m[s])
            cw = np.cumsum(w[o])
            fine = float(m[s][o][np.searchsorted(cw, cw[-1] / 2)]) - off
        out.append({'t': round(a, 3), 'key': n[1], 'midi': MIDI[n[1]], 'fine': None if fine is None else round(fine, 3),
                    'dur': round(min(nxt - a, 2.0), 3), 'opt': len(n) > 3 and n[3] == 'g'})
    return out


def main():
    items, out = json.load(open(sys.argv[1])), sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for it in items:
        d = json.load(open(os.path.join(it['dir'], 'read.json')))
        z = np.load(os.path.join(it['dir'], 'pYIN.npz'))
        notes = fine_notes(d, z)
        rec = {k: v for k, v in it.items() if k != 'dir'}
        rec.update({'reader': d.get('maqam'), 'readerOr': d.get('maqamOr'), 'offset': d.get('offset'), 'notes': notes})
        json.dump(rec, open(os.path.join(out, it['id'] + '.json'), 'w'), ensure_ascii=False)
        ok = sum(1 for n in notes if n['fine'] is not None)
        print(f"{it['id']}: {len(notes)} notes, {ok} with a measured pitch, reader {d.get('maqam')}")


if __name__ == '__main__':
    main()
