#!/usr/bin/env bash
# PostToolUse(Skill) — append one JSONL row per skill invocation.
#
# Measurement only. Never blocks a tool call, never fails a turn: every path
# exits 0, so a broken jq or an unwritable log degrades to silence rather than
# taking the session down with it.
#
# Logs the skill name and its args, not the prompt that triggered it. Args are
# the user's own words and stay short; the full prompt would turn this into a
# transcript, which is a different thing with different privacy questions.

set -uo pipefail

LOG="${SKILL_TELEMETRY_LOG:-$HOME/.claude/logs/skill-usage.jsonl}"

command -v jq >/dev/null 2>&1 || exit 0
mkdir -p "$(dirname "$LOG")" 2>/dev/null || exit 0

jq -c --arg ts "$(date -Is)" '{
  ts:      $ts,
  skill:   (.tool_input.skill // "unknown"),
  args:    ((.tool_input.args // "") | tostring | .[0:120]),
  cwd:     (.cwd // ""),
  session: (.session_id // "")
}' >> "$LOG" 2>/dev/null

exit 0
