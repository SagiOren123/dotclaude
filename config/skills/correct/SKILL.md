---
name: correct
description: Find the mistakes agents keep repeating in this repo and make each one impossible, at the highest level that works.
disable-model-invocation: true
---

# Correct

I keep correcting agents in this repo for the same mistakes. Change the repo so the next agent cannot make them.

Judge the repo the way the Design Red Flags table in the `decision-review` skill's reference judges a design: for an agent that sees only the files it opened.

1. **Find the mistake classes.** Read recent commits, reverts, review comments, the agent instruction files (`CLAUDE.md`, `AGENTS.md`, rules), comments that explain workarounds, and my corrections in this repo's session transcripts (`~/.claude/projects/<repo path, each character other than a letter or digit as ->/*.jsonl`): user turns that redirect the agent. Group the mistakes into classes. A class counts once it has happened twice.

   Done when each class has at least two cited instances (commit hash, `file:line`, or review comment).

2. **Pick the level for each class**: the strongest home it fits, per the `engineering-discipline` rule's invariant ladder, applied to a mistake class:
   1. **Architecture removes it.** Apply the move for its flag in that Design Red Flags table. Delete the old ways and dead code an agent would copy.
   2. **Types or a check reject it.** If the bad code still compiles, add a lint or CI check whose error names the file, type, or function to use instead. If the pattern is already common, fail only when a change adds more.
   3. **A test catches it.** Fix or delete any test that still passes when its behavior breaks, or fails when only internals change.
   4. **A rule or doc, last**, only for judgment calls. Nothing fails when an agent skips it.

   Done when each class has a level and one line on why each higher level does not work.

3. **Show the plan and stop for my go.** List the classes, their evidence, and the chosen level.

4. **Fix and prove.** After my go, fix the most frequent classes, one change per class. Prove each new check fails on a real past mistake (check out or reapply it, run the check, show the failure). Run the same command locally and in CI. An exception goes on the offending line with a reason and a removal condition.

   Done when each fixed class has its failing-then-passing output shown.

5. **Keep the rule table** in the repo's agent instruction file, linking rules that live in their own files instead of copying them. The table pairs each rule with what enforces it (the check, type, test, or "nothing: judgment"). A correction for a rule already in the table that nothing enforces is a repeat: fix it at the highest level in the same change. Drop a rule once its mistake cannot happen.

**Reply:** each class with its evidence, the level picked, why a higher level did not work, and the proof for each fix.
