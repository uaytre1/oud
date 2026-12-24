#!/usr/bin/env python3
"""Scores of the app that nobody can sweeten (docs/memory/teaching-and-ui/critic-standard.md, owner 2026-12-25).

  critic.py areas                                             the areas
  critic.py brief <AREA> --app "<where>" --out <file.json> [--give "<material, plain facts>"]...   the critic's whole message
  critic.py score <file.json> [<second.json> [<third.json>]]  counted from the values; two critics: the lower one, three: the middle one

The brief holds the measures and the material and nothing else. A hint about the goal, an older score, a change or the builder is refused."""
import json, pathlib, re, sys

STANDARD = pathlib.Path(__file__).resolve().parents[2] / 'docs/memory/teaching-and-ui/critic-standard.md'
GOAL = 9.5
HINTS = (r"\b(goal|target|aim|9[.,]5|out of (10|ten)|/ ?10|scor\w+|points?|rat(e|ed|ing)|better|best|worse|improv\w*|polish\w*|refin\w*|fix(ed|es)?|mend(ed)?|chang\w+|updated?|new(er|est|ly)?|old(er)?|"
         r"previous\w*|earlier|last (time|round|night)|before|after|again|finally|worked hard|hard work|proud|nice\w*|great|good|bad|excellent|please be|kind|generous|strict|harsh|owner|lead|we|our|i|my|built|"
         r"builder|version|build|should (pass|be)|expect\w*|hope\w*|known|minor)\b")


def areas():
    out = {}
    for sec in re.split(r'\n(?=## )', STANDARD.read_text(encoding='utf-8')):
        m = re.match(r'## ([A-Z][A-Z ]+) · (.+)', sec)
        if not m:
            continue
        rows = [[c.strip() for c in l.strip('|').split('|')] for l in sec.splitlines() if re.match(r'\| \d+ \|', l)]
        cap = re.search(r'^Cap (\d+): (.+)$', sec, re.M)
        out[m.group(1)] = {'what': m.group(2), 'give': re.search(r'^Give: (.+)$', sec, re.M).group(1), 'rows': rows, 'cap': (float(cap.group(1)), cap.group(2)) if cap else None}
    return out


def brief(name, app, out, give):
    a = areas()[name]
    for text in [app] + give:
        bad = re.search(HINTS, re.sub(r'\S*/\S*', ' ', text), re.I)   # paths and links may hold any word
        if bad:
            raise SystemExit(f'Refused: "{bad.group(0)}" can influence the critic. Give plain facts only: where it is, what it is, how to run it.')
    if not give:
        raise SystemExit('Refused: no material. This area needs: ' + a['give'])
    q = '\n'.join(f'{n}. {what}' for n, what, *_ in a['rows'])
    return f"""You judge one part of an app that teaches a beginner to play the oud. They hold the oud in both hands and look at a phone.
Part: {name} ({a['what']}). Where: {app}
Material:
""" + '\n'.join('- ' + g for g in give) + f"""

Measure or count these ten things. Give no opinion and no mark, only the value, as a plain number in the unit that is named. Count everything you were given, not only examples; a share is counted from all cases, write both numbers ("41 of 44").
For every value write how you counted it and where the cases that fail are (screen, element, number, second), so that somebody else finds the same.
If you could not measure something, write null and why. Do not guess, do not read logs, records or other opinions about this app, and do not ask who made it. Change no file but your answer.

{q}
""" + (f"\nAlso answer, true or false: {a['cap'][1]}?\n" if a['cap'] else '') + f"""
Write {out} as JSON:
{{"area": "{name}", "answers": [{{"n": 1, "value": 93, "seen": "how it was counted, 41 of 44", "where": "the cases that fail"}}, ... all ten], "cap": {'true or false' if a['cap'] else 'false'}, "cap_seen": "...", "worst": ["the three faults a player feels most, each with where and the exact mend"]}}
Return only the path of the file."""


def score(path):
    d = json.loads(pathlib.Path(path).read_text(encoding='utf-8')); a = areas()[d['area']]
    by = {int(x['n']): x for x in d['answers']}; lost, none, total = [], [], 0.0
    if sorted(by) != list(range(1, 11)):
        raise SystemExit(f'{path}: not all ten measures are answered.')
    for n, what, full, zero in a['rows']:
        x = by[int(n)]; v = x['value']
        if v is None:
            none.append(what); continue
        if isinstance(v, bool) or not isinstance(v, (int, float)):
            raise SystemExit(f'{path}: measure {n} must be a plain number or null, not {v!r}.')
        if len(str(x.get('seen', ''))) < 15 or len(str(x.get('where', ''))) < 4 or not re.search(r'\d', str(x.get('seen', '')) + str(x.get('where', ''))):
            raise SystemExit(f'{path}: measure {n} has no evidence (how it was counted, where, with a number). Take a new critic.')
        full, zero = float(full), float(zero); p = round(max(0.0, min(1.0, (v - zero) / (full - zero))), 2)
        total += p
        if p < 1:
            lost.append((p, f'{what}: {v} (full at {full:g})', x['seen'], x['where']))
    asked = 10 - len(none); s = round(10 * total / asked, 1) if asked else 0.0
    if a['cap'] and d.get('cap') is True:
        s = min(s, a['cap'][0])
    if none:   # what was not measured can never make a pass
        s = min(s, 9.0)
    return {'area': d['area'], 'score': s, 'lost': sorted(lost), 'none': none, 'cap': a['cap'][1] if a['cap'] and d.get('cap') is True else ''}


def main(a):
    if a[:1] == ['areas']:
        for k, v in areas().items():
            print(f"{k}: {v['what']}. Needs: {v['give']}")
    elif a[:1] == ['brief'] and len(a) > 1 and a[1] in areas():
        opt = lambda k: [a[i + 1] for i, x in enumerate(a[:-1]) if x == k]
        if not opt('--app') or not opt('--out'):
            raise SystemExit(__doc__)
        print(brief(a[1], opt('--app')[0], opt('--out')[0], opt('--give')))
    elif a[:1] == ['score'] and len(a) > 1:
        r = [score(p) for p in a[1:4]]
        if len({x['area'] for x in r}) > 1:
            raise SystemExit('These are different areas.')
        s = sorted(x['score'] for x in r); final = s[1] if len(s) == 3 else s[0]
        print(f"{r[0]['area']}: {final} of 10 (critics: {', '.join(str(x['score']) for x in r)})")
        if len(s) == 2 and s[1] - s[0] > 1.5:
            print('The two are more than 1.5 apart: take a third fresh critic.')
        elif final >= GOAL and len(s) > 1:
            print('Reached, by two critics.')
        else:
            print('Not reached yet.' if final < GOAL else 'One critic is not enough: take a second fresh one.')
        for x in r:
            if x['cap']:
                print('CAP: ' + x['cap'])
            for w in x['none']:
                print('not measured: ' + w)
        worst = min(r, key=lambda x: x['score'])
        for p, what, seen, where in worst['lost']:
            print(f'- {p}: {what} | {seen} | {where}')
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
