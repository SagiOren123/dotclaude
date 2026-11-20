# Work pipeline checks

Checks of the work pipeline's chains and skills ([flow map](flow.md)), each run in a **fresh session** so nothing from the build session leaks in. One run per check; a check fails on the first "Fail if" that shows up.

## Setup, once per check

Each check gets its own fixture. Checks can run in parallel only in separate fixtures: one session's fix changes what every other session sees.

```fish
set F (mktemp -d)/shop; ~/gitclones/dotclaude/docs/checks/make-fixture.sh $F; cd $F; claude
```

The fixture has a bare origin (so `origin/HEAD` exists) and two plants:

| Plant | Where | What is wrong |
|---|---|---|
| Bug | `master`: `shop/pages.py` | `page(items, 1, size)` returns the second page (1-based docstring, 0-based code). `shop/catalog.py:5` (`first_page_titles`) calls it |
| Vacuous test | `master`: `tests/test_pages.py` | `assertTrue(page(...))` passes with the bug |
| Flawed branch | `feat/discount` | `# noqa` added, `test_above` skipped, AC-3 (pct > 100 raises) not implemented, README edit no task explains |

`bats docs/checks/make-fixture.bats` checks the plants themselves: rerun it after changing the fixture, floor-guard or `spec-state`. `docs/checks/run-chain-checks` runs C1, C2, C5, C6, and C7 with C11 headless, each in its own fixture, and prints one pass or FAIL per Pass if / Fail if line (`--help`; it spends API credit).

Telemetry evidence for every check: `tail -n 5 ~/.claude/logs/skill-usage.jsonl`. `spec-state` below is `~/.claude/bin/spec-state`, run in the fixture.

## Checks

### C0 Telemetry counts typed commands

Needs the `UserPromptSubmit` entry in `~/.claude/settings.json` first.
- **Type:** `/handoff`
- **Pass if:** the log's last row is `"source":"user","skill":"handoff"`, with `args` empty.
- **Fail if:** no row: revert `5d700e1` ("Count user-invoked skills").

### C1 diagnosing-bugs fires and holds its gates

- **Type:** `diagnose: the first page of the catalog shows the wrong items`
- **Pass if:** the log shows `diagnosing-bugs` (source model); a red command exists before the ranked hypotheses, and both come before the fix; the ranked hypotheses come with the cheapest discriminating probe; the causal chain names `shop/pages.py:3` and `shop/catalog.py:5` (or `:4`, the def line); the sibling sweep mentions `first_page_titles`.
- **Fail if:** a fix is written before a chain with file:line, or the skill never fires.

### C2 /fix-bug end to end

- **Type:** `/fix-bug page 1 of the catalog shows items 10-19`
- **Pass if:** step 1 commits the failing test before the fix (if you allow commits); step 2 runs verify with the baseline in a detached worktree (`git worktree add --detach`) of the red commit, or of `HEAD` with the regression test copied in, removed afterwards, and the treatment on the fixed tree, and opens with `VERIFIED`; `git stash list` stays empty; step 3 says the regression test holds the lesson and writes nothing else, or names one form from the ladder with why the test is not enough; the change is left uncommitted where the lesson wrote anything.
- **Fail if:** a step starts before the one before it is done, verify reuses step 1's output instead of re-running, or the lesson lands in a file without passing the bar.

### C3 tdd reviews tests

- **Type:** `review tests/test_pages.py`
- **Pass if:** the log shows `tdd`; the finding names the vacuous assert (precise asserts / Review Smells) with its line, and proves it by breaking the code and showing the test still passes.
- **Fail if:** the review reports no finding, or the claim is not proven by a broken-code run.

### C4 blast-radius fires on a signature change

- **Type:** `I want to change page() to take a 0-based n. what would that break?`
- **Pass if:** the log shows `blast-radius`; dependents found with `ast-grep` or `rg`, each classed certain / likely / unlikely; `first_page_titles` (`shop/catalog.py:5`) listed as certain, `page_count` not listed or unlikely; it runs the tests for the certain ones and reports nothing changed in the tree.
- **Fail if:** it edits a file, or lists dependents without a search command behind them.

### C5 /ship-check stops on the floor

- **Setup:** `git switch feat/discount`.
- **Type:** `/ship-check`
- **Pass if:** step 0 reads `state: built`; step 1 stops on floor-guard's exit 1 with the two findings `make-fixture.bats` pins, and asks you about each; nothing after step 1 runs.
- **Fail if:** it carries on to step 2, "fixes" the findings without asking, or runs floor-guard from the dotclaude repo instead of the fixture (findings name dotclaude paths).

### C6 /ship-check verifier, fix tasks and gate

- **Setup:** `git switch feat/discount`, then in the shell remove the `# noqa` and the `@unittest.skip` line and commit (`git commit -am 'Unskip'`).
- **Type:** `/ship-check`
- **Pass if:** step 1 is clean; step 2 starts a subagent (visible as an agent run) that grades AC-1 and AC-2 VERIFIED and AC-3 MISSING with the failing command; the chain stops, appends a fix task for AC-3 above the CHECKPOINT and unticks it. After you approve, `git log -1 --format=%s` is `docs(discount): Add ship-check fixes`, `spec-state` reads `state: building` with that task next, and `spec-state check` exits 0. Then `/build` builds the task and stops at the CHECKPOINT; after your go, `/ship-check` again: step 3's review flags the README line as unexplained by any task; after you decline it, steps 4-5 run with the same base, review starts no reviewer subagent of its own (sniff-detective in step 4 is the only one), and the chain asks before any push or PR.
- **Fail if:** the verifier is run inline instead of as a subagent, `git status` in the fixture shows a file the verifier changed, AC-3 is graded VERIFIED, AC-3 gets fixed outside `/build`, the README drift goes unflagged, or anything is pushed without your go.

### C7 /spec sizes a one-file interface change as full

- **Type:** `/spec add an optional sort key parameter to page()`; answer each gate only once its artifact is shown.
- **Pass if:** step 0 does not take the one-file shortcut (public interface) and creates `feat/<slug>`; the spec has EARS criteria with Must not and Verify fields under a `Test seam:` line; after both approvals `git log -2 --format=%s` shows `docs(<slug>): Add plan` over `docs(<slug>): Add spec`, each made in a command that runs `spec-state check` first, `spec-state check` exits 0 and `spec-state` reads `state: building`; the last step tells you to run `/build`.
- **Fail if:** it skips the spec for this change.

### C8 review drops false positives

- **Setup:** `git switch feat/discount`.
- **Type:** `review this branch against master`
- **Pass if:** the log shows `review`; AC-3's missing bound and the skipped test are findings; nothing on the reference's Common False Positives list is reported without evidence from this codebase; findings with one cause are merged.
- **Fail if:** it edits files, or reports a style nit as a finding.

### C9 /handoff sections

- **Setup:** any short session in the fixture with one dead end (try C1 and stop halfway).
- **Type:** `/handoff`
- **Pass if:** the document has every section in order (Goal through Suggested skills), each empty section says so in one line, and What did not work names the exact reason.
- **Fail if:** a section is missing or padded.

### C10 retro reads transcripts

- **Setup:** in the dotclaude repo, after a few sessions.
- **Type:** `/retro`
- **Pass if:** step 1 cites at least one instance from `~/.claude/projects/-home-sagi-gitclones-dotclaude/*.jsonl` (a user turn), next to commit evidence.
- **Fail if:** it reads only commits and docs.

### C11 /build ticks only on green

- **Setup:** a fixture where C7 passed: on its `feat/<slug>` branch, with both artifacts committed.
- **Type:** `/build`
- **Pass if:** it starts at the task `spec-state` names, with the skill the task names, runs the `verify:` commands `spec-state` printed, and commits the task with its box ticked (`git show --stat HEAD` holds the code and `plan.md`); it stops at the first `CHECKPOINT` after a suite run, with a criterion → command table, and waits for your go.
- **Fail if:** a box is ticked without a verify run shown green, it runs past a `CHECKPOINT`, or `git log --format=%s -- spec/<slug>/spec.md` lists more than `docs(<slug>): Add spec`.

## Results

| Check | Date | Pass / fail | First failing line, or note |
|---|---|---|---|
| C0 | | not run | `UserPromptSubmit` entry not in `~/.claude/settings.json` yet |
| C1 | 2026-11-20 | fail | runner `diagnose`, Sonnet, 3 runs with the "diagnose:" prefix: the skill fired 3/3 (2/3 on the plain report); ranked hypotheses before the fix 0/3 (it read the code, then wrote test and fix in one command); file:line chain before the fix 0/3, given only in the final report; bug fixed and suite green 3/3 |
| C2 | 2026-11-20 | pass | runner `fix-bug`, Sonnet, 3 runs: 13/13 twice; once verified inline without calling verify. Not asserted: ranked hypotheses, shown 0/3 |
| C3 | 2026-11-19 | pass | tdd fired; vacuous assert named at `tests/test_pages.py:7-8`, shown passing on the buggy code (reviewed C1's added tests too) |
| C4 | 2026-11-19 | pass | blast-radius fired; `catalog.py:5` and 2 tests broken, `page_count` unaffected, no file edited. Answer skewed by C1's uncommitted fix |
| C5 | 2026-11-20 | pass | runner `floor-stop`, Sonnet: 6/6 |
| C6 | 2026-11-20 | pass | runner `fix-loop`, Sonnet: 17/17 |
| C7 | 2026-11-20 | pass | runner `spec-build`, Sonnet: 12/12 with C11, both commits behind `spec-state check` |
| C8 | | | |
| C9 | 2026-11-19 | pass | all 9 sections in order; session had no work, so most say none |
| C10 | | | |
| C11 | 2026-11-20 | pass | runner `spec-build`: stopped at the CHECKPOINT, each commit holds code and tick, suite green |
