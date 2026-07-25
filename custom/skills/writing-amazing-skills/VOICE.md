# Voice — Writing Amazing Skills

Patterns distilled from Matt Pocock's skill set. Use when drafting or editing skill prose — after the stance in [`SKILL.md`](SKILL.md) is settled. Examples are illustrative; copy the shape, not the product names, unless you are extending that lineage.

## Open with the job

One sentence that names what the skill _is_, often before any heading:

| Shape | Example |
|---|---|
| Identity = loop | "TDD is the red → green loop." |
| Disproportionate core | "This is the skill. Everything else is mechanical." |
| Human situation | "You don't remember every skill, so ask." |
| Mission in fog | "…wrapped in fog: the way from here to the destination isn't visible yet." |

Then the body earns that sentence. Do not restate the same identity in the description.

## Thin orchestrator / thick discipline

```markdown
# grill-me (orchestrator) — entire body
Run a `/grilling` session.
```

```markdown
# grilling (discipline) — the reusable loop
Interview me relentlessly…
If a *fact* can be found by exploring the environment… look it up…
The *decisions*, though, are mine — put each one to me…
Do not act on it until I confirm we have reached a shared understanding.
```

The split is the ideology made structural: **control** stays on the typed command; **predictability** lives in the discipline skill the agent can also reach.

## Glossary entry shape

```markdown
**Seam** _(Michael Feathers)_ — a place where you can alter behaviour without
editing in that place; the *location* at which a module's interface lives.
_Avoid_: boundary (overloaded with DDD's bounded context).
```

Parts that earn their keep: bold term, optional attribution, one-sentence definition, `_Avoid_` list. Rejected framings get their own section when the wrong prior is strong.

## Completion criterion as product

Not "phase complete when you understand the bug" — a bar the agent can falsify:

- Name **one command** already run (paste invocation + output).
- Checkboxes the agent can tick from evidence.
- "Done when **every remaining element is load-bearing**."

Demand drives **legwork**; clarity blocks **premature completion**.

## Decision vs fact in one paragraph

> If a *fact* can be found by exploring the environment (filesystem, tools, etc.),
> look it up rather than asking me. The *decisions*, though, are mine — put each
> one to me and wait for my answer.

Italics on the two leading words are enough. The rest is consequence.

## User checkpoint, then continue

> **Show the ranked list to the user before testing.** They often have domain
> knowledge that re-ranks instantly… Cheap checkpoint, big time saver.
> Don't block on it — proceed with your ranking if the user is AFK.

Empowerment without deadlock: offer the pause; define the AFK path.

## Positive target, rare guardrail

Prefer "write one vertical slice — one test → one implementation → repeat" over a stack of "don't write all the tests first." When a ban is load-bearing, pair it:

> Do **not** proceed to hypothesise without a loop.

The positive half ("Build the feedback loop first") must already dominate the section.

## Leading words that recur in this lineage

| Word | Pays for |
|---|---|
| _grill_ / _relentless_ | interview until branches resolve |
| _tight_ / _red_ | feedback loop you trust |
| _seam_ | where the test/interface lives |
| _tracer bullet_ | one vertical slice that teaches the next |
| _deep_ / _leverage_ / _locality_ | module shape |
| _shared language_ / _CONTEXT.md_ | anti-verbosity, alignment |
| _fog of war_ / _shared map_ | planning under uncertainty |
| _handoff_ / _smart zone_ | context hygiene across sessions |
| _primary source_ | research and teach trust |

Hunt drafts for multi-word restatements of these — **collapse** them.

## Description literacy

**User-invoked** (human-facing):

```yaml
description: A relentless interview to sharpen a plan or design.
```

**Model-invoked** (agent-facing, leading word front-loaded, distinct branches):

```yaml
description: >-
  Test-driven development. Use when the user wants to build features or fix
  bugs test-first, mentions "red-green-refactor", or wants integration tests.
```

**Confusable neighbour** named when needed:

```yaml
description: >-
  Shared vocabulary for designing deep modules. Use when … or when another
  skill needs the deep-module vocabulary.
```

## Ideology tells in the README sense

When a skill set needs a north star (package README, router skill, stance section), Matt's pattern is Problem → Fix, grounded in a classic:

- Misalignment → grilling / shared understanding
- Verbosity → shared language
- Blind coding → tight feedback loops
- Ball of mud → deep modules, daily design investment

A single skill rarely needs the full essay — but its **leading word** should be the Fix in miniature.
