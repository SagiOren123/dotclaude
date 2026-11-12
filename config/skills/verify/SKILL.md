---
name: verify
description: Verify that a change really works before you claim completion
---

# Verify

Use this skill when the user wants confidence that a feature, fix, or refactor actually works.

## Goal
Turn vague “it should work” claims into concrete evidence.

## Workflow
1. Identify the exact behavior that must be proven.
2. Prefer existing tests first.
3. If coverage is missing, run the narrowest direct verification commands available.
4. If direct automation is not enough, describe the manual validation steps and gather concrete observable evidence.
5. Report only what was actually verified.

## Verification order
1. Existing tests
2. Typecheck / build
3. Narrow direct command checks
4. Manual or interactive validation

## Rules
- Do not say a change is complete without evidence.
- If a check fails, include the failure clearly.
- If no realistic verification path exists, say that explicitly instead of bluffing.
- Prefer concise evidence summaries over noisy logs.
- Check the real thing, not a proxy: run the feature and read the actual value, not a file's mtime, a cached screenshot, derived state, or an agent's report that it worked.
- A pass certifies only what the check tested. Before trusting it, say in one sentence what it actually checks ("asserts X for input Y only") and compare that with the behavior from step 1; if it is narrower or different, report it as such.
- When a check fails, suspect the way you observed it before suspecting the system.
- Prefer a script that reruns the check over a one-time look, and give its command, so a reviewer can rerun it.

## Output
- What was verified
- Which commands/tests were run
- What passed
- What failed or remains unverified
