# Git Workflow

Work in the current checkout, on the current branch, unless I ask for a worktree, a new branch, or a PR.

## Commit Message Format
```
<type>: <description>

<optional body>
```

Types: feat, fix, refactor, docs, test, chore, perf, ci

No `Co-Authored-By: Claude` trailer: attribution is off in `~/.claude/settings.json`.

## Pull Request Workflow

When creating PRs:
1. Read every commit on the branch, not just the latest.
2. Read all changes with `git diff <base-branch>...HEAD`.
3. Write a PR summary covering every change.
4. Add a test plan as a TODO checklist.
5. Push with `-u` if the branch is new.
