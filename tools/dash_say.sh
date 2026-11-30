#!/bin/zsh
# The gate's side of the live board's conversation (dash/index.html, "Talk to me").
#   tools/dash_say.sh "<text>"      answer the owner: shows in the board's conversation (and nowhere public)
#   tools/dash_say.sh --file <sound> "<text>"   a notes-alone sample of HIS OWN plucks, played in the conversation (never another
#                                   player's recording: that would hand third-party audio to an outside service)
#   tools/dash_say.sh --link        print his private link to the board (the key rides after the #, never in the repo)
# His messages and answers arrive through tools/dash_inbox.py --wait (keep it running in the background).
# The key is the board's own private channel, kept in Support/State/config; this script only reads it.
CFG="${0:A:h}/../../Support/State/config"; T="$(tr -d '[:space:]' < "$CFG/ntfy-dash-topic")"
[[ -n "$T" ]] || { print -u2 "no chat channel configured"; exit 1 }
if [[ "$1" == "--link" ]]; then print "https://uaytre1.github.io/oud/dash/#t=$T"; exit 0; fi
if [[ "$1" == "--file" ]]; then        # a sound for his ear, shown with a player in the conversation; ntfy keeps it 3 hours
  f="$2"; shift 2; [[ -f "$f" ]] || { print -u2 "no such file: $f"; exit 2 }
  /usr/bin/curl -fsS -T "$f" -H "Filename: ${f:t}" -H "Title: Claude" -H "Tags: robot" -H "Message: $*" "https://ntfy.sh/$T" >/dev/null && print "sent ${f:t}"; exit $?
fi
(( $# )) || { print -u2 'usage: dash_say.sh "<text>" | --file <sound file> "<text>" | --link'; exit 2 }
/usr/bin/curl -fsS -H "Title: Claude" -H "Tags: robot" --data-binary "$*" "https://ntfy.sh/$T" >/dev/null && print "said"
