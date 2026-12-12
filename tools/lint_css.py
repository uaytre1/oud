#!/usr/bin/env python3
"""CSS design-token lint (DESIGN_9, 2026-12-11 design critique, design.md step 11).

Fails when the CSS drifts from the one set of design tokens:
  1. every font size (font-size, and the size in the font shorthand) is a type-scale token var(--t-*), a relative size
     (em, %), 0, inherit or a clamp()/min()/max() built only from tokens and viewport units; never a literal px value;
  2. the type scale itself (the --t-* custom properties) has at most MAX_SIZES distinct px values;
  3. --warn is not the same colour as --gold (a warning must not look like a label);
  4. no stray brand-gold hex outside the token definitions (the old #f2b24c amber-gold and the icon's #e8b04a / #c98f3a);
  5. corners: every border-radius is a corner token var(--r-*) (or 0), and there are at most MAX_RADII corner tokens;
  6. colours: no hex, rgb() or rgba() literal in a declaration; colours are var(--token) or color-mix() of tokens, and the
     literal values live only in custom-property definitions (--name: #hex);
  7. weights (look A, 2026-12-12, design critique round 2): every font-weight (and the weight in the font shorthand) is
     500 (body), 600 (rows, labels) or 650 (titles, the one action); no 700-900 "shouting" Latin, no 100-400;
  8. motion (motion builder, 2026-12-12, motion.md fix 14): every duration and delay in a transition or animation is a motion
     token var(--m-*) (or 0s), and every curve a token var(--e-*) or a keyword (linear, ease-out, ...); no raw "0.2s" or
     cubic-bezier() outside the token definitions in :root. Files in DURATION_PENDING (other builders' page files, written
     before the tokens) are listed but do not fail yet: take a file out of the set once its owner has moved it to tokens.

usage: python3 tools/lint_css.py [file.css ...]    (default: every .css file in the repo root)
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_SIZES = 13   # 12 + the tab bar's 11 px label (look A, 2026-12-12)
MAX_RADII = 4
STRAY_GOLDS = ['#f2b24c', '#e8b04a', '#c98f3a']
WEIGHTS = {'500', '600', '650', 'inherit', 'initial', 'unset'}
MOTION_PROPS = re.compile(r'^(transition|animation)(-duration|-delay|-timing-function)?$')
RAW_TIME = re.compile(r'(?<![\w.-])(\d*\.?\d+)(ms|s)\b')
RAW_CURVE = re.compile(r'\b(cubic-bezier|steps|linear)\(')
DURATION_PENDING = {'style-home.css', 'style-lesson.css', 'style-song.css', 'style-tuner.css', 'tuner.css'}
OK_SIZE = re.compile(r'^(var\(--t-[\w-]+\)|[\d.]+(em|%)|0|inherit|initial|unset|smaller|larger)$')
OK_FN = re.compile(r'^(clamp|min|max)\((.*)\)$')


def strip_comments(s):
    return re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), s, flags=re.S)


def size_ok(v):
    v = v.replace('!important', '').strip()
    if OK_SIZE.match(v):
        return True
    m = OK_FN.match(v)
    if not m:
        return False
    for arg in m.group(2).split(','):
        a = arg.strip()
        if not (OK_SIZE.match(a) or re.match(r'^[\d.]+(vh|vw|dvh|svh|vmin|vmax)$', a)):
            return False
    return True


def font_shorthand_size(v):
    """The size in `font: [style] [weight] SIZE[/line-height] family` (None for `font: inherit` and the like)."""
    v = v.replace('!important', '').strip()
    if v in ('inherit', 'initial', 'unset') or v.startswith('var(') and ' ' not in v:
        return None
    toks = re.findall(r'(?:clamp|min|max|var)\([^()]*(?:\([^()]*\)[^()]*)*\)|[^\s/]+|/', v)
    for i, t in enumerate(toks):
        if t in ('italic', 'normal', 'bold', 'bolder', 'lighter', 'small-caps') or re.match(r'^\d{3}$', t):
            continue
        if i > 0 and toks[i - 1] == '/':
            continue
        return t
    return None


def motion_problems(prop, val):
    """Raw durations and curves in one transition / animation declaration (rule 8)."""
    out = []
    if not MOTION_PROPS.match(prop):
        return out
    for m in RAW_TIME.finditer(val):
        if float(m.group(1)) != 0:
            out.append(f'raw duration "{m.group(0)}" in {prop}: use a var(--m-*) token')
    if RAW_CURVE.search(val):
        out.append(f'raw curve in {prop}: use var(--e-out) / var(--e-in) or a keyword')
    return out


def lint(files, pending=None):
    errors, scale, radii = [], {}, {}
    pending = [] if pending is None else pending
    for f in files:
        text = strip_comments(f.read_text())
        line_of = lambda pos: text.count('\n', 0, pos) + 1
        for m in re.finditer(r'(?<![-\w])font-size\s*:\s*([^;}]+)', text):
            if not size_ok(m.group(1)):
                errors.append(f'{f.name}:{line_of(m.start())}: font-size "{m.group(1).strip()}" is not a type-scale token')
        for m in re.finditer(r'(?<![-\w])font\s*:\s*([^;}]+)', text):
            size = font_shorthand_size(m.group(1))
            if size is not None and not size_ok(size):
                errors.append(f'{f.name}:{line_of(m.start())}: font "{m.group(1).strip()}" has a size that is not a type-scale token')
        for m in re.finditer(r'(--t-[\w-]+)\s*:\s*([\d.]+)px', text):
            scale[m.group(1)] = float(m.group(2))
        for m in re.finditer(r'--warn\s*:\s*([^;]+);', text):
            warn = m.group(1).strip().lower()
            gold = re.search(r'--gold\s*:\s*([^;]+);', text)
            if gold and gold.group(1).strip().lower() == warn:
                errors.append(f'{f.name}:{line_of(m.start())}: --warn equals --gold ({warn})')
        for m in re.finditer(r'(?<![-\w])border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}]+)', text):
            for part in m.group(1).replace('!important', '').split():
                if not (part == '0' or re.match(r'^var\(--r-[\w-]+\)$', part)):
                    errors.append(f'{f.name}:{line_of(m.start())}: border-radius "{m.group(1).strip()}" is not a corner token')
                    break
        for m in re.finditer(r'(--r-[\w-]+)\s*:\s*([^;]+);', text):
            radii[m.group(1)] = m.group(2).strip()
        for m in re.finditer(r'(?<=[{;])\s*([\w-]+)\s*:\s*([^;{}]+)(?=[;}])', text):
            prop, val = m.group(1), m.group(2)
            if prop.startswith('--'):
                continue
            lit = re.search(r'#[0-9a-fA-F]{3,8}\b|\brgba?\(', val)
            if lit:
                errors.append(f'{f.name}:{line_of(m.start(2))}: colour literal in {prop}: "{val.strip()[:60]}": use a token')
            for msg in motion_problems(prop, val):
                (pending if f.name in DURATION_PENDING else errors).append(f'{f.name}:{line_of(m.start(2))}: {msg}')
        for m in re.finditer(r'(?<![-\w])font-weight\s*:\s*([^;}]+)', text):
            if m.group(1).replace('!important', '').strip() not in WEIGHTS:
                errors.append(f'{f.name}:{line_of(m.start())}: font-weight "{m.group(1).strip()}": use 500, 600 or 650')
        for m in re.finditer(r'(?<![-\w])font\s*:\s*(\d{3})\b', text):
            if m.group(1) not in WEIGHTS:
                errors.append(f'{f.name}:{line_of(m.start())}: font weight {m.group(1)}: use 500, 600 or 650')
        for g in STRAY_GOLDS:
            for m in re.finditer(re.escape(g), text, flags=re.I):
                errors.append(f'{f.name}:{line_of(m.start())}: stray gold {g}: use var(--gold) or var(--warn)')
    sizes = sorted(set(scale.values()))
    if len(sizes) > MAX_SIZES:
        errors.append(f'type scale has {len(sizes)} sizes (max {MAX_SIZES}): {sizes}')
    if len(set(radii.values())) > MAX_RADII:
        errors.append(f'{len(set(radii.values()))} corner tokens (max {MAX_RADII}): {radii}')
    return errors, sizes


def main(argv):
    files = [pathlib.Path(a) for a in argv] or sorted(ROOT.glob('*.css'))
    pending = []
    errors, sizes = lint(files, pending)
    for e in errors:
        print(e)
    if pending:
        print(f'motion tokens pending in other builders\' files ({len(pending)}, not failing; see DURATION_PENDING):')
        for e in pending:
            print('  ' + e)
    print(f'lint_css: {len(files)} files, type scale {len(sizes)} sizes {[int(s) if s == int(s) else s for s in sizes]}, '
          f'{len(errors)} problems')
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
