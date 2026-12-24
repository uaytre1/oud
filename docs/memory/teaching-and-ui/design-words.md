# Design words: what the owner means, what good looks like, how to build it

Owner, 2026-12-25: "Most of my prompts are saying this is bad, this is good, this is professional, I want it simple, I want it minimal. But the AI doesn't really get that."
For every agent (Claude, Codex, Antigravity), before any design work. The owner says a feeling. You turn it into the exact changes below **yourself**, build, look at the picture, and only then show it.
Never ask "what do you mean by professional?". Exact sizes and colours of our app: `docs/memory/teaching-and-ui/quality.md`. Scoring: `docs/memory/teaching-and-ui/critic-standard.md`.

## 0. First: what is this screen for?

Not a screen but a logo, a brand, a post, a poster or a cover? Use the skill `design-kit`, or without it `docs/memory/teaching-and-ui/brand-and-posts.md`. For our own screens this page comes first; the skill's measuring tool helps here too.
The private references are sorted the same way (`app-screens`, `show-pages`, `motion`, `posts-and-graphics`, `branding`): open only the folder of the job.
| | TOOL: one comes to do something | SHOW: one comes to feel or decide something |
|---|---|---|
| Ours | Lesson, Tuner, Practice, Songs, Upload, Settings | Welcome, first success, song finished, a web page about the app, videos |
| Good means | the task is clear at once, the usual controls at the usual place, calm | one scene one remembers: a real thing, very big words, one strong colour |
| Of the look it takes only | letters, colours, density and **one signature move** | also the layout, the room, a background, movement as the main thing |
| Bad means | a costume: effects, texture or a clever menu in the way of the task | a tidy page of cards that could belong to anybody |
"The ONE thing is not always a button. While the hands are busy (tune a peg, play a note) the instruction is the main thing, and a bright button that leads away waits until the task is done.
"Good design" said about a tool never means more effects. Said about a show page, tidy alone is not enough.
**Our signature move:** the string. It swings when a note sounds, it is the line that divides, it is the progress. One idea, used small and everywhere the same; nothing else is "special". (Proposed 2026-12-25, not yet seen by the owner.)

## 1. Their word, your work
| They say | It means here | Do this | Check |
|---|---|---|---|
| simple, minimal, clean | fewer things to look at, not smaller or paler things | name the ONE thing the screen is for; remove, join or move behind "More" whatever does not serve it; then use the free room to make that one thing bigger | things to tap 9 or fewer (a set of equal things, like the six strings or the tab bar, counts as one); at most 4 choices where one must decide; one main thing; nothing they use got lost |
| professional | nothing looks accidental | at most 3 invisible lines that things stand on (draw every left and right edge and count; put icons on one, words on the next); gaps only 4, 8, 12, 16, 24, 32, 48 (a drawing such as strings or a scale has its own measure); at most 5 text sizes; the same thing looks the same everywhere; optical centring of icons | lay a grid over the picture: 0 breaks |
| nice, beautiful, premium | one thing is special, the rest is quiet | one picture, big word or movement carries the screen; real material (wood, string, Arabic letters), not effects | cover it with a hand: does the screen still look like any app? Then it is missing |
| plain, boring, empty | no focal point, or small things lost in room | make the main thing 1.5 to 2 times bigger, move related things together; do NOT add decoration | the main thing fills at least a third of the free height (on every screen read from a metre away, not only on a dull one) |
| flat, too plain, needs depth | everything lies on one level, nothing is made of anything | TOOL: two levels of ground, light from one side, a real photo or drawing where the subject is; no texture under notes or text. SHOW: one background from the subject (part 3b) | text on it still 4.5:1, measured at its brightest spot |
| cool, wow, insane, cinematic, like those videos | about a TOOL: its one main thing made from the real oud (the string is the meter), all else quiet. About a SHOW page: one scene they remember | one real object, very large; one strong colour; it turns or opens as one scrolls; at most one such effect on a page | take it away: is something missing? If not, it was decoration. Runs at 60 frames on a phone, works with "reduce motion" |
| crowded, too much, busy | too many things of equal weight | take away first, group second, shrink never | count things before and after: at least a third fewer |
| too bold, too loud | several things shout | only one item has the strongest weight or colour, the others go one step down | squint at a blurred picture: one thing stands out |
| weird, off | spacing, alignment or movement is not what the eye expects | measure edges, gaps and centre lines; look at the movement frame by frame | the number that was off, and its new value |
| jumpy, laggy, janky | the layout moves, or a frame is late | fix the room of things beforehand, move only with transform and opacity | 0 px of jump; 95 % of frames under 20 ms |
| smooth, alive | an action is answered at once and goes on from where it is | see part 4 | answer within 100 ms |
| looks like AI, slop, made fast | the standard look of a generated page | part 3 | none of the signs left |
| like a real app, like an iPhone app | habits they know from other apps | the usual place for back, tabs, sheets, switches; no invented controls | a new user finds it at the first tap |

## 2. What is good and what is bad
People judge a screen in a fraction of a second; screens that are little complex and look like their kind are liked most (Tuch 2012, Reinecke 2013). So: **familiar in how it works, special in one place.**
| | Good | Bad |
|---|---|---|
| Order | the eye goes 1, 2, 3: what is it, what do I do, the rest. The first is at least 1.5 times the size of the second | everything the same size; boxes of equal weight; two bright buttons |
| Room | things that belong together 8 to 12 px apart, groups 24 to 32 px; the inside gap is always smaller than the outside gap | the same gap everywhere; big empty room around tiny content |
| Text | 2 typefaces, 5 sizes, 3 weights; long text starts at the left; a label is 1 to 3 words | centred paragraphs, capitals as labels, a line that explains what one sees |
| Colour | one colour for "do this", one for "right", one for "wrong"; the rest is ground and text | colour as decoration; the same colour for a button and a label |
| Boxes | a box only round something one can tap or that repeats | a box in a box; a box round every section |
| Pictures | the real thing: this oud, this player's hand, these letters | blobs, glows, patterns that mean nothing |
| States | empty, loading, wrong, very long name and first time are designed too | only the perfect case |

## 3. Signs that it was made without thinking (remove them)
One of them can be right when the subject asks for it. Three on a screen: start the screen again.
- **Letters:** one word in italics in a title; a full stop after a title; a small label above every title; ALL CAPS lines; letters pushed together; typewriter letters to look technical; the serif everybody uses now (Instrument Serif).
- **Boxes and lines:** everything in equal rounded cards; a box with a border in a box; a coloured bar at one side of a box; dividers between everything; pills and tags; an icon before every line.
- **Colour:** gradients and glows without a reason; five shades of see-through grey; purple.
- **Content:** a dot between three facts; numbers 01 02 03 for what is no order; a sentence that says what the button says; diagrams and tiny panels full of detail nobody needs; invented numbers.
- **Movement:** everything fades and slides up in the same way.
- **After cleaning, look again:** cream paper with thin lines and a serif title is a usual look too, when nothing of the subject is in it.
Ours on purpose, stays: the serif title and the warm dark ground (the owner likes them).

### 3b. Backgrounds and effects
There are dozens (paper, felt, wood, grain, water, blur, dots, contour lines, dithering, glass, particles). One teacher's list of nice backgrounds is another one's list of signs of AI: **the effect is never the idea.** Allowed when it comes from the oud: the grain of the wood, the rosette, the string, paper of an old score, light in a workshop. One per page, quiet. Text, note names and finger numbers never stand on it; a drawn string may cross wood, as on the real oud, when it stays clearly visible.

## 4. Movement
Ask first: how often is it seen? Hundreds of times: none. Often: only a tint. Now and then (a sheet, a new screen): short. Once (first song finished): may be special. Every movement needs a reason: where did it come from, what changed, I heard you.
| What | Time | Curve |
|---|---|---|
| press | tint at once, scale .97 to .985, 80 to 160 ms | ease-out |
| small thing opens | 125 to 250 ms, from where it was tapped, start at scale .95, never 0 | ease-out |
| new screen | 180 to 300 ms | ease-out |
| sheet | 250 to 400 ms, closing is faster | `cubic-bezier(.32,.72,0,1)` or a damped spring |
| moves on the screen | 200 to 300 ms | `cubic-bezier(.77,0,.175,1)` |
| time itself (marker, count, lane) | the speed of the music | linear |
**Small movements that show care** (each once, where it tells something; most screens need none):
| Where in our app | Movement | What makes it good |
|---|---|---|
| a note was right | the check draws itself, or the string swings out | 200 ms, does not wait for it |
| a number changes (score, cents) | the digits roll one after the other | 30 ms apart, equal width of digits, never on the tuner's live number |
| a word or icon changes (Start, Stop) | the old one blurs out while the new one comes | same width, 150 ms |
| a menu or sheet | grows from the button that was tapped | and goes back into it |
| a message | comes in 250 ms | leaves faster than it came |
| something was wrong | two or three small shakes | the last one smaller; never while playing |
| a song is finished | the one moment that may be big | once, 1 second, can be skipped |
Never ease-in for something that appears. A second tap during a movement goes on from where it is (transitions, not keyframes). One thing moves at a time. While playing nothing moves but what the music moves.
Our own values stand in the "Motion standard" of `docs/memory/teaching-and-ui/quality.md` and win where they differ.

## 5. How to build it (every time, in this order)
1. **One line:** who, what do they do here, what do they hold in their hands, what is the ONE thing. For us: a beginner, oud in both arms, phone a metre away.
2. **Look at real ones:** 2 or 3 good apps doing the same job (the team's saved pictures, see REFERENCE HUNT; more: Mobbin and Refero for app screens, Godly for show pages). Look at the whole screen and at its busiest moment, not at the advertising. Write what to borrow as a number ("the note is a third of the height"), never "the style". Do not copy their brand.
   Then **the inventory from the code, not from the picture**: every button and row the screen has now, also below the edge. Each one is ticked off in the new plan: stays, or behind which tap. What goes behind a tap is named on its row.
3. **Plan before code:** the order 1, 2, 3; a rough box drawing; which tokens; what is taken away. Is it what you would make for any app? Change that part.
4. **Three plans that really differ** (another first thing, another layout, not another colour) when a whole screen is new: one line and a box drawing each, not built. Pick by part 2, say why. Build all three only when the owner wants to choose.
5. **Build with the real content:** the longest Arabic title, 7 notes on a line, 6 strings, an empty list. **And all states, the opposite ones too** (too low, right, too high; nothing heard; first time): one state alone hides overlaps.
6. **Look at the picture yourself** at 390x844 and 320x568, and at a third of its size (order) and blurred (what stands out). Cover the name: does one still see that it is about the oud, and could one do the task? Write a list of exact faults ("gap 20 instead of 16 above Next"), mend only those. At least 2 rounds. "Looks good" is not a finding.
7. **Beside the old one and the real app.** Not clearly better: throw it away and say so.
8. A new look stays behind its switch until the owner says yes.

Weak prompt for yourself: "make the practice page more professional". Strong: "Practice, a beginner opens it with 5 minutes. First: one card 'Today: right hand, 5 min' with the only bright button. Second: 3 groups as plain rows, 56 px. Gone: 9 tiles, now behind their group. Text sizes 34, 17, 15. Longest name: The 8 maqamat."

## 6. Codex (ChatGPT, Astra)
The same page counts. In addition, from OpenAI's own guide for its models: give it the pictures as pictures, not described; fix the tokens first; low or medium thinking is enough for looks, more thinking makes it overbuilt;
let it open the page with Playwright and compare with the reference; tell it that this is an existing app whose patterns stay. Its rules for landing pages (big hero picture, one brand word) do not fit our tool screens.

## 7. When the owner sends a picture or says yes or no
Save the picture in the team's private folder of references, never in this repo. Write one line below: what they liked or not, as something one can measure. That line is worth more than any rule above.
- Sent as good (2026-12-25, eight short videos and a reel): pages with ONE real object in the middle and very big words; one flat strong colour; backgrounds with material, "less flat"; small careful movements; lists of the signs of AI. They also spoke of an account with minimalistic designs (not found yet). Read: they want it to look made by a person, simple but not empty.
- Liked (2026-12): dark wood and cream, serif title, one bright button, the big Arabic note, thin calm lines. Not liked: much bold, S1 F1 everywhere, things that jump or snap, dotted lanes, a movement on every button.

Sources: the owner's videos (charles.unemployed, designwithcloud, nicksaraevdaily, webdialt, lucca.the.develop, Khalid AlAwar), [Impeccable](https://github.com/pbakaus/impeccable), [Taste Skill](https://github.com/Leonxlnx/taste-skill), [OpenAI, designing frontends](https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4), [OpenAI, frontend prompt](https://developers.openai.com/api/docs/guides/frontend-prompt),
[Emil Kowalski, animation standards](https://github.com/emilkowalski/skills/blob/main/skills/review-animations/STANDARDS.md), [Google Research, simple and familiar designs](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/).
The numbers for gaps, sizes and shares are our choice, not a law of science. 

## 8. Tried
2026-12-25, "make the practice page more simple and professional, it should look really good", same model, once with this page and once with only `docs/memory/teaching-and-ui/quality.md`. Two judges who did not know which was which both took the one made
with this page (77 % and 65 % sure): one clear thing, looks like an oud app. Both designs went from 14 visible things to tap to 5. One trial is a sign, not proof, and the owner has not chosen yet. Its faults, now rules:
- A picture serves the action: it may not pull the eye away from the main button, and it is composed (cut on purpose, not a sliced neck), also at 320 px.
- A drawing nobody can read (24 thin lines for "8 notes, 3 strokes") is decoration. Give it a word or leave it out.
- No loose band of empty room above the main thing: 24 to 48 px under the title.

2026-12-25, Tuner, "a really good design, minimal, professional, not flat, like those cool designs", the second version of this page against the first: both blind judges took the one made with the second (65 % and 62 % sure): one focus, note, error and instruction in one circle, readable from a metre. Its faults, now rules:
- **Pretty must not measure worse.** When a scale, number or state of the old screen helped the player, the new one shows it at least as clearly (how far off, and where right is). Write down before building what the old screen does better.
- A special shape must be understood at first sight without a word. If the meaning has to be learned (a disc that must move into a ring), it needs a plain sign beside it.
- Do not draw the same thing twice (string buttons and the strings).
- What is read from a metre away is 28 px or more, also the second line ("8 cents low"), or it is left out.
- A line, arc or colour that looks like a gauge must be one, or go.
- Material in one place only: wood OR ornament OR gold, not all three.
