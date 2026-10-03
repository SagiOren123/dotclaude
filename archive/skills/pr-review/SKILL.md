---
name: pr-review
description: Decide whether a GitHub PR can merge: full review of the diff plus CI, description, review threads, and scope, ending in one verdict with reasons. Use to review a PR, gate a merge, or answer "is this ready?". Drafts review comments; posts only when asked.
disable-model-invocation: true
---

# PR review

A PR review answers one question for whoever merges: can this go in, and if not, what exactly blocks it?

Requires `git` and an authenticated `gh`.

**Blast radius:** posting a comment or a review on GitHub, in step 6. Steps 1 to 5 are read-only. This skill never merges, pushes, or checks out a branch.

## Stop if

- `gh` is missing or not authenticated: say so, and stop
- no PR resolves from the number, URL, or current branch the user gave
- the user wants a review of local work with no PR: use `decision-review`

## 1. Load the PR

```bash
gh pr view <pr> --json number,title,url,body,isDraft,baseRefName,headRefName,mergeable,labels,reviewDecision,statusCheckRollup,files,commits
gh pr diff <pr>
gh pr checks <pr>
gh api repos/{owner}/{repo}/pulls/<n>/comments --paginate   # inline threads
gh api repos/{owner}/{repo}/issues/<n>/comments --paginate   # conversation
gh pr view <pr> --json reviews
```

To read files at the PR head without touching the working tree: `git fetch origin pull/<n>/head:pr-<n>`, then `git show pr-<n>:<path>`.

Done when you hold the metadata, the diff, the check results, and every review thread.

## 2. Review the diff

Run the `decision-review` skill with the PR's merge-base as the fixed point and the PR body plus linked issues as the intent source.

If `decision-review` is not installed, do its core yourself: read each changed function, its callers, and the module that already owns the concept; go through intent, correctness, tests, security, and decision (right change, or a patch the current code already answers); try to refute every candidate before reporting it; rank survivors blocker, should, or nit. A decision blocker names the choice, the existing symbol or restructure that replaces it, and why. A defect blocker has `path:line`, trigger, and outcome. Write those findings in the same direct senior voice.

## 3. Check the PR itself

- **Description**: does it match the diff? Name claims the diff does not support, and changes the description does not mention.
- **Evidence**: a test plan, output, or screenshots for any behaviour change.
- **CI**: required checks. For each failure, read the log (`gh run view <run-id> --log-failed`) and say whether this PR caused it, it is pre-existing or flaky, or you cannot tell.
- **Threads**: for each unresolved thread, compare against the latest commits and mark it addressed, open, or outdated.
- **Scope**: unrelated changes mixed in; mechanical changes buried among logic; size that hides risk.
- **Mechanics**: merge conflicts (`mergeable`), draft state, correct base branch.

## 4. Verdict

Exactly one:

- **request changes**: any diff blocker; a required check failing because of this PR; an open thread that raises a real defect; merge conflicts
- **needs info**: you cannot judge yet. Checks pending, intent missing on a non-trivial change, or a failure whose cause you could not determine
- **approve**: none of the above. Should-level findings and nits do not block

## 5. Report

```markdown
# PR review: #<n> <title>
<url> · <base> ← <head> · +<a>/−<d> · checks: <passing | failing | pending>

**Verdict:** approve | request changes | needs info. <one sentence why>

## Blocking
1. <what blocks>. Why: <evidence>. Unblocks when: <condition>.

## Diff review
<decision-review findings: blockers, should, nits, open questions>

## CI
- <check>: <status>, <caused by this PR | pre-existing | unclear>

## Threads
- <thread>: addressed | open | outdated. <one line>

## Description and scope
- <mismatch or omission>

## Draft comments
1. `path:line`: <comment text, ready to paste>

## Checked
- <what you verified; what you could not reach>
```

Write for a human deciding in a few minutes: blocking items first, each with what would unblock it. No praise, no emoji.

## 6. Post (only when asked)

If the user asked you to post, show the exact command and the body you will send, then wait for a yes. If no answer comes, do not post; the drafts stay in the report.

```bash
gh pr review <n> --comment --body-file <file>
gh pr review <n> --request-changes --body-file <file>
gh pr review <n> --approve --body-file <file>   # only when the verdict is approve
```

Use the event that matches the verdict.
