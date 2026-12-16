#!/usr/bin/env bash
# Oud Coach TikTok lesson video: ONE command from a song's data to the finished, checked MP4.
# The standard it follows: docs/memory/teaching-and-ui/tiktok-video-standard.md (read it first).
#
# usage: tools/tiktok/make_video.sh <song-id> <version-id> <pass-id> <video-id> "<title ar>" "<subtitle ar>" [tail_s=1.1] [speed=1] [cards=auto] [max_s=0]
# speed 0.75 = the slow lesson version (75 % speed, the same pitch): name it <video-id>-slow75
# cards: auto (the song's own speed decides: slow = gradual scrolling, fast = still 4-card pages), pages or scroll
# max_s > 0: only the notes that start within max_s seconds (a long pass cut at a note; videos are 12-20 s)
# A song made from a video: MYSONG=<path to its song.json> tools/tiktok/make_video.sh <its id> <version> <pass> ... (the id,
# version and pass inside that song.json; the file is copied into data/ so the video can always be made again)
# e.g.   tools/tiktok/make_video.sh hob-eih player-4 p1 v01-hob-eih-line1 "حب إيه" "مقام بياتي"
#
# Writes into Support/State/marketing/videos/<video-id>/ (never into git), the folder layout of the standard:
#   final/  <video-id>.mp4 (the file to upload), checks.txt, check_tiktok_overlay.jpg, still_*.jpg
#   data/   notes.json, notes.csv, line.txt, props.json, app_sound.wav (how it was made)
#   post/   captions.txt, hooks.txt, pinned.txt (written by hand for the upload; the script never touches it)
#   review/ pictures sent to the owner while deciding;   _archive/ anything superseded
set -euo pipefail
SONG=$1; VER=$2; PASS=$3; VID=$4; TITLE=$5; SUB=$6; TAIL=${7:-1.1}; SPEED=${8:-1}; CARDS=${9:-auto}; MAXS=${10:-0}
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
# the team folder is the nearest folder above the repo that holds Support/Tools (works from a worktree too)
TEAM="$REPO"; while [ "$TEAM" != "/" ] && [ ! -d "$TEAM/Support/Tools" ]; do TEAM="$(dirname "$TEAM")"; done
[ -d "$TEAM/Support/Tools" ] || { echo "Support/Tools not found above $REPO"; exit 1; }
TOOLS="$TEAM/Support/Tools"
OUT="$TEAM/Support/State/marketing/videos/$VID"
FF=/opt/homebrew/bin/ffmpeg; FP=/opt/homebrew/bin/ffprobe
BX=$(ls -d "$HOME"/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-mac-arm64/chrome-headless-shell | tail -1)
export PATH="$TOOLS/pw/node/bin:$PATH" NODE_PATH="$TOOLS/pw/node_modules"
FPS=60
# HIT=0: the opening and pluck effects off (default on; the owner, 2026-12-16: "apply for now, with a switch off button")
if [ "${HIT:-1}" = 0 ]; then OPTS=$(python3 -c "import json,os; print(json.dumps(dict(json.loads(os.environ.get('OPTS') or 'null') or [], hit=False)))"); export OPTS; fi
DATA="$OUT/data"
mkdir -p "$OUT/final" "$DATA" "$OUT/post" "$OUT/review"
if [ -n "${MYSONG:-}" ]; then [ "$(cd "$(dirname "$MYSONG")" && pwd)/$(basename "$MYSONG")" = "$DATA/song.json" ] || cp "$MYSONG" "$DATA/song.json"; export MYSONG="$DATA/song.json"; fi
avail=$(df -g / | awk 'NR==2{print $4}'); [ "$avail" -ge 10 ] || { echo "less than 10 GB free: stop"; exit 1; }

echo "1/6 notes from the app's own data (js/library.js buildPass)"
node "$REPO/tools/tiktok/notes_export.mjs" "$SONG" "$VER" "$PASS" "$DATA" "$FPS" "$SPEED" "$MAXS"
COUNTIN=$(python3 -c "import json,os;print(int(json.loads(os.environ.get('OPTS','{}')).get('countIn',True)))")
LEAD=0   # COUNTFIRST=1 (a sample, 2026-12-15): three ticks, then the song; CLICKS=1: a soft tick under the song that follows the player
if [ "${COUNTFIRST:-0}" = 1 ]; then read -r BEAT DUR LEAD <<< "$(python3 "$REPO/tools/tiktok/beat.py" "$DATA/notes.json" --count-first)"; T1=$(python3 -c "print($DUR-$BEAT)"); echo "    the count first: the song starts at $LEAD s, ends at $DUR"
elif [ "$COUNTIN" = 1 ]; then read -r BEAT DUR T1 T2 T3 <<< "$(python3 "$REPO/tools/tiktok/beat.py" "$DATA/notes.json" "$FPS" "${TICKS:-3}")"; echo "    beat $BEAT s; ticks at $T1 ${T2:-} ${T3:-}; ends at $DUR (the replay's first note is the next beat)"
else BEAT=0; DUR=$(python3 -c "import json,math;d=json.load(open('$DATA/notes.json'));e=min(d['end_s']+$TAIL,d['notes'][-1]['t_on']+1.6);print(math.ceil(round(e*$FPS,6))/$FPS)")   # a whole number of frames; at most 1.6 s after the last note STARTS (critique round 2: v02 had a 2.2 s ringing tail); only for a video without the ticks
fi

echo "2/6 the app's oud sound (his plucks), first attack at 0.000 s, $DUR s"
node "$REPO/tools/tiktok/app_sound.cjs" "$SONG" "$VER" "$PASS" "$DATA/app_sound.wav" "$DUR" "$LEAD" "$SPEED" "$MAXS"

echo "3/6 props"
BEAT=$BEAT python3 - "$DATA" "$DUR" "$TITLE" "$SUB" "$CARDS" <<'EOF'
import json, sys
out, dur, title, sub, cards = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
d = json.load(open(out + '/notes.json'))
import os
opts = json.loads(os.environ.get('OPTS', '{}'))  # OPTS='{"carry":true}' etc. (timeline.ts Opts); default: the standard
if float(os.environ.get('BEAT') or 0): opts['beat'] = float(os.environ['BEAT'])  # the title hook comes home on the third tick
json.dump({'notes': d['notes'], 'durationS': dur, 'hook': '', 'example': False, 'look': 'A3', 'title': title, 'sub': sub, 'cards': cards, 'opts': opts},
          open(out + '/props.json', 'w'), ensure_ascii=False)
EOF

echo "4/6 render (Remotion, look A3, 1080x1920, $FPS fps)"
cd "$REPO/tools/tiktok/neck"
[ -d node_modules ] || npm ci
mkdir -p public/fonts && cp "$REPO"/fonts/*.woff2 "$REPO"/fonts/fonts.css public/fonts/
npx remotion render src/index.ts NeckLesson "$OUT/final/.silent.mp4" --props="$DATA/props.json" --browser-executable="$BX" \
  --codec=h264 --video-bitrate=16M --x264-preset=slow --pixel-format=yuv420p --color-space=bt709 --concurrency=2 --log=error   # the upload master (owner, 2026-12-15: higher quality): ~16 Mbps so TikTok re-encodes from a rich source; limited range, BT.709

echo "5/6 sound to -14 LUFS (two-pass loudnorm, true peak -1 dBTP), the last note rings out, mux"
# with the ticks the last note rings out over two beats under them; without them a 0.6 s fade
read -r FS FD <<< "$(python3 -c "print(*(($T1-$BEAT*0.25, 2*$BEAT) if $COUNTIN and not ${COUNTFIRST:-0} else ($T1-0.1, 0.8) if ${COUNTFIRST:-0} else ($DUR-0.6, 0.6)))")"
$FF -v error -y -i "$DATA/app_sound.wav" -t "$DUR" -af "afade=t=out:st=$FS:d=$FD" -c:a pcm_s24le "$OUT/final/.raw.wav"
# the count-in's ticks (owner, 2026-12-15: "tick tick tick then starts", at the end so the replay starts on them): the app's
# own metronome click (js/audio.js click: a 1200 Hz blip, 2 ms attack, gone in 50 ms), three, one beat of the song apart
# (owner, 2026-12-15: slower, and no written countdown), added after the fade so they stay full; the replay's first note
# is the next beat. Placed to the sample (S after the number), not to the millisecond.
if [ "${COUNTFIRST:-0}" = 1 ] || [ "${CLICKS:-0}" = 1 ]; then
  python3 "$REPO/tools/tiktok/beat.py" "$DATA/notes.json" --follow > "$DATA/beats.txt"
  "$TOOLS/python-oud" "$REPO/tools/tiktok/add_clicks.py" "$OUT/final/.raw.wav" "$DATA/beats.txt" "$LEAD" "${CLICKS:-0}"
fi
if [ "$COUNTIN" = 1 ] && [ "${COUNTFIRST:-0}" != 1 ]; then
  T2=${T2:-99}; T3=${T3:-99}   # TICKS=1 or 2: the missing ticks fall after the end
  S1=$(python3 -c "print(round($T1*48000))")S; S2=$(python3 -c "print(round($T2*48000))")S; S3=$(python3 -c "print(round($T3*48000))")S
  TICK="aevalsrc='0.45*sin(2*PI*1200*t)*exp(-t/0.012)':d=0.06:s=48000"
  $FF -v error -y -i "$OUT/final/.raw.wav" -f lavfi -i "$TICK" -f lavfi -i "$TICK" -f lavfi -i "$TICK" -filter_complex \
    "[1]adelay=$S1:all=1[a];[2]adelay=$S2:all=1[b];[3]adelay=$S3:all=1[c];[0][a][b][c]amix=inputs=4:duration=first:normalize=0" \
    -c:a pcm_s24le "$OUT/final/.ticks.wav" && mv "$OUT/final/.ticks.wav" "$OUT/final/.raw.wav"
fi
LN=$($FF -hide_banner -i "$OUT/final/.raw.wav" -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | python3 -c "import sys,json;t=sys.stdin.read();d=json.loads(t[t.rindex('{'):t.rindex('}')+1]);print('measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s'%(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset']))")
$FF -v error -y -i "$OUT/final/.silent.mp4" -i "$OUT/final/.raw.wav" -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1:LRA=11:${LN}:linear=true,aresample=48000" -c:a aac -b:a 320k -ac 2 -ar 48000 -shortest -movflags +faststart \
  -metadata title="$TITLE" "$OUT/final/$VID.mp4"
rm -f "$OUT/final/.silent.mp4" "$OUT/final/.raw.wav"

echo "6/6 checks"
F="$OUT/final/$VID.mp4"
{
  echo "file: $F ($(du -h "$F" | cut -f1))"
  echo "video: $($FP -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,pix_fmt,color_range,color_space,r_frame_rate,nb_read_frames -of csv=p=0 "$F")  (expect h264,1080,1920,yuv420p,tv,bt709,60/1,$(python3 -c "print(round($DUR*$FPS))"))"
  echo "loudness: $($FF -hide_banner -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tr -s ' ' | tr '\n' ' ')  (expect I -14 +-0.5 LUFS, peak <= -1)"
  echo "sync:"; "$TOOLS/python-oud" "$REPO/tools/tiktok/check_sync.py" "$DATA/notes.json" "$F" --fps $FPS | tail -3
  echo "pages (standard section 3):"; python3 "$REPO/tools/tiktok/check_pages.py" "$DATA/notes.json" || echo "PAGE CHECK FAILED"
  echo "layout (standard section 12):"; PATH="$(dirname "$FF"):$PATH" "$TOOLS/python-oud" "$REPO/tools/tiktok/measure_layout.py" "$F" 3.4 || echo "LAYOUT CHECK FAILED"
} | tee "$OUT/final/checks.txt"
R=""; for y in 1012 1180 1349 1508 1676 1862; do R="$R,drawbox=x=916:y=$((y-50)):w=104:h=100:color=white@0.28:t=fill,drawbox=x=60:y=$((y-50)):w=104:h=100:color=white@0.28:t=fill"; done   # the rail as measured in TikTok upload preview (2026-12-15), right (English) and left (Arabic)
$FF -v error -y -ss 3.3 -i "$F" -frames:v 1 -vf "drawbox=x=0:y=0:w=1080:h=240:color=red@0.30:t=fill,drawbox=x=0:y=1680:w=1080:h=240:color=red@0.30:t=fill$R" -q:v 2 "$OUT/final/check_tiktok_overlay.jpg"
for s in 0.6 3.4 $(python3 -c "print(round($DUR-1.0,2))"); do $FF -v error -y -ss "$s" -i "$F" -frames:v 1 -q:v 2 "$OUT/final/still_${s}s.jpg"; done
echo "done: $F"
