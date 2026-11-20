---
name: ship-check
description: "Check a finished branch before it ships: lowered bars, fresh-context verification, review, waste, and a reviewable PR."
disable-model-invocation: true
argument-hint: "[base ref, default origin/HEAD]"
---

# Ship check

An entry check, then five steps in order. A step that stops reports what it found and why; the next step starts only after a pass. `<base>` is the argument, or `origin/HEAD` when none was given; every step uses it. A finding the user wants fixed goes back to `/build` as a fix task (see Fix tasks).

## 0. Entry

Run `~/.claude/bin/spec-state` from the repo under check.

- `state: built`: run `~/.claude/bin/spec-state check` too; exit 1 stops with its findings. The criteria are the AC lines of `spec/<slug>/spec.md`, with their Must not and Verify fields.
- `state: building`: stop; the plan has open boxes, so tell the user to run `/build`.
- `state: none`, or exit 2 off a feature branch: no spec. State the one claim the branch makes, from its commit messages, and confirm it with the user; it stands in for the criteria.
- Any draft state: stop; `spec/<slug>/` has uncommitted changes.

*Done:* the criteria, or the confirmed claim.

## 1. Floor

From the repo under check, run `scripts/floor-guard --base <base>` by its full path under this skill's base directory.

*Done:* exit 0. Exit 1: show each finding and let the user decide each one. A finding to fix becomes a fix task. A finding the user accepts as deliberate gets a line in `.floor-guard-allow` (`RULE PATH REASON`, with the user's reason), committed as `chore(floor-guard): Accept <rule> in <path>`; then run floor-guard again. Exit 2: report the error and stop.

## 2. Verify, in a fresh context

Start a subagent briefed with [verifier.md](verifier.md), its three placeholders filled: the repo's top-level path, `<base>`, and the criteria (or the claim).

*Done:* every criterion is VERIFIED. PARTIAL or MISSING becomes a fix task, with the subagent's evidence.

## 3. Review

Call the Skill tool with "review" on `git diff <base>...HEAD`. Tell it:

- The intent is `spec/<slug>/spec.md` and `spec/<slug>/plan.md` (or the claim). Every change traces to a task; `spec/<slug>/` and `.floor-guard-allow` are expected.
- List leftovers as findings: scaffolding, compatibility code with no removal condition, follow-ups that need an issue.
- Skip its fresh-context reviewer and its acceptance-reviewer question: steps 2 and 4 are those passes.

*Done:* each blocking finding is a fix task, or the user declined it with a reason.

## 4. Waste

Start the `sniff-detective` agent on `git diff <base>...HEAD`. This is the one independent review.

*Done:* each cut is a fix task, or the user declined it with a reason.

## 5. PR

Call the Skill tool with "make-pr-easy-to-review", then write the summary the `git-workflow` rule asks for, with step 2's base and working-tree output as the evidence and each declined finding with its reason.

Push or open the PR only after the user confirms. Then retire the spec: commit the deletion of `spec/<slug>/` (code and tests now hold what it said; git history keeps it) and push it.

*Done:* the PR is open and the spec retired, or the user stopped at the summary.

## Fix tasks

When a step ends with findings the user wants fixed, stop the run at that step:

1. Append one task per finding to the plan's last phase, above its CHECKPOINT, numbered on from the last task, and untick that CHECKPOINT. A finding against a criterion lists it; any other finding carries its own Verify command, one that fails while the finding stands:

   ```markdown
   - [ ] T7: Reject pct above 100 (AC-3)
     - Skill: tdd
   - [ ] T8: Drop the suppression in shop/discount.py
     - Skill: direct edit
     - Verify: `! rg -q 'noqa' shop/discount.py`
   ```

2. Run `~/.claude/bin/spec-state check` and fix each finding.
3. Show the new tasks; on the user's approval, commit the plan alone as `docs(<slug>): Add ship-check fixes`.
4. Tell the user to run `/build`, then `/ship-check` again.

Without a spec there is no plan to extend: report the findings and stop.
