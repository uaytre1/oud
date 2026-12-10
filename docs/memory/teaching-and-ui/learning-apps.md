# What successful learning apps do, and what Oud Coach takes from them

Researched 2026-12-11 (Claude, the owner asked: "research other successful apps' design and how they teach and make
people use it, stay, and feel comfortable"). Sources are at the end; most are the companies' own pages and reviews, so
the numbers are their claims, not independent studies. Read this before changing Today, the path or the practice loop.

## The patterns, app by app

| App | What it does | Evidence |
|---|---|---|
| Duolingo | **One path, no choosing** ("learners were not sure they were using it the best way"); old material comes back on a schedule inside the path. | Own blog and press, 2022 redesign |
| Duolingo | **Streak with slack**: a day counts if you did anything; Streak Freezes (up to 2) save it. Research they cite: a little slack motivates more than strict rules. Learners with a 7-day streak are 2.4x more likely to come back the next day. | Duolingo blog |
| Duolingo | Short lesson, then a reward right away (XP, a streak milestone animation). | Duolingo blog |
| Melodics | **5 minutes a day beats long sessions**; the daily goal is a 5-minute minimum. Missed days never reset your place. | Melodics site |
| Melodics | **Lessons practise, Stages prove**: separate places to practise and to show it. A fresh set every Monday matched to your level. One goal per session (rhythm, or timing, or a movement). | Melodics support |
| Rocksmith | **Riff Repeater**: loop a hard part, slow it, and when played without a miss, more notes are added (dynamic difficulty) until it is the real thing at full speed. Criticism: adding notes mid-song without warning feels unfair. | Reviews, developer quotes |
| Fender Play | **A first recognisable riff fast** (their claim: 22 minutes); lessons under 2-3 minutes; song-based goals; streak reminders; a community. | Fender, reviews |
| Simply Piano | Milestones you can feel: 3 notes in 15 min, a basic song in 45 min, both hands in days. Instant feedback on every note. Reviewers: plateaus after the novelty. | JoyTunes, reviews |
| Yousician | Listens and grades every note live (green right, red wrong, a third colour for close); missions, stars, weekly challenges. | Yousician, reviews |
| Research | Interleaving (mixing pieces) slows practice but helps long-term learning in music; spacing in music is barely studied. | Carter & Grahn 2016 |

## What Oud Coach already has (2026-12-11)
- One path and a ~10-minute **Today's lesson** that ends on his song (Duolingo path, Melodics session).
- **Loop**, speed up when clean, slower after two misses, next line at full speed (Rocksmith Riff Repeater, speed part).
- **Your hard notes** drill and **Remember line N** / yesterday's line (Duolingo reviews, interleaving).
- Live feedback per note with green / red / amber close (Yousician), Abu Rami's three checks after a take.
- Slowly (practise) and In time (prove) (Melodics lessons and stages).

## The owner's answer (2026-12-11)
Gaps 2-6 below are side work to him. What matters is that playing works: the app hears him right live, the songs are
right, and the tuner beats a piano tuner. Take from these apps what makes live playing feel fair (Yousician's instant
right/close/wrong, Rocksmith's loop and slow-down), not their streak and reward mechanics.

## The gaps, in order of what helps him most
1. **A visible streak with slack** (Duolingo, Melodics): a day counts if he played anything; one missed day a week
   does not break it; shown on Today as the week's days. **Done 2026-12-11.10** (WEEK_STREAK, `js/app.js`).
2. **A short day** (Melodics 5 minutes): when busy, a 5-minute lesson (warm-up + his song's current line in time) still
   keeps the streak.
3. **A moment at the end** (Duolingo): finishing today's lesson shows the days in a row and one thing that got better
   (speed reached, line learned), instead of only "Lesson complete".
4. **Level up a line** (Rocksmith): once a line is clean at full speed with main notes only, offer the same line with
   all its notes, said before it starts (never changed mid-take, the critics' point).
5. **Milestones he can feel** (Simply Piano, Fender): first line learned, first song intro learned, first maqam scale
   in time, each marked once.
6. **Weekly fresh set** (Melodics Monday): the maqam of the week exists; a weekly goal tied to it could follow.

Rejected for now: leagues, gems, buying back streaks (pressure and money mechanics; the owner is one learner who
judges by ear), push reminders (a web app on iPhone needs a server for push).

## Sources
- Duolingo, streak and habit research: https://blog.duolingo.com/how-duolingo-streak-builds-habit ,
  https://blog.duolingo.com/improving-the-streak , https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals
- Duolingo path redesign: https://blog.duolingo.com/new-duolingo-home-screen-design ,
  https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655
- Melodics: https://melodics.com/practice , https://support.melodics.com/en/articles/13876438-your-guide-to-progress-in-melodics
- Rocksmith: https://www.gamespot.com/reviews/rocksmith-2014-edition-review/1900-6415495/ , https://en.wikipedia.org/wiki/Rocksmith
- Fender Play: https://www.fender.com/newsroom/271772-fender-introduces-digital-learning-platform-fender-play/ ,
  https://www.guitarworld.com/features/i-used-fender-play-for-8-weeks-to-learn-the-guitar-from-scratch-heres-how-i-got-on
- Simply Piano: https://welcome.hellosimply.com/learnpiano
- Yousician: https://yousician.com/lp/piano , https://medium.com/music-tech-alliance/yousician-f8ff8bbdde66
- Interleaved practice in music: https://www.frontiersin.org/articles/10.3389/fpsyg.2016.01251/full
