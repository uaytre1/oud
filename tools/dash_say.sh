#!/bin/zsh
# The gate's side of the live board's conversation (dash/index.html, "Talk to me").
#   tools/dash_say.sh "<text>"      answer the owner: shows in the board's conversation (and nowhere public)
#   tools/dash_say.sh --link        print his private link to the board (the key rides after the #, never in the repo)
# His messages and answers arrive through tools/dash_inbox.py --wait (keep it running in the background).
# The key is the board's own private channel, kept in Support/State/config; this script only reads it.
CFG="${0:A:h}/../../Support/State/config"; T="$(tr -d '[:space:]' < "$CFG/ntfy-dash-topic")"
[[ -n "$T" ]] || { print -u2 "no chat channel configured"; exit 1 }
if [[ "$1" == "--link" ]]; then print "https://uaytre1.github.io/oud/dash/#t=$T"; exit 0; fi
(( $# )) || { print -u2 'usage: dash_say.sh "<text>" | --link'; exit 2 }
/usr/bin/curl -fsS -H "Title: Claude" -H "Tags: robot" --data-binary "$*" "https://ntfy.sh/$T" >/dev/null && print "said"
