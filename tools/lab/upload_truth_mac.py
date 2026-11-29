# The Mac pipeline (tools/lab/import_pilot.py) against an exact answer key (same format as upload_takes_test.mjs).
# usage: python upload_truth_mac.py <dir with <id>.wav> <answer_key.json>
import json, sys, os, re, subprocess
d, K = sys.argv[1], json.load(open(sys.argv[2])); REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
src = open(os.path.join(REPO, 'js/notes.js')).read(); blk = src[:src.index('};')]
M = {k: float(m) for k, m in re.findall(r"^\s*(\w+):\s*\{[^}]*?midi:\s*([\d.]+)", blk, re.M)}
mid = lambda k: (lambda g: 12 * (int(g[2]) + 1) + int(g[0]) + (0.5 if g[1] else 0))(re.match(r'p(\d+)(h\d)?_(\d+)', k).groups())
TR = TF = TN = TX = TG = 0
for take, want in K.items():
    out = os.path.join(d, take + '_mac'); os.makedirs(out, exist_ok=True)
    if not os.path.exists(os.path.join(out, 'pilot.json')):
        subprocess.run([sys.executable, os.path.join(REPO, 'tools/lab/import_pilot.py'), os.path.join(d, take + '.wav'), out], capture_output=True)
    P = json.load(open(os.path.join(out, 'pilot.json'))); st = P['start']
    got = [(st + n[0], mid(n[1])) for n in P['notes']]
    f = ok = 0
    for w in want:
        near = [g for g in got if abs(g[0] - w['t']) <= 0.06]
        if near: f += 1; ok += any(abs(g[1] - M[w['key']]) <= 0.3 for g in near)
    x = sum(1 for g in got if not any(abs(g[0] - w['t']) <= 0.06 for w in want))
    TR += ok; TF += f; TN += len(want); TX += x; TG += len(got)
    print(f'{take}: {ok}/{len(want)} right, {f} found, {x} extra')
print(f'ALL (Mac): right {TR}/{TN} = {100 * TR / TN:.1f}%, found {TF}/{TN} = {100 * TF / TN:.1f}%, extra {TX} of {TG} detected')
