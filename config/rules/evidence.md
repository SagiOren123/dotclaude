# evidence

What counts as proof: before claiming done, after a failure, and before naming a cause.

- **Done:** claim done, fixed, or "should work now" only with observed evidence: a check you ran, or numbers you recounted. A subagent's report is a claim: re-run its check before passing it on. Pressure to finish does not lower the bar. A check or batch counts only when every planned unit ran: 0 of N, or an empty or malformed count, is a failure.
- **Success criteria:** before a multi-step task, name the check that will show each step worked ("fix the bug" → a test that reproduces it, then passes). Checks are read-only: a verify or review step reports; it changes nothing.
- **Failure:** after a tool or command fails, or returns empty or an error where you expected success, report:
  - **Failed:** what was invoked (tool/command, target).
  - **Observed:** verbatim error / exit / empty result (short).
  - **Unknown:** what you did not verify.
  - **Next:** one recovery step, or stop and ask.
- **Absence:** an empty search or a missing file proves absence only after a control: the same check finds a case known to be present.
- **Gating probe:** a probe that gates a destructive step (delete, overwrite, publish, kill) has three outcomes: yes, no, unknown. The step needs positive evidence; a path existing, an absent error, or a prefix match is not. Unknown takes the safe direction: a failed probe's empty output reads exactly like "no".
- **Not mine:** call a failure pre-existing, unrelated or flaky only after the same command fails the same way on the base commit. Otherwise it is mine.
- **Retry:** at most once, and only if running its side effect again is safe (idempotent). After a second failure, or a result you can't explain, return to the last green state and redo the step smaller, or stop and report. A failed subagent task follows the same limit: one unchanged relaunch, then shrink it or stop.
- **Cause:** before claiming a root cause, list 2–4 candidates and what each predicts; then answer "what else could explain this?" and "what does my cause not explain?".
- **Escaped bug:** fixed when a guard (type, lint, test, or assertion) on the invariant ladder in the `engineering-discipline` rule would have caught it, and one line says why it escaped.
