#!/usr/bin/env bash
# PreToolUse(Edit|Write) — warn when editing a deployed copy instead of its source.
#
# ~/.claude/ holds copies the catalog deploys from this repo. Editing a copy
# works until the next sync overwrites it, so the change belongs in the source.
# The catalog trackers are the authority on that mapping: this reads them rather
# than assuming custom/<kind>/ , because many rows are sourced from repos/.
#
# Advisory by default. SSOT_GUARD_MODE=deny turns it into a hard block.
# Never fails a turn: every path exits 0.

set -uo pipefail

DOTCLAUDE="${SSOT_GUARD_REPO:-$HOME/gitClones/dotclaude}"
CLAUDE_HOME="${CLAUDE_HOME:-$HOME/.claude}"
MODE="${SSOT_GUARD_MODE:-warn}"

command -v jq >/dev/null 2>&1 || exit 0

file=$(jq -r '.tool_input.file_path // empty' 2>/dev/null) || exit 0
[ -n "$file" ] || exit 0

# Only care about files inside the deployed home.
case "$file" in
  "$CLAUDE_HOME"/*) rel="${file#"$CLAUDE_HOME"/}" ;;
  *) exit 0 ;;
esac

[ -d "$DOTCLAUDE/config" ] || exit 0

# Find the catalog row whose `path:` is this file, and report its `source:`.
# Fields are ordered name/description/installed/source/path, so the source
# seen most recently in the same file is the one that belongs to this path.
source_path=$(awk -v want="$rel" '
  FNR==1 { s="" }
  /^[[:space:]]*source:[[:space:]]*/ {
    s=$0; sub(/^[[:space:]]*source:[[:space:]]*/,"",s); gsub(/"/,"",s)
  }
  /^[[:space:]]*path:[[:space:]]*/ {
    p=$0; sub(/^[[:space:]]*path:[[:space:]]*/,"",p); gsub(/"/,"",p)
    if (p==want && s!="") { print s; exit }
  }
' "$DOTCLAUDE"/config/*/*.yaml 2>/dev/null)

[ -n "$source_path" ] || exit 0

msg="$rel is a catalog-deployed copy; the next sync overwrites edits made here. Source of truth: $DOTCLAUDE/$source_path"

if [ "$MODE" = "deny" ]; then
  jq -nc --arg m "$msg" '{hookSpecificOutput:{permissionDecision:"deny"},systemMessage:$m}'
else
  jq -nc --arg m "$msg" '{systemMessage:$m}'
fi

exit 0
