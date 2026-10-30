---
name: measure-design
description: Fix how a claim will be measured before running the trial. Use before a skill or prompt trial, a with/without comparison, a performance claim, or a research protocol that will claim one option is better.
---

# Measure design

Decide the measurement before the data exists, so the result cannot pick its own yardstick.

Before step 2, read [reference.md](reference.md): choosing metrics, distributions, baselines, graders, performance claims, targets.

1. **Claim.** One sentence: what is better than what, for whom.
2. **Metric.** The number that would show it, and why it tracks the claim and not a proxy that is easy to move.
3. **Baseline and arms.** What runs without the change (the baseline), what runs with it, and what is held equal between them (model, inputs, effort). When the change adds a step (a gate, a reviewer, a retry), add a placebo arm that adds the step but checks nothing. Before optimizing a metric, score a do-nothing arm.
4. **Win and noise.** The difference that counts as a win, and the run-to-run spread you expect; with no spread estimate, run the baseline at least twice. Adopt only when the gain's lower bound clears the win, on items not used to choose the arm. When a model grades, validate it first (reference.md, Grader Rules).
5. **Stop rule.** The number of runs, and what result ends the trial early.
6. **Write it down** where the result will land (the run's PROTOCOL, or the trial's README) before the first run.

Done when all six are written before the first run, and the report compares against them.
