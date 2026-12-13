#!/usr/bin/env python3
"""Walk test for the agent docs: every path a doc points to must exist.

A backticked token that looks like a repo path (has a "/" or a known file extension, no spaces,
no placeholders like <x> or *) is a pointer and must resolve from the repo root. Relative markdown
links must resolve too. Bare (unbackticked) names are just names and are not checked.

usage: python3 tools/check_docs.py      (exit 1 on a dead pointer; runs in CI on every push)
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ['AGENTS.md', 'CLAUDE.md', 'TODO.md', 'README.md', 'STATE.md'] + sorted(
    str(p.relative_to(ROOT)) for p in (ROOT / 'docs' / 'memory').rglob('*.md'))
EXT = ('.md', '.js', '.css', '.html', '.py', '.json', '.yml', '.yaml', '.svg', '.png', '.mp4', '.webmanifest')
TICK = re.compile(r'`([^`\n]+)`')
LINK = re.compile(r'\]\(([^)\s]+)\)')


def looks_like_path(tok):
    if any(c in tok for c in ' <>*{}|=') or tok.startswith(('#', 'http', '/', '-', '.')) and not tok.startswith('.github/'):
        return False
    if '..' in tok:
        return False
    return '/' in tok or tok.lower().endswith(EXT)


def main():
    bad = []
    for doc in DOCS:
        path = ROOT / doc
        if not path.exists():
            bad.append((doc, 0, '(the doc itself is missing)'))
            continue
        for n, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
            toks = [t.strip().rstrip('.,:;') for t in TICK.findall(line)]
            toks += [l for l in LINK.findall(line) if not l.startswith(('http', '#', 'mailto:'))]
            for tok in toks:
                if looks_like_path(tok) and not (ROOT / tok.split('#')[0]).exists():
                    bad.append((doc, n, tok))
    for doc, n, tok in bad:
        print(f'{doc}:{n}: dead pointer `{tok}`')
    print(f'checked {len(DOCS)} docs: {"OK" if not bad else str(len(bad)) + " dead pointer(s)"}')
    media = no_recordings()
    versions = check_build_version()
    import subprocess, sys   # SW_SPLIT: the offline worker's media revs must match the files (tools/sw_media_revs.py)
    revs = subprocess.run([sys.executable, str(ROOT / 'tools' / 'sw_media_revs.py'), '--check']).returncode != 0
    return 1 if bad or media or versions or revs or release_check() else 0


def release_check():
    """RELEASE_GATE (2026-12-11): every JS module parses and every file the page loads is in sw.js (tools/ci/check_release.mjs).
    Runs here too, so the pre-commit hook catches a module missing from the offline list.
    NODE_LOUD (review T12, 2026-12-13): it used to be skipped quietly when node was not on PATH, so the hook passed
    without the check. Now a missing node is a loud WARNING and a failure. Node is looked for in $OUD_NODE, on PATH,
    then in the team folder next to the repo (../Support/Tools/pw/node/bin/node). CI always has it."""
    import os, shutil, subprocess
    team = ROOT.parent / 'Support' / 'Tools' / 'pw' / 'node' / 'bin' / 'node'
    node = os.environ.get('OUD_NODE') or shutil.which('node') or (str(team) if team.exists() else None)
    if not node:
        print('WARNING: RELEASE CHECK NOT RUN: NODE IS NOT ON PATH. Put node on PATH (or set OUD_NODE=<path to node>) '
              'and run again; tools/ci/check_release.mjs must pass before a commit.')
        return True
    return subprocess.run([node, str(ROOT / 'tools' / 'ci' / 'check_release.mjs')]).returncode != 0


def check_build_version():
    build = json.loads((ROOT / 'version.json').read_text())['build']
    for file, prefix in (('js/app.js', 'const BUILD = '), ('sw.js', "const CACHE = ")):
        expected = build if file == 'js/app.js' else 'oud-coach-' + build
        actual = re.search(re.escape(prefix) + r"['\"]([^'\"]+)['\"]", (ROOT / file).read_text())
        if not actual or actual.group(1) != expected:
            print(f'{file}: expected release version {expected}')
            return True
    return False


# Public repo: no recordings (third-party performances or the owner's playing) may be committed.
MEDIA = ('.m4a', '.wav', '.mp3', '.aac', '.ogg', '.flac', '.mov', '.mp4', '.webm', '.zip')
ALLOWED = {'awake.mp4', 'media/say-notes.m4a',   # silent screen-awake clip and generated offline spoken note cues (AAC since review T1)
           # The players' tuned recordings the notes were measured from (owner's decision 2026-11-28, see
           # docs/memory/core/decisions.md): allowed while the site is only for him; remove before it is shared.
           'media/hob-eih-player-4.m4a', 'media/ahib-al-lail-solo.m4a', 'media/hob-min-tihib-player-1.m4a', 'media/motashabiha.m4a',
           # Owner-approved renders from the isolated pluck set. Takes and contributed recordings stay private.
           'media/hob-eih-my-oud.m4a', 'media/ahib-al-lail-my-oud.m4a', 'media/hob-min-tihib-my-oud.m4a',
           # Songs made from his uploads (2026-11-29, tools/lab/import_to_song.py): the tuned recording and the My oud render.
           # the live board's listening slots (owner on the board, 2026-11-30: "put them in the website here so I hear it"):
           # notes-alone renders made ONLY from his published pluck bank below; never a player's recording, never a take
           'dash/samples/1.mp3', 'dash/samples/2.mp3', 'dash/samples/3.mp3', 'dash/samples/4.mp3',
           'media/plucks/plucks-s1.m4a', 'media/plucks/plucks-s2.m4a', 'media/plucks/plucks-s3.m4a', 'media/plucks/plucks-s4.m4a',
           'media/plucks/ear/plucks-s1.m4a', 'media/plucks/ear/plucks-s2.m4a', 'media/plucks/ear/plucks-s3.m4a', 'media/plucks/ear/plucks-s4.m4a'}   # EAR_BANK (.90): The Ear judges uploads on the .79 bank, byte for byte the earlier files   # AAC 96 kb/s since .61 (PLUCKS_AAC)   # his graded pluck bank (owner, 2026-11-29: "fine to upload to the website live")


def no_recordings():
    import subprocess
    try:
        files = subprocess.run(['git', 'ls-files'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
    except Exception:
        return []
    bad = [f for f in files if (f.lower().endswith(MEDIA) and f not in ALLOWED) or (ROOT / f).stat().st_size > 3_000_000]
    for f in bad:
        print(f'{f}: recordings and large files must not be committed (public repo)')
    print(f'checked {len(files)} tracked files for recordings: {"OK" if not bad else str(len(bad)) + " found"}')
    return bad


if __name__ == '__main__':
    sys.exit(main())
