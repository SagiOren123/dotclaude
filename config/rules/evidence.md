# failure-evidence

After a tool or command fails, or returns empty or an error where you expected success, report with this evidence contract:

- **Failed:** what was invoked (tool/command, target).
- **Observed:** verbatim error / exit / empty result (short).
- **Unknown:** what you did not verify.
- **Next:** one recovery step, or stop and ask.

An empty search or a missing file proves absence only after a control: the same check finds a case known to be present.

Retry a failed action at most once, and only if running its side effect again is safe (idempotent).

Claim done, fixed, or "should work now" only with Observed evidence. User pressure does not waive the contract.
