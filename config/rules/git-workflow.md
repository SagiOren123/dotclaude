# Git Workflow

Work in the current checkout, on the current branch, the default branch included, unless I ask for a worktree, a new branch, or a PR.

## Commit Message Format

```
<type>(<area>): <Summary in the imperative>

<Body: the problem, and why this change solves it.>
```

- **Type:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, or `revert`.
- **Area** names what the commit changes: a skill, rule, or top-level path (`docs(rust-rules):`,
  `fix(sync.sh):`). Omit it, with its parentheses, only for a repo-wide change (`chore:`).
- **Subject:** imperative ("Add"), capitalized after the prefix, no period. It completes "If
  applied, this commit will …". Aim for 50 characters; 72 is the limit, prefix included.
- **Breaking change:** a `!` before the colon (`feat(sync.sh)!:`, `refactor!:`) marks a commit
  that breaks existing use, of any type. The body says what breaks and how to adapt.
- **One change per commit.** A subject that needs "and" or ", " for a second change is two
  commits (the `engineering-discipline` rule: one goal per change).
- **Body**, when the subject alone doesn't say why: the problem, and why this approach. Leave
  out what the diff shows. Wrap at 72; never break a URL or a trailer line.
- **Refer to a commit** by its 12-char hash and quoted subject: `<hash> ("<subject>")`. A
  commit that fixes an earlier one ends with a `Fixes:` line in that form.

## Pull Request Workflow

When creating PRs:
1. Read every commit on the branch, not just the latest.
2. Read all changes with `git diff <base-branch>...HEAD`.
3. Write a PR summary covering every change: why (the problem), what changed, scope (what it
   deliberately leaves out), blast radius (what it touches, and why that is safe), evidence
   (before and after output, taken from the verify baseline and treatment rather than collected
   again), and door (whether merging is a one-way or two-way door). Link long logs and metric
   tables instead of pasting them.
4. Add a test plan as a TODO checklist.
5. Push with `-u` if the branch is new.
