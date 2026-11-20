#!/usr/bin/env bash
# PostToolUse(Skill) and UserPromptSubmit — append one JSONL row per skill
# invocation: source "model" for a Skill tool call, "user" for a typed /name.
#
# Measurement only. Never blocks a tool call, never fails a turn: every path
# exits 0, so a broken jq or an unwritable log degrades to silence rather than
# taking the session down with it.
#
# Logs the skill name and, for a Skill tool call, its args. A typed prompt
# logs only the /name word: the rest is the user's message, and logging it
# would turn this into a transcript, with different privacy questions.

set -uo pipefail

LOG="${SKILL_TELEMETRY_LOG:-$HOME/.claude/logs/skill-usage.jsonl}"

command -v jq >/dev/null 2>&1 || exit 0
mkdir -p "$(dirname "$LOG")" 2>/dev/null || exit 0

jq -c --arg ts "$(date -Is)" '
  . as $in
  | if .hook_event_name == "UserPromptSubmit" then
      ((.prompt // "") | capture("^/(?<name>[A-Za-z0-9][A-Za-z0-9:_-]*)(\\s|$)")? // empty)
      | {source: "user", skill: .name, args: ""}
    else
      {source: "model", skill: (.tool_input.skill // "unknown"),
       args: ((.tool_input.args // "") | tostring | .[0:120])}
    end
  | {ts: $ts} + . + {cwd: ($in.cwd // ""), session: ($in.session_id // "")}
' >>"$LOG" 2>/dev/null

exit 0
