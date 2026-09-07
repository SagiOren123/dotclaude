---
name: cold-warm-review
description: Cold + warm dual review before shipping a non-trivial change. Use when reviewing a diff before ship, wanting a second set of eyes, or naming cold or warm review.
---

# Cold + Warm Dual Review

Two reviewers cover different blind spots. Run both in parallel, merge, stop for approval, then apply.

- **Cold** = no context. Gets only the spec + the diff and re-derives everything. Catches what looks obviously-fine-to-you but isn't; independently verifies every factual claim. Unbiased, slower, can miss intent.
- **Warm** = full context. Gets the decisions and rationale so it skips re-derivation and goes straight to higher-order judgment: did we deliver the plan, what's missing, voice/consistency, overreach.

Cold launches as `general-purpose` (starts empty). Warm launches as `fork` — it inherits this conversation, so it already holds the decisions and what's green; its prompt only has to name them, not restate them.

## Procedure

1. **Derive git state** — compute these yourself; ask the user only where noted:
   - `BRANCH` = `git rev-parse --abbrev-ref HEAD`
   - `BASE` = the branch's merge base against its default (`git merge-base HEAD origin/HEAD` or the repo's main/master). Fall back to `HEAD~1` for a single-commit change.
   - `DIFF_CMD` = `git diff {BASE}...HEAD` (add a `--stat` variant for orientation). Include uncommitted work with plain `git diff` if the change isn't committed yet.
   - `SCOPE` = the top-level dirs/files touched, from `git diff --name-only {BASE}...HEAD`.
   - `SPEC_PATH` = the plan/spec/issue driving the change. Ask only if you cannot infer it from the conversation or a `plans/` file.
   - `REFERENCE` = a sibling file/pattern the change should match, or `n/a`.

2. **Launch both reviewers in parallel** in one message (background; you're notified on completion) — cold as `subagent_type: "general-purpose"`, warm as `subagent_type: "fork"` — using the two prompts in [reference.md](reference.md). Fill the cold placeholders from step 1. The warm prompt needs only `SPEC_PATH`, `BRANCH`, `SCOPE`, `REFERENCE`, plus a one-line pointer to which decisions in the thread are settled — the fork already has the context.

3. **Merge findings** — place every finding from both reports, collapse duplicates, group by severity (CRITICAL / HIGH / MEDIUM / LOW), each with `file:line` + the fix; tag which reviewer raised it. On a contradiction between them, cold's primary-source check wins on facts, warm wins on intent.

4. **STOP for approval.** Present the merged list and wait for the user to pick what to fix. Apply nothing before then.

5. **Apply + re-verify** — apply the accepted fixes, then re-run the project's own verification (tests / lint / build / type-check) before shipping. Report what passed.
