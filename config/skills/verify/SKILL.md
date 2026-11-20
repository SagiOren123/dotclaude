---
name: verify
description: Verify that a change really works before you claim it done. Use when asked to prove or confirm a fix, feature, or refactor works.
---

# Verify

## Goal
Turn vague “it should work” claims into concrete evidence.

## Workflow
1. Identify the exact behavior that must be proven, restated so it could be false: condition, metric, threshold.
2. For a fix or a performance claim, capture a baseline from the old state (merge base, parent commit, the failing repro) and a treatment from the change, with the same command, data and environment.
3. Prefer existing tests first.
4. If coverage is missing, run the narrowest direct verification commands available.
5. If direct automation is not enough, describe the manual validation steps and gather concrete observable evidence.
6. Report only what was actually verified.

## Verification order
1. Existing tests
2. Typecheck / build
3. Narrow direct command checks
4. Manual or interactive validation

## Rules
- Prefer concise evidence summaries over noisy logs.
- Check the real thing, not a proxy: run the feature and read the actual value, not a file's mtime, a cached screenshot, derived state, or an agent's report that it worked.
- A pass certifies only what the check tested. Before trusting it, say in one sentence what it actually checks ("asserts X for input Y only") and compare that with the behavior from step 1; if it is narrower or different, report it as such.
- When a check fails, suspect the way you observed it before suspecting the system.
- Prefer a script that reruns the check over a one-time look, and give its command, so a reviewer can rerun it.

## Output
Open with exactly one verdict:
- `VERIFIED`: the behavior moved in the predicted direction, by the threshold, with no confound.
- `NOT VERIFIED`: unchanged, the wrong direction, or under the threshold.
- `INCONCLUSIVE`: no valid baseline, a noisy signal, a failed measurement, or an environment difference.

Report a negative result as it is. Then:
- What was verified
- Which commands/tests were run
- What passed
- What failed or remains unverified
