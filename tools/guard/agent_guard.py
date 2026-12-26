#!/usr/bin/env python3
"""Deterministic multi-agent guard & context injector for Oud Coach.

Works identically for BOTH:
  - Antigravity (.agents/hooks.json -> camelCase JSON stdin/stdout)
  - Claude Code (.claude/settings.json -> snake_case JSON stdin/stdout + exit code 2 on block)

Enforces:
  1. SessionStart: auto-injects STATE.md, ready Beads tasks (`bd`), and unread peer Messages/.
  2. PreInvocation / UserPromptSubmit: auto-injects newly arrived peer Messages/ immediately. UserPromptSubmit also adds the
     steps of any code word used in the prompt (docs/memory/core/code-words.md). It only adds text and never blocks.
  3. PostToolUse (Read / read_file / Bash / run_command): records which standard docs were read in this session.
  4. PreToolUse (Edit / Write / edit_file / write_file):
     - HARD BLOCKS edits to frozen `tools/fable/original/` and `js/detector-worklet.js`.
     - BLOCKS editing `js/songs/*.js` until `fable-method.md` and `song-standard.md` have been read in this session.
     - BLOCKS editing UI files (`index.html`, `style.css`, `tuner.css`, `js/app.js`, `js/coach.js`, `js/record-oud.js`)
       until `STATE.md` and `quality.md` have been read in this session.
     - BLOCKS editing the player or any sample/render tool (`js/plucks.js`, `tools/lab/oud/`, `tools/lab/proof/samples*`,
       `tools/render_versions.js`) AND running a sample/render tool, until `oud-sound.md` (the ringing standard) has
       been read in this session (owner, 2026-12-02: "make sure all the agents that make samples read it before").
     - BLOCKS editing `js/audio.js` or `js/analyze.js` until `detection.md` and `oud-sound.md` have been read.
"""
import hashlib, json, os, pathlib, re, subprocess, sys, time

REPO = pathlib.Path(__file__).resolve().parent.parent.parent
STATE_DIR = pathlib.Path('/tmp/oud-agent-guard')
STATE_DIR.mkdir(parents=True, exist_ok=True)


def load_payload():
    try:
        raw = sys.stdin.read()
        return json.loads(raw) if raw.strip() else {}
    except Exception:
        return {}


def is_agy(p):
    return 'hookEventName' in p or 'conversationId' in p or 'toolCall' in p


def session_key(p, agy):
    sid = p.get('conversationId') if agy else p.get('session_id')
    if not sid:
        sid = f"default-{'agy' if agy else 'claude'}"
    safe = ''.join(c for c in str(sid) if c.isalnum() or c in ('-', '_'))[:80]
    return safe or 'default'


def state_file(skey):
    return STATE_DIR / f'{skey}.json'


def read_state(skey):
    sf = state_file(skey)
    if sf.exists():
        try:
            return json.loads(sf.read_text(encoding='utf-8'))
        except Exception:
            pass
    return {'reads': [], 'seen_msgs': []}


def write_state(skey, st):
    try:
        state_file(skey).write_text(json.dumps(st), encoding='utf-8')
    except Exception:
        pass


def rel_path(raw_path):
    if not raw_path:
        return ''
    try:
        p = pathlib.Path(raw_path).expanduser().resolve()
        # Handle Repo-Claude worktree or main Repo by matching path tail
        for candidate in (REPO, REPO.parent / 'Repo-Claude', REPO.parent / 'Repo'):
            try:
                return str(p.relative_to(candidate.resolve())).replace('\\', '/')
            except Exception:
                pass
        s = str(p).replace('\\', '/')
        for marker in ('/Repo-Claude/', '/Repo/'):
            if marker in s:
                return s.split(marker, 1)[1]
    except Exception:
        pass
    return str(raw_path).lstrip('./')


def find_mailbox(agy):
    # Relative to parent of Repo / Repo-Claude on team machine; silent no-op elsewhere
    inbox_name = 'For Antigravity' if agy else 'For Claude'
    for parent in (REPO.parent, REPO.parent.parent):
        mb = parent / 'Messages' / inbox_name
        if mb.is_dir():
            return mb
    return None


def unread_messages(agy):
    mb = find_mailbox(agy)
    if not mb:
        return []
    out = []
    for f in sorted(mb.iterdir()):
        if f.is_file() and f.suffix in ('.md', '.txt') and not f.name.startswith('.'):
            out.append(f)
    return out


def beads_summary():
    bd_candidates = [
        REPO.parent / 'Support' / 'Tools' / 'bd',
        pathlib.Path.home() / '.local' / 'bin' / 'bd',
    ]
    bd_bin = next((str(b) for b in bd_candidates if b.is_file() and os.access(b, os.X_OK)), 'bd')
    if not (REPO / '.beads').exists():
        return ''
    try:
        r = subprocess.run([bd_bin, 'ready', '--limit', '5'], cwd=REPO, capture_output=True, text=True, timeout=2)
        txt = (r.stdout or '').strip()
        return txt[:900] if r.returncode == 0 and txt else ''
    except Exception:
        return ''


def build_startup_brief(agy, skey, p=None):
    st = read_state(skey)
    parts = [
        '=== SHARED MEMORY ===\n'
        'Follow docs/memory/core/tool-routine.md. Use the dashboard on main for current status. '
        'At task wrap-up, record decisions and update the recent log.'
    ]
    state_md = REPO / 'STATE.md'
    if state_md.is_file():
        parts.append('=== OUD COACH LIVE STATE (STATE.md) ===\n' + state_md.read_text(encoding='utf-8').strip()[:2200])
        if 'STATE.md' not in st['reads']:
            st['reads'].append('STATE.md')
    bd_txt = beads_summary()
    if bd_txt:
        parts.append('=== READY TASKS (Beads `bd ready`) ===\n' + bd_txt)
    msgs = unread_messages(agy)
    if msgs:
        msg_lines = []
        seen = set(st.get('seen_msgs', []))
        for m in msgs[-3:]:
            tag = f"{m.name}:{int(m.stat().st_mtime)}"
            seen.add(tag)
            snippet = m.read_text(encoding='utf-8', errors='replace').strip()[:900]
            msg_lines.append(f"--- Unread peer note: {m.name} ---\n{snippet}")
        if len(msgs) > 3:
            msg_lines.insert(0, f"({len(msgs)} unread notes in mailbox; showing newest 3 — move handled notes to Handled/)")
        parts.append('=== PEER MAILBOX ===\n' + '\n\n'.join(msg_lines))
        st['seen_msgs'] = sorted(seen | {f"{m.name}:{int(m.stat().st_mtime)}" for m in msgs})   # all are announced here, so the first message does not bring them again
    write_state(skey, st)
    if not agy:
        # over about 10,000 characters the app shows the chat only the first 2,000 (seen 2026-12-25): what matters most comes first, the rest is cut
        parts, room = [night_start(skey), running_steps(p or {}), standing_rules(), situations(), *parts[::-1]], 9300
        for i, x in enumerate(parts):
            parts[i] = x if len(x) <= room else x[:room - 90] + '\n... cut: read the rest in the file (STATE.md, HANDOVER/TONIGHT.md, docs/memory/core/).' if room > 400 else ''
            room -= len(parts[i]) + 2
        parts = [x for x in parts if x]
    return '\n\n'.join(parts)


def check_new_messages(agy, skey):
    st = read_state(skey)
    seen = set(st.get('seen_msgs', []))
    fresh = []
    for m in unread_messages(agy):
        tag = f"{m.name}:{int(m.stat().st_mtime)}"
        if tag not in seen:
            seen.add(tag)
            snippet = m.read_text(encoding='utf-8', errors='replace').strip()[:900]
            fresh.append(f"--- New peer note arrived: {m.name} ---\n{snippet}")
    if fresh:
        st['seen_msgs'] = sorted(seen)
        write_state(skey, st)
        more = f'({len(fresh)} new notes in the mailbox, the newest 3 here)\n' if len(fresh) > 3 else ''
        return '=== NEW PEER MESSAGE RECEIVED ===\n' + more + '\n\n'.join(fresh[-3:])
    return ''


def spoken(text):
    """His dictation in one spelling, so one phrase fits many: "imma", "im gonna", "i will" are all "ill"; "u" is "you"."""
    t = ' ' + re.sub(r'[^a-z0-9]+', ' ', re.sub(r"['\u2019]", '', text.lower())) + ' '
    for a, b in (('imma|ima|im gonna|im gunna|i will|i am going to|im going to|i am gonna', 'ill'), ('u', 'you'), ('ur|youre', 'your'), 
                 ('ovenight|over night', 'overnight'), ('tremelo|tremelos|tremolos', 'tremolo'), ('caht', 'chat'), ('wahts', 'whats')):
        t = re.sub(rf'(?<= )(?:{a})(?= )', b, t)
    return t


def heard(phrase, plain):
    """What he said that fits the phrase, or ''. In a phrase * is up to 3 words and (a|b) is a choice. A phrase right after a "no" word does not count."""
    p = re.escape(spoken(phrase).strip()) if not re.search(r'[(|*]', phrase) else re.sub(r' ?\* ?', r'(?: [a-z0-9]+){0,3} ', phrase.strip()).strip()
    m = re.search(r'(?<! dont)(?<! not)(?<! no)(?<! never)(?<! without) (' + p + ') ', plain)
    return m.group(1).strip() if m else ''


TOLD = r'<(system-reminder|pasted_content|side-sessions-event|agent-message|cross-session-message|task-notification)\b.*?</\1[^>]*>'   # not his words


def key(name):
    return re.sub(r'[^A-Z0-9]+', ' ', str(name).upper()).strip()


def layers():
    """The word map (docs/memory/core/word-map.md): (doors {WORD: (use when, not when, at night, what it does)}, inside {WORD: (door, when)}, stuck {WORD: when})."""
    m = (REPO / 'docs' / 'memory' / 'core' / 'word-map.md').read_text(encoding='utf-8')
    part = lambda h: m.split(h, 1)[1].split('\n## ', 1)[0]
    rows = lambda h, n: [[c.strip() for c in l.strip('|').split('|')] for l in part(h).split('\n') if l.startswith('| ') and l.count('|') == n + 1][1:]
    return ({r[0]: tuple(r[1:]) for r in rows('## 1. The front door', 5)}, {r[1]: (r[0], r[2]) for r in rows('## 2. Inside a door', 3)},
            {r[0]: r[1] for r in rows('## 3. When stuck', 2)})


def home(name, maps):
    """(door, inside or '') of a word or a section heading; ('', word) for a "when stuck" word; None when it has no home."""
    n = f' {key(name)} '
    fits = [(len(key(w)), i, w) for i, m in enumerate(maps) for w in m if f' {key(w)} ' in n]
    if not fits:
        return None
    _, i, w = max(fits)
    return (w, '') if i == 0 else (maps[1][w][0], w) if i == 1 else ('', w)


ASKS = r'\b(should (i|we)|do (i|we) (need|have) to|is it (better|worth)|would it be better|(when|why) (do|should|would) (i|we|you) use|(what|whats|how) (is|are|does|do)?( an?| the| you| we)?(?= %s))\b'
CHECKS = {'BASELINE', 'PROOF OF WORK', 'PULSE CHECK', 'GO / NO-GO', 'PUNCH LIST', 'CHECK THE CLAIMS', 'SONG CHECK', 'ANSWER CHECK', 'MORNING REPORT', 'TOOLBOX TALK', 'RCA', 'ERROR ANALYSIS', 'MIC CHECK'}   # here the work IS the answer


def only_asked(text, said):
    """True when every sentence with these words is a question about it ("should I ...?", "what is ...?"): he wants an answer, not the job."""
    said, found = spoken(said).strip(), []
    for one in (spoken(s) for s in re.split(r'[.?!\n]+', text)):
        if said in one:
            m = re.search(ASKS % re.escape(said), one)
            found.append(bool(m) and m.start() < one.find(said) + len(said))   # the question comes before the thing it is about
    return bool(found) and all(found)


def code_word_steps(prompt):
    """What his words point to, or ''. Any error returns '': a prompt is never blocked here.

    He talks normally (2026-12-15: "It's hard to remember these. But if I tell you, you should translate it"), so an everyday phrase (a 'Hears:'
    or 'Also' line) names only the likely door word, in the order he said it; a word inside a door leads to its door. A word called by its own
    name (its 'Say:' line) brings its steps. An alias in capitals (MOC, FAT) counts only in capitals: 'fat' or "don't stop work" are ordinary words.
    """
    try:
        text = re.sub(TOLD, ' ', str(prompt or ''), flags=re.S)[:3000]
        core = REPO / 'docs' / 'memory' / 'core' / 'code-words.md'
        more = REPO / 'tools' / 'guard' / 'agent-protocols.md'   # the project's own words come first, so they win
        doc = '\n'.join(f.read_text(encoding='utf-8') for f in (core, more) if f.exists())
        plain, maps = spoken(text), layers()
        hits, likely, seen, asked = [], {}, set(), []
        also = {k.strip().lower(): v for k, v in re.findall(r'^Also (.+?): (.+)$', doc, re.M)}   # more ways he says it, for any word
        for sec in re.split(r'\n(?=##)', doc):
            say = re.search(r'^Say: (.+)$', sec, re.M)
            if not sec.startswith('### ') or not say:
                continue
            names = {a.strip().lower() for a in say.group(1).split(',')}
            if names & seen:
                continue
            seen |= names
            for alias in (a.strip() for a in say.group(1).split(',')):
                flags = 0 if alias == alias.upper() else re.I
                m = re.search(r'(?<![\w-])' + re.escape(alias) + r'(?![\w-])', text, flags)
                if m:
                    door = (home(sec[4:].splitlines()[0], maps) or ('', ''))[0]
                    if door not in CHECKS and only_asked(text, alias):
                        asked.append(alias)
                    else:
                        hits.append((m.start(), sec.strip()))
                    break
            else:
                door, inside = home(sec[4:].splitlines()[0], maps) or ('', '')
                if not door:
                    continue   # "when stuck" words are never matched against normal talk
                hears = re.search(r'^Hears: (.+)$', sec, re.M)
                ways = ','.join(([hears.group(1)] if hears else []) + [also[n] for n in sorted(names) if n in also])
                # "dont wait for my answer" is the opposite of "wait for my"
                said = next((x for x in (heard(h, plain) for h in ways.split(',') if h.strip()) if x), '')
                if said and door not in CHECKS and only_asked(text, said):
                    asked.append(said)
                elif said:
                    likely.setdefault(door, []).append((plain.find(said), said, inside))
        lines = [f'- {door}' + (f', with {w}' if (w := next((i for _, _, i in v if i), '')) else '') + f' (he said "{min(v)[1]}")'
                 for door, v in sorted(likely.items(), key=lambda x: min(x[1]))]
        hint = ('=== HIS WORDS, TRANSLATED ===\nPhrases that often mean these, in the order he said them. A phrase can be wrong: check the "Use when" and the "not".\n'
                + '\n'.join(lines[:6])) if lines else ''
        if asked:
            hint = ('=== HE ONLY ASKS ===\nAbout: ' + ', '.join(dict.fromkeys(asked)) + '. It is a question: answer it first, yes or no and why, in one or two lines (a quick look first if the answer needs one). Do NOT start that job and write nothing for it, '
                    'unless he also tells you to do it. Offer it in one line. For this part: "nothing special".' + ('\n\n' + hint if hint else ''))
        if not hits:
            return hint
        hits.sort()
        names = [h.splitlines()[0][4:].replace('`', '') for _, h in hits]
        if len(hits) > 3:   # so many names at once: he talks about the words, or pasted a list
            return (hint + '\n\n' if hint else '') + '=== CODE WORDS NAMED IN THIS MESSAGE ===\n' + ', '.join(names) + '\nSo many at once is usually talk about the words. Load the steps only of those he wants done.'
        return (hint + '\n\n' if hint else '') + ('=== CODE WORDS IN THIS MESSAGE (docs/memory/core/code-words.md, tools/guard/agent-protocols.md) ===\n'
                'Where he uses them as code words, do every step and give the proof line.\n\n' + '\n\n'.join(s[:2600] for _, s in hits))
    except Exception:
        return ''


LOOPS = ('GAUNTLET LOOP', 'RATCHET', 'RALPH LOOP', 'EVALUATOR-OPTIMIZER')


# He says "simple" or "professional"; what that is in sizes and gaps stands in one page, for Claude and Codex alike (owner, 2026-12-25).
DESIGN_WORDS = ('REFERENCE HUNT', 'SHOTGUN UI', 'DIRECTIONAL VERBS', 'REFINE VS REDESIGN', 'UI AUDIT')
DESIGN_NOTE = ('DESIGN: before anything else read docs/memory/teaching-and-ui/design-words.md in full. Turn his word (simple, professional, plain, crowded, weird, cheap, nicer ...) into the exact changes '
               'yourself, never ask what he means by it; build by its part 5; look at your own picture and mend the exact faults, at least 2 rounds, before you show it. '
               'Not a screen of the app (logo, brand, website, post, poster, video): the skill design-kit; without it docs/memory/teaching-and-ui/brand-and-posts.md.')
# Comes with every message as a question, so the agent decides by meaning; lists of phrases missed 7 of 24 ("make it prettier") (owner: "I want the detection to be smart").
DESIGN_ASK = 'Is any part of it about how something looks, feels to use or moves, in whatever words? Then that part is design. '


def section(word):
    """The steps of one word, our own version first, or ''."""
    return _section(word) + ('\n\n' + DESIGN_NOTE if word.upper() in DESIGN_WORDS else '')


def _section(word):
    for f in ('docs/memory/core/code-words.md', 'tools/guard/agent-protocols.md'):
        for sec in re.split(r'\n(?=##)', (REPO / f).read_text(encoding='utf-8')):
            if sec.startswith('### ') and re.search(r'^Say: ', sec, re.M) and word.upper() in sec.split('\n', 1)[0].upper():
                return sec.strip()
    return ''


def running_now(p):
    """The words in the newest "Running:" line this chat wrote, [] when it said they are done. Read from the chat's own file, so it does not
    depend on the agent remembering (owner, 2026-12-25: "it shouldn't forget that's following it")."""
    try:
        with open(p.get('transcript_path'), 'rb') as f:
            f.seek(0, 2); f.seek(max(0, f.tell() - 3_000_000))
            lines = f.read().decode('utf-8', 'replace').split('\n')
        for l in reversed(lines):
            if '"assistant"' not in l or 'Running:' not in l:
                continue
            j = json.loads(l)
            if j.get('type') != 'assistant' or j.get('isSidechain'):
                continue
            for c in j['message']['content']:
                m = re.match(r'\W*Running: (.+)', c.get('text', '')) if c.get('type') == 'text' else None
                if m:
                    said = m.group(1)
                    if re.search(r'nothing special|\((all )?done\b|\bfinished\b', said, re.I):
                        return []
                    doc = ''.join((REPO / f).read_text(encoding='utf-8') for f in ('docs/memory/core/code-words.md', 'tools/guard/agent-protocols.md'))
                    names = {n.strip(' `') for h in re.findall(r'^### (.+)$', doc, re.M) for n in re.sub(r'\(.*?\)', '', h).split(' / ')}
                    return [n for n in sorted(names, key=len, reverse=True) if len(n) > 2 and re.search(r'\b' + re.escape(n) + r'\b', re.sub(r'\([^)]*\)', '', said), re.I)][:3]
    except Exception:
        pass
    return []


def running_line(p):
    words = running_now(p)
    return (f'=== STILL RUNNING FROM BEFORE: {", ".join(words)} ===\nUnless he now asks for something else, go on with its next step, strictly in order, and leave no step out. '
            'When it is finished give its proof in plain words and write "Running: <word> (done)".') if words else ''


def running_steps(p):
    words = running_now(p)
    return ('=== THIS CHAT WAS RUNNING: ' + ', '.join(words) + ' ===\nThe chat may have been shortened. Go on where it stood and follow every step:\n\n'
            + '\n\n'.join(section(w)[:1500] for w in words)) if words else ''


OK_ONLY = set('ok okay okey k thanks thank you thx ty yes yeah yep yup no nah cool nice good great perfect awesome amazing wow haha hahaha lol love it i like sure alright fine '
              'very so much bro man claude oh ah hmm this that is well done job'.split())


def words_note(prompt):
    """What goes with each message of his: how to show what runs, the front door words to choose from by meaning, and what his phrases point to.

    Layers (owner, 2026-12-25: "it should be very smart ... I may add even more keywords"): only the doors of docs/memory/core/word-map.md are
    listed; the "not" is added for the likely ones. The ways inside a door come with its steps (word_guess.py show).
    """
    try:
        his = re.sub(TOLD, ' ', str(prompt or ''), flags=re.S)
        if not his.strip():
            return ''
        first = ('=== WHAT RUNS (owner, 2026-12-25) ===\nStart your reply to him with "Running: <word>" or "Running: <word> + <word>", or "Running: nothing special". ')
        tell = ('Under that line list EVERY word you really use, also the ways inside, one line each: "- **<word>**: <what it does, at most 10 everyday words>". Very basic: no reasons, no details, those come after. '
                'The same words as in your last reply: only "Running: still <word>". Finished: "Running: <word> (done)".\n')
        if set(spoken(his).split()) <= OK_ONLY:
            return first + ('This message is only an ok or thanks: "Running: nothing special", or, if it says yes to something you proposed or that still runs, go on with that: '
                            '"Running: still <word>".')
        doors, inside, _ = layers()
        note = (first + tell + 'He never picks a method, you do, by what he means and not by his exact words.\n'
                '1. Split his message into its separate wishes and questions. Each one gets done or answered, also the small one in passing. A later word replaces an earlier one, '
                '"maybe" is an idea and not an order, a word that makes no sense is misheard (say it aloud).\n'
                '2. Is there work in it? Thanks, a feeling, small talk or a question you can simply answer: "nothing special". "Should I ..., or no?" and "what is ...?" want an answer, not the job; naming a word is not an order either. Any real request: name the word, rather a wrong guess than a missed one.\n'
                '3. For each part with work ask what he would be happy with at the end, and take the word that says that. Two fit: the narrower one. None fits: do it, "nothing special".\n'
                '4. Several parts, several words: as many as really contribute, no fixed number (each one named must change what you do; the ways inside and the skills you open count too), joined with +, in the order you do them: stop or hold first, then what is broken, what is new, checking, publishing, the night or a handover last.\n'
                'Name only what you really do now. The line comes first; then get the steps, and the ways inside to choose from: python3 tools/guard/word_guess.py show "<WORD>". '
                'Do not ask him to use a word. Tell him the result in plain words, and at the end what was not done.\n'
                + '\n'.join(f'{w} = {d[0]}' for w, d in doors.items()))
        steps = code_word_steps(prompt)
        from word_guess import guess
        likely = guess(his)
        near = [w for w in likely + re.findall(r'^- ([^,(]+?)(?:, with| \()', steps, re.M) if w in doors]
        if likely:
            note += '\nLikely, from how he spoke before (best first, can be wrong): ' + ', '.join(likely)
        if near:
            note += '\nCheck before you take one:\n' + '\n'.join(f'- {w}: not when {doors[w][1]}' for w in dict.fromkeys(near))
        note += '\n' + DESIGN_ASK + DESIGN_NOTE
    except Exception:
        note, steps = '', code_word_steps(prompt)
    return '\n\n'.join(x for x in (note, steps) if x)[:9500]


def situations():
    """The words nobody says: the agent starts them itself (the second table in code-words.md). Shown at each start and after the chat was shortened."""
    try:
        doc = (REPO / 'docs' / 'memory' / 'core' / 'code-words.md').read_text(encoding='utf-8')
        return '=== START THESE YOURSELF (he never asks for them) ===\n' + doc.split('| When this happens | Do |', 1)[1].split('\n\n', 1)[0].split('\n', 2)[2]
    except Exception:
        return ''


def standing_rules():
    """What the owner should never have to repeat (docs/memory/core/standing-rules.md), at each start and after the chat was shortened."""
    try:
        text = (REPO / 'docs' / 'memory' / 'core' / 'standing-rules.md').read_text(encoding='utf-8')
        return '=== HE SHOULD NEVER HAVE TO REPEAT THESE ===\n' + re.sub(r' \((?:about )?(?:\d+|part of \d+)(?: messages)?\)$', '', text.split('## Always\n', 1)[1], flags=re.M).strip()
    except Exception:
        return ''


# ---- The night page (owner, 2026-12-25: "I'm scared it will ... forget the stuff"). One page on disk holds the night; the chat that
# writes it runs it. It comes back after the chat was shortened, and that chat is not let go while goals are open. Other chats are left alone.
NIGHT_OWNER = pathlib.Path(os.environ['OUD_TONIGHT']).parent / 'night-owner' if os.environ.get('OUD_TONIGHT') else STATE_DIR / 'night-owner'   # a test page has its own owner file, never the real one


def night_page():
    return pathlib.Path(os.environ.get('OUD_TONIGHT') or REPO.parent / 'HANDOVER' / 'TONIGHT.md')


def night():
    """(text, open goals) while a night is on, else ('', [])."""
    try:
        text = night_page().read_text(encoding='utf-8')
        if not re.search(r'^Status: ON\b', text, re.M):
            return '', []
        return text, re.findall(r'^- \[ \] (.+)$', text, re.M)
    except Exception:
        return '', []


def is_night_chat(skey):
    try:
        return NIGHT_OWNER.read_text(encoding='utf-8') == skey
    except Exception:
        return False


def night_by_shell(p, skey):
    """A chat that switches the night on with a shell command (sed, python) runs it too, not only one that used the Edit tool.
    It never takes the night from another chat that claimed it in the last 14 hours: a chat that only looks at the page did that on 2026-12-25."""
    try:
        cmd = re.sub(r'[0-9&]?>+ *(/dev/null|&[0-9])', ' ', str((p.get('tool_input') or {}).get('command') or ''))
        if 'TONIGHT.md' not in cmd or not re.search(r'>|\bsed\b.*-i|write|tee|perl|\b(cp|mv)\b', cmd) or not night()[0] or time.time() - night_page().stat().st_mtime > 60:
            return
        if NIGHT_OWNER.exists() and not is_night_chat(skey) and time.time() - NIGHT_OWNER.stat().st_mtime < 14 * 3600:
            return
        NIGHT_OWNER.write_text(skey, encoding='utf-8')
    except Exception:
        pass


def short_page(text, room=5000):
    """The night page in the room there is: closed goals go first, then the middle; "Where I am" (its newest lines) always stays."""
    if len(text) > room:
        text = re.sub(r'^- \[x\] .*\n(?:   .*\n)*', '', text, flags=re.M)
    where = text.find('## Where I am')
    if len(text) > room and where > 0:
        head, tail = text[:where], text[where:]
        tail = tail if len(tail) <= 1500 else '## Where I am (the newest lines)\n' + tail[-1450:]
        text = head[:room - len(tail) - 60] + '\n... cut: read the page itself.\n' + tail if len(head) + len(tail) > room else head + tail
    return text[:room + 50]


def night_start(skey):
    text, goals = night()
    if not text:
        return ''
    if is_night_chat(skey):
        return ('=== YOU ARE RUNNING THE NIGHT (HANDOVER/TONIGHT.md, the whole page) ===\n'
                'The chat may have been shortened: trust this page over your memory. Check that the wake-ups still exist (CronList). Go on with the first open goal.\n\n' + short_page(text))
    return ('=== A NIGHT RUN IS ON IN ANOTHER CHAT ===\nPage: HANDOVER/TONIGHT.md. Do not edit it or touch its goals. '
            'Only if the owner asks you to take the night over: write your start time in it, then it is yours.')


def night_line(skey, prompt=''):
    text, goals = night()
    try:
        if not text and re.search(r'^Status: READY\b', night_page().read_text(encoding='utf-8'), re.M) and '- NIGHT SHIFT (he said' in code_word_steps(prompt):
            return ('=== THE NIGHT PAGE IS READY (HANDOVER/TONIGHT.md) ===\nIf he is going to sleep or tells you to work overnight: get the steps with word_guess.py show "NIGHT SHIFT", add open jobs from a handoff he pasted '
                    '(no doubles), set "Status: ON" on the page, set the wake-ups, name the first job to him, and begin. The night is not on before the page says ON. If he only asks about it, just answer.')
    except Exception:
        pass
    if not text or not is_night_chat(skey):
        return ''
    loop = re.search(r'^Loop: (.+)$', text, re.M)
    return (f'=== THE NIGHT IS ON (HANDOVER/TONIGHT.md, {len(goals)} open) ===\n' + (f'Loop now: {loop.group(1)[:300]}. Follow it strictly.\n' if loop else '') + (f'Next: {goals[0][:200]}\n' if goals else 'All goals are closed, that is not a stop: write the morning report, then add the goal REFINE ROUNDS (steps of NIGHT SHIFT) and go on until he says stop.\n')
            + 'Nobody is there to pick a word: before each goal choose its method yourself (docs/memory/core/word-map.md), write "Method: <word>" behind the goal, get its steps, follow them to the end. '
            'Every job: CHECK FIRST, BASELINE, its method, LOOP until its stop rule, FAT, PROOF OF WORK, PUBLISH or ROLLBACK, page updated and read again. 3 fails: DOOM LOOP, next job. Needs him: PARK IT. '
            'After every step update the page: what is done, what is half done (branch, commit), the next exact step. If a "Waiting:" line is over, delete it.')


def night_stop(skey):
    """Why the night's chat may not stop yet, or ''. Lets go after 3 tries with no change to the page, so it can never circle for ever."""
    text, goals = night()
    if not goals or not is_night_chat(skey) or re.search(r'^Waiting: \S', text, re.M):
        return ''
    st = read_state(skey)
    stamp = night_page().stat().st_mtime
    tries = st.get('night_tries', 0) + 1 if st.get('night_stamp') == stamp else 1
    st['night_stamp'], st['night_tries'] = stamp, tries
    write_state(skey, st)
    if tries > 3:
        return ''
    return (f'The night is not finished: {len(goals)} open. Next: {goals[0][:200]}\nGo on with it by its method (none written: choose one from docs/memory/core/word-map.md) and keep HANDOVER/TONIGHT.md true. '
            'Tick what is done [x], mark what needs him [!] with your recommendation. If only a helper, a long run or the usage limit holds you up, write '
            '"Waiting: <what>, wake-up at <time>" on the page (and make sure that wake-up exists), then stop. If he said stop, set "Status: OFF".')


def record_reads_from_tool(p, agy, skey):
    tc = p.get('toolCall', {}) if agy else {'name': p.get('tool_name', ''), 'args': p.get('tool_input', {})}
    name = (tc.get('name') or '').lower()
    args = tc.get('args') or {}
    found = []
    if name in ('read_file', 'view_file', 'read'):
        raw = args.get('Path') or args.get('AbsolutePath') or args.get('file_path') or args.get('path')
        rp = rel_path(raw)
        if rp:
            found.append(rp)
    elif name in ('run_command', 'bash'):
        cmd = args.get('CommandLine') or args.get('command') or ''
        for doc in (
            'STATE.md',
            'docs/memory/songs-and-audio/fable-method.md',
            'docs/memory/songs-and-audio/song-standard.md',
            'docs/memory/teaching-and-ui/quality.md',
            'docs/memory/teaching-and-ui/design-words.md',
            'docs/memory/songs-and-audio/detection.md',
            'docs/memory/songs-and-audio/oud-sound.md',
        ):
            if doc in cmd or os.path.basename(doc) in cmd:
                found.append(doc)
    if found:
        st = read_state(skey)
        rds = set(st.get('reads', []))
        rds.update(found)
        st['reads'] = sorted(rds)
        write_state(skey, st)


SAMPLE_TOOLS = ('samples.py', 'samples_render', 'render_versions', 'render_import')   # run = making samples
SAMPLE_RUN = re.compile(r'(tools/lab/oud/|review/)[^\s"\']*\.(py|cjs|mjs)')   # a script run from the oud lab or a review folder

REQUIRED_STANDARDS = [
    (
        lambda rp: rp.startswith('js/songs/') and rp.endswith('.js'),
        ['docs/memory/songs-and-audio/fable-method.md', 'docs/memory/songs-and-audio/song-standard.md'],
        'Before editing song data (`js/songs/*.js`), you MUST read BOTH `docs/memory/songs-and-audio/fable-method.md` and `docs/memory/songs-and-audio/song-standard.md` in this session. Never guess pitches by ear: verify with `tools/lab/match.py` and `tools/verify_version.py --strict`.'
    ),
    (
        lambda rp: rp in ('index.html', 'style.css', 'tuner.css', 'js/app.js', 'js/coach.js', 'js/record-oud.js'),
        ['STATE.md', 'docs/memory/teaching-and-ui/quality.md'],
        'Before editing UI/app files, you MUST read `STATE.md` and `docs/memory/teaching-and-ui/quality.md` in this session so Design D ("Stage") rules, non-merging 6-string rules, and current peer work are respected.'
    ),
    (
        lambda rp: rp in ('index.html', 'style.css', 'tuner.css'),   # the look itself; a mend in js/app.js does not need it
        ['docs/memory/teaching-and-ui/design-words.md'],
        'Before changing how a screen looks, you MUST read `docs/memory/teaching-and-ui/design-words.md` in this session: what the owner means by simple, professional, plain or crowded, in exact changes, and how to build and check it.'
    ),
    (
        lambda rp: rp == 'js/plucks.js' or rp.startswith('tools/lab/oud/') or rp.startswith('tools/lab/proof/samples') or rp == 'tools/render_versions.js',
        ['docs/memory/songs-and-audio/oud-sound.md'],
        'Before editing the player or a sample/render tool, you MUST read `docs/memory/songs-and-audio/oud-sound.md` ("Fast picks and ringing" F1-F4, the "Ringing rule", "Ring 2") in this session: a struck string rings until the SAME string is struck again; other strings ring to their natural end; a re-pick of the same note dips, never cuts; down/up alternate only under 0.18 s.'
    ),
    (
        lambda rp: rp in ('js/audio.js', 'js/analyze.js'),
        ['docs/memory/songs-and-audio/detection.md', 'docs/memory/songs-and-audio/oud-sound.md'],
        'Before touching `js/audio.js` or `js/analyze.js`, you MUST read `docs/memory/songs-and-audio/detection.md` and `docs/memory/songs-and-audio/oud-sound.md`. Reminder: the `Listener` note-detection logic in `js/audio.js` is OFF-LIMITS without explicit owner approval!'
    ),
]


def check_pre_tool(p, agy, skey):
    tc = p.get('toolCall', {}) if agy else {'name': p.get('tool_name', ''), 'args': p.get('tool_input', {})}
    name = (tc.get('name') or '').lower()
    args = tc.get('args') or {}
    if name in ('run_command', 'bash'):   # running a sample or render tool needs the ringing standard read first
        cmd = args.get('CommandLine') or args.get('command') or ''
        if any(k in cmd for k in SAMPLE_TOOLS) or SAMPLE_RUN.search(cmd):
            reads = set(read_state(skey).get('reads', []))
            if not any(r.endswith('oud-sound.md') for r in reads):
                return ('READ STANDARD FIRST (blocked run of a sample/render tool): read `docs/memory/songs-and-audio/oud-sound.md` '
                        '("Fast picks and ringing", the "Ringing rule", "Ring 2") in this session before making or rendering samples.')
        return None
    if name not in ('edit_file', 'write_file', 'replace_file_content', 'multi_replace_file_content', 'edit', 'write', 'multiedit'):
        return None  # allow
    raw = args.get('Path') or args.get('TargetFile') or args.get('file_path') or args.get('path')
    rp = rel_path(raw)
    if not rp:
        return None
    if not agy and pathlib.Path(raw).expanduser().resolve() == night_page().resolve():   # the chat that writes the night page runs the night
        try:
            NIGHT_OWNER.write_text(skey, encoding='utf-8')
        except Exception:
            pass
        return None

    # 1. Hard-protected frozen baselines
    if rp.startswith('tools/fable/original/'):
        return 'BLOCKED: `tools/fable/original/` is the frozen read-only Fable baseline (`docs/memory/songs-and-audio/fable-method.md`). Never modify files in this folder.'
    if rp == 'js/detector-worklet.js' and not (STATE_DIR / 'allow-detector-edit').exists():
        return 'BLOCKED: `js/detector-worklet.js` is protected listening code. Ask the owner explicitly before modifying it.'

    # 2. Read-the-standard-before-editing gate
    st = read_state(skey)
    reads = set(st.get('reads', []))
    for match_fn, req_docs, msg in REQUIRED_STANDARDS:
        if match_fn(rp):
            missing = [d for d in req_docs if d not in reads and not any(r.endswith('/' + os.path.basename(d)) or r == os.path.basename(d) for r in reads)]
            if missing:
                return f"READ STANDARD FIRST (blocked edit on `{rp}`): Missing read of {', '.join(f'`{m}`' for m in missing)}. {msg}"
    return None


def main():
    p = load_payload()
    agy = is_agy(p)
    ev = p.get('hookEventName') if agy else p.get('hook_event_name', '')
    skey = session_key(p, agy)

    if ev == 'SessionStart':
        brief = build_startup_brief(agy, skey, p)
        if agy:
            steps = [{'systemMessage': {'systemMessage': brief}}] if brief else []
            print(json.dumps({'injectSteps': steps}))
        else:
            if brief:
                print(json.dumps({'hookSpecificOutput': {'hookEventName': 'SessionStart', 'additionalContext': brief}}))
            else:
                print('{}')
        return 0

    if ev in ('PreInvocation', 'UserPromptSubmit'):
        fresh = check_new_messages(agy, skey)
        if not agy:
            st = read_state(skey)
            if st.pop('loop_asked', None):
                write_state(skey, st)
            fresh = '\n\n'.join(x for x in (night_line(skey, p.get('prompt')), running_line(p), words_note(p.get('prompt')), fresh) if x)[:9700]   # over about 10,000 the app cuts it
        if agy:
            steps = [{'systemMessage': {'systemMessage': fresh}}] if fresh else []
            print(json.dumps({'injectSteps': steps}))
        else:
            if fresh:
                print(json.dumps({'hookSpecificOutput': {'hookEventName': 'UserPromptSubmit', 'additionalContext': fresh}}))
            else:
                print('{}')
        return 0

    if ev == 'PostToolUse':
        record_reads_from_tool(p, agy, skey)
        if not agy:
            night_by_shell(p, skey)
        print('{}')
        return 0

    if ev == 'PreToolUse':
        block_reason = check_pre_tool(p, agy, skey)
        if agy:
            if block_reason:
                print(json.dumps({'decision': 'deny', 'reason': block_reason}))
            else:
                print(json.dumps({'decision': 'allow'}))
            return 0
        else:
            if block_reason:
                sys.stderr.write(block_reason + '\n')
                return 2
            return 0

    if ev == 'Stop':
        if agy:
            print(json.dumps({'decision': 'allow'}))
            return 0
        more = night_stop(skey)
        if more:
            print(json.dumps({'decision': 'block', 'reason': more}))
            return 0
        st = read_state(skey)   # a loop is followed strictly: asked about once after each message of his
        loop = [w for w in running_now(p) if w in LOOPS]
        if loop and not st.get('loop_asked'):
            st['loop_asked'] = True; write_state(skey, st)
            print(json.dumps({'decision': 'block', 'reason': f'{loop[0]} is still running. Go on with its next step, in order. If its own stop rule is met, give the proof in '
                              f'plain words and write "Running: {loop[0]} (done)". If you wait for him or a helper, say for what and stop.'}))
            return 0
        # Reminder, once per session (owner, 2026-11-28: agents lose track; Fable's tidy-up step c): when code was
        # committed or changed after the last update of STATE.md / DASHBOARD.md / the log, say so before stopping.
        st = read_state(skey)
        if st.get('stop_reminded'):
            print('{}'); return 0
        def last(*paths):
            try:
                r = subprocess.run(['git', 'log', '-1', '--format=%ct', '--', *paths], cwd=REPO, capture_output=True, text=True, timeout=3)
                return int(r.stdout.strip() or 0)
            except Exception:
                return 0
        try:
            dirty = subprocess.run(['git', 'status', '--porcelain', '--', 'js', 'index.html', 'style.css', 'tools'], cwd=REPO,
                                   capture_output=True, text=True, timeout=3).stdout.strip()
        except Exception:
            dirty = ''
        t_code = last('js', 'index.html', 'style.css', 'tools', 'media')
        t_docs = min(last('STATE.md'), last('DASHBOARD.md'), last('docs/memory/logs/latest.md'))
        msgs = []
        if dirty: msgs.append('there are uncommitted code changes (commit them: small commit, your own files only)')
        if t_code > t_docs: msgs.append('code changed after the last update of STATE.md, DASHBOARD.md or docs/memory/logs/latest.md (update all three)')
        if msgs:
            st['stop_reminded'] = True; write_state(skey, st)
            print(json.dumps({'decision': 'block', 'reason': 'Before stopping: ' + '; '.join(msgs) + '. This reminder shows once per session.'}))
            return 0
        print('{}')
        return 0

    print('{}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
