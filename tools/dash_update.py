#!/usr/bin/env python3
# The owner's live board (dash/index.html on the site, read on his phone from an ntfy link) shows dash/status.json.
# This rewrites that file; commit and push it and the page shows the change within a minute.
# Owner, 2026-11-30: "organized ... simply explained ... in bullet points of what you are doing, of what you did and
# what you are working on, and what are you planning to do". Keep every line short and plain. No personal details:
# the page is public.
# usage (several operations may follow each other, separated by "--"):
#   dash_update.py headline "<one sentence>" ["<second line>"]
#   dash_update.py now "<who>" working|waiting|thinking|idle "<what, one or two short sentences>"
#   dash_update.py changed "<title>" "<note>"            (goes on top with the time; the list keeps eight)
#   dash_update.py done "<title>" "<note>"               (goes on top)
#   dash_update.py next "<title>" "<note>" [position]    (position from 1; default: at the end)
#   dash_update.py next-drop "<title starts with>"
#   dash_update.py needs <id> "<what>" "<why, the explanation he decides on>" ["<option 1>" "<option 2>" ...]   (the first option is the gate's pick)
#   dash_update.py needs-sounds <id> "<file name>=<label>" ...   (players inside the card; the files are sent with dash_say.sh --file)
#   dash_update.py needs-drop <id>   |   dash_update.py needs-clear
#   dash_update.py page <number>     (raise it after changing dash/index.html: open pages reload themselves)
#   dash_update.py number "<label>" "<now>" "<unit>" "<was ...>" <percent for the bar>
#   dash_update.py rate "<who>" <score 0-5> "<why, one or two short sentences>" ["<role>"]   (the gate rates; evidence, not mood)
#   dash_update.py ask "<title>" done|building|later|yours "<note>"   (the owner's own list: every wish he states goes here at once)
#   dash_update.py build <build>
import json, sys, os, datetime
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dash', 'status.json')
S = json.load(open(P)); now = datetime.datetime.now().astimezone().replace(microsecond=0)
ops, cur = [], []
for a in sys.argv[1:] + ['--']:
    if a == '--':
        if cur: ops.append(cur)
        cur = []
    else: cur.append(a)
if not ops: sys.exit(__doc__ or 'see the header of this file')
for op, *a in ops:
    if op == 'headline': S['headline'] = a[0]; S['sub'] = a[1] if len(a) > 1 else S.get('sub', '')
    elif op == 'now':
        row = {'who': a[0], 'state': a[1], 'what': a[2]}; i = [k for k, r in enumerate(S['now']) if r['who'] == a[0]]
        if i: S['now'][i[0]] = row
        else: S['now'].append(row)
    elif op == 'changed': S['changed'] = ([{'t': now.strftime('%H:%M'), 'at': now.isoformat(), 'title': a[0], 'note': a[1]}] + S['changed'])[:8]
    elif op == 'done': S['done'].insert(0, {'title': a[0], 'note': a[1]})
    elif op == 'next': S['next'].insert(int(a[2]) - 1 if len(a) > 2 else len(S['next']), {'title': a[0], 'note': a[1]})
    elif op == 'next-drop': S['next'] = [r for r in S['next'] if not r['title'].startswith(a[0])]
    elif op == 'needs': S['needs_you'] = [r for r in S.get('needs_you', []) if r.get('id') != a[0]] + [{'id': a[0], 'what': a[1], 'why': a[2], 'options': a[3:] or ['Yes', 'No']}]
    elif op == 'needs-sounds':
        for r in S.get('needs_you', []):
            if r.get('id') == a[0]: r['sounds'] = [{'name': x.split('=', 1)[0], 'label': x.split('=', 1)[1]} for x in a[1:]]
    elif op == 'page': S['page'] = int(a[0])
    elif op == 'needs-drop': S['needs_you'] = [r for r in S.get('needs_you', []) if r.get('id') != a[0]]
    elif op == 'needs-clear': S['needs_you'] = []
    elif op == 'number':
        row = {'label': a[0], 'now': a[1], 'unit': a[2], 'was': a[3], 'pct': float(a[4])}; i = [k for k, r in enumerate(S['numbers']) if r['label'] == a[0]]
        if i: S['numbers'][i[0]] = row
        else: S['numbers'].append(row)
    elif op == 'rate':
        T = S.setdefault('team', []); i = [k for k, r in enumerate(T) if r['who'] == a[0]]
        row = {'who': a[0], 'score': float(a[1]), 'why': a[2], 'role': a[3] if len(a) > 3 else (T[i[0]]['role'] if i else '')}
        if i: T[i[0]] = row
        else: T.append(row)
    elif op == 'ask':
        A = S.setdefault('asks', []); i = [k for k, r in enumerate(A) if r['title'] == a[0]]; row = {'title': a[0], 'state': a[1], 'note': a[2] if len(a) > 2 else ''}
        if i: A[i[0]] = row
        else: A.append(row)
        order = {'yours': 0, 'building': 1, 'later': 2, 'done': 3}; A.sort(key=lambda r: order.get(r['state'], 9))
    elif op == 'build': S['build'] = a[0]
    else: sys.exit('unknown operation: ' + op)
S['updated'] = now.isoformat()
json.dump(S, open(P, 'w'), ensure_ascii=False, indent=1); print('dash/status.json updated', S['updated'])
