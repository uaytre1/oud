---
authority: reference
status: live
---
# Every published version, and the way back

One line per version, newest first, added in the same step as the release (owner, 2026-12-23: one thing per version, so nothing is
forgotten and each can be taken back alone). Older ones: `STATE.md`. All switches and what they are set to: `tools/ci/switches.json`.

| Version | Date | What changed | Switches | Tag of the version before it |
|---|---|---|---|---|
| 990 | 2026-12-23 | Tighten only when it is likely, Slowly when the note is near | SAFE_TIGHTEN, SLOW_NOW | restore/before-990 |
| 989 | 2026-12-23 | What was too small, cut or uneven on the screens is mended | REFINE | restore/before-989 |
| 988 | 2026-12-23 | Slowly gives no red mark to a right note that first sounds mixed | MIXED_TONE | restore/before-988 |
| 987 | 2026-12-23 | Slowly gives no tick to a quick note it did not hear | PASS_SEEN | restore/before-987 |
| 986 | 2026-12-23 | In time hears a soft note exactly on the beat | BEAT_SOFT | restore/before-986 |
| 985 | 2026-12-23 | The first pluck, far off, names both strings it can be | FIRST_BOTH | restore/before-985 |
| 984 | 2026-12-23 | A string in tune no longer flashes Tighten while it rings | CALM_DIP | restore/before-984 |
| 983 | 2026-12-23 | S2 F2 is written out the first three times | SF_WORDS | restore/before-983 |
| 982 | 2026-12-23 | Who has a 5-string oud sees a neck with 5 strings | FIVE_NECK | restore/before-982 |
| 981 | 2026-12-23 | A phone on its side fits in Today's lesson too | SIDE_GUIDED | restore/before-981 |
| 980 | 2026-12-23 | Special words get their meaning where a beginner first meets them | PLAIN_WORDS | restore/before-980 |
| 979 | 2026-12-23 | In time says how many notes were right after a clean round | ROUND_COUNT | restore/before-979 |
| 978 | 2026-12-23 | Noisy room, a switch in Settings, off at first | OUD_EAR | restore/before-978 |
| 977 | 2026-12-23 | A string turned far too high no longer hears Tighten | FAR_HIGH | restore/before-977 |
| 976 | 2026-12-23 | Talk leaves no string's name behind in the tuner | CALM_OLD | restore/before-976 |
| 975 | 2026-12-23 | Slowly no longer says Clean take over a note a half step off | AGAIN_SURE | restore/before-975 |
| 974 | 2026-12-23 | The tuner follows the string while you turn the peg | TURN_LIVE | restore/before-974 |
| 973 | 2026-12-23 | The tuner knows which string you plucked, also on an oud that lies low | TUNE_NEW, ASK_LESS | restore/before-973 |
| 972 | 2026-12-23 | In time remembers the speed you had reached | SPEED_KEPT | restore/before-972 |
| 971 | 2026-12-23 | Slowly gives no tick to a quick note that was not played | PASS_SURE | restore/before-971 |
| 970 | 2026-12-23 | After a round in time the app says what it heard | ROUND_SAYS | restore/before-970 |
| 969 | 2026-12-23 | The play button of a song plays with one tap | SHOW.PLAY_PLAYS | restore/before-969 |
| 968 | 2026-12-23 | A phone on its side shows all six strings | SHOW.SIDE_NECK | restore/before-968 |
| 967 | 2026-12-23 | The help for a blocked microphone can be read to the end | HELP_WHOLE | restore/before-967 |
| 966 | 2026-12-23 | The first lesson no longer accepts the low fa as do | OWN_LOW | restore/before-966 |
| 965 | 2026-12-23 | Talk and knocks no longer show a string's name in the tuner | CALM_NAME | restore/before-965 |
| 964 | 2026-12-23 | The tuner asks before Loosen when the sound fits two strings | LOOSEN_SURE | restore/before-964 |
| 963 | 2026-12-23 | The tuner never says Tighten to a string that may be right or too high | TIGHTEN_SURE | restore/before-963 |
| 962 | 2026-12-23 | Only talking is no longer turned into a song | OUD_CHECK.TALK | restore/before-962 |
| 961 | 2026-12-23 | The rhythm of an upload is named only when its strokes prove it | RHYTHM_2 | restore/before-961 |
| 960 | 2026-12-23 | The x2 mark on the first note in Listen can be read | SHOW.MARK_DARK | restore/before-960 |
| 959 | 2026-12-23 | Listening to one line of a recording ends before the next line | LINE_EDGE | restore/before-959 |
| 958 | 2026-12-23 | An ornament moves with its note when the key moves | KEY_WITNESS.ORN_MIDI | restore/before-958 |
| 957 | 2026-12-23 | The x2 and x3 marks of an upload stand on the right notes | REPEAT_FLAG | restore/before-957 |
| 956 | 2026-12-23 | Learned lines go with their notes when an upload is updated | TICKS_FOLLOW | restore/before-956 |
| 955 | 2026-12-23 | Update the notes and Move the song keep your corrections | READ_KEEPS, MOVE_KEEPS | restore/before-955 |
| 954 | 2026-12-23 | A short upload says Possible beside its maqam | SHOW.MAQAM_FEW | restore/before-954 |
| 953 | 2026-12-23 | In time says Clean only when every note was right, and names the note that was not | CLEAN_TRUE | restore/before-953 |
| 952 | 2026-12-23 | The tuner asks which note string 5 is before any command | LOW5_ASK | restore/before-952 |
| 951 | 2026-12-23 | The tuner drops an old Tighten as soon as a new pluck lies elsewhere | OLD_WORD | restore/before-951 |
| 950 | 2026-12-23 | The finger dot glides, and In time gives a calm run-up before every new round | MOTION.DOT_GLIDE, MOTION.RUN_UP | restore/before-950 |
| 949 | 2026-12-23 | The six songs: shorter lines that end at rests, 14 corrected notes | PHRASE_LINES.ON, SONG_MEND.ON | restore/before-949 |
| 948 | 2026-12-23 | An uploaded song's maqam is called sure only when two separate checks agree | MAQAM_SURE.ON | restore/before-948 |
| 947 | 2026-12-23 | Three new ear exercises: Find the قفلة, Spot the change, Finish the melody | EAR_STUDY | restore/before-947 |
| 946 | 2026-12-23 | Count to eight ticks three times before each new round | RISHA_LADDER.REST | restore/before-946 |
| 945 | 2026-12-23 | The app listens in the tuning you set, in steps of 1 Hz | DOZAN | restore/before-945 |
| 944 | 2026-12-23 | A finished song that could not be saved is not lost any more | SAFE.UNSAVED_KEPT | restore/before-944 |
| 943 | 2026-12-23 | A calmer lesson: string and finger once, under the note | SF_CLEAN | restore/before-943 |
| 942 | 2026-12-23 | String and finger (S1 F1) under every note on every screen, with a switch in Settings | SF_ALL | restore/before-942 |
| 941 | 2026-12-23 | Uploads are never lost, doubled or silent, and are read faster with the same notes | SAFE and SAME_FAST | restore/before-941 |
| 940 | 2026-12-23 | Count to eight in Practice: several strokes on every count out, one on every count back | RISHA_LADDER | restore/before-940 |
| 939 | 2026-12-23 | Six songs from the finished lesson videos in the list; the four older songs out | SONG_SET.NEW | restore/before-939 |
| 938 | 2026-12-23 | Right names, strings and finger places on every screen; an unsure note or maqam is never shown as sure | SHOW | restore/before-938 |
| 937 | 2026-12-23 | uploads: a tremolo no longer swallows the single notes before it or a neighbour of another pitch; it starts where the player's strokes start. No note changes | TREM_TRIM | restore/before-937 |
| 936 | 2026-12-23 | the tuner: a fading string stays that string. The lower strings hum an octave under it, and string 2 was called string 5 in 37 to 49 % of its ringing on the owner's oud; now 0 to 5 % | RING_UNDER | restore/before-936 |
| 935 | 2026-12-23 | uploads: a tremolo (×N رش) is shown only when its picks are really in the sound; before, a chip could say ×17 where five were played. No note changes | TREM_TRUE | restore/before-935 |
| 934 | 2026-12-23 | the tuner: leaving the app and coming back listens again; before, it stayed on "Starting…" with no microphone and no button. Also: a microphone that arrives paused is asked for again, two starts at once open only one | TUNER_RETURN | restore/before-934 |
| 933 | 2026-12-23 | the tuner: a microphone the phone took away (a call, another app, a new audio route) is opened again by itself; before, the tuner stayed deaf and said nothing | MIC_BACK | restore/before-933 |
| 932 | 2026-12-23 | uploads: a si or mi that the player turns half flat (or back) for a phrase gets that shade there; before, one shade was written for the whole song | SHADE_RUN (UNSURE_KEEP comes along switched off) | restore/before-932 |
| 931 | 2026-12-23 | note editor for uploads: a wrong note can get its right name, another octave, be split in two or taken out, with the recording beside the app's notes | NOTE_CHANGE | restore/before-931 |
| 930 | 2026-12-23 | three cut or covered places: the hamza over a song title, the big note name under the row in Listen, "Skip tuning" once a string is heard | none, style only (CLIP_1223 marks the lines); way back = the tag | restore/before-930 |
| 929 | 2026-12-23 | the tuner never tells a string that is too high to tighten; when two strings fit the sound it asks which one | SURE_STRING, TUNE_THIRD_CHECK | restore/before-929 |
| 928 | 2026-12-23 | an emptied line no longer breaks the app; Listen plays the line on the screen; safe start | LAST_NOTE, SAME_LINES, SAFE_START | restore/before-928 |
| 927 | 2026-12-22 | the tuner hears an oud tuned low, and pairs that do not match | TUNE_HALF_CHECK, TUNE_PAIR_BEAT | restore/before-927 |
| 926 | 2026-12-22 | the new look: first screen, Songs, song page | DESIGN_1222 | restore/before-926 |
| 925 | 2026-12-22 | a full phone no longer loses saved uploads | OLD_UPLOADS_SAFE | restore/before-925 |
| 924 | 2026-12-19 | a quicker tuner answer | TUNE_QUICK | restore/before-924 |
| 923 | 2026-12-19 | the rhythm of an upload | RHYTHM | restore/before-923 |
| 922 | 2026-12-19 | the expressive pluck sound | ASTRA.EXPRESSIVE | restore/before-922 |
| 921 | 2026-12-19 | Simple mode keeps playable repeats as xN; the TikTok end sound is skipped | SIMPLE_XN, END_CUE | restore/before-921 |
| 920 | 2026-12-19 | four Studio features | ASTRA (SEARCH, SPEEDS, CONTRAST, PHRASE_LOOP) | restore/before-920 |
| 919 | 2026-12-19 | two looks in Settings: Recital and Songbook | LOOKS | restore/before-919 |

**Take one thing back:** set its switch to false, give it a new build number, run `node tools/ci/fit.mjs`, publish.
**Take a whole version back:** `git revert` its commits (never rewrite `main`), a new build number, the same checks. Phones only move forward to a new number.
