# Score name_v8.py output (JSON lines). Rules are fixed in advance; one is chosen on the three songs only.
#  A: sieve = pyin, and that key rises 5 dB (v8 as first run)      B: sieve = top riser, rising 5 dB
#  C: A or B                                                         D: pyin = top riser, rising 5 dB
#  E: sieve = pyin = top riser, rising 5 dB    F: see below
# usage: python name_v8_score.py <out.jsonl> [rule]   (rule given: also list its wrong notes)
import sys, json, re, os
KEY = {k: float(m) for k, m in re.findall(r"(\w+):\s*\{[^}]*?midi:\s*([\d.]+)", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js/notes.js')).read())}
same = lambda a, b: abs(KEY[a] - KEY[b]) <= 0.3   # right = same pitch (as the gate and name_v6.py): صول on string 3 = صول
RULES = {
    'A': lambda n: n['sieve'] if n['sieve'] and n['sieve'] == n['pyin'] and n['rise'][n['sieve']] >= 5 else None,
    'B': lambda n: n['top'] if n['top'] and n['sieve'] == n['top'] and n['rise'][n['top']] >= 5 else None,
    'D': lambda n: n['top'] if n['top'] and n['pyin'] == n['top'] and n['rise'][n['top']] >= 5 else None,
    'E': lambda n: n['top'] if n['top'] and n['sieve'] == n['pyin'] == n['top'] and n['rise'][n['top']] >= 5 else None}
RULES['C'] = lambda n: RULES['A'](n) or RULES['B'](n)
# F: as A, but pyin's vote does not count against when its own pitch did not rise at all (<= 0 dB): it follows a
#    sound that was already ringing (a drone, the note before), not the new pick
RULES['F'] = lambda n: n['sieve'] if n['sieve'] and n['rise'][n['sieve']] >= 5 and (n['pyin'] in (None, n['sieve']) or n['rise'][n['pyin']] <= 0) else None
show = sys.argv[2] if len(sys.argv) > 2 else None
for line in open(sys.argv[1]):
    s = json.loads(line); ns = s['notes']; out = []
    for r, f in sorted(RULES.items()):
        named = [(n, f(n)) for n in ns if f(n)]; ok = sum(same(k, n['key']) for n, k in named)
        out.append('%s %d/%d named %.0f%% right %.1f%%' % (r, len(named), len(ns), 100 * len(named) / len(ns), 100 * ok / max(1, len(named))))
    print('%-40s | %s' % (s['set'][:40], ' | '.join(out)))
    if show:
        bad = [(n, f) for n in ns for f in [RULES[show](n)] if f and not same(f, n['key'])]
        if bad: print('   %s wrong: ' % show + '; '.join('%.3f %s as %s' % (n['t'], n['key'], f) for n, f in bad))
