"""Score the planted exam (B1): every plant and speed-twin note against the analyzer's result on its copy.

usage: python tools/lab/proof/planted_score.py <proof dir> <exam dir> <examples dir>   -> markdown on stdout
  (reads <proof dir>/planted/<name>/manifest.json and copy<k>.json / twin<f>.json written by planted_run.py)

Rules (fixed before any run):
- Found = a written note within 40 ms of the plant. Named right = that note's key within 30 cents of the true pitch after
  the copy's own tuning (|key midi - (truth - offset)| <= 0.30); octave off = the same 12 half steps away; else other.
  Sure = the found note has no 'g' flag. The score of a set = named right / plants (missed plants count as not right).
- A copy whose maqam reading changed, or whose tuning moved more than 0.05 half step, is thrown away (the critic) and
  counted.
- Disturbance: each ORIGINAL written note within 100 ms of a plant is "changed" if the copy has no note within 40 ms of
  it with the same key.
- Exam of the exam (made recordings, every name known): per recording, the analyzer's true score on its own notes (same
  rule: found within 40 ms and the key within 30 cents of midi + the made offset after the read tuning) against the
  planted score re-weighted to the recording's own mix of gap classes (gap before the note: under 120 ms, 120-250,
  250-500, 500 or more; classes with no plant are left out and the weights renormalised). Pass (gate, fixed): the
  planted score foretells the true score within 3 points on average (mean of the absolute differences) and within 8 on
  9 recordings of 10.
- Sealed recordings (planted_run.py) are shown as totals only.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import planted_run as R  # noqa: E402

CLASSES = ((0, 0.12, '<120 ms'), (0.12, 0.25, '120-250'), (0.25, 0.5, '250-500'), (0.5, 99, '>=500'))


def cls(g):
    if g is None:
        return '>=500'
    for a, b, n in CLASSES:
        if a <= g < b:
            return n
    return '>=500'


ANALYZER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'Support', 'State', 'examples', 'head', 'js', 'upload-analyze.js')


def scale_of(res):
    """the pitch classes the analyzer can name in this reading: (tonic + the family's steps) mod 12, as its scaleKeys()"""
    import re
    src = open(ANALYZER).read()
    fam = re.search(r'FAMILIES = \{(.*?)\};', src, re.S).group(1)
    F = {m.group(1): [float(x) for x in m.group(2).split(',')] for m in re.finditer(r'(\w+): \[([^\]]*)\]', fam)}
    sol = re.search(r"SOLFA = \[([^\]]*)\]", src).group(1).replace("'", '').replace(' ', '').split(',')
    t = sol.index(res['tonic'])
    return [(t + i) % 12 for i in F[res['maqamFamily']]]


def on_scale(res, key_midi):
    pcs = scale_of(res)
    return min(min(abs((key_midi - pc) % 12), 12 - abs((key_midi - pc) % 12)) for pc in pcs) <= 0.3


def notes_of(res):
    M = {k: float(v) for k, v in res['midi'].items()}
    T = np.array([res['start'] + n[0] for n in res['notes']])
    K = [n[1] for n in res['notes']]
    S = [not (len(n) > 3 and n[3] == 'g') for n in res['notes']]
    return M, T, K, S


def judge(res, t, truth):
    M, T, K, S = notes_of(res)
    if not len(T):
        return {'found': False, 'name': 'missed', 'sure': False}
    i = int(np.argmin(np.abs(T - t)))
    if abs(T[i] - t) > 0.04:
        return {'found': False, 'name': 'missed', 'sure': False}
    d = M[K[i]] - (truth - res['offset'])
    name = 'right' if abs(d) <= 0.30 else 'octave' if abs(abs(d) - 12) <= 0.30 else 'other'
    return {'found': True, 'name': name, 'sure': S[i]}


def same_key_near(res, t, key):
    M, T, K, S = notes_of(res)
    return any(abs(T[i] - t) <= 0.04 and K[i] == key for i in range(len(T)))


def score_recording(d):
    m = json.load(open(os.path.join(d, 'manifest.json')))
    orig = json.load(open(m['result']))
    oT = np.array([orig['start'] + n[0] for n in orig['notes']])
    rows, rend, twins, thrown, changed, near_total = [], [], [], [], 0, 0
    for c in m['copies']:
        f = os.path.join(d, c['file'][:-4] + '.json')
        if not os.path.exists(f):
            continue
        res = json.load(open(f))
        if res['maqam'] != orig['maqam'] or abs(res['offset'] - orig['offset']) > 0.05:
            thrown.append({'copy': c['copy'], 'maqam': res['maqam'], 'offset': res['offset']})
            continue
        fr = os.path.join(d, c['file'][:-4] + '_r.json')
        rres = json.load(open(fr)) if os.path.exists(fr) else None
        if rres is not None and (rres['maqam'] != orig['maqam'] or abs(rres['offset'] - orig['offset']) > 0.05):
            thrown.append({'copy': f"{c['copy']} rendered", 'maqam': rres['maqam'], 'offset': rres['offset']})
            rres = None
        for p in m['plants']:
            if p['copy'] != c['copy']:
                continue
            j = judge(res, p['t'], p['truth_midi'])
            j['on_scale'] = on_scale(res, notes_of(res)[0][p['truth_key']])
            rows.append({**p, **j})
            if rres is not None:
                rend.append({**p, **judge(rres, p['t'], p['truth_midi'])})
            for i in np.where(np.abs(oT - p['t']) <= 0.1)[0]:
                near_total += 1
                if not same_key_near(res, oT[i], orig['notes'][i][1]):
                    changed += 1
    for tw in m['twins']:
        f = os.path.join(d, tw['file'][:-4] + '.json')
        if not os.path.exists(f):
            continue
        res = json.load(open(f))
        ok = res['maqam'] == orig['maqam'] and abs(res['offset'] - orig['offset']) <= 0.05
        for n in tw['notes']:
            twins.append({'factor': tw['factor'], 'valid': ok, **n, **judge(res, n['t'], n['truth_midi'])})
    return m, rows, twins, thrown, changed, near_total, rend


def share(rows, key='right'):
    if not rows:
        return '-'
    k = sum(1 for r in rows if r['name'] == key)
    return f'{100 * k / len(rows):.1f}% ({k}/{len(rows)})'


def line(label, rows):
    if not rows:
        return f'| {label} | 0 | - | - | - | - | - | - | - | - | - |'
    n = len(rows)
    f = sum(r['found'] for r in rows)
    pc = lambda k: f'{100 * sum(1 for r in rows if r["name"] == k) / n:.1f}%'
    sure = sum(1 for r in rows if r['found'] and r['sure'])
    med = lambda k: (f"{np.median([r[k] for r in rows if r.get(k) is not None]):.2f}" if any(r.get(k) is not None for r in rows) else '-')
    return (f'| {label} | {n} | {100 * f / n:.1f}% | {pc("right")} | {pc("octave")} | {pc("other")} | {pc("missed")} | {100 * sure / n:.1f}% | '
            f'{med("gap_before")} | {med("level_over_bed")} | {med("level_vs_notes")} |')


HEAD = ('| set | plants | found | named right | octave off | other name | missed | found and sure | gap before, s (median) | '
        'level over the bed, dB (median) | loudness vs its notes, dB (median) |\n|---|---|---|---|---|---|---|---|---|---|---|')


def tables(rows, title):
    out = [f'### {title}', '', HEAD, line('all', rows)]
    out.append(line('controls (no step, put back as it was)', [r for r in rows if r['control']]))
    P = [r for r in rows if not r['control']]
    out.append(line('plants (no controls)', P))
    out += ['', '**By level over the bed** (dB)', '', HEAD] + [line(f'{l:+d}', [r for r in P if r['level_over_bed'] == l]) for l in (15, 10, 5, 0, -5)]
    out += ['', '**By gap after the real note before it**', '', HEAD] + [line(n, [r for r in P if cls(r['gap_before']) == n]) for _, _, n in CLASSES]
    out += ['', '**By step** (half steps; quarter = +-50 cents more)', '', HEAD]
    out += [line(f'{s:+d}', [r for r in P if r['step'] == s and not r['quarter']]) for s in (0, 1, -1, 2, -2, 3, -3)]
    out += [line('any step + quarter tone', [r for r in P if r['quarter']])]
    out += ['', '**By source and by place**', '', HEAD]
    out += [line('same recording', [r for r in P if r['source'] == 'same']), line('his pluck bank', [r for r in P if r['source'] == 'bank'])]
    out += [line('quiet', [r for r in P if r['place'] == 'quiet']), line('over the playing', [r for r in P if r['place'] == 'playing'])]
    out += ['', "**On or off the read maqam's scale** (the analyzer writes names only on the scale it read)", '', HEAD,
            line('on the scale', [r for r in P if r.get('on_scale')]), line('off the scale', [r for r in P if not r.get('on_scale')])]
    lv = [r['level_vs_notes'] for r in P]
    if lv:
        out += ['', f"Loudness of the plants against the recording's median note (dB, 5/50/95%): "
                f"{np.percentile(lv, 5):.1f} / {np.percentile(lv, 50):.1f} / {np.percentile(lv, 95):.1f}; quiet plants "
                f"{np.median([r['level_vs_notes'] for r in P if r['place'] == 'quiet'] or [np.nan]):.1f}, over the playing "
                f"{np.median([r['level_vs_notes'] for r in P if r['place'] == 'playing'] or [np.nan]):.1f} (median)."]
    return out


def main(argv):
    if len(argv) != 4:
        sys.exit(__doc__)
    proof, exam, examples = argv[1:]
    recs = R.recordings(os.path.abspath(proof), os.path.abspath(exam), os.path.abspath(examples))
    base = os.path.join(proof, 'planted')
    out = []
    allrows = {'open': [], 'sealed': [], 'made': []}
    per = []
    twin_rows = {'open': [], 'sealed': [], 'made': []}
    exam_rows = []
    check_a = []
    for r in recs:
        d = os.path.join(base, r['name'])
        if not os.path.exists(os.path.join(d, 'manifest.json')):
            continue
        m, rows, twins, thrown, changed, near, rend = score_recording(d)
        part = 'made' if r['kind'] == 'made' else 'sealed' if r['sealed'] else 'open'
        allrows[part] += rows
        twin_rows[part] += [t for t in twins if t['valid']]
        per.append((r, m, rows, thrown, changed, near, twins))
        if rend:
            # only plants whose planted AND rendered copies were both kept
            keyset = {(q['copy'], q['t']) for q in rend}
            both = [q for q in rows if (q['copy'], q['t']) in keyset]
            check_a.append((r['name'], both, rend))
        if r['kind'] == 'made':
            x = r['truth']
            orig = json.load(open(m['result']))
            tt = sorted(n['t'] for n in x['notes'])
            truth = []
            for n in x['notes']:
                prev = [u for u in tt if u < n['t'] - 0.001]
                j = judge(orig, n['t'], n['midi'] + x['offset'])
                truth.append({'cls': cls(n['t'] - prev[-1] if prev else None), **j})
            P = [q for q in rows if not q['control']]
            w = {c: sum(1 for q in truth if q['cls'] == c) for _, _, c in CLASSES}
            pr = {c: [q['name'] == 'right' for q in P if cls(q['gap_before']) == c] for _, _, c in CLASSES}
            use = [c for c in w if w[c] and pr[c]]
            if use and P:
                W = sum(w[c] for c in use)
                pred = 100 * sum(w[c] / W * np.mean(pr[c]) for c in use)
                tru = 100 * np.mean([q['name'] == 'right' for q in truth])
                raw = 100 * np.mean([q['name'] == 'right' for q in P])
                pon = {c: [q['name'] == 'right' for q in P if q.get('on_scale') and cls(q['gap_before']) == c] for _, _, c in CLASSES}
                uon = [c for c in w if w[c] and pon[c]]
                pred_on = 100 * sum(w[c] / sum(w[u] for u in uon) * np.mean(pon[c]) for c in uon) if uon else float('nan')
                # pyin truth check on same-recording sources
                srcd = []
                for q in P:
                    if q['source'] == 'same':
                        k = min(x['notes'], key=lambda n: abs(n['t'] - q['source_ref']))
                        if abs(k['t'] - q['source_ref']) <= 0.04:
                            srcd.append(100 * abs(q['source_pitch'] - (k['midi'] + x['offset'])))
                exam_rows.append({'name': r['name'], 'plants': len(P), 'raw': raw, 'pred': pred, 'true': tru, 'diff': pred - tru,
                                  'pred_on': pred_on, 'n_on': sum(1 for q in P if q.get('on_scale')),
                                  'notes': len(truth), 'classes': use, 'src_cents': srcd, 'thrown': len(thrown)})
    out += ['# The planted exam (B1, 2026-11-30, second builder, private)', '',
            'Tools: `tools/lab/proof/plant.py`, `planted_run.py`, `planted_score.py` (rules in their first lines). Analyzer: the',
            'private copy of 68b73fa (`Support/State/examples/head`; same notes as HEAD 92b1e03). Truth = planted pitch to the cent.', '']
    out += ['## Per recording', '', '| recording | part | written notes | same-rec. sources | quiet places | copies (thrown) | plants | named right | original notes near a plant changed | twins |',
            '|---|---|---|---|---|---|---|---|---|---|']
    for r, m, rows, thrown, changed, near, twins in per:
        part = 'made' if r['kind'] == 'made' else 'SEALED' if r['sealed'] else 'open'
        nr = share(rows) if part != 'SEALED' else '(sealed)'
        tw = ', '.join(f"x{f}: {sum(1 for t in twins if t['factor'] == f and t['valid'] and t['name'] == 'right')}/{sum(1 for t in twins if t['factor'] == f and t['valid'])}"
                       for f in (2, 3) if any(t['factor'] == f for t in twins)) if part != 'SEALED' else '(sealed)'
        out.append(f"| {r['name']} | {part} | {m['written_notes']} | {m['sources_same']} | {m['quiet_places']} | {len(m['copies'])} ({len(thrown)}) | "
                   f"{len(rows)} | {nr} | {changed}/{near} | {tw or '-'} |")
    out += ['']
    out += tables(allrows['open'], 'Real recordings, open part')
    out += ['', '### Speed twins, open real recordings', '', HEAD,
            line('slow reading x2', [t for t in twin_rows['open'] if t['factor'] == 2]), line('x3', [t for t in twin_rows['open'] if t['factor'] == 3]), '']
    S = allrows['sealed']
    out += ['### Sealed real recordings: totals only', '', HEAD, line('all plants', S),
            line('twins x2', [t for t in twin_rows['sealed'] if t['factor'] == 2]), line('twins x3', [t for t in twin_rows['sealed'] if t['factor'] == 3]), '']
    out += tables(allrows['made'], 'Made recordings (for the exam of the exam)')
    out += ['', '## The exam of the exam (made dev recordings, one variant per chart)', '',
            '| recording | plants | planted score (raw) | planted, re-weighted to its own gaps | true score on its own notes | difference (points) | on-scale plants: n, re-weighted score, difference | pyin source error, cents (median / max) |',
            '|---|---|---|---|---|---|---|---|']
    for e in exam_rows:
        sc = f"{np.median(e['src_cents']):.0f} / {max(e['src_cents']):.0f}" if e['src_cents'] else '-'
        out.append(f"| {e['name'][5:]} | {e['plants']} | {e['raw']:.1f} | {e['pred']:.1f} | {e['true']:.1f} | {e['diff']:+.1f} | "
                   f"{e['n_on']}, {e['pred_on']:.1f}, {e['pred_on'] - e['true']:+.1f} | {sc} |")
    if exam_rows:
        D = np.array([e['diff'] for e in exam_rows])
        within8 = int((np.abs(D) <= 8).sum())
        ok = np.mean(np.abs(D)) <= 3 and within8 >= 0.9 * len(D)
        out += ['', f'Mean absolute difference {np.mean(np.abs(D)):.1f} points (pass: 3 or less); mean signed {np.mean(D):+.1f} '
                f'(positive = planted notes easier); within 8 points on {within8} of {len(D)} (pass: 9 in 10). '
                f'**{"PASS" if ok else "FAIL"}.**',
                f"Added split (not the pass mark): on-scale plants only, mean absolute difference "
                f"{np.nanmean([abs(e['pred_on'] - e['true']) for e in exam_rows]):.1f} points, mean signed {np.nanmean([e['pred_on'] - e['true'] for e in exam_rows]):+.1f}."]
    if check_a:
        out += ['', '## Honesty check (a): planted against the same note truly rendered (made recordings)', '',
                'The same plants (time, pitch, level over the bed) once cut and pasted (planted) and once rendered into the',
                "recording by the made exam's own renderer (`render_made.py`: the string rings and is cut as in a real render).",
                'Pass mark (gate, fixed): within 2 points.', '',
                '| recording | plants | planted: named right | rendered: named right | difference (points) | planted found | rendered found |',
                '|---|---|---|---|---|---|---|']
        A_, B_ = [], []
        for name, both, rend in check_a:
            a = 100 * np.mean([q['name'] == 'right' for q in both]); b = 100 * np.mean([q['name'] == 'right' for q in rend])
            fa = 100 * np.mean([q['found'] for q in both]); fb = 100 * np.mean([q['found'] for q in rend])
            A_ += both; B_ += rend
            out.append(f'| {name[5:]} | {len(rend)} | {a:.1f} | {b:.1f} | {a - b:+.1f} | {fa:.1f} | {fb:.1f} |')
        a = 100 * np.mean([q['name'] == 'right' for q in A_]); b = 100 * np.mean([q['name'] == 'right' for q in B_])
        out += [f'| all | {len(B_)} | {a:.1f} | {b:.1f} | {a - b:+.1f} | {100 * np.mean([q["found"] for q in A_]):.1f} | {100 * np.mean([q["found"] for q in B_]):.1f} |', '',
                f'**{"PASS" if abs(a - b) <= 2 else "FAIL"}** (all plants: {a - b:+.1f} points; positive = the pasted plant is easier than the rendered note).']
    # check (c): names frozen from today's build, bank plants apart (open real recordings)
    P = [q for q in allrows['open'] if not q['control']]
    out += ['', "## Honesty check (c): same-recording plants (anchor names from today's build) and bank plants apart, open real recordings", '',
            'A same-recording source is kept only when its measured pitch is within 50 cents of the name today\'s build wrote for it,',
            'so its name is today\'s and is stored in the manifest (frozen for later builds); bank plucks have a certain name.', '', HEAD,
            line('same recording, all', [q for q in P if q['source'] == 'same']), line('bank, all', [q for q in P if q['source'] == 'bank'])]
    for lv in (15, 5, -5):
        out += [line(f'same recording, {lv:+d} dB', [q for q in P if q['source'] == 'same' and q['level_over_bed'] == lv]),
                line(f'bank, {lv:+d} dB', [q for q in P if q['source'] == 'bank' and q['level_over_bed'] == lv])]
    sorter = os.path.join(proof, 'planted-sorter.md')
    if os.path.exists(sorter):
        out += ['', open(sorter).read()]
    print('\n'.join(out))
    json.dump({'exam': exam_rows}, open(os.path.join(proof, 'planted-exam.json'), 'w'), indent=1, default=float)


if __name__ == '__main__':
    main(sys.argv)
