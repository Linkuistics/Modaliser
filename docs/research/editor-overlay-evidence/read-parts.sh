#!/usr/bin/env bash
# Run only in the owned acceptance guest. Read-only: no focus notifications.
set -euo pipefail
IFS=$'\n\t'
peer=$(cat /Users/admin/.config/modaliser/vscode/focused)
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"parts"}' |
  nc -w 1 -U "$peer"
