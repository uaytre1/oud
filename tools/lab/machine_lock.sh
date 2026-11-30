#!/bin/zsh
# One machine, two builders: a timing test (Slowly) needs the Mac quiet, a heavy job (analysing a recording) makes it
# busy. On 2026-11-30 two "wait until the other is not running" rules matched each other's own wrappers and both builders
# stood still. So: one lock, held by whoever runs.
#   tools/lab/machine_lock.sh quiet <command ...>    a timing test: waits for the lock, runs alone
#   tools/lab/machine_lock.sh heavy <command ...>    a heavy job: the same, but lets a waiting timing test go first
# Keep each heavy command short (one recording at a time), so a timing test never waits long. The lock lives outside
# the repo (Support/State/locks/machine); a lock whose process is gone is cleared by the next caller.
kind=$1; shift
[[ "$kind" == quiet || "$kind" == heavy ]] && (( $# )) || { print -u2 "usage: machine_lock.sh quiet|heavy <command ...>"; exit 2 }
L="${0:A:h}/../../../Support/State/locks"; mkdir -p "$L"
stale() { [[ -d "$1" ]] && { [[ ! -f "$1/pid" ]] && sleep 1; [[ -f "$1/pid" ]] && ! kill -0 "$(<"$1/pid")" 2>/dev/null } }
[[ "$kind" == quiet ]] && { want="$L/quiet-wants.$$"; : > "$want" }
trap '[[ -n "$want" ]] && rm -f "$want"; [[ -n "$held" ]] && rm -rf "$L/machine"' EXIT INT TERM
while :; do
  stale "$L/machine" && rm -rf "$L/machine"
  for w in "$L"/quiet-wants.*(N); do kill -0 "${w##*.}" 2>/dev/null || rm -f "$w"; done      # a waiter that died
  if [[ "$kind" == heavy ]] && [[ -n "$(print -l "$L"/quiet-wants.*(N))" ]]; then sleep 5; continue; fi
  if mkdir "$L/machine" 2>/dev/null; then print $$ > "$L/machine/pid"; print "$kind" > "$L/machine/kind"; held=1; break; fi
  sleep 5
done
[[ -n "$want" ]] && rm -f "$want" && want=
"$@"
