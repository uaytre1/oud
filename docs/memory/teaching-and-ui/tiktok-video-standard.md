---
authority: standard
status: live
---
# TikTok lesson video standard (Oud Coach, owner-approved 2026-12-14)

**Status: approved and saved by the owner on 2026-12-14 ("This is clean, save standard").** The reference is the v01
video made by commit d8c7cba and later. Change nothing below without his yes.

Any agent making a TikTok lesson video follows this file exactly, so the output is the same whoever makes it. The
reference video is final/v01-hob-eih-line1.mp4 in the team's v01-hob-eih-line1 video folder (section 0) (حب إيه, the
owner's "picture 4" design + the phrase map). Code: `tools/tiktok/` (Remotion project `tools/tiktok/neck`, look `A3`).

**The rule:** make every video with ONE command, never by hand:

    tools/tiktok/make_video.sh <song> <version> <pass> <video-id> "<title>" "<subtitle>" [tail=1.1] [speed=1] [cards=auto] [max_s=0]
    e.g. tools/tiktok/make_video.sh hob-eih player-4 p1 v01-hob-eih-line1 "حب إيه" "مقام بياتي"

Do not change a colour, size, word or timing in the code without changing this file first, with the owner's yes, and a
dated line in `docs/memory/core/decisions.md`. Everything below is what the code does today.

## 0. Where everything is (never put a file anywhere else)
**In the repo (code only, no media):** `tools/tiktok/make_video.sh` (the one command), `tools/tiktok/notes_export.mjs`,
`tools/tiktok/app_sound.cjs`, `tools/tiktok/check_sync.py`, `tools/tiktok/neck/` (the Remotion project; look A3 is the
template, its other looks are design history), `tools/tiktok/legacy/` (the first approach, not used). Its README says the same in a table.

**In the team folder (media, never in git):** **Support/State/marketing/**
| Folder | Holds |
|---|---|
| **brand/** | the profile pictures (pfp-a.png, pfp-b.png, a.svg, b.svg) |
| **videos/<video-id>/final/** | `<video-id>.mp4` — **the file to upload** — and checks.txt, check_tiktok_overlay.jpg, still_*.jpg |
| **videos/<video-id>/data/** | notes.json, notes.csv, line.txt, props.json, app_sound.wav (and song.json for a made song): how the video was made |
| **songs-in/<song-id>/** | what another AI hands over for a new video: song.json, log.json, info.txt, proof.txt (the brief: section 11) |
| **videos/<video-id>/post/** | captions.txt, hooks.txt, pinned.txt: the upload texts (written by hand; the script never touches them) |
| **videos/<video-id>/review/** | pictures and clips sent to the owner while deciding |
| **videos/<video-id>/_archive/** | anything superseded (never deleted) |

Video ids: `vNN-<song>-<part>` (v01-hob-eih-line1), a slow lesson version `<id>-slow75`, a demo `demo-<what>`.
The script makes **final/**, **data/**, **post/** and **review/**; it overwrites only **final/** and **data/**.

## 1. What a video is
- One phrase of one song, taught note by note: **12-20 s** (v01: 11.89 s of notes + 1.1 s tail = 13.0 s).
- Videos 1-3 never show or name the app. No link anywhere on screen.
- **Sound:** the app's own oud sound (his recorded plucks, `tools/tiktok/app_sound.cjs`), or later his own playing.
  **Never** another player's recording and never the original song recording (TikTok mutes matched recordings; they
  are not ours). A video of another player is used only to get notes (the app's upload analyzer), which the owner
  checks by ear before any render.
- **Notes are measured, never guessed:** from `js/library.js buildPass` for a built-in song (`notes_export.mjs`), or
  from a made song the owner approved: its song.json (the app's own format, from "Export my songs"), given to the
  command as `MYSONG=<song.json>`; the script keeps a copy in data/song.json. The note, string, finger, risha direction and octave tag all come from the app's
  own rules (renderStrip, octaveOf); nothing is typed by hand.

## 2. The frame (1080 x 1920, 60 fps, full bleed)
Placement re-measured on 2026-12-15 from TikTok's own upload preview (owner: the title touched «For You», an empty band
above the caption, the cards close to the buttons). Ad-template sources disagree (top 108-270, bottom 320-672, right
120-195 px); these bands follow the preview, with the ad template's top 240 as the margin.
| Band | Rule |
|---|---|
| y 0-240 (top 12.5 %) | empty: TikTok's top bar («Following | For You» ends about y 170 in TikTok's own upload preview, 2026-12-15; 240 = the ad-template top reserve) |
| y 1640-1920 | empty: caption, username, music line (a two-line caption starts about y 1680; nothing readable below the cards' 1613) |
| x 60-164 and x 916-1020, from y 960 down | nothing readable: the like / comment / share rail (measured in TikTok's upload preview, 2026-12-15): on the RIGHT in English and on the LEFT in Arabic, so BOTH sides stay clear |
| all text | inside x 151-929 |
| the neck | inside x 180-900 (clear of both rails); its strings fade out over the last 60 px |
| background | `#0f0c0a` everywhere, no black bars, plus a soft radial `rgba(30,24,18,.45)` warmth behind the neck |

## 3. Layout (look A3), top to bottom
Measured spacing (owner, 2026-12-15: "measured and clean, not cramped; use the space down, not the top"), in video px
between what is visible: TikTok's tabs -> title ~150 · title -> maqam line 12 · maqam line -> big note ~88 · big note -> pill
~67 · pill -> neck ~118 · neck -> cards ~111 · cards -> a two-line caption 72 (about 130 when the caption is one line).
The maqam line sits 16 px under the title (`marginTop: 16`).
| Part | Exact spec |
|---|---|
| Header | y 346, centred, STILL from frame 0 (owner, 2026-12-15: viewers' eyes go to the neck first "because it's playing"; a title glide and a big-note fade-in were tried and were not smooth enough): the song name, Amiri 700 68 px (smaller for a long title so it fits x 151-929). Under it, 16 px lower, Noto Naskh 600 32 px: «اعزفها بيوم» (`#d9c49c`) first, then from 1.4 s over 1.1 s a ROLL to «مقام <maqam>» (muted; no «٦ أوتار»): the old line rolls up out of a 42 px line and the new one rolls up into it, under a soft top/bottom edge mask, on a slow even sine ease (owner's pick of three tries, fade / roll / word by word: "2 is cleanest"; a spring was rejected, it front-loads the change and reads as sudden). In the loop's last 0.6 s it rolls back to «اعزفها بيوم», so the restart matches frame 0 |
| Big note | top 520, Amiri 700 168 px (there from frame 0, full size and light; no fade-in), cream `#F6EFE4`, glow `#EBCB92` (0 0 54 px) + `#F7EDD9` (0 0 14 px); centred on the name alone; a sign (½♭ ♭) is a 0.3 em mark at the name's top right (30 % down); a name ending in ي is raised 0.22 em; octave tag («قرار») beside it in gold |
| Pill | 22 px under the name: ONE pill, Noto Naskh 700 48 px, walnut `#221b15`, 2 px edge; «وتر ٣» in `#F0DCB4`, a thin soft bar (2.5 px x 0.72 em, cream-gold at 45 %, 22 px each side; critique 2026-12-15: a dot beside a digit can read as ٠), then the finger as the same numbered dot as on the neck and the cards (46 px, `#EBCB92`, dark digit; owner's pick 2026-12-15) and «إصبع ثاني» in cream; an open string: «وتر ٣ | ⓪ فاضي» (a ring with ٠) |
| Neck | centre y 1085, pegbox from x 180, nut x 266, 3.0 px per mm along the strings (600 mm string, fretless: n half steps at 600 x (1 - 2^(-n/12)) mm), across 1.25 x of 1.2 x life (31 -> 39 px per course x 1.25); black ebony board `#0a0807`, 1.5 px hairline edge; pegbox `#241c15` with the string numbers «١-٦» (Noto Naskh 700 38 px, `#b9a98f`; the played one 40 px bold `#EBCB92` on `#2a190c`); cream strings `#e6dccb` at 55 %, the string being played warm gold `#F0DCB4` with a `#EBCB92` glow (10 px at 45 % + 3 px at 60 %), courses 1-5 pairs, 6 single; widths 1.5 1.7 1.9 3.0 3.4 3.9 px (bass clearly thicker); position lines (one per half step) dashed at 16 % |
| Phrase map | every place the current line uses, as a hollow ring r 20, 2 px `rgba(243,210,139,.15)` with its finger number at `rgba(243,210,139,.22)` 24 px (open strings at the nut); a hint only |
| Finger dot | r 21 solid `#EBCB92` with a gold glow, finger number (Arabic-Indic) in `#0f0c0a`; open string: a ring at the nut with «٠» |
| Risha | none: no pluck arrow on the neck or on the cards (owner, 2026-12-15: "remove the pluck arrows"; the critique found the neck chevron almost invisible). notes.json keeps the `risha` field |
| Cards | **phrase pages** (owner, 2026-12-15, after the critique: "detect the phrase, split them into cleaner parts, 3-5 cards"): `tools/tiktok/notes_export.mjs` decides the cards and pages, so the video and the checks use the same ones. A CARD is a note picked once or again and again (the app's group); two neighbouring groups of the same note (name, string, finger, octave) are ONE card with ×N unless a rest AND a line end lie between them, and a group is split where a rest and a line end lie inside it. A PAGE is 3, 4 or 5 cards, chosen by dynamic programming over every split: it breaks where the music breaks (a gap of at least max(0.45 s, 1.6 x the median gap) is a rest; a line end counts too), a rest inside a page costs, a motif that repeats shows as the same page again, a page stays on screen at least 1.2 s, the last page has 3 cards or more. Every page is centred: 3-4 cards are 142 x 270, 14 px apart; 5 cards are 112 x 270, 12 px apart (name 58 px, «وتر X» 32 px); the row stays inside x 235-845, y 1343-1613; read right to left; the cards never move. Each card: the name (Noto Naskh 700 68 px), «وتر X» (36 px), the finger badge (56 px; open «٠» ring). Cards still to come are plain cream (cream «وتر X», cream badge, walnut `#1a1511`); the playing and played cards are cream-gold (`#F0DCB4` «وتر X», `#EBCB92` badge, walnut `#221b15`) (owner, 2026-12-15: tried one tone for all, kept plain cream for the cards to come: "it was clean"); a repeated note adds a row of 14 px pick dots, one per pick, lighting as each sounds, and a corner badge «×٤»: a solid ebony `#0f0c0a` pill, 52 px high, at (−24, −20) (−8 on a 5-card page, so it stays off the next card), held off the card's frame by a 5 px ring of background, 2.5 px cream-gold edge, pale cream text on lit cards (critique: it read gold on gold), × in Archivo 26 px, the digit in Noto Naskh 34 px. The octave tag «قرار» 26 px. No «التالي», no next-card edge, no half-shown cards, no divider. Played cards KEEP their gold; on every pick of the playing card the finger badge pulses (1.14 -> 1, glow) and its dot swells, 0.22 s. The gold frame (3 px `#EBCB92`, glow) is on the card sounding now |
| Nothing else | no outer card, no legend, no buttons, no progress bar, no «التالي», no «مثال» (only on example mockups) |

**Two card modes, one per video, never mixed** (owner, 2026-12-14): the median time between cards decides
(`barModeOf`): **0.5 s or more = slow -> gradual scrolling**; under 0.5 s = fast -> the still 4-card pages above. The
app's teaching versions (note-sheet, tonos, about 0.7 s) scroll; its real recordings (0.2-0.4 s) use pages.
`make_video.sh ... <cards>` takes `auto` (default), `pages` or `scroll`. Scrolling: CONSTANT speed for the whole video (owner:
"constant, not stopping, keep going, not choppy"): cards are placed by time and the row moves at one speed V = the
slowest that keeps the closest two cards apart (176 px / the smallest gap, held to 200-360 px/s); each card reaches the
reading place (the centre, x 465-615) exactly on its first onset and keeps going right; the gold frame rides on the
card being played; cards fade in at x 180 and out before x 900.

## 4. Colours (the only ones)
Changed 2026-12-15 (owner: the espresso + orange-gold "looks like AI"; the website's darker ebony with cream "looks
premium", with "a very tiny amount of gold into that cream"; compared side by side in
**Support/State/marketing/brand/look-compare-*.png**):
`#0f0c0a` ebony background (the website's `--bg`) · `rgba(30,24,18,.45)` soft warmth behind the neck · `#0a0807` board ·
`#241c15` pegbox · `#e6dccb` strings · `#F6EFE4` cream text · `#F7EDD9` pale cream "now" · `#F0DCB4` soft cream-gold ·
`#EBCB92` cream-gold accent (the played string, the card frame, the finger badge, the risha, glows) · `#221b15` /
`#1a1511` walnut surfaces · `#a99c87` muted. No orange gold, no neon, no other hues.

## 5. Words (verbatim; Arabic-Indic digits ٠١٢٣٤٥٦٧٨٩; natural light Saudi dialect)
| Where | Text |
|---|---|
| Pill | «وتر X فاضي» · «وتر X | إصبع أول» · «وتر X | إصبع ثاني» · «وتر X | إصبع ثالث» · «وتر X | إصبع رابع» (the bar is drawn, not typed) |
| Cards | the note name, «وتر X», the finger badge (no arrow) |
| Header | the song title; under it, from start to end (owner, 2026-12-16; no «اعزفها بيوم» any more), «مقام <maqam> <note it rests on>», e.g. «مقام بياتي ري» (owner, 2026-12-15; Arabic note sheets write it this way; take both from the song's data, `maqam: 'Bayati on Re'`, never guess the note; no «٦ أوتار») |
| Never | Fusha finger names (السبابة، الوسطى…), a «·» or «•» beside a digit (it reads as ٠), English on screen |

Fonts: the app's own files in `fonts/` (SIL OFL): Amiri (title, big note), Noto Naskh Arabic (everything Arabic),
Archivo (the × of the count badge). Rendered in Chromium (Arabic shaped by the browser).

## 6. Timing and motion (60 fps)
- Every event lands on its note's **onset frame = round(t_on x 60)**. The first note sounds on frame 0 (no silence).
- Finger dot: **instant** at its place on the onset (no slide); a ring r 22 -> 30, 2 px gold, opacity 0.3 -> 0 in 0.2 s.
- String: a two-mode standing wave from the finger (a node) to the bridge, 4 px at the neck's end, decay 0.45 s, slowed
  "visual" frequencies 5.2 and 9.1 Hz (smooth at 60 fps, never a jitter); faster damping when the hand moves on.
- Big note: on a new name, opacity 0.55 -> 1 and a 6 px rise in 0.12 s (ease-out; short and subtle, owner 2026-12-14); glow fades from strong to calm in 0.25 s.
- Gold frame: it SWITCHES, never slides (owner: "instantaneous more but smooth"). On the next card's first onset frame
  (never before the sound) the old frame fades out where it is while the new one fades in on the new card with a small
  settle (scale 1.04 -> 1), ease-out, 0.1 s. The same in both card modes. On a repeated note the dots and the pulse change on
  each pick's onset frame.
- Pages (fast songs): a whole page (3-5 cards, section 3) is ALWAYS on screen (no slide, no half cards). Just before the
  next page's first note the bar swaps in place INSTANTLY: a hard cut in one frame, no fade and no motion (owner,
  2026-12-15: a transition "feels like a note playing"). The cut comes 0.25 s before that note and never before the last card has
  been lit for 0.08 s; pages are chosen so a break has a gap of 0.33 s or more (critique round 2), and where the music has
  no such gap (a continuous fast run) check_pages.py warns: a slow version helps there. The new page waits, its card 1
  not yet lit, so the learner reads the whole phrase before it plays.
- Scroll (slow songs): the constant-speed row of section 3.
- Next place: the next note's place on the neck shows a gold ring `#F0DCB4` with its finger number, rising to 50 %
  within 0.25 s of the current note (80 % and a 3 px ring while on a page's last card); the playing place is a solid
  `#EBCB92` dot.
- Speed: a song can also get a **slow lesson version at 75 %** (`make_video.sh ... 1.1 0.75`, video id `<id>-slow75`): the
  app's own slow playback (the same pitch, later onsets), every time / 0.75 (owner, 2026-12-14: "if they're going too
  fast it's hard" with the oud in his hands). v01: 13.0 s normal, 17.0 s slow.
- Phrase map: a new line's rings fade in over 0.3 s; the played place's ring steps aside and returns over 0.25 s.
- Header: big for 0-1.2 s (ease-in 0-0.45 s), settles 1.2-1.75 s.
- First note (critique round 3, owner yes): a soft cream light runs along the played string in its first 0.35 s, so the
  first frame already moves with the first sound.
- Closing ticks (approved by the owner, 2026-12-15, "ok good, clean and add to standard": only three, slower, "no countdown written"): after the phrase, three ticks **one beat of
  the song apart**, sound only. `tools/tiktok/beat.py` measures the beat from the gaps between the notes (0.6-1.0 s; حب إيه
  0.76 s), puts the first tick one beat after the last card starts (never on top of the last note), and ends the video one
  beat after the third, so the replay's first note is the next beat. The tick is the app's own metronome click
  (js/audio.js `click`, 1200 Hz, gone in 50 ms). Nothing is written: the big note never shows a digit. Replaced: «٣ ٢ ١»
  with ticks 0.3 s apart (too fast, not on the song's beat).
- Tail: the last note stays on screen and rings out under the ticks (faded over two beats). The length follows from the
  ticks. The loop (critique + owner 2026-12-15): in the last 0.5 s the neck, the rings and the card bar show frame 0
  exactly (Remotion `<Freeze frame={0}>`: note 1 lit on its string, page 1 with card 1 framed), the big note shows the
  first note and the line under the title returns, so the last frame looks like frame 0 and the restart does not jump.
- **The count first (owner, 2026-12-15, waiting for his OK on the result; `COUNTFIRST=1` with the title hook).** He said: "no
  metronome steady, just at the start, and at the end ... 1 maybe, that it loops, so that they can be 3 to 4 ticks". Three
  ticks one beat apart from frame 0 while the big name shows; the name is gone and the first note is on screen before the
  music starts, because the title hook without a count hid the first three notes ("it kind of covers the notes"). One tick
  a beat after the last note, as the name comes back: with the replay it is an even count of four. Rejected the same day: a
  soft tick under the whole song (`CLICKS=1`).
- **Title hook: REJECTED by the owner, 2026-12-16** ("I don't like the animation of the big title and then it goes to the
  starts"), after it was posted once. The song's name stays still. Kept below only as a record (it was sample; `OPTS='{"open":"title","openSub":"..."}'`).** The owner, 2026-12-15:
  "the first thing that the people will look at is ... above the middle by a little bit", so "the title going and then
  coming back". The song name at 190 px, centred at about y 700, with one small line under it, holds for 1.2 s while the
  neck and the cards are dimmed to 32 %; the name then travels to the header in 0.7 s (minimum-jerk), and only after that
  the note, the pill and the maqam fade in. It comes back on the third closing tick, so the last frame is frame 0. One
  thing moves at a time; the earlier glide (84 to 68 px with three changes at once) was rejected as not smooth. Smoothness
  is measured: the name moves by parts of a pixel (0.09 px mean roughness; 0.63 before `willChange`). Until he picks, the
  still header is the default.
- Loop check: play the file twice in a row (the loop-twice preview in the video's review folder): the gaps tick-tick-tick-first note are equal.

## 7. Sound and export
- Sound: 48 kHz, first attack at exactly 0.000 s, two-pass loudnorm to **-14 LUFS integrated, true peak -1 dBTP**,
  AAC 256 kb/s 48 kHz.
- Video: H.264 (x264) High profile, an upload master at a 16 Mbps target, preset slow (owner, 2026-12-15: higher quality; TikTok re-encodes every upload, so a rich source survives it better; on this mostly dark picture x264 lands at about 10 Mbps), yuv420p limited (tv) range, tagged BT.709 (`--color-space=bt709`: without it the file is full-range yuvj420p), 1080 x 1920, **60 fps**, MP4 with faststart. About 17 MB for 13 s, 23 MB for 18.5 s. Sound: AAC 320 kb/s, stereo, 48 kHz.
  TikTok accepts 23-60 fps and re-encodes every upload; 60 fps keeps the glides smooth (fallback if a phone shows
  judder: render at 30 fps, change `fps` in `tools/tiktok/neck/src/Root.tsx` and `FPS` in `tools/tiktok/make_video.sh` together).

## 8. Checks (the script writes final/checks.txt; all must pass before the owner sees it)
| Check | Pass |
|---|---|
| Frames | = duration x 60 exactly, 1080 x 1920, yuv420p, tv range, bt709 |
| Loudness | -14 +- 0.5 LUFS, peak <= -1 dBFS |
| Sync | every detected attack within one frame (16.7 ms) of its note (`tools/tiktok/check_sync.py`; a soft note the detector misses is allowed if it is audible) |
| TikTok overlay | look at final/check_tiktok_overlay.jpg: nothing readable under the bars or rails |
| Pages | `tools/tiktok/check_pages.py` (in checks.txt): every page 3-5 cards, on screen at least 1.2 s, the last page 3 cards or more, no two identical neighbouring cards |
| Layout | `tools/tiktok/measure_layout.py` (in checks.txt): the spacing of section 12 |
| Stills | look at final/still_*.jpg (opening, a finger note, the end): no clipped Arabic, names centred |
| Not by an AI | the Arabic wording and the sound: the owner approves by eye and ear |

## 9. Uploading (the owner does this; agents prepare the file and the texts)
- Post from a **personal/creator account** (not a Business account) and turn on **Video Sound Copyright Check** in
  Creator tools first (section 10).
- Move the file to the iPhone by **AirDrop or Files** (not WhatsApp or Telegram: they recompress).
- In TikTok's settings, turn on the high-quality upload option and turn off Data Saver (the names change between app
  versions: look under Settings, "Data Saver" / upload quality). Upload the file as it is: no TikTok filters, no extra
  text on top (the design already holds it), no added music (the sound is ours).
- Cover: the frame at about 0.5 s (the song name big, the neck and page 1; critique round 2: at 3.4 s the cover showed
  only a note, not the song). Caption (owner, 2026-12-15: "much smaller", the song's
  name first): ONE short line, «<song> 🎶 احفظ المقطع عندك عشان تجرب», no singer, one emoji at most, one ask only (save it).
  Then three lines with a single dot, so the hashtags sit below and are not seen first, then **at most 5 hashtags** (TikTok
  shows "Maximum 5 hashtags" since August 2025, as several guides report; not in its own documents): the song, the singer,
  #عود #تعلم_العود #oud. Rename the video's sound once in TikTok to
  «<song> – عود نوتة بنوتة». A song with more phrases is a series: «الجزء ٢», ... and a playlist per song. The pinned
  comment asks for the next song («اقترحوا لي أغاني تبون أسوي لها مقطع زي كذا 👇», owner, 2026-12-15) or explains only what the video shows (the finger number, ٠ = open string, ×N), never the removed arrows. Pin the comment in post/pinned.txt. Answer comments
  in the first hour.
- When: evenings, best **8-10 PM Riyadh time** (7-11 PM is the wider window; Thursday to Saturday are the most cited; the
  evidence for Saudi audiences is thin). Never at night or early morning: a new video first goes to a small test group,
  and how they react in the first hour decides whether it spreads, so post when people are online. After two weeks, use
  the follower-activity hours in his own TikTok Studio instead.
- How often: one video a day at most, a new part every 1-2 days (section 13); never two on one day.
- Which first: the song whose famous part starts at its first note (section 13: choose the phrase by its first 1.5 s).
  A song whose known part comes after an intro waits until that part is cut out as its own video.
- Replacing a posted video with a better version: delete (or set to "Only me") the old one, then post the new one on a
  LATER evening, not the same day. At a few views a deletion costs nothing; TikTok judges each video on its own.
- Keep a list: the owner's **Downloads/TikTok uploads** folder holds "Upload N - <song> - <singer>.mp4" and
  "00 - Upload list.txt" (caption and pinned comment per video); a posted video moves into its Posted folder.

## 10. Does this kind of video work on TikTok?
The full research, each point marked by how strong its source is, is in `docs/memory/teaching-and-ui/tiktok-research.md`
(read 2026-12-14). In short:
- TikTok ranks by interactions (finishing a video is a strong sign), captions/sounds/hashtags, and less by settings.
  Our videos are short, loop, sound on frame 0 and carry the song in the caption: all in line with that.
- A lesson invites saves and shares; the risk is viewers who do not play scrolling on. Nothing is promised: measure.
- **Music rights:** our sound is our own, but the melody of حب إيه is a protected composition. Post the lesson videos from
  a **personal/creator account, not a Business account**, turn on TikTok's Video Sound Copyright Check, and do not use a
  famous melody in the promotional reveal (video 4) without clearing it.
- After videos 1-3, write their TikTok Studio numbers (average watch time, watched full video, rewatches, saves,
  shares) into the research file, then change one thing at a time.

## 11. A new song from another player's video (what the song-making AI hands over)
Put everything in **Support/State/marketing/songs-in/<song-id>/**:
1. **song.json**: the song in the app's own format, exactly as the app saves it (from "Export my songs"); the notes as
   [time s, key, line, flag], keys only from `js/notes.js`, no hand edits (a correction is made in the app and logged).
2. **log.json**: the app's reading log of that upload (it records the build that made it). Made with the **latest live
   build**; say the build number.
3. **info.txt**: the song's Arabic title, singer, composer, maqam in Arabic (for «مقام X»), the version and
   pass to use, the phrase's start and end time (10-20 s; or "the opening phrase"), and the source video's name.
4. **proof.txt**: the checks it passed: the song standard's gate (`tools/verify_version.py --strict` PASS) or why it
   could not run, and the owner's yes on a notes-alone sample in the app's oud sound (never the source recording).
Never in that folder or in git: the source video or its sound. Then the video is one command:
`MYSONG=<…/songs-in/<song-id>/song.json> tools/tiktok/make_video.sh <song-id> <version> <pass> <video-id> "<title>" "<maqam line>" 1.1 1 auto <max_s>`.

## 12. Where the viewer looks, measured placement, and what it predicts (owner, 2026-12-15)
Evidence labels as in `docs/memory/teaching-and-ui/tiktok-research.md`: [study] peer-reviewed or preprint, [blog] marketing
guides (consensus, not TikTok's word), [measured] our own measurement. TikTok publishes no eye-tracking or ranking weights.

**12.1 What TikTok covers (measured in TikTok's own upload preview, 2026-12-15, converted to video px).** The phone
crops about 35 px off each side (a tall screen, the video fills its height). Tabs «Following | For You» end at y ~196.
The button rail (avatar, like, comment, save, share, music disc) is x 916-1020 from y ~956 down on English phones and
the mirror, x 60-164, on Arabic phones. The caption block (username, the caption, the sound line) starts at y ~1689 with a
two-line caption and ~1745 with one line; TikTok folds a long caption to two lines plus «more».
Ad-template numbers online disagree widely (top 108-270, bottom 320-672, right 120-195 px) and are for ads: we go by the
preview and re-measure when the owner sends a new screenshot.

**12.2 The measured layout (frame at 3.4 s; `tools/tiktok/measure_layout.py`, run by make_video.sh into checks.txt).**
| Band (visible pixels) | y | Gap above |
|---|---|---|
| title «انتحل شخصيتك» | 345-404 | 149 under the tabs |
| maqam line | 415-451 | 11 |
| big note | 539-718 | 88 |
| pill «وتر ٣ · إصبع ثاني» | 784-838 | 66 |
| neck | 956-1228 | 118 |
| cards | 1339-1617 | 111 |
| caption (two lines / one line) | 1689 / 1745 | 72 / 128 |
Pass marks: title at least 120 px under the tabs; maqam line -> big note at least 70; cards 50-110 px above a two-line
caption. Everything readable sits in x 235-845 (cards) or x 151-929 (text), so nothing is under either rail.
Rule for changes: use the space at the bottom before the top (owner): the block sits low, the top keeps its breathing room.

**12.3 The eye path we design for.**
- Centre first: people look at the centre of a screen first and most ("screen centre bias") [study]; short-video apps
  put the content in the centre and the title / caption lower left [study]. Our teaching core, the lit string and the
  finger dot, is at y ~1085, 56 % down the frame, inside that centre; the big note is just above it.
- One column, short path: a centred subject gives a short, clustered scan path in 9:16 video [study, preprint]. Every
  moving thing (big note, pill, lit string, gold frame on the card) sits in one column x 235-845, so the eye moves up
  and down, never across the screen.
- Image <-> text: viewers' gaze keeps switching between the picture and the text, with short first looks at the text
  [study]. So the words are few and big: one note name, one pill, «وتر» and the finger on each card; no other text.
- Two-line captions draw more reading than one-line ones in vertical video [study, Li 2026]: keep the caption to one
  line plus hashtags when possible, so the eye goes back to the neck sooner.
- Second 0-1.2: the song name big (people decide in the first seconds [blog]) and the sound starts at 0.0 s, so the
  first frame is already the lesson.

**12.3b Target scores (owner, 2026-12-15).** An independent critic (a fresh agent with this standard, the research and the
finished video, no earlier verdicts) scores each video; the targets are: eye path 9/10, hook 9/10, keep-up-ability
8/10, algorithm fit 9/10. First critique (v01 / v02, 2026-12-15): eye path 7 / 7, hook 5 / 6, keep-up 4 / 5, fit 6 / 6,
overall 6 / 6.5 (**Support/State/marketing/review/2026-12-15-critique-v01-v02.md**). A change that lowers a score is
undone.

**12.4 What it predicts, honestly.** No one can predict views. TikTok's ranking is not public; guides agree the top
signals are watch time and completion, then shares, saves and rewatches [blog]. What this design can move:
- Completion: 15-19 s, ends on a phrase rest, loops cleanly -> high completion is likely for people who stop.
- Rewatch and saves: a lesson you play along with invites replays and saves (our caption asks for the save).
- Search: TikTok is used more and more as a search engine [blog]: the song and singer go in the first caption line
  and are on screen at the start.
- Risk: viewers who do not play the oud may swipe in the first second; the big song name + a famous song is the hook.
Measure, don't guess: after 48 h read TikTok Studio for each video (average watch time, % watched in full, rewatch,
saves, shares, where viewers left) and write the numbers in **post/results.txt** of that video's folder. Change the
design only when two videos or more point the same way.

## 13. Improving the videos: the critique rounds and what follows from them (2026-12-15)
Reports: **Support/State/marketing/review/2026-12-15-critique-v01-v02.md**, **...-critique-round2.md**,
**...-critique-round3.md**. Scores (v01 / v02), round 1 -> round 3: hook 5/6 -> 6.5/7, eye path 7/7 -> 7.5/8, keep-up
4/5 -> 5/6.5, fit 6/6 -> 7/7, overall 6/6.5 -> 6.5/7 (targets in section 12.3b). The critic: eye path 9 and keep-up 8 are
reachable by design; hook and fit reach about 8 by design and 9 only with TikTok Studio data over 3-5 posts.

**Done and part of this standard:** phrase pages (3-5 cards), identical neighbours merged, the opening (song name biggest,
frame 0 fully lit, the light along the string), the maqam alone under the name, the finger dot in the pill, no pluck
arrows, the clean loop (frame 0 frozen in the tail) with two closing ticks on the song's beat and nothing written (section 6), the cover at 0.5 s, caption first lines.

**Rules for every new video (owner and critique):**
- Notes first (2026-12-15, after a bad overnight batch): read `docs/memory/songs-and-audio/song-standard.md` and section 4
  of `docs/memory/songs-and-audio/fable-method.md` BEFORE touching notes. An off-time note is moved to the player's pick, never
  deleted; a note the pitch check hears is never deleted on the gate alone; a gate PASS alone is not "ready". The owner hears
  the real recording, then the app's version, and says yes before a video is called finished.
- Scrolling needs EVERY card gap to be 0.46 s or more (as well as a median of 0.5 s), or the cards overlap.
- A video whose checks.txt has a FAIL line is not sent as finished; say which line failed.
- Speed: 100 %. 75 % only for really fast songs, and only when the owner asks (owner, 2026-12-15: 75 % "would sound off"
  and may bore; then for the overnight batch: "really fast songs you can do 75 percent"). Really fast = about 4 notes a
  second or more, or check_pages.py warns on most pages. Slow songs (median card gap 0.5 s or more) scroll smoothly
  (section 3, `barModeOf`); the rest use phrase pages.
- Choose the phrase by its first 1.5 s: at least 4 notes, and the part people know and sing along to. If the song's known
  hook is not at its start, teach that phrase first and make the opening the next part (critique H1).
- Song order: famous songs first (owner: "most appeal or hook is songs known"); Khaleeji songs Saudis know at once lead,
  with the classics in between (H2).
- Dense songs come in shorter parts, about 8-9 s of notes each, «الجزء ١ / ٢» (K4).
- Posting habits (A1-A6): pick songs from TikTok's Creator Search Insights («عود», «تعليم عود», «نوتات» + song names, and
  its content-gap topics); answer «وش الأغنية الجاية؟» comments with a video reply; one part every 1-2 days, evenings
  8-10 PM Riyadh, one playlist per song; a searchable display name and bio («تعليم عود | نوتات أغاني»); 5-6 specific
  hashtags (#تعليم_عود #عود #<song> #<singer> #نوتات #oud).

**Decided against (owner, 2026-12-15):** moving the big note and pill down next to the neck (E1; the owner kept the
measured spacing); 75 % as the main video.

**Still open (ask the owner; build only on his yes):** carry the sounding card onto the next page in gapless runs (K2,
sample `sample-v01-carry-countin`, cap 5 cards); calm the big note and pill on fast runs (E2: no rise or glow, 85 % light);
the song name as cover text on the thumbnail only (A5); a cold open with the phrase's most famous 1.5 s before note 1
(H5, an A/B test once three videos have 48 h data); a slow-then-real 30 s test video (K5, once, only if he asks).

## Sources (read 2026-12-14)
- Eye tracking, short video: Watching TikTok, an eye-tracking study (ResearchGate 404718176); Li 2026, one- vs two-line
  subtitles in vertical video, Applied Cognitive Psychology (doi 10.1002/acp.70262); Dynamics of viewer's attention in a
  vertical frame (ResearchGate 395974456); attentional bias in short-video use, Journal of Behavioral Addictions 2026;
  screen centre bias (PMC4958001). Ranking: Buffer, Hootsuite, Sendible TikTok algorithm guides 2026 (blogs).
  Safe zones: Brandeal, PixFit, Mark Studios, ClipSmart (ad-template based, read 2026-12-15).
- TikTok newsroom, "How TikTok recommends videos #ForYou" (2020), via Hootsuite and Buffer summaries:
  https://blog.hootsuite.com/tiktok-algorithm/ · https://buffer.com/resources/tiktok-algorithm/
- Upload specs (third-party; TikTok's API accepts 23-60 fps): https://www.heyorca.com/blog/tiktok-media-specs-best-practices-2026 ·
  https://kapwing.com/resources/the-best-tiktok-video-size-guide-for-2022/
- Posting times: https://www.tokportal.com/learn/best-time-to-post-on-tiktok/saudi-arabia (a vendor) ·
  https://buffer.com/library/best-time-to-post-on-tiktok/ (global data)

- **The line under the name (owner, 2026-12-16):** always the maqam with its note, quiet, from start to end (`OPTS` with `"promise":""`). No promise, no singer there: "it should have the maqam, its more imp".
- **The opening (owner, 2026-12-16, "apply for now, with a switch off button"):** music and the fully lit lesson from frame 0, the name still (`titlePx` 88), the pluck effects on: the note pops, a warm flash, light along the string,
  strongest in the first 2.4 s. Off: `HIT=0 tools/tiktok/make_video.sh ...`. Not proven yet: compare the share still watching at 2 s with Upload 1 (about 54 %).
- **The section is complete:** from the start of the verse to where it ends, never cut at a line he or a learner would miss. A لازمة that leads into the next part stays out. The owner decides where it ends.
- **Two closing ticks** on the song's beat (`TICKS=2`), then the loop.
- **The sound:** the cleaned plucks (`PLUCKS_DIR=<Support/State/marketing/pluck-fixes/2026-12-16-fa/mix>`): less hiss, the new فا. The strings ring as before: no muting. No narrow-band noise gates (they chirp).
- **Where this section differs from an older line above, this section counts.**
