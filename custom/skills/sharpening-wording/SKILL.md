---
name: sharpening-wording
description: |
  Sharpens vague or bloated wording into precise, information-dense phrasing for PRDs, todos,
  commit messages, code comments, and other technical writing (including CLAUDE.md rules and
  agent prompts). Reviews the given text or file with judgment (not lookup), then returns a
  table of phrase → sharper replacement → reason, editing only on confirmation. Use ONLY when
  the user explicitly asks to "sharpen this wording," "tighten this phrasing," or "make this
  more precise" — do NOT trigger automatically just because the user is writing a PRD, todo,
  commit message, comment, or prompt.
---

# Sharpening Wording

## Step 1 — Determine the target

- Text pasted inline by the user
- A file path the user references
- If neither is given, the most recent draft in this conversation

## Step 2 — Review with judgment

Read [reference.md](reference.md). Look for vagueness, hedging, filler, and unmeasurable claims.
It's vocabulary to reach for when a swap is genuinely warranted, not a table to mechanically
pattern-match — don't force a glossary word onto phrasing that's already precise. (If the target
is a SKILL.md and the concern is specifically established "leading word" vocabulary rather than
filler/hedges, see the `writing-great-skills` skill instead — that's its territory, not this
one's.)

## Step 3 — Present findings as a table

Don't edit yet.

| Phrase | Suggested replacement | Reason |
| --- | --- | --- |

## Step 4 — Apply on confirmation

When the user confirms (all rows, or specific ones by number), edit only those exact phrases —
surgical changes, nothing else in the file.
