# Craft

Stance decides who is in charge. Craft decides what shape the thing takes. This file is the second half.

The root virtue is **predictability** — the agent taking the same _process_ every run, not producing the same output. Every lever below serves it.

_Condensed from Matt Pocock's `writing-great-skills` (github.com/mattpocock/skills), which is vendored at `repos/skills/`. That copy is upstream and pullable; this one is a derivative and will not track it. When the two disagree, upstream is right about craft and this file is right about how it combines with the stance._

## Invocation — who may start it

Two postures, each spending a different budget:

- **Model-invoked** keeps a `description` in the agent's reach, so it can fire autonomously and other skills can reach it. It pays **context load** — the description sits in the window every turn, forever. Mechanics: omit `disable-model-invocation`, write a model-facing description with real trigger phrasing.
- **User-invoked** strips the description from the agent's reach. Only you, typing the name, can start it — and no other skill can. Zero context load, but it spends **cognitive load**: _you_ become the index that has to remember it exists. Mechanics: `disable-model-invocation: true`; the description becomes human-facing.

The stance defaults this to user-invoked, and the cost model agrees: pay context load only when the agent must reach the skill unprompted, or another skill must.

When user-invoked skills multiply past what you can hold in your head, that piled-up cognitive load is cured by a **router** — one user-invoked skill naming the others and when to reach for each.

## Writing the description

A model-invoked description does two jobs: say what the skill is, and list the **branches** that should trigger it. Every word is charged every turn, so it earns harder pruning than the body.

- **Front-load the leading word** — the description is where it does its invocation work.
- **One trigger per branch.** Synonyms renaming a single branch are duplication: "build features using TDD … asks for test-first development" is one branch written twice.
- **Cut identity already in the body.** Triggers, plus any "when another skill needs…" reach clause. Nothing else.
- **Test against near-misses.** Before shipping, write three or four prompts that share the description's keywords but need a different skill, and confirm it does not fire on them. Obvious negatives test nothing.

## When not to load

A retrieved skill can still be the wrong move this turn (cost, conflict, negative transfer).
Put a **When not to use** block near the top of the body for model-invoked skills:

- States where loading hurts or is redundant.
- "Abstain if …" conditions the agent can check without the full procedure.

The frontmatter `description` is for *retrieval*. Abstain guidance is for *activation*.
Archiving the skill (moving it to `archive/`) removes both; body abstain keeps the skill available but teaches restraint.

## Information hierarchy

A skill is **steps** and **reference**, mixed freely. The decision is which, and how far down each sits:

1. **In-skill step** — an ordered action in `SKILL.md`. The primary tier. Each ends on a **completion criterion**.
2. **In-skill reference** — a definition or rule consulted on demand. Often a legitimately flat peer-set; that is an arrangement, not a smell.
3. **External reference** — pushed into a separate file behind a **context pointer**, loaded only when the pointer fires.

Deterministic work the agent would otherwise rewrite each run belongs in a bundled **script**, run rather than read, so it costs no context.

Push too little down and the top bloats; push too much and you hide what the agent needs. That tension is the whole decision.

**Progressive disclosure** is the move down the ladder. The cleanest test is branching: inline what every branch needs, push behind a pointer what only some reach. A pointer's _wording_, not its target, decides how reliably the agent gets there.

**Co-location** decides what sits beside a thing once it lands: a concept's definition, rules, and caveats under one heading, so reading one part brings its neighbours.

### Completion criteria

Make each one _checkable_ — can the agent tell done from not-done? — and where it matters, _exhaustive_: "every modified model accounted for", not "produce a change list". A demanding criterion drives **legwork**, the digging the agent does inside the work. A vague one invites premature completion.

This is where craft and stance meet: the stance's five quotable checks are completion criteria that happen to be about control.

## Revising against capabilities

When editing a skill from a failed run, don't only patch the last transcript.

1. List the **capabilities** the skill must cover (recurring requirements across tasks).
2. Mark which capability the failure hit.
3. Revise that capability with matched evidence; leave unrelated sections alone.

Before moving a new or LLM-authored skill into `config/skills/` (which installs it), re-run it once on a real task in this environment — plausible prose is not lift.

## When to split

**Granularity** is how finely you divide skills. Each cut spends one of the two loads, so it has to earn it.

- **By invocation** — split off a model-invoked skill when a distinct leading word should trigger it, or another skill must reach it. You pay context load for the new always-loaded description.
- **By sequence** — split a run of steps when the steps still ahead tempt the agent to rush the one in front of it. Out of view, it does more legwork on the current task.
- **By mandate** — the stance's cut. Work outside what the name promises becomes its own lever the human can decline.

## Pruning

Keep each meaning in a **single source of truth**: one authoritative place, so changing the behaviour is a one-place edit.

Check every line for **relevance** — does it still bear on what the skill does?

Then hunt **no-ops** sentence by sentence, not line by line: does this sentence change behaviour versus the model's default? When one fails, delete the whole sentence rather than trim words from it. Be aggressive; most prose that fails should go, not be rewritten.

## Leading words

A **leading word** is a compact concept already in the model's pretraining that the agent thinks _with_ while running the skill — _lesson_, _fog of war_, _tracer bullets_, _grill_. Repeated across the text it accumulates a distributed definition and anchors a whole region of behaviour in very few tokens, by recruiting priors the model already holds.

It serves predictability twice. In the body it anchors execution: the same behaviour every time the word appears. In the description it anchors invocation: when the word also lives in your prompts and commits, the agent links that shared language to the skill and fires it more reliably.

Hunt for passages begging to collapse into one:

- "fast, deterministic, low-overhead" → _tight_ — one quality restated, collapsed into a pretrained word.
- "a loop you believe in" → _red_ — a fuzzy gate converted into a binary observable state.

Assume every skill is carrying restatements that leading words retire. This skill's own stance vocabulary — **lever**, **checkpoint**, **blast radius**, **transcript**, **mandate**, **escape hatch** — is that move applied to control.

## Failure modes

Diagnostics for a skill that misbehaves.

- **Premature completion** — ending a step before it is done, attention slipping to _being done_. Sharpen the completion criterion first; only if it is irreducibly fuzzy _and_ you see the rush, split to hide the later steps.
- **Duplication** — the same meaning in more than one place. Costs tokens and maintenance, and inflates that meaning's rank on the ladder past its real one.
- **Sediment** — stale layers settling because adding feels safe and removing feels risky. The default fate of any skill without a pruning discipline.
- **Sprawl** — simply too long, even with every line live and unique. Cure with the ladder: disclose reference, split by branch or sequence.
- **No-op** — a line the model already obeys, so you pay load to say nothing. A weak leading word (_be thorough_) is a no-op; the fix is a stronger word, not a different technique.
- **Negation** — steering by prohibition backfires: _don't think of an elephant_ makes the elephant more available. State the target behaviour so the banned one is never spoken. Keep a prohibition only as a hard guardrail you cannot phrase positively, and pair it with what to do instead.
- **Framework capture** — the stance's failure mode, and the one craft cannot see: the skill got so good the task can no longer be done without it.
