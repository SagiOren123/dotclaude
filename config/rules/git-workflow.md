# Git Workflow

Work in the current checkout, on the current branch, the default branch included, unless I ask
for a worktree, a new branch, or a PR. Why: I branch when I ask for a PR; a branch I did not ask
for strands work I expect on the current one.

In a repo that is not mine, its contributing, commit-message and PR-template docs override
this file and `commit-check`: read them whole before the first commit.

## Commits

```
<type>(<area>): <Summary in the imperative>

<Body: the problem, and why this change solves it.>

<Trailers: Fixes:, Closes:, Link:>
```

- **Type:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, or `revert`.
- **Area** names what the commit changes: a skill, rule, or top-level path (`docs(rust-rules):`,
  `fix(sync.sh):`). Omit it, with its parentheses, only for a repo-wide change (`chore:`).
- **Subject:** imperative ("Add"), capitalized after the prefix, no period. It completes "If
  applied, this commit will …" and says what changes, not which file.
- **Breaking change:** a `!` before the colon (`feat(sync.sh)!:`, `refactor!:`) marks a commit
  that breaks existing use, of any type. The body says what breaks and how to adapt.
- **One change per commit.** A subject that needs "and" or ", " for a second change is two
  commits (the `engineering-discipline` rule: one goal per change). Each commit builds and passes
  its tests on its own, so `git bisect` can land on any of them. A commit that moves, renames,
  or reformats code leaves behavior unchanged and lands before the change it prepares. Run
  formatters on the lines you changed, not the whole file. New code is used in the commit that
  adds it: a series that lands unused layers and switches them on last makes `git bisect`
  blame the switch. For a change to existing behavior, a test that pins the current behavior
  lands first and passes; the fix commit then updates its expectation, so its diff shows the
  change (run the new expectation red against the unfixed code first; that run stays local).
  When no passing test can pin the current behavior (a crash, a hang), the test lands with the
  fix.
- **Body**, when the subject alone doesn't say why: open with the problem, as the user sees it
  (the symptom, the error text trimmed to the lines that matter), then why this approach and
  any cost that isn't obvious. A performance claim carries its numbers. Leave out what the diff
  shows. Wrap the body; never break a URL or a trailer line.
- **Self-contained:** the body must make sense with every link dead. Summarize the discussion
  or issue it rests on, then link it with a `Link:` trailer.
- **Refer to a commit** by its 12-char hash and quoted subject: `<hash> ("<subject>")`. A
  commit that fixes an earlier one ends with a `Fixes:` line in that form. One that fixes a
  reported issue ends with `Closes: <issue URL or #N>`.
- **Check:** before each commit, run `~/.claude/bin/commit-check` on the message; fix every
  finding or say in the body why it stays.

## Pull requests

When creating or updating your PR:
- Read every commit and `git diff <base-branch>...HEAD`.
- Size: one goal per PR, or one batch of small changes of one kind (upkeep, fixes found along
  the way) that don't depend on each other, each its own commit.
- Title: commit-subject format, with `!` if anything breaks; a batch's title names its kind
  (`chore(skills)!: Batch skill upkeep`).

### Description

A heading appears only when its section has content; a small PR can be the opening lines, an
Evidence section of one line, and the checklist when steps are left.

```markdown
<The problem and why this change fixes it; for a batch, also why these
 changes travel together. In a stack, add a line: its place and merge order ("Base of #32,
 #33; merge first."), and what happens to any PR it replaces.>

## Changes
- **Breaking:** what breaks and how to adapt; a manual step goes under Requires
- **Requires:** any manual step outside the repo
- grouped by topic (`old` → `new` for renames)
- Not here: <what it deliberately leaves out>

## Approach
Why this way, what it costs, which alternative lost. Only when there was a real choice.

## Risk
What else it could break, and why that is safe. Undo: how to revert it, or why it can't be
(data, public API, anything shipped).

## Evidence
One line per check: what you ran and what it showed. Take it from the `verify` skill's run,
not run again; with no such run, run the checks the change needs and report those. Before
and after output when behavior changes. A scripted, autofix or bulk edit names the command
that made it, so a reviewer can rerun it and diff. Not verified: <list, or none>.

## Where to look
List core files first, mechanical ones last.

- [ ] steps left for the reviewer to run
```

Link long logs and metric tables instead of pasting them. The description must stand alone,
like a commit body.

### Review rounds

- Reply to every review comment: fixed (commit or `path:line`), or not, with the reason. List
  the comments still open. When a comment is unclear or you disagree, ask me before you change
  code.
- A question that changed no code gets its answer in the description or the code.
- After review changes the code, rewrite the description to match the new diff. What changed
  since the last round goes in a PR comment, not the description.
