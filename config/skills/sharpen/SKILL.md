---
name: sharpen
description: Sharpen agent-facing wording (skills, rules, prompts, CLAUDE.md) without changing what it says.
disable-model-invocation: true
argument-hint: "[files or folder, or omit to use the conversation]"
---

# Sharpen

Change the wording, never the meaning. Every section, list, threshold, rank, and required-or-optional status survives the pass; a fix that needs more than rewording is listed, not made.

1. **Load and scope.** Load the `writing-for-agents` skill. Resolve the target: the given files or folder, else the text under discussion. If the target is a vendored copy (its `index.md` row names an upstream source, not `own`), say so now.

   Done when the target file list is stated.

2. **Hunt.** Walk every kind in [reference.md](reference.md) over every line of the target, in its order. Report the count per kind and each hit's line with its proposed fix, then the listed-only items. **Stop and wait for my go.**

   Done when every kind has a count (zero is a count) and you have stopped.

3. **Edit.** After my go, apply only the fixes I approved, as one uncommitted diff. If the target was vendored, record it as edited wherever the repo tracks provenance. Then list every line where the meaning might have shifted.

   Done when the diff exists and the shift list is written, before step 4 starts.

4. **Blind verify.** Spawn a fresh subagent with only the original files (`git show HEAD:<path>`) and the diff, not your shift list. It reports each changed line whose meaning shifted, with minor or material. Show both lists side by side, and name every material shift only the subagent found. Before accepting a material rating for a deletion the subagent calls lost, search for the instruction's home in other words: it searches by the old wording and misses a paraphrase.

   Done when both lists are shown.

5. **Improve this skill.** If the run hit a case [reference.md](reference.md) does not cover, or the subagent caught a shift your list missed, propose a diff to `~/.claude/skills/sharpen/reference.md`: one entry per case, generalized past this target, with the run that taught it. Wait for my yes; on yes, apply it.

   Done when each such case has a proposal, or you state there were none.
