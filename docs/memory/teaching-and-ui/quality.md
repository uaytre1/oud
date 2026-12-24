---
authority: rule
status: live
---
# Quality standard: what "done" means, and how the app should feel

The owner (2026-11-26): the quality needs to be perfect; the app must be easy to pick up, smooth to use, and
something a person would actually come back to every day. This page is the bar for every agent and every change.

## Who we build for
A beginner holding an oud, reading a phone propped in front of him, often with no free hand. He judges by ear.
He may share the app with friends who have never seen it. Assume no patience for reading and no teacher.

## A change is done only when all of these are true
1. **It does what the owner asked, in his words.** Quote his sentence in the log entry.
2. **Tested, and the test is named.** The regression set (`docs/memory/songs-and-audio/song-standard.md`) passes 3 times each on a quiet
   machine; anything visual was looked at as a phone-size screenshot in light and dark; anything about listening
   was run on at least one of the owner's own recordings (`docs/memory/songs-and-audio/detection.md`).
3. **Nothing else got worse.** Run the whole regression set, not only the test for your change. (On 2026-11-25 a
   listening change was shipped that the suite did not cover; it cost a day.)
4. **Said plainly**: what was tested, what was not, what is a guess. Never "should work".
5. **Logged** (`docs/memory/logs/latest.md`), with "Next:".
If one of these cannot be met, say so and do not release.

## The design standard (look A "ebony, spruce, brass and pearl"; rewritten to the live tokens 2026-12-13, review V18; the owner 2026-12-06: "The design needs to have a standard", "like an iPhone app")
Every size, colour, corner and duration is a token in style.css (`:root` and the DESIGN_STANDARD block); `tools/lint_css.py`
fails on a raw one (sizes, corners, colours, weights, durations). A new screen uses these; a value not in this list needs a reason.
| Thing | Token / value |
|---|---|
| Large title (the tab screens: Today, Songs, Practice) | 34 px (`--t-large`), weight 650 |
| Title in a top bar | 17 px (`--t-row`), 650; back left, one tool right, nothing else |
| Card title / row title | 24 px (`--t-title`) / 20 px (`--t-card`) or 17 px, 650 |
| Body / secondary line / caption | 16 px (`--t-body`) / 15 px (`--t-sub`), muted / 13 px (`--t-cap`); 11 px (`--t-mini`) only for the tab bar's labels |
| Section label ("Up next", "Hands", "Your oud") | 15 px, 600, muted (spruce-2), sentence case, 24 px above (8 above the first), 10 below |
| Display (big note, numbers) | 44 / 64 / 72 / 96 px; Arabic in Amiri (big) and Noto Naskh Arabic (small) |
| Weights | 500 (text), 600 (labels), 650 (titles, buttons); nothing else |
| Corners | card 20 px (`--r-card`); tile or inner box 12 px (`--r-tile`); chips and buttons fully round (`--r-pill`); dots `--r-round` |
| Main button | 54 px high (`--btn-h`), 17 px / 650 label, fully round, brass; ONE per screen; on tool screens at the foot |
| Small button / link / any target | 44 px at least (`--btn-h-sm`) |
| Side margin / between sections / inside a card | 16 px / 24 px / 16-18 px |
| Surfaces | ebony page `--bg` #0f0c0a; walnut group `--card` #1d1712; walnut-2 control `--card2` #2a2119; a hairline `--line` only between rows of one group, never a frame round a card |
| Text | spruce `--text` #ede3d0 (15:1), spruce-2 `--muted` #a99c87 (7:1), spruce-3 `--faint` #988b77 (5.8:1); every text token >= 4.5:1 on every surface |
| Brass | `--gold` #d9ae62, ink on it `--on-gold` #1a1208 (9:1) |
| Pearl | `--pearl-2` #d6ebe4 (and its sheen / glow) |
| Verdicts | right `--ok` #8fd3a3, almost `--warn` #f0a640, wrong `--bad` #e06b55 |

### The three rules (review V1-V3, 2026-12-13: lint cannot see these, every value was a legal token used for the wrong job)
1. **Selected** has one look: a choice (segment, chip, version card, line tile) is walnut-2 with spruce text and a 1.5 px
   pearl ring (`inset 0 0 0 1.5px var(--pearl-2)`); a tab (the lesson's and the risha trainer's modes) is a 2 px pearl
   underline. Only the bottom tab bar's selected tab is brass. Never a solid pearl or brass block for "selected". It also
   says so: `aria-pressed` (kept in step with `.on` by app.js PRESSED) or `aria-current`.
2. **Brass** means "act": only the one main button of the screen and the tab bar. Never an icon, a link, a chevron, a
   label, a tag, a verdict or a ring. Icons and chevrons are muted; text links are spruce with a muted underline.
   Pearl means "now" (the current note, the finger dot, the string to tune now, the current step).
3. **Verdicts** are green / amber / red and always carry a mark (✓, ✕, or the word). A note that was not heard is not
   wrong: it is dashed and muted, never red. A wrong mark must mean he really played a wrong note.
Checks: `tools/lab/ui-tests/shellfix-visual.cjs` (V1 selected looks, V2 brass ink per screen, V4 one 54 px main button,
V9 labels), `design-system.cjs` (contrast and the tab bar), `tools/lint_css.py` (tokens).

### Motion standard (2026-12-13, MOTION_2; the owner: "every button you press, there is a bad animation ... Animations need to be clean and professional. They should be subtle")
Motion is for what carries meaning; ordinary menu work is calm. Every duration and curve is a token in style.css
(`--m-*`, `--e-*`, the table under `:root`); `tools/lint_css.py` fails on a raw one. Tests: `tools/lab/ui-tests/motion-system.cjs`
(every rule below, measured), `motion-dip.cjs` (screen changes frame by frame), `motion-shots.cjs` (film strips).
| Thing | Motion |
|---|---|
| Rows, list items, menus, tabs, segmented controls, chips, icon buttons, secondary buttons | a tint on press (the text colour at 8% over the control), at once; fades back in 160 ms. No scale, no movement |
| Cards and tiles (a whole card is the target) | the same tint and at most scale(.985), in 80 ms, back in 160 ms |
| The one brass button | a little darker (brightness .93) and scale(.98), in 80 ms, back in 160 ms. No lift, no bounce |
| Between tabs | nothing moves but the tab pill (200 ms, ease-out, no overshoot) |
| Push / Back | the new screen comes over the old one (the old stays drawn: no fade-out, no dark dip), from 10 px in its direction, opaque by 90 ms, settled at 180 ms |
| Sheets | rise in 260 ms on a damped spring (under 1% overshoot); the backdrop fades; close in 180 ms, ease-in |
| Toasts | fade with a 6 px drift, 180 ms in, 140 ms out; while he plays they just appear |
| Feedback while playing (note right, lane hit, tremolo stroke) | one short pluck (160 ms), scale 1.15 at most, never a loop |
| Meters, count-in, progress, the In time lane | linear, at the speed of the thing they show; these keep moving under Reduce Motion |
| Rewards | the result ring fills once (600 ms); the result card fades in (160 ms). No confetti, no burst |
**Music motion** (2026-12-14, the owner: "alive where the music is, quiet everywhere else"; `js/app.js` MUSIC_MOTION): only
while a phrase plays (Listen, the whole song, ▶ Hear it), never on menus or buttons. The note now playing glows (a pearl
glow rises at its onset and settles over `--m-slow`); the plucked string shakes from the finger to the body (2.4 px, damped,
dying away with the note, 0.12-0.45 s); the finger dot glides from the last place to the next (below); the playing note's risha arrow strikes once
(`--m-pluck`). Timing rule: every phase is computed in the player's own frame from the audio clock (the time heard = the
clock less the output delay, one frame ahead), never from a timer of its own. Reduce Motion: no shake, no slide, the note is
lit as a plain colour. Test: `tools/lab/ui-tests/music-motion.cjs` (glow, shake and arrival within 30 ms of the sound at 1x
and 0.6x; one dot at most; nothing left behind). These are the only motions while sound plays.
**The finger dot** (2026-12-24, the owner: "the animation of the moving dot isn't smooth ... isn't clean"; `js/glide.js` DOT_GLIDE): ONE dot
lives through the notes in Listen, Slowly and In time, in its own layer over the neck, moved by transform only on one sine curve: 0.2-0.42 s by
distance, less between quick notes, landing about 0.03 s before the sound. Slowly: it leaves when the note was right. In time: it shows the next
place right after a note. A line heard again (Start, Loop): it goes to the first place just before the first sound. Open string: the disc fades into the ring at the nut. The same place: it stays still. Never draw the dot anew.
**A new round of the In time loop** (same day: "it just goes too fast into the melody"; RUN_UP): the lane is empty first, then the first note
comes in from beyond the edge: whole beats, about 2.9 s, so 3.5-4.2 s from the end of the last note.
Never: motion while sound plays or the mic listens (no screen transition, no toast slide), an endless animation on a
screen he practises on, a bounce or overshoot on a press, anything with Reduce Motion on. iPhone shows :active only
with a touch listener on the page (js/app.js "navigation", PRESS_TOUCH).

## How the app should feel (check each screen against these)
- **One obvious next action.** Opening the app, a new user should know what to tap within 3 seconds.
- **Sound within 30 seconds** of first opening: tune or the first Listen. No setup wall.
- **Hands are busy.** While playing: big text, big targets (44 px or more), nothing to read longer than 6 words,
  nothing that needs a tap to continue unless he stopped.
- **Never stuck, never punished for the mic.** If the app is unsure, it waits or moves on; it does not say "wrong".
  A wrong mark must mean he really played a wrong note.
- **Same words everywhere**: Listen / Watch → Slowly → In time. Strings and fingers always "S3·F2" style
  ("S3·open" for an open string), under every note on every screen (owner, 2026-12-24: "S1, F1 ... many people don't know the note names").
  A new screen that draws a note uses `sfHTML(note)` from `js/notes.js`; looks in `style-sf.css`; never before the answer in an ear exercise. On by
  default, off in Settings. Do not hide it in a chip again: that happened on 2026-12-12 and was undone on 2026-12-24.
- **Every screen has a way back and a way forward.** No dead ends, no "coming soon".
- **It says why.** A tick, a star, a "try again": the rule is visible ("85% on time at 60 BPM").
- **Fast.** No screen takes more than 1 s to appear on his iPhone; no layout jumps while playing.

## Would a person keep using it? (the daily loop to protect)
Open → "Continue" on the path card → 10 minutes of small wins → a tick and a streak → tomorrow's step is waiting.
Anything that breaks this loop is a top-priority bug: a step that cannot be passed, a lesson that stalls, a result
he cannot understand, sound that is unpleasant, having to choose between many things before playing.
What still weakens the loop today (from `TODO.md`, sections C and D): the practising and result screens were never
reviewed as screens; the computed oud sound ("doesn't really sound like oud"); no first-run guidance beyond the
welcome sheet; results that vanish; small text and targets on the lesson screen; the home list of songs waiting for
recordings; emoji mixed with line icons.

## How to review the design (do this before changing it)
Tool: `tools/lab/shots.cjs` takes phone-size (390x664) screenshots of every screen, light and dark, including
practising and the result with a fake mic. First full review with it: 2026-11-27 (log entry of that day).
Design rules to check against: Claude on the team Mac has the **UI UX Pro Max** skill (MIT, from
github.com/nextlevelbuilder/ui-ux-pro-max-skill, commit 11ca2b3), installed at ~/.claude/skills/ui-ux-pro-max (not in
this repo: 3.4 MB of third-party data would also be served on the live site). Use its search
(`python3 scripts/search.py "<query>" --domain ux`) and its pre-delivery checklist (references/pro-rules.md in the skill). Its
results are advice; the owner and this standard win. Reinstall: clone that repo and copy its
`.claude/skills/ui-ux-pro-max` folder to ~/.claude/skills/ (no install script needed; its scripts are plain local Python).
Not used: shadcn/ui, Magic UI, Motion (they need React or a download; this app stays plain HTML/JS, offline-able).
1. Take phone-size screenshots of every screen in light and dark, including while practising and the results
   (use the fake-mic flow in `tools/run_test.js`). Put them side by side.
2. For each screen answer: what is the one action? what could be removed? what must be read with an oud in hand?
3. Fix the worst three, test, release, and ask the owner how it feels. Small steps; he is on a tight budget.
4. Do not redesign what he has said he likes (the calm home, the path, Slowly / In time). Ask before moving things.

## The next UI fixes, in order (exact, small, each testable by a screenshot)
1. **Lesson while practising** (done 2026-11-27): current note and "String · finger" enlarged while practising; hint
   line 16 px (hidden while practising); live messages single-line and ≤ 6 words; strip sits clear above Stop; neck
   pegs label unclipped.
2. **Result card** (done 2026-11-27): one big headline + stars, one concise tip, at most two action buttons, and
   "Hear my take" / "Send to Claude" folded into `⋯ More` so it fits a 390×664 screen without scrolling.
3. **Start button covers content** (done 2026-11-27): risha and tuner screens have 96 px bottom padding and clear spacing.
4. **Tap targets** (done 2026-11-27): version chips, "How" pills, stage/step numbers, and "Change ▾" all ≥ 44 px tall.
5. **Note chips row** (done 2026-11-27): smooth scrolling-edge fade on `#strip` and `.vchips`.
6. **First minute** (done 2026-11-27): dismissing the welcome sheet on first open goes straight to `#/path`.
7. **One icon style** (done, live 2026-11-27.5; owner on the screenshots: "it looks cleaner"): `js/icons.js`
   turns a leading emoji in any button label (🎤 ▶ ■ ⏹ ⏸ ↻ 🔁 🎚️ 📦 ↗) into a line icon like the home tiles, also for
   labels set later; the red Stop square is now the icon's colour (was `::first-letter`). Code that sets labels is unchanged.
9. **First minute, shorter** (live 2026-11-27.5): the welcome sheet is 3 short lines instead of 4 paragraphs (String 1 = the
   thinnest; Fingers 1-4 = index to pinky, 0 = open; No frets: slide until it sounds right).
10. **Record my oud in plain words** (live 2026-11-27.5; owner asked 2026-11-27 to make it easy for a friend with a 5-string
   oud): "First: tune string 5 to فا (low F)" with one button "Use فا for string 5", instead of "String 5 is currently
   صول, switch to فا قرار?" and a button full of note codes; string 6 choice reads "دو · low C / ري · low D".
8. **Home**: done 2026-11-26: the "Songs waiting for a recording" list is hidden. Keep home to: path card, daily
   practice, four practice tiles, drills, songs, My takes, Settings.
Do them one at a time; after each, screenshot light and dark at phone size and run the regression set.

## Design idea proposed 2026-11-27: "wood, ink and the rosette" (waits for the owner)
Owner: "it kind of looks like AI slop design ... clean, but you can do much better. Make it flow better. Have an idea
with the design ... while making it simple and easy to understand." Mockup (not the app):
`tools/lab/design/concept-wood-ink.html`, Home and Lesson, day and night. The idea, from the instrument itself:
- one mark and ornament: the oud's rosette (soundhole pattern); nothing else decorative;
- palette: parchment, ink, walnut wood, brass (day); dark wood and brass (night); green/red always with ✓/✗;
- type with character: a warm serif for headings (Fraunces), real Arabic for note names (Amiri for the big note,
  Noto Naskh Arabic for small ones: one font on every phone, instead of whatever the phone has);
- the path drawn as an oud neck with the 8 stages on it; Home = one "Today" hero with one Continue, then plain rows
  (no stack of boxed cards);
- Lesson: the note is the hero; Listen / Slowly / In time as a quiet underline tab; the line's notes as beads on a
  string (done ones green with the colour and the ring, the current one brass); Stop as an outline button.
UI UX Pro Max (2026-11-27) gave a generic "vibrant block" landing-page system first (rejected as off-fit); its narrower
searches gave the calm paper/ink style and Noto Naskh Arabic. If built: fonts self-hosted (offline), and the same rows
for all items now on Home (left hand, maqamat, drills, songs).

**Owner on that mockup (2026-11-27): "bland and like AI ... it looks so cramped". Rejected.** Lesson: warm paper + serif
headline + brass button is the common AI look; and stacking tabs, meter, note, neck, beads and Stop on one screen is
cramped. Next round: three very different directions, one big thing per screen, real iPhone height (390x844), lots of
air: `tools/lab/design/directions.html` (A Stage: dark, spotlight, the note glowing alone; B Poster: teal and terracotta
blocks, big Kufi "عود" as the only ornament, clear Naskh for note names; C The neck: the oud's neck runs down the
screen and is the interface: stages climb it, the finger dot sits on it). Waits for the owner's pick.

**Owner on the three (2026-11-27): "i like it much more i can see the direction, before it looked like powerpoint".**
Stage: likes the look, but the bottom buttons were confusing. Neck: make it horizontal, guiding where to press. Poster:
he likes how the practice row makes it understandable. So **direction D** = Stage's dark spotlight look + a bottom bar
with icon AND label (Today, Songs, Practice, Tune) + a horizontal neck (pegs left, string 1 at the bottom, the string to
play lit, a glowing dot with the finger number where to press) + Poster's practice row (done with ✓, now in brass,
next dim). Mockup: `tools/lab/design/direction-d.html`. Waits for the owner.
Owner on D: "this is much nicer, but i kinda also liked the design two, but its fine"; the 8 stage circles on a small
neck on Home: "i dont like it, change it, make it much cleaner" → now a thin 8-part line and "Stage 1 of 8".
**The six ideas the owner said yes to (2026-11-27)**, mockup `tools/lab/design/direction-d2.html`:
1. The neck is the live coach: the dot moves with the pitch heard (left = low, right = high), a dashed ring marks the
   target, "A little low: slide →"; green with ✓ when right. (owner: "really nice")
2. Risha in the note row: a small ↓ (صد) or ↑ (رد) under each note, dim; the current one brass. ("shouldnt be too much")
3. One picture everywhere: the tuner is the same horizontal neck (strings turn green with ✓ when in tune).
4. While playing nothing else: only a dim "Slowly · song · line", the note, the neck, the row and Stop.
5. Calm rewards: "Line 1 done" with a big ✓ and stars; Home shows this week's 7 days (✓ on practised days).
6. Fewer words: first-time hints once; everyday screens keep labels only.
**Accurate finger places (owner: "it needs to be accurate, and the fingers placement")**: the neck is drawn to scale.
A note n half steps above its open string sits at L * (1 - 2^(-n/12)) from the nut (L = string length; 60 cm drawn):
finger 1 = 3.4-6.5 cm (half step to whole step; لا half-flat 5.0), finger 2 = 9.5-10.4, finger 3 = 12.4, finger 4 = 15.1.
Every note in `js/notes.js` was checked: its finger matches its distance (0 mismatches, 2026-11-27). The mockup shows the
target ring at the real spot, the heard pitch at its real spot (30 cents low = 0.8 cm short), and the song's other
notes on that string as dim dots with their names under the neck ("open", لا, سي, دو). Real ouds are 58-62 cm, so
the drawing shows proportions; the ear and the coach's dot are the final guide. (Correction 2026-11-27: Arabic ouds are 61-62 cm, Turkish 58.5 cm; see `docs/memory/teaching-and-ui/oud-teaching.md`.)
**What the popular learning apps teach us** (searched 2026-11-27: Simply Guitar, Yousician, Flowkey, Violin Vista):
step-by-step hand-holding with live mic feedback (Simply Guitar); clear scores and steady progress (Yousician); a wait
mode like our Slowly, whose top complaint is the mic missing correct notes, so be forgiving (Flowkey); for fretless
instruments, guide the finger to the exact spot on the string, with a tolerance that tightens as you improve (Violin
Vista); live pitch feedback helps some players and distracts others (Pardue & McPherson 2019), so keep it calm.
**More research (2026-11-27, owner: "can u learn more")**: Trala (violin) says higher/lower for intonation (we also show
where on the neck); its users dislike invented notation (our Arabic note names are the real thing). Rocksmith's Riff
Repeater: loop a short bit slow, and after each clean run it speeds up until 100% ("learn all the notes slowly, then speed
it up"). Oud/maqam apps (Oud Master, Maqam Oud, Maqamat Al-Arabiya, Sameeny, Bonjour Maqami) teach theory, reading or
ear training; none listens to a real song note by note and guides the fingers. A maqam-app user asked for which notes
matter most in each maqam. Ideas from this, NOT built, for the owner to choose: (a) In time speeds up by itself after a
clean run (60% → 100%); (b) from Check my take, loop just the 2-3 notes that went wrong; (c) a maqam card before a song:
its notes on the neck, the tonic marked. **On hold (owner): a tolerance that tightens as he improves ("hold off on that,
i may not even do it").** Do not build it unless he asks.
**Built and live 2026-11-27.6** (owner: "apply both ... upload this to github live"): all six ideas, plus Check/Replay my
take, Practise these notes, Loop, By ear, maqam card with scale-song links, tuner neck. Fonts still load from Google Fonts
(not self-hosted yet). See the log entry of that day for the tests.

## Things only the owner can judge
Whether a song sounds right, whether a hint is too strict, whether the flow feels smooth. Ask with one clear
question at a time, and prefer A/B audio or one screenshot over a description.
