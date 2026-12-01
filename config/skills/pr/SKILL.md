---
name: pr
description: "Open, update, or tidy a pull request: its title, description and review replies, and noisy commits regrouped with a tree-identity check, without changing code behavior. Use when creating or updating a PR, replying to review comments, or for \"make this easy to review\", \"tidy this PR\", \"clean up commits\", or \"annotate the diff\"."
---

# Pull requests

A PR a reviewer can quickly understand: the intent, the important files, and the risk. The default goal is reviewability without behavior changes. The `git-workflow` rule sets the commit format; this skill holds the PR rules and the safe way to reshape history.

## PR rules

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

## Workflow

1. Resolve the target PR from the user-provided URL or current branch.
2. Inspect commits, diff size, changed paths, generated files, and PR description.
3. Identify reviewability issues: noisy commits, stale description, unrelated changes, mixed mechanical and logic changes, missing tests, or unclear reviewer entry points.
4. Propose a plan before rewriting history or force-pushing.
5. Apply safe improvements, then verify the tree or diff still matches the intended code.

## History Cleanup

Only rewrite history when the user asks for it or agrees to the plan. Before rewriting:

```bash
gh pr view <PR> --json title,headRefName,baseRefName,state,commits
git fetch origin <headRefName> <baseRefName>
ORIGINAL_TREE=$(git rev-parse origin/<headRefName>^{tree})
```

Good commit groupings usually follow dependency order:

1. Schema/storage or generated API definitions.
2. Core logic.
3. Wiring and integration.
4. UI or surface behavior.
5. Tests.

After rewriting, verify content identity:

```bash
echo "Original tree: $ORIGINAL_TREE"
echo "Current tree:  $(git rev-parse HEAD^{tree})"
git diff origin/<headRefName> --stat
```

Do not push if the tree changed unintentionally.

## Guardrails

- Let hooks run; skip them (`--no-verify` or any other way) only when the user explicitly asks.
