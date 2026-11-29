#!/bin/zsh
set -eu

repo=$(cd -- "$(dirname -- "$0")/../.." && pwd)
support="$repo/../Support"
recording=${1:-}
if [[ -z "$recording" ]]; then
  recording=$(osascript -e 'POSIX path of (choose file with prompt "Choose an oud audio or video recording")') || exit 0
fi

day=$(date +%Y-%m-%d)
stamp=$(date +%H%M%S)
out="$support/State/review/$day-catalog/$stamp-$$"
"$support/Tools/python-oud" "$repo/tools/lab/prepare_catalog.py" "$recording" "$out"
open "$out/Review.html"
