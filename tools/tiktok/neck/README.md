# Oud Coach TikTok neck animation (Remotion)

A horizontal oud neck, to scale along the strings (600 mm, fretless: n half steps = 600 x (1 - 2^(-n/12)) mm from the
nut), each course in its colour, the plucked course's decaying standing wave from the finger to the bridge, a finger
marker that slides to each place, the risha's stroke, the note name with its string and finger, and a note lane that
scrolls at a constant speed. 1080x1920, 60 fps. Remotion is free for one person (remotion.dev/docs/license/pricing).

Setup (once): `npm i` here, then copy the app's fonts: `mkdir -p public/fonts && cp ../../../fonts/* public/fonts/`.
Node 20+ (Support/Tools/pw/node/bin). The browser: Playwright's chrome-headless-shell (no extra download).

Props: a JSON file with `notes` (from tools/tiktok/notes_export.mjs), `durationS`, `hook` (HTML) and `example`.

    BX=~/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell
    npx remotion still src/index.ts NeckLesson out.png --frame=200 --props=props.json --browser-executable="$BX"
    npx remotion render src/index.ts NeckLesson out.mp4 --props=props.json --browser-executable="$BX" --codec=h264 --crf=16

The sound is added after (ffmpeg): the app's oud sound from tools/tiktok/app_sound.cjs, never another player's recording.
