---
authority: plan
status: design (step 1 and the pulse being built on the Mac; sound only)
---
# Roll call: proving which written notes are real (Claude Fable, the gate, 2026-11-30)

Owner: "some notes are real from unsure some arent, you need to know, and make sure, not guess"; "find a more reliable
and consistent ways, that can apply to videos people will upload to figure out which notes are real ... maybe a
system"; "most of the ones you're doing are good which means many of them are actually real, but you dont have a way
of knowing". And of Record my oud: "making sure that what's played is what you're hearing, as a proof"; he cannot play
fast or even tremolos, and most players' videos have them.

Two minds designed this apart on the same day (the thinker's round 7 and the critic's second file, both private in
the ideas folder) and came to the same frame. This file is the gate's merge of the two and is what gets built.

## Sound only (owner, 2026-11-30, later the same day)
"build it where it works with stuff the people will upload, they wont upload videos of someone playing with their right
hand visible, nah that doesnt work". So the picture is **not** a witness in the product and no more work goes into it;
what was tried stays as a lab tool. The groups are Sound and Memory. With one group a note can be "likely" at best, so
the sound group has to carry more: the stroke's signature, and for fast playing **the pulse** (below).

## Fast strokes first: the pulse (owner's ear, the same day)
On a new video (example 19) he heard the tremolo "messed up badly": the analyzer wrote 15 notes in 4 s with gaps of 64
to 516 ms where a plain count of treble clicks finds 32, about 8 a second, repeating every 142 ms. In fast playing the
risha swings evenly, so the swing is measured first (the strongest repeat time of the treble clicks) and the strokes
are counted on it; a slot with no click is a rest and nothing is added outside a run. Proof: planted tremolos at known
rates and counts (rate within 3%, count within 1), the made exam's tremolo drills, and no run found in slow playing.

## The fault it answers
The flag `g` ("unsure") asks one question, "do the pitch readers agree on the NAME and does that pitch rise 5 dB", and
uses it for two different things. So a real stroke with a disputed name is unsure, and something that is no stroke but
has a clear pitch can be sure. Measured 2026-11-30 on the four real dev recordings: by the rise at their own name the
unsure picks sit with the placebo times (median 2 dB against 13 for sure picks and -1 for moments nobody played); by
the detectors and the count of new partials they look like strokes. So most unsure notes are real strokes with a
doubtful name, and today nothing can say so.

## Two verdicts
1. **Was a string struck here?** From the stroke's own signature, with no name: the click of the risha (treble noise
   gone in 10 ms), all partials starting together, a comb of new partials that stays 100 ms, the old sound of that
   course cut, and nothing that was already sounding getting louder (that is the phone's gain coming back).
2. **What is its name?** From the pitch readers, as today, with the maqam as a lean.
A written note is drawn by both: struck and named; struck, name open; not shown to be a stroke.

## Witnesses, in groups; a group has one voice
| Group | Witness | Proves | Absent when |
|---|---|---|---|
| Sound | the stroke's signature (above) | a string was struck at this moment | weak with singing or drums |
| Picture | the right hand in the video: movement at the stroke | a stroke within one frame; a still hand means no stroke | sound only, hand out of frame, shaking camera, over about 8 strokes a second |
| Memory | the phrase comes again in the same recording; later, a song the app knows | this note belongs to the tune | short clip, no repeat |
Helpers that only point, never vote: the rhythm's grid (a gap twice its neighbours: look for a missed stroke) and the
hand's limits (two strokes under 50 ms apart).

## Each recording sets its own bars
Its **yes**: strokes that are certain (all three detectors, alone for 250 ms), half held back. Its **no**: moments
nobody played (the middle of long notes, far from any pick). Every measure is read at both. A witness is let in to a
recording only if it fires on 90% of the held-back yes and on 3% or less of the no; let in, it says yes above the 98th
percentile of the no, no below the 2nd percentile of the yes (the yes also taken 6 and 12 dB quieter), and is silent
between. Only "90, 3, 98, 2" are the same for everyone. Under 30 certain strokes: pooled bars, and no note above "likely".

## The answer, the same every time
Two groups say yes, none says no: **proven**. One group yes, none no: **likely**. Groups disagree, or none speaks:
**to check**. Two groups say no, none yes: **not a stroke**. A tie is shown, never broken by a rule. One group alone
can never say proven or not a stroke, so a sound-only clip says plainly "sound only: likely at best".
A moment where two groups say yes and nothing is written is a **missed stroke**, counted per line.

## How the system proves itself (no ear, no chart)
1. **Planted strokes**: certain strokes cut out of a real recording and mixed back into its own ringing at known
   times, at 0, -6, -12 and -18 dB. Exact truth on that oud, room and phone. Tremolo truth comes the same way: the
   recording's own strokes planted 80-120 ms apart, since the owner cannot play one evenly.
2. **Look-alikes made on purpose**: gain coming back (a compressor), an echo (a copy 80 ms later), beating (a copy 3
   cents off), a swell of a ringing slice, knocks. A note that appears there is an added note with a known cause.
3. **Salt**: false notes written in at placebo times and certain notes taken out, then the system run blind. Later
   it runs on every upload in the app: a recording that fails its salt gets only "likely" and "to check".
4. **The hand in the picture**, per video, only where it finds 90% of the held-back certain strokes and stays quiet at
   placebo times.
5. **Full truth on real sound**: the scripted phrases of Record my oud; a slow-motion film (240 pictures a second,
   strokes counted by eye); the open guitar set recorded with one pickup per string; two devices recording one take.
6. **Do no harm**: on the made exam no true note may become "not a stroke", and no written note of a clean song
   changes. Roll call only labels until all of the above hold 99%.

## Order, each step useful alone
1. The frame on the Mac (Python, apart from the analyzer so it shares none of its faults): yes and no per recording,
   the stroke signature, the stroke verdict for every written note, with planted strokes, look-alikes and the made
   half as its tests. Material: the four real dev recordings and the 13 example videos. **Stop** if yes and no do not
   separate.
2. Candidates from a single detector, judged by the same verdict: the missed strokes (the owner's four moments in
   video 2 are the first check; three of them had one detector only).
3. The picture, on the Mac first; in the app only if half of the close-up videos let it in.
4. Memory: repeats inside the recording.
5. The screen ("Roll call": one bar of counts, a list to check with keep / drop, the hand in slow motion beside the
   sound), after the numbers and after the owner has seen a drawing.
6. Hiding "not a stroke" and writing proven missed strokes into the song: only at 99% on every proof above.

## Pass marks, fixed before any run
Planted strokes at 0 and -6 dB found 98%; look-alikes accepted 1 in 100 or fewer; "not a stroke" on a true made note:
0; false alarm at a recording's own no times 2% or less; made exam unchanged (labels only).
