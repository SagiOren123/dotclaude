---
name: verify
description: Prove a change actually works before calling it done. Use when a feature, fix, or refactor is finished and needs evidence, when the user asks whether something works, or before reporting completion of any code change.
---

Turn "it should work" into evidence. Every claim you make about the change ends up beside the command that proved it.

## Workflow

1. **Name the behaviors that must hold.** Not "the feature works" — the specific claims the change makes. Each one becomes a line you will have to mark pass, fail, or unverified.
2. **Run the existing tests first.** They are the cheapest evidence and they already encode what the codebase expects.
3. **Typecheck and build.** A change that doesn't compile is unverified regardless of what the tests say.
4. **Fill the gaps with the narrowest direct check available** — a single test, a one-line command, a curl against the running endpoint. If nothing automated can reach it, do the manual validation and record what you observed.
5. **Report each claim beside the evidence for it.** Which command, and what it printed.

Done means: every behavior from step 1 is marked pass, fail, or unverified — with the reason. An unverified line is an honest outcome; a missing line is not.

## Reporting

State failures as plainly as passes, including the actual output. If no realistic verification path exists for a claim, say so explicitly — that is a finding about the change, not a gap in the report.
