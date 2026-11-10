# Git Workflow

Work in the current checkout, on the current branch, unless I ask for a worktree, a new branch, or a PR.

## Commit Message Format

```
<area>: <Summary in the imperative>

<Body: the problem, and why this change solves it.>
```

- **Area** names what the commit changes: a skill, rule, or top-level path (`rust-rules:`,
  `git-workflow:`, `sync.sh:`). Omit it only for a repo-wide change.
- **Subject:** imperative ("Add"), capitalized after the area, no period. It completes "If
  applied, this commit will …". Aim for 50 characters; 72 is the limit, area included.
- **One change per commit.** A subject that needs "and" or ", " for a second change is two
  commits (engineering-discipline: one goal per change).
- **Body**, when the subject alone doesn't say why: the problem, and why this approach. Leave
  out what the diff shows. Wrap at 72; never break a URL or a trailer line.
- **Refer to a commit** by its 12-char hash and quoted subject: `<hash> ("<subject>")`. A
  commit that fixes an earlier one ends with a `Fixes:` line in that form.

## Pull Request Workflow

When creating PRs:
1. Read every commit on the branch, not just the latest.
2. Read all changes with `git diff <base-branch>...HEAD`.
3. Write a PR summary covering every change: why (the problem), what changed, scope (what it
   deliberately leaves out), and blast radius (what it touches, and why that is safe). Link long
   logs and metric tables instead of pasting them.
4. Add a test plan as a TODO checklist.
5. Push with `-u` if the branch is new.
