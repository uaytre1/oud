# Does the exam's answer key sit on the audio? (2026-11-30, gate: two plucks of the bank started 130 ms late, so every
# note they played had an early truth time and the analyzer's right answer was scored "missed" + "added".)
# At every true note of every made recording: the steepest 10 ms rise of the level within -100..+250 ms of the truth time
# must be within 30 ms of it. Level = RMS in dB over 10 ms, every 2 ms; rise at time u = the level of the 10 ms after u
# against the 10 ms before u (2 ms frames alone are shorter than one period of a low note: their level swings by many
# dB inside one ringing note, 68% passed that way after the trim, so they are not used). Notes under 100 ms after another
# note are counted apart (the next or the last pick can be the steepest there). Target: 99% of the rest.
# Run at the end of make_exam.py, or alone: python check_truth.py <made dir>
import sys, json, numpy as np, soundfile as sf
made = sys.argv[1]; F = 0.002
rows, worst, tot = [], [], {'n': 0, 'ok': 0, 'fast': 0, 'fast_ok': 0, 'other': 0}
for m in json.load(open(made + '/made.json')):
    x, rate = sf.read(f"{made}/{m['audio']}"); x = x if x.ndim == 1 else x[:, 0]
    f = int(round(F * rate)); n = len(x) // f
    e = np.mean(x[:n * f].reshape(n, f) ** 2, axis=1); e10 = np.convolve(e, np.ones(5) / 5)[4:]   # 10 ms from frame i
    L = 10 * np.log10(e10 + 1e-12)
    rise = np.full(n, -np.inf); rise[5:n - 5] = L[5:n - 5] - L[:n - 10]       # at frame i: the 10 ms after it against the 10 ms before
    ok = fast = fast_ok = cnt = 0; prev = None; picks = [w['t'] for w in m['notes']] + m.get('bass', [])
    for w in m['notes']:
        t = w['t']; a, b = max(0, int((t - 0.100) / F)), min(n - 5, int((t + 0.250) / F))
        dt = ((a + int(np.argmax(rise[a:b]))) * F - t) if b > a else np.inf
        good = abs(dt) <= 0.030
        if prev is not None and t - prev < 0.100: fast += 1; fast_ok += good
        else:
            cnt += 1; ok += good; worst.append((abs(dt), m['id'], t, w['key'], dt))
            # a failure whose steepest rise is another pick of the chart (within 30 ms): the check saw the next or last pick
            if not good and any(abs(t + dt - p) <= 0.030 and abs(p - t) > 0.030 for p in picks): tot['other'] += 1
        prev = t
    rows.append((m['id'], ok, cnt, fast_ok, fast)); tot['n'] += cnt; tot['ok'] += ok; tot['fast'] += fast; tot['fast_ok'] += fast_ok
print('TRUTH CHECK: steepest 10 ms rise within 30 ms of each true note | recording, passed / notes (notes under 100 ms after another apart)')
for r in sorted(rows, key=lambda r: r[1] / max(1, r[2])):
    if r[1] < r[2] or r[3] < r[4]: print(f'  {r[0]:<46} {r[1]}/{r[2]} = {100 * r[1] / max(1, r[2]):.1f}%   fast {r[3]}/{r[4]}')
print(f"ALL: {tot['ok']}/{tot['n']} = {100 * tot['ok'] / max(1, tot['n']):.2f}% (target 99%) | fast notes apart: {tot['fast_ok']}/{tot['fast']} | recordings all passed: {sum(r[1] == r[2] for r in rows)}/{len(rows)}")
fail = tot['n'] - tot['ok']; print(f"failed {fail}: the steepest rise is another pick of the chart in {tot['other']}, elsewhere in {fail - tot['other']}")
print('worst twenty: ' + ' ; '.join(f'{w[1]} {w[2]:.3f} s {w[3]} {1000 * w[4]:+.0f} ms' for w in sorted(worst, reverse=True)[:20]))
