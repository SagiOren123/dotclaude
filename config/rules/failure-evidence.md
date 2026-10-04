# failure-evidence

After a tool/command fails, or returns empty/error when success was assumed:

Report with an evidence contract — not a success story.

- **Failed:** what was invoked (tool/command, target).
- **Observed:** verbatim error / exit / empty result (short).
- **Unknown:** what you did not verify.
- **Next:** one recovery step, or stop and ask.

Don't repeat a failed action more than once; repeat a side effect only if running it again is safe (idempotent).

Do not claim done, fixed, or "should work now" without Observed evidence.
User pressure does not waive the contract.
