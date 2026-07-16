---
name: cold-warm-review
description: |
  Dual-perspective review of a completed change: spawn a COLD reviewer (no context, re-derives
  everything from spec + diff, verifies factual claims) and a WARM reviewer (full context, judges
  intent, delivery, voice, overreach) in parallel, then merge findings by severity and stop for
  approval before applying. Use before shipping a non-trivial diff — a feature, a doc, a skill/rule,
  a refactor. Do NOT trigger for one-line fixes or when the user only wants a quick lint.
---

# Cold + Warm Dual Review

Two reviewers cover different blind spots. Run both in parallel, merge, stop for approval, then apply.

- **Cold** = no context. Gets only the spec + the diff and re-derives everything. Catches what looks obviously-fine-to-you but isn't; independently verifies every factual claim. Unbiased, slower, can miss intent.
- **Warm** = full context. Gets the decisions and rationale so it skips re-derivation and goes straight to higher-order judgment: did we deliver the plan, what's missing, voice/consistency, overreach.

Fork-type subagents (true context inheritance) are NOT available in this setup — verified by probe (`Agent type 'fork' not found`). So both reviewers launch as `general-purpose`, and "warm" means pasting the context into the prompt. Spell out the decisions and what's already green; there is no inheritance to lean on.

## Procedure

1. **Derive git state** — do not ask the user for these; compute them:
   - `BRANCH` = `git rev-parse --abbrev-ref HEAD`
   - `BASE` = the branch's merge base against its default (`git merge-base HEAD origin/HEAD` or the repo's main/master). Fall back to `HEAD~1` for a single-commit change.
   - `DIFF_CMD` = `git diff {BASE}...HEAD` (add a `--stat` variant for orientation). Include uncommitted work with plain `git diff` if the change isn't committed yet.
   - `SCOPE` = the top-level dirs/files touched, from `git diff --name-only {BASE}...HEAD`.
   - `SPEC_PATH` = the plan/spec/issue driving the change. Ask ONLY if you cannot infer it from the conversation or a `plans/` file.
   - `REFERENCE` = a sibling file/pattern the change should match, or `n/a`.

2. **Launch both reviewers in parallel** as `general-purpose` subagents (background; you're notified on completion). Fill the placeholders in `reference.md` with the derived values. The WARM prompt also needs `WHAT` (what was built), `DECISIONS` (confirmed choices — judge against, don't relitigate), and `ALREADY_GREEN` (what you already verified, so it isn't re-run).

3. **Merge findings** — dedupe across both reports, group by severity (CRITICAL / HIGH / MEDIUM / LOW), each with `file:line` + the proposed fix. Note which reviewer raised each, and flag any disagreement between them.

4. **STOP for approval.** Present the merged list. Do not apply anything yet. Wait for the user to pick what to fix.

5. **Apply + re-verify** — after approval, apply the accepted fixes, then re-run the project's own verification (tests / lint / build / type-check) before shipping. Report what passed.

## Prompts

The two ready-to-fill reviewer prompts are in [reference.md](reference.md). Paste them into the respective subagents with placeholders filled from step 1.

## Notes

- Cold's job includes re-running tooling itself and checking every version/API/tool claim against primary sources. Don't pre-verify for it — that's the point of cold.
- Warm must NOT duplicate cold's fact-checking or tooling re-runs; tell it what's already green.
- If the two reviewers contradict each other on a fact, cold's primary-source check wins; on a matter of intent, warm wins.
