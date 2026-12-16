#!/usr/bin/env bash
# Delete "did not finish" .txt marker files from static/images.
# Usage: scripts/clean-txt.sh [--dry-run]
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)/static/images"

if [[ "${1:-}" == "--dry-run" ]]; then
    find "$root" -type f -name '*.txt' -print
    echo "$(find "$root" -type f -name '*.txt' | wc -l | tr -d ' ') file(s) would be deleted." >&2
else
    count=$(find "$root" -type f -name '*.txt' | wc -l | tr -d ' ')
    find "$root" -type f -name '*.txt' -delete
    echo "Deleted $count file(s)." >&2
fi
