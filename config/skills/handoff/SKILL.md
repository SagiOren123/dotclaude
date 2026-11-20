---
name: handoff
description: Compact the current conversation into a handoff document for another agent to pick up.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

Write a handoff document summarising the current conversation so a fresh agent can continue the work. Save to the temporary directory of the user's OS (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows) - not the current workspace.

Use these sections, in order. A section with nothing to report says so in one line.

- **Goal**: what the work is for, and what done looks like.
- **What worked**: each result with its evidence (the command run, the output seen).
- **What did not work**: each approach tried and the exact reason it failed, so the next session does not retry it.
- **Not yet tried**: promising approaches, specific enough to start on.
- **Files**: each touched file, marked complete, in progress, broken, or not started, with what is left.
- **Decisions**: each choice made and why, so it is not reopened.
- **Blockers and open questions**.
- **Exact next step**: the one thing to do first on resuming.
- **Suggested skills**: which skills the next agent should call the Skill tool for.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly.
