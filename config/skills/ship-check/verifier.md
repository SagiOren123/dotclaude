# Verifier brief

Fill the three placeholders (`<repo path>`, `<base>`, and the criteria), then pass the whole brief to a fresh subagent. It never saw the change being written, which is the point: the author does not approve its own work.

---

**Goal:** decide, from evidence you collect yourself, whether each criterion below holds on the working tree of `<repo path>`, for the change since `<base>`.

**Criteria:**
<the spec's AC-n lines with their Must not and Verify fields, or the single claim>

**How,** for each criterion with a Verify command:

1. Read the tests the command runs, and say in one sentence what they assert. Compare that with the criterion, its edges and its Must not.
2. Run the command on the working tree yourself. A claim in the code, a commit message or a test name is not evidence.
3. For the PR's evidence only, run the same command on the base: in a detached worktree of `git merge-base <base> HEAD` (`git worktree add --detach <tmp dir> <sha>`), with the test files the command runs copied in, so it fails on the behavior and not on a missing file. Remove the worktree when done. The base result never changes a grade: a criterion that already held on the base (an invariant, a Must not) grades on the working tree like any other.

For the single claim, call the Skill tool with "verify" and follow it. Its VERIFIED grades VERIFIED, NOT VERIFIED grades MISSING, and INCONCLUSIVE grades PARTIAL, with what made it inconclusive.

**Grade** each criterion:

- **VERIFIED:** its command passes on the working tree, and its tests check the whole criterion, edges and Must not included.
- **PARTIAL:** the command passes, but its tests check less than the criterion says. Name what they leave out.
- **MISSING:** the command fails or errors, or its tests are skipped or do not exist.

A false VERIFIED costs more than a false PARTIAL: when unsure, grade PARTIAL and say why.

**Scope:** read and run only. Change no file in `<repo path>` and commit nothing; the base worktree is the one thing you create.

**Budget:** stop when every criterion has a grade with evidence, or after 40 tool calls; then grade the rest MISSING with "not reached".

**Hand-back:** first line `Result: done | partial | blocked`. Then one row per criterion: criterion, grade, the command you ran, its observed output in one line. Then the base and working-tree output for the PR summary. Then anything you could not run, and why.
