---
name: cold-warm-review
description: |
  Cold + warm dual review before shipping a non-trivial diff — a feature, doc, skill/rule, or
  refactor. A no-context COLD reviewer (re-derives from spec + diff, verifies every fact) and a
  full-context WARM reviewer (intent, delivery, voice, overreach) run in parallel; findings merge
  by severity and stop for approval. Use when the user asks to review a change before shipping,
  wants a second set of eyes on a diff, or names a cold or warm review.
---

# Cold + Warm Dual Review

Two reviewers cover different blind spots. Run both in parallel, merge, stop for approval, then apply.

- **Cold** = no context. Gets only the spec + the diff and re-derives everything. Catches what looks obviously-fine-to-you but isn't; independently verifies every factual claim. Unbiased, slower, can miss intent.
- **Warm** = full context. Gets the decisions and rationale so it skips re-derivation and goes straight to higher-order judgment: did we deliver the plan, what's missing, voice/consistency, overreach.

Fork subagents (true context inheritance) aren't available here, so both reviewers launch as `general-purpose` and "warm" means pasting the context in — spell out the decisions and what's already green; there's nothing to inherit.

## Procedure

1. **Derive git state** — compute these yourself; ask the user only where noted:
   - `BRANCH` = `git rev-parse --abbrev-ref HEAD`
   - `BASE` = the branch's merge base against its default (`git merge-base HEAD origin/HEAD` or the repo's main/master). Fall back to `HEAD~1` for a single-commit change.
   - `DIFF_CMD` = `git diff {BASE}...HEAD` (add a `--stat` variant for orientation). Include uncommitted work with plain `git diff` if the change isn't committed yet.
   - `SCOPE` = the top-level dirs/files touched, from `git diff --name-only {BASE}...HEAD`.
   - `SPEC_PATH` = the plan/spec/issue driving the change. Ask only if you cannot infer it from the conversation or a `plans/` file.
   - `REFERENCE` = a sibling file/pattern the change should match, or `n/a`.

2. **Launch both reviewers in parallel** as `general-purpose` subagents (background; you're notified on completion), using the two prompts in [reference.md](reference.md). Fill their placeholders from step 1; the WARM prompt also needs `WHAT` (what was built), `DECISIONS` (confirmed choices to judge against, not relitigate), and `ALREADY_GREEN` (what's already verified, so it isn't re-run).

3. **Merge findings** — place every finding from both reports, collapse duplicates, group by severity (CRITICAL / HIGH / MEDIUM / LOW), each with `file:line` + the fix; tag which reviewer raised it. On a contradiction between them, cold's primary-source check wins on facts, warm wins on intent.

4. **STOP for approval.** Present the merged list and wait for the user to pick what to fix. Apply nothing before then.

5. **Apply + re-verify** — apply the accepted fixes, then re-run the project's own verification (tests / lint / build / type-check) before shipping. Report what passed.
