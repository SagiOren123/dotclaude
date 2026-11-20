---
name: build
description: "Build an approved spec's plan task by task: the skill each task names, tick on a green verify, commit, stop at checkpoints."
disable-model-invocation: true
---

# Build

Works through `plan.md` one box at a time. A task is a tracer bullet: one vertical slice, built with the skill it names, proven green by its commands, ticked, committed. The boxes are the state: rerun `/build` in a fresh session to resume.

## 0. Entry

Run `~/.claude/bin/spec-state check`, then `~/.claude/bin/spec-state`.

- `check` exits 1: stop with its findings and tell the user to fix the plan with `/spec`.
- `state: building`: go on with the box its `next:` line names.
- `state: built`: tell the user to run `/ship-check`, and stop.
- Any other state, or exit 2: stop and tell the user to run `/spec`. The plan is not approved yet; an uncommitted change under `spec/<slug>/` counts, so show `git status -- spec/<slug>/`.

*Done:* the next box named, with the `skill:`, `verify:` and `suite:` lines spec-state printed for it.

## 1. Task

Call the Skill tool for each skill the `skill:` line names, in order; `direct edit` calls none. Build at the spec's test seam. Then run every `verify:` command, and the project's type checker if it has one.

- **Green** (every command exits 0 and reports no test skipped): tick the box and commit it with the task, in the `git-workflow` rule's format.
- **Still red** after the skill's own loop: stop and report the command and its output.
- **The spec or plan is wrong** (a criterion that contradicts another, or the code, or that no implementation can meet; a command that cannot test its criterion; a skill that does not fit the task): stop, name it, and tell the user to rerun `/spec` to revise it. `/build` changes `spec/<slug>/` only to tick a box.

A box is ticked only on a verify run seen green in this session.

*Done:* the task is committed with its box ticked and the run is back at step 0, or it stopped with a report.

## 2. Checkpoint

When `next:` is `CHECKPOINT`, run the `suite:` command and report each criterion ticked so far with its command and result.

- **Green:** stop for the user's go, then tick the box, commit it as `docs(<slug>): Pass a phase checkpoint`, and go back to step 0.
- **Red:** stop with the failing tests; the box stays open.

## Report

Tasks ticked this run with their commits, the checkpoint table if one was reached, and the next box or the stop reason.
