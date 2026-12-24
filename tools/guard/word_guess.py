#!/usr/bin/env python3
"""Guesses which code words fit a message, learned from the owner's own judged messages. Plain Python, a few milliseconds.

The messages and the learned model are private: they live in the team folder (Support/State/words), never in this repo. Without them guess() gives [].
It guesses only front door words (docs/memory/core/word-map.md): a judged word inside a door counts for its door. Messages marked "holdout" are never
learned: they are for scoring, keep them apart. How well it does: docs/memory/core/code-words.md, "How far this can be trusted".

    python3 tools/guard/word_guess.py show "MIC CHECK"                         the steps of a word, and the ways inside to choose from
    python3 tools/guard/word_guess.py add "<his message>" "REFERENCE HUNT"     a guess was wrong: teach it the right word, or none
    python3 tools/guard/word_guess.py build
"""
import collections, json, math, os, pathlib, re, sys

HOME = pathlib.Path(os.environ.get('OUD_WORDS') or pathlib.Path(__file__).resolve().parents[3] / 'Support' / 'State' / 'words')


def feats(text):
    from agent_guard import spoken
    w = spoken(text[:1500]).split()
    return set(w) | {a + '_' + b for a, b in zip(w, w[1:])} | {x[:4] + '~' for x in w if len(x) > 4}


def model_of(messages):
    """{WORD: [prior, {feature: weight}]} for each front door word, and NOTHING for messages that need none."""
    from agent_guard import home, layers
    maps = layers()
    doors = maps[0]
    to = lambda w: (home(w, maps) or ('', ''))[0]
    docs = []
    for m in messages:
        f, words = feats(m['text']), {to(k): shows for k, shows in m['words'].items() if to(k)}
        docs.append((f, set(words) or {'NOTHING'}))
        for k, shows in words.items():
            docs += [(feats(shows or m['text']), {k})] * 6      # the words that show it count more
    for k, d in doors.items():
        docs += [(feats(d[0]), {k})] * 3
    df = collections.Counter(x for f, _ in docs for x in f)
    n_all, model = len(docs), {}
    for k in [*doors, 'NOTHING']:
        pos = [f for f, words in docs if k in words]
        n, c = len(pos), collections.Counter(x for f in pos for x in f if df[x] >= 2)
        model[k] = [round(math.log((n + 1) / (n_all + 2)), 3),
                    {x: round(math.log(((v + .3) / (n + .6)) / ((df[x] - v + .3) / (n_all - n + .6))), 2) for x, v in c.items()}]
    return model


def build():
    data = json.loads((HOME / 'judged.json').read_text(encoding='utf-8'))   # {"messages": [{"text", "words": {WORD: what shows it}, "holdout"?}]}
    use = [m for m in data['messages'] if not m.get('holdout')]
    (HOME / 'model.json').write_text(json.dumps(model_of(use), ensure_ascii=False), encoding='utf-8')
    return len(use)


def rank(text, model):
    f = feats(text)
    score = {k: sum(sorted((w[x] for x in f if x in w), reverse=True)[:12]) / 3 + prior * .5 for k, (prior, w) in model.items()}
    return sorted(((s, k) for k, s in score.items()), reverse=True)


def guess(text, n=4):
    try:
        return [k for _, k in rank(text, json.loads((HOME / 'model.json').read_text(encoding='utf-8'))) if k != 'NOTHING'][:n]
    except Exception:
        return []


def show(word):
    from agent_guard import home, layers, section
    maps = layers()
    at = home(word, maps)
    if not at:
        return 'No such word. The map: docs/memory/core/word-map.md'
    door, inside = at
    if not door:
        return f'{inside} (when stuck: {maps[2][inside]})\n\n' + section(inside)
    use, no, night, does = maps[0][door]
    ways = [f'- {w}: {when}' for w, (d, when) in maps[1].items() if d == door]
    return (f'{door}: use when {use}. Not when {no}.\nTell him: "{does}"' + (' At night: park it on the night page with your recommendation, go on elsewhere.' if night == 'park' else '')
            + '\n\n' + section(door) + ('\n\n' + section(inside) if inside else '')
            + ('\n\nWays inside, take one when it fits (show it by its name) and add it to the list he sees:\n' + '\n'.join(ways) if ways else ''))


if __name__ == '__main__':
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    if sys.argv[1:2] == ['show'] and len(sys.argv) == 3:
        print(show(sys.argv[2]))
        sys.exit()
    if sys.argv[1:2] == ['add'] and len(sys.argv) == 4:
        p = HOME / 'judged.json'
        d = json.loads(p.read_text(encoding='utf-8'))
        words = [w.strip() for w in sys.argv[3].split(';') if w.strip() and w.strip() != 'none']
        from agent_guard import home, layers
        bad = [w for w in words if not (home(w, layers()) or [''])[0]]
        if bad:
            sys.exit(f'no such front door or inside word: {bad}; the map: docs/memory/core/word-map.md')
        d['messages'].append({'text': sys.argv[2], 'words': {w: '' for w in words}})
        p.write_text(json.dumps(d, ensure_ascii=False), encoding='utf-8')
    elif sys.argv[1:] != ['build']:
        sys.exit(__doc__)
    print('learned from', build(), 'messages')
