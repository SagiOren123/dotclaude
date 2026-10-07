#!/usr/bin/env bash
# SessionStart(startup) — surface open feedback candidates, refresh them in the background.
#
# Stdout of a SessionStart hook is added to Claude's context, so this prints at most
# 5 lines and only when candidates are open; with none open it prints nothing and
# costs no tokens. Never blocks or fails a session: every path exits 0.
#
# Design: assay/research/2026-10-04-mistake-log/. Review: /retro.

set -uo pipefail

CANDIDATES="${FEEDBACK_CANDIDATES:-$HOME/.claude/logs/feedback-candidates.md}"
MINER="$HOME/.claude/skills/retro/scripts/feedback-mine"
MAX_AGE_MIN=360 # refresh at most every 6 hours

# Refresh in the background, detached from this hook's stdout so startup never waits.
if [[ -x "$MINER" ]] && [[ ! -f "$CANDIDATES" || -n "$(find "$CANDIDATES" -mmin +"$MAX_AGE_MIN" 2>/dev/null)" ]]; then
    setsid "$MINER" -o "$CANDIDATES" </dev/null >/dev/null 2>&1 &
fi

[[ -f "$CANDIDATES" ]] || exit 0
open=$(sed -n 's/^OPEN: \([0-9]*\)$/\1/p' "$CANDIDATES" | head -n 1)
[[ "${open:-0}" -gt 0 ]] 2>/dev/null || exit 0

# shellcheck disable=SC2016 # backticks are literal Markdown, not command substitution
top=$(sed -n '/^## Repeats/,/^## /p' "$CANDIDATES" | grep -o '^| `[^`]*` | [0-9]*' | head -n 3 | sed 's/^| `\([^`]*\)` | \([0-9]*\)/  - \1 (\2 sessions)/')
printf 'Feedback loop: %s open candidate(s) from past sessions. Top:\n%s\nTell the user they can review them with /retro.\n' "$open" "$top"
exit 0
