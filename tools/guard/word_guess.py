#!/usr/bin/env python3
"""Guesses which code words fit a message, learned from the owner's own judged messages. Plain Python, a few milliseconds.

The messages and the learned model are private: they live in the team folder (Support/State/words), never in this repo. Without them guess() gives [].
Scored on messages it had not learned from (2026-12-25): phrases alone 40 %, phrases plus up to 4 guesses 70 % had a right word.

    python3 tools/guard/word_guess.py add "<his message>" "REFERENCE HUNT"     a guess was wrong: teach it the right word, or none
    python3 tools/guard/word_guess.py build
"""
import collections, json, math, os, pathlib, re, sys

HOME = pathlib.Path(os.environ.get('OUD_WORDS') or pathlib.Path(__file__).resolve().parents[3] / 'Support' / 'State' / 'words')


def feats(text):
    from agent_guard import spoken
    w = spoken(text[:1500]).split()
    return set(w) | {a + '_' + b for a, b in zip(w, w[1:])} | {x[:4] + '~' for x in w if len(x) > 4}


def build():
    data = json.loads((HOME / 'judged.json').read_text(encoding='utf-8'))   # {"words": {WORD: meaning}, "messages": [{"text", "words": {WORD: what shows it}}]}
    docs = [(feats(m['text']), set(m['words'])) for m in data['messages']]
    for m in data['messages']:
        for k, shows in m['words'].items():
            docs += [(feats(shows or m['text']), {k})] * 6      # the words that show it count more
    for k, meaning in data['words'].items():
        docs += [(feats(meaning), {k})] * 2
    df = collections.Counter(x for f, _ in docs for x in f)
    n_all, model = len(docs), {}
    for k in data['words']:
        pos = [f for f, words in docs if k in words]
        n, c = len(pos), collections.Counter(x for f in pos for x in f if df[x] >= 2)
        model[k] = [round(math.log((n + 1) / (n_all + 2)), 3),
                    {x: round(math.log(((v + .3) / (n + .6)) / ((df[x] - v + .3) / (n_all - n + .6))), 2) for x, v in c.items()}]
    (HOME / 'model.json').write_text(json.dumps(model, ensure_ascii=False), encoding='utf-8')
    return len(data['messages'])


def guess(text, n=4):
    try:
        model = json.loads((HOME / 'model.json').read_text(encoding='utf-8'))
        f = feats(text)
        score = {k: sum(sorted((w[x] for x in f if x in w), reverse=True)[:12]) / 3 + prior * .5 for k, (prior, w) in model.items()}
        return sorted(score, key=score.get, reverse=True)[:n]
    except Exception:
        return []


if __name__ == '__main__':
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    if sys.argv[1:2] == ['add'] and len(sys.argv) == 4:
        p = HOME / 'judged.json'
        d = json.loads(p.read_text(encoding='utf-8'))
        words = [w.strip() for w in sys.argv[3].split(';') if w.strip() and w.strip() != 'none']
        bad = [w for w in words if w not in d['words']]
        if bad:
            sys.exit(f'unknown word {bad}; one of: ' + ', '.join(d['words']))
        d['messages'].append({'text': sys.argv[2], 'words': {w: '' for w in words}})
        p.write_text(json.dumps(d, ensure_ascii=False), encoding='utf-8')
    elif sys.argv[1:] != ['build']:
        sys.exit(__doc__)
    print('learned from', build(), 'messages')
