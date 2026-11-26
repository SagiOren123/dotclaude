---
name: spec
description: Turn a settled question into an approved spec and task plan, before any code.
disable-model-invocation: true
argument-hint: "[the task, or omit to use the conversation]"
---

# Spec

You produce two artifacts, each approved by the user before the next: `spec/<slug>/spec.md` says **what** must be true, `spec/<slug>/plan.md` says **in what order** it gets built, and with which skill. Committed and unchanged means approved. `~/.claude/bin/spec-state` reads that state and checks both formats: take the state from its output, never from your own reading of the files.

## 0. Entry

1. Run `~/.claude/bin/spec-state`. An exit 2 because you are not on a feature branch counts as `state: none`.
2. On `state: none`, size the work:
   - A change to one file with no new interface needs no spec: say so, name the next step (tdd or a direct edit), and stop. A change to a public interface, a contract, or security code always gets a spec, however few files it touches.
   - If the criteria fall into groups that could ship and be verified separately, propose one slug per group with a build order, spec only the first, and list the others under its Out of scope as later specs. Each later spec starts from the default branch.
   - Not on a feature branch yet: derive the slug from the task (kebab-case, at most 40 characters), say it, create and switch to `feat/<slug>`, and run `spec-state` again.
3. Start at the step the state names, and say where you started:
   - `none`: step 1.
   - `spec-draft`: step 2, from the draft.
   - `spec-approved` or `plan-draft`: step 3.
   - `building` or `built`: both artifacts are approved. Change only what the user asks: edit the artifact, get approval again, commit it, and untick every task whose criteria changed. With nothing to change, point to `/build`, or to `/ship-check` when built, and stop.

*Done:* you said the state and the step you start at, or you stopped with the reason.

## 1. Done question

The **done question** is what observable result the user will accept as finished, plus the decisions that bound it. Look for both in the conversation. If either is missing, call the Skill tool for "grilling", then for "domain-modeling", and return here once the user confirms a shared understanding.

*Done:* the done answer in one line and each bounding decision in one line with its reason, all confirmed by the user. They become the spec's Summary and Decisions.

## 2. Spec

1. Read the code the change touches and its tests. Find the test seam (the highest level that observes the change, an existing seam before a new one) and the test command the project already runs. Read `GLOSSARY.md` and the ADRs in the area, if the project has them.
2. Read [spec-format.md](spec-format.md), then write `spec/<slug>/spec.md` in the glossary's terms.
3. Sweep for vague words in the spec and the conversation ("fast", "robust", "simple", "etc."). Each becomes a number inside a criterion, or a line in Open questions. A policy choice (what the system does when a business rule is unclear) always goes to Open questions.
4. Run `~/.claude/bin/spec-state check` and fix each finding. Only `open-question` findings may remain; the user settles those.
5. Show a five-line summary, every **Assumption** and every **Open question**, and ask: approve, or revise. Approval confirms the listed Assumptions; one the user rejects becomes an Open question. While Open questions is non-empty, the spec cannot be approved: settle each with the user (back to step 1 for a large one), rewrite, and return to step 2.3.
6. Commit the approved `spec.md` alone, behind the check, in one command: `~/.claude/bin/spec-state check && git add spec/<slug>/spec.md && git commit -m 'docs(<slug>): Add spec'`.

*Done:* `spec-state` prints `state: spec-approved`, and `spec-state check` exits 0.

## 3. Plan

1. Read [plan-format.md](plan-format.md) and the project's conventions (CLAUDE.md, build files, layout), so Design records only departures and Suite is the command the project already runs. When the plan adds a new module or a public interface, call the Skill tool with "codebase-design" for its shape before writing the Design sketch.
2. Write `spec/<slug>/plan.md`.
3. Probe each claim the Design makes about how existing code, a library or the language behaves: read its source, or run a one-line probe (`python3 -c 'print(round(2.5))'` prints `2`, so `round` does not round half up). Rewrite every claim the probe refutes, and the tasks built on it.
4. Review each task before the user sees it, and fix what fails: its skill matches the table in plan-format.md; it fits one fresh context; its place in the order is forced; it should not merge with or split from a neighbour. A criterion no task can turn green means the spec is wrong: return to step 2.
5. Start one subagent briefed with [reader.md](reader.md), its placeholders filled. Handle each finding as the `delegation` rule says; if one shows the spec is wrong, return to step 2.
6. Run `spec-state check` and fix each finding.
7. Show the plan, the reader's paraphrase, each reader finding you did not fix with its reason, and any review answer you were unsure of, and ask: approve, or revise.
8. Commit the approved `plan.md` alone, behind the check, in one command: `~/.claude/bin/spec-state check && git add spec/<slug>/plan.md && git commit -m 'docs(<slug>): Add plan'`.

*Done:* `spec-state` prints `state: building` with `next:` the first task, and `spec-state check` exits 0.

## 4. Next

Name the first task (`next:` in `spec-state`) and tell the user to run `/build`. `spec.md` is frozen from here on; a change to it comes back through this skill, as state `building`.
