#!/usr/bin/env bash
# SessionStart(compact) — re-emit the model-invocable skill index after a compaction.
#
# Claude Code re-injects most startup content after compaction: project-root
# CLAUDE.md, unscoped rules, auto memory, and the body of each skill already
# invoked. The skill *listing* is the documented exception — it is not
# re-injected, so after the first compaction the model can no longer see which
# of the installed skills it could invoke. Only skills it already used stay
# reachable. With ~80 catalog-installed skills that is most of the catalog
# going quiet in exactly the long sessions the catalog exists to serve.
#
# stdout on a SessionStart hook becomes context Claude sees, so rebuilding the
# one-line-per-skill listing from disk restores auto-invocation.
#
# Additive only: it writes context, never blocks a turn. Every path exits 0, so
# a parse failure or an unreadable skills dir degrades to silence rather than
# taking the session down with it.
#
# Wiring (catalog sync neither copies this file nor touches settings.json):
#
#   "SessionStart": [{ "matcher": "compact",
#     "hooks": [{ "type": "command", "command": "~/.claude/hooks/skill-index-refresh.sh" }] }]
#
# Env:
#   CLAUDE_HOME              skills root (default ~/.claude)
#   SKILL_INDEX_MAX_BYTES    budget for the emitted listing (default 16000, ~4k tokens)
#   SKILL_INDEX_DESC_CHARS   per-skill description truncation (default 160)

set -uo pipefail

SKILLS_DIR="${CLAUDE_HOME:-$HOME/.claude}/skills"
MAX_BYTES="${SKILL_INDEX_MAX_BYTES:-16000}"
DESC_CHARS="${SKILL_INDEX_DESC_CHARS:-160}"

[ -d "$SKILLS_DIR" ] || exit 0

# One "<name>\t<description>" row per model-invocable skill.
#
# Parses only the YAML frontmatter, and only the four fields that decide
# whether a skill is in the startup listing and what it says there:
#   name / description / when_to_use  — what the model matches against
#   disable-model-invocation: true    — kept OUT of the listing by design;
#                                       re-injecting it would make a
#                                       user-only skill model-invocable.
# Block scalars (`description: >` or `: |`) are folded onto one line.
rows=$(
  for skill in "$SKILLS_DIR"/*/SKILL.md; do
    [ -f "$skill" ] || continue
    awk -v dir="$(basename "$(dirname "$skill")")" '
      function flush(  v) { if (key != "") { val[key] = val[key] buf; buf = ""; key = "" } }
      /^---[[:space:]]*$/ { if (++fence == 1) next; else exit }
      fence != 1 { next }

      # A new top-level key ends whatever block scalar was open.
      /^[A-Za-z_-]+:/ {
        flush()
        k = $0; sub(/:.*/, "", k)
        v = $0; sub(/^[A-Za-z_-]+:[[:space:]]*/, "", v)
        if (k != "name" && k != "description" && k != "when_to_use" && k != "disable-model-invocation") next
        if (v == ">" || v == "|" || v == ">-" || v == "|-") { key = k; buf = "" }
        else { gsub(/^["'"'"']|["'"'"']$/, "", v); val[k] = v }
        next
      }

      # Continuation line of an open block scalar.
      key != "" && /^[[:space:]]+/ {
        line = $0; sub(/^[[:space:]]+/, "", line)
        buf = (buf == "" ? line : buf " " line)
        next
      }
      key != "" { flush() }

      END {
        flush()
        if (val["disable-model-invocation"] ~ /^[Tt]rue$/) exit
        name = (val["name"] != "" ? val["name"] : dir)
        desc = val["description"]
        if (val["when_to_use"] != "") desc = (desc == "" ? val["when_to_use"] : desc " " val["when_to_use"])
        gsub(/[[:space:]]+/, " ", desc)
        sub(/^ /, "", desc); sub(/ $/, "", desc)
        if (desc == "") exit
        printf "%s\t%s\n", name, desc
      }
    ' "$skill"
  done | sort
)

[ -n "$rows" ] || exit 0

listing=$(
  printf '%s\n' "$rows" | awk -F'\t' -v max="$MAX_BYTES" -v cut="$DESC_CHARS" '
    {
      desc = $2
      if (length(desc) > cut) desc = substr(desc, 1, cut - 1) "…"
      line = "- " $1 ": " desc
      if (used + length(line) + 1 > max) { skipped++; next }
      used += length(line) + 1
      print line
    }
    END { if (skipped) print "- (" skipped " more not listed: index budget reached)" }
  '
)

[ -n "$listing" ] || exit 0

cat <<TXT
Skill index restored after compaction.

Compaction re-injects CLAUDE.md, unscoped rules, auto memory and the bodies of
skills already invoked, but not the listing of skills available to invoke — so
without this, only skills used before the compaction stay reachable. These are
the model-invocable skills installed in $SKILLS_DIR. Invoke one with the Skill
tool when its description fits the task, exactly as at session start. Skills
marked user-only are deliberately absent.

$listing
TXT

exit 0
