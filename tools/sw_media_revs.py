#!/usr/bin/env python3
"""SW_SPLIT: the offline worker's media list with a content rev per file (sw.js between MEDIA_REVS_START and
MEDIA_REVS_END). The worker keeps media in one stable cache and fetches a file again only when its rev changes, so
every media change MUST get a new rev here, or phones keep the old file.

usage:
  python3 tools/sw_media_revs.py             rewrite the revs of the files already listed (run after changing media)
  python3 tools/sw_media_revs.py add <path>  list a new media file (path relative to the repo root)
  python3 tools/sw_media_revs.py drop <path> stop listing a file
  python3 tools/sw_media_revs.py --check     exit 1 when a listed file is missing or its rev is stale (tools/check_docs.py)
"""
import hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SW = ROOT / 'sw.js'
BLOCK = re.compile(r'(// MEDIA_REVS_START[^\n]*\n)const MEDIA = (\{.*?\});\n(// MEDIA_REVS_END)', re.S)


def rev(path):
    return hashlib.sha1((ROOT / path).read_bytes()).hexdigest()[:10]


def read():
    m = BLOCK.search(SW.read_text())
    if not m:
        raise SystemExit('sw.js: the MEDIA_REVS block is missing')
    return m, json.loads(m.group(2))


def write(m, media):
    body = json.dumps(dict(sorted(media.items())), indent=2)
    text = SW.read_text()
    SW.write_text(text[:m.start()] + m.group(1) + 'const MEDIA = ' + body + ';\n' + m.group(3) + text[m.end():])


def check():
    _, media = read()
    bad = [p for p, r in media.items() if not (ROOT / p).exists() or rev(p) != r]
    for p in bad:
        print(f'sw.js: media rev stale or file missing: {p} (run python3 tools/sw_media_revs.py)')
    return bool(bad)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--check']:
        sys.exit(1 if check() else 0)
    m, media = read()
    if a[:1] == ['add']:
        for p in a[1:]:
            media[p] = rev(p)
    elif a[:1] == ['drop']:
        for p in a[1:]:
            media.pop(p, None)
    else:
        media = {p: rev(p) for p in media}
    write(m, media)
    print(f'sw.js: {len(media)} media files listed')
