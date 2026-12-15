"""Check a lesson's card pages (tiktok-video-standard.md section 3, "Pages follow the phrase").
usage: python3 tools/tiktok/check_pages.py <data/notes.json>
Prints every page (its cards and how long it is on screen) and PASS/FAIL lines: pages of 3-5 cards (a lesson with fewer
than 3 cards in all is one page), every page on screen at least 1.2 s, the last page 3 cards or more, no two identical
neighbouring cards (same name, string and finger) on one page."""
import json, sys

d = json.load(open(sys.argv[1]))
notes = d['notes']
if 'page' not in notes[0]:
    print('no page data (notes_export.mjs older than 2026-12-15)'); sys.exit(1)
cards = []
for n in notes:
    if cards and cards[-1][0]['card'] == n['card']: cards[-1].append(n)
    else: cards.append([n])
pages = []
for c in cards:
    if pages and pages[-1][0][0]['page'] == c[0]['page']: pages[-1].append(c)
    else: pages.append([c])
end = notes[-1]['t_off']
ok = True
short, sizes, twins = [], [], []
for b, pg in enumerate(pages):
    start = 0 if b == 0 else pg[0][0]['t_on']
    stop = pages[b + 1][0][0]['t_on'] if b + 1 < len(pages) else end
    names = ' '.join(c[0]['name_ar'] + (f'×{len(c)}' if len(c) > 1 else '') for c in pg)
    print(f'page {b + 1}: {len(pg)} cards, {stop - start:.2f} s  [{names}]')
    if stop - start < 1.2 and b + 1 < len(pages): short.append(b + 1)
    if len(cards) >= 3 and not 3 <= len(pg) <= 5: sizes.append(b + 1)
    for x, y in zip(pg, pg[1:]):
        if all(x[0][k] == y[0][k] for k in ('name_ar', 'string', 'finger', 'octave')): twins.append(b + 1)
for label, cond in [('every page 3-5 cards', not sizes), ('every page on screen at least 1.2 s', not short),
                    ('the last page 3 cards or more', len(cards) < 3 or len(pages[-1]) >= 3),
                    ('no two identical neighbouring cards', not twins)]:
    print(('PASS ' if cond else 'FAIL ') + label); ok &= cond
sys.exit(0 if ok else 2)
