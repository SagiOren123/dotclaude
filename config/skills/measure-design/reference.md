# Measure design: full rule set

How to choose what to measure, how to compare, how to read the result, and how to set targets. `SKILL.md` carries the six steps to write before a trial; this file holds the rules behind each step.

Distilled from Beyer et al., *Site Reliability Engineering*; Forsgren, Humble & Kim, *Accelerate*; Winters et al., *Software Engineering at Google*; Ousterhout, *A Philosophy of Software Design*; Kernighan & Pike, *The Practice of Programming*; Koskela, *Effective Unit Testing*; Fowler, *Patterns of Enterprise Application Architecture*; McConnell, *Code Complete* (2nd ed.). Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`. Grader rules, placebo and do-nothing arms, chance-corrected agreement and the lower-bound rule: assay `research/2026-10-22-arxiv-delta-2/`, `2026-10-27-arxiv-delta-3/` and `2026-10-30-arxiv-delta-4/` ("Build ideas"). Baseline isolation and item-level verdicts: [senior-engineering-partner](https://github.com/bjgreenberg/senior-engineering-partner) `evals/README.md` @ 337c086.

## Decision Rules

1. Measure only when a concrete decision depends on the result. Name the decision before choosing the metric.
2. Before measuring, write the result you expect and the action you will take for each possible result. If every result leads to the same action, skip the measurement.
3. Check more than one dimension (quality, speed, cost, satisfaction), so a gain in one cannot hide a loss in another.

## Metric Rules

### Choosing the Metric
1. Start from what the user of the result cares about, not from what is easy to measure; then find an indicator for it.
2. Measure outcomes, not output. Lines of code, tasks closed and velocity reward volume; a smaller solution, or deleting code, is often the better outcome.
3. Prefer global measures to local ones. A team or system result beats a per-person or per-component count.
4. Every measure is a proxy. Say what it stands for and how it could move without the real thing moving.
5. Use several measures for one claim. With a single data point, a broken metric goes unnoticed.
6. Measure where the user is. Server-side latency misses a slow client; a box's metrics miss the interface between boxes. A system only sees what is inside it.
7. Define the metric once and reuse the definition. The same name ("lead time") often means different measurements to different teams.

### Gaming and Fear
1. A metric used as a target or for control gets gamed. Velocity used as productivity inflates velocity.
2. Under fear, people hide unwelcome numbers. Measure for learning first; set targets only where the numbers can be reported honestly.

## Distribution Rules

1. Most metrics are distributions, not averages. Report percentiles: the median for typical, the 99th or 99.9th for the plausible worst.
2. An average hides bursts and slow tails; a few very slow requests are invisible in a mean.
3. Do not assume a normal distribution without checking. Floors (zero) and ceilings (timeouts) skew the data.
4. Know the run-to-run spread before calling a difference a win. With no estimate, run the baseline at least twice.
5. Report agreement between runs or raters against its chance level (κ, or the share the class split alone predicts). High raw agreement can be chance.

## Comparison Rules

### Baseline
1. Measure before and after. Without a before, the after is a number with no meaning.
2. Keep the simple version as the baseline for any optimization.
3. Hold everything else equal between arms: inputs, configuration, model, effort, environment.
   The baseline must not reach the change: a user-level install can auto-load the skill under test. Block it (disallow the Skill tool, isolate the config) and confirm from the transcript.
4. A configuration change can invalidate earlier results; re-measure on the current setup.
5. A change that adds a step (a gate, a reviewer, a retry) gets a placebo arm: the same step, checking nothing (flag every action once). A bare second chance can carry the whole gain.
6. Before optimizing a metric, score a do-nothing or degenerate arm. If it scores well, the metric is broken.
7. Blind the arms. No path, file name or prompt an arm sees says eval, test, judge, rubric, score, benchmark or candidate; the prompt reads as a user's request, and no arm learns that other arms exist. A grader sees outputs by neutral label, never by arm or model name.
8. Grade which skills and files an arm used from its transcript, never by asking the arm to list them.

### One Change at a Time
1. Change one thing per comparison.
2. Back out a change that did not produce the intended improvement.
3. Stop when the target is met. Further tuning past the need is cost without benefit.

### Reading the Result
1. Adopt an arm only when the lower bound of its gain (bootstrap over items) clears the win margin.
2. Choose on one set of items and report on another. Choosing and reporting on the same items overstates the gain.
3. Report per-criterion and whole-task pass rates together. Partial credit hides how few tasks are fully met.

## Performance Rules

1. Intuition about performance is unreliable. Measure before changing anything.
2. Confirm correctness first, then find the bottleneck, then tune it.
3. Profile from the top: the whole build or request first, then the slowest part, then a profiler on that part.
4. Architecture and algorithms usually matter more than code-level tuning.
5. For a hot path, design the ideal critical path first, then the cleanest design close to it.
6. Advice about performance is a hypothesis until measured on your configuration.

### Vetting a Performance Number
Before the run, write the claim in the words you would ship ("export is 30% faster at p50 on the 60k-row dataset"), read what the script times and ignores, and check the machine's load (`uptime`, `nproc`). Then answer each question with evidence from a run:
1. **Why not double?** Name the limiter (a core, a lock, the disk, the network, the load generator) from a profile or system counters taken in a run you do not report, mapped to source. A guess from reading code is not a limiter.
2. **Was each side tuned?** Release build, production flags, pools, batching, warm or cold caches as production sees them. One side on defaults compares configurations, not implementations: tune it, or pick no winner.
3. **Does it break a limit?** Compare bytes per second with bandwidth and operations per second with cores. Removing a piece that takes 10% of the run makes it at most ~11% faster; a result past a limit measured a cache, a no-op or a bug.
4. **Did it error?** Count failures and check outputs are correct, not just present. Rejections are fast.
5. **Does it reproduce?** At least 5 runs per side, alternating A, B, A, B; report median and range. A gap inside the run-to-run range is no difference.
6. **Does it matter?** Report a micro result as its share of the end-to-end path a user waits on.
7. **Did the work happen?** Confirm it ran inside the timed region: rows written, bytes read, results used. Unawaited promises, uniterated generators and discarded results time nothing.

Report the verdict (faster, slower, no difference, inconclusive), the number with unit, run count, range and limiter. It is inconclusive when the limiter is unnamed, a side ran untuned, or questions 4 and 7 went unchecked. A quick ballpark the user asked for may be one run: still check 4 and 7, and say it is one run.

## Target Rules

### Indicators, Objectives, Agreements
1. An indicator is a defined measurement; an objective is a target for it; an agreement is an objective with consequences. If missing it has no consequence, it is an objective.
2. Work backward from the objective the user needs to the indicator, rather than choosing indicators and then inventing targets.
3. Keep few indicators and few objectives. An objective that never wins an argument about priorities is not worth having.
4. Every objective states how it is measured and when it applies: interval, scope, which requests count.
5. Several targets can describe one curve (90% under 1 ms, 99% under 10 ms, 99.9% under 100 ms); separate workloads get separate objectives.

### Choosing the Number
1. Do not pick a target from current performance; it can lock in heroics.
2. Start loose and tighten; relaxing a strict target is harder.
3. Never 100%. Allow an error budget, and use what is left of it to decide how much risk the next change may take.
4. Keep a tighter internal target than the advertised one.
5. Do not greatly exceed the objective: users come to depend on the performance you actually deliver.
6. A target is a product decision; the engineer advises on cost.

## Delivery Metric Rules

1. Four measures of delivery: lead time from commit to running in production; deployment frequency; time to restore service; change failure rate.
2. Speed and stability move together. Pushing speed alone, without building quality in, loses stability.
3. Unplanned work and rework are the clearest signal of missing quality.

## Claim Rules

1. Say which kind of claim the data supports: descriptive, correlational, predictive or causal. Two variables moving together may share a third cause or be chance.
2. Form the hypothesis from a supported theory before looking at the data; fishing through data finds noise.
3. State the limits: the sample, who is missing from it, single site or many, one time point or several.

## Question Rules

When the measurement is a question to people (a survey, a rubric, a judge prompt):
1. Ask one thing per question.
2. No leading questions that push toward an answer, and no loaded questions that force an untrue answer.
3. Ask about the behaviour, not the label: not "do you practise CI?" but "do automated tests run on every check-in?".
4. A single quick question supports only a narrow conclusion.

## Grader Rules

When a model or script grades the arms:
1. Validate the grader before trusting it: plant errors next to untouched twins, and report its false alarms beside its detections.
2. Report over-claims and under-claims separately. Two graders with the same accuracy can err in opposite directions.
3. Grade batches in two or more item orders.
4. Let a deterministic check own every fact it can decide (tests, a quote check, a recomputed number); the model grades only what is left.
5. When the claim is about process, grade the transcript, not only the end state. An outcome score can pass a run that broke the rule.
6. The grader judges each criterion; a fixed rule turns the judgments into the verdict. List forbidden behaviors too, and fail the item on any one of them.

## Review Checklist

Before the first run, verify:
- Is the decision that depends on this measurement named, with the action for each result?
- Does the metric track the outcome the user cares about, and is it measured where the user is?
- Is there more than one measure, so a broken one shows?
- Are results reported as distributions, with the run-to-run spread known?
- Is there a baseline, with everything but one change held equal and the change itself blocked from loading, and a placebo or do-nothing arm where the change adds a step?
- Are the arms blind: nothing they see names the trial, and the grader sees neutral labels?
- If a model grades, was it validated on planted errors, with its false alarms reported?
- For a performance claim, is the claim sentence written, and will each of the seven vetting questions get evidence?
- Is the kind of claim (correlation, prediction, cause) stated, with the sample's limits?
- If a target is set, is it derived from user need, not current performance, and below 100%?

If any answer is no, fix the design before running.
