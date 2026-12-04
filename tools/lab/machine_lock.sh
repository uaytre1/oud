#!/bin/zsh
# One machine, two builders: a timing test (Slowly) needs the Mac quiet, a heavy job (analysing a recording) makes it
# busy. On 2026-11-30 two "wait until the other is not running" rules matched each other's own wrappers and both builders
# stood still. So: one lock, held by whoever runs.
#   tools/lab/machine_lock.sh quiet <command ...>    a timing test: waits for the lock, runs alone
#   tools/lab/machine_lock.sh heavy <command ...>    a heavy job: lets a waiting timing test go first
#   tools/lab/machine_lock.sh low <command ...>      the tester's long runs: a heavy job that starts only when NO heavy
#                                                    job is running, so a builder always finds a free slot or waits for
#                                                    one file at most
# Since 2026-12-04 (the lead): TWO heavy jobs may run at once (MACHINE_HEAVY=<n> changes it). A heavy job is one core
# and under 100 MB, the Mac has six cores, and with one slot a 3-minute check waited 32 minutes behind the other
# builder's. A timing test still runs alone: it takes "machine", new heavy jobs wait, and it starts when the heavy
# slots are empty.
# Keep each heavy command short (one recording at a time), so a timing test never waits long. The lock lives outside
# the repo (Support/State/locks); a lock whose process is gone is cleared by the next caller.
kind=$1; shift
[[ "$kind" == quiet || "$kind" == heavy || "$kind" == low ]] && (( $# )) || { print -u2 "usage: machine_lock.sh quiet|heavy|low <command ...>"; exit 2 }
L="${0:A:h}/../../../Support/State/locks"; mkdir -p "$L"
H=${MACHINE_HEAVY:-2}
stale() { [[ -d "$1" ]] && { [[ ! -f "$1/pid" ]] && sleep 1; [[ -f "$1/pid" ]] && ! kill -0 "$(<"$1/pid")" 2>/dev/null } }
sweep() { local d; for d in "$L/machine" "$L"/heavy.*(N); do stale "$d" && rm -rf "$d"; done }
[[ "$kind" == quiet ]] && { want="$L/quiet-wants.$$"; : > "$want" }
trap '[[ -n "$want" ]] && rm -f "$want"; [[ -n "$held" ]] && rm -rf "$held"' EXIT INT TERM
while :; do
  sweep
  for w in "$L"/quiet-wants.*(N); do kill -0 "${w##*.}" 2>/dev/null || rm -f "$w"; done      # a waiter that died
  if [[ "$kind" == quiet ]]; then
    if mkdir "$L/machine" 2>/dev/null; then
      print $$ > "$L/machine/pid"; print quiet > "$L/machine/kind"; held="$L/machine"
      while [[ -n "$(print -l "$L"/heavy.*(N))" ]]; do sweep; sleep 2; done                  # the heavy jobs finish first
      break
    fi
  elif [[ -z "$(print -l "$L"/quiet-wants.*(N))" && ! -d "$L/machine" ]] && { [[ "$kind" == heavy ]] || [[ -z "$(print -l "$L"/heavy.*(N))" ]] }; then
    for s in {1..$H}; do
      if mkdir "$L/heavy.$s" 2>/dev/null; then print $$ > "$L/heavy.$s/pid"; held="$L/heavy.$s"; break; fi
    done
    if [[ -n "$held" ]]; then
      [[ -d "$L/machine" ]] || break                                                         # a timing test came in at the same moment: give the slot back
      rm -rf "$held"; held=
    fi
  fi
  sleep 5
done
[[ -n "$want" ]] && rm -f "$want" && want=
"$@"
